// The fourth floor of NSSTC, the top one. Drawn from data/nsstc_floor4.json (tools/build_floor4.py); the furniture and the rest are below.
import { flush } from './stairsigns.js';
import * as THREE from 'three';
import { cut } from '../../render/cut.js';
import { ROOM, DESKS, DESK_Y, TABLE, RACK, CAN, CHAIRS, HIGH, PERCH, LIFT } from './sharedoffice.js';
import { deskGear } from './deskgear.js';
import { ROWS, ACROSS, DESK, SIT, PROJECTORS, MICS } from './meetroom.js';

export const F4 = 14.3, C4 = 17.05, F3 = 10.2;               // floor and ceiling above the building's zero, and the floor below
export const N4 = 3;                                          // which number this floor has among the maps and the elevators' stops
export const LINE4 = [924, 924, 410, 410];                    // where the wall in front of each elevator is up here (see LIFTS), in plan units
export const BOTTOM = false;                                   // a plain floor at the foot of the stairwells, as long as there is no third floor to meet them
const { min, max, abs, round, hypot, sign: sgn } = Math, K = 1.4178, U = x => K * x - 283.48, V = y => K * y + 6.49;      // U, V: from the fourth floor's own drawing to the first floor's units
// The stairwells that come up from the third floor. Same places as in src/places/campus/upper.js: r the well, the lower flight in `low` from `from` to `to`, back in `high` to `back`.
// out: the openings to this floor (axis, line, from, to, top). below: the one to the third floor, if its walls are to be opened there.
const HEAD = F4 + 2.15, WINDOW = [440, 516.5, 606, 15.19, 16.99];
export const WELLS4 = [
  { r: [219, 76, 278.5, 108], from: 267, to: 236, back: 267, low: [92.4, 108], high: [76, 91.6], n: [12, 12], below: [1, 278.5, 75.52, 86.04, F3 + 2.15], out: [[1, 278.5, 76, 108, C4], [0, 108, 270.5, 278.5, C4]] },
  { r: [39.5, 802, 95, 826], from: 82, to: 53, back: 82, low: [802, 813.5], high: [815.5, 826], n: [12, 12], below: [0, 826, 82.26, 93.21, F3 + 2.15], out: [[0, 826, 83, 92, C4]] },
  { r: [379.5, 686.5, 436.5, 709.5], from: 393.5, to: 423, back: 393.5, low: [699, 709.5], high: [686.5, 697], n: [12, 12], below: [0, 686.5, 380.35, 390.88, F3 + 2.15], out: [[0, 686.5, 380.5, 390, HEAD]] },
  { r: [464, 467, 528, 500], from: 510.5, to: 478.3, back: 510.5, low: [484.3, 500], high: [467, 482.7], n: [12, 12], below: [0, 467, 517.45, 528.41, F3 + 2.15], out: [[0, 467, 517.5, 527, HEAD]] }];

export const load4 = async () => (await fetch('data/nsstc_floor4.json')).json();

// The shell of the building has flat slabs inside, at the edges of its bands of brick. Take them out where people walk now, and leave everything near the outside walls alone.
export function clear4(shell, D) {
  const [ox, oz, th] = D.origin, c = Math.cos(th), s = Math.sin(th), k = D.k, base = D.base;
  for (const [x0, y0, x1, y1, lowest = F3 - .1] of [[-262, 822, 212, 1070], [38, 803, 96, 824], [210, 634, 548, 1070], [400, 484, 438.2, 640], [368.5, 500, 412, 616], [224, 40, 578, 486], [216, 74, 280, 110], [463, 484, 530, 500.5], [400, 484, 463, 499], [ROOM[0] - .5, 806, ROOM[2] + .5, 838.5, F4 - .1]]) { const u = ((x0 + x1) / 2 - D.px[0]) * k, v = ((y0 + y1) / 2 - D.px[1]) * k, h = (y1 - y0) * k / 2; cut(shell, { at: [ox + u * c - v * s, oz + u * s + v * c], u: [c, s], w: (x1 - x0) * k, y0: base + lowest, y1: base + C4 + .12, near: -h, far: h }); }
  // the long window of the link: the shell's dark glass goes, its bars stay, and src/places/campus/inside.js puts a pane there that you can see through
  const [w, a, b, lo, hi] = WINDOW, u = (w - D.px[0]) * k, v = ((a + b) / 2 - D.px[1]) * k; shell.traverse(o => { if (o.isMesh && /^Glass(Dark)?([._]?\d+)?$/.test(o.name)) cut(o, { at: [ox + u * c - v * s, oz + u * s + v * c], u: [c, s], w: 5 * k, y0: base + lo, y1: base + hi, near: (a - b) * k / 2, far: (b - a) * k / 2 }); });
  // the shared office: its window runs on from the band of glass past the corner of the wing and through the bricks of the stair tower. The dark glass and its upright bars go, src/places/campus/inside.js puts one long pane there.
  const slab = (name, x0, x1, y0, y1, h0, h1) => { const u = ((x0 + x1) / 2 - D.px[0]) * k, v = ((y0 + y1) / 2 - D.px[1]) * k; shell.traverse(o => { if (o.isMesh && name.test(o.name)) cut(o, { at: [ox + u * c - v * s, oz + u * s + v * c], u: [c, s], w: (x1 - x0) * k, y0: base + h0, y1: base + h1, near: (y0 - y1) * k / 2, far: (y1 - y0) * k / 2 }); }); };
  slab(/^Glass/, ROOM[0] + 1, -3, 801, 807, 15.2, 17); slab(/^Metal/, ROOM[0] + 1, -4.6, 802.6, 803.75, 15.3, 16.92); slab(/^Brick/, 5.5, ROOM[2] - .5, 804.5, 806.5, 15.25, 16.95);
}

export function at4(D4, x, y) {
  const r = D4.flat.find(r => x >= r[0] && x < r[2] && y >= r[1] && y < r[3]); if (r) return r;
  const w = WELLS4.find(({ r }) => x >= r[0] && x < r[2] && y >= r[1] && y < r[3]); return w && [...w.r, F3, C4, 'tile'];
}

