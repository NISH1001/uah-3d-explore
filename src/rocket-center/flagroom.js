import { MATT, PAINT, METAL, GLOW, SCREEN } from './hallmesh.js';
import { INK } from './litroom.js';
import { linings } from './doorways.js';
import { unit } from './museumkit.js';
import { askew, park, T0, E2, RAISE } from './museumrooms.js';

// The passage along the front to the Rocket Park, from the simulators to the dining room: flags of many countries hang across it in two rows, on one side the glass, on the other brick with doors; flight simulators and a dive in goggles stand along the brick.
// The museum's map of June 2026 names the machines and the way; that this is the passage with the flags is likely, not certain. Guessed: every exact place, the doors, which flags, the machines' shape.
// Measure in here: x along the training hall (p in museumrooms.js), z across it (q), so that the walls stand straight.
export const TURN = Math.asin(E2[0]), P0 = -4.7, P1 = -.55, Q0 = 3.5, Q1 = 24.25, H = 5.6;
const DECK = [26, 60, 0, 0], POLISHED = [25, 205, 0, 6], FLAG = [3, 20, 0, 0], ALU = 0xd2d5d6, DARK = 0x15161a, NAVY = 0x1d2f49, WARM = [1, .92, .8], up = (p, y, q) => { const [a, b] = askew(p, q); return [a, y + RAISE, b]; };
const LAMPS = [5, 8.2, 11.4, 14.6, 17.8, 21, 23.4].map(q => [-2.6, q]);
export const FLAGS = { name: 'flags', box: [[11.6, RAISE, 90.6], [27.8, RAISE + H, 112.8]], mid: up(-2.8, 1.7, 13), bright: 1.9, wall: 1, air: .01,
  lamps: () => LAMPS.map(([p, q]) => [up(p, H - .5, q), up(p, 0, q), 330, 70, .2, WARM]),
  glow: [7, 14, 21].map(q => ({ at: up(-2.6, .3, q), size: [4, 4], to: up(-2.6, 4, q), watts: 60, color: [1, .93, .82] })),
  day: { sky: 4.4, color: [.78, .89, 1], ground: .24, roof: (() => { const l = [[-1, 0], [22, 0], [22, -3], [-1, -3]].map(q => park(...q)), f = (g, i) => g(...l.map(q => q[i])); return [[f(Math.min, 0), RAISE + 6.4, f(Math.min, 1)], [f(Math.max, 0), RAISE + 6.4, f(Math.max, 1)]]; })() } };
