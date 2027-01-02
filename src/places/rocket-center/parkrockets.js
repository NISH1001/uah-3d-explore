import * as THREE from 'three';
import { later } from '../../render/letgo.js';
import { Paint, worn, contact } from './moonrocket.js';
import { detail } from './detail.js';

// The standing rockets of the Rocket Park: painted metal by formula (worn() of the big Saturn V, so no program of its own). Each has a body for every distance, and small parts, made only
// when somebody comes near: engines with their pipes, bolts, hatches, clamps. Shapes and paint after free photographs of September 2025 on Wikimedia Commons (Rocket Park 2025 b, c, d, e, g).
// Guessed: what the pictures hide, such as the engines' pipes behind the bells and the undersides, and how strongly the weather has worn the paint.
const TAU = Math.PI * 2, D90 = Math.PI / 2, WHITE = 0xeceae4, BLACK = 0x17181a, OLIVE = 0x26291a, IRON = 0x25262a, YELLOW = 0xc8960f, TEAL = 0x4a8074, RED = 0x8f241c;
// [ribs, metres apart; roughness; metal; seams, metres apart (0: none)], as in moonrocket.js
const SKIN = [0, .37, .02, 2.1], PLAIN = [0, .42, .02, 0], RIBS = [.13, .45, .02, 0], TUBE = [0, .36, .02, 3], ENAMEL = [0, .5, .05, 0], CAST = [0, .62, .35, 0], BELL = [.05, .46, .75, 0], BARE = [0, .42, .8, 0], ROUGH = [0, .66, .45, 0];
const at = (a, r, y, o = 0) => [Math.cos(a) * r - Math.sin(a) * o, y, Math.sin(a) * r + Math.cos(a) * o], parts = (n, on, off, o = 0) => t => Math.floor((t + o) * n + 1e-6) % 2 ? on : off, ring4 = f => { for (let i = 0; i < 4; i++) f(i * D90, i); };
// paint that can be put somewhere else as it is made: `put`(point or direction, is it a direction)
class Shape extends Paint { dot(p, n, ...o) { const f = this.put; f ? super.dot(f(p, false), f(n, true), ...o) : super.dot(p, n, ...o); } }
// `T`: the heights the shapes were drawn with against those measured, straight lines between
const level = (T, y) => { if (!T) return y; let i = 1; while (i < T.length - 1 && y > T[i][0]) i++; const [a, b] = T[i - 1], [c, d] = T[i]; return b + (y - a) * (d - b) / (c - a); };
const up = (h, T) => (p, dir) => dir ? p : [p[0], level(T, p[1]) + h, p[2]], along = (x, y, s) => (p, dir) => dir ? [p[0], -s * p[2], s * p[1]] : [p[0] + x, y - s * p[2], s * p[1]];      // `along`: heights point along z
// a plate standing on edge at angle a: outline in [out from the axis, height], thick as `t`, `off` beside the axis; `edge`: how thick it is where it is furthest out
const board = (P, a, l, t, col, make = ENAMEL, off = 0, edge = t) => { const r0 = Math.min(...l.map(p => p[0])), r1 = Math.max(...l.map(p => p[0])), w = r => (t + (edge - t) * (r - r0) / (r1 - r0 || 1)) / 2; P.hull(l.map(([r, y]) => at(a, r, y, off - w(r))), l.map(([r, y]) => at(a, r, y, off + w(r))), col, make); };
// a box on the skin: w along the round, h up, d out
const lump = (P, a, r, y, w, h, d, col, make = ENAMEL) => { const q = R => [at(a, R, y, -w / 2), at(a, R, y, w / 2), at(a, R, y + h, w / 2), at(a, R, y + h, -w / 2)]; P.hull(q(r - .04), q(r + d), col, make); };
// a ring lying flat round the axis `mid`, square in section
const hoop = (P, y, r, w, h, col, make = ENAMEL, seg = 32, mid) => P.lathe([[y - h / 2, r - w], [y - h / 2 + .001, r, col, make], [y + h / 2, r, col, make], [y + h / 2 + .001, r - w, col, make]], seg, mid);
// an engine's bell seen from outside and inside, its mouth at y0, narrowest at y1
const bell = (P, y0, y1, r0, r1, mid, col, seg = 24, thin = .03) => { const h = y1 - y0, f = k => r1 + (r0 - r1) * Math.pow(1 - k, .62) * (1 - .12 * k), L = [], I = []; for (let i = 0; i <= 7; i++) { const k = i / 7, r = i === 7 ? r1 : f(k); L.push([y0 + h * k, r, col, BELL]); I.push([y0 + h * k, Math.max(.02, r - thin), i < 4 ? 0x4b4743 : 0x1d1b1a, BELL]); } P.lathe(L, seg, mid); P.lathe(I, seg, mid); P.lathe([[y0, r0 - thin], [y0 + .001, r0, col, BARE]], seg, mid); P.lathe([[y1 - .01, .01], [y1, r1, 0x0c0c0c, ROUGH]], 12, mid); };
// a lattice with n legs
const lattice = (P, r0, r1, y0, y1, legs, n, w, col, seg = 5) => { const R = y => r0 + (r1 - r0) * (y - y0) / (y1 - y0), s = (y1 - y0) / n; for (let i = 0; i < legs; i++) { const a = i / legs * TAU, b = a + TAU / legs; P.rod(at(a, r0, y0), at(a, r1, y1), w * 1.4, col, PLAIN, seg); for (let k = 0; k < n; k++) { const y = y0 + k * s; P.rod(at(a, R(y), y), at(b, R(y + s), y + s), w, col, PLAIN, 4); P.rod(at(b, R(y), y), at(a, R(y + s), y + s), w, col, PLAIN, 4); P.rod(at(a, R(y + s), y + s), at(b, R(y + s), y + s), w, col, PLAIN, 4); } } };

