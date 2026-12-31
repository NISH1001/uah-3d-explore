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
import { buildBakery, BAKERY_DOOR, bakeryTree } from './touslesjours.js';
import { buildJoes, joesTree, JOES_DOOR } from './traderjoes.js';
import { buildTesla } from './tesla.js';
import { sheet, drop, rimOf } from './tidyland.js';
import { landOf, record } from './midcityland.js';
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
export async function openMidcity(world, d, touch) {
  await Promise.all(d.parts.map(async p => { p.h = await unpack(p.z, p.nx, p.nz); const i = new Image(); i.src = 'data:image/png;base64,' + p.ground; await i.decode(); p.image = i; }));
  for (const r of d.roads) r.lines = true; for (const r of d.roads) if (r.id === 659440056) for (const q of r.pts) if (q[1] < -1575 && q[1] > -1720) q[0] -= 1.5;      // the map has this street a little east of its middle between the parked cars
  world.roads.push(...d.roads);      // their paint is in midcitystreets.js
  openRoadside(d); SPOTS.push(...d.cars || []);
  d.wood = d.trees.filter(t => !mine(t[0], t[1]) && !roadsideTree(t) && !partTree(t) && !lotTree(t) && !golfTree(t) && !courtTree(t) && !(t[0] > 736 && t[0] < 747 && t[1] > -1329 && t[1] < -1296 || t[0] === 688.5 && t[1] === -1296.5)      /* three in the lanes of University Drive */).map(t => Object.assign([...t], { own: true })); world.trees.push(...d.wood);
  moreIslands(onTar(d.parts.filter(p => p.x0 < WEST), d.wood).filter(t => !bakeryTree(t) && !joesTree(t)));
  for (const w of d.water) world.water.push({ level: w.y, pts: w.pts, small: true, name: w.id === 1014427446 ? "Joe's Tradin' Pond" : '' });
  openStreets(world, d); d.land = paintAhead(d, touch);
}

// The trees for which the picture from the scan shows black top at the trunk.
const scanOf = p => { if (!p.scan) { const i = p.image, [c, q] = sheet(i.width, i.height); q.drawImage(i, 0, 0); p.scan = q.getImageData(0, 0, c.width, c.height); drop(c); } return p.scan; };      // the dots of the picture from the scan, read once for the trees below and for the helpers
const onTar = (parts, trees) => parts.flatMap(p => { const { width: w, height: h, data: D } = scanOf(p), W = (p.nx - 1) * 2, H = (p.nz - 1) * 2; return trees.filter(([x, z]) => { const i = Math.floor((x - p.x0) / W * w), j = Math.floor((z - p.z0) / H * h), k = (j * w + i) * 4; return i >= 0 && j >= 0 && i < w && j < h && D[k] > 110 && D[k] >= D[k + 1]; }); });

