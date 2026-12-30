import * as THREE from 'three';
import { shrubs, tufts } from './outside.js';
import { worn } from './moonrocket.js';
import { Shape } from './parkrockets.js';
import { bolt } from './rocketsnear.js';
import { at as plan } from './museum.js';

// The garden of the Rocket Park close by, fetched and made when somebody comes near: what stands and grows on it. After free photographs of September 2025 on Wikimedia Commons
// (Rocket Park 2025 b, c, d, f). Guessed: the exact place of each plant, the number of lamps in the beds.
const TAU = Math.PI * 2; let paint = null, blade = null, leaf = null;
const STONE = 0xb7ab97, BRONZE = 0x4a4641, DARK = 0x1d1f21, ZINC = 0x8b9196, WHITE = 0xe6e5df, CURB = 0xc79f7c;
const MATT = [0, .92, 0, 0], PLATE = [0, .48, .45, 0], ENAMEL = [0, .5, .05, 0], METAL = [0, .45, .6, 0], CLOTH = [0, .85, 0, 0];
// a box about the middle c = [x, y of its foot, z]: w along t = [x, z], d along the way it faces
const slab = (P, c, t, w, h, d, col, make = ENAMEL) => { const n = [-t[1], t[0]], q = y => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [c[0] + t[0] * u * w / 2 + n[0] * v * d / 2, c[1] + y, c[2] + t[1] * u * w / 2 + n[1] * v * d / 2]); P.hull(q(0), q(h), col, make); };
const tube = (P, x, y, z, r, h, col, make = METAL, n = 12) => P.lathe([[y, r], [y + h, r, col, make], [y + h + .001, .001, col, make]], n, () => [x, z]);
// a kerb along a line, y: its foot
const kerb = (P, l, y, w, h, col) => { for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], n = Math.hypot(c - a, d - b) || 1; slab(P, [(a + c) / 2, y, (b + d) / 2], [(c - a) / n, (d - b) / n], n + .02, h, w, col, MATT); } };

