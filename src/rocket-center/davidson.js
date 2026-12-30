import * as THREE from 'three';
import { Kit } from '../outer.js';

// The Davidson Center, the long hall the real Saturn V lies in: its walls, glass and ways in. What is inside is src/rocket-center/saturnhall.js, fetched when one comes near.
//
// Measured in the 2024 lidar, whose light went in at the glass and met the floor: s runs along the hall from its west corner, t across it from north to south, both in metres.
// Bays, piers and doors of the north front from public photographs, within about a metre and a half. Guessed: the stairs from the plaza up to the hall, and the walls of that lobby.
export const A = [-1265.6, 1417.6], U = [.88626, -.46319], N = [.46319, .88626], LEN = 145.1, T0 = 1.7, T1 = 29.7, FLOOR = 9.3, LOW = 5.2, HIGH = 28.4, TURN = Math.atan2(N[0], U[0]);
export const at = (s, t) => [A[0] + U[0] * s + N[0] * t, A[1] + U[1] * s + N[1] * t], back = (x, z) => { const a = x - A[0], b = z - A[1]; return [a * U[0] + b * U[1], a * N[0] + b * N[1]]; };
export const BAYS = [[5, 33], [38, 66], [71, 99], [104, 132]].map(([a, b]) => [LEN - b, LEN - a]).reverse(), GLASS = [12.2, 24.4], EAST = [7.3, 25.1];
// ways in: place on their wall, width, height. The two in the east wall lead to the terrace and to the lobby.
export const PORTAL = { t: 12.6, w: 3.6, h: 2.7 }, PASS = { t: 25.4, w: 4, h: 3 }, NORTH = { s: LEN - 63, w: 3, h: 2.6 };
export const LOBBY = [[-1126.3, 1370.6], [-1112, 1372.6], [-1098, 1372], [-1085, 1367.5], [-1082, 1373.4], [-1081.4, 1383.6], [-1109, 1398.4], [-1123.3, 1376.6]], STAIR = [-1094.5, -1106], DOOR = { a: [-1085, 1367.5], b: [-1082, 1373.4], w: 3.4, h: 2.7 };
const within = (l, x, z) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [a, b] = l[i], [p, q] = l[j]; if (b > z !== q > z && x < (p - a) * (z - b) / (q - b) + a) c = !c; } return c; };
const climb = x => LOW + (FLOOR - LOW) * Math.min(1, Math.max(0, (STAIR[0] - x) / (STAIR[0] - STAIR[1])));
export const inHall = (x, z) => { const [s, t] = back(x, z); return s > 0 && s < LEN && t > T0 && t < T1; }, inLobby = (x, z) => within(LOBBY, x, z);
export const davidsonY = (x, z) => inHall(x, z) ? FLOOR : inLobby(x, z) ? climb(x) : undefined, inDavidson = p => { const y = davidsonY(p.x, p.z); return y !== undefined && (p.y === undefined || p.y > y - 1.5 && p.y < 28); };
// The ground under the floors: just below them, and falling with the stairs.
export function davidsonGround(P) { for (let j = 0, i = 0; j < P.nz; j++) for (let k = 0; k < P.nx; k++, i++) { const x = P.x0 + k * P.cell, z = P.z0 + j * P.cell; if (x < -1270 || x > -1075 || z < 1340 || z > 1450) continue; const y = davidsonY(x, z); if (y !== undefined) P.H[i] = y - (inLobby(x, z) ? .3 : .12); else for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]]) if (inLobby(x + a, z + b)) P.H[i] = Math.min(P.H[i], climb(x + a) - .3); } }

// a wall with holes in it: `cut` is a list of [from, to, bottom, top]
export function pierced(F, m, s0, s1, y0, y1, cut, o = 0) { const S = [...new Set([s0, s1, ...cut.flatMap(c => [c[0], c[1]])])].sort((a, b) => a - b), Y = [...new Set([y0, y1, ...cut.flatMap(c => [c[2], c[3]])])].sort((a, b) => a - b); for (let i = 1; i < S.length; i++) for (let j = 1; j < Y.length; j++) { const s = (S[i] + S[i - 1]) / 2, y = (Y[j] + Y[j - 1]) / 2; if (S[i - 1] < s0 || S[i] > s1 || Y[j - 1] < y0 || Y[j] > y1 || cut.some(c => s > c[0] && s < c[1] && y > c[2] && y < c[3])) continue; F.face(m, S[i - 1], S[i], Y[j - 1], Y[j], o); } }

