// Training on the Fitness Court: pull-ups on its bars, push-ups on the tiles, jumps onto the painted boxes, for you and for the one or two people who train there.
// An exercise is a row of steps, each a pose to come to, how long it takes, and where the feet go meanwhile. The poses say where hips, hands and feet are (calm.js works out the limbs), so hands stay on the bar.
import * as THREE from 'three';
import { figure, upright } from '../people/calm.js';
import { POSES } from '../people/yoga.js';
import { Rig } from '../people/character.js';
import { TURN, world, local, BARS, BOXES } from '../places/midcity/fitcourtplace.js';

const { sin, cos, PI, hypot, max, min, abs } = Math, Q = PI / 2, ease = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, turn = (a, b) => Math.atan2(sin(b - a), cos(b - a));
const P = a => [[0, cos(a), sin(a)], [0, sin(a), -cos(a)]], both = f => [f(-1), f(1)], AHEAD = [[-.05, 0, -1], [.05, 0, -1]], flat = (s, x = .1, y = .075, z = 0) => ({ p: [s * x, y, z], toe: [s * .12, 0, -1], up: [0, 1, 0] });
// everything with the feet at the origin, looking to -z
const STAND = { hip: [0, .89, 0], pel: P(0), chest: P(0), head: P(0), feet: both(s => flat(s)), knee: AHEAD, arms: both(s => ({ d: [s * .16, -1, -.04], pole: [s * .4, 0, 1] })) };
const HIPS = { ...STAND, arms: both(s => ({ c: [s * .235, -.42, .03], f: [-s * .8, -.5, -.3], n: [-s * .3, -.2, .9], pole: [s, 0, .35] })) };      // hands on the hips, getting the breath back
const CROUCH = { hip: [0, .6, .17], pel: P(-.55), chest: P(-.8), head: P(-.35), feet: both(s => flat(s, .13)), knee: [[-.15, 0, -1], [.15, 0, -1]], arms: both(s => ({ d: [s * .22, -.75, .6], pole: [s * .4, .3, 1] })) };
const LAND = { ...CROUCH, hip: [0, .55, .2], arms: both(s => ({ d: [s * .16, -.28, -1], pole: [s * .5, -1, .2] })) };
const TUCK = { hip: [0, .84, .06], pel: P(-.3), chest: P(-.42), head: P(-.15), feet: both(s => ({ p: [s * .11, .3, -.05], toe: [s * .1, -.25, -1], up: [0, 1, -.25] })), knee: [[-.12, .3, -1], [.12, .3, -1]], arms: both(s => ({ d: [s * .2, .25, -1], pole: [s * .5, -1, 0] })) };
const HOP = { ...TUCK, chest: P(-.25), hip: [0, .86, .03], feet: both(s => ({ p: [s * .11, .13, .03], toe: [0, -.7, -1], up: [0, 1, -.7] })), arms: both(s => ({ d: [s * .5, -.6, -.5], pole: [s * .5, -.5, 1] })) };
// Hanging from a bar at height y over the ground: K, the measures of this body
function hanging(K, y) {
  const k = K.k, neck = (K.spine + K.sho.y) * k, reach = (K.arm + K.fore) * k, leg = (K.thigh + K.shin) * k, w = K.sho.x === undefined ? .25 : abs(K.sho.x) * k + .085, wr = y - .068, arms = pole => both(s => ({ p: [s * w, wr, .02], f: [0, 1, -.12], n: [0, 0, -1], pole: pole(s) })), low = wr - Math.sqrt(reach * reach * .965 - .0072) - neck, high = y - .115 - neck;
  const legs = (h, b) => both(s => ({ p: [s * .075, max(.1, h - leg * (.97 - b * .3)), .05 + b * .46], toe: [0, -1, -.25 + b * .9], up: [0, .25 - b * .5, -1] }));
  return { hang: { hip: [0, low, .035], pel: P(-.04), chest: P(.04), head: P(.12), feet: legs(low, .12), knee: AHEAD, arms: arms(s => [s * .7, -.2, .6]) }, up: { hip: [0, high, .15], pel: P(.05), chest: P(.24), head: P(.3), feet: legs(high, .62), knee: AHEAD, arms: arms(s => [s * .75, -1, .12]) },
    grab: { hip: [0, .84, .02], pel: P(0), chest: P(.06), head: P(.4), feet: both(s => ({ p: [s * .1, .1, 0], toe: [0, -.35, -1], up: [0, 1, -.35] })), knee: AHEAD, arms: both(s => ({ d: [s * .16, 1, -.05], pole: [s, 0, -.2] })) } };
}
// the poses of the yoga mat stand .42 m further ahead
const ahead = p => { const m = a => [a[0], a[1], a[2] + .42]; return { ...p, hip: m(p.hip), feet: p.feet.map(f => ({ ...f, p: m(f.p) })), arms: p.arms.map(a => a.p ? { ...a, p: m(a.p) } : a) }; }, FOLD = ahead(POSES.fold), PLANK = ahead(POSES.plank), LOW = ahead(POSES.low);

