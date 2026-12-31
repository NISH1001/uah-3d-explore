import { MATT, PAINT, METAL, RIB, FOIL, GLOW } from './hallmesh.js';
import { CANS } from './halllight.js';

// Roof and walls of the hall, after public pictures: black foil in cushions that shines round the lamps, girders with purlins and thin braces, a row of long black cloths hanging from each girder against the echo, bell lamps, a truss of lights along the windows; on the walls corrugated sheet between columns, with black boards.
// Which board or brace sits where is made up in the manner of the real ones.
const DARK = 0x212327, STEEL = 0x272a2f, FIRST = 5.2, STEP = 7.4, odd = (a, b) => { const v = Math.sin(a * 12.99 + b * 78.23) * 43758.55; return v - Math.floor(v); };
const W = 0xe6e6e2;
// the lit mouth of a can, seen from below
const mouth = (M, n) => { const b = M.n, D = (x, z) => M.dot(x, .012, z, 0, -1, 0, 0xffe2b4, GLOW); D(0, 0); for (let i = 0; i <= n; i++) D(Math.cos(i / n * Math.PI * 2) * .1, Math.sin(i / n * Math.PI * 2) * .1); for (let i = 1; i <= n; i++) M.I.push(b, b + i, b + i + 1); };
// a rolled beam between two points: a web and two flanges, h high and w wide
const girder = (M, a, b, w, h, col) => { const f = .05; M.bar(a, b, .05, h, col); for (const e of [-1, 1]) { const y = e * (h - f) / 2; M.bar([a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], w, f, col); } };

export function roof(M, LEN, TN, TS, touch) {
  // the foil: every cushion hangs a little
  const y = t => 19.5 - (t - TN) / (TS - TN) * .5, nx = touch ? 1 : 3, nz = touch ? 1 : 3, cs = Math.round(LEN / 1.85), ct = 18, S = cs * nx, Z = ct * nz, sag = q => 1 - Math.abs(q * 2 - 1) ** 2.4;
  for (let c = 0; c < cs; c += 13) { const c1 = Math.min(cs, c + 13); M.sheet(Array.from({ length: Z + 1 }, (_, j) => Array.from({ length: (c1 - c) * nx + 1 }, (_, i) => { const s = .2 + (LEN - .2) * (c * nx + i) / S, t = TN + (TS - TN) * j / Z, a = i / nx % 1, b = j / nz % 1; return [s, y(t) - (nx > 1 ? .16 * sag(a) * sag(b) * (.5 + odd(c + Math.floor(i / nx), Math.floor(j / nz))) : 0), t]; })), 0x4e4f52, FOIL); }
  // girders across, purlins along, braces between them
  const G = []; for (let s = FIRST; s < LEN; s += STEP) G.push(s);
  for (const s of G) { girder(M, [s, 16.86, TN], [s, 16.86, TS], .32, .86, DARK); for (const t of [TN + .45, TS - .45]) M.bar([s, 15.4, t], [s, 16.5, t + (t < 9 ? 1.5 : -1.5)], .12, .12, DARK); for (let t = 4.6; t < 29; t += 3.1) M.box(.08, 19.05 - 17.29, .08, s, 17.29, t, DARK); }
  for (let t = 4.6; t < 29; t += 1.55) M.box(LEN - 1, .2, .09, LEN / 2, y(t) - .42, t, DARK);
  if (!touch) G.forEach((s, i) => { if (i % 3 || i + 1 >= G.length) return; for (const [t0, t1] of [[TN + .5, 11], [20, TS - .5]]) { M.tube([s, 18.72, t0], [G[i + 1], 18.72, t1], .018, 0x26282b, PAINT, 5); M.tube([s, 18.72, t1], [G[i + 1], 18.72, t0], .018, 0x26282b, PAINT, 5); } });
  // the cloths: a metre wide, four metres long, their flat side towards whoever looks along the hall. Rows, size and distance are worked out from a public picture of the west end; over the rocket's back there is no room for them
  G.forEach((s, i) => { for (const [k, t] of [4.1, 6.35, 8.9, 10.55, 12.4, 14.2, 16.9, 18.8, 20.8, 22.7, 25.6, 27.6].entries()) { const R = s < 62 ? 3.6 : 5.4, q = Math.max(0, Math.abs(t - 15.7) - .55), y0 = 12.44 + odd(k, i) * .1; if (s > 30 && 8.5 + Math.sqrt(Math.max(0, R * R - q * q)) > y0 || odd(i + 3, k) < .05) continue;
    const turn = (odd(i, k + 5) - .5) * .16, h = 16.42 - y0, c = [0x30312b, 0x2a2b28, 0x36372f][Math.floor(odd(k + 4, i) * 3)]; M.move(s, y0, t + (odd(k + 9, i) - .5) * .16, turn, () => { M.box(.03, h, 1.06, 0, 0, 0, c, PAINT); M.box(.05, .05, 1.1, 0, h - .05, 0, 0x3a3c3f, METAL); }); } });
  // small white cans on short stems under the girders (halllight.js holds their places), two pipes, the truss of lights along the windows
  for (let i = 0; i < CANS.n; i++) for (const [k, t] of CANS.t.entries()) { const s = CANS.from + i * CANS.step; M.tube([s, CANS.h + .2, t], [s, 16.45, t], .018, 0x55585c, METAL, 4); M.move(s, CANS.h, t, 0, () => { M.lathe([[0, .1], [.02, .115, W], [.2, .115, W], [.25, .07, 0xc9cac8], [.27, .001, 0xc9cac8]], { seg: touch ? 6 : 10, k: PAINT }); mouth(M, touch ? 6 : 10); }); }
  for (const t of [13.7, 14.1]) M.tube([1, 18.05, t], [LEN - 1, 18.05, t], .06, 0x26282b, PAINT, 7);
  const lo = 15.75, hi = 16.15, tt = [3.35, 3.75], C = 0x8f9296; for (const [h, t] of [[lo, tt[0]], [lo, tt[1]], [hi, tt[0]], [hi, tt[1]]]) M.tube([3, h, t], [LEN - 3, h, t], .026, C, METAL, 5);
  const n = Math.round((LEN - 6) / (touch ? 2.4 : .8)), d = (LEN - 6) / n; for (let i = 0; i < n; i++) { const a = 3 + i * d, up = i & 1; for (const t of tt) M.tube([a, up ? hi : lo, t], [a + d, up ? lo : hi, t], .012, C, METAL, 4); if (!touch) M.tube([a, lo, tt[up]], [a + d, lo, tt[1 - up]], .012, C, METAL, 4); }
  for (const s of G) M.tube([s, hi, 3.55], [s, 18.3, 3.55], .014, 0x55585c, METAL, 4); M.box(LEN - 6, .22, .22, LEN / 2, 15.9, TS - 1, 0x3b3d41);
}

