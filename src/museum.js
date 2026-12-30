import * as THREE from 'three';
import { Kit } from './outer.js';
import { pierced } from './davidson.js';

// The main building of the Rocket Center from outside, hollow where one can walk: the glass wing with the front entrance, the ticket hall, the long low room behind it and the way through to the west side.
// What is inside is src/museumhall.js, fetched when one comes near.
//
// Measure: a runs along the building from west to east, b from its north front southward, both in metres. Roofs and the floor (the scan's light went in at the skylights) from the 2024 lidar,
// rooms from the museum's own map, the front from photographs of September 2025. Guessed: the ticket hall's inner walls, and the plain way to the west door, which stands in until the great hall is built.
export const O = [-965.3, 1252.3], U = [.963, -.27], N = [.27, .963], FLOOR = 9.3, TURN = Math.atan2(N[0], U[0]);
export const at = (a, b) => [O[0] + U[0] * a + N[0] * b, O[1] + U[1] * a + N[1] * b], back = (x, z) => { const p = x - O[0], q = z - O[1]; return [p * U[0] + q * U[1], p * N[0] + q * N[1]]; };
// from a, to a, from b, to b
export const WING = [.3, 26.6, .3, 24.2], LINK = [-9.6, .3, 8.4, 12.6], TICKETS = [-28.4, -9.6, 5, 23.6], MARS = [-14.4, 21.9, 24.6, 34.5], WAY = [-51.4, -10.4, 34.8, 38.4];
export const TO_MARS = { a: 19.6, w: 3.8, h: 2.9 }, TO_WAY = { a: -12.4, w: 3.4, h: 2.8 };
const JOIN = [[TO_MARS.a - TO_MARS.w / 2, TO_MARS.a + TO_MARS.w / 2, 24, 24.8], [TO_WAY.a - TO_WAY.w / 2, TO_WAY.a + TO_WAY.w / 2, 34.3, 35]], ROOMS = [WING, LINK, TICKETS, MARS, WAY, ...JOIN];
export const EAST = { b: 19.4, w: 4.4, h: 2.6 }, NORTH = { a: 13, w: 5, h: 2.7 }, WEST = { b: 36.7, w: 2.6, h: 2.5 };
// steps under the canopy, and a little slope before the other two doors: from, to, height there
const STAIR = { a: 13, w: 6.4, b: -4, y: 7.85 }, RAMP_E = { a: 29.4, y: 9.02 }, RAMP_W = { a: -55, y: 8.62 };
const on = ([a0, a1, b0, b1], a, b, e = 0) => a > a0 - e && a < a1 + e && b > b0 - e && b < b1 + e;
export const inMuseum = (x, z) => { const [a, b] = back(x, z); return a > -52 && a < 27 && b > 0 && b < 39 && (ROOMS.some(r => on(r, a, b)) || Math.abs(b - EAST.b) < EAST.w / 2 && a > 26 || Math.abs(a - NORTH.a) < NORTH.w / 2 && b < .6 || Math.abs(b - WEST.b) < WEST.w / 2 && a < -51); };
export function museumY(x, z) {
  const [a, b] = back(x, z); if (a < -56 || a > 31 || b < -5 || b > 39) return undefined; if (inMuseum(x, z)) return FLOOR; const mix = (y, f) => y + (FLOOR - y) * Math.min(1, Math.max(0, f));
  if (Math.abs(a - STAIR.a) < STAIR.w / 2 && b > STAIR.b && b <= 0) return mix(STAIR.y, (b - STAIR.b) / (-.7 - STAIR.b)); if (Math.abs(b - EAST.b) < EAST.w / 2 + .3 && a >= 26.6 && a < RAMP_E.a) return mix(RAMP_E.y, (RAMP_E.a - a) / (RAMP_E.a - 27)); if (Math.abs(b - WEST.b) < WEST.w / 2 + .3 && a <= -51.4 && a > RAMP_W.a) return mix(RAMP_W.y, (a - RAMP_W.a) / 3.3); return undefined;
}
export const inside = p => inMuseum(p.x, p.z) && (p.y === undefined || p.y > FLOOR - 1.5 && p.y < 14.6);
export function museumGround(P) { for (let j = 0, i = 0; j < P.nz; j++) for (let k = 0; k < P.nx; k++, i++) { const x = P.x0 + k * P.cell, z = P.z0 + j * P.cell; if (x < -1030 || x > -925 || z < 1235 || z > 1320) continue; const [a, b] = back(x, z); if (ROOMS.some(r => on(r, a, b, P.cell))) P.H[i] = Math.min(P.H[i], FLOOR - .12); if (Math.abs(a - STAIR.a) < STAIR.w / 2 + P.cell && b > STAIR.b - .2 && b < 1) P.H[i] = Math.min(P.H[i], 7.8); } }

