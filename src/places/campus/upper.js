// The second floor of NSSTC, and the stairs that lead up to it. Drawn from data/nsstc_floor2.json (tools/build_upper.py).
export const UP = 6.10;                                     // floor level above the building's zero
export const UPPER = [143, 829.8, 1.9];                      // the middle of the upper entrance in plan pixels, and how wide its doors are
// The door from the top of the lobby stairs straight out to the grass between the wings. It only opens from the inside. In plan pixels, and where the brick is cut for it (src/render/cut.js).
export const OUT = [95, 818], HOLE = { at: [-119.0697, -162.6825], u: [-.0288, .99959], w: 1.03, y0: 5.25, y1: 7.51, near: -.68, far: -.03 };
export const INNER = 847.6;                                 // behind the upper entrance, a second pair of doors that asks for a badge (plan y)
export const SIDE = { at: [-110.360, -162.476], u: [.99959, .0288], y0: 5.252, y1: 7.8, long: 2.334, thick: .089 };
// The glazed bed beside the upper entrance, with rocks and balloons in it (src/places/campus/balloons.js): plan x, y, x, y.
export const BED = [101.5, 831, 130.5, 848.5];
const ON = true; // the stairs go on up from the second floor (src/places/campus/floor3.js): no railing where the next flight begins
const B = 1.15, F1 = 2.47, R = 4.95 / 30;                   // the first floors of the back and the front wing, and one step
// The stairwells, in plan pixels. r: the well; out: its doorway on the second floor (axis, line, from, to, top). path: the way through it, from the hallway below to the one above, with heights.
// The rest describes two flights beside each other: where the lower one starts and ends, the strip of floor each one takes, how many steps, where the upper one ends, and the part nobody can stand in.
export const WELLS = [
  { r: [219, 76, 278.5, 108], out: [1, 278.5, 83.6, 92.8, UP + 2.17], path: [[290, 118.7, B], [272, 118.7, B], [226, 117, B], [226, 84, B], [269, 84, B + 8 * R], [273, 100, B + 8 * R], [226, 100, B + 19 * R], [226, 84, B + 19 * R], [272, 84.5, UP], [282, 88.2, UP], [296, 88.2, UP]] },
  { r: [39.5, 802, 95, 826], f: F1, from: 82, to: 53, back: 82, low: [802, 813.5], high: [815.5, 826], n: [11, 11], out: [0, 826, 83, 92, 8.85], exit: [1, 95, 812.8, 823.2, UP + 2.2], block: [39.5, 802, 81, 826], path: [[90, 838, F1], [90, 808, F1], [83, 807.6, F1], [46, 807.6, F1 + 11 * R], [46, 820.7, F1 + 11 * R], [87.5, 820.7, UP], [87.5, 846, UP]] },
  { r: [379.5, 686.5, 436.5, 709.5], f: F1, from: 393.5, to: 423, back: 393.5, low: [699, 709.5], high: [686.5, 697], n: [11, 11], out: [0, 686.5, 381, 390.5, UP + 2.15], block: [394.5, 686.5, 436.5, 709.5], path: [[385.8, 668, F1], [385.8, 703, F1], [391, 704.3, F1], [430, 704.3, F1 + 11 * R], [430, 691.8, F1 + 11 * R], [386, 691.8, UP], [385.7, 678, UP]] },
  { r: [464, 467, 528, 500], f: B, from: 527.5, to: 478.3, back: 510.5, low: [484.3, 500], high: [467, 482.7], n: [18, 12], out: [0, 467, 518, 527, UP + 2.15], block: [464, 467, 526.5, 500], path: [[544.7, 456, B], [544.7, 476, B], [539, 492, B], [471, 492, B + 18 * R], [471, 474.8, B + 18 * R], [521, 474.8, UP], [522.5, 454, UP]] }];
const { min, max, abs, round, hypot, sign: sgn } = Math;

