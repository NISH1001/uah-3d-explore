// A door between two places that do not touch: the room, which is kept apart, and the campus. While it stands open each is seen through it from the other, from the spot where you would be there.
import * as THREE from 'three';
const N = new THREE.Vector3(), P = new THREE.Vector3(), L = new THREE.Plane(), C = new THREE.Vector4(), Q = new THREE.Vector4(), F = new THREE.Frustum(), M = new THREE.Matrix4(), B = new THREE.Box3(), S = new THREE.Vector2();
export class Doorway {
  // here: { at: [x, z], out: [x, z] } the door in the room and the way into it; y: its floor; there: { at, y } the same door on the campus; layer: what the room is drawn on
  constructor(here, y, there, layer) {
    Object.assign(this, { here, there, y, layer }); this.by = new THREE.Vector3(there.at[0] - here.at[0], there.y - y, there.at[1] - here.at[1]); this.twin = new THREE.PerspectiveCamera();
    const m = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, s: { value: new THREE.Vector2(1, 1) } }, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D t;uniform vec2 s;void main(){gl_FragColor=vec4(texture2D(t,gl_FragCoord.xy/s).rgb,1.);\n#include <colorspace_fragment>\n}', toneMapped: false });
    const q = this.pane = new THREE.Mesh(new THREE.PlaneGeometry(.92, 2.04), m), [x, z] = here.out; q.position.set(there.at[0] - x * .075, there.y + 1.03, there.at[1] - z * .075); q.rotation.y = Math.atan2(-x, -z); q.visible = false; q.updateMatrixWorld();
  }
  // How far somebody stands from the door, positive on the side of the room, and how far to the side of its middle.
  from(p, d) { const x = p.x - d.at[0], z = p.z - d.at[1], [a, b] = this.here.out; return [x * a + z * b, x * b - z * a]; }
  seen(camera, d, y) { M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); F.setFromProjectionMatrix(M); B.makeEmpty(); const [a, b] = this.here.out; for (const s of [-.6, .6]) for (const f of [-.15, .15]) for (const h of [0, 2.15]) B.expandByPoint(P.set(d.at[0] + b * s + a * f, y + h, d.at[1] - a * s + b * f)); return F.intersectsBox(B) || B.distanceToPoint(camera.position) < .3; }
  // The same camera on the other side, k: 1 out there, -1 in the room; what lies before the door is cut off there.
  over(camera, k) {
    const c = this.twin, d = k > 0 ? this.there : this.here, y = k > 0 ? this.there.y : this.y, [a, b] = this.here.out; c.copy(camera, false); camera.getWorldPosition(c.position).addScaledVector(this.by, k); camera.getWorldQuaternion(c.quaternion); c.scale.set(1, 1, 1); c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; c.matrix.compose(c.position, c.quaternion, c.scale); c.matrixWorld.copy(c.matrix); c.matrixWorldInverse.copy(c.matrix).invert(); c.layers.set(k > 0 ? 0 : this.layer);
    N.set(-a * k, 0, -b * k); P.set(d.at[0], y, d.at[1]).addScaledVector(N, k > 0 ? .06 : -.07); L.setFromNormalAndCoplanarPoint(N, P); if (L.distanceToPoint(c.position) > -.09) return c; L.applyMatrix4(c.matrixWorldInverse); C.set(L.normal.x, L.normal.y, L.normal.z, L.constant);
    const e = c.projectionMatrix.elements; Q.set((Math.sign(C.x) + e[8]) / e[0], (Math.sign(C.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); C.multiplyScalar(2 / C.dot(Q)); e[2] = C.x; e[6] = C.y; e[10] = C.z + 1; e[14] = C.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); return c;
  }
  // Draws the picture with the open door in it. inside: which side you are on; room: the group of the room; body: yours; lit: draws the room in its own light
  render(renderer, scene, camera, inside, room, body, lit = f => f()) {
    const seen = body.visible, sh = renderer.shadowMap;
    if (inside) {
      if (!this.seen(camera, this.here, this.y)) return lit(() => renderer.render(scene, camera)); room.visible = body.visible = false; renderer.render(scene, this.over(camera, 1)); room.visible = true; body.visible = seen;
      const back = scene.background, auto = renderer.autoClear; scene.background = null; renderer.autoClear = false; renderer.clearDepth(); lit(() => renderer.render(scene, camera)); scene.background = back; renderer.autoClear = auto; return;
    }
    if (!this.seen(camera, this.there, this.there.y) || this.from(camera.position, this.there)[0] > 0) return renderer.render(scene, camera);
    renderer.getDrawingBufferSize(S); const t = this.target ||= new THREE.WebGLRenderTarget(S.x, S.y, { type: THREE.HalfFloatType, samples: 4 }); if (t.width !== S.x || t.height !== S.y) t.setSize(S.x, S.y); const old = renderer.getRenderTarget(), need = sh.needsUpdate, back = scene.background;
    sh.needsUpdate = false; scene.background = null; room.visible = true; body.visible = false; renderer.setRenderTarget(t); renderer.clear(); lit(() => renderer.render(scene, this.over(camera, -1))); renderer.setRenderTarget(old); room.visible = false; body.visible = seen; scene.background = back; sh.needsUpdate = need;
    const u = this.pane.material.uniforms; u.t.value = t.texture; u.s.value.copy(S); this.pane.visible = true; scene.add(this.pane); renderer.render(scene, camera); this.pane.visible = false; scene.remove(this.pane);
  }
  dispose() { this.target?.dispose(); this.pane.geometry.dispose(); this.pane.material.dispose(); }
}
