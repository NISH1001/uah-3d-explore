import * as THREE from 'three';
import { Shape, Sheet, materials, MATT, METAL } from './hallmesh.js';
import { O, U, N, FLOOR, RISE } from './museum.js';
import { RAISE } from './museumrooms.js';
import { spaces } from './museumspaces.js';
import { Tunnel } from './tunnelroom.js';
import { tunnelShape } from './tunnelshape.js';
import { LitRoom, places, INK, BOARD } from './litroom.js';
import { mars, MARS } from './marsroom.js';
import { tickets, TICKET_HALL } from './ticketsroom.js';
import { shop, SHOP_ROOM } from './shoproom.js';
import { way, WAY_ROOM } from './wayroom.js';

// Inside the front of the main building: the glass wing with the shop, the ticket hall and the Mars gallery; the rooms behind them are in src/rocket-center/museumspaces.js. Fetched when one comes near.
// The gallery "Discovering Mars: Robot Explorers" (built in src/rocket-center/marsroom.js): the picture wall, the red floor behind its rail, and full-size models of five machines, from left to right in their real order.
// The machines have the sizes NASA gives. The gallery's room and the counter at the west end are as they were in November 2026.
const TAU = Math.PI * 2, D90 = Math.PI / 2, BLACK = 0x15161a, BLUE_ = 0x1d2f49, W = 0xe9e8e3, SILVER = 0xc6cacc, GOLD = 0xc79a35, CON = 0x8f887a, GREY = 0x8b8e91, m4 = () => new THREE.Matrix4();

export async function build(rest, touch) {
  const S = new Sheet(touch ? 1024 : 2048, 1.625), solid = [], parts = [], block = (w, h, d, x, y, z, turn = 0) => solid.push({ w, h, d, x, y, z, turn }), add = (name, f, low = 0) => { const M = new Shape([O, U, N, FLOOR - low]), k = solid.length; f(M); if (low) for (const o of solid.slice(k)) o.y = (o.y || 0) - low; parts.push([name, M]); }, rooms = [], lit = (about, f, low = 0) => { add(about.name, f, low); rooms.push([about, parts.pop()[1]]); }, T = (...a) => S.text(...a), put = (M, slot, x, y, z, h, fx, fz, col, k) => M.board(x, y, z, h * slot.ratio, h, fx, fz, slot, col, k);
  const slab = (M, w, h, d, x, y, z, col, k, turn) => { M.box(w, h, d, x, y, z, col, k, turn); block(w, h, d, x, y, z, turn); };
  // draws what f draws, turned by t and moved to (x, z), with what one bumps into there
  const moved = (M, x, z, t, f) => { const n = solid.length, c = Math.cos(t), s = Math.sin(t); M.move(x, 0, z, t, f); for (const o of solid.slice(n)) { const u = o.x; o.x = u * c + o.z * s + x; o.z = o.z * c - u * s + z; if (!o.r) o.turn += t; } };
  // a wall between two points, seen from its left side when going from a to b, with openings [from, to, height]
  const wall = (M, a, b, h, col, k = MATT, open = [], hard = true) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = s => [a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l], f = (p, q, y0, y1) => { const [u, v] = at(p), [m, n] = at(q); M.quad([u, y1, v], [m, y1, n], [m, y0, n], [u, y0, v], col, k, [p / l, 1 - y1 / h, q / l, 1 - y0 / h]); if (hard && !y0) block(q - p, y1, .16, (u + m) / 2, 0, (v + n) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0])); }; let s = 0; for (const [p, q, y] of open) { if (p > s) f(s, p, 0, h); f(p, q, y, h); s = q; } if (l > s) f(s, l, 0, h); };
  const floor = (M, [a0, a1, b0, b1], col, k, y = 0) => M.quad([a0, y, b0], [a1, y, b0], [a1, y, b1], [a0, y, b1], col, k), lid = (M, [a0, a1, b0, b1], y, col, k = MATT) => M.quad([a0, y, b1], [a1, y, b1], [a1, y, b0], [a0, y, b0], col, k);
  const rail = (M, L, h = 1) => { for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.7)), q = f => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; M.tube([a[0], h, a[1]], [b[0], h, b[1]], .03, SILVER, METAL, 8); M.bar([a[0], .58, a[1]], [b[0], .58, b[1]], .03, .04, SILVER, METAL); M.bar([a[0], .13, a[1]], [b[0], .13, b[1]], .02, .2, 0x9ea3a6, METAL); for (let k = 0; k <= n; k++) { const [x, z] = q(k / n); M.box(.05, h, .06, x, 0, z, SILVER, METAL); } block(l, 1.25, .1, (a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0])); } };

  // ---- the glass wing: the shop, and at its west end the wide steps up to the tickets: src/rocket-center/shoproom.js
  lit(SHOP_ROOM, M => shop(M, { wall, slab, moved, solid, T, S }), RISE); await rest();

  // ---- the ticket hall: src/rocket-center/ticketsroom.js
  lit(TICKET_HALL, M => tickets(M, { wall, slab, moved, solid, T, S })); await rest();

  // ---- the Mars gallery: src/rocket-center/marsroom.js
  lit(MARS, M => mars(M, { rail, block, S, moved, door: (M, x, y, z) => { const s = T('Dare to Explore', 56, '#f4f3ee'); M.board(x, y, z, .3 * s.ratio + .2, .4, 0, 1, [0, 0, 0, 0], 0x1d2f49, BOARD); M.board(x, y + .05, z + .015, .3 * s.ratio, .3, 0, 1, s, 0x1d2f49, INK); } }), -RAISE); await rest();

  // ---- the long low hall behind the shop, the way to the planetarium: src/rocket-center/wayroom.js
  lit(WAY_ROOM, M => way(M, { wall, block, T })); await rest();

  // ---- all the rooms behind: src/rocket-center/museumspaces.js
  await spaces({ add, lit, wall, rail, slab, block, solid, put, T, S, touch, rest }); await rest();

  const M = materials(S.texture(), [O, U, N, FLOOR], 1), all = new THREE.Group(); let dots = 0; for (const [name, s] of parts) { const m = s.mesh(M.solid); m.name = 'museum ' + name; dots += s.n; all.add(m); s.P = s.N = s.C = s.K = s.U = s.I = null; await rest(); }
  const bent = tunnelShape({ low: touch }); await rest(); const tunnel = new Tunnel(touch, M.eye, bent); tunnel.mesh.position.set(O[0], FLOOR, O[1]); tunnel.mesh.rotation.y = Math.atan2(N[0], N[1]); all.add(tunnel.mesh); await rest();
  // rooms with light of their own
  const lights = []; for (const [about, s] of rooms) { s.spots = places(s); await rest(); const r = new LitRoom(s, M.solid.uniforms.uSheet.value, M.eye, about, touch); s.spots = null; all.add(r.mesh); dots += r.dots; lights.push(r); await rest(); }
  return { all, solid, rooms, eye: M.eye, dots: dots + tunnel.dots, step: r => { for (const l of lights) l.step(M.eye, r); tunnel.step(Math.hypot(Math.max(0, -37 - M.eye.x, M.eye.x + 29), Math.max(0, 23.4 - M.eye.z, M.eye.z - 38)), r); } };
}
