// Passers-by around Technology Hall: in and out of its two doors, to the cars and back, and on foot or by bicycle over the crossing to the lake and NSSTC.
// They keep to a small net of their own, checked for walls, trees and water, so that they cost little and never get stuck. They only know a few written lines.
import * as THREE from 'three';
import { thinShadow } from '../render/thinshadow.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hand, tapping } from './hands.js';
import { Person, KINDS } from './people.js';
import { Player } from '../player/player.js';
import { sit } from './sit.js';
import { spin, feet, BB } from '../vehicles/pedals.js';
import { Kit } from '../places/town/outer.js';

const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), ease = (r, dt) => 1 - Math.exp(-r * dt), face = (x, z, a, b) => Math.atan2(x - a, z - b), lim = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = x => x * x * (3 - 2 * x);

// ---- the net: each line is a row of corners, those with a name are where lines meet or somebody stops
const LINES = [
  [['T', -209.8, 488.6], [0, -204.9, 488.6], ['S', -200.6, 488.6], ['C1', -200.4, 475.7], ['C2', -191.6, 475.7], ['C3', -191.6, 479.2], ['a179', -178.5, 478.8], ['a159', -159.3, 478.8], ['a140', -140, 478.7], ['a121', -120.7, 478.5], [0, -120.7, 424], ['D0', -118.9, 419.8], ['D1', -34.5, 382]],
  [['C3'], ['R', -191.6, 489.2]], [['a179'], ['b179', -178.5, 420.8]], [['a159'], ['b159', -159.3, 421]], [['a140'], ['b140', -140, 421]],
  [['N', -214.1, 416.8], [0, -207, 413.6], ['N1', -200.8, 412.4], [0, -201.1, 425], [0, -201.1, 433], [0, -200.6, 445], ['C1']], [['N1'], [0, -196, 415], ['b179'], ['b159'], ['b140'], ['D0']],
  [['E1', -5.8, 382.8], ['E2', -2.9, 373.3]],
  [['E3', -2.3, 359.2], ['E4', -2.2, 355.8], [0, 18.9, 352.5], [0, 77.2, 341.4], ['K1', 96.3, 334.8], [0, 109.5, 326.6], ['K2', 119, 318.6], [0, 129.3, 305.8], [0, 137.3, 290.2], [0, 141.3, 276.1], [0, 143, 263.6], [0, 142.7, 202.6], [0, 157.4, 202.6], [0, 158.9, 197.7], [0, 159, 188.1], [0, 159.8, 146.9], [0, 163.1, 102.8], [0, 169.4, 50.7], [0, 171.5, 33], [0, 161, 32.6], [0, 126, 30.2], ['G', 121.5, 27]],
  [['E4'], [0, 1.9, 256.8], [0, -1.5, 235.5], [0, 1.2, 129.5], ['B', 2.8, 75], [0, 3.9, 41.8], [0, 4.9, 4.1], [0, 6.3, -5.1], [0, 6.2, -12.7], [0, 8.1, -40.1], [0, 11.9, -46.4], [0, 17.4, -51.9], [0, 28.6, -58], [0, 27.9, -66.9], [0, 27.7, -85.2], [0, 22, -88.5], [0, 15.5, -93], [0, 14.6, -94], ['Q1', 5.5, -84]],
  [['Q2', -22.1, -83.9], [0, -46, -82], [0, -107.6, -78.8], [0, -125.4, -77.7], [0, -126, -80], [0, -122.1, -83], [0, -117.2, -89], ['M', -116.9, -108.5]],
];
const SIGNS = [['D1', 'E1', 'tech'], ['E2', 'E3', 'tech'], ['Q1', 'Q2', 'know']];
const node = {}, all = []; for (const L of LINES) { let was = null; for (const [n, x, z] of L) { let q = node[n]; if (!q) { q = { n, x, z, to: [] }; all.push(q); if (n) node[n] = q; } if (was) { const d = Math.hypot(q.x - was.x, q.z - was.z); q.to.push({ q: was, d }); was.to.push({ q, d }); } was = q; } }
for (const [a, b, sig] of SIGNS) { const A = node[a], B = node[b], d = Math.hypot(A.x - B.x, A.z - B.z); A.to.push({ q: B, d, sig }); B.to.push({ q: A, d, sig }); }
const ROUTES = new Map();
export function route(a, b) {
  const k = a + '>' + b; if (ROUTES.has(k)) return ROUTES.get(k); const D = new Map([[node[a], 0]]), from = new Map(), open = [node[a]], done = new Set();
  while (open.length) { open.sort((p, q) => D.get(q) - D.get(p)); const n = open.pop(); if (done.has(n)) continue; done.add(n); if (n === node[b]) break; for (const e of n.to) { const d = D.get(n) + e.d; if (d < (D.get(e.q) ?? 1e9)) { D.set(e.q, d); from.set(e.q, { n, sig: e.sig }); open.push(e.q); } } }
  const out = []; let q = node[b]; while (q !== node[a]) { const f = from.get(q); out.unshift({ x: q.x, z: q.z, sig: f.sig, push: !!f.sig || f.n === node.E1 && q === node.E2 || f.n === node.E2 && q === node.E1 }); q = f.n; } ROUTES.set(k, out); return out;
}