// ---- what the smaller five stand on: a launch table, its ring on four legs, and the cone that turned the flames aside. Heights over the plinth; h: where the rocket begins
function table(P, r, h) {
  P.lathe([[h - .3, r * .72], [h - .299, r + .2, IRON, ROUGH], [h - .27, r + .24, IRON, ROUGH], [h - .06, r + .24, IRON, ROUGH], [h - .02, r + .16, IRON, ROUGH], [h, r * .72, IRON, ROUGH], [h - .3, r * .72, IRON, ROUGH]], 36);
  ring4(a => { const b = a + .4; P.hull([[r - .02, .06, -.13], [r + .42, .06, -.13], [r + .42, .06, .13], [r - .02, .06, .13]].map(([R, y, o]) => at(b, R, y, o)), [[r - .1, h - .3, -.1], [r + .18, h - .3, -.1], [r + .18, h - .3, .1], [r - .1, h - .3, .1]].map(([R, y, o]) => at(b, R, y, o)), IRON, ROUGH); P.hull([[r - .2, -.02, -.32], [r + .6, -.02, -.32], [r + .6, -.02, .32], [r - .2, -.02, .32]].map(([R, y, o]) => at(b, R, y, o)), [[r - .2, .07, -.32], [r + .6, .07, -.32], [r + .6, .07, .32], [r - .2, .07, .32]].map(([R, y, o]) => at(b, R, y, o)), IRON, ROUGH); P.rod(at(b, r + .1, .16), at(b + D90, r - .02, h - .32), .045, IRON, ROUGH, 5); P.rod(at(b + D90, r + .1, .16), at(b, r - .02, h - .32), .045, IRON, ROUGH, 5); });
  P.lathe([[0, r * .74, 0, null], [.04, r * .74, 0x4d4b48, ROUGH], [h * .3, r * .42, 0x4d4b48, ROUGH], [h * .5, .03, 0x45423f, ROUGH]], 20);
}
// fins of the Redstone family, each with its small rudder at the foot
function fins(P, col, top, low = 0) {
  ring4((a, i) => { const b = a + D90 / 2, c = typeof col === 'function' ? col(i) : col; board(P, b, [[.8, .06], [1.7, .06], [1.64, .62], [.86, top]], .2, c, PLAIN, 0, .05); board(P, b, [[1.18, .06], [1.72, .06], [1.72, .13], [1.18, .13]], .24, c, PLAIN); });
}
// a cable tunnel along the skin
const tunnel = (P, a, r, y0, y1, w, col) => board(P, a, [[r - .05, y0], [r + .05, y0 + .1], [r + .05, y1 - .1], [r - .05, y1]], w, col, PLAIN);

const four = parts(4, BLACK, WHITE, .125), finTone = i => i % 2 ? BLACK : WHITE;
const MERCURY = {
  body(P) { P.lathe([[0, .8], [.01, .89, four, PLAIN], [2.35, .89, four, SKIN], [2.36, .905, 0xb9b8b2, PLAIN], [2.44, .905, 0xb9b8b2, PLAIN], [2.45, .89, WHITE, PLAIN], [9, .89, WHITE, SKIN], [9.3, .892, BLACK, PLAIN], [13.72, .89, WHITE, SKIN], [13.8, .9, BLACK, PLAIN], [16.6, .89, WHITE, SKIN], [17.05, .892, parts(16, BLACK, WHITE), PLAIN], [17.5, .892, parts(16, WHITE, BLACK), PLAIN], [17.52, .95, RED, PLAIN], [17.6, .97, RED, PLAIN], [17.75, .97, BLACK, PLAIN], [20.1, .43, BLACK, [.12, .48, .02, 0]], [21, .41, BLACK, PLAIN], [21.05, 0, BLACK, PLAIN]], 48); fins(P, finTone, 2.9); tunnel(P, 1.3, .89, 2.6, 16.2, .16, WHITE); lattice(P, .38, .25, 21, 23.4, 3, 4, .022, RED); P.lathe([[23.38, .05], [23.4, .3, RED, PLAIN], [23.45, .33, RED, PLAIN], [23.9, .22, RED, PLAIN], [25, .2, RED, PLAIN], [25.35, .07, 0x4a1712, PLAIN], [25.4, 0, 0x4a1712, PLAIN]], 20); P.rod([0, 25.3, 0], [0, 26.1, 0], .015, 0x55585c, BARE, 5); },
};

