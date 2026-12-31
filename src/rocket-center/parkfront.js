import * as THREE from 'three';
import { at, back as toAB } from './museum.js';
import { pierced } from './davidson.js';
import { park, porchY, GATES, PORCH, RAISE, HIGH } from './museumrooms.js';

// The main building's front to the Rocket Park, after a photograph of September 2025 (Wikimedia Commons, Main Building 2025n); widths and heights from the mapped outline and the 2024 lidar:
// a glass wall with two pairs of doors set back under a flat roof with a white edge, a blue truss under it, a wing of glass on the left, a ribbed one on the right,
// and above them a ribbed box with a band of glass between two blocks. How far the glass stands back is a guess.
const TOP = 16, EDGE = 15.58;
export function parkFront(K, T, X, pane, L, up, say, FLOOR, y) {
  const w = (s, t) => at(...park(s, t)), back = PORCH.t + .22, F = K.side(w(0, back), w(PORCH.s, back)), f = T.side(w(0, back), w(PORCH.s, back)), G = pane.side(w(0, back), w(PORCH.s, back)), H = X.side(w(0, back), w(PORCH.s, back)), y0 = FLOOR + RAISE, head = y0 + 2.2, g0 = 3.9, g1 = 16.5, cut = GATES.map(([a, b]) => [a, b, y0 - .5, head]);
  // the wall at the back: rough concrete with a blue steel door on either side, glass between
  for (const [a, b, d] of [[0, g0, 2.9], [g1, PORCH.s, 17.6]]) { F.face(L.gravel, a, b, 9, TOP); F.box(L.sky, d, y0 + .03, .02, .95, 2.1, .08); F.box(L.steel, d + .36, y0 + 1, .08, .04, .16, .05); }
  pierced(G, L.look, g0, g1, 9.4, EDGE, cut); pierced(H, L.no, 0, PORCH.s, 8.6, TOP, cut);
  const S = [g0, 5.1, 6.3, ...[0, 1].flatMap(i => { const [a, b] = GATES[i]; return [a, (a + b) / 2, b, i ? 15.05 : 10.55]; }), g1];
  const door = s => GATES.some(([a, b]) => s > a + .01 && s < b - .01); for (const s of S) f.box(L.dark, s, door(s) ? head : y0, .02, .07, EDGE - (door(s) ? head : y0), .12); for (const v of [y0, head, head + .95, head + 2.1, head + 3.2]) for (let i = 1; i < S.length; i++) if (v > y0 || !door((S[i] + S[i - 1]) / 2)) f.box(L.dark, (S[i] + S[i - 1]) / 2, v, .02, S[i] - S[i - 1], .07, .1);
  // the leaves stand open; over each pair a board
  for (const [a, b] of GATES) { for (const [s, e] of [[a, 1], [b, -1]]) { const p = (o, v) => f.at(s + e * o * .12, v, .08 + o), q = .86; for (const [m, n] of [[p(0, y0 + .04), p(0, head - .05)], [p(q, y0 + .04), p(q, head - .05)], [p(0, y0 + .08), p(q, y0 + .08)], [p(0, head - .08), p(q, head - .08)], [p(q - .08, y0 + .9), p(q - .08, y0 + 1.3)]]) T.bar(L.leaf, m, n, .06); } const c = (a + b) / 2; F.box(L.navy, c, head + .4, .1, 1.75, .62, .06); F.box(L.pale, c, head + .06, .1, 1.75, .34, .06); const n = [F.dir[1] * -1, F.dir[0]]; say('Entrance', 1.3, .26, f.at(c, head + .23, .16), n, '#a8242a'); }
  // the sides of the recess, and the wings: glass left on both its faces, ribs right
  K.side(w(0, 0), w(0, back)).face(L.gravel, 0, -back, 9, TOP); K.side(w(PORCH.s, back), w(PORCH.s, 0)).face(L.fluted, 0, -back, 9, TOP);
  const wing = (a, b, n) => { const k = K.side(a, b), p = pane.side(a, b), t = T.side(a, b), W = k.L, R = [9.95, 11.15, 12.4, 13.65, 14.5]; k.face(L.beton, 0, W, 6, 9.95); p.face(L.look, 0, W, 9.95, EDGE, -.04); X.side(a, b).face(L.no, 0, W, 6, TOP); for (let i = 0; i <= n; i++) t.box(L.dark, W * i / n, 9.95, 0, .07, EDGE - 9.95, .12); for (const v of R) t.box(L.dark, W / 2, v, 0, W, .06, .1); };
  wing(at(...PORCH.wing[0]), at(...PORCH.wing[1]), 8); wing(at(...PORCH.wing[1]), at(...PORCH.wing[2]), 3);
  for (const [a, b] of [PORCH.wing[1], PORCH.right[1]]) { const [x, z] = at(a, b); K.box(L.beton, x, 9, z, .5, EDGE - 9, .5, F.turn); }
  // the truss: all along under the edge
  const truss = (a, b, o = .1) => { const s = K.side(a, b), n = Math.max(2, Math.round(s.L / 1.5)), p = (i, v) => s.at(s.L * i / n, v, o); for (const v of [14.42, 15.5]) T.bar(L.sky, p(0, v), p(n, v), .1); for (let i = 0; i < n; i++) { T.bar(L.sky, p(i, 14.42), p(i + .5, 15.5), .055); T.bar(L.sky, p(i + .5, 15.5), p(i + 1, 14.42), .055); } };
  truss(w(0, 0), w(PORCH.s, 0), -.1); for (const l of [PORCH.wing, PORCH.right]) for (let i = 1; i < l.length; i++) truss(at(...l[i - 1]), at(...l[i]));
  // above
  const r = (s0, s1, t0, t1) => [w(s0, t0), w(s1, t0), w(s1, t1), w(s0, t1)]; up(r(-4, 24, -8.2, -5.1), 22.1, L.clad, L.pale, 15.9); up(r(-2, 6, -5.2, -3.1), 20.6, L.gravel, L.pale, 15.9); up(r(16, 22.4, -5.2, -3.1), 20.6, L.gravel, L.pale, 15.9);
  { const a = w(6, -5.04), b = w(16, -5.04), p = pane.side(a, b), t = T.side(a, b); p.face(L.pane, 0, 10, 16, 20.1); for (let i = 0; i <= 10; i++) t.box(L.dark, i, 16, .02, .06, 4.1, .08); for (const v of [16.05, 18, 20.05]) t.box(L.dark, 5, v, .02, 10, .06, .08); }
  // the floor before the doors
  const area = r(0, PORCH.s, PORCH.t, PORCH.out), h = (x, z) => FLOOR + (porchY(...toAB(x, z), .5) ?? RAISE); K.slab(L.nostepwarm, area, (x, z) => h(x, z) - .015); X.slab(L.no, area, h);
  forecourt(K, T, X, L, w, y, (x, z) => { const t = toAB(x, z), r = porchY(...t); return r === undefined ? y(x, z) : FLOOR + r; });
}
// Before the doors, after a walk filmed in April 2026: a column under the edge of the roof with a round planter at its foot, both on a rounded platform with a kerb and a curved black rail.
// One passes it on either side over a paving laid like a fan; curved rails keep that from the grass, open where the way south and the way west along the glass begin. Sizes by eye.
function forecourt(K, T, X, L, w, y, h) {
  const s0 = (GATES[0][1] + GATES[1][0]) / 2, t0 = -.35, D = Math.PI / 180, on = (s, t) => w(s0 + s, t0 + t), arc = (a, b, rs, rt) => { const n = Math.max(2, Math.ceil(Math.abs(b - a) / 9)); return Array.from({ length: n + 1 }, (_, i) => { const q = (a + (b - a) * i / n) * D; return on(Math.cos(q) * rs, Math.sin(q) * rt); }); };
  { const [x, z] = on(0, 0), g = h(x, z); K.box(L.beton, x, g - .2, z, .44, EDGE - g + .2, .44, Math.atan2(-.699, .718)); X.box(L.no, x, g - .2, z, .5, 3, .5); }
  { const [x, z] = on(.5, 1.05), g = h(x, z); K.tube(L.beton, x, g - .1, z, .78, .92, .62, 28); K.tube(L.bark, x, g + .5, z, .8, .8, .04, 24); X.tube(L.no, x, g - .1, z, .92, .92, .9, 14); }
  // a rail along a line: posts, two bars, and what stops one
  const rail = (l, kerb) => { const p = l.map(([x, z]) => [x, h(x, z), z]), up = (q, v) => [q[0], q[1] + v, q[2]]; p.forEach((q, i) => { if (i % 2 === 0 || i === p.length - 1) T.bar(L.dark, up(q, -.05), up(q, 1.04), .055); if (!i) return; const o = p[i - 1]; for (const v of [.52, 1.02]) T.bar(L.dark, up(o, v), up(q, v), .05); const d = Math.hypot(q[0] - o[0], q[2] - o[2]), t = -Math.atan2(q[2] - o[2], q[0] - o[0]), m = [(q[0] + o[0]) / 2, (q[1] + o[1]) / 2, (q[2] + o[2]) / 2]; X.box(L.no, m[0], m[1] - .3, m[2], d + .04, 1.45, .1, t); if (kerb) K.box(L.kerb, m[0], m[1] - .25, m[2], d + .1, .25 + kerb, .26, t); }); };
  rail(arc(12, 168, 3.4, 2.75), .13);
  rail([on(9.9, .4), ...arc(4, 30, 7, 7)], .1); rail([arc(4, 30, 7, 7).at(-1), [-920.8, 1358.6], [-921.6, 1361.4], [-922.4, 1364.2]], 0); rail([on(-9.9, .4), ...arc(176, 150, 7, 7)], .1); rail([arc(176, 150, 7, 7).at(-1), [-930.8, 1347.8], [-933, 1347.6], [-935.4, 1347.4], [-938, 1347.1], [-940.6, 1346.8]], 0);
  // the paving beyond the porch, even and warm in tone: from the porch's edge down to the ground at the rim, never under the ground; its joints run from the platform out
  { const N = 20, M = 4, RIM = 7, a = i => i / N * Math.PI, edge = i => Math.min(RIM, (PORCH.out - t0) / Math.max(.01, Math.sin(a(i)))), pt = (i, r, o = 0) => on(Math.cos(a(i)) * r - Math.sin(a(i)) * o, Math.sin(a(i)) * r + Math.cos(a(i)) * o), top = h(...on(0, PORCH.out - t0 - .05));
    const p = (i, k, o = 0, up = 0) => { const r = edge(i) + (RIM - edge(i)) * k / M, [x, z] = pt(i, r), g = y(...pt(i, RIM)) + .02, q = pt(i, r, o); return [q[0], Math.max(top + (g - top) * k / M, y(x, z) + .02) + up, q[1]]; };
    for (let i = 0; i < N; i++) for (let k = 1; k <= M; k++) { const q = [p(i + 1, k - 1), p(i, k - 1), p(i, k), p(i + 1, k)]; K.quad(L.nostepwarm, q); X.quad(L.no, q); }
    for (let i = 1; i < N; i++) { const s = Math.sin(a(i)), r = 3.4 / Math.hypot(Math.cos(a(i)), s / .84), e = edge(i), H = [[r, 0], [(r + e) / 2, 0], [e, 0]], j = (v, o) => { const q = pt(i, v, o), m = pt(i, Math.min(v, e - .02)); return [q[0], h(...m) + .012, q[1]]; }; if (e > r) for (let k = 1; k < 3; k++) K.quad(L.nostepdark, [j(H[k - 1][0], .014), j(H[k - 1][0], -.014), j(H[k][0], -.014), j(H[k][0], .014)]);
      for (let k = 1; k <= M; k++) K.quad(L.nostepdark, [p(i, k - 1, .014, .012), p(i, k - 1, -.014, .012), p(i, k, -.014, .012), p(i, k, .014, .012)]); } }
  { const [x, z] = on(-1.5, -1.2), g = h(x, z), t = Math.atan2(-.699, .718); K.box(L.rail2, x, g, z, .55, .95, .5, t); K.box(L.sky, x, g + .72, z, .45, .16, .52, t); X.box(L.no, x, g, z, .6, 1.1, .55, t); }
}
// the low roof of the southern part, open under its edge where the glass and the recess are
export function parkRoof(K, L, c, near) {
  // where a higher block stands on it the roof is left out: it would run through the rooms in there. What is outside its first edge, then what is inside that one and outside the next, and so on
  const cut = (l, p, q, s) => l.flatMap((a, i) => { const b = l[(i + 1) % l.length], d = ([x, z]) => s * ((q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0])), u = d(a), v = d(b), k = u / (u - v), r = u >= 0 ? [a] : []; if (u * v < 0) r.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); return r; });
  const B = HIGH[4].map(q => at(...q)), way = Math.sign(B.reduce((s, p, i) => { const q = B[(i + 1) % B.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)); let rest = c; B.forEach((p, i) => { const q = B[(i + 1) % B.length], out = cut(rest, p, q, -way); if (out.length > 2) K.slab(L.old, out, TOP); rest = cut(rest, p, q, way); });
  // its edges run on through the training hall: there no wall stands, one would see it from inside. The parts of an edge outside that block, from 0 to 1
  const clear = (p, q) => { let a = 0, b = 1; for (let i = 0; i < B.length; i++) { const u = B[i], v = B[(i + 1) % B.length], d = ([x, z]) => way * ((v[0] - u[0]) * (z - u[1]) - (v[1] - u[1]) * (x - u[0])), s = d(p), t = d(q); if (s < 0 && t < 0) return [[0, 1]]; if (s < 0) a = Math.max(a, s / (s - t)); else if (t < 0) b = Math.min(b, s / (s - t)); } return a >= b ? [[0, 1]] : [[0, a], [b, 1]].filter(e => e[1] - e[0] > 1e-3); };
  const l = [...c]; l.forEach((p, i) => { const q = l[(i + 1) % l.length], k = K.side(p, q), n = near(p, q); if (n) { k.face(L.white, 0, k.L, EDGE, TOP, .12); k.face(L.white, 0, k.L, EDGE, TOP, -.12); } else { const m = toAB(...p)[0] < 1 && toAB(...q)[0] < 1; for (const [u, v] of clear(p, q)) k.face(m ? L.folded : L.fluted, u * k.L, v * k.L, 13.55, TOP); } });
  K.slab(L.soffit, [[-.05, .1], [PORCH.s + .05, .1], [PORCH.s + .05, PORCH.t], [-.05, PORCH.t]].map(q => at(...park(...q))), EDGE);
}