// where they stop: x, z, what they look at, and the corner of the net it belongs to
const LOOK = [[116.9, 316, 95, 288, 'K2'], [95, 331.8, 84, 300, 'K1'], [22, 66, 60, 90, 'B'], [20.6, 69.6, 60, 95, 'B']], CHAT = [{ x: -201.9, z: 471.4 }, { x: -201.9, z: 452.5 }], PHONE = [[-210.5, 485.8, -205, 486], [-198.6 - 2.9, 466, -196, 470]], HALLWAY = [[-113.4, -131.6, -114, -120], [-119.8, -111.5, -118, -125]];
const RACKS = [[-187.33, 492.25], [-192.42, 492.25], [-186.4, 492.25]], LAKE = [[123.4, 25.6], [122.3, 24.7], [124.5, 26.5]], NSS = [[-119.3, -106.5], [-119.3, -105.5], [-119.3, -104.5]];
const TAILS = { a179: [-179, -168, -3.1], a159: [-168, -164, 3.1], a140: [-150, -144, 3.1], a121: [-135, -130.5, -3.1] }, AISLE = { a179: -178.5, a159: -159.3, a140: -140, a121: -120.7 };
const LINES_ = [
  ['Did you get the last problem?', 'I got an answer. I don’t think it’s the answer.', 'Same. Mine was negative.', 'Mine had units left over.'], ['Is the lab open late tonight?', 'Until nine, I think.', 'Good. Mine needs until eight fifty-nine.'], ['Are you walking down to the lake after?', 'If the light’s with me. I always get the red one.', 'You have to push the button.', 'I know that now.'],
  ['How was the talk?', 'Good! Forty slides in twenty minutes.', 'So you saw every second one.'], ['Where did you park?', 'So far back that I packed a lunch.'], ['Is it group project week again?', 'It is. I’m the group.', 'I know that group.'], ['Coffee?', 'Always. After this class?', 'I meant instead of this class.'], ['Did your code run?', 'It ran. Then it kept running.', 'That’s a loop.', 'That’s a lifestyle.']];
const TALKS = [
  { is: 'Student', hi: ['Hey.', 'Hi! Heading in?'], topics: [['Do you have class here?', { say: 'Two of them, with exactly enough time between to get cold coffee.', ask: [['Which is better?', 'The one with windows.'], ['Good luck.', 'Thanks. It’s a quiz day.']] }], ['Is the lake far?', 'Over the crossing at Sparkman and along the path. Push the button, or you’ll stand there a while.']] },
  { is: 'Student', hi: ['Hi there.', 'Oh, hey.'], topics: [['What are you studying?', { say: 'Engineering. Ask me again after finals.', ask: [['That bad?', 'No, I like it. I’d just like it with more sleep.'], ['What do you want to build?', 'Something that works the first time. Once.']] }], ['Where’s a good place to sit?', 'The tables by the lake. The front steps, if you’re only between classes.']] },
  { is: 'Graduate student', hi: ['Hey, how’s it going?', 'Hi.'], topics: [['Long day?', { say: 'The simulation’s running, so I’m walking. If I watch it, it gets shy and crashes.', ask: [['Does walking help?', 'It doesn’t help the simulation. It helps me.'], ['What does it simulate?', 'Air going round a corner. You’d think air would be better at that.']] }]] },
  { is: 'Staff member', hi: ['Hello!', 'Hi. Nice out, isn’t it?'], topics: [['Do you work here?', { say: 'I do. I know which door sticks and which printer lies.', ask: [['Which printer?', 'All of them, but in different ways.'], ['That sounds useful.', 'It is, right up to the day they replace the door.']] }], ['Where can I park?', 'Out front, if you’re early. If not, think of it as a walk.']] },
  { is: 'Student', hi: ['Hey!', 'Hi, sorry, in a bit of a hurry.'], topics: [['Do you walk over here every day?', { say: 'Most days. The light at Sparkman and I have an understanding.', ask: [['What kind?', 'I push the button, and it waits until I’ve stopped believing.']] }]] }];

// A double door: people go in on their right and come out on their right. n: outwards.
class Door {
  constructor(o, mats, scene, physics) {
    Object.assign(this, o); const [nx, nz] = this.n; this.r = [nz, -nx]; this.leaves = {}; const h = 2.16, W = this.w;      // r: to the right for somebody who goes in, facing -n
    for (const [k, s] of [['in', 1], ['out', -1]]) {
      const g = new THREE.Group(), kit = new Kit(mats), e = this.off + W / 2; kit.box(mats.white, -s * .035, .06, 0, .07, h - .06, .05); kit.box(mats.white, -s * (W - .035), .06, 0, .07, h - .06, .05); for (const [y, t] of [[.06, .12], [.95, .06], [h - .08, .08]]) kit.box(mats.white, -s * W / 2, y, 0, W, t, .045); kit.box(mats.glass, -s * W / 2, .1, 0, W - .1, h - .16, .012); kit.box(mats.dark, -s * (W - .14), .85, .05, .035, .45, .04);
      const m = kit.build(); m.traverse(q => { if (q.isMesh) q.castShadow = true; }); g.add(m); g.position.set(this.x + this.r[0] * s * e, this.y, this.z + this.r[1] * s * e); g.rotation.y = this.a = Math.atan2(nx, nz); scene.add(g); this.leaves[k] = { g, s, k: 0, use: 0 };
      const [cx, cz] = this.at(0, s * this.off); physics.world.createCollider(RAPIER.ColliderDesc.cuboid(W / 2, 1.1, .05).setTranslation(cx, this.y + 1.1, cz).setRotation({ x: 0, y: Math.sin(this.a / 2), z: 0, w: Math.cos(this.a / 2) }));      // the building has no rooms: nobody but them gets in
    }
  }
  at(out, right) { return [this.x + this.n[0] * out + this.r[0] * right, this.z + this.n[1] * out + this.r[1] * right]; }
  update(dt) { for (const k in this.leaves) { const L = this.leaves[k], to = (L.use -= dt) > 0 ? 1 : 0; if (L.k !== to) { L.k = lim(L.k + Math.sign(to - L.k) * dt * (to ? 1.7 : .9), 0, 1); L.g.rotation.y = this.a + L.s * 1.45 * smooth(L.k); } } }
}

