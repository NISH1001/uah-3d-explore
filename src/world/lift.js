import { ask } from '../people/hands.js';
import { UP3 } from '../places/campus/floor3.js';
import { F4, LINE4 } from '../places/campus/floor4.js';
// The elevator ride: how the car moves, and what that does to whoever stands in it.
// Real passenger cars are limited in jerk (how suddenly the push starts) as well as in speed and acceleration, which is why they feel smooth.
export const RIDE = { v: 1.6, a: 1.05, j: 1.5 }, FREIGHT = { v: .75, a: .5, j: .8 };

// Seven-part ride over a distance: push builds up, holds, fades, cruise, and the same again to stop. Returns { T, at(t) -> [travelled, speed, acceleration] }.
export function ride(D, { v, a, j }) {
  let A = a, V = v; if (V * j < A * A) A = Math.sqrt(V * j);                        // never reaches full push
  const ramp = (V, A) => V / A + A / j; if (V * ramp(V, A) > D) {                  // too short to reach full speed
    V = (-A * A / j + Math.sqrt((A * A / j) ** 2 + 4 * D * A)) / 2; if (V < A * A / j) { A = Math.cbrt(D * j * j / 2); V = A * A / j; } }
  const tj = A / j, ta = Math.max(0, V / A - tj), tc = Math.max(0, D / V - (V / A + tj)), parts = [[tj, j], [ta, 0], [tj, -j], [tc, 0], [tj, -j], [ta, 0], [tj, j]], T = parts.reduce((s, p) => s + p[0], 0);
  return { T, at(t) { let s = 0, u = 0, c = 0; t = Math.min(T, Math.max(0, t)); for (const [d, J] of parts) { const h = Math.min(d, t); s += u * h + c * h * h / 2 + J * h * h * h / 6; u += c * h + J * h * h / 2; c += J * h; t -= h; if (t <= 0) break; } return [s, u, c]; } };
}

// What the body does about it: a soft spring with some give. Heavier going up makes the knees bend and the view sink; lighter lifts it.
export class Body {
  constructor() { this.x = 0; this.u = 0; this.heavy = 0; }
  // a: how hard the floor pushes up beyond normal, in m/s2. x comes out in metres, negative is pressed down.
  step(h, a) { const w = 6.2, z = .52; this.u += (-a * GIVE * w * w / 9.81 - w * w * this.x - 2 * z * w * this.u) * h; this.x += this.u * h; this.heavy += (a / 9.81 - this.heavy) * (1 - Math.exp(-12 * h)); return this.x; }
}
const GIVE = .62;

// ---- the four elevators. Plan pixels: car [x0, y0, x1, y1], door middle [x, y], which way it faces (1: +x, 0: +y), door width, wall line on each floor, height of the first floor.
export const LIFTS = [
  { car: [42.6, 903.3, 64.6, 920.3], at: 53.5, ax: 0, W: 1.15, wall: [924, 924.5, 924.5], f: 2.47 }, { car: [67.4, 903.3, 89.4, 920.3], at: 78.5, ax: 0, W: 1.15, wall: [924, 924.5, 924.5], f: 2.47 },
  { car: [387.8, 568.7, 405, 589.3], at: 579, ax: 1, W: 1.15, wall: [409.5, 410, 409.9], f: 1.15 }, { car: [369.4, 533.5, 405.5, 560.5], at: 547, ax: 1, W: 2.3, wall: [409.5, 410, 409.9], f: 1.15, big: true }];
LIFTS.forEach((l, i) => l.wall.push(LINE4[i]));
const TOP = 6.10, tall = l => l.big ? 2.55 : 2.12, DROP = 0;

// Openings for the landing doors, cut into a floor's walls.
export function openings(segs, floor, k) {
  for (const l of LIFTS) { const f = [l.f, TOP, UP3, F4][floor], h = f + tall(l), a = l.at - l.W / 2 / k, b = l.at + l.W / 2 / k;
    segs = segs.flatMap(g => { const [ax, w, p, q, lo, hi, side, kind] = g; return ax === l.ax && Math.abs(w - l.wall[floor]) < 1.2 && p < a && q > b && lo < h && hi > f + .5 ? (l.wall[floor] = w, [[ax, w, p, a, lo, hi, side, kind], [ax, w, b, q, lo, hi, side, kind], [ax, w, a, b, h, hi, side, kind]]) : [g]; }); }
  return segs;
}