const JUPITERC = {
  body(P) { const f = s => 10.7 + 3.7 * Math.abs(2 * (((s + .625) * 2) % 1) - 1), n = 48, p = (s, o) => at(s * TAU, .9, f(s) + o); P.lathe([[0, .8], [.01, .89, four, PLAIN], [3.1, .89, four, SKIN], [3.11, .905, BLACK, PLAIN], [3.17, .905, BLACK, PLAIN], [3.18, .89, WHITE, PLAIN], [10.5, .89, WHITE, SKIN], [10.75, .892, BLACK, PLAIN], [14.4, .89, WHITE, SKIN], [14.65, .892, BLACK, PLAIN], [16.3, .89, WHITE, SKIN], [18, .42, WHITE, SKIN], [18.05, .42, BLACK, PLAIN], [18.12, .3, BLACK, PLAIN], [18.25, .3, 0x3a3b3d, PLAIN], [18.27, .47, 0xd9cfae, PLAIN], [19.7, .47, t => t * 8 % 1 < .14 ? BLACK : WHITE, PLAIN], [19.8, .16, WHITE, PLAIN], [20, .09, WHITE, PLAIN], [21.1, .07, 0xc9c6b8, PLAIN], [21.35, .06, 0x3a3b3d, PLAIN], [21.6, .01, 0x8c8f92, PLAIN]], 48);
    for (let i = 0; i < n; i++) P.quad([p(i / n, -.17), p(i / n, .17), p((i + 1) / n, .17), p((i + 1) / n, -.17)], [i, i, i + 1, i + 1].map(k => at(k / n * TAU, 1, 0)), BLACK, PLAIN, [[0, 1], [0, 2], [1, 2], [1, 1]]); fins(P, finTone, 3.1); ring4(a => { P.rod(at(a, 1.08, 15), at(a, 1.08, 16.3), .035, 0xc08a2a, PLAIN, 6); lump(P, a + .7, .87, 15.5, .24, .26, .16, WHITE); }); tunnel(P, .85, .89, 3.4, 10.3, .14, WHITE); },
};
const REDSTONE = {
  body(P) { P.lathe([[0, .8], [.01, .89, OLIVE, PLAIN], [2.9, .89, OLIVE, SKIN], [2.91, .905, 0x17180f, PLAIN], [3, .905, 0x17180f, PLAIN], [3.01, .89, OLIVE, PLAIN], [8, .89, OLIVE, SKIN], [8.05, .896, 0x262a1a, PLAIN], [12.38, .89, OLIVE, SKIN], [12.4, .915, 0x23261a, PLAIN], [12.48, .915, 0x23261a, PLAIN], [12.5, .89, OLIVE, PLAIN], [14.4, .885, OLIVE, PLAIN], [17.6, .74, OLIVE, SKIN], [17.7, .745, 0x1b1d12, PLAIN], [18.8, .66, OLIVE, PLAIN], [18.85, .665, 0x1b1d12, PLAIN], [20.8, .03, OLIVE, SKIN], [21.1, .01, 0x8c8f92, BARE]], 48); fins(P, OLIVE, 3.3); ring4(a => { const b = a + D90 / 2; board(P, b, [[.85, 12.62], [1.32, 12.69], [1.32, 13.17], [.85, 13.25]], .24, OLIVE, PLAIN); }); tunnel(P, .4, .89, 3.2, 12.3, .15, OLIVE); },
};
const JUPITER = {
  body(P) { P.lathe([[0, 1.2], [.01, 1.335, parts(4, BLACK, WHITE), RIBS], [1.6, 1.335, parts(4, BLACK, WHITE), RIBS], [3.2, 1.335, parts(4, WHITE, BLACK), RIBS], [3.3, 1.342, BLACK, PLAIN], [4.9, 1.335, WHITE, RIBS], [4.93, 1.35, 0xb9b8b2, PLAIN], [4.98, 1.335, WHITE, PLAIN], [10.9, 1.335, WHITE, SKIN], [11.5, 1.337, parts(12, BLACK, WHITE), PLAIN], [13.6, 1.337, parts(12, WHITE, BLACK), PLAIN], [13.7, 1.34, BLACK, PLAIN], [13.72, 1.375, 0xc2c1bb, PLAIN], [13.8, 1.375, 0xc2c1bb, PLAIN], [13.82, 1.33, WHITE, PLAIN], [16, .88, WHITE, SKIN], [16.05, .885, 0x9a9b98, PLAIN], [17.6, .36, WHITE, SKIN], [17.85, .24, WHITE, PLAIN], [18, .12, WHITE, PLAIN], [18.05, 0, WHITE, PLAIN]], 48); P.rod([0, 18, 0], [0, 18.7, 0], .015, 0x8c8f92, BARE, 5); tunnel(P, 2.2, 1.335, 5.1, 10.8, .2, WHITE); },
};
const JUNO = {
  body(P) { P.lathe([[0, 1.2], [.01, 1.335, WHITE, RIBS], [4.4, 1.335, WHITE, RIBS], [4.42, 1.35, 0xc2c1bb, PLAIN], [4.48, 1.35, 0xc2c1bb, PLAIN], [4.5, 1.335, WHITE, PLAIN], [14.3, 1.335, WHITE, SKIN], [14.35, 1.342, 0xaeada8, PLAIN], [16.9, .95, WHITE, SKIN], [17.05, .955, parts(24, 0x4a4d50, WHITE), PLAIN], [17.8, .83, WHITE, PLAIN], [19.6, .82, WHITE, SKIN], [19.95, .822, parts(12, 0x8a8d90, WHITE), PLAIN], [20.05, .82, WHITE, PLAIN], [20.4, .822, parts(12, 0x8a8d90, WHITE), PLAIN], [20.6, .82, WHITE, PLAIN], [20.63, .84, 0xc2c1bb, PLAIN], [20.68, .82, WHITE, PLAIN], [22.6, .1, WHITE, SKIN], [23.3, .015, 0x8c8f92, BARE]], 48); tunnel(P, 1.1, 1.335, 4.7, 14.1, .2, WHITE); lump(P, 2.5, 1.335, 13.45, .42, .42, .006, BLACK); lump(P, 2.82, 1.335, 13.03, .42, .42, .006, BLACK); },
};

