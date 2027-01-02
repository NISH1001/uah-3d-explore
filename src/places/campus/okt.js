import { stands } from '../../vehicles/cycles.js';
import * as THREE from 'three';
import { skin } from './jones.js';
import { Kit, looks, sign } from '../town/outer.js';

// Olin B. King Technology Hall and Shelbie King Hall beside it (outside only). Plans, roof heights, window sills and which bays are brick or glass
// come from the 2024 lidar, which catches every ledge; colours, doors and the name on the wall from one photo of each front.
const ID = 87457047, KING = 87456997, TOP = 11.55, SILL = [0, 3.95, 7.88], HEAD = [2.42, 6.34, 10];   // three floors above a basement; first floor at -1
const N = [[-247.8, 421.2], [-202.9, 422.4], [-204.3, 482], [-249.3, 480.7]], SO = [[-242.4, 494.3], [-204.7, 495.2], [-205.7, 533.3], [-243.5, 532.2]], WEST = [[-286.2, 479.4], [-249.2, 480.7], [-235, 481], [-235, 494.5], [-242.5, 494.5], [-242.6, 498], [-251.4, 498], [-252.5, 535], [-287.6, 534]];
const X = -211.75, Z0 = 481.8, Z1 = 495, HALL = [[-131.8, 500.4], [-90, 501.6], [-91.1, 551.7], [-129.6, 550.6]];
export const RACK = { x0: -192, z: 492.2, slot: { x: -189.72, z: 492.15, h: 0 }, by: [-189.72, 490.6] };      // the free place, and where to stand to take it
export const okt = [ID, KING], OKT_DOOR = [-203.4, 488.7, -212, 488.6], KING_DOOR = [-84.5, 535, -92, 534.8];

export function newOkt(world) {
  for (const t of world.trees) if (Math.hypot(t[0] + 217.5, t[1] - 419.5) < 1) t[0] = -220.6;   // it stood on the landing of the north entrance
  const b = world.buildings.find(b => b.id === ID), k = world.buildings.find(b => b.id === KING); b.base = -1.9; b.h = 13.3; b.top = 17.6; k.pts = [...HALL, HALL[0]]; k.pts = k.pts.map(p => [...p]);
  b.pts = [N[0], N[1], N[2], [X, Z0], [X, Z1], SO[1], SO[2], SO[3], [-242.6, 501.2], [-251.4, 501.2], WEST[7], WEST[8], WEST[0], N[3], N[0]].map(p => [...p]);
}

