import { CONCRETE } from './hallmesh.js';
import { GAPS, ROOMS, RAISE, roomAt, roomY } from './museumrooms.js';

// The linings of the openings between the rooms that have light of their own: each belongs to one room, the great hall where it touches it, and is lit with that room.
const OF = GAPS.map(g => { const [p, q] = [g.p, g.q], L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], n = [(q[1] - p[1]) / L, (p[0] - q[0]) / L], l = []; for (const d of [.5, 1]) for (const e of [1, -1]) l.push(roomAt(m[0] + n[0] * d * e, m[1] + n[1] * d * e)?.id); return l.includes('great') ? 'great' : l.includes('walk') ? 'walk' : ['out', 'dome', 'spark', 'lab', 'hyper', 'theater', 'camp', 'iss', 'orbit', 'tank', 'flags', 'dining', 'sims', 'lobby'].find(r => l.includes(r)); });
// low: how much lower the room's own floor lies than y = 0 in its unit
export function linings(M, id, y0 = 0, col = 0xa9a49a, k = CONCRETE) {
  GAPS.forEach((g, i) => { if (OF[i] !== id || g.bare) return; const [p, q] = [g.p, g.q], L = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[1] - p[1]) / L * .34, y = (p[0] - q[0]) / L * .34, h = roomY((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) - y0, t = h + g.h, u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
    for (const [e, s] of [[p, 1], [q, -1]]) { const c = [[e[0] - x, t, e[1] - y], [e[0] + x, t, e[1] + y], [e[0] + x, h, e[1] + y], [e[0] - x, h, e[1] - y]], v = [c[1][0] - c[0][0], c[1][2] - c[0][2]], n = [-v[1], v[0]], f = (n[0] * u[0] + n[1] * u[1]) * s > 0; M.quad(...(f ? c : [c[1], c[0], c[3], c[2]]), col, k); }
    const n = Math.ceil(L / 5); for (let j = 0; j < n; j++) { const a = f => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], [c, d] = [a(j / n), a((j + 1) / n)], l = [[c[0] - x, t, c[1] - y], [d[0] - x, t, d[1] - y], [d[0] + x, t, d[1] + y], [c[0] + x, t, c[1] + y]], up = (l[1][0] - l[0][0]) * (l[3][2] - l[0][2]) - (l[1][2] - l[0][2]) * (l[3][0] - l[0][0]); M.quad(...(up > 0 ? [l[3], l[2], l[1], l[0]] : l), col, k); } });
}
