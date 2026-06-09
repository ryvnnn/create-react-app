/**
 * Edge-detection based region segmentation.
 *
 * Algorithm (mirrors Bambu Studio "color fill by edge"):
 * 1. Build face adjacency (pairs of triangles sharing an edge).
 * 2. Mark an edge as "sharp" if the dihedral angle exceeds `angleDeg`.
 * 3. Union-Find flood fill: faces connected only through non-sharp edges
 *    end up in the same region.
 * 4. Return an Int32Array where regionId[faceIndex] = region index.
 */

const EPS = 1e-7;

function vec3(ax, ay, az, bx, by, bz) {
  return [bx - ax, by - ay, bz - az];
}

function cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function len(v) {
  return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
}

function faceNormal(verts, fi) {
  const base = fi * 9;
  const ax = verts[base], ay = verts[base + 1], az = verts[base + 2];
  const bx = verts[base + 3], by = verts[base + 4], bz = verts[base + 5];
  const cx = verts[base + 6], cy = verts[base + 7], cz = verts[base + 8];
  const ab = vec3(ax, ay, az, bx, by, bz);
  const ac = vec3(ax, ay, az, cx, cy, cz);
  return cross(ab, ac);
}

function angleBetweenNormals(n1, n2) {
  const d = dot(n1, n2) / (len(n1) * len(n2) + EPS);
  return Math.acos(Math.max(-1, Math.min(1, d))) * (180 / Math.PI);
}

// Canonical edge key: sort vertex coords so order doesn't matter
function edgeKey(ax, ay, az, bx, by, bz) {
  const a = `${ax.toFixed(6)},${ay.toFixed(6)},${az.toFixed(6)}`;
  const b = `${bx.toFixed(6)},${by.toFixed(6)},${bz.toFixed(6)}`;
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

// Union-Find
function makeUF(n) {
  const p = Int32Array.from({ length: n }, (_, i) => i);
  const r = new Uint8Array(n);
  function find(x) {
    while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; }
    return x;
  }
  function union(a, b) {
    a = find(a); b = find(b);
    if (a === b) return;
    if (r[a] < r[b]) { p[a] = b; } else if (r[a] > r[b]) { p[b] = a; } else { p[b] = a; r[a]++; }
  }
  return { find, union };
}

export function detectRegions(flatVerts, angleDeg = 30) {
  const triCount = flatVerts.length / 9;

  // Map from edge key → list of face indices that share it
  const edgeToFaces = new Map();

  for (let fi = 0; fi < triCount; fi++) {
    const base = fi * 9;
    const vx = [flatVerts[base], flatVerts[base + 3], flatVerts[base + 6]];
    const vy = [flatVerts[base + 1], flatVerts[base + 4], flatVerts[base + 7]];
    const vz = [flatVerts[base + 2], flatVerts[base + 5], flatVerts[base + 8]];

    for (let e = 0; e < 3; e++) {
      const next = (e + 1) % 3;
      const key = edgeKey(vx[e], vy[e], vz[e], vx[next], vy[next], vz[next]);
      if (!edgeToFaces.has(key)) edgeToFaces.set(key, []);
      edgeToFaces.get(key).push(fi);
    }
  }

  const uf = makeUF(triCount);
  const cosThreshold = Math.cos((angleDeg * Math.PI) / 180);

  for (const faces of edgeToFaces.values()) {
    if (faces.length !== 2) continue; // boundary or degenerate

    const [fa, fb] = faces;
    const na = faceNormal(flatVerts, fa);
    const nb = faceNormal(flatVerts, fb);
    const la = len(na), lb = len(nb);
    if (la < EPS || lb < EPS) continue;

    const cosAngle = dot(na, nb) / (la * lb);
    // If normals are nearly parallel (soft edge), merge the faces into one region
    if (cosAngle >= cosThreshold) {
      uf.union(fa, fb);
    }
  }

  // Remap roots → compact region ids
  const rootToRegion = new Map();
  const regionIds = new Int32Array(triCount);
  let nextId = 0;

  for (let fi = 0; fi < triCount; fi++) {
    const root = uf.find(fi);
    if (!rootToRegion.has(root)) {
      rootToRegion.set(root, nextId++);
    }
    regionIds[fi] = rootToRegion.get(root);
  }

  return { regionIds, regionCount: nextId };
}

export function buildRegionFaceMap(regionIds, regionCount) {
  const map = Array.from({ length: regionCount }, () => []);
  for (let fi = 0; fi < regionIds.length; fi++) {
    map[regionIds[fi]].push(fi);
  }
  return map;
}
