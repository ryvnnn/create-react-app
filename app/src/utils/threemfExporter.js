import JSZip from 'jszip';

const BAMBU_NS = 'http://schemas.bambulab.com/package/2021';
const MODEL_NS = 'http://schemas.microsoft.com/3dmanufacturing/core/2015/02';

/**
 * Exports a multi-color mesh as a Bambu-compatible 3MF file.
 *
 * @param {Float32Array} flatVerts  - triangle soup (9 floats per tri)
 * @param {Int32Array}   regionIds  - per-face region index
 * @param {string[]}     colors     - hex colors per region (#rrggbb)
 * @param {string}       modelName
 * @returns {Promise<Blob>}
 */
export async function exportMulticolor3MF(flatVerts, regionIds, colors, modelName = 'model') {
  const triCount = flatVerts.length / 9;

  // Group faces by color (we'll create one object per color group)
  const colorGroups = new Map(); // colorHex → [faceIndices]
  for (let fi = 0; fi < triCount; fi++) {
    const color = colors[regionIds[fi]] || '#808080';
    if (!colorGroups.has(color)) colorGroups.set(color, []);
    colorGroups.get(color).push(fi);
  }

  const colorList = [...colorGroups.keys()];

  // Build vertex pool and index per group
  function buildMeshXML(faceIndices) {
    const vertMap = new Map();
    const verts = [];
    const tris = [];

    for (const fi of faceIndices) {
      const triVerts = [];
      for (let v = 0; v < 3; v++) {
        const base = fi * 9 + v * 3;
        const key = `${flatVerts[base].toFixed(6)},${flatVerts[base + 1].toFixed(6)},${flatVerts[base + 2].toFixed(6)}`;
        if (!vertMap.has(key)) {
          vertMap.set(key, verts.length);
          verts.push([flatVerts[base], flatVerts[base + 1], flatVerts[base + 2]]);
        }
        triVerts.push(vertMap.get(key));
      }
      tris.push(triVerts);
    }

    const vertsXML = verts
      .map(([x, y, z]) => `      <vertex x="${x.toFixed(6)}" y="${y.toFixed(6)}" z="${z.toFixed(6)}"/>`)
      .join('\n');
    const trisXML = tris
      .map(([a, b, c]) => `      <triangle v1="${a}" v2="${b}" v3="${c}"/>`)
      .join('\n');

    return { vertsXML, trisXML };
  }

  let objectsXML = '';
  let objectId = 1;
  const componentRefs = [];

  for (const [color, faceIndices] of colorGroups) {
    const { vertsXML, trisXML } = buildMeshXML(faceIndices);
    const colorIdx = colorList.indexOf(color) + 1;

    objectsXML += `
  <object id="${objectId}" type="model" name="${modelName}_color${colorIdx}" p:color="${color}">
    <mesh>
      <vertices>
${vertsXML}
      </vertices>
      <triangles>
${trisXML}
      </triangles>
    </mesh>
  </object>`;

    componentRefs.push(`    <component objectid="${objectId}"/>`);
    objectId++;
  }

  // Assembly object
  const assemblyId = objectId;
  const componentsXML = componentRefs.join('\n');
  objectsXML += `
  <object id="${assemblyId}" type="model" name="${modelName}">
    <components>
${componentsXML}
    </components>
  </object>`;

  const modelXML = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US"
  xmlns="${MODEL_NS}"
  xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06">
  <resources>
${objectsXML}
  </resources>
  <build>
    <item objectid="${assemblyId}"/>
  </build>
</model>`;

  // Relationships
  const relsXML = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>
</Relationships>`;

  const contentTypesXML = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>
</Types>`;

  const zip = new JSZip();
  zip.file('3D/3dmodel.model', modelXML);
  zip.file('_rels/.rels', relsXML);
  zip.file('[Content_Types].xml', contentTypesXML);

  const blob = await zip.generateAsync({ type: 'blob', mimeType: 'model/3mf' });
  return blob;
}