export function draw4(M, D, D4, X, Z) {
  const n0 = M.things.length, k0 = D.k;
  for (const [x0, y0, x1, y1, f, h, k] of D4.flat) { const a = X(x0), b = X(x1), e = Z(y0), d = Z(y1), uv = [[a, e], [b, e], [b, d], [a, d]]; M.quad(k, [[a, f, e], [b, f, e], [b, f, d], [a, f, d]], [0, 1, 0], uv); M.quad('ceiling', [[a, h, e], [b, h, e], [b, h, d], [a, h, d]], [0, -1, 0], uv); }
  for (const [ax, w, p, q, lo, hi, side, kind] of D4.segs) { const L = ax ? X : Z, T = ax ? Z : X, v = L(w), a = T(p), b = T(q), n = ax ? [side, 0, 0] : [0, 0, side], P = (t, h, o = 0) => ax ? [v + side * o, h, t] : [t, h, v + side * o]; M.quad('wall', [P(a, lo), P(b, lo), P(b, hi), P(a, hi)], n, [[a, lo], [b, lo], [b, hi], [a, hi]]); if (lo === F4) M.quad('base', [P(a, lo, .012), P(b, lo, .012), P(b, lo + .1, .012), P(a, lo + .1, .012)], n, [[a, 0], [b, 0], [b, 1], [a, 1]], false); }
  // closed doors. hinge: 1 at the far end (east or south), -1 at the near one, 0 for two leaves. A door that opens out into the hallway shows its hinges; the others sit deeper in their frame.
  const leaf = (Q, W, f, hinge, out) => { const n = hinge ? 1 : 2, d = out ? .075 : .045; Q('frame', 0, f, .02, W + .1, 2.19, .05); for (let i = 0; i < n; i++) { const lw = W / n - .03, o = hinge ? 0 : (i - .5) * W / 2, h = hinge || (i ? 1 : -1); Q('wood', o, f + .01, d, lw, 2.11, .03); Q('metal', o - h * (lw / 2 - .1), f + 1, d + .04, .12, .025, .05); if (out) for (const y of [.25, 1.05, 1.85]) Q('metal', o + h * (lw / 2 + .005), f + y, d + .016, .02, .1, .02); } };
  for (const [ax, w, p, wd, f, side, hinge, out] of D4.doors) { const W = min(wd * k0, 1.96), v = (ax ? X : Z)(w), u = (ax ? Z : X)(p); leaf((m, a, y, o, ww, h, d) => ax ? M.box(m, v + side * o, y, u + a, d, h, ww) : M.box(m, u + a, y, v + side * o, ww, h, d), W, f, hinge, out); }
  // the corners cut off by a wall with a door in it
  for (const [xa, ya, xb, yb, lo, hi, nx, ny] of D4.slants) { const a = [X(xa), Z(ya)], b = [X(xb), Z(yb)], L = hypot(b[0] - a[0], b[1] - a[1]), P = (p, y, o = 0) => [p[0] + nx * o, y, p[1] + ny * o], n = [nx, 0, ny]; M.quad('wall', [P(a, lo), P(b, lo), P(b, hi), P(a, hi)], n, [[0, lo], [L, lo], [L, hi], [0, hi]]); M.quad('base', [P(a, lo, .012), P(b, lo, .012), P(b, lo + .1, .012), P(a, lo + .1, .012)], n, [[0, 0], [L, 0], [L, 1], [0, 1]], false); }
  for (const [x, y, wd, f, nx, ny, hinge] of D4.sdoors) leaf((m, a, h0, o, w, h, d) => M.beam(m, X(x) - ny * a + nx * o, h0, Z(y) + nx * a + ny * o, w, h, d, [-ny, nx]), wd * k0, f, hinge, 0);
  // ceiling lights, evenly along every stretch of hallway and in the rooms
  for (const [x0, y0, x1, y1, step] of LIGHTS) { const w = x1 - x0, d = y1 - y0, nx = max(1, round(w / (step || 30))), ny = max(1, round(d / (step || 30))); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = X(x0 + w * (i + .5) / nx), b = Z(y0 + d * (j + .5) / ny), h = C4 - .012; M.quad('lamp', [[a - .6, h, b - .3], [a + .6, h, b - .3], [a + .6, h, b + .3], [a - .6, h, b + .3]], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], false); } }
  for (const w of WELLS4) well(M, X, Z, w);
  M.things.length = n0;
}
// In plan units: the hallways, then the rooms, each with its own row of lights.
const L4 = (a, b, c, d, s) => [U(a), V(b), U(c), V(d), s];
const LIGHTS = [L4(30, 587, 267, 598), L4(29.4, 598, 41, 725), L4(30, 725, 267, 736), L4(41, 657, 74, 668), L4(201, 657, 267, 668), L4(267, 587, 289, 736), L4(289, 591, 361, 602), L4(289, 723, 361, 734), L4(362, 459, 373, 734), L4(373, 459, 508, 470), L4(452, 471, 466, 510), L4(468, 510, 479, 591), L4(488.5, 426, 498, 459), L4(489, 299, 508, 424), L4(533, 460, 570, 497), L4(510, 459, 532, 471), L4(560, 499, 571, 727), L4(373, 591, 508, 602), L4(510, 591, 560, 602), L4(474, 658, 509, 667), L4(511, 658, 560, 667), L4(373, 723, 416, 734), L4(418, 722, 509, 734), L4(511, 716, 560, 727),
  L4(379, 282, 592, 298), L4(379, 74, 392, 282), L4(379, 298, 393, 324), L4(391, 79, 413, 92), L4(401, 47, 413, 79), L4(375, 40, 430, 47), L4(430, 42, 592, 54), L4(579, 54, 592, 322), L4(395, 150, 579, 166), L4(561, 299, 579, 322), L4(395, 199, 420, 209),
  L4(291, 630, 333, 661), L4(375, 563, 410, 589), L4(375, 471, 451, 561), L4(451, 511, 466, 561), L4(481, 498, 531, 589), L4(208, 600, 232, 628), L4(239, 604, 251, 628), L4(256, 609, 265, 629, 20), L4(236, 695, 265, 714), L4(214, 696, 232, 720), [...ROOM, 30]];