export class Lifts {
  constructor(I, mats, physics, THREE, RAPIER, Mesher) {
    const D = I.D, K = D.k, X = x => (x - D.px[0]) * K, Z = y => (y - D.px[1]) * K, [ox, oz, th] = D.origin, c = Math.cos(th), s = Math.sin(th), Q = { x: 0, y: Math.sin(-th / 2), z: 0, w: Math.cos(-th / 2) }, W = physics.world; Object.assign(this, { I, base: D.base, list: [] });
    const mesh = (M, to) => { for (const [k, b] of Object.entries(M.b)) { const G = new THREE.BufferGeometry(); for (const [n, v, z] of [['position', b.p, 3], ['normal', b.n, 3], ['uv', b.u, 2]]) G.setAttribute(n, new THREE.Float32BufferAttribute(v, z)); G.setIndex(b.i); const o = new THREE.Mesh(G, mats[k]); o.name = k; o.receiveShadow = true; to.add(o); } };
    const solid = (x, y, z, w, h, d) => { const b = W.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setUserData('door').setTranslation(ox + x * c - z * s, D.base + y, oz + x * s + z * c).setRotation(Q)); W.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setFriction(.8), b); return b; };
    for (const L of LIFTS) {
      const { ax, big } = L, [x0, y0, x1, y1] = L.car, T = tall(L), H = big ? 2.75 : 2.42, cx = (X(x0) + X(x1)) / 2, cz = (Z(y0) + Z(y1)) / 2, cw = X(x1) - X(x0), cd = Z(y1) - Z(y0), u = (ax ? Z : X)(L.at), front = ax ? X(x1) : Z(y1), t = .05, wide = ax ? cd : cw;
      const l = { ...L, T, H, u, front, y: L.f, y0: L.f, floor: 0, open: 0, want: 0, wait: 0, parts: [], land: [], floors: [L.f, TOP, UP3, F4], shown: '' }, g = l.g = new THREE.Group(); I.group.add(g);
      // (a along the wall, o outward from the car's front) to local x, z
      const at = (a, o) => ax ? [front + o, u + a] : [u + a, front + o], put = (M, m, a, y, o, w, h, d) => { const [x, z] = at(a, o); ax ? M.box(m, x, y, z, d, h, w) : M.box(m, x, y, z, w, h, d); }, mid = (ax ? cz : cx) - u;
      const M = new Mesher(), skin = big ? 'steel' : 'lift'; M.quad(big ? 'steel' : 'tile', [[cx - cw / 2, -DROP, cz - cd / 2], [cx + cw / 2, -DROP, cz - cd / 2], [cx + cw / 2, -DROP, cz + cd / 2], [cx - cw / 2, -DROP, cz + cd / 2]], [0, 1, 0], [[0, 0], [cw, 0], [cw, cd], [0, cd]]);
      const deep = ax ? cw : cd; put(M, skin, mid, 0, -deep + t / 2, wide, H, t); for (const e of [-1, 1]) put(M, skin, mid + e * (wide / 2 - t / 2), 0, -deep / 2, t, H, deep); put(M, 'ceiling', mid, H, -deep / 2, wide, t, deep);
      const lo = mid - wide / 2, hi = mid + wide / 2; for (const [a, b] of [[lo, -L.W / 2], [L.W / 2, hi]]) put(M, skin, (a + b) / 2, 0, -t / 2, b - a, H, t); put(M, skin, 0, T, -t / 2, L.W, H - T, t);
      put(M, big ? 'hazard' : 'metal', mid, big ? .5 : .92, -deep + t + .05, wide - .3, big ? .16 : .045, .035); for (const e of [-1, 1]) put(M, big ? 'hazard' : 'metal', mid + e * (wide / 2 - t - .05), big ? .5 : .92, -deep / 2 - .1, .035, big ? .16 : .045, deep - .5);
      for (const e of [-.25, .25]) put(M, 'lamp', mid + e * wide, H - .012, -deep / 2, .42, .012, .42);
      const side = (L.W / 2 + hi) / 2; put(M, 'dark', side, .95, -t - .012, Math.min(.2, hi - L.W / 2 - .06), .5, .02); mesh(M, g); l.btn = { hall: [], car: [] };
      for (const f of [0, 1, 2, 3]) this.button(l, l.btn.car, f, g, at(side, -t - .022), 1.06 + f * .11, -1, `${f + 1}`, THREE);
      // the car's physics: floor, three walls, the ceiling and both sides of the door
      const body = l.body = W.createRigidBody(RAPIER.RigidBodyDesc.fixed().setRotation(Q))      // moved by hand: on a 'kinematic' floor the walking code eats your steps
      const wall = (x, y, z, w, h, d) => W.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z).setFriction(.8), body), bar = (a, y, o, w, h, d) => { const [x, z] = at(a, o); ax ? wall(x, y, z, d, h, w) : wall(x, y, z, w, h, d); };
      wall(cx, -.15, cz, cw, .3, cd);
      bar(mid, H + .05, -deep / 2, wide, .1, deep); bar(mid, H / 2, -deep + t / 2, wide, H, t); for (const e of [-1, 1]) bar(mid + e * (wide / 2 - t / 2), H / 2, -deep / 2, t, H, deep); for (const [a, b] of [[lo, -L.W / 2], [L.W / 2, hi]]) bar((a + b) / 2, H / 2, -t / 2, b - a, H, t);
      // doors: two leaves on the car and two on each floor, sliding apart; the freight one parts up and down
      const leaves = (parent, y, o) => [-1, 1].map(e => { const N = new Mesher(), w = big ? L.W : L.W / 2 - .004, h = big ? T / 2 - .004 : T; put(N, skin, 0, 0, 0, w, h, .03); if (big) put(N, 'hazard', 0, e < 0 ? h - .16 : 0, .018, w, .16, .006); const m = new THREE.Group(); mesh(N, m); m.userData = { e, y, o }; parent.add(m); const [px, pz] = at(big ? 0 : e * L.W / 4, o); m.userData.x = px - at(0, 0)[0]; m.userData.z = pz - at(0, 0)[1]; return m; });
      l.leaves = [leaves(g, 0, .02)]; const S = new Mesher(), gap = f => (ax ? X : Z)(L.wall[f]) - front;
      for (const f of [0, 1, 2, 3]) { const y = l.floors[f], d = gap(f), G = new THREE.Group(); G.position.y = y; I.group.add(G); l.leaves.push(leaves(G, 0, d - .1)); const [px, pz] = at(0, d - .1); l.land.push({ b: solid(px, y + T / 2, pz, ax ? .04 : L.W, T, ax ? L.W : .04), shut: true, d });
        const P = (a, h, o) => { const [x, z] = at(a, o); return [x, h, z]; }, w = L.W / 2, n = ax ? [0, 0, 1] : [1, 0, 0]; S.quad('steel', [P(-w, y, .0), P(w, y, .0), P(w, y, d), P(-w, y, d)], [0, 1, 0], [[0, 0], [L.W, 0], [L.W, d], [0, d]]); S.quad('frame', [P(-w, y + T, 0), P(w, y + T, 0), P(w, y + T, d), P(-w, y + T, d)], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
        for (const e of [-1, 1]) S.quad('frame', [P(e * w, y, 0), P(e * w, y, d), P(e * w, y + T, d), P(e * w, y + T, 0)], n.map(v => -v * e), [[0, 0], [d, 0], [d, T], [0, T]]);
        for (const e of [-1, 1]) put(S, 'lift', e * (w + .06), y, d + .02, .12, T + .12, .04); put(S, 'lift', 0, y + T, d + .02, L.W, .12, .04); put(S, 'metal', w + .32, y + 1.02, d + .01, .13, .3, .02); this.button(l, l.btn.hall, f, I.group, at(w + .32, d + .02), y + 1.17, 1, f === 3 ? 'v' : '^', THREE); }
      mesh(S, I.group); { const V = new Float32Array(S.sv.length); for (let i = 0; i < V.length; i += 3) { V[i] = ox + S.sv[i] * c - S.sv[i + 2] * s; V[i + 1] = D.base + S.sv[i + 1]; V[i + 2] = oz + S.sv[i] * s + S.sv[i + 2] * c; } W.createCollider(RAPIER.ColliderDesc.trimesh(V, new Uint32Array(S.si)).setFriction(.8)); }
      // the floor display, inside over the door and outside on each floor
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; l.q = cv.getContext('2d'); l.tex = new THREE.CanvasTexture(cv); l.tex.colorSpace = THREE.SRGBColorSpace; const dm = new THREE.MeshBasicMaterial({ map: l.tex }); for (const [to, y, o, inn] of [[g, T + .06, -t - .012, 1], [I.group, l.floors[0] + T + .16, gap(0) + .03, 0], [I.group, l.floors[1] + T + .16, gap(1) + .03, 0], [I.group, l.floors[2] + T + .16, gap(2) + .03, 0], [I.group, l.floors[3] + T + .16, gap(3) + .03, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.32, .16), dm), off = ax && !inn, [x, z] = at(off ? L.W / 2 + .32 : 0, o - (off ? .015 : 0)); m.position.set(x, off ? y - T + 1.42 : y + .08, z); m.rotation.y = (ax ? Math.PI / 2 : 0) + (inn ? Math.PI : 0); to.add(m); }
      l.call = [0, 1, 2, 3].map(f => { const [x, z] = at(0, gap(f) + .5); return [ox + x * c - z * s, oz + x * s + z * c]; }); this.list.push(l); this.pose(l, l.y); this.show(l); body.setTranslation({ x: ox, y: D.base + l.y, z: oz }, true);
    }
    this.o = [ox, oz];
  }
  // A round button that can be pressed and lights up. dir: 1 faces the hall, -1 the inside of the car.
  button(l, list, f, to, [x, z], y, dir, sign, THREE) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 64, 64); q.fillStyle = q.strokeStyle = '#14171a'; if (/\d/.test(sign)) { q.font = '700 40px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(sign, 32, 34); } else { const a = sign === '^' ? 42 : 22, b = 64 - a; q.beginPath(); q.moveTo(17, a); q.lineTo(47, a); q.lineTo(32, b); q.fill(); }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ map, color: 0xc9ccce, roughness: .4, emissive: 0xffa53a, emissiveMap: map, emissiveIntensity: 0 }), g = new THREE.Group(), ring = new THREE.Mesh(new THREE.CylinderGeometry(.031, .033, .006, 24), this.steel ||= new THREE.MeshStandardMaterial({ color: 0x9ea3a7, metalness: .8, roughness: .3 })), cap = new THREE.Mesh(new THREE.CylinderGeometry(.0245, .0245, .012, 24), [this.steel, m, this.steel]);
    for (const o of [ring, cap]) o.rotation.x = Math.PI / 2; cap.rotation.y = Math.PI / 2; ring.position.z = .003; cap.position.z = .008; g.add(ring, cap); g.position.set(x, y, z); g.rotation.y = (l.ax ? Math.PI / 2 : 0) + (dir < 0 ? Math.PI : 0); to.add(g);
    const [ox, oz, th] = this.I.D.origin, C = Math.cos(th), Z = Math.sin(th), n = l.ax ? [dir, 0] : [0, dir], X = x + n[0] * .014, W = z + n[1] * .014; list[f] = { l, f, m, cap, lit: false, age: 9, n: [n[0] * C - n[1] * Z, n[0] * Z + n[1] * C], at: o => o.set(ox + X * C - W * Z, this.base + y + (dir < 0 ? l.ry ?? l.y : 0), oz + X * Z + W * C) };
  }
  // What a pressed button does: the hall's and the car's ask for the same thing, to be taken to that floor.
  hit(b) { const { l, f } = b; b.lit = true; b.age = 0; if (l.trip) { if (l.trip.f !== f) l.next = f; } else if (l.floor === f) { l.want = 1; l.wait = 5; } else { if (l.go !== undefined && l.go !== f) l.btn.car[l.go].lit = l.btn.hall[l.go].lit = false; l.go = f; l.want = 0; } }
  // Somebody wants the car at floor f: they press the button, unless it is lit already.
  ask(l, f, inside, who) { const b = l.btn[inside ? 'car' : 'hall'][f]; if (b.lit || who.pushing || l.floor === f && !l.trip && l.want) return; ask(who, b, () => this.hit(b)); }
  show(l) { const up = l.trip ? l.trip.to > l.trip.from : null, n = l.trip ? l.floors.reduce((b, f, i) => Math.abs(l.y - f) < Math.abs(l.y - l.floors[b]) ? i : b, 0) + 1 : l.floor + 1, s = `${n}${up === null ? '' : up ? '^' : 'v'}`; if (s === l.shown) return; l.shown = s; const q = l.q; q.fillStyle = '#0a0b0d'; q.fillRect(0, 0, 128, 64); q.fillStyle = '#ff9a3c'; q.font = '700 54px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(n, up === null ? 64 : 84, 35); if (up !== null) { q.beginPath(); const a = up ? 48 : 16, b = up ? 16 : 48; q.moveTo(22, a); q.lineTo(54, a); q.lineTo(38, b); q.fill(); } l.tex.needsUpdate = true; }
  pose(l, y) { l.g.position.y = y; const k = l.open, e = k * k * (3 - 2 * k); l.leaves.forEach((pair, i) => { const f = i - 1, on = i === 0 || f === l.floor && !l.trip; for (const m of pair) { const u = m.userData, s = on ? e : 0; if (l.big) { m.position.set(u.x, u.e < 0 ? -s * (l.T / 2 - .04) : l.T / 2 + s * (l.T / 2 - .04), u.z); m.scale.y = 1; m.visible = s < .98; } else { const w = l.W / 2 * .98 * s * u.e; l.ax ? m.position.set(u.x, 0, u.z + w) : m.position.set(u.x + w, 0, u.z); } } }); }
  // In the car, or in its doorway? [plan x, plan y] and feet height above the building's zero.
  inside(l, x, y, h, sill = false) { const [x0, y0, x1, y1] = l.car, w = l.W / 2 / this.I.D.k, d = l.wall[l.floor]; if (h < l.y - 1 || h > l.y + l.H + .2) return false; if (x >= x0 && x <= x1 && y >= y0 && y <= y1) return !sill; return l.ax ? x > x1 && x <= d + 3 * sill && Math.abs(y - l.at) <= w : y > y1 && y <= d + 3 * sill && Math.abs(x - l.at) <= w; }
  room(x, y, h) { for (const l of this.list) if (this.inside(l, x, y, h) && (l.open > .1 || x <= l.car[2] && y <= l.car[3])) return [...l.car, l.y, l.y + (x <= l.car[2] && y <= l.car[3] ? l.H : l.T), 'tile']; }
  of(p) { const [x, y] = this.I.toPlan(p.x, p.z); return this.list.find(l => this.inside(l, x, y, p.y - this.base) && x <= l.car[2] && y <= l.car[3]); }
  near(p) { let b = null, m = 1.5; const h = p.y - this.base; for (const l of this.list) for (const f of [0, 1, 2, 3]) { const d = Math.hypot(p.x - l.call[f][0], p.z - l.call[f][1]); if (d < m + (l.big ? .6 : 0) && Math.abs(h - l.floors[f]) < 1) { m = d; b = [l, f]; } } return b; }
  // With a door within reach as well: whichever is closer.
  first(p, d) { const n = this.near(p); return !!this.of(p) || !!n && Math.hypot(p.x - n[0].call[n[1]][0], p.z - n[0].call[n[1]][1]) < Math.hypot(p.x - d.x, p.z - d.z); }
  up1(l) { return ((l.go ?? l.floor) + 1) % 4; } // each press inside asks for the next floor up, from the top for the first
  use(p) { const l = this.of(p), n = l ? [l, this.up1(l)] : this.near(p); if (!n) return false; if (l?.trip) return true; const b = n[0].btn[l ? 'car' : 'hall'][n[1]]; if (this.player) ask(this.player, b, () => this.hit(b)); else this.hit(b); return true; }
  // Somebody in the car presses a floor, also while it moves: then it goes on there afterwards.
  press(l, f) { const b = l.btn.car[f]; if (!b || this.player.pushing) return false; ask(this.player, b, () => this.hit(b)); return true; }
  hint(p) { const l = this.of(p); if (l) return l.trip ? `Going ${l.trip.to > l.trip.from ? 'up' : 'down'} to floor ${l.trip.f + 1}` : l.go !== undefined ? `Going to floor ${l.go + 1}` : 'Choose a floor: 1, 2, 3 or 4'; const n = this.near(p); if (!n) return ''; const [k, f] = n, name = k.big ? 'freight elevator' : 'elevator'; return k.trip || k.go !== undefined ? `The ${name} is coming` : k.floor === f && k.open > .5 ? 'Step in' : k.floor === f ? `O  open the ${name}` : `O  call the ${name}`; }
  step(h, player) {
    this.player = player; const P = player.cur, [px, py] = this.I.toPlan(P.x, P.z), ph = P.y - this.base; player.ride = 0; player.car = null; let push = 0;
    for (const l of this.list) {
      l.y0 = l.y; const rider = this.of(P) === l, sill = this.inside(l, px, py, ph, true) || (this.I.visitors || []).some(v => { if (!v.errand) return false; const [x, y] = this.I.toPlan(v.pos.x, v.pos.z); return this.inside(l, x, y, v.pos.y - this.base, true); }); let acc = 0;
      for (const b of [...l.btn.hall, ...l.btn.car]) { b.age += h; if (b.lit && b.age > .6 && !l.trip && l.floor === b.f && l.open > .2) b.lit = false; b.m.emissiveIntensity += ((b.lit ? 1.6 : 0) - b.m.emissiveIntensity) * Math.min(1, h * 14); b.cap.position.z = .008 - .005 * Math.max(0, 1 - b.age / .16); }
      if (l.trip) { const t = l.trip, [s, , a] = t.r.at(t.t += h), dir = Math.sign(t.to - t.from); l.y = t.from + dir * s; acc = dir * a; if (t.t >= t.r.T) { l.y = t.to; l.floor = t.f; l.trip = null; l.want = 1; l.wait = 5; if (l.next !== undefined && l.next !== l.floor) l.go = l.next; l.next = undefined; if (l.go !== undefined) l.wait = 3; } }
      else {
        if (sill && l.open > .02 && l.want === 0) l.want = 1, l.wait = Math.max(l.wait, 1.5); if (l.want && (l.open >= 1 || l.wait > 5)) { if (!sill) l.wait -= h; if (l.wait <= 0) l.want = 0; }
        const r = h / (l.big ? 2.2 : 1.3); l.open += Math.max(-r, Math.min(r, l.want - l.open));
        if (l.go !== undefined && l.want === 0 && l.open <= 0) { l.hold = (l.hold || 0) + h; if (l.hold > .35) { const from = l.y, to = l.floors[l.go]; l.hold = 0; l.trip = { from, to, f: l.go, t: 0, r: ride(Math.abs(to - from), l.big ? FREIGHT : RIDE) }; l.go = undefined; } }
      }
      if (rider) { player.ride = l.y - l.y0; player.car = l; push = acc; }
      l.body.setTranslation({ x: this.o[0], y: this.base + l.y, z: this.o[1] }, true); l.land.forEach((d, f) => { const shut = !(f === l.floor && !l.trip && l.open > .75); if (shut !== d.shut) { d.shut = shut; d.b.collider(0).setEnabled(shut); } }); this.show(l);
    }
    const b = player.weight ||= new Body(); b.step(h, push); player.push = push;
  }
  render(k) { for (const l of this.list) { l.ry = l.y0 + (l.y - l.y0) * k; this.pose(l, l.ry); } }
}
