// The third floor of NSSTC, and the stairs that go on up to it. Drawn from data/nsstc_floor3.json (tools/build_floor3.py).
import * as THREE from 'three';
import { UP, WELLS } from './upper.js';
import { C4, F4 } from './floor4.js';
import { KITCHEN } from './kitchen3.js';
import { hubRoom } from './hub.js';
import { placed, rebuilt } from '../../render/cut.js';
export const UP3 = 10.2, TOP3 = 12.95;                      // floor and ceiling above the building's zero
const { min, max, abs, round, hypot, sign: sgn } = Math, RISE = 4.95 / 30, SLAB = .2;
const HALF = round((UP3 - UP) / RISE / 2), R3 = (UP3 - UP) / HALF / 2;      // steps in each of the two flights, and one step

// The flights from the second floor up. They lie over the ones below: from the landing the lower flights arrive on, along the strip `low` to a landing halfway, and back along `high`.
export const FLIGHTS = WELLS.map(w => w.n ? { r: w.r, from: w.back, to: w.back + (w.to - w.back) * 10 / (w.n[1] - 1), low: w.low, high: w.high } : { r: w.r, from: 267, to: 267 - 31 / 11 * 10, low: [92.4, 108], high: [76, 91.2] });
FLIGHTS.forEach((f, i) => { const w = WELLS[i]; if (w.n) f.to = w.to; });

// Before anything is drawn: the stairwells reach up to this floor's ceiling, and get a doorway in their wall.
export function openWells(D, D3) {
  const old = 8.85, on = (v, a, b) => v >= a - .01 && v <= b + .01; for (const { r } of WELLS) { for (const f of D.flat) if (f[5] === old && f[0] >= r[0] && f[2] <= r[2] && f[1] >= r[1] && f[3] <= r[3]) f[5] = C4 + .02;
    for (const g of D.segs) { const [ax, w, p, q] = g, [a0, b0, a1, b1] = ax ? [r[1], r[0], r[3], r[2]] : r; if (g[5] === old && (abs(w - b0) < .01 || abs(w - b1) < .01) && on(p, a0, a1) && on(q, a0, a1)) g[5] = UP3; } }
  for (const [ax, w, a, b] of D3.wells) D.segs = D.segs.flatMap(g => { const [x, v, p, q, lo, hi, side, k] = g, c = max(p, a), d = min(q, b); if (x !== ax || v !== w || d - c < .01 || hi < UP3) return [g]; return [[x, v, p, c, lo, hi, side, k], [x, v, d, q, lo, hi, side, k], [x, v, c, d, lo, UP3, side, k]].filter(o => o[3] - o[2] > .01 && o[5] - o[4] > .01); });
}

