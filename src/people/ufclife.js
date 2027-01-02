// People around the University Fitness Center: from their cars, the garage, Charger Union and Charger Village over the crosswalks to its open doors, inside to the desk,
// the courts, the weights, the lockers or the track, and back again. Somebody works at the desk, some only walk by, and an officer now and then stands by the police car.
// They are the passers-by of src/people/passers.js on a net of their own.
import * as THREE from 'three';
import { Passer, Passers } from './passers.js';
import { KINDS } from './people.js';
import { SPOTS } from '../places/campus/garagefront.js';
import { ask, tapping } from './hands.js';
import { LANE } from '../places/campus/fitgate.js';
import { STAIR, F0, F1 } from '../places/campus/fitin.js';

const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), face = (x, z, a, b) => Math.atan2(x - a, z - b), lim = (x, a, b) => Math.max(a, Math.min(b, x));
const MID = [590, -350], NEAR = 225;

// ---- the net: rows of corners; the ones with a name are where rows meet or somebody stops. `over`: a crosswalk.
const LINES = [
  [['H', 545, -470], [0, 545, -450.8], [0, 545.6, -400], ['CW', 545.2, -374.7], [0, 544.9, -359], [0, 545, -299.5], [0, 545, -286.5], [0, 545.2, -282], ['VC', 545.2, -259.9], [0, 545.4, -190], ['S', 547.4, -172], [0, 547.2, -165], [0, 548.6, -159.2], [0, 549.8, -156.2], ['K5', 551, -156.2]], [['K6', 566.3, -160.8], [0, 571.7, -162.2], [0, 569.9, -180], ['E', 568.2, -196]],
  [['H'], [0, 541.7, -481.2], [0, 501, -484.5], [0, 493.3, -485.2], ['U', 490, -457]], [['VC'], [0, 517, -259.6], ['V', 505, -250.4]],
  [['CW'], ['K1', 546.7, -374.7]], [['K2', 561.9, -374.7], ['CE', 564.9, -374.3]], [['VC'], ['K3', 546.7, -259.9]], [['K4', 561.8, -259.9], ['EC', 567.7, -259.9]],
  [['N', 568.5, -462], [0, 568.4, -425], [0, 565.7, -406.6], ['CE'], ['P', 565.4, -370.7], [0, 566, -360.1], [0, 570.4, -333.4], [0, 568.2, -315.7], [0, 568, -295.8], ['EC'], [0, 567.8, -226], ['E', 568.2, -196]],
  [['P'], ['L1', 594, -370.4], ['L2', 618.7, -370.2], ['F', 630.4, -370], ['D', 630.5, -379.7]], [['D'], [0, 630.9, -411.5], ['FN', 631.5, -437]], [['F'], ['FS', 629.6, -306]],
  [['CW'], [0, 541.6, -372.3], ['GF', 523, -372.1], ['GI', 512, -371.7], ['GE', 474, -371.7]],
  // inside: from the hall behind the turnstile to the courts, the weights, the changing room, the corridor at the back and the foot of the stairs
  [['HL', 647.6, -379.9], ['I2', 654.6, -379.2], [0, 665.6, -379.2], ['I3', 668.4, -379.9], [0, 670.6, -381.95], [0, 673, -381.95], ['CT', 678.5, -380.2]], [['HL'], ['WD', 648.62, -385.4], ['W0', 648.62, -389.3], [0, 651, -390.4], ['WT', 662.9, -390.4], [0, 663.15, -396], [0, 667.45, -396], ['RK', 667.45, -403.1]], [['W0'], [0, 648.3, -394.4], [0, 646.6, -396], ['HA', 643.9, -396]],
  [['HL'], [0, 649.4, -383.4], ['SB', 651.4, -385.65]], [['WD'], ['SB']], [['I3'], [0, 668.6, -377], [0, 668.6, -373.95], ['LK', 670.75, -373.95]], [['HL'], [0, 648, -371], ['SO', 648, -358], [0, 651.6, -355.93], ['CO', 666.8, -355.93], [0, 666.8, -353.2], ['CR', 667.4, -352.2]],
];
const OVER = [['K1', 'K2', 0], ['K3', 'K4', 1], ['K5', 'K6', 2]], node = {}; { const join = (a, b, over) => { const d = Math.hypot(a.x - b.x, a.z - b.z); a.to.push({ q: b, d, over }); b.to.push({ q: a, d, over }); }; for (const L of LINES) { let was = null; for (const [n, x, z] of L) { let q = node[n]; if (!q) { q = { n, x, z, to: [] }; if (n) node[n] = q; } if (was) join(was, q); was = q; } } for (const [a, b, i] of OVER) join(node[a], node[b], i); }
const ROUTES = new Map();
export function way(a, b) {
  const k = a + '>' + b; if (ROUTES.has(k)) return ROUTES.get(k); const D = new Map([[node[a], 0]]), from = new Map(), open = [node[a]], done = new Set();
  while (open.length) { open.sort((p, q) => D.get(q) - D.get(p)); const n = open.pop(); if (done.has(n)) continue; done.add(n); if (n === node[b]) break; for (const e of n.to) { const d = D.get(n) + e.d; if (d < (D.get(e.q) ?? 1e9)) { D.set(e.q, d); from.set(e.q, { n, over: e.over }); open.push(e.q); } } }
  const out = []; for (let q = node[b]; q !== node[a];) { const f = from.get(q); out.unshift({ x: q.x, z: q.z, over: f.over }); q = f.n; } ROUTES.set(k, out); return out;
}
export const NET = LINES;

