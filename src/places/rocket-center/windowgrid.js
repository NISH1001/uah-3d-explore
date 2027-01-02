import { MATT, PAINT, METAL, SCREEN } from './hallmesh.js';
import { LOBBY_GLASS } from './museumrooms.js';

// The stepped windows before the planetarium from within, after a walk filmed in April 2026: white bars in a tall grid, over it black lattice of iron with the sky behind, a black sill. The glass is the building's own (museum.js), its bars stand in the same places.
const { foot, grid: TOP, head } = LOBBY_GLASS, WHITE = 0xe2e6ea, IRON = 0x101116;
// a window from p to q on the wall's inner face, P and Q the same corners on the glass
export function grid(M, p, q, P, Q) {
  const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]), u = [(Q[0] - P[0]) / l, (Q[1] - P[1]) / l], n = [p[0] - P[0], p[1] - P[1]], k = 1 / (Math.hypot(...n) || 1), t = -Math.atan2(u[1], u[0]), at = (s, o = 0) => [P[0] + u[0] * s + n[0] * k * o, P[1] + u[1] * s + n[1] * k * o], N = Math.max(1, Math.round(l / 1.05)), v = ([a, b], y) => [a, y, b];
  // sill, sides and head of the opening, all seen from the room
  M.quad(v(P, foot), v(Q, foot), v(q, foot), v(p, foot), 0x23252d, PAINT); M.quad(v(p, head), v(q, head), v(Q, head), v(P, head), IRON, MATT); M.quad(v(p, head), v(P, head), v(P, foot), v(p, foot), IRON, MATT); M.quad(v(Q, head), v(q, head), v(q, foot), v(Q, foot), IRON, MATT);
  for (let i = 0; i <= N; i++) { const [x, z] = at(l * i / N, .08); M.box(.055, TOP - foot, .07, x, foot, z, WHITE, PAINT, t); } for (let j = 0; j <= 7; j++) { const [x, z] = at(l / 2, .08); M.box(l, .045, .06, x, foot + (TOP - foot) * j / 7 - .02, z, WHITE, PAINT, t); }
  // the lattice: two bars and slanting ones between them
  const y0 = TOP + .06, y1 = head - .06, c = (s, y) => v(at(s, .2), y), m = Math.max(2, Math.round(l / .42)) & ~1; for (const y of [y0, y1]) M.bar(c(0, y), c(l, y), .05, .05, IRON, PAINT); for (let i = 0; i < m; i++) M.bar(c(l * i / m, i % 2 ? y1 : y0), c(l * (i + 1) / m, i % 2 ? y0 : y1), .03, .03, IRON, PAINT);
}
// a star of folded paper with a lamp in it, r from its middle to its tips
export function star(M, x, y, z, r, col) {
  const R = (col >> 16 & 255) / 255, G = (col >> 8 & 255) / 255, B = (col & 255) / 255, shade = k => (Math.min(255, R * k * 255) << 16) + (Math.min(255, G * k * 255) << 8) + Math.min(255, B * k * 255 | 0), turn = .5; M.tube([x, y, z], [x, 4.19, z], .005, 0x222222, PAINT, 4);
  const D = []; for (const e of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) for (const s of [1, -1]) D.push(e.map(q => q * s)); for (const [i, j] of [[0, 1], [1, 2], [0, 2]]) for (const s of [1, -1]) for (const w of [1, -1]) { const d = [0, 0, 0]; d[i] = s * .7071; d[j] = w * .7071; D.push(d); }
  D.forEach((d, i) => { const c = Math.cos(turn), s = Math.sin(turn), e = [d[0] * c + d[2] * s, d[1], d[2] * c - d[0] * s], f = Math.abs(e[1]) > .9 ? [1, 0, 0] : [0, 1, 0], a = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], n = Math.hypot(...a), g = a.map(q => q / n), h = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], w = r * .2, at = (o, p, q) => [0, 1, 2].map(k => [x, y, z][k] + e[k] * o + g[k] * p + h[k] * q), tip = r * (i < 6 ? 1 : .86);
    const base = [[w, 0], [0, w], [-w, 0], [0, -w]].map(([p, q]) => at(r * .2, p, q)); for (let k = 0; k < 4; k++) { const m = at(tip, 0, 0), a = base[k], b = base[(k + 1) % 4]; M.sheet([[a, b], [m, m]], shade([1, .62, .8, .5][k]), [6, 0, 74, 0]); } });
}
// a notice on a stand of bent white rods, its lettering our own; it looks along `turn`
export function notice(M, S, x, z, turn) {
  const s = S.put(150, 220, (q, a, b) => { const g = q.createLinearGradient(0, 0, a, b); g.addColorStop(0, '#3a1466'); g.addColorStop(1, '#8a2a9a'); q.fillStyle = g; q.fillRect(0, 0, a, b); q.strokeStyle = 'rgba(230,170,255,.5)'; q.lineWidth = 1.5; for (let i = 0; i < 4; i++) { q.beginPath(); q.arc(a / 2, b * .55, 24 + i * 17, 0, 7); q.stroke(); } q.fillStyle = '#f6eeff'; q.textAlign = 'center'; q.font = '700 19px Arial'; q.fillText('PLANETARIUM', a / 2, 26, a * .9); q.font = '700 13px Arial'; ["TODAY'S SHOWS", 'ASK AT THE COUNTER'].forEach((t, i) => q.fillText(t, a / 2, i ? b - 14 : 48, a * .88)); for (let i = 0; i < 9; i++) q.fillRect(a * .2, 66 + i * 14, a * (.42 + i * 7 % 3 * .08), 4); });
  M.move(x, 0, z, turn, () => { M.lathe([[0, .3], [.02, .3, 0xc9cdd2], [.03, .001, 0xc9cdd2]], { seg: 20, k: METAL }); for (const e of [-1, 1]) for (const [a, b] of [[.2, .12], [.12, .2]]) M.tube([e * a, .02, 0], [e * b, .95, 0], .012, 0xe4e6ea, METAL, 6); M.box(.72, 1.02, .04, 0, .9, 0, 0x15161c, PAINT); M.board(0, .93, .024, .66, .96, 0, 1, s, 0x3a1466, SCREEN); });
}
