// Finding one's way in the University Fitness Center: rooms for the list of places and the search, and the way to them, in at the turnstile, out beside it, and over the stairs.
import { LANE } from './fitgate.js';
import { STAIR, F0, F1 } from './fitin.js';
import { NET, UPSTAIRS } from '../../people/ufclife.js';

const N = 'Fitness Center: ', LIST = [['lobby', 648, -380.6, 660, -381.4], ['weight room', 652.5, -390.4, 664, -398], ['hall A', 643.9, -396, 639, -396], ['courts', 679.5, -379.6, 700, -377], ['class room', 671, -350.2, 667, -353], ['locker room', 670.75, -372.4, 667, -366], ['corridor', 659, -355.93, 670, -355.9], ['running track', 676.8, -374, 684, -368, F1], ['exercise machines', 662.5, -371.9, 655, -366, F1], ['stretching area', 669.2, -379.4, 668.4, -386, F1], ['restroom', 673.6, -367.9, 674, -369, F1]];
export const FIT_ROOMS = LIST.map(([n, ...p]) => [N + n, ...p.slice(0, 4)]);
export const roomY = (x, z) => LIST.find(l => l[1] === x && l[2] === z)?.[5] ?? (LIST.some(l => l[1] === x && l[2] === z) ? F0 : undefined);
export const inFit = p => p.x > 638.4 && p.x < 738.2 && p.z > -406.3 && p.z < -339.5 && (p.y === undefined || p.y > 5.6 && p.y < 11.4);
// ---- the net: ground floor from src/people/ufclife.js, the flight, and the ways upstairs. One-way: in through the arms, out beside them.
let E = null;
function edges() {
  if (E) return E; E = []; const key = new Map(), at = (x, z, y = F0) => { const k = [x, z, y].join(); if (!key.has(k)) key.set(k, { x, z, y, to: [] }); return key.get(k); }, join = (a, b, one) => { const d = Math.hypot(a.x - b.x, a.z - b.z); a.to.push([b, d]); if (!one) b.to.push([a, d]); E.push({ a, b, one, d }); }, row = (L, one) => L.forEach((p, i) => i && join(at(...L[i - 1]), at(...p), one)), name = new Map();
  for (const L of NET) { const P = L.map(([n, x, z]) => { if (x !== undefined) { if (n) name.set(n, [x, z]); return [x, z]; } return name.get(n); }); if (P.every(p => p[0] > 640)) row(P); } const HL = name.get('HL'), { UP, TO_TRACK, TO_DECK, RING } = UPSTAIRS, u = p => [...p, F1], top = UP.at(-1), [a, b, c, d] = STAIR.x, z = -385.65;
  row([[635.2, -379.4], [637.3, -379], [640.35, -378.8], [642.45, -379.15], [644.4, -378.6], [644.35, -379.5], ...LANE.through, HL], true); row([HL, ...LANE.out], true); row([name.get('SB'), [a, z], [b, z, STAIR.mid], [c, z, STAIR.mid], [d, z, F1], ...UP.slice(2).map(u)]); row([u(top), ...TO_TRACK.map(u)]); row([u(TO_TRACK[1]), ...RING.map(u)]); row([u(top), ...TO_DECK.map(u)]); row([u(TO_DECK[0]), [670.8, -375, F1], [670.8, -365.4, F1], [670.8, -359.2, F1]]);
  row([[662.5, -371.85, F1], [659.35, -371.85, F1], [655.95, -371.85, F1]]); row([[662.5, -371.85, F1], [662.5, -365.4, F1], [662.5, -353.5, F1]]); for (const x of [659.35, 655.95]) row([[x, -371.85, F1], [x, -353.5, F1]]); row([662.5, 659.35, 655.95].map(x => [x, -353.5, F1])); row([[662.5, -365.4, F1], [670.8, -365.4, F1], u(RING[0])]); row([[670.8, -365.4, F1], [672.8, -365.4, F1], [672.8, -367.9, F1], [673.6, -367.9, F1]]); row([name.get('CR'), [670.17, -349.8], [670.17, -347.4], [669.9, -343.6]]); return E;
}
// the nearest spot of the net on the same floor
function nearest(p, y) { let r = null; for (const e of edges()) { if (Math.abs(e.a.y - y) > .6 || Math.abs(e.b.y - y) > .6 || e.one) continue; const ux = e.b.x - e.a.x, uz = e.b.z - e.a.z, k = Math.max(0, Math.min(1, ((p.x - e.a.x) * ux + (p.z - e.a.z) * uz) / (e.d * e.d || 1))), x = e.a.x + ux * k, z = e.a.z + uz * k, D = Math.hypot(x - p.x, z - p.z); if (!r || D < r.D) r = { x, z, y, D, e, k }; } return r; }
function search(from, to) {
  const D = new Map(), back = new Map(), open = [...from], done = new Set(); for (const [n, d] of from) D.set(n, d); let best = null; while (open.length) { open.sort((p, q) => q[1] - p[1]); const [n] = open.pop(); if (done.has(n)) continue; done.add(n); for (const [m, d] of n.to) { const q = D.get(n) + d; if (q < (D.get(m) ?? 1e9)) { D.set(m, q); back.set(m, n); open.push([m, q]); } } }
  for (const [n, d] of to) if (D.has(n) && (!best || D.get(n) + d < best[1])) best = [n, D.get(n) + d]; if (!best) return null; const out = []; for (let n = best[0]; n; n = back.get(n)) out.unshift({ x: n.x, z: n.z, tight: true }); return out;
}
const node = (x, z) => { for (const e of edges()) for (const n of [e.a, e.b]) if (n.x === x && n.z === z) return n; }, ends = q => [[q.e.a, q.k * q.e.d], [q.e.b, (1 - q.k) * q.e.d]];
// Undefined if neither end is in here, so that the guide goes on by itself. From where the player stands to b; y: the height wanted there.
export function* fitPlan(guide, P, b, y) {
  const ia = inFit(P), ib = y !== undefined && inFit({ x: b[0], z: b[1], y }); if (!ia && !ib) return undefined; const last = { x: b[0], z: b[1], tight: true }, hop = function* (u, v, h) { return Math.hypot(u.x - v.x, u.z - v.z) < 1.2 || h > 8 ? [v] : (yield* guide.round_(u, v, 6000)) || [v]; }, floor = h => h > 8.2 ? F1 : F0, lv = p => p.y > 6.6 && p.y < 10.2 ? null : floor(p.y);
  const T = q => ({ x: q.x, z: q.z, tight: true }); if (ia && ib && lv(P) === floor(y) && Math.hypot(P.x - b[0], P.z - b[1]) < 14 && y < 8 && !(P.x < 646 && P.z < -377.9)) { const r = yield* guide.round_(P, last, 6000); if (r) return r; }
  let A = null, before = []; if (ia) { if (P.x < 645.9 && P.z < -377.9 && P.z > -380.7 && P.y < 8) A = [[node(P.x > 644.35 ? 645.25 : 644.35, P.x > 644.35 ? LANE.through[0][1] : -379.5), 0]]; else if (lv(P) === null) A = [[P.x < 657 ? node(STAIR.x[0], -385.65) : node(STAIR.x[3], -385.65), 0]]; else { const q = nearest(P, lv(P)); A = ends(q); before = [...yield* hop(P, T(q), P.y)]; } } else { const o = yield* guide.outdoors_([P.x, P.z], [635.2, -379.4]); if (!o) return null; before = o; A = [[node(635.2, -379.4), 0]]; }
  if (ib) { const q = nearest(last, floor(y)), r = search(A, ends(q)); return r && [...before, ...r, T(q), ...yield* hop(T(q), last, y)]; } const out = LANE.out.at(-1), r = search(A, [[node(...out), 0]]), o = yield* guide.outdoors_(out, b); return r && o && [...before, ...r, ...o];
}
