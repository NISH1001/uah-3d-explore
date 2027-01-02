// The shops of the MidCity District, inside and out: each a room behind its own front, open to walk into. Where they are comes from OpenStreetMap and the 2024 lidar; fronts, colours, counters
// and lamps follow public photos of 2025 and 2026. Guessed: how deep the rooms go, where exactly each table stands, what the kitchens look like, and every price and picture.
import { PLAIN, BRICK, LAP, WOOD, FLAT, METAL, STONE, BATTEN } from '../../world/town.js';
import { RED, CONCRETE, BOARDS, PANEL } from '../../world/stuff.js';
import { Room, menu, words } from './midcitykit.js';
import { hollow } from './mcwest.js';

const D = Math.PI / 2, POLISH = [FLAT, 0x9a968e], DARK = [PLAIN, 0x1d1e20], CREAM = [PLAIN, 0xe9e5d8], WHITE = [PLAIN, 0xf1efe9];
export const DOORS = {};      // name → where one stands before the door, and what one looks at
const door = (name, R, u) => { const a = R.p(u, -3.4), b = R.p(u, 2); DOORS[name] = [a[0], a[2], b[0], b[2]]; };
// a bar with stools before it (towards the front of the room or, along v, to its left) and bottles behind
const people = (R, l) => l.forEach(([u, v, n, o]) => R.set(u, v, n, o));

// Trader Joe's has a file of its own: traderjoes.js

function strip(K, F) {
  const y = F.strip, X = -2044.3, top = 6.5, unit = (z0, z1, o) => new Room(K, { a: [X, z0], b: [X, z1], depth: 17.4, y, h: 4.6, top, ...o }), GREY = [LAP, 0xb6bab9], out = o => ({ out: o });      // walls, windows, doors and signs of the whole row are in mcstrip.js: here are the rooms behind them
  // Dragon Alley, at the north end, has a file of its own: dragonalley.js
  { // Dragon Bao: an orange door, steamers on the counter
    const R = unit(-1684, -1675.5, { ...out(GREY), inn: CREAM, back: [PLAIN, 0xc2401f], floor: POLISH }); door('Dragon Bao', R, 3.85); }      // furnished in roombao.js
  // Tous Les Jours has a file of its own: touslesjours.js
  { // Color Me Mine: shelves of white pottery, long tables, paint
    const R = unit(-1668.9, -1661.9, { ...out(GREY), h: 5.1, inn: [PLAIN, 0xdfe6da], back: [PLAIN, 0x1f2a55], floor: POLISH }); door('Color Me Mine', R, 5.65); }      // furnished in roomcmm.js
  { // Kung Fu Tea: the red wall with the dragon at the end of a white bar
    const R = unit(-1661.9, -1656.7, { ...out([RED, 0x7a4434]), inn: WHITE, back: [PLAIN, 0xb8161f], floor: POLISH, ceil: [PLAIN, 0x1f2022], top: 7 }); door('Kung Fu Tea', R, 3.45); }      // furnished in roomkungfu.js
  { // Kamado Ramen: slats of wood under the ceiling, an open kitchen, tables of wood
    const R = unit(-1656.7, -1645.4, { ...out([RED, 0x7a4434]), inn: [PLAIN, 0x3a3634], back: [PLAIN, 0x8b8f92], floor: [FLAT, 0x86796a], ceil: [PLAIN, 0x171514], top: 7 }); door('Kamado Ramen', R, 4.2); }      // furnished in roomkamado.js
}

function blueOak(K, F) {
  const y = F.blueoak, W = [BRICK, 0xefede7]; { // Blue Oak BBQ
    // what one sees from outside, the patio and the pig are in mccorner.js; here the walls that hold, and the room
    const R = new Room(K, { a: [-2039, -1625.3], b: [-2039, -1604.5], depth: 17.1, y, h: 4.6, top: 6.3, out: W, inn: [BOARDS, 0x8a6a4a], back: [LAP, 0x5a4a3e], floor: [FLAT, 0x7d766c], ceil: [PLAIN, 0x2b2622] }); K.prism([[-2039, -1625.3], [-2021.7, -1625.3], [-2021.7, -1604.5], [-2039, -1604.5]], y - .7, y + 5.4, W, { skip: [[-2039, -1615]], rim: .9 });
    R.front([[.95, 4.9, 1.2, 2.9, 'open'], [6.35, 9.5, 1.55, 2.5, 'glass', 2, 1], [10.8, 11.9, .9, 3, 'glass', 1, 1], [13.4, 16.9, 0, 2.75, 'open'], [18, 19.15, .6, 3, 'glass', 1, 1]], { trim: 0x2d3338 }); door('Blue Oak BBQ', R, 15.2); }      // what is inside: roomblueoak.js
  // the houses south of it, on the corner and along Stax Street, are in mcstrip.js: here are the two rooms one can enter
  const S = (u0, u1, name, u, o) => { const R = new Room(K, { a: [u0, -1585.1], b: [u1, -1585.1], depth: 14, y, h: 3.8, top: 5.2, out: [RED, 0x8d5a45], ...o }); door(name, R, u); return R; };
  S(-2012.5, -1998.4, 'Squeeze Massage', 3.3, { inn: [PLAIN, 0xd6e6ea], back: [PLAIN, 0x2f6f8f], floor: [WOOD, 0xb99a72], ceil: WHITE });      // what stands inside is in roomsqueeze.js
  S(-1998.1, -1989.9, 'GFiber', 4.05, { inn: WHITE, back: [PLAIN, 0x1a73e8], floor: POLISH, ceil: WHITE });      // what stands inside is in roomgfiber.js
}

