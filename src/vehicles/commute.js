import RAPIER from '@dimforge/rapier3d-compat';
import { Fleet, KEEP } from './traffic.js';

// One regular who drives to work: in by the west road, into a bay behind the building, out of the car, and later home again.
const SPEED = 6.5, NOSE = 2.4, FAR = 60, angle = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Commuter {
  constructor(scene, world, physics, traffic, person) {
    Object.assign(this, { traffic, person, kind: 'modely', color: 0x0c0d0e, on: false, state: 'away', wait: 1, s: 0, v: 0, spin: 0, x: 0, y: -60, z: 0, h: 0, pitch: 0 }); person.car = this;
    this.fleet = new Fleet(scene, [this], true); this.body = physics.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -60, 0)); physics.world.createCollider(RAPIER.ColliderDesc.cuboid(.96, .6, 2.35).setTranslation(0, .85, 0), this.body);
    // corners rounded into a track of points a metre apart, each with a heading
    const trace = (P, r) => { const raw = []; P.forEach((p, i) => { const a = P[i - 1], b = P[i + 1]; if (!a || !b) return raw.push(p); const A = Math.hypot(a[0] - p[0], a[1] - p[1]), B = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(r, A * .49, B * .49), u = [p[0] + (a[0] - p[0]) * k / A, p[1] + (a[1] - p[1]) * k / A], w = [p[0] + (b[0] - p[0]) * k / B, p[1] + (b[1] - p[1]) * k / B]; for (let j = 0; j <= 10; j++) { const t = j / 10, q = 1 - t; raw.push([q * q * u[0] + 2 * q * t * p[0] + t * t * w[0], q * q * u[1] + 2 * q * t * p[1] + t * t * w[1]]); } });
      const out = []; let left = 0; for (let i = 1; i < raw.length; i++) { const [a, b] = [raw[i - 1], raw[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = left; for (; d < L; d += .5) out.push([a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L]); left = d - L; } out.push(raw.at(-1));
      return out.map((p, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)]; return { x: p[0], z: p[1], h: Math.atan2(a[0] - b[0], a[1] - b[1]) }; }); };
    // the road that curves in from the west, one lane each way (from OpenStreetMap), then the west lane down to the small lot
    const ROAD = [1257211408, 1494754093].flatMap((id, i) => world.roads.find(r => r.id === id).pts.slice(i)).concat([[-167.7, -204.5], [-169.2, -188]]), side = (P, o) => P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / L * o, p[1] + (b[0] - a[0]) / L * o]; });
    const B = this.bay = KEEP, Z = -182, inn = side(ROAD, 1.25), out = side([...ROAD].reverse(), 1.25);
    this.legs = { in: trace([...inn, [inn.at(-1)[0], Z], [B.x, Z], [B.x, B.z]], 5.2), back: trace([[-133, Z], [B.x, Z], [B.x, B.z]], 5.2).reverse(), out: trace([[-133, Z], [out[0][0], Z], ...out], 5.2) };   // back out facing the way he came
    for (const k in this.legs) { this.legs[k] = this.legs[k].map(p => ({ ...p })); let s = 0; this.legs[k].forEach((p, j, a) => { if (j) s += Math.hypot(p.x - a[j - 1].x, p.z - a[j - 1].z); p.s = s; }); }
  }
  at(s) { const L = this.leg; let i = this.seg || 0; while (i < L.length - 2 && L[i + 1].s < s) i++; while (i > 0 && L[i].s > s) i--; this.seg = i; const a = L[i], b = L[i + 1], f = Math.min(1, Math.max(0, (s - a.s) / (b.s - a.s || 1))); return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, h: a.h + angle(b.h - a.h) * f }; }
  take(k, s = 0) { this.leg = this.legs[k]; this.dir = k; this.seg = 0; this.s = s; this.v = 0; this.end = this.leg.at(-1).s; this.state = 'drive'; this.put(); this.old = null; }
  put() { const p = this.at(this.s); if (this.off) { p.x += Math.cos(p.h) * this.off; p.z -= Math.sin(p.h) * this.off; p.h -= Math.atan(this.lean || 0); } const f = this.traffic.pose(p.x, p.z, p.h, this.kind); Object.assign(this, p, f); }
  leave() { if (this.lent || this.astray) { this.person.getOut(); return; } this.take('back'); }
  step(h, player) {
    if (this.state === 'lent') return;      // you are driving it: src/vehicles/drive.js
    const P = player.cur, d = p => Math.hypot(P.x - p.x, P.z - p.z);
    if (this.state === 'away') { if ((this.wait -= h) > 0) return; if (d(this.legs.in[0]) < FAR) return; const near = this.first || this.legs.in.findIndex(p => p.x > -212); this.first = 0; this.on = true; this.off = 0; this.take('in', d(this.legs.in[near]) > FAR ? this.legs.in[near].s : 0); }
    this.old = { x: this.x, y: this.y, z: this.z, h: this.h, pitch: this.pitch, spin: this.spin }; if (this.state === 'drive') {
      const rev = this.dir === 'back', q = rev ? -1 : 1, fx = -Math.sin(this.h) * q, fz = -Math.cos(this.h) * q; let gap = 1e3; const see = (x, z, r) => { const rx = x - this.x, rz = z - this.z, f = rx * fx + rz * fz; if (f > 0 && f < 24 && Math.abs(rx * fz - rz * fx) < r) gap = Math.min(gap, f - NOSE - 1.2); };
      if (Math.abs(P.y - this.y) < 2.5) see(P.x, P.z, 1.5);
      // somebody standing in the lane: go round them if there is room
      { const rx = P.x - this.x, rz = P.z - this.z, f = rx * fx + rz * fz, c = this.at(this.s + Math.max(0, f)), side = (P.x - c.x) * Math.cos(c.h) - (P.z - c.z) * Math.sin(c.h), clear = o => { const x = c.x + Math.cos(c.h) * o, z = c.z - Math.sin(c.h) * o; return this.traffic.parked.every(q => Math.hypot(q.x - x, q.z - z) > 3.4); }; let to = 0; if (!rev && f > -5 && f < 22 && Math.abs(side) < 2.1 && player.speed < 1.5) { const a = side > 0 ? side - 2.4 : side + 2.4, b = side > 0 ? side + 2.4 : side - 2.4; to = clear(a) ? a : clear(b) ? b : 0; } const k = Math.max(-.32, Math.min(.32, (to - (this.off || 0)) * .5)), move = k * this.v * h; this.lean = this.v > .2 ? k : 0; this.off = (this.off || 0) + move; if (!to && Math.abs(this.off) < .01) this.off = 0; } for (const o of this.traffic.people?.list || []) if (o.on && !o.hidden) see(o.pos.x, o.pos.z, 1.4); for (const c of this.traffic.loop.cars) if (c.on) see(c.x, c.z, 2.1); for (const q of this.traffic.others || []) see(q.x, q.z, 1.15); const t = this.traffic.truck; if (t?.on) for (const k of [-3, 0, 3]) see(t.x + Math.sin(t.h) * k, t.z + Math.cos(t.h) * k, 2.4); if (t?.room) see(t.room.x, t.room.z, 2.6);
      const a = this.at(Math.min(this.end, this.s + 4)), bend = Math.abs(angle(a.h - this.h)), left = this.dir === 'out' ? 1e3 : this.end - this.s, v0 = Math.min(rev ? 1.3 : SPEED / (1 + bend * 3), Math.sqrt(Math.max(0, 1.5 * left)) + .1, Math.sqrt(Math.max(0, 3 * gap)));
      this.v += Math.max(-5 * h, Math.min(1.6 * h, v0 - this.v)); this.s = Math.min(this.end, this.s + this.v * h); this.spin += this.v * q * h; this.put();
      if (this.s >= this.end - .03) { if (this.dir === 'in') { this.state = 'parked'; this.v = 0; this.person.getOut(); } else if (rev) this.take('out'); else if (d(this) > FAR) { this.state = 'away'; this.on = false; this.wait = 10 + Math.random() * 14; this.y = -60; } }
    }
    this.body.setNextKinematicTranslation({ x: this.x, y: this.y, z: this.z }); this.body.setNextKinematicRotation({ x: 0, y: Math.sin(this.h / 2), z: 0, w: Math.cos(this.h / 2) });
  }
  render(alpha, dusk) { if (this.state === 'lent') return; const o = this.old || this, L = k => o[k] + (this[k] - o[k]) * alpha; this.fleet.place(this, L('x'), L('y'), L('z'), o.h + angle(this.h - o.h) * alpha, L('pitch'), this.spin); this.fleet.flush(); const lit = this.state === 'drive'; this.fleet.head.emissiveIntensity = lit ? [.5, 3, 7][dusk] : .05; this.fleet.tail.emissiveIntensity = lit ? this.v < 1 ? 3 : [.25, 1.2, 2.5][dusk] : .1; }
}
