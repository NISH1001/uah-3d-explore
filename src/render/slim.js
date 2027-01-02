// Shapes that were put together from loose triangles name every corner of a wall twice, and give each colour and each direction three long numbers. Here they are made smaller before the graphics
// chip gets them: corners that are the same in everything are kept once, with a list that says which triangle uses which, and directions and colours take 16 bits a number instead of 32.
// Places stay as exact as they were, so the picture is the same; there is half as much to keep, to send and to read.
import * as THREE from 'three';
import { atOnce } from '../core/atonce.js';

// Three numbers a point, in steps of four because the chip wants whole words.
// Null if a number is out of what fits.
const PART = 8192;      // so many points at a time, when there is a pause in between
const three = (...a) => atOnce(threes(...a)), threes = function* (A, n, at, Kind, max, low) {
  const o = new Kind(n * 4), least = low - 1e-4; for (let i = 0; i < n;) { const e = Math.min(n, i + PART); for (; i < e; i++) { const k = (at ? at[i] : i) * 3, q = i * 4, x = A[k], y = A[k + 1], z = A[k + 2]; if (!(x >= least && x <= 1.0001 && y >= least && y <= 1.0001 && z >= least && z <= 1.0001)) return null; o[q] = Math.round((x > 1 ? 1 : x < low ? low : x) * max); o[q + 1] = Math.round((y > 1 ? 1 : y < low ? low : y) * max); o[q + 2] = Math.round((z > 1 ? 1 : z < low ? low : z) * max); } if (i < n) yield; }
  return new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(o, 4), 3, 0, true);
};
const NEAR = 8;      // a corner is used again within the same patch or two, so only the last few are looked at
function* same(all, n) {
  const at = new Uint32Array(n), ix = new Uint32Array(n), P = all[0].array, more = all.slice(1).map(a => [a.array, a.itemSize]); let m = 0;
  for (let i = 0; i < n;) {
    const e = Math.min(n, i + PART); for (; i < e; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let hit = -1; for (let k = m - 1, last = Math.max(0, m - NEAR); k >= last; k--) { const q = at[k]; if (P[q * 3] !== x || P[q * 3 + 1] !== y || P[q * 3 + 2] !== z) continue; if (like(more, q, i)) { hit = k; break; } }
      if (hit < 0) { hit = m; at[m++] = i; } ix[i] = hit;
    } if (i < n) yield;
  }
  return m < n * .9 ? { at, m, ix } : null;
}
function like(more, q, i) { for (let a = 0; a < more.length; a++) { const A = more[a][0], s = more[a][1]; for (let j = 0, u = q * s, v = i * s; j < s; j++) if (A[u + j] !== A[v + j]) return false; } return true; }
// `keep`: tells which meshes are changed again later and have to stay as they are. Things already on the chip, shapes that share their points with others, and whatever moves its points stay too.
// slimmer: the same with pauses, for what is built while somebody walks about.
export const slim = (...a) => atOnce(slimmer(...a));
export function* slimmer(keep, ...groups) {
  const users = new Map(), todo = new Map(), no = new Set(); let was = 0, now = 0;
  const own = a => a.isInterleavedBufferAttribute ? a.data : a, bytes = g => { let b = g.index ? g.index.array.byteLength : 0; for (const k in g.attributes) b += own(g.attributes[k]).array.byteLength; return b; };
  for (const r of groups) r.traverse(o => { const g = o.geometry; if (!g?.attributes?.position) return; if (!o.isMesh || o.isSkinnedMesh || o.stepped || keep(o)) no.add(g); if (todo.has(g)) return; todo.set(g, o); for (const k in g.attributes) { const a = g.attributes[k]; users.set(a, (users.get(a) || 0) + 1); } });
  for (const g of todo.keys()) {
    yield; const A = g.attributes, all = Object.values(A), n = A.position.count; if (no.has(g) || n < 200 || g.isInstancedBufferGeometry || Object.keys(g.morphAttributes).length) continue;
    if (!all.every(a => a.isBufferAttribute && !a.isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage && !a.version && a.count === n && users.get(a) === 1 && !Object.getOwnPropertyDescriptor(a, 'array').get) || A.position.itemSize !== 3 || !(A.position.array instanceof Float32Array)) continue;
    was += bytes(g); const w = g.index ? null : yield* same([A.position, ...all.filter(a => a !== A.position)], n), m = w ? w.m : n; yield;
    for (const [k, a] of Object.entries(A)) {
      const F = a.itemSize === 3 && a.array instanceof Float32Array, t = F && (k === 'normal' ? yield* threes(a.array, m, w?.at, Int16Array, 32767, -1) : k === 'color' ? yield* threes(a.array, m, w?.at, Uint16Array, 65535, 0) : null); if (t) g.setAttribute(k, t);
      else if (w) { const s = a.itemSize, o = new a.array.constructor(m * s); for (let i = 0; i < m; i++) for (let j = 0, q = w.at[i] * s; j < s; j++) o[i * s + j] = a.array[q + j]; g.setAttribute(k, new THREE.BufferAttribute(o, s, a.normalized)); } yield;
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
