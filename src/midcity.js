// University Drive from Summer Crossing west to the MidCity District, and the district itself with its shops. Ten more grounds beside the old map, from tools/build_midcity.py, which reads
// the 2024 lidar and OpenStreetMap. The buildings beside University Drive are in roadside.js. All of it is hidden while you are far away.
import * as THREE from 'three';
import { letgo } from './letgo.js';
import { Terrain } from './terrain.js';
import { treeBlocks } from './outer.js';
import { unpack } from './eastmap.js';
import { lots } from './town.js';
import { worn } from './worn.js';
import { Kit } from './midcitykit.js';
import { buildShops, DOORS } from './midcityshops.js';
import { buildStarbucks, STARBUCKS_DOOR, mine } from './starbucks.js';
import { buildDragon, DRAGON_DOOR } from './dragonalley.js';
import { OPEN, LAMPS, NEON, dusk } from './realstuff.js';
import { buildBlocks, BLOCK_PLACES } from './midcitybuildings.js';
import { buildRooms } from './midcityrooms.js';
import { buildBakery, BAKERY_DOOR, bakeryTree } from './touslesjours.js';
import { buildJoes, joesTree, JOES_DOOR } from './traderjoes.js';
import { buildTesla } from './tesla.js';
import { tidy, settle } from './tidyland.js';
import { lotTree } from './midcitylots.js';
import { golfTree } from './golffield.js';
import { courtTree } from './fitcourt.js';
import { openRoadside, buildRoadside, roadsideTree, roadsidePlaces, moreIslands } from './roadside.js';
import { buildParts, partTree } from './midcityparts.js';
import { SPOTS } from './traffic.js';
import { openStreets, paintGround, walksBeside, EDGES, joinDecks, buildStreets, keepRows } from './midcitystreets.js';
import { JEFF_DOOR } from './roomjeff.js';
import { INDIE_DOOR } from './roomindie.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { cells } from './cells.js';
import { level } from './sight.js';
import { sets } from './plainer.js';
import { still } from './still.js';
import { slim } from './slim.js';
import { solidStanding } from './standing.js';
import { rests } from './rocket-center/detail.js';

const WEST = -1690, EDGE = 745;      // the district lies west of the first; the second is where the ground of Summer Crossing begins
export const MIDCITY_PLACES = [['MidCity District', -2047, -1716, -2052, -1650], ...BLOCK_PLACES];      // the doors of the shops join them once they are built
const middle = p => [p.x0 + p.nx - 1, p.z0 + p.nz - 1];

// Before the ground is made: streets, trees and ponds join the lists of the whole map.
export async function openMidcity(world, d) {
  await Promise.all(d.parts.map(async p => { p.h = await unpack(p.z, p.nx, p.nz); const i = new Image(); i.src = 'data:image/png;base64,' + p.ground; await i.decode(); p.image = i; }));
  for (const r of d.roads) r.lines = true; for (const r of d.roads) if (r.id === 659440056) for (const q of r.pts) if (q[1] < -1575 && q[1] > -1720) q[0] -= 1.5;      // the map has this street a little east of its middle between the parked cars
  world.roads.push(...d.roads);      // their paint is in midcitystreets.js
  openRoadside(d); SPOTS.push(...d.cars || []);
  d.wood = d.trees.filter(t => !mine(t[0], t[1]) && !roadsideTree(t) && !partTree(t) && !lotTree(t) && !golfTree(t) && !courtTree(t) && !(t[0] > 736 && t[0] < 747 && t[1] > -1329 && t[1] < -1296 || t[0] === 688.5 && t[1] === -1296.5)      /* three in the lanes of University Drive */).map(t => Object.assign([...t], { own: true })); world.trees.push(...d.wood);
  moreIslands(onTar(d.parts.filter(p => p.x0 < WEST), d.wood).filter(t => !bakeryTree(t) && !joesTree(t)));
  for (const w of d.water) world.water.push({ level: w.y, pts: w.pts, small: true, name: w.id === 1014427446 ? "Joe's Tradin' Pond" : '' });
  openStreets(world, d);
}

