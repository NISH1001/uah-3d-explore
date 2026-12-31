// What stands wholly behind something else is not drawn. After the solid things of a picture are there, the graphics chip is asked for the box round each piece whether any dot of it
// would show. Only a piece it has said "nothing" about twice is left out; it is asked about again every other frame, and drawn from the moment one dot of its box shows.
// The answers come a frame or two late, so each box has some room round it: the more, the faster you move and the further away it is. What has just come into the direction you look,
// and everything after a jump to another place, is drawn at once. Only your own picture is concerned: shadows, lakes and mirrors draw what they need by themselves.
import * as THREE from 'three';

const at = new WeakMap(), S = new THREE.Sphere(), v = new THREE.Vector3(), B = new THREE.Box3(), ASK = 0x8d6a;      // ANY_SAMPLES_PASSED_CONSERVATIVE
const F = new THREE.Frustum(), P4 = new THREE.Matrix4(), T = new THREE.Quaternion();
const NONE = THREE.Object3D.prototype;      // what has a call of its own before or after it is drawn is always drawn; the squares of ground and roads only carry a copy of the empty one (cells.js)
let me = null;
const test = THREE.Frustum.prototype.intersectsObject; THREE.Frustum.prototype.intersectsObject = function (o) { return test.call(this, o) && (!me || me.shows(o)); };

