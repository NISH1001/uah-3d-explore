// Clean edges for a ground that was read off a laser scan. The scan's picture has blots and ragged borders; here the borders of the black top and of the paving are followed as lines, straightened,
// their corners rounded the way kerbs are laid, crumbs left out, and the picture is painted again from them. The same lines carry the kerbs (midcitystreets.js), so that both always agree.
const CELL = .4;
// A canvas to paint on and read from, here or in a worker beside the game (midcitylandwork.js). `drop` gives its memory back at once: the browser would only do so when it next cleans up,
// and with ten grounds that is half a gigabyte.
export const sheet = (w, h) => { const c = typeof document === 'undefined' ? new OffscreenCanvas(w, h) : document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; }, drop = (...l) => { for (const c of l) c.width = c.height = 0; };
// Is this point of a line on the end of the ground `p`? Stands alone, so that whoever keeps it (the kerbs in midcitystreets.js) keeps nothing of the pictures.
export const rimOf = p => { const W = (p.nx - 1) * 2, H = (p.nz - 1) * 2; return ([x, z]) => x < p.x0 + .7 || z < p.z0 + .7 || x > p.x0 + W - .7 || z > p.z0 + H - .7; };

function follow(F, w, h) {      // the lines where the field passes one half; what is inside lies on one side all along
  const v = (i, j) => i < 0 || j < 0 || i >= w || j >= h ? 0 : F[j * w + i], next = new Map(), K = 2 * (w + 3), at = new Map(), key = (i, j, d) => ((j + 1) * K + (i + 1) * 2 + d);
  const cut = (i, j, d) => { const k = key(i, j, d); if (!at.has(k)) { const a = v(i, j), b = d ? v(i, j + 1) : v(i + 1, j), t = (.5 - a) / (b - a); at.set(k, d ? [i, j + t] : [i + t, j]); } return k; };
  for (let j = -1; j < h; j++) for (let i = -1, b = false, c = false; i < w; i++) {
    const a = b, d = c, o = i + 1 < w; b = o && j >= 0 && F[j * w + i + 1] > .5; c = o && j + 1 < h && F[(j + 1) * w + i + 1] > .5; if (a === b && b === c && c === d) continue; const n = a + b * 2 + c * 4 + d * 8; const T = () => cut(i, j, 0), R = () => cut(i + 1, j, 1), B = () => cut(i, j + 1, 0), L = () => cut(i, j, 1), s = (p, q) => next.set(p, q);
    if (n === 1) s(L(), T()); else if (n === 2) s(T(), R()); else if (n === 3) s(L(), R()); else if (n === 4) s(R(), B()); else if (n === 5) { s(L(), T()); s(R(), B()); } else if (n === 6) s(T(), B()); else if (n === 7) s(L(), B()); else if (n === 8) s(B(), L()); else if (n === 9) s(B(), T()); else if (n === 10) { s(T(), R()); s(B(), L()); } else if (n === 11) s(B(), R()); else if (n === 12) s(R(), L()); else if (n === 13) s(R(), T()); else s(T(), L());
  }
  const out = []; while (next.size) { const [k0] = next.keys(), l = []; let k = k0; while (next.has(k)) { l.push(at.get(k)); const q = next.get(k); next.delete(k); k = q; } if (l.length > 3) out.push(l); } return out;
}
// each cell the mean of three beside each other, then of three above each other; at the ends a cell counts twice
function blur(A, B, w, h) {
  for (let o = 0; o < w * h; o += w) { let a = A[o], b = a; for (let i = o, e = o + w - 1; i < e; i++) { const c = A[i + 1]; B[i] = (a + b + c) / 3; a = b; b = c; } B[o + w - 1] = (a + b + b) / 3; }
  for (let j = 0; j < h; j++) { const m = j * w, u = j ? m - w : m, d = j < h - 1 ? m + w : m; for (let i = 0; i < w; i++) A[m + i] = (B[u + i] + B[m + i] + B[d + i]) / 3; }
}
const area = P => { let s = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; }); return s / 2; };
function thin(P, tol) { const keep = new Uint8Array(P.length), go = [[0, P.length - 1]]; keep[0] = keep[P.length - 1] = 1; while (go.length) { const [a, b] = go.pop(), [x, z] = P[a], dx = P[b][0] - x, dz = P[b][1] - z, L = Math.hypot(dx, dz); let m = tol, k = -1; for (let i = a + 1; i < b; i++) { const d = L > 1e-6 ? Math.abs((P[i][0] - x) * dz - (P[i][1] - z) * dx) / L : Math.hypot(P[i][0] - x, P[i][1] - z); if (d > m) { m = d; k = i; } } if (k > 0) { keep[k] = 1; go.push([a, k], [k, b]); } } return P.filter((_, i) => keep[i]); }
function round(P, most, still) { const n = P.length, out = []; for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], p = P[i], b = P[(i + 1) % n]; if (still(p)) { out.push(p); continue; } for (const q of [a, b]) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = Math.min(.29 * L, most) / L; out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return out; }

