// The rooms of the Rocket Center's main building, as corners in the building's own measure (a eastward along it, b southward from the north front, metres; see src/museum.js).
// Walls after the museum's own visitor map of spring 2026, laid over the mapped outline and the 2024 lidar (they agree to 1 to 3 m). Only shapes and names: the outside, the inside and the plan all read them.
const box = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
// the training hall stands askew: p along it from its south-west end, q across from its north-west side
export const T0 = [15.2, 89.1], E1 = [.865, -.502], E2 = [.502, .865], askew = (p, q) => [T0[0] + E1[0] * p + E2[0] * q, T0[1] + E1[1] * p + E2[1] * q], along = (a, b) => { const x = a - T0[0], y = b - T0[1]; return [x * E1[0] + y * E1[1], x * E2[0] + y * E2[1]]; };
const slant = (p0, p1, q0, q1) => [askew(p0, q0), askew(p1, q0), askew(p1, q1), askew(p0, q1)];
export const DOME = { a: 48.9, b: 46.6, r: 12.2 }, SUNK = .75;
// the sunken middle of the great hall, and its steps: [a0, a1, b0, b1], going down towards larger or smaller a
export const PIT = [-33, -6.6, 38.2, 72], STEPS = [{ r: [-33, -31.2, 39, 43], down: 1 }, { r: [-33, -31.2, 55, 65], down: 1 }, { r: [-8.4, -6.6, 40, 49], down: -1 }, { r: [-8.4, -6.6, 53, 62], down: -1 }];
// the door to the park
export const SOUTH = { a: -11.2, b: 79.5, w: 3, h: 2.5 };
const rim = (n, w) => { const l = []; for (let i = 0; i <= n; i++) { const t = Math.PI + w + (2 * Math.PI - 2 * w) * i / n; l.push([DOME.a + Math.cos(t) * DOME.r, DOME.b + Math.sin(t) * DOME.r]); } return l; };
// id, name on the wall, corners, height inside, wall colour, floor colour
export const ROOMS = [
  { id: 'west', name: '', poly: box(-32.6, -29.3, 23.9, 34.5), h: 4, wall: 0x8f887a, floor: 0x6d6a64 },
  { id: 'theater', name: 'Discovery Theater', poly: box(-28.9, -15.1, 23.9, 34.5), h: 6, wall: 0x2b3140, floor: 0x3a3f4a },
  { id: 'great', name: 'Dare to Explore: Frontiers of Space', poly: [[-37.1, 34.9], [-.8, 34.9], [-.8, 72.4], [-14.4, 72.4], [-14.4, 75.9], [-37.1, 75.9]], h: 11.6, wall: 0xa9a499, floor: 0x8b877e },
  { id: 'out', name: '', poly: box(-14.1, -.9, 73, 79.2), h: 4, wall: 0x4a525c, floor: 0x77736b },
  { id: 'craze', name: 'Space Craze', poly: box(-51.3, -37.5, 34.9, 47.8), h: 4.2, wall: 0x23344f, floor: 0x3a3d44 },
  { id: 'mars', name: 'Discovering Mars', poly: box(-53, -43.3, 48.3, 65.5), h: 4.12, wall: 0x2b2826, floor: 0x5b5349 },
  { id: 'marsdoor', name: '', poly: box(-42.9, -37.5, 48.3, 51.6), h: 4.12, wall: 0x2b2826, floor: 0x5b5349 },
  { id: 'suits', name: 'Spacesuits', poly: box(-42.9, -37.5, 52, 65.5), h: 4.2, wall: 0x34363d, floor: 0x77736b },
  { id: 'spark', name: 'Kids\u2019 play area', poly: box(-.4, 8.2, 34.9, 47), h: 4.2, wall: 0xd9b24a, floor: 0x8c8a84 },
  { id: 'weather', name: 'How We Know the Weather', poly: box(-50.9, -37.5, 66, 79), h: 4.2, wall: 0x2f6f95, floor: 0x55616a },
  { id: 'hyper', name: 'HyperShip', poly: box(-.4, 10.8, 47.6, 65.8), h: 4.2, wall: 0x59637a, floor: 0x6c6e75 },
  { id: 'sims', name: 'Simulators', poly: [[-.4, 66.4], [8.3, 66.4], [8.3, 77.3], [11.8, 77.3], [13.1, 79.6], [18.4, 76.6], [20, 79.4], [25.2, 76.4], [26.8, 79.1], [32, 76.1], [32.8, 77.8], [14.4, 88.7], [27.6, 111.6], [20.4, 113.5], [10.1, 96.2], [5.8, 98], [-.9, 86.3], [-5.1, 86.2], [-7.4, 83.6], [-7.4, 79.8], [-.4, 79.8]], h: 4.2, wall: 0x54708f, floor: 0x74767c },
  { id: 'orbit', name: 'ISS: Science on Orbit', poly: slant(.4, 30, .4, 14.6), h: 6, wall: 0x2b2f39, floor: 0x5c626d },
  { id: 'tank', name: 'Underwater Astronaut Trainer', poly: slant(.4, 30, 15, 27.6), h: 9, wall: 0x4d7f9c, floor: 0x83878a },
  { id: 'iss', name: 'International Space Station', poly: slant(30.4, 66.8, 15, 27.6), h: 10.5, wall: 0x303238, floor: 0x94979a },
  { id: 'camp', name: 'Mission Center Complex', poly: slant(30.4, 66.8, .4, 14.6), h: 10.5, wall: 0x3b414c, floor: 0x7c8085 },
  { id: 'lobby', name: 'Planetarium', poly: [[22.4, 29.8], [23.7, 29.8], [23.7, 31.7], [26.1, 31.7], [26.1, 33.7], [28.3, 33.7], [28.3, 35.8], [31.3, 35.8], [31.3, 39.7], [36.4, 39.7], [36.4, 54.3], [31.3, 54.3], [31.3, 57.9], [21.6, 57.9], [21.6, 38], [22.4, 38]], h: 4.2, wall: 0x444c86, floor: 0x666b88 },
  { id: 'dome', name: 'INTUITIVE Planetarium', poly: rim(40, .2), h: 4.6, wall: 0x14161f, floor: 0x2a2c38 },
];
// openings, each a line across the way: the walls on both sides of it give way
export const GAPS = [
  { p: [-32.3, 23.75], q: [-29.6, 23.75], h: 2.9 }, { p: [-32.4, 34.7], q: [-29.5, 34.7], h: 2.9 }, { p: [-29.1, 26], q: [-29.1, 28.2], h: 2.4 }, { p: [-24.2, 34.7], q: [-21.8, 34.7], h: 2.4 },      // the west passage, the theatre
  { p: [-14.1, 34.7], q: [-10.7, 34.7], h: 2.8 },       // from the gallery of Mars into the great hall
  { p: [-37.3, 35.6], q: [-37.3, 39.4], h: 2.7 }, { p: [-37.3, 42.8], q: [-37.3, 46.2], h: 2.8 }, { p: [-37.3, 48.6], q: [-37.3, 51.3], h: 2.9 }, { p: [-43.1, 48.6], q: [-43.1, 51.3], h: 2.9 }, { p: [-37.3, 54], q: [-37.3, 65], h: 3.6 }, { p: [-46.4, 65.75], q: [-43.7, 65.75], h: 2.7 }, { p: [-37.3, 67], q: [-37.3, 71.4], h: 2.9 },
  { p: [-.6, 38.4], q: [-.6, 42.6], h: 2.8 }, { p: [-.6, 49.6], q: [-.6, 62.6], h: 3.4 }, { p: [-.6, 67], q: [-.6, 72], h: 3.4 }, { p: [1.6, 66.1], q: [6, 66.1], h: 3 },
  { p: [-13.6, 72.7], q: [-1.6, 72.7], h: 3.2 },
  { p: askew(.1, 4), q: askew(.1, 8), h: 3 }, { p: askew(.1, 17), q: askew(.1, 21), h: 3 }, { p: askew(16, 14.8), q: askew(21, 14.8), h: 3 }, { p: askew(30.2, 18), q: askew(30.2, 24), h: 4 }, { p: askew(44, 14.8), q: askew(52, 14.8), h: 3.4 },
  { p: [22.15, 30.4], q: [22.15, 34.2], h: 2.9 }, { p: [36.6, 44.8], q: [36.6, 48.4], h: 2.7 },
];
// the parts of the floor, level each: [corners, height]
export const FLOORS = [...ROOMS.filter(r => r.id !== 'great').map(r => [r.poly, 0]), [box(-37.1, PIT[0], 34.9, 75.9), 0], [box(PIT[0], -.8, 34.9, PIT[2]), 0], [box(PIT[1], -.8, PIT[2], 72.4), 0], [box(PIT[0], -14.4, PIT[3], 75.9), 0], [box(-14.4, PIT[1], PIT[3], 72.4), 0], [box(...PIT), -SUNK], ...GAPS.map(({ p, q }) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[1] - p[1]) / L * .5, y = (p[0] - q[0]) / L * .5; return [[[p[0] - x, p[1] - y], [q[0] - x, q[1] - y], [q[0] + x, q[1] + y], [p[0] + x, p[1] + y]], 0]; })];
// where a room is higher than the low roof, that roof has a hole
export const HIGH = [[[-37, 38.4], [-.9, 38.4], [-.9, 72.3], [-14.5, 72.3], [-14.5, 75.8], [-37, 75.8]], slant(.5, 66.6, .5, 27.4), Array.from({ length: 28 }, (_, i) => [DOME.a + Math.cos(i / 28 * 2 * Math.PI) * 11.3, DOME.b + Math.sin(i / 28 * 2 * Math.PI) * 11.3])];
const within = (l, a, b) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [x, y] = l[i], [u, v] = l[j]; if (y > b !== v > b && a < (u - x) * (b - y) / (v - y) + x) c = !c; } return c; };
const across = ({ p, q }, a, b, e = .55) => { const x = q[0] - p[0], y = q[1] - p[1], L = Math.hypot(x, y), s = ((a - p[0]) * x + (b - p[1]) * y) / L, t = ((a - p[0]) * y - (b - p[1]) * x) / L; return s > 0 && s < L && Math.abs(t) < e; }, on = ([a0, a1, b0, b1], a, b) => a > a0 && a < a1 && b > b0 && b < b1;
export const roomAt = (a, b) => ROOMS.find(r => within(r.poly, a, b));
export const inRooms = (a, b) => a > -54 && a < 90 && b > 23.4 && b < 116 && (!!roomAt(a, b) || GAPS.some(g => across(g, a, b)) || Math.abs(a - SOUTH.a) < SOUTH.w / 2 && b > 79 && b < 79.9);
// height of the floor over that of the entrance
export function roomY(a, b) {
  for (const s of STEPS) if (on(s.r, a, b)) { const f = (a - s.r[0]) / (s.r[1] - s.r[0]); return -SUNK * (s.down > 0 ? f : 1 - f); } return on(PIT, a, b) ? -SUNK : 0;
}
