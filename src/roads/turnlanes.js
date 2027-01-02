// Lanes for turning left, for any road: whoever turns left moves over into one first, if there is one beside the way, and turns from there.
// Which streets have a middle lane comes from OpenStreetMap: tools/build_lanes.py writes roadlanes.json. Where exactly a lane lies is told by whoever paints it: addTurnLane, with the same lines.
import LANES from './roadlanes.json';
export function newTurnLanes(world) { world.turnlanes = []; for (const r of world.roads) if (LANES[r.id]?.middle) r.mid = true; }
const near = (L, x, z) => { let b = null, m = 1e9; for (let i = 1; i < L.length; i++) { const [a, c] = L[i - 1], X = L[i][0] - a, Z = L[i][1] - c, t = ((x - a) * X + (z - c) * Z) / (X * X + Z * Z || 1), k = Math.max(0, Math.min(1, t)), px = a + X * k, pz = c + Z * k, d = Math.hypot(px - x, pz - z); if (d < m) { m = d; b = { x: px, z: pz, d, ux: X / (Math.hypot(X, Z) || 1), uz: Z / (Math.hypot(X, Z) || 1), out: i === 1 && t < 0 || i === L.length - 1 && t > 1 }; } } return b; };
// Between two painted lines; `way`: the direction it is for, when it is not for both.
export function addTurnLane(world, a, b, way) { const pts = a.map(([x, z]) => { const q = near(b, x, z); return q.out ? null : [(x + q.x) / 2, (z + q.z) / 2]; }).filter(Boolean); if (pts.length > 1) (world.turnlanes ||= []).push({ pts, way }); }
const FULL = 16, LONG = 45, EASE = 18, BACK = 40, smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// On streets painted by hand (pikelanes.js) the lane is as long as the paint, and one stays beside it up to the junction.
// P: points about a metre apart along the way, o metres to the right of the middle of their road; E: the pieces of road; turns: from Roads.wide.
export function useTurnLanes(P, E, lanes, turns) {
  let last = 0; for (const t of turns) {
    if (!t.n || !t.on) continue; let c = last, m = 1e9; for (let i = last; i < P.length; i++) { const d = Math.hypot(P[i].x - t.n.x, P[i].z - t.n.z); if (d < m) { m = d; c = i; } } last = c; if (t.g > 0) continue;
    const a = E[P[Math.max(0, c - 10)].e], along = p => E[p.e].x * a.x + E[p.e].z * a.z > .7, step = i => i ? Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z) : 0; while (c > 0 && !along(P[c])) c--; if (P[Math.max(0, c - 4)].set || a.r.main) continue;      // src/roads/lanes.js knows that one
    const at = (l, p) => { if (l) { const q = near(l.pts, p.x, p.z); if (Math.abs(q.ux * E[p.e].x + q.uz * E[p.e].z) < .8) q.out = true; return q; } return { x: p.x, z: p.z, d: 0, out: !(E[p.e].r.mid && E[p.e].r.w >= 10) }; }, fits = lanes.filter(l => !l.way || l.way[0] * a.x + l.way[1] * a.z > .7);
    let L, gap = 0, i0 = -1; for (let i = c, s = 0; i >= 0 && s < BACK && i0 < 0 && along(P[i]); s += step(i), i--) { let b = 5.5; for (const l of [...fits, null]) { const q = at(l, P[i]); if (!q.out && q.d < b && (l || i0 < 0)) { b = q.d; L = l; i0 = i; gap = s; } } } if (i0 < 0) continue;
    let room = 0; const full = a.r.hand ? LONG : FULL; for (let i = i0; i > 0 && along(P[i]) && room < full + EASE; i--) { const q = at(L, P[i]); if (q.out || q.d > 7) break; room += step(i); } const all = gap + Math.min(full, Math.max(3, room - EASE));
    for (let i = c, s = 0; i >= 0 && s < all + EASE && along(P[i]); s += step(i), i--) { const p = P[i]; if (a.r.hand && i > i0) { const b = P[i0], q = at(L, b); p.o = (q.x - b.x) * b.nx + (q.z - b.z) * b.nz; p.g = -1; continue; } const q = at(L, p); if (q.d > 7) break; const w = 1 - smooth((s - all) / EASE); p.o += ((q.x - p.x) * p.nx + (q.z - p.z) * p.nz - p.o) * w; p.g = -1; }
  }
}
