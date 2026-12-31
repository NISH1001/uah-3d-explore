import { MATT, PAINT, METAL, GLOW, SCREEN } from './hallmesh.js';
import { linings } from './doorways.js';
import { unit } from './museumkit.js';
import { askew, T0, RAISE } from './museumrooms.js';
import { TURN, side, floor, frame, pane, ribs, up, night } from './roomparts.js';

// The long corridor with the flags, from the far end of the training hall back to the exit hall, after a walk filmed in April 2026: at first glass on both sides, on the left the dining hall of the camp (only looked into), on the right the training hall; then ribbed walls, and flags of many countries across the whole way in rows of two.
// Certain are order and sides; sizes are estimated, and which flags hang where is made up.
// Measure in here: x along the training hall (p in museumrooms.js), z across it (q), so that the walls stand straight.
export const P0 = 14.4, P1 = 62, Q0 = 28, Q1 = 33, H = 5.4;
const DECK = [26, 60, 0, 0], POLISHED = [25, 205, 0, 0], FLAG = [3, 20, 0, 0], ALU = 0xd2d5d6, DARK = 0x15161a, TAN = 0xb49f78, WHITE = 0xe4e1d6, BLUE = 0x1f4fae, YELLOW = 0xd9a81e, WARM = [1, .92, .8];
const LAMPS = [17, 22, 27, 32, 37, 42, 47, 52, 57, 60.6], GLASS = [37, 58.4], CAMP = [36.4, 61.6, 33.3, 39.5, 3.85];
export const FLAGS = { name: 'flags', box: [[askew(P0, Q0)[0], RAISE, askew(P1, Q0)[1]], [askew(P1, Q1)[0], RAISE + H, askew(P0, Q1)[1]]], mid: up(38, 1.7, 30.5), bright: 1.9, wall: 1,
  lamps: () => [...LAMPS.map(p => [up(p, H - .5, 30.5), up(p, 0, 30.5), 260, 90, .3, WARM]), ...[41, 47, 53, 59].map(p => [up(p, 3.7, 36.4), up(p, 0, 36.4), 200, 110, .4, WARM])],
  glow: [{ at: up(49, 1, 36.4), size: [22, 5], to: up(49, 3, 36.4), watts: 260, color: [1, .94, .82] }],
  panes: [pane([GLASS[0], Q1], [GLASS[1], Q1], .3, 3.8), pane([GLASS[1], Q0], [33, Q0], .3, 3.8)] };