export function upper(M, D, D2, X, Z) {
  const K = D.k, gap = [285.5, 83.6, 92.8];      // the way out of the stairwell beside the Cave
  for (const [x0, y0, x1, y1, f, h, k] of D2.flat) { const a = X(x0), b = X(x1), e = Z(y0), d = Z(y1), uv = [[a, e], [b, e], [b, d], [a, d]]; M.quad(k, [[a, f, e], [b, f, e], [b, f, d], [a, f, d]], [0, 1, 0], uv); M.quad('ceiling', [[a, h, e], [b, h, e], [b, h, d], [a, h, d]], [0, -1, 0], uv); }
  for (const [ax, w, p0, q0, lo, hi, side, kind] of D2.segs) {
    if (ax === 0 && w === 831 && p0 === 131 && kind === 'l' || ax === 0 && w === BED[3] && p0 === BED[0] || ax === 1 && w === BED[2] && p0 === BED[1]) continue;      // no sill where the upper entrance is, and glass around the bed beside it
    const parts = ax === 1 && abs(w - gap[0]) < 1 && p0 < gap[1] && q0 > gap[2] ? [[p0, gap[1], lo], [gap[2], q0, lo], [gap[1], gap[2], lo + 2.17]] : [[p0, q0, lo]];
    for (const [p, q, y] of parts) { const L = ax ? X : Z, T = ax ? Z : X, v = L(w), a = T(p), b = T(q), n = ax ? [side, 0, 0] : [0, 0, side], P = (t, h, o = 0) => ax ? [v + side * o, h, t] : [t, h, v + side * o]; M.quad('wall', [P(a, y), P(b, y), P(b, hi), P(a, hi)], n, [[a, y], [b, y], [b, hi], [a, hi]]); if (y === UP && kind !== 'h') M.quad('base', [P(a, lo, .012), P(b, lo, .012), P(b, lo + .1, .012), P(a, lo + .1, .012)], n, [[a, 0], [b, 0], [b, 1], [a, 1]], false); }
  }
  for (const [ax, w, p, wd, f, side] of D2.doors) {
    const W = min(wd * K, 1.9), v = (ax ? X : Z)(w), u = (ax ? Z : X)(p), Q = (m, a, y, o, ww, h, d) => ax ? M.box(m, v + side * o, y, u + a, d, h, ww) : M.box(m, u + a, y, v + side * o, ww, h, d), two = W > 1.4, n = two ? 2 : 1;
    Q('frame', 0, f, .02, W + .1, 2.19, .05); for (let i = 0; i < n; i++) { const lw = W / n - .03, o = two ? (i - .5) * W / 2 : 0, e = two ? (i ? -1 : 1) : 1; Q('wood', o, f + .01, .045, lw, 2.11, .03); Q('metal', o + e * (lw / 2 - .1), f + 1, .085, .12, .025, .05); }
  }
  // the upper entrance, level with the small lot between the wings: two glass doors that open (added with the other doors, inside.js), narrow lights beside them, and a floor that runs out to the slab
  for (const [Y_, a, b] of [[829.8, X(131), X(155)], [INNER, X(130.5), X(155.5)]]) { const z = Z(Y_), c = X(UPPER[0]), w = UPPER[2] / 2; for (const x of [a, c - w - .05, c + w + .05, b]) M.box('dark', x, UP, z, .08, 2.3, .1); M.box('dark', (a + b) / 2, UP + 2.2, z, b - a, .1, .1); for (const [p, q] of [[a, c - w - .05], [c + w + .05, b]]) { M.box('dark', (p + q) / 2, UP, z, q - p, .08, .08); M.box('pane', (p + q) / 2, UP + .08, z, q - p, 2.12, .02); M.wall3([p, z], [q, z], UP, UP + 2.3); }
    if (Y_ === INNER) { for (const s of [-1, 1]) M.quad('wall', [[a, UP + 2.3, z + s * .05], [b, UP + 2.3, z + s * .05], [b, 8.85, z + s * .05], [a, 8.85, z + s * .05]], [0, 0, s], [[a, 2.3], [b, 2.3], [b, 2.75], [a, 2.75]]); continue; }
    const e = Z(825), d = Z(831.2); M.quad('tile', [[a, UP + .004, e], [b, UP + .004, e], [b, UP + .004, d], [a, UP + .004, d]], [0, 1, 0], [[a, e], [b, e], [b, d], [a, d]]); }
  bed(M, X, Z);
  for (const r of D2.flat) { const w = r[2] - r[0], d = r[3] - r[1]; if (min(w, d) < 9.6) continue; const nx = max(1, round(w / (w > d ? 30 : 36))), ny = max(1, round(d / (w > d ? 36 : 30))); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = X(r[0] + w * (i + .5) / nx), b = Z(r[1] + d * (j + .5) / ny), h = r[5] - .012; M.quad('lamp', [[a - .6, h, b - .3], [a + .6, h, b - .3], [a + .6, h, b + .3], [a - .6, h, b + .3]], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], false); } }
  // the way through the wall at the top of the lobby stairs: jambs, a floor, and two steps down to the grass
  { const x = X(OUT[0]), c = Z(OUT[1]), w = 1.03, d = .59; for (const s of [-1, 1]) M.box('frame', x + d / 2, UP, c + s * (w / 2 + .02), d + .02, 2.2, .05); M.box('frame', x + d / 2, UP + 2.18, c, d + .02, .05, w + .08); M.stair('riser', x + d / 2, UP - .2, c, d + .04, .198, w); }
  // something to hold on the stairs, and a plain wall in the physics so nobody falls off the side
  const rail = (x0, y0, x1, y1, z) => { const n = max(2, round(abs(x1 - x0) / .28)); M.rail([x0, y0 + .92, z], [x1, y1 + .92, z]); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; M.box('dark', x, y, z, .025, .92, .025); } M.fence([x0, z], [x1, z], y0, y1, 1.05); };
  for (const w of WELLS) if (w.n) flights(M, X, Z, w, rail);
  // ---- the stair beside the Cave: 8 steps east, 11 back west, 11 east again
  const xe = 267, xw = 236, t = X(1) - X(0), T = (xe - xw) * t / 11, W = 14.6 * t, north = Z(83.6), south = Z(100), east = (X(xe) + X(278.5)) / 2, ew = X(278.5) - X(xe), west = (X(219) + X(xw)) / 2, ww = X(xw) - X(219), full = Z(108) - Z(76), mid = Z(92), slab = .2;
  const step = (x, z, n, solid) => M.tread('riser', x, solid ? B : B + n * R - slab - R, z, T + .002, solid ? n * R : slab + R, W);
  for (let i = 1; i <= 8; i++) step(X(xe) - T * (8 - i + .5), north, i, true);
  M.stair('riser', east, B, mid, ew, 8 * R, full); for (let i = 1; i <= 11; i++) step(X(xe) - T * (i - .5), south, 8 + i); M.stair('riser', west, B + 19 * R - slab, mid, ww, slab, full); for (let i = 1; i <= 11; i++) step(X(xw) + T * (i - .5), north, 19 + i);
  M.slope(X(xe) - 8 * T, X(xe) - T, B, B + 8 * R, R, north, W, X(xe)); M.slope(X(xe), X(xe) - 10 * T, B + 8 * R, B + 19 * R, R, south, W, X(xw)); M.slope(X(xw), X(xw) + 10 * T, B + 19 * R, UP, R, north, W, X(xe));
  // the top landing runs through the doorway to the hall
  // (plain surfaces, without slab edges hidden in the floor: feet catch on those)
  const flat = (x0, y0, x1, y1) => { const a = X(x0), b = X(x1), c = Z(y0), d = Z(y1), uv = [[a, c], [b, c], [b, d], [a, d]]; M.quad('tile', [[a, UP, c], [b, UP, c], [b, UP, d], [a, UP, d]], [0, 1, 0], uv); M.quad('ceiling', [[a, UP - slab, c], [b, UP - slab, c], [b, UP - slab, d], [a, UP - slab, d]], [0, -1, 0], uv, false); };
  flat(xe, 76, 278.5, 108); flat(278.5, 83.6, 285.5, 92.8); M.quad('riser', [[X(xe), UP - slab, Z(91.4)], [X(xe), UP - slab, Z(108)], [X(xe), UP, Z(108)], [X(xe), UP, Z(91.4)]], [-1, 0, 0], [[0, 0], [1, 0], [1, .2], [0, .2]], false);
  for (const y of [83.6, 92.8]) M.quad('wall', [[X(278.5), UP, Z(y)], [X(285.7), UP, Z(y)], [X(285.7), 8.85, Z(y)], [X(278.5), 8.85, Z(y)]], [0, 0, y < 88 ? 1 : -1], [[0, 0], [.7, 0], [.7, 2.7], [0, 2.7]]);
  M.quad('ceiling', [[X(278.5), UP + 2.17, Z(83.6)], [X(285.7), UP + 2.17, Z(83.6)], [X(285.7), UP + 2.17, Z(92.8)], [X(278.5), UP + 2.17, Z(92.8)]], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  // rails: something to hold, and a plain wall in the physics so nobody falls off the side
  const zs = Z(92.2), za = Z(91.4); rail(X(xe) - 8 * T, B, X(xe), B + 8 * R, za); rail(X(xe), B + 8 * R, X(xw), B + 19 * R, zs); rail(X(xw), B + 19 * R, X(xe), UP, za);
  if (!ON) { M.fence([X(xe), Z(91.4)], [X(xe), Z(108)], UP, UP, 1.05); for (let i = 0; i <= 6; i++) M.box('dark', X(xe) + .03, UP, Z(91.4) + (Z(108) - Z(91.4)) * i / 6, .025, .92, .025); M.box('metal', X(xe) + .03, UP + .9, (Z(91.4) + Z(108)) / 2, .05, .05, Z(108) - Z(91.4)); }
}