// The model of the building is solid between its outside walls: take out what stands in this floor's rooms. The outside walls stay as they are. Before the physics are made.
export function openShell(root, D, D3) {
  const [ox, oz, th] = D.origin, K = D.k, c = Math.cos(th), s = Math.sin(th), m = 1.6, y0 = UP3 - .12 + D.base, y1 = TOP3 + .1 + D.base, B = D3.flat.map(r => [r[0] - m, r[1] - m, r[2] + (r[2] > 432 && r[1] > 490 && r[3] < 616 ? 0 : m), r[3] + m, y0, y1]); for (const { r } of WELLS) B.push([...r, 8.7 + D.base, y1]);
  const X0 = min(...B.map(b => b[0])), X1 = max(...B.map(b => b[2])), Z0 = min(...B.map(b => b[1])), Z1 = max(...B.map(b => b[3])), Y0 = 8.6 + D.base; let cuts = 0; root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return; const G = o.geometry, names = Object.keys(G.attributes), pos = G.attributes.position, idx = G.index, n = idx ? idx.count : pos.count, size = names.map(k => G.attributes[k].itemSize), W = placed(o), keep = [], more = []; let hit = 0;
    // in plan units, and on which side of all the rooms each point is: a triangle that is wholly on one side stays as it is
    const far = new Uint8Array(pos.count); for (let k = 0, i = 0; k < W.length; k += 3, i++) { const a = W[k] - ox, b = W[k + 2] - oz, y = W[k + 1], u = (a * c + b * s) / K + D.px[0], v = (b * c - a * s) / K + D.px[1]; W[k] = u; W[k + 1] = v; W[k + 2] = y; far[i] = (y < Y0) | (y > y1) << 1 | (u < X0) << 2 | (u > X1) << 3 | (v < Z0) << 4 | (v > Z1) << 5; }
    for (let t = 0; t < n; t += 3) {
      const i0 = idx ? idx.getX(t) : t, i1 = idx ? idx.getX(t + 1) : t + 1, i2 = idx ? idx.getX(t + 2) : t + 2; if (far[i0] & far[i1] & far[i2]) { keep.push(i0, i1, i2); continue; }
      const I = [i0, i1, i2], L = I.map(i => [W[i * 3], W[i * 3 + 1], W[i * 3 + 2]]), lo = [0, 1, 2].map(a => min(L[0][a], L[1][a], L[2][a])), hi = [0, 1, 2].map(a => max(L[0][a], L[1][a], L[2][a]));
      const boxes = B.filter(b => hi[0] > b[0] + 1e-4 && lo[0] < b[2] - 1e-4 && hi[1] > b[1] + 1e-4 && lo[1] < b[3] - 1e-4 && hi[2] > b[4] + 1e-4 && lo[2] < b[5] - 1e-4); if (!boxes.length) { keep.push(...I); continue; }
      let parts = [I.map((i, k) => ({ l: L[k], a: names.map((q, j) => Array.from({ length: size[j] }, (_, e) => G.attributes[q].getComponent(i, e))) }))], touched = false;
      for (const b of boxes) parts = parts.flatMap(poly => {
        const out = []; let rest = poly; for (const [a, v, e] of [[0, b[0], -1], [0, b[2], 1], [1, b[1], -1], [1, b[3], 1], [2, b[4], -1], [2, b[5], 1]]) { if (rest.length < 3) break; const f = p => (p.l[a] - v) * e, x = [], r = []; for (let k = 0; k < rest.length; k++) { const p = rest[k], q = rest[(k + 1) % rest.length], g = f(p), h = f(q); (g > 0 ? x : r).push(p); if (g > 0 !== h > 0) { const u = g / (g - h), mix = (A, C) => A.map((w, i) => w + (C[i] - w) * u), z = { l: mix(p.l, q.l), a: p.a.map((A, j) => mix(A, q.a[j])) }; x.push(z); r.push(z); } } if (x.length > 2) out.push(x); rest = r; }
        if (rest.length < 3) return [poly]; touched = true; return out; });
      if (!touched) { keep.push(...I); continue; } hit++; for (const p of parts) for (let k = 1; k < p.length - 1; k++) more.push(p[0], p[k], p[k + 1]);
    }
    if (!hit) return; cuts += hit; o.geometry = rebuilt(G, names, size, keep, more);
  });
  return cuts;
}