// Goes from pose to pose. `x`, `y`: how far the feet are from where it began, ahead and up; a step may move them along an arc.
class Mover {
  constructor() { this.now = this.to = STAND; this.k = 1; this.t = 0; this.todo = []; this.x = this.y = 0; this.from = [0, 0]; this.step = null; this.o = { a: STAND, b: STAND, k: 1, w: 1, z: 0, y: 0, t: 0, sway: 0 }; }
  add(...l) { this.todo.push(...l); }      // [pose, seconds, { x, y: where to, arc, done }]
  advance(dt) {
    if (!this.step) { if (!this.todo.length) return false; this.step = this.todo.shift(); this.t = 0; this.to = this.step[0]; this.from[0] = this.x; this.from[1] = this.y; } const s = this.step, m = s[2]; this.t += dt; const u = min(1, this.t / s[1]); this.k = ease(u);
    if (m?.x !== undefined) { this.x = this.from[0] + (m.x - this.from[0]) * u; this.y = this.from[1] + (m.y - this.from[1]) * u + 4 * u * (1 - u) * (m.arc || 0); } if (u === 1) { this.now = s[0]; this.k = 0; this.step = null; m?.done?.(); } return true;
  }
  pose(R, t, w = 1) { const o = this.o; o.a = this.now; o.b = this.to; o.k = this.step ? this.k : 0; o.t = t; o.w = w; figure(R, o); }
}
const measure = R => { if (!R.calm) figure(R, { a: STAND, b: STAND, k: 1, w: 0, z: 0, y: 0, t: 0, sway: 0 }); return R.calm; };
// The three exercises: how one begins, one repeat (slower as one tires, n: how many are done), how one ends
const PLAN = {
  pull: { title: 'Pull-ups', most: 12, start: h => [[CROUCH, .4], [h.grab, .2], [h.hang, .24, { }], [h.hang, .45]], rep: (h, n, done) => [[h.up, .85 + n * .06, { done }], [h.up, .16], [h.hang, 1.05], [h.hang, .22 + n * .05]], end: h => [[LAND, .34], [STAND, .5]] },
  push: { title: 'Push-ups', most: 25, start: () => [[FOLD, .7], [PLANK, .8], [PLANK, .3]], rep: (h, n, done) => [[LOW, .75 + n * .012], [LOW, .08], [PLANK, .62 + n * .02, { done }], [PLANK, .1 + n * .02]], end: () => [[FOLD, .75], [STAND, .75]] },
  jump: { title: 'Box jumps', most: 15, start: () => [[STAND, .2]], rep: (h, n, done) => [[CROUCH, .42], [TUCK, .24, { x: h.far * .52, y: h.up * .85, arc: .07 }], [LAND, .24, { x: h.far, y: h.up, arc: .1 }], [LAND, .1], [STAND, .42, { done }], [STAND, .25], [HOP, .2, { x: h.far * .45, y: h.up, arc: .06 }], [LAND, .3, { x: 0, y: 0, arc: .05 }], [STAND, .4], [STAND, .12 + n * .04]], end: () => [[STAND, .1]] } };

// what stands on the tiles: [x0, x1, z0, z1]
const FULL = [[-3.8, -2.7, 1.2, 1.4], [-1.5, -.4, 1, 1.2], [.25, .62, .8, 1.7], [1.2, 1.58, .8, 1.7], [2.5, 2.87, .8, 1.7], [3.58, 3.95, .8, 1.7], ...BOXES.map(b => [min(b[0], b[2]), max(b[1], b[3]), b[4], b[5]]), ...[[-.65, -.28], [.12, .9], [1.16, 1.72]].flatMap(([a, b]) => [3.5, 5.7, 8].map(z => [a, b, z - .7, z]))], MATS = [[-3.75, 3.2], [-3.75, 5.2], [-3.75, 7.4], [-1.3, 2.9], [-1.25, 5.2], [-1.2, 7.8], [3.3, 3.4], [3.4, 5.6], [3.4, 7.8]];
const free = (x, z) => abs(x) < 4.4 && z > 1.2 && z < 8.6 && !FULL.some(f => x > f[0] - .42 && x < f[1] + .42 && z > f[2] - .98 && z < f[3] + .55);

