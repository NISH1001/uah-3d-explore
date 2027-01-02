// The rooms of the Rocket Center's main building, as corners in the building's own measure (a eastward along it, b southward from the north front, metres; see src/places/rocket-center/museum.js).
// Walls after the museum's own visitor maps of spring and June 2026, laid over the mapped outline and the 2024 lidar (they agree to 1 to 3 m). Only shapes and names: the outside, the inside and the plan all read them.
const box = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
// the training hall stands askew: p along it from its south-west end, q across from its north-west side
export const T0 = [15.2, 89.1], E1 = [.865, -.502], E2 = [.502, .865], askew = (p, q) => [T0[0] + E1[0] * p + E2[0] * q, T0[1] + E1[1] * p + E2[1] * q], along = (a, b) => { const x = a - T0[0], y = b - T0[1]; return [x * E1[0] + y * E1[1], x * E2[0] + y * E2[1]]; };
const slant = (p0, p1, q0, q1) => [askew(p0, q0), askew(p1, q0), askew(p1, q1), askew(p0, q1)];
// Where the training hall begins, and the wall towards the exit hall on the other side.
const HALL0 = 5.4, WALL = 5;
// The diving tank stands between the training hall and the exit hall, half in each, and its white wall is a wall of both: middle, radius, and from where to where round it (degrees) it looks into which. Its lower round windows: how many round it (the first half a step from 0), their radius, the height of their middles over the lower floor, and which of them open into the exit hall.
export const POOL = { p: 9.2, q: 21.6, r: 4.8, exit: [245, 50], hall: [-108, 42], ports: 10, port: .36, sill: 2.2, seen: [234, 198, 162, 90] }, round = (a, r = POOL.r) => [POOL.p + Math.cos(a * Math.PI / 180) * r, POOL.q + Math.sin(a * Math.PI / 180) * r];
const arc = ([a, b], n) => Array.from({ length: n + 1 }, (_, i) => round(a + (b - a) * i / n));
// The exit hall, after a walk filmed in April 2026: on from the simulators one has the glass of the training hall on the left, then a slanting glass door, the tank and a white wall; on the right a high bay with the doors to the park, a dark wall, and the corner where the dining room opens and the corridor with the flags begins. Order and turns as filmed, sizes estimated.
export const EXIT = { side: -1.7, bay: [7.27, 19.7], high: 28.1, end: 33, back: 27.6, to: 14 }, DOOR = [[WALL, 15.5], round(245)];
const EXITS = [[EXIT.side, 7.1], [WALL, 7.1], DOOR[0], ...arc(POOL.exit, 26), [EXIT.to, 28], [EXIT.to, EXIT.end], [-4.7, EXIT.end], [-4.7, EXIT.back], [EXIT.side, EXIT.back], [EXIT.side, EXIT.bay[1]], [-4.7, EXIT.bay[1]], [-4.7, EXIT.bay[0]], [EXIT.side, EXIT.bay[0]]];
// The dining room: outer walls from the mapped outline. One comes in from the exit hall; how wide it opens there is a guess.
export const DINER = [[-12.4, 33.4], [1.5, 33.4], [1.5, 59.1], [-9.5, 59.1], [-9.5, 53.1], [-20.2, 53.1], [-20.2, 39.7], [-12.4, 39.7]];
// its windows: from, to, lower and upper edge
export const DINER_GLASS = [[[-20.2, 52.7], [-20.2, 46.4], .12, 3.9], [[-20.2, 45.6], [-20.2, 40.1], .12, 2.9], [[-10, 53.1], [-19.8, 53.1], .12, 3.9], [[-9.5, 58.7], [-9.5, 53.5], .12, 3.9], [[1, 59.1], [-9.1, 59.1], .12, 3.9]];
// three windows where one comes into the simulators, a red plate over each: from, to, lower and upper edge
export const SIMS_GLASS = [[[-2, 86.27], [-4.2, 86.22], .42, 2.55], [[-5.6, 85.63], [-6.9, 84.17], .42, 2.55], [[-7.4, 82.8], [-7.4, 80.5], .42, 2.55]];
// the windows where the corridor with the flags begins, in the building's east wall, and beside them one of the camp's dining hall
export const CORNER_GLASS = [[[66.9, 28.2], [66.9, 32.7], .1, 3.9], [[66.9, 33.45], [66.9, 35.6], 1.05, 3.9]];
export const DOME = { a: 48.9, b: 46.6, r: 12.2 };
// Everything beyond the tunnel lies a little higher than the tickets, for the tunnel climbs gently; three steps lead down again to the floor in the middle of the great hall.
// By how much is a guess: as many steps as there are, 15 cm each.
// The windows before the planetarium, which go back in steps along the north-east corner: sides of the lobby's outline, their foot and head over its floor, the edge between the white grid and the open iron above it; and the one that closes the end of the long hall [a, b from, b to].
export const LOBBY_GLASS = { sides: [0, 1, 2, 3, 4, 5, 6, 7], foot: .65, grid: 3.6, head: 4.12, end: [21.9, 26.55, 29.4] };
export const RAISE = .45, LOW = ['west', 'out', 'lobby', 'dome', 'planets', 'orbit'];
// the inflated room on that lower floor, which one walks into by a ramp from the north: its middle, half the width of its floor, foot and head of the ramp, its far end
export const POD = { a: -18.4, w: .75, b0: 60.4, b1: 64.05, b2: 67.4 };
// Two flights of steps lead to the raised passage in the west, one before the suits and one before the globe, as filmed in April 2026; in both northern corners a ramp runs down along the wall.
// that lower floor (it runs on to the south wall in the west), and its steps: [a0, a1, b0, b1], going down towards larger or smaller a. On the east they lie before the openings to the walkway; the last lead up from the long room
export const PIT = [-33, -3.6, 38.7, 72], NOOK = [-33, -14.4, 72, 75.9], STEPS = [{ r: [-33, -27.6, 38.7, 40.4], down: 1, ramp: 1 }, { r: [-33, -31.5, 45.3, 53.3], down: 1 }, { r: [-33, -31.5, 56.1, 62.9], down: 1 }, { r: [-9, -3.6, 38.7, 40.4], down: -1, ramp: 1 }, { r: [-4.9, -3.6, 42.2, 49.9], down: -1 }, { r: [-4.9, -3.6, 53.5, 62.2], down: -1 }, { r: [-14.3, -12.4, 33.3, 34.6], down: -1, south: 1 }, { r: [POD.a - POD.w, POD.a + POD.w, POD.b0, POD.b1], down: -1, south: 1, ramp: 1 }];
// from the long room up to the great hall, as the museum's map has it: three steps beside the theatre, and next to them a ramp along the wall with a landing at its head
export const RAMP = { a0: -10.4, a1: -1.8, b0: 32.9, b1: 34.6, top: -12.4 };
const rampY = (a, b) => a < RAMP.top ? RAISE * Math.min(1, Math.max(0, (b - 33.3) / 1.3)) : RAISE * Math.min(1, Math.max(0, (RAMP.a1 - a) / (RAMP.a1 - RAMP.a0)));
// the stair down to the restrooms, from the walkway west along the hall's south wall (the museum's map of 2024 has it there): a from its head to its landing, from there to its foot; heights over the floor of the tickets
export const WELL = { a: -.9, b0: 73, b1: 76.4, rest: [-4.2, -5.6], foot: -8.9, end: -9, low: -3, n: 11 };
export const wellY = a => { const m = (RAISE + WELL.low) / 2, f = (p, q, y0, y1) => y0 + (y1 - y0) * Math.min(1, Math.max(0, (a - p) / (q - p))); return a > WELL.rest[0] ? f(WELL.a, WELL.rest[0], RAISE, m) : f(WELL.rest[1], WELL.foot, m, WELL.low); };
// the front to the Rocket Park: s along it from the corner of the glass wing, t outwards; the recess with its two pairs of doors, the corners of the wings beside it
const F0 = [10, 95.9], FE = [.4997, .8662]; export const park = (s, t) => [F0[0] + FE[0] * s - FE[1] * t, F0[1] + FE[1] * s + FE[0] * t], parkBack = (a, b) => { const x = a - F0[0], y = b - F0[1]; return [x * FE[0] + y * FE[1], y * FE[0] - x * FE[1]]; };
export const GATES = [[7.5, 9.3], [11.8, 13.6]], PORCH = { s: 21, t: -3.2, out: 2.6, wing: [[-1.1, 86.6], [5.7, 98.3], [10, 95.9]], right: [[20.5, 114.1], [16.3, 116.4], [23.9, 129.6]] };
// height before the doors over the floor of the tickets, or undefined elsewhere
export const porchY = (a, b, e = 0) => { const [s, t] = parkBack(a, b); return s > -e && s < PORCH.s + e && t > PORCH.t && t < PORCH.out + e ? RAISE + .24 * Math.min(1, Math.max(0, (t + 2.9) / 4.5)) : undefined; };
const rim = (n, w) => { const l = []; for (let i = 0; i <= n; i++) { const t = Math.PI + w + (2 * Math.PI - 2 * w) * i / n; l.push([DOME.a + Math.cos(t) * DOME.r, DOME.b + Math.sin(t) * DOME.r]); } return l; };
// id, name on the wall, corners, height inside, wall colour, floor colour
export const ROOMS = [
  { id: 'west', name: '', poly: box(-32.6, -28.85, 23.9, 34.5), h: 4.2, wall: 0xaebdc4, floor: 0x8f8d88 },
  { id: 'theater', name: 'Discovery Theater', poly: [[-28.5, 28.4], [-21.9, 28.4], [-21.9, 23.9], [-15.1, 23.9], [-15.1, 34.5], [-28.5, 34.5]], h: 3.9, wall: 0x2b3140, floor: 0x3a3f4a },
  { id: 'planets', name: '', poly: box(-26.8, -22.2, 23.9, 28.1), h: 3.8, wall: 0x121319, floor: 0x8a7f6c },
  { id: 'bend', name: '', poly: box(-37.1, -28.9, 34.9, 38.1), h: 3.5, wall: 0x2c6f9c, floor: 0x8f8d88 },
  { id: 'great', name: 'Dare to Explore: Frontiers of Space', poly: [[-28.5, 34.9], [-.8, 34.9], [-.8, 72.4], [-14.4, 72.4], [-14.4, 75.9], [-33, 75.9], [-33, 65.6], [-37.1, 65.6], [-37.1, 38.5], [-28.5, 38.5]], h: 11.2, wall: 0xa9a499, floor: 0x8b877e },
  { id: 'out', name: '', poly: box(-9, -.9, 73, 76.4), h: 3.65, wall: 0x9a948a, floor: 0x77736b },
  { id: 'craze', name: 'Space Craze', poly: box(-51.3, -37.5, 34.9, 47.8), h: 5.6, wall: 0x0c0e14, floor: 0x7a664a },
  { id: 'mars', name: 'Discovering Mars', poly: box(-53, -37.5, 48.3, 65.4), h: 4.12, wall: 0x2b2826, floor: 0x43463e },
  { id: 'walk', name: '', poly: box(-.4, 3.5, 34.9, 76.9), h: 6.9, wall: 0x9a948a, floor: 0x84786a },      // the walkway beside the hall
  { id: 'spark', name: 'Kids’ play area', poly: box(3.9, 8.2, 35.3, 45.5), h: 3.9, wall: 0xdedbd2, floor: 0x8c8a84 },
  { id: 'weather', name: 'How We Know the Weather', poly: [[-50.9, 66], [-33.3, 66], [-33.3, 71.8], [-37.5, 71.8], [-37.5, 76.8], [-50.9, 76.8]], h: 5.6, wall: 0x6d6a72, floor: 0x5a5850 },
  { id: 'lab', name: 'Spark!Lab', poly: [[3.9, 45.9], [8.2, 45.9], [8.2, 47.7], [10.6, 47.7], [10.6, 65], [3.9, 65]], h: 3.9, wall: 0xdedbd2, floor: 0x5c5b5a },
  { id: 'hyper', name: 'HyperShip', poly: box(3.9, 8.2, 67.5, 76.6), h: 6.9, wall: 0x59637a, floor: 0x6c6e75 },
  { id: 'sims', name: 'Simulators', poly: [[-.4, 77.3], [11.8, 77.3], [13.1, 79.6], [18.4, 76.6], [20, 79.4], [25.2, 76.4], [26.8, 79.1], [32, 76.1], [32.8, 77.8], askew(WALL, -.75), askew(WALL, 7.1), askew(EXIT.side, 7.1), askew(EXIT.side, 3.02), park(-.25, -.25), [5.55, 97.8], [-.9, 86.3], [-5.1, 86.2], [-7.4, 83.6], [-7.4, 79.8], [-.4, 79.8]], h: 3.9, wall: 0x54708f, floor: 0x74767c, glass: [9, 13, 14, 15, 16, 17] },      // glass: which of its walls are
  // behind the simulators: the exit hall, the corridor with the flags round its corner, and the dining room
  { id: 'exit', name: 'Rocket Park', poly: EXITS.map(q => askew(...q)), h: 5.6, wall: 0xb9b2a4, floor: 0x77736b },
  { id: 'flags', name: '', poly: [[14.4, 28], [56.4, 28], [56.4, 27.72], [66.9, 27.72], [66.9, 33], [14.4, 33]].map(q => askew(...q)), h: 5.4, wall: 0xb9a98c, floor: 0x9a8f79 },
  { id: 'dining', name: 'Galaxy Grill', poly: DINER.map(q => askew(...q)), h: 5.6, wall: 0xc9c6bd, floor: 0x55565a },
  { id: 'orbit', name: 'Mission Center Complex', poly: [[HALL0, .4], [66.8, .4], [66.8, 27.6], [14.4, 27.6], ...arc([POOL.hall[1], POOL.hall[0]], 24), [HALL0, 15.3]].map(q => askew(...q)), h: 10.95, wall: 0x0c0d10, floor: 0x857f74, glass: [29] },      // the training hall: control room, tank and space station under one roof
  { id: 'lobby', name: 'Planetarium', poly: [[22.4, 29.8], [23.7, 29.8], [23.7, 31.7], [26.1, 31.7], [26.1, 33.7], [28.3, 33.7], [28.3, 35.8], [31.3, 35.8], [31.3, 39.7], [36.4, 39.7], [36.4, 54.3], [31.3, 54.3], [31.3, 57.9], [21.6, 57.9], [21.6, 38], [22.4, 38]], h: 4.2, wall: 0x444c86, floor: 0x666b88 },
  { id: 'dome', name: 'INTUITIVE Planetarium', poly: rim(40, .2), h: 4.6, wall: 0x14161f, floor: 0x2a2c38 },
];
// the hall's glass in the south, after public pictures of 2025: a pair of doors with glass over it, windows east of it, more in the wall that stands further back. [a from, a to, b, foot, head], over FLOOR; where along the wall each stands is good to about three metres
export const SOUTH = { a0: -22.5, a1: -20, h: 2.3, top: 5.05, glass: [[-22.5, -20, 75.9, 2.3, 5.05], [-19.7, -14.7, 75.9, .45, 5.05], [-14.1, -9.2, 72.4, 1.4, 5.05]] };
// openings, each a line across the way: the walls on both sides of it give way; mute: no plate over it
export const GAPS = [
  { p: [-32.56, 23.75], q: [-28.89, 23.75], h: 3.72, bare: true }, { p: [-32, 34.7], q: [-29.4, 34.7], h: 2.6 }, { p: [-37.3, 35.5], q: [-37.3, 37.8], h: 2.5 },      // the tunnel, then right into Space Craze
  { p: [-37.3, 42.8], q: [-37.3, 46.2], h: 2.8 }, { p: [-37.3, 56], q: [-37.3, 58.8], h: 2.9 }, { p: [-36.6, 65.8], q: [-33.6, 65.8], h: 2.9 },      // out of it to the raised way along the great hall; Mars has this one door; the way ends at the weather
  { p: [-24.2, 34.7], q: [-21.8, 34.7], h: 2.4 }, { p: [-26.4, 23.75], q: [-22.6, 23.75], h: 2.9 }, { p: [-14.2, 34.7], q: [-10.5, 34.7], h: 2.8 },      // the theatre; the little room with the planets, open to the tickets; steps and ramp up from the long room
  { p: [-.6, 35.2], q: [-.6, 38.2], h: 3.2 }, { p: [-.6, 39.4], q: [-.6, 50], h: 6.3 }, { p: [-.6, 53.4], q: [-.6, 62], h: 6.3 }, { p: [-.6, 64.6], q: [-.6, 71.5], h: 6.3 },      // from the hall to the walkway beside it: at the head of the ramp, over two wide flights of steps, and a last one closed by a rail (walkroom.js), all nearly as high as the walkway
  { p: [3.7, 40.2], q: [3.7, 45.2], h: 3 }, { p: [3.7, 46.2], q: [3.7, 64.7], h: 3 }, { p: [3.7, 67.6], q: [3.7, 76.5], h: 6.8 },      // the open fronts of the play area, Spark!Lab and HyperShip
  { p: [-.1, 77.1], q: [3.2, 77.1], h: 3.4 }, { p: [-.6, 73], q: [-.6, 76.1], h: 3.2 },      // the walkway ends in the hall of the simulators; before that the stair to the restrooms on the right
  { p: askew(5.8, -.2), q: askew(8.7, -.2), h: 3, mute: true },      // the gate from the simulators into the training hall
  { p: askew(5.43, 15.6), q: askew(7.01, 16.87), h: 2.3, mute: true },      // the glass door beside the tank
  { p: park(4, -3.12), q: park(16.4, -3.12), h: 3.7 },      // the glass front to the Rocket Park, with its two pairs of doors
  { p: askew(EXIT.side, 7.1), q: askew(WALL, 7.1), h: 3.88, bare: true }, { p: askew(EXIT.to + .2, 28), q: askew(EXIT.to + .2, EXIT.end), h: 5.4, bare: true },      // from the simulators into the exit hall, and from there into the corridor, all open
  { p: askew(-4.3, 33.2), q: askew(1.3, 33.2), h: 3.1 }, { p: askew(61.5, 27.7), q: askew(66.8, 27.7), h: 5, mute: true, bare: true }, { p: askew(56.57, 27.7), q: askew(61.5, 27.7), h: 5, mute: true, bare: true, sight: true },      // into the dining room; at the corridor's far end into the training hall, first open, then beside the ramp over a rail (sight: one only looks through)
  { p: [SOUTH.a0, 76.05], q: [SOUTH.a1, 76.05], h: SOUTH.h },      // out of the sunken middle of the hall to the head of the ramp from the park
  { p: [22.15, 29.9], q: [22.15, 34.4], h: 3 }, { p: [36.6, 44.8], q: [36.6, 48.4], h: 2.7 },
];
// The training hall, in its own measure (p along, q across). Order and turns are those of a walk through it in April 2026, sizes are estimates.
// One comes in on a level with the simulators, on an upper floor: past the control room to the diving tank, there left up a ramp into the station's first cabin, on into the joint under the cupola, right through the laboratory, and out onto a dark walkway along the hall's right side, with a round bay in its rail. At its end a ramp leads down into the light, where the corridor of flags begins.
export const TRAIN = { booth: [8.8, 16.5, 5.2, 12.8], upper: [HALL0, 17, .4, 17.1], ramp: [17, 21, 12.6, 14.4], head: [21, 23.1, 12.6, 14.9], food: [23, 32.05, 13, 15], node: [33.8, 14, 1.75], lab: [32.82, 34.78, 15.7, 24.9], along: [32.4, 54, 24.8, 27.6], bay: [48.5, 24.8, 3], down: [54, 59, 24.8, 27.6], light: [59, 66.8, 22, 27.6], high: .95, windows: [33, 54] };
const slide = f => Math.min(1, Math.max(0, f)), sloping = (p0, p1, y0, y1) => p => y0 + (y1 - y0) * slide((p - p0) / (p1 - p0));
export const ascent = sloping(TRAIN.ramp[0], TRAIN.ramp[1], RAISE, TRAIN.high), descent = sloping(TRAIN.down[0], TRAIN.down[1], TRAIN.high, RAISE);
export function hallY(p, q) {
  const T = TRAIN, [x, z, n] = T.node, [u, v, r] = T.bay; if (on(T.ramp, p, q)) return ascent(p); if (on(T.down, p, q)) return descent(p); if (on(T.head, p, q) || on(T.food, p, q) || on(T.lab, p, q) || on(T.along, p, q) || Math.abs(p - x) < n && Math.abs(q - z) < n || q <= v && Math.hypot(p - u, q - v) < r) return T.high;
  // the tank's own ground counts as high: the exit hall's floor has its corners on that circle, and one low corner would make it slope
  if (Math.hypot(p - POOL.p, q - POOL.q) < POOL.r + .03) return RAISE;
  return p < T.upper[1] && q < T.upper[3] || p > T.light[0] && q > T.light[2] ? RAISE : 0;
}
const own = f => (a, b) => f(...along(a, b)), aslant = ([p0, p1, q0, q1]) => slant(p0, p1, q0, q1), NODE = TRAIN.node;
const TRAINFLOORS = [[[[TRAIN.upper[1], .4], [66.8, .4], [66.8, 27.6], [14.4, 27.6], ...arc([POOL.hall[1], -72], 16), [TRAIN.upper[1], 17]].map(q => askew(...q)), () => 0], [slant(5.8, 13.8, -1, .5), () => RAISE], [slant(4.9, 5.5, 1, 6.7), () => RAISE], [aslant(TRAIN.upper), () => RAISE], [aslant(TRAIN.ramp), own(ascent)], [aslant(TRAIN.down), own(descent)], [aslant(TRAIN.light), () => RAISE],
  ...[TRAIN.head, TRAIN.food, TRAIN.lab, TRAIN.along, [NODE[0] - NODE[2], NODE[0] + NODE[2], NODE[1] - NODE[2], NODE[1] + NODE[2]]].map(r => [aslant(r), () => TRAIN.high]), [Array.from({ length: 17 }, (_, i) => askew(TRAIN.bay[0] - Math.cos(i / 16 * Math.PI) * TRAIN.bay[2], TRAIN.bay[1] - Math.sin(i / 16 * Math.PI) * TRAIN.bay[2])), () => TRAIN.high]];