// One well from the third floor to the fourth: walls, two flights with a landing between them, rails, a lamp and the ceiling over it.
function well(M, X, Z, { r, from, to, back, low, high, n: [a, b], out, below }) {
  const f = F3, T = F4, R = (T - f) / (a + b), d = sgn(to - from), xs = X(from), xm = X(to), xt = X(back), T1 = (xm - xs) / (a - 1), T2 = (xt - xm) / (b - 1), slab = .2, mid = s => (Z(s[0]) + Z(s[1])) / 2, wide = s => Z(s[1]) - Z(s[0]), x0 = X(r[0]), x1 = X(r[2]), y0 = Z(r[1]), y1 = Z(r[3]), H = f + a * R;
  for (const [ax, w, p, q, side] of [[0, r[1], r[0], r[2], 1], [0, r[3], r[0], r[2], -1], [1, r[0], r[1], r[3], 1], [1, r[2], r[1], r[3], -1]]) {
    const L = ax ? X : Z, S = ax ? Z : X, v = L(w), wall = (s, e, lo, hi) => { if (e - s < .01 || hi - lo < .01) return; const P = (t, h) => ax ? [v, h, t] : [t, h, v], a = S(s), b = S(e); M.quad('wall', [P(a, lo), P(b, lo), P(b, hi), P(a, hi)], ax ? [side, 0, 0] : [0, 0, side], [[a, lo], [b, lo], [b, hi], [a, hi]]); };
    const holes = [...(out || []).map(o => [...o, T]), ...(below ? [[...below, f]] : [])].filter(o => o[0] === ax && abs(o[1] - w) < .6), cuts = [...new Set([p, q, ...holes.flatMap(o => [max(p, o[2]), min(q, o[3])])])].sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) { const m = (cuts[i - 1] + cuts[i]) / 2; let y = f; for (const o of holes.filter(o => m > o[2] && m < o[3]).sort((a, b) => a[5] - b[5])) { wall(cuts[i - 1], cuts[i], y, o[5]); y = o[4]; } wall(cuts[i - 1], cuts[i], y, C4); }
  }
  const uv = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; M.quad('ceiling', [[x0, C4, y0], [x1, C4, y0], [x1, C4, y1], [x0, C4, y1]], [0, -1, 0], uv); if (BOTTOM) M.quad('tile', [[x0, f, y0], [x1, f, y0], [x1, f, y1], [x0, f, y1]], [0, 1, 0], uv);
  for (let i = 1; i < a; i++) M.tread('riser', xs + T1 * (i - .5), f + i * R - slab - R, mid(low), abs(T1) + .002, slab + R, wide(low));
  const end = X(d > 0 ? r[2] : r[0]), top = X(d > 0 ? r[0] : r[2]); M.stair('riser', (xm + end) / 2, H - slab, (y0 + y1) / 2, abs(end - xm), slab, y1 - y0);
  for (let i = 1; i < b; i++) M.tread('riser', xm + T2 * (i - .5), H + i * R - slab - R, mid(high), abs(T2) + .002, slab + R, wide(high));
  M.slope(xs, xm, f, H, R, mid(low), wide(low), xm); M.slope(xm, xt, H, T, R, mid(high), wide(high), xt);
  const p = min(xt, top), q = max(xt, top), u2 = [[p, y0], [q, y0], [q, y1], [p, y1]]; M.quad('tile', [[p, T, y0], [q, T, y0], [q, T, y1], [p, T, y1]], [0, 1, 0], u2); M.quad('ceiling', [[p, T - slab, y0], [q, T - slab, y0], [q, T - slab, y1], [p, T - slab, y1]], [0, -1, 0], u2, false); M.quad('riser', [[xt, T - slab - .01, y0], [xt, T - slab - .01, y1], [xt, T, y1], [xt, T, y0]], [d, 0, 0], [[0, 0], [1, 0], [1, .2], [0, .2]], false);
  const rail = (x0, h0, x1, h1, z) => { const n = max(2, round(abs(x1 - x0) / .28)); M.rail([x0, h0 + .92, z], [x1, h1 + .92, z]); for (let i = 0; i <= n; i++) M.box('dark', x0 + (x1 - x0) * i / n, h0 + (h1 - h0) * i / n, z, .025, .92, .025); M.fence([x0, z], [x1, z], h0, h1, 1.05); };
  const up = low[0] > high[0], zl = Z(up ? low[0] : low[1]), zh = Z(up ? high[1] : high[0]), far = Z(up ? low[1] : low[0]); rail(xs, f, xm, H, zl); rail(xm, H, xt, T, zh);
  M.fence([xt, zh], [xt, far], T, T, 1.05); for (let i = 0; i <= 6; i++) M.box('dark', xt - d * .03, T, zh + (far - zh) * i / 6, .025, .92, .025); M.box('metal', xt - d * .03, T + .9, (zh + far) / 2, .05, .05, abs(far - zh));
  for (const x of [(p + q) / 2, (xm + xt) / 2]) M.quad('lamp', [[x - .3, C4 - .012, (y0 + y1) / 2 - .3], [x + .3, C4 - .012, (y0 + y1) / 2 - .3], [x + .3, C4 - .012, (y0 + y1) / 2 + .3], [x - .3, C4 - .012, (y0 + y1) / 2 + .3]], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], false);
}

// The doors that open. `add` is the one in src/places/campus/inside.js. h: which end the hinges are on, s: which way it swings on the plan (the ones people push open swing away from them, like everywhere else).
export function doors4(I, D4, add) {
  const th = I.D.origin[2]; for (const w of D4.ways) {
    const [x0, y0, x1, y1] = flush(w, 3), ax = x1 - x0 < y1 - y0, p = I.world((x0 + x1) / 2, (y0 + y1) / 2), yaw = ax ? (w.h > 0 ? Math.PI / 2 : -Math.PI / 2) : w.h > 0 ? Math.PI : 0; add(p[0], p[1], yaw - th, w.f, (ax ? y1 - y0 : x1 - x0) * I.D.k - .02, 2.13, w.style, { floor: 4 });
    if (!w.hold) I.mate(w, 3, I.doorMats, I.doorScene); if (w.hold) I.hold(I.doors.at(-1), (ax ? w.h : -w.h) * w.s);      // fire doors across the hallways stand open
  }
  shade4(I, D4);
}

