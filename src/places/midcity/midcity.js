// University Drive from Summer Crossing west to the MidCity District, and the district itself with its shops. Ten more grounds beside the old map, from tools/build_midcity.py, which reads
// the 2024 lidar and OpenStreetMap. The buildings beside University Drive are in roadside.js. All of it is hidden while you are far away.
import * as THREE from 'three';
import { letgo } from '../../render/letgo.js';
import { Terrain } from '../../world/terrain.js';
import { unpack } from '../town/eastmap.js';
import { worn } from '../../world/worn.js';
import { DOORS } from './midcityshops.js';
import { STARBUCKS_DOOR, mine } from './starbucks.js';
import { DRAGON_DOOR } from './dragonalley.js';
import { OPEN, LAMPS, NEON, dusk } from '../../render/realstuff.js';
import { BLOCK_PLACES } from './midcitybuildings.js';
import { BAKERY_DOOR, bakeryTree } from './touslesjours.js';
import { joesTree, JOES_DOOR } from './traderjoes.js';
import { sheet, drop, rimOf } from '../../world/tidyland.js';
import { landOf, record } from './midcityland.js';
import { lotTree } from './midcitylots.js';
import { golfTree } from '../../activities/golffield.js';
import { courtTree } from './fitcourt.js';
import { openRoadside, roadsideTree, roadsidePlaces, moreIslands } from './roadside.js';
import { partTree } from './midcityparts.js';
import { SPOTS } from '../../vehicles/traffic.js';
import { openStreets, paintGround, walksBeside, EDGES, joinDecks, tick, keepRows } from './midcitystreets.js';
import { JEFF_DOOR } from './roomjeff.js';
import { INDIE_DOOR } from './roomindie.js';
import { outlines, pieces } from './midcitysquares.js';

const WEST = -1690, EDGE = 745;      // the district lies west of the first; the second is where the ground of Summer Crossing begins
export const MIDCITY_PLACES = [['MidCity District', -2047, -1716, -2052, -1650], ...BLOCK_PLACES];      // the doors of the shops join them once they are built
const later = t => !bakeryTree(t) && !joesTree(t);      // those two draw their own
const middle = p => [p.x0 + p.nx - 1, p.z0 + p.nz - 1];

