// In the stairwells of NSSTC: which floor this is, straight ahead as you come up, and where its door is. The next flight begins right beside it, so without these it is easy to climb past.
import { LEVELS } from './storey.js';
// For each stairwell: the wall you walk towards on a landing (plan x, y, the way it faces, arrow to the door) and the wall over the door (x, y, the way it faces).
// The doors of the stairs hang level with the wall of the stairwell, not back in the passage behind it: plan box of the opening, for the way out `r` of a floor f (1 to 3).
export function flush({ r, style }, f) {
  if (style !== 'steel' || f < 1) return r; const x = (r[0] + r[2]) / 2, y = (r[1] + r[3]) / 2, at = (a, b) => Math.abs(x - a) < 3 && Math.abs(y - b) < 3;
  if (at(87.7, 837.5)) return f === 2 ? [82.26, 826, 93.21, 826.5] : [83, 826, 92, 826.5]; if (at(385.6, 685)) return [r[0], 686, r[2], 686.5]; if (at(522.7, 464.5)) return [r[0], 466.5, r[2], 467]; if (f === 2 && at(284.1, 80.8)) return [278.5, 75.52, 279, 86.04]; if (f === 3 && at(284, 80.5)) return [283, r[1], 283.5, r[3]]; return r;
}
// That wall is thick. Where the passage opens on the hallway hangs a second door, level with the wall there: its plan box, or null when there is no passage.
export function hallSide(w, f) {
  const q = flush(w, f), r = w.r; if (q === r) return null; const i = q[2] - q[0] < q[3] - q[1] ? 0 : 1, c = (q[i] + q[i + 2]) / 2, far = Math.abs(r[i] - c) > Math.abs(r[i + 2] - c) ? r[i] : r[i + 2], o = [...r]; if (Math.abs(far - c) < 1.2) return null; o[i] = far + (c > far ? 0 : -.5); o[i + 2] = o[i] + .5; return o;
}
const SPOTS = [
  { end: [278.5, 97, [-1, 0], '\u2190'], door: [278.5, 80.8, [-1, 0]], door2: [278.5, 88.2, [-1, 0]] },
  { end: [95, 813.5, [-1, 0], '\u2192'], door: [87.7, 826, [0, -1]], own2: true },
  { end: [379.5, 697, [1, 0], '\u2192'], door: [385.6, 686.5, [0, 1]] },
  { end: [528, 481, [-1, 0], '\u2190'], door: [522.9, 467, [0, 1]] }];
export function stairSigns(wall, sign) {
  const number = [], exit = {}, over = [];      // one picture for each text, shared by all four stairwells
  for (const f of [1, 2, 3]) for (const { end, door, door2, own2 } of SPOTS) {
    const F = LEVELS[f], [x_, y, n, arrow] = end, [u_, v, m] = f === 1 && door2 || door, back = f === 3 && x_ === 278.5 ? 4.5 : 0, x = x_ + back, u = u_ + (u_ === 278.5 ? back : 0);      // on the fourth floor the wall beside the Cave's stairs stands further back
    if (f > 1 || !own2) { wall(number[f] ||= sign(`Floor ${f + 1}`), 1.7, .42, x, y, F + 1.95, n, .6); wall(exit[arrow] ||= sign(arrow === '\u2190' ? '\u2190 Exit' : 'Exit \u2192', '#b3141b'), 1.1, .275, x, y, F + 1.56, n, 1.2); }      // on the second floor of the west stairs that wall is a door itself
    wall(over[f] ||= sign(`Exit to floor ${f + 1}`, '#b3141b'), .84, .21, u, v, F + 2.38, m, 1.2);
  }
}
