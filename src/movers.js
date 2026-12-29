// Light things in a room that give way: each has its own weight, and whoever walks into one pushes it where they touch it. What stands jammed against a wall lets you step over it.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
const num = (v, lo, hi) => { v = +v; if (!(v >= lo && v <= hi)) throw Error('room'); return v; }, Y = new THREE.Vector3(0, 1, 0);

// What the room file says about them: { at: [right, in], turn, body: [width, height, length], round: 1 an upright cylinder, 2 one lying along its width, kg, grab: [half width, half length, height, how far its middle is off along the width] all of it lies in }
export const read = list => (Array.isArray(list) ? list : []).slice(0, 20).map(m => ({ u: num(m.at[0], -30, 30), d: num(m.at[1], -30, 30), a: num(m.turn || 0, -7, 7), w: num(m.body[0], .02, 3), h: num(m.body[1], .02, 3), l: num(m.body[2], .02, 3), round: num(m.round || 0, 0, 2), kg: num(m.kg, .05, 60), G: m.grab.map(v => num(v, -3, 3)), meshes: [] }));
const local = (m, u, d) => { const x = u - m.u, y = d - m.d, c = Math.cos(m.a), s = Math.sin(m.a); return [x * c + y * s, -x * s + y * c]; };
export const within = (m, u, y, d) => { const [x, z] = local(m, u, d); return Math.abs(x - (m.G[3] || 0)) < m.G[0] && Math.abs(z) < m.G[1] && y > -.05 && y < m.G[2]; };

// Takes their triangles out of a model: only pieces that lie in the box as a whole, so that the floor and the carpet stay. P: corners [right, up, -in]; at: the same as whole numbers. Returns which triangles are gone.
export function cut(movers, P, at, tri, uv, M) {
  const gone = new Uint8Array(tri.length / 3), key = j => at[j * 3] + at[j * 3 + 1] * 65536 + at[j * 3 + 2] * 4294967296;
  for (const m of movers) {
    const up = new Map(), find = k => { let r = k; while (up.get(r) !== r) r = up.get(r); while (up.get(k) !== r) { const n = up.get(k); up.set(k, r); k = n; } return r; }, bad = new Set(), T = [];
    for (let i = 0; i < tri.length; i += 3) { let n = 0; const J = [tri[i], tri[i + 1], tri[i + 2]]; for (const j of J) if (within(m, P[j * 3], P[j * 3 + 1], -P[j * 3 + 2])) n++; if (!n || gone[i / 3]) continue; T.push(i); const K = J.map(key); for (const k of K) if (!up.has(k)) up.set(k, k); const r = find(K[0]); up.set(find(K[1]), r); up.set(find(K[2]), r); if (n < 3) bad.add(K[0]); }
    const no = new Set([...bad].map(find)), mine = T.filter(i => !no.has(find(key(tri[i])))); if (!mine.length) continue;
    const A = new Float32Array(mine.length * 9), U = new Uint16Array(mine.length * 6), c = Math.cos(m.a), s = Math.sin(m.a); let q = 0; for (const i of mine) { gone[i / 3] = 1; for (let k = 0; k < 3; k++, q++) { const j = tri[i + k], [x, z] = local(m, P[j * 3], -P[j * 3 + 2]); A[q * 3] = x; A[q * 3 + 1] = P[j * 3 + 1] - m.h / 2; A[q * 3 + 2] = -z; U[q * 2] = uv[j * 2]; U[q * 2 + 1] = uv[j * 2 + 1]; } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(A, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); m.meshes.push(new THREE.Mesh(G, M));
  }
  return gone;
}

let soft = null; const shade = () => { if (soft) return soft; const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), g = q.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(30,22,14,.5)'); g.addColorStop(.6, 'rgba(30,22,14,.26)'); g.addColorStop(1, 'rgba(30,22,14,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); return soft = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }); };
// Sets one down in the world. g, q0: where the room stands and how it is turned. Where it was left it stays.
export function put(m, physics, g, q0) {
  const it = new THREE.Group(); for (const o of m.meshes) it.add(o); if (!m.pos) { m.pos = new THREE.Vector3(m.u, m.h / 2 + .003, -m.d).applyQuaternion(q0).add(g.position); m.q = q0.clone().multiply(new THREE.Quaternion().setFromAxisAngle(Y, m.a)); m.home = [m.pos.clone(), m.q.clone()]; } it.position.copy(m.pos); it.quaternion.copy(m.q);
  const R = RAPIER, b = physics.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(m.pos.x, m.pos.y, m.pos.z).setRotation({ x: m.q.x, y: m.q.y, z: m.q.z, w: m.q.w }).setCcdEnabled(true).setLinearDamping(.6).setAngularDamping(m.round === 2 ? 5 : 1.6)), e = .02, D = m.round === 1 ? R.ColliderDesc.cylinder(m.h / 2 + e, m.w / 2) : m.round === 2 ? R.ColliderDesc.cylinder(m.w / 2, m.h / 2 + e).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }) : R.ColliderDesc.cuboid(m.w / 2, m.h / 2 + e, m.l / 2);      // e: the solid floor lies that much below the drawn one
  physics.world.createCollider(D.setMass(m.kg).setFriction(.55).setRestitution(.12).setCollisionGroups(0xfffffffe), b);      // not against your own capsule: that would throw it out of the way at once; push() does it instead
  const s = new THREE.Mesh(new THREE.PlaneGeometry(m.w * 1.35 + .1, m.l * 1.35 + .1).rotateX(-Math.PI / 2), shade()), item = { mesh: it, b, r: m.h / 2, buoy: 1, kick: false, life: Infinity, wet: 0, cool: 0, mover: m, floor: g.position.y, a: m.pos.clone(), c: m.pos.clone(), qa: m.q.clone(), qc: m.q.clone(), shade: s }; s.renderOrder = 1; physics.items.push(item); physics.scene.add(it, s); return item;
}
export function take(item, physics) { const m = item.mover; m.pos = item.c.clone(); m.q = item.qc.clone(); physics.world.removeRigidBody(item.b); physics.scene.remove(item.mesh, item.shade); item.shade.geometry.dispose(); const i = physics.items.indexOf(item); if (i >= 0) physics.items.splice(i, 1); }