// Floors, ceilings, walls, closed doors, lights, and the stairs.
export function upper3(M, D, D3, X, Z) {
  const K = D.k, F = UP3, one = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (const [x0, y0, x1, y1, f, h, k] of D3.flat) { const a = X(x0), b = X(x1), e = Z(y0), d = Z(y1), uv = [[a, e], [b, e], [b, d], [a, d]]; M.quad(k, [[a, f, e], [b, f, e], [b, f, d], [a, f, d]], [0, 1, 0], uv); M.quad('ceiling', [[a, h, e], [b, h, e], [b, h, d], [a, h, d]], [0, -1, 0], uv); }
  for (const [ax, w, p, q, lo, hi, side, kind] of D3.segs) { const L = ax ? X : Z, T = ax ? Z : X, v = L(w), a = T(p), b = T(q), n = ax ? [side, 0, 0] : [0, 0, side], P = (t, h, o = 0) => ax ? [v + side * o, h, t] : [t, h, v + side * o]; M.quad('wall', [P(a, lo), P(b, lo), P(b, hi), P(a, hi)], n, [[a, lo], [b, lo], [b, hi], [a, hi]]); if (lo === F && kind !== 'h') M.quad('base', [P(a, lo, .012), P(b, lo, .012), P(b, lo + .1, .012), P(a, lo + .1, .012)], n, [[a, 0], [b, 0], [b, 1], [a, 1]], false); }
  for (const [xa, ya, xb, yb, lo, hi, nx, ny] of D3.slants) { const a = [X(xa), Z(ya)], b = [X(xb), Z(yb)], L = hypot(b[0] - a[0], b[1] - a[1]), P = (p, y, o = 0) => [p[0] + nx * o, y, p[1] + ny * o], n = [nx, 0, ny]; M.quad('wall', [P(a, lo), P(b, lo), P(b, hi), P(a, hi)], n, [[0, lo], [L, lo], [L, hi], [0, hi]]); M.quad('base', [P(a, lo, .012), P(b, lo, .012), P(b, lo + .1, .012), P(a, lo + .1, .012)], n, [[0, 0], [L, 0], [L, 1], [0, 1]], false); }
  // closed doors: the handle is on the side away from the hinge
  const leaf = (Q, W, f, hinge) => { Q('frame', 0, f, .02, W + .1, 2.19, .05); for (const e of hinge ? [-hinge] : [-1, 1]) { const lw = (hinge ? W : W / 2) - .03, o = hinge ? 0 : -e * W / 4; Q('wood', o, f + .01, .045, lw, 2.11, .03); Q('metal', o + e * (lw / 2 - .1), f + 1, .085, .12, .025, .05); } };
  for (const [ax, w, p, wd, f, side, hinge] of D3.doors) { const v = (ax ? X : Z)(w), u = (ax ? Z : X)(p); leaf((m, a, y, o, ww, h, d) => ax ? M.box(m, v + side * o, y, u + a, d, h, ww) : M.box(m, u + a, y, v + side * o, ww, h, d), min(wd * K, 1.9), f, hinge); }
  for (const [x, y, wd, f, nx, ny, hinge] of D3.sdoors) leaf((m, a, h0, o, w, h, d) => M.beam(m, X(x) - ny * a + nx * o, h0, Z(y) + nx * a + ny * o, w, h, d, [-ny, nx]), wd * K, f, hinge);
  for (const [x, y] of D3.lamps) { const a = X(x), b = Z(y), h = TOP3 - .012; M.quad('lamp', [[a - .6, h, b - .3], [a + .6, h, b - .3], [a + .6, h, b + .3], [a - .6, h, b + .3]], [0, -1, 0], one, false); }
  for (const f of FLIGHTS) flights(M, X, Z, f);
}

// Two flights over the ones below. The steps are thin underneath, so that there is room to walk under them.
function flights(M, X, Z, { r, from, to, low, high }) {
  const d = sgn(to - from), xs = X(from), xm = X(to), T = (xm - xs) / (HALF - 1), mid = s => (Z(s[0]) + Z(s[1])) / 2, wide = s => abs(Z(s[1]) - Z(s[0])), y0 = Z(r[1]), y1 = Z(r[3]), H = UP + HALF * R3, F = UP3, end = X(d > 0 ? r[2] : r[0]), top = X(d > 0 ? r[0] : r[2]);
  for (let i = 1; i < HALF; i++) { M.tread('riser', xs + T * (i - .5), UP + i * R3 - SLAB - R3, mid(low), abs(T) + .002, SLAB + R3, wide(low)); M.tread('riser', xm - T * (i - .5), H + i * R3 - SLAB - R3, mid(high), abs(T) + .002, SLAB + R3, wide(high)); }
  M.stair('riser', (xm + end) / 2, H - SLAB, (y0 + y1) / 2, abs(end - xm), SLAB, y1 - y0); M.slope(xs, xm, UP, H, R3, mid(low), wide(low), xm); M.slope(xm, xs, H, F, R3, mid(high), wide(high), xs);
  // the landing this floor's door opens on: a plain surface, feet catch on slab edges hidden in a floor
  const p = min(xs, top), q = max(xs, top), uv = [[p, y0], [q, y0], [q, y1], [p, y1]]; M.quad('tile', [[p, F, y0], [q, F, y0], [q, F, y1], [p, F, y1]], [0, 1, 0], uv); M.quad('ceiling', [[p, F - SLAB, y0], [q, F - SLAB, y0], [q, F - SLAB, y1], [p, F - SLAB, y1]], [0, -1, 0], uv, false); M.quad('riser', [[xs, F - SLAB - .01, y0], [xs, F - SLAB - .01, y1], [xs, F, y1], [xs, F, y0]], [d, 0, 0], [[0, 0], [1, 0], [1, .2], [0, .2]], false);
  const first = low[0] > high[0], zl = Z(first ? low[0] : low[1]), zh = Z(first ? high[1] : high[0]), far = Z(first ? low[1] : low[0]);
  const rail = (x0, y0, x1, y1, z) => { const n = max(2, round(abs(x1 - x0) / .28)); M.rail([x0, y0 + .92, z], [x1, y1 + .92, z]); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; M.box('dark', x, y, z, .025, .92, .025); } M.fence([x0, z], [x1, z], y0, y1, 1.05); };
  rail(xs, UP, xm, H, zl); rail(xm, H, xs, F, zh); 
  for (const [x, h] of [[(p + q) / 2, F - SLAB]]) { const z = (y0 + y1) / 2; M.quad('lamp', [[x - .3, h - .012, z - .3], [x + .3, h - .012, z - .3], [x + .3, h - .012, z + .3], [x - .3, h - .012, z + .3]], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], false); }
}

