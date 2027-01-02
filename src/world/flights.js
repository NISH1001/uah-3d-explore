// Flights of stairs that say where their steps are. You walk on a slope over the edges of the steps; with this the feet are put on the steps themselves.
export const all = [];
export function flight(a, b, y0, y1, n, half) {      // from a [x, z] at height y0 to b at y1 in n steps, `half` to each side wide
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]); all.push({ x: a[0], z: a[1], u: (b[0] - a[0]) / l, v: (b[1] - a[1]) / l, l, y0, y1, n, half });
}
// The step under a point, for somebody at about height y; null where there is none.
export function stepAt(x, z, y) {
  let out = null; for (const s of all) { const dx = x - s.x, dz = z - s.z; if (Math.abs(dx) + Math.abs(dz) > s.l * 1.5 + 1) continue; const t = dx * s.u + dz * s.v; if (t < -.45 || t > s.l + .45 || Math.abs(dz * s.u - dx * s.v) > s.half + .1) continue; const h = t < 0 ? s.y0 : s.y0 + (s.y1 - s.y0) * Math.min(s.n, Math.floor(t / s.l * s.n) + 1) / s.n; if (Math.abs(h - y) < .6 && (out === null || Math.abs(h - y) < Math.abs(out - y))) out = h; } return out;
}
// Standing still: how far to shift, going the way (fx, fz), so that the foot lies in the middle of its step; 0 where there is no step or it is walked along sideways. `ahead`: the middle of a foot from its ankle.
export function settle(x, z, y, fx, fz, ahead = .05) {
  let out = 0, m = .6; for (const s of all) { const dx = x - s.x, dz = z - s.z; if (Math.abs(dx) + Math.abs(dz) > s.l * 1.5 + 1) continue; const c = fx * s.u + fz * s.v, t = dx * s.u + dz * s.v, w = s.l / s.n; if (Math.abs(c) < .5 || t < 0 || t > s.l - w || Math.abs(dz * s.u - dx * s.v) > s.half + .1) continue; const i = Math.floor(t / w), e = Math.abs(s.y0 + (s.y1 - s.y0) * (i + 1) / s.n - y); if (e < m) { m = e; out = ((i + .5) * w - t) / c - ahead; } } return Math.max(-.2, Math.min(.2, out));
}