// The trees for which the picture from the scan shows black top at the trunk.
const onTar = (parts, trees) => parts.flatMap(p => { const c = document.createElement('canvas'), w = c.width = p.image.width, h = c.height = p.image.height, q = c.getContext('2d'), W = (p.nx - 1) * 2, H = (p.nz - 1) * 2; q.drawImage(p.image, 0, 0); const D = q.getImageData(0, 0, w, h).data; return trees.filter(([x, z]) => { const i = Math.floor((x - p.x0) / W * w), j = Math.floor((z - p.z0) / H * h), k = (j * w + i) * 4; return i >= 0 && j >= 0 && i < w && j < h && D[k] > 110 && D[k] >= D[k + 1]; }); });

function ground(world, d, p, dots) {
  const W = (p.nx - 1) * 2, H = (p.nz - 1) * 2, make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; }, [land, q] = make(dots, dots);
  // the picture from the scan has dots of 40 cm: drawn a few times a little beside itself its edges are smooth
  if (p.x0 >= WEST) p.image = settle(p.image, p, walksBeside()); q.fillStyle = '#000'; q.fillRect(0, 0, dots, dots); const [few, f] = make(p.image.width, p.image.height); f.scale(few.width / W, few.height / H); let n = 0; for (const i of [-.3, 0, .3]) for (const j of [-.3, 0, .3]) { f.globalAlpha = 1 / ++n; f.drawImage(p.image, i, j, W, H); } q.drawImage(few, 0, 0, dots, dots); q.scale(dots / W, dots / H); q.translate(-p.x0, -p.z0); q.save(); paintGround(q); q.restore(); p.image = null; { const e = tidy(land, p); EDGES.push(...e.tar.map(l => ({ l, rim: e.rim }))); }
  const [air, a] = make(Math.round(W * 1.5), Math.round(H * 1.5)), r = lots(41); a.fillStyle = '#5d6b45'; a.fillRect(0, 0, air.width, air.height); for (let i = 0; i < W * H / 260; i++) { a.fillStyle = r() < .5 ? '#7a80551c' : '#3f55301c'; a.beginPath(); a.ellipse(r() * air.width, r() * air.height, 10 + r() * 50, 8 + r() * 30, r() * 3, 0, 6.3); a.fill(); }
  const [ink, k] = make(air.width, air.height); k.drawImage(land, 0, 0, air.width, air.height); const im = k.getImageData(0, 0, air.width, air.height), c = im.data; for (let i = 0; i < c.length; i += 4) { const m = Math.max(c[i], c[i + 1]), g = c[i + 1] > c[i]; c[i] = g ? 201 : 112; c[i + 1] = g ? 194 : 114; c[i + 2] = g ? 178 : 116; c[i + 3] = m; } k.putImageData(im, 0, 0); a.drawImage(ink, 0, 0);
  a.scale(air.width / W, air.height / H); a.translate(-p.x0, -p.z0); a.fillStyle = '#33472a'; for (const [x, z, , R] of d.wood) if (x > p.x0 - 9 && x < p.x0 + W + 9 && z > p.z0 - 9 && z < p.z0 + H + 9) { a.beginPath(); a.arc(x, z, R, 0, 6.3); a.fill(); }
  a.fillStyle = '#b9b4a8'; for (const h of d.houses || []) { a.beginPath(); h.pts.forEach(([x, z], i) => a[i ? 'lineTo' : 'moveTo'](x, z)); a.fill(); }
  const t = letgo(new THREE.CanvasTexture(air)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; const T = new Terrain({ ...world, grid: { x0: p.x0, z0: p.z0, nx: p.nx, nz: p.nz, cell: 2 }, dots, roads: [], parking: [], cleared: [], tarmac: [], islands: [], lawn: [], paved: [], litter: [], look: s => { worn(s); s.fragmentShader = s.fragmentShader.replace('float ww=smoothstep(745.,790.,w.x);', 'float ww=1.;').replace('(1.-smoothstep(745.,790.,vW.x))', '0.').replace('lf*.8', 'lf*.12'); } }, p.h, t, land); T.mesh.material.customProgramCacheKey = () => 'worn midcity'; T.air = air; T.west = T.midcity = true;      // west: westmap.js grows its grass
  return T;
}

