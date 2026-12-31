// What can be seen from inside the Charger Café, the NSSTC and the Fitness Center. Walls hide most of the campus from there, but the renderer only knows what lies in the direction one looks, so it drew all of it behind the walls.
// Here every window and the front entrance is a hole: what lies outside is drawn only if some line from the eye through a hole meets it. Nothing that can be seen is left out, so the picture stays the same.
// In the café, where the rooms receive no shadows, these are not drawn anew with no hole in the picture, and every other frame with one.
// The other way round, the rooms of the NSSTC are drawn for somebody outside only where one of its few openings shows them.
import * as THREE from 'three';
import { F, P, back, GLASS, BAYS, PANES, TALL, STEP } from './ctc.js';

export const hole = c => { const s = new THREE.Sphere().setFromPoints(c), n = c[1].clone().sub(c[0]).cross(c[2].clone().sub(c[0])).normalize(); return { c, s, n, planes: [0, 1, 2, 3].map(() => new THREE.Vector4()) }; };
const V = (px, py, y) => { const [x, z] = P(px, py); return new THREE.Vector3(x, y, z); }, wide = .12;
// corners of each hole, in order round it
export const HOLES = [
  ...BAYS.map(([i, a, b]) => { const p = GLASS[i], q = GLASS[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]) * STEP, at = (s, y) => V(p[0] + (q[0] - p[0]) * s / L, p[1] + (q[1] - p[1]) * s / L, y), [lo, hi] = PANES; return [at(a - wide, lo - wide), at(b + wide, lo - wide), at(b + wide, hi + wide), at(a - wide, hi + wide)]; }),
  ...[1386, 1504].flatMap(px => TALL.map(([a, b, lo, hi]) => { const u = 146 + a / STEP - 2, v = 146 + b / STEP + 2; return [V(px, u, lo - wide), V(px, v, lo - wide), V(px, v, hi + wide), V(px, u, hi + wide)]; })),
  [V(1386, 182, F - .5), V(1504, 182, F - .5), V(1504, 182, F + 5), V(1386, 182, F + 5)]].map(hole);

const e = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), M = new THREE.Matrix4(), view = new THREE.Frustum(), open = []; let on = null, shade = null;
const ahead = h => view.planes.every(p => h.c.some(c => p.distanceToPoint(c) > 0));      // is any of this wall in the direction one looks
// the building itself, with everything and everybody in it, always counts as seen
const home = s => { const [x, y] = back(s.center.x, s.center.z), r = s.radius, u = Math.max(1050 - x, 0, x - 1800) * STEP, v = Math.max(120 - y, 0, y - 910) * STEP, w = Math.max(9 - s.center.y, 0, s.center.y - 20); return u * u + v * v + w * w <= r * r; };
// An opening may lead into another house (`next`): what lies behind that one must be seen through one of its own openings as well.
const past = (h, s) => { for (const p of h.planes) if (p.x * s.center.x + p.y * s.center.y + p.z * s.center.z + p.w < -s.radius) return false; return true; };
const through = s => { for (const h of open) if (past(h, s) && (!h.next || h.next.home(s) || h.beyond.some(q => past(q, s)))) return true; return false; };
// With no opening in sight at all, the campus is left out as a whole: also its long pieces, such as roads, whose ball reaches round the building.
let shut = false, thing = null; const far = s => shut && !thing?.indoor_ && s.radius > (on.shop ? 400 : 30) &&      /* shop: its open door, which stands in the room, is one piece with the fronts of the street */
  !(s.radius < 70 && on.home({ center: s.center, radius: 0 }));