// plain flags only, of bands and crosses: [across or down, colours], or a cross [ground, cross, inner cross]
const BANDS = ['|0055a4,ffffff,ef4135', '-000000,dd0000,ffce00', '|009246,ffffff,ce2b37', '|169b62,ffffff,ff883e', '|000000,fae042,ed2939', '-ae1c28,ffffff,21468b', '-ed2939,ffffff,ed2939', '-ffffff,dc143c', '-0057b7,ffd700', '+006aa7,fecc00', '+ba0c2f,ffffff,00205b', '+c8102e,ffffff', '+ffffff,003580', '+02529c,ffffff,dc1e35', 'o ffffff,bc002d', '|008751,ffffff,008751', '-0072ce,000000,ffffff', '-9e3039,ffffff,9e3039', '-fdb913,006a44,c1272d', '-cd2a3e,ffffff,436f4d', '-ffffff,00966e,d62612', '|002b7f,fcd116,ce1126', '-fcd116,fcd116,003893,ce1126', '-a51931,f4f5f8,2d2a4a,2d2a4a,f4f5f8,a51931', '-ce1126,ffffff', '|d91023,ffffff,d91023', 'o 006a4e,f42a41', '-ed1c24,ffffff,0039a6', '-009e49,ffffff,ce1126', '|ce1126,fcd116,009460'];
const paint = t => (q, w, h) => { const c = t.slice(1).trim().split(',').map(x => '#' + x), n = c.length, bar = (l, k) => { q.fillStyle = k; const a = w * .36, s = h * l; q.fillRect(a - s / 2, 0, s, h); q.fillRect(0, (h - s) / 2, w, s); }; q.fillStyle = c[0]; q.fillRect(0, 0, w, h); if (t[0] === '|') c.forEach((k, i) => { q.fillStyle = k; q.fillRect(w * i / n, 0, w / n + 1, h); }); else if (t[0] === '-') c.forEach((k, i) => { q.fillStyle = k; q.fillRect(0, h * i / n, w, h / n + 1); }); else if (t[0] === 'o') { q.fillStyle = c[1]; q.beginPath(); q.arc(w / 2, h / 2, h * .3, 0, 7); q.fill(); } else { bar(.25, c[1]); if (c[2]) bar(.12, c[2]); } };
export function flags(M, { block, moved, T, S }) {
  linings(M, 'flags', RAISE);
  moved(M, T0[0], T0[1], TURN, () => {
    floor(M, P0, P1, Q0, Q1, .003, 0x967852, POLISHED); floor(M, P0, P1, Q0, Q1, H, 0x6b6252, DECK, -1);
    // the wall towards the training hall: an opening at the far end, windows, a glass door that is shut, ribs, a dark picture, a tall blue window, a white door
    side(M, [P0, Q0], [P1, Q0], H, TAN, MATT, [[33 - P0, GLASS[1] - P0, .3, 3.8], [59 - P0, 62 - P0, 0, 3]]); ribs(M, [P0, Q0], [32.6, Q0], 0, H, TAN, 7);
    { const posts = []; for (let s = 0; s <= 25.41; s += 2.54) posts.push(s); frame(M, [33, Q0], [GLASS[1], Q0], posts, [.3, 1.5, 3.8]); frame(M, [GLASS[0], Q1], [GLASS[1], Q1], [0, 2.67, 5.35, 8.02, 10.7, 13.37, 16.05, 18.72, 21.35], [.3, 1.5, 3.8]); }
    const sky = night(S), blue = (p, z, f) => { M.box(1.8, 3, .06, p, .4, z, 0xcfc3a4, PAINT); for (const [u, v, w, h] of [[-.43, .5, .8, 1.8], [.43, .5, .8, 1.8], [-.43, 2.4, .8, .9], [.43, 2.4, .8, .9]]) M.board(p + u, v, z + f * .045, w, h, 0, f, sky, 0x1238a8, SCREEN); }; blue(20.4, Q0 + .06, 1); blue(17, Q1 - .06, -1);
    const orb = S.put(260, 200, (q, a, b) => { q.fillStyle = '#07080c'; q.fillRect(0, 0, a, b); const g = q.createRadialGradient(a * .5, b * .5, 20, a * .5, b * .5, 90); g.addColorStop(0, '#0b1a2c'); g.addColorStop(.8, '#2c6f8c'); g.addColorStop(1, '#07080c'); q.fillStyle = g; q.beginPath(); q.arc(a * .5, b * .5, 90, 0, 7); q.fill(); q.fillStyle = '#fff'; for (let i = 0; i < 60; i++) q.fillRect(i * 71 % a, i * 43 % b, 1.5, 1.5); });
    M.box(4, 3, .06, 28.6, .2, Q0 + .05, DARK, PAINT); M.board(28.6, .25, Q0 + .09, 3.9, 2.9, 0, 1, orb, 0x07080c); for (const [p, z, f, c] of [[16, Q0 + .05, 1, 0xe8e2cd], [24, Q1 - .05, -1, 0x24507c]]) { M.box(1.1, 2.2, .08, p, 0, z, 0x8a8577, PAINT); M.box(.96, 2.1, .06, p, .02, z + f * .03, c, PAINT); }
    // the other wall: glass towards the camp's dining hall, then ribs with screens and a picture
    side(M, [P1, Q1], [P0, Q1], H, TAN, MATT, [[P1 - GLASS[1], P1 - GLASS[0], .3, 3.8]]); ribs(M, [36.4, Q1], [P0, Q1], 0, H, TAN, 7); side(M, [P1, Q0], [P1, Q1], H, WHITE, MATT);
    { const s = S.put(150, 90, (q, a, b) => { const g = q.createLinearGradient(0, 0, a, b); g.addColorStop(0, '#8fc4ee'); g.addColorStop(1, '#1c4f9c'); q.fillStyle = g; q.fillRect(0, 0, a, b); q.fillStyle = '#eaf4fb'; for (let i = 0; i < 5; i++) q.fillRect(12, 14 + i * 13, 70 + i * 23 % 50, 5); }); for (const p of [34.6, 33.3, 32]) { M.box(1.2, .72, .06, p, 2.3, Q1 - .1, DARK, PAINT); M.board(p, 2.34, Q1 - .14, 1.12, .64, 0, -1, s, DARK, SCREEN); } M.box(1.9, 1.1, .05, 28, 1.3, Q1 - .06, BLUE, PAINT); M.board(28, 1.36, Q1 - .1, 1.78, .98, 0, -1, s, BLUE); }
    // blue rails along the glass
    for (const [z, a, b] of [[Q1 - .5, 44, 58.4]]) { for (const y of [.5, 1]) M.bar([a, y, z], [b, y, z], .06, .06, BLUE); for (let p = a; p <= b + .01; p += 2.4) M.box(.06, 1, .06, p, 0, z, BLUE, PAINT); block(b - a, 1.1, .1, (a + b) / 2, 0, z); }
    // the camp's dining hall behind the glass: long tables with stools, yellow ducts, daylight at the back
    { const [a, b, z0, z1, h] = CAMP; floor(M, a, b, z0, z1, .003, 0x9c8a68, POLISHED); floor(M, a, b, z0, z1, h, 0x16171a, MATT, -1); side(M, [b, z1], [a, z1], h, 0xa89878, MATT); side(M, [a, z1], [a, z0], h, 0x6f7478, MATT); side(M, [b, z0], [b, z1], h, 0x6f7478, MATT); for (let p = a + 2; p < b - 2; p += 4.2) M.box(3, 1.9, .05, p + 1, 1, z1 - .04, 0xcfe6f4, [6, 0, 54, 0]);
      for (const z of [34.6, 37.6]) M.tube([a, h - .5, z], [b, h - .5, z], .28, YELLOW, PAINT, 14); for (const p of [41, 47, 53, 59]) M.quad([p - .6, h - .02, 36.6], [p + .6, h - .02, 36.6], [p + .6, h - .02, 36.2], [p - .6, h - .02, 36.2], 0xfff0d6, GLOW);
      for (let p = a + 2.4; p < b - 1; p += 3.4) for (const z of [35.2, 37.7]) { M.box(2.8, .05, .8, p, .72, z, 0x24262b, PAINT); M.box(.1, .72, .5, p - .9, 0, z, ALU, METAL); M.box(.1, .72, .5, p + .9, 0, z, ALU, METAL); for (const e of [-1, 1]) for (const u of [-1, 0, 1]) { M.lathe([[.4, .16], [.44, .16, DARK], [.44, .001, DARK]], { seg: 10, k: PAINT, x: p + u, z: z + e * .66 }); M.box(.04, .4, .04, p + u, 0, z + e * .66, ALU, METAL); } } }
    // two rows of flags across the way, the cloth in light folds; between them the lamps, over them a green duct
    const slots = BANDS.map(t => S.put(96, 60, paint(t))); let i = 0; for (let p = P0 + .8; p < 57; p += 1.15) { M.tube([p, 4.3, Q0], [p, 4.3, Q1], .014, ALU, METAL, 5); for (const q of [29.35, 31.65]) { const s = slots[i++ * 7 % slots.length], w = .85, y = 4.28, b = y - 1.06; const G = Array.from({ length: 4 }, (_, v) => Array.from({ length: 9 }, (_, u) => { const f = v / 3, e = u / 8 * 2 - 1; return [p + f * (.05 * Math.sin(u * 1.5 + i * 2.1) + .025 * Math.sin(u * 2.9 + i)), y + (b - y) * f - .05 * f * Math.sin(u * .9 + i), q - e * w * (1 - .04 * f)]; })); M.sheet(G, 0xffffff, FLAG, (u, v) => [s[0] + (s[2] - s[0]) * u, s[1] + (s[3] - s[1]) * v]); } }
    for (const p of LAMPS) { M.box(1.3, .1, .32, p, H - .4, 30.5, 0xe9e8e3, PAINT); M.quad([p - .6, H - .405, 30.63], [p + .6, H - .405, 30.63], [p + .6, H - .405, 30.37], [p - .6, H - .405, 30.37], 0xfff0d6, GLOW); } M.tube([P0, H - .35, Q1 - .5], [44, H - .35, Q1 - .5], .26, 0x178a45, PAINT, 14);
  });
}
export const build = unit(async K => { K.plain(['flags']); K.lit(FLAGS, M => flags(M, K), -RAISE); }, [1024, .5]);
