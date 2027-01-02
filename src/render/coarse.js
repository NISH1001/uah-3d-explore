// What is left of a shape when one stands far away from it. A window bar, a kerb line or a chair leg half a kilometre off is much less than a dot wide, and yet it costs as much to draw as a wall.
// A shape is taken apart into pieces (whatever hangs together by its corners), and for each of `FROM` (metres) there is a list of the triangles of those pieces that can still be seen from there.
// Whole pieces stay or go: a curved wall of many narrow strips is one piece, and gets no holes. In a piece of very small triangles, points less than half a dot apart become one.
export const FROM = [110, 220, 450, 900, 1600];
const DOTS = 750;      // dots that one metre fills at one metre away
// P: three numbers a point, N: directions, `step` numbers a point, ix: triangles or null. Gives a list for each distance; null: nothing worth it, the one before will do.
export function coarse(P, N, step, ix) {
  const n = P.length / 3, T = ix ? ix.length : n, B = new Int32Array(P.buffer, P.byteOffset, P.length); let size = 1; while (size < n * 2) size *= 2; const slot = new Int32Array(size).fill(-1), up = new Int32Array(n), twin = new Int32Array(n), next = new Int32Array(n).fill(-1);      // `next`: other points at the same place, which look another way
  for (let i = 0; i < n; i++) { const a = B[i * 3], b = B[i * 3 + 1], c = B[i * 3 + 2]; let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791); h = (h ^ h >>> 15) & size - 1; for (;;) { const k = slot[h]; if (k < 0) { slot[h] = up[i] = twin[i] = i; break; } if (B[k * 3] === a && B[k * 3 + 1] === b && B[k * 3 + 2] === c) { up[i] = twin[i] = k; next[i] = next[k]; next[k] = i; break; } h = h + 1 & size - 1; } }
  const top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, at = k => ix ? ix[k] : k; for (let t = 0; t < T; t += 3) { const a = top(at(t)), b = top(at(t + 1)); if (a !== b) up[b] = a; const c = top(at(t + 2)), d = top(a); if (c !== d) up[c] = d; }
  // of each piece: how much surface, how many triangles, and from where to where it goes
  const no = new Int32Array(n).fill(-1); let m = 0; for (let t = 0; t < T; t += 3) { const r = top(at(t)); if (no[r] < 0) no[r] = m++; } const area = new Float64Array(m), many = new Uint32Array(m), box = new Float32Array(m * 6); for (let k = 0; k < m; k++) { box[k * 6] = box[k * 6 + 1] = box[k * 6 + 2] = Infinity; box[k * 6 + 3] = box[k * 6 + 4] = box[k * 6 + 5] = -Infinity; }
  const of = new Int32Array(T / 3); for (let t = 0; t < T; t += 3) {
    const a = at(t) * 3, b = at(t + 1) * 3, c = at(t + 2) * 3, k = of[t / 3] = no[top(at(t))], x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], u = P[c] - P[a], v = P[c + 1] - P[a + 1], w = P[c + 2] - P[a + 2]; area[k] += Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) / 2; many[k]++;
    for (const q of [a, b, c]) for (let j = 0; j < 3; j++) { const e = P[q + j]; if (e < box[k * 6 + j]) box[k * 6 + j] = e; if (e > box[k * 6 + 3 + j]) box[k * 6 + 3 + j] = e; }
  }
  // of all points of a piece within `s` metres the first one stands for the others; at its place, the one that looks the same way
  const knit = (go, s) => {
    const cell = new Map(), seen = new Set(), out = [], pick = (k, i) => { const q = twin[i] * 3, key = k + ' ' + Math.round(P[q] / s) + ' ' + Math.round(P[q + 1] / s) + ' ' + Math.round(P[q + 2] / s); let r = cell.get(key); if (r === undefined) cell.set(key, r = twin[i]); return r; };
    const look = (r, i) => { let b = r, e = -Infinity; for (let j = r; j >= 0; j = next[j]) { const d = N[j * step] * N[i * step] + N[j * step + 1] * N[i * step + 1] + N[j * step + 2] * N[i * step + 2]; if (d > e) { e = d; b = j; } } return b; };
    for (let t = 0; t < T; t += 3) { const k = of[t / 3]; if (go[k]) continue; const i = at(t), j = at(t + 1), l = at(t + 2); if (!(many[k] > 12 && area[k] / many[k] < s * s * 1.2)) { out.push(i, j, l); continue; } const a = pick(k, i), b = pick(k, j), c = pick(k, l); if (a === b || b === c || a === c) continue; const key = [a, b, c].sort().join(); if (seen.has(key)) continue; seen.add(key); out.push(look(a, i), look(b, j), look(c, l)); } return out; };
  let was = T / 3; const Kind = n > 65535 ? Uint32Array : Uint16Array; return FROM.map(d => {
    const go = new Uint8Array(m), f = DOTS / d; for (let k = 0; k < m; k++) { const L = Math.hypot(box[k * 6 + 3] - box[k * 6], box[k * 6 + 4] - box[k * 6 + 1], box[k * 6 + 5] - box[k * 6 + 2]) || 1e-6, W = area[k] / L / (many[k] > 4 ? 2 : 1), l = L * f, w = W * f; go[k] = w < .13 || w < .5 && l < 12 || l < 1.3 ? 1 : 0; }      // wide enough to see, or long enough to be a line
    const out = knit(go, .5 / f), left = out.length / 3; if (left && left > was * .7) return null; was = left; return Kind.from(out);
  });
}