// ---- the wall of names: raised ribs, plates in frames with lines of writing too fine to read, holes cast through at both ends of the title, lamps in the bed, a post with a screen
export async function honor(P, H, top, G, side, rest) {
  let run = 0; for (let i = 1; i < H.length - 1; i++) { if (i % 9 === 0) await rest();
    const [a, b] = H[i - 1], [c, d] = H[i], n = Math.hypot(c - a, d - b), t = [(c - a) / n, (d - b) / n], k = side(c, d, -t[1], t[0]), N = [-t[1] * k, t[0] * k], e = H.full - (run += n), on = (o, s = 0) => [c + N[0] * o + t[0] * s, G, d + N[1] * o + t[1] * s];
    if (e > 5.6 && run > 5 && i % 3 === 0) { const h = top(run); { const q = on(.225, .75); q[1] = G; slab(P, q, t, .13, h - .06, .09, 0xa99c86, MATT); } const y0 = G + .55, hh = h - .75, f = on(.262); for (const [s, y, w, m] of [[0, y0 - .02, 1.26, .035], [0, y0 + hh - .015, 1.26, .035], [-.615, y0, .035, hh], [.615, y0, .035, hh]]) slab(P, [f[0] + t[0] * s, y, f[2] + t[1] * s], t, w, m, .03, 0x35322e, PLATE);
      for (const col of [-.3, .3]) for (let r = 0; r < (hh - .3) / .062; r++) { const w = .34 + .13 * Math.sin(r * 7.1 + i + col * 9), q = on(.2568, col - (.47 - w) / 2 * Math.sign(1)); slab(P, [q[0], y0 + .14 + r * .062, q[2]], t, w, .017, .004, 0x8f877a, PLATE); } for (const s of [-.57, .57]) for (const y of [.05, hh - .06]) bolt(P, on(.255, s).map((v, j) => j === 1 ? y0 + y : v), [N[0], 0, N[1]], .014, .008, 0x9a9488, 6); }
    if (e < 5.4 && e > 4.95 || e < .75 && e > .28) for (let r = 0; r < 7; r++) { const q = on(.2125); slab(P, [q[0], G + .42 + r * .2, q[2]], t, .085, .085, .004, 0x2a2825, MATT); }
    if (e < 5 && i % 2 === 0) { const q = on(1.05); tube(P, q[0], G, q[2], .03, .2, DARK); slab(P, [q[0], G + .17, q[2]], t, .26, .15, .2, DARK, METAL); slab(P, [q[0] - N[0] * .105, G + .19, q[2] - N[1] * .105], t, .21, .1, .01, 0xcfd6da, ENAMEL); }
  }
}
// ---- the sails: a hem with a rope in it along each edge, seams, a ring, a shackle and a tie to the mast at each corner; the masts' caps and foot plates
export function sails(P, edges, corners, masts, y) {
  for (const l of edges) for (let i = 1; i < l.length; i++) P.rod(l[i - 1], l[i], .022, 0x767b80, CLOTH, 5);
  for (const [c, m] of corners) { P.rod(c, m, .018, 0x9a9ea2, METAL, 5); const d = m.map((v, i) => v - c[i]), n = Math.hypot(...d) || 1, e = c.map((v, i) => v + d[i] / n * Math.min(.32, n * .6)); P.rod(c, e, .045, 0x9a9ea2, METAL, 7); }
  for (const [x, t, z] of masts) { const g = y(x, z); tube(P, x, g, z, .3, .035, ZINC, METAL, 18); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; bolt(P, [x + Math.cos(a) * .24, g + .035, z + Math.sin(a) * .24], [0, 1, 0], .026, .04); } P.lathe([[t + .58, .15], [t + .6, .165, ZINC, METAL], [t + .66, .165, ZINC, METAL], [t + .69, .02, ZINC, METAL]], 14, () => [x, z]); for (const h of [.0, .28]) P.lathe([[t - .1 + h, .15], [t - .1 + h, .175, ZINC, METAL], [t - .05 + h, .175, ZINC, METAL], [t - .05 + h, .15, ZINC, METAL]], 14, () => [x, z]); }
}
// ---- the tent: arched ribs under the skin, dark welts over the seams, feet in yellow and black pads
export function tent(P, [x, z], g, r = 7.4, n = 12) {
  const p = (a, q, h) => [x + Math.cos(a) * q, g + h, z + Math.sin(a) * q], S = [[1, 3.2], [.8, 4.7], [.5, 6], [0, 6.9]]; for (let i = 0; i < n; i++) { const a = i / n * TAU; for (let k = 1; k < S.length; k++) P.rod(p(a, S[k - 1][0] * r, S[k - 1][1] + .02), p(a, S[k][0] * r, S[k][1] + .02), .035, 0x5d6165, CLOTH, 5);
    const b = a + TAU / n / 2; for (let k = 0; k < 2; k++) { const h = 1.1, y0 = k * h / 1; if (y0 > .6) break; for (let s = 0; s < 6; s++) P.lathe([[g + s * .2, .14], [g + s * .2 + .2, .14, s % 2 ? DARK : 0xd8b01c, CLOTH]], 10, () => [x + Math.cos(a) * (r - .1), z + Math.sin(a) * (r - .1)]); } P.rod(p(a, r - .1, 2.5), p(a, r * .86, 3.95), .035, WHITE, ENAMEL, 6); P.rod(p(b, r - .02, 2.76), p(a, r, 3.18), .014, 0xb9bbbd, CLOTH, 4); P.rod(p(b, r - .02, 2.76), p(a + TAU / n, r, 3.18), .014, 0xb9bbbd, CLOTH, 4); }
  tube(P, x, g + 6.85, z, .22, .16, WHITE, ENAMEL, 14);
}
// ---- lamps with two floods on a pole; round drains
export function lamp(P, [x, z], g) { tube(P, x, g, z, .2, .1, ZINC, METAL, 16); for (let i = 0; i < 4; i++) bolt(P, [x + .15 * Math.cos(i * 1.571 + .785), g + .1, z + .15 * Math.sin(i * 1.571 + .785)], [0, 1, 0], .02, .035); slab(P, [x + .095, g + .7, z], [0, 1], .1, .2, .02, 0x7d8388, METAL); for (const e of [-1, 1]) { const u = x + e * .62, w = z - e * .42; slab(P, [u, g + 4.86, w], [.825, -.565], .56, .1, .42, 0x3a3d40, METAL); slab(P, [u, g + 4.845, w], [.825, -.565], .46, .014, .32, 0xdfe5e8, ENAMEL); P.rod([x, g + 5.04, z], [u, g + 4.97, w], .03, ZINC, METAL, 6); } }
export function drain(P, x, z, G) { P.lathe([[G + .012, .36], [G + .016, .33, 0x3b3835, METAL], [G + .017, 0, 0x4a4642, METAL]], 24, () => [x, z]); for (let i = -4; i <= 4; i++) slab(P, [x + i * .065, G + .016, z], [0, 1], .3 * Math.sqrt(1 - i * i / 26) * 1.7, .003, .025, 0x0d0d0d, MATT); }
// what is printed on a sloping board at the foot of a rocket: a blue band, a drawing, lines too small to read; f: which way it looks
export function face(P, [u, w, f], G) { const s = Math.sin(.6), c = Math.cos(.6), q = (a, b, o) => { const x = a * c + (.026 + o) * s, y = -a * s + (.026 + o) * c; return [u + x * Math.cos(f) - b * Math.sin(f), G + .98 + y, w + x * Math.sin(f) + b * Math.cos(f)]; }, lie = (a0, a1, b0, b1, o, col) => P.hull([q(a0, b0, 0), q(a1, b0, 0), q(a1, b1, 0), q(a0, b1, 0)], [q(a0, b0, o), q(a1, b0, o), q(a1, b1, o), q(a0, b1, o)], col, ENAMEL);
  lie(-.15, .28, -.45, .45, .003, 0xe4e5e3); lie(-.1, .22, .08, .4, .005, 0x7f9fbe); lie(-.05, .17, .22, .26, .007, 0xeeeeea); for (let i = 0; i < 7; i++) lie(-.1 + i * .046, -.082 + i * .046, -.4 + (i === 6 ? .2 : 0), .02, .005, 0x5a6066); lie(-.235, -.2, -.3, .3, .003, 0xe8ebee); }

