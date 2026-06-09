import JSZip from 'jszip';

/**
 * Parses a Bambu / generic 3MF file.
 * Returns { vertices: Float32Array, indices: Uint32Array, meshName }
 * where vertices is [x,y,z,...] and indices is [i0,i1,i2,...] (triangles).
 */
export async function parse3MF(buffer) {
  const zip = await JSZip.loadAsync(buffer);

  // Find the primary model file
  const modelEntry =
    zip.file('3D/3dmodel.model') ||
    Object.values(zip.files).find(
      (f) => f.name.endsWith('.model') && !f.dir
    );

  if (!modelEntry) throw new Error('No .model file found in 3MF archive');

  const xml = await modelEntry.async('text');
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'application/xml');

  const meshEl = doc.querySelector('mesh');
  if (!meshEl) throw new Error('No <mesh> element in 3MF model');

  const vertexEls = meshEl.querySelectorAll('vertices vertex');
  const triangleEls = meshEl.querySelectorAll('triangles triangle');

  const vertices = new Float32Array(vertexEls.length * 3);
  for (let i = 0; i < vertexEls.length; i++) {
    const el = vertexEls[i];
    vertices[i * 3] = parseFloat(el.getAttribute('x'));
    vertices[i * 3 + 1] = parseFloat(el.getAttribute('y'));
    vertices[i * 3 + 2] = parseFloat(el.getAttribute('z'));
  }

  const indices = new Uint32Array(triangleEls.length * 3);
  for (let i = 0; i < triangleEls.length; i++) {
    const el = triangleEls[i];
    indices[i * 3] = parseInt(el.getAttribute('v1'), 10);
    indices[i * 3 + 1] = parseInt(el.getAttribute('v2'), 10);
    indices[i * 3 + 2] = parseInt(el.getAttribute('v3'), 10);
  }

  const objectEl = doc.querySelector('object');
  const meshName = objectEl?.getAttribute('name') || 'model';

  return { vertices, indices, meshName };
}

/**
 * Convert indexed mesh → flat triangle array (same format as STL parser output).
 */
export function indexedToFlat(vertices, indices) {
  const triCount = indices.length / 3;
  const flat = new Float32Array(triCount * 9);
  for (let i = 0; i < triCount; i++) {
    for (let v = 0; v < 3; v++) {
      const vi = indices[i * 3 + v];
      flat[i * 9 + v * 3] = vertices[vi * 3];
      flat[i * 9 + v * 3 + 1] = vertices[vi * 3 + 1];
      flat[i * 9 + v * 3 + 2] = vertices[vi * 3 + 2];
    }
  }
  return flat;
}