// The bed beside the upper entrance: clear glass in a dark frame towards the hall and the doors, a plain wall at its far end, and a lid.
// Open to the hall: a low brick edge (src/places/campus/balloons.js), a beam under the ceiling, and nothing between them. The physics keep feet out of the balloons.
function bed(M, X, Z) {
  const [x0, x1] = [X(BED[0]), X(BED[2])], [z0, z1] = [Z(BED[1]), Z(BED[3])], top = 8.58, C = 8.85, uv = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
  const side = (ax, w, p, q) => { M.wall3(ax ? [w, p] : [p, w], ax ? [w, q] : [q, w], UP, C);
    for (const s of [-1, 1]) { const v = w + s * .045, P = (t, y) => ax ? [v, y, t] : [t, y, v]; M.quad('wall', [P(p, top), P(q, top), P(q, C), P(p, C)], ax ? [s, 0, 0] : [0, 0, s], uv(p, q, top, C), false); } };
  side(0, z1, x0, x1); side(1, x1, z0 + .1, z1); M.box('wall', x1, top, z1, .11, C - top, .11);
  M.quad('wall', [[x0 + .01, UP, z0 - .1], [x0 + .01, UP, z1], [x0 + .01, C, z1], [x0 + .01, C, z0 - .1]], [1, 0, 0], uv(z0, z1, UP, C), false); M.quad('ceiling', [[x0, 8.6, z0 - .1], [x1, 8.6, z0 - .1], [x1, 8.6, z1], [x0, 8.6, z1]], [0, -1, 0], uv(x0, x1, z0, z1), false); M.wall3([x0, z0], [x1, z0], UP - .1, C);
}

