// The people in the Rocket Center: families, tourists, people who know a lot, people who love rockets, and staff. src/places/rocket-center/visitorgate.js fetches this when somebody comes near.
// They are the passers-by of src/people/passers.js on nets of their own (src/places/rocket-center/visitornets.js), one for each area. Whoever belongs together forms a party: one leads and chooses the next exhibit, the others come along,
// children in front. Only the area one is in is awake; its people are made one after the other, chosen anew each time, and let go when nobody has been there for a while. Kinds and lines: src/places/rocket-center/visitorkinds.js.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Passer, Passers } from '../../people/passers.js';
import { contact } from './moonrocket.js';
import { inDavidson } from './davidson.js';
import { back, inside } from './museum.js';
import { states, unitAt } from './museumstate.js';
import { NETS } from './visitornets.js';
import { KINDS_, EXHIBITS, PARTIES, CHATS } from './visitorkinds.js';

const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), face = (x, z, a, b) => Math.atan2(x - a, z - b), lim = (x, a, b) => Math.max(a, Math.min(b, x)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const weighed = (L, w) => { let s = 0; const W = L.map(q => s += Math.max(0, w(q))), r = Math.random() * s; return s > 0 ? L[W.findIndex(v => v >= r)] : null; };
const TIGHT = { tight: true }, AWAY = 90, GREY = 0xb9b8b2;

// ---- the ways between the exhibits of one area. net.nodes: name: [x, z]; net.links: [from, to, [[x, z, room], …]]: the corners between, `room`: metres free on both sides of the way to there; net.stops: an exhibit with places to stand
class Net {
  constructor(net) {
    this.nodes = {}; this.routes = new Map(); for (const [n, p] of Object.entries(net.nodes)) this.nodes[n] = { n, x: p[0], z: p[1], to: [] };
    for (const [a, b, L] of net.links) { const A = this.nodes[a], B = this.nodes[b], P = [[A.x, A.z, 9], ...L], pts = P.slice(1).map(([x, z, w]) => ({ x, z, w })), rev = P.slice(0, -1).map(([x, z], i) => ({ x, z, w: P[i + 1][2] })).reverse(), d = P.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0); A.to.push({ q: B, d, pts }); B.to.push({ q: A, d, pts: rev }); }
    this.stops = net.stops.map(s => ({ ...s, slots: s.slots.map(([x, z]) => ({ x, z })), seats: (s.seats || []).map(seat) }));
  }
  way(a, b) {
    const k = a + '>' + b; if (this.routes.has(k)) return this.routes.get(k); const D = new Map([[this.nodes[a], 0]]), from = new Map(), open = [this.nodes[a]], done = new Set();
    while (open.length) { open.sort((p, q) => D.get(q) - D.get(p)); const n = open.pop(); if (done.has(n)) continue; done.add(n); if (n.n === b) break; for (const e of n.to) { const d = D.get(n) + e.d; if (d < (D.get(e.q) ?? 1e9)) { D.set(e.q, d); from.set(e.q, { n, e }); open.push(e.q); } } }
    const out = []; for (let q = this.nodes[b]; q.n !== a;) { const f = from.get(q); if (!f) { this.routes.set(k, null); return null; } out.unshift(...f.e.pts); q = f.n; } out.d = D.get(this.nodes[b]); this.routes.set(k, out); return out;
  }
}
// a place on a bench: [x, z] in front of it, where the hips go, the height of the seat over the floor is that of every chair
const seat = ([x, z, a, b]) => { const h = face(a, b, x, z); return { x, z, in: [[x, z]], hands: { arm: .55, fore: .75, in: .25, lean: -.05 }, along(c, o) { const t = Math.sin(1.5 * c) / Math.sin(1.5); o.x = x + (a - x) * t; o.z = z + (b - z) * t; o.h = h; return o; } }; };

// ---- what somebody has to say, at an exhibit
const cap = s => s[0].toUpperCase() + s.slice(1);
function voice(kind, tag) {
  const K = KINDS_[kind], E = EXHIBITS[tag], own = []; if (E && tag !== 'tickets' && tag !== 'shop') {
    const facts = { say: E.fact, ask: [['Tell me more.', E.more], ['Thank you.', 'Any time.']] };
    if (kind === 'expert' || kind === 'guide') own.push([`What should I know about ${E.is}?`, facts]); else if (kind === 'child') own.push(['What are you looking at?', { say: E.ask, ask: [['I do not know.', 'Nobody knows!'], ['Ask your family.', 'I did. They said: read the sign.']] }]);
    else if (kind === 'parent') own.push(['What did they ask you just now?', { say: `“${E.ask}”`, ask: [['What did you say?', `“${E.tell}” I was quite proud.`], ['Good question.', 'They all are. All forty.']] }]); else if (kind === 'tourist') own.push(['What are you taking a picture of?', { say: `Of ${E.is}. I had to read that twice.`, ask: [['What does the sign say?', E.fact], ['Nice.', 'I will send it to everybody.']] }]);
    else if (kind === 'trainee') own.push(['Do you know what this is?', { say: `Easy. ${cap(E.is)}!`, ask: [['Correct.', 'Yes! Point for my team.'], ['And what about it?', E.fact]] }]); else if (!K.stands) own.push([`What do you think of ${E.is}?`, { say: E.like, ask: [['What is it, exactly?', E.fact], ['I agree.', 'Right? Right!']] }]);
  }
  return { is: K.is, hi: K.hi.map(l => l.replace(/^(Hi|Hello|Hey|Good day|Hi there|Hello there)[.!] /, '')), topics: [...own, ...K.topics], story: K.story, own: own[0]?.[0] };
}

