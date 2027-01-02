// Cars that come to the parking garage and leave it, and the police car that often stands in front.
// They come from Holmes Avenue or from the south, go in by the north drive, stand in a real bay for a while and leave by the south drive. They stop for whoever is
// on a crosswalk or in their way. Everything happens on tracks of points, so that they cost little; they come and go only where nobody sees it.
import RAPIER from '@dimforge/rapier3d-compat';
import { Fleet, specOf } from './traffic.js';
import { LANE, SPOTS, BAR, STOP_X } from '../places/campus/garagefront.js';

const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], angle = a => Math.atan2(Math.sin(a), Math.cos(a)), lim = (x, a, b) => Math.max(a, Math.min(b, x));
const MID = [554, -330], NEAR = 250;
// so many metres to the right of a row of points
const side = (P, o) => P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / L * o, p[1] + (b[0] - a[0]) / L * o]; });
const WEST = [[740, -490.9], [729.4, -491.6], [694.8, -489.9], [661, -490.6], [602.5, -495.4], [572, -498.1]], EAST = [[575, -484.3], [621.4, -479.7], [669.6, -477.1], [730.6, -478.6], [742, -479.6]];
const SOUTH = [[554, -216.6], [554.6, -187.3], [556.4, -173.1], [559.2, -158.5], [561.3, -149.2], [565.5, -131.2], [574.1, -98.2], [576.5, -88.1], [580.6, -70.6], [583, -60.3], [584.5, -48.6], [586.9, -19.7], [586.3, 11.4], [586, 24.1]];
const FROM = { north: [...side(WEST, -1.8), [552.2, -497.6], [551.4, -486], [550.1, -468], [550.1, -366.6]], south: [...side([...SOUTH].reverse(), 1.9), [558.6, -236], [558.6, -366.6]] };
const TO = { north: [[558.6, -293], [558.4, -483.8], ...side(EAST, 1.8)], south: [[550.1, -293], [550.1, -236], ...side(SOUTH, 1.9)] };
// Corners rounded into points half a metre apart, with a heading and a speed that suits what follows.
function trace(P, r) {
  const raw = []; P.forEach((p, i) => { const a = P[i - 1], b = P[i + 1]; if (!a || !b) return raw.push(p); const A = Math.hypot(a[0] - p[0], a[1] - p[1]), B = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(r, A * .49, B * .49), u = [p[0] + (a[0] - p[0]) * k / A, p[1] + (a[1] - p[1]) * k / A], w = [p[0] + (b[0] - p[0]) * k / B, p[1] + (b[1] - p[1]) * k / B]; for (let j = 0; j <= 10; j++) { const t = j / 10, q = 1 - t; raw.push([q * q * u[0] + 2 * q * t * p[0] + t * t * w[0], q * q * u[1] + 2 * q * t * p[1] + t * t * w[1]]); } });
  const out = []; let left = 0; for (let i = 1; i < raw.length; i++) { const [a, b] = [raw[i - 1], raw[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = left; for (; d < L; d += .5) out.push([a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L]); left = d - L; } out.push(raw.at(-1));
  let s = 0; const T = out.map((p, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)]; if (i) s += Math.hypot(p[0] - a[0], p[1] - a[1]); return { x: p[0], z: p[1], h: Math.atan2(a[0] - b[0], a[1] - b[1]), s }; });
  T.forEach((p, i) => { const a = T[Math.max(0, i - 4)], b = T[Math.min(T.length - 1, i + 4)], k = Math.abs(angle(b.h - a.h)) / Math.max(1, b.s - a.s); p.v = Math.min(p.x < 519.5 ? 3.2 : p.x < 546 ? 5 : p.z < -478 ? 12 : 10.5, Math.sqrt(2.2 / Math.max(k, .001))); }); for (let i = T.length - 2; i >= 0; i--) T[i].v = Math.min(T[i].v, Math.sqrt(T[i + 1].v ** 2 + 2 * 1.9 * (T[i + 1].s - T[i].s))); return T;
}
const flip = T => { const L = T.at(-1).s; return [...T].reverse().map(p => ({ ...p, s: L - p.s })); };

