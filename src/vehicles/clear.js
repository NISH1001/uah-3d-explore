import { specOf } from './traffic.js';

// Nobody stands inside a car. Parked cars are walls, but one that is moving is not, so whoever walks into it, or is there
// when it stops, is moved out to the nearer side.
const GAP = .3;
export function keepClear(people, cars, dt) {
  for (const p of people) { if (!p.on || p.hidden || p.inn || p.car || p.aboard) continue; const P = p.pos;
    for (const c of cars) { const dx = P.x - c.x, dz = P.z - c.z; if (dx * dx + dz * dz > 16 || Math.abs(P.y - c.y) > 1.8) continue; const s = specOf(c.kind); if (!s) continue;
      const S = Math.sin(c.h), C = Math.cos(c.h), a = dx * C - dz * S, b = dx * S + dz * C, W = s.W / 2 + GAP, L = s.L / 2 + GAP; if (Math.abs(a) >= W || Math.abs(b) >= L) continue;
      const side = W - Math.abs(a), end = L - Math.abs(b), most = 3.5 * dt; let u = 0, v = 0; if (side <= end + .5) u = Math.min(side, most) * (a < 0 ? -1 : 1); else v = Math.min(end, most) * (b < 0 ? -1 : 1);
      // Somebody whose way leads through a car that has stopped for them would stand there for good, and so would the car: after a moment they walk round the back of it.
      if (!(Math.abs(c.v) > .5) && !p.life && !p.act && !p.group && !p.talking) { p.pinned = (p.pinned || 0) + dt * 2; if (p.pinned > 2) { u = 0; v = 1.4 * dt; if (side > .05) u = Math.min(side, most) * (a < 0 ? -1 : 1); } }
      P.x += u * C + v * S; P.z += -u * S + v * C; }
    if (p.pinned > 0) p.pinned = Math.min(p.pinned, 5) - dt; }
}

// Whose car it is, on a name tag over the roof when you are near.
export function ownerTags(scene, cars, commuter, card, terrain) {
  const tags = [...cars.filter(c => c.owner), commuter].map(c => { const s = card(`${c.owner || c.person.name}’s Tesla`); scene.add(s); return { c, s }; });
  return (P, driven) => { for (const { c, s } of tags) { const y = terrain.floorAt(c.x, c.z, P.y + 3); s.visible = c !== driven && c.on !== false && Math.hypot(P.x - c.x, P.z - c.z) < 13 && Math.abs(P.y - y) < 4; if (s.visible) s.position.set(c.x, y + 1.75, c.z); } };
}

// The laser scan gives the middle of a crown, which can hang over a road. The trunk belongs beside it: move it to the kerb, or leave the
// tree out where there is no room between two roads.
export function treesOffRoads(world) {
  const roads = world.roads.filter(r => !['footway', 'cycleway', 'steps', 'path', 'pedestrian'].includes(r.kind) && !r.bridge), box = roads.map(r => { const m = r.w / 2 + 1; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of r.pts) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } return [a - m, b + m, c - m, d + m]; });
  const worst = (x, z) => { let b = null; for (let n = 0; n < roads.length; n++) { const B = box[n]; if (x < B[0] || x > B[1] || z < B[2] || z > B[3]) continue; const r = roads[n]; for (let k = 1; k < r.pts.length; k++) { const [ax, az] = r.pts[k - 1], [bx, bz] = r.pts[k], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), ox = x - ax - dx * t, oz = z - az - dz * t, d = Math.hypot(ox, oz), over = r.w / 2 + 1 - d; if (over > 0 && (!b || over > b.over)) b = { over, ox: d > .05 ? ox / d : -dz / Math.hypot(dx, dz), oz: d > .05 ? oz / d : dx / Math.hypot(dx, dz) }; } } return b; };
  world.trees = world.trees.filter(t => { let b = worst(t[0], t[1]); if (!b || b.over < .5) return true; for (let i = 0; b && i < 3; i++) { t[0] += b.ox * (b.over + .02); t[1] += b.oz * (b.over + .02); b = worst(t[0], t[1]); } return !b; });
}