// The badge on a ribbon that two of the figures wear belongs to the campus: their triangles without it, one list for all who borrow the figure.
const plainIx = new WeakMap(), BLUE = new THREE.Color(0x1f56a8), CARD = new THREE.Color(0xf4f2ec);
function unbadge(g, src) {
  let ix = plainIx.get(src); if (ix === undefined) {
    const C = src.attributes.color, P = src.attributes.position, I = src.index, n = P.count, near = (i, c, e) => Math.abs(C.getX(i) - c.r) + Math.abs(C.getY(i) - c.g) + Math.abs(C.getZ(i) - c.b) < e, out = new Uint8Array(n); src.computeBoundingBox?.(); const b = src.boundingBox, H = b.max.y - b.min.y; let blue = 0;
    for (let i = 0; i < n; i++) if (near(i, BLUE, .03)) { out[i] = 1; blue++; } if (blue) for (let i = 0; i < n; i++) { const h = (P.getY(i) - b.min.y) / H; if (near(i, CARD, .02) && h > .6 && h < .75) out[i] = 1; }
    const L = []; if (blue) for (let t = 0; t < I.count; t += 3) if (!out[I.getX(t)] || !out[I.getX(t + 1)] || !out[I.getX(t + 2)]) L.push(I.getX(t), I.getX(t + 1), I.getX(t + 2)); plainIx.set(src, ix = blue ? new THREE.BufferAttribute(n > 65535 ? new Uint32Array(L) : new Uint16Array(L), 1) : null); if (blue) (unbadge.log ||= []).push([src.name, blue, (I.count - L.length) / 3]);
  }
  if (ix) g.setIndex(ix);
}
// Where the feet meet the floor: the soft dark spot of the rockets outside, one shape for all
const spots = () => spots.made ||= contact([[0, 0, .5, .46, 0, .34], [0, -.03, .26, .27, 0, .42]], .012);
// the rooms of the main building that belong to an area
const UNITS = { front: ['shop', 'tickets', 'tunnel', 'craze', 'mars', 'weather'], great: ['great', 'lab', 'station'], sims: ['station', 'flags'] };
// takes the place of somebody among those one bumps into, for as long as they let one through
const THROUGH = { on: false };
const AT = {};
class Visitor extends Passer {
  get kid() { return this.type === 'child'; }
  // ---- the story: at the exhibit, and on to the next together with the party
  *live() {
    yield; const P = this.party, K = KINDS_[this.type]; while (!P.ready) yield; if (K.stands) return yield* this.post(); let n = P.n, spot = P.of(this); this.arrive_(P.stop, spot);
    for (;;) {
      if (P.stop.queue && this.stop === P.stop) { yield* this.line(P, n); spot = this.spot; } else if (P.lead === this) { let left = P.stay * (P.n ? 1 : rnd(.3, 1)), late = 0; yield* this.be(spot, dt => { left -= dt; if (P.who.some(q => !q.here)) late += dt; return left < 0 && (late > 25 || P.who.every(q => q.here)) && !P.who.some(q => q.talking) && P.next(); }); } else yield* this.be(spot, () => P.n !== n);
      n = P.n; this.here = false; const lag = this.kid ? 0 : P.lead === this ? rnd(.4, 1) : rnd(.8, 1.8); for (let t = lag; t > 0;) { const dt = yield; t -= dt; this.still(this.h, dt); }
      const old = this.stop, dest = P.stop, to = P.of(this), way = this.M.net(this.area).way(old.node, dest.node); const a = this.M.net(this.area).nodes[old.node], end = to.along ? to : { x: to.x, z: to.z }; const V = ([x, z]) => ({ x, z, w: .5 }), i = old.queue ? old.slots.indexOf(spot) : 0, out = old.queue ? [...old.slots.slice(1, Math.max(1, i)).reverse().map(s => ({ ...s, w: .5 })), ...(i ? (old.round || []).map(V) : []), ...old.out.map(V)] : [], into = dest.queue ? [...dest.into.map(V), ...dest.slots.slice(dest.slots.indexOf(to) + 1).reverse().map(s => ({ ...s, w: .5 }))] : [];
      this.walking = true; yield* this.travel([...out, { x: a.x, z: a.z, w: .5 }, ...way, ...into, { x: end.x, z: end.z, w: .5 }]); this.walking = false; spot = to; this.arrive_(dest, spot);
    }
  }
  // In a line before a counter: one place further whenever the one in front is free; the first is served, and then the whole party goes.
  *line(P, n) {
    const S = this.stop, { taken } = this.M; let i = S.slots.indexOf(this.spot), served = rnd(9, 17), t = 0; this.act = { k: 'line' };
    for (;;) {
      const dt = yield; if (P.n !== n) break; const f = S.slots[i - 1]; if (f && !taken.has(f)) { if ((t += dt) < .5) { this.still(this.h, dt); continue; } t = 0; taken.add(f); taken.delete(this.spot); this.spot = f; P.places.set(this, f); i--; yield* this.walk([...i ? [] : (S.round || []).map(([x, z]) => ({ x, z, w: .5 })), { x: f.x, z: f.z, w: .5 }]); continue; }
      const c = i ? S.slots[i - 1] : { x: S.look[0], z: S.look[1] }; this.still(face(this.pos.x, this.pos.z, c.x, c.z), dt); if (i || P.lead !== this) continue; const who = this.area.who.find(p => p.party.post && p.party.post === this.area.net.staff[S.staff]); if (who) who.guest = this; served -= dt; if (served < 0 && !this.talking && P.next()) { if (who) { who.guest = null; who.say(pick(['Enjoy your visit!', 'Have fun!', 'Next, please!']), 2.6); } break; }
    }
    this.act = null;
  }
  arrive_(stop, spot) { this.stop = stop; this.here = true; this.spot = spot; if (this.talking) { this.revoice = true; return; } this.voice(); }
  voice() { this.revoice = false; const old = this.talkAs; this.talkAs = voice(this.type, this.stop?.tag); if (old?.own) this.asked?.delete(old.own); }
  // Along the way. A child is quicker than the others: too far ahead it stops and waits, or runs back to them and on again.
  *travel(pts) {
    const P = this.party, L = P.lead; let g = this.walk(pts), wait = rnd(4, 6.5), at = { x: this.pos.x, z: this.pos.z }, idle = 0, calm = 0; for (;;) {
      const dt = yield; calm -= dt; if (g.next(dt).done) return; if (dist(this.pos, at) > .6) { at = { x: this.pos.x, z: this.pos.z }; idle = 0; } else if ((idle += dt) > 5) { idle = 0; const rest = this.pts.slice(this.k + 2); if (!rest.length) return; g = this.walk(rest); continue; }      // no way on for a while: the next corner
      if (!this.kid || calm > 0 || L === this || !L.walking || dist(this.pos, L.pos) < wait) continue; wait = rnd(4, 6.5); calm = rnd(12, 18);
      const mine = this.pts.slice(), k = this.k; let j = k; while (j > 0 && dist(mine[j], L.pos) > dist(mine[j - 1], L.pos)) j--;
      if (Math.random() < .45 && j < k) { yield* this.walk(mine.slice(j, k + 1).reverse()); g = this.walk(mine.slice(j + 1)); if (Math.random() < .5) this.mutter(); continue; }
      for (let t = rnd(5, 9); t > 0 && dist(this.pos, L.pos) > 2.4 && L.walking;) { const d = yield; t -= d; this.do = 'hop'; this.still(face(this.pos.x, this.pos.z, L.pos.x, L.pos.z), d); } this.do = null; idle = 0;
    }
  }
  *walk(pts) { yield* this.along(pts, TIGHT); }
  *along(all, o) {
    const end = all.at(-1), pts = []; let q = this.pos; for (const n of all) if (n === end || dist(n, q) > .95 && dist(n, end) > .95) pts.push(q = n);      // a corner right beside one would only be circled
    this.pts = [{ x: this.pos.x, z: this.pos.z }, ...pts]; this.k = 0; yield* super.along(pts, o); }
  // At an exhibit, until `done(dt)` says so: looking, and what one’s kind does there.
  *be(s, done) {
    if (s.along) { let over = false; const g = this.sitOn(s, 1e9); while (!over) { const dt = yield; over = done(dt); g.next(dt); if (this.act?.k === 'look') this.act.k = 'sit'; } while (this.sat > 0) { const dt = yield; this.sat = Math.max(0, this.sat - dt * 1.1); s.along(this.sat, AT); this.pos.x = AT.x; this.pos.z = AT.z; this.v = 0; } this.seat_ = null; this.act = null; return; }
    const K = KINDS_[this.type], [lx, lz, lh] = this.stop.look, r = Math.hypot(lx - this.pos.x, lz - this.pos.z), up = lim(Math.atan2(lh - 1.6 * this.size, r) * .62, -.3, .55), look = face(s.x, s.z, lx, lz); this.act = { k: 'see' }; let t = rnd(.5, 3), want = look, home = 0;
    for (;;) {
      const dt = yield; if (done(dt)) break; if ((t -= dt) < 0) { const q = Math.random(); this.do = null; want = look + rnd(-.35, .35); this.tilt = up; t = rnd(3, 8);
        if (this.kid) { if (q < .35) { this.do = 'point'; want = look; t = rnd(2, 3.5); } else if (q < .55) { this.do = 'hop'; t = rnd(1, 2); } else if (q < .75) { const L = this.party.lead; want = face(this.pos.x, this.pos.z, L.pos.x, L.pos.z); this.tilt = .22; t = rnd(1.5, 3); } }
        else if (K.snaps && q < .5) { this.do = 'snap'; want = look; t = rnd(4, 7); } else if (K.reads && q < .5) { this.tilt = -.28; want = look; t = rnd(6, 12); } else if (K.staff && q < .3) { this.do = 'point'; t = rnd(2.5, 4); } else if (q > .9) { this.act.k = 'phone'; this.tilt = 0; t = rnd(4, 8); } if (this.act.k === 'phone' && q <= .9) this.act.k = 'see'; }
      const o = this.mate; if (o && this.act.k === 'phone') this.act.k = 'see'; this.still(o ? look + lim(turn(look, face(this.pos.x, this.pos.z, o.pos.x, o.pos.z)), -.9, .9) : want, dt);
    }
    this.do = null; this.tilt = 0; this.act = this.mate = null;
  }
  // Behind a counter: whoever comes is looked at, and greeted by one of them: once on coming near, and again only after having been away.
  *post() { const s = this.spot; this.here = true; let idle = rnd(0, 9); this.voice(); for (;;) { const dt = yield, P = this.M.player?.pos, near = P && dist(P, this.pos) < 4.5; idle += dt; const o = this.guest; if (near) this.peek = .4; this.greet(P, dt); this.still(near ? face(this.pos.x, this.pos.z, P.x, P.z) : o ? face(this.pos.x, this.pos.z, o.pos.x, o.pos.z) : s.h + .35 * Math.sin(idle * .2), dt); } }
  greet(P, dt) {
    const K = KINDS_[this.type]; if (!K.greet || !P) return; const G = (this.area.greeted ||= {}), g = (G[this.type] ||= { t: 0, away: true, n: 0 }), d = Math.abs(P.y - this.pos.y) < 1.5 ? dist(P, this.pos) : 99; if (d > 14) g.away = true;
    if (!g.away || d > 7.5 || this.talking || !this.M.shown(this) || (this.area.who.some(p => p.type === this.type && p !== this && dist(P, p.pos) < d))) return; g.away = false; this.peek = 2; this.say(pick(g.n++ ? K.again : K.greet), 4);
  }
  mutter() { const E = EXHIBITS[this.stop?.tag], K = KINDS_[this.type]; this.say(E && !K.staff && !this.kid && this.type !== 'parent' && Math.random() < .35 ? E.like : pick(K.say), 3.4); }
  // Somebody comes close: now and then a word, tourists ask for the way.
  stranger(rel) { if (this.rest > 0 || Math.abs(rel) > 1.4 || this.mate) return; this.rest = rnd(35, 80); const K = KINDS_[this.type], r = Math.random(); this.peek = rnd(.8, 1.8); if (r < .4) { const L = K.near && r < .28 ? K.near : r < .15 ? ['Hi!', 'Hello.', 'Hi there.'] : K.say; this.say(pick(L), 2.8); } }
  show(on) { super.show(on); if (!on) this.g.visible = false; }
  tick(dt, player, time) {
    if (this.gone) return;      // the body is taken out of the physics: asking for it would stop the physics for good
    { const { folk } = this.M.physics, h = this.body.collider(0).handle, P = player.pos; if (this.pass > 0) { if ((this.pass -= dt) <= 0) folk.set(h, this); } else if (Math.abs(P.y - this.pos.y) < 1.5 && dist(P, this.pos) < .66) { if ((this.near_ = (this.near_ || 0) + dt) > .6) { this.near_ = 0; this.pass = 2.5; folk.set(h, THROUGH); } } else this.near_ = 0; }      // pressed against: after a moment they let one through, so that nobody is shut in
    if (this.revoice && !this.talking) this.voice(); if (this.kid) this.phase += this.v * dt * 1.5; const seen = this.M.shown(this); super.tick(dt, player, time); if (this.indoors) this.mesh.castShadow = false; if (!seen) { this.g.visible = false; if (this.bubble) this.bubble.visible = false; return; }
    if (this.spot_) this.spot_.visible = this.sat < .3 && this.M.eye.distanceTo(this.pos) < 35;
    if (this.bubble) this.bubble.position.y = 1.95 * this.size + (this.kid ? .08 : 0) - this.sat * .42;
  }
  pose(time) {
    const k = this.k_ ||= { point: 0, snap: 0, hop: 0, tilt: 0 }; const go = (n, on) => { k[n] = lim(k[n] + (on ? .07 : -.07), 0, 1); }, free = !this.talking && this.v < .4 && !this.sat; for (const n of ['point', 'snap', 'hop']) go(n, free && this.do === n); k.tilt += ((free && !this.mate && this.act?.k === 'see' ? this.tilt || 0 : 0) - k.tilt) * .06;
    const x = this.lookX; this.lookX = x + k.tilt; super.pose(time); this.lookX = x; if (this.sat > 0) return; const R = this.rig;
    if (k.hop) R.root.position.y += Math.abs(Math.sin(time * 7 + this.seed)) * .11 * k.hop; if (k.point) { R.pose('armR', (1.5 + k.tilt) * k.point, -.08); R.pose('foreR', .12); }
    if (k.snap) { R.pose('armR', (1.12 + k.tilt) * k.snap, .02); R.pose('foreR', .72 * k.snap + .1, -.3 * k.snap); R.pose('armL', (1 + k.tilt) * k.snap, .02); R.pose('foreL', .75 * k.snap + .1, .35 * k.snap); this.phone.visible = k.snap > .4; if (this.phone.visible) { this.grip(time + this.seed); this.phone.rotation.set(k.tilt * .8, 0, Math.PI / 2); this.phone.position.y += .06; } }
  }
}