class Car {
  constructor(M, kind, color) {
    Object.assign(this, { M, kind, color, on: false, state: 'away', wait: 0, s: 0, v: 0, spin: 0, x: 0, y: -60, z: 0, h: 0, pitch: 0, roll: 0, trips: 0 }); const q = specOf(kind); this.L = q.L / 2; this.W = q.W / 2;
    this.fleet = new Fleet(M.scene, [this], true); this.meshes = [...Object.values(this.fleet.sets).flat(), ...this.fleet.wheels]; if (M.touch) for (const m of this.fleet.wheels) m.castShadow = false; for (const k in this.fleet.beacon) this.fleet.beacon[k].emissiveIntensity = .15; this.show(false);
    this.body = M.physics.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -60, 0)); M.physics.world.createCollider(RAPIER.ColliderDesc.cuboid(this.W, .6, this.L).setTranslation(0, .85, 0), this.body);
  }
  show(v) { if (this.seen === v) return; this.seen = v; for (const m of this.meshes) m.visible = v; }
  at(s) { const L = this.leg; let i = this.seg || 0; while (i < L.length - 2 && L[i + 1].s < s) i++; while (i > 0 && L[i].s > s) i--; this.seg = i; const a = L[i], b = L[i + 1], f = lim((s - a.s) / (b.s - a.s || 1), 0, 1); return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, h: a.h + angle(b.h - a.h) * f }; }
  put() { const p = this.at(this.s); Object.assign(this, p, this.M.traffic.pose(p.x, p.z, p.h, this.kind)); }
  // Along a new track. Where it has to stop, or to let others go first, is worked out here.
  take(leg, state, rev) { Object.assign(this, { leg, state, rev: !!rev, seg: 0, s: 0, end: leg.at(-1).s, stuck: 0 }); this.holds = rev ? [] : this.M.holds(this); this.put(); this.old = null; }
  stand(b) { Object.assign(this, { bay: b, state: 'stay', x: b.x, z: b.z, h: b.h, v: 0, on: true, old: null }); Object.assign(this, this.M.traffic.pose(b.x, b.z, b.h, this.kind)); this.sync(true); }
  off_() { this.on = false; this.state = 'away'; this.y = -60; this.v = 0; this.sync(true); this.show(false); }
  sync(jump) { const t = { x: this.x, y: this.y, z: this.z }, q = { x: 0, y: Math.sin(this.h / 2), z: 0, w: Math.cos(this.h / 2) }; if (jump) { this.body.setTranslation(t, true); this.body.setRotation(q, true); } else { this.body.setNextKinematicTranslation(t); this.body.setNextKinematicRotation(q); } }

  // ---- what it does
  plan(h) {
    const M = this.M; if ((this.wait -= h) > 0) return;
    if (this.state === 'away') {
      const b = this.bay = M.free(this); if (!b) { this.wait = 8; return; } const ways = Object.keys(FROM).filter(k => { const [x, z] = FROM[k][0]; return M.unseen(x, z) && M.cars.every(c => c === this || !c.on || Math.hypot(c.x - x, c.z - z) > 40) && M.moving.every(c => Math.hypot(c.x - x, c.z - z) > 40); }); if (!ways.length) { this.bay = null; this.wait = 2; return; }
      this.on = true; this.take(trace([...FROM[pick(ways)], ...M.into(b)], 6.6), 'come'); this.v = 8; this.sync(true);
    } else if (this.state === 'stay') {
      if (this.officer && !this.officer.ready()) { this.wait = 1; return; } if (M.beside(this)) { this.wait = 2; return; } const b = this.bay; if (b.front) { this.take(trace([...M.out(b), ...this.goal()], 6.6), 'go'); return; } this.take(flip(trace([[b.ax, b.z - 7.6], [b.ax, b.z], [b.x, b.z]], 5.2)), 'back', true);
    }
  }
  goal() { const M = this.M, k = Object.keys(TO), far = k.filter(n => { const [x, z] = TO[n].at(-1); return M.unseen(x, z); }); return TO[pick(far.length ? far : k)]; }
  arrive() {
    const M = this.M; if (this.state === 'come') { this.state = 'stay'; this.v = 0; this.came = (this.came || 0) + 1; this.wait = this.stayFor(); this.officer?.arrive(this); }
    else if (this.state === 'back') { this.v = 0; this.take(trace([...M.out(this.bay), ...this.goal()], 6.6), 'go'); this.bay = null; } else if (M.unseen(this.x, this.z)) { this.trips++; this.off_(); this.wait = this.kind === 'police' ? rnd(35, 90) : rnd(8, 35); }
  }
  stayFor() { return this.kind === 'police' ? rnd(120, 260) : this.bay.front ? rnd(45, 110) : rnd(30, 100); }
  step(h) {
    if (this.state === 'away' || this.state === 'stay') { this.plan(h); if (this.state === 'away' || this.state === 'stay') { this.old = null; return; } }
    const M = this.M; this.old = { x: this.x, y: this.y, z: this.z, h: this.h, pitch: this.pitch, spin: this.spin, roll: this.roll }; const free = Math.min(this.room(), this.stops(h)), left = this.end - this.s;
    if (this.state === 'go' && this.bay && this.s > 14) this.bay = null; const p = this.leg[Math.min(this.leg.length - 1, (this.seg || 0) + 2)]; let v0 = this.rev ? 1.4 : p.v; if (this.state !== 'go') v0 = Math.min(v0, Math.sqrt(Math.max(0, 1.6 * left)) + .08); v0 = Math.min(v0, Math.sqrt(Math.max(0, 5 * free)));
    this.a = lim((v0 - this.v) / h, -8, 1.8); this.v = Math.max(0, this.v + this.a * h); if (free < .05) this.v = Math.max(0, this.v - 8 * h); this.s = Math.min(this.end, this.s + this.v * h); this.spin += this.v * (this.rev ? -1 : 1) * h; this.put(); this.sync(); this.stuck = this.v < .1 ? this.stuck + h : 0;
    if (this.s >= this.end - .03) this.arrive();
  }
  // How far the way ahead is clear.
  room() {
    const M = this.M, L = this.leg, look = this.v * this.v / 5 + 7, s0 = this.s, m = this.L, out = { d: 1e3 }; const see = (x, z, r, who) => { if (Math.abs(x - this.x) + Math.abs(z - this.z) > look + 16) return; for (let i = this.seg; i < L.length && L[i].s < s0 + look + m; i += 2) { const p = L[i]; if (Math.hypot(p.x - x, p.z - z) > r + this.W) continue; const at = p.s - s0; if (at < -.5) continue; const e = Math.sqrt(Math.max(0, (r + this.W) ** 2)), d = at - m - .9; if (at < m * .8 && who !== 'folk' && Math.hypot(x - this.x, z - this.z) > e + .3) continue; if (d < out.d) { out.d = d; out.who = who; } return; } };
    for (const f of M.folk) if (Math.abs(f.y - this.y) < 2.2) see(f.x, f.z, .5, 'folk'); const shy = this.stuck > 14 && (this.stuck | 0) % 5 < 2; for (const c of M.cars) if (c !== this && c.on && !(shy && c.v < .1 && c.state !== 'stay')) for (const k of [-1, 0, 1]) see(c.x + Math.sin(c.h) * k * (c.L - .8), c.z + Math.cos(c.h) * k * (c.L - .8), .95, c); for (const c of M.moving) for (const k of [-1.5, 0, 1.5]) see(c.x + Math.sin(c.h) * k, c.z + Math.cos(c.h) * k, 1, c); for (const q of M.traffic.others || []) if (Math.abs(q.y - this.y) < 2.2) see(q.x, q.z, .35, 'you'); this.sees = out.who; return Math.max(0, out.d);
  }
  // Crosswalks, stop signs, and whoever has the right of way.
  stops(h) {
    let d = 1e3; for (const q of this.holds) { if (q.done) continue; const left = q.s - this.s; if (left < -1.2) { q.done = true; continue; } if (left > this.v * this.v / 4 + 9) continue;
      if (q.stop) { if (left < .8 && this.v < .2) q.t += h; if (q.t > 1.1 && q.ok()) { q.done = true; continue; } d = Math.min(d, left); } else if (!q.ok() && left > this.v * this.v / 14 - .3) d = Math.min(d, left); } this.held = d < 5; return Math.max(0, d);
  }
  render(alpha, dusk, eye, dir) {
    const o = this.old || this, L = k => o[k] + (this[k] - o[k]) * alpha, x = L('x'), z = L('z'), dx = x - eye.x, dz = z - eye.z, d = Math.hypot(dx, dz), v = this.on && d < 330 && (d < 40 || dx * dir.x + dz * dir.z > -.1 * d); this.show(v); if (!v) return;
    this.fleet.place(this, x, L('y'), z, o.h + angle(this.h - o.h) * alpha, L('pitch'), L('spin'), L('roll')); this.fleet.flush(); const go = this.state !== 'stay'; this.fleet.head.emissiveIntensity = go ? [.5, 3, 7][dusk] : .05; this.fleet.tail.emissiveIntensity = go ? this.a < -1 || this.v < .3 ? 3.2 : [.25, 1.2, 2.5][dusk] : .1;
  }
}

