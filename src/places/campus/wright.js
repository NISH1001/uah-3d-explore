// John Wright Drive between the parking garage and the fitness center, as the 2024 lidar shows it: 13.4 metres from kerb to kerb, one wide lane each way,
// yellow lines in the middle, and two crosswalks: from the garage's footpath over to the fitness center, and by Charger Village, each with a sign and a stop line on either side.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { addTurnLane } from '../../roads/turnlanes.js';
import { ROWS } from '../../vehicles/traffic.js';
import { KERB } from './sparkman.js';
import { Along, concrete } from '../../roads/roadlook.js';
import { EAST_KERBS } from '../town/acu.js';
const ROAD = 1494754088, END = -220, WIDE = 13.4, OFF = 4.25, MID0 = 552.1, MID1 = 556.2, MIDS = [[-369, -299], [-290, -265.4], [-254.5, -226]], LEFT0 = 552.87, LEFT1 = 556.4, LEFT = [-474, -446], X0 = 547.75, X1 = 560.75, WALKS = [{ z0: -376, z1: -373.4, n: 11, w: .24, lines: true }, { z0: -261.3, z1: -258.6, n: 11, w: .33 }];
// From the last crosswalk of those down to Charger Way the street keeps its width and its middle lane, as the same scan shows: `at(z, o)` is the spot o metres east of its middle.
const LINE = [[554.1, -240], [554.1, -205], [554.59, -187.32], [556.41, -173.07], [558.9, -159.3], [561.25, -149.24], [565.47, -131.15], [573.21, -101.88], [574.09, -98.18], [576.46, -88.11], [580.59, -70.59], [582.9, -60.3], [585.1, -44], [585.6, -34]];
const mid = z => { let i = 1; while (i < LINE.length - 1 && LINE[i][1] < z) i++; const [a, b] = [LINE[i - 1], LINE[i]]; return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); }, way = z => { const x = mid(z + 4) - mid(z - 4), L = Math.hypot(x, 8); return [x / L, 8 / L]; };
const at = (z, o) => { const [a, b] = way(z); return [mid(z) + b * o, z - a * o]; }, run = (z0, z1, o) => { const n = Math.max(1, Math.ceil((z1 - z0) / 3)); return Array.from({ length: n + 1 }, (_, i) => at(z0 + (z1 - z0) * i / n, typeof o === 'function' ? o(z0 + (z1 - z0) * i / n) : o)); };
// Its two crosswalks: by Charger Village, a little askew, and between the lot and the houses further south.
export const CROSSING = { name: 'charger village', a: [551.9, -156.4], b: [565.3, -160.5], half: 1.3 }, CROSSING2 = { name: 'charger houses', a: [569.9, -88.6], b: [583.2, -88.6], half: 1.3 };
const OVERS = [{ ...CROSSING, stops: [-162.2, -154.6], signs: [-163, -153.6] }, { ...CROSSING2, stops: [-93.4, -84], signs: [-90.6, -83.4] }];
// Along the east side cars stand on a strip of concrete, one behind the other: from, to, how far the concrete runs, the bays.
const KERBSIDE = [{ z0: -181.5, z1: -162.4, o: 12.4, first: -178.6, n: 3 }, { z0: -157.4, z1: -117.5, o: 11.4, first: -151.6, n: 5 }], BAY_ = 6.7;
// Before the ground is painted: the street gets its width, the strip for parked cars, and no trees on either.
export function newWright(world) {
  const r = world.roads.find(q => q.id === ROAD); if (!r) return; const i = r.pts.findIndex(p => Math.abs(p[1] - END) < .6); if (i < 1) return;
  { const up = (x, a, b) => [[x, a], [x, b]], a = MIDS[0][0], b = MIDS.at(-1)[1]; addTurnLane(world, up(MID0, a, b), up(MID1, a, b)); addTurnLane(world, up(LEFT0, ...LEFT), up(LEFT1, ...LEFT), [0, -1]); }      // the middle lane, and the one for turning left at the lights
  const far = r.pts.slice(i).map(p => [...p]); r.pts = r.pts.slice(0, i + 1); Object.assign(r, { w: WIDE, off: OFF }); world.roads.push({ ...r, id: -950, pts: far });
  { const a = run(-226, -48, -2.05), b = run(-226, -48, 2.05); addTurnLane(world, a, b); }
  world.trees = world.trees.filter(([x, z]) => { if (z < -226 || z > -60 || x < 535 || x > 605) return true; const o = x - mid(z); return !(o > -7.8 && o < (z > -183 && z < -116 ? 12.6 : 7.8)); });
  for (const k of KERBSIDE) { const p = at(k.first, 8.25), q = at(k.first + BAY_ * (k.n - 1), 8.25), L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L; ROWS.push({ x: p[0], z: p[1], dx, dz, n: k.n, h: Math.atan2(dx, dz), some: .8, far: true, bay: BAY_, worn: true }); }
  world.tarmac = [...(world.tarmac || []), { pts: [...run(-110, -44, 6.95), ...run(-110, -44, -6.95).reverse()] }];
  world.paved = [...(world.paved || []), ...KERBSIDE.map(k => ({ pts: [...run(k.z0, k.z1, 6.6), ...run(k.z0, k.z1, k.o).reverse()] })), { pts: [[549.2, -158.2], [552, -157.8], [552, -154.9], [549.2, -154.9]] }, { pts: [[560.9, -261.6], [567.2, -261.6], [567.2, -258.3], [560.9, -258.3]] }, { pts: [[545.5, -261.6], [547.4, -261.6], [547.4, -258.3], [545.5, -258.3]] }];
}
function face() {
  const c = document.createElement('canvas'); c.width = 384; c.height = 576; const q = c.getContext('2d'), t = (s, y, px, color = '#111') => { q.fillStyle = color; q.font = `700 ${px}px "Arial Narrow", Arial, sans-serif`; q.fillText(s, 192, y, 340); }; q.textAlign = 'center';
  q.fillStyle = '#f5f5f1'; q.fillRect(0, 0, 384, 576); q.fillStyle = '#c9e02c'; q.fillRect(0, 0, 384, 104); q.strokeStyle = '#111'; q.lineWidth = 8; q.beginPath(); q.roundRect(10, 10, 364, 556, 20); q.stroke(); q.fillStyle = '#111'; q.fillRect(10, 100, 364, 6); t('STATE LAW', 78, 62);
  q.fillStyle = '#b5121b'; q.beginPath(); for (let i = 0; i < 8; i++) q.lineTo(192 + 84 * Math.cos((i + .5) * Math.PI / 4), 200 + 84 * Math.sin((i + .5) * Math.PI / 4)); q.closePath(); q.fill(); q.strokeStyle = '#fff'; q.lineWidth = 6; q.beginPath(); for (let i = 0; i < 8; i++) q.lineTo(192 + 75 * Math.cos((i + .5) * Math.PI / 4), 200 + 75 * Math.sin((i + .5) * Math.PI / 4)); q.closePath(); q.stroke(); t('STOP', 221, 58, '#fff'); t('HERE FOR', 338, 50);
  // somebody walking
  q.save(); q.translate(192, 424); q.scale(1.18, 1.18); q.strokeStyle = q.fillStyle = '#111'; q.lineCap = q.lineJoin = 'round'; q.beginPath(); q.arc(6, -46, 10, 0, 7); q.fill(); const l = (w, ...p) => { q.lineWidth = w; q.beginPath(); p.forEach(([a, b], i) => i ? q.lineTo(a, b) : q.moveTo(a, b)); q.stroke(); }; l(17, [3, -22], [0, 4]); l(9, [1, 6], [-9, 24], [-21, 42]); l(9, [1, 6], [15, 22], [17, 42]); l(8, [3, -25], [-15, -10], [-19, 5]); l(8, [4, -25], [18, -9], [28, -3]); q.restore();
  t('IN CROSSWALK', 536, 44); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return m;
}
// The paint and the signs.
export function buildWright(terrain, physics) {
  const g = new THREE.Group(), pos = [], col = [], idx = [], white = [.66, .66, .62], yellow = [.62, .42, .07]; g.name = 'John Wright Drive';
  const strip = (x0, z0, x1, z1, w, c = white) => { const l = Math.hypot(x1 - x0, z1 - z0), a = (x1 - x0) / l, b = (z1 - z0) / l, m = Math.ceil(l / .9); for (let i = 0; i <= m; i++) { const X = x0 + (x1 - x0) * i / m, Z = z0 + (z1 - z0) * i / m, n = pos.length / 3; for (const s of [1, -1]) { const u = X + b * w * s, v = Z - a * w * s; pos.push(u, terrain.heightAt(u, v) + .016, v); col.push(...c); } if (i) idx.push(n - 2, n, n - 1, n - 1, n, n + 1); } };
  // the middle: a double line towards Holmes Avenue; past the garage two lines with a strip between them
  for (const o of [0, .32]) strip(552.55 + o, -474, 552.55 + o, -381, .055, yellow); strip(LEFT1, LEFT[0], LEFT1, LEFT[1], .06); strip(561.4, -474, 561.4, -430, .06);
  for (const [a, b] of MIDS) for (const x of [MID0, MID1]) strip(x, a, x, b, .055, yellow);
  // on south the two lines go on beside the middle lane, with a gap at each crosswalk
  const path = (l, w, c) => l.slice(1).forEach((p, i) => strip(...l[i], ...p, w, c)); for (const s of [-1, 1]) for (const [a, b] of [[-226, -163.2], [-153.8, -94], [-83.6, -43.8]]) path(run(a, b, z => { const k = Math.max(0, Math.min(1, (z + 80) / 37)); return s * 2.05 + k * k * (3 - 2 * k) * ((s < 0 ? 583.68 : 587.32) - mid(-43) - s * 2.05); }), .055, yellow);
  for (const { z0, z1, n, w, lines } of WALKS) { if (lines) for (const z of [z0, z1]) strip(X0, z, X1, z, .12); for (let i = 0; i < n; i++) { const x = X0 + (X1 - X0) * (i + .5) / n; strip(x, z0, x, z1, w); } strip(X0, z0 - 3.4, 551.9, z0 - 3.4, .22); strip(556.5, z1 + 3.4, X1, z1 + 3.4, .22); }
  for (const { a, b, half, stops } of OVERS) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / L, v = (b[1] - a[1]) / L, n = 11; for (let i = 0; i < n; i++) { const s = L * (i + .5) / n, x = a[0] + u * s, z = a[1] + v * s; strip(x + v * half, z - u * half, x - v * half, z + u * half, .3); } strip(...at(stops[0], -6.5), ...at(stops[0], -2.3), .22); strip(...at(stops[1], 2.3), ...at(stops[1], 6.5), .22); }
  for (const k of KERBSIDE) for (let i = 0; i <= k.n; i++) { const z = k.first + BAY_ * (i - .5) * way(k.first)[1]; strip(...at(z, 6.95), ...at(z, 9.3), .05); }
  // kerbs, let down at the crosswalks and where drives come in; behind the parked cars on the east side
  { const K = new Along((x, z) => terrain.heightAt(x, z)), M = KERB.map(([a, b]) => [-a, b]).reverse(); for (const [a, b] of [[-214, -158.6], [-144.8, -101.6], [-86.8, -81.6]]) K.add(run(a, b, -6.85), KERB, 1.7); K.add([[575.7, -63], ...run(-60.6, -55, -6.62), [577.62, -52.16]], KERB, 1.7); for (const l of [[...run(-211, -183, 6.85), ...run(-181, -162.6, 9.6)], [...run(-157, -119, 9.6), ...run(-117, -90.4, 6.85)], [...run(-86.8, -59, 6.85), ...EAST_KERBS.north]]) K.add(l, M, 1.7); g.add(K.mesh(concrete({ color: 0x8f897b, stain: .7 }))); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.setIndex(idx); o.computeVertexNormals();
  const paint = new THREE.Mesh(o, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); paint.receiveShadow = true; g.add(paint);
  // a sign on the right of each lane, facing whoever comes
  const steel = new THREE.MeshStandardMaterial({ color: 0x8d9296, roughness: .45, metalness: .7 }), board = new THREE.MeshStandardMaterial({ map: face(), roughness: .5 });
  for (const [x, z, h] of WALKS.flatMap(c => [[546.75, c.z0 - 3.6, Math.PI], [561.85, c.z1 + 3.6, 0]]).concat(OVERS.flatMap(({ signs: [a, b] }) => [[...at(a, -7.9), Math.PI + Math.atan2(...way(a))], [...at(b, b < -100 ? 10.3 : 7.9), Math.atan2(...way(b))]]))) { const s = new THREE.Group(), y = terrain.heightAt(x, z), add = (geo, m, a, b, c) => { const e = new THREE.Mesh(geo, m); e.position.set(a, b, c); e.castShadow = true; s.add(e); }; add(new THREE.BoxGeometry(.05, 3.05, .05), steel, 0, 1.5, 0); add(new THREE.BoxGeometry(.61, .915, .006), steel, 0, 2.55, .03); add(new THREE.PlaneGeometry(.61, .915), board, 0, 2.55, .0345); s.position.set(x, y, z); s.rotation.y = h; g.add(s); physics.world.createCollider(RAPIER.ColliderDesc.cylinder(1.5, .05).setTranslation(x, y + 1.5, z)); }
  return g;
}