const V = new THREE.Vector3(), Q = new THREE.Quaternion(), PARTS = ['hips', 'spine', 'thighL', 'thighR', 'shinL', 'shinR', 'armL', 'armR', 'foreL', 'foreR'], WAS = PARTS.map(() => new THREE.Quaternion());
// The player's bicycle, put together into four meshes, in another colour.
let parts = null;
export function bicycle(color) {
  if (!parts) {
    const h = {}, g = Player.prototype.makeBike.call(h); g.updateMatrixWorld(true); const frame = [], wheel = [], crank = [], C = new THREE.Color(), put = (o, m, to) => { const q = o.geometry.toNonIndexed().applyMatrix4(m), n = q.attributes.position.count, a = new Float32Array(n * 3); C.copy(o.material.color); for (let i = 0; i < n; i++) C.toArray(a, i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); q.setAttribute('thick', new THREE.BufferAttribute(new Float32Array(n).fill(o.geometry.parameters?.radiusTop < .005 ? 0 : 1), 1)); to.push(q); };
    for (const o of g.children) if (o.isMesh) put(o, o.matrixWorld, frame); const w = h.wheels[0]; for (const o of w.children) if (o.isMesh) put(o, o.matrix, wheel); for (const o of h.cranks.children) put(o, o.matrix, crank); parts = { crank: mergeGeometries(crank), frame: mergeGeometries(frame), wheel: mergeGeometries(wheel), blue: new THREE.Color(0x0077c8), m: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: .25 }) };
  }
  const f = parts.frame.clone(), a = f.attributes.color = parts.frame.attributes.color.clone(), C = new THREE.Color(color); for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i) - parts.blue.r) + Math.abs(a.getZ(i) - parts.blue.b) < .02) a.setXYZ(i, C.r, C.g, C.b);
  const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.add(new THREE.Mesh(f, parts.m)); const wheels = [-.52, .52].map(z => { const h = new THREE.Group(), w = new THREE.Mesh(parts.wheel, parts.m); h.rotation.y = Math.PI / 2; h.position.set(0, .34, z); h.add(w); g.add(h); return w; }), cranks = new THREE.Mesh(parts.crank, parts.m); cranks.position.set(0, BB[0], BB[1]); g.add(cranks); for (const o of [g.children[0], ...wheels, cranks]) o.customDepthMaterial = thinShadow(true); return { g, wheels, cranks };
}

const AT = {};
export class Passer extends Person {
  constructor(M, root, o) { super(M.people, root, { ...o, agency: 0, on: true, hidden: true }); this.M = M; this.sat = 0; this.ride = 0; this.side = 0; this.gait = rnd(1.2, 1.55); if (this.does === 'bike') { this.bike = bicycle(o.color); this.whenHere(() => M.scene.add(this.bike.g)); this.g.rotation.order = 'YXZ'; } this.body.setEnabled(false); this.life = this.live(); this.life.next(); }
  get friend() { return false; }
  get riding() { return this.ride > .3; }
  hide(on) { this.hidden = on; this.g.visible = !on; this.body.setEnabled(this.on && !on); this.v = 0; }
  show(on) { this.on = on; this.g.visible = on && !this.hidden; this.body.setEnabled(on && !this.hidden); if (this.bike) this.bike.g.visible = on; }

