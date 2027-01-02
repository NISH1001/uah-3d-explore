import * as THREE from 'three';
import { PAINT, METAL, GLOW, CONCRETE } from './hallmesh.js';
import { ROOMS } from './museumrooms.js';

// The little dark room beside the tickets, open to them: black walls, planets painted in bands on threads and specks of paint that glow under black light. It belongs to the unit of the tickets.
// Its light was worked out once (tools/bake_room.mjs): two violet tubes, a blue lamp on the back wall, and what falls in from the ticket hall. Guessed: tubes, lamp, specks.
const D90 = Math.PI / 2, WHITE = 0xe9e8e3, DARK = 0x15161a, SILVER = 0xc6cacc, SAND = 0xa59d90, WOOD = 0x6b4526, X0 = -26.8, X1 = -22.2, Z0 = 23.9, Z1 = 28.1, SILL = 23.6, IN0 = -26.4, IN1 = -22.6, HEAD = 2.9, H = 3.8;
const HUE = [0xff5a3c, 0x35d0c8, 0xf5d23c, 0x4a7bff, 0xff62b8, 0x6fe06a, 0xf2efe4], VIOLET = [.36, .16, 1], TUBES_ = [[-25.7, 25.1], [-23.3, 27.1]], shine = n => [6, 0, n, 0];
export const PLANETS = { name: 'planets', box: [[X0, 0, Z0], [X1, H, Z1]], mid: [-24.5, 1.6, 26], bright: 2.1, wall: 1, air: 0,
  lamps: () => [[[-23.4, 3.55, 25.4], [-23.15, 1.9, Z1], 900, 34, .05, [.06, .14, 1]]],
  glow: [{ at: [-24.5, 1.7, 23.3], size: [3.6, 2.4], to: [-24.5, .6, 27], watts: 62, color: [1, .8, .55] }, ...TUBES_.map(([a, b]) => ({ at: [a, H - .16, b], size: [1.1, .06], to: [a, 0, b], watts: 13, color: VIOLET }))] };