// Signs that hang from the ceiling: plan x and y, which way the hallway runs (0: along x, 1: along y), and what each face says. The first face is read walking towards smaller x or y.
const HANG = [
  [111, 992, 1, '\u2190 Elevators', 'Restroom \u2192'], [111, 902, 1, '\u2191 Stairs', 'Elevators \u2192'], [-20, 846.4, 0, '\u2191 Offices', '\u2191 Elevators, stairs'], [-20, 946, 0, '\u2191 Offices, lab', '\u2191 Elevators'], [-20, 1041.7, 0, '\u2191 Offices', '\u2191 Elevators, lobby'],
  [212, 852, 0, '\u2191 Elevators', '\u2191 Offices, library'], [212, 1039.2, 0, '\u2191 Elevators', '\u2191 Offices'], [446, 664.5, 0, 'Elevator \u2192', '\u2191 Offices'], [372, 664.5, 0, '\u2191 Offices', '\u2190 Elevator, stairs'], [423.4, 492, 1, '\u2191 Labs, offices', '\u2191 Elevator, front wing'], [512, 417, 0, '\u2190 Elevator', 'Stairs \u2192'], [338, 73, 0, '\u2191 Stairs', '\u2191 Offices']];
const HY = UP3 + 2.32;

// Furniture. The plan shows columns, counters, sinks, stalls and basins; the rest is made up.
export function rooms3(I, M, X, Z) {
  const { box, chair, table, plant } = I.kit, F = UP3, N = Math.PI, tv = (x, y, w, h, n, yy = F + 1) => { const a = n[0] ? 0 : 1; box('dark', x + n[0] * .3, yy, y + n[1] * .3, a ? w : .05, h, a ? .05 : w); box('screen', x + n[0] * .65, yy + .04, y + n[1] * .65, a ? w - .08 : .03, h - .08, a ? .03 : w - .08); };
  // the large conference room in the west wing
  table(-137, 994, 5.4, 1.5, F, 7, false); chair(-171, 994, N / 2, F); chair(-103, 994, -N / 2, F); for (const x of [-151, -123]) box('dark', x, F + .75, 994, .22, .05, .22); tv(-140, 955.9, 2.4, 1.35, [0, 1]); box('white', -181.4, F + .95, 978, .03, 1.2, 1.7); box('cabinet', -160, F, 1028.7, 2.2, .75, .46, true); box('counter', -160, F + .75, 1028.7, 2.25, .03, .5); box('dark', -166, F + .78, 1028.7, .3, .3, .25); plant(-179.4, 1026.8, F); plant(-94, 1026.8, F); for (let i = 0; i < 4; i++) chair(-116 + i * 6, 1026.6, N, F);
  // the shared one in the front wing
  table(318.5, 712, 1.4, 3.8, F, 5, true); chair(318.5, 688.5, 0, F); tv(318.5, 742, 2.0, 1.15, [0, -1]); box('white', 342.2, F + .95, 710, .03, 1.2, 2.6); box('dark', 318.5, F + .75, 712, .22, .05, .22); plant(298.6, 737.6, F); plant(338.4, 679.4, F); box('cabinet', 297, F, 705, .46, .75, 1.8, true); box('counter', 297, F + .75, 705, .5, .03, 1.85);
  // and the one in the back wing: sinks in a counter by the north wall and a cabinet beside the column, as on the plan
  table(484, 343, 3.6, 1.35, F, 5, false); chair(460.3, 343, N / 2, F); tv(451.2, 343, 1.9, 1.1, [1, 0]); box('dark', 484, F + .75, 343, .22, .05, .22); box('cabinet', 513, F, 315.2, 1.35, .88, .62, true); box('counter', 513, F + .88, 315.3, 1.4, .04, .66); for (const x of [509.8, 516.2]) box('metal', x, F + .921, 315.4, .46, .012, .4); box('steel', 513, F + .92, 312.8, .03, .26, .03); box('steel', 513, F + 1.17, 313.8, .03, .025, .2); box('cabinet', 470.4, F, 316.2, 1.28, 1.1, .84, true); box('dark', 470.4, F + 1.1, 316.2, .5, .34, .4); box('white', 486, F + .95, 312.3, 1.1, 1.1, .03); plant(455.4, 361.8, F); plant(525, 361.8, F);
  // the kitchen: what you see of its counter and machines is src/places/campus/kitchen3.js, these are the solid cores inside; a small table with two chairs on the wall's side and two on the other
  { const k = I.D.k, { wall, mid, long, vend, fridge, north } = KITCHEN; box('cabinet', wall - .28 / k, F, mid, .5, .86, long - .04, true); for (const [[x, w], h, d] of [[vend, 1.78, .74], [fridge, 1.68, .56]]) box('dark', x, F + .07, north + (.04 + d / 2) / k, w - .04, h - .07, d, true); }
  table(264, 829.3, 1.3, .8, F, 2, false); box('white', 270, F, 807, .32, 1.0, .32, true); box('screen', 270, F + 1, 807, .26, .36, .26); plant(252, 838.6, F); box('dark', 292.5, F, 839.6, .32, .6, .32, true);
  // over the doors of the west stairs on the floors below and above, where the opening in the wall goes up to the ceiling
  for (const f of [UP, F4]) box('wall', 87.5, f + 2.14, 826.45, .96, .61, .07);
  // the library: shelves with books on two sides, a table to read at, and two easy chairs
  let b = 7; const rnd = () => (b = b * 16807 % 2147483647) / 2147483647, BOOKS = ['plate', 'rug', 'felt', 'sofa', 'white', 'cabinet'];
  const shelf = (x, z, along, n) => {      // along: 1 the shelf runs along x and faces north, 0 along y and faces west
    const w = .95, H = 2.1, put = (m, u, y, v, ww, h, d, solid) => along ? box(m, x + u / I.D.k, F + y, z + v / I.D.k, ww, h, d, solid) : box(m, x + v / I.D.k, F + y, z + u / I.D.k, d, h, ww, solid);
    put('table', 0, 0, .14, w, H, .02, true); for (const e of [-1, 1]) put('table', e * (w / 2 - .012), 0, 0, .025, H, .3, true); for (let k = 0; k < 6; k++) { const y = k * .41 + .05; put('table', 0, y - .03, 0, w, .03, .29); if (k > 4) continue; let u = -w / 2 + .03; while (u < w / 2 - .1) { const t = .05 + rnd() * .09; if (rnd() < .1) { u += .1; continue; } put(BOOKS[Math.floor(rnd() * BOOKS.length)], u + t / 2, y, .02, t - .004, .22 + rnd() * .1, .2); u += t; } } };
  for (let i = 0; i < 6; i++) shelf(136 + i * 9.8, 892.2, 1); for (let i = 0; i < 3; i++) shelf(198.8 + i * 9.8, 895.6, 1);
  table(152, 874.2, 1.9, .8, F, 2, false); box('dark', 149, F + .75, 874.2, .22, .02, .3); box('white', 156, F + .75, 873.4, .3, .012, .22); for (const y of [869.5, 884]) { box('sofa', 222.6, F + .06, y, .74, .36, .74, true); box('sofa', 225.7, F + .4, y, .18, .46, .74, true); for (const e of [-1, 1]) box('sofa', 222.6, F + .4, y + e * 3.1, .74, .2, .14, true); } box('table', 222.6, F + .42, 876.8, .5, .04, .5); box('dark', 222.6, F, 876.8, .1, .42, .1, true); box('dark', 131, F + 1.0, 875, .03, .8, 1.2);
  washrooms(I, M, X, Z); hubRoom(I, M, X, Z); leadOffice(I, M, X, Z);
  // the lobby: a sofa across from the elevators, plants where a hallway ends or turns
  box('sofa', 67, F + .06, 961.3, 1.7, .36, .78, true); box('sofa', 67, F + .4, 964.4, 1.7, .48, .2, true); for (const e of [-1, 1]) box('sofa', 67 + e * 7.8, F + .4, 961.3, .16, .22, .78, true); box('table', 80.5, F + .42, 961.6, .55, .04, .55); box('dark', 80.5, F, 961.6, .3, .42, .3, true);
  for (const p of [[43.6, 962.4], [90.8, 962.4], [98.4, 1046.4], [124, 962], [-238.2, 946], [521.5, 847], [552.4, 433], [381, 283.2]]) plant(...p, F);
  // the coffee bar in its niche by the east stairs
  box('cabinet', 510.2, F, 440, .5, .88, 1.5, true); box('counter', 510.4, F + .88, 440, .54, .04, 1.55); box('dark', 509.6, F + .92, 436, .32, .38, .3); box('white', 509.8, F + .92, 443.4, .16, .22, .16); box('cabinet', 509.1, F + 1.5, 440, .3, .6, 1.5);
  // drinking fountains in the two niches of the link, and seats in the waiting area
  const G = (x, z, e) => { box('lift', x, F, z, .05, 1.35, .46); box('steel', x + e * 1.1, F, z, .18, .7, .3, true); box('lift', x + e * 1.6, F + .7, z, .32, .2, .44); box('dark', x + e * 1.7, F + .901, z, .24, .004, .32); box('metal', x + e * .8, F + .9, z - 1.2, .03, .1, .03); }; G(405.4, 472.6, 1); G(440.2, 443.2, -1);
  for (let i = 0; i < 4; i++) chair(350.6, 431.5 + i * 5.6 - .6, -N / 2, F); box('table', 316, F + .42, 414, .6, .04, .6); box('dark', 316, F, 414, .3, .42, .3, true); chair(316, 424.6, N, F);
  for (const [x, y, ax] of HANG) { box('plate', x, HY - .13, y, ax ? 1.5 : .05, .26, ax ? .05 : 1.5); for (const e of [-5.5, 5.5]) box('metal', x + (ax ? e : 0), HY + .13, y + (ax ? 0 : e), .015, TOP3 - HY - .13, .015); }
}