  // ---- what they do, as a story told step by step. Every yield is one frame and gives its length.
  *live() {
    this.at = 'T'; if (this.bike) this.stow(this.M.slot(RACKS, this.no));
    for (;;) { yield* this.pause(this.M.warm ? 0 : rnd(12, this.does === 'local' ? 50 : 35)); yield* this[this.does](); }
  }
  *pause(t) { while (t > 0) t -= yield; }
  *local() {
    const M = this.M, D = Math.random() < .75 ? M.front : M.north, r = Math.random(); yield* this.leave(D);
    if (r < .38) yield* this.hang(); else if (r < .9) { yield* this.toCar(); if (Math.random() < .3) yield* this.hang(); }
    yield* this.into(r > .9 ? D === M.front ? M.north : M.front : Math.random() < .8 ? M.front : M.north);
  }
  *far() {
    const r = Math.random(), M = this.M; yield* this.leave(Math.random() < .85 ? M.front : M.north);
    if (r < .78) { const L = LOOK.filter(s => !M.taken.has(s)), s = (r < .45 ? L.find(s => s[4][0] === 'K') : L.find(s => s[4] === 'B')) || L[0]; if (s) yield* this.stand(s, s[4], rnd(25, 70), Math.random() < .3); } else if (r < .92) yield* this.table(); else yield* this.stand(HALLWAY[0], 'M', rnd(20, 50), true);
    if (Math.random() < .25) yield* this.hang(); yield* this.into(M.front);
  }
  *bikes() {
    const M = this.M, lake = Math.random() < .62; yield* this.leave(M.front); yield* this.go('R'); yield* this.fetch();
    yield* this.go(lake ? 'G' : 'M'); yield* this.park(M.slot(lake ? LAKE : NSS, this.no)); if (lake) yield* this.table(true); else yield* this.stand(HALLWAY[1], 'M', rnd(25, 60), true); yield* this.fetch();
    yield* this.go('R'); yield* this.park(M.slot(RACKS, this.no)); yield* this.into(M.front);
  }
  // A while in front of the building: with somebody, on the steps, or alone with a phone.
  *hang() {
    const M = this.M, C = CHAT.find(c => M.chat(c).length === 1) || CHAT.find(c => !M.chat(c).length), r = Math.random(), free = M.steps.find(s => !M.taken.has(s)), p = PHONE.find(s => !M.taken.has(s));
    if (C && r < .55) { const k = M.chat(C).some(p => p.chatAt === 0) ? 1 : 0; this.with = C; this.chatAt = k; const s = [C.x, C.z + (k ? .55 : -.55), C.x, C.z]; yield* this.stand(s, 'C1', rnd(45, 100), true); this.with = null; }
    else if (free && r < .9) { M.taken.add(free); yield* this.go('T'); yield* this.sitOn(free, rnd(40, 110)); } else if (p) yield* this.stand(p, p === PHONE[0] ? 'T' : 'C1', rnd(20, 50), true);
  }
  *stand(s, near, t, phone) {
    const M = this.M; M.taken.add(s); yield* this.go(near); yield* this.along([{ x: s[0], z: s[1] }], { tight: true }); this.act = { k: phone ? 'phone' : 'look' };
    while (t > 0) { const dt = yield; t -= dt; const o = this.with && M.chat(this.with).find(p => p !== this && p.act && p.with === this.with); this.mate = o || null; this.still(o ? face(this.pos.x, this.pos.z, o.pos.x, o.pos.z) : face(this.pos.x, this.pos.z, s[2], s[3]), dt); }
    this.act = this.mate = null; M.taken.delete(s); const n = node[near]; yield* this.along([n], { tight: true });
  }
  // One of the seats by the lake.
  *table(there) {
    const M = this.M, P = M.picnic; if (there) yield* this.along([node.G], { tight: true }); else yield* this.go('G'); const L = P.places.map(q => P.free(q, this)).filter(l => l.length), some = L.find(l => l[0].bench.seats.some(s => P.guests.has(s)) && Math.random() < .5), s = some ? some[0] : L.length && pick(pick(L)); if (!s) return yield* this.stand(LAKE_LOOK, 'G', 30, true);
    P.guests.add(s); const g = node.G; let w = M.ways.get(s); if (!w) { const job = M.warm ? null : M.guide()?.round_(g, { x: s.by[0], z: s.by[1] }); w = null; if (job) for (;;) { const t = performance.now(); let r; do r = job.next(); while (!r.done && performance.now() - t < 1.5); if (r.done) { w = r.value; break; } this.still(this.h, yield); } M.ways.set(s, w); }      // the way round the tables, a little in each picture: all at once it stopped the game for a fifteenth of a second, for somebody a kilometre away
    const way = w?.slice(0, -1); if (!way) { P.guests.delete(s); return yield* this.stand(LAKE_LOOK, 'G', 30, true); } yield* this.along([...way, { x: s.by[0], z: s.by[1] }], { tight: true }); yield* this.sitOn(s, rnd(60, 170)); P.guests.delete(s); yield* this.along([...way.reverse(), g], { tight: true });
  }
  *sitOn(s, t) {
    const M = this.M; M.taken.add(s); yield* this.along([...(s.by ? [{ x: s.by[0], z: s.by[1] }] : []), ...s.in.map(([x, z]) => ({ x, z }))], { tight: true, exact: true }); const h0 = s.along(0, AT).h; let y = this.pos.y; for (let a = 1; a > .15;) { const dt = yield; this.still(h0, dt); a = Math.abs(turn(this.h, h0)); if (M.warm) a = 0; }
    this.seat_ = s; const put = () => { s.along(this.sat, AT); this.pos.x = AT.x; this.pos.z = AT.z; this.pos.y = y + ((s.y ?? y) - y) * this.sat; this.h += turn(this.h, AT.h) * .3; this.v = 0; }; while (this.sat < 1) { this.sat = Math.min(1, this.sat + (yield) * .75); put(); }
    this.act = { k: Math.random() < .5 ? 'phone' : 'look' }; while (t > 0) t -= yield; this.act = null; while (this.sat > 0) { this.sat = Math.max(0, this.sat - (yield) * 1.1); put(); } this.seat_ = null; M.taken.delete(s); if (s.by) yield* this.along([{ x: s.by[0], z: s.by[1] }], { tight: true });
  }
  // To a car in the front lot. They get in and are gone once nobody is looking, and somebody turns up at another car in the same way.
  *toCar() {
    const M = this.M; for (const leave of [true, false]) {
      let c; do { c = this.aim = M.tail(); if (!c) yield* this.pause(5); } while (!c); M.taken.add(c.c); const aisle = [{ x: c.ax, z: c.z }, { x: c.x, z: c.z }];
      if (leave) { yield* this.go(c.n); yield* this.along(c.n === 'a121' ? [{ x: -124, z: 478.4 }, { x: -124.4, z: c.z }, aisle[1]] : aisle); this.act = { k: 'phone' }; let t = rnd(4, 9); while (t > 0 || !M.unseen(this.pos)) { const dt = yield; t -= dt; this.still(face(this.pos.x, this.pos.z, c.c.x, c.c.z), dt); } this.act = null; this.hide(true); M.taken.delete(c.c); yield* this.pause(rnd(10, 45)); continue; }
      while (!M.unseen(c)) yield* this.pause(1); this.put(c.x, c.z, face(c.c.x, c.c.z, c.x, c.z)); this.hide(false); yield* this.pause(rnd(1, 3)); M.taken.delete(c.c); yield* this.along([aisle[0], node[c.n]]); this.at = c.n;
    }
  }
  put(x, z, h) { this.pos.set(x, this.M.ground(x, z), z); this.h = h; this.v = 0; this.fresh = true; }
  *into(D) {
    yield* this.go(D.node); while (!this.M.warm && this.M.list.some(p => p !== this && !p.hidden && p.door === D && p.going)) this.still(D.a, yield); this.going = true; const L = D.leaves.in, [a, b] = [D.at(1.35, D.off), D.at(-1.55, D.off * rnd(.2, 1))]; yield* this.along([{ x: a[0], z: a[1] }], { tight: true }); const h = this.M.warm; while (L.k < .75 && !h) { L.use = .4; this.still(D.a, yield); } this.door = D;
    for (const g = this.along([{ x: b[0], z: b[1] }], { tight: true, plain: true }); ;) { L.use = .25; const dt = yield, r = g.next(dt); if (r.done) break; } while (L.k > 0 && !h) this.still(D.a, yield); this.hide(true); this.door = null; this.going = false; this.at = D.node;
  }
  *leave(D) {
    const L = D.leaves.out, M = this.M, [a, b] = [D.at(-1.55, -D.off), D.at(1.5, -D.off)]; while (!M.warm && M.list.some(p => p !== this && !p.hidden && Math.hypot(p.pos.x - a[0], p.pos.z - a[1]) < 1)) yield* this.pause(.5); this.door = D; this.put(...a, D.a + Math.PI); while (L.k < .7 && !M.warm) { L.use = .4; yield; if (L.k > .05) this.hide(false); } this.hide(false);
    for (const g = this.along([{ x: b[0], z: b[1] }], { tight: true, plain: true }); ;) { L.use = .25; const dt = yield, r = g.next(dt); if (r.done) break; } this.door = null; this.at = D.node; yield* this.along([node[D.node]]);
  }
  *go(n) { if (n !== this.at) { const a = this.at; this.at = n; yield* this.along(route(a, n)); } }

