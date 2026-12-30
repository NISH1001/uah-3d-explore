// The further off a thing is, the lighter the copy of it that is drawn. The copies use the points of the original (thin.js), so nothing else about a thing changes, and every picture
// (yours, the shadows, a mirror) takes the one that suits it, just before it is drawn.
import * as THREE from 'three';
import { coarseLater, gatherLater, thinLater } from './thin.js';
import { FROM } from './coarse.js';
import { pass } from './herd.js';
import { isLake, isShade } from './sight.js';
import { touch } from './lite.js';
import { alone } from './slim.js';

const v = new THREE.Vector3(), swapped = [], copies = new WeakMap(), done = new WeakSet(); let busy = false;
const twin = (g, ix) => { const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); for (const k in g.morphAttributes) o.morphAttributes[k] = g.morphAttributes[k]; o.morphTargetsRelative = g.morphTargetsRelative; o.setIndex(ix.isBufferAttribute ? ix : new THREE.BufferAttribute(g.attributes.position.count > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1)); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; return o; };
const flat = a => a.isInterleavedBufferAttribute || a.normalized || !(a.array instanceof Float32Array) ? Float32Array.from({ length: a.count * 3 }, (_, i) => a.getComponent(i / 3 | 0, i % 3)) : a.array;
const all = g => g.index ? g.index.array : Uint32Array.from({ length: g.attributes.position.count }, (_, i) => i), tris = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
// `far`: from how many metres on each lighter copy is taken; `make` makes them all from the geometry, for one thing per picture; `cast`, `lake`: which one at least for its shadow, for its image in a lake.
function steps(o, far, make, cast = 0, lake = 0) {
  o.stepped = true; const test = o.intersectsFrustum, culled = o.frustumCulled; o.frustumCulled = true; o.intersectsFrustum = function (F) {
    if (culled && !test.call(this, F)) return false; const g = this.geometry, s = (this.isInstancedMesh || this.isSkinnedMesh) && this.boundingSphere || g.boundingSphere; if (!s) return true;
    let d = v.copy(s.center).applyMatrix4(this.matrixWorld).distanceTo(pass.eye) - s.radius * this.matrixWorld.getMaxScaleOnAxis(); if (pass.mirror) d = d * 1.6 + 10; let l = 0; while (l < far.length && d > far[l]) l++; if (isShade(F)) l = Math.max(l, cast); else if (isLake()) l = Math.max(l, lake); if (!l) return true;
    let c = copies.get(g); if (!c) { if (busy) return true; busy = true; copies.set(g, c = make(g) || []); } if (!c.length) return true; swapped.push(this, g); this.geometry = c[Math.min(l, c.length) - 1]; return true;
  };
}
// Right after each picture everything is the original again, for whoever asks.
export function restore() { for (let i = swapped.length - 2; i >= 0; i -= 2) swapped[i].geometry = swapped[i + 1]; swapped.length = 0; busy = false; }

// People and whatever else has bones: points close together become one. All who wear the same body share its lists, which are made beside the game; until they are there the original is drawn.
const bodies = new WeakMap(), BOX = [.016, .03, .06, .11];
const folk = g => {
  if (g.groups.length) return copies.set(g, []); if (!g.boundingBox) g.computeBoundingBox(); const at = g.attributes.position, b = g.boundingBox, k = Math.min(1.1, Math.max(b.max.y - b.min.y, b.max.x - b.min.x, b.max.z - b.min.z) / 1.75), Kind = at.count > 65535 ? Uint32Array : Uint16Array; copies.set(g, []);
  let L = bodies.get(at); if (!L) bodies.set(at, L = gatherLater(flat(at), flat(g.attributes.normal), Uint32Array.from(all(g)), BOX.map(s => s * k)).then(L => L.map(ix => new THREE.BufferAttribute(Kind.from(ix), 1)))); L.then(L => copies.set(g, L.map(ix => twin(g, ix))));
};
export function people(scene) { scene.traverse(o => { if (!o.isSkinnedMesh || done.has(o)) return; done.add(o); if (tris(o.geometry) <= 3000) return; if (!copies.has(o.geometry)) folk(o.geometry); steps(o, touch ? [5, 11, 24, 45] : [8, 16, 33, 60], () => [], 2, 1); }); }
// Large sets of one detailed thing, such as the trunks and limbs of trees. Until their copies are there, a moment after the start, the original is drawn.
export function sets(...roots) {
  for (const r of roots) r.traverse(o => { if (!o.isInstancedMesh || o.has || done.has(o) || Array.isArray(o.material) || o.material.alphaTest || o.material.transparent || o.geometry.groups.length || o.geometry.drawRange.count !== Infinity) return; const g = o.geometry, n = tris(g); if (n < 1000 || n > 16000) return; done.add(o); steps(o, [32, 80], () => [], 1, 1);
    if (!copies.has(g)) { copies.set(g, []); thinLater(flat(g.attributes.position), flat(g.attributes.normal), new Uint8Array(g.attributes.position.count), all(g), [.35, .12].map(k => Math.round(n * k))).then(L => copies.set(g, L.map(ix => twin(g, ix)))); } });
}