// ---- the counter: frames, lit menus and a shelf in its three hatches, a bracket under the awning, its striped edge; tables, umbrellas, bins
export function counter(P, y0 = 7.4) {
  const p = (a, b, y) => { const [x, z] = plan(a, b); return [x, y, z]; }, t = [.963, -.27], box = (a, b, y, w, h, d, c, m) => slab(P, p(a, b, y), t, w, h, d, c, m), O = -39.9;
  for (const s of [2.6, 5.6, 8.6]) { const a = O + s; box(a, 105.4, 8.5, 1.92, 1.1, .03, 0x15181a); for (const [u, w] of [[-.98, .07], [0, .05], [.98, .07]]) box(a + u, 105.44, 8.48, w, 1.2, .08, 0x9ca1a4, METAL); for (const v of [8.48, 9.63]) box(a, 105.44, v, 2.03, .06, .08, 0x9ca1a4, METAL); box(a, 105.55, 8.4, 2.3, .05, .42, 0xa9aeb0, METAL); for (const u of [-.72, .3]) { box(a + u, 105.42, 9.28, .8, .26, .01, 0xe8dfc6); for (let i = 0; i < 4; i++) box(a + u - .1 + (i % 2) * .05, 105.427, 9.32 + i * .05, .5, .016, .004, 0x6a2a20); } for (let i = 0; i < 5; i++) tube(P, ...p(a - .7 + i * .12, 105.62, 8.45), .035, .16, [0xb3302b, 0xd9a21c, 0xe9e6dd][i % 3], ENAMEL, 8); }
  for (let s = .25; s < 11.4; s += 1.55) { const a = -40.05 + s; P.rod(p(a, 105.45, 9.75), p(a, 106.62, 9.86), .02, 0x5d6165, METAL, 5); P.rod(p(a, 105.45, 10.62), p(a, 106.66, 10.02), .02, 0x5d6165, METAL, 5); }
  for (let i = 0; i < 46; i++) { const a0 = -40.05 + i * .25, q = u => p(a0 + u, 106.715, 0), V = [[0, 9.8], [.05, 9.7], [.125, 9.665], [.2, 9.7], [.25, 9.8]]; for (let k = 1; k + 1 < V.length; k++) for (const [u, y] of [V[0], V[k], V[k + 1]]) { const c = q(u); P.dot([c[0], y, c[2]], [.27, 0, .963], i % 2 ? 0xe5dfd2 : 0x9a3226, CLOTH, [u, y]); } }      // the scalloped edge
  for (let s = .6; s < 11; s += 2.3) { const c = p(O + s, 105.42, 7.6); slab(P, c, t, .5, .55, .03, 0x5d5a50, METAL); }
}
export function table(P, x, z, g, turn = 0) {
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = a + TAU / 8, m = a + TAU / 16; P.rod([x, g + 2.62, z], [x + Math.cos(a) * 1.33, g + 2.13, z + Math.sin(a) * 1.33], .012, 0x8d9094, METAL, 4); P.rod([x, g + 2.02, z], [x + Math.cos(a) * .72, g + 2.36, z + Math.sin(a) * .72], .01, 0x8d9094, METAL, 4); const e = q => [x + Math.cos(q) * 1.35, g + 2.125, z + Math.sin(q) * 1.35], l = q => { const v = e(q); return [v[0], v[1] - .14, v[2]]; }; P.quad([e(a), l(a), l(b), e(b)], [m, m, m, m].map(q => [Math.cos(q), 0, Math.sin(q)]), i % 2 ? 0xc9502a : 0xd8602f, CLOTH, [[0, 0], [0, .1], [1, .1], [1, 0]]); }
  tube(P, x, g + 2.62, z, .03, .12, 0x8d9094, METAL, 8); P.lathe([[g + .66, .1], [g + .7, .6, 0x8f2a24, ENAMEL], [g + .75, .63, 0xb3302b, ENAMEL], [g + .765, .6, 0xb3302b, ENAMEL], [g + .766, .03, 0xb3302b, ENAMEL]], 24, () => [x, z]); tube(P, x, g, z, .3, .03, 0xc9c9c5, METAL, 18);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .5, u = x + Math.cos(a), w = z + Math.sin(a); P.lathe([[g + .39, .06], [g + .42, .2, 0x8f2a24, ENAMEL], [g + .455, .21, 0xb3302b, ENAMEL], [g + .47, .001, 0xb3302b, ENAMEL]], 16, () => [u, w]); P.rod([x, g + .12, z], [u, g + .12, w], .028, 0xdedfdc, ENAMEL, 6); P.rod([u, g + .12, w], [u, g + .4, w], .028, 0xdedfdc, ENAMEL, 6); }
}
export function bin(P, x, z, g, a) { const t = [Math.cos(a), Math.sin(a)]; slab(P, [x, g, z], t, .56, .06, .56, 0x2a2d30, ENAMEL); slab(P, [x, g + .06, z], t, .52, .82, .52, 0x9b8f7b, MATT); slab(P, [x, g + .88, z], t, .58, .05, .58, 0x2a2d30, ENAMEL); slab(P, [x, g + .93, z], t, .5, .24, .5, 0x2a2d30, ENAMEL); for (const e of [-1, 1]) slab(P, [x - t[1] * e * .252, g + .97, z + t[0] * e * .252], t, .34, .15, .006, 0x08090a, MATT); }

