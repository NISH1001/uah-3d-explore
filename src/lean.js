import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { areas } from './cells.js';

// Fewer, bigger pieces: everything in a fixed group that shares a look is drawn in one go. Run it after the colliders are made.
export function bake(root, skip = []) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), sets = new Map(), M = new THREE.Matrix4();
  const walk = o => { if (skip.includes(o)) return; if (o.isMesh) take(o); for (const c of o.children) walk(c); };
  const take = o => { const m = o.material; if (o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(m) || m.transparent || !o.visible || o.children.length) return; M.multiplyMatrices(inv, o.matrixWorld); if (M.determinant() < 0) return;
    const tex = ['map', 'normalMap', 'roughnessMap', 'bumpMap', 'aoMap', 'emissiveMap', 'alphaMap', 'metalnessMap'].map(k => m[k]?.uuid || '').join(), id = [m.type, m.color?.getHex(), m.emissive?.getHex(), m.emissiveIntensity, m.roughness, m.metalness, m.side, m.alphaTest, m.flatShading, m.vertexColors, m.envMapIntensity, tex, m.customProgramCacheKey(), o.castShadow, o.receiveShadow, o.renderOrder].join('|');
    let g = o.geometry.clone(); if (g.index) g = g.toNonIndexed(); g.applyMatrix4(M); const n = g.attributes.position.count; if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', ...(m.vertexColors ? ['color'] : [])].includes(k)) g.deleteAttribute(k);
    if (!sets.has(id)) sets.set(id, []); sets.get(id).push({ o, g }); };
  walk(root); for (const l of sets.values()) { if (l.length < 2) continue; const g = mergeGeometries(l.map(e => e.g)); if (!g) continue; const a = l[0].o, m = new THREE.Mesh(g, a.material); m.castShadow = a.castShadow; m.receiveShadow = a.receiveShadow; m.renderOrder = a.renderOrder; l.forEach(e => e.o.removeFromParent()); root.add(m); }
}

// A light copy of a model for the distance: points closer together than `s` metres become one.
export function coarse(g, s) {
  const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, ix = g.index, n = ix ? ix.count : P.count, ids = new Map(), sum = [], of = new Int32Array(P.count).fill(-1);
  const at = i => { if (of[i] >= 0) return of[i]; const k = `${Math.round(P.getX(i) / s)},${Math.round(P.getY(i) / s)},${Math.round(P.getZ(i) / s)},${Math.round(N.getX(i))},${Math.round(N.getY(i))},${Math.round(N.getZ(i))}`; let v = ids.get(k); if (v === undefined) { ids.set(k, v = sum.length); sum.push([0, 0, 0, 0, 0, 0, 0, C?.getX(i) ?? 0, C?.getY(i) ?? 0, C?.getZ(i) ?? 0]); } const q = sum[v]; q[0]++; q[1] += P.getX(i); q[2] += P.getY(i); q[3] += P.getZ(i); q[4] += N.getX(i); q[5] += N.getY(i); q[6] += N.getZ(i); return of[i] = v; };
  const key = i => `${Math.round(P.getX(i) / s)},${Math.round(P.getY(i) / s)},${Math.round(P.getZ(i) / s)}`, out = [], seen = new Set(); for (let i = 0; i < n; i += 3) { const [a, b, c] = [0, 1, 2].map(j => ix ? ix.getX(i + j) : i + j), A = key(a), B = key(b), D = key(c); if (A === B || B === D || A === D) continue; const f = [at(a), at(b), at(c)], t = [...f].sort((x, y) => x - y).join(); if (seen.has(t)) continue; seen.add(t); out.push(...f); }
  const cell = new Map(); sum.forEach(q => { const k = [1, 2, 3].map(j => Math.round(q[j] / q[0] / s)).join(); if (!cell.has(k)) cell.set(k, [0, 0, 0, 0]); const c = cell.get(k); c[0] += q[0]; for (let j = 1; j < 4; j++) c[j] += q[j]; q.c = c; });   // both sides of an edge move together, so no cracks open up
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(sum.flatMap(q => [q.c[1] / q.c[0], q.c[2] / q.c[0], q.c[3] / q.c[0]]), 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(sum.flatMap(q => { const L = Math.hypot(q[4], q[5], q[6]) || 1; return [q[4] / L, q[5] / L, q[6] / L]; }), 3)); if (C) G.setAttribute('color', new THREE.Float32BufferAttribute(sum.flatMap(q => q.slice(7)), 3)); G.setIndex(out); return G;
}

// Parked cars: full detail beside you, the light copy further off. `range` drops the ones beyond it (phones).
export class Parked {
  constructor(fleets, scene, close, range = 1e9) {
    this.close = close; this.range = range; this.rows = []; const low = new Map(), light = (g, s) => { if (!low.has(g)) low.set(g, coarse(g, s)); return low.get(g); };
    for (const f of fleets) { const all = new THREE.Sphere(), box = new THREE.Box3(); f.cars.forEach(c => box.expandByPoint(new THREE.Vector3(c.x, 0, c.z))); box.getBoundingSphere(all); all.radius += 12;
      for (const [list, s] of [...Object.values(f.sets).map(l => [l, .13]), [f.wheels, .1]]) for (const m of list) {
        const g = light(m.geometry, s), mat = m.instanceMatrix.array.slice(), col = m.instanceColor?.array.slice(), n = m.count, at = Array.from({ length: n }, (_, i) => [mat[i * 16 + 12], mat[i * 16 + 14]]), parts = areas(at, range < 100 ? n : Math.ceil(40000 / (g.index.count / 3))), part = new Uint16Array(n); parts.forEach((ids, k) => { for (const i of ids) part[i] = k; });      // far cars in groups by place, so that those out of sight cost nothing
        const L = parts.map(ids => { const q = new THREE.InstancedMesh(g, m.material, ids.length); if (col) q.setColorAt(0, new THREE.Color()); q.castShadow = m.castShadow; q.receiveShadow = m.receiveShadow; q.whole = { s: all }; scene.add(q); if (parts.length < 2) q.boundingSphere = all; else { box.makeEmpty(); for (const i of ids) box.expandByPoint(new THREE.Vector3(at[i][0], mat[i * 16 + 13], at[i][1])); q.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); q.boundingSphere.radius += 4; } return q; });
        m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), close + 8); m.frustumCulled = true; this.rows.push({ m, L, part, k: L.map(() => 0), mat, col, n }); } }
  }
  update(p) {
    if (this.x !== undefined && Math.hypot(p.x - this.x, p.z - this.z) < 3) return; this.x = p.x; this.z = p.z;
    for (const { m, L, part, k: K, mat, col, n } of this.rows) { let a = 0; K.fill(0); for (let i = 0; i < n; i++) { const o = i * 16, d = Math.hypot(mat[o + 12] - p.x, mat[o + 14] - p.z); if (d > this.range) continue; const near = d < this.close, t = near ? m : L[part[i]], k = near ? a++ : K[part[i]]++; t.instanceMatrix.array.set(mat.subarray(o, o + 16), k * 16); if (col) t.instanceColor.array.set(col.subarray(i * 3, i * 3 + 3), k * 3); }
      m.boundingSphere.center.set(p.x, 0, p.z); const show = (t, k) => { t.count = k; t.visible = k > 0; if (k) { t.instanceMatrix.needsUpdate = true; if (col) t.instanceColor.needsUpdate = true; } }; show(m, a); L.forEach((t, i) => show(t, K[i])); }
  }
}