// One wall as seen from outside. `bays`: b brick, g glass; `small`: single windows as [metres from the left, floor]; `gap`: [from, to, top], open behind a door.
function wall(k, a, b, bays, small, low, far, gap = [-9, -9, -9]) {
  const M = k.M, w = k.side(a, b), L = w.L, n = bays.length, S = L / n, [g0, g1, gt] = gap, cut = (m, a, b, y0, y1, o) => { if (y0 >= gt || g0 >= b || g1 <= a) return w.face(m, a, b, y0, y1, o); if (a < g0) w.face(m, a, g0, y0, y1, o); if (b > g1) w.face(m, g1, b, y0, y1, o); if (y1 > gt) w.face(m, Math.max(a, g0), Math.min(b, g1), gt, y1, o); };
  w.face(M.conc, 0, L, 10, TOP, -.06); w.box(M.conc, L / 2, TOP - .12, -.2, L, .12, .42);
  for (let i = 0; i <= n; i++) { const end = i === 0 || i === n, s = Math.max(.42, Math.min(L - .42, S * i)); w.box(M.conc, s, low, -.21, end ? .84 : .46, TOP - low + .02, end ? .5 : .46); }
  for (let i = 0; i < n; i++) { const s0 = S * i, s1 = s0 + S; if (bays[i] === 'b') { w.face(M.tan, s0, s1, low, 10, -.2); continue; }
    w.face(M.conc, s0, s1, low, -1, -.2); cut(M.glass, s0, s1, -1, 10, -.38); for (const [y0, y1] of [[-1, SILL[0]], [HEAD[0], SILL[1]], [HEAD[1], SILL[2]]]) cut(M.slate, s0, s1, y0, y1, -.35);
    if (far) continue; const P = S / 6; for (let j = 0; j < 6; j++) for (let f = 0; f < 3; f++) if ((i * 7 + j * 5 + f * 3 + (j * f)) % 5 < 2) cut(M.blind, s0 + P * j, s0 + P * (j + 1), SILL[f] + ((i + j) % 3 ? 0 : .9), HEAD[f], -.37);
    for (let j = 1; j < 6; j++) { const s = s0 + P * j, y = s > g0 && s < g1 ? gt : -1; w.box(M.frame, s, y, -.33, .06, 10 - y, .09); } for (const y of [-1, ...SILL, ...HEAD]) for (const [a, b] of y < gt && g0 > s0 && g1 < s1 ? [[s0 + .2, g0], [g1, s1 - .2]] : [[s0 + .2, s1 - .2]]) w.box(M.frame, (a + b) / 2, y - .05, -.32, b - a, .09, .11); }
  for (const [s, f] of small) { const y = [.08, 4.32, 8.26][f]; w.face(M.glass, s - .55, s + .55, y, y + 1.35, -.17); if (far) continue; for (const e of [-.6, .6]) w.box(M.frame, s + e, y - .1, -.16, .12, 1.55, .12); for (const v of [-.12, 1.35]) w.box(M.frame, s, y + v, -.15, 1.32, .12, .14); }
  return w;
}

// What shows behind a door that opens (src/people/passers.js): a dim box, two metres deep.
function lobby(k, w, s0, s1, y0, y1, o) {
  const M = k.M, m = (s0 + s1) / 2, L = s1 - s0, D = 2.2; w.box(M.conc, m, y0 - .1, o - D / 2, L, .1, D); w.box(M.block, m, y1, o - D / 2, L + .2, .1, D); w.box(M.dark, m, y0 - .1, o - D, L + .2, y1 - y0 + .2, .1); for (const s of [s0 - .05, s1 + .05]) w.box(M.block, s, y0 - .1, o - D / 2, .1, y1 - y0 + .2, D);
}

