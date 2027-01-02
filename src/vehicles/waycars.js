// Cars that drive on the highway 255, on Old Madison Pike and on Wynn Drive (parkway.js, wynnway.js). They have nothing to do with the traffic of the campus (traffic.js) but the clock of
// its lights, and there are none of them, neither shapes nor bodies, until somebody comes near one of those roads for the first time. A lane with nobody near it stands still.
import RAPIER from '@dimforge/rapier3d-compat';
import { Traffic, Fleet, make, specOf } from './traffic.js';
import { parkLanes, rides } from '../places/highway/parkway.js';
import { wayLanes } from '../places/highway/wynnway.js';

const NEAR = 750, SOLID = 130, DRAWN = 650, LONG = 60;
// a chain of points a metre apart, its corners rounded
function track(l) {
  const P = []; let left = 0; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = left; for (; t < d; t++) P.push([a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d]); left = t - d; }
  return P.map((p, i) => { const m = Math.min(6, i, P.length - 1 - i); let x = 0, z = 0; for (let k = -m; k <= m; k++) { x += P[i + k][0]; z += P[i + k][1]; } return [x / (2 * m + 1), z / (2 * m + 1)]; });
}
export class WayCars {
  constructor({ world, terrain, physics, scene, traffic, touch, drive }) {
    Object.assign(this, { terrain, physics, scene, traffic, touch, drive, cars: [], awake: [], seen: [], look: 0 });
    this.lanes = [...parkLanes(world), ...wayLanes()].map(l => { const pts = track(l.pts); return { ...l, pts, len: pts.length - 1, high: l.level, cars: [], marks: pts.filter((_, i) => i % 40 === 0), sig: (l.stops || []).map(([name, way, at]) => { const k = l.axis, i = pts.findIndex((p, i) => i && (p[k] - at) * (pts[i - 1][k] - at) <= 0); return { s: i, at: traffic[name + 'Light'], way }; }).filter(g => g.s > 0) }; });
  }
  pose(x, z, h, kind, high) { if (high === 'low' && rides(x, z, h)) high = true; return this.traffic.pose(x, z, h, kind, high === true, high === 'low'); }      // a lane that passes beneath bridges may lead over one as well
  // The first time somebody is near
  fill() {
    const W = this.physics.world, R = RAPIER; for (const l of this.lanes) { const N = Math.max(2, Math.round(l.n * (this.touch ? .6 : 1))); for (let i = 0; i < N; i++) { const S = l.len * (1 - (i + .2 + Math.random() * .6) / N), c = { ...make(), s: S, p: S, v: l.v * .9, v0: l.v * (.92 + Math.random() * .16), spin: 0, lane: l, stops: [], on: true }; if (c.kind === 'police' || c.kind === 'parking') Object.assign(c, make('rav4')); l.cars.push(c); this.cars.push(c); const g = this.at(l, S); Object.assign(c, { x: g.x, z: g.z, h: g.h, y: this.pose(g.x, g.z, g.h, c.kind, l.high).y }); } }
    this.fleet = new Fleet(this.scene, this.cars); this.fleet.herds();
    for (const c of this.cars) { const s = specOf(c.kind); c.body = W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -60, 0)); W.createCollider(R.ColliderDesc.cuboid(s.W / 2, .6, s.L / 2).setTranslation(0, .85, 0).setRestitution(.3), c.body); c.body.setEnabled(false); }
  }
  // Could whoever plays see a car turn up or vanish there?
  plain(l, s) { const P = this.eye, [x, z] = l.pts[Math.max(0, Math.min(l.len, s))], d = Math.hypot(x - P.x, z - P.z); return d < (l.open ? 260 : 190); }
  wake() {
    const P = this.eye, L = this.lanes.filter(l => l.marks.some(([x, z]) => Math.abs(x - P.x) < NEAR && Math.abs(z - P.z) < NEAR && Math.hypot(x - P.x, z - P.z) < NEAR)); if (L.length && !this.fleet) this.fill(); this.awake = L;
  }
  step(h, player) {
    const P = this.eye = player.cur; if ((this.look -= h) < 0) { this.look = .5; const old = this.awake; this.wake(); for (const l of old) if (!this.awake.includes(l)) for (const c of l.cars) this.solid(c, false); } if (!this.awake.length) return;
    const T = this.traffic, D = this.drive, own = D?.on ? { h: D.h, v: D.u } : null, folk = (T.people?.all || []).filter(q => q.on && !q.hidden && !q.inn && !q.aboard && Math.abs(q.pos.x - P.x) < 300 && Math.abs(q.pos.z - P.z) < 300);
    for (const l of this.awake) {
      const L = l.cars.filter(c => c.on).sort((a, b) => b.s - a.s); L.forEach((c, i) => {
        c.p = c.s; const s = specOf(c.kind), nose = s.L / 2, near = Math.hypot(P.x - c.x, P.z - c.z); let gap = 1e3, dv = 0, urgent = false; const ahead = (g, v) => { if (g < gap) { gap = Math.max(g, .05); dv = c.v - v; return true; } };
        if (i) { const a = L[i - 1]; ahead(a.s - c.s - nose - specOf(a.kind).L / 2, a.v); }
        l.sig.forEach((g, k) => { const d = g.s - c.s - nose, now = g.at[g.way]; if (now === 'green') c.stops[k] = undefined; else c.stops[k] ??= now === 'red' || c.v * c.v / 7 < d; if (now !== 'green' && d > 0 && c.stops[k]) ahead(d, 0); });
        if (!l.open && this.plain(l, l.len)) ahead(l.len - c.s - nose, 0);      // at a lane that ends at lights one waits for as long as somebody looks
        if (near < 120) {
          const fx = -Math.sin(c.h), fz = -Math.cos(c.h), see = (x, y, z, w, far, v, more) => { const a = x - c.x, b = z - c.z, f = a * fx + b * fz; if (f > 0 && f < far && Math.abs(a * fz - b * fx) < w && Math.abs(y - c.y) < 2.5 && ahead(f - nose - more, v)) urgent = true; return f; };
          if (!player.wheel) see(P.x, P.y, P.z, 1.75, 110, 0, 1.2); for (const q of folk) see(q.pos.x, q.pos.y, q.pos.z, s.W / 2 + .35, 60, 0, 1.2); for (const q of T.others || []) see(q.x, q.y, q.z, s.W / 2 + .4 + (own ? Math.min(3, Math.max(0, -Math.sign((q.x - c.x) * fz - (q.z - c.z) * fx) * own.v * (Math.cos(own.h) * fx - Math.sin(own.h) * fz)) * 1.5) : 0), 110, own ? Math.max(0, own.v * Math.cos(own.h - c.h)) : 0, 1.5);      // wider for a car that draws near from the side, by where it will be in a second and a half: one that came over from the lane beside, as at the end of a ramp, was only seen when the two all but touched
          const rx = P.x - c.x, rz = P.z - c.z, f = rx * fx + rz * fz, o = rx * fz - rz * fx; if (!player.wheel && f > -nose && f < nose + .35 && Math.abs(o) < s.W / 2 + .3 && c.v > 1 && Math.abs(P.y - c.y) < 1.4) { const e = -Math.sign(o) || 1; player.vel.set(-fz * e * 4 + fx * c.v * .4, 2.6, fx * e * 4 + fz * c.v * .4); player.speed *= .3; player.grounded = false; P.x += -fz * e * .12; P.z += fx * e * .12; c.v *= .8; }      // stepped out too late: shoved clear
        }
        const want = 2.6 + Math.max(0, c.v * 1.3 + c.v * dv / (2 * Math.sqrt(1.7 * 2.6))); c.a = Math.max(urgent ? -9 : -6.5, 1.7 * (1 - (c.v / c.v0) ** 4 - (want / Math.max(gap, .1)) ** 2)); c.v = Math.max(0, c.v + c.a * h); c.s += c.v * h; c.spin += c.v * h;
        if (c.s > l.len - 1) { c.on = false; c.v = 0; this.solid(c, false); return; }
        if (near < SOLID) { this.solid(c, true); this.drive_(c, c.s); } else { this.solid(c, false); const g = this.at(l, c.s); c.x = g.x; c.z = g.z; c.h = g.h; }
      });
      // who has left the road comes again at its beginning, as soon as there is room and nobody sees it
      const c = l.cars.find(c => !c.on), last = L.at(-1); if (c && (!last || last.s > LONG) && !this.plain(l, 0) && (l.next = (l.next ?? 0) - h) < 0) { l.next = 1 + Math.random() * 6; c.s = c.p = 0; c.v = Math.min(c.v0, last ? last.v + 2 : c.v0); c.stops = []; c.on = true; const g = this.at(l, 0); Object.assign(c, { x: g.x, z: g.z, h: g.h }); c.y = this.pose(c.x, c.z, c.h, c.kind, l.high).y; }
    }
  }
  solid(c, on) { if (!!c.hard === on || !c.body) return; c.hard = on; if (on) this.drive_(c, c.s, true); c.body.setEnabled(on); }
  render(alpha, dusk) {
    this.seen = []; if (!this.fleet) return; const F = this.fleet, E = this.eye; F.head.emissiveIntensity = [.5, 3, 7][dusk]; F.tail.emissiveIntensity = [.25, 1.2, 2.5][dusk]; F.paint.userData.lamps.value.set([.5, 3, 7][dusk], [.25, 1.2, 2.5][dusk]);
    for (const l of this.awake) for (const c of l.cars) if (c.on && Math.abs(c.x - E.x) < DRAWN && Math.abs(c.z - E.z) < DRAWN) { c.g = this.spot(c, c.p + (c.s - c.p) * alpha); this.seen.push(c); }
  }
  show(sees) { if (!this.fleet || !this.seen.length && this.idle) return; this.idle = !this.seen.length; Traffic.prototype.show.call(this, sees); }
  // Those near enough to matter to others: the map, whoever drives, and whoever walks
  *near(r = 300) { const P = this.eye; if (P) for (const l of this.awake) for (const c of l.cars) if (c.on && Math.abs(c.x - P.x) < r && Math.abs(c.z - P.z) < r) yield c; }
}
for (const k of ['at', 'spot']) WayCars.prototype[k] = Traffic.prototype[k]; WayCars.prototype.drive_ = Traffic.prototype.drive;
