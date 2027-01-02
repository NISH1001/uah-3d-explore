import * as THREE from 'three';
import { specOf } from '../vehicles/traffic.js';
import { TECH_IN, TECH_OUT } from './lanes.js';

// Traffic signals share one clock; each junction has its own offset. The side street gets its green while Sparkman waits,
// unless somebody pushed the button: then everybody waits, and people walk. Walkers and waiting cars take turns, so a steady stream of one never keeps the other there.
// Whoever waits in a car at the side street calls want() each step.
export const CYCLE = 58, YELLOW = 30, RED = 34;
export class Signal {
  constructor(traffic, off) { Object.assign(this, { traffic, off, call: false, serve: false }); }
  get t() { return (this.traffic.clock + this.off) % CYCLE; }
  get main() { const t = this.t; return t < YELLOW ? 'green' : t < RED ? 'yellow' : 'red'; }
  get side() { const t = this.t; return this.serve || t < RED + 1.5 || t > CYCLE - 1.5 ? 'red' : t < CYCLE - 5 ? 'green' : 'yellow'; }
  // What the pedestrian display shows. Only a pushed button brings up the walk phase.
  get ped() { const u = this.t - RED - 1.5, on = this.serve && u >= 0; return { walk: on && u < 7, left: on && u >= 7 && u < 21 ? Math.ceil(21 - u) : 0, flash: u % 1 < .55, called: this.call }; }
  get sideEnd() { return CYCLE - 1.5; }
  get walk() { const u = this.t - RED - 1.5; return this.serve && u >= 0 && u < 5.5; }
  press() { if (this.call) return false; return this.call = true; }
  want() { this.wants = this.traffic.clock; }
  step() {
    const t = this.t; if (t < RED) this.serve = this.set = false; if (this.call && t > 14 && t < YELLOW - 3) this.off = (this.off + YELLOW - 3 - t) % CYCLE;   // shorten a long green once somebody is waiting
    if (!this.set && t >= RED && t < RED + 1) { this.set = true; const cars = Math.abs(this.traffic.clock - this.wants) < 1; if (this.call && !(this.walked && cars)) { this.serve = this.walked = true; this.call = false; } else this.walked = false; }
  }
}