// Ground: where a square of it is as good as flat, a fan of triangles round its middle does. The edges of the squares stay as they are, so no gap opens, whatever is drawn beside them.
// One list for each of `es`: metres it may be off. Points lie row by row, `nx` in a row, as terrain.js makes them.
function fans(g, nx, es) {
  const ix = g.index.array, P = g.attributes.position.array, y = i => P[i * 3 + 1]; let a0 = 1e9, b0 = 1e9, a1 = 0, b1 = 0; for (let t = 0; t < ix.length; t++) { const i = ix[t], a = i % nx, b = (i - a) / nx; if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b; }
  const W = a1 - a0 + 1, H = b1 - b0 + 1, full = new Uint8Array(W * H), of = new Int32Array(ix.length / 3); for (let t = 0; t < ix.length; t += 3) { const p = ix[t], q = ix[t + 1], r = ix[t + 2]; full[of[t / 3] = (Math.floor(Math.min(p, q, r) / nx) - b0) * W + Math.min(p % nx, q % nx, r % nx) - a0]++; }
  const sizes = [16, 8, 4], off = sizes.map(n => { const D = new Map(), m = n / 2; for (let b = (n - b0 % n) % n; b + n < H; b += n) for (let a = (n - a0 % n) % n; a + n < W; a += n) {
    let ok = true; for (let j = 0; ok && j < n; j++) for (let i = 0; i < n; i++) if (full[(b + j) * W + a + i] !== 2) { ok = false; break; } if (!ok) continue; const c = (b + b0 + m) * nx + a + a0 + m, h = y(c); let far = 0;
    // how high the fan is at (i, j) from its middle: on the line through it to the edge
    for (let j = -m + 1; far <= es.at(-1) && j < m; j++) for (let i = -m + 1; i < m; i++) { const r = Math.max(Math.abs(i), Math.abs(j)); if (!r) continue; const u = i * m / r, v = j * m / r, side = Math.abs(i) >= Math.abs(j), w = side ? v : u, o = Math.min(m - 1, Math.floor(w)), e0 = side ? c + o * nx + u : c + v * nx + o, e1 = side ? e0 + nx : e0 + 1, E = y(e0) + (y(e1) - y(e0)) * (w - o); far = Math.max(far, Math.abs(h + (E - h) * r / m - y(c + j * nx + i))); }
    D.set(b * W + a, far); } return D; });
  return es.map(e => { const F = full.slice(), out = []; sizes.forEach((n, s) => { const m = n / 2; for (const [k, far] of off[s]) { if (far > e || F[k] === 9) continue; for (let j = 0; j < n; j++) F.fill(9, k + j * W, k + j * W + n); const c = (Math.floor(k / W) + b0 + m) * nx + k % W + a0 + m, at = (i, j) => c + (j - m) * nx + i - m; for (let i = 0; i < n; i++) out.push(c, at(0, i), at(0, i + 1), c, at(i, n), at(i + 1, n), c, at(n, i + 1), at(n, i), c, at(i + 1, 0), at(i, 0)); } });
    for (let t = 0; t < ix.length; t += 3) if (F[of[t / 3]] !== 9) out.push(ix[t], ix[t + 1], ix[t + 2]); return out; });
}
// Far off even the edges need not be fine: squares of 32, 16, 8, 4 or 2 cells become two triangles wherever that is no more than `e` metres off, which is also the widest gap beside them.
function plain(ix, y, nx, e) {
  const have = new Uint8Array(ix.reduce((m, i) => i > m ? i : m, 0) + 1), out = []; let left = []; for (let i = 0; i < ix.length;) { const k = ix[i]; if (i + 5 < ix.length && ix[i + 1] === k + nx && ix[i + 2] === k + 1 && ix[i + 3] === k + 1 && ix[i + 4] === k + nx && ix[i + 5] === k + nx + 1) { if (!have[k]) { have[k] = 1; left.push(k); } i += 6; } else { out.push(ix[i], ix[i + 1], ix[i + 2]); i += 3; } }
  const fits = (k, n) => {
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (!have[k + j * nx + i]) return false; const a = y(k), b = y(k + n), c = y(k + n * nx), d = y(k + n * nx + n);
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const s = i / n, t = j / n; if (Math.abs(y(k + j * nx + i) - (s + t <= 1 ? a + (b - a) * s + (c - a) * t : d + (c - d) * (1 - s) + (b - d) * (1 - t))) > e) return false; } return true;
  };
  for (let n = 32; n; n >>= 1) { for (const k of left) if (n === 1 || !(k % nx % n) && !(Math.floor(k / nx) % n) && fits(k, n)) { if (n > 1) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) have[k + j * nx + i] = 0; const q = k + n * nx; out.push(k, q, k + n, k + n, q, q + n); } left = left.filter(k => have[k]); }
  return out;
}
export function ground(mesh) {
  const seen = new Map();
  mesh.traverse(o => { const g = o.geometry; if (!o.isMesh || o.isInstancedMesh || !g.index || tris(g) < 1500 || Array.isArray(o.material) || o.material.transparent || done.has(o)) return; const P = g.attributes.position.array, ix = g.index.array, one = ix[2] === ix[0] + 1, nx = one ? ix[1] - ix[0] : ix[2] - ix[0];      // a tile may begin with either half of a square
    if (nx < 8 || !one && ix[1] !== ix[2] - 1 || P[ix[0] * 3] !== P[(ix[0] + nx) * 3]) return; done.add(o);
    if (!g.boundingSphere) g.computeBoundingSphere(); const c = fans(g, nx, [.006, .03, .1, .45, 1]).map(l => twin(g, l)); copies.set(g, c); if (ix.BYTES_PER_ELEMENT > 2 && Object.values(g.attributes).every(a => a.isBufferAttribute)) { const n = g.attributes.position.count; if (!seen.has(n)) seen.set(n, new Int32Array(n).fill(-1)); alone([g, ...c], seen.get(n)); } steps(o, [-1e9, 60, 220, 700, 1500], () => c, 0, 3); });
}

