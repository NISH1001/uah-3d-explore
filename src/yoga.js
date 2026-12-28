// Yoga on a mat: meditating, a sun salutation, and the warriors on both sides. The mats of the class room, the matted floor for stretching upstairs, and a mat you carry along and roll out wherever the ground is level.
// A pose says where the hips, feet and hands are and which way the trunk looks; arms and legs are worked out from that, so hands and feet stay where they are put down.
import * as THREE from 'three';
import { figure, calm, upright, along, still } from './calm.js';

const { sin, cos, PI, hypot, max, min } = Math, sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, turn = (a, b) => Math.atan2(sin(b - a), cos(b - a)), MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
const F0 = 6, F1 = 10.6, FRONT = .42;      // you stand this far in front of the middle of the mat
// A trunk bent forward by a (radians, negative is forward), as [which way is up along it, which way it looks].
const P = a => [[0, cos(a), sin(a)], [0, sin(a), -cos(a)]], A = .075, S = -FRONT, flat = (x, z, toe = [0, 0, -1]) => ({ p: [x, A, z], toe, up: [0, 1, 0] }), both = f => [f(-1), f(1)];
const FEET = both(s => flat(s * .08, S)), FRONTKNEE = [[0, 0, -1], [0, 0, -1]], SIDE = both(s => ({ d: [s * .16, -1, -.04], pole: [s * .4, 0, 1] })), UP = both(s => ({ d: [s * .12, 1, -.06], pole: [s, 0, -.2] })), FLOOR = both(s => ({ p: [s * .18, .055, -.57], f: [0, 0, -1], n: [0, -1, 0], pole: [s * .35, 0, 1] }));
// hip: the middle of the hips; pel, chest, head: trunk; feet, knee, arms: left, right.
const POSES = {
  mountain: { hip: [0, .89, S], pel: P(0), chest: P(0), head: P(0), feet: FEET, knee: FRONTKNEE, arms: SIDE },
  prayer: { hip: [0, .89, S], pel: P(0), chest: P(0), head: P(-.12), feet: FEET, knee: FRONTKNEE, arms: both(s => ({ c: [s * .03, -.13, -.2], f: [0, 1, -.12], n: [-s, 0, 0], pole: [s, -.45, .1] })) },
  salute: { hip: [0, .885, S - .02], pel: P(.05), chest: P(.13), head: P(.4), feet: FEET, knee: FRONTKNEE, arms: UP },
  fold: { hip: [0, .83, S + .09], pel: P(-1.85), chest: P(-2.62), head: P(-2.85), feet: FEET, knee: FRONTKNEE, arms: both(s => ({ p: [s * .17, .14, -.57], f: [0, -1, -.25], n: [0, -.2, 1], pole: [s, 0, .4] })) },
  half: { hip: [0, .84, S + .1], pel: P(-1.38), chest: P(-1.52), head: P(-1.2), feet: FEET, knee: FRONTKNEE, arms: both(s => ({ p: [s * .12, .4, S - .1], f: [0, -1, -.1], n: [0, 0, 1], pole: [s, 0, .3] })) },
  plank: { hip: [0, .435, -.27], pel: P(-1.19), chest: P(-1.19), head: P(-1.12), feet: both(s => ({ p: [s * .08, .13, .48], toe: [0, -1, -.35], up: [0, .35, -1] })), knee: [[0, -1, -.4], [0, -1, -.4]], arms: FLOOR, low: 1.6 },
  low: { hip: [0, .235, -.33], pel: P(-1.45), chest: P(-1.44), head: P(-1.35), feet: both(s => ({ p: [s * .08, .13, .47], toe: [0, -1, -.35], up: [0, .35, -1] })), knee: [[0, -1, 0], [0, -1, 0]], arms: both(s => ({ p: [s * .18, .055, -.57], f: [0, 0, -1], n: [0, -1, 0], pole: [s * .25, .6, 1] })), low: 2.1 },
  updog: { hip: [0, .28, -.42], pel: P(-.85), chest: P(.12), head: P(.5), feet: both(s => ({ p: [s * .08, .06, .33], toe: [0, -.05, 1], up: [0, -1, -.05] })), knee: [[0, -1, 0], [0, -1, 0]], arms: FLOOR, low: 1.3 },
  downdog: { hip: [0, .67, -.05], pel: P(-2.45), chest: P(-2.45), head: P(-2.7), feet: both(s => ({ p: [s * .1, .085, .42], toe: [0, -.12, -1], up: [0, 1, -.12] })), knee: [[0, -.5, -1], [0, -.5, -1]], arms: both(s => ({ p: [s * .18, .055, -.57], f: [0, 0, -1], n: [0, -1, 0], pole: [s, .2, .5] })), low: 1.4 },
  // the right foot is in front; the other side is the same thing mirrored
  lunge: { hip: [0, .64, -.1], pel: P(-.35), chest: P(-.5), head: P(-.25), feet: [{ p: [-.09, .13, .5], toe: [0, -1, -.5], up: [0, .5, -1] }, flat(.08, S)], knee: [[0, -.4, -1], [0, 0, -1]], arms: both(s => ({ d: [s * .2, -.15, -1], pole: [s * .3, -1, 0] })), low: .5 },
  warrior1: { hip: [0, .6, -.06], pel: P(0), chest: P(.08), head: P(.22), feet: [flat(-.1, .53, [-.62, 0, -.78]), flat(.08, S)], knee: [[-.4, 0, -1], [.1, 0, -1]], arms: UP, low: .5 },
  warrior2: { hip: [0, .6, -.02], pel: [[0, 1, 0], [-1, 0, -.2]], chest: [[0, 1, 0], [-1, 0, -.1]], head: [[0, 1, 0], [-.12, 0, -1]], feet: [flat(-.04, .53, [-1, 0, -.1]), flat(.04, S)], knee: [[-1, 0, 0], [0, 0, -1]], arms: [{ d: [0, .02, 1], f: [0, 0, 1], n: [0, -1, 0], pole: [0, -1, 0] }, { d: [0, .02, -1], f: [0, 0, -1], n: [0, -1, 0], pole: [0, -1, 0] }], low: .5 },
  triangle: { hip: [0, .72, .1], pel: [[0, .5, -.87], [-1, 0, 0]], chest: [[0, .1, -1], [-1, 0, 0]], head: [[0, .08, -1], [-.65, .75, 0]], feet: [flat(-.04, .53, [-1, 0, -.1]), flat(.04, S)], knee: [[-1, 0, 0], [-.3, 0, -1]], arms: [{ d: [0, 1, .04], f: [0, 1, 0], n: [-1, 0, 0], pole: [0, 0, 1] }, { p: [-.1, .235, -.4], f: [0, -1, 0], n: [1, 0, 0], pole: [.3, 0, 1] }], low: .8 },
  warrior3: { hip: [.03, .86, S - .01], pel: [[0, .04, -1], [0, -1, -.04]], chest: [[0, .1, -1], [0, -1, -.1]], head: [[0, .25, -1], [0, -1, -.45]], feet: [{ p: [-.06, .85, .38], toe: [0, -1, .15], up: [0, -.15, -1] }, flat(.08, S)], knee: [[0, -1, 0], [0, 0, -1]], arms: both(s => ({ d: [s * .1, .06, -1], f: [0, 0, -1], n: [-s, 0, 0], pole: [s, -.4, 0] })), sway: 1, low: .6 }
};
const neg = v => v && [-v[0], v[1], v[2]], flip = p => ({ ...p, hip: neg(p.hip), pel: p.pel.map(neg), chest: p.chest.map(neg), head: p.head.map(neg), feet: [1, 0].map(i => ({ p: neg(p.feet[i].p), toe: neg(p.feet[i].toe), up: neg(p.feet[i].up) })), knee: [neg(p.knee[1]), neg(p.knee[0])], arms: [1, 0].map(i => { const a = p.arms[i], o = { ...a }; for (const k of ['p', 'd', 'c', 'f', 'n', 'pole']) if (a[k]) o[k] = neg(a[k]); return o; }) });
for (const k of ['lunge', 'warrior1', 'warrior2', 'triangle', 'warrior3']) POSES[k + 'L'] = flip(POSES[k]);
// [pose, seconds to get there, seconds to stay, what it is called]
const SUN = [['prayer', 1.4, 1.4, 'Mountain pose'], ['salute', 1.9, 1.2, 'Upward salute'], ['fold', 2.2, 1.4, 'Forward fold'], ['half', 1.3, 1.1, 'Half lift'], ['plank', 1.9, 1.5, 'Plank'], ['low', 1.6, .8, 'Low push-up'], ['updog', 1.5, 1.6, 'Upward-facing dog'], ['downdog', 1.9, 4.6, 'Downward-facing dog'], ['half', 1.9, .9, 'Half lift'], ['fold', 1.2, 1.3, 'Forward fold'], ['salute', 2.3, 1.1, 'Upward salute'], ['prayer', 1.7, 1.2, 'Mountain pose']];
const side = (e, n) => [['lunge' + e, 1.7, .3, ''], ['warrior1' + e, 1.5, 5, `Warrior 1, ${n} side`], ['warrior2' + e, 2, 5, `Warrior 2, ${n} side`], ['triangle' + e, 2.3, 5, `Triangle pose, ${n} side`], ['lunge' + e, 2.1, .5, ''], ['warrior3' + e, 2, 4.6, `Warrior 3, ${n} side`], ['prayer', 2.1, 1.3, 'Mountain pose']], WAR = [['prayer', 1.4, 1.2, 'Mountain pose'], ...side('', 'right'), ...side('L', 'left')];
const std = (color, roughness = .92) => new THREE.MeshStandardMaterial({ color, roughness });