function hall(k, g, H, far) {
  const M = k.M, all = (n, l) => l.flatMap(s => [0, 1, 2].map(f => [s, f])), plain = (a, b, y0, y1, m = M.tan) => { const w = k.side(a, b); w.face(m, 0, w.L, y0, y1, -.1); return w; };
  // north block, then south block: east, west and end walls
  wall(k, N[2], N[1], 'bggggggb', [[2.7, 2], [57.2, 2]], -3.6, far); wall(k, N[0], N[3], 'bgggggbb', [[2.45, 2], [5.9, 2], [2.4, 0], [48.3, 0], ...all(0, [45.9, 50.6, 53.7, 57.2])], -2.4, far); wall(k, N[1], N[0], 'bgbbbb', all(0, [16.8, 20.4, 24.1, 27.7, 31.4, 35.1, 38.6, 42.4]), -3, far, far ? undefined : [10.2, 12.2, 1.22]);
  wall(k, SO[2], SO[1], 'bgbbb', [[31.4, 2], [35.1, 2]], -3.6, far); wall(k, SO[0], SO[3], 'bgbbb', [[5.1, 2], [16.1, 2], [19.5, 2], [23.2, 2], [27, 2], [30.6, 2], [16.1, 1], [19.8, 1], [22.7, 1], [25.8, 1], [28.1, 1], [6.2, 0], [18, 0], [20.2, 0], [23.1, 0], [27.5, 0]], -2.6, far); wall(k, SO[3], SO[2], 'ggggg', [], -2.8, far);
  { const w = wall(k, [X, Z0], N[2], 'b', [], -3.2, far); w.box(M.conc, w.L / 2, 2.75, -.12, w.L, .36, .26); wall(k, SO[1], [X, Z1], 'b', [], -3.2, far); } plain(N[3], [-235, 481.1], 7, TOP); plain([-235, 494.4], SO[0], 7, TOP); plain([-235, 481], [-235, 494.5], 7, 11.3);
  k.slab(M.roof, N, 11.3); k.slab(M.roof, SO, 11.2); k.slab(M.roof, [[-235, 481], [X - .1, Z0], [X - .1, Z1], [-235, 494.5]], 10.5);
  // the front between them: brick with the name on it, a tall strip of glass on each side, and the canopy over the doors
  { const w = k.side([X, Z1], [X, Z0]), L = w.L; w.face(M.conc, 0, L, 10, TOP, -.02); w.box(M.conc, L / 2, TOP - .12, -.2, L, .12, .42); for (const s of [.2, 2.35, 10, 13]) w.box(M.conc, s, -3, -.1, .4, 13.1, .46); w.face(M.tan, 2.35, 10, 2, 10, -.05);
    for (const [s0, s1] of [[.4, 2.15], [10.2, 12.8]]) { w.face(M.glass, s0, s1, -1, 10, -.2); w.face(M.conc, s0, s1, -3, -1, -.1); for (const [y0, y1] of [[-1, 0], [HEAD[0], SILL[1]], [HEAD[1], SILL[2]]]) w.face(M.slate, s0, s1, y0, y1, -.17); if (!far) { w.box(M.frame, (s0 + s1) / 2, -1, -.15, .06, 11, .09); for (const y of [...SILL, ...HEAD]) w.box(M.frame, (s0 + s1) / 2, y - .05, -.15, s1 - s0, .09, .1); } }
    w.box(M.conc, 6.35, 2.36, 1.15, 7.7, 1.52, 2.5); for (const q of far ? [[2.55, 9.8, -1, 2.4]] : [[2.55, 4.8, -1, 2.4], [7.65, 9.8, -1, 2.4], [4.8, 7.65, 1.2, 2.4], [5.75, 6.7, -1, 1.2]]) w.face(M.glass, ...q, -.1); if (!far) lobby(k, w, 4.8, 7.65, -1, 1.2, -.12); w.face(M.conc, 2.35, 10, -3, -1, -.05); for (const s of [4, 8.4]) w.box(M.lamp, s, 2.9, 2.42, .22, .3, .06);
    if (!far) { for (const s of [2.6, 3.7, 4.8, 5.75, 6.7, 7.65, 8.7, 9.75]) w.box(M.white, s, -1, -.05, .1, 3.36, .12); for (const [y, s0, s1] of [[-1, 2.6, 9.75], [.05, 2.6, 4.8], [.05, 7.65, 9.75], [.95, 2.6, 4.8], [.95, 7.65, 9.75], [1.2, 2.6, 9.75], [2.26, 2.6, 9.75]]) w.box(M.white, (s0 + s1) / 2, y, -.05, s1 - s0, .1, .12); for (const s of [5.75]) { w.box(M.white, s + .47, 0, .02, .8, .06, .05); w.box(M.dark, s + (s < 5 ? .8 : .15), -.2, .04, .04, .5, .05); } w.box(M.white, 6.22, -.98, -.05, 2.8, .24, .1); }
    for (const [t, y, W] of [['OLIN B. KING', 7.22, 3.6], ['TECHNOLOGY HALL', 6.52, 5.35]]) g.add(sign(t, W, .56, w.at(3.15 + W / 2, y, .02), w.at(3.15 + W / 2, y, 2), '#eef0ef')); }
  // single-storey labs at the back: a plinth, light panels, a deep metal edge, two loading doors and the low link to the south block
  { const p = WEST; for (const [i, j] of [[0, 1], [6, 7], [7, 8], [8, 0], [5, 6]]) { const a = p[j], b = p[i], w = k.side(b, a), q = w.at(w.L / 2, 0, 1), inn = q[0] > -286 && q[0] < -253 && q[2] > 481 && q[2] < 533, W = inn ? k.side(a, b) : w, l = W.L; W.face(M.block, 0, l, -3.6, 1.35); W.box(M.conc, l / 2, 1.33, -.02, l, .1, .14); W.face(M.panel, 0, l, 1.35, 7.1, -.06); W.face(M.edge, 0, l, 7, 8.15, .08); k.quad(M.edge, [W.at(0, 7, -.1), W.at(l, 7, -.1), W.at(l, 7, .08), W.at(0, 7, .08)]);
      if (i === 8) for (const z of [496.1, 517.3]) { const s = W.at(0, 0, 0)[2] < 500 ? z - 479.4 : 534 - z, y = H(-288.5, z) - .1; W.face(M.metal, s - 1.9, s + 1.9, y, 3.7, .05); W.box(M.conc, s, 3.7, .12, 4.3, .5, .5); for (const e of [-2, 2]) W.box(M.conc, s + e, y, .05, .22, 3.9 - y, .2); } } k.slab(M.roof2, p, 7.85);
    k.prism(M.block, [[-251.5, 498], [-242.7, 498], [-242.7, 501.2], [-251.5, 501.2]], -3, 3.4, M.roof2); }
  if (!far) for (const [x, z] of [[-277.8, 492.1], [-261, 492.7], [-265, 499.6], [-273.2, 503.7], [-273.8, 515.6], [-259.8, 515.6], [-278.5, 522.1], [-261.8, 522.5], [-274, 526.5], [-269, 527.2]]) { k.box(M.metal, x, 7.8, z, 1.9, 1.15, 1.4); k.box(M.dark, x + .1, 8.95, z, 1, .06, 1); }
  // on the roof: the plant room with its cooling tower, a flue, and the lattice mast with a dish
  k.prism(M.conc, [[-218, 457.9], [-211.9, 458], [-212.1, 467.6], [-218.2, 467.5]], 11.2, 13.65, M.roof); for (const [x, z] of [[-216.2, 459.9], [-213, 459.9], [-216.2, 465.6], [-213, 465.6]]) k.box(M.metal, x, 13.6, z, .16, 2.1, .16); k.box(M.dark, -214.6, 13.9, 462.7, 2.9, 1.5, 5.4); k.box(M.metal, -214.6, 15.4, 462.7, 3.4, .3, 6); k.box(M.tan, -215.2, 11.2, 471.5, 1.1, 2.9, 1.2);
  { const cx = -226.5, cz = 481.9, r = y => .62 - (y - 11) * .006, P = (i, y) => [cx + Math.cos(i * 2.094 + .5) * r(y), y, cz + Math.sin(i * 2.094 + .5) * r(y)]; for (let i = 0; i < 3; i++) { k.bar(M.mast, P(i, 10.4), P(i, 35.2), far ? .16 : .1); if (!far) for (let j = 0; j < 16; j++) { const y = 11.2 + j * 1.5; k.bar(M.mast, P(i, y), P(i + 1, y), .045); k.bar(M.mast, P(i + j % 2, y), P(i + 1 - j % 2, y + 1.5), .045); } }
    const o = new THREE.SphereGeometry(1.15, far ? 8 : 14, far ? 3 : 5, 0, 6.2832, 0, .95); o.scale(1, .55, 1); o.rotateX(-Math.PI / 2 + .1); o.rotateY(.9 + Math.PI); o.translate(cx + .75, 34.3, cz + .75); k.put(M.white, o); k.bar(M.mast, [cx, 34.4, cz], [cx + .6, 34.4, cz + .6], .12); k.bar(M.mast, [cx, 35, cz], [cx, 36.1, cz], .06); }
  // entrances at the two ends: a canopy box with doors under it; the north one is at lobby height, up four steps
  for (const [a, b, s, y0, y1, d] of [[N[1], N[0], 11.2, 1.55, 3.5, 2.3], [SO[3], SO[2], 26.4, 1.05, 2, 2]]) { const w = k.side(a, b), q = w.at(s, 0, 1), up = d === 2.3, y = up ? -.98 : H(q[0], q[2]) + .05, b0 = up ? 1.6 : .6; w.box(M.conc, s, y0, d / 2 - .1, 7, y1 - y0, d); w.box(M.conc, s, y - b0, d / 2 + .1, 7, b0 + .02, d + .5); for (const q of up && !far ? [[s - 3.3, s - 1, y, y0], [s + 1, s + 3.3, y, y0], [s - 1, s + 1, y + 2.2, y0]] : [[s - 3.3, s + 3.3, y, y0]]) { w.face(M.dark, ...q, -.18); w.face(M.glass, ...q, -.12); } if (up && !far) lobby(k, w, s - 1, s + 1, y, y + 2.2, -.2); if (!far) { for (const e of up ? [-3.3, -2.1, -1, 1, 2.1, 3.3] : [-3.3, -2.1, -1, 0, 1, 2.1, 3.3]) w.box(M.white, s + e, y, -.08, .09, y0 - y, .1); if (up) { for (const e of [-2.15, 2.15]) w.box(M.white, s + e, y + .95, -.08, 2.3, .09, .1); w.box(M.white, s, y + 2.18, -.08, 2, .09, .1); } for (const v of up ? [0, y0 - y - .1] : [0, .95, y0 - y - .1]) w.box(M.white, s, y + v, -.08, 6.6, up && !v ? .05 : .09, .1); for (const e of up ? [] : [-.14, .14]) w.box(M.dark, s + e, y + .85, .02, .04, .4, .05); } for (const e of [-3.3, 3.3]) w.box(M.conc, s + e, y, d - .35, .3, y0 - y, .3); }
  if (far) return;
  // forecourt: a landing at floor level, a ramp down to the lane, the steps (a mesh of their own, so that you walk them as a slope), rails and boxes
  k.prism(M.conc, [[X, 484.7], [-209, 484.7], [-209, 492.3], [-206.6, 492.3], [-206.6, 494.8], [X, 494.8]], -3.2, -1); { const y = H(-198.6, 493.5); k.prism(M.conc, [[-206.6, 492.3], [-199, 492.3], [-199, 494.8], [-206.6, 494.8]], -3.6, x => x < -206 ? -1 : y + .02); }
  const rail = (a, b, y0, y1) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.5)), P = (t, v) => [a[0] + (b[0] - a[0]) * t, y0 + (y1 - y0) * t + v, a[1] + (b[1] - a[1]) * t]; for (const v of [.5, .98]) k.bar(M.rail, P(0, v), P(1, v), .05); for (let i = 0; i <= n; i++) k.bar(M.rail, P(i / n, -.1), P(i / n, .98), .05); };
  { const y = H(-198.6, 493.5); rail([-206.6, 492.38], [-199.1, 492.38], -1, y); rail([-206.6, 494.72], [-199.1, 494.72], -1, y); rail([-209.05, 492.38], [-206.6, 492.38], -1, -1); rail([-209.1, 484.8], [-209.1, 485.3], -1, -1); for (const z of [485.3, 491.7]) rail([-209.05, z], [-206.9, z], -1, H(-206.6, z) + .1); rail([-209.1, 491.7], [-209.1, 492.3], -1, -1); }
  k.box(M.metal, -209, -2.4, 483.6, 2.2, 2.4, 1.5); { const y = H(-205, 484) - .2; k.box(M.white, -205, y, 483.7, 3.3, 2.1 - .3 - y - 1.5, 1.6); for (const e of [-1, 0, 1]) k.box(M.dark, -205 + e, y + .75, 484.51, .75, .7, .04); }
  // the bike rack in the front lot, beside the walk: six hoops, three bicycles, and room for a scooter (src/vehicles/scoot.js)
  for (let i = 0; i < 6; i++) { const x = RACK.x0 + i * .9, z = RACK.z, y = H(x, z), o = new THREE.TorusGeometry(.3, .028, 8, 18, Math.PI); o.rotateY(Math.PI / 2); o.translate(x, y + .55, z); k.put(M.metal, o); for (const v of [-.3, .3]) k.tube(M.metal, x, y - .05, z + v, .028, .028, .61, 8);
    if (![0, 1, 4].includes(i)) continue; stands.push({ x: x + .17, y, z, h: 0, color: [0x3f5f8a, 0x23262a, 0, 0, 0xe8e8e4][i] }); }
  { const y = H(-203, 514.3) - .2; k.box(M.block, -204, y, 514.4, 1.6, 2.5, 2.3); k.box(M.roof2, -204, y + 2.5, 514.4, 1.9, .12, 2.6); }
}