export class Hidden {
  constructor({ renderer, scene, camera, not = [] }) {
    Object.assign(this, { renderer, scene, camera, gl: renderer.getContext(), n: 0, list: [], wait: [], spare: [], eye: new THREE.Vector3(1e9), way: new THREE.Quaternion(), spin: 0, pace: 0, gone: 0, off: false }); this.not = new Set(not);
    // Its first draw, of nothing, leaves the program and the shape of a box ready on the chip; then each question is one number block and one draw. It comes after all solid things and before all glass.
    const m = this.mark = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, colorWrite: false, side: THREE.DoubleSide, uniforms: { box: { value: new THREE.Matrix4().makeScale(0, 0, 0) } }, vertexShader: 'uniform mat4 box;void main(){gl_Position=projectionMatrix*viewMatrix*box*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' }));
    m.name = 'hidden'; m.frustumCulled = false; m.renderOrder = -1e6; m.visible = false; m.onAfterRender = (r, s, c) => { if (this.armed && c === camera && !r.getRenderTarget()) { this.armed = false; this.ask(); } }; scene.add(m); this.box = new Float32Array(16); this.box[15] = 1;
    const cast = renderer.shadowMap.render; renderer.shadowMap.render = function () { me = null; return cast.apply(this, arguments); };      // by then the list for the picture is made
  }
  // Is this one drawn? Asked by the renderer for each piece in the direction one looks.
  shows(o) {
    let q = at.get(o); if (q === undefined) at.set(o, q = this.fit(o)); if (q === null) return true;
    // The pieces of this set stand elsewhere now: what is known about its box no longer holds. It is drawn, and asked about again once they have stood still for a while.
    if (o.isInstancedMesh && (o.instanceMatrix.version !== q.v || o.count !== q.c)) { q.v = o.instanceMatrix.version; q.c = o.count; q.when = this.n; q.w = null; q.anew = true; q.out = false; q.no = 0; q.turn++; }
    if (q.f !== this.n - 1) { q.out = false; q.no = 0; q.turn++; } q.f = this.n; this.list.push(q); if (q.out) this.gone++; return !q.out;
  }
  fit(o) { const m = o.material; return !o.isMesh || this.not.has(o) || o === this.mark || Array.isArray(m) || !m.depthTest || !o.isSkinnedMesh && (o.onBeforeRender !== NONE.onBeforeRender || o.onAfterRender !== NONE.onAfterRender) ? null : { o, g: o.geometry, f: -9, out: false, no: 0, turn: 0, i: this.i = (this.i || 0) + 1, w: null, v: o.instanceMatrix?.version, c: o.count, when: -99 }; }
  // The box round it, in the world: worked out anew only when it has moved.
  place(q) {
    const { o } = q, e = o.matrixWorld.elements; let w = q.w; if (w && !o.isSkinnedMesh) { let i = 0; while (i < 16 && w[i] === e[i]) i++; if (i === 16) return w; } if (!w) w = q.w = new Float64Array(22); w.set(e);
    if (o.isSkinnedMesh) { const s = o.boundingSphere || o.geometry.boundingSphere; if (!s) return null; S.copy(s).applyMatrix4(o.matrixWorld); v.copy(S.center); w.set([v.x, v.y, v.z, S.radius, S.radius, S.radius], 16); return w; }
    const T = o.isInstancedMesh ? o : q.g; if (!T.boundingBox || q.anew) { T.computeBoundingBox(); q.anew = false; } B.copy(T.boundingBox).applyMatrix4(o.matrixWorld); w.set([(B.min.x + B.max.x) / 2, (B.min.y + B.max.y) / 2, (B.min.z + B.max.z) / 2, (B.max.x - B.min.x) / 2, (B.max.y - B.min.y) / 2, (B.max.z - B.min.z) / 2], 16); return w;
  }
  // Just before the picture is drawn. on: false where other rules hold (the locked room).
  before(on) {
    const { gl, wait } = this, e = v.setFromMatrixPosition(this.camera.matrixWorld), far = e.distanceTo(this.eye); this.eye.copy(e); T.setFromRotationMatrix(this.camera.matrixWorld); this.spin = Math.max(this.spin * .8, T.angleTo(this.way)); this.way.copy(T); this.n++; this.list.length = 0; this.gone = 0; me = null; if (this.off) { this.mark.visible = this.armed = false; return; } const go = this.mark.visible = this.armed = on;
    // Some browsers (Firefox) stand still for every single answer. Where that costs more than it saves, it stops for good.
    const t0 = performance.now(); let k = 0, late = false; for (const a of wait) { if (late ||= performance.now() - t0 > 4) { wait[k++] = a; continue; } const { q } = a, old = this.n - a.n > 40; if (!old && !gl.getQueryParameter(a.k, gl.QUERY_RESULT_AVAILABLE)) { wait[k++] = a; continue; } const seen = old || gl.getQueryParameter(a.k, gl.QUERY_RESULT); if (old) gl.deleteQuery(a.k); else this.spare.push(a.k); q.busy = false; if (q.turn !== a.turn) continue; if (seen) { q.out = false; q.no = 0; } else if (++q.no > 1) q.out = true; } wait.length = k;
    if ((this.cost = (this.cost || 0) * .9 + (performance.now() - t0) * .1) > 1.5) { this.off = true; for (const a of wait) gl.deleteQuery(a.k); for (const c of this.spare) gl.deleteQuery(c); wait.length = this.spare.length = 0; this.mark.visible = this.armed = false; return; }
    // the boxes of everything there is, a millisecond's worth at a time, so that they are there before one travels
    if (go && !this.known) { this.known = []; this.scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !o.geometry.boundingBox) this.known.push(o.geometry); }); } if (go && this.known.length) { const t1 = performance.now() + 1; while (this.known.length && performance.now() < t1) { const g = this.known.pop(); if (!g.boundingBox && g.attributes.position?.array?.length) g.computeBoundingBox(); } }
    if (!go) return; this.pace = Math.max(this.pace * .9, Math.min(far, 3)); if (far > 3) { this.n++; this.pace = 0; } me = this;      // after a jump nothing counts as just seen, so all is drawn
  }
  after() { me = null; this.mark.visible = this.armed = false; }
  ask() {
    const { gl, renderer: r, mark, box: M, n, eye: E, camera: E_ } = this, pr = r.properties.get(mark.material).currentProgram?.program; if (!pr) return; if (this.pr !== pr) { this.pr = pr; this.u = gl.getUniformLocation(pr, 'box'); }
    const edge = this.spin > .008 ? F.setFromProjectionMatrix(P4.multiplyMatrices(E_.projectionMatrix, E_.matrixWorldInverse)).planes : null; const k = Math.min(.12, this.pace * .7), type = mark.geometry.index.array.BYTES_PER_ELEMENT === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    const stop = performance.now() + 3; let spent = false;      // new boxes a few at a time: after a jump there are hundreds, and until its turn a piece is simply drawn
    for (const q of this.list) {
      if (q.when > n - 40) continue; if (q.busy || (q.out ? (n + q.i) & 1 : !q.no && (n + q.i) % 12)) continue; if (!q.w && !(q.o.isInstancedMesh ? q.o : q.g).boundingBox && (spent ||= performance.now() > stop)) continue; const w = this.place(q); if (!w) continue; const x = w[16] - E.x, y = w[17] - E.y, z = w[18] - E.z, m = .25 + Math.hypot(x, y, z) * k, X = w[19] + m, Y = w[20] + .1 + m * .25, Z = w[21] + m;
      if (Math.abs(x) < X + .4 && Math.abs(y) < Y + .4 && Math.abs(z) < Z + .4) { q.out = false; q.no = 0; continue; }      // you stand in it
      // While you turn, the chip knows nothing about the part of it that is still beside the picture: that part counts as seen.
      if (edge) { let i = 0; for (; i < 4; i++) { const N = edge[i].normal; if (N.x * w[16] + N.y * w[17] + N.z * w[18] + edge[i].constant < Math.abs(N.x) * w[19] + Math.abs(N.y) * w[20] + Math.abs(N.z) * w[21]) break; } if (i < 4) { q.out = false; q.no = 0; continue; } }
      M[0] = X; M[5] = Y; M[10] = Z; M[12] = w[16]; M[13] = w[17]; M[14] = w[18]; gl.uniformMatrix4fv(this.u, false, M); const c = this.spare.pop() || gl.createQuery(); gl.beginQuery(ASK, c); gl.drawElements(gl.TRIANGLES, 36, type, 0); gl.endQuery(ASK); q.busy = true; this.wait.push({ q, k: c, n, turn: q.turn });
    }
  }
}
