import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Herd, STEPS, light, look, pick } from './herd.js';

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

// Parked cars: full detail beside you, lighter ones further off (herd.js). `range` drops the ones beyond it.
export class Parked {
  constructor(fleets, scene, range = 1e9) {
    this.range = range; this.rows = []; this.kinds = []; const paint = look([.5, .25]), inv = new THREE.Matrix4(), at = new THREE.Matrix4();
    for (const f of fleets) { const row = (m, r) => { const q = { m, mat: m.instanceMatrix.array.slice(), col: m.instanceColor?.array.slice(), n: m.count }; pick(m, q.mat, q.col, r, r > 1 ? .8 : 0); m.all = q.mat; this.rows.push(q); return q; }, W = f.wheels.map(m => row(m, .5)), dark = f.wheels[0].castShadow || Object.values(f.sets).flat().some(m => m.castShadow); for (const m of f.wheels) m.castShadow = false;
      for (const k in f.sets) { const cars = f.cars.filter(c => c.kind === k), R = f.sets[k].map(m => row(m, 3.4)), P = R.find(q => q.col), c = cars[0]; inv.fromArray(R[0].mat, c.i * 16).invert(); for (const { m } of R) m.castShadow = false;
        const shapes = light(f, k, [0, 1, 2, 3].map(j => at.fromArray(W[0].mat, (c.n * 4 + j) * 16).premultiply(inv).clone())); this.kinds.push({ f, cars, R, W, D: new Float64Array(cars.length), herd: new Herd(scene, shapes, paint, R[0].mat, P.col, cars.length, dark) }); } }
  }
  update(p) {
    if (this.x !== undefined && Math.hypot(p.x - this.x, p.z - this.z) < 2) return; const moved = this.x === undefined; this.x = p.x; this.z = p.z; const wheels = new Map();
    for (const { f, cars, R, W, D, herd } of this.kinds) { const mat = R[0].mat, near = []; if (!wheels.has(f)) wheels.set(f, [W, []]); for (let i = 0; i < D.length; i++) { const d = D[i] = Math.hypot(mat[i * 16 + 12] - p.x, mat[i * 16 + 14] - p.z); if (d < STEPS[0]) { near.push(i); const n = cars[i].n * 4; wheels.get(f)[1].push(n, n + 1, n + 2, n + 3); } }
      herd.sort(D, this.range, moved); for (const { m } of R) { m.list = near; m.fresh ||= moved; m.visible = near.length > 0; m.boundingSphere.center.set(p.x, 0, p.z); } }
    for (const [W, L] of wheels.values()) for (const { m } of W) { m.list = L; m.fresh ||= moved; m.visible = L.length > 0; m.boundingSphere.center.set(p.x, 0, p.z); }
  }
}