  // ---- the bicycle
  stow(s) { const { g } = this.bike; this.slot = s; g.position.set(s.x, this.M.ground(s.x, s.z), s.z); g.rotation.set(0, s.h, .07); this.grab = null; this.near = 0; }
  *park(s) {      // stop behind the place, then roll it in
    const S = Math.sin(s.h), C = Math.cos(s.h), x = s.x + S * 1.75 + C * .5, z = s.z + C * 1.75 - S * .5; this.off = true; yield* this.along([{ x, z }], { tight: true, push: true }); this.off = false; const { g } = this.bike; for (let k = 0; k < 1;) { const dt = yield; k = Math.min(1, k + dt * .8); this.still(s.h, dt); this.near = 1 - k; const b = this.beside(); g.position.set(b.x + (s.x - b.x) * smooth(k), 0, b.z + (s.z - b.z) * smooth(k)); g.position.y = this.M.ground(g.position.x, g.position.z); g.rotation.set(0, this.h + turn(this.h, s.h) * k, .07 * k); this.grab = 'roll'; if (this.M.warm) k = 1; } this.stow(s);
  }
  *fetch() {
    const s = this.slot, S = Math.sin(s.h), C = Math.cos(s.h), x = s.x + S * 1.75 + C * .5, z = s.z + C * 1.75 - S * .5; yield* this.along([{ x, z }], { tight: true }); const { g } = this.bike; for (let k = 0; k < 1;) { const dt = yield; this.still(s.h, dt); if (Math.abs(turn(this.h, s.h)) > .3 && !this.M.warm) continue; k = Math.min(1, k + dt * .8); this.near = k; const b = this.beside(), e = smooth(k); g.position.set(s.x + (b.x - s.x) * e, 0, s.z + (b.z - s.z) * e); g.position.y = this.M.ground(g.position.x, g.position.z); g.rotation.set(0, s.h, .07 * (1 - k)); this.grab = 'roll'; if (this.M.warm) k = 1; } this.grab = true; this.slot = null;
  }
  beside() { const o = -.5 * (1 - this.ride); return { x: this.pos.x + Math.cos(this.h) * o, z: this.pos.z - Math.sin(this.h) * o }; }

