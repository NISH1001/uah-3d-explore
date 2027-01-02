import { asOkt } from '../ui/findplace.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { WELLS } from '../places/campus/upper.js';
import { fitPlan, roomY } from '../places/campus/fitroute.js';
import { cafePlan } from '../places/campus/cafe.js';
import { hallPlan } from '../places/rocket-center/rockethall.js';
import { LEVELS, storey, above } from '../places/campus/storey.js';
import { Ways, drain } from '../people/ways.js';
import { touch } from './lite.js';
// Going somewhere by name: land there at once, or be walked there along the paths, over the crossing, through the doors, down the hallways, and up the stairs or the elevator to the second floor.
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), STEER = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
// On the steps or the ramp of Technology Hall, which lie above the land the ways are looked for on: the spot at the foot of them.
const FOOT = [-204.9, 488.5], RAMP = [-198.2, 493.6], step = ([x, z]) => x < -211.7 || x > -199 ? null : z > 492.3 && z < 494.9 ? RAMP : x < -205.9 && z > 485.3 && z < 491.8 ? FOOT : null;
export class Guide {
  constructor(player, people, indoors, traffic, places, landing) {
    Object.assign(this, { player, people, I: indoors, traffic, note: '', left: 0 }); this.ways = new Ways(this, touch);
    this.places = places.map(([name, x, z, tx, tz]) => ({ name, x, z, tx, tz, landing }));
    const I = indoors, K = I.D.k; [this.rooms, this.offices] = this.list(I.signs, 0); [this.rooms2, this.offices2] = this.list(I.signs2, 1); [this.rooms3, this.offices3] = this.list(I.signs3, 2); [this.rooms4, this.offices4] = this.list(I.signs4, 3);
    this.stairs = [WELLS.map(w => w.path), ...above].map(L => L.map(path => { const p = path.map(([x, y, h]) => { const [X, Z] = I.world(x, y); return { x: X, z: Z, h, tight: true }; }); return p; }));
  }
  // What the signs on a floor lead to: rooms to walk into, and doors to walk up to.
  list(signs, f) {
    const I = this.I, K = I.D.k, at = [I.at, I.at2, I.at3, I.at4][f], seen = new Set(), been = new Set(), all = [];
    for (const s of signs) {
      const [x, y] = s.key.split(',').map(Number), [a, b] = s.n, [no, what] = s.text, word = [no, what].filter(Boolean).join(' '), place = f ? no ? `, floor ${f + 1}` : `, floor ${f + 1}, ${x < 38 ? 'west' : y < 616 ? 'back' : 'front'} wing` : '', label = word + place; if (!word || seen.has(label) && no || what === 'Do not enter' || what === 'Exit') continue;
      let p = null, enter = false; for (const m of [1.6, 1.3, 2, 1]) { const u = x - a * m / K, v = y - b * m / K; if (at(u, v) && I.free(u, v, f)) { p = [u, v]; enter = true; break; } } p ||= I.spot(x + a * .9 / K, y + b * .9 / K, f); if (!p || seen.has(label) && !enter) continue; const home = enter && at(...p); if (home && been.has(home)) continue; if (home) been.add(home); let name = label; for (let n = 2; seen.has(name); n++) name = `${word} ${n}${place}`;
      const [X, Z] = I.world(...p), q = I.world(p[0] - a * 10, p[1] - b * 10); seen.add(name); all.push({ name, no, enter, x: X, z: Z, tx: q[0], tz: q[1], f, indoor: true });
    }
    all.sort((p, q) => p.name.localeCompare(q.name, 'en', { numeric: true })); return [all.filter(r => r.enter), all.filter(r => !r.enter)];
  }
  get on() { return !!this.to; }
  say(t, s = 3) { this.note = t; this.left = s; }
  jump(t) {
    if (this.grounds?.wait(t.x, t.z, () => this.jump(t))) return true; this.stop(); const P = this.player; let { x, z } = t; if (!t.indoor) { const b = t.landing(x, z); if (!b) return false; [x, z] = b; }
    P.place(x, z, Math.atan2(x - t.tx, z - t.tz)); const r = t.indoor && this.I.room(x, z, t.f ? LEVELS[t.f] + this.I.D.base + .5 : undefined); if (r) { const L = LEVELS[t.f || 0], y = t.f && Math.abs(r[4] - L) > 1 ? L : r[4];   // in a stairwell the room is the one at its foot
      P.cur.y = y + this.I.D.base + .05; P.prev.copy(P.cur); P.pos.copy(P.cur); } this.say(t.name); return true;
  }
  walk(t) { this.stop(); this.player.setMode('walk'); this.goal = t; const b = t.indoor ? [t.x, t.z] : t.landing(t.x, t.z); if (b) this.end = b; this.path = b && this.plan(); if (!this.path) { this.goal = null; this.say(`No way to walk to ${t.name} from here`); return false; } this.to = t; this.tries = 0; this.fresh(); return true; }
  fresh() { this.i = 0; this.still = 0; this.mark = [this.player.cur.x, this.player.cur.z]; this.cross = false; }
  stop(text) { if (this.to && text) this.say(text); this.to = null; this.path = null; this.player.auto = null; }
  // What is known of the ground so far. Forgotten when a car parks or a building is put up; a new one here tells a search under way to begin again.
  world() { const s = this.grounds?.state; if (s !== this.built) { this.built = s; this.cells = null; } return this.cells ||= new Map(); }
  // The searches come in pieces (src/people/ways.js), and nothing of one is kept in here: another may run in between. These do it all at once.
  round(a, b, max) { return drain(this.round_(a, b, max)); }
  outdoors(a, b) { return drain(this.outdoors_(a, b)); }
  plan(...a) { this.world(); return drain(this.plan_(...a)); }
  // Room for a person to stand here: nothing solid at chest height, and no water.
  clear(i, j) {
    const k = i * 1e5 + j, C = this.cells ||= new Map(); let v = C.get(k); if (v === undefined) { const x = i * .8, z = j * .8, T = this.player.terrain; this.ball ||= new RAPIER.Ball(.42); const l = this.player.physics.lakeAt(x, z); v = !(l && T.floorAt(x, z) < l.level + .3) /* a bridge over it is no water */ && !T.block?.(x, z) && !this.player.physics.world.intersectionWithShape({ x, y: T.floorAt(x, z) + .95, z }, { x: 0, y: 0, z: 0, w: 1 }, this.ball, RAPIER.QueryFilterFlags.ONLY_FIXED | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS); C.set(k, v); } return v;
  }
  // Round whatever stands in the way, over ground without a mapped path. Looks at real walls, cars and trees; good for a hundred metres or so.
  *round_(a, b, max = 45000) {
    const G = .8, s = [Math.round(a.x / G), Math.round(a.z / G)], e = [Math.round(b.x / G), Math.round(b.z / G)], id = (i, j) => i * 1e5 + j, g = new Map([[id(...s), 0]]), from = new Map(), done = new Set(), heap = [[0, ...s]], T = this.player.terrain; let n = 0, hit = null;
    const push = v => { let k = heap.push(v) - 1; while (k) { const u = (k - 1) >> 1; if (heap[u][0] <= heap[k][0]) break; [heap[u], heap[k]] = [heap[k], heap[u]]; k = u; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[k][0] <= heap[c][0]) break; [heap[k], heap[c]] = [heap[c], heap[k]]; k = c; } } return t; };
    while (heap.length && n++ < max) { if (!(n % 6)) yield; const [, i, j] = pop(), k = id(i, j); if (done.has(k)) continue; done.add(k); if (Math.hypot(i - e[0], j - e[1]) < 1.5) { hit = [i, j]; break; } const y = T.floorAt(i * G, j * G);
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { if (!u && !v) continue; const I = i + u, J = j + v, q = id(I, J); if (done.has(q) || !this.clear(I, J) || (u && v && (!this.clear(I, j) || !this.clear(i, J)))) continue; const up = Math.abs(T.floorAt(I * G, J * G) - y), L = Math.hypot(u, v); if (up > L * G * .7) continue; const c = g.get(k) + L + up * 3; if (c < (g.get(q) ?? 1e9)) { g.set(q, c); from.set(q, [i, j]); push([c + Math.hypot(I - e[0], J - e[1]) * 1.05, I, J]); } } }
    if (!hit) return null; const out = []; let c = hit; while (c) { out.unshift({ x: c[0] * G, z: c[1] * G, tight: true }); c = from.get(id(...c)); } const lean = out.filter((p, i) => { const q = out[i - 1], r = out[i + 1]; return !i || !r || Math.abs((p.x - q.x) * (r.z - p.z) - (p.z - q.z) * (r.x - p.x)) > 1e-6; }); lean.shift(); return [...lean, b];
  }
  // Over open ground: straight if nothing is in the way, otherwise along the campus paths.
  *outdoors_(a, b) {
    const A = step(a), B = step(b); if (!A && !B) return yield* this.across(a, b); if (A && B && A === B) return [{ x: b[0], z: b[1] }]; const w = yield* this.across(A || a, B || b); return w && [...(A ? [{ x: A[0], z: A[1], tight: true }] : []), ...w, ...(B ? [{ x: b[0], z: b[1], tight: true }] : [])];
  }
  *across(a, b) {
    const C = this.people, A = { x: a[0], z: a[1] }, B = { x: b[0], z: b[1] }; if (Math.hypot(A.x - B.x, A.z - B.z) < 45 && (yield* this.open_(A, B))) return [B]; yield; const p = yield* C.join_(A.x, A.z), q = yield* C.join_(B.x, B.z); yield; const D = Math.hypot(A.x - B.x, A.z - B.z); if (this.side(A) !== this.side(B) && (!p || !q || D < 25 || !this.linked(p.n, q.n))) return yield* this.over(A, B); if (!p || !q || D < 25) return yield* this.round_(A, B); if (D < p.d + q.d) { const r = yield* this.round_(A, B); if (r) return r; }      // the paths are further away than the place itself
    const w = yield* C.way_(p.n, q.n); yield; if (!w.length || Math.hypot(w.at(-1).x - q.n.x, w.at(-1).z - q.n.z) > .1) return yield* this.gap(A, B, p, q);
    while (w.length > 1 && !w[1].cross && (yield* this.open_(p, w[1]))) { w.shift(); yield; } while (w.length > 1 && !w.at(-1).cross && (yield* this.open_(w.at(-2), q))) { w.pop(); yield; } const P = { x: p.x, z: p.z }, Q = { x: q.x, z: q.z }; return [...(yield* this.round_(A, P)) || [P], ...w, Q, ...(yield* this.round_(Q, B)) || [B]];
  }
  // A straight line with nothing in the way: no road, and nothing solid such as a hedge.
  open(a, b) { return drain(this.open_(a, b)); }
  *open_(a, b) { if (!(yield* this.people.safe_(a, b))) return false; const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .5); for (let i = 1; i < n; i++) { if (!(i % 40)) yield; if (!this.clear(Math.round((a.x + (b.x - a.x) * i / n) / .8), Math.round((a.z + (b.z - a.z) * i / n) / .8))) return false; } return true; }
  // Which side of Sparkman Drive, and whether the mapped paths alone lead from one corner to another.
  side(p) { let s = 0; for (const l of this.traffic.lanes) { let b = l.pts[0]; for (const q of l.pts) if (Math.abs(q[1] - p.z) < Math.abs(b[1] - p.z)) b = q; s += b[0]; } return p.x > s / this.traffic.lanes.length; }
  linked(a, b) { const s = new Set([a]); for (const m of s) for (const o of m.to) s.add(o); return s.has(b); }
  // To the other side of it without a mapped path all the way: always over the crossing with the signal.
  *over(A, B) {
    const far = n => Math.hypot(n.x - A.x, n.z - A.z) + Math.hypot(n.cross.x - B.x, n.cross.z - B.z), u = this.people.edges.filter(e => e.a.cross === e.b && this.side(e.a) === this.side(A) && this.side(e.b) !== this.side(A)).map(e => e.a).sort((m, n) => far(m) - far(n))[0], v = u.cross, a = yield* this.across([A.x, A.z], [u.x, u.z]), b = a && (yield* this.across([v.x, v.z], [B.x, B.z]));
    return b ? [...a, { x: v.x, z: v.z, path: true, cross: v.sig }, ...b] : null;
  }
  // The mapped paths do not join up: follow the ones on this side as near as they get, then cross the rest on open ground.
  *gap(A, B, p, q) {
    const C = this.people, reach = n => { const s = new Set([n]); for (const m of s) for (const o of m.to) s.add(o); return s; }, best = (s, t) => { let b = null, d = 1e9; for (const n of s) { const e = Math.hypot(n.x - t.x, n.z - t.z); if (e < d) { d = e; b = n; } } return b; };
    const n = best(reach(p.n), B), r = n && (yield* this.round_(n, B, 90000)), a = r && (yield* this.round_(A, p)); if (r) return [...(a || [{ x: p.x, z: p.z }]), ...yield* C.way_(p.n, n), ...r]; const m = best(reach(q.n), A), u = m && (yield* this.round_(A, m, 90000)); return u ? [...u, ...yield* C.way_(m, q.n), ...((yield* this.round_(q, B)) || [B])] : null;
  }
  // Indoors: turn for the next point only once the straight way there is free, or door frames get in the way.
  clearTo(p, n) { const I = this.I; if (n.h !== undefined || n.lift || !I.room(p.x, p.z, p.y) || !I.room(n.x, n.z, p.y)) return true; return I.open_(I.toPlan(p.x, p.z), I.toPlan(n.x, n.z), storey(p.y - I.D.base)); }
  length(from, pts) { let [x, z] = from, L = 0; for (const p of pts) { L += Math.hypot(p.x - x, p.z - z); x = p.x; z = p.z; } return L; }
  // Inside, from one spot to another, floors 0 to 3. Between them there is a choice of stairs and elevators; the quickest wins, and an elevator costs some waiting.
  *inner(a, f, b, g, climb) {
    const I = this.I, wrap = l => l && l.map(([x, z]) => ({ x, z, tight: true })), way = (p, q, k) => wrap(I.way(p, q, k)); if (f === g) return way(a, b, f); let best = null, m = 1e9;
    const take = function* (first, mid, last, cost) { if (Math.hypot(first[0] - a[0], first[1] - a[1]) + cost > m) return; yield; const p = way(a, first, f); yield; const q = p && way(last, b, g); if (!q) return; const r = [...p, ...mid, ...q], L = length(a, r) + cost; if (L < m) { m = L; best = r; } }, length = this.length;
    for (let w = 0; w < WELLS.length; w++) { const s = this.stairs.slice(Math.min(f, g), Math.max(f, g)).flatMap(L => L[w]), p = f > g ? s.reverse() : s; yield* take([p[0].x, p[0].z], p, [p.at(-1).x, p.at(-1).z], 5); }
    if (!climb) for (const l of I.lifts.list) yield* take(l.call[f], [{ x: l.call[f][0], z: l.call[f][1], tight: true, lift: l, f }, ...this.ride(l, g)], l.call[g], l.big ? 34 : 24); return best;
  }
  // In the car: ride to floor g and step out.
  ride(l, g) { const [x, z] = this.I.world((l.car[0] + l.car[2]) / 2, (l.car[1] + l.car[3]) / 2); return [{ x, z, tight: true, lift: l, f: g, ride: true }, { x: l.call[g][0], z: l.call[g][1], tight: true }]; }
  // From wherever the player stands: in a hallway, in an elevator or halfway up a stair.
  *from(b, g, P = this.player.cur, climb = false) {
    const I = this.I, h = P.y - I.D.base, car = I.lifts.of(P), [x, y] = I.toPlan(P.x, P.z), w = WELLS.findIndex(({ r }) => x > r[0] && x < r[2] && y > r[1] && y < r[3]), a = [P.x, P.z], tries = [];
    if (car) for (const k of [0, 1, 2, 3]) { const q = yield* this.inner(car.call[k], k, b, g, climb); if (q) tries.push([[...this.ride(car, k), ...q], k === (car.trip ? car.trip.f : car.floor) ? 0 : 20]); }
    else if (w >= 0 && (g || h > WELLS[w].path[0][2] + .25)) {
      let s, e_ = 0, i = 0, m = 1e9; for (const [L, all] of this.stairs.entries()) for (let s_ = all[w], k = 0; k < s_.length - 1; k++) { const p = s_[k], q = s_[k + 1], X = q.x - p.x, Y = q.h - p.h, Z = q.z - p.z, t = Math.max(0, Math.min(1, ((P.x - p.x) * X + (h - p.h) * Y + (P.z - p.z) * Z) / (X * X + Y * Y + Z * Z))), d = Math.hypot(p.x + X * t - P.x, (p.h + Y * t - h) * 2, p.z + Z * t - P.z); if (d < m) { m = d; i = k; s = s_; e_ = L; } }
      for (const [k, p] of [[e_ + 1, s.slice(i + 1)], [e_, s.slice(0, i + 1).reverse()]]) { const e = p.at(-1), q = yield* this.inner([e.x, e.z], k, b, g, climb); if (q) tries.push([[...p, ...q], 0]); }
    } else return yield* this.inner(a, storey(h), b, g, climb);
    let best = null, m = 1e9; for (const [p, c] of tries) { const L = this.length(a, p) + c; if (L < m) { m = L; best = p; } } return best;
  }
  // At an elevator: calls it, or picks the floor once inside. True as soon as its doors stand open where they should.
  board({ lift: l, f, ride }, who = this.player) {
    if (l.floor === f && !l.trip && l.open > .9) { l.want = 1; l.wait = Math.max(l.wait, 4); return true; }
    this.I.lifts.ask(l, f, ride, who); if (who === this.player) this.why = ride ? `Riding ${l.floors[f] > l.y - .1 ? 'up' : 'down'}` : 'Waiting for the elevator'; return false;
  }
  // For the player, or for anybody else from P; whichever is quicker, stairs or elevator.
  *plan_(P = this.player.cur, b = this.end, t = this.goal || this.to) {
    if (!t.indoor) { const r = yield* fitPlan(this, P, b, t.y ?? roomY(...b)); if (r !== undefined) return r; const c = yield* cafePlan(this, P, b); if (c !== undefined) return c; const h = yield* hallPlan(this, P, b); if (h !== undefined) return h; }
    const climb = this.stairsOnly, I = this.I, g = t.f || 0, a = [P.x, P.z], ia = !!I.lifts.of(P) || !!I.room(...a, P.y), ib = !!t.f || !!I.room(...b), wrap = l => l && l.map(([x, z]) => ({ x, z, tight: true })), last = { x: b[0], z: b[1], tight: true };
    if (ia && ib) return (yield* this.from(b, g, P, climb))?.concat(last) || null; if (!ia && !ib) return yield* this.outdoors_(a, b);
    let best = null, m = 1e9; const all = [...Object.entries(I.gates).map(([k, q]) => { const D = this.people.doorways.find(d => d.name === k); return [q, 0, D.via, [D.x, D.z]]; }), ...I.high.map(q => [q, q.f, q.via, q.at])]; for (const [q, f, V, A] of all) {
      const via = { x: V[0], z: V[1] }, at = { x: A[0], z: A[1], tight: true }; let r;
      if (ib) { const o = yield* this.outdoors_(a, V), i = yield* this.inner(q.in.at(-1), f, b, g, climb); r = o && i && [...o, at, ...wrap(q.in), ...i, last]; } else { const out = [...q.out].reverse(), i = yield* this.from(out[0], f, P, climb), o = yield* this.outdoors_(V, b); r = i && o && [...i, ...wrap(out), at, via, ...o]; }
      if (r) { const L = this.length(a, r); if (L < m) { m = L; best = r; } }
    } return best;
  }
  // Whether the visitor walks by themselves just now.
  get steered() { const P = this.player; return STEER.some(k => P.keys.has(k)) || Math.hypot(P.stick?.f || 0, P.stick?.s || 0) > .2; }
  // Runs before the player's own step, and leaves the direction to walk in player.auto.
  step(h) {
    if (this.left > 0) this.left -= h; if (!this.to || this.player.pushing) return; const P = this.player, c = P.cur, held = this.steered;
    if (held || P.mode !== 'walk' || P.frozen) return this.stop('Stopped'); const wait = () => { P.auto = { x: 0, z: 0 }; this.still = 0; this.mark = [c.x, c.z]; }; if (this.people.talk || this.pause?.()) return wait();      // pause: whoever one is led by may ask for a moment (src/places/rocket-center/luna.js)
   
    let n = this.path[this.i], dx, dz, r; for (;;) { dx = n.x - c.x; dz = n.z - c.z; r = Math.hypot(dx, dz); const last = this.i === this.path.length - 1; if (r > (last ? .3 : n.tight ? .4 : .7) || n.tight && !last && r > .12 && !this.clearTo(c, this.path[this.i + 1])) break; if (n.lift && !this.board(n)) return wait(); if (last) { const t = this.to; this.stop(); this.aim = null; return this.say(`You are at ${t.name}`, 4); } n = this.path[++this.i]; }
    if (n.cross && !this.cross) { if (!n.cross.walk) { n.cross.ask(P); this.why = 'Waiting for the walk signal'; return wait(); } this.cross = true; } if (!n.cross) this.cross = false; this.why = '';
    if (r > .05 && !n.round) { const q = this.I.past(c, n, r); if (q) { n = { x: q[0], z: q[1], tight: true, round: true }; this.path.splice(this.i, 0, n); dx = n.x - c.x; dz = n.z - c.z; r = Math.hypot(dx, dz); } }
    const d = this.I.ahead(c, dx / r, dz / r); if (d === 'wait') return wait(); if (d === 'no') return this.stop('That door does not open from here');
    // no progress: look for another way from here, and give up politely after a few tries
    if ((this.still += h) > 2.5) { if (Math.hypot(c.x - this.mark[0], c.z - this.mark[1]) < .7) { if (this.i === this.path.length - 1 && r < 1.6) { this.say(`You are at ${asOkt(this.to.name)}`, 4); this.to = this.path = P.auto = null; return; } if (++this.tries > 4) return this.stop('Something is in the way'); // outdoors, first look for a way round to a point further along the same route
          let p = null; if (!this.I.room(c.x, c.z, c.y)) { this.cells = null; let k = this.i, L = 0; const Q = this.path; while (k < Q.length - 1 && !Q[k + 1].cross && L < 6 + this.tries * 6) { L += Math.hypot(Q[k + 1].x - Q[k].x, Q[k + 1].z - Q[k].z); k++; } const r = this.round(c, Q[k], 20000); if (r) p = [...r, ...Q.slice(k + 1)]; } p ||= this.plan(); if (!p) return this.stop('Something is in the way'); this.path = p; this.fresh(); return; } this.still = 0; this.mark = [c.x, c.z]; }
    if (this.set !== undefined && Math.abs(turn(this.set, P.yaw)) > .002) this.look = 1.6; if ((this.look = (this.look || 0) - h) < 0) P.yaw += turn(P.yaw, Math.atan2(-dx, -dz)) * (1 - Math.exp(-3 * h)); this.set = P.yaw; P.auto = { x: dx / r, z: dz / r };
  }
  hint(touch) { if (this.to) return this.why || `Walking to ${asOkt(this.to.name)}. ${touch ? 'Use the left stick to stop' : 'Shift to run, any move key to stop'}`; return this.left > 0 ? this.note : ''; }
}
