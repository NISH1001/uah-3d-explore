// Many copies of one thing in a single draw call are drawn all of them, even those behind your back and those too far away to throw a shadow here. Cut into parts by
// place, each part is left out when it is out of sight. What is seen stays the same.
import * as THREE from 'three';

// Splits a list of places ([x, z] each) into neighbourhoods of at most `most`; returns lists of numbers.
export function areas(at, most, ids = at.map((_, i) => i)) {
  if (ids.length <= most) return [ids]; const [w, d] = [0, 1].map(k => { let a = Infinity, b = -Infinity; for (const i of ids) { a = Math.min(a, at[i][k]); b = Math.max(b, at[i][k]); } return b - a; }), k = w > d ? 0 : 1; if (!(Math.max(w, d) > 12)) return [ids];
  const s = [...ids].sort((a, b) => at[a][k] - at[b][k]), n = Math.ceil(s.length / most), m = Math.round(s.length * Math.floor((n + 1) / 2) / n); return [...areas(at, most, s.slice(0, m)), ...areas(at, most, s.slice(m))];
}
// How large the largest of the copies is, by a sample of them.
const at = new THREE.Matrix4(); export function reach(o) { let e = 0; for (let i = 0; i < o.count; i += Math.ceil(o.count / 60)) { o.getMatrixAt(i, at); e = Math.max(e, at.getMaxScaleOnAxis() * o.geometry.boundingSphere.radius); } return e; }
const count = g => (g.index ? g.index.count : g.attributes.position.count) / 3;

// For things that never move after they were made: every big set in these groups is replaced by its parts. `tris`: how many triangles are worth a draw call of their own.
export function cells(tris, ...groups) {
  const all = []; for (const g of groups) g.traverse(o => { if (o.isInstancedMesh && o.count > 1 && !o.material.transparent && count(o.geometry) * o.count > tris * 1.5 && !Object.values(o.geometry.attributes).some(a => a.isInstancedBufferAttribute)) all.push(o); });
  for (const o of all) {
    const M = o.instanceMatrix.array, C = o.instanceColor?.array, at = Array.from({ length: o.count }, (_, i) => [M[i * 16 + 12], M[i * 16 + 14]]), parts = areas(at, Math.max(1, Math.floor(tris / count(o.geometry)))); if (parts.length < 2) continue;
    if (!o.boundingSphere) o.computeBoundingSphere(); const whole = { s: o.boundingSphere, e: reach(o) };
    for (const ids of parts) {
      const m = new THREE.InstancedMesh(o.geometry, o.material, ids.length); ids.forEach((i, k) => { m.instanceMatrix.array.set(M.subarray(i * 16, i * 16 + 16), k * 16); }); if (C) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(ids.length * 3), 3); ids.forEach((i, k) => m.instanceColor.array.set(C.subarray(i * 3, i * 3 + 3), k * 3)); }
      m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); m.name = o.name; m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.customDepthMaterial = o.customDepthMaterial; m.onBeforeRender = o.onBeforeRender; m.onBeforeShadow = o.onBeforeShadow; m.visible = o.visible; m.userData = o.userData;
      m.computeBoundingSphere(); m.boundingSphere.radius += .6; m.whole = whole; o.parent.add(m);      // some room for the wind in the leaves
    }
    o.removeFromParent(); o.dispose();
  }
}

// The same for one large mesh, such as the ground: cut into squares that share its points. `size`: metres along a side.
export function tiles(size, ...meshes) {
  for (const o of meshes) {
    const g = o.geometry, ix = g.index?.array, P = g.attributes.position; if (!ix || ix.length < 180000 || g.groups.length || Array.isArray(o.material) || o.material.transparent) continue; const sets = new Map();
    for (let i = 0; i < ix.length; i += 3) { const k = Math.floor(P.getX(ix[i]) / size) * 4096 + Math.floor(P.getZ(ix[i]) / size); let l = sets.get(k); if (!l) sets.set(k, l = []); l.push(ix[i], ix[i + 1], ix[i + 2]); }
    let first = true; for (const l of sets.values()) {
      const t = new THREE.BufferGeometry(), box = new THREE.Box3(), v = new THREE.Vector3(); for (const k in g.attributes) t.setAttribute(k, g.attributes[k]); t.setIndex(new THREE.BufferAttribute(ix.constructor.from(l), 1)); for (const i of l) box.expandByPoint(v.fromBufferAttribute(P, i)); t.boundingBox = box; t.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      if (first) { o.geometry = t; first = false; continue; } const m = new THREE.Mesh(t, o.material); m.name = o.name; m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.onBeforeRender = o.onBeforeRender; m.cell = true; o.add(m);
    }
    o.cell = true;
  }
}

// The other way round for woods far away: each block of trees has a light copy for the distance, a draw call or two for a few hundred triangles. All blocks that are
// far off at the moment go together here, by shape, and are drawn at once.
export class FarWoods {
  constructor(scene) {
    this.sets = new Map(); this.lods = []; const w = new THREE.Matrix4(), s = new THREE.Vector3(); scene.updateMatrixWorld();
    scene.traverse(L => { if (!L.isLOD || L.levels.length < 2) return; const { object: G, distance } = L.levels.at(-1), l = G.children; if (!l.length || !l.every(m => m.isInstancedMesh && !m.castShadow && !m.material.transparent && !m.children.length)) return;
      const vis = []; for (let o = L; o && o !== scene; o = o.parent) vis.push(o); const q = { L, at: s.setFromMatrixPosition(L.matrixWorld).clone(), distance, vis, on: false }; L.updateMatrixWorld(true); this.lods.push(q);
      for (const m of [...l]) { m.updateWorldMatrix(true, false); const k = m.geometry.uuid + m.material.uuid + m.receiveShadow; let S = this.sets.get(k); if (!S) this.sets.set(k, S = { of: m, list: [], n: 0 }); const M = new Float32Array(m.count * 16); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, w); w.premultiply(m.matrixWorld).toArray(M, i * 16); } m.computeBoundingSphere(); const b = m.boundingSphere.clone().applyMatrix4(m.matrixWorld); S.list.push({ q, on: false, b, M, C: m.instanceColor?.array.slice(0, m.count * 3), n: m.count }); S.n += m.count; m.removeFromParent(); m.dispose(); } });
    for (const S of this.sets.values()) { const m = S.mesh = new THREE.InstancedMesh(S.of.geometry, S.of.material, S.n); if (S.of.instanceColor) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(S.n * 3), 3); m.receiveShadow = S.of.receiveShadow; m.onBeforeRender = S.of.onBeforeRender; m.name = S.of.name; m.count = 0; m.visible = false; m.frustumCulled = false; m.cell = true; scene.add(m); }
  }
  update(eye) {
    for (const q of this.lods) q.on = q.at.distanceTo(eye) >= q.distance && q.vis.every(o => o.visible);
    for (const { mesh: m, list } of this.sets.values()) {
      let any = false; for (const e of list) { const on = e.q.on && e.b.center.distanceTo(eye) - e.b.radius < (e.on ? 1250 : 1190); if (on !== e.on) { e.on = on; any = true; } } if (!any) continue;      // beyond that nothing of this size is drawn (afar.js)
      let k = 0; for (const { on, M, C, n } of list) if (on) { m.instanceMatrix.array.set(M, k * 16); if (C) m.instanceColor.array.set(C, k * 3); k += n; } m.count = k; m.visible = k > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}