// plain flags only, of bands and crosses: [across or down, colours], or a cross [ground, cross, inner cross]
const BANDS = ['|0055a4,ffffff,ef4135', '-000000,dd0000,ffce00', '|009246,ffffff,ce2b37', '|169b62,ffffff,ff883e', '|000000,fae042,ed2939', '-ae1c28,ffffff,21468b', '-ed2939,ffffff,ed2939', '-ffffff,dc143c', '-0057b7,ffd700', '+006aa7,fecc00', '+ba0c2f,ffffff,00205b', '+c8102e,ffffff', '+ffffff,003580', '+02529c,ffffff,dc1e35', 'o ffffff,bc002d', '|008751,ffffff,008751', '-0072ce,000000,ffffff', '-9e3039,ffffff,9e3039', '-fdb913,006a44,c1272d', '-cd2a3e,ffffff,436f4d', '-ffffff,00966e,d62612', '|002b7f,fcd116,ce1126', '-fcd116,fcd116,003893,ce1126', '-a51931,f4f5f8,2d2a4a,2d2a4a,f4f5f8,a51931', '-ce1126,ffffff', '|d91023,ffffff,d91023', 'o 006a4e,f42a41', '-ed1c24,ffffff,0039a6', '-009e49,ffffff,ce1126', '|ce1126,fcd116,009460'];
const paint = t => (q, w, h) => { const c = t.slice(1).trim().split(',').map(x => '#' + x), n = c.length, bar = (l, k) => { q.fillStyle = k; const a = w * .36, s = h * l; q.fillRect(a - s / 2, 0, s, h); q.fillRect(0, (h - s) / 2, w, s); }; q.fillStyle = c[0]; q.fillRect(0, 0, w, h); if (t[0] === '|') c.forEach((k, i) => { q.fillStyle = k; q.fillRect(w * i / n, 0, w / n + 1, h); }); else if (t[0] === '-') c.forEach((k, i) => { q.fillStyle = k; q.fillRect(0, h * i / n, w, h / n + 1); }); else if (t[0] === 'o') { q.fillStyle = c[1]; q.beginPath(); q.arc(w / 2, h / 2, h * .3, 0, 7); q.fill(); } else { bar(.25, c[1]); if (c[2]) bar(.12, c[2]); } };
// a wall between two points of a room, seen from its left side when going from a to b, with holes [from, to, lower edge, upper edge]
export function side(M, a, b, h, col, k, holes = [], o = .012) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = (s, y) => [a[0] + u[0] * s - u[1] * o, y, a[1] + u[1] * s + u[0] * o], f = (s, t, y0, y1) => { if (t - s < .01 || y1 - y0 < .01) return; const n = Math.ceil((t - s) / 8); for (let i = 0; i < n; i++) { const c = s + (t - s) * i / n, d = s + (t - s) * (i + 1) / n; M.quad(at(c, y1), at(d, y1), at(d, y0), at(c, y0), col, k); } };
  let s = 0; for (const [c, d, y0, y1] of holes) { f(s, c, 0, h); f(c, d, 0, y0); f(c, d, y1, h); s = d; } f(s, l, 0, h); return at;
}
export const floor = (M, x0, x1, z0, z1, y, col, k, u = 1) => { const n = Math.ceil((z1 - z0) / 10); for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n; M.quad(...(u > 0 ? [[x0, y, a], [x1, y, a], [x1, y, b], [x0, y, b]] : [[x0, y, b], [x1, y, b], [x1, y, a], [x0, y, a]]), col, k); } };
export function flags(M, { block, moved, T, S }) {
  const PARK = T('Rocket Park', 80, '#f4f3ee'), NAMES = ['AC Flight Sims', 'DIVR+'].map(t => T(t, 56, '#f4f3ee')); linings(M, 'flags', RAISE);
  moved(M, T0[0], T0[1], TURN, () => {
    floor(M, P0, P1, Q0, Q1, .003, 0x9a8f79, POLISHED); floor(M, P0, P1, Q0, Q1, H, 0xb3a68c, DECK, -1);
    // brick, courses of 8 cm as fine lines; the front; the end with the way to the dining room; above the mouth
    const BRICK = 0x86654f, WALL = 0xc4beb2; side(M, [P1, Q0], [P1, Q1], H, BRICK, MATT); for (let i = 1; i < 14; i++) M.quad([P1 - .014, i * .2 + .012, Q0], [P1 - .014, i * .2 + .012, Q1], [P1 - .014, i * .2, Q1], [P1 - .014, i * .2, Q0], 0x5f4838, MATT);
    side(M, [P1, Q1], [P0, Q1], H, WALL, MATT, [[.35, 3.85, 0, 2.9]]); side(M, [P0, Q1], [P0, Q0], H, WALL, MATT, [[Q1 - 19.68, Q1 - 7.28, 0, 5.4]]); side(M, [P0, Q0], [P1, Q0], H, WALL, MATT, [[0, P1 - P0, 0, 3.88]]);
    // joists under the deck, a round duct along it, lamps on it
    for (let q = Q0 + .8; q < Q1; q += 1.6) M.box(P1 - P0, .22, .07, (P0 + P1) / 2, H - .24, q, 0x9d9078, PAINT); for (let q = Q0; q < Q1 - 1; q += 4.15) M.tube([-1.15, H - .52, q], [-1.15, H - .52, q + 4.15], .26, 0x23407e, PAINT, 14);
    for (const [p, q] of LAMPS) { M.box(.34, .12, 1.2, p, H - .46, q, 0xe9e8e3, PAINT); M.quad([p - .14, H - .465, q + .56], [p + .14, H - .465, q + .56], [p + .14, H - .465, q - .56], [p - .14, H - .465, q - .56], 0xfff0d6, GLOW); }
    // two rows of flags, each seen from both sides
    const slots = BANDS.map(t => S.put(96, 60, paint(t))); let i = 0; for (let q = Q0 + 1.1; q < Q1 - .9; q += .92) { M.tube([P0, 4.12, q], [P1, 4.12, q], .014, ALU, METAL, 5); for (const p of [-3.62, -1.63]) { const s = slots[i++ * 7 % slots.length], w = .82, y = 4.1, b = y - 1.02; M.quad([p - w, y, q + .012], [p + w, y, q + .012], [p + w, b, q + .03], [p - w, b, q + .03], 0xffffff, FLAG, s); M.quad([p + w, y, q - .012], [p - w, y, q - .012], [p - w, b, q + .006], [p + w, b, q + .006], 0xffffff, FLAG, [s[2], s[1], s[0], s[3]]); } }
    // doors in the brick, all shut
    for (const q of [5.6, 9.2, 23]) { M.box(.1, 2.16, 1.06, P1 - .05, 0, q, 0x4a4d52, PAINT); M.box(.05, 2.06, .92, P1 - .1, .02, q, 0x7d5a3c, PAINT); M.tube([P1 - .16, .98, q - .36], [P1 - .16, 1.1, q - .36], .02, ALU, METAL, 6); }
    // two cockpits before large screens
    const view = S.put(200, 130, (q, a, b) => { q.fillStyle = '#5c93c9'; q.fillRect(0, 0, a, b); q.fillStyle = '#4d6b3a'; q.fillRect(0, b * .55, a, b); q.fillStyle = '#50545a'; q.beginPath(); q.moveTo(a * .47, b * .55); q.lineTo(a * .53, b * .55); q.lineTo(a * .8, b); q.lineTo(a * .2, b); q.fill(); });
    for (const q of [12.6, 16.2]) { block(1.6, 1.6, 1.4, P1 - .85, 0, q); M.box(1.5, .06, 1.4, P1 - .82, 0, q, 0x24262b, PAINT); M.box(.5, .72, 1.3, P1 - .4, .06, q, 0x2f4a72, PAINT); M.box(.06, .82, 1.4, P1 - .3, .8, q, DARK, PAINT); M.quad([P1 - .335, 1.56, q - .64], [P1 - .335, 1.56, q + .64], [P1 - .335, .86, q + .64], [P1 - .335, .86, q - .64], DARK, SCREEN, view); M.box(.5, .4, .52, P1 - 1.25, .06, q, 0x24262b, PAINT); M.box(.12, .8, .52, P1 - 1.48, .4, q, 0x24262b, PAINT); M.tube([P1 - .72, .7, q], [P1 - .8, .92, q], .018, DARK, PAINT, 6); }
    // the dive in goggles: one lies on a padded frame
    { const q = 19.8; block(1.1, 1, 2.1, P1 - .7, 0, q); M.box(1, .05, 2, P1 - .7, 0, q, 0x24262b, PAINT); for (const e of [-.7, .7]) M.box(.1, .55, .1, P1 - .7, .05, q + e, 0x9ea3a6, METAL); M.box(.6, .12, 1.7, P1 - .7, .6, q, 0x1f5fb4, PAINT); M.box(.2, .1, .1, P1 - .7, .8, q - .95, DARK, PAINT); }
    for (const [t, q] of [[0, 14.4], [1, 19.8]]) { const s = NAMES[t], h = .3, w = h * s.ratio + .2; M.box(.05, .44, w, P1 - .04, 2.25, q, NAVY, PAINT); M.board(P1 - .07, 2.32, q, h * s.ratio, h, -1, 0, s, NAVY, INK); }
    // the glass outside carries the wall there
    for (const q of [7.28, 19.68]) M.box(.3, 5.4, .1, P0 - .1, 0, q, WALL, MATT);
  });
  // the plate before the doors to the park, seen as soon as one turns in from the walkway
  { const s = PARK, [x, z] = park(10.2, -3.7), [u, v] = park(10.2, -4.7), l = Math.hypot(u - x, v - z), n = [(u - x) / l, (v - z) / l], t = Math.atan2(n[0], n[1]); M.move(x, 0, z, t, () => { M.box(3.6, .62, .05, 0, 3.02, 0, 0x1d2f49, PAINT); for (const e of [-1, 1]) M.tube([e * 1.5, 3.64, 0], [e * 1.5, H, 0], .01, ALU, METAL, 6); }); M.board(x + n[0] * .037, 3.11, z + n[1] * .037, .44 * s.ratio, .44, n[0], n[1], s, 0x1d2f49, INK); }
}
export const build = unit(async K => { K.plain(['flags']); K.lit(FLAGS, M => flags(M, K), -RAISE); }, [1024, .5]);
