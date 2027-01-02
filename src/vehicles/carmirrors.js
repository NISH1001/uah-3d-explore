import * as THREE from 'three';
import { asMirror, bare } from '../render/ready.js';

// The three mirrors of the car you sit in show what is behind. Each has a small camera of its own that looks back; one of them takes a picture per frame, so all three together cost little more than one.
// They are drawn as the lakes' mirrors are (src/render/ready.js): with the programs of the picture itself, and without waiting for one that is not there yet. With programs of their own the first look from the driver's seat stopped everything for seconds.
const Z = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');
export class CarMirrors {
  constructor({ renderer, scene, touch }) {
    Object.assign(this, { renderer, scene, touch, n: 0 }); this.box = new THREE.Frustum(); this.pm = new THREE.Matrix4();
    this.all = [-1, 0, 1].map(e => { const rt = asMirror(new THREE.WebGLRenderTarget(...(touch ? [192, e ? 120 : 48] : [448, e ? 280 : 112]), { type: THREE.HalfFloatType, samples: touch ? 0 : 4 })), cam = new THREE.PerspectiveCamera(e ? 30 : 13, e ? 1.6 : 4, .06, 2000); cam.userData.mirror = true; return { e, rt, cam, mat: new THREE.MeshBasicMaterial({ map: rt.texture, color: 0xdfe5e6, fog: false }) }; });
  }
  // A pane for the mirror on side e (-1 left, 0 inside, 1 right), seen from behind; left and right are swapped, as in any mirror.
  pane(e, w, h) { const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); const m = new THREE.Mesh(g, this.all[e + 1].mat); m.name = 'mirror'; m.userData.side = e; return m; }
  // Just before the picture is drawn. `drive`: the car you are in.
  before(camera, drive, hide = []) {
    const cab = drive.on && !drive.player.third && drive.inner; if (!cab || !cab.visible || !cab.panes) { this.seen = false; return; } const now = performance.now(); this.ms = (this.ms ?? 16) * .95 + Math.min(100, now - (this.last ?? now)) * .05; this.last = now; if ((this.touch || this.ms > 19) && this.n++ % 2) return;          // every other frame where drawing is slow
    camera.updateMatrixWorld(); cab.updateMatrixWorld(true); this.box.setFromProjectionMatrix(this.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const see = cab.panes.filter(m => this.box.intersectsObject(m)); if (!see.length) return;
    const turn = this.seen === cab ? [see[(this.k = ((this.k ?? -1) + 1)) % see.length]] : cab.panes, { renderer, scene } = this, S = renderer.shadowMap, was = [S.autoUpdate, S.needsUpdate, renderer.getRenderTarget()]; this.seen = cab; S.autoUpdate = false; S.needsUpdate = false; for (const m of cab.panes) m.visible = false; const off = [...hide, drive.player.body].filter(o => o?.visible); for (const o of off) o.visible = false;          // you sit behind glass, and grass and water are too small to matter here
    for (const m of turn) { const { e, cam, rt } = this.all[m.userData.side + 1]; cam.far = camera.far; cam.updateProjectionMatrix(); cam.position.copy(e ? Z.set(m.position.x + e * .03, m.position.y, m.position.z + .06) : Z.set(0, m.position.y + .06, drive.s.L / 2 + .15)).applyMatrix4(cab.matrixWorld); cam.quaternion.setFromRotationMatrix(cab.matrixWorld).multiply(Q.setFromEuler(E.set(e ? -.05 : -.04, Math.PI + e * .2, 0))); cam.updateMatrixWorld(); renderer.setRenderTarget(rt); renderer.clear(); bare(renderer, () => renderer.render(scene, cam)); }
    for (const o of off) o.visible = true; for (const m of cab.panes) m.visible = true; [S.autoUpdate, S.needsUpdate] = was; renderer.setRenderTarget(was[2]);
  }
}