// ---- cars that turn right between Technology Drive and Sparkman Drive. Each drives a round: in from the side street, along Sparkman to the
// edge of the map and round again from the other end, and back into the side street. Streets from OpenStreetMap, corners and lanes from the lidar.
const WEST = [[-402, 401.8], ...TECH_IN.filter(p => p[0] > -400 && p[0] < -60), [-60, 372.7], [-44, 373], [-39.5, 373], [-36, 373.8], [-32.6, 376.5], [-30.4, 381.5], [-29.7, 388], [-29.8, 396]];
const WESTWARD = [[-28.2, 350.5], [-29.8, 353.6], [-33.5, 355.7], [-38, 356.2], [-45, 356.1], ...TECH_OUT.filter(p => p[0] > -400 && p[0] < -60), [-402, 384.6]];
const EAST = [[563.2, 310.5], [556.9, 334.4], [551.8, 346.8], [541, 361.8], [523.2, 376.3], [503, 386.5], [474.3, 395.5], [441.7, 401.8], [403.4, 406], [366, 408.1], [324.3, 407.4], [280.2, 402], [250.9, 396], [228.7, 388.9], [208.7, 378.9], [190.5, 365.5], [166.5, 356.6], [143.4, 350.2], [120.1, 346.6], [88.8, 347.4], [78.4, 349.3]];
const beside = (l, d) => l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / L * d, p[1] + (b[0] - a[0]) / L * d]; });   // d metres to the right
const WESTIN = [...beside(EAST, 1.9), [40, 354.6], [10, 360], [3, 361.4], [-2, 361.3], [-6.5, 360], [-9.6, 356.5], [-11.2, 351], [-11.4, 344]];
const EASTWARD = [[-9.2, 388], [-9.1, 383], [-8.6, 378.5], [-6, 373], [-1, 369.5], [5, 368], [20, 365.2], [40, 361.4], [60, 356.4], ...beside([...EAST].reverse(), 1.9)];
export class Turns {
  constructor(traffic, make, size, each) {
    this.T = traffic; this.size = size; const [, north, , south] = traffic.lanes, leg = (pts, o) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'), P = c.getSpacedPoints(Math.round(c.getLength())).map(p => [p.x, p.z]); return { pts: P, len: P.length - 1, cars: [], ...o }; };
    const near = (l, x, z) => { let k = 0, m = 1e9; l.pts.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < m) { m = d; k = i; } }); return k; }, at = (l, z, off) => { const p = l.pts[near(l, -15, z)]; return [p[0] + off, p[1]]; };
    const west = leg(WEST, { into: south, side: true }), out = leg([south.pts[near(south, -28, 348)], ...WESTWARD], { from: south }), east = leg(WESTIN, { into: north, side: true }), away = leg([[492, 0], [485, .2], [472, 2.4], [462, 3.6], [440, 3.7], [420, 3.7], [400, 3.65]].map(([z, o]) => at(north, z, o)).concat(EASTWARD), { from: north });
    west.stop = near(west, -39.2, 373); east.stop = near(east, 2.2, 361.4); away.stop = near(away, -9.2, 386.3); out.next = west; away.next = east; this.legs = [west, out, east, away];
    for (const l of [west, east]) l.merge = near(l.into, ...l.pts.at(-1)); for (const l of [out, away]) l.leave = near(l.from, ...l.pts[0]);
    this.cars = []; for (const [i, l] of [[1, west], [3, east]]) for (let k = 0; k < 4; k += 4 / each) { const c = { ...make(), v: 8, spin: 0, stops: [], turn: this.legs[i], cruise: 18 + Math.random() * 3 }; if (k < 2) this.put(c, l, l.stop - 30 - k * l.stop * .5); else this.put(c, l.into, l.into.len * (k === 2 ? .35 : .62)); this.cars.push(c); }
  }
  put(c, l, s) { c.lane = l; c.s = c.p = s; c.stops = []; c.free = false; c.halt = 0; c.v0 = l.into || l.from ? 11 : c.cruise; l.cars.push(c); }
  // Nobody on Sparkman close enough to matter where this leg joins it.
  clear(l, back) { const [x, z] = l.pts.at(-1); return !l.into || l.into.cars.every(o => o.s > l.merge + 9 || o.s < l.merge - back) && !(this.T.others || []).some(q => Math.hypot(q.x - x, q.z - z) < 14); }
  // Cars half on Sparkman, half round the corner: whoever drives there has to see them too.
  get edge() { return this.legs.flatMap(l => l.cars.filter(c => l.from ? c.s < 13 : c.s > l.len - 16).map(c => ({ pos: c }))); }
  step(h, P) {
    const T = this.T, S = T.tech, sign = S.ped.walk || S.ped.left > 0;
    for (const l of this.legs) {
      if (l.from) for (const c of [...l.from.cars]) if (c.turn === l) { const d = l.leave - c.s; if (!l.stop && d > 0 && d < 90) c.v0 = Math.min(c.cruise, Math.sqrt(16 + 3.4 * d)); else if (d <= 0 && d > -8) { l.from.cars.splice(l.from.cars.indexOf(c), 1); const v = c.v0; this.put(c, l, -d); c.v0 = Math.min(v, 11); } }
      l.cars.sort((a, b) => b.s - a.s);
      l.cars.forEach((c, i) => {
        c.p = c.s; const nose = this.size(c), fx = -Math.sin(c.h), fz = -Math.cos(c.h); let gap = 1e3, dv = 0, urgent = false; const see = (x, z, r) => { const X = x - c.x, Z = z - c.z, f = X * fx + Z * fz; if (f > 0 && f < 22 && Math.abs(X * fz - Z * fx) < r && f - nose - 1.4 < gap) { gap = Math.max(f - nose - 1.4, .05); dv = c.v; urgent = true; } };
        if (i) { const a = l.cars[i - 1]; gap = a.s - c.s - nose - this.size(a); dv = c.v - a.v; }
        // at the line: go on green; on red a right turn is fine after a stop, but never while the sign is lit
        if (l.stop && !c.free && c.s + nose < l.stop + 1) { const d = l.stop - c.s - nose, green = (l.side ? S.side : S.main) === 'green'; c.halt = d < 5 && c.v < .3 ? c.halt + h : c.halt; if (l.side && d < 5 && c.v < .3) S.want(); if (!sign && d < c.v * c.v / 5 + 5 && (green ? this.clear(l, 20) : c.halt > 1.2 && !S.call && !S.serve && (S.t < RED - 5 || S.t > RED + 1.5) && this.clear(l, 130))) c.free = true; else if (d < gap) { gap = Math.max(d + 1.6, .1); dv = c.v; } }
        if (Math.abs(P.y - c.y) < 2.5) see(P.x, P.z, 1.7); for (const q of T.people ? [...T.people.all, ...T.people.others || []] : []) if (q.on && !q.hidden && !q.aboard) see(q.pos.x, q.pos.z, specOf(c.kind).W / 2 + .35); for (const q of T.others || []) see(q.x, q.z, 1.3);
        const g = T.at(l, Math.min(l.len, c.s + 3 + c.v * .9)), bend = Math.abs(Math.atan2(Math.sin(g.h - c.h), Math.cos(g.h - c.h))), v0 = Math.max(3.2, c.v0 / (1 + bend * 2.4)), want = 2 + Math.max(0, c.v * 1.2 + c.v * dv / 4); c.a = Math.max(urgent ? -8 : -4.5, 1.7 * (1 - (c.v / v0) ** 4 - (want / Math.max(gap, .1)) ** 2)); c.v = Math.max(0, c.v + c.a * h); c.s += c.v * h; c.spin += c.v * h;
      });
      const c = l.cars[0]; if (c && c.s > l.len - 1) { const to = l.into || l.next, s = l.into ? l.merge : 0; if (l.next && to.cars.some(o => o.s < 16)) { c.s = c.p = l.len - 1; c.v = 0; } else { l.cars.shift(); this.put(c, to, s); T.drive(c, s, l.next); } }
      for (const c of l.cars) if (c.s !== c.p) T.drive(c, c.s);
    }
  }
}