const whole = THREE.Frustum.prototype.intersectsObject; THREE.Frustum.prototype.intersectsObject = function (o) { thing = o; const seen = whole.call(this, o); thing = null; return seen; };
const plain = THREE.Frustum.prototype.intersectsSphere; THREE.Frustum.prototype.intersectsSphere = function (s) { return plain.call(this, s) && (!on || this === shade || !far(s) && on.home(s) || through(s)); };
// Asks the graphics chip which openings can really be seen past the walls inside: after the picture each is drawn once more, without colour, and the chip counts its dots. The answer comes a frame or two later;
// until then, and for a moment after it was last seen, an opening counts as seen.
class Asked {
  constructor(renderer) { this.r = renderer; this.gl = renderer.getContext(); this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = false; this.mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); this.eye = new THREE.Vector3(1e9); this.n = 0; }
  quad(h) {
    const { gl } = this, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(h.c.flatMap(p => p.toArray()), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const m = new THREE.Mesh(g, this.mat), q = gl.createQuery(), K = gl.ANY_SAMPLES_PASSED_CONSERVATIVE; m.frustumCulled = m.matrixAutoUpdate = false; h.busy = false; h.ask = () => { if (h.busy && gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { h.busy = false; if (gl.getQueryParameter(q, gl.QUERY_RESULT)) h.seen = this.n; else h.no++; } };
    m.onBeforeRender = () => { gl.beginQuery(K, q); }; m.onAfterRender = () => { gl.endQuery(K); h.busy = true; }; this.scene.add(m); return m;
  }
  // which of these openings (all in the direction one looks) to count as seen
  // moved: whoever looks has turned or walked. A wall is in the picture long before its window is, so then it counts as seen at once; the answer of the chip would come too late.
  sift(list, e, moved) {
    this.n++; const jump = this.eye.distanceTo(e) > 1.5; this.eye.copy(e);
    return list.filter(h => { h.mesh ||= this.quad(h); h.ask(); if (jump || h.wall && moved || h.last !== this.n - 1 || (h.wall ? Math.abs(h.n.dot(b.subVectors(h.c[0], e))) : h.s.distanceToPoint(e)) < .8)      /* wall: so large that its ball fills the room */ { h.seen = this.n; h.no = 0; } h.last = this.n; return this.n - h.seen < 24 || h.no < 2; });
  }
  after(list, camera, e) {
    const { r, scene } = this; let some = false; for (const m of scene.children) m.visible = false; for (const h of list) if (!h.busy) { const m = h.mesh; m.visible = some = true; m.matrixWorld.makeTranslation(a.subVectors(e, h.s.center).setLength(.1)); } if (!some) return;
    const c = r.autoClear, i = r.info.autoReset; r.autoClear = r.info.autoReset = false; r.render(scene, camera); r.autoClear = c; r.info.autoReset = i;
  }
}

const gap = (m, n = .15) => { const [x0, x1, y0, y1, z0, z1] = m, L = x1 - x0 > z1 - z0; return hole(L ? [[x0 - n, y0 - n, z0], [x1 + n, y0 - n, z0], [x1 + n, y1 + n, z0], [x0 - n, y1 + n, z0]].map(p => new THREE.Vector3(...p)) : [[x0, y0 - n, z0 - n], [x0, y0 - n, z1 + n], [x0, y1 + n, z1 + n], [x0, y1 + n, z0 - n]].map(p => new THREE.Vector3(...p))); };
const box = (b, s) => { const r = s.radius, c = s.center, x = Math.max(b.min.x - c.x, 0, c.x - b.max.x), y = Math.max(b.min.y - c.y, 0, c.y - b.max.y), z = Math.max(b.min.z - c.z, 0, c.z - b.max.z); return x * x + y * y + z * z <= r * r; };

// The NSSTC: its windows, and the doors that lead out.
export function nsstcHouse(indoors) {
  const g = indoors.group; g.updateMatrixWorld(true); const B = new THREE.Box3().setFromObject(g).expandByScalar(1), M4 = g.matrixWorld, put = l => hole(l.map(p => new THREE.Vector3(...p).applyMatrix4(M4)));
  const holes = indoors.panes.map(([x, y, z, w, h, flat]) => { const a = w / 2 + .3, b = h / 2 + .3; return put(flat ? [[x - a, y - b, z], [x + a, y - b, z], [x + a, y + b, z], [x - a, y + b, z]] : [[x, y - b, z - a], [x, y - b, z + a], [x, y + b, z + a], [x, y + b, z - a]]); });
  for (const d of indoors.doors) if (WAYS[d.name]) { const [w, h] = WAYS[d.name], c = Math.cos(d.yaw) * w, s = -Math.sin(d.yaw) * w; holes.push(hole([[-1, -.3], [1, -.3], [1, h], [-1, h]].map(([k, y]) => new THREE.Vector3(d.x + c * k, d.y + y, d.z + s * k)))); }
  return { holes, own: [g], near: e => B.distanceToPoint(e) < 6, inside: e => indoors.group.visible && NEXT.every(([x, z]) => indoors.within(e.x + x, e.z + z, e.y)), home: s => box(B, s) };
}
const NEXT = [[0, 0], [.12, 0], [-.12, 0], [0, .12], [0, -.12]];      // right at a wall the picture cuts into it and shows what is behind: there everything is drawn
const WAYS = { front: [2.6, 5], back: [2, 4], slope: [2, 3.6], exit: [1, 2.6], west: [1, 2.6], upper: [4, 3.5], stairs: [1, 2.6] };      // half the width, and the height
// The Fitness Center: all glass of its shell, and the way in on the west side.
export function gymHouse(shell) {
  const holes = [gap([637, 637, 5.4, 12, -390, -370])], B = new THREE.Box3(new THREE.Vector3(636, 4, -408), new THREE.Vector3(740, 22, -312)), v = new THREE.Vector3(), rows = new Map(); shell.updateMatrixWorld(true);
  shell.traverse(o => { if (!o.isMesh || !o.material.transparent) return; const P = o.geometry.attributes.position, ix = o.geometry.index; for (let i = 0; i < (ix ? ix.count : P.count); i += 3) { const b = new THREE.Box3(); for (let k = 0; k < 3; k++) b.expandByPoint(v.fromBufferAttribute(P, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld)); const k = b.max.x - b.min.x > b.max.z - b.min.z ? 'z' + b.min.z.toFixed(1) : 'x' + b.min.x.toFixed(1); rows.has(k) ? rows.get(k).union(b) : rows.set(k, b); } });
  for (const b of rows.values()) holes.push(gap([b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z]));
  return { holes, own: [shell], home: s => box(B, s), inside: ({ x, y, z }) => y > 6 && y < 16 && x > (y > 10.5 || z > -372 ? 645 : 638.7) && x < 738.2 && z > (x > 672.3 ? -399.6 : -405.9) && (z < -357.2 || x > 651 && x < 673 && z < -344.4) };
}
const aim = (h, e) => { h.c.forEach((c, i) => { a.subVectors(c, e); b.subVectors(h.c[(i + 1) % 4], e); a.cross(b); const L = a.length() || 1; a.divideScalar(L); b.subVectors(h.s.center, e); if (a.dot(b) < 0) a.negate(); h.planes[i].set(a.x, a.y, a.z, -a.dot(e)); }); if (Math.abs(h.n.dot(b.subVectors(h.c[0], e))) < .35) for (const p of h.planes) p.set(0, 0, 0, 1); };

// Whoever stands right before an opening with the back to it sees nothing through it: no line of sight goes through its plane.
const rays = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ({ x, y, v: new THREE.Vector3() })), looks = c => { for (const r of rays) r.v.set(r.x, r.y, .5).applyMatrix4(c.projectionMatrixInverse).transformDirection(c.matrixWorld); };
const away = (h, e) => { const s = h.n.dot(b.subVectors(e, h.c[0])); return Math.abs(s) > .02 && rays.every(r => h.n.dot(r.v) * s >= 0); };