// (The lower floor ends where the upper one, the tank and the exit hall begin: under a floor there must be no second one, or somebody could end up between them.)
// the parts of the floor: [corners, height at (a, b)]
export const FLOORS = [...TRAINFLOORS, ...ROOMS.filter(r => r.id !== 'great' && r.id !== 'out' && r.id !== 'orbit').map(r => [r.poly, roomY]), [box(-1, -.1, 73, 76.1), () => RAISE], ...[[WELL.rest[0], WELL.a], [WELL.rest[1], WELL.rest[0]], [WELL.foot, WELL.rest[1]], [WELL.end, WELL.foot]].map(([p, q]) => [box(p, q, WELL.b0, WELL.b1), wellY]), [box(RAMP.top, RAMP.a0, RAMP.b0, RAMP.b1), rampY], [box(RAMP.a0, RAMP.a1, RAMP.b0, RAMP.b1), rampY], ...[box(-37.1, PIT[0], 38.5, 65.6), box(-28.5, -.8, 34.9, PIT[2]), box(PIT[1], -.8, PIT[2], 72.4), box(NOOK[1], PIT[1], PIT[3], 72.4)].map(l => [l, () => RAISE]), ...[PIT, NOOK].map(r => [box(...r), () => 0]), [box(POD.a - POD.w, POD.a + POD.w, POD.b1, POD.b2), () => RAISE], ...GAPS.filter(g => !g.sight).map(({ p, q }) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[1] - p[1]) / L * .5, y = (p[0] - q[0]) / L * .5; return [[[p[0] - x, p[1] - y], [q[0] - x, q[1] - y], [q[0] + x, q[1] + y], [p[0] + x, p[1] + y]], roomY]; })];
// where a room is higher than the low roof, that roof has a hole (the middle hall's a little wider than the hall: through its windows the roof is drawn too, and its edge would show on the walls)
export const TOP = [[-37.15, 38.25], [-.75, 38.25], [-.75, 72.45], [-14.35, 72.45], [-14.35, 75.95], [-33.05, 75.95], [-33.05, 65.65], [-37.15, 65.65]];      // the upper roof is open only over the hall
export const HIGH = [[[-37.15, 38.25], [-.75, 38.25], [-.75, 34.8], [3.6, 34.8], [3.6, 67.4], [8.3, 67.4], [8.3, 76.7], [3.6, 76.7], [3.6, 77], [-.75, 77], [-.75, 72.45], [-14.35, 72.45], [-14.35, 75.95], [-33.05, 75.95], [-33.05, 65.65], [-37.15, 65.65]], box(-51.4, -37.4, 34.8, 47.9), box(-53.1, -37.4, 48.26, 65.5), [[-51, 65.9], [-33.2, 65.9], [-33.2, 71.9], [-37.4, 71.9], [-37.4, 76.9], [-51, 76.9]], slant(HALL0 - .02, 66.82, .38, 27.62), Array.from({ length: 28 }, (_, i) => [DOME.a + Math.cos(i / 28 * 2 * Math.PI) * 11.3, DOME.b + Math.sin(i / 28 * 2 * Math.PI) * 11.3]), [[.4, .4], [26.5, .4], [26.5, 7.9], [24, 7.9], [24, 17.7], [26.5, 17.7], [26.5, 24.1], [.4, 24.1]], slant(-4.72, .2, 7.25, 19.72), [[-4.72, 27.6202], [67.15, 27.6202], [67.15, 45.1], [49.4, 45.1], [49.4, 39.02], [36.2, 39.02], [36.2, 33.02], [-4.72, 33.02]].map(q => askew(...q)), [[-12.42, 33.38], [1.52, 33.38], [1.52, 59.12], [-9.52, 59.12], [-9.52, 53.12], [-20.22, 53.12], [-20.22, 39.68], [-12.42, 39.68]].map(q => askew(...q))];
const within = (l, a, b) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [x, y] = l[i], [u, v] = l[j]; if (y > b !== v > b && a < (u - x) * (b - y) / (v - y) + x) c = !c; } return c; };
const across = ({ p, q }, a, b, e = .55) => { const x = q[0] - p[0], y = q[1] - p[1], L = Math.hypot(x, y), s = ((a - p[0]) * x + (b - p[1]) * y) / L, t = ((a - p[0]) * y - (b - p[1]) * x) / L; return s > 0 && s < L && Math.abs(t) < e; }, on = ([a0, a1, b0, b1], a, b) => a > a0 && a < a1 && b > b0 && b < b1;
export const roomAt = (a, b) => ROOMS.find(r => within(r.poly, a, b));
export const inRooms = (a, b) => a > -54 && a < 92 && b > 23.4 && b < 150 && (!!roomAt(a, b) || a > -14.4 && a < RAMP.a1 && b > RAMP.b0 && b < 34.9 || GAPS.some(g => !g.sight && across(g, a, b)));
// height of the floor over that of the ticket room
export function roomY(a, b) {
  if (b > 75.8 && a > SOUTH.a0 - .1 && a < SOUTH.a1 + .1) return 0;
  if (b < 23.9 && a > -27) return 0;
  if (a > 14 && b > 54) { const [p, q] = along(a, b); if (p > HALL0 - .1 && p < 66.9 && q > .3 && q < 27.7 && !within(EXITS, p, q)) return hallY(p, q); }
  if (a > -14.4 && a < RAMP.a1 && b > RAMP.b0 && b < 34.95) return rampY(a, b); if (a > 11.5 && b < 60 || b < 23.6 || b < 34.8 && a > -14.7 || b < 28.2 && a > -27 && a < -22) return 0; if (a < -28.7 && b < 34.8) return RAISE * Math.min(1, (b - 23.6) / 11.1); if (a > -14.4 && a < -.85 && b > 72.7 && b < 76.7) return a < WELL.end - .1 ? 0 : wellY(a);
  for (const { r, down, south } of STEPS) if (on(r, a, b)) { const f = south ? (b - r[2]) / (r[3] - r[2]) : (a - r[0]) / (r[1] - r[0]); return RAISE * (down > 0 ? 1 - f : f); } return (on(PIT, a, b) || on(NOOK, a, b)) && !on([POD.a - POD.w, POD.a + POD.w, POD.b1 - .001, POD.b2], a, b) ? 0 : RAISE;
}
