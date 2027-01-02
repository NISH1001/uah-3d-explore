import { bump } from '../../world/bumps.js';
import * as THREE from 'three';
import { Kit, looks, sign, drape, draped, sheet, paving } from '../town/outer.js';
import { skin } from './jones.js';
import { ROWS } from '../../vehicles/traffic.js';

// The Intermodal Parking Facility on John Wright Drive: ground level, a second level and an open top deck, joined by two sloped bays that
// lie over each other on the west side. Walls, slabs, slopes, stalls, towers and lamp posts are measured in the 2024 lidar; the looks of the
// east front follow the architect's photos. Guessed: what is inside at the ground (office walls, stairs), the north, west and south
// sides between their pilasters, and which stalls are kept for whom.
export const GARAGE = 87453008, GARAGE_PLACES = [['Parking garage', 528, -368, 515, -368], ['Charger Union parking lot', 497.5, -455.5, 484, -430]];
const X0 = 460.2, X1 = 518.6, Z0 = -379.4, Z1 = -279.9, L2 = 9.55, L3 = 13.24, RX = 479.9, RA = -361, RB = -297, HOLE = -346, FOOT = 5.98, D = Math.PI / 2;
const PZ = [-373.4, -362.4, -354.2, -346, -337.8, -329.6, -321.3, -313, -296.7, -285.7], PX = [460.7, 470.4, 480, 489.6, 499.2, 508.8];
const TOWERS = [{ x0: 514.2, x1: 524.8, in: -376.7, out: -382.1, s: 1 }, { x0: 513.8, x1: 524.6, in: -282.3, out: -276.9, s: 1 }, { x0: 454.1, x1: 464.8, in: -282.5, out: -277.1, s: -1 }];
const VAULT = [[-.9, 17.36], [1, 18.34], [3, 19.06], [5, 19.51], [7, 19.67], [9, 19.59], [11.6, 19.1]];
const FRONT = [[[X1, -361.8], [526.6, -363.6], [526.9, -361.5], [525.2, -352.4], [X1, -352.4]], [[X1, -352.4], [525.2, -352.4], [525.2, -348.6], [527.1, -343], [526.6, -336], [X1, -336]], [[X1, -336], [526.6, -336], [524.8, -327.4], [525.4, -325], [X1, -325]], [[X1, -325], [525.4, -325], [526.9, -321.6], [526.2, -313], [X1, -313]], [[X1, -313], [526.2, -313], [524.8, -303], [524.7, -295.4], [X1, -295.4]]];
const slope = (z, a, b) => a + (b - a) * Math.min(1, Math.max(0, (z - RA) / (RB - RA)));

// The floor under somebody at height y, or nothing when that is the ground itself.
export const garage = {
  inside: (x, z) => x > X0 && x < X1 && z > Z0 && z < Z1,
  at(x, z, y) {
    if (!this.inside(x, z)) return; const west = x < RX, mid = west && z > RA && z < RB, l = mid ? [slope(z, FOOT, L2), slope(z, L2, L3)] : [L2]; if (!mid || z < HOLE) l.push(L3);
    for (let i = l.length; i--;) if (l[i] <= y) return l[i];
  }
};

// Stalls: first line, how many, which way the cars look, on which levels. Two rows of the slopes lean with them.
const T = 2.74, STALLS = [
  { x: 515.7, z: -373.05, n: 22, h: -D, on: [3], gone: [[-312.5, -298]] }, { x: 515.7, z: -298.1, n: 4, h: -D, on: [3, 2] }, { x: 515.7, z: -362.15, n: 18, h: -D, on: [2] }, { x: 515.7, z: -362.15, n: 18, h: -D, on: [1], gone: [[-351.6, -347], [-335, -331], [-319, -315]] },
  { x: 502, z: -362.4, n: 24, h: D, on: [3, 2] }, { x: 496.4, z: -362.4, n: 24, h: -D, on: [3, 2] }, { x: 502, z: -362.4, n: 17, h: D, on: [1] }, { x: 496.4, z: -362.4, n: 17, h: -D, on: [1] }, { x: 482.8, z: -362.4, n: 24, h: D, on: [3, 2, 1] },
  { x: 463.4, z: -373.35, n: 32, h: D, on: [3], w: true }, { x: 463.4, z: -373.35, n: 32, h: D, on: [2], w: true }, { x: 463.4, z: -373.35, n: 4, h: D, on: [1] }, { x: 477.1, z: -362.4, n: 24, h: -D, on: [2], w: true }, { x: 477.1, z: -362.4, n: 24, h: -D, on: [1], w: true, up: true }, { x: 463.4, z: -362.4, n: 24, h: D, on: [1], w: true, up: true },
  { z: -376.5, x: 466.15, n: 17, h: 0, on: [3, 2, 1] }, { z: -282.7, x: 468.5, n: 16, h: Math.PI, on: [3, 2, 1] }];