export const CROSS = [{ z0: -376, z1: -373.4 }, { z0: -261.3, z1: -258.6 }, { z0: -160.2, z1: -156.9 }];
export class GarageCars {
  constructor(o) {
    Object.assign(this, o, { cars: [], folk: [], moving: [] }); this.eye = o.camera.position; this.dir = { x: 0, z: 1 }; this.V = this.eye.clone();
    // free bays on the ground floor, on both sides of the aisle in the middle
    this.bays = []; for (const [x, ax, h] of [[496.4, 489, -Math.PI / 2], [482.8, 490.4, Math.PI / 2]]) for (let i = 3; i < 15; i++) { const z = -362.4 + (i + .5) * 2.74; if (this.traffic.parked.every(c => Math.abs(c.y - 6) > 1.5 || Math.hypot(c.x - x, c.z - z) > 2)) this.bays.push({ x, z, ax, h }); } this.front = SPOTS.map(s => ({ ...s, front: true }));
    const kinds = [['cx5', 0x7d0d15], ['model3', 0xeeeeec], ['camry', 0x565b61]]; for (const [k, c] of o.touch ? kinds.slice(1, 2) : kinds) this.cars.push(new Car(this, k, c)); this.police = new Car(this, 'police', 0xf4f4f2); this.cars.push(this.police);
    this.police.stand(this.front[2]); this.police.wait = rnd(60, 150); this.cars[0].stand(pick(this.bays)); this.cars[0].wait = rnd(4, 15); if (!o.touch) { this.cars[1].stand(this.front[0]); this.cars[1].wait = rnd(30, 70); this.cars[2].wait = rnd(2, 10); }
    Object.defineProperty(this.traffic, 'visitors', { configurable: true, get: () => this.awake ? this.cars.filter(c => c.on) : [] }); this.awake = true;
  }
  unseen(x, z) { const a = x - this.eye.x, b = z - this.eye.z, d = Math.hypot(a, b); return d > 190 || d > 24 && (a * this.dir.x + b * this.dir.z) / d < .2; }
  // A bay nobody has: the police car stands out in front, now and then somebody else does for a few minutes.
  free(car) {
    const taken = b => this.cars.some(c => c !== car && c.bay === b) || (this.traffic.others || []).some(q => Math.hypot(q.x - b.x, q.z - b.z) < 4.5); if (car.kind === 'police') return taken(this.front[2]) ? null : this.front[2];
    if (Math.random() < .35 && !taken(this.front[0]) && !taken(this.front[1])) return this.front[0]; const L = this.bays.filter(b => !taken(b)); return L.length ? pick(L) : null;
  }
  into(b) { return b.front ? [[LANE, -366.6], [LANE, b.z - 12.4], [b.x, b.z - 3.4], [b.x, b.z]] : [[526, -366.8], [516, -367.9], [b.ax, -367.9], [b.ax, b.z], [b.x, b.z]]; }
  out(b) { return b.front ? [[b.x, b.z], [b.x, b.z + 3.2], [LANE + .4, b.z + 12.2], [LANE + .4, -293]] : [[b.ax, b.z - 7.6], [b.ax, -291.3], [514, -291.3], [528, -293]]; }
  // Somebody right behind a car that wants to back out, or in front of one that pulls away.
  beside(c) { return this.folk.some(f => Math.abs(f.y - c.y) < 2 && Math.hypot(f.x - c.x, f.z - c.z) < 4 && !f.officer); }
  coming(x0, z0, x1, z1, dx, dz, me) { const hit = (x, z, h, v) => v > .6 && x > x0 && x < x1 && z > z0 && z < z1 && -Math.sin(h) * dx - Math.cos(h) * dz > .6; return this.cars.some(c => c !== me && c.on && hit(c.x, c.z, c.h, c.v)) || this.moving.some(c => hit(c.x, c.z, c.h, Math.abs(c.v || 0))); }
  holds(c) {
    const T = c.leg, out = [], add = (test, back, stop, ok) => { const p = T.find(test); if (p && p.s - back > .5) out.push({ s: p.s - back, stop, ok, t: 0 }); }, n = c.L, down = p => Math.cos(p.h) < -.9, up = p => Math.cos(p.h) > .9, west = p => Math.sin(p.h) > .9, east = p => Math.sin(p.h) < -.9, street = p => p.x > 547.5 && p.x < 561;
    for (const [i, k] of CROSS.entries()) { add(p => street(p) && down(p) && p.z > k.z0 - 3.4 && p.z < k.z0 - 1, n + .3, false, () => !this.walkers(i)); add(p => street(p) && up(p) && p.z < k.z1 + 3.4 && p.z > k.z1 + 1, n + .3, false, () => !this.walkers(i)); }
    const T0 = T[0]; if (T0.x < 535 && T0.z > -350 && T0.z < -299 && T0.x > 520) add(p => p.x < 533 && p.z > BAR, n + .3, true, () => !this.coming(517, -298, 531, -287, 1, 0, c));
    add(p => east(p) && p.x > STOP_X && p.z > -299 && p.z < -287, n + .3, true, () => !this.coming(547, -365, 553, -293, 0, 1, c) && !(T.at(-1).z < -400 && this.coming(556, -293, 561, -225, 0, -1, c)) && !this.folk.some(f => f.x > 541 && f.x < 549 && Math.abs(f.z + 293) < 3.2));
    if (T0.z > 0) add(p => p.x > 556 && up(p) && p.z < -356.5, n, false, () => !this.coming(547, -440, 553, -367, 0, 1, c));
    const light = this.traffic.wright;      // the traffic light at Holmes Avenue, where there is one
    if (T0.x > 700 && light) add(p => p.x < 567.5 && p.z < -485, n + .3, false, () => light.main === 'green');
    if (T0.x > 700) add(p => p.x < 559.5 && p.z < -490, n, false, () => !this.coming(470, -492, 550, -480, 1, 0, c));
    add(p => p.x > 556 && p.x < 561 && up(p) && p.z < (light ? -475.3 : -473), n + .3, !light, () => (!light || light.side === 'green') && !this.coming(490, -492, 562, -479, 1, 0, c) && !this.folk.some(f => f.x > 552 && f.x < 565 && f.z > -480 && f.z < -474.5)); return out;
  }
  // Is anybody on this crosswalk, or waiting at its kerb to go over?
  walkers(i) { const { z0, z1 } = CROSS[i]; return this.folk.some(f => f.z > z0 - .8 && f.z < z1 + .8 && f.x > 547.3 && f.x < 561.2) || !!this.life?.waiting(i); }
  // Can somebody go over now? Every car near is standing, or far enough away to stop.
  clear(i) { const z = (CROSS[i].z0 + CROSS[i].z1) / 2, near = (x, zc, h, v) => { if (x < 546 || x > 562.5 || v < .5) return false; const d = (z - zc) * -Math.cos(h); return d > -4 && d < 6 + v * 3; }; return !this.cars.some(c => c.on && near(c.x, c.z, c.h, c.v)) && !this.moving.some(c => near(c.x, c.z, c.h, Math.abs(c.v || 0))); }

