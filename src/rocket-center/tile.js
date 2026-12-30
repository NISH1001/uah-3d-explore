import { davidsonGround } from './davidson.js';

// A tile of fine ground let into the four metre grid of the west (westmap.js): banks, craters, sunken ways. The coarse ground sinks away under it, and along the rim both have the same height.
// t: x0, z0, nx, nz at one height a metre and `h`, packed as in west.json; `fine`: how many cells to the metre; shape(x, z, y, old): the last word on a height; paint(q): what covers it.
export async function layTile(o, heights, t) {
  const raw = await heights(t), f = t.fine || 1, T = { x0: t.x0, z0: t.z0, nx: (t.nx - 1) * f + 1, nz: (t.nz - 1) * f + 1, cell: 1 / f, paint: t.paint }, X1 = t.x0 + t.nx - 1, Z1 = t.z0 + t.nz - 1, W = o.parts.find(p => p.cell === 4 && p.x0 <= T.x0 && p.z0 <= T.z0 && p.x0 + (p.nx - 1) * 4 >= X1 && p.z0 + (p.nz - 1) * 4 >= Z1);
  const at = (x, z) => { const u = Math.min((x - W.x0) / 4, W.nx - 1.001), v = Math.min((z - W.z0) / 4, W.nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, h = W.H, k = j * W.nx + i; return a + b <= 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + W.nx] - h[k]) * b : h[k + W.nx + 1] + (h[k + W.nx] - h[k + W.nx + 1]) * (1 - a) + (h[k + 1] - h[k + W.nx + 1]) * (1 - b); };
  const read = (x, z) => { const u = Math.min(x - t.x0, t.nx - 1.001), v = Math.min(z - t.z0, t.nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * t.nx + i; return (raw[k] * (1 - a) + raw[k + 1] * a) * (1 - b) + (raw[k + t.nx] * (1 - a) + raw[k + t.nx + 1] * a) * b; };
  T.H = new Float32Array(T.nx * T.nz); for (let j = 0, i = 0; j < T.nz; j++) for (let k = 0; k < T.nx; k++, i++) { const x = T.x0 + k / f, z = T.z0 + j / f, e = Math.min(1, Math.min(x - T.x0, X1 - x, z - T.z0, Z1 - z) / 4), old = at(x, z), y = t.shape(x, z, read(x, z), old); T.H[i] = e === 0 ? old : old + (y - old) * e * e * (3 - 2 * e); }
  davidsonGround(T);      // under that building's floors its own word counts
  for (let j = 0, i = 0; j < W.nz; j++) for (let k = 0; k < W.nx; k++, i++) { const x = W.x0 + k * 4, z = W.z0 + j * 4; if (x > T.x0 && x < X1 && z > T.z0 && z < Z1) W.H[i] -= 3; }
  W.under = true; const over = W.over; W.over = q => { over?.(q); t.paint(q); }; o.parts.unshift(T); return T;
}
