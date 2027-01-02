// A figure on a climbing wall: climbsim.js moves hips, chest, hands and feet by the forces in arms and legs, and calm.js lays the figure over it. The same for the player and for the other people who climb.
// All places are in the axes of the room. After photos and what is taught: hips close to an upright wall, knees out to the side, long arms, elbows down, the free arm hanging down to be shaken, one hand in the bag of chalk behind the back.
import * as THREE from 'three';
import { figure } from '../people/calm.js';
import { WALL, MATS, reach, newReach } from './climbwall.js';
import { Sim, matOf } from './climbsim.js';
import { lit, hang, anchor } from './climbgym.js';

const { sin, cos, max, min, abs, hypot, atan2, asin, PI, exp } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, HIP = .9, v3 = () => [0, 0, 0], T_ = v3(), D_ = v3(), D2 = v3();
export class Cling extends Sim {
  constructor() { super(); this.look = v3(); this.tremble = 0; this.yaw = 0; this.at = v3(); const p = this.Q = { hip: [0, HIP, 0], pel: [v3(), v3()], chest: [v3(), v3()], head: [v3(), v3()], feet: [0, 1].map(() => ({ p: v3(), toe: v3(), up: [0, 1, 0] })), knee: [v3(), v3()], arms: [0, 1].map(() => ({ p: v3(), f: v3(), n: v3(), pole: v3() })) }; this.o = { a: p, b: p, k: 1, w: 1, z: 0, y: 0, t: 0, sway: 0 }; }
  step(dt) { this.dt_ = dt; super.step(dt); const o = this.out_, q = this.tremble, b = sin(this.t * 1.7) * .004; o.H[1] += b + q * sin(this.t * 61) * .0022; o.C[1] += b * 1.4 + q * sin(this.t * 53) * .003; }
  get wild() { return this.mode === 'air' && !(this.cable && this.cable.pull > 0); }
  // Lay it over a figure, which stands at `at`, turned by `yaw`, in the axes of the room.
  pose(R) {
    const { n, r, Q: P, c, s, limb, mode, out_ } = this, { H, C, W } = out_, on = mode === 'cling' || mode === 'mount', loc = (a, out, d) => { const x = a[0] - (d ? 0 : H[0]), y = a[1] - (d ? 0 : H[1] - HIP), z = a[2] - (d ? 0 : H[2]); out[0] = x * r[0] + z * r[2]; out[1] = y; out[2] = x * n[0] + z * n[2]; return out; };
    this.at[0] = H[0]; this.at[1] = H[1] - HIP; this.at[2] = H[2]; this.yaw = atan2(n[0], n[2]); const D = D_; for (let i = 0; i < 3; i++) D[i] = C[i] - H[i]; loc(D, P.pel[0], true); for (let i = 0; i < 3; i++) P.chest[0][i] = P.pel[0][i]; for (const [f, t] of [[P.pel[1], this.th], [P.chest[1], this.tw]]) { f[0] = sin(t); f[1] = 0; f[2] = -cos(t); }
    // the eyes: on the next hold, or where one is let down to; the head goes beside an arm that is right above the shoulder
    { D[0] = this.look[0] - C[0]; D[1] = this.look[1] - C[1] - .2; D[2] = this.look[2] - C[2]; loc(D, D2, true); const l = hypot(...D2) || 1, p = clamp(asin(clamp(D2[1] / l, -1, 1)), -.75, .75), a = clamp(atan2(D2[0], -D2[2]), -1.1, 1.1), e = 1 - exp(-(this.dt_ || .016) * 7); const f = P.head[1], o = P.head[0]; this.hp = (this.hp ?? p) + (p - (this.hp ?? p)) * e; this.ha = (this.ha ?? a) + (a - (this.ha ?? a)) * e; let t = 0; for (let i = 0; i < 2; i++) { const g = W[i], x = (g[0] - C[0]) * r[0] + (g[2] - C[2]) * r[2]; if (g[1] > C[1] + .25) t += clamp((.13 - x * (i ? 1 : -1)) * 2.2, 0, .3) * (i ? -1 : 1); } this.hr = (this.hr ?? 0) + (t - (this.hr ?? 0)) * e; const q = this.hp, w = this.ha; f[0] = sin(w) * cos(q); f[1] = sin(q); f[2] = -cos(w) * cos(q); o[0] = -sin(w) * sin(q) + this.hr; o[1] = cos(q); o[2] = cos(w) * sin(q); }
    for (let i = 0; i < 2; i++) {
      const e = i ? 1 : -1, a = P.arms[i], moving = i === limb && this.u < 1, h = s[i] || moving && c[i]; loc(W[i], a.p); this.hinge(i, T_); loc(this.pole[i], a.pole, true);
      if (on && h) { const k = s[i] ? 1 : clamp(this.u * 2 - 1, 0, 1); for (let j = 0; j < 3; j++) D[j] = h.up[j] - h.N[j] * .28; loc(D, a.f, true); for (let j = 0; j < 3; j++) D[j] = -h.N[j] - h.up[j] * .15; loc(D, a.n, true); if (h.kind === 'pinch') a.n[0] -= e * .8; if (k < 1) { a.f[1] += (1 - k) * .4; a.f[2] -= (1 - k) * .4; } }
      else if (this.off === i) { a.f[0] = 0; a.f[1] = .8; a.f[2] = -.6; a.n[0] = 0; a.n[1] = -.3; a.n[2] = -1; } else if (mode === 'air' && !this.wild) { a.f[0] = -e * .3; a.f[1] = 1; a.f[2] = 0; a.n[0] = -e; a.n[1] = 0; a.n[2] = -.2; } else { const up = mode === 'air'; a.f[0] = e * (up ? .5 : .1); a.f[1] = up ? .5 : -1; a.f[2] = up ? -.6 : -.2; a.n[0] = -e; a.n[1] = 0; a.n[2] = 0; }
      const f = P.feet[i], l = 2 + i, g = s[l] || l === limb && this.u < 1 && c[l]; loc(W[l], f.p); this.hinge(l, T_); loc(this.pole[l], P.knee[i], true); const wall = g || this.off === l || on && this.lean < .22 || mode === 'air' && !this.wild, floor = mode === 'stand'; f.toe[0] = e * (floor ? .2 : .34); f.toe[1] = floor ? 0 : wall ? g && !g.smear ? -.16 : .35 : -.9; f.toe[2] = -1; f.up[0] = 0; f.up[1] = 1; f.up[2] = floor ? 0 : wall ? .1 : -.5;
    }
    this.o.t = this.t; figure(R, this.o);
  }
}