function rei(K, F) {
  // the way in is on Fame Avenue; the big window on the left looks on Mid City Drive. Walls, portals and signs outside are in mcwest.js
  const y = F.rei, R = hollow(K, { a: [-2070, -1705.8], b: [-2114.8, -1705.8], depth: 37.8, y, h: 6.2, top: 6.2, out: [PLAIN, 0x1d1f20], inn: [PLAIN, 0x8d8c88], floor: [CONCRETE, 0xa19c92], ceil: [PLAIN, 0x4a4c4e] }, { left: [[8.8, 19.1, .45, 6]] });
  R.front([[11.4, 13.5, 0, 2.9, 'door', 2], [13.5, 14.5, 0, 2.9, 'glass', 1, 1], ...[14.7, 18.2, 21.8].flatMap(u => [[u, u + 3.3, .3, 2.9, 'glass', 3, 1], [u, u + 3.3, 3.75, 5.95, 'glass', 4, 3]]), [11.4, 14.5, 3.75, 5.95, 'glass', 4, 3]], { trim: 0x1c1d1f }); door('REI', R, 12.4);      // furnished in roomrei.js
}

function highPoint(K, F) {
  // the big shed, open on its right to the lower house; both skins, the glass doors and the roofs are in mcwest.js
  const y = F.highpoint, o = { y, inn: [PLAIN, 0xc9cac8], floor: [FLAT, 0x5d6166], ceil: [PLAIN, 0x3a3c40], out: [PLAIN, 0x3a383a] }, R = hollow(K, { ...o, a: [-2069.4, -1607.4], b: [-2069.4, -1634.2], depth: 37.9, h: 11, top: 11 }, { right: [[7.5, 37.3, 0, 9.3]] }), R2 = hollow(K, { ...o, a: [-2076.9, -1634.2], b: [-2076.9, -1645.3], depth: 30.4, h: 9.3, top: 9.3 }, { left: [[0, 30.4, 0, 9.3]] }), P = R.p.bind(R);
  R.front([[6.8, 12.45, 1.45, 6.45, 'open'], [13.35, 19, 1.45, 6.45, 'open'], [19.95, 25.85, 0, 6.45, 'open']], { trim: 0x9a9d9d }); R2.front([]); door('High Point Climbing', R, 25.1);
}

function saltFactory(K, F) {
  // brick, red windows, porch and signs are in mcwest.js; the right half of the room goes on for two metres, up to the big windows
  const y = F.salt, R = new Room(K, { a: [-2069.7, -1584.9], b: [-2069.7, -1602.4], depth: 21, y, h: 4.4, top: 5.3, out: [PLAIN, 0xd9cfba], inn: [PLAIN, 0xd9cfba], back: [RED, 0x9a5a44], floor: [WOOD, 0x6a4a30], ceil: [PLAIN, 0x24282b] }), P = R.p.bind(R);
  R.front([[2.3, 4.4, 0, 2.4, 'open'], [7.9, 16.6, 0, 4.2, 'open']], { trim: 0x5c4030 }); door('Salt Factory Pub', R, 2.9); for (const [k, h, l] of [[WOOD, 0x6a4a30, [[7.6, -1.85, 0], [17.4, -1.85, 0], [17.4, 0, 0], [7.6, 0, 0]]], [PLAIN, 0x24282b, [[7.6, -1.85, 5.3], [7.6, 0, 5.3], [17.4, 0, 5.3], [17.4, -1.85, 5.3]]], [PLAIN, 0xd9cfba, [[7.7, -1.85, 0], [7.7, 0, 0], [7.7, 0, 5.3], [7.7, -1.85, 5.3]]], [PLAIN, 0xd9cfba, [[17.3, 0, 0], [17.3, -1.85, 0], [17.3, -1.85, 5.3], [17.3, 0, 5.3]]]]) K.T.face(k, h, l.map(p => P(...p)), l.map(p => p[0] === l[1][0] && p[0] === l[0][0] ? [p[1], p[2]] : [p[0], p[1]]), [0, 0, 0, 0], true); // what is inside: roomsalt.js
}