// The sun shines through the outside walls of the shell (they are single sheets). The hallway walls, a little further out and never drawn, keep it out; only the window in the link lets it in.
function shade4(I, D4) {
  const D = I.D, k = D.k, p = [], ix = [], X = x => (x - D.px[0]) * k, Z = y => (y - D.px[1]) * k, add = (a, b, lo, hi) => { const o = p.length / 3; p.push(a[0], lo, a[1], b[0], lo, b[1], b[0], hi, b[1], a[0], hi, a[1]); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (const [ax, w, a, b, lo, hi, side] of D4.segs) { const v = w - side * .6; ax ? add([X(v), Z(a - .6)], [X(v), Z(b + .6)], lo - .05, hi + .5) : add([X(a - .6), Z(v)], [X(b + .6), Z(v)], lo - .05, hi + .5); }
  for (const { r } of WELLS4) for (const [a, b] of [[[r[0], r[1]], [r[2], r[1]]], [[r[2], r[1]], [r[2], r[3]]], [[r[2], r[3]], [r[0], r[3]]], [[r[0], r[3]], [r[0], r[1]]]]) { const cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2, q = ([x, y]) => [X(x + sgn(x - cx) * .6), Z(y + sgn(y - cy) * .6)]; add(q(a), q(b), F3, C4 + .5); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setIndex(ix); G.computeVertexNormals(); const m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); m.castShadow = true; m.name = 'shade'; I.group.add(m);
}

// ---- what stands in the rooms. The columns, the counters, the stalls and the basins are on the plan; the rest of the furniture is made up.
export function rooms4(I, M, X, Z) {
  const { box, chair, table, plant } = I.kit, F = F4, N = Math.PI, keep = I.chairs; I.chairs = [];
  const B = (m, a, b, y, c, d, h, solid) => M.box(m, (X(U(a)) + X(U(c))) / 2, F + y, (Z(V(b)) + Z(V(d))) / 2, X(U(c)) - X(U(a)), h, Z(V(d)) - Z(V(b)), solid);      // a box between two corners in the drawing's own pixels
  const tv = (x, y, w, h, n, yy = F + 1) => { const a = n[0] ? 0 : 1; box('dark', x + n[0] * .3, yy, y + n[1] * .3, a ? w : .05, h, a ? .05 : w); box('screen', x + n[0] * .65, yy + .04, y + n[1] * .65, a ? w - .08 : .03, h - .08, a ? .03 : w - .08); };
  // columns
  for (const [a, b, c, d] of [[266.5, 627.3, 270.2, 631.6], [266.5, 693.3, 270, 697], [464.2, 495.3, 468, 499.7], [530, 495.3, 533.8, 497.2], [416, 148, 420.7, 150.9], [482, 148, 486.8, 150.9], [548, 148, 552.8, 150.9], [416.3, 280, 420.6, 282.7], [480.3, 280, 486.8, 282.7], [548, 280, 552.6, 282.7], [398.2, 495.2, 402, 499.8], [530, 561, 531.2, 565.8], [398.2, 562, 402, 565.8], [332.4, 629.5, 336, 632]]) B('wall', a, b, 0, c, d, C4 - F, true);
  // the conference room off the lobby
  table(160, 921.5, 3.3, 1.25, F, 4, false); tv(189.6, 921.5, 1.7, 1, [-1, 0]); box('white', 160, F + .95, 899.9, 2.4, 1.15, .03); box('cabinet', 178, F, 941.4, 1.5, .75, .42, true); box('counter', 178, F + .75, 941.4, 1.55, .03, .45); plant(132.5, 903.4, F); box('dark', 160, F + .75, 921.5, .22, .05, .22);
  // the break room: the counter with its sink is on the plan
  B('cabinet', 409.5, 569.4, 0, 413.2, 588.9, .88, true); B('counter', 409.2, 569.2, .88, 413.2, 589, .04); B('cabinet', 411.2, 569.4, 1.45, 413.2, 588.9, .7); B('metal', 410, 574.6, .921, 412.6, 580.2, .012); box('steel', 301.7, F + .92, 825, .03, .26, .03); box('steel', 300.7, F + 1.17, 825, .2, .025, .03); box('white', 298.4, F, 809.2, .72, 1.75, .6, true); box('dark', 299.8, F + .92, 818.4, .36, .28, .48); box('dark', 299.8, F + .92, 836.5, .3, .36, .24); box('white', 299.6, F + .92, 832, .16, .24, .16);
  table(259, 814, 1.5, .85, F, 2, false); table(259, 832, 1.5, .85, F, 2, false); box('white', 281.5, F, 806.6, .32, 1, .32, true); box('screen', 281.5, F + 1, 806.6, .26, .36, .26); plant(251, 838.4, F); box('dark', 248.1, F + 1.05, 823, .03, .7, 1.1);
  // the big conference room, as somebody who knows it drew it: rows of desks that look south, two whiteboards side by side there and two more on the east wall, each with a projector of its own.
  // Beside the south boards the podium with its microphone and cables, tables for the coffee in the bay by the second door, two trash cans (src/world/trash.js) inside the first, spare chairs stacked in the corner. The pictures: finish4()
  for (const [ax, w, mid, L] of [[0, 802, 305.6, 3], [1, 356, 711, 1.82]]) for (const s of [-1, 1]) { const c = mid + s * (L / 2 + .012) / D4K, put = (m, a, y, o, l, h, d) => ax ? box(m, w - o, y, a, d, h, l) : box(m, a, y, w - o, l, h, d); put('metal', c, F + .8, .2, L, 1.62, .025); put('white', c, F + .825, .5, L - .05, 1.57, .02); put('metal', c, F + .79, .9, L * .6, .02, .09); for (const [e, m] of [[-5, 'dark'], [-3, 'screen'], [-1, 'sofa']]) put(m, c + e, F + .81, 1, .12, .018, .018); put('dark', c + 5, F + .81, 1, .15, .04, .05); }
  // a projector for each board, and three thin microphones on rods
  for (const [x, y, east] of PROJECTORS) { box('metal', x, C4 - .3, y, .04, .3, .04); box('white', x, C4 - .44, y, east ? .34 : .42, .14, east ? .42 : .34); box('dark', x + (east ? 1.9 : 0), C4 - .405, y + (east ? 0 : 1.9), east ? .03 : .1, .07, east ? .1 : .03); }
  for (const [x, y] of MICS) { box('dark', x, C4 - .02, y, .09, .02, .09); box('dark', x, C4 - .5, y, .009, .48, .009); box('dark', x, C4 - .64, y, .022, .14, .022); }
  // the desks, side by side in rows as far as the back wall, with two chairs each
  for (const y of ROWS) for (const x of ACROSS) { const [w, d] = DESK; box('desk', x, F + .705, y, w, .03, d); box('metal', x, F + .665, y, w - .16, .04, .04); for (const e of [-1, 1]) { const a = x + e * (w / 2 - .12) / D4K; box('metal', a, F, y, .05, .7, .05); box('metal', a, F, y, .05, .03, d - .04); } M.solid.push([X(x) - w / 2, Z(y) - d / 2, X(x) + w / 2, Z(y) + d / 2]); for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) M.wall3([X(x) + p[0] * w / 2, Z(y) + p[1] * d / 2], [X(x) + q[0] * w / 2, Z(y) + q[1] * d / 2], F, F + .74); for (const e of [-1, 1]) chair(x + e * 4.35, y - SIT, 0, F); }
  { const x = X(268.5), z = Z(790.5), r = Math.SQRT1_2, u = [r, r], v = [r, -r], at = (a, b) => [x + r * a + r * b, z + r * a - r * b], bm = (m, a, b, y, w, h, d, solid) => { const [p, q] = at(a, b); M.beam(m, p, y, q, w, h, d, u, solid); };
    bm('table', 0, 0, F, .62, 1.02, .46, true); bm('dark', 0, 0, F + 1.02, .7, .035, .54); bm('dark', -.1, -.02, F + 1.055, .34, .02, .24); bm('metal', .27, .12, F + 1.05, .07, .02, .07); bm('dark', .27, .12, F + 1.06, .014, .3, .014); bm('dark', .25, .1, F + 1.35, .06, .05, .045); M.solid.push([x - .38, z - .38, x + .38, z + .38]);
    bm('dark', .1, -.235, F + .2, .012, .84, .012); bm('dark', .16, -.235, F + .1, .012, .94, .012); box('dark', 268.5, F + .004, 797, .014, .012, 1.0); box('dark', 269.6, F + .004, 797, .014, .012, 1.0); box('dark', 283.5, F + .004, 801.2, 3, .012, .014); box('white', 269, F + .3, 801.8, .12, .12, .02); }
  // the coffee tables: urns with a tap, cups, napkins, a tray
  { const desk = (x, y, w, d) => { box('white', x, F + .72, y, w, .035, d); for (const a of [-1, 1]) for (const b of [-1, 1]) box('metal', x + a * (w / 2 - .05) / D4K, F, y + b * (d / 2 - .05) / D4K, .035, .72, .035); M.things.push([X(x), F, Z(y), w, .75, d, true]); M.wall3([X(x) - w / 2, Z(y) - d / 2], [X(x) + w / 2, Z(y) - d / 2], F, F + 1); M.wall3([X(x) - w / 2, Z(y) + d / 2], [X(x) + w / 2, Z(y) + d / 2], F, F + 1); M.wall3([X(x) - w / 2, Z(y) - d / 2], [X(x) - w / 2, Z(y) + d / 2], F, F + 1); M.wall3([X(x) + w / 2, Z(y) - d / 2], [X(x) + w / 2, Z(y) + d / 2], F, F + 1); M.solid.push([X(x) - w / 2, Z(y) - d / 2, X(x) + w / 2, Z(y) + d / 2]); };
    const round = (m, x, y, y0, r, h) => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; M.beam(m, X(x), y0, Z(y), r * 1.848, h, r * .765, [Math.cos(a), Math.sin(a)]); } }, urn = (x, y, m) => { round('dark', x, y, F + .755, .115, .05); round('metal', x, y, F + .805, .105, .32); round(m, x, y, F + 1.125, .112, .05); round('dark', x, y, F + 1.175, .03, .04); box('dark', x - 1.35, F + .86, y, .07, .035, .035); box('dark', x - 1.6, F + .835, y, .025, .05, .025); };
    desk(373.6, 757, .62, 1.9); urn(374.4, 751, 'dark'); urn(374.4, 755, 'dark'); urn(374.4, 759, 'sofa'); for (const [x, y, n] of [[372.4, 763.4, 7], [373.6, 763.4, 9], [374.8, 763.4, 5]]) round('white', x, y, F + .755, .04, .06 + n * .022); box('white', 372, F + .755, 749.5, .14, .06, .14);
    desk(367.5, 735, 1.0, .62); box('dark', 365.4, F + .755, 735, .42, .02, .3); for (let i = 0; i < 6; i++) box('cabinet', 363.9 + i % 3 * 1.5, F + .775, 733.9 + (i > 2 ? 1.9 : 0), .1, .05, .1); round('metal', 370.4, 734.4, F + .755, .07, .24); round('white', 371.4, 736.6, F + .755, .04, .16); }
  // spare chairs, stacked
  for (const [x, y, n, c] of [[253.5, 681, 6, 0], [260, 680.6, 5, 0], [266.5, 681.2, 4, 0], [253.8, 689, 5, 1], [260.5, 689.4, 3, 0]]) { for (let i = 0; i < n; i++) { const o = i * .25, y0 = F + .43 + i * .11; box('chair', x + o * .3, y0, y + o, .46, .045, .46); box('chair', x + o * .3, y0 + .1, y + o - 2.2, .44, .36, .035); } for (const a of [-1, 1]) for (const b of [-1, 1]) box('metal', x + a * 2, F, y + b * 2, .025, .44 + (n - 1) * .11, .025); M.solid.push([X(x) - .26, Z(y) - .26, X(x) + .26, Z(y) + .3]); M.wall3([X(x) - .25, Z(y) + .27], [X(x) + .27, Z(y) + .27], F, F + 1.2); M.wall3([X(x) + .27, Z(y) - .25], [X(x) + .27, Z(y) + .27], F, F + 1.2); }
  plant(352, 678, F); plant(251.5, 798.5, F);
  // the training classroom: a screen at every place
  box('white', 434, F + .9, 712.6, 3.4, 1.3, .03); box('metal', 434, F + .88, 712.9, 3.4, .02, .08); box('desk', 456, F + .72, 722.5, 1.5, .035, .7); M.box('cabinet', X(456), F, Z(722.5), 1.2, .72, .4, true); box('dark', 456, F + .86, 724, .56, .33, .03); chair(456, 716.5, 0, F); box('dark', 434, C4 - .45, 748, .4, .16, .34); box('metal', 434, C4 - .29, 748, .04, .29, .04);
  for (const z of [745, 760, 775, 790, 805, 820]) for (const x of [418, 451]) { box('desk', x, F + .71, z, 2.5, .035, .6); for (const e of [-1.15, 1.15]) M.box('metal', X(x) + e, F, Z(z), .05, .71, .5); M.solid.push([X(x) - 1.25, Z(z) - .3, X(x) + 1.25, Z(z) + .3]); for (const o of [-8.3, 0, 8.3]) { box('dark', x + o, F + .87, z - 1.4, .5, .3, .025); box('screen', x + o, F + .885, z - 1.22, .46, .27, .01); box('dark', x + o, F + .745, z - 1.4, .05, .14, .03); box('dark', x + o, F + .745, z + 1.4, .4, .015, .13); chair(x + o, z + 6, N, F); } }
  // the men's room: four stalls along the west wall, four urinals on a wall in the middle, basins in the bay behind it
  const wc = (a, b, n) => { const x = U(a), y = V(b), [c, d] = n; box('white', x + c * 1.4, F, y + d * 1.4, c ? .5 : .36, .4, c ? .36 : .5); box('white', x - c * 1.8, F + .38, y - d * 1.8, c ? .18 : .4, .4, c ? .4 : .18); }, basin = (a, b) => { box('white', U(a), F + .87, V(b), .42, .025, .42); box('dark', U(a), F + .894, V(b), .07, .005, .07); };
  for (const y of [607.5, 614.1, 620.7]) B('steel', 208, y - .15, .25, 219, y + .15, 1.65); for (const [a, b] of [[600, 601], [606.4, 608.6], [613, 615.2], [619.6, 621.8], [626.6, 628]]) B('steel', 218.8, a, .25, 219.1, b, 1.65); for (const y of [603.7, 610.8, 617.4, 624.3]) wc(210, y, [1, 0]);
  B('wall', 232, 600, 0, 234.1, 619, C4 - F, true); for (const y of [603, 607.8, 612.6, 617.2]) { B('white', 229.8, y - 1.1, .5, 232, y + 1.1, .75); B('steel', 230.3, y + 2.2, .7, 232, y + 2.35, .9); }
  B('cabinet', 234.1, 604.6, .1, 238.8, 619, .74, true); B('counter', 234.1, 604.5, .84, 239, 619.1, .035); for (const y of [607, 611.6, 616]) basin(236.4, y); B('lift', 234.1, 605, 1.15, 234.3, 618.6, .9); B('wall', 254.9, 609, 0, 256, 619, C4 - F, true); B('cabinet', 250.6, 604.6, .1, 254.9, 619, .74, true); B('counter', 250.4, 604.5, .84, 254.9, 619.1, .035); for (const y of [608, 614]) basin(252.6, y); B('lift', 254.7, 605, 1.15, 254.9, 618.6, .9); B('counter', 234.1, 600, .84, 254.9, 604.5, .035); B('cabinet', 234.1, 600, .1, 254.9, 604.3, .74, true);
  // the women's room: three stalls, three basins
  B('wall', 232.6, 696, 0, 234.1, 702.6, C4 - F, true); B('wall', 232.6, 709.5, 0, 234.2, 721, C4 - F, true); for (const x of [221.4, 227.4]) B('steel', x - .15, 709.4, .25, x + .15, 721, 1.65); for (const [a, b] of [[214, 214.9], [220.6, 222.2], [226.6, 228.2], [231.8, 232.6]]) B('steel', a, 709.2, .25, b, 709.5, 1.65); for (const x of [217.4, 224.4, 230]) wc(x, 718.9, [0, -1]);
  B('cabinet', 234.3, 715.2, .1, 254.3, 719.6, .74, true); B('counter', 234.2, 715, .84, 254.4, 719.6, .035); for (const x of [239.8, 244.5, 249.2]) basin(x, 717.2); B('lift', 235, 719.4, 1.15, 253.6, 719.6, .9);
  // the two coffee bars of the back wing
  B('cabinet', 394.5, 92.6, 0, 408.4, 97, .88, true); B('counter', 394.3, 92.4, .88, 408.6, 97, .04); B('metal', 396.6, 93.2, .921, 399.6, 96, .012); box('dark', U(404), F + .92, V(95), .3, .36, .26); box('white', U(406.6), F + .92, V(95), .14, .22, .14); B('white', 409.4, 93.3, 0, 413, 97, 1.1, true);
  B('cabinet', 556.5, 300.5, 0, 560.5, 311.8, .88, true); B('counter', 556.4, 300.4, .88, 560.8, 311.9, .04); B('metal', 557, 301.4, .921, 559.8, 304.6, .012); box('dark', U(558), F + .92, V(309), .26, .36, .3);
  // the secretary's corner of the front wing
  box('desk', U(552), F + .72, V(486), 1.6, .035, .75); M.box('cabinet', X(U(552)), F, Z(V(486)) + .1, 1.4, .72, .4, true); box('dark', U(551), F + .86, V(486), .56, .33, .03); box('dark', U(551), F + .755, V(486), .05, .14, .03); chair(U(552), V(491), N, F); box('cabinet', U(536), F, V(493.5), .9, 1.3, .45, true); box('sofa', U(535.6), F, V(480), .75, .42, 1.6, true); box('sofa', U(534.2), F + .42, V(480), .2, .4, 1.6); 
  office4(I, M, B, tv);
  // the lobby, and plants where a hallway ends or turns
  box('sofa', U(286.3), F, V(615), .7, .42, 1.7, true); box('sofa', U(288.2), F + .42, V(615), .18, .42, 1.7);
  for (const [a, b] of [[230.5, 674.6], [264.6, 674.6], [286.8, 700], [286.7, 606], [464.4, 507.5], [505.6, 420.5], [505.6, 302.5], [588.5, 57], [575.8, 319.4], [382, 78], [32, 660]]) plant(U(a), V(b), F);
  I.chairs4 = I.chairs; I.chairs = keep;      // kept apart, so nobody is sent up here for a seat
  for (const [xa, ya, xb, yb, , , nx, ny] of I.D.last.slants) for (let i = 0; i < 6; i++) { const t = (i + .5) / 6, x = X(xa + (xb - xa) * t) - nx * .15, z = Z(ya + (yb - ya) * t) - ny * .15; M.solid.push([x - .12, z - .12, x + .12, z + .12]); }
}

