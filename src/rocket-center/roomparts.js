import { MATT, PAINT } from './hallmesh.js';
import { E2, askew, RAISE } from './museumrooms.js';

// What the rooms beside the training hall are drawn with: walls, floors, frames of glass. They stand askew in the building; drawn within moved(M, T0[0], T0[1], TURN, ...) x runs along the training hall (p in museumrooms.js) and z across it (q).
export const TURN = Math.asin(E2[0]), up = (p, y, q) => { const [a, b] = askew(p, q); return [a, y + RAISE, b]; };
// a wall between two points of a room, seen from its left side when going from a to b, with holes [from, to, lower edge, upper edge]
export function side(M, a, b, h, col, k, holes = [], o = .012) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = (s, y) => [a[0] + u[0] * s - u[1] * o, y, a[1] + u[1] * s + u[0] * o], f = (s, t, y0, y1) => { if (t - s < .01 || y1 - y0 < .01) return; const n = Math.ceil((t - s) / 8); for (let i = 0; i < n; i++) { const c = s + (t - s) * i / n, d = s + (t - s) * (i + 1) / n; M.quad(at(c, y1), at(d, y1), at(d, y0), at(c, y0), col, k); } };
  let s = 0; for (const [c, d, y0, y1] of holes) { f(s, c, 0, h); f(c, d, 0, y0); f(c, d, y1, h); s = d; } f(s, l, 0, h); return at;
}
export const floor = (M, x0, x1, z0, z1, y, col, k, u = 1) => { const n = Math.ceil((z1 - z0) / 10); for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n; M.quad(...(u > 0 ? [[x0, y, a], [x1, y, a], [x1, y, b], [x0, y, b]] : [[x0, y, b], [x1, y, b], [x1, y, a], [x0, y, a]]), col, k); } };
// a floor or ceiling with many corners, cut into pieces of four corners each, for only those get a place on the picture of the light
export function pieces(M, poly, y, col, k, u = 1, step = 9) {
  const zs = [...new Set(poly.map(q => q[1]))].sort((a, b) => a - b), Z = []; for (let i = 1; i < zs.length; i++) { const d = zs[i] - zs[i - 1]; if (d < .02) continue; const n = Math.ceil(d / step); for (let j = 0; j < n; j++) Z.push([zs[i - 1] + d * j / n, zs[i - 1] + d * (j + 1) / n]); }
  for (const [z0, z1] of Z) { const m = (z0 + z1) / 2, l = poly.flatMap((p, i) => { const q = poly[(i + 1) % poly.length]; if ((p[1] > m) === (q[1] > m)) return []; const f = z => p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]); return [[f(m), f(z0), f(z1)]]; }).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i + 1 < l.length; i += 2) { const [, a0, a1] = l[i], [, b0, b1] = l[i + 1], n = Math.ceil(Math.max(b0 - a0, b1 - a1) / 30); for (let j = 0; j < n; j++) { const s = (p, q, f) => p + (Math.max(q, p + .01) - p) * f, c = [[s(a0, b0, j / n), y, z0], [s(a0, b0, (j + 1) / n), y, z0], [s(a1, b1, (j + 1) / n), y, z1], [s(a1, b1, j / n), y, z1]]; M.quad(...(u > 0 ? c : [c[3], c[2], c[1], c[0]]), col, k); } } }
}
// frames of a glass wall from a to b: uprights where `posts` says (metres from a), bars at the heights `bars`; and a pane of it in the building's own measure, for LitRoom (about.panes)
export function frame(M, a, b, posts, bars, col = 0xd8dad8, w = .07, d = .1) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = s => [a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l], t = -Math.atan2(b[1] - a[1], b[0] - a[0]), y0 = bars[0], y1 = bars[bars.length - 1], p0 = posts[0], p1 = posts[posts.length - 1], [x, z] = at((p0 + p1) / 2); for (const s of posts) { const [u, v] = at(s); M.box(w, y1 - y0, d, u, y0, v, col, PAINT, t); } for (const y of bars) M.box(p1 - p0, w * .8, d * .8, x, y - w * .4, z, col, PAINT, t); }
export const pane = (a, b, y0, y1) => [up(a[0], y1, a[1]), up(b[0], y1, b[1]), up(b[0], y0, b[1]), up(a[0], y0, a[1])];
// a wall with upright ribs, n to a metre, seen from its left side when going from a to b
export const ribs = (M, a, b, y0, y1, col, n = 7, o = .02) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = (s, y) => [a[0] + u[0] * s - u[1] * o, y, a[1] + u[1] * s + u[0] * o], m = Math.ceil(l / 4); for (let i = 0; i < m; i++) { const s = l * i / m, t = l * (i + 1) / m; M.quad(p(s, y1), p(t, y1), p(t, y0), p(s, y0), col, [2, 40, 0, Math.max(1, Math.round((t - s) * n / 4))]); } };
// the picture in the tall blue windows: a night sky with pale bands
export const night = S => S.put(80, 160, (q, a, b) => { const g = q.createLinearGradient(0, 0, a * .4, b); g.addColorStop(0, '#0a1a66'); g.addColorStop(.45, '#1c48c8'); g.addColorStop(.7, '#0d2688'); g.addColorStop(1, '#081144'); q.fillStyle = g; q.fillRect(0, 0, a, b); q.fillStyle = 'rgba(120,180,255,.06)'; for (let i = 0; i < 4; i++) { q.beginPath(); q.ellipse(a * .5, b * (.2 + i * .2), a * .7, 5 + i * 2, -.35, 0, 7); q.fill(); } });