function* stalls() {
  for (const r of STALLS) for (const f of r.on) for (let i = 0; i < r.n; i++) {
    const along = r.h === 0 || r.h === Math.PI, x = r.x + (along ? (i + .5) * T : 0), z = r.z + (along ? 0 : (i + .5) * T); if (r.gone?.some(([a, b]) => z > a && z < b)) continue;
    const ramp = !along && r.w && z > RA && z < RB; if (r.up && !ramp) continue; if (r.w && !r.up && f === 3 && ramp) continue;
    const y = v => f === 1 ? ramp ? slope(v, FOOT, L2) : FOOT : f === 2 ? ramp ? slope(v, L2, L3) : L2 : L3; yield { x, z, h: r.h, f, y, along, first: i === 0, roll: ramp ? (r.h > 0 ? 1 : -1) * Math.atan((f === 1 ? L2 - FOOT : L3 - L2) / (RB - RA)) : 0 };
  }
}
// Rails, paint and cars of the garage are drawn only for somebody near. A car somebody drove off keeps its group in sight wherever it stands.
const fine = [], fleets = [];
export const garageFleet = lot => { if (lot.cars[0]?.y === undefined) return; const m = [...Object.values(lot.sets).flat(), ...lot.wheels]; fleets.push([lot, m]); if (lot.cars[0].y <= 11) for (const q of m) q.castShadow = false; };
export function showGarage(v) { const near = Math.hypot(v.x - 489, v.z + 330) < 240; for (const o of fine) o.visible = near; for (const [lot, m] of fleets) { const on = near || lot.cars.some(c => c.moved); if (m[0].visible !== on) for (const q of m) q.visible = on; } }
// Cars that stand in the garage; `make` picks a kind and a colour.
export function garageCars(make, touch) {
  const out = [], some = (n => () => (n = n * 16807 % 2147483647) / 2147483647)(41);
  for (const s of stalls()) { if (some() > (s.f === 1 ? .42 : s.f === 2 ? .38 : .3) * (touch ? .55 : 1)) continue; out.push({ ...make(), far: true, x: s.x + (some() - .5) * .25, z: s.z + (s.along ? 0 : (some() - .5) * .2), h: s.h, y: s.y(s.z) + .01, pitch: 0, roll: s.roll }); }
  return out;
}

// The lot between the garage and the theater: 23 + 15 + 15 + 14 stalls off the paint in the lidar, three slanted ones by the lane, two islands.
const ISLE = (x0, x1, z, r) => Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [(c > 0 ? x1 - r : x0 + r) + c * r, z + s * r - ((c > 0 ? x1 : x0) - x0) * -.03]; });
const ISLES = [ISLE(476.3, 488, -444.3, 2), ISLE(472.4, 484.4, -394.2, 2)];
export function newLot(world, H) {
  const u = [-.067, .9978], t = -.067, bays = (x, z, n, h, some, o) => ROWS.push({ x: x + u[0] * T / 2, z: z + u[1] * T / 2, dx: u[0], dz: u[1], n, h, some, far: true, bay: 2.735, ...o });
  bays(466.5, -451.5, 23, D + t, .42); bays(479.11, -439.6, 15, -D + t, .5, { keep: [6, 7, 8] }); bays(484.29, -439.4, 15, D + t, .45); bays(497.91, -438.55, 14, -D + t, .35);
  for (const [x, z] of [[521.6, -465.2], [524.7, -463.6], [527.8, -461.8]]) ROWS.push({ x, z, dx: .79, dz: .61, n: 1, h: -.656, some: .7, far: true, bay: 3.4, slant: true });
  world.islands = [...world.islands || [], ...ISLES.map(pts => ({ pts }))]; world.trees.push([478.6, -444.4, 5.4, 1.7], [475.2, -394.3, 5.4, 1.7]);
  // the scan took towers and screens for trees, and the map draws one tower as a house of its own
  world.trees = world.trees.filter(([x, z]) => !(x > 512 && x < 523 && z > -384 && z < -274)); world.buildings = world.buildings.filter(b => b.id !== 413730449);
  // and the south-west tower as a corner of the food court
  { const b = world.buildings.find(b => b.id === 413730430), i = b.pts.findIndex(p => p[0] < 466 && p[1] < -276); b.pts = b.pts.filter(p => !(p[0] < 466 && p[1] < -276)); b.pts.splice(i, 0, [466.2, -280.1]); }
  // even ground under the garage and its towers, and paving along its front
  const g = world.grid; for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) { const x = g.x0 + i * g.cell, z = g.z0 + j * g.cell; if (x > X0 - 1 && x < X1 + 1 && z > Z0 - 1 && z < Z1 + 1 || TOWERS.some(t => x > t.x0 - 1.2 && x < t.x1 + 1.2 && z > Math.min(t.in, t.out) - 1.2 && z < Math.max(t.in, t.out) + 1.2)) H[j * g.nx + i] = FOOT; }
  world.paved = [...world.paved || [], ...FRONT.map(pts => ({ pts })), ...TOWERS.map(t => ({ pts: [[t.x0, t.in], [t.x1, t.in], [t.x1, t.out], [t.x0, t.out]] }))];
  world.parking.push({ id: -8745, pts: [[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1], [X0, Z0]] });
}

