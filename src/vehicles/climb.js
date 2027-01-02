// Getting into a car and out of it: up to the door, the door swings open, in, and shut again. Somebody who gets in has the seat from the start; this only shows how they come to sit in it, and the car waits meanwhile.
import * as tone from '../audio/tone.js';
const soft = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, SEEN = 60, LONG = 1.25, WALK = 1.7;
const local = (D, x, z) => { const a = x - D.x, b = z - D.z, C = Math.cos(D.h), S = Math.sin(D.h); return [a * C - b * S, a * S + b * C]; };

// A: a seat somebody has. k: 0 beside the door, 1 seated. from: where they come from. Without k they simply sit there.
export function comeIn(D, A, pos) {
  const [x, z] = local(D, pos.x, pos.z), g = beside(D, A), d = Math.hypot(x - g[0], z - g[1]); if (d > 3.2 || x * A.seat < 0 && Math.abs(z) < D.halfL) return A.k = A.to = 1;
  A.k = 0; A.to = 1; A.from = [x, z]; A.gone = 0; A.way = Math.max(.05, d / WALK);
}
// spot: where they will stand
export function goOut(D, A, spot) { A.k = 1; A.to = 0; A.from = null; A.spot = null; if (spot) { const [x, z] = local(D, spot.x, spot.z); if (x * A.seat > 0 && Math.abs(z - D.seat(A.seat).z) < 1.6) A.spot = [x, z + (A.back || 0)]; } }
const beside = (D, A) => { const s = D.seat(A.seat); return [A.seat * (D.s.W / 2 + .46), s.z + (A.back || 0) + .12]; };
export const near = (D, player) => Math.hypot(D.x - player.pos.x, D.z - player.pos.z) < SEEN;

// One step for everybody in a seat of this car. True while somebody is on the way in or out, or a door is still open.
export function work(D, seats, dt) {
  const T = D.doors; if (!T) return false; let busy = false;
  for (const d of T.list) {
    const A = seats.find(A => A.seat === d.s && !!A.back === d.back && A.k !== undefined && A.k !== A.to), was = d.at; d.to = 0; if (!A) continue; busy = true;
    if (A.from && A.gone < 1) { A.gone = Math.min(1, A.gone + dt / A.way); if (A.gone > .55) d.to = 1; continue; } d.to = 1; if (was > .6) A.k = A.to > A.k ? Math.min(1, A.k + dt / LONG) : Math.max(0, A.k - dt / LONG);
  }
  const open = T.list.map(d => d.at > 0); T.update(dt); T.list.forEach((d, i) => { if (D.heard !== false && open[i] && d.at === 0) tone.thud(.35); }); return busy || !T.still;
}
// Where they are right now, in the car's own axes, how far they have turned, how far they sit and how they step.
export function shape(D, A, s) {
  const k = A.k ?? 1; if (k >= 1) return { x: s.x, y: s.y - .47, z: s.z, yaw: 0, sit: 1, step: 0 }; const g = A.to ? beside(D, A) : A.spot || beside(D, A), q = soft((k - .2) / .8), t = { x: g[0] + (s.x - g[0]) * q, y: (s.y - .47) * soft(k / .7), z: g[1] + (s.z - g[1]) * q, yaw: A.seat * Math.PI / 2 * (1 - soft(k / .75)), sit: soft(k / .7), step: 0 };
  if (A.from && A.gone < 1) { const u = A.gone, dx = g[0] - A.from[0], dz = g[1] - A.from[1]; t.x = A.from[0] + dx * u; t.z = A.from[1] + dz * u; if (Math.hypot(dx, dz) > .5) { const w = Math.atan2(-dx, -dz), v = soft((u - .7) / .3); t.yaw = w + Math.atan2(Math.sin(t.yaw - w), Math.cos(t.yaw - w)) * v; t.step = Math.sin(u * A.way * 9) * (1 - v); } }
  return t;
}
export const stride = (R, v) => { R.pose('thighL', v * .5, -.03); R.pose('thighR', -v * .5, .03); R.pose('shinL', -Math.max(0, -v) * .6); R.pose('shinR', -Math.max(0, v) * .6); R.pose('armL', -v * .35, -.06); R.pose('armR', v * .35, .06); };
