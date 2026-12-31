import * as THREE from 'three';
import { Kit, sign } from '../outer.js';
import { buildShrubs } from '../shrubs.js';
import { paintMat } from './rocketshape.js';
import { mesh, pieces, shade, whole } from './fleetshape.js';
import { detail } from './detail.js';
import { contact } from './moonrocket.js';
import { car, huts, rails, room } from './rideshape.js';
import { Piece } from './shapes.js';

// The two rides by the craters: Moon Shot, a white lattice tower on which a ring of seats is shot up by compressed air, and the G-Force Accelerator, a round room that turns under a white cone.
// Places and heights from the 2024 lidar and a 2026 aerial picture, the tower's looks from pictures of 2025. The museum's own words: up 140 feet in two and a half seconds with 4 G, then two or three
// seconds without weight; the round room turns 24 times a minute for 3 G, so its wall is 4.6 m from the middle.
// Here are the shapes seen from afar, what one bumps into, and how both rides move; what one sees from close by is in rideshape.js.
export const SHOT = { x: -1068.8, z: 1419.3, tubes: 36.4, top: 51.6 }, SPIN = { x: -1001.1, z: 1382.7, r: 4.6 };
export const RIDE_PLACES = [['Moon Shot', -1066.4, 1437.4, SHOT.x, SHOT.z], ['G-Force Accelerator', -987.6, 1386.6, SPIN.x, SPIN.z]];
const { sin, cos, PI, max, min, hypot } = Math, WHITE = 0xe9eae8, RED = 0xb3202c, BLUE = 0x2350a8, STEP = 1 / 60, moving = {};

// one go of the tower, a height for every sixtieth of a second: a push of 0.72 s, free flight, a few bounces on the cushion of air, then let down slowly
// The seats turn back a little under the top of the air tubes, 36 m up.
const REST = 1.1, GO = (() => { const l = []; let h = REST, v = 0, t = 0; for (; t < .72; t += STEP) { v += 21.5 * STEP; h += v * STEP; l.push(h); } for (; t < 17; t += STEP) { const c = max(0, (17 - h) / 17); v += (-9.81 + 66 * c - v * .16 * (c > 0 ? 1 : .15)) * STEP; h += v * STEP; l.push(h); } while (h > REST) { v += (max(-2.4, -.4 - (h - REST) * 1.1) - v) * .05; h = max(REST, h + v * STEP); l.push(h); } return l; })();
export const ROUND = 55, WAIT = 20;      // seconds from one go to the next, seconds of standing before the first
export const shotHeight = t => { const k = (t % ROUND - WAIT) / STEP; return k < 0 ? REST : GO[min(GO.length - 1, Math.floor(k))]; };
export const PEAK = max(...GO);
// the round room: speeds up for 12 s, holds for 40, slows down for 14, stands for 24. Turns so far, for any time
const FULL = 24 / 60 * 2 * PI, soft = (t, n) => { const k = min(1, max(0, t / n)); return n * (k * k * k - k * k * k * k / 2) + max(0, t - n); };
export const SPINS = 90, spinAngle = t => FULL * (Math.floor(t / SPINS) * 53 + soft(t % SPINS, 12) - soft(t % SPINS - 52, 14));

export class ParkRides {
  constructor(scene) { this.t = 0; for (const k of ['car', 'room']) if (moving[k]) scene.add(moving[k]); }
  step(h, player) { this.t += h; const P = player.cur, { car, room } = moving; if (!car) return; const d = hypot(P.x - SHOT.x, P.z - SHOT.z), e = hypot(P.x - SPIN.x, P.z - SPIN.z); car.visible = d < 700; room.visible = e < 260;
    if (car.visible) { const y = moving.base + shotHeight(this.t); if (y !== car.position.y) { car.position.y = y; car.updateMatrix(); car.updateMatrixWorld(true); } } if (room.visible) { room.rotation.y = -spinAngle(this.t); room.updateMatrix(); room.updateMatrixWorld(true); } }
}

