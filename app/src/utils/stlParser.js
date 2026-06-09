/**
 * Parses binary and ASCII STL files into a flat Float32Array of vertices
 * (9 floats per triangle: 3 vertices × 3 coords).
 */
export function parseSTL(buffer) {
  const bytes = new Uint8Array(buffer);

  // Heuristic: ASCII STL starts with "solid"
  const header = String.fromCharCode(...bytes.slice(0, 5));
  if (header === 'solid') {
    // Try ASCII first; fall back to binary if it fails
    try {
      return parseASCIISTL(buffer);
    } catch {
      return parseBinarySTL(buffer);
    }
  }
  return parseBinarySTL(buffer);
}

function parseBinarySTL(buffer) {
  const view = new DataView(buffer);
  const triCount = view.getUint32(80, true);
  const vertices = new Float32Array(triCount * 9);

  let offset = 84;
  for (let i = 0; i < triCount; i++) {
    offset += 12; // skip normal
    for (let v = 0; v < 3; v++) {
      const base = i * 9 + v * 3;
      vertices[base] = view.getFloat32(offset, true);
      vertices[base + 1] = view.getFloat32(offset + 4, true);
      vertices[base + 2] = view.getFloat32(offset + 8, true);
      offset += 12;
    }
    offset += 2; // attribute byte count
  }
  return vertices;
}

function parseASCIISTL(buffer) {
  const text = new TextDecoder().decode(buffer);
  const verts = [];
  const re = /vertex\s+([\d.eE+\-]+)\s+([\d.eE+\-]+)\s+([\d.eE+\-]+)/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    verts.push(parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3]));
  }
  if (verts.length === 0) throw new Error('No vertices found in ASCII STL');
  return new Float32Array(verts);
}
