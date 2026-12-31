// A figure on a climbing wall: hands and feet lie on the holds they have, hips and chest hang between them as climbwall.js works it out, and calm.js bends arms and legs to fit. The same for the player and for the other people who climb.
// All places are in the axes of the room. Drawn after photos of climbers: hips close to an upright wall, knees out to the side, long arms on a steep one, the free arm hanging down to be shaken, one hand in the bag of chalk behind the back.
import * as THREE from 'three';
import { figure } from './calm.js';
import { WALL, MATS, settle, newBody, wrist, ankle, reach, newReach, MOVE } from './climbwall.js';
import { lit, hang, anchor } from './climbgym.js';

const { sin, cos, max, min, abs, hypot, atan2, asin, PI, exp } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, HIP = .9, v3 = () => [0, 0, 0], Q = { p: v3(), N: v3(), n: v3() };
const FOOT = .085;      // the ankle over the sole
export class Cling {
  constructor() { this.c = [null, null, null, null]; this.W = [0, 1, 2, 3].map(v3); this.F = [0, 1, 2, 3].map(v3); this.A = newBody(); this.B = newBody(); this.H = v3(); this.C = v3(); this.n = v3(); this.r = v3(); this.u = 1; this.T = 1; this.limb = -1; this.shake = -1; this.chalk = 0; this.mode = 'cling'; this.look = v3(); this.tremble = 0; this.swing = 0; this.dip = 0; this.stand = 0; this.t = 0; this.yaw = 0; this.at = v3(); this.vel = v3(); this.on = v3();
    const p = this.P = { hip: [0, HIP, 0], pel: [v3(), [0, 0, -1]], chest: [v3(), [0, 0, -1]], head: [v3(), v3()], feet: [0, 1].map(() => ({ p: v3(), toe: v3(), up: [0, 1, 0] })), knee: [v3(), v3()], arms: [0, 1].map(() => ({ p: v3(), f: v3(), n: v3(), pole: v3() })) }; this.o = { a: p, b: p, k: 1, w: 1, z: 0, y: 0, t: 0, sway: 0 }; }
  // hang on these holds at once
  put(wall, c) { this.wall = wall; for (let i = 0; i < 4; i++) this.c[i] = c[i]; settle(wall, c, this.B); this.copy(this.B, this.A); this.u = 1; this.limb = -1; this.mode = 'cling'; this.blend(1); for (let i = 0; i < 4; i++) { this.goal(i, this.W[i]); } }
  copy(a, b) { for (const k of ['H', 'C', 'n', 'r']) for (let i = 0; i < 3; i++) b[k][i] = a[k][i]; b.lean = a.lean; b.s = a.s; }
  blend(e) { const { A, B, H, C, n, r } = this; for (let i = 0; i < 3; i++) { H[i] = A.H[i] + (B.H[i] - A.H[i]) * e; C[i] = A.C[i] + (B.C[i] - A.C[i]) * e; n[i] = A.n[i] + (B.n[i] - A.n[i]) * e; } const l = hypot(n[0], n[2]) || 1; n[0] /= l; n[2] /= l; r[0] = n[2]; r[2] = -n[0]; this.lean = A.lean + (B.lean - A.lean) * e; }
  // one hand or foot goes to its new hold; c: all four after it. Feet that no longer reach swing free.
  go(limb, c, T = MOVE) { this.now(this.A); for (let i = 0; i < 4; i++) { if (i > 1 && i !== limb && this.c[i] && !c[i]) this.swing = 1; this.c[i] = c[i]; for (let k = 0; k < 3; k++) this.F[i][k] = this.W[i][k]; } settle(this.wall, c, this.B); this.limb = limb; this.u = 0; this.T = T; }
  now(B) { for (let i = 0; i < 3; i++) { B.H[i] = this.H[i]; B.C[i] = this.C[i]; B.n[i] = this.n[i]; B.r[i] = this.r[i]; } B.lean = this.lean; }
  get busy() { return this.u < 1; }
  // where a hand or foot wants to be: on its hold, against the wall, or free in the air
  goal(i, out) {
    const h = this.c[i], { H, C, r, n } = this, e = i & 1 ? 1 : -1; if (h) return i < 2 ? wrist(h, e, out, this.c[0] === this.c[1]) : ankle(h, e, out, this.c[2] === this.c[3]);
    if (i < 2) { if (this.chalk > 0) { const j = sin(this.t * 14) * .012; out[0] = H[0] + n[0] * .20 + r[0] * e * .06; out[1] = H[1] + .10 + j; out[2] = H[2] + n[2] * .20 + r[2] * e * .06; } else { const j = sin(this.t * 25 + i) * .022, k = .20 + j; out[0] = C[0] + r[0] * e * k + n[0] * .11; out[1] = C[1] - .46 + abs(j); out[2] = C[2] + r[2] * e * k + n[2] * .11; } return out; }
    const w = this.wall; if (this.lean < .22) { const y = max(MATS_(w) + FOOT, H[1] - .66 + (e > 0 ? .07 : 0)); w.at(w.find(H[0] + r[0] * e * .15, y, H[2] + r[2] * e * .15), y, Q); for (let k = 0; k < 3; k++) out[k] = Q.p[k] + n[k] * .15; return out; }
    const a = this.swing * sin(this.t * 4.4) * .30, x = e * .10 + this.swing * sin(this.t * 3.1) * .1; out[0] = H[0] + r[0] * x + n[0] * (a + .04); out[1] = H[1] - .70 + abs(a) * .2 + (e > 0 ? .06 : 0); out[2] = H[2] + r[2] * x + n[2] * (a + .04); return out;
  }
  step(dt) {
    this.t += dt; this.swing *= exp(-dt * .9); const { W, F, n } = this; if (this.mode !== 'cling') return; if (this.u < 1) this.u = min(1, this.u + dt / this.T); const e = sm(this.u), lead = sm(min(1, this.u * 1.25)); this.blend(lead); const d = this.dip; if (d) { this.H[1] -= d * .12; this.C[1] -= d * .11; this.H[0] += n[0] * d * .05; this.H[2] += n[2] * d * .05; } const q = this.tremble, b = sin(this.t * 1.7) * .004; this.H[1] += b + q * sin(this.t * 61) * .0022; this.C[1] += b * 1.4 + q * sin(this.t * 53) * .003;
    for (let i = 0; i < 4; i++) { const g = this.goal(i, T_); if (i === this.limb && this.u < 1) { const up = sin(e * PI) * (i < 2 ? .10 : .13); for (let k = 0; k < 3; k++) W[i][k] = F[i][k] + (g[k] - F[i][k]) * e + n[k] * up; } else if (this.c[i] && this.u >= 1) for (let k = 0; k < 3; k++) W[i][k] = g[k]; else { const s = 1 - exp(-dt * (this.c[i] ? 14 : 7)); for (let k = 0; k < 3; k++) W[i][k] += (g[k] - W[i][k]) * s; } }
  }
  // Free of the wall. kind: 'fall', 'rope' (sits in the belt, feet against the wall), 'land' (knees soft on the mat), 'stand'; H: the hips; k: how far into it
  loose(kind, x, y, z, k = 1, dt = .016) {
    const { H, C, W, n, r, lean } = this; this.mode = kind; H[0] = x; H[1] = y; H[2] = z; const s = 1 - exp(-dt * (kind === 'fall' ? 9 : 7)), back = kind === 'rope' ? .10 : kind === 'land' ? -.12 * k : kind === 'fall' ? .05 : 0, tall = Math.sqrt(.311 ** 2 - back * back); for (let i = 0; i < 3; i += 2) C[i] += (H[i] + n[i] * back - C[i]) * s; C[1] = H[1] + tall; const mat = MATS_(this.wall), T = T_;
    for (let i = 0; i < 4; i++) { const e = i & 1 ? 1 : -1; let a, b, c; if (kind === 'fall') { a = i < 2 ? .27 : .13; b = i < 2 ? C[1] + .22 - .3 * k : H[1] - .58; c = i < 2 ? .02 : -.16; } else if (kind === 'rope') { if (i < 2) { a = e > 0 ? .02 : .05; b = H[1] + (e > 0 ? .52 : .40); c = -.10; } else { a = .13; b = H[1] - .42 - (e > 0 ? .1 : 0) - sin(this.t * 3 + i * 2) * .06; c = -.44; } } else { a = i < 2 ? .22 : .11; b = i < 2 ? H[1] + .02 + .1 * k : mat + FOOT; c = i < 2 ? -.12 - .22 * k : -.02; }
      T[0] = H[0] + r[0] * a * e + n[0] * c; T[1] = b; T[2] = H[2] + r[2] * a * e + n[2] * c; if (kind === 'rope' && i > 1) { this.wall.at(this.wall.find(T[0], b, T[2]), max(.1, b), Q); const d = (H[0] - Q.p[0]) * n[0] + (H[2] - Q.p[2]) * n[2]; if (d < .74) { T[0] = Q.p[0] + r[0] * 0 + n[0] * .12; T[2] = Q.p[2] + n[2] * .12; } } const q = i > 1 && (kind === 'land' || kind === 'stand') ? 1 : s; for (let j = 0; j < 3; j++) W[i][j] += (T[j] - W[i][j]) * q; } this.lean = lean;
  }
  // Lay it over a figure. body: what carries the figure, in the axes of the room; or give place() to be told where it should stand.
  pose(R) {
    const { H, C, W, n, r, P, c, limb } = this, u = sin(PI * clamp(this.u, 0, 1)), loc = (a, o, out, d) => { const x = a[0] - (d ? 0 : H[0]), y = a[1] - (d ? 0 : H[1] - HIP), z = a[2] - (d ? 0 : H[2]); out[0] = x * r[0] + z * r[2]; out[1] = y; out[2] = x * n[0] + z * n[2]; return out; };
    this.at[0] = H[0]; this.at[1] = H[1] - HIP; this.at[2] = H[2]; this.yaw = atan2(n[0], n[2]); const D = D_; for (let i = 0; i < 3; i++) D[i] = C[i] - H[i]; loc(D, 0, P.pel[0], true); for (let i = 0; i < 3; i++) P.chest[0][i] = P.pel[0][i]; const tw = limb === 0 || limb === 1 ? (limb ? -1 : 1) * u * .34 : 0; P.chest[1][0] = tw; P.pel[1][0] = limb > 1 ? (limb === 3 ? -1 : 1) * u * .12 : tw * .4;
    // the eyes: on the next hold, or where one is let down to
    { D[0] = this.look[0] - C[0]; D[1] = this.look[1] - C[1] - .2; D[2] = this.look[2] - C[2]; loc(D, 0, D2, true); const l = hypot(...D2) || 1, p = clamp(asin(clamp(D2[1] / l, -1, 1)), -.75, .75), a = clamp(atan2(D2[0], -D2[2]), -1.1, 1.1); const f = P.head[1], o = P.head[0]; this.hp = (this.hp ?? p) + (p - (this.hp ?? p)) * .12; this.ha = (this.ha ?? a) + (a - (this.ha ?? a)) * .12; const q = this.hp, w = this.ha; f[0] = sin(w) * cos(q); f[1] = sin(q); f[2] = -cos(w) * cos(q); o[0] = -sin(w) * sin(q); o[1] = cos(q); o[2] = cos(w) * sin(q); }
    for (let i = 0; i < 2; i++) { const e = i ? 1 : -1, a = P.arms[i], h = c[i], held = h && this.mode === 'cling'; loc(W[i], 0, a.p); if (held) { const k = i === limb ? clamp(this.u * 2 - .6, 0, 1) : 1; for (let j = 0; j < 3; j++) D[j] = h.up[j] - h.N[j] * .28; loc(D, 0, a.f, true); for (let j = 0; j < 3; j++) D[j] = -h.N[j] - h.up[j] * .15; loc(D, 0, a.n, true); if (h.kind === 'pinch') a.n[0] -= e * .8; if (k < 1) { a.f[1] += (1 - k) * .4; a.f[2] -= (1 - k) * .4; } } else if (this.mode === 'rope') { a.f[0] = -e * .3; a.f[1] = 1; a.f[2] = 0; a.n[0] = -e; a.n[1] = 0; a.n[2] = -.2; } else { const up = this.mode === 'fall'; a.f[0] = e * (up ? .5 : .1); a.f[1] = up ? .8 : -1; a.f[2] = up ? -.3 : -.2; a.n[0] = -e; a.n[1] = 0; a.n[2] = 0; } a.pole[0] = e * .8; a.pole[1] = -.75; a.pole[2] = held ? .3 : .6;
      const f = P.feet[i], g = c[2 + i], on = g && this.mode === 'cling', b = this.mode; loc(W[2 + i], 0, f.p); const wall = on || b === 'rope' || b === 'cling' && this.lean < .22; f.toe[0] = e * .34; f.toe[1] = wall ? on && !g.smear ? -.16 : .35 : b === 'land' || b === 'stand' ? 0 : -.9; f.toe[2] = -1; f.up[0] = 0; f.up[1] = 1; f.up[2] = wall ? .1 : -.5 * (b === 'fall' || b === 'cling'); const kn = P.knee[i]; kn[0] = e * (b === 'cling' ? .95 : .35); kn[1] = b === 'cling' ? .25 : 0; kn[2] = b === 'cling' ? -.22 : -1; }
    this.o.t = this.t; figure(R, this.o);
  }
}
const T_ = v3(), D_ = v3(), D2 = v3(), MATS_ = w => w === WALL.cave ? MATS.cave : MATS.sweep;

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
  move(now) { const w = this.route.way[this.k++], { X } = this; if (!w) return; reach(this.wall, X.c, w[0], this.route.at[w[1]], R_); if (now) X.put(this.wall, R_.c); else X.go(w[0], R_.c, w[0] < 2 ? .62 : .5); this.fresh(); }
  step(dt) {
    const { X } = this, H = X.H; this.t += dt; if (this.state === 'climb') { X.step(dt); if (!X.busy) { this.wait -= dt; if (this.wait < .0) { if (this.k >= this.route.way.length) { this.state = 'top'; this.t = 0; } else { this.move(); this.wait = .5 + (this.k * 7 % 5) * .32 + (this.k % 11 === 6 ? 3.4 : 0); } } X.shake = -1; } }
    else if (this.state === 'top') { X.step(dt); if (this.t > 1.6) { this.state = 'down'; this.v = 0; this.from = [...H]; this.t = 0; } }
    else if (this.state === 'down') { if (this.A) { this.v = min(1.25, this.v + dt * 1.4); const y = H[1] - this.v * dt, k = sm(this.t / 2.5), f = MATS_(this.wall) + .80, d = this.A.top, q = clamp((y - f) / 2, 0, 1); X.look[1] = y - 1; X.loose('rope', this.from[0] + (d[0] + (this.A.foot[0] - d[0]) * (1 - q) - this.from[0]) * k, max(f, y), this.from[2] + (d[2] + (this.A.foot[2] - d[2]) * (1 - q) - this.from[2]) * k, 1, dt); if (y <= f) this.rest(); } else { this.v += 9.8 * dt; const y = H[1] - this.v * dt, f = MATS_(this.wall) + .55; X.loose('fall', H[0] + X.n[0] * dt * .8, max(f, y), H[2] + X.n[2] * dt * .8, 1, dt); if (y <= f) this.rest(); } }
    else { const u = sm(this.t / .9), f = MATS_(this.wall); X.loose(this.t < .9 ? 'land' : 'stand', H[0], f + (this.A ? .80 : .55) + (.86 - (this.A ? .80 : .55)) * u, H[2], 1 - u, dt); X.look[1] = this.t > 2 ? 5 + 2 * sin(this.t * .5) : 1.5; const h = this.route.at[this.route.top]; X.look[0] = h.p[0]; X.look[2] = h.p[2]; if (this.t > 9 + this.i * 3) { this.k = 0; this.state = 'climb'; this.wait = 1.2; const c = this.route.start.map(k => this.route.at[k]); X.mode = 'cling'; X.go(0, c, .9); this.fresh(); } }
  }
  rest() { this.state = 'rest'; this.t = 0; }
  draw() { const { X, body } = this; X.pose(this.R); body.position.set(X.at[0], X.at[1], X.at[2]); body.rotation.y = X.yaw; if (!this.A) return; const H = X.H, n = X.n, h = E3; h[0] = H[0] - n[0] * .13; h[1] = H[1] + .06; h[2] = H[2] - n[2] * .13; if (this.belay) { this.straps.set(this.i, h, this.A.top, .0095, .0095, n[0], n[2]); this.straps.set(this.i + 1, this.belay, this.A.top, .0095, .0095, n[0], n[2]); } else this.straps.set(this.i, h, this.A.top, .025, .003, n[0], n[2]); }
}
const E3 = v3();