export class Yoga {
  // o: scene, player, acts, physics, terrain, say, room (the class room), spots [[x, z, h]] of its mats, area [x0, z0, x1, z1] upstairs, life, guide, busy
  constructor(o) {
    Object.assign(this, o); this.g = new THREE.Group(); this.g.name = 'yoga'; this.scene.add(this.g); this.state = null; this.has = { mat: false, blocks: false }; this.mine = null; this.on = null;
    const M = { mat: std(0x5a2f78), core: std(0x3b1f50), block: std(0x2f6f9c) }, box = (w, h, d, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.castShadow = q.receiveShadow = true; return q; };
    this.sheet = box(.62, .008, 1.74, M.mat); this.roll = new THREE.Mesh(new THREE.CylinderGeometry(.062, .062, .62, 20).rotateZ(PI / 2), M.mat); this.roll.castShadow = true; this.floor = new THREE.Group(); this.floor.rotation.order = 'YXZ'; this.floor.add(this.sheet, this.roll); this.floor.visible = false; this.g.add(this.floor);
    this.blocks = [-1, 1].map(() => { const q = box(.1, .15, .22, M.block); q.visible = false; this.g.add(q); return q; });
    this.arm = new THREE.Group(); { const r = new THREE.Mesh(new THREE.CylinderGeometry(.062, .062, .62, 20).rotateX(PI / 2), M.mat), c = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .625, 12).rotateX(PI / 2), M.core); r.castShadow = true; this.carried = new THREE.Group(); this.carried.add(r, c); this.carried.position.set(.25, .93, .02); this.stack = new THREE.Group(); for (const y of [0, .105]) { const q = box(.15, .1, .22, M.block); q.position.y = y; this.stack.add(q); } this.stack.position.set(-.27, .86, .02); this.arm.add(this.carried, this.stack); } this.player.body.add(this.arm); this.acts.add(p => this.menu(p));
  }
  // The yoga mat somebody at p stands on: where its middle is, which way it lies, how high.
  under(p) {
    const on = (m, w = .55, l = 1.05) => { const x = p.x - m.x, z = p.z - m.z, c = cos(m.h), s = sin(m.h); return Math.abs(p.y - m.y) < .5 && Math.abs(x * c - z * s) < w && Math.abs(x * s + z * c) < l; }; if (this.mine && this.mine.k === 1 && on(this.mine)) return this.mine;
    for (const [x, z, h] of this.spots) { const m = { x, z, h, y: F0, key: `${x},${z}` }; if (on(m)) return m; }
    const [x0, z0, x1, z1] = this.area; if (Math.abs(p.y - F1) < .5 && p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) { const h = this.player.heading; return { x: p.x + sin(h) * FRONT, z: p.z + cos(h) * FRONT, h, y: F1, key: 'up', wide: true }; } return null;
  }
  taken(m) { return (this.life?.on || []).some(q => !q.hidden && Math.abs(q.pos.y - m.y) < 1 && hypot(q.pos.x - m.x, q.pos.z - m.z) < 1.05); }
  menu(p) {
    if (this.state || this.player.mode !== 'walk' || this.player.swim > .1) return null; const { has, mine } = this, at = { x: p.x, y: p.y + 1.1, z: p.z }, m = this.under(p), L = [];
    if (m) {
      if (this.taken(m)) return null; const go = steps => () => this.start(m, steps);
      const practice = { title: 'Yoga practice', actions: [{ label: 'Sun salutation', run: go(SUN) }, { label: 'Three sun salutations', run: go([...SUN, ...SUN, ...SUN]) }, { label: 'Warrior sequence', run: go(WAR) }, { label: 'Meditate', run: go([['calm']]) }, { label: 'Everything: sun salutation, warriors, meditation', run: go([...SUN, ...WAR.slice(1), ['calm']]) }] };
      if (has.blocks) L.push({ label: 'Put the blocks on the mat', run: () => this.lay(m) }); else if (this.at_ === (m.key || 'mine')) L.push({ label: 'Pick up the blocks', run: () => this.take() }); if (m === mine) L.push({ label: 'Roll up the mat', run: () => this.up() });
      const o = { hint: 'start yoga practice', at, first: .5, r: .4 }; return L.length ? { title: 'Yoga mat', ...o, actions: [{ label: 'Start yoga practice…', more: () => practice }, ...L] } : { ...practice, ...o };
    }
    const room = this.room.inside(p) && p.y > F0 - .5; if (has.mat && !this.moving) L.push({ label: 'Roll out the yoga mat', run: () => this.out() });
    if (room) { if (!has.mat && !mine) L.push({ label: 'Bring a yoga mat', run: () => { has.mat = true; this.say('You have a yoga mat. Roll it out anywhere level.'); } }); if (has.mat) L.push({ label: 'Put the mat back', run: () => { has.mat = false; } }); if (has.blocks) L.push({ label: 'Put the blocks back', run: () => { has.blocks = false; } }); else if (!this.at_) L.push({ label: 'Bring yoga blocks', run: () => { has.blocks = true; this.say('You have two yoga blocks. Stand on a mat to put them down.'); } }); }
    return L.length ? { title: room ? 'Yoga things' : 'Yoga mat', hint: L.length > 1 ? 'get yoga things' : '', at, first: -1.2, r: .4, actions: L } : null;
  }
  // How the ground lies there: level enough, and nothing in the way.
  ground(x, z, h, y) {
    const T = this.terrain, f = [-sin(h), -cos(h)], inn = Math.abs(T.floorAt(x, z, y + .3) - y) > .35, H = (a, b) => inn ? y : T.floorAt(x + f[0] * a - f[1] * b, z + f[1] * a + f[0] * b, y + .3), a = (H(.8, 0) - H(-.8, 0)) / 1.6, b = (H(0, .3) - H(0, -.3)) / .6, mid = H(0, 0); if (Math.abs(a) > .13 || Math.abs(b) > .13 || Math.abs(mid - (H(.8, 0) + H(-.8, 0)) / 2) > .06) return null;
    const from = { x, y: y + .45, z }, free = (dx, dz, d) => this.physics.roam(from, new THREE.Vector3(dx, 0, dz), d, .12) > d - .02; if (!free(f[0], f[1], .95) || !free(-f[0], -f[1], .85) || !free(-f[1], f[0], .3) || !free(f[1], -f[0], .3)) return false; return { fall: [a, b], y: mid };
  }
  out() {
    const { player } = this, h = player.heading, x = player.cur.x - sin(h) * .55, z = player.cur.z - cos(h) * .55, y = player.pos.y, G = this.physics.lakeAt(x, z) ? null : this.ground(x, z, h, y); if (!G) return this.say(G === false ? 'Something is in the way here. The mat needs about two meters.' : 'It is too steep here for a yoga mat.');
    this.has.mat = false; this.mine = { x, z, h, y: G.y, fall: G.fall, k: 0 }; this.moving = 1; this.floor.position.set(x, G.y, z); this.floor.rotation.set(Math.atan(G.fall[0]), h, Math.atan(G.fall[1])); this.floor.visible = true;
  }
  up() { if (this.at_ === 'mine') this.take(); this.moving = -1; }
  lay(m) { this.has.blocks = false; this.at_ = m.key || 'mine'; const c = cos(m.h), s = sin(m.h); this.blocks.forEach((b, i) => { const x = i ? .1 : -.1, z = -.44; b.position.set(m.x + x * c + z * s, m.y + .083 - (m.fall ? m.fall[0] * z : 0), m.z - x * s + z * c); b.rotation.y = m.h; b.visible = true; }); }
  take() { this.has.blocks = true; this.at_ = null; for (const b of this.blocks) b.visible = false; }

  start(m, steps) { const { player } = this; this.guide.stop(); this.m = m; this.steps = steps; this.i = -1; this.t = 0; this.state = 'walk'; this.let = false; player.keys.clear(); { const o = { x: m.x, y: m.y + 1, z: m.z }, r = s => this.physics.roam(o, new THREE.Vector3(sin(m.h + s * 1.05), 0, cos(m.h + s * 1.05)), 4, .16), a = r(1), b = r(-1); this.sideOf = a >= b - .3 ? 1 : -1; } const f = [-sin(m.h), -cos(m.h)]; this.spot = { x: m.x + f[0] * FRONT, z: m.z + f[1] * FRONT }; }
  // Up again: any movement key, a jump to somewhere else, or the end.
  stand() { if (this.state === 'walk') { this.player.auto = null; this.state = null; } else if (this.state === 'do') { if (this.c > 0) { this.calming = -1; this.steps = [['calm']]; this.i = 0; } else if (this.k < 1) this.state = 'out'; else { this.steps = [['mountain', 1.3, .1, '']]; this.next(0); } this.ending = true; } }
  leave() { const { player } = this; if (!this.state) return; player.auto = null; this.state = null; this.c = 0; this.ending = false; this.calming = 0; if (player.seat === this.seat) player.seat = null; if (player.rig) { upright(player.rig); player.rig.root.position.set(0, 0, 0); } if (this.was !== undefined) player.third = this.was; this.was = undefined; this.tiltNow = 0; }
  next(i) { this.now = this.to || POSES.mountain; this.i = i; const s = this.steps[i]; this.t = 0; this.k = 0; this.to = POSES[s[0]]; if (s[3]) this.say(s[3], Math.max(2, s[2] + 1)); }
  update(dt) {
    const { player } = this, P = player.cur, mv = this.moving; this.carried.visible = this.has.mat; this.stack.visible = this.has.blocks; this.arm.visible = this.has.mat || this.has.blocks;
    if (mv && this.mine) { const m = this.mine; m.k = max(0, min(1, m.k + mv * dt / 1.1)); if (mv > 0 && m.k === 1) this.moving = 0; else if (mv < 0 && m.k === 0) { this.moving = 0; this.mine = null; this.floor.visible = false; this.has.mat = true; } const k = sm(m.k); this.sheet.scale.z = max(.02, k); this.sheet.position.set(0, .005, .87 - .87 * k); const r = Math.sqrt(1 - k * .97); this.roll.visible = k < .995; this.roll.scale.set(1, r, r); this.roll.position.set(0, .062 * r + .006, .87 - 1.74 * k); this.roll.rotation.x = -k * 24; }
    if (!this.state) return; const wants = !player.frozen && (MOVE.some(k => player.keys.has(k)) || hypot(player.stick?.f || 0, player.stick?.s || 0) > .2); this.let ||= !wants; if (wants && this.let && !this.ending || this.guide.on) this.stand(); if (!this.state) return;
    if (this.state === 'walk') { const x = this.spot.x - P.x, z = this.spot.z - P.z, r = hypot(x, z); this.t += dt; if (r > .12 && this.t < 3) { const v = min(.55, .18 + r * .5); player.auto = { x: x / r * v, z: z / r * v }; return; } player.auto = null; const k = 1 - Math.exp(-7 * dt); P.x += x * k; P.z += z * k; player.heading += turn(player.heading, this.m.h) * k; if (r > .03 && this.t < 5 || Math.abs(turn(player.heading, this.m.h)) > .05) return;
      this.state = 'do'; this.was = player.third; player.third = true; player.vel.set(0, 0, 0); player.seat = this.seat = { c: 0, fixed: false, stand: () => this.stand(), leave: () => this.leave() }; this.w = 0; this.c = 0; this.now = this.to = null; this.view = 2.4; this.seen = undefined; this.calming = 0; this.ending = false; if (this.steps[0][0] === 'calm') { this.i = 0; this.calming = 1; } else this.next(0); return; }
    // the view goes round to the side, where a pose is seen best, until the mouse is moved
    if (this.view > 0) { if (this.seen !== undefined && Math.abs(turn(this.seen, player.yaw)) > .004) this.view = 0; else { this.view -= dt; const k = still.matches ? 1 : 1 - Math.exp(-2.4 * dt), s = this.sideOf; player.yaw += turn(player.yaw, this.m.h + s * 1.05) * k; player.pitch += (-.13 - player.pitch) * k; this.seen = player.yaw; } }
    if (this.calming) { const s = this.spot, h = this.m.h; if (this.calming > 0) this.c = min(1, this.c + dt / 3.6); else if ((this.c -= dt / 2.6) <= 0) return this.leave(); along(this.c, { x: s.x + sin(h) * .26, z: s.z + cos(h) * .26, h }, P); player.seat.c = this.c; }
    else { const [n, go, stay] = this.steps[this.i]; this.t += dt; this.k = min(1, this.t / go); this.w = min(1, this.w + dt / .6); const q = this.now?.low || 0, r = this.to.low || 0; player.seat.c = q + (r - q) * sm(this.k); if (this.t > go + stay) { if (this.i + 1 >= this.steps.length || this.ending) { this.state = 'out'; } else if (this.steps[this.i + 1][0] === 'calm') { this.i++; this.calming = 1; this.c = 0; this.say('Meditation', 3); } else this.next(this.i + 1); } }
    if (this.state === 'out' && (this.w -= dt / .5 + dt / .6) <= 0) return this.leave(); player.heading = this.m.h; player.speed = 0; player.vel.x = player.vel.z = 0; if (!this.calming) { P.x = this.spot.x; P.z = this.spot.z; } player.prev.x = P.x; player.prev.z = P.z;
  }
  // After the body has been put in its standing pose for this frame.
  pose(t) {
    const { player } = this, R = player.rig; if (!R || this.state !== 'do' && this.state !== 'out') return; const fall = this.m.fall || [0, 0];
    if (this.calming) { R.root.position.x = R.root.position.z = 0; return calm(R, this.c, t, { fall }); }
    player.body.rotation.x = Math.atan(fall[0]) * sm(this.w); figure(R, { a: this.now || POSES.mountain, b: this.to, k: sm(this.k), w: sm(this.w), z: FRONT, y: this.m.wide ? .012 : .008, t: still.matches ? 0 : t, sway: (this.to.sway || 0) * this.k });
  }
}