// ---------------- a belt with loops round the legs and a bag of chalk behind: on the hips of a figure that stands in its own axes
let GEAR; export function gear(g, R, body, rope, hex = 0xc8322a) {
  GEAR ||= { belt: new THREE.CylinderGeometry(1, 1.04, .052, 20, 1, true), bag: new THREE.CylinderGeometry(.056, .05, .13, 12, 1, true), low: new THREE.SphereGeometry(.05, 12, 6, 0, 7, PI / 2, PI / 2), fur: new THREE.TorusGeometry(.054, .011, 6, 14), loop: new THREE.TorusGeometry(.028, .006, 6, 12), M: {} }; const M = h => GEAR.M[h] ||= lit({ color: h, roughness: .85, side: THREE.DoubleSide }, 'gear'), out = [], add = (bone, o, m, x, y, z, s, tilt = 0) => { const q = new THREE.Mesh(o, m); q.position.set(x, y, z); if (s) q.scale.set(...s); q.rotation.x = tilt; body.add(q); body.updateMatrixWorld(true); R.bones[bone].o.attach(q); hang_(g, q); out.push(q); return q; };
  if (rope) { add('hips', GEAR.belt, M(hex), 0, .955, 0, [.168, 1, .125]); add('hips', GEAR.loop, M(0xb8bcc0), 0, .95, -.135, null, 0); for (const [b, e] of [['thighL', -1], ['thighR', 1]]) add(b, GEAR.belt, M(0x26272b), e * .083, .76, 0, [.093, .9, .096]); }
  add('hips', GEAR.bag, M(0x2b2d33), .02, .90, .168, null, .12); add('hips', GEAR.low, M(0x2b2d33), .02, .835, .16); add('hips', GEAR.fur, M(0xf0efea), .02, .967, .172, null, PI / 2 + .12); return out;
}
const hang_ = (g, m) => { const p = m.parent; m.receiveShadow = m.castShadow = true; m.userData.indoors = 'day'; const q = m.onBeforeRender; hang(g, m); p.add(m); return q; };