// The pictures of every ground (midcityland.js) are begun here, as soon as the streets are known, and asked for only when the campus has its ground (joinMidcity). Up to four helpers paint them
// beside the game meanwhile, each in memory of its own that goes when it is done. So whatever the painters of the ground read (paintGround in midcitystreets.js and the walks beside University
// Drive) has to be there when openMidcity ends; in a build for development joinMidcity says so if it was not. Where helpers cannot be had, or one fails, the pictures are painted here as before.
let TEAM = []; try { TEAM = Array.from({ length: Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 2)) }, () => new Worker(new URL('./midcitylandwork.js', import.meta.url), { type: 'module' })); } catch { TEAM = []; }
function paintAhead(d, touch) {
  const wood = d.wood.map(t => [t[0], t[1], t[3]]), houses = (d.houses || []).map(h => h.pts), walks = walksBeside(), jobs = d.parts.map((p, id) => ({ id, p: { x0: p.x0, z0: p.z0, nx: p.nx, nz: p.nz }, dots: p.x0 < WEST ? touch ? 1280 : 2048 : touch ? 1024 : 1408, east: p.x0 >= WEST }));
  const here = j => landOf(j.p, d.parts[j.id].image, j.dots, j.east ? walks : null, paintGround, wood, houses), out = jobs.map(() => null); let team = [];      // the helpers were begun with the game (TEAM): a browser only starts one when the game pauses, and from here to joinMidcity it does not
  try { const all = { walks, wood, houses, paint: record(paintGround) }; if (import.meta.env.DEV) d.sent = JSON.stringify([all.paint, walks]); team = TEAM; TEAM = []; for (const w of team) w.postMessage({ all }); } catch (e) { console.warn('The grounds of MidCity are painted in the game itself', e); [...team, ...TEAM].forEach(w => w.terminate()); team = TEAM = []; }
  // each helper gets all of its grounds at once, the large ones first: until joinMidcity the game has no moment to hand out the next one. The dots of the scan go over themselves, for a helper cannot read a picture of the game while the game is busy.
  return new Promise(done => { let left = team.length; if (!left) return done(); const end = w => { w.terminate(); if (!--left) done(); }, order = [...jobs].sort((a, b) => b.dots - a.dots);
    team.forEach((w, k) => { let n = 0; w.onmessage = ({ data }) => { if (!data.failed) out[data.id] = data; if (!--n) end(w); }; w.onerror = () => end(w); for (let i = k; i < order.length; i += team.length) { const j = order[i], P = d.parts[j.id], scan = scanOf(P); P.scan = null; n++; w.postMessage({ ...j, scan }, [scan.data.buffer]); } if (!n) end(w); }); }).then(() => { if (import.meta.env.DEV) globalThis.landHelped = out.filter(Boolean).length; /* for tests: how many grounds the helpers painted */ return jobs.map(j => out[j.id] || here(j)); });
}