  // ---- getting about
  still(h, dt) { this.v += (0 - this.v) * ease(8, dt); this.h += turn(this.h, h) * ease(4, dt); this.step_(dt); }
  step_(dt) { this.pos.x -= Math.sin(this.h) * this.v * dt; this.pos.z -= Math.cos(this.h) * this.v * dt; }
  // Along a row of points, on the right, round whoever is there. o.tight: exactly over them; o.plain: look at nobody.
  *along(pts, o = {}) {
    const M = this.M; let q = { x: this.pos.x, z: this.pos.z };
    for (let i = 0; i < pts.length; i++) {
      const n = pts[i], L = Math.hypot(n.x - q.x, n.z - q.z), last = i === pts.length - 1, m = pts[i + 1]; if (L < .06) { q = n; continue; } const ux = (n.x - q.x) / L, uz = (n.z - q.z) / L; let nx = ux, nz = uz, bend = 0; if (m) { const K = Math.hypot(m.x - n.x, m.z - n.z) || 1; nx = (m.x - n.x) / K; nz = (m.z - n.z) / K; bend = Math.acos(lim(ux * nx + uz * nz, -1, 1)); }
      let end = L, col = null; if (n.sig) yield* this.wait(M.traffic[n.sig], face(q.x, q.z, n.x, n.z));
      for (;;) {
        const p = this.pos, s = (p.x - q.x) * ux + (p.z - q.z) * uz, left = end - s; if (m?.sig && col === null && left < 4) { const k = M.list.filter(o => o !== this && o.kerb === n).length; this.kerb = n; col = [.5, -.35, 1.2][k % 3]; end = L - .35 - .95 * Math.floor(k / 3); }
        if (left < (last || m?.sig ? .1 : Math.min(.45, L * .4) + (this.ride > .5 ? .5 : 0)) || M.warm && left < 1.2) break;
        const push = o.push || n.push || m?.sig && left < 7 || m?.push && left < 3 || o.tight, wish = this.grab === true && !this.off && !push && L > 1 ? 1 : 0, dt = yield; this.ride = lim(this.ride + (wish - this.ride > 0 ? 1 : -1) * dt * 1.3 * (Math.abs(wish - this.ride) > .01), 0, 1); if (Math.abs(wish - this.ride) < .02) this.ride = wish;
        let go = this.ride > .5 ? 4.4 * (this.gait / 1.35) : this.grab ? 1.45 : this.gait; if (this.crossing) { const w = M.traffic[n.sig].ped; go = Math.max(2.2, w.left ? Math.min(3.4, left / Math.max(1, w.left - 1.5)) : 0); } if (this.ride > .5) { if (bend > .4) go = Math.min(go, 1.7 + Math.max(0, left - 1) * .7 / Math.max(.6, bend)); if (last) go = Math.min(go, 1.6 + left * .6); } if (wish !== this.ride) go = Math.min(go, 1.6);
        const A = o.plain || M.warm ? { side: 0, max: 9 } : M.avoid(this, ux, uz, dt), base = col ?? (o.tight ? 0 : this.crossing ? .45 : .45), room = o.tight ? .6 : 1.25, want = lim(base + (o.exact ? 0 : A.side), Math.max(-.9, -room), room) + (A.round || 0); this.side += (want - this.side) * ease(2.5, dt); go = Math.min(go, A.max); if (last || m?.sig) go = Math.min(go, .25 + left * 1.8);
        const reach = this.ride > .5 ? 1.3 + this.v * .45 : Math.min(.95, .4 + left), a = s + reach, over = Math.max(0, a - end), e = m && !m.sig ? over : 0, b = Math.min(end, a), k = this.side * (last && o.tight ? lim(left, 0, 1) : 1), tx = q.x + ux * b - uz * k + nx * e, tz = q.z + uz * b + ux * k + nz * e, h = face(p.x, p.z, tx, tz), off = Math.abs(turn(this.h, h));
        this.h += turn(this.h, h) * ease(this.ride > .5 ? 4 : 6.5, dt); if (off > 1) go *= .3; this.go_ = go; this.v += (go - this.v) * ease(this.ride > .5 ? 1.6 : 6, dt); if (A.max < this.v) this.v += (A.max - this.v) * ease(9, dt); this.step_(dt); if (M.warm && off > .5) this.h = h;
      }
      if (n.sig) this.crossing = false; q = n;
    }
  }
  // At the kerb: push the button, and go only when the walking figure lights up.
  *wait(sig, h) { if (this.M.warm) { this.kerb = null; this.crossing = true; return; } let late = rnd(.1, .8); for (;;) { const dt = yield, k = tapping(this, dt); if (k) { if (k.go) { this.h += turn(this.h, k.want) * ease(6, dt); this.v += (k.go - this.v) * ease(6, dt); this.step_(dt); } else this.still(k.want, dt); continue; } this.still(h, dt); if (sig.walk) { if ((late -= dt) < 0) break; } else { sig.ask(this); late = rnd(.1, .8); } } this.crossing = true; this.kerb = null; this.log = (this.log || 0) + 1; }

  tick(dt, player, time) {
    const P = player.pos, p = this.pos, M = this.M, d = Math.hypot(P.x - p.x, P.z - p.z), to = face(p.x, p.z, P.x, P.z); this.rest -= dt; this.wave -= dt; this.talk -= dt;
    if (this.talking) { if (!this.sat) this.still(to, dt); } else this.life.next(dt); if (this.hidden) return; if (!this.sat) { const y = M.ground(p.x, p.z); p.y = this.fresh ? y : p.y + (y - p.y) * ease(this.ride > .5 ? 18 : 12, dt); this.fresh = false; }
    if (!this.talking && !this.riding && !this.crossing && d < 3.2 && Math.abs(P.y - p.y) < 2 && player.speed < 3 && !player.intro) this.stranger(turn(this.h, to));
    this.g.position.copy(p); this.g.rotation.y = this.h; this.body.setTranslation(p, false); const far = M.eye.distanceTo(p), drop = this.sat * .42; this.g.visible = far < 300; this.mesh.castShadow = far < 60; if (this.bike) this.cycle(dt, far); if (this.bubble) { this.bubble.visible = this.talk > 0 && d < 22 && !this.quiet && !this.still_; this.bubble.position.y = 1.95 - drop; } if (far > 170) return;
    this.peek = (this.peek || 0) - dt; const o = this.mate, rel = turn(this.h, o ? face(p.x, p.z, o.pos.x, o.pos.z) : to), see = this.talking || this.peek > 0 || !!o, e = ease(6, dt), phone = !this.talking && !o && this.act?.k === 'phone' && this.v < .3 && !this.grab, slow = this.v < .3 && !this.ride;
    this.ph = (this.ph || 0) + ((phone ? 1 : 0) - (this.ph || 0)) * ease(5, dt); this.lookY += ((see && Math.abs(rel) < 1.9 ? lim(rel, -1.05, 1.05) : slow && !phone ? .5 * Math.sin(time * .35 + this.seed) : 0) - this.lookY) * e; this.lookX += ((phone ? -.48 : 0) - this.lookX) * e; this.phase += this.v * dt * (this.v > 2.2 ? 2.75 : 3.5); this.pose(time); hand(this, dt);
  }
  // The bicycle goes along: under the rider, or pushed on the left.
  cycle(dt, far) {
    const { g, wheels } = this.bike; g.visible = this.on && far < 260; for (const o of g.children) (o.isMesh ? o : o.children[0]).castShadow = far < 45; if (this.grab !== true) return; const T = this.M.terrain, fx = -Math.sin(this.h) * .52, fz = -Math.cos(this.h) * .52, b = this.beside(), y1 = this.M.ground(b.x + fx, b.z + fz), y0 = this.M.ground(b.x - fx, b.z - fz), w = turn(this.was ?? this.h, this.h) / Math.max(dt, .001);
    this.was = this.h; this.tilt = (this.tilt || 0) + (Math.atan2(y1 - y0, 1.04) - (this.tilt || 0)) * ease(10, dt); this.lean = (this.lean || 0) + (lim(Math.atan(this.v * w / 9.81), -.3, .3) * this.ride - (this.lean || 0)) * ease(6, dt); g.position.set(b.x, (y0 + y1) / 2, b.z); g.rotation.set(this.tilt, this.h, this.lean); for (const o of wheels) o.rotation.z -= this.v * dt / .34; spin(this, this.v, this.ride > .5 && this.go_ > this.v - .25, dt); this.bike.cranks.rotation.x = -(this.crank || 0); if (this.ride > .02) { this.g.position.y += (g.position.y - this.g.position.y) * this.ride; this.g.rotation.x = this.tilt * this.ride; this.g.rotation.z = this.lean; } else this.g.rotation.x = this.g.rotation.z = 0;
  }
  pose(time) {
    const R = this.rig, B = R.bones, t = time + this.seed; if (this.sat > 0) { sit(R, smooth(this.sat), t, { lookX: this.lookX, lookY: this.lookY, talk: this.talk, ...this.seat_?.hands }); this.phone.visible = this.ph > .5; if (this.phone.visible) this.grip(t); return; }
    super.pose(time); if (!this.bike) return; const k = this.ride, L = this.grab ? 1 : this.near || 0; R.root.position.z = .2 * k; if (k < .02 && L < .02) return; PARTS.forEach((n, i) => WAS[i].copy(B[n].o.quaternion)); const y = R.root.position.y;
    if (k < .98) { R.pose('armL', .4); R.pose('foreL', .7); for (const i of [6, 8]) { const o = B[PARTS[i]].o.quaternion; Q.copy(o); o.copy(WAS[i]).slerp(Q, L); WAS[i].copy(o); } }      // the left hand on the bar
    if (k > .02) { feet(R, this.crank || 0, -.18, .045, .2); R.pose('spine', -.42, 0, this.lookY * .2); for (const s of ['L', 'R']) { R.pose('arm' + s, .85, 0); R.pose('fore' + s, .98, 0); } PARTS.forEach((n, i) => { const o = B[n].o.quaternion; Q.copy(o); o.copy(WAS[i]).slerp(Q, smooth(k)); }); R.root.position.y = y * (1 - k) + .045 * k; }
  }
}
const LAKE_LOOK = [119.6, 25.4, 100, 35];