// Before the ground is made: streets, trees and ponds join the lists of the whole map.
export async function openMidcity(world, d, touch) {
  await Promise.all(d.parts.map(async p => { p.h = await unpack(p.z, p.nx, p.nz); const i = new Image(); i.src = 'data:image/png;base64,' + p.ground; await i.decode(); p.image = i; }));
  for (const r of d.roads) { r.lines = true; if (r.id === 7805502) r.off = 5.5; /* a striped wedge lies between its two ways: see midcitystreets.js */ } for (const r of d.roads) if (r.id === 659440056) for (const q of r.pts) if (q[1] < -1575 && q[1] > -1720) q[0] -= 1.5;      // the map has this street a little east of its middle between the parked cars
  world.roads.push(...d.roads);      // their paint is in midcitystreets.js
  openRoadside(d);
  // A car the scan found in a lane of a street with a name, standing along it, was waiting at the lights that day: it is not parked there.
  const lanes = d.roads.filter(r => r.name && r.w >= 7), waiting = ([x, z, h]) => lanes.some(r => r.pts.some((b, i) => { if (!i) return false; const a = r.pts[i - 1], X = b[0] - a[0], Z = b[1] - a[1], L = X * X + Z * Z || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * X + (z - a[1]) * Z) / L)); return Math.hypot(x - a[0] - X * t, z - a[1] - Z * t) < r.w / 2 + 1.5 && Math.abs(Math.sin(Math.atan2(X, Z) - h)) < .3; }));
  SPOTS.push(...(d.cars || []).filter(c => !waiting(c)));
  d.wood = d.trees.filter(t => !mine(t[0], t[1]) && !roadsideTree(t) && !partTree(t) && !lotTree(t) && !golfTree(t) && !courtTree(t) && !(t[0] > 736 && t[0] < 747 && t[1] > -1329 && t[1] < -1296 || t[0] === 688.5 && t[1] === -1296.5)      /* three in the lanes of University Drive */).map(t => Object.assign([...t], { own: true })); for (const t of d.wood) t.later = later(t); world.trees.push(...d.wood);      // later: solid as soon as they are drawn, not from the start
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
  const wood = d.wood.map(t => [t[0], t[1], t[3]]), houses = (d.houses || []).map(h => h.pts), walks = walksBeside(), jobs = d.parts.map((p, id) => ({ id, p: { x0: p.x0, z0: p.z0, nx: p.nx, nz: p.nz }, dots: p.x0 < WEST && !p.way ? touch ? 1280 : 2048 : touch ? 1024 : 1408, east: p.x0 >= WEST }));
  const here = j => landOf(j.p, d.parts[j.id].image, j.dots, j.east ? walks : null, paintGround, wood, houses), out = jobs.map(() => null); let team = [];      // the helpers were begun with the game (TEAM): a browser only starts one when the game pauses, and from here to joinMidcity it does not
  try { const all = { walks, wood, houses, paint: record(paintGround) }; if (import.meta.env.DEV) d.sent = JSON.stringify([all.paint, walks]); team = TEAM; TEAM = []; for (const w of team) w.postMessage({ all }); } catch (e) { console.warn('The grounds of MidCity are painted in the game itself', e); [...team, ...TEAM].forEach(w => w.terminate()); team = TEAM = []; }
  // each helper gets all of its grounds at once, the large ones first: until joinMidcity the game has no moment to hand out the next one. The dots of the scan go over themselves, for a helper cannot read a picture of the game while the game is busy.
  return new Promise(done => { let left = team.length; if (!left) return done(); const end = w => { w.terminate(); if (!--left) done(); }, order = [...jobs].sort((a, b) => b.dots - a.dots);
    team.forEach((w, k) => { let n = 0; w.onmessage = ({ data }) => { if (!data.failed) out[data.id] = data; if (!--n) end(w); }; w.onerror = () => end(w); for (let i = k; i < order.length; i += team.length) { const j = order[i], P = d.parts[j.id], scan = scanOf(P); P.scan = null; n++; w.postMessage({ ...j, scan }, [scan.data.buffer]); } if (!n) end(w); }); }).then(() => { if (import.meta.env.DEV) globalThis.landHelped = out.filter(Boolean).length; /* for tests: how many grounds the helpers painted */ return jobs.map(j => out[j.id] || here(j)); });
}