class Party {
  constructor(M, area, spec) { Object.assign(this, { M, area, spec, who: [], n: 0, ready: false, last: [], places: new Map() }); }
  get lead() { return this.who[0]; }
  of(p) { return this.places.get(p); }
  // A free exhibit with room for all; the nearer ones and those the leader likes first.
  choose(first) {
    const { M } = this, net = M.net(this.area), size = this.spec.with.length, K = KINDS_[this.spec.with[0]], kid = this.spec.with.includes('child') ? KINDS_.child.likes : {}, free = s => s.queue ? this.queued ? 0 : s.slots.length - 1 - s.slots.findLastIndex(q => M.taken.has(q)) : s.slots.filter(q => !M.taken.has(q)).length, L = net.stops.filter(s => s !== this.stop && !this.last.includes(s) && free(s) >= size && (first || net.way(this.stop.node, s.node)));
    return weighed(L, s => (1 + (K.likes[s.tag] || 0) + (kid[s.tag] || 0)) * (s.weight || 1) * (first ? this.near(s) : (.35 + 1 / (1 + (Math.hypot(s.slots[0].x - M.player.pos.x, s.slots[0].z - M.player.pos.z) / 40) ** 2)) / (1 + (net.way(this.stop.node, s.node).d / 22) ** 1.5)));
  }
  // when an area fills, most of its people are in sight of whoever comes, but nobody right before their eyes
  near(s) {
    const { M } = this, P = M.player.pos, x = s.slots[0].x - P.x, z = s.slots[0].z - P.z, d = Math.hypot(x, z), v = 1 / (1 + (d / 30) ** 2); if (!this.area.settled) return d < 7 ? .05 : v;
    return d < 18 ? 0 : v * ((x * M.dir.x + z * M.dir.z) / d < .3 ? 6 : .3);      // later ones come from where one does not look
  }
  next() { const s = this.choose(false); if (!s) { this.stay = 6; return false; } this.last = [this.stop, ...this.last].slice(0, 3); this.settle(s); this.n++; return true; }
  settle(s) {
    const { M } = this, K = KINDS_[this.spec.with[0]]; for (const q of this.places.values()) M.taken.delete(q); this.stop = s; this.stay = rnd(...K.stay) * (this.spec.with.includes('child') ? .8 : 1); this.places.clear(); const free = s.slots.filter(q => !M.taken.has(q)), a = pick(free); if (s.queue) { this.queued = true; free.splice(0, 1e3, ...s.slots.slice(s.slots.findLastIndex(q => M.taken.has(q)) + 1)); } else free.sort((p, q) => dist(p, a) - dist(q, a)); const seats = s.seats.filter(q => !M.taken.has(q));
    this.spec.with.forEach((t, i) => { const sits = seats.length && Math.random() < (KINDS_[t].sits || 0), q = sits ? seats.shift() : free.shift(); M.taken.add(q); this.slot(i, q); });
  }
  slot(i, q) { this.later ||= []; this.later[i] = q; if (this.who[i]) this.places.set(this.who[i], q); }
}

