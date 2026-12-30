import * as THREE from 'three';
import { later } from '../letgo.js';
import { make, CLEAN, PAINT, STONE } from './fleetshape.js';

// The long white training tent behind the two aeroplanes. Outline, slopes, eaves and the two flat roofs over its doors are from the 2024 lidar, looks from a public picture of 2017.
// Its own frame: x along it to the east, y over the ground, z away from the shuttle (so the front is at z < 0). Guesses: the back, the far door, the posts at the ends.
const { sin, cos, PI, min, max } = Math, C0 = -1.3, C1 = 34.7, MID = 1.75, BAYS = 13, CLOTH = make(PAINT, .62, 0, 1.385), WALL = make(PAINT, .7, 0), TIN = make(PAINT, .5, .3), RED = make(PAINT, .6, .1), K = make(CLEAN, .6, .02);
export const TENT = [-803.6, 5.95, 1449, .2728], ROOFS = [[-1, 10], [23, 34]], FRONT = 15, COLUMNS = [.9, 8.1, 24.9, 32.1], DOORS = [6.9, 26.1];
// l along, r towards the shuttle: a place in the world
export const spot = (l, r) => [TENT[0] + cos(TENT[3]) * l - sin(TENT[3]) * r, TENT[2] - sin(TENT[3]) * l - cos(TENT[3]) * r];
const ROWS = [[13.1, -1.4], [13.08, 0], [12.9, 3.5], [12.72, 4.1], [12.4, 4.62], [11.6, 5.12], [9, 6.4], [6, 7.87], [3, 9.35], [.5, 10.6], [0, 10.72]];
// all round: the two straight sides in bays, the ends in six flat fields each. Gives [middle x, direction, is it at a rib]
const round = fine => { const l = [], n = fine ? 3 : 1; for (let i = 0; i < BAYS * n; i++) l.push([C1 - (C1 - C0) * i / BAYS / n, -PI / 2, i % n === 0]); for (let i = 0; i < 6 * n; i++) l.push([C0, -PI / 2 - PI * i / 6 / n, i % n === 0]); for (let i = 0; i < BAYS * n; i++) l.push([C0 + (C1 - C0) * i / BAYS / n, PI / 2, i % n === 0]); for (let i = 0; i < 6 * n; i++) l.push([C1, PI / 2 - PI * i / 6 / n, i % n === 0]); return l; };
const at = ([c, a, rib], [d, h], out = 0) => { const s = rib || h < .5 ? 0 : .07 * min(1, d / 6), e = d - s + out; return [c + cos(a) * e, h - (h > 4.2 && !rib ? .05 : 0) + out * .8, MID + sin(a) * e]; };
export const outline = (d = 13.1) => round(0).map(p => { const q = at(p, [d, 0]); return [q[0], -q[2]]; });