// The scan takes worn asphalt for concrete here and there. Before anything is painted on the picture of a piece along University Drive: each patch of 'concrete' becomes what it mostly borders on,
// black top or lawn, and small crumbs and holes of black top go. Real walks are painted afterwards; `walks` are lines beside the road, painted only where there is lawn.
export function settle(image, p, walks) {
  const w = image.width, h = image.height, W = (p.nx - 1) * 2, H = (p.nz - 1) * 2, [c, q] = sheet(w, h); q.drawImage(image, 0, 0); const im = q.getImageData(0, 0, w, h), D = im.data, A = new Uint8Array(w * h), cell = W / w; for (let i = 0; i < A.length; i++) A[i] = Math.max(D[i * 4], D[i * 4 + 1]) < 110 ? 0 : D[i * 4] >= D[i * 4 + 1] ? 1 : 2;
  const blobs = (k, f) => { const seen = new Uint8Array(w * h); for (let s = 0; s < A.length; s++) { if (A[s] !== k || seen[s]) continue; const l = [s], by = [0, 0, 0]; seen[s] = 1; for (let n = 0; n < l.length; n++) { const o = l[n], i = o % w; for (const v of [i ? o - 1 : -1, i < w - 1 ? o + 1 : -1, o - w, o + w]) { if (v < 0 || v >= A.length) continue; if (A[v] !== k) by[A[v]]++; else if (!seen[v]) { seen[v] = 1; l.push(v); } } } const to = f(l.length * cell * cell, by); if (to !== undefined) for (const o of l) A[o] = to; } };
  blobs(2, (m, by) => by[1] > by[0] * .6 ? 1 : 0); blobs(1, m => m < 40 ? 0 : undefined); blobs(0, m => m < 14 ? 1 : undefined);
  for (const l of walks) for (let n = 1; n < l.length; n++) { const [a, b] = [l[n - 1], l[n]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; if (L > 9) continue; for (let u = 0; u <= L; u += cell / 2) for (let v = -.8; v <= .8; v += cell / 2) { const i = Math.floor((a[0] + ux * u - uz * v - p.x0) / W * w), j = Math.floor((a[1] + uz * u + ux * v - p.z0) / H * h); if (i >= 0 && j >= 0 && i < w && j < h && !A[j * w + i]) A[j * w + i] = 2; } }
  for (let i = 0; i < A.length; i++) { D[i * 4] = A[i] === 1 ? 255 : 0; D[i * 4 + 1] = A[i] === 2 ? 255 : 0; D[i * 4 + 2] = 0; D[i * 4 + 3] = 255; } q.putImageData(im, 0, 0); return c;
}

// land: the canvas, red black top and green paving; p: its place. Gives the lines of the black top, closed, in metres on the map.
export function tidy(land, p) {
  const W = (p.nx - 1) * 2, H = (p.nz - 1) * 2, w = Math.round(W / CELL) + 1, h = Math.round(H / CELL) + 1, [c, q] = sheet(w, h); q.imageSmoothingQuality = 'high'; q.drawImage(land, 0, 0, w, h); const D = q.getImageData(0, 0, w, h).data; drop(c);
  const soft = (k, n) => { let A = new Float32Array(w * h), B = new Float32Array(w * h); for (let i = 0; i < A.length; i++) A[i] = D[i * 4 + k] > 110 && D[i * 4 + k] >= D[i * 4 + 1 - k] ? 1 : 0; for (let t = 0; t < n; t++) blur(A, B, w, h); return A; };
  const X = v => p.x0 + v * W / (w - 1), Z = v => p.z0 + v * H / (h - 1), rim = rimOf(p);
  // where a line reaches the end of the ground or leaves it: these points stay, or a sliver of lawn opens where two grounds meet
  const wall = ([x, z]) => (x <= p.x0) + (x >= p.x0 + W) * 2 + (z <= p.z0) * 4 + (z >= p.z0 + H) * 8, ends = l => l.flatMap((v, i) => { const w = wall(v), a = wall(l[(i + l.length - 1) % l.length]), b = wall(l[(i + 1) % l.length]); return w && (w !== a || w !== b) ? [i] : []; });
  const lines = (F, least, tol) => follow(F, w, h).map(l => l.map(([i, j]) => [Math.max(p.x0, Math.min(p.x0 + W, X(i))), Math.max(p.z0, Math.min(p.z0 + H, Z(j)))])).filter(l => Math.abs(area(l)) > least).map(l => { const c = ends(l); if (c.length < 2) { let k = 0, m = -1; l.forEach((v, i) => { const d = Math.hypot(v[0] - l[0][0], v[1] - l[0][1]); if (d > m) { m = d; k = i; } }); c.splice(0, c.length, 0, k); } return round(round(round(c.flatMap((k, i) => { const e = c[i + 1] ?? c[0] + l.length, q = []; for (let n = k; n <= e; n++) q.push(l[n % l.length]); return thin(q, tol).slice(0, -1); }), 1.3, rim), .55, rim), .25, rim); }).filter(l => l.length > 3);
  const green = soft(1, 2); for (let i = 0; i < green.length; i++) green[i] = Math.min(1, green[i] + .16);      // a little too wide, to run in under the black top
  const tar = lines(soft(0, 4), 9, .42), pave = lines(green, 7, .4), g = land.getContext('2d'); g.save(); g.setTransform(land.width / W, 0, 0, land.height / H, -p.x0 * land.width / W, -p.z0 * land.height / H); g.fillStyle = '#000'; g.fillRect(p.x0, p.z0, W, H);
  for (const [L, s] of [[pave, '#0f0'], [tar, '#f00']]) { g.fillStyle = s; g.beginPath(); for (const l of L) { l.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](...v)); g.closePath(); } g.fill('evenodd'); } g.restore(); return { tar };
}