export class Passers {
  constructor({ people, scene, terrain, physics, traffic, picnic, hall, touch, cars, guide }) {
    Object.assign(this, { people, scene, terrain, physics, traffic, picnic, cars, touch, list: [], taken: new Set(), ways: new Map(), guide, eye: new THREE.Vector3(), dir: new THREE.Vector3(), warm: false, talks: [] }); picnic.guests = new Set(); people.passing = this; const m = hall.userData.mats;
    const u = [-44.9, -1.2], L = Math.hypot(...u), n = [-u[1] / L, u[0] / L]; this.front = new Door({ node: 'T', x: -211.8, z: 488.775, y: -1, n: [1, 0], off: .95, w: .93 }, m, scene, physics); this.north = new Door({ node: 'N', x: -202.9 + u[0] / L * 11.2 - n[0] * .1, z: 422.4 + u[1] / L * 11.2 - n[1] * .1, y: -.96, n, off: .5, w: .95 }, m, scene, physics);
    this.steps = [486.05, 490.95].map(z => ({ in: [[-209.32, z]], y: -1.3, hands: { arm: .55, fore: .75, in: .25, lean: -.12 }, along(c, o) { o.x = -209.32 + .33 * c; o.z = z; o.h = -Math.PI / 2; return o; } }));
    this.kinds = [...KINDS].sort(() => Math.random() - .5); this.colors = [0x8a1f2b, 0x2f5d3a, 0x33363c, 0xb9772a].sort(() => Math.random() - .5); this.max = touch ? 6 : 14;
  }
  slot(L, i) { const [x, z] = L[i % L.length]; return { x, z, h: L === RACKS ? Math.PI : L === LAKE ? -2.2 : Math.PI / 2 }; }
  // The floor behind the doors and the north steps are not part of the land.
  ground(x, z) {
    if (x < -211.3 && x > -215 && z > 485 && z < 492) return -1; if (x > -218 && x < -210 && z > 417.6 && z < 425) { if (z > 419.2) return -.96; const r = this.ray ||= new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); r.origin.x = x; r.origin.y = .5; r.origin.z = z; const h = this.physics.world.castRay(r, 6, true, RAPIER.QueryFilterFlags.ONLY_FIXED | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS); if (h) return .5 - h.timeOfImpact + .01; }
    return this.people.ground(x, z);
  }
  chat(c) { return this.list.filter(p => p.with === c); }
  unseen(p) { if (this.warm) return true; const x = p.x - this.eye.x, z = p.z - this.eye.z, d = Math.hypot(x, z); return d > 170 || d > 22 && (x * this.dir.x + z * this.dir.z) / d < .3; }
  // A parked car in the front lot that nobody else is at: the spot behind it, and the lane it is reached from.
  tail() {
    const L = this.traffic.parked.filter(c => !c.owner && c.z > 427 && c.z < 473 && c.x > -174 && c.x < -126 && !this.taken.has(c)); if (!L.length) return null; const c = pick(L), n = Object.keys(TAILS).find(k => c.x > TAILS[k][0] && c.x < TAILS[k][1]) || (c.x > -164 && c.x < -150 ? 'a159' : 'a121'), d = n === 'a159' && c.x > -164 ? -3.1 : n === 'a121' && c.x > -130.5 ? 3.1 : TAILS[n][2]; if (n === 'a121' && c.x < -130.5) return { c, n: 'a140', ax: AISLE.a140, x: c.x - 3.1, z: c.z }; return { c, n, ax: AISLE[n], x: c.x + d, z: c.z };
  }
  setCount(n) {
    const N = Math.min(this.max, n ? Math.ceil(n * (this.touch ? .75 : .5)) : 0); while (this.list.length < N) this.add(); this.list.forEach((p, i) => p.show(i < N)); this.on = this.list.slice(0, N);
  }
  add() {
    const i = this.list.length, does = ['local', 'far', 'bikes'][[0, 1, 2, 0, 1, 2, 0, 1, 0, 1, 2, 0, 1, 0][i]], root = this.people.figure(this.kinds[i % this.kinds.length], i), p = new Passer(this, root, { kind: this.kinds[i % this.kinds.length], does: does === 'bikes' ? 'bike' : does, no: this.list.filter(q => q.bike).length, color: this.colors[this.list.filter(q => q.bike).length % 4], talkAs: TALKS[i % TALKS.length] });
    if (p.bike) p.does = 'bikes'; this.list.push(p); this.warm = true; let t = [0, 200, 420, 60, 640, 90, 130, 360, 250, 520, 700, 30, 90, 180][i] + rnd(0, 60); while (t > 0 || p.crossing || p.door || p.sat % 1) { p.life.next(.15); t -= .15; } this.warm = false; p.fresh = !p.sat;
  }
  // Whoever is ahead: how far to step aside, and how fast to go at most.
  avoid(p, ux, uz, dt) {
    const A = this.res ||= {}; A.side = A.round = 0; A.max = 9; const P = p.pos, bike = p.ride > .5, far = bike ? 8 : 2.4; let block = false; const see = (o, v, h) => { const x = o.x - P.x, z = o.z - P.z; if (Math.abs(x) > far || Math.abs(z) > far || Math.abs(o.y - P.y) > 1.6) return; const f = x * ux + z * uz, l = -x * uz + z * ux; if (f < -.15 || f > far) return; const a = Math.abs(l), W = bike ? 1.15 : p.grab ? 1.1 : .8; if (bike && a < 1.7) A.max = Math.min(A.max, 2.3 + Math.max(0, f - 2.5) * .5); if (a > W) return;
      const along = v * (-Math.sin(h) * ux - Math.cos(h) * uz), meet = along < -.3, s = meet ? l > .45 ? -1 : 1 : l > .02 ? -1 : 1; A.side += s * (W + .1 - a) * (1.2 - f / far * .6); if (a < .5 && !p.crossing) { const m = Math.max(0, f - (bike ? 1.3 : .55)) * 1.6 + Math.max(0, along); if (m < A.max) { A.max = m; block = true; } } };
    for (const o of this.people.list) if (o.on && !o.hidden) see(o.pos, o.v, o.h); for (const o of this.on) if (o !== p && !o.hidden) see(o.pos, o.v, o.h); const Y = this.player; see(Y.pos, 0, 0); if (block && A.max < .35) p.held_ = Math.min(2.5, (p.held_ || 0) + dt); else p.held_ = Math.max(0, (p.held_ || 0) - dt * .5); if (p.held_ > 1.2) A.max = Math.max(A.max, .6);
    if (p.crossing) for (const c of this.now) { const x = c.x - P.x, z = c.z - P.z, f = x * ux + z * uz, l = z * ux - x * uz; if (c.v > .5 || f < -1.4 || f > 4 || Math.abs(l) > 3.7) continue; const base = l + p.side, a = base - 3.6, b = base + 3.6, k = Math.abs(a - .45) < Math.abs(b - .45) ? a : b; if (k < .45 ? k < .45 && b > .45 : a < .45) A.round = lim(k, -3.2, 3.6) - .45; }      // round the end of a car that has halted on the crosswalk
    if (!p.crossing) for (const c of this.now) { const x = c.x - P.x, z = c.z - P.z; if (!(c.v > .2) || Math.abs(x) > 9 || Math.abs(z) > 9) continue; const f = x * ux + z * uz, l = Math.abs(-x * uz + z * ux); if (f > 0 && f < 7.5 && l < 3.4) A.max = 0; } A.side = lim(A.side, -1.2, 1.1); return A;
  }
  // Two who stand together talk.
  chats(dt) {
    for (const C of CHAT) { const W = this.chat(C).filter(p => p.on && p.mate && !p.talking); if (W.length < 2) { C.L = null; continue; } if (!C.L) { C.i = 0; C.t = rnd(1, 5); do C.L = pick(LINES_); while (C.L === C.last); C.last = C.L; } if ((C.t -= dt) > 0) continue; const s = C.L[C.i], a = W[C.i % 2], b = W[1 - C.i % 2]; if (!s) { C.L = null; continue; } b.talk = Math.min(b.talk, .2); const t = 1.8 + s.length * .05; a.say(s, t); C.t = t + .4; C.i++; if (C.i === C.L.length) C.t += rnd(6, 16); }
  }
  update(dt, player, camera, time) {
    if (!this.on?.length) return; this.player = player; this.eye.copy(camera.position); camera.getWorldDirection(this.dir); this.now = this.cars(); this.n = (this.n || 0) + 1;
    this.on.forEach((p, i) => { p.owed = (p.owed || 0) + dt; if (!p.crossing && (this.eye.distanceTo(p.pos) > 200 ? (this.n + i) % 5 : p.away && p.owed + dt < .052)) return; p.tick(Math.min(p.owed, .25), player, time); p.owed = 0; }); this.front.update(dt); this.north.update(dt); this.chats(dt);
    for (const p of this.on) if (!p.hidden && !p.sat && !p.riding && !p.crossing && !p.door) for (const q of this.on) if (q !== p && !q.hidden) { const x = p.pos.x - q.pos.x, z = p.pos.z - q.pos.z, r = Math.hypot(x, z); if (r < .5 && r > .001) { const k = (.5 - r) * 3 * dt / r; p.pos.x += x * k; p.pos.z += z * k; } }
  }
}
