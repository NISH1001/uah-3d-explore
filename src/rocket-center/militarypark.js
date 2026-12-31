import * as THREE from 'three';
import { Kit } from '../outer.js';
import { merge, paintMat } from './rocketshape.js';
import { Piece } from './shapes.js';
import { buildShrubs } from '../shrubs.js';
import { board, clods, flag, lamp, lander } from './lunar.js';
import { buildMoon, buildRound, moonY, CRATER, SMALL, TOWER } from './parkground.js';
import { chinook, huey, heliMarks } from './helicopters.js';
import { ARMY, make, mesh, pieces, shade, whole } from './fleetshape.js';
import { detail } from './detail.js';
import { contact } from './moonrocket.js';
import { GUARD } from './guard.js';
import { shut } from './outside.js';
import { southWood } from './southwood.js';

// The south-west of the grounds: the moon craters with the lunar module, the helicopters, the missiles and vehicles. Places, sizes and directions from the 2024 lidar and a 2026 aerial picture,
// looks as in 2023 and 2025. No insignia, no people. The ground under it is src/rocket-center/parkground.js.
export const GROUND_PLACES = [['Lunar crater', -1034.6, 1425.6, -1022.3, 1430.2], ['Chinook helicopter', -1027.6, 1456.4, -1021, 1464.6]];
const { sin, cos, PI } = Math, ring = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [c.x + cos(a) * r, c.z + sin(a) * r]; });

// the post under the smaller helicopter: a plate with bolts, webs, a cradle under the skids' tubes
const IRON = make(ARMY, .78, .03), post = h => function* (S) { const c = 0x34372f; S.turned([[-.3, .7], [.02, .7, 0x55574f, IRON], [.05, .68, 0x55574f, IRON], [.051, 0, 0x55574f, IRON]], [0, 0, 0], [0, 1, 0], 28); S.turned([[0, .17], [h, .14, c, IRON]], [0, 0, 0], [0, 1, 0], 18); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; S.turned([[0, .04], [.05, .04, 0x8a8a80, IRON], [.051, 0, 0x8a8a80, IRON]], [cos(a) * .55, .05, sin(a) * .55], [cos(a) * .55, 1, sin(a) * .55], 6); if (i % 2 === 0) S.slab([[cos(a) * .15, .05, sin(a) * .15 - .01], [cos(a) * .52, .05, sin(a) * .52 - .01], [cos(a) * .15, .6, sin(a) * .15 - .01]], [sin(a) * .02, 0, cos(a) * .02 + .001], c, IRON); } S.box(0, h - .1, 0, 1.5, .12, .5, c, IRON, .558); yield; };


