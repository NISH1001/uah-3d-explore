// Every kerb there is, as something to step up on, roll over or run into. The ground itself is a smooth surface with a point every two metres; the kerbs are drawn on it, and tell this file where they stand.
// They are some ten thousands, so their numbers lie in one long list, seven for each: x, z, which way it runs (u, v), length, half its width, height.
const CELL = 4, cells = new Map(), key = (i, j) => i * 65536 + j; let K = new Float64Array(7 * 4096), end = 0;
export function bump(a, b, off, half, h) {      // from a to b, its top `off` to the side of that line and `half` to each side wide, h high
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .02) return; const u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l, x = a[0] - v * off, z = a[1] + u * off, s = end; if (end + 7 > K.length) { const n = new Float64Array(K.length * 2); n.set(K); K = n; } K[s] = x; K[s + 1] = z; K[s + 2] = u; K[s + 3] = v; K[s + 4] = l; K[s + 5] = half; K[s + 6] = h; end += 7;
  const X = [x, x + u * l], Z = [z, z + v * l]; for (let i = Math.floor((Math.min(...X) - .6) / CELL); i <= (Math.max(...X) + .6) / CELL; i++) for (let j = Math.floor((Math.min(...Z) - .6) / CELL); j <= (Math.max(...Z) + .6) / CELL; j++) { const k = key(i, j); if (cells.has(k)) cells.get(k).push(s); else cells.set(k, [s]); }
}
// How high something stands there; `soft`: over how many metres it rises, for a foot or a wheel that meets the edge.
export function bumpAt(x, z, soft = .1) {
  const L = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); let out = 0; if (!L) return 0;
  for (const s of L) { const dx = x - K[s], dz = z - K[s + 1], u = K[s + 2], v = K[s + 3], l = K[s + 4], t = dx * u + dz * v, e = t < 0 ? -t : t > l ? t - l : 0; if (e > soft) continue; const d = Math.hypot(Math.max(0, Math.abs(dz * u - dx * v) - K[s + 5]), e); if (d < soft) { const k = 1 - d / soft; out = Math.max(out, K[s + 6] * k * (2 - k)); } } return out;
}

// How high the middle of a wheel is lifted there: a round tyre meets the edge before its middle does. `s`, `c`: which way it rolls; `r`: its radius.
export function tyreAt(x, z, s, c, r = .36) {
  let out = bumpAt(x, z, .05); for (const d of [.09, .18, .27]) for (const e of [-1, 1]) out = Math.max(out, bumpAt(x + s * d * e, z + c * d * e, .05) - r + Math.sqrt(r * r - d * d)); return out;
}

const WHEELS = { bike: [.52, .16], skate: [.25, .05], scooter: [.42, .09] };      // how far from the middle, and how soon they meet the edge
// One step of the game: what the kerbs do to somebody on foot or on wheels. P: the player.
export function meet(P, h) {
  const { cur: c, terrain: T } = P, w = WHEELS[P.mode], g = T.heightAt(c.x, c.z), up = c.y - g, near = Math.abs(up) < 1.6, fx = -Math.sin(P.heading), fz = -Math.cos(P.heading), lift = b => Math.max(0, b - Math.max(0, up - .04)), B = P.bumps ||= { y: 0, tilt: 0, f: 0, b: 0, jolt: 0 }; let y = 0, tilt = 0;
  if (near && w) {
    const [d, soft] = w, f = lift(bumpAt(c.x + fx * d, c.z + fz * d, soft)), b = lift(bumpAt(c.x - fx * d, c.z - fz * d, soft)), u = P.speed, rise = Math.max(0, u >= 0 ? f - B.f : b - B.b) + .6 * Math.max(0, u >= 0 ? b - B.b : f - B.f);
    if (rise > 0 && P.grounded && Math.abs(u) > .8) {      // up the face of it: that costs speed, on small hard wheels nearly all of it
      const was = u; if (P.mode === 'bike') P.speed *= Math.max(.2, 1 - 1.5 * rise); else P.speed = Math.sign(u) * Math.max(.8, Math.abs(u) * (1 - (P.mode === 'skate' ? 9 : 5) * rise)); const j = Math.min(1, rise * Math.abs(was) * .9); B.jolt = Math.min(1, B.jolt + j); if (j > .1) P.knock?.(Math.min(.4, j * .5));
    }
    B.f = f; B.b = b; y = (f + b) / 2; tilt = Math.atan2(f - b, d * 2);
  } else { B.f = B.b = 0; if (near) { const r = .12 + Math.min(.16, P.speed * .04); y = lift(Math.max(bumpAt(c.x, c.z, .16), P.speed > .4 ? bumpAt(c.x + P.vel.x / P.speed * r, c.z + P.vel.z / P.speed * r, .1) : 0)); } }
  const e = 1 - Math.exp(-h * (w ? 45 : y > B.y ? 22 : 14)); B.y += (y - B.y) * e; B.tilt += (tilt - B.tilt) * e; B.jolt *= Math.exp(-7 * h);
}
