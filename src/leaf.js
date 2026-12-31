// The rule for every door leaf in the game: it is solid whether shut, open or swinging. Whoever it swings into is eased out of its way; with no room to go, the leaf waits (see gap).
// l: { x, z, y } the hinge at the floor, { u, v } the way the leaf points, w its width, col its collider. It keeps `on`, `was` and `side` for itself.
const off = (l, q, side) => {
  const x = q.x - l.x, z = q.z - l.z, k = Math.max(0, Math.min(l.w, x * l.u + z * l.v)); let X = x - l.u * k, Z = z - l.v * k; const r = Math.hypot(X, Z), s = Math.sign(-X * l.v + Z * l.u) || 1, w = side || s;
  if (r < .02 || s !== w) { X = -l.v * w; Z = l.u * w; } else { X /= r; Z /= r; } return { r: s === w ? r : -r, X, Z, s };
};
const near = (l, q) => Math.hypot(q.x - l.x, q.z - l.z) < 2.6 && Math.abs(q.y - l.y) < 1.6;
// How far P is from the leaf, on the side it was last seen on: a swing that makes this too small has to wait.
export const gap = (l, P) => near(l, P) ? off(l, P, l.on === false ? l.side : l.was).r : 9;
// You: P are your feet, physics moves them with all walls in mind.
export function aside(l, P, physics, dt, near_ = .32) {
  let on = true; if (near(l, P)) { let o = off(l, P); if (o.r < near_) { if (l.on !== false) l.side = l.was || o.s; o = off(l, P, l.side);
    // Wedged between it and a wall, nothing gives: then it is tried again only when you or the leaf have moved, or after a moment.
    const s = l.stuck; if (!s || Math.abs(s.x - P.x) + Math.abs(s.z - P.z) + Math.abs(s.u - l.u) + Math.abs(s.v - l.v) > 1e-3 || --s.n < 0) { const x = P.x, z = P.z; physics.move(P, { x: o.X * Math.min(near_ + .02 - o.r, 2.6 * dt), y: 0, z: o.Z * Math.min(near_ + .02 - o.r, 2.6 * dt) }, true); l.stuck = Math.abs(P.x - x) + Math.abs(P.z - z) < 1e-4 ? { x: P.x, z: P.z, u: l.u, v: l.v, n: 10 } : null; }
    on = off(l, P, l.side).r > near_; } else l.was = o.s; }
  if (on !== (l.on ?? true)) { l.on = on; l.col.setEnabled(on); }
}