// o: the pictures of this ground. Those from a helper are finished pictures and not canvases: the one from above is copied to a canvas, as the map and the graphics chip expect it.
function ground(world, p, o) {
  let air = o.air; if (!air.getContext) { const [c, a] = sheet(air.width, air.height); a.drawImage(air, 0, 0); air.close(); air = c; } p.image = p.scan = null; const rim = rimOf(p); EDGES.push(...o.tar.map(l => ({ l, rim })));
  const t = letgo(new THREE.CanvasTexture(air)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; const T = new Terrain({ ...world, grid: { x0: p.x0, z0: p.z0, nx: p.nx, nz: p.nz, cell: 2 }, dots: o.land.width, roads: [], parking: [], cleared: [], tarmac: [], islands: [], lawn: [], paved: [], litter: [], look: s => { worn(s); s.fragmentShader = s.fragmentShader.replace('float ww=smoothstep(745.,790.,w.x);', 'float ww=1.;').replace('(1.-smoothstep(745.,790.,vW.x))', '0.').replace('lf*.8', 'lf*.12'); } }, p.h, t, o.land); T.mesh.material.customProgramCacheKey = () => 'worn midcity'; T.air = air; T.west = T.midcity = true; T.way = p.way; T.mesh.geometry.computeBoundingSphere(); /* so that src/render/warm.js knows how far it is */      // west: westmap.js grows its grass
  o.land.close ? o.land.close() : drop(o.land); return T;
}

export async function joinMidcity(terrain, world, d) {
  if (import.meta.env.DEV && d.sent && d.sent !== JSON.stringify([record(paintGround), walksBeside()])) console.error('The ground of MidCity was painted before all of its streets and lots were known: see paintAhead in midcity.js');
  const L = await d.land; d.land = d.sent = null; terrain.join([...(terrain.more || []), ...d.parts.map((p, i) => ground(world, p, L[i]))]); joinDecks(terrain);
}

// The ground, the places on the map and the parked cars are there from the start. Everything else is many regions (src/core/areas.js), each built when one comes near: streets, houses and trees in
// midcitysquares.js, the shops and blocks in midcityrooms.js. They are told to the regions when somebody comes near for the first time, on foot, by car or on the map.
export class Midcity {
  constructor({ terrain, world, data: d, U, touch, grass, physics, scene, say }) {
    Object.assign(this, { terrain, world, d, U, touch, physics, scene, say, state: 0, then: null, goal: null, walls: 0, list: [], wait_: [] }); this.near = touch ? 500 : 800; const g = this.g = new THREE.Group(); g.name = 'MidCity'; scene.add(g);
    for (const [name, x, z] of [['MidCity District', -2050, -1640], ['Topgolf', -2280, -1637], ['The Orion', -2235, -1205]]) world.buildings.push({ name, pts: [[x, z], [x + .1, z], [x, z + .1], [x, z]] });      // only for the names on the map
    this.houses = outlines(d.floors, (x, z) => terrain.heightAt(x, z));      /* quick, and golf.js asks for the deck of Topgolf */ Object.assign(DOORS, { "Trader Joe's": JOES_DOOR, 'Tous Les Jours': BAKERY_DOOR, Starbucks: STARBUCKS_DOOR, 'Dragon Alley': DRAGON_DOOR, 'Tesla Supercharger': [-2037.5, -1751, -2043, -1748], 'The Indie': INDIE_DOOR, 'Jeff & Blues': JEFF_DOOR });
    MIDCITY_PLACES.push(...Object.entries(DOORS).map(([n, p]) => [n, ...p]), ...roadsidePlaces()); keepRows(terrain);
    const grounds = this.grounds = terrain.more.filter(T => T.midcity), R = touch ? 420 : 1100; let last = null; this.land = P => { if (last && Math.hypot(P.x - last.x, P.z - last.z) < 5) return; last = { x: P.x, z: P.z }; for (const T of grounds) { const [x, z] = middle(T.g), r = T.way ? Math.min(R, T.way + 150) : R; T.mesh.visible = Math.abs(P.x - x) < T.w / 2 + r && Math.abs(P.z - z) < T.d / 2 + r; } };
    const before = grass.userData.update; grass.userData.update = v => { before(v); this.land(v); this.show?.(v); }; this.land({ x: 0, z: 0 });
  }
  get ready() { return this.state === 2; }
  covers(x, z, r = this.near) { return this.grounds.some(({ g, w, d, way }) => Math.hypot(Math.max(0, g.x0 - x, x - g.x0 - w), Math.max(0, g.z0 - z, z - g.z0 - d)) < (way ? Math.min(r, way) : r)); }
  // As in rocket-center/grounds.js: is this a place that is not there yet? Then `f` is called as soon as it is.
  wait(x, z, f) { this.then = this.goal = null; if (this.state >= 2 || !this.covers(x, z, 150)) return false; this.then = f; this.goal = { x, z, to: [x, z] }; this.say?.('Opening MidCity …'); this.start(); return true; }
  update(p) { if (this.state === 0 && this.covers(p.x, p.z)) this.start(); }
  start() { if (this.state === 0) this.done = this.make().catch(e => { console.error('MidCity could not be built', e); this.state = 3; const f = this.then; this.then = this.goal = null; f?.(); }); return this.done; }
  async make() {
    this.state = 1; const { terrain, touch, d, U, grounds } = this, on = { add: g => { this.g.add(g); this.list.push(g); if (this.crowd) g.userData.people?.(this.crowd); this.opened?.(g); }, take: g => { this.list = this.list.filter(q => q !== g); } };
    this.enter(pieces({ terrain, data: d, houses: this.houses, trees: d.wood.filter(later), U, touch, grounds, on })); this.show = P => this.look(P);
    let M; for (let n = 0; !M; n++) try { M = await import('./midcityrooms.js'); } catch (e) { if (n > 4) throw e; await new Promise(f => setTimeout(f, 1000 * 2 ** n)); } /* the insides of the shops are two thirds of a megabyte of code that only this needs: fetched now, not with the game, and asked for again if the connection drops for a moment */
    this.frame = M.nextFrame; this.enter(M.places({ F: d.floors, terrain, touch, doors: DOORS, on })); this.state = 2; const f = this.then; this.then = this.goal = null; f?.();
  }
  // As in rocket-center/grounds.js, where programs are made one after the other (src/render/onebyone.js): for three seconds at most those of what one will see on arriving, the largest things first; the others follow while one walks (src/render/warm.js). Called when all that stands near `at` is built.
  async programs(at) {
    const L = this.lane, shown = new Set(), end = performance.now() + 3000; this.land(at); this.show(at); this.g.traverseVisible(o => shown.add(o));
    const step = L.work(L.from([this.g], at, shown), null, () => performance.now() > end); while (!step()) await new Promise(requestAnimationFrame);
  }
  meet(crowd) { this.crowd = crowd; for (const g of this.list) g.userData.people?.(crowd); }
  // The regions themselves may be there later than the first of these.
  set areas(a) { this.areas_ = a; this.enter([]); }
  enter(l) { this.wait_.push(...l); if (this.areas_) for (const p of this.wait_.splice(0)) this.areas_.add(Object.assign(p, { solid: () => { this.walls++; } })); }      // ways looked for before their walls were there are looked for again (Both.state)
  // in every picture
  look(P) {
    const R = this.touch ? 420 : 1100, out = this.g; out.visible = P.x < EDGE + R && P.z < -1130 + R || this.covers(P.x, P.z, R) /* Wynn Drive reaches far south of the rest (wynnway.js) */; if (!out.visible) return; const e = OPEN.eye, h = innerHeight; tick(performance.now() / 1000); LAMPS.dark.value = dusk(e); LAMPS.look(P); NEON.look(P); this.frame?.(); for (const g of this.list) g.userData.show?.(P, e, h);
  }
}

// The Rocket Center and MidCity, both made on approach, as one for whoever travels: places on the map, the guide, the start. Regions that are not in memory are asked for by the first (rocket-center/grounds.js).
export class Both {
  constructor(center, midcity) { this.center = center; this.midcity = midcity; center.prepare = p => midcity.covers(p.x, p.z, 150) ? midcity.programs(p) : null; }
  get goal() { return this.midcity.goal || this.center.goal; }
  get what() { return this.midcity.goal ? 'MidCity' : this.center.what; }
  get ready() { return this.center.ready; }
  get state() { return this.center.state * 4 + this.midcity.state + this.midcity.walls * 16; }
  get parkRides() { return this.center.parkRides; }
  get courtGate() { return this.center.courtGate; }
  set regions(r) { this.center.regions = r; }
  covers(...a) { return this.center.covers(...a); }
  wait(x, z, f, to) { const { center, midcity } = this; if (!midcity.wait(x, z, f)) return center.wait(x, z, f, to); center.then = center.goal = null; center.late = false; return true; }
  update(p, h) { this.center.update(p, h); this.midcity.update(p, h); }
  async open(x, z) { if (this.center.covers(x, z)) { this.center.fast = true; await this.center.start(); } if (this.midcity.covers(x, z, 150)) await this.midcity.start(); }
}