// three floors of windows over grey-brown brick between white columns, a deep white edge, and a canopy with the name over the steps on the drive
function kingHall(k, g, H, far) {
  const M = k.M, F = 3.37, base = -.12, top = 10.25, run = (a, b, bays, door) => { const w = k.side(a, b), n = bays.length, S = w.L / n; w.face(M.pale, 0, w.L, 9.05, top, .3); w.box(M.pale, w.L / 2, 9.05, .1, w.L, .1, .42); for (let i = 0; i <= n; i++) w.box(M.pale, Math.max(.35, Math.min(w.L - .35, S * i)), -3, .02, .7, 12.1, .6);
    for (let i = 0; i < n; i++) { const a = S * i, b = a + S; if (bays[i] === 'b') { w.face(M.dun, a, b, -3, 9.1, -.1); continue; } const beside = door ? [[a, Math.min(b, door[0])], [Math.max(a, door[1]), b]].filter(([p, q]) => q - p > .01) : [[a, b]], over = [Math.max(a, door?.[0] ?? b), Math.min(b, door?.[1] ?? a)];      // sill, brick and the band above the ground floor stop at the front doors
      w.face(M.glass, a, b, base, 9.1, -.4); for (const [p, q] of beside) w.face(M.dun, p, q, -3, base, -.25); if (over[1] > over[0]) w.face(M.dun, ...over, 2.95, F, -.2); if (!far) for (let j = 1; j < 5; j++) w.box(M.dark, a + S * j / 5, base, -.38, .06, 9.1 - base, .08);
      for (let f = 0; f < 3; f++) { const y = base + F * f; for (const [p, q] of f < 2 ? beside : [[a, b]]) { if (f) { w.face(M.dun, p, q, y - .95, y, -.2); w.box(M.pale, (p + q) / 2, y - 1.25, -.12, q - p, .32, .4); } if (f !== 1) w.box(M.pale, (p + q) / 2, y - .08, -.1, q - p, .14, .34); } if (f === 1) w.box(M.pale, (a + b) / 2, y - .08, -.1, S, .14, .34); } } return w; };
  const [NW, NE, SE, SW] = HALL, e = run(SE, NE, 'ggggbbbg', [12.8, 18.55]); run(NE, NW, 'gggggg'); run(NW, SW, 'gggggggg'); run(SW, SE, 'ggggbb'); k.slab(M.roof2, HALL, 10);
  const c = 15.7, q = e.at(c, 0, 1), y = -1.05; e.box(M.pale, c, 2.95, 1.7, 6.4, 1.15, 3.6); e.box(M.conc, c, -3, 1.6, 6.4, 3 + y, 3.4); e.face(M.glass, c - 2.8, c + 2.8, y, 2.95, -.3); if (!far) { for (const s of [-2.8, -1, 0, 1, 2.8]) e.box(M.dark, c + s, y, -.26, .1, 4, .12); for (const s of [-.14, .14]) e.box(M.metal, c + s, .8 + y, -.18, .04, .5, .05); }
  { const t = H(e.at(c, 0, 5)[0], q[2]), n = Math.max(2, Math.ceil((y - t) / .17)); for (let i = 1; i < n; i++) e.box(M.conc, c, -3.4, 3.3 + i * .32 - .16, 6.4, y - i * (y - t) / n + 3.4, .33); } g.add(sign('SHELBIE KING HALL', 5.6, .72, e.at(c, 3.5, 3.53), e.at(c, 3.5, 6), '#3a3d42'));
  { const w = k.side(NW, SW); w.box(M.pale, 16.5, 2.6, .85, 13.6, .8, 1.9); w.face(M.glass, 11.5, 21.5, -1.2, 2.6, -.2); }
}