// o: the pictures of this ground. Those from a helper are finished pictures and not canvases: the one from above is copied to a canvas, as the map and the graphics chip expect it.
function ground(world, p, o) {
  let air = o.air; if (!air.getContext) { const [c, a] = sheet(air.width, air.height); a.drawImage(air, 0, 0); air.close(); air = c; } p.image = p.scan = null; const rim = rimOf(p); EDGES.push(...o.tar.map(l => ({ l, rim })));
  const t = letgo(new THREE.CanvasTexture(air)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; const T = new Terrain({ ...world, grid: { x0: p.x0, z0: p.z0, nx: p.nx, nz: p.nz, cell: 2 }, dots: o.land.width, roads: [], parking: [], cleared: [], tarmac: [], islands: [], lawn: [], paved: [], litter: [], look: s => { worn(s); s.fragmentShader = s.fragmentShader.replace('float ww=smoothstep(745.,790.,w.x);', 'float ww=1.;').replace('(1.-smoothstep(745.,790.,vW.x))', '0.').replace('lf*.8', 'lf*.12'); } }, p.h, t, o.land); T.mesh.material.customProgramCacheKey = () => 'worn midcity'; T.air = air; T.west = T.midcity = true;      // west: westmap.js grows its grass
  o.land.close ? o.land.close() : drop(o.land); return T;
}

export async function joinMidcity(terrain, world, d) {
  if (import.meta.env.DEV && d.sent && d.sent !== JSON.stringify([record(paintGround), walksBeside()])) console.error('The ground of MidCity was painted before all of its streets and lots were known: see paintAhead in midcity.js');
  const L = await d.land; d.land = d.sent = null; terrain.join([...(terrain.more || []), ...d.parts.map((p, i) => ground(world, p, L[i]))]); joinDecks(terrain);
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
  wait(x, z, f, to = [-2050, -1640]) { this.then = this.goal = null; if (this.state >= 2 || !this.covers(x, z, 150)) return false; this.then = f; this.goal = { x, z, to }; this.fast = true; this.say?.('Opening MidCity …'); this.start(); return true; }
  update(p) { if (this.state === 0 && this.covers(p.x, p.z)) this.start(); else if (this.state === 1 && !this.fast) this.fast = this.covers(p.x, p.z, 250); }
  start() { if (this.state === 0) this.done = this.make().catch(e => { console.error('MidCity could not be built', e); this.state = 3; const f = this.then; this.then = this.goal = null; f?.(); }); return this.done; }
  async make() {
    this.state = 1; const { terrain, touch, physics } = this, rest = rests(4), hurry = rests(14), breathe = () => (this.fast ? hurry : rest)(), T = this.took = [], time = (n, f) => { const t = performance.now(), r = f(); T.push([n, +(performance.now() - t).toFixed(1)]); return r; };
    let buildRooms; for (let n = 0; !buildRooms; n++) try { ({ buildRooms } = await import('./midcityrooms.js')); } catch (e) { if (n > 4) throw e; await new Promise(f => setTimeout(f, 1000 * 2 ** n)); } /* the insides of the shops are two thirds of a megabyte of code that only this needs: fetched now, not with the game, and asked for again if the connection drops for a moment */ const work = this.build(buildRooms); let r = time('first', () => work.next()); while (!r.done) { const n = r.value; await breathe(); r = time(n, () => work.next()); } const { pieces, solid, show, houses, people } = r.value; await breathe();
    solid.updateMatrixWorld(true); const L = []; solid.traverse(o => { if (o.isMesh) L.push(o); }); for (const o of L) { time('firm', () => physics.firm(o)); await breathe(); } physics.standing += solidStanding(physics, RAPIER, []); await breathe();
    for (const g of pieces) { time('ready ' + g.name, () => { if (!touch) cells(24000, g); level(g); sets(g); g.updateMatrixWorld(true); slim(() => false, g); }); await breathe(); }      // what everything goes through at the start of the game as well (main.js)
    this.show = show; for (const g of pieces) { this.g.add(g); g.updateMatrixWorld(true); still(g); await new Promise(requestAnimationFrame); }      // one after the other, so that the chip never gets all their shapes in one picture
    this.people = people; this.crowd && people(this.crowd); this.state = 2; this.K = this.d = null; this.houses = houses; this.opened?.(houses); if (this.lane?.on && this.goal) await this.programs(); const f = this.then; this.then = this.goal = null; f?.();
  }
  // As in rocket-center/grounds.js, where programs are made one after the other (src/onebyone.js): for some seconds those of what one will see on arriving, the largest things first.
  async programs() {
    const L = this.lane, at = this.goal, shown = new Set(), end = performance.now() + 8000; this.land(at); this.show(at); this.g.traverseVisible(o => shown.add(o));
    const step = L.work(L.from([this.g], at, shown), null, () => performance.now() > end); while (!step()) await new Promise(requestAnimationFrame);
  }
  meet(crowd) { this.crowd = crowd; if (this.ready) this.people(crowd); }

  // Step by step; what each `yield` gives is the name of the step that comes next.
  *build(buildRooms) {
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

// The two grounds that are made on approach, the Rocket Center's and MidCity, as one, for whoever travels: places on the map, the guide, the start. All other pieces of the map (areas.js) are waited for by the first.
export class Approach {
  constructor(rocket, midcity) { this.L = [rocket, midcity]; }
  get goal() { return this.L[0].goal || this.L[1].goal || null; }
  get what() { return this.L[1].goal ? 'MidCity' : this.L[0].what; }      // is being opened
  get state() { return this.L.reduce((s, a) => s * 4 + a.state, 0); }
  get parkRides() { return this.L[0].parkRides; }
  get courtGate() { return this.L[0].courtGate; }
  set regions(r) { this.L[0].regions = r; }
  // `to`: where one looks on arriving. Whoever has to wait for both arrives once, when the later one stands.
  wait(x, z, f, to) { let left = 0; const one = () => { if (!--left) f(); }; for (const a of this.L) if (a.wait(x, z, one, to)) left++; return left > 0; }
  update(p, h) { for (const a of this.L) a.update(p, h); }
  async open(x, z) { for (const a of this.L) if (a.covers(x, z, a.near ? 150 : undefined)) { a.fast = true; await a.start(); } }
}