const ENDS = ['U', 'V', 'S', 'E', 'N', 'FN'], UP = [[652, -385.65], [662, -385.65], [666.4, -385.7], [669.2, -385.1], [669.7, -382.95]], TO_TRACK = [[674.4, -382.95], [676.6, -381]], TO_DECK = [[669.4, -378.2], [667.3, -376.9], [667, -376], [666.3, -375.5], [662.4, -374.95], [662.5, -371.85], [655.95, -371.85]];
const RING = [[676.6, -366], [678.4, -362.4], [682, -360.3], [729, -360.3], [733.6, -362], [735.4, -367], [735.4, -389], [733.6, -393.6], [729, -395.4], [682, -395.4], [678.4, -393.2], [676.6, -389], [676.6, -381]];
export const MILLS = [-372.9, -369.7, -367.3, -364.9, -362.5].map(z => [657.55, z]);
const COURT = [[684.6, -371.5, 687.1, -366.4], [689.4, -372.8, 687.1, -366.4], [686.6, -376.4, 687.1, -366.4], [703, -372, 705.3, -366.4], [707.5, -373.5, 705.3, -366.4], [684, -385, 687.1, -390]], RACK = [[665.2, -405.35, 665.2, -406.4], [666.4, -405.35, 666.4, -406.4], [667.6, -405.35, 667.6, -406.4]], CLASS = [[643.2, -392.3], [643.2, -399.6], [643.3, -394.2], [643.3, -397.8]].map(([x, z]) => [x, z, 638, z]), HELP = [[653.7, -389.5, 653.7, -387.6], [655, -389.5, 654.6, -387.6]], DESK = [[646.9, -377.6, 645, -377.2], [647.1, -374.4, 645.2, -374.2]], LOCK = [[670.8, -371.6, 671.7, -371.6], [670.8, -367.9, 671.7, -367.9]], MATS = [[669.4, -351.25, 665.4, -351.25], [669.5, -349.95, 665.4, -349.95], [669.3, -352.55, 665.4, -352.55]];
export const UPSTAIRS = { UP, TO_TRACK, TO_DECK, RING };
const TALKS = [
  { is: 'Student', hi: ['Hey!', 'Hi! Coming or going?'], topics: [['Is the gym busy?', { say: 'Around five it is. In the morning you can pick your rack.', ask: [['How early is morning?', 'Six. I’ve heard. I have never seen it.'], ['What do you do here?', 'The track, mostly. Four lanes, and I have a favorite.']] }]] },
  { is: 'Student', hi: ['Hi there.', 'Hey.'], topics: [['Do you play basketball?', { say: 'I run around while others play basketball. It counts.', ask: [['Who wins?', 'Whoever brought the ball, usually.']] }], ['Where’s the desk?', 'Right behind the glass doors. You scan your card there.']] },
  { is: 'Staff member', hi: ['Hello.', 'Hi, nice day.'], topics: [['Do you come here a lot?', { say: 'At lunch. One lap for every meeting that could have been an e-mail.', ask: [['How many is that?', 'I’m getting very fit.']] }]] },
  { is: 'Visitor', hi: ['Hello!', 'Hi. Is this the way in?'], topics: [['Are you visiting?', { say: 'I am. I parked in the garage across the street and followed the bags.', ask: [['What do you think of it?', 'The crosswalk is nice. Cars really stop.']] }]] }];