// Everything else that is made of many triangles, from far away: without the pieces that are too small to see from there (coarse.js). The lists are made one after the other beside the game,
// the largest shapes first. A level without anything left is not drawn at all.
export function distant(keep, ...roots) {
  const jobs = [], seen = new Set(); for (const r of roots) r.traverse(o => {
    const g = o.geometry; if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.stepped || keep(o) || !g?.attributes.position || Array.isArray(o.material) || o.isBatchedMesh) return; const a = g.attributes.position, n = tris(g); if (n < 150 || g.groups.length || g.drawRange.count !== Infinity || Object.keys(g.morphAttributes).length || a.usage !== THREE.StaticDrawUsage || a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array)) return;
    if (!g.boundingSphere) g.computeBoundingSphere(); if (!(g.boundingSphere.radius > 0)) return; if (!seen.has(g)) { seen.add(g); const N = g.attributes.normal; if (N) jobs.push([n, g, a.array, N.isInterleavedBufferAttribute ? N.data.array : N.array, N.isInterleavedBufferAttribute ? N.data.stride : N.itemSize, g.index?.array || null]); } beyond(o); });
  jobs.sort((p, q) => p[0] - q[0]); const next = () => { const J = jobs.pop(); if (!J) return; const [, g, P, N, step, ix] = J; coarseLater(P, N, step, ix).then(L => { let last = null; const C = L.map(l => last = l ? l.length ? twin(g, new THREE.BufferAttribute(l, 1)) : 0 : last); if (C.some(c => c !== null)) copies.set(g, C); next(); }); }; for (let i = 0; i < 6; i++) next();
}
function beyond(o) {
  o.stepped = true; const test = o.intersectsFrustum; o.intersectsFrustum = function (F) {
    const g = this.geometry, c = copies.get(g), s = g.boundingSphere; if (c && s) { const k = this.matrixWorld.getMaxScaleOnAxis(); let d = v.copy(s.center).applyMatrix4(this.matrixWorld).distanceTo(pass.eye) / k - s.radius, l = 0; if (isShade(F) || pass.mirror || isLake()) d = d * 1.6 + 30; while (l < FROM.length && d > FROM[l]) l++; const q = l ? c[l - 1] : null; if (q === 0) return false; if (!test.call(this, F)) return false; if (q) { swapped.push(this, g); this.geometry = q; } return true; } return test.call(this, F);
  };
}
