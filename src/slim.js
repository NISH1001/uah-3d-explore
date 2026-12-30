// Shapes that were put together from loose triangles name every corner of a wall twice, and give each colour and each direction three long numbers. Here they are made smaller before the graphics
// chip gets them: corners that are the same in everything are kept once, with a list that says which triangle uses which, and directions and colours take 16 bits a number instead of 32.
// Places stay as exact as they were, so the picture is the same; there is half as much to keep, to send and to read.
import * as THREE from 'three';

// Three numbers a point, in steps of four because the chip wants whole words.
// Null if a number is out of what fits.
const three = (A, n, at, Kind, max, low) => { const o = new Kind(n * 4); for (let i = 0; i < n; i++) { const k = (at ? at[i] : i) * 3; for (let j = 0; j < 3; j++) { const v = A[k + j]; if (!(v >= low - 1e-4 && v <= 1.0001)) return null; o[i * 4 + j] = Math.round((v > 1 ? 1 : v < low ? low : v) * max); } } return new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(o, 4), 3, 0, true); };
const NEAR = 8;      // a corner is used again within the same patch or two, so only the last few are looked at
function same(all, n) {
  const at = new Uint32Array(n), ix = new Uint32Array(n), P = all[0].array; let m = 0;
  for (let i = 0; i < n; i++) {
    let hit = -1; for (let k = m - 1; hit < 0 && k >= 0 && k >= m - NEAR; k--) { const q = at[k]; if (P[q * 3] !== P[i * 3] || P[q * 3 + 1] !== P[i * 3 + 1] || P[q * 3 + 2] !== P[i * 3 + 2]) continue; let ok = true; for (let a = 1; ok && a < all.length; a++) { const A = all[a].array, s = all[a].itemSize; for (let j = 0; j < s; j++) if (A[q * s + j] !== A[i * s + j]) { ok = false; break; } } if (ok) hit = k; }
    if (hit < 0) { hit = m; at[m++] = i; } ix[i] = hit;
  }
  return m < n * .9 ? { at, m, ix } : null;
}
// `keep`: tells which meshes are changed again later and have to stay as they are. Things already on the chip, shapes that share their points with others, and whatever moves its points stay too.
export function slim(keep, ...groups) {
  const users = new Map(), todo = new Map(), no = new Set(); let was = 0, now = 0;
  const own = a => a.isInterleavedBufferAttribute ? a.data : a, bytes = g => { let b = g.index ? g.index.array.byteLength : 0; for (const k in g.attributes) b += own(g.attributes[k]).array.byteLength; return b; };
  for (const r of groups) r.traverse(o => { const g = o.geometry; if (!g?.attributes?.position) return; if (!o.isMesh || o.isSkinnedMesh || o.stepped || keep(o)) no.add(g); if (todo.has(g)) return; todo.set(g, o); for (const k in g.attributes) { const a = g.attributes[k]; users.set(a, (users.get(a) || 0) + 1); } });
  for (const g of todo.keys()) {
    const A = g.attributes, all = Object.values(A), n = A.position.count; if (no.has(g) || n < 200 || g.isInstancedBufferGeometry || Object.keys(g.morphAttributes).length) continue;
    if (!all.every(a => a.isBufferAttribute && !a.isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage && !a.version && a.count === n && users.get(a) === 1 && !Object.getOwnPropertyDescriptor(a, 'array').get) || A.position.itemSize !== 3 || !(A.position.array instanceof Float32Array)) continue;
    was += bytes(g); const w = g.index ? null : same([A.position, ...all.filter(a => a !== A.position)], n), m = w ? w.m : n;
    for (const [k, a] of Object.entries(A)) {
      const F = a.itemSize === 3 && a.array instanceof Float32Array, t = F && (k === 'normal' ? three(a.array, m, w?.at, Int16Array, 32767, -1) : k === 'color' ? three(a.array, m, w?.at, Uint16Array, 65535, 0) : null); if (t) g.setAttribute(k, t);
      else if (w) { const s = a.itemSize, o = new a.array.constructor(m * s); for (let i = 0; i < m; i++) for (let j = 0, q = w.at[i] * s; j < s; j++) o[i * s + j] = a.array[q + j]; g.setAttribute(k, new THREE.BufferAttribute(o, s, a.normalized)); }
    }
    if (w) g.setIndex(new THREE.BufferAttribute(m > 65535 ? w.ix : Uint16Array.from(w.ix), 1)); now += bytes(g);
  }
  return { was, now };
}

// A square of a large ground shares its points with all the others, which takes long numbers to name them. With points of its own (few lie on an edge and are there twice) short ones do.
// `list`: the shapes that draw this square, the first of them with every triangle. `seen`: room to work in, as many numbers as the whole ground has points, all -1.
export function alone(list, seen) {
  const [g] = list, ix = g.index.array, room = new Uint32Array(ix.length); let n = 0; for (let k = 0; k < ix.length; k++) { const i = ix[k]; if (seen[i] < 0) { seen[i] = n; room[n++] = i; } } const at = room.subarray(0, n);
  if (n < 65536) { for (const k in g.attributes) { const a = g.attributes[k], A = a.array; let b = k === 'normal' && a.itemSize === 3 && A instanceof Float32Array ? three(A, n, at, Int16Array, 32767, -1) : null; if (!b) { const s = a.itemSize, o = new A.constructor(n * s); for (let i = 0; i < n; i++) for (let j = 0, q = at[i] * s; j < s; j++) o[i * s + j] = A[q + j]; b = new THREE.BufferAttribute(o, s, a.normalized); } for (const q of list) q.setAttribute(k, b); }
    for (const q of list) { const I = q.index.array, o = new Uint16Array(I.length); for (let i = 0; i < o.length; i++) o[i] = seen[I[i]]; q.setIndex(new THREE.BufferAttribute(o, 1)); } }
  for (let i = 0; i < n; i++) seen[at[i]] = -1;
}
