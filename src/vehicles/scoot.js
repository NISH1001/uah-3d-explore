// An electric scooter for long ways: its owner steps on when there is far to go, rides, and leaves it standing beside them on arrival. Never indoors, on steps, or while showing you the way.
import * as THREE from 'three';
const FAR = 120, NEAR = 7, mat = (c, r, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), Q = new THREE.Quaternion(), PARTS = ['hips', 'spine', 'thighL', 'thighR', 'shinL', 'shinR', 'armL', 'armR', 'foreL', 'foreR'], WAS = PARTS.map(() => new THREE.Quaternion());
const STEPS = (x, z) => x > -212.5 && x < -198 && z > 484 && z < 495.5;      // the front steps of Technology Hall
function build() {
  const g = new THREE.Group(), black = mat(0x15171a, .55), grey = mat(0x4a4f55, .4, .6), red = mat(0xd8442b, .45), tyre = mat(0x0c0d0e, .85), add = (geo, m, x, y, z, rx = 0, p = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; p.add(o); return o; };
  const T = new THREE.TorusGeometry(.082, .025, 10, 26).rotateY(Math.PI / 2), H = new THREE.CylinderGeometry(.062, .062, .036, 18).rotateZ(Math.PI / 2), W = [-.52, .43].map(z => { const w = new THREE.Group(); w.position.set(0, .107, z); add(T, tyre, 0, 0, 0, 0, w); add(H, grey, 0, 0, 0, 0, w); add(new THREE.BoxGeometry(.038, .1, .018), black, 0, 0, 0, 0, w); g.add(w); return w; });
  add(new THREE.BoxGeometry(.155, .05, .66), black, 0, .135, .03); add(new THREE.BoxGeometry(.125, .006, .56), mat(0x26292d, .95), 0, .163, .05); add(new THREE.BoxGeometry(.06, .05, .2), black, 0, .165, -.37, .55);
  add(new THREE.CylinderGeometry(.021, .024, .92, 14), black, 0, .66, -.455, .13); add(new THREE.CylinderGeometry(.026, .026, .1, 14), red, 0, .28, -.505, .13); for (const x of [-.04, .04]) add(new THREE.BoxGeometry(.014, .15, .035), grey, x, .16, -.515, .13);
  add(new THREE.CylinderGeometry(.014, .014, .46, 10).rotateZ(Math.PI / 2), grey, 0, 1.11, -.395); for (const x of [-.19, .19]) add(new THREE.CylinderGeometry(.019, .019, .115, 12).rotateZ(Math.PI / 2), tyre, x, 1.11, -.395); add(new THREE.BoxGeometry(.055, .03, .07), black, 0, 1.125, -.4, .4);
  add(new THREE.BoxGeometry(.07, .012, .2), black, 0, .215, .45, -.2); add(new THREE.BoxGeometry(.045, .02, .012), new THREE.MeshStandardMaterial({ color: 0x60100c, emissive: 0xff2a1a, emissiveIntensity: .9 }), 0, .2, .555); add(new THREE.CylinderGeometry(.022, .022, .03, 14).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 1.2 }), 0, 1.0, -.438);
  g.rotation.order = 'YXZ'; return { g, W };
}
export class Scooter {
  constructor(p, scene, ground, home, by) { Object.assign(this, p && { p, ground, home, by, on: false, k: 0, rem: 0, t: 0, lean: 0, h: 0 }, build()); scene.add(this.g); this.park(home); }
  park(s) { this.g.position.set(s.x, this.ground(s.x, s.z), s.z); this.g.rotation.set(0, s.h, s === this.home ? .05 : .13); this.racked = s === this.home; }
  // A long way starts with the walk to the rack, and one that ends at his usual place goes by there too.
  *via(E, pts, home, to) {
    if (this.led) return pts; const { p, by } = this, plan = E.M.guide, at = { x: by[0], y: this.ground(...by), z: by[1] }, q = p.pos, end = pts?.at(-1); if (!end) return pts; let L = 0, a = q; for (const b of pts) { L += Math.hypot(b.x - a.x, b.z - a.z); a = b; } if (L < FAR + 20 && !(home && !this.racked)) return pts;
    const near = (x, z) => Math.hypot(x - by[0], z - by[1]) < 45, join = (u, v) => u?.length && v?.length ? [...u, ...v] : pts; try {
      if (this.racked && near(q.x, q.z)) return join(yield* plan.plan_({ x: q.x, y: q.y, z: q.z }, by, {}), yield* plan.plan_(at, [end.x, end.z], to || {}));
      if (home && !this.racked) return join(yield* plan.plan_({ x: q.x, y: q.y, z: q.z }, by, {}), yield* plan.plan_(at, [end.x, end.z], {}));
    } catch { /* the plain way then */ } return pts;
  }
  // How fast to go this step. `go` is the walking speed, 0 when something is in the way; d is how far away the player is.
  speed(E, go, d, dt, leading) {
    const { p } = this, q = p.pos; if ((this.t -= dt) < 0) { this.t = .25; let a = q; this.rem = 0; for (const b of E.pts) { this.rem += Math.hypot(b.x - a.x, b.z - a.z); a = b; } }
    const may = !this.led && !E.inside && !leading && !p.talking && !E.s && !E.c && !STEPS(q.x, q.z) && (E.kind === 'go' || E.kind === 'home') && E.pts.length > 0, r = Math.hypot(this.by[0] - q.x, this.by[1] - q.z), on = may && (this.on ? this.rem > NEAR && !(E.kind === 'home' && r < 1.3) : this.rem > (E.kind === 'home' && !this.racked ? 30 : FAR) && (!this.racked || r < 1.3 || r > 45)); if (on !== this.on) this.turn(on); this.g.visible = d < 230; if (this.on) this.g.position.copy(q);
    if (!this.on || !go) return go; return Math.min(p.crossing ? 4 : d > 130 ? 11 : 6.9, 1.4 + this.rem * .5, .6 / Math.max(dt, .001));      // 25 km/h, and quicker while nobody is near enough to see it
  }
  turn(on) { this.on = on; if (on) { this.racked = false; return; } const { p } = this, home = Math.hypot(p.pos.x - this.home.x, p.pos.z - this.home.z) < 4; this.park(home ? this.home : { x: p.pos.x + Math.cos(p.h) * .55, z: p.pos.z - Math.sin(p.h) * .55, h: p.h }); }
  back() { this.on = false; this.k = 0; this.park(this.home); }
  // Laid over the walking pose: one foot behind the other on the deck, both hands on the bar.
  pose(dt, time, d) {
    const { p, g } = this; this.k += ((this.on ? 1 : 0) - this.k) * (1 - Math.exp(-7 * dt)); g.visible = d < 230; if (this.on) { const y = Math.atan2(Math.sin(p.h - this.h), Math.cos(p.h - this.h)) / Math.max(dt, .001); this.lean += (Math.max(-.22, Math.min(.22, y * p.v * .035)) - this.lean) * (1 - Math.exp(-6 * dt)); g.position.copy(p.g.position); g.rotation.set(0, p.h, this.lean); p.g.rotation.z = this.lean; for (const w of this.W) w.rotation.x -= p.v * dt / .107; } else p.g.rotation.z = 0; this.h = p.h;
    const k = this.k; if (k < .02 || !p.g.visible) return; const R = p.rig, B = R.bones; PARTS.forEach((n, i) => WAS[i].copy(B[n].o.quaternion)); const b = Math.sin(time * 9) * .006 * Math.min(1, p.v / 5);
    R.pose('hips', -.03, 0, -.12); R.pose('spine', -.06 + b, 0, .1); R.pose('thighL', .34, -.02); R.pose('shinL', -.24); R.pose('thighR', -.12, .02); R.pose('shinR', -.3); for (const [s, e] of [['L', -1], ['R', 1]]) { R.pose('arm' + s, .36 + b, e * .06); R.pose('fore' + s, .98 + b, -e * .1); }
    PARTS.forEach((n, i) => { const o = B[n].o.quaternion; Q.copy(o); o.copy(WAS[i]).slerp(Q, k); }); R.root.position.y = R.root.position.y * (1 - k) + .125 * k;
  }
}