function daves(K, F) {
  // The outside is in mceast.js, and so is the inner side of the north wall, where the door is: the plain wall the room would put there (its third face) is left out, and floor and ceiling end at the real, slanting wall.
  const y = F.daves, G = [BATTEN, 0x3b4046], T = K.T, less = Object.create(T), via = Object.create(K); let nth = 0; less.face = function (...a) { if (++nth === 3) return; if (nth < 3) { const c = a[2][nth === 1 ? 3 : 1]; a[2][nth === 1 ? 3 : 1] = [-1821.2, c[1], -1686.9]; } T.face.apply(this, a); }; via.T = less; const R = new Room(via, { a: [-1869.7, -1687.4], b: [-1868.6, -1638], depth: 48.5, y, h: 5.6, top: 6.9, out: G, inn: [PLAIN, 0x23212e], floor: [FLAT, 0x23222c], ceil: [PLAIN, 0x0f0f13] }), P = R.p.bind(R); R.K = K;
  K.lid([[-1869.7, -1687.4], [-1819.8, -1687], [-1819.7, -1637.6], [-1868.6, -1638]], y + 7.6, 0xb9b7b0); R.front([[.4, 4.9, .25, 4.7, 'open'], [13.1, 23.9, .2, 4.7, 'open']], { top: 5.6 }); DOORS["Dave & Buster's"] = [-1857.2, -1692.4, -1857.2, -1684];
}

function perseus(K, F) {      // under Anthem House, on Stax Street; its front is drawn in mcsouth.js, like those of the four shops below
  const y = F.anthem, R = new Room(K, { a: [-2117, -1552.2], b: [-2133.8, -1552], depth: 14, y, h: 4.3, top: 5, out: [BRICK, 0x9a7a58], inn: [PLAIN, 0x5a5644], back: [PLAIN, 0x3d3a30], floor: [FLAT, 0x2a2a2a], ceil: [PLAIN, 0xb8b4a8] }); door('Perseus Sound Bar', R, 5.9);      // what stands inside is in roomperseus.js
}

function metronome(K, F) {
  const y = F.metro, X = -2043.1; { // Tupelo Honey on the corner
    const R = new Room(K, { a: [X, -1553.8], b: [X, -1536.4], depth: 17, y, h: 4.2, top: 4.6, out: [RED, 0x9a5238], inn: [PLAIN, 0xe8e2d2], back: [LAP, 0x7f94a0], floor: [WOOD, 0x9a744c], ceil: [PLAIN, 0x3a3d40] }); door('Tupelo Honey', R, 3.75); }      // furnished in roomtupelo.js
  { // Franklin Spice Works
    const R = new Room(K, { a: [X, -1531.6], b: [X, -1524.6], depth: 12, y, h: 4, top: 4.6, out: [PLAIN, 0xa9c4b0], inn: [PLAIN, 0xf0ebdd], floor: [WOOD, 0xa9855a], ceil: CREAM }); door('Franklin Spice Works', R, 3.62); }      // furnished in roomfranklin.js
  { // Barre3
    const R = new Room(K, { a: [X, -1523.8], b: [X, -1511.8], depth: 15, y, h: 4, top: 4.6, out: [PLAIN, 0xe6dcc6], inn: WHITE, floor: [WOOD, 0xc9a678], ceil: WHITE }); door('barre3', R, 4.57); }      // furnished in roombarre.js
  { // Maison Rose, further down where the building turns
    const u = [.5098, .8603], a = [-2019.06, -1456.92], b = [a[0] + u[0] * 9, a[1] + u[1] * 9], R = new Room(K, { a, b, depth: 10, y: F.maison, h: 4, top: 4.6, out: [RED, 0x9a5238], inn: [PLAIN, 0xf0dfdc], floor: [WOOD, 0xb9966a], ceil: WHITE }); door('Maison Rose', R, 4.65); }      // furnished in roommaison.js
}

// Each is a region of its own (midcitysquares.js): f(K, F).
export const SHOPS = [strip, blueOak, rei, highPoint, saltFactory, daves, perseus, metronome];
