// A concrete kerb along a line of points about a metre apart: a face to the street, a flat top, a low back. src/world/bumps.js makes feet and wheels step up on it.
import { STONE } from './town.js';
import { bump } from './bumps.js';
import { CONCRETE } from './stuff.js';
export const fine = (P, step = 1) => P.flatMap((p, i) => { if (!i) return [p]; const a = P[i - 1], n = Math.max(1, Math.round(Math.hypot(p[0] - a[0], p[1] - a[1]) / step)); return Array.from({ length: n }, (_, k) => [a[0] + (p[0] - a[0]) * (k + 1) / n, a[1] + (p[1] - a[1]) * (k + 1) / n]); });
// from, to, run: only these of its stretches, the first of them so many metres along it; bumps: false when its bumps are known already
export function kerbs(T, y, P, { h = .125, w = .16, hex = 0x9c978b, gutter = 0, from = 1, to = P.length - 1, run = 0, bumps = true } = {}) {
  const o = from - 1, N = [], H = []; for (let k = o; k <= to; k++) { const u = P[Math.max(0, k - 1)], v = P[Math.min(P.length - 1, k + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; N.push([-(v[1] - u[1]) / l * w / 2, (v[0] - u[0]) / l * w / 2]); H.push(y(P[k][0], P[k][1])); }
  for (let i = from; i <= to; i++) {
    const [a, b] = [P[i - 1], P[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .02) continue; if (bumps && h > .06 && h < .2) bump(a, b, 0, w / 2, h); T.at = [a[0], a[1]]; const p = (k, s, up) => [P[k][0] + N[k - o][0] * s, H[k - o] + up, P[k][1] + N[k - o][1] * s], uv = k => [[run, 0], [run + L, 0], [run + L, k], [run, k]], j = i - 1;
    T.face(STONE, hex, [p(i, 1, -.06), p(j, 1, -.06), p(j, .86, h), p(i, .86, h)], uv(h)); T.face(STONE, hex, [p(i, .86, h), p(j, .86, h), p(j, -.86, h), p(i, -.86, h)], uv(w)); T.face(STONE, hex, [p(j, -1, -.06), p(i, -1, -.06), p(i, -.86, h), p(j, -.86, h)], uv(h));
    if (gutter) { const q = (k, s) => { const x = P[k][0] + N[k - o][0] * s, z = P[k][1] + N[k - o][1] * s; return [x, y(x, z) + .014, z]; }, s = -1 - gutter * 2 / w; T.face(CONCRETE, 0xaaa69b, [q(j, s), q(i, s), q(i, -.9), q(j, -.9)], uv(gutter), [0, 0, 0, 0], false); } run += L;
  }
}