export function buildDavidson(K, T, X, L, y, say) {
  const no = L.no, top = 29.1, low = 28.5, north = K.side(at(LEN, T0), at(0, T0)), east = K.side(at(LEN, T1), at(LEN, T0)), west = K.side(at(0, T0), at(0, T1)), south = K.side(at(0, T1), at(LEN, T1)), red = L.portal, pane = new Kit(L), P = pane.side(at(LEN, T0), at(0, T0)), Q = pane.side(at(LEN, T1), at(LEN, T0));
  const bays = BAYS.map(([a, b]) => [LEN - b, LEN - a]).reverse(), nd = [LEN - NORTH.s - NORTH.w / 2, LEN - NORTH.s + NORTH.w / 2], door = [T1 - PORTAL.t - PORTAL.w / 2, T1 - PORTAL.t + PORTAL.w / 2], pass = [T1 - PASS.t - PASS.w / 2, T1 - PASS.t + PASS.w / 2], e0 = T1 - EAST[1], e1 = T1 - EAST[0];
  // north: white ribbed metal, four fields of glass over a dark strip with doors framed in red
  pierced(north, L.clad, 0, LEN, 6, top, bays.map(([a, b]) => [a, b, 6, GLASS[1]]));
  for (const [i, [a, b]] of bays.entries()) {
    const reds = [[a + .2, a + 3.4], [b - 4.6, b - .2]].filter(r => i < 3), own = i === 1; pierced(north, L.panel, a, b, 6, GLASS[0], [...reds.map(r => [r[0], r[1], FLOOR, GLASS[0]])], -.3);
    P.face(L.pane, a, b, GLASS[0], GLASS[1], -.3); for (let k = 0; k <= 9; k++) T.side(at(LEN, T0), at(0, T0)).box(L.steel, a + (b - a) * k / 9, GLASS[0], -.24, .09, GLASS[1] - GLASS[0], .12); for (let k = 0; k <= 8; k++) T.side(at(LEN, T0), at(0, T0)).box(L.steel, (a + b) / 2, GLASS[0] + (GLASS[1] - GLASS[0]) * k / 8 - .04, -.24, b - a, .08, .1);
    for (const s of [a, b]) north.box(L.clad, s, 6, -.15, .1, GLASS[1] - 6, .34); north.box(L.clad, (a + b) / 2, GLASS[1] - .02, -.15, b - a, .06, .34);
    for (const [p, q] of reds) { const gap = own && nd[0] > p - .3 && nd[1] < q + .5 ? nd : null; for (const s of [p, q, ...(gap || [(p + q) / 2])]) north.box(red, s, FLOOR, -.26, .13, 2.9, .16); for (const v of [NORTH.h, 2.85]) north.box(red, (p + q) / 2, FLOOR + v - .06, -.26, q - p, .12, .16); if (gap) { P.face(L.pane, p, gap[0], FLOOR, FLOOR + 2.9, -.3); P.face(L.pane, gap[1], q, FLOOR, FLOOR + 2.9, -.3); P.face(L.pane, gap[0], gap[1], FLOOR + NORTH.h, FLOOR + 2.9, -.3); } else P.face(L.pane, p, q, FLOOR, FLOOR + 2.9, -.3); }
  }
  pierced(X.side(at(LEN, T0), at(0, T0)), no, 0, LEN, 5, 20, [[...nd, FLOOR - .2, FLOOR + NORTH.h]], -.3);
  // east: one large dark window with a red way in below it
  pierced(east, L.clad, 0, T1 - T0, 6, top - .3, [[e0, e1, FLOOR, GLASS[1]], [...pass, FLOOR, FLOOR + PASS.h]]); { const F = T.side(at(LEN, T1), at(LEN, T0)); pierced(Q, L.pane, e0, e1, FLOOR, GLASS[1], [[...door, FLOOR, FLOOR + PORTAL.h]], -.2); for (let k = 0; k <= 7; k++) for (const [m, a, b] of [[red, FLOOR, 12.4], [L.steel, 12.4, GLASS[1]]]) { const s = e0 + (e1 - e0) * k / 7; if (m === red && s > door[0] - .3 && s < door[1] + .3) continue; F.box(m, s, a, -.14, .1, b - a, .13); } for (let k = 0; k <= 8; k++) F.box(k ? L.steel : red, (e0 + e1) / 2, 12.36 + (GLASS[1] - 12.36) * k / 8, -.14, e1 - e0, .08, .12); }
  { const [a, b] = door, m = (a + b) / 2; for (const s of [a - .45, b + .45]) east.box(red, s, FLOOR - .3, .55, .8, 3.7, 1.4); east.box(red, m, FLOOR + PORTAL.h + .02, .55, b - a + 1.7, .9, 1.4); } pierced(X.side(at(LEN, T1), at(LEN, T0)), no, 0, T1 - T0, 5, 20, [[...door, FLOOR - .2, FLOOR + PORTAL.h], [...pass, FLOOR - .2, FLOOR + PASS.h]], -.2);
  west.face(L.clad, 0, T1 - T0, 6, top); south.face(L.clad, 0, LEN, 6, low); X.side(at(0, T0), at(0, T1)).face(no, 0, T1 - T0, 5, 20); X.side(at(0, T1), at(LEN, T1)).face(no, 0, LEN, 5, 20);
  const c = [[0, T0], [LEN, T0], [LEN, T1], [0, T1]], lid = c.map(([s, t]) => { const [x, z] = at(s, t); return [x, t === T0 ? top : low, z]; }); K.quad(L.ribs, lid, [[0, 0], [LEN, 0], [LEN, 28], [0, 28]]); for (const t of [12.6, 14.8]) K.quad(L.pale, [[2, t], [LEN - 2, t], [LEN - 2, t + .7], [2, t + .7]].map(([s, v]) => { const [x, z] = at(s, v); return [x, top - (v - T0) / 28 * .6 + .05, z]; }));
  X.quad(no, c.map(([s, t]) => { const [x, z] = at(s, t); return [x, FLOOR, z]; }));
  // names, plain letters
  { const q = north.at(37, 26.75, .16), f = north.at(37, 0, 1), g = north.at(37, 0, 0), d = [f[0] - g[0], f[2] - g[2]]; say('Davidson Center for Space Exploration', 61, 3.3, q, d, '#23303f'); const h = [U[0], U[1]]; say('U.S. Space &', 6.4, 1.2, east.at(21.6, 27.2, .16), h, '#b3242b'); say('Rocket Center', 6.4, 1.2, east.at(21.6, 26, .16), h, '#b3242b'); }
  // the terrace along the front with its rail
  for (let s = 6; s < LEN - 4; s += 2.4) { const [x, z] = at(s, -1.7), g = y(x, z), way = o => Math.abs(o - NORTH.s) < 2.3; if (way(s)) continue; T.box(L.steel, x, g, z, .05, 1.05, .05); if (s > 8 && !way(s - 2.4) && !way(s - 1.2)) { const [a, b] = at(s - 2.4, -1.7), h = y(a, b); for (const v of [1.02, .55]) T.bar(L.steel, [a, h + v, b], [x, g + v, z], .045); } }
  // wing behind: the theatre
  const wing = [at(83, T1), at(LEN, T1), [-1111, 1402.6], [-1131.8, 1414], [-1138.6, 1407], [-1160.6, 1418.6]]; K.prism(L.clad, wing, 4, 16.4, L.ribs);
  // terrace over the plaza, held by a curved wall
  const bow = [[-1137, 1345], [-1133, 1354.6], [-1126, 1363.4], [-1117, 1369.2], [-1106, 1370.6], [-1096, 1370.2], [-1087, 1366.8]]; K.prism(L.beton, [...bow, LOBBY[3], LOBBY[2], LOBBY[1], LOBBY[0], at(LEN, T0), at(LEN - 1, -1.4)], 3.8, FLOOR - .04, L.stone);
  for (let i = 1; i < bow.length; i++) { const [a, b] = [bow[i - 1], bow[i]]; for (const v of [.5, 1.02]) T.bar(L.steel, [a[0], FLOOR + v, a[1]], [b[0], FLOOR + v, b[1]], .05); T.box(L.steel, b[0], FLOOR - .04, b[1], .06, 1.08, .06); }
  // the lobby: glass over the terrace, a door at the plaza under an orange roof
  for (let i = 0; i < LOBBY.length - 1; i++) { const a = LOBBY[i], b = LOBBY[i + 1], F = K.side(b, a), G = pane.side(b, a), H = X.side(b, a), W = F.L; if (i === 3) { const w = [(W - DOOR.w) / 2, (W + DOOR.w) / 2]; pierced(F, L.panel, 0, W, 3.8, 14.5, [[...w, LOW - .1, LOW + DOOR.h]]); pierced(H, no, 0, W, 3.8, 14.5, [[...w, LOW - .3, LOW + DOOR.h]]); for (const s of w) F.box(red, s, LOW, 0, .16, DOOR.h, .3); F.box(red, W / 2, LOW + DOOR.h - .02, 0, DOOR.w + .16, .16, .3); F.box(L.orange, W / 2, LOW + 3.1, 1.6, 4.8, .22, 3.4); for (const s of [W / 2 - 2.2, W / 2 + 2.2]) F.box(L.steel, s, LOW - .3, 3, .12, 3.4, .12); } else if (i < 3) { pierced(F, L.clad, 0, W, 3.8, 14.5, [[.5, W - .5, FLOOR + .3, 13.4]]); G.face(L.pane, .5, W - .5, FLOOR + .3, 13.4, -.08); for (let k = 0, n = Math.round(W / 2.4); k <= n; k++) T.side(b, a).box(L.steel, .5 + (W - 1) * k / n, FLOOR + .3, -.04, .08, 13.4 - FLOOR - .3, .1); T.side(b, a).box(L.steel, W / 2, 11.4, -.04, W - 1, .07, .1); H.face(no, 0, W, 3.8, 14.5); } else { F.face(L.clad, 0, W, 3.8, 14.5); H.face(no, 0, W, 3.8, 14.5); } }
  K.slab(L.panel, LOBBY, 14.5); { const clip = (l, f, g) => { const o = []; l.forEach((p, i) => { const q = l[(i + 1) % l.length], a = f(p), b = f(q); if (a >= 0) o.push(p); if (a * b < 0) { const k = a / (a - b); o.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } }); return o; }; X.slab(no, clip(LOBBY, p => p[0] - STAIR[0]), LOW); X.slab(no, clip(LOBBY, p => STAIR[1] - p[0]), FLOOR); X.slab(no, clip(clip(LOBBY, p => STAIR[0] - p[0]), p => p[0] - STAIR[1]), x => climb(x)); }
  { const wave = [[-1104, 1380.4], [-1100, 1377.4], [-1096, 1377.2], [-1092, 1374.6], [-1088.6, 1373.4], [-1086.4, 1370]]; for (let i = 1; i < wave.length; i++) T.bar(L.blue, [wave[i - 1][0], 14.75, wave[i - 1][1]], [wave[i][0], 14.75, wave[i][1]], .3); const c = new THREE.ConeGeometry(2.6, 1.3, 8, 1, true); c.translate(-1113.6, 15.2, 1379.4); K.put(L.metal, c); }
  K.prism(L.tent, [[-1118.6, 1357.6], [-1110, 1361.6], [-1099.4, 1362.8], [-1099.4, 1368.6], [-1108, 1368], [-1117.4, 1364.4]], 8.6, 8.9, L.tent); for (const p of [[-1117.6, 1358.4], [-1109.4, 1362.2], [-1100.2, 1363.4]]) K.tube(L.steel, p[0], 4.4, p[1], .12, .12, 4.3, 8);
  return pane;
}