// ---- Saturn I, second build: eight tubes round a core, tail of corrugated sheet with four large and four small fins, eight engines, two upper stages without an engine to be seen
const ARM0 = -.05, TUBE0 = .34, side = t => Math.floor((t * TAU - ARM0) / D90 + 8) % 2 ? WHITE : BLACK;
const SATURN = {
  body(P) {
    P.put = up(LIFT, HIGH['Saturn I']); P.lathe([[0, .3], [.02, 3.14, 0x6a675f, ROUGH], [.02, 3.2, side, PLAIN], [1.1, 3.23, side, RIBS], [1.12, 3.24, side, PLAIN], [2.7, 3.26, side, SKIN], [2.72, 3.27, side, PLAIN], [5.1, 3.26, side, SKIN], [5.3, 2.9, 0xa9a79f, PLAIN], [5.32, 1.9, 0x6a675f, ROUGH]], 64);
    P.lathe([[5.2, 1.75], [5.21, 1.76, 0x7c7b75, PLAIN], [24, 1.76, 0x7c7b75, SKIN]], 24);
    P.lathe([[23.9, 1.6], [23.95, 3.17, 0x55565a, ROUGH], [24.05, 3.2, 0xb4b3ad, PLAIN], [24.42, 3.24, WHITE, PLAIN], [24.5, 3.18, WHITE, PLAIN], [25.1, 2.8, WHITE, PLAIN], [25.12, 2.79, WHITE, PLAIN], [26.35, 2.79, WHITE, SKIN], [26.87, 2.792, parts(32, BLACK, WHITE), PLAIN], [27.4, 2.792, parts(32, WHITE, BLACK), PLAIN], [29.6, 2.79, WHITE, SKIN], [30.25, 2.793, t => { const k = t * 4 % 1; return k < .62 ? BLACK : WHITE; }, PLAIN], [30.28, 2.8, 0xc4c3bd, PLAIN], [31, 2.79, WHITE, PLAIN], [34.9, 1.96, WHITE, SKIN], [34.93, 1.975, 0xb4b3ad, PLAIN], [34.97, 1.96, WHITE, PLAIN], [38.2, 1.96, WHITE, SKIN], [39, 1.963, BLACK, PLAIN], [41.2, 1.955, WHITE, SKIN], [41.22, 1.965, 0xc4c3bd, PLAIN], [42.6, .5, WHITE, SKIN], [42.65, 0, WHITE, PLAIN]], 64);
    for (let i = 0; i < 8; i++) { const a = TUBE0 + i * TAU / 8, name = i % 2, m = () => [Math.cos(a) * 2.36, Math.sin(a) * 2.36], strip = t => Math.abs((t * TAU - a + 3 * Math.PI) % TAU - Math.PI) < .7 ? WHITE : BLACK; P.lathe([[4.9, .87, 0, null], [7.6, .87, name ? BLACK : WHITE, TUBE], [22.4, .87, name ? strip : WHITE, TUBE], [23.6, .87, name ? BLACK : WHITE, TUBE], [23.95, .62, name ? BLACK : 0xc9c8c2, PLAIN]], 28, m); if (!name) { board(P, a, [[3.1, 21.2], [3.34, 21.3], [3.34, 24], [3.1, 24]], .95, WHITE, PLAIN, .2); tunnel(P, a - .1, 3.2, 5.4, 21, .14, WHITE); } }
    ring4((a0, i) => { const a = ARM0 + a0, up = i === 2 ? 0xe4e2db : BLACK, low = i === 2 ? BLACK : 0xe4e2db; board(P, a, [[3.1, 2.7], [6.2, 2.7], [6.2, 2.9], [3.1, 5.6]], .3, up, PLAIN, 0, .13); board(P, a, [[3.1, .35], [6.2, .5], [6.2, 2.7], [3.1, 2.7]], .3, low, PLAIN, 0, .13); board(P, a + D90 / 2, [[3.1, .2], [4.2, .3], [4.1, 3], [3.1, 6]], .34, i % 2 ? BLACK : 0xe4e2db, PLAIN, 0, .12); });
    lattice(P, .5, .32, 42.6, 44.2, 4, 2, .035, 0xe4e2db); P.lathe([[44.18, .1], [44.2, .42, BLACK, PLAIN], [44.36, .42, BLACK, PLAIN], [44.42, .3, WHITE, PLAIN], [46.75, .3, WHITE, PLAIN], [47.15, .13, WHITE, PLAIN], [47.4, .02, BLACK, PLAIN]], 20); lump(P, 2.2, .29, 45.7, .2, .3, .02, BLACK); lump(P, 5.3, .29, 45.7, .2, .3, .02, BLACK);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .39, r = i % 2 ? 2.35 : 1.05; bell(P, -2, -.6, .62, .24, () => [Math.cos(a) * r, Math.sin(a) * r], 0x8b8780, 18); }
    P.put = low; for (let i = 0; i < 8; i++) armBody(P, ARM0 + i * TAU / 8, i % 2 ? TEAL : YELLOW, ARM1); P.put = null;
  },
};
// one of the arms that held it down: a wedge from the tail out to a pedestal which is wide above and drawn in below
function armBody(P, a, c, r1) {
  board(P, a, [[2.85, 3.75], [3.5, 4.78], [4, 4.74], [4.3, 2.72]], .62, c, CAST); board(P, a, [[4, 4.74], [r1, 3.12], [r1, 2.62], [4.3, 2.62]], .62, c, CAST); board(P, a, [[4.15, 2.45], [r1 + .32, 2.45], [r1 + .32, 2.63], [4.15, 2.63]], 1.18, c, CAST);
  const r0 = r1 - 3.1, L = [[2.45, r1 + .2], [2.1, r1 - .02], [1.5, r1 - .5], [.9, r1 - .8], [.12, r1 - .85]]; for (let i = 1; i < L.length; i++) board(P, a, [[r0 + (i - 1) * .1, L[i - 1][0]], [L[i - 1][1], L[i - 1][0]], [L[i][1], L[i][0]], [r0 + i * .1, L[i][0]]], .92, c, CAST); board(P, a, [[r0 + .1, 0], [r1 - .5, 0], [r1 - .5, .13], [r0 + .1, .13]], 1.36, c, CAST);
}