const p_ = new THREE.Vector3(), q_ = new THREE.Quaternion(), n_ = new THREE.Vector3(), f_ = new THREE.Vector3();
// Somebody at x, z with the speed vx, vz walks against it. r: how wide they are, strength: in newton. Returns how much it holds them up, 0 to 1.
export function push(it, y, x, z, vx, vz, r, strength, dt) {
  const m = it.mover, b = it.b, v = Math.hypot(vx, vz); if (v < .15) return 0; const t = b.translation(), w = b.rotation(); if (Math.abs(t.y - y) > 1.2 || Math.hypot(t.x - x, t.z - z) > r + Math.hypot(m.w, m.l) / 2 + .1) return 0;
  q_.set(w.x, w.y, w.z, w.w); p_.set(x, t.y, z).sub(t).applyQuaternion(q_.clone().invert()); p_.set(THREE.MathUtils.clamp(p_.x, -m.w / 2, m.w / 2), THREE.MathUtils.clamp(p_.y, -m.h / 2, m.h / 2), THREE.MathUtils.clamp(p_.z, -m.l / 2, m.l / 2)).applyQuaternion(q_).add(t);
  n_.set(p_.x - x, 0, p_.z - z); let d = n_.length(); if (d > r) return 0; if (d < .03) { n_.set(t.x - x, 0, t.z - z); if (n_.lengthSq() < .001) n_.set(vx, 0, vz); n_.normalize(); } else n_.divideScalar(d); const go = vx * n_.x + vz * n_.z; if (go < .05) return 0;
  const o = b.angvel(), l = b.linvel(), rx = p_.x - t.x, rz = p_.z - t.z, now = (l.x + o.y * rz) * n_.x + (l.z - o.y * rx) * n_.z, light = 4 / (4 + m.kg), want = go * (1 + (v > 3.2 ? .7 * light : .08)) + .15, arm = rx * n_.z - rz * n_.x, I = m.kg * (m.w * m.w + m.l * m.l) / 12, k = 1 / (1 / m.kg + arm * arm / I), J = Math.min(strength * dt, Math.max(0, want - now) * k);
  if (J > 0) { f_.copy(n_).multiplyScalar(J); if (v > 3.2 && it.cool < 0) { it.cool = .6; b.applyImpulse({ x: 0, y: m.kg * 2.1 * light, z: 0 }, true); }      // running: the light ones hop
    b.applyImpulseAtPoint(f_, { x: p_.x, y: t.y - m.h * .1, z: p_.z }, true); } return Math.min(1, m.kg / 30) * go / v;
}
