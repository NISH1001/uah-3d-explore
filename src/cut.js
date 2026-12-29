// An opening cut through the walls of a finished model: every triangle inside the box goes, those that cross its edge keep the part outside.
import * as THREE from 'three';
// The box around a shape, worked out once.
const boxes = new WeakMap(), boxOf = (G, pos) => { let b = boxes.get(G); if (!b) boxes.set(G, b = new THREE.Box3().setFromBufferAttribute(pos)); return b.isEmpty() ? null : b; };
// at: the middle of the opening, world; u: the way along the wall [x, z]; w, y0, y1, near, far: how wide it is, from where to where in height, and how far it reaches before and behind `at` across the wall.
export function cut(root, { at: [ox, oz], u: [ux, uz], w, y0, y1, near, far }) {
  root.updateMatrixWorld(true); const planes = [[0, -w / 2, -1], [0, w / 2, 1], [1, y0, -1], [1, y1, 1], [2, near, -1], [2, far, 1]], P = new THREE.Vector3(); let cuts = 0;
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return; const G = o.geometry, names = Object.keys(G.attributes), pos = G.attributes.position, idx = G.index, n = idx ? idx.count : pos.count, size = names.map(k => G.attributes[k].itemSize), keep = [], more = [];
    const box = boxOf(G, pos); if (box && planes.some(([a, v, s]) => { for (let c = 0; c < 8; c++) { P.set(box[c & 1 ? 'max' : 'min'].x, box[c & 2 ? 'max' : 'min'].y, box[c & 4 ? 'max' : 'min'].z).applyMatrix4(o.matrixWorld); const x = P.x - ox, z = P.z - oz; if (((a === 0 ? x * ux + z * uz : a === 1 ? P.y : z * ux - x * uz) - v) * s < 1e-4) return false; } return true; })) return;      // nowhere near
    const spot = new Float64Array(9), away = () => { for (const [a, v, s] of planes) if ((spot[a] - v) * s >= -1e-5 && (spot[a + 3] - v) * s >= -1e-5 && (spot[a + 6] - v) * s >= -1e-5) return true; return false; };
    const local = i => { P.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); const x = P.x - ox, z = P.z - oz; return [x * ux + z * uz, P.y, z * ux - x * uz]; };
    for (let t = 0; t < n; t += 3) {
      const i0 = idx ? idx.getX(t) : t, i1 = idx ? idx.getX(t + 1) : t + 1, i2 = idx ? idx.getX(t + 2) : t + 2; for (let k = 0; k < 3; k++) { P.fromBufferAttribute(pos, k === 0 ? i0 : k === 1 ? i1 : i2).applyMatrix4(o.matrixWorld); const x = P.x - ox, z = P.z - oz; spot[k * 3] = x * ux + z * uz; spot[k * 3 + 1] = P.y; spot[k * 3 + 2] = z * ux - x * uz; }
      if (away()) { keep.push(i0, i1, i2); continue; } const I = [i0, i1, i2], L = I.map(local);
      let poly = I.map((i, k) => ({ l: L[k], a: names.map((q, j) => Array.from({ length: size[j] }, (_, c) => G.attributes[q].getComponent(i, c))) })); const out = [];
      for (const [a, v, s] of planes) { if (poly.length < 3) break; const f = p => (p.l[a] - v) * s, x = [], r = []; for (let k = 0; k < poly.length; k++) { const p = poly[k], q = poly[(k + 1) % poly.length], g = f(p), h = f(q); (g > 0 ? x : r).push(p); if (g > 0 !== h > 0) { const m = g / (g - h), mix = (A, B) => A.map((e, c) => e + (B[c] - e) * m), z = { l: mix(p.l, q.l), a: p.a.map((A, j) => mix(A, q.a[j])) }; x.push(z); r.push(z); } } if (x.length > 2) out.push(x); poly = r; }
      if (poly.length < 3) { keep.push(...I); continue; } cuts++; for (const p of out) for (let k = 1; k < p.length - 1; k++) more.push(p[0], p[k], p[k + 1]);
    }
    if (keep.length === n) return; const g = new THREE.BufferGeometry(); names.forEach((q, j) => { const A = [], S = G.attributes[q]; for (const i of keep) for (let c = 0; c < size[j]; c++) A.push(S.getComponent(i, c)); for (const p of more) A.push(...p.a[j]); g.setAttribute(q, new THREE.Float32BufferAttribute(A, size[j])); }); o.geometry = g;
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
