import { MATT, PAINT, METAL, GLOW, CONCRETE } from './hallmesh.js';
import { INK } from './litroom.js';
import { linings } from './doorways.js';
import { RAISE, WELL } from './museumrooms.js';

// The stair from the walkway beside the great hall down to the restrooms, west along the hall's south wall: bare concrete, two flights with a landing between them, round rails on both walls, a ceiling that goes down with it. At its foot the passage under the building goes on (restrooms.js).
// That it lies here, narrow and shut to the south, is on the museum's map of 2024; how deep it goes, its landing, rails and lamps are guessed. The light was worked out once (tools/bake_room.mjs, src/places/rocket-center/litroom.js): nothing here may depend on the device or on the width of lettering.
const { a: A1, b0: B0, b1: B1, rest: [R0, R1], foot: FOOT, end: A0, low: LOW, n: N } = WELL, TOP = 3.65, END = -.3, BEND = -1.6, ALU = 0xc3c7ca, DARK = 0x3b3a38, WALL = 0x9a948a, W = B1 - B0, M0 = (B0 + B1) / 2, RISE = (RAISE - LOW) / (2 * N), MID = (RAISE + LOW) / 2, WARM = [1, .9, .76];
const over = a => a > BEND ? TOP : END + (TOP - END) * (a - A0) / (BEND - A0), LAMPS = [-1.3, -3.4, -5.4, -7.6];
export const OUT = { name: 'out', box: [[A0, LOW, B0], [A1, TOP, B1]], mid: [-4.9, .4, M0], bright: 1.65, wall: 1, air: .02, lamps: () => LAMPS.map(a => [[a, over(a) - .2, M0], [a - .2, LOW, M0], 240, 100, .16, WARM]), glow: LAMPS.map(a => ({ at: [a, over(a) - 1.9, M0], size: [1.6, 2.6], to: [a, 9, M0], watts: 42, color: [1, .92, .82] })) };
export function out(M, { block }) {
  // each step at the height the feet have in its middle, so the first one is half as deep
  const line = [[A1, RAISE]]; for (const [from, y] of [[A1, RAISE], [R1, MID]]) for (let i = 0; i < N; i++) { const w = (A1 - R0) / N, a = from - (i + .5) * w, h = y - i * RISE; line.push([a, h], [a, h - RISE]); } line.push([A0, LOW]);
  for (let i = 1; i < line.length; i++) { const [a, h] = line[i - 1], [c, k] = line[i]; if (a === c) M.quad([a, h, B0], [a, h, B1], [a, k, B1], [a, k, B0], 0x8d877d, CONCRETE); else { M.quad([c, h, B0], [a, h, B0], [a, h, B1], [c, h, B1], 0x857f74, CONCRETE); if (h > LOW + .01) M.box(.05, .006, W - .16, c + .045, h, M0, DARK, MATT); } }
  // walls between the line of the steps and the ceiling, in pieces that end where either bends
  const cut = [A1, BEND, R0, R1, FOOT, A0], foot = a => a > R0 ? RAISE - (A1 - a) / (A1 - R0) * (RAISE - MID) : a > R1 ? MID : a > FOOT ? MID - (R1 - a) / (R1 - FOOT) * (MID - LOW) : LOW;
  for (let i = 1; i < cut.length; i++) { const p = cut[i], q = cut[i - 1], n = Math.ceil((q - p) / 1.7); for (let j = 0; j < n; j++) { const u = p + (q - p) * j / n, v = p + (q - p) * (j + 1) / n, d = .1; M.quad([u, over(u), B0], [v, over(v), B0], [v, foot(v) - d, B0], [u, foot(u) - d, B0], WALL, CONCRETE); M.quad([v, over(v), B1], [u, over(u), B1], [u, foot(u) - d, B1], [v, foot(v) - d, B1], WALL, CONCRETE); M.quad([u, over(u), B1], [v, over(v), B1], [v, over(v), B0], [u, over(u), B0], 0x8d877d, CONCRETE); } }
  M.quad([A1, TOP, 76.1], [A1, TOP, B1], [A1, RAISE, B1], [A1, RAISE, 76.1], WALL, CONCRETE);
  // a round rail on each wall, on brackets, level at the landing
  for (const [z, e] of [[B0 + .09, -1], [B1 - .09, 1]]) { M.pipe([A1 - .1, R0, R1, FOOT, A0 + .12].map(a => [a, foot(a) + .92, z]), .022, ALU, METAL, 10); for (let i = 0; i < 7; i++) { const a = A1 - .4 - i * 1.22; M.tube([a, foot(a) + .9, z], [a, foot(a) + .84, z + e * .09], .009, ALU, METAL, 6); } }
  for (const a of LAMPS) { const y = over(a); M.box(.9, .07, .24, a, y - .13, M0, 0xd8d5cc, PAINT); M.box(.82, .006, .18, a, y - .137, M0, 0xffe9c8, GLOW); }
  for (const z of [B0 - .1, B1 + .1]) block(A1 - A0, TOP - LOW + .2, .2, (A0 + A1) / 2, LOW - .2, z); block(.2, 3, .5, A1 + .1, RAISE, 76.36);
}