const HELPER = { is: 'Weight room help desk', hi: ['Hey! Need anything?', 'Hi! Towels, bands and balls are right here.'], topics: [['What can I borrow?', { say: 'Towels, bands, belts and balls. Just bring them back when you’re done.', ask: [['Any tips for the machines?', 'Start light, and wipe it down when you’re finished.'], ['Thanks!', 'Have a good one!']] }]] };
const COACH = { is: 'Class instructor', hi: ['Hey, come on in!', 'Hi! Grab a spot, we’re just warming up.'], topics: [['What kind of class is this?', { say: 'A bit of dance, a bit of power. Mostly it’s an excuse for loud music.', ask: [['I can’t dance.', 'Nobody can. Step left, step right, look confident.'], ['Is it hard?', 'Only the last ten minutes. And the ten before that.']] }]] };
const CLERK = { is: 'Front desk', hi: ['Welcome in!', 'Hi! You can scan your card right there.'], topics: [['What’s in here?', { say: 'Courts straight ahead, weights to the left. The machines and the track are up the stairs.', ask: [['Where are the lockers?', 'Straight ahead, on the right before the courts.'], ['Thanks!', 'Have a good workout!']] }]] };
const OFFICER = { is: 'Campus police', hi: ['Afternoon.', 'Hello. Everything okay?'], topics: [['Is everything all right?', { say: 'All quiet. Mostly people looking for where they parked.', ask: [['Do they find it?', 'Always. It is usually one level up.']] }], ['Can I park here?', 'Twenty minutes in these bays. For longer, the garage is right there.']] };

// A class in Hall A: everybody does the same four moves, eight beats each, some a little late. k: how much of it shows.
function dance(p, time, k) {
  const R = p.rig, u = (time - (p.does === 'coach' ? 0 : p.late ||= Math.random() * .13)) * 2.05, S = Math.sin, PI = Math.PI, move = Math.floor(u / 8) % 4, e = Math.min(1, u % 8 / .7, (8 - u % 8) / .7) * k, side = S(u * PI / 2), hop = Math.abs(S(u * PI)); let drop = .03 * hop * k;
  R.root.position.x = (move === 3 ? 0 : .2 * side) * e; R.pose('hips', 0, -.07 * side * e); R.pose('spine', move === 3 ? -.38 * (.5 - .5 * Math.cos(u * PI)) * e : -.03, .08 * side * e, .16 * side * e);
  for (const [i, s] of ['L', 'R'].entries()) {
    const d = i ? 1 : -1, up = Math.max(0, d * S(u * PI / 2)); let T = [.1 * hop, .05 * d], N = -.2 * hop, A = [.2, .1 * d], F = [.5, 0];
    if (move === 0) { A = [.75, .3 * d * hop]; F = [1.1, -.3 * d * (1 - hop)]; T = [.12 * up, .16 * d * (1 - up)]; N = -.45 * up; } else if (move === 1) { T = [1.25 * up, 0]; N = -1.45 * up; A = [.95 * (1 - up) - .1, .1 * d]; F = [1.5, 0]; } else if (move === 2) { A = [.05, d * (2.1 + .5 * hop)]; F = [.25, .3 * d * (1 - hop)]; T = [.1 * up, .1 * d]; N = -.3 * up; } else { const q = .5 - .5 * Math.cos(u * PI); T = [.85 * q, .12 * d]; N = -1.5 * q; A = [1.25 * q + .15, 0]; F = [.35 + .5 * q, 0]; drop = (.42 * (1 - Math.cos(.85 * q)) + .42 * (1 - Math.cos(.65 * q))) * e; }
    R.pose('thigh' + s, T[0] * e, T[1] * e); R.pose('shin' + s, N * e - .03); R.pose('arm' + s, A[0] * e, A[1] * e); R.pose('fore' + s, F[0] * e + .12, F[1] * e);
  }
  R.root.position.y = -drop;
}

