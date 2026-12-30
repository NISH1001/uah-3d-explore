import * as THREE from 'three';
import { at, back as toAB } from './museum.js';
import { pierced } from './davidson.js';
import { park, porchY, GATES, PORCH, RAISE, HIGH } from './museumrooms.js';

// The main building's front to the Rocket Park, after a photograph of September 2025 (Wikimedia Commons, Main Building 2025n); widths and heights from the mapped outline and the 2024 lidar:
// a glass wall with two pairs of doors set back under a flat roof with a white edge, a blue truss under it, a wing of glass on the left, a ribbed one on the right,
// and above them a ribbed box with a band of glass between two blocks. How far the glass stands back is a guess.
const TOP = 16, EDGE = 15.58;
export function parkFront(K, T, X, pane, L, up, say, FLOOR) {
  const w = (s, t) => at(...park(s, t)), back = PORCH.t + .22, F = K.side(w(0, back), w(PORCH.s, back)), f = T.side(w(0, back), w(PORCH.s, back)), G = pane.side(w(0, back), w(PORCH.s, back)), H = X.side(w(0, back), w(PORCH.s, back)), y0 = FLOOR + RAISE, head = y0 + 2.2, g0 = 3.9, g1 = 16.5, cut = GATES.map(([a, b]) => [a, b, y0 - .5, head]);
  // the wall at the back: rough concrete with a blue steel door on either side, glass between
  for (const [a, b, d] of [[0, g0, 2.9], [g1, PORCH.s, 17.6]]) { F.face(L.gravel, a, b, 9, TOP); F.box(L.sky, d, y0 + .03, .02, .95, 2.1, .08); F.box(L.steel, d + .36, y0 + 1, .08, .04, .16, .05); }
  pierced(G, L.look, g0, g1, 9.4, EDGE, cut); pierced(H, L.no, 0, PORCH.s, 8.6, TOP, cut);
  const S = [g0, 5.1, 6.3, ...[0, 1].flatMap(i => { const [a, b] = GATES[i]; return [a, (a + b) / 2, b, i ? 15.05 : 10.55]; }), g1];
  const door = s => GATES.some(([a, b]) => s > a + .01 && s < b - .01); for (const s of S) f.box(L.dark, s, door(s) ? head : y0, .02, .07, EDGE - (door(s) ? head : y0), .12); for (const v of [y0, head, head + .95, head + 2.1, head + 3.2]) for (let i = 1; i < S.length; i++) if (v > y0 || !door((S[i] + S[i - 1]) / 2)) f.box(L.dark, (S[i] + S[i - 1]) / 2, v, .02, S[i] - S[i - 1], .07, .1);
  // the leaves stand open; over each pair a board
  for (const [a, b] of GATES) { for (const [s, e] of [[a, 1], [b, -1]]) { const p = (o, v) => f.at(s + e * o * .12, v, .08 + o), q = .86; for (const [m, n] of [[p(0, y0 + .04), p(0, head - .05)], [p(q, y0 + .04), p(q, head - .05)], [p(0, y0 + .08), p(q, y0 + .08)], [p(0, head - .08), p(q, head - .08)], [p(q - .08, y0 + .9), p(q - .08, y0 + 1.3)]]) T.bar(L.leaf, m, n, .06); } const c = (a + b) / 2; F.box(L.navy, c, head + .06, .1, 1.75, .86, .06); const n = [F.dir[1] * -1, F.dir[0]]; say('Entrance', 1.5, .3, f.at(c, head + .5, .16), n, '#f4f3ee'); }
  F.box(L.beton, (GATES[0][1] + GATES[1][0]) / 2, 9, .3, .42, EDGE - 9, .42); { const [x, z] = w((GATES[0][1] + GATES[1][0]) / 2, -1.5); K.tube(L.stone, x, y0 - .1, z, .75, .85, .75, 20); K.tube(L.olive, x, y0 + .6, z, .7, .45, .3, 12); }
  // the sides of the recess, and the wings: glass left on both its faces, ribs right
  K.side(w(0, 0), w(0, back)).face(L.gravel, 0, -back, 9, TOP); K.side(w(PORCH.s, back), w(PORCH.s, 0)).face(L.fluted, 0, -back, 9, TOP);
  const wing = (a, b, n) => { const k = K.side(a, b), p = pane.side(a, b), t = T.side(a, b), W = k.L, R = [9.95, 11.15, 12.4, 13.65, 14.5]; k.face(L.beton, 0, W, 6, 9.95); p.face(L.pane, 0, W, 9.95, EDGE, -.04); X.side(a, b).face(L.no, 0, W, 6, TOP); for (let i = 0; i <= n; i++) t.box(L.dark, W * i / n, 9.95, 0, .07, EDGE - 9.95, .12); for (const v of R) t.box(L.dark, W / 2, v, 0, W, .06, .1); };
  wing(at(...PORCH.wing[0]), at(...PORCH.wing[1]), 8); wing(at(...PORCH.wing[1]), at(...PORCH.wing[2]), 3);
  for (const [a, b] of [PORCH.wing[1], PORCH.right[1]]) { const [x, z] = at(a, b); K.box(L.beton, x, 9, z, .5, EDGE - 9, .5, F.turn); }
  // the truss: all along under the edge
  const truss = (a, b, o = .1) => { const s = K.side(a, b), n = Math.max(2, Math.round(s.L / 1.5)), p = (i, v) => s.at(s.L * i / n, v, o); for (const v of [14.42, 15.5]) T.bar(L.sky, p(0, v), p(n, v), .1); for (let i = 0; i < n; i++) { T.bar(L.sky, p(i, 14.42), p(i + .5, 15.5), .055); T.bar(L.sky, p(i + .5, 15.5), p(i + 1, 14.42), .055); } };
  truss(w(0, 0), w(PORCH.s, 0), -.1); for (const l of [PORCH.wing, PORCH.right]) for (let i = 1; i < l.length; i++) truss(at(...l[i - 1]), at(...l[i]));
  // above
  const r = (s0, s1, t0, t1) => [w(s0, t0), w(s1, t0), w(s1, t1), w(s0, t1)]; up(r(-4, 24, -8.2, -5.1), 22.1, L.clad, L.pale, 15.9); up(r(-2, 6, -5.2, -3.1), 20.6, L.gravel, L.pale, 15.9); up(r(16, 22.4, -5.2, -3.1), 20.6, L.gravel, L.pale, 15.9);
  { const a = w(6, -5.04), b = w(16, -5.04), p = pane.side(a, b), t = T.side(a, b); p.face(L.pane, 0, 10, 16, 20.1); for (let i = 0; i <= 10; i++) t.box(L.dark, i, 16, .02, .06, 4.1, .08); for (const v of [16.05, 18, 20.05]) t.box(L.dark, 5, v, .02, 10, .06, .08); }
  // black railings along the edge of the floor, open where the two paths arrive
  for (const [s0, s1] of [[.4, 4], [17, 20.6]]) { const n = 3, p = (i, v) => { const s = s0 + (s1 - s0) * i / n, [x, z] = w(s, PORCH.out - .15); return new THREE.Vector3(x, FLOOR + porchY(...park(s, PORCH.out - .15)) + v, z); }; for (let i = 0; i <= n; i++) K.bar(L.dark, p(i, -.1), p(i, 1.02), .05); for (const v of [.52, 1.02]) K.bar(L.dark, p(0, v), p(n, v), .05); }
  // the floor before the doors
  const area = r(0, PORCH.s, PORCH.t, PORCH.out), h = (x, z) => FLOOR + (porchY(...toAB(x, z), .5) ?? RAISE); K.slab(L.nostep, area, (x, z) => h(x, z) - .015); X.slab(L.no, area, h);
}
// the low roof of the southern part, open under its edge where the glass and the recess are
export function parkRoof(K, L, c, near) {
  // where a higher block stands on it the roof is left out: it would run through the rooms in there. What is outside its first edge, then what is inside that one and outside the next, and so on
  const cut = (l, p, q, s) => l.flatMap((a, i) => { const b = l[(i + 1) % l.length], d = ([x, z]) => s * ((q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0])), u = d(a), v = d(b), k = u / (u - v), r = u >= 0 ? [a] : []; if (u * v < 0) r.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); return r; });
  const B = HIGH[4].map(q => at(...q)), way = Math.sign(B.reduce((s, p, i) => { const q = B[(i + 1) % B.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)); let rest = c; B.forEach((p, i) => { const q = B[(i + 1) % B.length], out = cut(rest, p, q, -way); if (out.length > 2) K.slab(L.old, out, TOP); rest = cut(rest, p, q, way); });
  const l = [...c]; l.forEach((p, i) => { const q = l[(i + 1) % l.length], k = K.side(p, q), n = near(p, q); if (n) { k.face(L.white, 0, k.L, EDGE, TOP, .12); k.face(L.white, 0, k.L, EDGE, TOP, -.12); } else k.face(L.fluted, 0, k.L, 13.55, TOP); });
  K.slab(L.soffit, [[-.05, .1], [PORCH.s + .05, .1], [PORCH.s + .05, PORCH.t], [-.05, PORCH.t]].map(q => at(...park(...q))), EDGE);
}
