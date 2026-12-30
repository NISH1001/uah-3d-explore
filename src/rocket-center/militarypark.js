import * as THREE from 'three';
import { Kit } from '../outer.js';
import { merge, paintMat } from './rocketshape.js';
import { Piece } from './shapes.js';
import { buildMoon, moonY, CRATER, SMALL, TOWER } from './parkground.js';
import { chinook, huey, heliMarks } from './helicopters.js';
import { ARMY, make, mesh, pieces, shade, whole } from './fleetshape.js';
import { detail } from './detail.js';
import { contact } from './moonrocket.js';
import { GUARD } from './guard.js';
import { shut } from './outside.js';

// The south-west of the grounds: the moon craters with the lunar module, the helicopters, the missiles and vehicles. Places, sizes and directions from the 2024 lidar and a 2026 aerial picture,
// looks as in 2023 and 2025. No insignia, no people. The ground under it is src/rocket-center/parkground.js.
export const GROUND_PLACES = [['Lunar crater', -1034.6, 1425.6, -1022.3, 1430.2], ['Chinook helicopter', -1027.6, 1456.4, -1021, 1464.6]];
const { sin, cos, PI } = Math, ring = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [c.x + cos(a) * r, c.z + sin(a) * r]; });

// the post under the smaller helicopter: a plate with bolts, webs, a cradle under the skids' tubes
const IRON = make(ARMY, .78, .03), post = h => function* (S) { const c = 0x34372f; S.turned([[-.3, .7], [.02, .7, 0x55574f, IRON], [.05, .68, 0x55574f, IRON], [.051, 0, 0x55574f, IRON]], [0, 0, 0], [0, 1, 0], 28); S.turned([[0, .17], [h, .14, c, IRON]], [0, 0, 0], [0, 1, 0], 18); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; S.turned([[0, .04], [.05, .04, 0x8a8a80, IRON], [.051, 0, 0x8a8a80, IRON]], [cos(a) * .55, .05, sin(a) * .55], [cos(a) * .55, 1, sin(a) * .55], 6); if (i % 2 === 0) S.slab([[cos(a) * .15, .05, sin(a) * .15 - .01], [cos(a) * .52, .05, sin(a) * .52 - .01], [cos(a) * .15, .6, sin(a) * .15 - .01]], [sin(a) * .02, 0, cos(a) * .02 + .001], c, IRON); } S.box(0, h - .1, 0, 1.5, .12, .5, c, IRON, .558); yield; };