// ---- the engine section of the SLS mock-up: a ring on its edge, two flanges with round holes, a grid of beams, four bells of flat hoops; z points along the bells
const GREY = 0x697076, LIGHT = 0x868d92, RUST = 0x74391d, TIN = [0, .58, .25, 0];
const SLS = {
  body(P) {
    P.put = along(0, 0, 1); const Q = P, skin = (r, z0, z1, col, make) => Q.lathe([[z0, r], [z1, r, col, make]], 72); skin(4.2, -.95, 1.35, LIGHT, [.42, .55, .3, 1.15]); skin(4.12, -.95, 1.35, GREY, TIN); for (const z of [-.95, 1.35]) { Q.lathe([[z - .02, 3.5], [z - .02, 4.24, GREY, TIN], [z + .02, 4.24, GREY, TIN], [z + .02, 3.5, GREY, TIN], [z - .02, 3.5, 0x5f6468, TIN]], 72); }
    P.put = null;
    for (const e of [-1.5, 1.5]) for (const v of [0, 1]) { const p = (u, o, z) => v ? [e + o, u, z] : [u, e + o, z], l = 3.62, slab = (o0, o1, z0, z1, c) => P.hull([p(-l, o0, z0), p(-l, o1, z0), p(-l, o1, z1), p(-l, o0, z1)], [p(l, o0, z0), p(l, o1, z0), p(l, o1, z1), p(l, o0, z1)], c, TIN); slab(-.03, .03, -.45, .45, GREY); slab(-.2, .2, -.48, -.43, LIGHT); slab(-.2, .2, .43, .48, LIGHT); }
    for (const e of [-1.5, 1.5]) for (const f of [-1.5, 1.5]) { const old = e < 0 && f > 0, K = P; P.put = along(e, f, -1); K.lathe([[.4, .5], [.42, .62, GREY, TIN], [1.1, .5, GREY, TIN], [1.25, .42, GREY, TIN], [1.26, .1, 0x303336, TIN]], 24);
      for (let k = 0; k < 10; k++) { const r = .46 + .76 * Math.pow(k / 9, .62), z = -1.2 - k * .29, c = old && k < 5 ? RUST : k % 3 ? 0x858c91 : 0x979da1; P.lathe([[-z - .03, r - .032], [-z + .03, r + .032, c, TIN]], 32); } P.put = null;
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .3; let q = null; for (let i = 0; i <= 9; i += 3) { const r = .47 + .76 * Math.pow(i / 9, .62), s = [e + Math.cos(a) * r, f + Math.sin(a) * r, -1.2 - i * .29]; if (q) P.rod(q, s, .022, old && i < 5 ? RUST : 0x858c91, TIN, 4); q = s; } } }
    for (const s of [-1, 1]) for (const z of [-.95, 1.2]) { const p = l => l.map(([x, y]) => [x * s, y, z]), w = l => P.hull(p(l), p(l).map(([x, y, d]) => [x, y, d + .16]), WHITE, ENAMEL); w([[.5, -4.5], [4.6, -4.5], [4.3, -3.4], [2.4, -3.55]]); w([[2.4, -3.55], [4.3, -3.4], [3.95, -2.1], [3.45, -2.45]]); w([[.5, -4.5], [2.4, -3.55], [1.4, -4.02], [.5, -4.25]]); }
    P.hull([[-4.7, -4.7, -1.3], [4.7, -4.7, -1.3], [4.7, -4.7, 1.7], [-4.7, -4.7, 1.7]], [[-4.7, -4.45, -1.3], [4.7, -4.45, -1.3], [4.7, -4.45, 1.7], [-4.7, -4.45, 1.7]], WHITE, ENAMEL); for (const s of [-1, 1]) P.hull([[s * 2.6, -4.45, -.8], [s * 3.1, -4.45, -.8], [s * 3.1, -4.45, 1.2], [s * 2.6, -4.45, 1.2]], [[s * 3.35, -2.75, -.8], [s * 3.7, -2.45, -.8], [s * 3.7, -2.45, 1.2], [s * 3.35, -2.75, 1.2]], 0xdad8d1, ENAMEL);
  },
};