// The shared office: desks at the window, looking out, a high meeting table with bar chairs with a screen at its end, a rack of books and boxes, a small one with the kettle. What moves in it is in src/places/campus/sharedoffice.js.
function office4(I, M, B, tv) {
  const { box, table, chair } = I.kit, F = F4, [x0, y0, x1, y1] = ROOM; const solid = (x, y, w, d) => M.solid.push([(x - I.D.px[0]) * I.D.k - w / 2, (y - I.D.px[1]) * I.D.k - d / 2, (x - I.D.px[0]) * I.D.k + w / 2, (y - I.D.px[1]) * I.D.k + d / 2]); for (const [x, wide, own] of DESKS) I.station(x, DESK_Y, Math.PI, F, { own, up: false, wide, gear: deskGear(own), look: own === 'token' ? [0, -.55] : [0] });
  const [tx, ty, tw, td] = TABLE; box('table', tx, F + HIGH - .045, ty, tw, .045, td); for (const e of [-1, 1]) { box('dark', tx + e * (tw / 2 - .28) / I.D.k, F, ty, .1, HIGH - .045, .1); box('dark', tx + e * (tw / 2 - .28) / I.D.k, F, ty, .1, .03, td - .16); } box('dark', tx, F + .2, ty, tw - .56, .05, .05); M.things.push([(tx - I.D.px[0]) * I.D.k, F, (ty - I.D.px[1]) * I.D.k, tw - .1, HIGH, td - .1, false]); solid(tx, ty, tw, td);      // [the table one stands or perches at]
  // Bar chairs: a seat at hip height, a low back, four legs and a ring for the feet. Friends leave the middle one on the window side alone.
  CHAIRS.forEach(([x, y, r], i) => { const s = Math.sin(r), c = Math.cos(r), P = (m, a, b, h, w, t, d) => { const f = Math.abs(c) > .5; box(m, x + (s * b + c * a) / I.D.k, F + h, y + (c * b - s * a) / I.D.k, f ? w : d, t, f ? d : w); }; P('chair', 0, 0, PERCH - .055, .4, .055, .4); P('chair', 0, -.19, PERCH + .1, .38, .26, .035); for (const e of [-1, 1]) { P('steel', e * .15, -.19, PERCH - .02, .02, .16, .02); for (const o of [-1, 1]) P('steel', e * .17, o * .17, 0, .025, PERCH - .055, .025); P('steel', e * .17, 0, .27, .02, .02, .34); P('steel', 0, e * .17, .27, .34, .02, .02); } solid(x, y, .42, .42); M.things.push([(x - I.D.px[0]) * I.D.k, F, (y - I.D.px[1]) * I.D.k, .38, PERCH, .38, false]); if (i !== 1) I.chairs.push({ at: I.world(x, y), y: F + I.D.base, h: r + Math.PI - I.D.origin[2], lift: LIFT }); });
  tv(x1, ty, 1.5, .88, [-1, 0]);
  const ry = 829, rx = x0 + 1.9, L = 1.3; for (const e of [-1, 1]) for (const d of [-1, 1]) box('steel', rx + d * 1.55, F, ry + e * (L / 2 - .02) / I.D.k, .03, 1.9, .03); for (const h of [.12, .55, .98, 1.41, 1.84]) box('metal', rx, F + h, ry, .34, .025, L); solid(rx, ry, .36, L);
  const C = ['cabinet', 'sofa', 'dark', 'white', 'counter', 'rug']; [.145, .575, 1.005, 1.435].forEach((h, k) => { for (let i = 0, t = -.58; t < .55; i++) { const book = (i + k) % 5 < 3, w = book ? .035 + .012 * ((i * 7 + k) % 3) : .24; if (t + w > .6) break; box(C[(i * 5 + k * 2) % 6], rx, F + h, ry + (t + w / 2) / I.D.k, book ? .22 : .28, book ? .24 + .02 * ((i * 3 + k) % 4) : .2, w - .004); t += w + (i % 7 === 6 ? .12 : .004); } });
  const [a, b] = RACK; for (const e of [-1, 1]) for (const d of [-1, 1]) box('steel', a + e * 1.85, F, b + d * 1.85, .025, .8, .025); for (const h of [.15, .47, .8]) box(h > .7 ? 'table' : 'metal', a, F + h, b, .4, .025, .4); solid(a, b, .4, .4); solid(...CAN, .3, .3); box('white', a - .9, F + .175, b, .12, .16, .2); box('cabinet', a + .9, F + .175, b, .14, .12, .22); box('white', a - .8, F + .495, b, .16, .1, .16);
  // between the corner of the wing and the stair tower the outside of the room shows: bands above and below the glass, and the underside
  for (const [h, t] of [[-.12, 1.07], [2.65, .5]]) B_(M, I, -3, 6.2, y0 - .9, y0 - .5, F + h, t); B_(M, I, -3, 6.2, y0 - .9, y1 + 1, F - .16, .1); B_(M, I, -3, 6.2, y0 - .9, y1 + 1, F + 2.95, .1);
}
const B_ = (M, I, xa, xb, ya, yb, h, t) => { const k = I.D.k, [px, py] = I.D.px; M.box('riser', ((xa + xb) / 2 - px) * k, h, ((ya + yb) / 2 - py) * k, (xb - xa) * k, t, (yb - ya) * k); };