// the lander on the moon ground, 6.1 m high: orange box below, grey cabin above
function lander() {
  const P = new Piece(), F = new Piece(), OR = 0xb5571f, GR = 0xa3a7a9, DK = 0x1b1c1e, SI = 0xc3c7c9, o = (y, r, c) => Array.from({ length: 8 }, (_, k) => { const a = k * PI / 4 + PI / 8; return [cos(a) * r, y, sin(a) * r]; });
  P.skin([o(1.45, 2.2), o(3.05, 2.2)], () => OR); P.plate(0x8f431a, o(1.45, 2.2)); P.plate(0x3b2a20, o(3.05, 2.2)); P.turned([[0, .3], [.35, .42, DK], [1, .8, DK]], [0, 1.5, 0], [0, .4, 0], 14); P.turned([[0, .34], [.12, .3, OR], [.3, 0, OR]], [2.02, 2.25, 0], [3, 2.25, 0], 14);
  for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4, c = cos(a), s = sin(a), foot = [c * 3.7, .16, s * 3.7]; P.rod(SI, [c * 2.15, 2.95, s * 2.15], foot, .1, .075); for (const e of [-1, 1]) { P.rod(0xc08a3e, [c * 2 - s * e * .75, 1.5, s * 2 + c * e * .75], [c * 3.15, .8, s * 3.15], .045); P.rod(0xc08a3e, [c * 2 - s * e * .7, 2.9, s * 2 + c * e * .7], [c * 2.75, 1.75, s * 2.75], .035); } P.turned([[0, 0], [.01, .3, OR], [.16, .46, OR], [.17, 0, OR]], [foot[0], .02, foot[2]], [foot[0], 1, foot[2]], 14); }
  // the cabin: a drum lying across the front, the middle and the tanks behind
  P.turned([[0, 0], [.001, 1.12, DK], [.02, 1.2, GR], [1.5, 1.2, GR], [1.52, 0, GR]], [1.85, 4.35, 0], [-1, 4.35, 0], 20); P.box(GR, -.35, 3.1, 0, 2.3, 2.45, 2.9); P.box(DK, .75, 3.05, 0, 2, .5, 2.3); P.turned([[0, 0], [.01, .8, GR], [.95, .8, GR], [1.1, .4, GR], [1.11, 0, GR]], [-.6, 3.95, 1.3], [-.6, 3.95, 3], 14); P.turned([[0, 0], [.01, .8, GR], [.95, .8, GR], [1.1, .4, GR], [1.11, 0, GR]], [-.6, 3.95, -1.3], [-.6, 3.95, -3], 14); P.box(0x8d9194, -1.7, 3.2, 0, .5, 1.9, 2.4);
  for (const e of [-1, 1]) { F.plate(0x0b0e12, [[1.875, 4.75, e * .2], [1.875, 4.85, e * .85], [1.875, 4.1, e * .35]]); F.box(0x6e7276, 1.86, 3.35, e * .75, .05, .55, .4); for (const x of [1.1, -1.6]) { F.bar(SI, [x, 4.5, e * 1.5], [x, 4.5, e * 2.05], .05); for (const d of [[.25, 0, 0], [-.25, 0, 0], [0, .25, 0], [0, -.25, 0]]) F.rod(0x55585b, [x, 4.5, e * 2.05], [x + d[0], 4.5 + d[1], e * 2.05], .03, .08, 6); } } F.box(0x2b2d30, 1.86, 3.3, 0, .05, .85, .75);
  P.turned([[0, 0], [.02, .3, GR], [.35, .3, GR], [.36, 0, GR]], [-.2, 5.5, 0], [-.2, 7, 0], 12); F.rod(SI, [.4, 5.4, .9], [.4, 5.8, .9], .03); F.turned([[0, .06], [.1, .34, 0xb9bdbf]], [.4, 5.85, .9], [1.3, 6, .9], 14); F.box(0xb9bdbf, .3, 5.7, .55, .05, .35, .3); const x = 3.72 * cos(PI / 4) ; for (let i = 0; i < 9; i++) { const t = i / 9, r = 2.3 + 1.35 * t, y = 2.8 - 2.5 * t; F.bar(SI, [cos(PI / 4) * r - .2, y, sin(PI / 4) * r + .2], [cos(PI / 4) * r + .2, y, sin(PI / 4) * r - .2], .035); }
  return [P, F];
}
function flag() { const F = new Piece(); F.rod(0xc9ccce, [0, 0, 0], [0, 1.75, 0], .02); F.bar(0xc9ccce, [0, 1.74, 0], [0, 1.74, 1.2], .02); for (let i = 0; i < 13; i++) F.box(i % 2 ? 0xe9e7e2 : 0xa3202b, 0, 1.72 - (i + 1) * .055, .6, .012, .055, 1.2); F.box(0x22315f, 0, 1.72 - 7 * .055, .24, .016, .385, .48); return F; }

