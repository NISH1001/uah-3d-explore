import RAPIER from '@dimforge/rapier3d-compat';
// Going somewhere by name: land there at once, or be walked there along the paths, over the crossing, through the doors and down the hallways.
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), STEER = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
export class Guide {
  constructor(player, people, indoors, traffic, places, landing) {
    Object.assign(this, { player, people, I: indoors, traffic, note: '', left: 0 });
    this.places = places.map(([name, x, z, tx, tz]) => ({ name, x, z, tx, tz, landing }));
    const I = indoors, K = I.D.k, seen = new Set(), been = new Set(), all = [];
    for (const s of I.signs) {
      const [x, y] = s.key.split(',').map(Number), [a, b] = s.n, [no, what] = s.text, label = [no, what].filter(Boolean).join(' '); if (!label || seen.has(label) && no || what === 'Do not enter') continue;
      let p = null, enter = false; for (const m of [1.6, 1.3, 2, 1]) { const u = x - a * m / K, v = y - b * m / K; if (I.at(u, v) && I.free(u, v)) { p = [u, v]; enter = true; break; } } p ||= I.spot(x + a * .9 / K, y + b * .9 / K); if (!p || seen.has(label) && !enter) continue; const home = enter && I.at(...p); if (home && been.has(home)) continue; if (home) been.add(home); let name = label; for (let n = 2; seen.has(name); n++) name = `${label} ${n}`;
      const [X, Z] = I.world(...p), q = I.world(p[0] - a * 10, p[1] - b * 10); seen.add(name); all.push({ name, no, enter, x: X, z: Z, tx: q[0], tz: q[1], indoor: true });
    }
    all.sort((p, q) => p.name.localeCompare(q.name, 'en', { numeric: true })); this.rooms = all.filter(r => r.enter); this.offices = all.filter(r => !r.enter);
  }
  get on() { return !!this.to; }
  say(t, s = 3) { this.note = t; this.left = s; }
  jump(t) {
    this.stop(); const P = this.player; let { x, z } = t; if (!t.indoor) { const b = t.landing(x, z); if (!b) return false; [x, z] = b; }
    P.place(x, z, Math.atan2(x - t.tx, z - t.tz)); const r = t.indoor && this.I.room(x, z); if (r) { P.cur.y = r[4] + this.I.D.base + .05; P.prev.copy(P.cur); P.pos.copy(P.cur); } this.say(t.name); return true;
  }
  walk(t) { this.stop(); this.player.setMode('walk'); this.goal = t; const b = t.indoor ? [t.x, t.z] : t.landing(t.x, t.z); if (b) this.end = b; this.path = b && this.plan(); if (!this.path) { this.goal = null; this.say(`No way to walk to ${t.name} from here`); return false; } this.to = t; this.tries = 0; this.fresh(); return true; }
  fresh() { this.i = 0; this.still = 0; this.mark = [this.player.cur.x, this.player.cur.z]; this.cross = false; }
  stop(text) { if (this.to && text) this.say(text); this.to = null; this.path = null; this.player.auto = null; }
  // Room for a person to stand here: nothing solid at chest height, and no water.
  clear(i, j) {
    const k = i * 1e5 + j, C = this.cells ||= new Map(); let v = C.get(k); if (v === undefined) { const x = i * .8, z = j * .8, T = this.player.terrain; this.ball ||= new RAPIER.Ball(.42); v = !this.player.physics.lakeAt(x, z) && !this.player.physics.world.intersectionWithShape({ x, y: T.floorAt(x, z) + .95, z }, { x: 0, y: 0, z: 0, w: 1 }, this.ball, RAPIER.QueryFilterFlags.ONLY_FIXED | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS); C.set(k, v); } return v;
  }
  // Round whatever stands in the way, over ground without a mapped path. Looks at real walls, cars and trees; good for a hundred metres or so.
  round(a, b, max = 45000) {
    const G = .8, s = [Math.round(a.x / G), Math.round(a.z / G)], e = [Math.round(b.x / G), Math.round(b.z / G)], id = (i, j) => i * 1e5 + j, g = new Map([[id(...s), 0]]), from = new Map(), done = new Set(), heap = [[0, ...s]], T = this.player.terrain; let n = 0, hit = null;
    const push = v => { let k = heap.push(v) - 1; while (k) { const u = (k - 1) >> 1; if (heap[u][0] <= heap[k][0]) break; [heap[u], heap[k]] = [heap[k], heap[u]]; k = u; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[k][0] <= heap[c][0]) break; [heap[k], heap[c]] = [heap[c], heap[k]]; k = c; } } return t; };
    while (heap.length && n++ < max) { const [, i, j] = pop(), k = id(i, j); if (done.has(k)) continue; done.add(k); if (Math.hypot(i - e[0], j - e[1]) < 1.5) { hit = [i, j]; break; } const y = T.floorAt(i * G, j * G);
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { if (!u && !v) continue; const I = i + u, J = j + v, q = id(I, J); if (done.has(q) || !this.clear(I, J) || (u && v && (!this.clear(I, j) || !this.clear(i, J)))) continue; const up = Math.abs(T.floorAt(I * G, J * G) - y), L = Math.hypot(u, v); if (up > L * G * .7) continue; const c = g.get(k) + L + up * 3; if (c < (g.get(q) ?? 1e9)) { g.set(q, c); from.set(q, [i, j]); push([c + Math.hypot(I - e[0], J - e[1]) * 1.05, I, J]); } } }
    if (!hit) return null; const out = []; let c = hit; while (c) { out.unshift({ x: c[0] * G, z: c[1] * G, tight: true }); c = from.get(id(...c)); } const lean = out.filter((p, i) => { const q = out[i - 1], r = out[i + 1]; return !i || !r || Math.abs((p.x - q.x) * (r.z - p.z) - (p.z - q.z) * (r.x - p.x)) > 1e-6; }); lean.shift(); return [...lean, b];
  }
  // Over open ground: straight if nothing is in the way, otherwise along the campus paths.
  outdoors(a, b) {
    const C = this.people, A = { x: a[0], z: a[1] }, B = { x: b[0], z: b[1] }; if (Math.hypot(A.x - B.x, A.z - B.z) < 45 && C.safe(A, B)) return [B]; const p = C.join(A.x, A.z), q = C.join(B.x, B.z), D = Math.hypot(A.x - B.x, A.z - B.z); if (!p || !q || D < 25) return this.round(A, B);
    const leg = (u, v) => this.round(u, v) || [v], w = C.way(p.n, q.n); if (!w.length || Math.hypot(w.at(-1).x - q.n.x, w.at(-1).z - q.n.z) > .1) return this.gap(A, B, p, q);
    while (w.length > 1 && !w[1].cross && C.safe(p, w[1])) w.shift(); while (w.length > 1 && !w.at(-1).cross && C.safe(w.at(-2), q)) w.pop(); const P = { x: p.x, z: p.z }, Q = { x: q.x, z: q.z }; return [...leg(A, P), ...w, Q, ...leg(Q, B)];
  }
  // The mapped paths do not join up: follow the ones on this side as near as they get, then cross the rest on open ground.
  gap(A, B, p, q) {
    const C = this.people, reach = n => { const s = new Set([n]); for (const m of s) for (const o of m.to) s.add(o); return s; }, best = (s, t) => { let b = null, d = 1e9; for (const n of s) { const e = Math.hypot(n.x - t.x, n.z - t.z); if (e < d) { d = e; b = n; } } return b; };
    const n = best(reach(p.n), B), r = n && this.round(n, B, 90000), a = r && this.round(A, p); if (r) return [...(a || [{ x: p.x, z: p.z }]), ...C.way(p.n, n), ...r]; const m = best(reach(q.n), A), u = m && this.round(A, m, 90000); return u ? [...u, ...C.way(m, q.n), ...(this.round(q, B) || [B])] : null;
  }
  length(from, pts) { let [x, z] = from, L = 0; for (const p of pts) { L += Math.hypot(p.x - x, p.z - z); x = p.x; z = p.z; } return L; }
  plan() {
    const I = this.I, P = this.player.cur, a = [P.x, P.z], b = this.end, ia = !!I.room(...a), ib = !!I.room(...b), wrap = l => l && l.map(([x, z]) => ({ x, z, tight: true }));
    if (ia && ib) return wrap(I.way(a, b))?.concat({ x: b[0], z: b[1], tight: true }) || null; if (!ia && !ib) return this.outdoors(a, b);
    let best = null, m = 1e9; for (const [k, g] of Object.entries(I.gates)) {
      const D = this.people.doorways.find(d => d.name === k), via = { x: D.via[0], z: D.via[1] }, at = { x: D.x, z: D.z, tight: true }; let r;
      if (ib) { const o = this.outdoors(a, D.via), i = wrap(I.way(g.in.at(-1), b)); r = o && i && [...o, at, ...wrap(g.in), ...i, { x: b[0], z: b[1], tight: true }]; } else { const out = [...g.out].reverse(), i = wrap(I.way(a, out[0])), o = this.outdoors(D.via, b); r = i && o && [...i, ...wrap(out), at, via, ...o]; }
      if (r) { const L = this.length(a, r); if (L < m) { m = L; best = r; } }
    } return best;
  }
  // Runs before the player's own step, and leaves the direction to walk in player.auto.
  step(h) {
    if (this.left > 0) this.left -= h; if (!this.to) return; const P = this.player, c = P.cur, held = STEER.some(k => P.keys.has(k)) || Math.hypot(P.stick?.f || 0, P.stick?.s || 0) > .2;
    if (held || P.mode !== 'walk' || P.frozen) return this.stop('Stopped'); const wait = () => { P.auto = { x: 0, z: 0 }; this.still = 0; this.mark = [c.x, c.z]; }; if (this.people.talk) return wait();
    let n = this.path[this.i], dx, dz, r; for (;;) { dx = n.x - c.x; dz = n.z - c.z; r = Math.hypot(dx, dz); const last = this.i === this.path.length - 1; if (r > (last ? .3 : n.tight ? .4 : .7)) break; if (last) { const t = this.to; this.stop(); this.aim = null; return this.say(`You are at ${t.name}`, 4); } n = this.path[++this.i]; }
    if (n.cross && !this.cross) { if (!this.traffic.walk) { this.traffic.press(); this.why = 'Waiting for the walk signal'; return wait(); } this.cross = true; } if (!n.cross) this.cross = false; this.why = '';
    const d = this.I.ahead(c, dx / r, dz / r); if (d === 'wait') return wait(); if (d === 'no') return this.stop('That door does not open from here');
    // no progress: look for another way from here, and give up politely after a few tries
    if ((this.still += h) > 2.5) { if (Math.hypot(c.x - this.mark[0], c.z - this.mark[1]) < .7) { if (this.i === this.path.length - 1 && r < 1.6) { this.say(`You are at ${this.to.name}`, 4); this.to = this.path = P.auto = null; return; } if (++this.tries > 4) return this.stop('Something is in the way'); // outdoors, first look for a way round to a point further along the same route
          let p = null; if (!this.I.room(c.x, c.z)) { this.cells = null; let k = this.i, L = 0; const Q = this.path; while (k < Q.length - 1 && !Q[k + 1].cross && L < 6 + this.tries * 6) { L += Math.hypot(Q[k + 1].x - Q[k].x, Q[k + 1].z - Q[k].z); k++; } const r = this.round(c, Q[k], 20000); if (r) p = [...r, ...Q.slice(k + 1)]; } p ||= this.plan(); if (!p) return this.stop('Something is in the way'); this.path = p; this.fresh(); return; } this.still = 0; this.mark = [c.x, c.z]; }
    if (this.set !== undefined && Math.abs(turn(this.set, P.yaw)) > .002) this.look = 1.6; if ((this.look = (this.look || 0) - h) < 0) P.yaw += turn(P.yaw, Math.atan2(-dx, -dz)) * (1 - Math.exp(-3 * h)); this.set = P.yaw; P.auto = { x: dx / r, z: dz / r };
  }
  hint(touch) { if (this.to) return this.why || `Walking to ${this.to.name}. ${touch ? 'Use the stick to stop' : 'Shift to run, any move key to stop'}`; return this.left > 0 ? this.note : ''; }
}