export const planets = (M, { T, put, solid, walls }) => {
  const r = ROOMS.find(q => q.id === 'planets');
  // walls, ceiling and floor; the floor is that of the tickets and goes on to the edge of theirs
  walls(M, r, 0, 0x1c1e27); M.quad([X0, H, Z1], [X1, H, Z1], [X1, H, Z0], [X0, H, Z0], 0x1b1c20); M.quad([X0, 0, Z0], [X1, 0, Z0], [X1, 0, Z1], [X0, 0, Z1], 0x7a7467, [25, 205, 0, 0]); M.quad([IN0, 0, SILL], [IN1, 0, SILL], [IN1, 0, Z0], [IN0, 0, Z0], 0x7a7467, [25, 205, 0, 0]);
  // the opening, as deep as the wall is thick, and the dark strip where the floors meet
  M.quad([IN0, HEAD, Z0], [IN0, HEAD, SILL], [IN0, 0, SILL], [IN0, 0, Z0], SAND, CONCRETE); M.quad([IN1, HEAD, SILL], [IN1, HEAD, Z0], [IN1, 0, Z0], [IN1, 0, SILL], SAND, CONCRETE); M.quad([IN0, HEAD, Z0], [IN1, HEAD, Z0], [IN1, HEAD, SILL], [IN0, HEAD, SILL], SAND, CONCRETE); M.quad([IN0, .003, SILL + .01], [IN1, .003, SILL + .01], [IN1, .003, SILL + .06], [IN0, .003, SILL + .06], 0x35332f, PAINT);
  M.box(X1 - X0, .1, .025, (X0 + X1) / 2, 0, Z1 - .012, DARK, PAINT); for (const x of [X0 + .012, X1 - .012]) M.box(.025, .1, Z1 - Z0, x, 0, 26, DARK, PAINT);
  // a grid of thin bars under the ceiling, the black lights in it
  for (let i = 1; i < 4; i++) { M.box(.03, .02, 4.2, X0 + i * 1.15, H - .06, 26, 0x2c2d33, PAINT); M.box(4.6, .02, .03, -24.5, H - .06, 23.9 + i * 1.05, 0x2c2d33, PAINT); }
  for (const [x, z] of TUBES_) { M.box(1.24, .05, .1, x, H - .1, z, DARK, PAINT); M.box(1.12, .025, .03, x, H - .13, z, 0x5a34ff, shine(120)); }
  M.box(.03, .1, .03, -23.4, H - .14, 25.4, DARK, PAINT); M.at(new THREE.Matrix4().makeRotationX(-.96).setPosition(-23.4, H - .2, 25.4), () => { M.lathe([[-.11, .048, 0x2436d8], [-.11, .058, DARK], [.09, .05, DARK], [.09, .001, DARK]], { seg: 12, k: PAINT }); M.lathe([[-.08, .001], [-.08, .046, 0x4a62ff]], { seg: 10, k: GLOW }); });
  // two leaves of dark wood, shut; a black door, a white stand with holes
  M.box(2.5, 3.72, .05, -25.45, 0, Z1 - .03, 0x0b0b0d, PAINT); for (const e of [-1, 1]) { M.box(1, 2.35, .05, -25.45 + e * .515, .02, Z1 - .07, WOOD, PAINT); M.box(1, 1.24, .05, -25.45 + e * .515, 2.42, Z1 - .07, WOOD, PAINT); M.box(.1, .42, .02, -25.45 + e * .09, .85, Z1 - .11, 0xc9a04a, METAL); } put(M, T('EMERGENCY EXIT\nDO NOT ENTER', 40, '#f4f3ee'), -25.98, 1.42, Z1 - .1, .2, 0, -1, 0xb0201c); M.box(.05, 2.1, .95, X1 - .03, 0, 26.7, 0x1d1f27, PAINT); M.box(.04, .22, .07, X1 - .07, .95, 26.35, SILVER, METAL);
  M.box(.06, 1.25, .45, X0 + .3, 0, 25, WHITE, PAINT); for (const v of [.22, .55, .88]) M.at(new THREE.Matrix4().makeRotationZ(-D90).setPosition(X0 + .33, v, 25), () => M.lathe([[0, .1], [.004, .1, DARK], [.005, .001, DARK]], { seg: 16, k: PAINT })); solid.push({ r: .25, h: 1.25, x: X0 + .3, z: 25 });
  // the planets: their paint shines by itself, a little less towards the shaded underside
  const dim = (c, f) => [16, 8, 0].reduce((s, k) => s + (Math.round((c >> k & 255) * f) << k), 0);
  for (let i = 0; i < 38; i++) { const x = X0 + .4 + (i * .61803 % 1) * 3.8, z = 24.5 + (i * .7549 % 1) * 3.2, q = i % 5 === 0 ? .085 : i % 3 === 0 ? .055 : .026, y = 2.15 + (i * .4142 % 1) * 1.3, c = i % 7, big = q > .05, n = big ? 10 : 7, R = []; for (let k = 0; k <= n; k++) { const t = -D90 + k / n * Math.PI; R.push([y + Math.sin(t) * q, Math.max(1e-4, Math.cos(t) * q), dim(HUE[(c + (Math.floor(k / n * 7) % 3) * 2) % 7], .8 + .2 * Math.sin(t))]); } M.lathe(R, { seg: big ? 18 : 10, k: shine(big ? 26 : 34), x, z }); if (q > .04) M.tube([x, y + q, z], [x, H, z], .0025, 0x8f9397, PAINT, 3); }
  // specks of the same paint on walls and ceiling
  const any = n => { const v = Math.sin(n * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); }; for (let i = 0; i < 84; i++) { const u = any(i), v = any(i + 200), s = .005 + .007 * any(i + 400), c = dim(HUE[i % 7], .9), k = shine(30), side = i % 4; if (side === 0) { const x = X0 + .2 + u * 4.2, z = 24.1 + v * 3.8; M.quad([x - s, H - .004, z + s], [x + s, H - .004, z + s], [x + s, H - .004, z - s], [x - s, H - .004, z - s], c, k); } else if (side === 1) { const x = -24.1 + u * 1.8, y = 1.2 + v * 2.5; M.quad([x + s, y + s, Z1 - .004], [x - s, y + s, Z1 - .004], [x - s, y - s, Z1 - .004], [x + s, y - s, Z1 - .004], c, k); } else { const e = side === 2 ? 1 : -1, x = e > 0 ? X0 + .004 : X1 - .004, z = 24.1 + u * (e > 0 ? 3.8 : 2), y = 1.3 + v * 2.4; M.quad([x, y + s, z + s * e], [x, y + s, z - s * e], [x, y - s, z - s * e], [x, y - s, z + s * e], c, k); } }
};