// ---- what grows: places by chance inside an outline, never closer than `gap`
export function sow(l, gap, n, rnd, ok = () => true) { const xs = l.map(p => p[0]), zs = l.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), out = []; const inside = (x, z) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [a, b] = l[i], [d, e] = l[j]; if (b > z !== e > z && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; }; for (let i = 0; i < n * 14 && out.length < n; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (inside(x, z) && ok(x, z) && !out.some(q => Math.hypot(q[0] - x, q[1] - z) < gap)) out.push([x, z]); } return out; }
// tall grass gone to seed: its upper third pale brown
export function plumes(list) { const m = tufts(list), p = m.geometry.attributes.position, c = m.geometry.attributes.color; let k = 0; const each = p.count / (list.length || 1); for (const [, y, , H] of list) { for (let i = 0; i < each; i++, k++) { const t = Math.min(1, Math.max(0, (p.getY(k) - y) / H - .35) * 2); c.setXYZ(k, c.getX(k) * (1 - t) + .36 * t, c.getY(k) * (1 - t) + .235 * t, c.getZ(k) * (1 - t) + .115 * t); } } return m; }

// ---- one area: D as rocketpark.js gives it, i: which of its areas
const show = P => { paint ??= worn(); const m = new THREE.Mesh(P.geo(), paint); m.castShadow = m.receiveShadow = true; m.name = 'garden bits'; return m; };
export async function build(D, i, rest) {
  const A = D.areas[i], o = new THREE.Group(), P = new Shape(), G = D.G, mine = l => l.filter(p => D.area(p[0], p[1]) === i); let s = 11 + i; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  if (i === D.area(...D.honor[4])) { await honor(P, D.honor, D.top, G, D.side, rest); await rest(); }
  if (i === D.area(D.masts[0][0], D.masts[0][2])) { sails(P, D.edges, D.corners, D.masts, D.y); await rest(); }
  if (i === D.area(...D.tent)) { tent(P, D.tent, D.y(...D.tent) + .02); await rest(); }
  for (const l of mine(D.lamps)) lamp(P, l, D.H(...l)); for (const b of mine(D.boards)) face(P, b, G); for (const d of mine(D.drains)) drain(P, ...d, G); await rest(); if (P.P.length) o.add(show(P)); await rest();
  const tall = [], low = [], bush = []; for (const [x, z, r, h, sort] of A.green) { const g = D.H(x, z); if (sort === 2) { bush.push([x, g, z, r, h * 1.1]); continue; } if (h > .42) for (let k = 0; k < 2; k++) tall.push([x + (rnd() - .5) * .5, g, z + (rnd() - .5) * .5, .75 + rnd() * .55]); else low.push([x, g, z, .3 + rnd() * .12], [x + rnd() * .5 - .25, g, z + rnd() * .5 - .25, .28 + rnd() * .1]); }
  for (const [x, z] of A.ground) low.push([x, D.H(x, z), z, .26 + rnd() * .14]);
  // in small lots, so that no frame waits
  const lots = async (l, make, n, keep) => { for (let k = 0; k < l.length; k += n) { const m = make(l.slice(k, k + n)); m.material = keep(m.material); o.add(m); await rest(); } }; await lots(tall, plumes, 36, m => blade ??= m); await lots(low, tufts, 40, m => blade ??= m); await lots(bush, shrubs, 8, m => leaf ??= m); return o;
}