// Two flights with a landing between them. The top landing is a plain surface: feet catch on slab edges hidden in a floor.
function flights(M, X, Z, { r, f, from, to, back, low, high, n: [a, b] }, rail) {
  const d = sgn(to - from), xs = X(from), xm = X(to), xt = X(back), T1 = (xm - xs) / (a - 1), T2 = (xt - xm) / (b - 1), slab = .2, mid = s => (Z(s[0]) + Z(s[1])) / 2, wide = s => Z(s[1]) - Z(s[0]), y0 = Z(r[1]), y1 = Z(r[3]), H = f + a * R;
  for (let i = 1; i < a; i++) M.tread('riser', xs + T1 * (i - .5), f, mid(low), abs(T1) + .002, i * R, wide(low));
  const end = X(d > 0 ? r[2] : r[0]), top = X(d > 0 ? r[0] : r[2]); M.stair('riser', (xm + end) / 2, f, (y0 + y1) / 2, abs(end - xm), a * R, y1 - y0);
  for (let i = 1; i < b; i++) M.tread('riser', xm + T2 * (i - .5), H + i * R - slab - R, mid(high), abs(T2) + .002, slab + R, wide(high));
  M.slope(xs, xm, f, H, R, mid(low), wide(low), xm); M.slope(xm, xt, H, UP, R, mid(high), wide(high), xt);
  const p = min(xt, top), q = max(xt, top), uv = [[p, y0], [q, y0], [q, y1], [p, y1]]; M.quad('tile', [[p, UP, y0], [q, UP, y0], [q, UP, y1], [p, UP, y1]], [0, 1, 0], uv); M.quad('ceiling', [[p, UP - slab, y0], [q, UP - slab, y0], [q, UP - slab, y1], [p, UP - slab, y1]], [0, -1, 0], uv, false); M.quad('riser', [[xt, UP - slab - .01, y0], [xt, UP - slab - .01, y1], [xt, UP, y1], [xt, UP, y0]], [d, 0, 0], [[0, 0], [1, 0], [1, .2], [0, .2]], false);
  const up = low[0] > high[0], zl = Z(up ? low[0] : low[1]), zh = Z(up ? high[1] : high[0]), far = Z(up ? low[1] : low[0]); rail(xs, f, xm, H, zl); rail(xm, H, xt, UP, zh);
  if (!ON) { M.fence([xt, zh], [xt, far], UP, UP, 1.05); for (let i = 0; i <= 6; i++) M.box('dark', xt - d * .03, UP, zh + (far - zh) * i / 6, .025, .92, .025); M.box('metal', xt - d * .03, UP + .9, (zh + far) / 2, .05, .05, abs(far - zh)); }
  M.quad('lamp', [[(p + q) / 2 - .3, UP - slab - .012, (y0 + y1) / 2 - .3], [(p + q) / 2 + .3, UP - slab - .012, (y0 + y1) / 2 - .3], [(p + q) / 2 + .3, UP - slab - .012, (y0 + y1) / 2 + .3], [(p + q) / 2 - .3, UP - slab - .012, (y0 + y1) / 2 + .3]], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], false);
}