export function buildMilitary(terrain, L, touch) {
  const fine = [], X = new Kit(L), T = new Kit(L), y = (x, z) => terrain.heightAt(x, z);
  // a black rail on posts; one cannot walk through it
  const walls = [], fence = (l, top = 1.4, h = .92, w = 1.6) => { const F = new Piece(); for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / w)), p = k => { const x = a + (c - a) * k / n, z = b + (d - b) * k / n; return [x, y(x, z), z]; }; for (let k = 0; k < n; k++) { const A = p(k), B = p(k + 1); F.bar(0x17181a, [A[0], A[1] + h, A[2]], [B[0], B[1] + h, B[2]], .05); F.bar(0x17181a, [A[0], A[1] - .1, A[2]], [A[0], A[1] + h, A[2]], .05); walls.push([A, B, .3, top]); if (k === n - 1) F.bar(0x17181a, [B[0], B[1] - .1, B[2]], [B[0], B[1] + h, B[2]], .05); } } fine.push(F.geo(0, 0, 0)); };
  const wall = (l, h, w, m) => { for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], n = Math.hypot(c - a, d - b), g = Math.min(y(a, b), y(c, d)) - .5, t = Math.max(y(a, b), y(c, d)) + h; T.box(m, (a + c) / 2, g, (b + d) / 2, w, t - g, n + w * .6, Math.atan2(c - a, d - b)); } };
  // ---- the craters: moon ground, rails all round it, and one from it along the foot of the grass bank beside the walk in the west (April 2026); the outer wall with bushes
  const moon = buildMoon(y, touch); fence(ring(CRATER, 17.3, -PI, PI, 44), GUARD); fence([[-1099, 1425.6], [-1094.3, 1426.2], [-1093, 1436.6], [-1098.6, 1439.4], [-1102.6, 1445.2], [-1103, 1451.8], [-1099.6, 1457.6], [-1092.6, 1461.4], [-1085.8, 1460.7], [-1079.8, 1456.4], [-1077.4, 1451]]); fence([[-1069.4, 1453.6], [-1063.8, 1450.8], [-1058.4, 1447.5]]);
  { const l = [[-1034.3, 1428.5], [-1039, 1429.4], [-1043.8, 1430.3], [-1048.6, 1431]]; fence(l); wall(l, .1, .16, L.kerb); } fence(ring(SMALL, 6.9, .05, 2.05, 9)); fence(ring(SMALL, 6.9, 2.45, 5.2, 12)); wall(ring(CRATER, 24.3, -2.86, -.93, 40), .9, .35, L.kerb); wall(ring(CRATER, 26.1, -2.86, -.93, 40), .35, .3, L.kerb);
  const green = []; { const n = 50; for (let i = 0; i < n; i++) { const a = -2.8 + i / n * 1.85, r = 25.2 + .3 * sin(i * 7), k = .62 + .14 * sin(i * 3.7); green.push([CRATER.x + cos(a) * r, CRATER.z + sin(a) * r, k, 1.05 + .3 * sin(i * 2.3), i % 7 < 3 ? 2 : 0]); } const edge = (r, a0, a1, k) => ring(CRATER, r, a0, a1, k), hedge = [...edge(24, -2.86, -.93, 40), ...edge(26.2, -.93, -2.86, 40)]; hedge.forEach((a, i) => { const b = hedge[(i + 1) % hedge.length], g = Math.min(y(...a), y(...b)) - .5; X.quad(L.no, [[a[0], g, a[1]], [b[0], g, b[1]], [b[0], g + 3, b[1]], [a[0], g + 3, a[1]]]); }); }
  const LM = [-1022.3, y(-1022.3, 1430.2) + .08, 1430.2, 1.2056], craft = mesh(whole(LM, lander(0)), 'lunar module'), FL = [-1015.4, y(-1015.4, 1427.3) + .05, 1427.3, -2.64, 0, .05], BOARD = [CRATER.x + cos(-.73) * 17.8, CRATER.z + sin(-.73) * 17.8, PI / 2 + .73], LAMPS = [[-1023.5, 1453.7, true, .4], [-1001.2, 1409.2, false, 2.2], [-995.8, 1413.4, true, 1.2], [-1039.6, 1416.6, false, -.5]], stage = new THREE.Group(); stage.name = 'lunar module'; stage.add(craft);
  { const [x, g, z, t] = LM, f = (a, b) => [x + cos(t) * a + sin(t) * b, z - sin(t) * a + cos(t) * b]; X.tube(L.no, x, g + 1.05, z, 2.2, 2.2, 1.9, 16); X.box(L.no, x, g + 2.9, z, 3.6, 2.6, 2.9, t); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const [r, w, h] of [[4.35, 1, .5], [3.75, .4, 1.6], [3.2, .4, 2.7]]) { const p = f(a * r, b * r); X.box(L.no, p[0], g - .2, p[1], w, h, w, t); } }
  X.box(L.no, BOARD[0], y(BOARD[0], BOARD[1]) - .1, BOARD[1], 1, 1.3, .3, BOARD[2]); for (const [x, z] of LAMPS) X.box(L.no, x, y(x, z) - .2, z, .3, 2.6, .3);
  // ---- the helicopters
  const CH = [-1017, y(-1017, 1465.9) + .02, 1465.9], HU = [-1052.2, y(-1052.2, 1438.1) + 3.75, 1438.1, .558, -.21], out = [], heli = new THREE.Group(), text = new THREE.Group(); heli.name = 'helicopters';
  for (const [o, at, x, z, r , near] of [[chinook(), CH, -1017, 1465.9, 95, 'chinookNear'], [huey(), HU, -1052.2, 1438.1, 85, 'hueyNear']]) {
    const plain = new THREE.Group(), [a, b] = o.map((q, i) => { const e = new THREE.Mesh(q.geo(...at), paintMat(i ? { name: 'nocollide' } : {})); e.castShadow = e.receiveShadow = true; return e; }); plain.add(a, b); heli.add(plain); out.push([detail(plain, x, z, r, async rest => pieces(new THREE.Group(), rest, at, (await import('./helinear.js'))[near])), x, z, r + 40, false]);
  }
  heli.add(mesh(whole([HU[0], y(HU[0], HU[2]), HU[2]], post(2.75)), 'post')); text.add(...heliMarks(HU, touch));
  out.push([heli, -1034, 1452, 900], [text, -1034, 1452, 130, false], [shade([[-1017, 1465.9, 7.2, 1.9, 0, .5], [-1014, 1467.4, .5, .4, 0, .7], [-1014, 1464.4, .5, .4, 0, .7], [-1021, 1467.5, .5, .4, 0, .7], [-1021, 1464.3, .5, .4, 0, .7], [-1052.2, 1438.1, 1, 1, 0, .6]], y, contact), -1034, 1452, 90, false]);
  const m = (l, o) => { const q = new THREE.Mesh(merge(l), paintMat(o)); q.castShadow = q.receiveShadow = true; return q; }, S = new THREE.Group(), D = new THREE.Group(); S.name = 'military park'; S.add(moon, ...T.build().children); for (const q of X.build().children) { q.castShadow = q.receiveShadow = false; S.add(q); } S.add(shut(walls, L.no)); D.add(m(fine, { name: 'nocollide' }));
  { const old = terrain.padAt; terrain.padAt = (x, z) => old?.(x, z) ?? (x > -1038 && x < -1000 && z > 1411 && z < 1454 ? moonY(x, z, y) : undefined); }
  // round the crater: its black top, board, lamps and bushes; from close by the clods, the stars and every strut
  const near = mesh(whole([], ...LAMPS.map(([x, z, two, t]) => lamp(x, z, y(x, z), 5.4, two, t)), board(BOARD[0], BOARD[1], y(BOARD[0], BOARD[1]), BOARD[2])), 'crater lamps'), cloth = mesh(whole(FL, flag(1)), 'crater flag'); D.add(near, cloth, buildRound(terrain)); D.add(shade([...LAMPS.map(([x, z]) => [x, z, .4, .4, 0, .6]), [BOARD[0], BOARD[1], .6, .3, BOARD[2], .5]], y, contact));
  const h = (x, z) => moonY(x, z, y) ?? y(x, z), STREWN = [[-1010.3, 1422.3, 3.8, 110, .1], [-1007.6, 1431, 3, 110, .13], [-1016.9, 1437.3, 3.2, 70, .09], [-1026, 1436, 4.5, 120, .12], [-1016, 1430, 12, 170, .08], [-1027, 1421.5, 4, 70, .1], [-1030, 1446, 5.5, 90, .1]]; stage.add(shade([[LM[0], LM[2], 3, 3, LM[3], .62]], h, contact)); out.push([stage, LM[0], LM[2], 620, false], [buildShrubs(green, (x, z) => y(x, z) + .3, touch, 60), CRATER.x, CRATER.z - 20, touch ? 110 : 200]);
  if (!touch) out.push([detail(craft, LM[0], LM[2], 60, rest => pieces(new THREE.Group(), rest, LM, lander(1))), LM[0], LM[2], 100, false], [detail(null, CRATER.x, CRATER.z, 45, rest => pieces(new THREE.Group(), rest, [], clods(STREWN, h))), CRATER.x, CRATER.z, 85, false]);
  return [...out, [S, TOWER.x + 30, 1425, 900], [southWood(y), TOWER.x + 30, 1490, 1100], [D, TOWER.x + 30, 1432, 190]];
}