// Only the areas that have been walked through and checked; the ticket side and the park follow
const OPEN = ['hall', 'front', 'park', 'sims'];
export class Visitors {
  constructor({ people, scene, physics, player, touch, rocketHall, grounds }) {
    Object.assign(this, { people, scene, physics, player, touch, rocketHall, grounds, terrain: people.terrain, traffic: people.traffic, taken: new Set(), eye: new THREE.Vector3(), dir: new THREE.Vector3(), now: [], on_: [], count: 0, warm: false, made: [], freed: 0, n: 0 });
    this.areas = Object.entries(NETS).filter(([n]) => OPEN.includes(n)).map(([name, net]) => ({ name, net, awake: false, away: 0, parties: [], who: [], plan: null }));
  }
  get on() { return this.on_; }
  net(area) { return area.graph ||= new Net(area.net); }
  chat() { return []; }
  setCount(n) { this.count = n; for (const a of this.areas) { const N = this.wanted(a), have = a.who.length + (a.plan?.reduce((s, q) => s + q.spec.with.length, 0) || 0); if (!n) this.letgo(a); else if (N < have) { while (a.plan?.length) a.plan.pop(); while (a.who.length > N && a.parties.length > 1) this.leave(a, a.parties.at(-1)); } else if (a.plan && N > have) this.invite(a, N - have); } this.list(); }
  wanted(a) { return this.count ? Math.min(this.touch ? 5 : a?.name === 'sims' ? 8 : 14, Math.ceil(this.count * (this.touch ? .6 : .5))) : 0; }
  // Who comes this time.
  invite(a, room) {
    a.plan ||= []; const K = a.name, two = this.touch ? .5 : 1; for (const s of a.who.length || a.plan.length ? [] : a.net.staff || []) if (room > 0) { a.plan.push({ spec: { with: [s.kind] }, post: s.at ? s : null }); room--; }
    while (room > 0) { const spec = weighed(PARTIES.filter(p => p.with.length <= room), p => (p[K] || 0) * (p.with.length > 2 ? two : 1) * (a.plan.some(q => q.spec === p) || a.parties.some(q => q.spec === p) ? .12 : 1)); if (!spec) break; a.plan.push({ spec }); room -= spec.with.length; }
  }
  // The areas are long: whoever walks on finds people there too. The party furthest away goes, and another comes nearer by.
  follow(a, P) {
    const less = this.wanted(a) - a.who.length; if (less > 0) { this.invite(a, less); return; }
    if (a.who.filter(p => dist(p.pos, P) < 55).length >= Math.min(5, a.who.length * .5)) return; let best = null, m = 85; for (const q of a.parties) if (!q.post && q.ready) { const d = Math.min(...q.who.map(p => dist(p.pos, P))); if (d > m) { m = d; best = q; } }
    if (best) { const n = best.who.length; this.leave(a, best); this.invite(a, n); this.list(); }
  }
  // One person: a figure of the campus in clothes of their kind, smaller for a child. Never more than one in a picture.
  make(a) {
    const t0 = performance.now(), q = a.plan[0]; let P = q.party; if (!P) { P = q.party = new Party(this, a, q.spec); P.post = q.post; if (!q.post) { const s = P.choose(true); if (!s) { a.plan.shift(); return; } P.stop = s; P.settle(s); } a.parties.push(P); }
    const i = P.who.length, type = q.spec.with[i], K = KINDS_[type]; if (!K.figures.some(f => this.people.models[f])) { for (const f of K.figures) this.people.fetch(f); return; }      // their models are still on the way
    const used = new Set(a.who.map(p => p.figure)), H = K.figures.filter(f => this.people.models[f]), F = H.filter(f => !used.has(f)), kind = pick(F.length ? F : H), size = type === 'child' ? rnd(.68, .8) : K.size ? K.size * rnd(.97, 1.03) : rnd(.96, 1.04), root = this.dress(kind, K); root.scale.multiplyScalar(size);
    const p = new Visitor(this, root, { type, kind, figure: kind, area: a, party: P, size, indoors: a.name !== 'park', talkAs: voice(type, P.stop?.tag), stop: P.stop }); if (type === 'child') { const h = p.rig.bones.head; h?.o.scale.setScalar(1.3); p.gait = rnd(...K.pace); } else p.gait = rnd(...K.pace);
    unbadge(p.mesh.geometry, this.source(kind)); { const o = spots(), q = p.spot_ = new THREE.Mesh(o.geometry, o.material); q.renderOrder = 1; q.scale.setScalar(size); q.name = 'nocollide'; p.g.add(q); }
    { const own = p.mesh.geometry; p.twins = new Set(); p.mesh.onBeforeRender = (a, b, c, g) => { if (g !== own) p.twins.add(g); }; }      // the lighter copies of src/render/plainer.js, to let them go too
    { const c = p.body.collider(0); c.setHalfHeight(.55 * size - (1 - size) * .27); c.setRadius(size < .9 ? .22 : .27); c.setTranslationWrtParent({ x: 0, y: .85 * size, z: 0 }); }
    P.who.push(p); a.who.push(p); const s = P.post ? { x: P.post.at[0], z: P.post.at[1], h: P.post.at[2] } : P.later[i]; P.places.set(p, s); p.spot = s; this.cur = p; p.pos.y = P.post?.y ?? P.stop.y ?? 9.3; const x = s.x, z = s.z; p.pos.set(x, p.pos.y, z); p.pos.y = this.ground(x, z); p.h = P.post ? s.h : face(x, z, P.stop.look[0], P.stop.look[1]); p.fresh = true; p.lane = i ? (i % 2 ? .42 : -.42) : 0; p.hide(false); p.show(a.awake);
    if (P.who.length === q.spec.with.length) { P.ready = true; a.plan.shift(); } this.made.push(+(performance.now() - t0).toFixed(1)); this.list();
  }
  source(kind) { let g; this.people.models[kind].traverse(m => { if (m.isSkinnedMesh) g ||= m.geometry; }); return g; }
  dress(kind, K) {
    const { people } = this, no = this.n_ = (this.n_ ?? Math.floor(Math.random() * 40)) + 1; const own = K.top || TOP, top = own[no * (K.top ? 1 : 5) % own.length], weave = K.top ? 1 : pick(WEAVE[kind] || [1]);
    return people.extra(no, kind, { ...LOOK(), top, ...(K.leg && { leg: pick(K.leg) }), ...(K.hair && { hair: GREY }) }, weave, new THREE.Color(top).getHSL({}).l > .45 ? pick([0x22304d, 0x6b2430, 0x2d2d30]) : 0xf1ede2).root;
  }
  // Away for good: the figure, its clothes, bones and body in the world. What it shares with others, points and bones’ weights, stays on the chip.
  leave(a, P) {
    for (const p of P.who) { if (this.people.talk?.p === p) this.people.stop('Bye!'); for (const s of [p.spot, P.places.get(p)]) if (s) this.taken.delete(s); this.scene.remove(p.g); if (p.bubble) { p.bubble.material.map.dispose(); p.bubble.material.dispose(); } this.physics.folk.delete(p.body.collider(0).handle); this.physics.world.removeRigidBody(p.body); p.gone = true; p.on = false; p.hidden = true;
      const m = p.mesh; m.skeleton.dispose(); /* the empty lists: or they would be read back from the chip first, see src/render/spare.js */ for (const k of ['color', 'aPat']) m.geometry.attributes[k].array = new Float32Array(0);
      for (const g of [m.geometry, ...p.twins]) { for (const k of Object.keys(g.attributes)) if (g !== m.geometry || k !== 'color' && k !== 'aPat') g.deleteAttribute(k); if (g === m.geometry) g.setIndex(null); g.morphAttributes = {}; g.dispose(); } const i = a.who.indexOf(p); if (i >= 0) a.who.splice(i, 1); this.freed++; }
    for (const q of P.places.values()) this.taken.delete(q); a.parties.splice(a.parties.indexOf(P), 1);
  }
  letgo(a) { a.plan = null; a.settled = false; a.look = 9; while (a.parties.length) this.leave(a, a.parties.at(-1)); }
  list() { this.on_ = this.areas.flatMap(a => a.awake ? a.who : []); if (this.people.list) this.people.all = [...this.people.list, ...this.people.passing?.on || []]; }