// Signs that hang from the ceiling: plan x and y, which way the hallway runs (0: along x, 1: along y), and what each face says. The first face is read walking towards smaller x or y.
const HANG = [
  [110, 990, 1, '\u2190 Elevators', 'Restroom \u2192'], [110, 900, 1, '\u2191 Stairs', 'Elevators \u2192'], [214, 861, 0, '\u2191 Elevators', '\u2191 Offices, labs'], [214, 1040, 0, '\u2191 Elevators', '\u2191 Offices'],
  [405, 640, 1, '\u2191 Elevator, back wing', 'Stairs \u2192'], [424, 470, 1, '\u2191 Labs, offices', '\u2191 Elevator, front wing'], [500, 418, 0, '\u2190 Elevator', 'Stairs \u2192'], [330, 73.5, 0, '\u2190 Stairs', '\u2191 Offices'], [-20, 846, 0, '\u2191 Offices', '\u2191 Elevators, lobby'], [-20, 1042, 0, '\u2191 Offices', '\u2191 Elevators, lobby']];
const HY = 8.42;

// Furniture. The plan shows none, so all of it is made up; the columns and the counter in the kitchen are on it.
export function rooms2(I, M, X, Z) {
  I.seats2 = [[149.6, 971.9, 1], [170.4, 971.9, -1], [149.6, 988.2, 1], [-50.7, 872.4, 0], [-14, 887.4, 0]].map(([x, y, q]) => ({ at: I.world(x, y), y: UP + I.D.base, h: q * Math.PI / 2 + Math.PI - I.D.origin[2] }));      // where somebody sits
  const { box, chair, table, plant } = I.kit, F = UP, N = Math.PI, tv = (x, y, w, h, n, yy = F + 1) => { const a = n[0] ? 0 : 1; box('dark', x + n[0] * .3, yy, y + n[1] * .3, a ? w : .05, h, a ? .05 : w); box('screen', x + n[0] * .65, yy + .04, y + n[1] * .65, a ? w - .08 : .03, h - .08, a ? .03 : w - .08); };
  // the conference room off the lobby
  table(160, 976, 1.4, 4.8, F, 6, true); tv(160, 939.5, 2.3, 1.3, [0, 1]); box('white', 189.8, F + .95, 976, .03, 1.2, 3.0); box('cabinet', 170, F, 1026.4, 1.9, .75, .46, true); box('counter', 170, F + .75, 1026.4, 1.95, .03, .5); box('dark', 165, F + .78, 1026.4, .3, .3, .25); plant(186.5, 1025.3, F); plant(132.6, 943, F); box('dark', 160, F + .75, 976, .22, .05, .22);
  // the big shared one: a long table, and chairs along the wall for whoever comes late
  table(420, 790, 5.6, 1.5, F, 7, false); chair(386, 790, N / 2, F); chair(454, 790, -N / 2, F); box('white', 420, F + .85, 748.3, 3.4, 1.7, .03); box('dark', 420, F + 2.55, 748.7, 3.6, .1, .1); for (let i = 0; i < 7; i++) chair(396 + i * 8, 838, N, F); box('white', 469.2, F + .95, 790, .03, 1.2, 3.4); box('cabinet', 374, F, 776, .46, .75, 2.2, true); box('counter', 374, F + .75, 776, .5, .03, 2.25); plant(374.5, 752, F); plant(466, 752, F); box('dark', 420, 8.4, 790, .4, .16, .34); box('metal', 420, 8.56, 790, .04, .29, .04); box('dark', 408, F + .75, 790, .22, .05, .22); box('dark', 432, F + .75, 790, .22, .05, .22);
  box('wall', 377.6, F, 804.5, .46, 2.75, .46, true); box('wall', 284, F, 806.4, .46, 2.75, .28, true);
  // the kitchen: counter with a sink, cabinets over it, refrigerator, water, two tables
  box('cabinet', 298.6, F, 824.5, .62, .88, 2.7, true); box('counter', 298.5, F + .88, 824.5, .66, .04, 2.75); box('cabinet', 300.1, F + 1.45, 824.5, .34, .7, 2.7); box('white', 298.2, F, 807.9, .7, 1.75, .56, true); box('metal', 298.4, F + .921, 829, .4, .012, .55); box('steel', 300.6, F + .92, 829, .03, .26, .03); box('steel', 299.6, F + 1.17, 829, .2, .025, .03); box('dark', 299, F + .92, 820, .36, .28, .48); box('dark', 299, F + .92, 814.5, .3, .36, .24); box('white', 299, F + .92, 836, .16, .24, .16);
  table(259, 814, 1.5, .85, F, 2, false); table(259, 831, 1.5, .85, F, 2, false); box('white', 281.5, F, 808.9, .32, 1.0, .32, true); box('screen', 281.5, F + 1, 808.9, .26, .36, .26); plant(249.3, 838, F); box('dark', 246.8, F + 1.05, 822.5, .03, .7, 1.1);
  // the classroom: three rows that look at the board on the south wall
  for (const z of [878, 893, 908]) for (const x of [-44.3, -14]) { box('desk', x, F + .71, z, 2.0, .035, .5); for (const e of [-.9, .9]) M.box('metal', X(x) + e, F, Z(z), .05, .71, .4); M.solid.push([X(x) - 1, Z(z) - .25, X(x) + 1, Z(z) + .25]); for (const o of [-6.4, 0, 6.4]) chair(x + o, z - 5.6, 0, F); }
  box('white', -33, F + .9, 934.7, 3.6, 1.2, .03); box('metal', -33, F + .88, 934.4, 3.6, .02, .08); tv(-6.5, 935, 1.3, .75, [0, -1], F + 1.25); box('table', -9, F, 921.5, .6, 1.08, .45, true); box('dark', -9, F + 1.08, 921.5, .34, .02, .24); plant(-52.8, 931, F); box('dark', -33, 8.4, 900, .4, .16, .34); box('metal', -33, 8.56, 900, .04, .29, .04);
  // the lobby by the north windows, and plants where a hallway ends or turns
  box('sofa', 167, F + .06, 841, .78, .36, 1.6, true); box('sofa', 164.1, F + .4, 841, .2, .48, 1.6, true); for (const e of [-1, 1]) box('sofa', 167, F + .4, 841 + e * 7.3, .78, .22, .16, true); box('table', 176, F + .4, 841, .6, .04, .9); box('dark', 176, F, 841, .35, .4, .5, true);
  // and a longer table for lunch in the corner where the hallways meet: its end against the wall, the way through left free
  table(180, 882.6, .8, 1.5, F, 3, true); box('white', 181.6, F + .75, 878.5, .09, .11, .09); box('dark', 178.6, F + .75, 886, .2, .02, .3);
  for (const p of [[179.7, 834.3], [43, 963.5], [90.5, 963.5], [98, 1044.6], [524.2, 1044.6], [524.2, 660.5], [231, 667.7], [-238.3, 1047], [-310, 934.2], [435.8, 507], [553.8, 67.5], [257, 350.6], [288.8, 140.8]]) plant(...p, F);
  for (const [x, y, ax] of HANG) { box('plate', x, HY - .13, y, ax ? 1.5 : .05, .26, ax ? .05 : 1.5); for (const e of [-5.5, 5.5]) box('metal', x + (ax ? e : 0), HY + .13, y + (ax ? 0 : e), .015, 8.85 - HY - .13, .015); }
}