export function joinMidcity(terrain, world, d, touch) {
  terrain.join([...(terrain.more || []), ...d.parts.map(p => ground(world, d, p, p.x0 < WEST ? touch ? 1280 : 2048 : touch ? 1024 : 1408))]); joinDecks(terrain);
}

// Rolling land round the new grounds, as high as their edges and grown with trees, so that they do not end at a drop. Nothing real is shown there, and nobody can walk on it.
function around(terrain, grounds) {
  const X0 = -2700, X1 = 800, Z0 = -2380, Z1 = -900, S = 10, nx = (X1 - X0) / S + 1, nz = (Z1 - Z0) / S + 1, pos = [], col = [], idx = [], on = [], trees = [], r = lots(77), C = [new THREE.Color(0x56643a), new THREE.Color(0x6b7446)], c = new THREE.Color(), wave = (x, z) => Math.sin(x * .021 + z * .013) + Math.sin(z * .031 - x * .007);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = X0 + i * S, z = Z0 + j * S; let D = 1e9, h = 0, w = 0; for (const T of grounds) { const g = T.g, u = Math.max(g.x0 + .01, Math.min(g.x0 + T.w - .01, x)), v = Math.max(g.z0 + .01, Math.min(g.z0 + T.d - .01, z)), d = Math.hypot(u - x, v - z); D = Math.min(D, d); const k = 1 / (d * d + .001); h += T.heightAt(u, v) * k; w += k; } h /= w; const deep = terrain.inside(x, z, 1) && terrain.inside(x, z, 9); on.push(deep); pos.push(x, deep ? h - 6 : h - .06 + Math.min(1, D / 60) * (1 + wave(x, z)), z); c.copy(C[0]).lerp(C[1], .5 + .25 * wave(x * 1.7, z * 1.7)).multiplyScalar(.9 + r() * .2); col.push(c.r, c.g, c.b); if (D > 12 && D < 150 && !terrain.inside(x, z) && r() < .13) { const H = 9 + r() * 11; trees.push(Object.assign([x + r() * 8 - 4, z + r() * 8 - 4, H, H * .33], { own: true })); } }
  for (let j = 0; j + 1 < nz; j++) for (let i = 0; i + 1 < nx; i++) { const k = j * nx + i; if (on[k] && on[k + 1] && on[k + nx] && on[k + nx + 1]) continue; idx.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, name: 'nocollide' })); m.receiveShadow = true; m.userData.trees = trees; m.userData.y = (x, z) => { const u = (x - X0) / S, v = (z - Z0) / S, i = Math.max(0, Math.min(nx - 2, Math.floor(u))), j = Math.max(0, Math.min(nz - 2, Math.floor(v))), k = j * nx + i, Y = n => pos[n * 3 + 1]; return Math.min(Y(k), Y(k + 1), Y(k + nx), Y(k + nx + 1)); }; return m;
}

