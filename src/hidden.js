// Whole blocks of the town lie behind hills, trees and houses: from MidCity the campus, two kilometres off, cost more draws than the street in front, and hardly a dot of it was to be seen.
// So the world is put into boxes, and after each picture the graphics chip is asked for some of them whether any dot of the box gets past what was just drawn. What is in a box that does not is
// left out of the next pictures, but still throws its shadow and shows in mirrors. Only boxes well over a hundred metres away, and only things that stand still; whatever moved is always drawn.
import * as THREE from 'three';
import { pass } from './herd.js';
import { isLake, isShade } from './sight.js';

const FAR = 120, CELL = 45, box = new THREE.Box3(), frustum = new THREE.Frustum(), pm = new THREE.Matrix4();
const within = b => { for (let i = 0; i < 4; i++) { const { normal: q, constant: c } = frustum.planes[i]; if (q.x * (q.x > 0 ? b.min.x : b.max.x) + q.y * (q.y > 0 ? b.min.y : b.max.y) + q.z * (q.z > 0 ? b.min.z : b.max.z) + c < 0) return false; } return true; };      // the four sides of the picture
export class Hidden {
  constructor(renderer, camera, woods, ...roots) {
    Object.assign(this, { renderer, camera, blocks: [], n: 0, asked: 0, off: false, live: false, queue: [] }); const cells = new Map();
    for (const r of roots) { r.updateMatrixWorld(true); r.traverse(o => this.take(o, cells)); } for (const S of woods?.sets.values() || []) for (const e of S.list) e.block = this.join(cells, e.b.getBoundingBox(box));
    this.blocks = [...cells.values()].filter(b => b.n > 0);
    for (const b of this.blocks) b.box.expandByScalar(2);      // leaves in the wind, and the chip's depths are only good to a metre or two out there
    const g = new THREE.BoxGeometry(1, 1, 1).translate(.5, .5, .5); g.deleteAttribute('normal'); g.deleteAttribute('uv');
    // One draw as far as three.js knows; the boxes themselves are drawn by hand right after it, with the same program and shape.
    const m = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, colorWrite: false, side: THREE.DoubleSide, vertexShader: 'uniform vec3 low, size; void main() { gl_Position = projectionMatrix * viewMatrix * vec4(low + position * size, 1.); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.); }' }));
    m.renderOrder = 1e6; m.cell = true;      // `cell`: not one of the small things that afar.js takes away
    m.frustumCulled = true; m.raycast = () => {}; m.intersectsFrustum = F => this.live && !isShade(F) && !isLake() && !pass.mirror && this.queue.length > 0; m.onAfterRender = (R, s, c) => { if (c === camera && !R.getRenderTarget()) this.ask(); };
  }
  take(o, cells) {
    const g = o.geometry; if (!o.isMesh || o.isSkinnedMesh || o.isBatchedMesh || !o.frustumCulled || o.has || !g?.attributes.position || g.type === 'InstancedBufferGeometry' || o.isInstancedMesh && !o.count) return;
    if (o.isInstancedMesh) { if (!o.boundingBox) o.computeBoundingBox(); box.copy(o.boundingBox); } else { if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox); } box.applyMatrix4(o.matrixWorld); const w = Math.max(box.max.x - box.min.x, box.max.z - box.min.z); if (!(w < 1300)) return;      // the sky, and what goes all over town
    const b = this.join(cells, box), E = o.matrixWorld.elements, was = [...E.slice(12, 15)], v = o.instanceMatrix?.version, test = o.intersectsFrustum, me = this;
    o.intersectsFrustum = function (F) { if (!b.on && me.live && !isShade(F) && !isLake() && !pass.mirror && E[12] === was[0] && E[13] === was[1] && E[14] === was[2] && this.instanceMatrix?.version === v) return false; return test.call(this, F); };
  }
  // The block that a box belongs to: with its neighbours, or alone if it is large.
  join(cells, box) {
    const w = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
    const x = (box.min.x + box.max.x) / 2, z = (box.min.z + box.max.z) / 2, k = w > CELL ? 'alone ' + cells.size : Math.floor(x / CELL) + ' ' + Math.floor(z / CELL); let b = cells.get(k); if (!b) cells.set(k, b = { box: new THREE.Box3(), n: 0, on: true, here: false, no: 0, next: 0, busy: false, q: null, far: false }); b.box.union(box); b.n++; return b;
  }
  // Just before the picture. `on`: it is an ordinary picture from the camera, out of doors.
  before(on) {
    this.live = on; const { camera, blocks, renderer } = this, gl = renderer.getContext(), n = ++this.n; this.queue.length = 0; if (!on) { for (const b of blocks) { b.on = true; b.here = false; } return; }
    camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const p = pass.at ||= new THREE.Vector3(); p.setFromMatrixPosition(camera.matrixWorld); const look = camera.getWorldDirection(this.look ||= new THREE.Vector3()), leap = this.at && this.at.distanceTo(p) > 25; (this.at ||= new THREE.Vector3()).copy(p);
    for (const b of blocks) {
      if (b.busy && gl.getQueryParameter(b.q, gl.QUERY_RESULT_AVAILABLE)) { b.busy = false; if (gl.getQueryParameter(b.q, gl.QUERY_RESULT)) { b.on = true; b.no = 0; b.next = n + 24 + n % 7; } else if (b.part && b.look.dot(this.look) < .999998) { b.no = 0; b.next = n; } else if (++b.no > 1) { b.on = false; b.next = n + 2 + Math.min(14, b.d / 150 | 0); } else b.next = n; }
      // What hides a thing depends on where one stands, not on where one looks: an answer holds while one stays there. But it is only an answer for the whole box if all of it was in the picture.
      const near = (b.d = b.box.distanceToPoint(p)) <= FAR; if (near || leap) { b.on = true; b.no = 0; b.next = n; if (near) { b.here = false; continue; } }
      b.here = frustum.intersectsBox(b.box); const all = b.here && within(b.box); if ((!all || b.part) && !b.on && (b.eye.distanceToSquared(p) > 2 || b.part && b.look.dot(look) < .999998)) { b.on = true; b.no = 0; b.next = n; } if (!b.here) continue;      // one that reaches over the edge: its answer is good until one turns
      if (!all && b.on && b.no && b.look.dot(look) < .999998) b.no = 0; b.whole = all;
      if (!b.busy && b.next <= n) this.queue.push(b);
    }
    if (this.queue.length > 96) { this.queue.sort((a, b) => a.next - b.next || a.d - b.d); this.queue.length = 96; }
  }
  ask() {
    const { renderer: R, mesh } = this, gl = R.getContext(), P = R.properties.get(mesh.material).currentProgram.program, at = this.where?.P === P ? this.where : this.where = { P, low: gl.getUniformLocation(P, 'low'), size: gl.getUniformLocation(P, 'size') };
    for (const b of this.queue) { const { min: a, max: c } = b.box; b.q ||= gl.createQuery(); gl.uniform3f(at.low, a.x, a.y, a.z); gl.uniform3f(at.size, c.x - a.x, c.y - a.y, c.z - a.z); gl.beginQuery(gl.ANY_SAMPLES_PASSED, b.q); gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0); gl.endQuery(gl.ANY_SAMPLES_PASSED); b.busy = true; (b.eye ||= new THREE.Vector3()).copy(this.at); (b.look ||= new THREE.Vector3()).copy(this.look); b.part = !b.whole; }
    this.asked = this.queue.length; this.queue.length = 0;
  }
}