export function buildMilitary(terrain, L, touch) {
  const solid = [], fine = [], X = new Kit(L), T = new Kit(L), y = (x, z) => terrain.heightAt(x, z), put = ([P, F], x, z, h, ...turn) => { solid.push(P.geo(x, h, z, ...turn)); if (F) fine.push(F.geo(x, h, z, ...turn)); };
  // a black rail on posts; one cannot walk through it
  const walls = [], fence = (l, top = 1.4, h = 1.06, w = 2.5) => { const F = new Piece(); for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / w)), p = k => { const x = a + (c - a) * k / n, z = b + (d - b) * k / n; return [x, y(x, z), z]; }; for (let k = 0; k < n; k++) { const A = p(k), B = p(k + 1); F.bar(0x17181a, [A[0], A[1] + h, A[2]], [B[0], B[1] + h, B[2]], .05); F.bar(0x17181a, [A[0], A[1] + h * .5, A[2]], [B[0], B[1] + h * .5, B[2]], .035); F.bar(0x17181a, [A[0], A[1] - .1, A[2]], [A[0], A[1] + h, A[2]], .05); walls.push([A, B, .3, top]); if (k === n - 1) F.bar(0x17181a, [B[0], B[1] - .1, B[2]], [B[0], B[1] + h, B[2]], .05); } } fine.push(F.geo(0, 0, 0)); };
  const wall = (l, h, w, m) => { for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], n = Math.hypot(c - a, d - b), g = Math.min(y(a, b), y(c, d)) - .5, t = Math.max(y(a, b), y(c, d)) + h; T.box(m, (a + c) / 2, g, (b + d) / 2, w, t - g, n + w * .6, Math.atan2(c - a, d - b)); } };
  // ---- the craters: moon ground, rails round it, open to the west where the walk comes down to its level; the outer wall with bushes
  const moon = buildMoon(y); fence(ring(CRATER, 17.3, -2.9, 2.62, 38), GUARD); fence(ring(SMALL, 6.9, .05, 2.05, 9)); fence(ring(SMALL, 6.9, 2.45, 5.2, 12)); wall(ring(CRATER, 24.3, -2.86, -.76, 40), .9, .35, L.kerb); wall(ring(CRATER, 26.1, -2.86, -.76, 40), .35, .3, L.kerb);
  { const P = new Piece(), n = 46; for (let i = 0; i < n; i++) { const a = -2.78 + i / n * 2, r = 25.3 + .25 * sin(i * 7), x = CRATER.x + cos(a) * r, z = CRATER.z + sin(a) * r, k = .62 + .12 * sin(i * 3.7), c = [0x4a4a24, 0x5b4a28, 0x3c4a22][i % 3]; P.turned([[-.2, .4], [.25, k, c], [.7, k * .85, c], [1, k * .4, c], [1.05, 0, c]], [x, y(x, z) + .4, z], [x, y(x, z) + 1.4, z], 8); } fine.push(P.geo(0, 0, 0)); const edge = (r, a0, a1, k) => ring(CRATER, r, a0, a1, k), hedge = [...edge(24, -2.86, -.76, 40), ...edge(26.2, -.76, -2.86, 40)]; hedge.forEach((a, i) => { const b = hedge[(i + 1) % hedge.length], g = Math.min(y(...a), y(...b)) - .5; X.quad(L.no, [[a[0], g, a[1]], [b[0], g, b[1]], [b[0], g + 3, b[1]], [a[0], g + 3, a[1]]]); }); }
  { const x = -1022.3, z = 1430.2; put(lander(), x, z, y(x, z) + .1, .42); const f = flag(); fine.push(f.geo(-1015.6, y(-1015.6, 1427.6), 1427.6, .3)); }
  // ---- the helicopters
  const CH = [-1017, y(-1017, 1465.9) + .02, 1465.9], HU = [-1052.2, y(-1052.2, 1438.1) + 3.75, 1438.1, .558, -.21], out = [], heli = new THREE.Group(), text = new THREE.Group(); heli.name = 'helicopters';
  for (const [o, at, x, z, r , near] of [[chinook(), CH, -1017, 1465.9, 95, 'chinookNear'], [huey(), HU, -1052.2, 1438.1, 85, 'hueyNear']]) {
    const plain = new THREE.Group(), [a, b] = o.map((q, i) => { const e = new THREE.Mesh(q.geo(...at), paintMat(i ? { name: 'nocollide' } : {})); e.castShadow = e.receiveShadow = true; return e; }); plain.add(a, b); heli.add(plain); out.push([detail(plain, x, z, r, async rest => pieces(new THREE.Group(), rest, at, (await import('./helinear.js'))[near])), x, z, r + 40, false]);
  }
  heli.add(mesh(whole([HU[0], y(HU[0], HU[2]), HU[2]], post(2.75)), 'post')); text.add(...heliMarks(HU, touch));
  out.push([heli, -1034, 1452, 900], [text, -1034, 1452, 130, false], [shade([[-1017, 1465.9, 7.2, 1.9, 0, .5], [-1014, 1467.4, .5, .4, 0, .7], [-1014, 1464.4, .5, .4, 0, .7], [-1021, 1467.5, .5, .4, 0, .7], [-1021, 1464.3, .5, .4, 0, .7], [-1052.2, 1438.1, 1, 1, 0, .6]], y, contact), -1034, 1452, 90, false]);
  const m = (l, o) => { const q = new THREE.Mesh(merge(l), paintMat(o)); q.castShadow = q.receiveShadow = true; return q; }, S = new THREE.Group(), D = new THREE.Group(); S.name = 'military park'; S.add(m(solid), moon, ...T.build().children); for (const q of X.build().children) { q.castShadow = q.receiveShadow = false; S.add(q); } S.add(shut(walls, L.no)); D.add(m(fine, { name: 'nocollide' }));
  { const old = terrain.padAt; terrain.padAt = (x, z) => old?.(x, z) ?? (x > -1038 && x < -1000 && z > 1411 && z < 1454 ? moonY(x, z, y) : undefined); }
  return [...out, [S, TOWER.x + 30, 1425, 900], [D, TOWER.x + 30, 1432, 190]];
}
