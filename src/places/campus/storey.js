// The four floors of NSSTC, counted from 0, and the stairs between the upper ones.
import { UP } from './upper.js';
import { UP3 } from './floor3.js';
import { F4 } from './floor4.js';
export const LEVELS = [0, UP, UP3, F4];
// From the height of somebody's feet above the building's zero.
export const storey = h => +(h > UP - .95) + +(h > UP3 - .95) + +(h > F4 - .95);
export const nearest = (l, h) => l.floors.reduce((b, f, i) => Math.abs(h - f) < Math.abs(h - l.floors[b]) ? i : b, 0);
// The way up each stairwell, in the order of WELLS: 0 the floor it starts on, 1 the landing halfway, 2 the floor above.
const WAYS = [
  [[296, 88.2, 0], [282, 88.2, 0], [273, 88, 0], [273, 100, 0], [266, 100, 0], [229, 100, 1], [229, 84, 1], [271, 83, 2], [282, 81, 2], [294, 81, 2]],
  [[87.5, 846, 0], [87.5, 835, 0], [88, 808, 0], [83, 807.6, 0], [46, 807.6, 1], [46, 820.7, 1], [87, 820.7, 2], [87.5, 847, 2]],
  [[385.7, 668, 0], [385.7, 690, 0], [386, 704, 0], [391, 704.3, 0], [430, 704.3, 1], [430, 691.8, 1], [386, 691.8, 2], [385.8, 668, 2]],
  [[522.5, 452, 0], [522.5, 474, 0], [522, 492, 0], [512, 492, 0], [471, 492, 1], [471, 474.8, 1], [521, 474.8, 2], [523, 452, 2]]];
export const above = [1, 2].map(f => WAYS.map(w => w.map(([x, y, k]) => [x, y, LEVELS[f] + (LEVELS[f + 1] - LEVELS[f]) * k / 2])));
