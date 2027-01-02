// An opening cut through the walls of a finished model: every triangle inside the box goes, those that cross its edge keep the part outside.
import * as THREE from 'three';
// The box around a shape, worked out once.
const boxes = new WeakMap(), boxOf = (G, pos) => { let b = boxes.get(G); if (!b) boxes.set(G, b = new THREE.Box3().setFromBufferAttribute(pos)); return b.isEmpty() ? null : b; };
// Points and the pieces of a shape as plain lists of numbers. Reading them one by one through three.js took most of the time here.
const P0 = new THREE.Vector3();
// Where each point is in the world: [x, y, z, x, y, z, ...]
export function placed(o) {
  const A = o.geometry.attributes.position, n = A.count, e = o.matrixWorld.elements, out = new Float64Array(n * 3), flat = !A.isInterleavedBufferAttribute && !A.normalized && A.itemSize === 3 ? A.array : null;
  for (let i = 0, k = 0; i < n; i++, k += 3) { let x, y, z; if (flat) { x = flat[k]; y = flat[k + 1]; z = flat[k + 2]; } else { P0.fromBufferAttribute(A, i); x = P0.x; y = P0.y; z = P0.z; } const w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]); out[k] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w; out[k + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w; out[k + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w; }
  return out;
}
// A new shape: the points `keep` of G, and behind them the new ones, `more`: { a: [the values of each attribute] }
export function rebuilt(G, names, size, keep, more) {
  const g = new THREE.BufferGeometry(); names.forEach((q, j) => { const S = G.attributes[q], s = size[j], out = new Float32Array((keep.length + more.length) * s), flat = S.isInterleavedBufferAttribute || S.normalized ? null : S.array; let n = 0;
    if (flat) for (let k = 0; k < keep.length; k++) for (let c = 0, i = keep[k] * s; c < s; c++) out[n++] = flat[i + c]; else for (let k = 0; k < keep.length; k++) for (let c = 0; c < s; c++) out[n++] = S.getComponent(keep[k], c);
    for (const p of more) for (let c = 0; c < s; c++) out[n++] = p.a[j][c]; g.setAttribute(q, new THREE.BufferAttribute(out, s)); }); return g;
}
// at: the middle of the opening, world; u: the way along the wall [x, z]; w, y0, y1, near, far: how wide it is, from where to where in height, and how far it reaches before and behind `at` across the wall.
export function cut(root, { at: [ox, oz], u: [ux, uz], w, y0, y1, near, far }) {
  root.updateMatrixWorld(true); const planes = [[0, -w / 2, -1], [0, w / 2, 1], [1, y0, -1], [1, y1, 1], [2, near, -1], [2, far, 1]], P = new THREE.Vector3(); let cuts = 0;
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return; const G = o.geometry, names = Object.keys(G.attributes), pos = G.attributes.position, idx = G.index, n = idx ? idx.count : pos.count, size = names.map(k => G.attributes[k].itemSize), more = [];
    const box = boxOf(G, pos); if (box && planes.some(([a, v, s]) => { for (let c = 0; c < 8; c++) { P.set(box[c & 1 ? 'max' : 'min'].x, box[c & 2 ? 'max' : 'min'].y, box[c & 4 ? 'max' : 'min'].z).applyMatrix4(o.matrixWorld); const x = P.x - ox, z = P.z - oz; if (((a === 0 ? x * ux + z * uz : a === 1 ? P.y : z * ux - x * uz) - v) * s < 1e-4) return false; } return true; })) return;      // nowhere near
    // every point along the wall, in height and across it, and beyond which of the six planes it lies: a triangle with all three beyond the same one stays as it is
    const W = placed(o), out_ = new Uint8Array(pos.count), a0 = -w / 2, a1 = w / 2; for (let k = 0, i = 0; k < W.length; k += 3, i++) { const x = W[k] - ox, z = W[k + 2] - oz; const a = W[k] = x * ux + z * uz, b = W[k + 1], c = W[k + 2] = z * ux - x * uz; out_[i] = (-(a - a0) >= -1e-5 ? 1 : 0) | (a - a1 >= -1e-5 ? 2 : 0) | (-(b - y0) >= -1e-5 ? 4 : 0) | (b - y1 >= -1e-5 ? 8 : 0) | (-(c - near) >= -1e-5 ? 16 : 0) | (c - far >= -1e-5 ? 32 : 0); }
    const ix = idx && !idx.normalized ? idx.array : null, at = t => ix ? ix[t] : idx ? idx.getX(t) : t; let first = 0; while (first < n && out_[at(first)] & out_[at(first + 1)] & out_[at(first + 2)]) first += 3; if (first >= n) return;      // nothing to cut
    const keep = new Uint32Array(n); let kept = 0;
    for (let t = 0; t < n; t += 3) {
      const i0 = at(t), i1 = at(t + 1), i2 = at(t + 2); if (out_[i0] & out_[i1] & out_[i2]) { keep[kept++] = i0; keep[kept++] = i1; keep[kept++] = i2; continue; } const I = [i0, i1, i2], L = I.map(i => [W[i * 3], W[i * 3 + 1], W[i * 3 + 2]]);
      let poly = I.map((i, k) => ({ l: L[k], a: names.map((q, j) => Array.from({ length: size[j] }, (_, c) => G.attributes[q].getComponent(i, c))) })); const out = [];
      for (const [a, v, s] of planes) { if (poly.length < 3) break; const f = p => (p.l[a] - v) * s, x = [], r = []; for (let k = 0; k < poly.length; k++) { const p = poly[k], q = poly[(k + 1) % poly.length], g = f(p), h = f(q); (g > 0 ? x : r).push(p); if (g > 0 !== h > 0) { const m = g / (g - h), mix = (A, B) => A.map((e, c) => e + (B[c] - e) * m), z = { l: mix(p.l, q.l), a: p.a.map((A, j) => mix(A, q.a[j])) }; x.push(z); r.push(z); } } if (x.length > 2) out.push(x); poly = r; }
      if (poly.length < 3) { for (const i of I) keep[kept++] = i; continue; } cuts++; for (const p of out) for (let k = 1; k < p.length - 1; k++) more.push(p[0], p[k], p[k + 1]);
    }
    if (kept === n) return; o.geometry = rebuilt(G, names, size, keep.subarray(0, kept), more);
  });
  return cuts;
}

// The side wall of the north-west entrance, between the big window and the wing beside it: dark glass in a dark frame like the panes across from it, where the model has bricks.
export function glaze(root, { at, u: [ux, uz], y0, y1, long, thick }) {
  const u = [ux, uz], h = y1 - y0, find = n => { let m; root.traverse(o => { if (!m && o.isMesh && o.name.replace(/[._]?\d+$/, '') === n) m = o.material; }); return m; }, glass = find('GlassDark'), frame = find('Metal'), g = new THREE.Group();
  cut(root, { at, u, w: thick + .02, y0, y1: y1 + .1, near: -long / 2 - .02, far: long / 2 + .02 });
  const put = (m, w, H, d, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), m); o.position.set(0, y, z); o.castShadow = o.receiveShadow = true; g.add(o); }, n = 4, t = thick + .03;
  put(glass, thick * .6, h, long - .02, h / 2, 0); for (let i = 0; i <= n; i++) put(frame, t, h, .055, h / 2, (i / n - .5) * (long - .055)); for (const y of [.04, h - .05]) put(frame, t - .006, .09, long - .01, y, 0);
  g.name = 'Side glass'; g.position.set(at[0], y0, at[1]); g.rotation.y = -Math.atan2(uz, ux); root.add(g);
}
