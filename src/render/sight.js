// What need not be drawn although it lies in the direction a camera looks. Nothing that can be seen is left out, except what is a dot or two in size.
// Shadows: a thing is drawn into the shadow map only if its shadow can fall somewhere in the picture. Lakes: their mirror image is needed only where water is in the picture.
import * as THREE from 'three';

const wide = new THREE.Matrix4(), edge = new THREE.Frustum(), pm = new THREE.Matrix4(), v = new THREE.Vector3(), ray = new THREE.Vector3(), a = new THREE.Vector4(), b = new THREE.Vector4(), eye = new THREE.Vector3();
let frame = null, shade = null, low = 0, slant = 1, lens = null, drawing = false, planes = [];
const old = THREE.Frustum.prototype.intersectsSphere; THREE.Frustum.prototype.intersectsSphere = function (s) {
  if (!old.call(this, s)) return false; if (this === shade) return falls(s); if (!lens) return !drawing || s.radius > 1.2 || s.radius > .0033 * s.center.distanceTo(eye);
  const { x, y, z } = s.center, r = s.radius; if (r < .004 * Math.hypot(x - eye.x, y - eye.y, z - eye.z)) return false; for (const p of planes) if (p.x * x + p.y * y + p.z * z + p.w < -r) return false; return true;
};
// The way of a shadow: from the thing itself, along the light, down to the lowest ground around.
function falls(s) {
  const { center: c, radius: r } = s; if (r < 1.2 && r < .0045 * c.distanceTo(eye)) return false; const L = Math.min(300, Math.max(0, c.y + r - low) * slant); for (const p of edge.planes) { const d = p.distanceToPoint(c); if (Math.max(d, d + p.normal.dot(ray) * L) < -r - 1) return false; } return true;
}
// Just before the picture is drawn, and just after. `all`: something else will use these shadows too, such as the mirrors of a car. `dir`: towards the sun.
export function shadows(light, camera, dir, all) { frame = light.shadow.getFrustum(); shade = null; drawing = true; eye.setFromMatrixPosition(camera.matrixWorld); if (all) return; wide.copy(camera.projectionMatrix); wide.elements[0] *= .88; wide.elements[5] *= .88; edge.setFromProjectionMatrix(pm.multiplyMatrices(wide, camera.matrixWorldInverse));      // a little wider than the picture: these shadows also serve the next frame
  ray.copy(dir).negate(); slant = 1 / Math.max(.02, dir.y); low = eye.y - 45; shade = frame; }
export const lit = () => { shade = null; drawing = false; };

// The part of the picture that a level outline (points [x, z] at height y) takes up, 0 to 1 from below left, with some room for the waves; null if there is none.
export function part(pts, y, camera, room = .07) {
  pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; const W = .05, put = p => { const x = p.x / p.w, q = p.y / p.w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, q); y1 = Math.max(y1, q); };
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a.set(p[0], y, p[1], 1).applyMatrix4(pm); b.set(q[0], y, q[1], 1).applyMatrix4(pm); if (a.w > W) put(a); if ((a.w > W) !== (b.w > W)) put(a.lerp(b, (W - a.w) / (b.w - a.w))); });
  if (x0 > x1) return null; const f = (t, e) => Math.min(1, Math.max(0, t / 2 + .5 + e * room)), o = [f(x0, -1), f(y0, -1), f(x1, 1), f(y1, 1)]; return o[2] - o[0] > .001 && o[3] - o[1] > .001 ? o : null;
}
// Runs `draw` for this camera, leaving out all that lies beside that part of its picture.
export function through(o, camera, draw) {
  const e = pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements, P = (k, s, t) => { const c = [0, 1, 2, 3].map(j => s * (e[j * 4 + k] - t * e[j * 4 + 3])), l = Math.hypot(c[0], c[1], c[2]); return v.set(c[0], c[1], c[2]), new THREE.Vector4(...c).divideScalar(l); };
  planes = [P(0, 1, o[0] * 2 - 1), P(0, -1, o[2] * 2 - 1), P(1, 1, o[1] * 2 - 1), P(1, -1, o[3] * 2 - 1)]; eye.setFromMatrixPosition(camera.matrixWorld); lens = camera; draw(); lens = null;
}
const BALL = new THREE.Sphere();
// `shows`: tells whether an opening of the building shows a ball.
// Small things in the rooms of a building, seen from outside through dark glass: left out below some twelve dots across, and they cast no shadow out there.
export function rooms(group, shows) {
  group.updateMatrixWorld(true); const B = new THREE.Box3().setFromObject(group), c = new THREE.Vector3(); group.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.frustumCulled) return; const test = o.intersectsFrustum; o.intersectsFrustum = function (F) {
    if (!drawing || lens || eye.x > B.min.x && eye.x < B.max.x && eye.z > B.min.z && eye.z < B.max.z) return test.call(this, F); const s = this.geometry.boundingSphere; if (s) { const r = s.radius * this.matrixWorld.getMaxScaleOnAxis(); if (F !== frame && shows && !shows(BALL.copy(s).applyMatrix4(this.matrixWorld))) return false; if (r < 1.5 && (F === frame || r < .008 * c.copy(s.center).applyMatrix4(this.matrixWorld).distanceTo(eye))) return false; } return test.call(this, F); }; });
}
// Level ground, roads and paint are seen from above only, and a lake shows the world from below: they cannot be in its picture.
export function level(...roots) {
  for (const r of roots) r.traverse(o => { const N = o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry.attributes.normal; if (!N) return; if (o.name !== 'bay lines') { if (Array.isArray(o.material) || o.material.side === THREE.DoubleSide) return; for (let i = 0; i < N.count; i++) if (N.getY(i) < .985) return; } const test = o.intersectsFrustum; o.intersectsFrustum = function (F) { return !lens && test.call(this, F); }; });
}
export const isLake = () => !!lens;
export const isShade = F => F === frame;