// The office of whoever leads the model team: the desk looks at the door, two chairs for visitors, books, a board and a picture of the sun.
function leadOffice(I, M, X, Z) {
  const { box, chair, plant } = I.kit, F = UP3, N = Math.PI; I.station(496, 1069, -N / 2, F, { own: 'epoch', up: false }); chair(485, 1064.5, N / 2, F); chair(485, 1073.5, N / 2, F);
  box('cabinet', 497, F, 1082.6, 1.9, .75, .42, true); box('counter', 497, F + .75, 1082.6, 1.94, .03, .46); for (let i = 0; i < 9; i++) box(['plate', 'rug', 'felt', 'sofa', 'white'][i % 5], 489.5 + i * .55, F + .78, 1083, .045, .2 + i % 3 * .03, .17); plant(475.2, 1081.2, F); plant(513, 1081.4, F);
}

// The two restrooms by the elevators, fitted out as the plan has them.
function washrooms(I, M, X, Z) {
  const { box } = I.kit, F = UP3, P = 'steel', K = I.D.k, H = 1.55, L = .28;      // partitions stand clear of the floor
  const wc = (x, y, a, e) => { const o = (u, v) => a ? [x + e * u / K, y + v / K] : [x + v / K, y + e * u / K], B = (m, u, h0, w, h, d, s) => { const [p, q] = o(u, 0); a ? box(m, p, F + h0, q, w, h, d, s) : box(m, p, F + h0, q, d, h, w, s); }; B('white', .1, .42, .18, .36, .4); B('white', .42, 0, .3, .36, .24, true); B('white', .43, .36, .48, .06, .37); B('metal', .1, .78, .06, .02, .1); };
  const basin = (x, y, a, e) => { box('white', x, F + .872, y, a ? .34 : .44, .012, a ? .44 : .34); box('dark', x, F + .885, y, .05, .003, .05); const [p, q] = a ? [x - e * 2.3, y] : [x, y - e * 2.3]; box('steel', p, F + .87, q, .03, .16, .03); box('steel', p + (a ? e * .6 : 0), F + 1.02, q + (a ? 0 : e * .6), a ? .14 : .03, .02, a ? .03 : .14); };
  // men: four stalls on the west side, urinals across from them, basins on both sides of the passage
  const S = [857.2, 867.1, 877.2, 887.1, 894.9]; for (const y of S.slice(1, 4)) box(P, 18.5, F + L, y, 1.62, H, .03, true); for (let i = 0; i < 4; i++) { const y = (S[i] + S[i + 1]) / 2; wc(10.3, y, 1, 1); for (const e of [S[i] + 1.2, S[i + 1] - 1.2]) box(P, 26.8, F + L, e, .03, H, .24); box(P, 26.8, F + L + .04, y, .03, H - .08, (S[i + 1] - S[i] - 5) * K, true); }
  for (const y of [861.2, 867, 872.8, 878.6]) { box('white', 40.6, F + .5, y, .28, .62, .34, true); box('metal', 41.6, F + 1.14, y, .05, .14, .05); } for (const y of [864.1, 869.9, 875.7]) box(P, 40, F + .55, y, .42, .7, .02);
  box('cabinet', 51.4, F + .3, 873.5, .5, .5, 1.95, true); box('counter', 51.4, F + .8, 873.5, .56, .07, 2.02); for (const y of [866.7, 873.5, 880.3]) basin(51.8, y, 1, 1); box('lift', 48.9, F + 1.1, 873.5, .02, .9, 1.95); box('cabinet', 74.4, F + .3, 873.5, .5, .5, 1.95, true); box('counter', 74.4, F + .8, 873.5, .56, .07, 2.02); for (const y of [869, 878]) basin(74, y, 1, -1); box('lift', 77, F + 1.1, 873.5, .02, .9, 1.95); box('dark', 88.6, F, 896, .34, .7, .34, true);
  // women: three stalls on the south side, a row of basins
  const T = [20.2, 30.1, 38.7, 45.5]; for (const x of T.slice(1, 3)) box(P, x, F + L, 1019.7, .03, H, 1.68, true); for (let i = 0; i < 3; i++) { const x = (T[i] + T[i + 1]) / 2; wc(x, 1028.3, 0, -1); for (const e of [T[i] + .8, T[i + 1] - .8]) box(P, e, F + L, 1011.2, .16, H, .03); box(P, x, F + L + .04, 1011.2, (T[i + 1] - T[i] - 3.6) * K, H - .08, .03, true); }
  box('cabinet', 61.5, F + .3, 1023.8, 2.6, .5, .5, true); box('counter', 61.5, F + .8, 1023.6, 2.66, .07, .56); for (const x of [54.5, 61.5, 68.5]) basin(x, 1023.2, 0, -1); box('lift', 61.5, F + 1.1, 1026.7, 2.6, .9, .02); box('dark', 88.6, F, 996, .34, .7, .34, true);
}