// ---- letters: one sheet for all, a little worn. Names of cells: place on the sheet in dots
const CELLS = { usa: [4, 4, 74, 1016, 'UNITED STATES', '#a3202b'], usb: [84, 4, 74, 1016, 'UNITED STATES', '#7d1d20'], army: [164, 4, 90, 700, 'US ARMY', '#e2e1d8', 0, [0, .157, 0, .37, .535, .7, .887], .113], nasa: [260, 4, 90, 400, 'NASA', '#a3202b'], ue: [360, 4, 160, 92, 'UE', '#17181a', 1], cap: [360, 104, 230, 60, 'UNITED', '#e2e1d8', 1], cap2: [360, 168, 230, 60, 'STATES', '#e2e1d8', 1], I: [530, 4, 40, 60, 'I', '#33353a', 1], II: [574, 4, 40, 60, 'II', '#33353a', 1], III: [618, 4, 50, 60, 'III', '#33353a', 1], IV: [672, 4, 50, 60, 'IV', '#33353a', 1], fill: [360, 236, 230, 34, 'FILL AND DRAIN', '#c06a1c', 1], step: [360, 276, 230, 34, 'NO STEP', '#33353a', 1] };
function sheet() {
  const t = later(768, 1024, q => { q.textAlign = 'center'; q.textBaseline = 'middle'; const put = (c, x, y, w, h, thin) => { q.save(); q.font = '700 80px Arial, Helvetica, sans-serif'; const m = q.measureText(c), H = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, W = m.actualBoundingBoxLeft + m.actualBoundingBoxRight; q.translate(x + w / 2, y + h / 2); q.scale(thin ? h / H * .9 : w / W, h / H); q.fillText(c, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); q.restore(); };
    for (const [x, y, w, h, s, c, row, tops, tall = .74] of Object.values(CELLS)) { q.fillStyle = c; if (row) put(s, x + 4, y + 4, w - 8, h - 8, s.length < 2); else { const n = s.length, d = h / n; [...s].forEach((l, i) => { if (l !== ' ') put(l, x + 10, tops ? y + h * tops[i] : y + d * (i + .13), w - 20, tops ? h * tall : d * tall, l === 'I'); }); } }
    q.globalCompositeOperation = 'destination-out'; let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 2600; i++) { q.globalAlpha = .1 + r() * .35; q.beginPath(); q.arc(r() * 768, r() * 1024, .4 + r() * 1.3, 0, 7); q.fill(); } });
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
class Marks {
  constructor() { this.P = []; this.N = []; this.U = []; }
  // on a round skin about [x, z]: middle of the name at angle a, from y up; or flat, given a corner and two edges
  wrap(cell, [x, z], a, r, y, w, h, n = 4) { const u = CELLS[cell], g = (i, j) => { const t = a - (i / n - .5) * w / r; return [x + Math.cos(t) * r, y + j * h, z + Math.sin(t) * r, Math.cos(t), Math.sin(t)]; }; for (let i = 0; i < n; i++) for (const [k, j] of [[i, 0], [i + 1, 0], [i + 1, 1], [i, 0], [i + 1, 1], [i, 1]]) { const p = g(k, j); this.P.push(p[0], p[1], p[2]); this.N.push(p[3], 0, p[4]); this.U.push((u[0] + u[2] * k / n) / 768, 1 - (u[1] + u[3] * (1 - j)) / 1024); } }
  mesh(m) { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.P, 3], ['normal', this.N, 3], ['uv', this.U, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.name = 'rocket letters'; return o; }
}