  look(player) {
    const F = this.folk, P = player.cur; F.length = 0; if (!player.wheel) F.push({ x: P.x, y: P.y, z: P.z }); for (const p of this.traffic.people?.all || []) if (p.on && !p.hidden && !p.inn && !p.aboard && Math.abs(p.pos.x - MID[0]) < 260) F.push({ x: p.pos.x, y: p.pos.y, z: p.pos.z, officer: p.officer }); this.moving.length = 0; for (const c of this.others()) if (!this.cars.includes(c) && Math.abs(c.x - 600) < 260 && c.z < 60 && c.z > -560) this.moving.push(c.v === undefined ? { x: c.x, z: c.z, h: c.h, v: Math.abs(this.drive.u || 0) } : c);
    for (const l of this.traffic.streets || []) for (const c of l.cars) if (c.on !== false && Math.abs(c.x - 600) < 260 && !this.moving.includes(c)) this.moving.push(c);
  }
  step(h, player) {
    const P = player.cur; if (this.tick = !this.tick) { const was = this.awake; this.awake = Math.hypot(P.x - MID[0], P.z - MID[1]) < NEAR; if (was && !this.awake) for (const c of this.cars) { c.show(false); c.body.setEnabled(false); } if (!was && this.awake) for (const c of this.cars) c.body.setEnabled(true); if (this.awake) this.look(player); }
    if (!this.awake) return; for (const c of this.cars) c.step(h); this.wrong(P); if (!this.fines && this.tickets()) { const t = this.fines = this.tickets(), was = t.fine.bind(t); t.fine = c => was(c) || SPOTS.some(s => Math.abs(s.x - c.x) < 1.4 && Math.abs(s.z - c.z) < 2.4); }
  }
  // You drive in where it says "Do not enter": told once.
  wrong(P) { const D = this.drive; if (this.told || !D.on || D.host || Math.abs(D.u) < 1 || P.z < -298 || P.z > -288 || P.x > 537 || P.x < 519) return; const x = -Math.sin(D.h) * Math.sign(D.u); if (x < -.7) { this.told = true; D.say('Oops, this is the way out. The way in is the next drive to the north.', 5); } }
  render(alpha, dusk, camera) { if (!this.awake) return; this.eye = camera.position; camera.getWorldDirection(this.V); this.dir.x = this.V.x; this.dir.z = this.V.z; for (const c of this.cars) c.render(alpha, dusk, this.eye, this.dir); }
}
