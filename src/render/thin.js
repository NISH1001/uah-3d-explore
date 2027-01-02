// Lighter versions of a model that use its own points: only the list of triangles is new, so colours, bones and everything else that hangs on a point stay as they are.

// The same as `thin` and `gather` below and `coarse` (coarse.js), but worked out beside the game; resolves to the lists.
import { coarse } from './coarse.js';
let team = null, turn = 0, count = 0, rest = 0; const wait = new Map();
export const thinLater = (...a) => aside('thin', a, () => thin(...a)), gatherLater = (P, N, ix, sizes) => aside('gather', [P, N, ix, sizes], () => sizes.map(s => Uint32Array.from(gather(P, N, ix, s)))), coarseLater = (...a) => aside('coarse', a, () => coarse(...a));
function aside(sort, args, make) {
  const here = () => new Promise(ok => setTimeout(() => ok(make()))); if (team === null) { try { team = Array.from({ length: Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 2)) }, () => { const w = new Worker(new URL('./thinwork.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { wait.get(data.id)?.[0](data.out); wait.delete(data.id); clearTimeout(rest); if (!wait.size) rest = setTimeout(() => { if (wait.size || !team) return; team.forEach(w => w.terminate()); team = null; }, 5000); }; w.onerror = () => { team = []; for (const [ok, make] of wait.values()) make().then(ok); wait.clear(); }; return w; }); } catch { team = []; } }
  if (!team.length) return here(); return new Promise(ok => { const id = count++; wait.set(id, [ok, here]); team[turn++ % team.length].postMessage({ id, sort, args }); });
}

// Quick and rough: of all points within a box of `s` metres the one nearest to their middle stays. P, N: positions and normals (3 numbers each), ix: triangles.
export function gather(P, N, ix, s) {
  const n = P.length / 3, ids = new Map(), cell = new Int32Array(n).fill(-1), sum = []; const near = [];
  for (let k = 0; k < ix.length; k++) { const i = ix[k]; if (cell[i] >= 0) continue; const q = (Math.round(P[i * 3] / s) + 2048) * 16777216 + (Math.round(P[i * 3 + 1] / s) + 2048) * 4096 + Math.round(P[i * 3 + 2] / s) + 2048; let c = ids.get(q); if (c === undefined) { ids.set(q, c = near.length); near.push([]); sum.push(0, 0, 0); } cell[i] = c; near[c].push(i); sum[c * 3] += P[i * 3]; sum[c * 3 + 1] += P[i * 3 + 1]; sum[c * 3 + 2] += P[i * 3 + 2]; }
  const at = near.map((l, c) => { let b = 0, e = Infinity; for (const i of l) { const d = Math.hypot(P[i * 3] - sum[c * 3] / l.length, P[i * 3 + 1] - sum[c * 3 + 1] / l.length, P[i * 3 + 2] - sum[c * 3 + 2] / l.length); if (d < e) { e = d; b = i; } } const x = P[b * 3], y = P[b * 3 + 1], z = P[b * 3 + 2]; return l.filter(i => Math.abs(P[i * 3] - x) + Math.abs(P[i * 3 + 1] - y) + Math.abs(P[i * 3 + 2] - z) < 1e-5); });      // one place, but maybe several points that look different ways
  const pick = i => { const l = at[cell[i]]; let b = l[0], e = -9; if (l.length > 1) for (const j of l) { const d = N[i * 3] * N[j * 3] + N[i * 3 + 1] * N[j * 3 + 1] + N[i * 3 + 2] * N[j * 3 + 2]; if (d > e) { e = d; b = j; } } return b; };
  const out = [], seen = new Set(), m = near.length; for (let k = 0; k < ix.length; k += 3) { const a = cell[ix[k]], b = cell[ix[k + 1]], c = cell[ix[k + 2]]; if (a === b || b === c || a === c) continue; const [x, y, z] = a < b && a < c ? [a, b, c] : b < c ? [b, c, a] : [c, a, b], q = (x * m + y) * m + z; if (seen.has(q)) continue; seen.add(q); out.push(pick(ix[k]), pick(ix[k + 1]), pick(ix[k + 2])); }
  return out;
}

// Slower and much better: takes away, over and over, the points that change the shape least. `part`: a number for each point; the line between two parts stays where it is.
// `goals`: how many triangles to come down to, largest first; returns a list of triangles for each.
export function thin(P, N, part, ix, goals) {
  const n = P.length / 3, w = new Int32Array(n), first = new Map(), at = []; let T = Int32Array.from(ix), m = 0;
  for (let i = 0; i < n; i++) { const q = (Math.round(P[i * 3] * 4096) + 65536) * 17179869184 + (Math.round(P[i * 3 + 1] * 4096) + 65536) * 131072 + Math.round(P[i * 3 + 2] * 4096) + 65536; let k = first.get(q); if (k === undefined) { first.set(q, k = m++); at.push([]); } w[i] = k; at[k].push(i); }
  const Q = new Float64Array(m * 10), X = new Float64Array(m * 3); for (let k = 0; k < m; k++) for (let j = 0; j < 3; j++) X[k * 3 + j] = P[at[k][0] * 3 + j];
  const plane = (k, a, b, c, d, s) => { k *= 10; Q[k] += s * a * a; Q[k + 1] += s * a * b; Q[k + 2] += s * a * c; Q[k + 3] += s * a * d; Q[k + 4] += s * b * b; Q[k + 5] += s * b * c; Q[k + 6] += s * b * d; Q[k + 7] += s * c * c; Q[k + 8] += s * c * d; Q[k + 9] += s * d * d; };
  const cost = (k, o) => { const x = X[o * 3], y = X[o * 3 + 1], z = X[o * 3 + 2]; k *= 10; return x * x * Q[k] + 2 * x * y * Q[k + 1] + 2 * x * z * Q[k + 2] + 2 * x * Q[k + 3] + y * y * Q[k + 4] + 2 * y * z * Q[k + 5] + 2 * y * Q[k + 6] + z * z * Q[k + 7] + 2 * z * Q[k + 8] + Q[k + 9]; };
  const face = (a, b, c, o) => { const ux = X[b * 3] - X[a * 3], uy = X[b * 3 + 1] - X[a * 3 + 1], uz = X[b * 3 + 2] - X[a * 3 + 2], vx = X[c * 3] - X[a * 3], vy = X[c * 3 + 1] - X[a * 3 + 1], vz = X[c * 3 + 2] - X[a * 3 + 2]; o[0] = uy * vz - uz * vy; o[1] = uz * vx - ux * vz; o[2] = ux * vy - uy * vx; return o; };
  const f = [0, 0, 0], g = [0, 0, 0], edges = new Map();
  for (let t = 0; t < T.length; t += 3) { const a = w[T[t]], b = w[T[t + 1]], c = w[T[t + 2]]; face(a, b, c, f); const L = Math.hypot(...f); if (L < 1e-10) continue; const x = f[0] / L, y = f[1] / L, z = f[2] / L, d = -(x * X[a * 3] + y * X[a * 3 + 1] + z * X[a * 3 + 2]); for (const k of [a, b, c]) plane(k, x, y, z, d, L); for (const [p, q] of [[a, b], [b, c], [c, a]]) { const k = p < q ? p * m + q : q * m + p, e = edges.get(k); if (!e) edges.set(k, [1, part[T[t]], x, y, z]); else { e[0]++; if (e[1] !== part[T[t]]) e[0] = 1; } } }
  for (const [k, e] of edges) if (e[0] === 1) { const a = Math.floor(k / m), b = k % m, x = X[b * 3] - X[a * 3], y = X[b * 3 + 1] - X[a * 3 + 1], z = X[b * 3 + 2] - X[a * 3 + 2], u = y * e[4] - z * e[3], v = z * e[2] - x * e[4], s = x * e[3] - y * e[2], L = Math.hypot(u, v, s) || 1, d = -(u * X[a * 3] + v * X[a * 3 + 1] + s * X[a * 3 + 2]) / L; for (const q of [a, b]) plane(q, u / L, v / L, s / L, d, (x * x + y * y + z * z) * 3); }
  const out = [], to = new Int32Array(m), busy = new Uint8Array(m), from = new Int32Array(m + 1);
  const wedge = (i, k) => { let b = -1, e = -9; for (const j of at[k]) { const d = (part[i] === part[j] ? 4 : 0) + N[i * 3] * N[j * 3] + N[i * 3 + 1] * N[j * 3 + 1] + N[i * 3 + 2] * N[j * 3 + 2]; if (d > e) { e = d; b = j; } } return b; };
  for (const goal of goals) {
    for (let round = 0; round < 60 && T.length / 3 > goal; round++) {
      from.fill(0); for (const i of T) from[w[i] + 1]++; for (let k = 0; k < m; k++) from[k + 1] += from[k]; const fill = from.slice(), of = new Int32Array(T.length); for (let k = 0; k < T.length; k++) of[fill[w[T[k]]]++] = k / 3 | 0;
      const A = [], B = [], C = [], seen = new Set(); for (let t = 0; t < T.length; t += 3) for (let j = 0; j < 3; j++) { const a = w[T[t + j]], b = w[T[t + (j + 1) % 3]], k = a < b ? a * m + b : b * m + a; if (seen.has(k)) continue; seen.add(k); const p = cost(a, b) + cost(b, b), q = cost(b, a) + cost(a, a); if (p <= q) { A.push(a); B.push(b); C.push(p); } else { A.push(b); B.push(a); C.push(q); } }
      const order = Uint32Array.from(C.keys()).sort((p, q) => C[p] - C[q]), most = C[order[Math.min(order.length - 1, Math.floor(order.length * .35))]]; for (let k = 0; k < m; k++) to[k] = k; busy.fill(0); let left = T.length / 3, any = 0;
      for (const e of order) {
        if (left <= goal || C[e] > most && any > 8) break; const a = A[e], b = B[e]; if (busy[a] || busy[b]) continue; let ok = true, gone = 0;
        for (let k = from[a]; ok && k < from[a + 1]; k++) { const t = of[k] * 3, v = [w[T[t]], w[T[t + 1]], w[T[t + 2]]]; if (v.includes(b)) { gone++; continue; } face(...v, f); face(...v.map(q => q === a ? b : q), g); if (f[0] * g[0] + f[1] * g[1] + f[2] * g[2] <= .25 * Math.hypot(...f) * Math.hypot(...g)) ok = false; } if (!ok) continue;
        to[a] = b; for (let j = 0; j < 10; j++) Q[b * 10 + j] += Q[a * 10 + j]; for (const q of [a, b]) for (let k = from[q]; k < from[q + 1]; k++) for (let j = 0; j < 3; j++) busy[w[T[of[k] * 3 + j]]] = 1; left -= gone; any++;
      }
      if (!any) break; const U = []; for (let t = 0; t < T.length; t += 3) { const v = [0, 1, 2].map(j => { const i = T[t + j], k = to[w[i]]; return k === w[i] ? i : wedge(i, k); }), [a, b, c] = v.map(i => w[i]); if (a !== b && b !== c && a !== c) U.push(...v); } T = Int32Array.from(U);
    }
    out.push(T);
  }
  return out;
}
