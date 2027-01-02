// The front crawl: where the hands go in one stroke, the arms that follow them, and the drops they throw up.
import * as THREE from 'three';
const TAU = Math.PI * 2, v = () => new THREE.Vector3(), H = v(), U = v(), F = v(), X = v(), Y = v(), Z = v(), POLE = v(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), RX = v().set(1, 0, 0);
// One stroke of a hand, seen from its shoulder, in lengths of the arm: when, how far out, towards the head, up out of the water (the swimmer lies face down).
const PATH = [[0, .0, .86, -.06], [.13, .05, .97, -.16], [.28, .14, .7, -.56], [.42, .02, .16, -.74], [.55, .06, -.42, -.6], [.66, .18, -.86, -.12], [.76, .36, -.5, .2], [.88, .3, .3, .26]];
function hand(p, out) {
  const n = PATH.length; let i = n - 1; while (PATH[i][0] > p) i--; const at = k => { const q = PATH[(k + n) % n], w = Math.floor(k / n); return [q[0] + w, q[1], q[2], q[3]]; }, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], h = c[0] - b[0], t = (p - b[0]) / h, t2 = t * t, t3 = t2 * t;
  return out.fromArray([1, 2, 3].map(k => (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * h * (c[k] - a[k]) / (c[0] - a[0]) + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * h * (d[k] - b[k]) / (d[0] - b[0])));
}
const put = (R, n, q, k) => { const b = R.bones[n]; Q2.copy(b.p).invert().multiply(q).multiply(b.p).multiply(b.rest); b.o.quaternion.slerp(Q2, k); };
// Lays an arm along its stroke, `k` 0 to 1 over the pose it has. `p` is the stroke, 0 to 1 from the hand going in; `d` -1 left, 1 right.
export function crawlArm(R, s, d, p, k) {
  const L1 = R.armUp ||= R.bones.foreR.o.position.length(), L2 = L1 * .96; hand(p, H); H.set(H.x * d, H.y, H.z).multiplyScalar(L1 + L2);
  const D = Math.min(L1 + L2 - .003, Math.max(.12, H.length())); H.normalize(); POLE.set(.75 * d, .15, .85); POLE.addScaledVector(H, -POLE.dot(H)).normalize();
  const x = (L1 * L1 - L2 * L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - x * x)); U.copy(H).multiplyScalar(x).addScaledVector(POLE, h).normalize(); F.copy(H).multiplyScalar(D).addScaledVector(U, -L1).normalize();      // upper arm, forearm
  const bend = Math.acos(Math.max(-1, Math.min(1, U.dot(F)))); Y.copy(U).negate(); Z.copy(F).addScaledVector(U, -F.dot(U)); if (Z.lengthSq() < 1e-6) Z.copy(POLE).negate(); Z.normalize().negate(); X.crossVectors(Y, Z); put(R, 'arm' + s, Q.setFromRotationMatrix(M.makeBasis(X, Y, Z)), k); put(R, 'fore' + s, Q.setFromAxisAngle(RX, bend), k);
}
// How far the body is rolled, for the stroke `p` of the right arm: the shoulder of the arm in the air is up.
export const rolled = p => -.62 * Math.cos(TAU * (p - .84));
// How far the face is turned to the side for air: with the right arm in the air, every other stroke.
export const breath = (p, n) => n % 2 ? 0 : Math.exp(-(((p - .8) / .11) ** 2));

// Drops of water: thrown up, they fall back and are gone.
export class Spray {
  constructor(scene, n = 160) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3).fill(-999); this.v = new Float32Array(n * 3); this.a = new Float32Array(n); this.s = new Float32Array(n); this.y = new Float32Array(n);
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('a', new THREE.BufferAttribute(this.a, 1)); g.setAttribute('s', new THREE.BufferAttribute(this.s, 1));
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(1, 1, 1) }, px: { value: 700 } }, vertexShader: 'attribute float a,s;varying float A;uniform float px;void main(){A=a;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(s*px*projectionMatrix[1][1]/-m.z,1.,40.);}', fragmentShader: 'varying float A;uniform vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,A*(1.-smoothstep(.25,1.,r)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 3; scene.add(this.mesh);
  }
  // `n` drops from a place at the surface, thrown `up` metres a second at most, carried along with vx, vz
  burst(x, y, z, n, high, wide, vx = 0, vz = 0) { for (; n-- > 0;) { const k = this.i = (this.i + 1) % this.n, j = k * 3, b = Math.random() * TAU, r = Math.sqrt(Math.random()); this.p[j] = x + Math.cos(b) * r * .07; this.p[j + 1] = y + .01; this.p[j + 2] = z + Math.sin(b) * r * .07; this.v[j] = vx + Math.cos(b) * r * wide; this.v[j + 1] = high * (.35 + .65 * Math.random()); this.v[j + 2] = vz + Math.sin(b) * r * wide; this.a[k] = .5 + .4 * Math.random(); this.s[k] = .008 + .02 * Math.random() ** 2; this.y[k] = y; } this.mesh.visible = true; }
  step(dt, light) {
    if (!this.mesh.visible) return; let live = 0; for (let k = 0; k < this.n; k++) { if (this.a[k] <= 0) continue; const j = k * 3; this.v[j + 1] -= 9.81 * dt; for (let q = 0; q < 3; q++) this.p[j + q] += this.v[j + q] * dt; if (this.p[j + 1] < this.y[k] - .02) this.a[k] = 0; else live++; }
    if (light) this.mesh.material.uniforms.c.value.copy(light); this.g.attributes.position.needsUpdate = this.g.attributes.a.needsUpdate = this.g.attributes.s.needsUpdate = true; this.mesh.visible = live > 0;
  }
}