export const shell = q => function* (S) {
  const R = round(q), ring = r => R.map(p => at(p, r)), top = ROWS.slice(2), run = (rows, r0) => (i, k) => [k * (q ? 2.77 / 3 : 2.77), r0 + rows.slice(1, i + 1).reduce((s, v, j) => s + Math.hypot(v[0] - rows[j][0], v[1] - rows[j][1]), 0)];
  S.skin(ROWS.slice(0, 3).map(ring), { close: true, col: 0xdcd9d3, make: WALL }); S.skin(top.map(ring), { close: true, col: 0xf0eee8, make: CLOTH, run: run(top, 0) }); yield;
  if (q) { for (const p of R) if (p[2]) S.rod(ROWS.slice(1, -1).map(r => at(p, r, .012)), .035, 0xa9adae, TIN, 4); yield; const eave = R.map(p => at(p, ROWS[2], .02)); S.rod([...eave, eave[0]], .03, 0x9b9fa1, TIN, 4); yield; }
  // the flat roofs over the doors, on red lattice girders and concrete posts
  for (const [a, b] of ROOFS) { const m = (a + b) / 2; S.box(m, 5.47, -(FRONT + 8.9) / 2, b - a, .3, FRONT - 8.9, 0xbfc3c5, TIN, 0, .03); if (q) for (const z of [-FRONT + .02, -8.9]) S.box(m, 5.4, z, b - a + .06, .08, .06, 0x8d9193, TIN);
    for (const z of [-12.3, -14.2]) if (!q) S.box(m, 4.4, z, b - a - .3, 1.05, .1, 0x7a3a30, RED); else { const lo = [], n = 12, X = i => a + .25 + (b - a - .5) * i / n; for (let i = 0; i < n; i++) { const x = (X(i) + X(i + 1)) / 2; for (const e of [-.42, .42]) { S.bar([X(i), 5.42, z + e], [x, 4.42, z], .05, 0x8c2c1f, RED); S.bar([x, 4.42, z], [X(i + 1), 5.42, z + e], .05, 0x8c2c1f, RED); } } for (const [h, e] of [[5.43, -.42], [5.43, .42], [4.41, 0]]) S.bar([a + .15, h, z + e], [b - .15, h, z + e], .075, 0x83281c, RED); yield; } }
  for (const x of COLUMNS) { S.turned([[0, .37], [4.1, .37, 0xa5a196, make(STONE, .9, 0, 1.2)], [4.11, 0, 0xa5a196, K]], [x, -.5, -13.25], [x, 1, -13.25], q ? 20 : 8); S.turned([[0, .3], [.42, .07, 0x7e2519, RED], [.5, .07, 0x7e2519, RED]], [x, 3.58, -13.25], [x, 5, -13.25], q ? 14 : 6); S.bar([x, 4.22, -11.9], [x, 4.22, -14.6], .2, 0x8c3a2c, RED, .3); } yield;
  // porches with a pointed arch, white double doors with dark panes
  for (const x of DOORS) { const z = -12.95, arch = [[-1.3, 0], [-1.3, 2.35], [-1.12, 2.75], [-.72, 3.08], [0, 3.38], [.72, 3.08], [1.12, 2.75], [1.3, 2.35], [1.3, 0]], o = (d, k = 1) => arch.map(([u, h]) => [x + u * k, h ? h * k : -.5, d]); S.skin([o(z), o(-10.4)], { col: 0xe4e2dc, make: WALL }); S.plate([...o(z)].reverse(), 0xe6e4de, WALL); if (q) S.rod(o(z - .02), .045, 0x9a9c9c, TIN, 6);
    for (const e of [-1, 1]) { S.box(x + e * .46, .02, z - .03, .88, 2.1, .06, 0xf2f1ed, K); for (const [h, t] of [[.28, .68], [1.14, .74]]) S.box(x + e * .46, h, z - .055, .56, t, .03, 0x1d2427, make(CLEAN, .1, .4)); if (q) S.bar([x + e * .1, 1.0, z - .12], [x + e * .1, 1.2, z - .12], .03, 0x3a3c3d, TIN); } if (q) for (const [u, h, w, t] of [[-.95, 0, .07, 2.2], [.95, 0, .07, 2.2], [0, 2.14, 1.97, .07]]) S.box(x + u, h, z - .04, w, t, .1, 0xc9cac8, TIN); }
  // the board with its name in the bed; a bin by the door
  S.box(16.65, .3, -12.55, 5.2, 1.3, .3, 0xe9e8e4, WALL); S.box(16.65, -.4, -12.55, 4.8, .72, .2, 0x8f8b82, WALL); S.box(4.7, -.05, -13.2, .55, 1.05, .55, 0xb0a06f, WALL, 0, .04); yield;
};
// the low stones round the planting bed
export const BED = Array.from({ length: 21 }, (_, i) => { const a = PI * i / 20; return [16.8 + cos(a) * 6.7, 11.2 + sin(a) * 4.2]; });
export const stones = y => function* (S) { for (let i = 1; i < BED.length; i++) { const [a, b] = [BED[i - 1], BED[i]], n = max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .33)); for (let k = 0; k < n; k++) { const t = (k + .5) / n, p = spot(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), e = (i * 7 + k * 3) % 5; S.box(p[0], y(...p) - .12, p[1], .3, .27 + e * .008, .2, [0x8d8577, 0x9a9183, 0x857c6f, 0x948a7a, 0x8a8375][e], make(STONE, .95, 0), Math.atan2(b[0] - a[0], b[1] - a[1]) + TENT[3] - PI / 2, .03); } if (i % 4 === 0) yield; } yield; };
export const PLANTS = [[21.6, 13, 1.45, 3.5, 0], [12, 13, 1.55, 3.6, 0], [19.4, 12.1, .5, 2.7, 1], [16.7, 11.9, .45, 2.5, 1], [14.2, 12.1, .5, 2.7, 1], [20.2, 13.7, .55, .85, 0], [19.2, 14.1, .7, .5, 0], [16.9, 14, .5, .6, 0], [16.2, 14.2, .5, .55, 0], [16.5, 14.7, .7, .35, 0], [13.4, 13.9, .7, .45, 0], [12.3, 13.9, .5, .9, 0]];
// plain letters on the board
export function name(touch) {
  const k = touch ? 1 : 2, map = later(256 * k, 48 * k, (c, W, H) => { c.fillStyle = '#4b4d50'; c.font = `bold ${38 * k}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ASTROTREK', W / 2, H / 2, W * .96); }), g = new THREE.PlaneGeometry(4.1, .77); g.rotateY(PI); g.translate(16.65, .96, -12.72); g.rotateY(TENT[3]); g.translate(TENT[0], TENT[1], TENT[2]);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, transparent: true, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false, name: 'nocollide' })); m.receiveShadow = true; m.name = 'tent name'; return m;
}