// The buildings with their rooms, the streets with all that stands on them, and the trees are made when somebody comes near, on foot, by car or on the map, a few milliseconds in each picture, the way
// the grounds of the Rocket Center are (rocket-center/grounds.js): whoever stays on the campus does not wait for them. The ground, the places on the map and the parked cars are there from the start.
export class Midcity {
  constructor({ terrain, world, data: d, U, touch, grass, physics, scene, say }) {
    Object.assign(this, { terrain, world, d, U, touch, physics, scene, say, state: 0, then: null, goal: null, fast: false }); this.near = touch ? 500 : 800; const g = this.g = new THREE.Group(); g.name = 'MidCity'; scene.add(g);
    for (const [name, x, z] of [['MidCity District', -2050, -1640], ['Topgolf', -2280, -1637], ['The Orion', -2235, -1205]]) world.buildings.push({ name, pts: [[x, z], [x + .1, z], [x, z + .1], [x, z]] });      // only for the names on the map
    this.K = new Kit(touch); buildShops(this.K, d.floors); buildBlocks(this.K, d.floors, d.shells, (x, z) => terrain.heightAt(x, z));      /* quick, and golf.js asks for the deck of Topgolf */ Object.assign(DOORS, { "Trader Joe's": JOES_DOOR, 'Tous Les Jours': BAKERY_DOOR, Starbucks: STARBUCKS_DOOR, 'Dragon Alley': DRAGON_DOOR, 'Tesla Supercharger': [-2037.5, -1751, -2043, -1748], 'The Indie': INDIE_DOOR, 'Jeff & Blues': JEFF_DOOR });
    MIDCITY_PLACES.push(...Object.entries(DOORS).map(([n, p]) => [n, ...p]), ...roadsidePlaces()); keepRows(terrain);
    const grounds = this.grounds = terrain.more.filter(T => T.midcity), R = touch ? 420 : 1100; let last = null; this.land = P => { if (last && Math.hypot(P.x - last.x, P.z - last.z) < 5) return; last = { x: P.x, z: P.z }; for (const T of grounds) { const [x, z] = middle(T.g); T.mesh.visible = Math.abs(P.x - x) < T.w / 2 + R && Math.abs(P.z - z) < T.d / 2 + R; } };
    const before = grass.userData.update; grass.userData.update = v => { before(v); this.land(v); this.show?.(v); }; this.land({ x: 0, z: 0 });
  }
  get ready() { return this.state === 2; }
  covers(x, z, r = this.near) { return this.grounds.some(({ g, w, d }) => Math.hypot(Math.max(0, g.x0 - x, x - g.x0 - w), Math.max(0, g.z0 - z, z - g.z0 - d)) < r); }
  // As in rocket-center/grounds.js: is this a place that is not there yet? Then `f` is called as soon as it is.
  wait(x, z, f) { this.then = this.goal = null; if (this.state >= 2 || !this.covers(x, z, 150)) return false; this.then = f; this.goal = new THREE.Vector3(x, 0, z); this.fast = true; this.say?.('Opening MidCity …'); this.start(); return true; }
  update(p) { if (this.state === 0 && this.covers(p.x, p.z)) this.start(); else if (this.state === 1 && !this.fast) this.fast = this.covers(p.x, p.z, 250); }
  start() { if (this.state === 0) this.done = this.make().catch(e => { console.error('MidCity could not be built', e); this.state = 3; const f = this.then; this.then = this.goal = null; f?.(); }); return this.done; }
  async make() {
    this.state = 1; const { terrain, touch, physics } = this, rest = rests(4), hurry = rests(14), breathe = () => (this.fast ? hurry : rest)(), T = this.took = [], time = (n, f) => { const t = performance.now(), r = f(); T.push([n, +(performance.now() - t).toFixed(1)]); return r; };
    const work = this.build(); let r = time('first', () => work.next()); while (!r.done) { const n = r.value; await breathe(); r = time(n, () => work.next()); } const { pieces, solid, show, houses, people } = r.value; await breathe();
    solid.updateMatrixWorld(true); const L = []; solid.traverse(o => { if (o.isMesh) L.push(o); }); for (const o of L) { time('firm', () => physics.firm(o)); await breathe(); } physics.standing += solidStanding(physics, RAPIER, []); await breathe();
    for (const g of pieces) { time('ready ' + g.name, () => { if (!touch) cells(24000, g); level(g); sets(g); g.updateMatrixWorld(true); slim(() => false, g); }); await breathe(); }      // what everything goes through at the start of the game as well (main.js)
    this.show = show; for (const g of pieces) { this.g.add(g); g.updateMatrixWorld(true); still(g); await new Promise(requestAnimationFrame); }      // one after the other, so that the chip never gets all their shapes in one picture
    this.people = people; this.crowd && people(this.crowd); this.state = 2; this.K = this.d = null; this.houses = houses; this.opened?.(houses); const f = this.then; this.then = this.goal = null; f?.();
  }
  meet(crowd) { this.crowd = crowd; if (this.ready) this.people(crowd); }