// clipped evergreens along the front: a dark core with loose leaves around it, all of them in two draws
const SHRUBS = [[-202.9, 499, 1.5, 1.6], [-203, 497, 1.3, 1.5], [-203.1, 505, 1.5, 1.7], [-203.2, 509, 1.5, 2], [-203.2, 511.2, 1.4, 1.9], [-201.6, 458.4, 1.5, 1.7], [-201.7, 461, 1.5, 1.6], [-201.4, 440.2, 1.7, 2.6], [-201.3, 437.6, 1.6, 2.3], [-201.6, 443, 1.3, 1.9], [-206, 482.9, .8, 1.1], [-203.4, 526, 1.5, 3.4], [-203.3, 529.5, 1.6, 3.9]];
function shrubs(H, n) {
  const R = () => Math.random() - .5, pos = [], nor = [], v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), size = Math.sqrt(1500 / n) * .085;
  for (let i = 0; i < n; i++) { do v.set(R(), R(), R()); while (v.length() > .5 || v.length() < .05); v.normalize(); a.set(R(), R(), R()).normalize(); b.crossVectors(a, v).normalize(); a.crossVectors(b, v).addScaledVector(v, .7).normalize(); const k = .86 + Math.random() * .17 + .07 * Math.sin(v.x * 6 + v.y * 5) * Math.cos(v.z * 6), s = size * (.8 + Math.random() * .5);
    for (const [p, q] of [[-.5, 0], [.5, 0], [0, 1.4]]) { pos.push(v.x * k + (b.x * p + a.x * q) * s, v.y * k + (b.y * p + a.y * q) * s, v.z * k + (b.z * p + a.z * q) * s); nor.push(v.x, v.y * .8 + .3, v.z); } }
  const leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); leaf.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); leaf.normalizeNormals();
  const g = new THREE.Group(), o = new THREE.Object3D(), c = new THREE.Color(), S = (color, side = THREE.FrontSide) => new THREE.MeshStandardMaterial({ color, side, roughness: 1, name: 'nocollide' }), L = new THREE.InstancedMesh(leaf, S(0xffffff, THREE.DoubleSide), SHRUBS.length), K = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.88, 2), S(0x1a2a14), SHRUBS.length);
  SHRUBS.forEach(([x, z, r, h], i) => { o.position.set(x + 203, H(x, z) + h * .46, z - 490); o.rotation.y = i * 1.7; o.scale.set(r, h * .56, r * .92); o.updateMatrix(); for (const m of [L, K]) m.setMatrixAt(i, o.matrix); L.setColorAt(i, c.setHSL(.26 + (i * 7 % 5) * .008, .4, .11 + (i * 3 % 4) * .012)); }); for (const m of [L, K]) { m.castShadow = m.receiveShadow = true; g.add(m); } return g;
}

