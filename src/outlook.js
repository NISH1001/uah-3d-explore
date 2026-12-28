// What can be seen from inside the Charger Café. Walls hide most of the campus from there, but the renderer only knows what lies in the direction one looks, so it drew all of it behind the walls.
// Here every window and the front entrance is a hole: what lies outside is drawn only if some line from the eye through a hole meets it. Nothing that can be seen is left out, so the picture stays the same.
// With no hole in the picture, shadows are not drawn anew; with one, every other frame. The rooms inside receive none.
import * as THREE from 'three';
import { F, P, back, GLASS, BAYS, PANES, TALL, STEP } from './ctc.js';

const V = (px, py, y) => { const [x, z] = P(px, py); return new THREE.Vector3(x, y, z); }, wide = .12;
// corners of each hole, in order round it
export const HOLES = [
  ...BAYS.map(([i, a, b]) => { const p = GLASS[i], q = GLASS[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]) * STEP, at = (s, y) => V(p[0] + (q[0] - p[0]) * s / L, p[1] + (q[1] - p[1]) * s / L, y), [lo, hi] = PANES; return [at(a - wide, lo - wide), at(b + wide, lo - wide), at(b + wide, hi + wide), at(a - wide, hi + wide)]; }),
  ...[1386, 1504].flatMap(px => TALL.map(([a, b, lo, hi]) => { const u = 146 + a / STEP - 2, v = 146 + b / STEP + 2; return [V(px, u, lo - wide), V(px, v, lo - wide), V(px, v, hi + wide), V(px, u, hi + wide)]; })),
  [V(1386, 182, F - .5), V(1504, 182, F - .5), V(1504, 182, F + 5), V(1386, 182, F + 5)]].map(c => { const s = new THREE.Sphere().setFromPoints(c), n = c[1].clone().sub(c[0]).cross(c[2].clone().sub(c[0])).normalize(); return { c, s, n, planes: [0, 1, 2, 3].map(() => new THREE.Vector4()) }; });

const e = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), M = new THREE.Matrix4(), view = new THREE.Frustum(), open = []; let on = false, shade = null;
// the building itself, with everything and everybody in it, always counts as seen
const home = s => { const [x, y] = back(s.center.x, s.center.z), r = s.radius, u = Math.max(1050 - x, 0, x - 1800) * STEP, v = Math.max(120 - y, 0, y - 910) * STEP, w = Math.max(9 - s.center.y, 0, s.center.y - 20); return u * u + v * v + w * w <= r * r; };
const through = s => { for (const h of open) { let ok = true; for (const p of h.planes) if (p.x * s.center.x + p.y * s.center.y + p.z * s.center.z + p.w < -s.radius) { ok = false; break; } if (ok) return true; } return false; };
const plain = THREE.Frustum.prototype.intersectsSphere; THREE.Frustum.prototype.intersectsSphere = function (s) { return plain.call(this, s) && (!on || this === shade || through(s) || home(s)); };

export class Outlook {
  // o: renderer, camera, sun, touch, inside(eye)
  constructor(o) { Object.assign(this, o); this.n = 0; this.was = false; this.off = false; }
  // Just before the picture is drawn, and just after.
  before() {
    const { camera, renderer, touch } = this, S = renderer.shadowMap; on = false; if (this.off || !this.inside(camera.position)) { this.was = false; return; }
    e.copy(camera.position); view.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); open.length = 0;
    for (const h of HOLES) { if (!plain.call(view, h.s)) continue; h.c.forEach((c, i) => { a.subVectors(c, e); b.subVectors(h.c[(i + 1) % 4], e); a.cross(b); const L = a.length() || 1; a.divideScalar(L); b.subVectors(h.s.center, e); if (a.dot(b) < 0) a.negate(); h.planes[i].set(a.x, a.y, a.z, -a.dot(e)); }); if (Math.abs(h.n.dot(b.subVectors(h.c[0], e))) < .35) for (const p of h.planes) p.set(0, 0, 0, 1); open.push(h); }
    on = true; shade = this.sun.shadow.getFrustum(); const some = open.length > 0; if (touch) { if (!some) S.needsUpdate = false; else if (!this.was) S.needsUpdate = true; } else { S.autoUpdate = false; S.needsUpdate = some && (!this.was || this.n++ % 2 === 0); } this.was = some;
  }
  after() { if (!on) return; on = false; if (!this.touch) this.renderer.shadowMap.autoUpdate = true; }
}