  // Step by step; what each `yield` gives is the name of the step that comes next.
  *build() {
    const { terrain, world, d, U, touch, K, grounds } = this, named = (g, n) => { g.name ||= n; return g; };
    const coffee = named(buildStarbucks(K, terrain), 'Starbucks'); yield 'dragon'; const dragon = named(buildDragon(K, terrain), 'Dragon Alley'); yield 'tesla'; const tesla = named(buildTesla(K, terrain), 'Chargers'); yield 'bakery'; const bakery = named(buildBakery(K, terrain), 'Bakery'); yield 'joes'; const joes = named(buildJoes(K, terrain), "Trader Joe's"); yield 'roadside';
    const roadside = named(yield* buildRoadside(K, terrain), 'Roadside'); yield 'parts'; const parts = yield* buildParts(K, terrain); yield 'rooms'; const rooms = yield* buildRooms(K, d.floors, terrain); yield 'streets';
    const S = yield* buildStreets(K, terrain, world, d); yield 'kit'; const B = yield* K.build(), solid = new THREE.Group(); solid.add(...B.solid, S.solid); yield 'around'; const land = around(terrain, grounds); yield 'wood'; const wood = treeBlocks(d.wood.filter(t => !bakeryTree(t) && !joesTree(t)), terrain, U, touch); yield 'edge'; const edge = treeBlocks(land.userData.trees, { heightAt: land.userData.y }, U, touch, [180, 180]);
    const R = touch ? [420, 220, 60] : [1100, 520, 130], far = (o, P) => { const s = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); return Math.hypot(s.center.x + o.position.x - P.x, s.center.z + o.position.z - P.z) - s.radius; }, out = this.g; let last = null;
    const show = P => {
      out.visible = P.x < EDGE + R[0] && P.z < -1130 + R[0]; if (!out.visible) return; const e = OPEN.eye, h = innerHeight; S.tick(performance.now() / 1000); LAMPS.dark.value = dusk(e); LAMPS.look(P); NEON.look(P); roadside.userData.show(P); tesla.userData.show(P); for (const g of [parts, rooms, coffee, dragon, bakery, joes]) g.userData.show(P, e, h);
      if (last && Math.hypot(P.x - last.x, P.z - last.z) < 5) return; last = { x: P.x, z: P.z };
      for (const m of B.far) m.visible = far(m, P) < R[0]; for (const m of B.near) m.visible = far(m, P) < R[2]; for (const m of B.signs) m.visible = Math.hypot(m.position.x - P.x, m.position.z - P.z) < (m.geometry.parameters.width > 3 ? R[1] : R[2]); for (const b of wood.children) b.visible = Math.hypot(b.position.x - P.x, b.position.z - P.z) < R[1]; const town = P.x < WEST + R[1]; for (const m of B.always) m.visible = town; };
    return { solid, show, houses: rooms.userData.houses, people: p => { for (const g of [bakery, joes, parts, rooms]) g.userData.people(p); }, pieces: [named(land, 'Land around'), named(B.g, 'Shells'), named(S.g, 'Streets'), named(wood, 'Trees'), named(edge, 'Trees around'), coffee, dragon, tesla, bakery, joes, roadside, ...parts.userData.list, ...rooms.userData.list] };
  }
}

// The areas that are made on approach, as one, for whoever travels: places on the map, the guide, the start.
export class Areas {
  constructor(...L) { this.L = L; this.words = ''; }
  get goal() { return this.L.find(a => a.goal)?.goal || null; }
  get state() { return this.L.reduce((s, a) => s * 4 + a.state, 0); }
  get parkRides() { return this.L[0].parkRides; }
  get courtGate() { return this.L[0].courtGate; }
  wait(x, z, f) { const l = this.L.map(a => a.wait(x, z, f)); this.words = l[1] ? 'Opening MidCity …' : 'Opening the Rocket Center …'; return l.some(Boolean); }
  update(p, h) { for (const a of this.L) a.update(p, h); }
  async open(x, z) { for (const a of this.L) if (a.covers(x, z, a.near ? 150 : undefined)) { a.fast = true; await a.start(); } }
}