class Goer extends Passer {
  pose(time) { super.pose(time); const on = this.act?.k === 'dance' && !this.talking && this.v < .2 && !(this.peek > 0); this.dz = lim((this.dz || 0) + (on ? .04 : -.06), 0, 1); if (this.bag) for (const o of this.bag) o.visible = this.dz < .3; if (this.dz > .01) dance(this, time, this.dz); else this.rig.root.position.x = 0; }
  *live() {
    if (this.does === 'coach' || this.does === 'class') { const s = this.does === 'coach' ? [639.9, -396, -Math.PI / 2] : [641.6, [-393.1, -396, -398.9][this.nth], Math.PI / 2]; this.put(...s); this.hide(false); this.act = { k: 'dance' }; for (;;) this.still(s[2], yield); }
    if (this.does === 'help') { this.put(654.5, -387.65, 0); this.hide(false); for (;;) { const dt = yield; this.idle = (this.idle || 0) + dt; this.still(.4 * Math.sin(this.idle * .17), dt); } }
    if (this.does === 'desk') { this.put(644.1, -376.85, 0); this.hide(false); for (;;) { const dt = yield, P = this.M.player?.pos; this.watch = (this.watch || 0) - dt; if (this.watch > 0 && P) { this.peek = .4; this.still(face(this.pos.x, this.pos.z, P.x, P.z), dt); } else this.still(-.25 + .35 * Math.sin((this.idle = (this.idle || 0) + dt) * .2), dt); } }
    if (this.does === 'officer') { for (;;) { while (!this.asked) yield; yield* this.duty(); } }
    for (;;) { if (this.does === 'by') yield* this.by(); else yield* this.visit(); yield* this.pause(this.M.warm ? 2 : rnd(4, 18)); }
  }
  *go(n) {
    if (n === this.at) return; const R = way(this.at, n); this.at = n; let part = [];
    for (const p of R) { if (p.over === undefined) { part.push(p); continue; } if (part.length) yield* this.along(part); part = []; yield* this.kerb(p); const g = this.gait; this.gait = Math.max(g, 1.5); this.over = p.over; yield* this.along([p]); this.over = undefined; this.gait = g; } if (part.length) yield* this.along(part, this.in ? { tight: true } : {});
  }
  // In at the turnstile: stand in line, scan the card, and through the arms one at a time. Whoever finds somebody else in the way waits a while and then says so.
  *enter() {
    const M = this.M, G = M.gate, S = LANE.spots, to = p => [{ x: p[0], z: p[1] }], tight = { tight: true }; this.in = true; if (M.warm || !G) { yield* this.along([...S.slice(0, 6).reverse(), LANE.pass, ...LANE.through].map(([x, z]) => ({ x, z })), tight); this.at = 'HL'; return; }
    let at = S.length, late = 0; const mine = q => Math.hypot(M.player.pos.x - q[0], M.player.pos.z - q[1]) < .75 && Math.abs(M.player.pos.y - 6) < 1.5; for (;;) { let i = G.line.indexOf(this); if (i < 0) { G.line.push(this); i = G.line.length - 1; } i = Math.min(i, S.length - 1); if (at <= i) { if (at === 0) break; this.still(-Math.PI / 2, yield); continue; } const n = Math.min(at, S.length) - 1; if (mine(S[n]) && late < (n ? 6 : 11)) { const dt = yield; late += dt; this.still(-Math.PI / 2, dt); if (late > 6 && !this.asked_) { this.asked_ = true; this.say('Excuse me, are you in line?', 2.6); } continue; } late = 0; at = n; yield* this.along(to(S[n]), tight); }
    this.asked_ = false; let ok = false, t = 0; G.hold(this); ask(this, { n: [0, -1], at: o => o.set(644.6, 7.2, -377.76) }, () => { ok = true; G.scan(this); }); while (!ok && t < 7) { const dt = yield, k = tapping(this, dt); t += dt; if (!k) break; if (k.go) { this.h += turn(this.h, k.want) * Math.min(1, dt * 6); this.v += (k.go - this.v) * Math.min(1, dt * 6); this.step_(dt); } else this.still(k.want, dt); } if (!ok) G.scan(this); t = .5; while (t > 0) { const dt = yield; t -= dt; const k = tapping(this, dt); this.still(k ? k.want : -Math.PI / 2, dt); } yield* this.along(to(LANE.pass), tight);
    const P = M.player.pos, block = () => G.busy && G.busy !== this || P.x > 644.75 && P.x < 646.6 && Math.abs(P.z + 379.585) < .5 && P.y < 8; t = 9; while (block() && t > 0) { const dt = yield; t -= dt; this.still(-Math.PI / 2, dt); } const g = this.gait; this.gait = 1.05; yield* this.along([{ x: LANE.through[0][0] + .55, z: LANE.through[0][1] }], { tight: true, plain: true, exact: true }); const i = G.line.indexOf(this); if (i >= 0) G.line.splice(i, 1); yield* this.along(to(LANE.through[1]), tight); this.gait = g; this.at = 'HL';
  }
  *leave_() { yield* this.go('HL'); yield* this.along(LANE.out.map(([x, z]) => ({ x, z })), { tight: true }); this.in = false; this.at = 'D'; yield* this.along([node.D]); }
  // At the kerb: look, and go when the cars have stopped.
  *kerb(p) { const M = this.M; if (M.warm) return; let t = rnd(.5, 1.1), all = 0; this.waits = p.over; while (t > 0 && all < 60) { const dt = yield; all += dt; this.still(face(this.pos.x, this.pos.z, p.x, p.z) + .5 * Math.sin(all * 1.6), dt); if (!M.cars || M.cars.clear(p.over)) t -= dt; } this.waits = undefined; this.crossed = (this.crossed || 0) + 1; }
  *spot(s, near, t, phone) { const M = this.M; M.taken.add(s); yield* this.go(near); yield* this.along([{ x: s[0], z: s[1] }], { tight: true }); this.act = { k: phone ? 'phone' : near === 'HA' ? 'dance' : 'look' }; while (t > 0) { const dt = yield; t -= dt; this.still(face(this.pos.x, this.pos.z, s[2], s[3]), dt); } this.act = null; M.taken.delete(s); yield* this.along([node[near]], { tight: true }); }
  // ---- turning up and leaving, where nobody sees it: at a parked car, or at the far end of a path
  car(where) { const M = this.M, L = M.traffic.parked.filter(c => !c.owner && !M.taken.has(c) && (where === 'lot' ? c.y === undefined && c.x > 600 && c.x < 629 && c.z > -434 && c.z < -308 && Math.abs(c.z + 370) > 5 : Math.abs(c.y - 6) < .6 && c.z < -375 && c.x > 472 && c.x < 511)); if (!L.length) return null; const c = pick(L); return { c, x: c.x + Math.sin(c.h) * 3.2, z: c.z + Math.cos(c.h) * 3.2 }; }
  *turnUp(from) {
    const M = this.M; if (from === 'lot' || from === 'garage') { let c; for (;;) { c = this.car(from); if (c && M.unseen(c)) break; yield* this.pause(c ? 1 : 4); }      /* never try again without letting time pass: with every free car in view the game would hang */ M.taken.add(c.c); this.put(c.x, c.z, 0); this.hide(false); yield* this.pause(rnd(1, 3)); M.taken.delete(c.c); if (from === 'lot') { const n = c.x > 612 ? 'L2' : 'L1'; yield* this.along([{ x: node[n].x, z: c.z }, node[n]]); this.at = n; } else { yield* this.along([{ x: c.x, z: -371.7 }, node.GI]); this.at = 'GI'; } return; }
    while (!M.unseen(node[from])) yield* this.pause(1); this.put(node[from].x, node[from].z, 0); this.at = from; this.hide(false);
  }
  *gone(to) {
    const M = this.M; let c = null, look = null; if (to === 'lot' || to === 'garage') { do { c = this.car(to); if (!c) yield* this.pause(4); } while (!c); M.taken.add(c.c); look = c.c; if (to === 'lot') { const n = c.x > 612 ? 'L2' : 'L1'; yield* this.go(n); yield* this.along([{ x: node[n].x, z: c.z }, { x: c.x, z: c.z }]); } else { yield* this.go('GI'); yield* this.along([{ x: c.x, z: -371.7 }, { x: c.x, z: c.z }]); } } else { yield* this.go(to); look = to === 'U' ? { x: 488, z: -440 } : { x: node[to].x, z: node[to].z - 20 }; }
    let t = rnd(1, 4); this.act = { k: 'phone' }; while (t > 0 || !M.unseen(this.pos)) { const dt = yield; t -= dt; this.still(face(this.pos.x, this.pos.z, look.x, look.z), dt); } this.act = null; this.hide(true); if (c) M.taken.delete(c.c);
  }
  // ---- what they do
  *by() { const L = ['U', 'V', 'S', 'S', 'E', 'E', 'N', 'garage'], a = pick(L), W = { U: ['E', 'V'], V: ['U', 'N', 'garage'], S: ['E', 'E', 'E', 'garage', 'N', 'U'], E: ['S', 'S', 'S', 'U', 'garage'], N: ['V', 'garage', 'S'], garage: ['E', 'V', 'U', 'N'] }; yield* this.turnUp(a); yield* this.gone(pick(W[a])); }
  *visit() {
    const from = Math.random() < .42 ? 'lot' : Math.random() < .6 ? 'garage' : pick(ENDS); yield* this.turnUp(from); yield* this.go('D'); yield* this.enter(); this.ins = (this.ins || 0) + 1; const free = L => { const F = L.filter(s => !this.M.taken.has(s)); return F.length ? pick(F) : null; };
    if (Math.random() < .2) { const s = free(DESK); if (s) yield* this.spot(s, 'HL', rnd(6, 16)); } if (Math.random() < .14) { const s = free(HELP); if (s) yield* this.spot(s, 'WT', rnd(6, 14)); } const r = Math.random(), [L, n, a, b] = r < .28 ? [COURT, 'CT', 30, 95] : r < .46 ? [RACK, 'RK', 30, 95] : r < .56 ? [LOCK, 'LK', 15, 40] : r < .64 ? [MATS, 'CR', 40, 120] : r < .76 ? [CLASS, 'HA', 50, 130] : r < .88 ? [MILLS, 0, 50, 140] : [null], s = L && free(L);
    if (!L && !this.M.taken.has(RING)) yield* this.track(); else if (s && !n) yield* this.mill(s, rnd(a, b)); else if (s) yield* this.spot(s, n, rnd(a, b)); else yield* this.spot([656.2, -378.3, 657.5, -375], 'I2', rnd(15, 30), true);
    yield* this.leave_(); this.outs = (this.outs || 0) + 1; yield* this.gone(from === 'lot' || from === 'garage' || Math.random() < .5 ? from : pick(ENDS));
  }
  // Upstairs and down again: over the flight along the north wall, then to the track or to the machines.
  *climb(more, down) { const P = l => l.map(([x, z]) => ({ x, z })), o = { tight: true }; if (!down) { yield* this.go('SB'); this.lv = 1; yield* this.along(P(UP.slice(0, 2)), o); this.lv = 2; yield* this.along(P([...UP.slice(2), ...more]), o); return; } yield* this.along(P([...more].reverse().concat([...UP].reverse().slice(0, 4))), o); this.lv = 1; yield* this.along([...P(UP.slice(0, 1)), node.SB], o); this.lv = 0; this.at = 'SB'; }
  *track() { const M = this.M, g = this.gait; M.taken.add(RING); yield* this.climb(TO_TRACK); this.gait = rnd(2.5, 3); for (let n = 1 + Math.floor(Math.random() * 3); n > 0; n--) yield* this.along(RING.map(([x, z]) => ({ x, z })), { tight: true }); this.gait = g; yield* this.climb(TO_TRACK, true); M.taken.delete(RING); }
  // On a treadmill: the legs go, the place stays.
  *mill(s, t) { const M = this.M, on = [{ x: 655.95, z: s[1] }], o = { tight: true }; M.taken.add(s); yield* this.climb(TO_DECK); yield* this.along(on, o); this.raise = .2; yield* this.along([{ x: s[0], z: s[1] }], { tight: true, plain: true }); const v = Math.random() < .5 ? rnd(1.3, 1.7) : rnd(2.4, 2.9); while (t > 0) { const dt = yield; t -= dt; this.v += (v - this.v) * Math.min(1, dt * 1.5); this.h += turn(this.h, -Math.PI / 2) * Math.min(1, dt * 5); } this.v = 0; yield* this.along(on, { tight: true, plain: true }); this.raise = 0; yield* this.climb(TO_DECK, true); M.taken.delete(s); }
  // The officer gets out of the police car, stands beside it, and gets in again before it leaves.
  *duty() { const s = SPOTS[2], x = 536.15, z = s.z - .4; this.put(x, z, -Math.PI / 2); this.hide(false); yield* this.along([{ x: 537.5, z: s.z - 2.2 }], { tight: true }); while (this.asked) { const dt = yield; this.still(-Math.PI / 2 + .5 * Math.sin((this.idle = (this.idle || 0) + dt) * .13), dt); } yield* this.along([{ x: 537.2, z }, { x, z }], { tight: true, plain: true }); this.hide(true); }
  tick(dt, player, time) { this.M.cur = this; super.tick(dt, player, time); this.M.cur = null; }
}