const KINDS = { 'Mercury-Redstone': [MERCURY, .89, 1.25], 'Jupiter-C': [JUPITERC, .89, 1.1], 'U.S. Army Redstone': [REDSTONE, .89, 1.1], Jupiter: [JUPITER, 1.335, 1.2], 'Juno II': [JUNO, 1.335, 1.48] };
const LIFT = 2.85, ARM1 = 7.9, low = (p, dir) => dir ? p : [p[0], p[1] * .75, p[2]];      // the arms, all eight alike in the lidar: 3.6 m high at the rocket, 2 m at the other end
// Heights over the foot of each body: as drawn, as measured with two pictures (2025 c and d) whose cameras follow from the lidar's places; the lidar agrees within 0.4 m where it has points
const HIGH = {
  'Mercury-Redstone': [[0, 0], [9, 8.8], [9.3, 9.1], [16.6, 16.8], [17.6, 17.7], [20.1, 19.3], [21, 20.1], [23.4, 22.7], [25.35, 24.5], [26.1, 25.3]],
  'Jupiter-C': [[0, 0], [3.14, 2.8], [10.5, 9.4], [10.75, 9.7], [14.4, 13.5], [14.65, 13.7], [16.3, 15.7], [18, 17.7], [19.7, 19.3], [21.35, 21.3]],
  'U.S. Army Redstone': [[0, 0], [2.95, 2.8], [6.55, 6.15], [12.25, 11.7], [12.93, 12.4], [18.8, 18], [20.8, 20.2], [21.1, 20.6]],
  'Juno II': [[0, 0], [4.45, 3.7], [11.05, 9.7], [13.75, 12.2], [14.35, 12.9], [17, 15.1], [19.6, 17.5], [20.4, 18.3], [20.65, 18.5], [22.6, 20.8], [23.3, 21.9]],
  'Saturn I': [[-2, -1.9], [0, 0], [1.1, 1.8], [5.1, 3.7], [5.6, 5.2], [7.6, 6], [22.4, 22.2], [24.05, 23], [26.35, 25.3], [27.4, 26.3], [29.6, 28.7], [30.25, 29.6], [31, 31.8], [34.9, 37], [38.2, 40], [39, 41.1], [41.2, 44.7], [42.6, 46.9], [44.2, 49.5], [47.4, 56.7]] };