// Signs and pictures.
export function finish2(I, wall, sign, arts) {
  const D2 = I.D.up, red = '#b3141b', put = (s, x, y, n, w = .7, h = .17, bg, lit) => wall(sign(s, bg), w, h, x, y, 8.57, n, lit), busy = [];
  for (const [x, y, ax, a, b] of HANG) { wall(sign(a), 1.5, .26, x, y, HY, ax ? [0, 1] : [1, 0]); wall(sign(b), 1.5, .26, x, y, HY, ax ? [0, -1] : [-1, 0]); }
  put('Elevators', 66, 924.5, [0, 1], .9, .2); put('Elevator', 410, 579, [1, 0], .8, .17); put('Freight elevator', 410, 547, [1, 0], 1.5, .19, '#6b4a10'); put('Restroom', 86.2, 868.5, [0, -1]); put('Restroom', 87.2, 1020.5, [0, 1]); put('Restroom', 410, 486.1, [1, 0]); put('Restroom', 437.5, 494.3, [-1, 0]);
  for (const [x, y, n] of [[87.5, 838, [0, 1]], [385.7, 684.5, [0, -1]], [522.5, 463, [0, -1]], [285.7, 88.2, [1, 0]]]) { const t = [-n[1], n[0]]; put('Stairs', x + t[0] * 3.4, y + t[1] * 3.4, n, .55, .16); put('EXIT', x - t[0] * 3.6, y - t[1] * 3.6, n, .5, .16, red, 1.2); }
  put('EXIT', 142.2, 831, [0, 1], .5, .16, red, 1.2); put('EXIT', 143, INNER + .55, [0, 1], .5, .16, red, 1.2); put('EXIT', 213.5, 115, [1, 0], .5, .16, red, 1.2);
  // pictures on the long bare walls, well apart, and clear of doors, windows, signs and elevators
  for (const w of D2.ways) busy.push([(w.r[0] + w.r[2]) / 2, (w.r[1] + w.r[3]) / 2, 14]); for (const w of D2.wins) busy.push(w[6] ? [(w[1] + w[2]) / 2, w[0], 20] : [w[0], (w[1] + w[2]) / 2, 50]); for (const [ax, w, p, wd] of D2.doors) busy.push(ax ? [w, p, wd / 2 + 14] : [p, w, wd / 2 + 14]);
  const inside = (x, y) => [[129, 939, 190, 1029], [371, 748, 470, 842], [246, 805, 302, 842], [-57, 857, 3, 935]].some(r => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]); let k = 0;
  for (const [ax, w, p, q, lo, hi, side, kind] of D2.segs) { if (kind !== 'w' || lo !== UP || hi < 8.8 || q - p < 30) continue; for (let t = p + 13; t < q - 12; t += 6) { const x = ax ? w : t, y = ax ? t : w; if (inside(x + (ax ? side : 0), y + (ax ? 0 : side)) || x > 36 && x < 96 && y > 918 || abs(x - 285.5) < 2 && y < 130 || abs(x - 410) < 2 || busy.some(b => hypot(b[0] - x, b[1] - y) < b[2])) continue; busy.push([x, y, 74]); wall(arts[k++ % 6], 1.3, .87, x, y, UP + 1.6, ax ? [side, 0] : [0, side]); } }
  wall(arts[1], 1.5, 1, 129, 976, UP + 1.6, [1, 0]); wall(arts[2], 1.5, 1, 420, 841.5, UP + 1.75, [0, -1]); wall(arts[0], 1.1, .74, 262, 841.5, UP + 1.6, [0, -1]); wall(arts[4], 1.5, 1, -56.5, 886, UP + 1.6, [1, 0]); wall(arts[5], 1.5, 1, 3, 886, UP + 1.6, [-1, 0]);
}