export function buildMuseum(K, T, X, L, pts, y, say) {
  const pane = new Kit(L), P = pts.slice(0, -1), no = L.no, base = 13.7, W = (i, k = K) => k.side(P[i], P[(i + 1) % P.length]), rect = ([a0, a1, b0, b1]) => [at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)], up = (r, h, m = L.fluted, lid = L.old, y0 = base - .15) => K.prism(m, r.length === 4 && typeof r[0] === 'number' ? rect(r) : r, y0, h, lid);
  // the outline up to the lowest roof; glass in the north-east
  const glass = new Set([126, 127, 128, 129, 130, 131, 132, 133, 134]), sill = 10.15, head = 15.05;
  P.forEach((p, i) => { const F = W(i), H = X.side(P[i], P[(i + 1) % P.length]); if (!glass.has(i)) { if (i === 149) { const s = WEST.b - 34.6, d = [s - WEST.w / 2, s + WEST.w / 2, FLOOR - .3, FLOOR + WEST.h]; pierced(F, L.fluted, 0, F.L, 6, base, [d]); for (const e of [d[0], d[1], s]) F.box(L.steel, e, FLOOR, -.1, .1, e === s ? .05 : WEST.h, .14); F.box(L.steel, s, FLOOR + WEST.h - .06, -.06, WEST.w, .1, .2); F.box(L.panel, s, FLOOR + WEST.h + .5, .9, WEST.w + 1.2, .16, 1.8); } else F.face(L.fluted, 0, F.L, 6, base); return; }
    const G = pane.side(P[i], P[(i + 1) % P.length]), F2 = T.side(P[i], P[(i + 1) % P.length]), door = i === 126 ? [25.5 - EAST.b, EAST] : i === 129 ? [18.1 - NORTH.a, NORTH] : null, d = door && [door[0] - door[1].w / 2, door[0] + door[1].w / 2, FLOOR - .3, FLOOR + door[1].h];
    pierced(F, L.beton, 0, F.L, 6, sill, d ? [[d[0], d[1], d[2], sill]] : []); F.box(L.stone, F.L / 2, sill - .06, .02, F.L, .1, .2); if (d) for (const e of [d[0], d[1]]) F.box(L.stone, e, FLOOR, 0, .16, sill - FLOOR, .24); pierced(G, L.green, 0, F.L, sill, head, d ? [[d[0], d[1], sill, d[3]]] : [], -.05); pierced(H, no, 0, F.L, 6, head, d ? [d] : []);
    const n = Math.max(1, Math.round(F.L / 1.75)); for (let k = 0; k <= n; k++) { const s = F.L * k / n; F2.box(L.steel, s, d && s > d[0] && s < d[1] ? d[3] : sill, .02, .07, head - (d && s > d[0] && s < d[1] ? d[3] : sill), .12); } for (let k = 1; k < 5; k++) { const v = sill + (head - sill) * k / 5; if (d && v < d[3]) { F2.box(L.steel, d[0] / 2, v, .02, d[0], .06, .1); F2.box(L.steel, (d[1] + F.L) / 2, v, .02, F.L - d[1], .06, .1); } else F2.box(L.steel, F.L / 2, v, .02, F.L, .06, .1); }
    F.box(L.metal, F.L / 2, head - .02, .06, F.L + .2, .42, .4); if (d) { for (const e of [0, .25, .5, .75, 1]) F2.box(L.steel, d[0] + (d[1] - d[0]) * e, FLOOR, .02, e % 1 ? .06 : .12, e % 1 ? .02 : door[1].h, .14); F.box(L.steel, (d[0] + d[1]) / 2, d[3] - .05, .02, d[1] - d[0], .14, .16); } });
  K.slab(L.old, P, base);
  // what rises above it
  up([.1, 26.8, .1, 24.4], 15.4, L.metal, L.pale); up([-34.9, -9.3, 1, 25], 15.35); up([-37, -34.9, 7.6, 18.3], 15.35); up([-9.4, .1, 7.3, 17.6], 15.35, L.metal, L.pale); up([-30.4, -15.4, 25, 36], 19.3); up([-51.6, 8.4, 34.7, 77], 17.5); up([-53.5, -44, 48.3, 65.6], 19.25); up([0, 11, 47.5, 66.1], 19.25); up([-44.4, -.4, 37.8, 77], 21.9); up([-31, -15.4, 76, 90.6], 19.25); up([21.3, 31.6, 35.5, 54.7], 25.4, L.panel, L.pale); up([[-926.6, 1334], [-878.6, 1284.6], [-859, 1303.4], [-907, 1354]], 21.9, L.beton, L.pale); up([[-877, 1339], [-864, 1326.6], [-852, 1339.6], [-866, 1351.4]], 19, L.beton);
  { const l = P.map(p => [p, back(...p)[1] - 78]), c = []; l.forEach(([p, f], i) => { const [q, g] = l[(i + 1) % l.length]; if (f >= 0) c.push(p); if (f * g < 0) { const k = f / (f - g); c.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } }); up(c, 16); }
  // the block that carries the name leans back a little, as do its neighbours
  const lean = (a0, a1, b, d, h, m) => { const q = (a, v, o) => { const [x, z] = at(a, b - o); return [x, v, z]; }, e = d * .6; K.quad(m, [q(a1 + e, 6.6, d), q(a0 - e, 6.6, d), q(a0, h, .1), q(a1, h, .1)], [[0, 6.6], [a1 - a0, 6.6], [a1 - a0, h], [0, h]]); for (const [a, s] of [[a0, -1], [a1, 1]]) K.quad(m, s < 0 ? [q(a - e, 6.6, d), q(a, 6.6, -2), q(a, h, -2), q(a, h, .1)] : [q(a, 6.6, -2), q(a + e, 6.6, d), q(a, h, .1), q(a, h, -2)], [[0, 6.6], [d + 2, 6.6], [2, h], [0, h]]); K.quad(L.old, [q(a1, h, .1), q(a0, h, .1), q(a0, h, -2.4), q(a1, h, -2.4)]); }; lean(-28.6, -15.4, -1.4, 1, 15.5, L.sand); lean(-15, -9.4, .8, .7, 14.5, L.fluted); lean(-34.8, -29.2, 1, .7, 14.6, L.fluted);
  { const n = [-N[0], -N[1]], p = (a, b, v) => { const [x, z] = at(a, b); return [x, v, z]; }; say('U.S. Space &', 8.4, 1.6, p(-21.6, -1.98, 12.9), n, '#1d1f22'); say('Rocket Center', 9, 1.6, p(-21.6, -2.12, 11.3), n, '#1d1f22'); say('Planetarium', 6.4, 1.1, p(26.5, 35.36, 24.4), n, '#e8eaea'); say('Main Entrance', 4.2, .62, p(27.16, EAST.b, 12.55), U, '#e8eaea'); say('To the Saturn V hall', 3.6, .4, p(-51.95, WEST.b, 12.1), [-U[0], -U[1]], '#e8eaea'); }
  // the canopy over the steps on white columns, on dark trusses
  { const q = (a, b, v) => { const [x, z] = at(a, b); return [x, v, z]; }; K.prism(L.metal, rect([8.6, 17.2, -9.2, -.1]), 13.55, 14.1, L.pale); for (const a of [10.2, 15.8]) { const [x, z] = at(a, -7.4); K.tube(L.white, x, y(x, z) - .4, z, .5, .5, 12.5 - y(x, z) + .4, 20); T.box(L.dark, x, 12.5, z, .5, 1.05, .5); }
    for (const [a0, b0, a1, b1] of [[9, -8.8, 16.8, -8.8], [9, -.6, 9, -8.8], [16.8, -.6, 16.8, -8.8], [9, -5, 16.8, -5]]) { T.bar(L.dark, q(a0, b0, 12.55), q(a1, b1, 12.55), .1); for (let i = 0; i < 6; i++) { const f = i / 6, g = (i + 1) / 6, m = k => [a0 + (a1 - a0) * k, b0 + (b1 - b0) * k]; T.bar(L.dark, q(...m(f), 12.55), q(...m((f + g) / 2), 13.5), .08); T.bar(L.dark, q(...m((f + g) / 2), 13.5), q(...m(g), 12.55), .08); } }
    const n = 9, d = (-.7 - STAIR.b) / n; for (let i = 0; i < n; i++) { const [x, z] = at(STAIR.a, STAIR.b + i * d + (-STAIR.b - i * d) / 2); K.box(L.nostep, x, 7, z, STAIR.w, STAIR.y - 7 + (FLOOR - STAIR.y) * (i + 1) / n - .012, -STAIR.b - i * d, TURN); } for (const e of [-1, -.34, .34, 1]) { const a = STAIR.a + e * (STAIR.w / 2 - .06); for (const v of [.95, .5]) { T.bar(L.steel, q(a, STAIR.b, STAIR.y + v), q(a, -.8, FLOOR + v), .045); } for (const f of [0, .5, 1]) T.bar(L.steel, q(a, STAIR.b + f * 3.2, STAIR.y + f * (FLOOR - STAIR.y)), q(a, STAIR.b + f * 3.2, STAIR.y + f * (FLOOR - STAIR.y) + .95), .045); }
    X.slab(no, rect([STAIR.a - STAIR.w / 2, STAIR.a + STAIR.w / 2, STAIR.b - .1, .3]), (x, z) => STAIR.y + (FLOOR - STAIR.y) * Math.min(1, Math.max(0, (back(x, z)[1] - STAIR.b) / 3.3))); for (const e of [-1, 1]) X.side(...(l => e < 0 ? l : l.reverse())([at(STAIR.a + e * STAIR.w / 2, STAIR.b), at(STAIR.a + e * STAIR.w / 2, 0)])).face(no, 0, 4, 7, 10.4); }
  // before the other two doors
  for (const [r, f] of [[[26.6, RAMP_E.a, EAST.b - EAST.w / 2 - .6, EAST.b + EAST.w / 2 + .6], a => FLOOR + (RAMP_E.y - FLOOR) * Math.max(0, a - 27) / 2.4], [[RAMP_W.a, -51.3, WEST.b - WEST.w / 2 - .6, WEST.b + WEST.w / 2 + .6], a => FLOOR + (RAMP_W.y - FLOOR) * Math.max(0, -51.7 - a) / 3.3]]) { K.slab(L.nostep, rect(r), (x, z) => f(back(x, z)[0]) - .015); X.slab(no, rect(r), (x, z) => f(back(x, z)[0])); }
  T.box(L.metal, ...(([x, z]) => [x, 12.05, z])(at(28.4, EAST.b)), 3, .18, EAST.w + 2, TURN); for (const e of [-1, 1]) { const [x, z] = at(29.6, EAST.b + e * (EAST.w / 2 + .7)); K.tube(L.white, x, y(x, z) - .3, z, .11, .11, 12.1 - y(x, z) + .3, 10); }
  for (const r of ROOMS) X.slab(no, rect(r), FLOOR);
  X.slab(no, rect([26, 27.2, EAST.b - 2.2, EAST.b + 2.2]), FLOOR); X.slab(no, rect([NORTH.a - 2.5, NORTH.a + 2.5, -.4, .6]), FLOOR); X.slab(no, rect([-51.9, -51, WEST.b - 1.3, WEST.b + 1.3]), FLOOR);
  return pane;
}
