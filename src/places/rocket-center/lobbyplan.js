// The lobby of the Davidson Center, on two floors: where its walls, floors and stairs are.
//
// Measured in the 2024 lidar: the plaza (5.05) and the terrace (9.2), the edge of the terrace, the round upper room with its skylight, the canopies, the walls of the upper floor.
// Known in kind and order, their places guessed within some metres: the window wall under the terrace, the blue wall across from it, the round opening with the curved stairs, the spacesuit.
export const LOW = 5.1, FLOOR = 9.3, C = [-1113.6, 1379.4], RD = 9.4, RI = 4.4, RS = 6.4, A0 = 2, A1 = 98, WA = -132, WB = 10;
const D = Math.PI / 180;
export const polar = (a, r) => [C[0] + r * Math.cos(a * D), C[1] + r * Math.sin(a * D)], arc = (a, b, r, step = 8) => { const n = Math.max(1, Math.round(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => polar(a + (b - a) * i / n, r)); };
export const within = (l, x, z) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [a, b] = l[i], [p, q] = l[j]; if (b > z !== q > z && x < (p - a) * (z - b) / (q - b) + a) c = !c; } return c; };
// the edge of the terrace, west to east, and the windows of the lower floor half a metre behind it
export const BOW = [[-1139.5, 1347], [-1136, 1350], [-1132.5, 1353.6], [-1128.6, 1357.4], [-1125, 1360.8], [-1121, 1363.4], [-1116.5, 1365.6], [-1111, 1367.4], [-1105, 1368.8], [-1099, 1369.6], [-1093, 1369.6], [-1088, 1368.4], [-1084.9, 1367.2]];
export const WIN = BOW.slice(4).map(([x, z], i, l) => [x, z + (i === l.length - 1 ? 0 : .55)]), YARD = { i: 4, w: 3.4, h: 2.5 }, EASTDOOR = { a: [-1084.9, 1367.2], b: [-1082.6, 1371.6], w: 3.4, h: 2.7 };
export const E1 = [-1101, 1379.8], E2 = [-1088, 1375.2], E3 = [-1084.6, 1384.4], E4 = [-1112.6, 1399], P0 = [-1126.6, 1370.2], P1 = polar(WA, RD), HALLEDGE = [-1136.2, 1351.9], HALLEND = [-1123.2, 1376.7], Q1 = [-1118.4, 1386.9];
// inside, on the lower floor: the blue wall from the red door to the stairs, the dark wall of the theater under the gallery, the wall of the long hall
export const BLUE = [EASTDOOR.b, [-1088, 1374.9], [-1092, 1376.5], [-1097, 1377.6], [-1102, 1379.4], polar(6, 9.2), polar(WB, 6.5)], THEATER = arc(A1, 170, 6.5), WESTWALL = [[-1121.7, 1379.2], [-1123, 1376.9], [-1128.7, 1365.6], WIN[0]];
export const LF = [...WIN, ...BLUE, ...arc(WB, A1, 6.5).slice(1), ...THEATER.slice(1), ...WESTWALL.slice(0, 3)];
export const UF = [...arc(A1, 360 + WA, RI), polar(WA, 9.2), P1, P0, HALLEND, Q1, polar(A1, 8.4)];
export const CEIL = [...WIN, ...BLUE.slice(0, 6), ...arc(6, WA, 9.2).slice(1), ...arc(360 + WA, A1, RI), ...THEATER, ...WESTWALL.slice(0, 3)];
export const TER = [[-1141.6, 1354.7], [-1143.8, 1350.5], ...BOW, EASTDOOR.b, E2, [-1091, 1374.8], [-1096, 1377], E1, ...arc(WB, WA, RD), P0, HALLEDGE];
export const ROOF = [P0, ...arc(WA, WB, RD), E1, [-1096, 1377], [-1091, 1374.8], E2, E3, E4, [-1111, 1402.6], HALLEND], TOP = [P0, ...arc(WA, WB, 9.3), ...arc(WB, A1, 6.5), polar(A1, 8.4), Q1, HALLEND];
export const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], along = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l]; };
const yard = mid(WIN[YARD.i], WIN[YARD.i + 1]), nrm = (() => { const [a, b] = [WIN[YARD.i], WIN[YARD.i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; })();
export const YARDDOOR = { at: yard, in: [yard[0] - nrm[0] * 2.2, yard[1] - nrm[1] * 2.2], out: [yard[0] + nrm[0] * 2.6, yard[1] + nrm[1] * 2.6] }, EAST_ = { in: [-1086, 1370.6], out: [-1080.2, 1367.6] };
// the suit one puts one's face into, on its plate; it looks west, with the way out to the rocket at its right hand
export const SUIT = { at: [-1098.2, 1373.4], to: [-1, .12] };
export const stairY = (x, z) => { const a = Math.atan2(z - C[1], x - C[0]) / D, r = Math.hypot(x - C[0], z - C[1]); return r > RI - .15 && r < RS + .15 && a > A0 - 3 && a < A1 + 2 ? LOW + (FLOOR - LOW) * Math.min(1, Math.max(0, (a - A0) / (A1 - A0))) : undefined; };
// The floor at a place. Two lie over each other: with a height given it is the one belonging to that height, without one the lower.
export function lobbyY(x, z, y) {
  if (x < -1144 || x > -1081 || z < 1346 || z > 1392) return undefined; const s = stairY(x, z); if (s !== undefined) return s;
  if (y > 7.8) { if (within(UF, x, z)) return FLOOR; if (within(TER, x, z)) return FLOOR - .04; } if (within(LF, x, z)) return LOW; if (y !== undefined) return undefined; return within(UF, x, z) ? FLOOR : within(TER, x, z) ? FLOOR - .04 : undefined;
}
export const inLower = (x, z, y = 6) => y > LOW - 1 && y < 7.8 && within(LF, x, z), inUpper = (x, z, y = 10) => y > 7.8 && y < 14.6 && within(TOP, x, z), onTerrace = (x, z) => within(TER, x, z);
// from the long hall down to the lower floor, for whoever is led
export const DOWN = [[-1124.2, 1372.3], polar(212, 6.6), polar(180, 5.6), polar(145, 5.5), polar(112, 5.4), polar(96, 5.4), polar(74, 5.4), polar(50, 5.4), polar(26, 5.4), polar(3, 5.4), polar(-16, 6)];
// The ground under all this: below the lower floor under house and terrace, and as flat outside as the plaza is, where the coarse heights run up to the terrace like a hill.
const PLAZA = [[-1131, 1351.5], [-1124, 1345], [-1112, 1340], [-1074, 1340], [-1074, 1372], [-1084, 1374], [-1086, 1366], [-1100, 1372], [-1127, 1362]];
const ALL = (l => [Math.min(...l.map(p => p[0])), Math.max(...l.map(p => p[0])), Math.min(...l.map(p => p[1])), Math.max(...l.map(p => p[1]))])([...TER, ...ROOF, ...LF, ...PLAZA]);
export function lobbyGround(x, z, h, cell) {
  if (x < ALL[0] - cell || x > ALL[1] + cell || z < ALL[2] - cell || z > ALL[3] + cell) return h;      // most of the map is nowhere near
  const near = l => [[0, 0], [cell, 0], [-cell, 0], [0, cell], [0, -cell], [cell, cell], [-cell, -cell], [cell, -cell], [-cell, cell]].some(([a, b]) => within(l, x + a, z + b)); if (within(TER, x, z) && x > -1138 || within(ROOF, x, z) || near(LF)) return Math.min(h, LOW - .08); return within(PLAZA, x, z) ? Math.min(h, 5.05) : h;
}
// no grass below the lower floor and the long hall, and pavement from the door to the red plaza
export const LOBBY_PAVED = [LF, [[-1264.5, 1419.3], [-1136.3, 1352.3], [-1123.5, 1376.6], [-1251.8, 1443.7]], [[-1104.2, 1370.2], [-1099.6, 1370.6], [-1098.4, 1360.4], [-1103.6, 1359.8]]];