export function buildOkt(terrain, touch) {
  const g = new THREE.Group(), H = (x, z) => terrain.heightAt(x, z), S = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .8, side: THREE.DoubleSide, ...o }), L = looks(), brick = c => skin(c, 'vec2 q=vec2(vW.x/.215+.5*mod(floor(vW.y/.075),2.),vW.y/.075),f=fract(q);float fd=clamp(1.35-5.*max(fwidth(vW.x)/.215,fwidth(vW.y)/.075),0.,1.);diffuseColor.rgb*=(.82+.4*mix(.45,h21(floor(q)),fd))*(.9+.2*fbm(vW*.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.33,.25),max(step(.95,f.x),step(.86,f.y))*fd*.6);');
  const M = { ...L, tan: brick(0x755a45), dun: brick(0x85765f), conc: skin(0xc2b295, 'diffuseColor.rgb*=.9+.18*fbm(vW*.7);'), pale: S(0xe9e6dc), slate: skin(0x3b3d43, 'diffuseColor.rgb*=.9+.2*vn(vW*vec2(.9,.4));', { roughness: .35, metalness: .15 }), blind: S(0x54543a, { roughness: .3, metalness: .2 }), frame: S(0xa9a99f, { roughness: .5, metalness: .3 }), rail: S(0x7d8b98, { roughness: .5, metalness: .4 }), mast: S(0xb9bcbe, { roughness: .5, metalness: .5 }), block: brick(0xb09c80), edge: S(0xdcd8cc, { roughness: .6 }), roof2: S(0xa9adac, { roughness: .95 }),
    panel: skin(0xc7bba2, 'float f=abs(fract(vW.x/.3)-.5),k=clamp(1.-fwidth(vW.x)*4.,0.,1.);diffuseColor.rgb*=(1.-.2*k*smoothstep(.36,.5,f))*(.95+.1*fbm(vW*.3));', { roughness: .6 }) };
  const solid = g.userData.solid = []; g.userData.mats = M;
  for (const [c, make] of [[[-236, 478], (k, q, f) => hall(k, q, H, f)], [[-111, 526], (k, q, f) => kingHall(k, q, H, f)]]) {
    const D = new THREE.LOD(); D.position.set(c[0], 0, c[1]); for (const far of [false, true]) { const k = new Kit(M), signs = new THREE.Group(); make(k, signs, far); const m = k.build([M.glass, M.lamp, M.blind]); m.add(...signs.children); m.position.set(-c[0], 0, -c[1]); if (far) m.traverse(o => { o.castShadow = false; }); D.addLevel(m, far ? touch ? 150 : 270 : 0); if (!far) solid.push(m); } g.add(D);
  }
  // the front steps
  { const parts = new Kit(M), n = 7, t = H(-206.6, 488.5) - .02; for (let i = 0; i < n; i++) parts.box(M.conc, -208.85 + i * .3, -3.4, 488.5, .31, 3.4 - 1 - (i + 1) * (-1 - t) / (n + 1), 6.3); const s = parts.build(); s.children[0].name = 'Steps OKT'; g.add(s); solid.push(s); }
  { const s = new THREE.LOD(), m = shrubs(H, touch ? 500 : 1500); s.position.set(-203, 0, 490); s.addLevel(m, 0); s.addLevel(new THREE.Object3D(), touch ? 120 : 250); g.add(s); }
  // the four steps up to the north doors, with a handrail on each side
  { const p = new Kit(M), r = new Kit(M), w = p.side(N[1], N[0]), at = o => w.at(11.2, 0, o), e = at(3.7), low = H(e[0], e[2]), rise = (-.96 - low) / 4; for (let i = 0; i < 3; i++) p.box(M.conc, at(2.8 + i * .32)[0], -2.6, at(2.8 + i * .32)[2], 7, 2.6 - .96 - (i + 1) * rise, .33, -Math.atan2(N[0][1] - N[1][1], N[0][0] - N[1][0]));
    for (const s of [7.85, 14.55]) { const P = (o, y) => { const q = w.at(s, 0, o); return [q[0], y, q[2]]; }; for (const v of [.5, .95]) { r.bar(M.rail, P(.5, v - .96), P(2.65, v - .96), .05); r.bar(M.rail, P(2.65, v - .96), P(3.6, v + low), .05); } for (const [o, y] of [[.5, -.96], [1.6, -.96], [2.65, -.96], [3.6, low]]) r.bar(M.rail, P(o, y - .1), P(o, y + .95), .05); }
    const s = p.build(), h = r.build(); s.children[0].name = 'Steps OKT north'; s.children[0].userData.foot = [7.7, 14.7].flatMap(a => { const q = w.at(a, 0, 3.95); return [q[0], H(q[0], q[2]) + .01, q[2]]; }); g.add(s, h); solid.push(s, h); }
  g.updateMatrixWorld(true); return g;      // the colliders are made from the near versions alone, so their places must be ready
}