// Signs and pictures.
export function finish3(I, wall, sign, arts) {
  const D3 = I.D.top, F = UP3, red = '#b3141b', put = (s, x, y, n, w = .7, h = .17, bg, lit) => wall(sign(s, bg), w, h, x, y, F + 2.47, n, lit), busy = [];
  for (const [x, y, ax, a, b] of HANG) { wall(sign(a), 1.5, .26, x, y, HY, ax ? [0, 1] : [1, 0]); wall(sign(b), 1.5, .26, x, y, HY, ax ? [0, -1] : [-1, 0]); }
  wall(sign('Office'), .5, .16, 247.7, 68.1, F + 2.35, [1, 0]);      // a door as wide as its hallway: the sign goes over it
  put('Elevators', 66, 924.5, [0, 1], .9, .2); const wl = 409.86; put('Elevator', wl, 579, [1, 0], .8, .17); put('Freight elevator', wl, 547, [1, 0], 1.5, .19, '#6b4a10');
  for (const { r, s, style } of D3.ways) { if (style !== 'steel') continue; const x = (r[0] + r[2]) / 2, y = (r[1] + r[3]) / 2, ax = r[2] - r[0] < r[3] - r[1], out = -s, n = ax ? [out, 0] : [0, out], px = ax ? r[out > 0 ? 2 : 0] : x, py = ax ? y : r[out > 0 ? 3 : 1]; put('Stairs', px, py, n, .55, .16); const t = ax ? 0 : 1, away = (x > 470 || x < 200 && !ax) ? -1 : 1; if (ax) put('EXIT', px, py + 9, n, .5, .16, red, 1.2); else if (I.at3(px + away * 9, py + out * 2) && !I.at3(px + away * 9, py - out * 2)) put('EXIT', px + away * 8.6, py, n, .5, .16, red, 1.2); }
  for (const [ax, w, p, wd, , side] of D3.doors) { const s = D3.signs[`${+(ax ? w : p).toFixed(2)},${+(ax ? p : w).toFixed(2)}`]; if (s && /^(Men|Women)/.test(s[0])) put('Restroom', ax ? w : p, ax ? p : w, ax ? [side, 0] : [0, side]); }
  for (const w of D3.ways) { const x = (w.r[0] + w.r[2]) / 2, y = (w.r[1] + w.r[3]) / 2, s = D3.signs[`${+x.toFixed(2)},${+y.toFixed(2)}`]; if (s && /^(Men|Women)/.test(s[0])) put('Restroom', x, s[1][1] > 0 ? w.r[3] : w.r[1], s[1]); }
  // pictures on the long bare walls, well apart, and clear of doors, windows, signs and elevators
  for (const w of D3.ways) busy.push([(w.r[0] + w.r[2]) / 2, (w.r[1] + w.r[3]) / 2, 15]); for (const [ax, w, p, wd] of D3.doors) busy.push(ax ? [w, p, wd / 2 + 14] : [p, w, wd / 2 + 14]); for (const [x, y] of D3.sdoors) busy.push([x, y, 14]); for (const p of [[409.9, 579, 16], [409.9, 547, 24], [54, 924.5, 20], [78, 924.5, 20], [128, 946, 12], [436, 560, 70], [405, 472.6, 12], [440, 443, 12], [510, 440, 16], [352, 440, 14]]) busy.push(p);
  const inside = (x, y) => D3.rooms.some(r => x >= r[0] - .5 && x <= r[2] + .5 && y >= r[1] - .5 && y <= r[3] + .5); let k = 2;
  for (const [ax, w, p, q, lo, hi, side, kind] of D3.segs) { if (kind !== 'w' || lo !== F || hi < TOP3 - .1 || q - p < 24) continue; for (let t = p + 9; t < q - 8; t += 4) { const x = ax ? w : t, y = ax ? t : w; if (inside(x + (ax ? side : 0), y + (ax ? 0 : side)) || busy.some(b => hypot(b[0] - x, b[1] - y) < b[2])) continue; busy.push([x, y, 74]); wall(arts[k++ % 6], 1.3, .87, x, y, F + 1.6, ax ? [side, 0] : [0, side]); } }
  { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 384; q.fillStyle = '#0a0503'; q.fillRect(0, 0, 384, 384); const g = q.createRadialGradient(192, 192, 90, 192, 192, 190); g.addColorStop(0, '#ff9a2ecc'); g.addColorStop(.35, '#c2410c66'); g.addColorStop(1, '#0000'); q.fillStyle = g; q.fillRect(0, 0, 384, 384); q.save(); q.beginPath(); q.arc(192, 192, 122, 0, 7); q.clip(); q.fillStyle = '#e8731a'; q.fillRect(0, 0, 384, 384); let b = 5; const r = () => (b = b * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { q.globalAlpha = .22; q.fillStyle = ['#ffd27a', '#b33c08', '#ff9d3c', '#7a2405'][i % 4]; q.beginPath(); q.ellipse(70 + r() * 244, 70 + r() * 244, 2 + r() * 13, 1 + r() * 6, r() * 3, 0, 7); q.fill(); } q.globalAlpha = 1; q.restore(); q.strokeStyle = '#ffb454'; q.lineWidth = 3; for (const [a, k] of [[.6, 20], [2.5, 28], [4.4, 16]]) { q.beginPath(); q.arc(192 + Math.cos(a) * 122, 192 + Math.sin(a) * 122, k, 0, 7); q.globalAlpha = .7; q.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; wall(t, 1, 1, 516.5, 1063, F + 1.65, [-1, 0]); wall(I.whiteboard(), 1.8, .9, 471.5, 1071, F + 1.5, [1, 0]); }
  wall(arts[1], 1.5, 1, -89.8, 1018.2, F + 1.6, [-1, 0]); wall(arts[2], 1.3, .87, 294.4, 724, F + 1.7, [1, 0]); wall(arts[0], 1.1, .74, 262, 842.3, F + 1.6, [0, -1]); wall(arts[4], 1.5, 1, 490, 366.2, F + 1.6, [0, -1]); wall(arts[2], 1.1, .74, 160, 862.2, F + 1.7, [0, 1]);
}
