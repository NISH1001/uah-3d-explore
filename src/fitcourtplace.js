// Where the Fitness Court lies and what on it one can train on: shared by its shapes (fitcourt.js) and its exercises (fitcourtmoves.js).
import { WIDE } from './fitcourtart.js';

// The middle of the foot of the wall on the map, and how the court is turned: whoever faces the wall looks 22 degrees north of east.
export const O = [-2247.66, -1387.08], TURN = -1.1917, C = Math.cos(TURN), S = Math.sin(TURN), H = WIDE / 2;
export const world = (x, z) => [O[0] + x * C + z * S, O[1] - x * S + z * C], local = (X, Z) => { const a = X - O[0], b = Z - O[1]; return [a * C - b * S, a * S + b * C]; };
export const BARS = [{ x: -4.5, z: 1.2, y: 2.37 }, { x: -2.115, z: 1.15, y: 2.37 }, { x: 4.46, z: .72, y: 2.37 }, { x: 3.2, z: .54, y: 2.38, guest: true }];
// Boxes to jump on, front to back. Each leans to one side, every other one to the other: x of the foot, x of the top, z of the back and the front, height, piece of the painting on its front [x0, x1, y0, y1]
export const BOXES = [[-2.27, -1.7, -2.29, -1.72, 8.27, 8.8, .11, [.3, .85, 1.62, 1.77]], [-2.3, -1.72, -2.24, -1.66, 7.6, 8.22, .26, [-4.42, -4.02, 1.44, 1.62]], [-2.6, -2.02, -2.72, -2.13, 5.72, 6.5, .68, [-.09, .55, 1.06, 1.8]],
  [-2.62, -2.05, -2.54, -1.91, 4.1, 4.86, .82, [-4.58, -3.98, 1.02, 1.82]], [-2.2, -1.68, -2.28, -1.74, 3.2, 3.92, .43, [.02, .56, 1.12, 1.52]], [-2.24, -1.68, -2.16, -1.58, 2.1, 2.8, .54, [-4.5, -3.96, 1.2, 1.7]]];