export class Outlook {
  // o: renderer, camera, sun, touch, inside(eye) for the café, houses: the others; `into`: the house whose rooms are also looked into from outside
  // more houses, of a part of the town that is made later
  join(l) { this.houses.push(...l); for (const h of l) for (const g of h.own || []) g.traverse(q => { q.indoor_ = true; }); }
  constructor(o) { Object.assign(this, o); this.into = o.houses?.[0]; this.houses = [{ holes: HOLES, inside: o.inside, home, dark: true, own: o.own }, ...o.houses || []]; this.n = 0; this.was = false; this.off = false; this.peek = null; this.asked = new Asked(o.renderer); this.list = []; this.loose = []; this.left = []; this.age = this.turn = 0; this.seat = Array(16).fill(0); for (const h of this.houses) for (const g of h.own || []) g.traverse(q => { q.indoor_ = true; }); }
  // Does an opening show this, seen from outside?
  shows(s) { return !this.peek || through(s); }
  // Just before the picture is drawn, and just after.
  before() {
    const { camera, renderer, touch } = this, S = renderer.shadowMap; on = this.peek = null; shut = false; this.list = []; e.copy(camera.position); const H = this.off ? null : this.houses.find(h => h.inside(e)), I = H || (this.off || this.into?.near(e) ? null : this.into); if (!H?.dark) this.was = false; if (!I) return;
    view.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); open.length = 0; looks(camera); for (const h of I.holes) if ((h.wall ? ahead(h) : plain.call(view, h.s)) && !(H && away(h, e))) open.push(h);
    const E = camera.matrixWorldInverse.elements, moved = this.seat.some((v, i) => Math.abs(v - E[i]) > (i > 11 ? .01 : .0005)); if (moved) this.seat = [...E];
    if (H) { this.list = open.slice(); const seen = this.asked.sift(this.list, e, moved); open.length = 0; open.push(...seen); shut = !open.length; } for (const h of open) { aim(h, e); if (h.next) { h.beyond = h.next.holes.filter(q => q !== h.same && plain.call(view, q.s)); for (const q of h.beyond) aim(q, e); } }
    if (shut) { if (!(this.age++ % 240)) { this.loose = []; this.scene.traverse(o => { if (o.isInstancedMesh && !o.frustumCulled && !o.indoor_) this.loose.push([o, 0]); }); } for (const q of this.loose) { q[1] = q[0].layers.mask; q[0].layers.mask = 0; } }      // things without a place of their own, such as the traffic
    if (H?.spare) this.leave(H.spare);
    shade = this.sun.shadow.getFrustum(); if (!H) { this.peek = I; return; } on = H; if (!H.dark) { if (shut) { if (this.n++ % 6) S.needsUpdate = false; } else if (this.blind) S.needsUpdate = true; else if (H.spare && this.n++ % 3) S.needsUpdate = false; this.blind = shut; return; }      // with no opening in sight the sun reaches nothing you see: its shadows are only kept roughly up to date; from a house with `spare` they are drawn anew for every third picture
    