  // ---- which areas are awake
  wants(a, P) {
    if (!this.count) return false; const [hall, front] = this.rocketHall.rooms, e = this.eye;
    if (a.name === 'hall') return hall.state === 2 && (inDavidson(P) || !inside(P) && hall.hall.all.visible && hall.gap(e) < 40);
if (UNITS[a.name]) return front.state === 2 && (inside(P) || !inDavidson(P) && front.hall.all.visible && front.gap(e) < 40) && UNITS[a.name].some(u => this.drawn()[u] === 3);
    if (inside(P)) return false; return this.grounds.ready && (!inDavidson(P) || P.y < 7.8) && Math.hypot(P.x + 960, P.z - 1395) < 260;
  }
  // Is this one drawn? In the main building only with the rooms that are.
drawn() { if (this.n_at !== this.n) { this.n_at = this.n; const [a, b] = back(this.eye.x, this.eye.z); this.units = states(a, b, !!this.touch); } return this.units; }
  shown(p) { if (p.area.name === 'hall') return this.rocketHall.rooms[0].hall?.all.visible; if (!UNITS[p.area.name]) return true; if (!this.rocketHall.rooms[1].hall?.all.visible) return false; const u = unitAt(...back(p.pos.x, p.pos.z)); return !u || this.drawn()[u] === 3 && !!this.rocketHall.rooms[1].hall.units[u]?.up; }
  // The floor under somebody: the first solid thing below the chest, for floors lie over each other here. What is higher than a step is no floor but something they brush against (a ray that starts within a case meets it at once, and they would climb it bit by bit); whoever hangs in the air comes down.
  ground(x, z) {
    const p = this.cur, r = this.ray ||= new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); r.origin.x = x; r.origin.y = p.pos.y + .9; r.origin.z = z; const h = this.physics.world.castRay(r, 40, true, RAPIER.QueryFilterFlags.ONLY_FIXED | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS); return h && h.timeOfImpact > .35 ? r.origin.y - h.timeOfImpact + .01 : p.pos.y;
  }
  // As among the passers-by, but no further aside than the way is wide, and those of one party walk side by side.
  avoid(p, ux, uz, dt) {
    const A = Passers.prototype.avoid.call(this, p, ux, uz, dt), L = p.pts; let k = p.k; while (k < L.length - 1) { const x = L[k + 1].x - L[k].x, z = L[k + 1].z - L[k].z, l = Math.hypot(x, z); if (l > .06 && (x * ux + z * uz) / l > .9999) { p.k = k; break; } k++; }
    const w = Math.max(0, (L[Math.min(p.k + 1, L.length - 1)].w ?? .5) - .38); A.side = lim(A.side + lim(p.lane || 0, -w, w), -w, w); return A;
  }
  // ---- two who stand together talk
  chats(dt) {
    for (const a of this.areas) if (a.awake) for (const s of this.net(a).stops) {
      const T = s.talk; if (T) { if (T.who.some(p => !p.here || p.stop !== s || p.talking || !p.on)) { for (const p of T.who) p.mate = null; s.talk = null; s.quiet = rnd(4, 9); continue; } if ((T.t -= dt) > 0) continue; const l = T.L[T.i], p = T.who[T.i % 2], o = T.who[1 - T.i % 2]; if (!l) { p.mate = o.mate = null; s.talk = null; s.quiet = rnd(8, 22); continue; } const E = EXHIBITS[s.tag], line = l.replace(/\{(\w+)\}/g, (_, k) => E[k]), t = 1.9 + line.length * .052; o.talk = Math.min(o.talk, .2); p.say(line, t); T.t = t + .4; T.i++; continue; }
      if ((s.quiet = (s.quiet ?? rnd(1, 6)) - dt) > 0) continue; s.quiet = rnd(3, 7); const W = a.who.filter(p => p.here && p.stop === s && !p.talking && !KINDS_[p.type].stands); if (!W.length) continue; const pairs = [], is = (k, p) => k === p.type || k === '*' && !['child', 'guide', 'expert'].includes(p.type);
      for (const p of W) for (const o of W) if (p !== o && dist(p.pos, o.pos) < 4.5) for (const c of CHATS) if (is(c.of[0], p) && is(c.of[1], o) && c !== s.last && (EXHIBITS[s.tag] || !c.L.some(l => l.includes('{')))) pairs.push([p, o, c]);
      if (pairs.length) { const [p, o, c] = pick(pairs); s.last = c; s.talk = { who: [p, o], L: c.L, i: 0, t: rnd(.4, 1.5) }; p.mate = o; o.mate = p; } else if (Math.random() < .35) pick(W).mutter();
    }
  }
  update(dt, player, camera, time) {
    this.n++; this.player = player; this.eye.copy(camera.position); camera.getWorldDirection(this.dir); const P = player.pos;
    for (const a of this.areas) {
      const on = this.wants(a, P); if (on !== a.awake) { a.awake = on; a.away = 0; a.look = 9; for (const p of a.who) p.show(on); if (on && !a.plan) this.invite(a, this.wanted(a) - a.who.length); this.list(); } if (!on) { if ((a.plan || a.who.length) && (a.away += dt) > AWAY) { this.letgo(a); this.list(); } continue; }
      if (!a.plan?.length && (a.look = (a.look ?? 9) - dt) < 0) { a.look = 7; a.settled = true; this.follow(a, P); }
      if (a.plan?.length && this.n % 3 === 0 && !this.built) { this.built = true; this.make(a); }
    } this.built = false;
    this.on_.forEach((p, i) => { p.owed = (p.owed || 0) + dt; if ((!this.shown(p) || this.eye.distanceTo(p.pos) > 120) && (this.n + i) % 5 || p.away && p.owed + dt < .052) return; this.cur = p; p.tick(Math.min(p.owed, .25), player, time); p.owed = 0; }); this.chats(dt);
  }
}
const SKIN = [0xe2ad88, 0xd9a27c, 0xc98f68, 0xb07a57, 0x94603f, 0x6d452e, 0x4f3324], TOP = [0x3f6f9f, 0x7a3b45, 0x4f7a5c, 0xc58b3f, 0x5b5f8f, 0x9aa7b0, 0x2f4a5f, 0xb5604a, 0x6f8f8f, 0x8a6f9f], WEAVE = { m_shirt: [2, 5, 1], f_shirt: [4, 5, 1], m_sweater: [3, 1, 1], m_tee: [3, 1], f_tee: [3, 1], f_dress: [4, 1, 3], m_polo: [3, 1, 1], f_polo: [3, 1, 1] }, HAIR = [0x15110f, 0x2c1d14, 0x4a3222, 0x7a5532, 0xb08a52, 0x6e2f1c], LEG = [0x2b3d57, 0x1e2633, 0x4a5f7d, 0x8b7a5e, 0x23252a, 0x6c7075], SHOE = [0xf2f0ea, 0x1b1c1f, 0x8e9298, 0x2f4f7d];
const LOOK = () => { const skin = pick(SKIN); return { leg: pick(LEG), skin, hair: pick(skin < 0x950000 ? HAIR.slice(0, 2) : HAIR), shoe: pick(SHOE) }; };
export { Visitor, Party, Net };      // for a quick check of the ways without a browser