export function buildRides(terrain, L0, touch) {
  const y = (x, z) => terrain.heightAt(x, z), M = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .85, side: THREE.DoubleSide, ...o }), L = { ...L0, wall: M(0xe4e4df), blue: M(0x3f78c4, { roughness: .5 }), rail: M(0x2f64b4, { roughness: .5 }), dark: M(0x25282c), pale: M(0xe6e8e8, { roughness: .5 }), beton: M(0xb0a088) };
  const paint = (g, o) => { const m = new THREE.Mesh(g, paintMat(o)); m.castShadow = m.receiveShadow = true; return m; }, X = new Kit(L), K = new Kit(L), R0 = new Kit(L), T = new Kit(L), out = [], dark = [], far = new THREE.Group(), near = new THREE.Group(), fine = new THREE.Group();
  // ---- the tower
  { const Q = new Piece(), U = new Piece(), { x, z, tubes, top } = SHOT, g = y(x, z), e = 1.5, n = 21, s = top / n, mid = 11, cut = mid * s; for (const [a, b] of [[-e, -e], [e, -e], [e, e], [-e, e]]) { Q.bar(WHITE, [a, 0, b], [a, cut, b], .26); U.bar(WHITE, [a, cut, b], [a, top, b], .26); } for (let i = 0; i <= n; i++) { const P = i < mid ? Q : U, v = i * s, big = i % 5 === 0 ? .3 : .11; for (const k of [-e, e]) { P.bar(WHITE, [-e, v, k], [e, v, k], big); P.bar(WHITE, [k, v, -e], [k, v, e], big); if (i < n) { const u = i % 2 ? 1 : -1; P.bar(WHITE, [-e * u, v, k], [e * u, v + s, k], .1); P.bar(WHITE, [k, v, -e * u], [k, v + s, e * u], .1); } } }
    for (const [a, b, c] of [[-.45, .45, RED], [.45, -.45, RED], [.45, .45, BLUE], [-.45, -.45, BLUE]]) { Q.rod(c, [a, .3, b], [a, cut, b], .3, .3, 12); U.rod(c, [a, cut, b], [a, tubes, b], .3, .3, 12); U.rod(0x6d7174, [a, tubes, b], [a, tubes + .5, b], .16, .16, 8); } U.box(0x8f9498, 0, tubes, 0, 1.6, .16, 1.6); U.box(WHITE, 0, top, 0, 3.3, .14, 3.3); for (const k of [-1.6, 1.6]) for (const v of [.55, 1.1]) { U.bar(WHITE, [-1.6, top + v, k], [1.6, top + v, k], .06); U.bar(WHITE, [k, top + v, -1.6], [k, top + v, 1.6], .06); } U.rod(0xc9ccce, [0, top, 0], [0, top + 4.8, 0], .07, .04, 6); Q.box(0xb0a088, 0, -.4, 0, 6.6, .55, 6.6);
     moving.base = g; X.box(L.no, x, g - .3, z, 6.2, 3.4, 6.2, .785);
    const r = 3.05; for (let i = 0; i < 4; i++) { const a = i * PI / 2, p = (o, v, w) => [cos(a) * o - sin(a) * w, v + .15, sin(a) * o + cos(a) * w]; for (const v of [.15, 1.1]) Q.bar(RED, p(-r, v, -r), p(-r, v, r), .08); for (const w of [-r, 0, r]) Q.bar(RED, p(-r, 0, w), p(-r, 1.1, w), .08); }
    const low = paint(Q.geo(x, g, z, .785)), at = [x, g, z, .785]; far.add(low, paint(U.geo(...at))); out.push([detail(low, x, z, touch ? 45 : 70, async rest => { const n = await import('./ridenear.js'); return pieces(new THREE.Group(), rest, at, n.tower(cut, tubes, top), n.platform); }), x, z, touch ? 55 : 80, false]); dark.push([x, z, 3.9, 3.9, .785, .55]);
    // the ring of seats, three to a side, legs hanging free
    const ring = mesh(whole([], car), 'Moon Shot seats'); ring.position.set(x, g + REST, z); ring.rotation.y = .785; ring.updateMatrix(); moving.car = ring; }
  // ---- its huts: one open under a white roof where one waits, one blue and white with a slanting tower
  { const g = y(-1061, 1425), h = y(-1079, 1424.6), k = y(-1083, 1420), u = [-1063.8, 1419.6], v = [-1056.3, 1423.2], w = [-1058.4, 1430], q = [-1066, 1426.8], m = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], L1 = [.01, .25, .5, .75, .99]; near.add(mesh(whole([], huts(g, h, k)), 'huts')); for (const t of L1) for (const a of [m(u, v, t), m(q, w, t)]) X.box(L.no, a[0], g - .4, a[1], .16, 3, .16); X.box(L.no, -1064.1, y(-1064.1, 1419.5) - .4, 1419.5, 1, 3, .5); /* nobody gets wedged between the first post and the corner of the platform */ dark.push([-1061.2, 1424.8, 5, 4.2, -.45, .3]);
    X.prism(L.no, [[-1082.4, 1426.4], [-1078, 1421.8], [-1076, 1425], [-1080.2, 1428.6]], h - .8, h + 3.5); X.prism(L.no, [[-1084.6, 1421.6], [-1081.4, 1421.6], [-1080, 1423.6], [-1082.6, 1426.2], [-1085.4, 1424.4]], k - .8, k + 2.7); X.prism(L.no, [[-1085, 1418], [-1080.6, 1418], [-1081.4, 1421.6], [-1084.6, 1421.6]], k - .5, k + 4); dark.push([-1080.5, 1423.5, 5.4, 5.6, .7, .4]); }
  // the queue between blue rails, a sign at its head
  fine.add(mesh(whole([], rails(y)), 'rails of the queue')); for (let i = 0; i < 4; i++) { const x0 = -1071.4 + i * 1.55; X.box(L.no, x0, y(x0, 1430.8) - .2, 1430.8, .12, 1.6, 3.7); }
  const board = (text, x, z, w, h, up, a, sub) => { const g = y(x, z), n = [sin(a), cos(a)]; K.box(L.dark, x, g + up, z, w, h, .14, a); for (const e of [-1, 1]) K.box(L.dark, x + cos(a) * w * .4 * e, g - .3, z - sin(a) * w * .4 * e, .12, up + .4, .12, a); X.box(L.no, x, g, z, w, 2.4, .3, a); const put = (t, W, H, v) => fine.add(sign(t, W, H, [x + n[0] * .09, g + up + h * v, z + n[1] * .09], [x + n[0] * 9, g + up + h * v, z + n[1] * 9])); put(text, w * .9, h * (sub ? .42 : .7), sub ? .66 : .5); if (sub) put(sub, w * .8, h * .24, .25); }; board('MOON SHOT', -1073.6, 1433.4, 2.4, .6, 1.9, 0);

  // ---- the round room
  { const { x, z, r } = SPIN, g = y(x, z) + .02, n = 24, p = (i, q, v) => [x + cos(i / n * 2 * PI) * q, g + v, z + sin(i / n * 2 * PI) * q]; R0.tube(L.beton, x, g - .5, z, 6, 6, .62, 36); for (let i = 0; i < n; i++) { R0.quad(i % 2 ? L.pale : L.wall, [p(i + 1, 5.8, 2.85), p(i, 5.8, 2.85), p(i, .1, 4.95), p(i + 1, .1, 4.95)]); R0.quad(L.pale, [p(i, 5.8, 2.6), p(i + 1, 5.8, 2.6), p(i + 1, 5.8, 2.85), p(i, 5.8, 2.85)]); if (i % 3 === 0) { const a = p(i, 5.65, 0); R0.tube(L.dark, a[0], g, a[2], .07, .07, 2.8, 8); } if (i > 3 || i < 1) for (const v of [.6, 1.1]) R0.bar(L.rail, p(i, 5.65, v), p(i + 1, 5.65, v), .05); } const o = new THREE.CylinderGeometry(5.95, 5.95, 3.4, 24, 1, true); o.translate(x, g + 1.4, z); X.put(L.no, o);
    const turning = mesh(whole([], room(r)), 'G-Force room'); turning.position.set(x, g + .1, z); moving.room = turning; const plain = new THREE.Group(); for (const c of [...R0.build().children]) plain.add(c); near.add(plain); out.push([detail(plain, x, z, touch ? 45 : 70, async rest => pieces(new THREE.Group(), rest, [], (await import('./ridenear.js')).shelter(x, z, g))), x, z, touch ? 55 : 80, false]); dark.push([x, z, 6.6, 6.6, 0, .5]);
    { const f = [[-996.8, 1378], [-994.2, 1377.4], [-993.2, 1380.6], [-995.6, 1381.6]], h = y(-995, 1379.6); K.slab(L.table, f, h + 2.7); for (const c of f) K.tube(L.dark, c[0], h - .3, c[1], .06, .06, 3, 6); } K.box(L.pale, -1008.4, y(-1008.4, 1373.9) - .3, 1373.9, 3.4, 1.7, 2.6, .3); X.box(L.no, -1008.4, y(-1008.4, 1373.9) - .3, 1373.9, 3.4, 1.9, 2.6, .3);
    /* the wall towards the west, and the large frame of concrete behind it (April 2026) */ const w = [[-1012.6, 1371.4], [-1011.3, 1377.4], [-1010.9, 1383], [-1009, 1388.9], [-1004.6, 1392.4], [-1000.6, 1394.6]]; for (let i = 1; i < w.length; i++) { const [a, b] = w[i - 1], [c, d] = w[i], t = max(y(a, b), y(c, d)) + 1.25, k = min(y(a, b), y(c, d)) - .5, Q = [(a + c) / 2, k, (b + d) / 2, .35], l = hypot(c - a, d - b) + .2, s = Math.atan2(c - a, d - b); K.box(L.beton, ...Q, t - k, l, s); X.box(L.no, ...Q, t - k + .6, l, s); } { const A = [-1009.4, 1380.4], B = [-1006.2, 1389.4], l = hypot(B[0] - A[0], B[1] - A[1]), t = Math.atan2(B[0] - A[0], B[1] - A[1]), g = max(y(...A), y(...B)); for (const p of [A, B]) { const k = y(...p) - .5; K.box(L.beton, p[0], k, p[1], .8, g + 3.7 - k, .8, t); X.box(L.no, p[0], k, p[1], .8, 3.6, .8, t); } K.box(L.beton, (A[0] + B[0]) / 2, g + 3.7, (A[1] + B[1]) / 2, .9, .75, l + .9, t); }
    // its sign by the road: a white disc with plain letters over a small plate, on a post (April 2026)
    { const x = -981.6, z = 1384.6, g = y(x, z), a = PI / 2 + .3, n = [sin(a), cos(a)], D = new THREE.CylinderGeometry(1.25, 1.25, .1, 32); D.rotateX(PI / 2); D.rotateY(a); D.translate(x, g + 3.2, z); K.put(L.pale, D); K.box(L.pale, x, g + 1.6, z, 1.7, .36, .1, a); for (const e of [-.6, .6]) K.box(L.dark, x + cos(a) * e, g - .4, z - sin(a) * e, .07, 3, .07, a); X.box(L.no, x, g - .3, z, .5, 2.6, .5, a); for (const e of [1, -1]) for (const [t, w, h, v] of [['G-FORCE', 2, .56, 3.25], ['EXIT', .9, .26, 1.78]]) fine.add(sign(t, w, h, [x + n[0] * .07 * e, g + v, z + n[1] * .07 * e], [x + n[0] * 9 * e, g + v, z + n[1] * 9 * e], '#1d1f22')); } }
  // bushes on the mound
  const green = [], rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(41); for (let i = 0; i < 34; i++) { const a = 2.75 + i / 34 * 3.5, r = 9.5 + rnd() * 4.6; green.push([SHOT.x + cos(a) * r, SHOT.z + sin(a) * r, .8 + rnd() * .6, .9 + rnd() * .8, 0]); }
  for (const c of [...K.build().children]) near.add(c); for (const c of [...X.build().children]) { c.castShadow = c.receiveShadow = false; near.add(c); } for (const c of [...T.build().children]) { fine.add(c); } near.name = 'rides';
  return [...out, [shade(dark, y, contact), -1040, 1405, 120, false], [far, SHOT.x, SHOT.z, 1250], [near, -1040, 1405, 620], [fine, -1040, 1405, 190], [buildShrubs(green, y, touch, 60), SHOT.x, SHOT.z, touch ? 120 : 220]];
}