export { TAU, D90, WHITE, BLACK, OLIVE, YELLOW, TEAL, RED, PLAIN, ENAMEL, CAST, BARE, ROUGH, at, ring4, Shape, up, along, board, lump, hoop, bell, finTone, side, ARM0, TUBE0, ARM1, low, HIGH, LIFT, GREY, RUST, TIN };      // for rocketsnear.js
export const STAYS = [[-985.6, 1396.6], [-985.6, 1397.4], [-936.6, 1394], [-916.6, 1369], [-934, 1352], [-967.6, 1350.4]], SLS_TURN = .52;
// places: name, x, z (PARK in rocketpark.js); G: height of the platform; y: of the ground. Gives [group, x, z, seen from how far, solid] for the map
export function* standingRockets(places, G, y, touch) {
  const mat = worn(), out = [], near = touch ? 34 : 60, ink = new THREE.MeshStandardMaterial({ map: sheet(), transparent: true, roughness: .55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, name: 'nocollide' }), spot = Object.fromEntries(places.map(([n, x, z]) => [n, [x, z]]));
  const mesh = (P, name) => { const m = new THREE.Mesh(P.geo(), mat); m.name = name; m.castShadow = m.receiveShadow = true; return m; }, shade = [], M = new Marks();
  const stand = (name, x, h, z, r, make, table, lines, far = 1250) => { const P = new Shape(), g = new THREE.Group(); make(P); g.add(mesh(P, name)); g.position.set(x, h, z); g.rotation.y = r; out.push([g, x, z, far, false]); const d = detail(null, x, z, near, async rest => { const { bits } = await import('./rocketsnear.js'), o = new THREE.Group(); await rest(); o.add(mesh(await bits(name, rest, table, lines), name + ' bits')); o.position.copy(g.position); o.rotation.y = r; return o; }); out.push([d, x, z, near + 40, false]); };
  for (const [name, [kind, r, lift]] of Object.entries(KINDS)) { const [x, z] = spot[name], turn = name === 'U.S. Army Redstone' ? -.3 : 0;
    stand(name, x, G + .1, z, turn, P => { table(P, r, lift); P.put = up(lift, HIGH[name]); kind.body(P); }, [r, lift]); shade.push([x, z, r + 1.3, r + 1.3, 0, .95]); for (let i = 0; i < 4; i++) { const a = i * D90 + .4 - turn; shade.push([x + Math.cos(a) * (r + .2), z + Math.sin(a) * (r + .2), 1, .8, -a, .9]); }
    const b = G + .1 + lift, c = [x, z], on = (cell, w, h, v, angles, R = r) => { const T = HIGH[name], v0 = level(T, v); for (const a of angles) M.wrap(cell, c, a, R + .008, b + v0, w, level(T, v + h) - v0); };
    if (name === 'Mercury-Redstone') { on('usb', .52, 7.2, 9.3, [Math.PI + .1, .1]); on('cap', .62, .16, 18.75, [Math.PI + .1, .1], .74); on('cap2', .62, .16, 18.55, [Math.PI + .1, .1], .78); on('fill', .4, .05, 3.14, [.2, 2.6]); }
    if (name === 'Jupiter-C') { on('ue', .8, .5, 10.85, [.785, .785 + Math.PI]); on('ue', .8, .5, 12.2, [2.356, 2.356 + Math.PI]); on('fill', .42, .055, 4.24, [.3, .95, 2.9, 3.6, 5.2]); }
    yield; if (name === 'U.S. Army Redstone') on('army', .5, 5.7, 6.55, [2.06, 2.06 + Math.PI]); if (name === 'Juno II') on('nasa', .42, 2.7, 11.05, [.25, .25 + D90, .25 + 2 * D90, .25 + 3 * D90]); }
  { const [x, z] = spot['Saturn I'], g = y(x, z), S = p => [p[0] - x, p[1] - g - .02, p[2] - z];
    const lines = STAYS.map(([u, w]) => { const d = Math.hypot(u - x, w - z); return [S([x + (u - x) / d * 3.2, g + 25.55, z + (w - z) / d * 3.2]), S([u, y(u, w) + .25, w])]; });
    stand('Saturn I', x, g + .02, z, 0, SATURN.body, null, lines, 2600);
    for (let i = 1; i < 8; i += 2) { const a = TUBE0 + i * TAU / 8; M.wrap('usa', [x + Math.cos(a) * 2.36, z + Math.sin(a) * 2.36], a, .88, g + 10.1, .84, 13.7); }
    for (let i = 0; i < 8; i++) { const a = ARM0 + i * TAU / 8, r1 = ARM1; shade.push([x + Math.cos(a) * (r1 - 1.8), z + Math.sin(a) * (r1 - 1.8), 2.1, 1.35, -a, .95, g]); } shade.push([x, z, 4.4, 4.4, 0, .5, g]); }
  yield;
  { const [x, z] = spot['SLS core stage section']; stand('SLS engine section', x, G + 5, z, SLS_TURN, SLS.body); shade.push([x, z, 5.3, 2.9, SLS_TURN, .7, G + .45]); }
  yield;
  const lay = (l, f) => { const m = contact(l, 0), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, f(p.getX(i), p.getZ(i))); return m; }, rest = new THREE.Group(); rest.add(M.mesh(ink), lay(shade, (x, z) => { const s = shade.find(s => s[6] && Math.hypot(s[0] - x, s[1] - z) < 6.2); return !s ? G + .125 : s[6] > G ? s[6] + .03 : y(x, z) + .045; })); out.push([rest, -945, 1410, 700, false]); return out;
}
