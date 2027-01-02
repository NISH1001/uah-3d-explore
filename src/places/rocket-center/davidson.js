import * as THREE from 'three';
import { Kit } from '../town/outer.js';
import { lobbyY, inLower, inUpper, lobbyGround } from './lobbyplan.js';
import { lobbyFront } from './lobbyfront.js';

// The Davidson Center, the long hall the real Saturn V lies in: its walls, glass and ways in. What is inside is src/places/rocket-center/saturnhall.js, fetched when one comes near.
//
// Measured in the 2024 lidar, whose light went in at the glass and met the floor: s runs along the hall from its west corner, t across it from north to south, both in metres.
// Bays, piers and doors of the north front from public photographs, within about a metre and a half. The lobby in front of its east end: src/places/rocket-center/lobbyplan.js.
export const A = [-1265.6, 1417.6], U = [.88626, -.46319], N = [.46319, .88626], LEN = 145.1, T0 = 1.7, T1 = 29.7, FLOOR = 9.3, HIGH = 28.4, TURN = Math.atan2(N[0], U[0]);
export const at = (s, t) => [A[0] + U[0] * s + N[0] * t, A[1] + U[1] * s + N[1] * t], back = (x, z) => { const a = x - A[0], b = z - A[1]; return [a * U[0] + b * U[1], a * N[0] + b * N[1]]; };
export const BAYS = [[5, 33], [38, 66], [71, 99], [104, 132]].map(([a, b]) => [LEN - b, LEN - a]).reverse(), GLASS = [12.2, 24.4], EAST = [7.3, 25.1];
// ways in: place on their wall, width, height. The two in the east wall lead to the terrace and to the lobby.
export const PORTAL = { t: 12.6, w: 3.6, h: 2.7 }, PASS = { t: 25.4, w: 4, h: 3 }, NORTH = { s: LEN - 63, w: 3, h: 2.6 };
export { LOW } from './lobbyplan.js';
// Hall and lobby. The lobby has two floors over each other, so a height says which of them is meant (src/places/rocket-center/lobbyplan.js).
export const inHall = (x, z) => { const [s, t] = back(x, z); return s > 0 && s < LEN && t > T0 && t < T1; }, inLobby = (x, z) => inLower(x, z) || inUpper(x, z);
export const davidsonY = (x, z, y) => inHall(x, z) ? FLOOR : lobbyY(x, z, y), inDavidson = p => { const y = p.y; return inHall(p.x, p.z) ? y === undefined || y > FLOOR - 1.5 && y < 28 : y === undefined ? inLobby(p.x, p.z) : inLower(p.x, p.z, y) || inUpper(p.x, p.z, y); };
// The ground under the floors: just below the hall, and below the lower floor of the lobby. For any tile of heights.
export function davidsonGround(P) { for (let j = 0, i = 0; j < P.nz; j++) for (let k = 0; k < P.nx; k++, i++) { const x = P.x0 + k * P.cell, z = P.z0 + j * P.cell; if (x < -1270 || x > -1070 || z < 1336 || z > 1450) continue; if (inHall(x, z)) P.H[i] = FLOOR - .12; P.H[i] = lobbyGround(x, z, P.H[i], P.cell); } }

// a wall with holes in it: `cut` is a list of [from, to, bottom, top]
export function pierced(F, m, s0, s1, y0, y1, cut, o = 0) { const S = [...new Set([s0, s1, ...cut.flatMap(c => [c[0], c[1]])])].sort((a, b) => a - b), Y = [...new Set([y0, y1, ...cut.flatMap(c => [c[2], c[3]])])].sort((a, b) => a - b); for (let i = 1; i < S.length; i++) for (let j = 1; j < Y.length; j++) { const s = (S[i] + S[i - 1]) / 2, y = (Y[j] + Y[j - 1]) / 2; if (S[i - 1] < s0 || S[i] > s1 || Y[j - 1] < y0 || Y[j] > y1 || cut.some(c => s > c[0] && s < c[1] && y > c[2] && y < c[3])) continue; F.face(m, S[i - 1], S[i], Y[j - 1], Y[j], o); } }

export function buildDavidson(K, T, X, L, y, say) {
  const no = L.no, top = 29.1, low = 28.5, north = K.side(at(LEN, T0), at(0, T0)), east = K.side(at(LEN, T1), at(LEN, T0)), west = K.side(at(0, T0), at(0, T1)), south = K.side(at(0, T1), at(LEN, T1)), red = L.portal, pane = new Kit(L), P = pane.side(at(LEN, T0), at(0, T0)), Q = pane.side(at(LEN, T1), at(LEN, T0));
  const bays = BAYS.map(([a, b]) => [LEN - b, LEN - a]).reverse(), nd = [LEN - NORTH.s - NORTH.w / 2, LEN - NORTH.s + NORTH.w / 2], door = [T1 - PORTAL.t - PORTAL.w / 2, T1 - PORTAL.t + PORTAL.w / 2], pass = [T1 - PASS.t - PASS.w / 2, T1 - PASS.t + PASS.w / 2], e0 = T1 - EAST[1], e1 = T1 - EAST[0];
  // north: white ribbed metal, four fields of glass over a dark strip with doors framed in red
  pierced(north, L.clad, 0, LEN, 6, top, bays.map(([a, b]) => [a, b, 6, GLASS[1]]));
  for (const [i, [a, b]] of bays.entries()) {
    const reds = [[a + .2, a + 3.4], [b - 4.6, b - .2]].filter(r => i < 3), own = i === 1; north.face(L.panel, a, b, 6, FLOOR, -.3); pierced(P, L.shut, a, b, FLOOR, GLASS[0], reds.map(r => [r[0], r[1], FLOOR, GLASS[0]]), -.3);      // above the floor only as long as the hall inside is not drawn: its own wall stands in the same place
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
  X.quad(no, c.map(([s, t]) => { const [x, z] = at(s && LEN + .1, t); return [x, FLOOR, z]; }));      // 10 cm on under the way to the lobby, whose own floor begins just behind the wall
  // names, plain letters
  { const q = north.at(37, 26.75, .16), f = north.at(37, 0, 1), g = north.at(37, 0, 0), d = [f[0] - g[0], f[2] - g[2]]; say('Davidson Center for Space Exploration', 61, 3.3, q, d, '#23303f'); const h = [U[0], U[1]]; say('U.S. Space &', 6.4, 1.2, east.at(21.6, 27.2, .16), h, '#b3242b'); say('Rocket Center', 6.4, 1.2, east.at(21.6, 26, .16), h, '#b3242b'); }
  // the terrace along the front with its rail
  for (let s = 6; s < LEN - 9; s += 2.4) { const [x, z] = at(s, -1.7), g = y(x, z), way = o => Math.abs(o - NORTH.s) < 2.3; if (way(s)) continue; T.box(L.steel, x, g, z, .05, 1.05, .05); if (s > 8 && !way(s - 2.4) && !way(s - 1.2)) { const [a, b] = at(s - 2.4, -1.7), h = y(a, b); for (const v of [1.02, .55]) T.bar(L.steel, [a, h + v, b], [x, g + v, z], .045); } }
  // wing behind: the theatre
  const wing = [at(83, T1), at(LEN, T1), [-1111, 1402.6], [-1131.8, 1414], [-1138.6, 1407], [-1160.6, 1418.6]]; K.prism(L.clad, wing, 4, 16.4, L.ribs);
  lobbyFront(K, T, X, pane, L, pierced);
  return pane;
}