// Signs that hang from the ceiling, like on the second floor: plan x and y, which way the hallway runs, and what each face says. The first face is read walking towards smaller x or y.
const HANG = [[278, 707, 1, '\u2190 Elevators', 'Restroom \u2192'], [278, 640, 1, '\u2191 Stairs', '\u2192 Elevators'], [345, 596.5, 0, '\u2191 Elevators', '\u2191 Offices, classrooms'], [345, 728.5, 0, '\u2191 Elevators', '\u2191 Offices'], [493.4, 446, 1, '\u2191 Elevator, back wing', '\u2193 Stairs'], [498.6, 312, 1, '\u2191 Labs, offices', '\u2191 Elevator, front wing'], [540, 290, 0, '\u2190 Elevator', 'Stairs \u2192'], [440, 48, 0, '\u2190 Stairs', '\u2191 Labs, offices'], [180, 592.5, 0, '\u2191 Offices', '\u2191 Elevators'], [180, 730.5, 0, '\u2191 Offices', '\u2191 Elevators']], HY = F4 + 2.32;
const D4K = .0985;      // metres in one unit of the plan
// What the four projectors show: a title page and the plan of the day, and two charts on the room's other wall.
function slide(n) {
  const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 1024; c.height = 576; q.fillStyle = n % 2 ? '#f7f8fa' : '#10243d'; q.fillRect(0, 0, 1024, 576); const text = (s, x, y, px, col, w = 600) => { q.font = `${w} ${px}px Helvetica, Arial, sans-serif`; q.fillStyle = col; q.fillText(s, x, y); };
  if (!n) { const g = q.createRadialGradient(840, 470, 20, 840, 470, 420); g.addColorStop(0, '#2f7fb8'); g.addColorStop(.6, '#1a4a76'); g.addColorStop(1, '#10243d'); q.fillStyle = g; q.fillRect(0, 0, 1024, 576); text('Earth from above', 70, 210, 78, '#ffffff', 700); text('What a year of satellite pictures can tell us', 72, 275, 32, '#c4d8ea', 400); q.fillStyle = '#f0b03f'; q.fillRect(72, 310, 130, 7); text('Questions at any time', 72, 500, 24, '#9fb9cf', 400); }
  else if (n === 2) { text('Today', 70, 120, 64, '#ffffff', 700); q.fillStyle = '#f0b03f'; q.fillRect(72, 146, 90, 7); ['Welcome and coffee', 'What satellites see', 'Models that learn from them', 'Try it yourself', 'Questions'].forEach((t, i) => { text(String(i + 1), 74, 226 + i * 66, 34, '#f0b03f', 700); text(t, 130, 226 + i * 66, 34, '#dbe7f2', 400); }); }
  else if (n === 3) { text('Better with every pass', 60, 84, 46, '#1c2b3a', 700); text('made-up numbers', 60, 120, 22, '#6b7b8b', 400); q.strokeStyle = '#d5dbe1'; q.lineWidth = 2; for (let i = 0; i < 5; i++) { q.beginPath(); q.moveTo(60, 500 - i * 82); q.lineTo(964, 500 - i * 82); q.stroke(); } for (const [a, k, c] of [[330, .9, '#86b7dc'], [345, 1.6, '#1f6fb0']]) { q.strokeStyle = c; q.lineWidth = 7; q.beginPath(); for (let i = 0; i <= 60; i++) q.lineTo(60 + i * 15, 490 - a * (1 - Math.exp(-i / 20 * k))); q.stroke(); } }
  else { text('Rain by month', 60, 84, 46, '#1c2b3a', 700); text('made-up numbers', 60, 120, 22, '#6b7b8b', 400); const v = [48, 52, 61, 45, 43, 40, 44, 36, 34, 32, 47, 57]; q.strokeStyle = '#d5dbe1'; q.lineWidth = 2; for (let i = 0; i < 5; i++) { q.beginPath(); q.moveTo(60, 500 - i * 82); q.lineTo(964, 500 - i * 82); q.stroke(); } v.forEach((h, i) => { q.fillStyle = h > 50 ? '#1f6fb0' : '#86b7dc'; q.fillRect(74 + i * 75, 500 - h * 5.4, 50, h * 5.4); text('JFMAMJJASOND'[i], 90 + i * 75, 534, 24, '#5a6875', 400); }); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function finish4(I, wall, sign, arts, M) {
  const D4 = I.D.last, red = '#b3141b', put = (s, a, b, n, w = .7, h = .17, bg, lit) => wall(sign(s, bg), w, h, U(a), V(b), F4 + 2.42, n, lit), busy = [];
  for (const [x, y, ax, a, b] of HANG) { wall(sign(a), 1.5, .26, U(x), V(y), HY, ax ? [0, 1] : [1, 0]); wall(sign(b), 1.5, .26, U(x), V(y), HY, ax ? [0, -1] : [-1, 0]); }
  put('Elevators', 247, 647.3, [0, 1], .9, .2); put('Elevator', 489, 403.8, [1, 0], .8, .17); put('Freight elevator', 489, 381.3, [1, 0], 1.5, .17, '#6b4a10'); put('Men\'s', 261, 607.6, [0, -1]); put('Women\'s', 261, 715.6, [0, 1]); put('Restroom', 489, 338, [1, 0]); put('Restroom', 508.4, 344.4, [-1, 0]);
  for (const [a, b, n] of [[262, 587, [0, 1]], [471.9, 477.3, [0, -1]], [568.4, 322.2, [0, -1]], [401.1, 52.5, [1, 0]]]) { const t = [-n[1], n[0]], k = n[0] ? 1 : 1; put('Stairs', a + t[0] * 2.3 * k, b + t[1] * 2.3 * k, n, .5, .15); put('EXIT', a - t[0] * 2.3 * k, b - t[1] * 2.3 * k, n, .46, .15, red, 1.2); }
  for (const w of D4.ways) busy.push([(w.r[0] + w.r[2]) / 2, (w.r[1] + w.r[3]) / 2, 16]); for (const w of D4.wins) for (let y = w[1]; y < w[2]; y += 20) busy.push(w[6] ? [y, w[0], 20] : [w[0], y, 20]); for (const [ax, w, p, wd] of D4.doors) busy.push(ax ? [w, p, wd / 2 + 14] : [p, w, wd / 2 + 14]); for (const s of D4.sdoors) busy.push([s[0], s[1], 20]); for (const [a, b] of [[238, 647], [255, 647], [489, 404], [489, 382], [484, 150], [418, 150], [550, 150], [418, 282], [484, 282], [550, 282]]) busy.push([U(a), V(b), 14]);
  const rooms = [[290, 629, 335, 662], [374, 470, 467, 562], [374, 562, 414, 590], [480.4, 497, 532, 590], [207, 599, 266, 630], [213, 694, 266, 722], [556, 300, 561, 312]].map(([a, b, c, d]) => [U(a), V(b), U(c), V(d)]).concat([ROOM]), inside = (x, y) => rooms.some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3]); let k = 3;
  for (const [ax, w, p, q, lo, hi, side, kind] of D4.segs) { if (kind !== 'w' || lo !== F4 || hi < C4 || q - p < 30) continue; for (let t = p + 13; t < q - 12; t += 6) { const x = ax ? w : t, y = ax ? t : w; if (inside(x + (ax ? side : 0), y + (ax ? 0 : side)) || busy.some(b => hypot(b[0] - x, b[1] - y) < b[2])) continue; busy.push([x, y, 74]); wall(arts[k++ % 6], 1.3, .87, x, y, F4 + 1.6, ax ? [side, 0] : [0, side]); } }
  wall(arts[2], 1.3, .87, 152, 943.6, F4 + 1.6, [0, -1]); wall(arts[0], 1.1, .74, 262, 841.4, F4 + 1.6, [0, -1]); for (const [n, w, x, y, d] of [[0, 2.6, 320.95, 801.35, [0, -1]], [2, 2.6, 290.25, 801.35, [0, -1]], [1, 1.7, 355.35, 701.6, [-1, 0]], [3, 1.7, 355.35, 720.4, [-1, 0]]]) wall(slide(n), w, w * 9 / 16, x, y, F4 + 1.61, d, .8).name = 'screen'; wall(arts[5], 1.5, 1, 469.4, 775, F4 + 1.6, [-1, 0]);
}
// the plates of the hanging signs and the rods they hang on; called with the furniture, before the pictures
export function hang4(M, X, Z) { const n = M.things.length; for (const [a, b, ax] of HANG) { const x = X(U(a)), z = Z(V(b)); M.box('plate', x, HY - .13, z, ax ? 1.5 : .05, .26, ax ? .05 : 1.5); for (const e of [-.54, .54]) M.box('metal', x + (ax ? e : 0), HY + .13, z + (ax ? 0 : e), .015, C4 - HY - .13, .015); } M.things.length = n; }