export class Exercise {
  constructor(court) { this.c = court; this.state = null; this.m = new Mover(); addEventListener('keydown', e => { if (this.state === 'on' && !e.repeat && !this.c.player.frozen && ['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) this.stand(); }); }
  at(x, y, z) { const [X, Z] = world(x, z); return { x: X, y: this.c.y + y, z: Z }; }
  menu(p) {
    const { player, y } = this.c; if (this.state) return this.state === 'on' ? { title: PLAN[this.kind].title, seated: true, at: this.at(this.s.x, 1.2, this.s.z), r: .5, actions: [{ label: this.kind === 'pull' ? 'Let go' : 'Enough', run: () => this.stand() }] } : null;
    if (abs(p.y - y) > .5 || player.mode !== 'walk') return null; const [x, z] = local(p.x, p.z); if (abs(x) > 5.3 || z < -.2 || z > 10.2) return null;
    const L = []; let at = this.at(x, .9, z - .9), title = 'Fitness Court', b = null, d = 1.05; for (const q of BARS) { const r = hypot(x - q.x, z - q.z - .15); if (r < d) { d = r; b = q; } } if (b) { title = 'Pull-up bar'; at = this.at(b.x, b.y, b.z); L.push(this.c.busy(b) ? { label: 'Somebody trains on this bar', run: () => this.c.say('Try the next bar.', 3) } : { label: 'Pull-ups', run: () => this.start('pull', { x: b.x, z: b.z, h: 0, bar: b.y }) }); }
    let j = null; d = 1.25; for (const q of BOXES) if (q[6] > .2) { const zm = (q[4] + q[5]) / 2, r = hypot(x - q[2] + .6, (z - zm) * 1.2); if (r < d) { d = r; j = q; } } if (j) { const zm = (j[4] + j[5]) / 2, mid = (j[2] + j[3]) / 2; if (!b) { title = 'Jump box'; at = this.at(mid, j[6], zm); } L.push({ label: j[6] > .6 ? 'Box jumps, high' : 'Box jumps', run: () => this.start('jump', { x: mid - .92, z: zm, h: -Q, far: .92, up: j[6] }) }); }
    let s = free(x, z) ? [x, z] : null; if (!s) { d = 1.9; for (const q of MATS) { const r = hypot(q[0] - x, q[1] - z); if (r < d) { d = r; s = q; } } } if (s) L.push({ label: 'Push-ups', run: () => this.start('push', { x: s[0], z: s[1], h: 0 }) }); if (!L.length) return null; return { title, hint: L.length > 1 ? 'train here' : '', at, r: .5, first: b || j ? .3 : 0, actions: L };
  }
  start(kind, s) { const { player, guide } = this.c; if (this.state || player.seat) return; guide().stop(); this.kind = kind; this.s = s; this.state = 'walk'; this.t = 0; this.n = 0; player.keys.clear(); }
  stand() { if (this.state === 'walk') return this.end(); if (this.state !== 'on') return; this.state = 'off'; }      // the repeat that has begun is brought to its end
  leave() { this.end(); }
  end() { const { player, sign, say } = this.c; if (!this.state) return; const was = this.state; this.state = null; player.auto = null; if (player.seat === this.seat) player.seat = null; this.seat = null; player.speed = 0; player.vel.set(0, 0, 0); if (was !== 'walk' && player.rig) { upright(player.rig); player.rig.root.position.set(0, 0, 0); } sign.hidden = true; if (was !== 'walk' && this.n) say(`${this.n} ${this.n === 1 ? PLAN[this.kind].title.toLowerCase().slice(0, -1) : PLAN[this.kind].title.toLowerCase()}${this.n >= PLAN[this.kind].most ? '. That is enough for one set' : ''}`, 5); }
  place(x, y, z) { const o = this.at(x, y + .005, z), p = this.c.player; p.cur.set(o.x, o.y, o.z); p.prev.copy(p.cur); p.pos.copy(p.cur); }
  count() { const { sign } = this.c; sign.replaceChildren(...[String(this.n), PLAN[this.kind].title.toLowerCase().slice(0, this.n === 1 ? -1 : undefined)].map((t, i) => Object.assign(document.createElement(i ? 'span' : 'b'), { textContent: t }))); }
  update(dt) {
    if (!this.state) return; const { player, guide } = this.c, p = player.cur, s = this.s, m = this.m, D = PLAN[this.kind], [x, z] = local(p.x, p.z), h = TURN + s.h; if (abs(p.y - this.c.y) > 3 || hypot(x - s.x, z - s.z) > 5 || this.seat && player.seat !== this.seat || this.state === 'walk' && guide().on) return this.end();
    if (this.state === 'walk') {      // to the place first, then turn
      const [X, Z] = world(s.x, s.z), a = X - p.x, b = Z - p.z, r = hypot(a, b); this.t += dt; if (r > .08 && this.t < 3) { const v = min(1.1, .22 + r * 1.2); player.auto = { x: a / r * v, z: b / r * v }; return; } player.auto = null; player.heading += turn(player.heading, h) * (1 - Math.exp(-9 * dt)); if (abs(turn(player.heading, h)) > .06) return; if (r > .9) return this.end();
      this.go = { x, z, k: 0 }; this.state = 'on'; player.vel.set(0, 0, 0); player.seat = this.seat = { c: 0, fixed: true, stand: () => this.stand(), leave: () => this.leave() }; Object.assign(m, { now: STAND, to: STAND, step: null, x: 0, y: 0 }); m.todo.length = 0; const K = player.rig ? measure(player.rig) : null; this.h = this.kind === 'pull' ? K ? hanging(K, s.bar) : { hang: STAND, up: STAND, grab: STAND } : s; this.w = 0; m.add(...D.start(this.h)); this.c.sign.hidden = false; this.count(); this.c.say('Space: stop', 3); }
    player.heading += turn(player.heading, h) * (1 - Math.exp(-9 * dt)); player.speed = 0; player.grounded = true; player.air = 0; player.vel.set(0, 0, 0); this.w = this.state === 'done' ? this.w : min(1, this.w + dt * 4); const g = this.go; g.k = min(1, g.k + dt * 2.5);
    if (!m.advance(dt)) { if (this.state === 'on') { if (this.n >= D.most) this.state = 'off'; else { m.add(...D.rep(this.h, this.n, () => { this.n++; this.count(); })); m.advance(dt); } } if (this.state === 'off') { this.state = 'done'; m.add(...D.end(this.h)); m.advance(dt); } else if (this.state === 'done') { this.w -= dt * 5; if (this.w <= 0) { this.place(s.x, 0, s.z); return this.end(); } } }
    const k = ease(g.k), dx = -sin(s.h), dz = -cos(s.h); this.place(g.x + (s.x - g.x) * k + dx * m.x, m.y, g.z + (s.z - g.z) * k + dz * m.x);
  }
  pose(t) { const R = this.c.player.rig; if (R && this.seat) this.m.pose(R, t, ease(this.w)); }
}

// Who trains there: a man on the bar at the right and a woman on the tiles behind him. They do a set, get their breath back, and start again. Nobody comes in the dark.
const WHO = [['m_tee', { top: 0x2f4a63, leg: 0x23262c, hair: 0x1b1412, skin: 0x8a5a3c, shoe: 0xe8e6e0 }, 'pull', { x: 3.2, z: .54, h: 0 }, 7], ['f_polo', { top: 0x7c2f4a, leg: 0x25272d, hair: 0x4a3020, skin: 0xe2b08c, shoe: 0xf0eee8 }, 'push', { x: 3.5, z: 6.3, h: .5 }, 12]];
export class Trainees {
  constructor(c, n) { this.c = c; this.on = false; this.list = null; this.n = n; }
  make() {
    this.list = WHO.slice(0, this.n).map(([kind, look, what, s, most], i) => { const o = this.c.people.extra(700 + i, kind, look), g = new THREE.Group(); g.add(o.root); g.position.set(s.x, .004, s.z); g.rotation.y = s.h; o.root.traverse(m => { if (m.isSkinnedMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; for (const k of ['skinIndex', 'skinWeight']) m.geometry.setAttribute(k, m.geometry.attributes[k].clone()); /* hands and feet get joints of their own: not for everybody else who wears these clothes */ } }); this.c.g.add(g); g.updateWorldMatrix(true, true); const R = new Rig(o.root), K = measure(R); return { g, R, what, most, n: 0, rest: 1 + i * 4, m: new Mover(), h: what === 'pull' ? hanging(K, BARS[3].y) : s, busy: false }; });
  }
  update(dt, d, dark) {
    const on = d < (this.c.touch ? 30 : 70) && dark < .92; if (on !== this.on) { this.on = on; if (on && !this.list) this.make(); for (const p of this.list || []) p.g.visible = on; } if (!on) return; this.t = (this.t || 0) + dt;
    if (d > 32) { this.late = (this.late || 0) + dt; if (this.odd = !this.odd) return; dt = this.late; } this.late = 0;      // further off every other picture will do
    for (const p of this.list) { const D = PLAN[p.what], { m } = p; if (!m.advance(dt)) { if (p.busy && p.n < p.most) m.add(...D.rep(p.h, p.n, () => { p.n++; })); else if (p.busy) { p.busy = false; p.rest = 9 + Math.random() * 9; m.add(...D.end(p.h), [HIPS, .7]); } else if ((p.rest -= dt) < 0) { p.busy = true; p.n = 0; m.add([STAND, .5], ...D.start(p.h)); } } m.pose(p.R, this.t + p.most); }
  }
}
