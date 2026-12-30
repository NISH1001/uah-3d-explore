// A hand closed round a remote, in the look of the figure it belongs to: ink with stars in it, and a cream line round every finger. The remote lies along -z, its keys up; the thumb finds the key and presses.
import * as THREE from 'three';
import { outlineRes } from './character.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), Z = V(0, 0, 1), A = V(), B = V(), C = V(), D = V(), Q = new THREE.Quaternion(), BASE = V(.031, -.006, .03), KEYS = { 0: V(.009, .0262, -.041), 1: V(.001, .0262, -.018), '-1': V(.001, .0262, -.004) }, UPPER = .05, LOWER = .044;
export class Grip {
  constructor() {
    const g = this.g = new THREE.Group(); g.visible = false; this.own = []; this.key = KEYS[1].clone(); this.skin = [];
    this.line = new THREE.MeshBasicMaterial({ color: 0xffe6cc, side: THREE.BackSide, toneMapped: false }); this.line.onBeforeCompile = s => { s.uniforms.uRes = outlineRes; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uRes;').replace('#include <project_vertex>', '#include <project_vertex>\nvec3 vn=normalize(normalMatrix*normal);vec2 on=vn.xy/max(length(vn.xy),1e-4);gl_Position.xy+=on*3.4*clamp(2.4/gl_Position.w,.5,1.)/uRes*gl_Position.w;'); };
    this.plain = new THREE.MeshBasicMaterial({ color: 0x0b0814 }); const put = geo => { const m = new THREE.Mesh(geo, this.plain), h = new THREE.Mesh(geo, this.line), o = new THREE.Group(); m.frustumCulled = h.frustumCulled = false; o.add(m, h); g.add(o); this.own.push(geo); this.skin.push(m); return o; };
    const lump = (p, r) => { const s = new THREE.SphereGeometry(1, 20, 14); s.scale(...r); s.translate(...p); return s; };
    put(lump([.008, -.021, .018], [.031, .016, .056]));      // palm
    put(lump([.027, -.014, .03], [.014, .016, .034]));      // the ball of the thumb
    [[-.035, .0084], [-.0165, .009], [.0025, .0087], [.0205, .0076]].forEach(([z, r], i) => { const top = i === 3 ? .02 : .0245, c = new THREE.CatmullRomCurve3([V(.026, -.02, z + .004), V(.006, -.0125, z), V(-.019, -.0085, z), V(-.0315, .003, z), V(-.0285, .0175, z), V(-.017, top, z)]), geo = new THREE.TubeGeometry(c, 22, r, 12), end = new THREE.SphereGeometry(r, 12, 10); put(geo); const e = put(end); e.position.copy(c.getPoint(1)); });
    const bone = (r, s, l) => put(limb(r, s, l)); this.a = bone(.0112, .0096, UPPER); this.b = bone(.0096, .0086, LOWER);
    this.arm = put(limb(.027, .046, 1, true)); this.arm.visible = false;
  }
  // Wears what the figure is made of.
  dress(rig) { if (this.worn || !rig) return; let ink = null; rig.root.traverse(o => { if (!ink && o.isSkinnedMesh && !o.name.startsWith('Eyes') && o.material.side !== THREE.BackSide) ink = o.material; }); if (ink) { this.worn = true; for (const m of this.skin) m.material = ink; } }
  // R: the remote; side: 1 the right hand; roll: 1 from above, as you pick something up, 0 from below, as you hold it; down: how far the thumb has pressed; what: which key.
  pose(R, side, roll, down, what, dt) {
    const g = this.g; g.position.copy(R.position); g.quaternion.copy(R.quaternion).multiply(Q.setFromAxisAngle(Z, side * roll * 2.5)); g.scale.set(side, 1, 1); if (roll > 0) { A.set(0, .008, 0).applyQuaternion(R.quaternion); B.set(0, .008, 0).applyQuaternion(g.quaternion); g.position.add(A).sub(B); }
    this.key.lerp(KEYS[what] || KEYS[1], 1 - Math.exp(-30 * dt)); C.copy(this.key); C.y += .009 * (1 - down); D.subVectors(C, BASE); const far = Math.min(D.length(), (UPPER + LOWER) * .995), x = (UPPER * UPPER - LOWER * LOWER + far * far) / (2 * far), off = Math.sqrt(Math.max(0, UPPER * UPPER - x * x)); D.normalize(); A.set(.3, 1, .15); A.addScaledVector(D, -A.dot(D)).normalize(); B.copy(BASE).addScaledVector(D, x).addScaledVector(A, off); C.copy(BASE).addScaledVector(D, far); along(this.a, BASE, B); along(this.b, B, C);
  }
  // The arm up to a point (in the space of the room), or none.
  sleeve(to, on) { this.arm.visible = on; if (!on) return; const g = this.g; g.updateMatrix(); A.copy(to).applyMatrix4(M.copy(g.matrix).invert()); B.set(.012, -.021, .058); along(this.arm, B, A); this.arm.scale.y = A.distanceTo(B); }
  palm(out) { return this.g.localToWorld(out.set(.008, -.018, .0)); }
  dispose() { for (const o of this.own) o.dispose(); this.line.dispose(); this.plain.dispose(); }
}
const M = new THREE.Matrix4();
function along(o, a, b) { o.position.copy(a); o.quaternion.setFromUnitVectors(Y, D2.subVectors(b, a).normalize()); }
const D2 = V();
// A limb from the origin upward, rounded at both ends; r and s: how thick it is there.
function limb(r, s, l, flat) { const P = [], N = 6; if (flat) { for (let i = 0; i <= N; i++) { const a = i / N * Math.PI / 2; P.push(new THREE.Vector2(r * Math.sin(a), -.03 * Math.cos(a))); } P.push(new THREE.Vector2((r + s) / 2, l * .4), new THREE.Vector2(s, l)); } else { for (let i = 0; i <= N; i++) { const a = i / N * Math.PI / 2; P.push(new THREE.Vector2(r * Math.sin(a), -r * Math.cos(a))); } for (let i = 0; i <= N; i++) { const a = i / N * Math.PI / 2; P.push(new THREE.Vector2(s * Math.cos(a), l + s * Math.sin(a))); } } return new THREE.LatheGeometry(P, 16); }