export function buildGarage(terrain, touch) {
  const out = new THREE.Group(), M = { ...looks(),
    conc: skin(0xa9a69d, 'diffuseColor.rgb*=(.86+.2*fbm(vW*.35))*(.95+.08*fbm(vW*3.));', { roughness: .95 }), block: skin(0xb7ab92, 'vec2 q=vec2(vW.x/.4+.5*mod(floor(vW.y/.2),2.),vW.y/.2),f=fract(q);float k=clamp(1.-fwidth(q.y)*1.2,0.,1.);diffuseColor.rgb*=(1.-.2*k*max(step(.96,f.x),step(.93,f.y)))*(.9+.14*fbm(vW*.6));'),
    pale: skin(0xd2cbbb, 'diffuseColor.rgb*=.93+.1*fbm(vW*.7);'), blue: skin(0x1f5f93, 'float f=abs(fract(vW.x/.42)-.5),k=clamp(1.-fwidth(vW.x)*3.,0.,1.);diffuseColor.rgb*=1.-.25*k*smoothstep(.42,.5,f);', { roughness: .45, metalness: .35 }) }, mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .7, ...o });
  M.yellow = mat(0xd8a92b); M.pane = mat(0x9fc0cb, { transparent: true, opacity: .26, roughness: .06, metalness: .3, side: THREE.DoubleSide, depthWrite: false }); M.black = mat(0x24272b, { roughness: .5, metalness: .4 }); M.paint = mat(0xdcdcd4, { name: 'nocollide', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); M.ada = mat(0x2a62a8, { name: 'nocollide', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); M.stair = mat(0x9b9a94, { name: 'nocollide' }); M.lampy = mat(0xfff4dc, { emissive: 0xffe9c2, emissiveIntensity: .9, name: 'nocollide' }); M.wire = mat(0x6d7276, { metalness: .6, roughness: .4, name: 'nocollide' }); M.kerb = mat(0xb9b4a6, { name: 'nocollide' }); M.none = mat(0xff00ff); M.shade = mat(0x77756e, { name: 'nocollide', roughness: 1 });
  const K = new Kit(M), V = new Kit(M), H = new Kit(M), metric = k => { k.box = (m, x, y, z, w, h, d, turn = 0) => { const o = new THREE.BoxGeometry(w, h, d), u = o.attributes.uv, S = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const [a, b] = S[i >> 2], up = (i >> 3) !== 1; u.setXY(i, u.getX(i) * a, u.getY(i) * b + (up ? y : 0)); } if (turn) o.rotateY(turn); o.translate(x, y + h / 2, z); k.put(m, o); }; }, B = (m, x0, y0, z0, x1, y1, z1, k = K) => k.box(m, (x0 + x1) / 2, y0, (z0 + z1) / 2, Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)), G = (x, z) => terrain.heightAt(x, z); metric(K);
  // a slab or wall that leans with the slope: x0..x1, z0..z1, underside and top as functions of z
  const lean = (m, x0, x1, z0, z1, lo, hi, k = K) => k.prism(m, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], (x, z) => lo(z), (x, z) => hi(z)), slab = (x0, z0, x1, z1, y) => { B(M.conc, x0, y - .3, z0, x1, y, z1); B(M.shade, x0, y - .315, z0, x1, y - .3, z1, V); };

  // slabs; the corners where the towers stand stay open
  for (const y of [L2, L3]) { const N = y === L3 ? HOLE : RA, t = .3; slab(RX, -376.7, X1 - .2, -282.5, y); slab(RX, Z0 + .2, 514.2, -376.7, y); slab(RX, -282.5, 513.8, Z1 - .2, y); slab(X0 + .2, Z0 + .2, RX, N, y); slab(X0 + .2, RB, RX, -282.5, y); slab(464.8, -282.5, RX, Z1 - .2, y);
    for (const z of PZ.slice(0, -1).concat(-304.9, -285.7)) { B(M.conc, RX, y - .65, z - .25, X1 - .2, y - t, z + .25); if (z < N || z > RB) B(M.conc, X0 + .2, y - .65, z - .25, RX, y - t, z + .25); } }
  const r1 = z => slope(z, FOOT, L2), r2 = z => slope(z, L2, L3); lean(M.conc, X0 + .2, RX, RA, RB, z => r2(z) - .32, r2); lean(M.block, X0 + .2, RX, RA, RB, () => FOOT - .8, z => r1(z) - .02); lean(M.conc, X0 + .2, RX, RA, RB, z => r1(z) - .03, r1);
  // columns, yellow at the foot
  for (const z of [...PZ, -304.9]) for (const x of [RX, 499.2]) for (const [a, b] of [[FOOT - .4, L2 - .3], [L2, L3 - .3]]) { if (x > 490 && a < 7 && z > -314 && z < -296) continue; B(M.conc, x - .28, a, z - .28, x + .28, b, z + .28); B(M.yellow, x - .3, Math.max(a, FOOT), z - .3, x + .3, Math.max(a, FOOT) + 1.05, z + .3); }

  // rails along the slopes and the hole in the top deck: cables to look at, a thin wall to run into
  const rail = (x, z0, z1, y) => { const n = Math.ceil((z1 - z0) / 2.74); for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n; V.box(M.wire, x, y(z), z, .07, 1.08, .07); } for (const h of [.2, .4, .6, .8, 1.05]) V.bar(M.wire, [x, y(z0) + h, z0], [x, y(z1) + h, z1], h > 1 ? .06 : .02); lean(M.none, x - .05, x + .05, z0, z1, z => y(z), z => y(z) + 1.08, H); };
  rail(RX - .1, RA + 1.5, RB, r1); rail(RX + .1, RA + 1.5, RB, () => L2); rail(RX - .1, RA + 1.5, RB, r2); rail(RX + .1, HOLE, RB - .4, () => L3); B(M.pale, X0 + .2, L3 - .3, HOLE - .25, RX + .2, 14.39, HOLE);

  // the outside: pilasters with brick in them, two bands of panels, low walls between them at the ground
  const wall = (a, b, posts, o) => { const S = K.side(a, b), s = v => o.flip ? S.L - v : v, at = v => s(v - o.from);
    for (const p of posts) { const c = at(p), y = G(...[0, 2].map(i => S.at(c, 0, .4)[i])); S.box(M.pale, c, y - .3, .12, 1.02, 15.2 - y - .3, .62); S.box(M.pale, c, 14.8, .14, 1.4, .25, .84); S.box(M.pale, c, y - .3, .16, 1.34, 1.45, .8); S.face(M.brick, c - .29, c + .29, 7.35, 13.7, .45); S.box(M.pale, c, 13.6, .42, .34, .9, .12); S.box(M.lampy, c, 9.15, .5, .5, .16, .16); }
    for (const [p, q] of o.bands) { const m = Math.min(at(p), at(q)), n = Math.max(at(p), at(q)); for (const [y0, y1] of [[8.9, 10.7], [12.6, 14.42]]) { S.box(M.pale, (m + n) / 2, y0, -.12, n - m, y1 - y0, .3); S.box(M.pale, (m + n) / 2, y1 - .16, -.08, n - m, .16, .44); const cut = posts.map(at).filter(v => v > m && v < n).sort((u, v) => u - v), E = [m, ...cut, n]; for (let i = 1; i < E.length; i++) if (E[i] - E[i - 1] > 3) { const c = (E[i] + E[i - 1]) / 2, w = E[i] - E[i - 1] - 2.2, h = y1 - y0 - .75; for (const [dy, hh, ww, dx] of [[.3, .05, w, 0], [.3 + h, .05, w, 0], [.3, h, .05, -w / 2], [.3, h, .05, w / 2]]) S.box(M.grey, c + dx, y0 + dy, .035, ww, hh, .02); } } }
    for (const [p, q] of o.low || []) { const m = Math.min(at(p), at(q)), n = Math.max(at(p), at(q)); S.box(M.brick, (m + n) / 2, 5.5, -.1, n - m, 1.4, .28); S.box(M.pale, (m + n) / 2, 6.88, -.1, n - m + .06, .17, .42); }
    return { S, at }; };
  const E = wall([X1, Z1], [X1, Z0], PZ.slice(0, 8).concat(-296.7, -285.7), { from: Z0, flip: true, bands: [[-376.7, -310.2], [-299.7, -282.3]], low: [[-361.9, -351], [-347.7, -334.5], [-331.6, -318], [-315.5, -313], [-299.7, -297.2]] });
  wall([X0, Z0], [X0, Z1], [-379, ...PZ.slice(0, 8), -304.9, -296.7, -285.7], { from: Z0, bands: [[Z0, -282.5]], low: [[Z0, -282.5]] });
  wall([X1, Z0], [X0, Z0], PX, { from: X0, flip: true, bands: [[X0, 514.2]], low: [[X0, 514.2]] }); const so = wall([X0, Z1], [X1, Z1], PX.slice(1), { from: X0, bands: [[464.8, 513.8]] }); B(M.brick, 464.8, 5.5, Z1 - .3, 513.8, 8.95, Z1 - .02);

  // the office for parking and campus police: blind walls to the garage, glass to the street, a brick gable with a curved roof over its door
  B(M.block, 494, 5.5, -313.1, 518.3, L2 - .3, -312.9); B(M.block, 494, 5.5, -297.1, 518.3, L2 - .3, -296.9); B(M.block, 494, 5.5, -313, 494.2, L2 - .3, -297); E.S.glaze(E.at(-310.2), E.at(-312.5), 6, 8.8, 2, [7.9], -.1); for (const [x, z] of [[493.96, -305], [506, -313.14]]) B(M.dark, x - (x < 495 ? .03 : .5), 5.9, z - (x < 495 ? .5 : .03), x + (x < 495 ? .03 : .5), 8.1, z + (x < 495 ? .5 : .03));
  { const a = -310.1, b = -299.8, x = 520, S = K.side([x, b], [x, a]), w = b - a, arch = u => 16.96 + .97 * Math.sin(Math.PI * u) ** .8; B(M.brick, 516.2, 5.5, a, x, 16.4, b); S.box(M.pale, w / 2, 15.3, .06, w + .2, .35, .3); S.box(M.pale, .35, 5.5, .06, .7, 9.9, .16); S.box(M.pale, w - .35, 5.5, .06, .7, 9.9, .16);
    S.glaze(2.7, w - 2.7, 10.9, 13.9, 4, [12.4], .04); for (const [dx, W, y, h] of [[w / 2, 5.4, 13.9, .3], [w / 2, 5.4, 10.6, .3]]) S.box(M.pale, dx, y, .08, W, h, .3); S.glaze(1.4, w - 1.4, 6, 8.5, 5, [8.0], .04);
    for (let i = 0; i < 10; i++) { const u = i / 10, v = (i + 1) / 10, z0 = a - .8 + (w + 1.6) * u, z1 = a - .8 + (w + 1.6) * v, y0 = arch(u), y1 = arch(v); K.quad(M.blue, [[515.5, y0, z0], [520.9, y0, z0], [520.9, y1, z1], [515.5, y1, z1]].reverse()); K.quad(M.soffit, [[515.5, y0 - .3, z0], [520.9, y0 - .3, z0], [520.9, y1 - .3, z1], [515.5, y1 - .3, z1]]); for (const X of [515.5, 520.9]) K.quad(M.black, [[X, y0 - .3, z0], [X, y1 - .3, z1], [X, y1, z1], [X, y0, z0]]); for (const X of [516.2, x]) { const p = Math.max(a, z0), q = Math.min(b, z1); K.quad(M.brick, [[X, 16.3, p], [X, 16.3, q], [X, y1 - .25, q], [X, y0 - .25, p]]); } }
    // three blue awnings on brick posts
    for (const [p, q, X] of [[-309.3, -306.9, 522.2], [-307.6, -302.3, 524], [-303, -300.6, 522.2]]) { for (let i = 0; i < 6; i++) { const f = t => 8.7 + (X > 523 ? .45 : 0) + 1.35 * Math.cos(t * D * .95), u = i / 6, v = (i + 1) / 6, xa = x + (X - x) * u, xb = x + (X - x) * v; K.quad(M.blue, [[xa, f(u), q], [xb, f(v), q], [xb, f(v), p], [xa, f(u), p]]); } for (const z of [p + .3, q - .3]) { B(M.brick, X - .9, 5.6, z - .28, X - .34, 8.4, z + .28); B(M.pale, X - .98, 8.4, z - .36, X - .26, 8.6, z + .36); } }
    out.add(sign('CAMPUS POLICE · PARKING', 5, .5, [x + .1, 14.65, (a + b) / 2], [600, 14.65, (a + b) / 2])); }

  // stair towers: glass on three sides, brick and panel corners, a curved roof; two flights to a level
  for (const [n, t] of TOWERS.entries()) {
    const g = t.s > 0 ? t.x0 : t.x1, X = d => g + t.s * d, W = t.x1 - t.x0, zi = t.in, zo = t.out, q = Math.sign(zo - zi), low = Math.min(zi, zo), high = Math.max(zi, zo), mid = (zi + zo) / 2, P = 5.5, vault = d => { let i = 1; while (i < VAULT.length - 1 && VAULT[i][0] < d) i++; const [a, b] = [VAULT[i - 1], VAULT[i]]; return a[1] + (b[1] - a[1]) * (d - a[0]) / (b[0] - a[0]); }, b = (m, d0, y0, z0, d1, y1, z1, k = K) => B(m, X(d0), y0, z0, X(d1), y1, z1, k);
    for (const [d, z] of [[.45, zo], [W - .45, zo], [W - .45, zi], [.45, zi]]) { b(M.pale, d - .45, P, z - .45, d + .45, 14.9, z + .45); b(M.pale, d - .58, 14.9, z - .58, d + .58, 15.15, z + .58); b(M.brick, d - .27, 7.3, z - .47, d + .27, 14.2, z + .47); b(M.brick, d - .47, 7.3, z - .27, d + .47, 14.2, z + .27); }
    // glass up to the roof: far end, outer side, and the inner side above and beside the doors
    const glass = (p, r, top) => { const L = Math.hypot(r[0] - p[0], r[1] - p[1]), n = Math.round(L / 1.5), pt = f => [p[0] + (r[0] - p[0]) * f, p[1] + (r[1] - p[1]) * f]; for (let i = 0; i < n; i++) { const A = pt(i / n), C = pt((i + 1) / n), ya = top(A[0]), yc = top(C[0]); K.quad(M.pane, [[A[0], P, A[1]], [C[0], P, C[1]], [C[0], yc, C[1]], [A[0], ya, A[1]]]); } for (let i = 0; i <= n; i++) { const A = pt(i / n); V.box(M.wh, A[0], P, A[1], .07, top(A[0]) - P, .07); } for (let y = 7.4; y < 19.4; y += 1.45) { let f0 = null, f1 = null; for (let f = 0; f <= 1.001; f += .05) if (top(pt(f)[0]) > y + .05) { f0 ??= f; f1 = f; } if (f1 > f0) V.bar(M.wh, [pt(f0)[0], y, pt(f0)[1]], [pt(f1)[0], y, pt(f1)[1]], .06); } }, roof = x => vault((x - g) * t.s) - .28;
    M.wh ||= mat(0xe4e6e3, { roughness: .5, name: 'nocollide' }); glass([X(.9), zo], [X(W - .9), zo], roof); glass([X(W), zo], [X(W), zi], roof); glass([X(W - .9), zi], [X(4.4), zi], roof);
    b(M.pale, 0, P, low, .2, 14.6, high); K.quad(M.pane, [[X(.1), 14.6, zi], [X(.1), 14.6, zo], [X(.1), vault(.1) - .28, zo], [X(.1), vault(.1) - .28, zi]]);
    for (const [y0, y1] of [[FOOT + 2.45, L2 - .3], [L2 + 2.45, L3 - .3], [L3 + 2.45, 16.4]]) b(M.pale, .9, y0, zi - .12, 4.4, y1, zi + .12); b(M.pale, 3.3, P, zi - .12, 4.4, 16.4, zi + .12);
    // floors by the doors, half-way landings, flights
    const A0 = 3.1, A1 = 7.6, lane = (z0, z1) => [z0, z1].sort((u, v) => u - v), outer = lane(mid + q * .1, zo - q * .3), inner = lane(zi + q * .3, mid - q * .1);
    for (const y of [L2, L3]) b(M.conc, .2, y - .3, Math.min(zi - q * .3, zo), A0, y, Math.max(zi - q * .3, zo)); { const y = FOOT; b(M.conc, .2, y - .5, low + .1, W - .1, y, high - .1); }
    for (const [y0, y1] of [[FOOT, L2], [L2, L3]]) { const h = (y0 + y1) / 2; b(M.conc, A1, h - .22, low + .15, W - .15, h, high - .15);
      for (const [z, ya, yb] of [[outer, y0, h], [inner, y1, h]]) { const f = x => ya + (yb - ya) * Math.min(1, Math.max(0, ((x - g) * t.s - A0) / (A1 - A0))), x = [X(A0), X(A1)].sort((u, v) => u - v), pts = [[x[0], z[0]], [x[1], z[0]], [x[1], z[1]], [x[0], z[1]]]; K.prism(M.conc, pts, a => f(a) - .42, a => f(a) - .17); H.prism(M.none, pts, a => f(a) - .1, a => f(a) + .01); const n = Math.round(Math.abs(yb - ya) / .165), up = yb > ya; for (let i = 0; i < n; i++) { const d0 = A0 + (A1 - A0) * i / n, d1 = A0 + (A1 - A0) * (i + 1) / n, y = up ? ya + (yb - ya) * (i + 1) / n : ya + (yb - ya) * i / n; b(M.stair, d0, y - .3, z[0], d1, y - .005, z[1], V); } for (const e of z) { V.bar(M.wire, [X(A0), ya + 1, e], [X(A1), yb + 1, e], .05); V.bar(M.wire, [X(A0), ya + .55, e], [X(A1), yb + .55, e], .03); for (const d of [A0, (A0 + A1) / 2, A1]) V.box(M.wire, X(d), f(X(d)), e, .045, 1, .045); } H.prism(M.none, [[x[0], mid - .04], [x[1], mid - .04], [x[1], mid + .04], [x[0], mid + .04]], a => f(a) - .1, a => f(a) + 1); } }
    { const [z0, z1] = outer; b(M.none, A0 - .05, L3, z0, A0 + .05, L3 + 1.08, z1, H); for (const h of [.35, .7, 1.05]) V.bar(M.wire, [X(A0), L3 + h, z0], [X(A0), L3 + h, z1], .05); }
    b(M.none, A0 + .9, FOOT, inner[0], A0 + 1, 8.2, inner[1], H); b(M.block, A0 + .9, FOOT, inner[0], A0 + 1, 6.75, inner[1]);
    for (let i = 0; i < 12; i++) { const d0 = -.9 + (W + 1.8) * i / 12, d1 = -.9 + (W + 1.8) * (i + 1) / 12, y0 = vault(d0), y1 = vault(d1), a = low - 1, c = high + 1, s = [[X(d0), y0, c], [X(d1), y1, c], [X(d1), y1, a], [X(d0), y0, a]]; K.quad(M.seam, t.s > 0 ? s : s.reverse()); const u = s.map(([x, y, z]) => [x, y - .26, z]).reverse(); K.quad(M.soffit, u); for (const z of [a, c]) K.quad(M.blue, [[X(d0), y0 - .3, z], [X(d1), y1 - .3, z], [X(d1), y1 + .03, z], [X(d0), y0 + .03, z]]); } for (const d of [-.9, W + .9]) K.quad(M.blue, [[X(d), vault(d) - .3, low - 1], [X(d), vault(d) - .3, high + 1], [X(d), vault(d) + .03, high + 1], [X(d), vault(d) + .03, low - 1]]);
    for (const [i, y] of [[1, FOOT], [2, L2], [3, L3]]) out.add(sign(`LEVEL ${i}`, 1, .26, [X(3.85), y + 1.9, zi - q * .14], [X(3.85), y + 1.9, zi - q * 9], '#23384f'));
  }

  // curved screens of dark mesh on six bays, three flat canopies over the ways in
  { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.strokeStyle = '#fff'; q.lineWidth = 7; q.strokeRect(0, 0, 128, 128); q.beginPath(); q.moveTo(64, 0); q.lineTo(64, 128); q.moveTo(0, 64); q.lineTo(128, 64); q.stroke(); const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8; M.mesh = mat(0x33363a, { alphaMap: map, transparent: true, side: THREE.DoubleSide, metalness: .4, depthWrite: false, name: 'nocollide' });
    for (let k = 1; k < 7; k++) { const a = PZ[k] + 1.3, b = PZ[k + 1] - 1.3, out_ = u => .55 + .75 * Math.sin(Math.PI * u), Y = u => 9.75 + 4.35 * u; for (let i = 0; i < 8; i++) { const u = i / 8, v = (i + 1) / 8; V.quad(M.mesh, [[X1 + out_(u), Y(u), b], [X1 + out_(u), Y(u), a], [X1 + out_(v), Y(v), a], [X1 + out_(v), Y(v), b]], [[0, Y(u) * 2.5], [(b - a) * 2.5, Y(u) * 2.5], [(b - a) * 2.5, Y(v) * 2.5], [0, Y(v) * 2.5]]); for (let j = 0; j <= 5; j++) { const z = a + (b - a) * j / 5; V.bar(M.wire2 ||= mat(0x2d3034, { metalness: .4, name: 'nocollide' }), [X1 + out_(u), Y(u), z], [X1 + out_(v), Y(v), z], .07); } } for (const u of [0, 1]) { V.bar(M.wire2, [X1 + out_(u), Y(u), a], [X1 + out_(u), Y(u), b], .07); for (const z of [a, b]) V.bar(M.wire2, [X1, Y(u), z], [X1 + out_(u), Y(u), z], .06); } } }
  for (const z of [-349.9, -333.4, -317]) { B(M.black, X1, 8.55, z - 1.7, X1 + 2.7, 8.78, z + 1.7); for (const e of [-1.5, 1.5]) K.bar(M.black, [X1 + 2.4, 8.78, z + e], [X1 + .35, 10.6, z + e], .05); }
  out.add(sign('PARKING', 3.4, .62, [X1 + .2, 9.85, -367.9], [600, 9.85, -367.9], '#23384f'), sign('PARKING', 3.4, .62, [X1 + .2, 9.85, -291.2], [600, 9.85, -291.2], '#23384f'));

  // lamps: posts on the top deck, round ones under the slabs
  for (const z of [-362.5, -330.1, -296.8]) for (const x of [460.6, 479.4, 498.9, 517.9]) { const y = x === 479.4 && z > HOLE ? L3 : L3; K.tube(M.black, x, y, z, .11, .07, 7, 8); for (const e of [-.45, .45]) B(M.black, x + e - .28, y + 7, z - .16, x + e + .28, y + 7.12, z + .16); }
  for (const [y, zs] of [[L2 - .42, PZ], [L3 - .42, PZ]]) for (let i = 1; i < zs.length; i++) for (const x of [490, 508.8, 470]) { const z = (zs[i] + zs[i - 1]) / 2; if (x === 470 || x > 494 && y < L2 && z > -313 && z < -297) continue; V.tube(M.lampy, x, y, z, .24, .24, .12, 12); }

  // paint: stalls, arrows on the aisles
  const line = (m, x0, y0, z0, x1, y1, z1, w) => { const L = Math.hypot(x1 - x0, z1 - z0), a = (x1 - x0) / L * w, b = (z1 - z0) / L * w; V.quad(m, [[x0 - b, y0, z0 + a], [x1 - b, y1, z1 + a], [x1 + b, y1, z1 - a], [x0 + b, y0, z0 - a]]); }, lift = f => f === 1 ? .022 : .012;
  for (const s of stalls()) for (const e of s.first ? [-.5, .5] : [.5]) { const u = lift(s.f); if (s.along) line(M.paint, s.x + e * T, s.y(s.z) + u, s.z - 2.6, s.x + e * T, s.y(s.z) + u, s.z + 2.6, .05); else { const z = s.z + e * T; line(M.paint, s.x - 2.6, s.y(z) + u, z, s.x + 2.6, s.y(z) + u, z, .05); } }
  const arrow = (x, y, z, d) => { line(M.paint, x, y, z - d * 1.1, x, y, z + d * .3, .07); V.quad(M.paint, [[x - .35, y, z + d * .3], [x + .35, y, z + d * .3], [x, y, z + d * 1.2], [x, y, z + d * 1.2]]); }; for (const [f, y] of [[1, FOOT + .022], [2, L2 + .012], [3, L3 + .012]]) for (const z of [-350, -325, -303]) { arrow(488, y, z, 1); arrow(491, y, z, -1); if (f > 1 || z < -320) { arrow(507.2, y, z, 1); arrow(510.4, y, z, -1); } }

  // the ground inside, and the patterned walk along the front
  const floor = sheet(), front = sheet(); drape(terrain, [[X0 + .2, Z0 + .2], [X1 - .2, Z0 + .2], [X1 - .2, Z1 - .2], [X0 + .2, Z1 - .2]], () => [0, 0, 0, 0], floor); out.add(draped(floor, paving('c=vec4(vec3(.36,.35,.325)*(.8+.3*fbm(W*.3)+.08*n),1.);', 2), 3));
  for (const p of FRONT) drape(terrain, p, () => [0, 0, 0, 0], front);
  out.add(draped(front, paving('vec2 q=vec2(W.x+W.y,W.x-W.y)/3.1;vec2 f=abs(fract(q)-.5)*3.1;float b=max(ln(1.55-f.x,.17,px),ln(1.55-f.y,.17,px));c=vec4(mix(conc(W,n)*1.12,vec3(.14,.115,.1)*(.8+.3*n),b),1.);', 2), 3));

  // the lot: kerbs, the hatched space with a stall for a wheelchair on both sides, two lamp posts
  const kerb = (l, close) => { for (let i = 1; i < l.length + (close ? 1 : 0); i++) { const [a, b] = [l[i - 1], l[i % l.length]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 4); bump(a, b, 0, .085, .13); for (let k = 0; k < n; k++) { const p = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], r = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n]; V.bar(M.kerb, [p[0], G(...p) + .045, p[1]], [r[0], G(...r) + .045, r[1]], .17); } } };
  kerb([[461.45, -419.7], [459.2, -386.6]]); kerb([[488.6, -453], [464.1, -454.4], [461.75, -422.6]]); kerb([[497.2, -391], [500.9, -440.9], [496.4, -441.4], [495.2, -443.3], [498.6, -453], [501, -455.8], [503.6, -456.7], [515, -457.4], [519.2, -456.2], [524.4, -450.7], [529, -448.6], [541, -448.1]]); for (const l of ISLES) kerb(l, true);
  { const u = [-.067, .9978], v = [.9978, .067], p = (i, a, b) => { const x = 479.11 + u[0] * (i * 2.735 + b) + v[0] * a, z = -439.6 + u[1] * (i * 2.735 + b) + v[1] * a; return [x, G(x, z) + .02, z]; }, go = (a, b, w, m = M.ada) => line(m, ...a, ...b, w); for (let k = 0; k < 6; k++) go(p(7, -2.5 + k * .85, .15), p(7, -2.5 + k * .85 + .8, 2.58), .06);
    for (const i of [6, 8]) { const at = (a, b) => p(i, a - .3, b + 1.37), c = at(0, 0); V.quad(M.ada, [at(-.75, -.75), at(.75, -.75), at(.75, .75), at(-.75, .75)].reverse()); const up = q => [q[0], q[1] + .008, q[2]], w = (a, b) => go(up(at(...a)), up(at(...b)), .045, M.paint); w([-.5, -.05], [-.38, -.05]); w([-.35, 0], [.08, 0]); w([.08, 0], [.08, .34]); w([.08, .34], [.42, .42]); for (let k = 0; k < 9; k++) { const f = j => [.2 + .32 * Math.cos(.6 + j * .5), .02 - .32 * Math.sin(-1 + j * .5)]; w(f(k), f(k + 1)); } } }
  for (const [x, z] of [[481.2, -444.4], [477.4, -394.2]]) { const y = G(x, z); K.tube(M.conc, x, y - .3, z, .3, .3, 1, 12); K.tube(M.black, x, y + .7, z, .1, .07, 7.6, 8); for (const e of [-.5, .5]) B(M.black, x + e - .3, y + 8.3, z - .17, x + e + .3, y + 8.42, z + .17); }

  const solid = K.build([M.pane]), hidden = H.build(); hidden.traverse(o => { o.visible = false; }); solid.add(hidden); { const v = V.build(); v.traverse(o => { if (o.isMesh) o.castShadow = false; }); fine.push(v); out.add(solid, v); } out.userData.solid = solid; return out;
}
// Low planting along the walls, for the bushes in src/places/campus/ufcmap.js: x, z, radius, height, colour.
export function garagePlants() { const L = [], J = 0x2f4a26, G = 0x3c5a26; for (let x = 461; x < 511; x += 1.15) L.push([x, -380.6, .6, 1.25, G]); for (const [a, b] of [[-361, -352.4], [-346.6, -335.6], [-330.6, -319.2], [-315, -313.4]]) for (let z = a; z < b; z += 1.25) L.push([519.6, z, .62, .5, J]); for (const z of [-361.2, -353.1, -345.2, -337, -328.8, -320.4]) L.push([519.7, z, .42, 1.7, G]); return L; }
