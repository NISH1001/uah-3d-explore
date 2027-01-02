// The inside of NSSTC: first-floor hallways, a few open rooms, and the doors. Laid out by tools/build_interior.py.
import { letgo, later, small } from '../../render/letgo.js';
import * as SUNK from './sunken.js';
import { look, inHall, hallMats, hallDoor, dressHall } from './hall.js';
import { dressDesk, EYES, LIFT } from './dotdesk.js';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { upper, UP, WELLS, rooms2, finish2, UPPER, OUT, INNER } from './upper.js';
import { Lifts, LIFTS, openings } from '../../world/lift.js';
import { UP3, upper3, rooms3, finish3, openWells } from './floor3.js';
import { hubDoors } from './hub.js';
import { stairSigns, flush, hallSide } from './stairsigns.js';
import { kitchen3, KITCHEN } from './kitchen3.js';
import { F4, N4, WELLS4, load4, at4, draw4, rooms4, hang4, finish4, doors4 } from './floor4.js';
import { myDesk } from './mydesk.js';
import { UNIT } from './mythings.js';
import { bake } from '../../render/lean.js';
import { aside, gap } from '../../world/leaf.js';
import { CAVE, setCave, mood, furnishCave, cavePieces, booth } from './cave.js';

const tex = (w, h, draw, repeat) => { const t = later(w, h, draw); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / repeat, 1 / repeat); } return t; };
const speck = (q, w, h, n, a) => { for (let i = 0; i < n; i++) { q.fillStyle = Math.random() < .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; q.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
// Tinted glass: nearly black from outside, and easy to see out through from inside.
export const TINT = new THREE.MeshStandardMaterial({ color: 0x0c1319, roughness: .05, metalness: .55, transparent: true, opacity: .9 });
// Room numbers and names live in rooms.local.json, which stays on this computer; everybody else sees what kind of room it is.
const ROOMS = import.meta.env.DEV ? Object.values(import.meta.glob('../../../rooms.local.json', { eager: true, import: 'default' }))[0] || {} : {};
const ROOMS2 = import.meta.env.DEV ? Object.values(import.meta.glob('../../../rooms2.local.json', { eager: true, import: 'default' }))[0] || {} : {};      // the same for the second floor: numbers only
const ROOMS3 = import.meta.env.DEV ? Object.values(import.meta.glob('../../../rooms3.local.json', { eager: true, import: 'default' }))[0] || {} : {}, ROOMS4 = import.meta.env.DEV ? Object.values(import.meta.glob('../../../rooms4.local.json', { eager: true, import: 'default' }))[0] || {} : {};
// Which points of a grid lie in one of the rectangles: `bit` is set there. X, Y: the grid's columns and rows, rising. The same answer as asking for each point, but only the points in a rectangle are touched.
const cover = (rects, X, Y, bit, out) => { const W = X.length, H = Y.length; for (const r of rects) { let a = 0, c = 0; while (a < W && !(X[a] >= r[0])) a++; while (c < H && !(Y[c] >= r[1])) c++; let b = a, d = c; while (b < W && X[b] < r[2]) b++; while (d < H && Y[d] < r[3]) d++; for (let j = c; j < d; j++) for (let i = a; i < b; i++) out[j * W + i] |= bit; } return out; };
const CLOSE = 7, SOON = 1.2;   // seconds a door stays open once nobody is near: opened by hand, and by walking up to it

class Mesher {   // quads and boxes, gathered by material; what is solid also goes to the physics
  constructor() { this.b = {}; this.sv = []; this.si = []; this.solid = []; this.things = []; }
  quad(m, p, n, uv, solid = true) {
    const b = this.b[m] ||= { p: [], n: [], u: [], i: [] }, o = b.p.length / 3; for (const v of p) b.p.push(...v), b.n.push(...n); b.u.push(...uv.flat());
    const a = new THREE.Vector3(...p[1]).sub(new THREE.Vector3(...p[0])), c = new THREE.Vector3(...p[2]).sub(new THREE.Vector3(...p[0])), f = a.cross(c).dot(new THREE.Vector3(...n)) > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; b.i.push(...f.map(k => k + o));
    if (solid) { const s = this.sv.length / 3; for (const v of p) this.sv.push(...v); this.si.push(...f.map(k => k + s)); }
  }
  box(m, x, y, z, w, h, d, solid = false) {   // x, z centre; y underside
    const X = [x - w / 2, x + w / 2], Y = [y, y + h], Z = [z - d / 2, z + d / 2], P = (i, j, k) => [X[i], Y[j], Z[k]];
    if (solid) this.solid.push([X[0], Z[0], X[1], Z[1]]); this.things.push([x, y, z, w, h, d, solid]);
    for (const s of [0, 1]) { const e = s * 2 - 1;
      this.quad(m, [P(s, 0, 0), P(s, 0, 1), P(s, 1, 1), P(s, 1, 0)], [e, 0, 0], [[Z[0], Y[0]], [Z[1], Y[0]], [Z[1], Y[1]], [Z[0], Y[1]]], solid);
      this.quad(m, [P(0, 0, s), P(1, 0, s), P(1, 1, s), P(0, 1, s)], [0, 0, e], [[X[0], Y[0]], [X[1], Y[0]], [X[1], Y[1]], [X[0], Y[1]]], solid);
      this.quad(m, [P(0, s, 0), P(1, s, 0), P(1, s, 1), P(0, s, 1)], [0, e, 0], [[X[0], Z[0]], [X[1], Z[0]], [X[1], Z[1]], [X[0], Z[1]]], solid); }
  }
  wall3(a, b, lo, hi) { const s = this.sv.length / 3; this.sv.push(a[0], lo, a[1], b[0], lo, b[1], b[0], hi, b[1], a[0], hi, a[1]); this.si.push(s, s + 1, s + 2, s, s + 2, s + 3); }   // solid, but nothing to see
  // steps and landings: solid, but the floor below stays free, so they are kept out of the furniture list
  // a step to look at: feet walk on the slope() laid over its flight, where nothing can catch them
  tread(m, x, y, z, w, h, d) { const n = this.things.length; this.box(m, x, y, z, w, h, d); this.things.length = n; }
  // The slope of a flight: x1 the edge of its first step, xl that of the last one, which lies at yt; then level as far as `end`. It runs through the middle of the treads.
  slope(x1, xl, y0, yt, rise, z, w, end) {
    const T = (xl - x1) / (Math.round((yt - y0) / rise) - 1), P = [[x1 - T / 2, y0], [xl - T / 2, yt], [end, yt]], s = this.sv.length / 3; for (const [x, y] of P) this.sv.push(x, y, z - w / 2, x, y, z + w / 2);
    for (const k of [s, s + 2]) this.si.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  stair(m, x, y, z, w, h, d) { const n = this.things.length; this.box(m, x, y, z, w, h, d, true); this.things.length = n; this.solid.pop(); }
  fence(a, b, y0, y1, h) { const s = this.sv.length / 3; this.sv.push(a[0], y0, a[1], b[0], y1, b[1], b[0], y1 + h, b[1], a[0], y0 + h, a[1]); this.si.push(s, s + 1, s + 2, s, s + 2, s + 3); }
  rail(a, b) { const r = .025; for (const [n, o] of [[[0, 1, 0], 0], [[0, 0, 1], 1], [[0, 0, -1], 2]]) { const P = (p, u, v) => [p[0], p[1] + u * r, p[2] + v * r], q = o === 0 ? [[1, -1], [1, 1]] : o === 1 ? [[-1, 1], [1, 1]] : [[-1, -1], [1, -1]]; this.quad('metal', [P(a, ...q[0]), P(b, ...q[0]), P(b, ...q[1]), P(a, ...q[1])], n, [[0, 0], [1, 0], [1, 1], [0, 1]], false); } }
  beam(m, x, y, z, w, h, d, [ux, uz], solid = false) {   // the same, turned: w runs along the unit vector u
    const P = (i, j, k) => [x + ux * i * w / 2 - uz * k * d / 2, y + j * h, z + uz * i * w / 2 + ux * k * d / 2], U = [[0, 0], [w, 0], [w, h], [0, h]];
    for (const e of [-1, 1]) { this.quad(m, [P(e, 0, -1), P(e, 0, 1), P(e, 1, 1), P(e, 1, -1)], [ux * e, 0, uz * e], U, solid); this.quad(m, [P(-1, 0, e), P(1, 0, e), P(1, 1, e), P(-1, 1, e)], [-uz * e, 0, ux * e], U, solid); this.quad(m, [P(-1, e > 0 ? 1 : 0, -1), P(1, e > 0 ? 1 : 0, -1), P(1, e > 0 ? 1 : 0, 1), P(-1, e > 0 ? 1 : 0, 1)], [0, e, 0], U, solid); }
    if (solid) for (let n = Math.ceil(w / .25), i = 0; i < n; i++) { const t = ((i + .5) / n - .5) * w; this.solid.push([x + ux * t - .05, z + uz * t - .05, x + ux * t + .05, z + uz * t + .05]); }
  }
}

export class Inside {
  static async load(scene, physics) { const [D, signs, D2, D3] = await Promise.all(['inside', 'signs', 'floor2', 'floor3'].map(async k => (await fetch(`data/nsstc_${k}.json`)).json())); D.signs = signs; D.up = D2; D.top = D3;
    D.segs = openings(D.segs, 0, D.k); D2.segs = openings(D2.segs, 1, D.k); D3.segs = openings(D3.segs, 2, D.k); openWells(D, D3); D.last = await load4(); D.last.segs = openings(D.last.segs, N4, D.k);
    // the stairwells have their way out on the second floor: cut the doorways into their walls
    for (const [ax, w, a, b, top] of WELLS.flatMap(w => w.exit ? [w.out, w.exit] : [w.out])) D.segs = D.segs.flatMap(g => { const [x, v, p, q, lo, hi, side, k] = g, c = Math.max(p, a), d = Math.min(q, b); if (x !== ax || v !== w || d - c < .01 || hi < UP) return [g]; return [[x, v, p, c, lo, hi, side, k], [x, v, d, q, lo, hi, side, k], [x, v, c, d, lo, UP, side, k], [x, v, c, d, top, hi, side, 'h']].filter(o => o[3] - o[2] > .01 && o[5] - o[4] > .01); });
    { const [a, b] = SUNK.GAP, top = SUNK.FLOOR + SUNK.TOP; D.segs = D.segs.flatMap(g => { const [x, v, p, q, lo, hi, side, k] = g, c = Math.max(p, a), d = Math.min(q, b); if (x !== 1 || v !== 219 || d - c < .01 || lo > 2) return [g]; return [[x, v, p, c, lo, hi, side, k], [x, v, d, q, lo, hi, side, k], [x, v, c, d, top, hi, side, 'h']].filter(o => o[3] - o[2] > .01); }); }      // and the one at the foot of the west stair, out to the low walk
    return new Inside(D, scene, physics); }
  constructor(D, scene, physics) {
    Object.assign(this, { D, physics, doors: [], glow: [] }); const [ox, oz, th] = D.origin, K = D.k, g = this.group = new THREE.Group(), M = new Mesher(); g.position.set(ox, D.base, oz); g.rotation.y = -th; scene.add(g);
    const X = x => (x - D.px[0]) * K, Z = y => (y - D.px[1]) * K, c = Math.cos(th), s = Math.sin(th); this.world = (x, y) => [ox + X(x) * c - Z(y) * s, oz + X(x) * s + Z(y) * c];
    const at = this.at = (x, y) => D.flat.find(r => x >= r[0] && x < r[2] && y >= r[1] && y < r[3]);
    this.at2 = (x, y) => D.up.flat.find(r => x >= r[0] && x < r[2] && y >= r[1] && y < r[3]);
    this.at4 = (x, y) => at4(D.last, x, y); this.at3 = (x, y) => D.top.flat.find(r => x >= r[0] && x < r[2] && y >= r[1] && y < r[3]) || at4({ flat: [] }, x, y);
    for (const [x0, y0, x1, y1, f, h, k] of D.flat) {
      const a = X(x0), b = X(x1), e = Z(y0), d = Z(y1), uv = [[a, e], [b, e], [b, d], [a, d]];
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; M.quad(f < 2 ? look(k, cx, cy) : k, [[a, f, e], [b, f, e], [b, f, d], [a, f, d]], [0, 1, 0], uv); M.quad(f < 2 ? look('ceiling', cx, cy) : 'ceiling', [[a, h, e], [b, h, e], [b, h, d], [a, h, d]], [0, -1, 0], uv);
    }
    for (const [ax, w, p, q, lo, hi, side, kind] of D.segs) {
      const L = ax ? X : Z, T = ax ? Z : X, v = L(w), a = T(p), b = T(q), n = ax ? [side, 0, 0] : [0, 0, side], P = (t, y, o = 0) => ax ? [v + side * o, y, t] : [t, y, v + side * o], of = m => lo > 5 ? m : ax ? look(m, w + side * 1.2, (p + q) / 2) : look(m, (p + q) / 2, w + side * 1.2);
      M.quad(kind === 'r' ? 'riser' : of('wall'), [P(a, lo), P(b, lo), P(b, hi), P(a, hi)], n, [[a, lo], [b, lo], [b, hi], [a, hi]]);
      if (kind === 'l' || kind === 'w' && hi - lo > 2.3) M.quad(of('base'), [P(a, lo, .012), P(b, lo, .012), P(b, lo + .1, .012), P(a, lo + .1, .012)], n, [[a, 0], [b, 0], [b, 1], [a, 1]], false);
    }
    // windows over a low wall: the deep frame, the glass and its bars
    this.panes = []; for (const [x, ya, yb, lo, hi, xo, flat, bars] of [...D.wins, ...D.up.wins, ...D.top.wins, ...D.last.wins]) { const T = flat ? X : Z, U = flat ? Z : X, a = U(x), o = U(xo), p = T(ya), q = T(yb), n = bars ?? Math.max(3, Math.round((q - p) / 1.5)), P = (u, y, t) => flat ? [t, y, u] : [u, y, t], out = Math.sign(o - a), V = e => flat ? [e, 0, 0] : [0, 0, e], bar = (t, y, l, h) => flat ? M.box('dark', t, y, o - .06 * out, l, h, .1) : M.box('dark', o - .06 * out, y, t, .1, h, l);
      const way = flat && x === 831 && ya === 131;      // the upper entrance: doors instead of a pane
      if (!way) M.quad('white', [P(a, lo, p), P(o, lo, p), P(o, lo, q), P(a, lo, q)], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]); M.quad('wall', [P(a, hi, p), P(o, hi, p), P(o, hi, q), P(a, hi, q)], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      for (const [z, e] of [[p, 1], [q, -1]]) M.quad('wall', [P(a, lo, z), P(o, lo, z), P(o, hi, z), P(a, hi, z)], V(e), [[0, lo], [.5, lo], [.5, hi], [0, hi]]);
      for (let i = 0; n && i <= n; i++) bar(p + (q - p) * i / n, lo, .06, hi - lo); for (const y of [lo, hi - .06]) bar((p + q) / 2, y, q - p, .06); const g = o - .06 * out; if (!way) M.wall3(flat ? [p, g] : [g, p], flat ? [q, g] : [g, q], lo, hi); if (flat && lo < UP) {   // where the bank outside is higher than the sill, a low concrete wall holds it back from the glass
        const v = o + .45 * out, N = 24, top = i => { const t = p + (q - p) * i / N, y = physics.terrain.heightAt(ox + t * c - v * s, oz + t * s + v * c) - D.base; return Math.min(hi + .4, y + .12); }; for (let i = 0; i < N; i++) { const t0 = p + (q - p) * i / N, t1 = p + (q - p) * (i + 1) / N, h0 = top(i), h1 = top(i + 1), y = lo - .9; if (Math.max(h0, h1) < y) continue; M.quad('riser', [[t0, y, v], [t1, y, v], [t1, Math.max(y, h1), v], [t0, Math.max(y, h0), v]], [0, 0, -out], [[t0, y], [t1, y], [t1, h1], [t0, h0]], false); M.quad('riser', [[t0, Math.max(y, h0), v], [t1, Math.max(y, h1), v], [t1, Math.max(y, h1), v + .2 * out], [t0, Math.max(y, h0), v + .2 * out]], [0, 1, 0], [[t0, 0], [t1, 0], [t1, .2], [t0, .2]], false); } }
      const e = bars === 0 && !flat ? .25 : 0; if (!way) this.panes.push(flat ? [(p + q) / 2, (lo + hi) / 2, g, q - p, hi - lo, 1] : [g, (lo + hi) / 2, (p + q) / 2, q - p + e, hi - lo + e]); }      // where the bars belong to the shell, the glass runs on behind the wall
    for (const [xa, ya, xb, yb, lo, hi, nx, ny] of D.slants) {   // walls that cut a corner
      const a = [X(xa), Z(ya)], b = [X(xb), Z(yb)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), P = (p, y, o = 0) => [p[0] + nx * o, y, p[1] + ny * o], n = [nx, 0, ny];
      M.quad('wall', [P(a, lo), P(b, lo), P(b, hi), P(a, hi)], n, [[0, lo], [L, lo], [L, hi], [0, hi]]); M.quad('base', [P(a, lo, .012), P(b, lo, .012), P(b, lo + .1, .012), P(a, lo + .1, .012)], n, [[0, 0], [L, 0], [L, 1], [0, 1]], false);
    }
    // closed doors: frame, leaf, handle and a plain name plate without a name
    for (const [ax, w, p, wd, f, side] of D.doors) {
      const W = Math.min(wd * K, 1.9), v = (ax ? X : Z)(w), u = (ax ? Z : X)(p), B = (m, a, y, o, ww, h, d) => ax ? M.box(m, v + side * o, y, u + a, d, h, ww) : M.box(m, u + a, y, v + side * o, ww, h, d), two = W > 1.4, n = two ? 2 : 1; if (f < 2 && inHall(...(ax ? [w + side * 1.2, p] : [p, w + side * 1.2]))) { hallDoor(B, W, f); continue; }
      B('frame', 0, f, .02, W + .1, 2.19, .05); for (let i = 0; i < n; i++) { const lw = W / n - .03, o = two ? (i - .5) * W / 2 : 0, e = two ? (i ? -1 : 1) : 1; B(wd > 13 ? 'steel' : 'wood', o, f + .01, .045, lw, 2.11, .03); B('metal', o + e * (lw / 2 - .1), f + 1, .085, .12, .025, .05); }
    }
    for (const [x, y, wd, f, nx, ny] of D.sdoors) {   // and the ones in slanted walls
      const W = wd * K, B = (m, a, h0, o, w, h, d) => M.beam(m, X(x) - ny * a + nx * o, h0, Z(y) + nx * a + ny * o, w, h, d, [-ny, nx]);
      B('frame', 0, f, .02, W + .1, 2.19, .05); B('wood', 0, f + .01, .045, W - .03, 2.11, .03); B('metal', W / 2 - .115, f + 1, .085, .12, .025, .05);
    }
    // ceiling lights
    for (let y = 105; y < 1056; y += 12) for (let x = 45; x < 548; x += 12) { if ((Math.round((x - 45) / 12) + 2 * Math.round((y - 105) / 12)) % 5) continue; const r = at(x, y); if (!r || r[5] === CAVE.h || ![[-7, -4], [7, -4], [-7, 4], [7, 4]].every(([a, b]) => at(x + a, y + b)?.[5] === r[5]) || r[5] - r[4] < 2.3 || inHall(x, y)) continue; const a = X(x), b = Z(y), h = r[5] - .012; M.quad('lamp', [[a - .6, h, b - .3], [a + .6, h, b - .3], [a + .6, h, b + .3], [a - .6, h, b + .3]], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], false); }
    dressHall(M, X, Z, SUNK.FLOOR, 3.95, K); const n0 = M.things.length; upper(M, D, D.up, X, Z); upper3(M, D, D.top, X, Z); M.things.length = n0; draw4(M, D, D.last, X, Z);
    this.furnish(M, X, Z); { const n = M.solid.length; rooms2(this, M, X, Z); this.solid2 = M.solid.splice(n); rooms3(this, M, X, Z); this.solid3 = M.solid.splice(n); rooms4(this, M, X, Z); this.solid4 = M.solid.splice(n); hang4(M, X, Z); } this.pictures(g, X, Z); this.signs = this.plaques(g, X, Z); this.signs2 = this.plaques(g, X, Z, D.up, this.at2, ROOMS2); this.signs3 = this.plaques(g, X, Z, D.top, this.at3, ROOMS3); this.signs4 = this.plaques(g, X, Z, D.last, this.at4, ROOMS4); for (const [x, y, z, w, h, flat] of this.panes) { const o = new THREE.Mesh(flat ? new THREE.BoxGeometry(w, h, .02) : new THREE.BoxGeometry(.02, h, w), TINT); o.position.set(x, y, z); g.add(o); }
    const plain = (color, r = .85, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, ...more }), map = (t, r) => plain(0xffffff, r, { map: t }), F = 2.4;
    const mats = {
      ...hallMats(tex, speck, plain, map),
      wall: map(tex(256, 256, (q, w, h) => { q.fillStyle = '#d9d4c7'; q.fillRect(0, 0, w, h); speck(q, w, h, 5000, .018); }, true, 2), .92), base: plain(0x3c3a37, .7), riser: plain(0x8e887c), frame: plain(0x5a564f, .6), wood: map(tex(128, 256, (q, w, h) => { q.fillStyle = '#8a5f38'; q.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { q.fillStyle = `rgba(${i % 2 ? '50,28,10' : '190,140,90'},.12)`; q.fillRect(Math.random() * w, 0, 1 + Math.random() * 3, h); } }, 1), .55), steel: plain(0x767c80, .5, { metalness: .3 }), metal: plain(0xa9adb0, .3, { metalness: .85 }), hazard: map(tex(64, 64, (q, w, h) => { q.fillStyle = '#e2b21c'; q.fillRect(0, 0, w, h); q.fillStyle = '#1b1b1b'; for (let i = -1; i < 2; i++) { q.beginPath(); q.moveTo(i * 64, 64); q.lineTo(i * 64 + 32, 64); q.lineTo(i * 64 + 96, 0); q.lineTo(i * 64 + 64, 0); q.fill(); } }, .3), .6), lift: plain(0xb9bdc0, .28, { metalness: .8 }), plate: plain(0x25486e, .5),
      tile: map(tex(512, 512, (q, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const l = 176 + ((i * 7 + j * 5) % 4) * 5; q.fillStyle = `rgb(${l},${l - 5},${l - 16})`; q.fillRect(i * 128, j * 128, 128, 128); } speck(q, w, h, 9000, .06); q.strokeStyle = '#8f8a7d'; q.lineWidth = 2; for (let i = 0; i <= 4; i++) { q.strokeRect(i * 128, -5, 0, 600); q.strokeRect(-5, i * 128, 600, 0); } }, F), .38),
      carpet: map(tex(256, 256, (q, w, h) => { q.fillStyle = '#4c5a6b'; q.fillRect(0, 0, w, h); speck(q, w, h, 16000, .09); }, 1.2), .98),
      ceiling: map(tex(256, 512, (q, w, h) => { q.fillStyle = '#e9e7df'; q.fillRect(0, 0, w, h); speck(q, w, h, 2600, .1); q.strokeStyle = '#c9c7bf'; q.lineWidth = 7; q.strokeRect(0, 0, w, h); }), .95),
      pane: plain(0xbfd6de, .05, { metalness: .1, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false }), rug: plain(0x6b3a2e, 1), rugline: plain(0xc9a36a, 1), felt: plain(0x3b4048, 1), boothlamp: plain(0xffffff, 1, { emissive: 0xfff1da, emissiveIntensity: 0 }), dimlamp: plain(0xffffff, 1, { emissive: 0xffd9a8, emissiveIntensity: .8 }), lamp: plain(0xffffff, 1, { emissive: 0xfff6e4, emissiveIntensity: 2.6 }), table: plain(0x7a5a3c, .45), desk: plain(0xd8d5cc, .5), dark: plain(0x24272b, .6), chair: plain(0x2f4a68, .85), sofa: plain(0x37566f, .95), counter: plain(0x4a4c50, .35), cabinet: plain(0xb79a74, .6), leaf: plain(0x3d6b2f, .9), pot: plain(0x6d6a65, .8), screen: plain(0x0c1118, .2, { emissive: 0x2b62a8, emissiveIntensity: .5 }), white: plain(0xf4f4f0, .3) };
    mats.ceiling.map.wrapS = mats.ceiling.map.wrapT = THREE.RepeatWrapping; mats.ceiling.map.repeat.set(1 / .61, 1 / 1.22);
    for (const [k, b] of Object.entries(M.b)) {
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); G.setIndex(b.i);
      const m = mats[k]; if (!['lamp', 'screen', 'pane', 'dimlamp', 'boothlamp', 'gleam'].includes(k)) { m.emissive.copy(m.color); m.emissiveMap = m.map; this.glow.push(m); } const o = new THREE.Mesh(G, m); o.receiveShadow = true; o.castShadow = k === 'ceiling'; o.name = k; g.add(o);
    }
    { const L = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 6), mats.leaf, this.plants.length * 16), o = new THREE.Object3D(); mats.leaf.emissive.copy(mats.leaf.color); this.glow.push(mats.leaf); this.plants.forEach(([x, y, z], n) => { for (let i = 0; i < 16; i++) { const a = i * 2.4 + n, t = .25 + (i % 4) * .2; o.position.set(x + Math.cos(a) * t * .26, y + .16 + (i / 16) * .62, z + Math.sin(a) * t * .26); o.rotation.set(Math.sin(a) * t, -a, -Math.cos(a) * .2 - t * .9); o.scale.set(.055, .27, .02); o.updateMatrix(); L.setMatrixAt(n * 16 + i, o.matrix); } }); L.computeBoundingSphere(); g.add(L); }
    g.updateMatrixWorld(true); const v = new THREE.Vector3(), V = new Float32Array(M.sv.length); for (let i = 0; i < M.sv.length; i += 3) v.fromArray(M.sv, i).applyMatrix4(g.matrixWorld).toArray(V, i);
    physics.world.createCollider(RAPIER.ColliderDesc.trimesh(V, new Uint32Array(M.si)).setFriction(.8)); M.b = {}; M.sv = []; M.si = [];      // long lists, and the shapes have it all now
    this.lifts = new Lifts(this, mats, physics, THREE, RAPIER, Mesher);
    // doors that open. yaw 0: the doorway runs along x
    this.doorMats = mats; this.doorScene = scene; const add = (x, z, yaw, y, W, h, style, more = {}) => this.addDoor(x, z, yaw, y + D.base, W, h, style, mats, scene, more);
    for (const w of [...D.ways, ...D.up.ways]) { const [x0, y0, x1, y1] = flush(w, +(w.f === UP)), ax = x1 - x0 < y1 - y0, p = this.world((x0 + x1) / 2, (y0 + y1) / 2); add(p[0], p[1], -th + (ax ? Math.PI / 2 : 0), w.f, (ax ? y1 - y0 : x1 - x0) * K - .02, w.h || 2.13, w.style); if (w.hold) this.hold(this.doors.at(-1), w.s); this.mate(w, +(w.f === UP), mats, scene); }
    for (const w of D.top.ways) { const [x0, y0, x1, y1] = flush(w, 2), ax = x1 - x0 < y1 - y0, p = this.world((x0 + x1) / 2, (y0 + y1) / 2), flip = w.hinge === (ax ? -1 : 1); add(p[0], p[1], -th + (ax ? Math.PI / 2 : 0) + (flip ? Math.PI : 0), w.f, (ax ? y1 - y0 : x1 - x0) * K - .02, 2.13, w.style); if (w.hold) this.hold(this.doors.at(-1), flip ? -w.s : w.s); this.mate(w, 2, mats, scene); } hubDoors(this, add, th);
    doors4(this, D.last, add);
    for (const e of [-.975, .975]) add(-115.725 + e + .089, -137.07 + (-115.725 + 160.36) * .0288 + e * .0288 - 3.1, -th, 2.54, 1.84, 2.06, 'glass', { name: 'front' });
    add(...this.world(440.4, 570), Math.PI / 2 - th, 1.17, 1.8, 3.35, 'glass', { name: 'back', card: true }); add(-106.84, -198, Math.PI / 2, 1.15, 3.4, 3.0, 'roll', { name: 'slope', card: true, wide: 1.2 }); add(-73.97, -191.2, 0, 1.15, 1.0, 2.14, 'steel', { name: 'exit', out: [0, 1] }); add(...SUNK.DOOR_AT, Math.PI / 2 - th, SUNK.FLOOR + .005, 1.06, 2.14, 'steel', { name: 'west', card: true });
    add(...this.world(UPPER[0], UPPER[1]), -th, UP + .01, UPPER[2], 2.18, 'glass', { name: 'upper' }); add(...this.world(UPPER[0], INNER), -th, UP + .01, UPPER[2], 2.18, 'glass', { name: 'inner', card: true }); { const [x, z] = this.world(OUT[0], OUT[1]); add(x + Math.cos(th) * .4, z + Math.sin(th) * .4, Math.PI / 2 - th, UP + .01, 1.0, 2.16, 'steel', { name: 'stairs', out: [Math.cos(th), Math.sin(th)], sign: true }); }
    { const [bx, by] = this.booth, p = this.world(bx, by); add(p[0], p[1], -th, CAVE.f, .86, 2.07, 'glass', { name: 'booth' }); }
    this.dig(physics, scene); this.furniture(M, physics); this.solid = M.solid; for (const { block: b } of WELLS) if (b) this.solid.push([X(b[0]), Z(b[1]), X(b[2]), Z(b[3])]); this.plan(); this.badgeZ = this.badge.position.z; setCave(D); this.boothLamp = mats.boothlamp; this.boothAt = this.world(341.2, 136.2); g.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial && o.material !== TINT && !['lamp', 'dimlamp', 'screen', 'boothlamp'].includes(o.name)) mood(o.material); if (o.isMesh && o.name === 'lamp') mood(o.material, true); }); this.light(.5);
  }
  // Every piece of furniture is solid at the size you see it: tabletops, chairs, desks, shelves, screens. Anything standing on the floor counts up to chest height, so nobody ends up on top of it or inside it.
  furniture(M, physics) {
    const D = this.D, K = D.k, [ox, oz, th] = D.origin, c = Math.cos(th), s = Math.sin(th), q = { x: 0, y: Math.sin(-th / 2), z: 0, w: Math.cos(-th / 2) }; this.pieces = [];
    for (const [x, y, z, w, h, d, solid] of M.things) {
      const r = this.level(x / K + D.px[0], z / K + D.px[1], y + D.base + .02); if (!r) continue; const f = r[4], lo = y - f, hi = lo + h, big = Math.max(w, d), thin = Math.min(w, d); if (lo > 1.6 || hi < .34 || big < .28 || thin < .07 && h < .07) continue;   // rails have their own plain wall
      const stands = lo < 1.15 && thin > .11, a = stands ? 0 : Math.max(0, lo), b = stands ? Math.max(hi, 1.35) : hi; if (stands && !solid) (f > F4 - .1 ? this.solid4 : f > UP3 - .1 ? this.solid3 : f > UP - .1 ? this.solid2 : M.solid).push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
      const o = physics.world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, (b - a) / 2, d / 2).setTranslation(ox + x * c - z * s, f + D.base + (a + b) / 2, oz + x * s + z * c).setRotation(q).setFriction(.3)); if (hi < 1.45) physics.soft.add(o.handle); if (stands) this.pieces.push([x, z, w, d, f]);   // low things never push the camera about
    }
  }
  // Fire doors across the hallways stand open. You can close one; it stays closed until somebody needs to get through.
  // The other door of a stairwell (src/places/campus/stairsigns.js), in a narrow frame. The two of them open together.
  mate(w, f, mats, scene) {
    const r = hallSide(w, f); if (!r) return; const d = this.doors.at(-1), W = Math.max(r[2] - r[0], r[3] - r[1]) * this.D.k - .02, [x, z] = this.world((r[0] + r[2]) / 2, (r[1] + r[3]) / 2), c = Math.cos(d.yaw), s = Math.sin(d.yaw); this.addDoor(x, z, d.yaw, d.y, W - .13, 2.1, d.style, mats, scene, { mate: d }); d.mate = this.doors.at(-1);
    for (const [u, y, a, b] of [[-W / 2 + .03, 1.075, .08, 2.15], [W / 2 - .03, 1.075, .08, 2.15], [0, 2.135, W, .05]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, .09), mats.dark); o.position.set(x + c * u, d.y + y, z - s * u); o.rotation.y = d.yaw; o.receiveShadow = true; scene.add(o); }
  }
  hold(d, way) { d.hold = -way; d.want = -way; Object.defineProperty(d, 'left', { get: () => Infinity, set() {} }); }
  // Some rooms reach into the hillside. Cut them out of the ground: what you see, what you walk on, and its height.
  dig(physics, scene) {
    const T = physics.terrain, { x0, z0, cell, nx, nz } = T.g, D = this.D, old = T.heightAt.bind(T), pits = [];
    for (const f of [...D.flat, ...LIFTS.map(l => [l.car[0] - 1, l.car[1] - 1, l.ax ? l.wall[0] : l.car[2] + 1, l.ax ? l.car[3] + 1 : l.wall[0], l.f - .3])]) { let hit = false; for (let x = f[0]; !hit && x <= f[2]; x += Math.min(4, f[2] - f[0])) for (let y = f[1]; !hit && y <= f[3]; y += Math.min(4, f[3] - f[1])) hit = old(...this.world(x, y)) > D.base + f[4] - .04; if (hit) pits.push(f); }
    if (!pits.length) return;
    const outline = pits.map(f => { const e = .4, q = [[f[0] - e, f[1] - e], [f[2] + e, f[1] - e], [f[2] + e, f[3] + e], [f[0] - e, f[3] + e]].map(p => this.world(...p)); return { q, x0: Math.min(...q.map(p => p[0])), x1: Math.max(...q.map(p => p[0])), z0: Math.min(...q.map(p => p[1])), z1: Math.max(...q.map(p => p[1])) }; });
    { const q = SUNK.pitQuad(); outline.push({ q, x0: SUNK.PIT.x0, x1: SUNK.PIT.x1, z0: SUNK.PIT.z0, z1: SUNK.PIT.z1 }); }
    const outside = (poly, { q }) => {   // the parts of a polygon outside a rectangle
      const out = []; for (let i = 0; i < 4 && poly.length > 2; i++) { const [ax, az] = q[i], [bx, bz] = q[(i + 1) % 4], far = p => (p[0] - ax) * (bz - az) - (p[2] - az) * (bx - ax), o = [], n = []; for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length], u = far(a), v = far(b); (u > 0 ? o : n).push(a); if (u > 0 !== v > 0) { const t = u / (u - v), m = a.map((w, j) => w + (b[j] - w) * t); o.push(m); n.push(m); } } if (o.length > 2) out.push(o); poly = n; }
      return { out, rest: poly.length > 2 };
    };
    const geo = T.mesh.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, low = new Set(), near = [], cut = new Map(), V = k => [pos.getX(k), pos.getY(k), pos.getZ(k), nor.getX(k), nor.getY(k), nor.getZ(k)];
    const X0 = Math.min(...outline.map(o => o.x0)), X1 = Math.max(...outline.map(o => o.x1)), Z0 = Math.min(...outline.map(o => o.z0)), Z1 = Math.max(...outline.map(o => o.z1));
    for (let j = Math.max(0, Math.floor((Z0 - z0) / cell) - 2); j < Math.min(nz - 1, (Z1 - z0) / cell + 2); j++) for (let i = Math.max(0, Math.floor((X0 - x0) / cell) - 2); i < Math.min(nx - 1, (X1 - x0) / cell + 2); i++) { const k = j * nx + i; near.push([k, k + nx, k + 1], [k + 1, k + nx, k + nx + 1]); }
    for (const t of near) { let parts = [t.map(V)], hit = false; for (const o of outline) { if (t.every(k => pos.getX(k) < o.x0) || t.every(k => pos.getX(k) > o.x1) || t.every(k => pos.getZ(k) < o.z0) || t.every(k => pos.getZ(k) > o.z1)) continue; parts = parts.flatMap(p => { const r = outside(p, o); if (!r.rest) return [p]; hit = true; return r.out; }); } if (hit) { cut.set(t.join(), parts); for (const k of t) low.add(k); } }
    // the picture: drop the cut triangles and draw what is left of them
    const P = [], N = [], idx = geo.index.array, keep = []; for (let i = 0; i < idx.length; i += 3) if (!low.has(idx[i]) || !cut.has(`${idx[i]},${idx[i + 1]},${idx[i + 2]}`)) keep.push(idx[i], idx[i + 1], idx[i + 2]); geo.setIndex(keep);
    const fan = (poly, to, n) => { for (let i = 1; i < poly.length - 1; i++) for (const v of [poly[0], poly[i], poly[i + 1]]) { to.push(v[0], v[1], v[2]); n?.push(v[3], v[4], v[5]); } };
    for (const parts of cut.values()) for (const p of parts) fan(p, P, N);
    const rim = new THREE.BufferGeometry(); rim.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); rim.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); const m = new THREE.Mesh(rim, T.mesh.material); m.receiveShadow = true; scene.add(m);
    // the physics: sink the height field here, and lay the remaining ground over it as triangles
    const S = []; for (const t of near) { const c = cut.get(t.join()); if (c) for (const p of c) fan(p, S); else if (t.some(k => low.has(k))) fan(t.map(V), S); }
    const w = physics.world, H = new Float32Array(nx * nz); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const k = j * nx + i; H[i * nz + j] = low.has(k) ? Math.min(T.h[k], D.base - 3) : T.h[k]; }
    let field; w.forEachCollider(c => { if (c.shape.type === RAPIER.ShapeType.HeightField && Math.hypot(c.translation().x - T.g.x0 - T.w / 2, c.translation().z - T.g.z0 - T.d / 2) < .1) field = c; }); w.removeCollider(field, false);
    w.createCollider(RAPIER.ColliderDesc.heightfield(nz - 1, nx - 1, H, { x: (nx - 1) * cell, y: 1, z: (nz - 1) * cell }).setTranslation(x0 + T.w / 2, 0, z0 + T.d / 2).setFriction(.9));
    this.rim = w.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(S), Uint32Array.from({ length: S.length / 3 }, (_, i) => i)).setFriction(.9));
    T.heightAt = (x, z) => { const h = old(x, z); if (x < X0 || x > X1 || z < Z0 || z > Z1) return h; if (SUNK.inPit(x, z)) return SUNK.walkY(z); const [a, b] = this.toPlan(x, z), f = pits.find(r => a >= r[0] - .4 && a <= r[2] + .4 && b >= r[1] - .4 && b <= r[3] + .4); return f ? Math.min(h, D.base + f[4] - .45) : h; };
  }
  furnish(M, X, Z) {
    const F = 2.47, B = 1.15, box = (m, x, y, z, w, h, d, solid) => M.box(m, X(x), y, Z(z), w, h, d, solid);
    this.seats = []; this.chairs = []; const chair = (x, z, r, f, desk) => { if (!desk) this.chairs.push({ at: this.world(x, z), y: f + this.D.base, h: r + Math.PI - this.D.origin[2] }); if (desk) this.seats.push({ at: this.world(x, z), y: f + this.D.base, h: r + Math.PI - this.D.origin[2] }); const a = X(x), b = Z(z), s = Math.sin(r), c = Math.cos(r); M.solid.push([a - .24, b - .24, a + .24, b + .24]); M.box('chair', a, f + .43, b, .48, .08, .48); M.box('chair', a - s * .22, f + .55, b - c * .22, Math.abs(c) > .5 ? .46 : .06, .42, Math.abs(c) > .5 ? .06 : .46); M.box('dark', a, f, b, .07, .43, .07); M.box('dark', a, f, b, .5, .04, .5); };
    const table = (x, z, w, d, f, n, along) => { box('table', x, f + .7, z, w, .05, d); M.box('dark', X(x), f, Z(z), w * .7, .7, d * .5, true); const L = along ? d : w; for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const t = ((i + .5) / n - .5) * L / .0985, o = e * ((along ? w : d) / 2 + .32) / .0985; along ? chair(x + o, z + t, e > 0 ? -Math.PI / 2 : Math.PI / 2, f) : chair(x + t, z + o, e > 0 ? Math.PI : 0, f); } };
    const plant = (x, z, f) => { box('pot', x, f, z, .36, .4, .36, true); (this.plants ||= []).push([X(x), f + .4, Z(z)]); };
    table(153, 905, 1.7, 7.2, F, 8, true); box('screen', 153, F + 1.05, 851.3, 2.2, 1.2, .05); box('white', 185.9, F + .95, 905, .03, 1.2, 3.2);
    table(343, 938, 1.6, 4.4, F, 5, true); box('screen', 343, F + 1.05, 900, 1.7, .95, .05);
    // Shared rooms: open floor, and everybody has a desk of their own along a wall. Some have raised theirs to stand at it.
    let nth = 0; const station = (x, z, r, f, how) => { const { room, own, up: raise, dress, gear, look, extra, wide = 1.5 } = typeof how === 'string' ? { room: how } : how;   // r: the way you look when you work there, 0 is +z
      const s = Math.sin(r), c = Math.cos(r), up = raise ?? nth % 3 === 1, h = up ? 1.06 : .73, a = X(x), b = Z(z), W = wide, D = .75, part = (m, u, y, o, w, hh, d, solid) => M.box(m, a - c * u + s * o, y, b + s * u + c * o, Math.abs(c) > .5 ? w : d, hh, Math.abs(c) > .5 ? d : w, solid);   // u: to the right, o: towards the wall
      part('desk', 0, f + h, 0, W, .03, D); M.solid.push([a - (Math.abs(c) > .5 ? W : D) / 2, b - (Math.abs(c) > .5 ? D : W) / 2, a + (Math.abs(c) > .5 ? W : D) / 2, b + (Math.abs(c) > .5 ? D : W) / 2]);
      for (const e of [.15 - W / 2, W / 2 - .15]) { part('metal', e, f, 0, .07, .03, .66); part('metal', e, f + .03, .02, .075, .42, .075); part('steel', e, f + .45, .02, .05, h - .45, .05); } part('metal', 0, f + h - .06, .02, W - .3, .05, .05); part('dark', .5, f + h - .03, -.36, .12, .025, .03);
      nth++; const two = nth % 2, mine = own === 'paradox', faces = mine ? myDesk(this.group, a, f + h + .03, b, r, h + .03) : gear ? gear(this.group, a, f + h + .03, b, r) : []; if (mine) { const n = M.things.length; part('cabinet', UNIT.x, f + .04, -UNIT.z, UNIT.w - .01, UNIT.h - .07, UNIT.d - .01, true); M.things.length = n; } if (dress) { for (const e of EYES) faces.push([a - c * e + s * .153, f + h + .325 + LIFT, b + s * e + c * .153]); dressDesk(this.group, a, f, b, h, Z(838.5) - b, X(376) - a, X(414) - a); } else for (const e of mine || gear ? [] : two ? [-.3, .3] : [0]) { part('dark', e, f + h + .16, .17, .56, .33, .025); faces.push([a - c * e + s * .153, f + h + .325, b + s * e + c * .153]); part('dark', e, f + h + .03, .2, .04, .2, .03); part('dark', e, f + h + .03, .16, .2, .012, .14); } if (!mine && !gear) part('dark', 0, f + h + .03, -.14, .42, .015, .13); if (!mine && !gear) part('dark', .32, f + h + .03, -.14, .06, .025, .1); if (nth % 4 === 0 && !dress && !mine && !gear) part('white', -.55, f + h + .03, -.1, .08, .1, .08); if (nth % 4 === 2 && !dress && !mine && !gear) part('cabinet', .58, f + h + .03, .1, .2, .12, .26);
      const px = x - s * 7.2, pz = z - c * 7.2; if (!up) { chair(px, pz, r, f); } else part('dark', 0, f, -.66, .75, .015, .45);
      this.seats.push({ at: this.world(px, pz), y: f + this.D.base, h: r + Math.PI - this.D.origin[2], stand: up, room, own, look, desk: this.world(x, z) }); faces.forEach(([X_, y, Z_, more], side) => (this.faces ||= []).push({ x: X_, y, z: Z_, u: [-c, s], seat: this.seats.at(-1), side, ...more })); if (extra) nth--;      // src/computer/screens.js draws on these
    };
    const S_ = 0, N_ = Math.PI; this.station = station;
    // everybody sits with their back to the wall and looks into the room, over the screens
    station(207, 629, Math.PI / 2, F, { own: 'vortex', up: false });      // in the far corner, back to the end wall, looking at the door
    for (const x of [238, 263, 288]) station(x, 631.8, S_, F, 'east'); for (const x of [205, 230, 255, 304]) station(x, 660.7, N_, F, 'east');
    for (const [x, own] of [[389, 'vertex'], [414, 'pixel']]) station(x, 773.3, S_, F, { own, up: false }); for (const [x, own] of [[389, 'dot'], [414, 'quasar'], [439, 'nova'], [464, 'widget'], [489, 'ember']]) station(x, 826.2, N_, F, { own, up: false, dress: own === 'dot' });
    // the big table in the glass office, with a TV on the solid wall at the end of it, beside the glass
    table(470, 781, 4.0, 1.25, F, 5, false); box('dark', 501.6, F + .95, 775, .05, 1.22, 2.12); box('screen', 501.25, F + .99, 775, .03, 1.14, 2.04);
    // the glass meeting room: a meeting room with a glass wall to the glass office; Turing, the corner meeting room
    table(462, 733, 4.6, 1.25, F, 5, false); for (let i = 0; i < 5; i++) chair(498.6, 715.8 + i * 5.9, -Math.PI / 2, F); box('dark', 426, F + .95, 733, .05, 1.1, 1.92); box('screen', 426.3, F + .99, 733, .03, 1.02, 1.84); box('white', 480, F + .95, 712.8, 2.6, 1.15, .03);
    table(541, 643, 1.15, 2.5, F, 3, true); box('dark', 540, F + .85, 667.1, 2.5, 1.42, .05); box('screen', 540, F + .89, 666.8, 2.42, 1.34, .03); box('metal', 516.8, F + .83, 640, .05, .03, 2.3);   // Turing: a big TV on the right as you come in, a whiteboard by the door (drawn in pictures)
    // the east office, on the right as you come in: the long meeting table and its television
    table(326, 635.5, 3.4, 1.25, F, 4, false); box('dark', 350.6, F + .95, 636, .05, 1.22, 2.12); box('screen', 350.3, F + .99, 636, .03, 1.14, 2.04);
    box('white', 191.8, F + .95, 646, .03, 1.2, 2.4);
    box('table', 421, F + .42, 640, .9, .04, .9); box('dark', 421, F, 640, .5, .42, .5, true); chair(421, 631, 0, F); chair(429, 641, -Math.PI / 2, F); chair(413, 641, Math.PI / 2, F); box('table', 403, F + .72, 616, .8, .04, .8); box('dark', 403, F, 616, .08, .72, .08, true); box('dark', 403, F, 616, .5, .03, .5); chair(395.5, 616, Math.PI / 2 + Math.PI, F); chair(410.5, 616, Math.PI / 2, F);
    box('cabinet', 296.5, F, 822, .62, .88, 2.9, true); box('counter', 296.4, F + .88, 822, .66, .04, 2.95); box('cabinet', 298, F + 1.45, 822, .34, .7, 2.9); { const { vend, fridge, north } = KITCHEN.first; for (const [[x, w], h, d] of [[vend, 1.78, .74], [fridge, 1.68, .56]]) box('dark', x, F + .07, north + (.04 + d / 2) / this.D.k, w - .04, h - .07, d, true); } table(260, 825, 1.5, .85, F, 2, false); box('dark', 296.8, F + .92, 829, .3, .32, .22); box('metal', 296.2, F + .921, 815, .42, .012, .56); box('dark', 296, F + .934, 815, .32, .002, .46); box('steel', 298.9, F + .92, 815, .03, .26, .03); box('steel', 297.9, F + 1.17, 815, .2, .025, .03);
    // reception: a glazed room straight ahead of the front doors, with a counter through the glass and a slot to pass things
    const GF = 1024, GW = 122.9, wide = (188 - GW) * .0985, mx = (188 + GW) / 2, SLOT = 146, g0 = F + 1.08, top = 5 - g0;
    box('cabinet', mx, F, GF, wide, 1.02, .1, true); box('counter', mx, F + 1.02, GF, wide, .05, .62, true); for (const z of [971.5, 988.5, 1006, 1023.6]) box('dark', GW, F, z, .06, 2.53, .06); box('dark', GW, F, 997.5, .05, .1, 5.2, true); box('dark', GW, F + 2.1, 997.5, .05, .05, 5.2);
    const gx = (a, b, y, h) => M.box('pane', (X(a) + X(b)) / 2, y, Z(GF), X(b) - X(a), h, .02, true), S0 = SLOT - 2.6, S1 = SLOT + 2.6;   // the slot is half a metre wide and 14 cm high
    gx(GW, S0, F + 1.07, top); gx(S1, 188, F + 1.07, top); gx(S0, S1, F + 1.21, top - .13); M.box('pane', X(GW), F + .1, (Z(971) + Z(GF)) / 2, .02, 2.43, Z(GF) - Z(971), true);
    for (const x of [GW, S0, S1, 167, 187.6]) box('dark', x, F + 1.07, GF, .04, top, .05); box('dark', SLOT, F + 1.2, GF, .52, .03, .05); box('dark', mx, 4.96, GF, wide, .04, .06);
    for (let a = 0; a < 7; a++) box('metal', SLOT, F + 1.5 + a * .025, GF, .26 - Math.abs(a - 3) * .05, .01, .045);   // speaking vent
    box('desk', SLOT, F + .72, 1017.2, 2.6, .04, .75); box('cabinet', SLOT - 11, F, 1017.2, .45, .72, .7, true); box('cabinet', SLOT + 11, F, 1017.2, .45, .72, .7, true);
    box('dark', SLOT + 5, F + .76, 1017.5, .22, .02, .2); box('dark', SLOT + 5, F + .78, 1017.8, .05, .16, .04); box('dark', SLOT + 5, F + .92, 1017.8, .58, .36, .03); M.box('screen', X(SLOT + 5), F + .94, Z(1017.8) - .02, .54, .32, .01); box('dark', SLOT + 5, F + .76, 1013.8, .42, .02, .14); box('dark', SLOT + 8.6, F + .76, 1013.8, .06, .03, .1); box('white', SLOT - 5, F + .76, 1016, .22, .02, .3);
    chair(SLOT + 3, 1008, Math.PI, F); box('cabinet', 183.5, F, 990, .5, 1.3, 2.4, true); box('table', 135, F + .42, 985, .9, .04, .9); box('dark', 135, F, 985, .5, .42, .5, true);
    box('sofa', 171, F + .06, 1052, 1.75, .36, .78, true); box('sofa', 171, F + .4, 1055.2, 1.75, .48, .2, true); for (const e of [-1, 1]) { box('sofa', 171 + e * 8.2, F + .4, 1052, .17, .22, .78, true); box('sofa', 171 + e * 3.7, F + .42, 1051, .7, .07, .56); box('dark', 171 + e * 7.5, F, 1052, .06, .06, .6); } this.desk = { at: this.world(SLOT, 1029.5), y: F + .02 };
    { const b = this.badge = new THREE.Mesh(new THREE.BoxGeometry(.09, .008, .13), new THREE.MeshStandardMaterial({ color: 0x2b6cb8, emissive: 0x2b6cb8, emissiveIntensity: .3 })); b.position.set(X(SLOT), F + 1.076, Z(GF) - .16); this.group.add(b); }
    for (const p of [[127, 975], [184.5, 975], [186.5, 1052], [99, 972], [428, 670], [195, 670]]) plant(...p, F); plant(405, 508.5, B); table(530, 443, .8, 1.6, B, 2, true); box('white', 529, B + .75, 440, .2, .012, .2); box('chair', 531.5, B + .75, 446, .07, .1, .07);   // the break room: a lunch table by the counter
    for (const [x, z] of [[238, 160], [238, 200], [238, 240], [276, 160], [276, 200], [276, 240]]) { box('desk', x, B + .88, z, 2.8, .05, .9); M.box('steel', X(x), B, Z(z), 2.6, .88, .75, true); box('dark', x - 8, B + .93, z, .5, .45, .4); box('screen', x + 8, B + .98, z, .5, .34, .04); box('metal', x, B + .93, z, .3, .6, .3); }
    this.kit = { box, chair, table, plant }; this.fittings(M, X, Z, box);
    this.lab(M, X, Z, box, chair, table, plant, B);
  }
  // The two big shared rooms of the back wing: desks in groups with people around them, and the high bay with its benches.
  lab(M, X, Z, box, chair, table, plant, B) {
    furnishCave(this, M, X, Z, box, this.station, plant, chair); cavePieces(this, M, X, Z);
    for (const x of [252, 280]) { box('counter', x, B + .88, 420, 2.0, .05, .9); M.box('steel', X(x), B, Z(420), 1.9, .88, .8, true); box('metal', x - 5, B + .93, 420, .45, .35, .4); box('screen', x + 5, B + .95, 419, .5, .34, .04); box('dark', x + 5, B + .93, 422, .4, .015, .13); }
    for (const z of [440, 463, 486]) for (const y of [0, .62, 1.24]) { box('steel', 303, B + y, z, .55, .05, 1.8, y === 0); box(y ? 'cabinet' : 'hazard', 303, B + y + .05, z - 4, .4, .38, .5); box('white', 303, B + y + .05, z + 4, .4, .3, .6); }
    box('cabinet', 226, B, 489, 1.2, .9, 1.1, true); box('cabinet', 240, B, 490, 1.0, .7, .9, true); box('cabinet', 226, B + .9, 489, .8, .6, .8); box('hazard', 268, B + .01, 440, 5.2, .01, .08); box('hazard', 268, B + .01, 464, 5.2, .01, .08);
    // a radar dish on a stand, in for repair
    box('steel', 270, B, 452, 1.1, .12, 1.1, true); box('steel', 270, B, 452, .24, 1.5, .24, true); { const pts = []; for (let i = 0; i <= 14; i++) { const r = i / 14 * 1.05; pts.push(new THREE.Vector2(Math.max(r, .001), r * r * .28)); } const m = new THREE.MeshStandardMaterial({ color: 0xdfe1df, roughness: .5, side: THREE.DoubleSide, emissive: 0xdfe1df }), d = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), m), a = new THREE.Mesh(new THREE.CylinderGeometry(.02, .05, .62, 10), m); a.position.y = .4; d.add(a); d.position.set(X(270), B + 1.75, Z(452)); d.rotation.set(.75, 0, .5); d.castShadow = true; this.group.add(d); this.glow.push(m); }
  }
  // Things the plan shows built in: columns, the glazed entry, the coffee counter, sinks and the drinking fountain.
  fittings(M, X, Z, box) {
    const F = 2.47, B = 1.15, post = (x, y, f, top, w = .46, d = .46) => box('wall', x, f, y, w, top - f, d, true); post(97.6, 898, F, 5, .32); post(97.6, 992, F, 5, .32); post(377.6, 804.5, F, 5, .32); post(470, 804.5, F, 5); post(284, 805.4, F, 5, .46, .28); post(403, 209.5, B, CAVE.h); post(118.5, 1040.5, F, 4.78, .4, .4); post(156.5, 1040.5, F, 4.78, .4, .4);
    // the glazed entry just inside the front doors, its inner doors slid open, and the slanted glass beside it
    const y0 = F, pane = (xa, ya, xb, yb, top = ya < 900 ? 5 : 4.78) => { const dx = X(xb) - X(xa), dz = Z(yb) - Z(ya), L = Math.hypot(dx, dz), u = [dx / L, dz / L], x = (X(xa) + X(xb)) / 2, z = (Z(ya) + Z(yb)) / 2; M.beam('pane', x, y0 + .1, z, L, top - y0 - .1, .02, u, true); for (const [y, h] of [[y0, .1], [y0 + 2.2, .06], [top - .05, .05]]) M.beam('dark', x, y, z, L, h, .06, u); for (const e of [-1, 1]) M.box('dark', x + u[0] * e * L / 2, y0, z + u[1] * e * L / 2, .06, top - y0, .06); };
    pane(425.7, 759, 433.4, 759); for (let i = 0; i < 4; i++) pane(444.6 + i * 14.3, 759, 444.6 + (i + 1) * 14.3, 759); for (const [a, b] of [[712.7, 728.5], [728.5, 744.3], [753.7, 756.9]]) pane(504.6, a, 504.6, b, 5);
    pane(118.5, 1043, 118.5, 1057); pane(156.5, 1043, 156.5, 1057); pane(97.5, 1057, 110.5, 1041); pane(110.5, 1041, 116.4, 1041); M.box('pane', (X(120.5) + X(154.5)) / 2, y0 + 2.26, Z(1040.5), X(154.5) - X(120.5), 4.78 - y0 - 2.26, .02); M.box('dark', (X(120.5) + X(154.5)) / 2, y0 + 2.2, Z(1040.5), X(154.5) - X(120.5), .06, .08); M.box('dark', X(137.5), y0, Z(1040.5), .08, 2.2, .08, true);
    // coffee counter
    box('cabinet', 508.3, B, 449.5, .62, .88, 2.55, true); box('counter', 508.4, B + .88, 449.5, .68, .04, 2.6); box('cabinet', 506.6, B + 1.45, 449.5, .3, .7, 2.6); box('lift', 508.4, B, 434.2, .62, 1.75, .5, true); box('dark', 508, B + .92, 442, .3, .38, .3); box('metal', 508.6, B + .925, 453, .4, .012, .5);
    // lab sink, drinking fountain
    box('cabinet', 243.5, B, 273.4, 1.3, .9, .78, true); box('metal', 243.5, B + .9, 273.4, .8, .03, .45); for (const [y, h] of [[458.5, .9], [464, .74]]) {   // steel panel down to the floor, a basin on a bracket, a spout
      box('lift', 411.35, B, y, .05, h + .5, .46); box('steel', 412.5, B, y, .18, h - .2, .3, true); box('lift', 413, B + h - .2, y, .34, .2, .44); box('dark', 413.1, B + h + .001, y, .24, .004, .32); box('metal', 412.1, B + h, y - 1.2, .03, .1, .03); box('metal', 412.5, B + h + .09, y - 1.2, .1, .025, .03); box('metal', 414.8, B + h - .13, y, .015, .06, .2); }
    // the lounge outside the east office looks out over the elevator hall: a railing, a column and nothing else in between
    { const a = 391.4, b = 432, z = 607.9, w = (b - a) * .0985, m = (a + b) / 2; box('metal', m, F + 1.04, z, w, .05, .06); for (const y of [.12, .35, .58, .81]) box('metal', m, F + y, z, w, .022, .022); for (let i = 0; i <= 4; i++) box('metal', a + .3 + (b - a - .6) * i / 4, F, z, .045, 1.05, .045); M.wall3([X(a), Z(z)], [X(b), Z(z)], F, F + 1.1); M.solid.push([X(a), Z(z) - .05, X(b), Z(z) + .05]); post(424.3, 619, F, 5, .5, .9); }
    // the loading dock shutter, seen from inside
    box('steel', 283.5, B, 497.1, 3.5, 3.0, .06); for (let i = 0; i < 14; i++) box('metal', 283.5, B + .1 + i * .21, 496.7, 3.44, .02, .02); box('frame', 283.5, B + 3.0, 496.6, 3.8, .34, .14);
  }
  // A plaque beside every door, on whichever side of it has wall to hang on.
  plaques(g, X, Z, D = this.D, at = this.at, nums = ROOMS) {
    const K = this.D.k, up = D !== this.D, named = key => up ? nums[key] && (Array.isArray(nums[key]) ? nums[key] : [nums[key], D.signs[key][0]]) : nums[key], list = [], S = .3, put = (x, y, half, f, n) => {
      const key = `${+x.toFixed(2)},${+y.toFixed(2)}`, s = D.signs[key]; if (!s) return; if (s[1]) n = s[1]; const [a, b] = n, t = [-b, a], clear = o => [-1.4, 0, 1.4].every(e => { const u = x + t[0] * (o + e), v = y + t[1] * (o + e); return at(u + a * 3, v + b * 3) && !at(u - a * .4, v - b * .4); }) && !D.ways.some(w => Math.hypot((w.r[0] + w.r[2]) / 2 - x - t[0] * o, (w.r[1] + w.r[3]) / 2 - y - t[1] * o) < 5) && !D.doors.some(d => { const [u, v] = d[0] ? [d[1], d[2]] : [d[2], d[1]]; return Math.hypot(u - x - t[0] * o, v - y - t[1] * o) < d[3] / 2 + 1.7; });
      const o = [half + 2.6, -half - 2.6, half + 4, -half - 4].find(clear) ?? half + 2.6; let e = 0; while (e < 14 && !at(x + t[0] * o + a * (e + .6), y + t[1] * o + b * (e + .6))) e += .5; if (e >= 14) e = 0;      // beside a door set back into the wall, the sign hangs out on the hallway
      const over = !up && x < 90 && y > 1045, q = over ? 0 : o;      // two doors in one tight corner of the front lobby: their signs go on the doors
      list.push({ key, x: X(x + t[0] * q + (over ? 0 : a * e)) + a * (over ? .075 : .016), z: Z(y + t[1] * q + (over ? 0 : b * e)) + b * (over ? .075 : .016), y: f + (over ? 1.62 : 1.5), n, text: named(key) || ['', s[0]] });
    };
    for (const [ax, w, p, wd, f, side] of D.doors) ax ? put(w, p, wd / 2, f, [side, 0]) : put(p, w, wd / 2, f, [0, side]);
    for (const { r, f } of D.ways) { const s = D.signs[`${+((r[0] + r[2]) / 2).toFixed(2)},${+((r[1] + r[3]) / 2).toFixed(2)}`]; if (!s) continue; const [a, b] = s[1], cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2, wide = a ? r[3] - r[1] : r[2] - r[0], thick = (a ? r[2] - r[0] : r[3] - r[1]) / 2; const n = list.length; D.signs[`${+(cx + a * thick).toFixed(2)},${+(cy + b * thick).toFixed(2)}`] ||= s; const k = `${+cx.toFixed(2)},${+cy.toFixed(2)}`; put(cx + a * thick, cy + b * thick, wide / 2, f, s[1]); if (list[n]) { list[n].key = k; if (named(k)) list[n].text = named(k); } }
    for (const [x, y, wd, f, nx, ny] of D.sdoors || []) { const key = `${x},${y}`, s = D.signs[key], o = wd / 2 + 2.4; if (s) list.push({ key, x: X(x - ny * o) + nx * .016, z: Z(y + nx * o) + ny * .016, y: f + 1.5, n: [nx, ny], text: named(key) || ['', s[0]] }); }
    const cells = [...new Map(list.map(l => [l.text.join('|'), l])).values()], cell = new Map(cells.map((l, i) => [l.text.join('|'), i])), C = 8, R = Math.ceil(cells.length / C), cw = 256, ch = 176, p = [], n = [], u = [], ix = [];
    const t = small(tex(C * cw, R * ch, (q, w, h) => { q.textAlign = 'center'; q.textBaseline = 'middle'; cells.forEach(({ text: [num, name] }, i) => { const x = i % C * cw, y = Math.floor(i / C) * ch, m = x + cw / 2; q.fillStyle = '#25486e'; q.fillRect(x, y, cw, ch); q.fillStyle = '#fff'; const words = name.split(' '), lines = ['']; q.font = `${num ? '500 27' : '700 38'}px Arial`; for (const v of words) { const e = lines.length - 1, l = lines[e] ? lines[e] + ' ' + v : v; if (q.measureText(l).width > cw - 24 && lines[e]) lines.push(v); else lines[e] = l; } if (num) { q.font = '700 82px Arial'; q.fillText(num, m, y + (lines[0] ? 62 : ch / 2), cw - 24); q.font = '500 27px Arial'; } lines.forEach((l, k) => q.fillText(l, m, num ? y + 122 + k * 30 : y + ch / 2 + (k - (lines.length - 1) / 2) * 44, cw - 16)); }); }), 'R8'); t.colorSpace = THREE.NoColorSpace;
    list.forEach(({ x, y, z, n: [a, b], text }) => { const i = cell.get(text.join('|')), H = S * ch / cw, o = p.length / 3, r = [b * S / 2, -a * S / 2]; for (const [e, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(x + r[0] * e, y + v * H, z + r[1] * e); n.push(a, 0, b); u.push((i % C + (e + 1) / 2) / C, 1 - (Math.floor(i / C) + 1 - v) / R); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); G.setIndex(ix); const m = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .25, side: THREE.DoubleSide })); m.name = 'plaques';
    // white letters on one blue: a single channel says how white, the two colors are known here
    const both = k => `pow(mix(vec3(.1451,.2824,.4314),vec3(1.),clamp((texture2D(${k}).r-.1451)/.8549,0.,1.)),vec3(2.2))`; m.material.customProgramCacheKey = () => 'plaques'; m.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `diffuseColor.rgb*=${both('map,vMapUv')};`).replace('#include <emissivemap_fragment>', `totalEmissiveRadiance*=${both('emissiveMap,vEmissiveMapUv')};`); }; g.add(m); return list;
  }
  // A small map of where the rooms are, so that the grass knows to stay out.
  rooms() {
    const W = 200, H = 366, C = 3, d = new Uint8Array(W * H), line = (n, e) => Float64Array.from({ length: n }, (_, i) => (i + .5) * C + e); for (const [a, b] of [[0, 0], [-3, 0], [3, 0], [0, -3], [0, 3]]) cover(this.D.flat, line(W, a), line(H, b), 255, d); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (!d[j * W + i] && SUNK.inPit(...this.world((i + .5) * C, (j + .5) * C))) d[j * W + i] = 255;
    const t = new THREE.DataTexture(d, W, H, THREE.RedFormat); t.needsUpdate = true; const [ox, oz, th] = this.D.origin, K = this.D.k, c = Math.cos(th), s = Math.sin(th), [px, py] = this.D.px; return { t, x: new THREE.Vector3(c, s, -ox * c - oz * s).divideScalar(K * C * W).add(new THREE.Vector3(0, 0, px / C / W)), y: new THREE.Vector3(-s, c, ox * s - oz * c).divideScalar(K * C * H).add(new THREE.Vector3(0, 0, py / C / H)) };
  }
  // People inside ease apart instead of walking through each other, as long as there is floor to step onto.
  apart(p, others, dt, speed = .9) {
    const clear = (x, z) => { const [a, b] = this.toPlan(x, z); return [[0, 0], [2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2]].every(([u, v]) => this.level(a + u, b + v, p.y)) && (this.free(a, b, f) || !this.free(...this.toPlan(p.x, p.z), f)); }, f = +(p.y - this.D.base > UP - .6) + +(p.y - this.D.base > UP3 - .6) + +(p.y - this.D.base > F4 - .6);   // from inside a tight doorway, any step that stays off the walls will do
    for (const o of others) { const x = p.x - o.x, z = p.z - o.z, r = Math.hypot(x, z); if (r > .68 || r < .001 || Math.abs(p.y - o.y) > 1) continue; const k = Math.min(speed * dt, (.68 - r) * .5), X = x / r, Z = z / r; for (const [a, b] of [[X - Z * .5, Z + X * .5], [X, Z], [Math.sign(X) * +(Math.abs(X) > Math.abs(Z)), Math.sign(Z) * +(Math.abs(Z) >= Math.abs(X))]]) if (clear(p.x + a * k, p.z + b * k)) { p.x += a * k; p.z += b * k; break; } }
  }
  // Somebody explained something here and left it up.
  whiteboard() {
    return tex(1024, 512, (q, w, h) => {
      q.fillStyle = '#f6f7f5'; q.fillRect(0, 0, w, h); q.lineCap = q.lineJoin = 'round'; q.textBaseline = 'middle'; const ink = { k: '#23272e', b: '#1f56b8', r: '#c02a2a', g: '#1d7f45' }, wob = () => (Math.random() - .5) * 3, pen = (c, l = 4) => { q.strokeStyle = q.fillStyle = ink[c]; q.lineWidth = l; }, line = (...p) => { q.beginPath(); p.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](x + wob(), y + wob())); q.stroke(); }, text = (s, x, y, z = 24, a = 'center') => { q.font = `600 ${z}px "Marker Felt", "Comic Sans MS", cursive`; q.textAlign = a; q.fillText(s, x, y); };
      const arrow = (a, b, c, d) => { line([a, b], [c, d]); const t = Math.atan2(d - b, c - a); for (const e of [-.5, .5]) line([c, d], [c - 13 * Math.cos(t + e), d - 13 * Math.sin(t + e)]); }, box = (s, x, y, W, H, c) => { pen(c); line([x, y], [x + W, y], [x + W, y + H], [x, y + H], [x, y]); text(s, x + W / 2, y + H / 2); };
      pen('k'); text('Data pipeline', 36, 36, 30, 'left'); line([36, 56], [226, 54]); ['Sensor', 'Ingest', 'Clean', 'Model', 'Map'].forEach((s, i) => { box(s, 36 + i * 128, 84, 98, 58, i === 3 ? 'r' : 'b'); if (i < 4) { pen('k', 3); arrow(137 + i * 128, 113, 160 + i * 128, 113); } }); pen('g', 3); line([597, 146], [597, 178], [213, 178]); arrow(213, 178, 213, 148); text('retrain weekly', 405, 196, 21);
      const L = [3, 5, 5, 2], P = L.map((n, i) => Array.from({ length: n }, (_, j) => [80 + i * 96, 350 + (j - (n - 1) / 2) * 46])); pen('k', 1.3); for (let i = 0; i < 3; i++) for (const a of P[i]) for (const b of P[i + 1]) line(a, b); P.forEach((c, i) => c.forEach(([x, y]) => { q.beginPath(); q.arc(x, y, 13, 0, 7); q.fillStyle = '#f6f7f5'; q.fill(); pen(i === 3 ? 'r' : 'b', 3.5); q.stroke(); })); pen('k'); text('x', 42, 350, 26); text('y', 402, 350, 26);
      pen('k'); arrow(470, 470, 470, 250); arrow(470, 470, 700, 470); text('loss', 505, 252, 22); text('epoch', 690, 490, 20); const curve = (c, k, up) => { pen(c); line(...Array.from({ length: 14 }, (_, i) => [478 + i * 16, 446 - 170 * Math.exp(-i / k) - up * Math.max(0, i - 7) ** 1.6])); }; curve('b', 2.6, 0); curve('r', 3.4, 2.4); text('stop here!', 640, 330, 20); arrow(622, 345, 598, 410);
      pen('b'); q.beginPath(); q.arc(870, 330, 74, 0, 7); q.stroke(); pen('g', 3); line([830, 300], [858, 286], [874, 306], [852, 334], [828, 326], [830, 300]); line([884, 346], [914, 336], [918, 366], [892, 380], [884, 346]); q.setLineDash([9, 9]); pen('k', 3); q.beginPath(); q.ellipse(870, 330, 132, 48, -.5, 0, 7); q.stroke(); q.setLineDash([]); box('', 966, 246, 24, 20, 'r'); line([950, 256], [964, 256]); line([992, 256], [1006, 256]); text('swath', 940, 214, 22); pen('k'); text('E = \u03c3T\u2074', 862, 60, 34); text('\u0394t \u2248 98 min', 862, 108, 26); pen('r'); text('DO NOT ERASE', 868, 468, 26); line([768, 446], [968, 446], [968, 490], [768, 490], [768, 446]);
      q.strokeStyle = '#a9adb0'; q.lineWidth = 12; q.strokeRect(0, 0, w, h);
    });
  }
  pictures(g, X, Z) {   // drawn here, so there is nothing to license: storms, rain maps, star fields and the way-finding signs
    const wall = (t, w, h, x, y, yy, n, lit = .25) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: lit })); o.position.set(X(x) + n[0] * .03, yy, Z(y) + n[1] * .03); o.rotation.y = Math.atan2(n[0], n[1]); g.add(o); return o; };
    const art = k => tex(384, 256, (q, w, h) => { const R = Math.random; q.fillStyle = ['#0a1c33', '#10263a', '#05060d'][k]; q.fillRect(0, 0, w, h);
      if (k === 0) for (let i = 0; i < 900; i++) { const a = i * .045 + (i % 2) * Math.PI, r = 6 + i * .16; q.fillStyle = `rgba(240,246,255,${.35 - i * .0003})`; q.beginPath(); q.arc(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r * .72, 3 + R() * 7, 0, 7); q.fill(); }
      if (k === 1) for (let i = 0; i < 46; i++) { const x = R() * w, y = R() * h, r = 12 + R() * 34; for (const [c, e] of [['#1d8f3c', 1], ['#e8d22a', .62], ['#e0542a', .34], ['#c2189a', .14]]) { q.globalAlpha = .55; q.fillStyle = c; q.beginPath(); q.ellipse(x, y, r * e, r * e * .6, .6, 0, 7); q.fill(); } q.globalAlpha = 1; }
      if (k === 2) { for (let i = 0; i < 500; i++) { q.fillStyle = `rgba(255,${220 + R() * 35},${190 + R() * 65},${R()})`; q.fillRect(R() * w, R() * h, 1 + R() * 1.6, 1 + R() * 1.6); } const G = q.createRadialGradient(w * .55, h * .5, 4, w * .55, h * .5, 120); G.addColorStop(0, '#ffd9a0cc'); G.addColorStop(.3, '#b04a8a66'); G.addColorStop(1, '#0000'); q.fillStyle = G; q.fillRect(0, 0, w, h); }
      q.strokeStyle = '#14161a'; q.lineWidth = 12; q.strokeRect(0, 0, w, h); });
    const arts = [0, 1, 2, 0, 1, 2].map(art); let k = 0;
    for (const [ax, w, p, q, lo, hi, side, kind] of this.D.segs) { if (kind !== 'w' || hi - lo < 2.3 || q - p < 30) continue; const busy = this.D.doors.filter(d => d[0] === ax && Math.abs(d[1] - w) < 4).map(d => [d[2], d[3] / 2 + 3]); for (let t = p + 14; t < q - 12; t += 42) if (busy.every(([c, r]) => Math.abs(c - t) > r + 9) && !this.D.ways.some(o => { const c = [(o.r[0] + o.r[2]) / 2, (o.r[1] + o.r[3]) / 2]; return Math.abs(c[ax ? 0 : 1] - w) < 6 && Math.abs(c[ax ? 1 : 0] - t) < 22; })) { const x = ax ? w : t, y = ax ? t : w; if (WELLS.some(({ r, n }) => n && x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]) || x > 38 && x < 98 && y > 918 && y < 930 || x > 435 && x < 445 || !ax && w === 804 && x > 243 && x < 270 || ax && w === 300 && y > 804 && y < 839 || y > 1050 || x < 312 && x > 210 && y < 280 || x > 214 && x < 308 && y > 385 && y < 500 || x > 462 && x < 550 && y > 465 && y < 502 || x > 110 && x < 122 && y > 965 || hi < 5 && inHall(ax ? w + side * 1.2 : t, ax ? t : w + side * 1.2) || x === 505 && y > 430 && y < 464 || x === 409.5 || x === 502 && y < 789 || x > 334 && x < 354 && y < 130 || x === 436 || x === 425.5 || x === 516.5 || x === 351 || y === 838.5 && x < 412 || y === 712.5 && x > 440) continue; wall(arts[k++ % 6], 1.3, .87, x, y, lo + (hi - lo > 4 ? 2.75 : 1.6), ax ? [side, 0] : [0, side]); } }
    const sign = (s, bg = '#25486e') => tex(512, 128, (q, w, h) => { q.fillStyle = bg; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; q.font = '700 64px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(s, w / 2, h / 2 + 4, w - 30); });
    wall(sign('Elevators  <'), 1.2, .26, 117.5, 936, 4.76, [-1, 0]); wall(sign('Elevators'), .9, .2, 66, 924, 4.84, [0, 1]); wall(sign('Reception', '#1d2329'), 1.5, .36, 160, 1024.4, 4.66, [0, 1]); wall(sign('Loading dock'), 1.3, .2, 362, 516, 3.72, [1, 0]); wall(sign('Stairs'), .6, .15, 386, 675, 4.86, [0, -1]); wall(sign('Elevator'), .8, .2, 409.5, 579, 3.68, [1, 0]); wall(sign('Freight elevator', '#6b4a10'), 1.5, .2, 409.5, 547, 3.85, [1, 0]); wall(sign('Restroom'), .7, .17, 86.5, 867.5, 4.82, [0, -1]); wall(sign('Restroom'), .7, .17, 87.5, 1020.5, 4.82, [0, 1]); wall(sign('Restroom >'), .7, .17, 96, 862, 4.6, [1, 0]); wall(sign('Stairs'), .6, .15, 90, 827.5, 4.82, [0, 1]);
    wall(sign('EXIT', '#b3141b'), .5, .16, 544.3, 500, 3.6, [0, -1], 1.2); wall(sign('EXIT', '#b3141b'), .5, .16, 544.7, 464, 3.5, [0, -1], 1.2); wall(sign('EXIT', '#b3141b'), .5, .16, 436, 570, 4.8, [-1, 0], 1.2); wall(this.whiteboard(), 2.4, 1.2, 516.5, 640, 3.93, [1, 0], .3);
    finish2(this, wall, sign, arts); finish3(this, wall, sign, arts); finish4(this, wall, sign, arts); stairSigns(wall, sign); kitchen3(this, X, Z);
  }
  addDoor(x, z, yaw, y, W, h, style, mats, scene, more) {
    if (style === 'roll') return this.addRoll(x, z, yaw, y, W, h, scene, more); const two = W > 1.4, n = two ? 2 : 1, lw = W / n - .012, d = { x, z, y, yaw, open: 0, want: 0, left: 0, leaves: [], style, ...more }, w = this.physics.world;
    for (let i = 0; i < n; i++) {
      const s = i ? -1 : 1, p = new THREE.Group(), hx = -s * W / 2, box = (m, a, b, ww, hh, t, o = 0) => { if (m !== this.pane && m !== mats.pane) mood(m); const q = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, t), m); q.position.set(s * a, b, o); q.castShadow = m !== this.pane; q.receiveShadow = true; p.add(q); return q; };
      p.position.set(x + Math.cos(yaw) * hx, y, z - Math.sin(yaw) * hx); p.rotation.y = yaw;
      if (style === 'glass' || style === 'clear') { this.pane ||= TINT; const f = mats.dark; box(style === 'clear' ? mats.pane : this.pane, lw / 2, h / 2, lw - .1, h - .2, .02); for (const a of [.035, lw - .035]) box(f, a, h / 2, .07, h, .05); for (const b of [.12, h - .05]) box(f, lw / 2, b, lw, b < 1 ? .24 : .1, .05); for (const o of [-.07, .07]) box(mats.metal, lw - .13, 1.05, .03, .7, .03, o); }
      else { if (style === 'vision') {      // wood, with a tall narrow pane beside the handle
        const a = lw - .37, b = lw - .2, y0 = .72, y1 = 1.96; box(mats.wood, a / 2, h / 2 + .005, a, h - .01, .045); box(mats.wood, (b + lw) / 2, h / 2 + .005, lw - b, h - .01, .045); box(mats.wood, (a + b) / 2, y0 / 2 + .005, b - a, y0 - .01, .045); box(mats.wood, (a + b) / 2, (y1 + h) / 2, b - a, h - y1, .045); box(mats.pane, (a + b) / 2, (y0 + y1) / 2, b - a, y1 - y0, .01); for (const x of [a, b]) box(mats.dark, x, (y0 + y1) / 2, .014, y1 - y0, .052); for (const y of [y0, y1]) box(mats.dark, (a + b) / 2, y, b - a, .014, .052);
      } else box(style === 'wood' ? mats.wood : mats.steel, lw / 2, h / 2 + .005, lw, h - .01, .045); for (const o of [-1, 1]) { if (style === 'steel') { box(mats.dark, lw - .28, 1.5, .16, .7, .01, o * .025); if (d.out) box(mats.metal, lw / 2, 1.0, lw * .8, .06, .05, -.05); } box(mats.metal, lw - .1, 1.02, .13, .03, .04, o * .05); } }
      const b = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setUserData('door').setTranslation(p.position.x, y, p.position.z).setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) })); w.createCollider(RAPIER.ColliderDesc.cuboid(lw / 2, h / 2, .03).setTranslation(s * lw / 2, h / 2, 0), b); bake(p); scene.add(p); d.leaves.push({ p, b, s, w: lw });
    }
    if (d.out) { const t = tex(256, 128, (q, w, h) => { q.fillStyle = '#f2f2ee'; q.fillRect(0, 0, w, h); q.fillStyle = '#b3141b'; q.font = '800 46px Arial'; q.textAlign = 'center'; q.fillText('EXIT ONLY', w / 2, 80); }), o = new THREE.Mesh(new THREE.PlaneGeometry(.5, .25), new THREE.MeshStandardMaterial({ map: t })); o.position.set(lw * .42, 1.55, .035); d.leaves[0].p.add(o); }
    if (d.sign) { const t = tex(256, 128, (q, w, h) => { q.fillStyle = '#f4f3ee'; q.fillRect(0, 0, w, h); q.fillStyle = '#c0161d'; q.font = '800 92px Arial'; q.textAlign = 'center'; q.fillText('EXIT', w / 2, 97); }), o = new THREE.Mesh(new THREE.PlaneGeometry(.34, .17), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .5 })); o.position.set(x - Math.sin(yaw) * .36, y + h + .22, z - Math.cos(yaw) * .36); o.rotation.y = yaw + Math.PI; scene.add(o); }
    this.doors.push(d);
  }
  // The loading door: ribbed steel that rolls up into the drum above it.
  addRoll(x, z, yaw, y, W, h, scene, more) {
    const ribs = tex(32, 512, (q, w, H) => { for (let i = 0; i < 32; i++) { const G = q.createLinearGradient(0, i * 16, 0, i * 16 + 16); G.addColorStop(0, '#8d949a'); G.addColorStop(.35, '#d3d7d9'); G.addColorStop(.85, '#b2b7bb'); G.addColorStop(1, '#5b6166'); q.fillStyle = G; q.fillRect(0, i * 16, w, 16); } }), geo = new THREE.BoxGeometry(W, h, .05), p = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: ribs, roughness: .5, metalness: .35 })); geo.translate(0, -h / 2, 0); p.position.set(x, y + h, z); p.rotation.y = yaw; p.castShadow = p.receiveShadow = true; scene.add(p);
    const b = this.physics.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setUserData('door').setTranslation(x, y + h / 2, z).setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) })); this.physics.world.createCollider(RAPIER.ColliderDesc.cuboid(W / 2, h / 2, .03), b);
    this.doors.push({ x, z, y, yaw, open: 0, want: 0, left: 0, leaves: [], style: 'roll', roll: { p, b, h, map: ribs }, ...more });
  }
  light(exposure) { for (const m of this.glow) m.emissiveIntensity = .27 * .5 / exposure; }
  near(p, r = 2.1) { let b = null, e = r; for (const d of this.doors) { const q = Math.hypot(p.x - d.x, p.z - d.z) - (d.wide || 0); if (q < e && Math.abs(p.y - d.y) < 1.5) { e = q; b = d; } } return b; }
  // In a narrow hall nobody gets round an open leaf: such a door always swings to its other side, where there is room.
  roomy(d) {
    if (d.only !== undefined) return d.only; d.only = 0; if (d.roll || d.out || d.hold || !d.leaves.length) return 0; const h = d.y - this.D.base, f = +(h > UP - .6) + +(h > UP3 - .6) + +(h > F4 - .6), w = d.leaves[0].w;
    const [a, b] = [1, -1].map(s => { const x = Math.sin(d.yaw) * s, z = Math.cos(d.yaw) * s; let k = 0; for (let t = .3; t < 2.5; t += .05) if (this.free(...this.toPlan(d.x + x * t, d.z + z * t), f)) k = t; else if (k) break; return k && k - w; });
    if (a > 0 && a < .35 && b > .45) d.only = 1; else if (b > 0 && b < .35 && a > .45) d.only = -1; return d.only;
  }
  side(d, p) { return this.roomy(d) || Math.sign((p.x - d.x) * Math.sin(d.yaw) + (p.z - d.z) * Math.cos(d.yaw)) || 1; }
  locked(d, p) { return d.out && !d.want && (p.x - d.x) * d.out[0] + (p.z - d.z) * d.out[1] > 0; }
  atDesk(p) { return Math.hypot(p.x - this.desk.at[0], p.z - this.desk.at[1]) < 1.1 && Math.abs(p.y - this.desk.y - this.D.base) < 1; }
  use(p) { if (this.atDesk(p)) { this.taken = !this.taken; this.slide = 1; return true; } const d = this.near(p); if (!d || this.lifts.first(p, d)) return this.lifts.use(p); if (this.locked(d, p)) return false; d.auto = false; if (d.want) d.want = 0; else { d.want = this.side(d, p); d.left = CLOSE; } return true; }
  // The player walks up to a door to go through it: it opens, and closes soon after. Walking past along the hall leaves it alone.
  approach(P) {
    if (!this.group.visible || P.frozen || P.wheel) return; const i = P.input(), h = P.mode === 'walk' ? P.yaw : P.heading, S = Math.sin(h), C = Math.cos(h), s = P.mode === 'walk' ? i.s : 0, f = P.mode === 'walk' ? i.f : Math.abs(P.speed) > .2 ? Math.sign(P.speed) : i.f, x = -S * f + C * s, z = -C * f - S * s, r = Math.hypot(x, z); if (r < .2) return; const p = P.cur, ux = x / r, uz = z / r, far = 1.5 + Math.abs(P.speed) * .3;
    for (const d of this.doors) { if (d.want || Math.abs(p.y - d.y) > 1.5) continue; const dx = d.x - p.x, dz = d.z - p.z, on = dx * ux + dz * uz; if (on < -.1 || on > far + (d.wide || 0) || Math.abs(ux * Math.sin(d.yaw) + uz * Math.cos(d.yaw)) < .6) continue; const n = [Math.sin(d.yaw), Math.cos(d.yaw)], k = (dx * n[0] + dz * n[1]) / (ux * n[0] + uz * n[1]), off = Math.hypot(dx - ux * k, dz - uz * k); if (off > (d.wide || 0) + .75 || this.locked(d, p)) continue; d.want = d.hold ?? this.side(d, p); d.auto = true; d.left = SOON; }
  }
  // How far a door opens: flat against the wall beside it when there is floor to swing over, so that nobody coming round the corner walks into it; otherwise square to the wall.
  wide(d, way) {
    return (d.far_ ||= {})[way] ??= !d.hold && d.style !== 'glass' && !d.name && d.leaves.every(l => { const a = d.yaw + l.s * way * 1.5, c = Math.cos(d.yaw) * l.s, s = -Math.sin(d.yaw) * l.s, u = Math.cos(a) * l.s, v = -Math.sin(a) * l.s, f = +(d.y - this.D.base > UP - .6) + +(d.y - this.D.base > UP3 - .6) + +(d.y - this.D.base > F4 - .6); return [.15, .5, .9].every(k => [.4, .75].every(o => this.free(...this.toPlan(l.p.position.x - c * l.w * k + u * o, l.p.position.z - s * l.w * k + v * o), f))); }) ? 3 : 1.5;
  }
  aside(d, P, h) {
    for (const l of d.leaves) { const a = l.p.rotation.y; l.x = l.p.position.x; l.z = l.p.position.z; l.y = d.y; l.u = Math.cos(a) * l.s; l.v = -Math.sin(a) * l.s; l.col ||= l.b.collider(0); aside(l, P, this.physics, h); }
  }
  // The doors that never open: offices, labs and closets. The one right in front of p.
  shutDoor(p) {
    this.fast ||= [...this.D.doors.map(([ax, w, q, , f]) => [...(ax ? this.world(w, q) : this.world(q, w)), f]), ...(this.D.sdoors || []).map(([x, y, , f]) => [...this.world(x, y), f])].map(([x, z, f]) => ({ x, y: this.D.base + f + 1.2, z }));
    let b = null, m = 1.25; for (const d of this.fast) { const r = Math.hypot(d.x - p.x, d.z - p.z); if (r < m && Math.abs(d.y - 1.2 - p.y) < 1) { m = r; b = d; } } return b;
  }
  // For somebody being walked along: opens the door right in front of them. 'wait' while it swings, 'no' if it will not open from this side.
  ahead(p, ux, uz) {
    for (const d of this.doors) { const x = d.x - p.x, z = d.z - p.z, on = x * ux + z * uz; if (Math.abs(p.y - d.y) > 1.5 || on < -.1 || on > 1.7 || Math.abs(x * uz - z * ux) > Math.max(.75, (d.wide || 0) + .5) || Math.abs(ux * Math.sin(d.yaw) + uz * Math.cos(d.yaw)) < .5) continue; if (this.locked(d, p)) return 'no'; if (!d.want) { d.want = this.side(d, p); d.left = CLOSE; } if (Math.abs(d.open) < .6 && on < 1.2) return 'wait'; } return '';
  }
  // An open door across the next step from p to q (r metres off): the spot just beyond its outer edge, to walk round it.
  past(p, q, r) {
    const k = Math.min(1, 1.2 / r), X = (q.x - p.x) * k, Z = (q.z - p.z) * k, h = p.y - this.D.base, f = +(h > UP - .6) + +(h > UP3 - .6) + +(h > F4 - .6);
    for (const d of this.doors) { if (d.roll || Math.abs(d.open) < .6 || Math.abs(p.y - d.y) > 1.5 || Math.hypot(p.x - d.x, p.z - d.z) > 3) continue;
      for (const l of d.leaves) { if (l.u === undefined) continue; const D = X * l.v - Z * l.u; if (Math.abs(D) < 1e-6) continue; const a = l.x - p.x, b = l.z - p.z, t = (a * l.v - b * l.u) / D, e = (a * Z - b * X) / D; if (t < 0 || t > 1 || e < 0 || e > l.w + .1) continue;
        for (const o of [.45, .35]) { const x = l.x + l.u * (l.w + o), z = l.z + l.v * (l.w + o); if (this.free(...this.toPlan(x, z), f)) return [x, z]; } } }
    return null;
  }
  hint(p) {
    if (Math.hypot(p.x + 107.2, p.z + 230.6) < 1.8 && p.y > 4) return 'Badge only: staff entrance';
    if (this.atDesk(p)) return this.taken ? 'Visitor badge on. O  hand it back' : 'Reception. O  take a visitor badge from the slot';
    const d = this.near(p); if (d && !this.lifts.first(p, d)) return this.locked(d, p) ? 'Exit only: this door opens from the inside' : d.want ? 'O  close door' : d.roll ? 'Loading bay. O  tap badge and roll the door up' : d.card ? 'O  tap badge and open' : 'O  open door';
    return this.lifts.hint(p);
  }
  // ---- finding a way through the building, for the people who work here: a coarse grid over the plan
  toPlan(x, z) { const [ox, oz, th] = this.D.origin, c = Math.cos(th), s = Math.sin(th), a = x - ox, b = z - oz, K = this.D.k; return [(a * c + b * s) / K + this.D.px[0], (b * c - a * s) / K + this.D.px[1]]; }
  // y is a height in the world: it picks the floor. Without it, the first floor.
  room(x, z, y) { return this.level(...this.toPlan(x, z), y); }
  level(x, y, h) { const c = h !== undefined && this.lifts?.room(x, y, h - this.D.base); if (c) return c; if (h === undefined || h - this.D.base < UP - .6 || WELLS.some(({ r }) => x >= r[0] && x < r[2] && y >= r[1] && y < r[3])) return this.at(x, y); if (h - this.D.base >= F4 - .6) return this.at4(x, y); if (h - this.D.base >= UP3 - .6) return this.at3(x, y); if (x >= 278.5 && x < 285.7 && y >= 83.6 && y < 92.8) return [278.5, 83.6, 285.7, 92.8, UP, UP + 2.17, 'tile']; return this.at2(x, y); }
  plan() {
    const C = this.cell = 3, H = this.nh = 366, K = this.D.k, [px, py] = this.D.px, r = 2.4, map = (i0, W, flat, solid) => {
      const ok = new Uint8Array(W * H), X = e => Float64Array.from({ length: W }, (_, i) => (i + i0 + .5) * C + e), Y = e => Float64Array.from({ length: H }, (_, j) => (j + .5) * C + e); [[-r, -r], [r, -r], [-r, r], [r, r]].forEach(([a, b], k) => cover(flat, X(a), Y(b), 1 << k, ok)); for (let k = 0; k < ok.length; k++) ok[k] = +(ok[k] === 15);      // all four corners stand in a room
      for (const [x0, z0, x1, z1] of solid) { const m = 2.2, a = Math.ceil((x0 / K + px - m) / C - .5) - i0, b = Math.floor((x1 / K + px + m) / C - .5) - i0, c = Math.ceil((z0 / K + py - m) / C - .5), d = Math.floor((z1 / K + py + m) / C - .5); for (let j = Math.max(0, c); j <= Math.min(H - 1, d); j++) for (let i = Math.max(0, a); i <= Math.min(W - 1, b); i++) ok[j * W + i] = 0; }
      return { i0, W, ok }; };
    this.maps = [map(0, 200, this.D.flat, this.solid), map(-106, 306, this.D.up.flat, this.solid2), map(-106, 306, [...this.D.top.flat, ...WELLS4.map(w => w.r)], this.solid3), map(-106, 306, this.D.last.flat, this.solid4)];
    const w = (x, y) => this.world(x, y); this.gates = { front: { y: 2.47, in: [w(147, 1062), w(147, 1050)], out: [w(127.5, 1062), w(127.5, 1050)] }, back: { y: 1.15, in: [[-81, -185.7], w(438, 571.5), w(428, 571.5)], out: [[-81, -186.6], w(438, 566.5), w(428, 566.5)] }, west: SUNK.GATE };
    // The second floor has a door of its own, level with the parking lot on the northwest side. Only the way finding knows it: nobody is sent through it just to vanish inside.
    this.high = [{ f: 1, via: w(143, 812), at: w(143, 830), in: [w(143, 838), w(143, 848), w(143, 856)], out: [w(143, 848), w(143, 838)] }];
  }
  // The last argument of these picks the floor: 0 is the first floor, 1 the second.
  free(x, y, f = 0) { const m = this.maps[f], i = Math.floor(x / this.cell) - m.i0, j = Math.floor(y / this.cell); return i >= 0 && j >= 0 && i < m.W && j < this.nh && m.ok[j * m.W + i] === 1; }
  open_(a, b, f = 0) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.4); for (let i = 0; i <= n; i++) if (!this.free(a[0] + (b[0] - a[0]) * i / (n || 1), a[1] + (b[1] - a[1]) * i / (n || 1), f)) return false; return true; }
  spot(x, y, f = 0) { const C = this.cell; let b = null, m = 1e9; for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const X = (Math.floor(x / C) + i + .5) * C, Y = (Math.floor(y / C) + j + .5) * C, d = Math.hypot(X - x, Y - y); if (d < m && this.free(X, Y, f)) { m = d; b = [X, Y]; } } return b; }
  // World points from one world point to another, or null when there is no way.
  way(from, to, f = 0) {
    const C = this.cell, { W, i0, ok } = this.maps[f], a = this.spot(...this.toPlan(...from), f), b = this.spot(...this.toPlan(...to), f); if (!a || !b) return null; const id = p => Math.floor(p[1] / C) * W + Math.floor(p[0] / C) - i0, s = id(a), e = id(b), g = new Float32Array(W * this.nh).fill(1e9), par = new Int32Array(W * this.nh).fill(-1), q = [[], [], []], ex = e % W, ey = Math.floor(e / W);
    const heap = []; const push = (f, i) => { let k = heap.push([f, i]) - 1; while (k) { const u = (k - 1) >> 1; if (heap[u][0] <= heap[k][0]) break; [heap[u], heap[k]] = [heap[k], heap[u]]; k = u; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[k][0] <= heap[c][0]) break; [heap[c], heap[k]] = [heap[k], heap[c]]; k = c; } } return t; };
    g[s] = 0; push(0, s); while (heap.length) { const [, i] = pop(); if (i === e) break; const x = i % W, y = Math.floor(i / W); for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v) continue; const k = i + v * W + u; if (!ok[k] || (u && v && (!ok[i + u] || !ok[i + v * W]))) continue; const tight = !ok[k - 1] || !ok[k + 1] || !ok[k - W] || !ok[k + W], n = g[i] + (u && v ? 1.414 : 1) * (tight ? 1.7 : 1); if (n < g[k] - 1e-4) { g[k] = n; par[k] = i; push(n + Math.hypot(x + u - ex, y + v - ey), k); } } }
    if (g[e] > 1e8) return null; const cells = []; for (let i = e; i >= 0; i = par[i]) cells.push([(i % W + i0 + .5) * C, (Math.floor(i / W) + .5) * C]); cells.reverse(); const out = [cells[0]]; let i = 0; while (i < cells.length - 1) { let j = Math.min(cells.length - 1, i + 30); while (j > i + 1 && !this.open_(cells[i], cells[j], f)) j--; out.push(cells[j]); i = j; } return out.map(([x, y]) => this.world(x, y));
  }
  // How far the camera may trail behind before it would leave the room, through a wall or the ceiling.
  // Just outside an open way in: the camera may still be out there while you are already in the hall.
  porch(x, z) { return this.doors.some(d => (d.name === 'front' || d.name === 'back') && Math.abs(d.open) > .25 && Math.hypot(x - d.x, z - d.z) < 4.4); }
  boom(eye, back, side, d) {
    const r0 = this.room(eye.x, eye.z, eye.y), B = this.D.base, m = .17; if (!r0 || eye.y > B + r0[5] || eye.y < B + r0[4]) return d;
    for (let t = 0; t <= d; t += .06) { const x = eye.x + back.x * t + side.x, y = eye.y + back.y * t + side.y, z = eye.z + back.z * t + side.z; for (const [a, b] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]]) { const r = this.room(x + a, z + b, eye.y); if (!r && this.porch(x + a, z + b)) continue; if (!r || y > B + r[5] - .15 || y < B + r[4] + .15) return Math.max(0, t - .08); } } return d;
  }
  within(x, z, y) { if (y !== undefined) return !!this.room(x, z, y); const [ox, oz, th] = this.D.origin, c = Math.cos(th), s = Math.sin(th), a = x - ox, b = z - oz, K = this.D.k; return !!this.at((a * c + b * s) / K + this.D.px[0], (b * c - a * s) / K + this.D.px[1]); }
  // An open door that swings in between the camera and you is left out of the picture, or it would fill it.
  clear(c, player) {
    const P = player.pos, cut = (ax, az, bx, bz, x, z, u, v) => { const dx = bx - ax, dz = bz - az, D = dx * v - dz * u; if (Math.abs(D) < 1e-6) return false; const s = ((x - ax) * v - (z - az) * u) / D, t = ((x - ax) * dz - (z - az) * dx) / D; return s > -.1 && s < .95 && t > -.12 && t < 1.12; };
    for (const d of this.doors) { if (d.roll || d.style === 'glass' || d.style === 'clear') continue; const on = player.third && Math.abs(d.open) > .2 && Math.abs(d.y - P.y) < 1.2 && Math.hypot(d.x - c.x, d.z - c.z) < 2.6; for (const l of d.leaves) { const a = l.p.rotation.y, u = Math.cos(a) * l.s * l.w, v = -Math.sin(a) * l.s * l.w; l.p.visible = !(on && cut(c.x, c.z, P.x, P.z, l.p.position.x, l.p.position.z, u, v)); } }
  }
  view(camera, dt) { const want = this.within(camera.position.x, camera.position.z, camera.position.y) && camera.position.y < 16.4 ? .38 : .9; TINT.opacity += (want - TINT.opacity) * (1 - Math.exp(-6 * dt)); }
  step(h, player) {
    this.lifts.step(h, player); this.approach(player); const P = player.cur; this.group.visible = Math.hypot(P.x + 90, P.z + 185) < 110;
    if (this.slide > 0) { this.slide -= h * 1.6; const k = Math.max(0, this.slide), out = this.taken ? 1 - k : k; this.badge.position.z = this.badgeZ + out * .42; this.badge.visible = !this.taken || k > 0; }
    { const b = this.phone ||= this.doors.find(d => d.name === 'booth'), on = b.want || Math.abs(b.open) > .05 || Math.hypot(P.x - this.boothAt[0], P.z - this.boothAt[1]) < .75 && Math.abs(P.y - b.y) < 1.5; booth.value += ((on ? 1 : 0) - booth.value) * Math.min(1, h * 9); this.boothLamp.emissiveIntensity = booth.value * 2.4; }   // the booth light comes on with the door, and stays on while somebody is in there
    for (const d of this.doors) { if (d.mate) { if (d.want && !d.was && !d.mate.want) Object.assign(d.mate, { want: d.want, left: d.left, auto: d.auto }); d.was = d.want; }
      for (const v of this.visitors || []) if (v.inn && !(v.cat && d.name) && Math.hypot(v.pos.x - d.x, v.pos.z - d.z) < 1.9 && Math.abs(v.pos.y - d.y) < 1.2) { if (!d.want) d.want = this.side(d, v.pos); d.left = Math.max(d.left, 1.6); }
      if (d.want) { const q = Math.hypot(P.x - d.x, P.z - d.z) - (d.wide || 0); if (q < 2) d.left = d.auto ? SOON : CLOSE; else if ((d.left -= h) < 0) d.want = 0; }
      if (!d.roll) this.aside(d, P, h);
      if (Math.abs(d.want - d.open) < 1e-4) continue; const rate = h * (d.roll ? .75 : 1.7), was = d.open, turned = d.leaves?.map(l => l.p.rotation.y), room = d.roll ? null : d.leaves.map(l => gap(l, P)); d.open += Math.max(-rate, Math.min(rate, d.want - d.open)); if (d.roll) { const r = d.roll, u = Math.abs(d.open), up = u * u * (3 - 2 * u) * .97; r.p.scale.y = 1 - up; r.map.repeat.y = 1 - up; r.b.setNextKinematicTranslation({ x: d.x, y: d.y + r.h / 2 + r.h * up, z: d.z }); continue; } const k = Math.abs(d.open), e = k * k * (3 - 2 * k) * this.wide(d, Math.sign(d.open)) * Math.sign(d.open);
      for (const l of d.leaves) { const a = d.yaw + l.s * e; l.p.rotation.y = a; l.b.setNextKinematicRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }); }
      // somebody in the way with no room to go: the door waits a moment before it lets them through
      this.aside(d, P, h); if (d.leaves.some((l, i) => { const q = gap(l, P); return q < .28 && q < room[i]; }) && (d.held = (d.held || 0) + h) < 1.2) { d.open = was; d.leaves.forEach((l, i) => { const a = l.p.rotation.y = turned[i]; l.b.setNextKinematicRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }); }); } else if (d.held) d.held = Math.max(0, d.held - h * .5);
    }
  }
}