// A sports bag on a strap over the shoulder.
let bag = null; const cloth = {};
function carry(p, color) {
  p.bag = [];
  if (!bag) { const a = new THREE.CapsuleGeometry(.125, .3, 4, 10); a.rotateX(Math.PI / 2); a.scale(.85, 1, 1); a.translate(.27, .84, .04); bag = [a, new THREE.TorusGeometry(.36, .014, 5, 26)]; bag[1].scale(.62, 1, .5); bag[1].rotateZ(.42); bag[1].translate(.055, 1.13, .01); }
  const m = cloth[color] ||= new THREE.MeshStandardMaterial({ color, roughness: .85 }); for (const g of bag) { const o = new THREE.Mesh(g, m); o.castShadow = true; p.g.add(o); p.bag.push(o); }
}

export class UfcLife {
  constructor({ people, scene, physics, traffic, touch, all }) {
    Object.assign(this, { people, scene, physics, traffic, touch, all, list: [], on_: [], taken: new Set(), eye: new THREE.Vector3(), dir: new THREE.Vector3(), warm: false, awake: false, terrain: people.terrain, max: touch ? 5 : 14 });
    // both groups of passers-by hang on the one place the crowd has for them
    const old = this.old = people.passing, me = this; people.passing = { setCount(n) { old.setCount(n); me.setCount(n); }, get on() { return [...old.on || [], ...me.awake ? me.on_ : [], ...me.awake && me.officer?.on ? [me.officer] : []]; }, update(...a) { old.update(...a); me.update(...a); } };
  }
  get on() { return this.on_; }
  // The floors inside, and the stairs to the track, are not part of the land.
  ground(x, z) { const lv = this.cur?.lv; if (x > 637.3 && x < 740 && z > -407 && z < -320) { const [a, b, c, d] = STAIR.x, m = STAIR.mid; return lv === 2 ? F1 + (this.cur.raise || 0) : lv === 1 ? x < b ? F0 + (m - F0) * lim((x - a) / (b - a), 0, 1) : x < c ? m : m + (F1 - m) * lim((x - c) / (d - c), 0, 1) : F0; } return this.people.ground(x, z); }
  unseen(p) { if (this.warm) return true; const x = p.x - this.eye.x, z = p.z - this.eye.z, d = Math.hypot(x, z); return d > 170 || d > 22 && (x * this.dir.x + z * this.dir.z) / d < .3; }
  avoid(...a) { return Passers.prototype.avoid.apply(this, a); }
  waiting(i) { return this.awake && this.on_.some(p => p.waits === i || p.over === i); }
  chat() { return []; }
  add() {
    const i = this.list.length, does = i === 0 ? 'desk' : i === 2 ? 'help' : !this.touch && i === 1 ? 'coach' : !this.touch && [5, 8, 10].includes(i) ? 'class' : i === 3 || i === 7 ? 'by' : 'gym', sport = ['m_tee', 'f_tee', 'm_hoodie', 'f_hoodie', 'f_tee', 'm_tee'], kind = does === 'desk' ? 'f_polo' : does === 'help' ? 'm_polo' : does === 'coach' ? 'f_polo' : does === 'class' ? ['m_hoodie', 'f_polo', 'f_hoodie'][[5, 8, 10].indexOf(i)] : does === 'gym' && i % 5 ? sport[i % 6] : pick(KINDS), p = new Goer(this, this.people.figure(kind, i + 3), { kind, does, nth: [5, 8, 10].indexOf(i), talkAs: does === 'desk' ? CLERK : does === 'coach' ? COACH : does === 'help' ? HELPER : TALKS[i % TALKS.length] }); if (does === 'gym' && i % 3 !== 2) carry(p, [0x1d2c4d, 0x26282c, 0x7a1f26, 0x3c4a3a][i % 4]);
    this.list.push(p); this.warm = true; let t = ['desk', 'help', 'coach', 'class'].includes(does) ? 1 : i * 47 % 260 + rnd(5, 60); while (t > 0 || p.over !== undefined) { p.life.next(.15); this.cur = null; t -= .15; } this.warm = false; p.fresh = true;
  }
  setCount(n) {
    this.count = n; const N = Math.min(this.max, n ? Math.ceil(n * (this.touch ? .6 : .42)) : 0); while (this.list.length < N) this.add(); this.on_ = this.list.slice(0, N); if (n && !this.officer && !this.touch && this.cars) { const { root } = this.people.extra(0, 'm_shirt', { top: 0x1a2236, leg: 0x141a29, hair: 0x241a12, skin: 0xb98763, shoe: 0x0c0c0d }), o = this.officer = new Goer(this, root, { kind: 'm_shirt', does: 'officer', officer: true, talkAs: OFFICER }); this.enlist(o); } this.wake(this.awake);
  }
  // Between the police car and its officer.
  enlist(o) { const c = this.cars.police; o.asked = false; c.officer = { ready: () => { o.asked = false; return o.hidden; }, arrive: () => { o.asked = Math.random() < .6; } }; if (c.state === 'stay') o.asked = Math.random() < .7; }
  wake(on) { this.awake = on; this.list.forEach((p, i) => p.show(on && i < this.on_.length)); this.officer?.show(on && this.count > 0); if (this.people.list) this.people.all = [...this.people.list, ...this.people.passing.on || []]; }
  update(dt, player, camera, time) {
    const P = player.pos, near = Math.hypot(P.x - MID[0], P.z - MID[1]) < NEAR; if (near !== this.awake) this.wake(near); if (!near) return; this.player = player; this.eye.copy(camera.position); camera.getWorldDirection(this.dir); this.now = this.all(); this.n = (this.n || 0) + 1;
    const L = this.officer?.on ? [...this.on_, this.officer] : this.on_; L.forEach((p, i) => { p.owed = (p.owed || 0) + dt; if (this.eye.distanceTo(p.pos) > 120 && (this.n + i) % 3) return; p.tick(Math.min(p.owed, .25), player, time); p.owed = 0; });
    for (const p of L) if (!p.hidden && !['desk', 'help', 'coach', 'class'].includes(p.does) && !p.lv) for (const q of L) if (q !== p && !q.hidden) { const x = p.pos.x - q.pos.x, z = p.pos.z - q.pos.z, r = Math.hypot(x, z); if (r < .5 && r > .001) { const k = (.5 - r) * 3 * dt / r; p.pos.x += x * k; p.pos.z += z * k; } }
  }
}