    const some = open.length > 0; if (touch) { if (!some) S.needsUpdate = false; else if (!this.was) S.needsUpdate = true; } else { S.autoUpdate = false; S.needsUpdate = some && (!this.was || this.n++ % 2 === 0); } this.was = some;
  }
  // A house may do without what costs much and is hardly to be seen from it (`spare`): the painted lines of the campus, each one large piece, and the blades of grass unless one stands right at an opening; on phones (2) also there the fine ones.
  leave(much) {
    if (!(this.turn++ % 240)) { this.lines = []; this.blades = []; this.tufts = []; this.scene.traverse(o => { if (!o.isMesh || o.indoor_) return; if (o.name === 'bay lines' || o.name === 'street lines west') this.lines.push(o); else if (o.geometry.isInstancedBufferGeometry && o.geometry.attributes.r) (o.geometry.index?.count > 3 || o.geometry.attributes.position.count > 3 ? this.tufts : this.blades).push(o); }); }
    const at = open.some(h => h.s.distanceToPoint(e) <= 0 && Math.abs(h.n.dot(b.subVectors(h.c[0], e))) < 3); for (const o of [...this.lines, ...at ? [] : this.blades, ...at && much < 2 ? [] : this.tufts]) { this.left.push([o, o.layers.mask]); o.layers.mask = 0; }
  }
  after() { for (const [o, m] of this.left) o.layers.mask = m; this.left.length = 0; this.peek = null; if (!on) return; if (shut) for (const [o, m] of this.loose) o.layers.mask = m; const wait = this.list; const { dark } = on; on = null; shut = false; this.asked.after(wait, this.camera, e); if (dark && !this.touch) this.renderer.shadowMap.autoUpdate = true; }
}