export function walls(M, LEN, TN, TS) {
  const SHEET = 0x4b4f55; M.quad([.2, 19.6, TS], [LEN, 19.6, TS], [LEN, 0, TS], [.2, 0, TS], SHEET, RIB(150)); M.quad([.3, 19.6, TN], [.3, 19.6, TS], [.3, 0, TS], [.3, 0, TN], SHEET, RIB(28));
  // columns with flanges, rails between them, a pipe along the wall
  const column = (x, z, across) => { const w = .34, h = .46; M.box(across ? .06 : h, 19, across ? h : .06, x, 0, z, STEEL, PAINT); for (const e of [-1, 1]) across ? M.box(w, 19, .04, x, 0, z + e * h / 2, STEEL, PAINT) : M.box(.04, 19, w, x + e * h / 2, 0, z, STEEL, PAINT); };
  for (let s = FIRST; s < LEN; s += STEP) column(s, TS - .28, true); for (const t of [8, 15.7, 23]) column(.58, t, false);
  for (const y of [3.6, 6, 8.7, 11.4, 14, 16.4]) { M.box(LEN, .22, .04, LEN / 2, y, TS - .16, STEEL, PAINT); M.box(LEN, .04, .16, LEN / 2, y + .2, TS - .08, STEEL, PAINT); }
  M.tube([1, 15.2, TS - .45], [LEN - 1, 15.2, TS - .45], .05, 0x3b3d41, PAINT, 7);
  // black boards against the echo, some fields left free
  for (let s = FIRST + STEP / 2, i = 0; s < LEN - 3; s += STEP, i++) for (const [k, y, h] of [[0, 6.4, 2.2], [1, 9.05, 2.2], [2, 11.75, 2.1]]) { if (odd(i, k + 7) < .34) continue; const w = odd(k, i) < .3 ? 3.2 : 6.5, x = s + (w < 5 ? (odd(i, k) < .5 ? -1.6 : 1.6) : 0); M.box(w, h, .09, x, y, TS - .24, 0x1c1e22, MATT); M.box(w + .06, .05, .11, x, y + h, TS - .24, 0x232528, PAINT); }
}