// ---------------- somebody else on a route, over and over: up hold by hold with a look before each one, let down or a jump at the end, a rest at the foot
const R_ = newReach();
export class Other {
  // body: the group that carries the figure, a child of the room; straps, i: which ribbon is theirs; hold_: where the one who belays has the rope, or null for a unit that does it by itself
  constructor(route, R, body, straps, i, belay) { Object.assign(this, { route, R, body, straps, i, belay, X: new Cling(), t: 0, wait: 1 + i * 2.3 % 4, k: 0, state: 'climb' }); this.wall = WALL[route.wall]; this.A = route.wall === 'sweep' ? anchor(route) : null; this.X.put(this.wall, route.start.map(k => route.at[k])); const n = i * 5 % 9; for (let j = 0; j < n; j++) this.move(true); this.fresh(); }
  fresh() { const w = this.route.way[this.k], h = w ? this.route.at[w[1]] : this.route.at[this.route.top]; for (let j = 0; j < 3; j++) this.X.look[j] = h.p[j]; }
  move(now) { const w = this.route.way[this.k++], { X } = this; if (!w) return; reach(this.wall, X.c, w[0], this.route.at[w[1]], R_); if (now) X.put(this.wall, R_.c); else X.go(w[0], R_.c.slice(), w[0] < 2 ? .5 : .42); this.fresh(); }
  step(dt) {
    const { X } = this; this.t += dt; X.step(dt); if (this.state === 'climb') { if (!X.busy) { this.wait -= dt; if (this.wait < .0) { if (this.k >= this.route.way.length) { this.state = 'top'; this.t = 0; } else { this.move(); this.wait = .5 + (this.k * 7 % 5) * .32 + (this.k % 11 === 6 ? 3.4 : 0); } } } }
    else if (this.state === 'top') { if (this.t > 1.6) { this.state = 'down'; this.t = 0; X.fall(this.A); if (this.A) { X.cable.L -= .16; X.cable.down = true; } } }
    else if (this.state === 'down') { X.look[1] = X.H[1] - 1; if (X.mode === 'stand') this.rest(); }
    else { X.look[1] = this.t > 2 ? 5 + 2 * sin(this.t * .5) : 1.5; const h = this.route.at[this.route.top]; X.look[0] = h.p[0]; X.look[2] = h.p[2]; if (this.t > 9 + this.i * 3) { this.k = 0; this.state = 'climb'; this.wait = 1.2; X.mount(this.wall, this.route.start.map(k => this.route.at[k]), 1.1); this.fresh(); } }
  }
  rest() { this.state = 'rest'; this.t = 0; }
  draw() { const { X, body } = this; X.pose(this.R); body.position.set(X.at[0], X.at[1], X.at[2]); body.rotation.y = X.yaw; if (!this.A) return; const H = X.out_.H, n = X.n, h = E3; h[0] = H[0] - n[0] * .13; h[1] = H[1] + .06; h[2] = H[2] - n[2] * .13; if (this.belay) { this.straps.set(this.i, h, this.A.top, .0095, .0095, n[0], n[2]); this.straps.set(this.i + 1, this.belay, this.A.top, .0095, .0095, n[0], n[2]); } else this.straps.set(this.i, h, this.A.top, .025, .003, n[0], n[2]); }
}
const E3 = v3();
