import * as THREE from 'three';
import { RULES } from '../../core/regionrules.js';
import { drop } from '../../core/regions.js';
import { cells } from '../../render/cells.js';
import { level } from '../../render/sight.js';
import { sets } from '../../render/plainer.js';
import { still } from '../../render/still.js';
import { solidStanding } from '../../world/standing.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { buildRocketCenter } from './rocketcenter.js';
import { CourtGate } from './courtyard.js';
import { ParkRides } from './rides.js';
import { rests } from './detail.js';
import { lathe, boxGeo, flatGeo, merge, paintMat, WHITE, BLACK } from './rocketshape.js';

// The grounds of the Rocket Center are made when somebody comes near, by foot, by car or on the map, a few milliseconds in each picture. Most visitors never leave the campus.
// Until then, and for them, a few plain shapes stand there: from further off than this the haze leaves little more than an outline.
const AT = [-1000, 1370], SEEN = [304569947, 477340414, 389380989], ALSO = [[-1091, 1342], [-807, 1378]];      // the middle; what is seen of it from afar: buildings of the map, the rocket and the shuttle
const half = (s, n) => Math.floor(s / n * 8) % 2 ? BLACK : WHITE, some = (s, n) => (s / n * 360 + 27.6) % 180 < 45 ? WHITE : BLACK;      // the same bands and quarters as src/places/rocket-center/moonrocket.js
const ROCKET = [[0, 4.9], [12.8, 5.03, half], [33, 5.03, WHITE], [40.2, 5.07, half], [42.2, 5.07, BLACK], [61.4, 5.05, WHITE], [64.1, 4.26, some], [67.3, 3.33, BLACK], [77.9, 3.32, WHITE], [80.2, 3.32, BLACK], [83.1, 2.85, WHITE], [88.8, 1.96, WHITE], [93, 1.97, 0xb9bdc0], [96.1, .56, WHITE], [106, .33, WHITE], [107, .05, WHITE]];
// The haze takes the buildings, but never quite the rocket.
function paint() { const m = paintMat(); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTall;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTall=step(distance(position.xz,vec2(-1091.,1342.)),8.);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTall;').replace('#include <fog_fragment>', '#ifdef USE_FOG\ngl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,mix(smoothstep(fogNear,fogFar,vFogDepth),.62*smoothstep(fogNear,2600.,vFogDepth),step(.5,vTall)));\n#endif'); }; m.customProgramCacheKey = () => 'afar'; return m; }
export function farShape(terrain, o) {
  const G = [], y = (x, z) => terrain.heightAt(x, z), put = (g, x, h, z) => { g.translate(x, h, z); G.push(g); }, walls = (id, top, c, roof) => { const b = o.buildings.find(q => q.id === id); if (!b) return; const P = b.pts, T = []; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, d] = [P[j], P[i]]; T.push([a[0], b.base - 1, a[1]], [d[0], b.base - 1, d[1]], [d[0], top, d[1]], [a[0], b.base - 1, a[1]], [d[0], top, d[1]], [a[0], top, a[1]]); } G.push(flatGeo(T, c)); const v = P.map(p => new THREE.Vector2(...p)); G.push(flatGeo(THREE.ShapeUtils.triangulateShape(v, []).flatMap(([a, d, e]) => [[P[a][0], top, P[a][1]], [P[e][0], top, P[e][1]], [P[d][0], top, P[d][1]]]), roof)); };
  put(lathe(ROCKET, 24), -1091, 14.46, 1342); put(lathe([[0, 3.4], [9.4, 3.4, 0x9a968c]], 8), -1091, 5.1, 1342); walls(304569947, 28, 0xaeb3b8, 0xb9bdc0); walls(477340414, 18, 0xb0a088, 0x8f8a80); walls(389380989, 16, 0xe3e5e7, 0xb9b3a0);
  { const g = lathe([[0, .3], [6, 4.2, 0xb5703a], [40, 4.2, 0xb5703a], [47, .3, 0xb5703a]], 12); g.rotateX(Math.PI / 2); put(g, -807, y(-807, 1378) + 14, 1356); G.push(boxGeo(5, 6, 34, -807, y(-807, 1378) + 21, 1379, WHITE), boxGeo(24, .8, 14, -807, y(-807, 1378) + 18.6, 1390, BLACK)); }
  const m = new THREE.Mesh(merge(G), paint()); m.name = 'Rocket Center from afar'; return m;
}

export class Grounds {
  // town: what buildWest gave, with `west` (its data) and `add` (one more group); physics; say(text): a line on the screen
  constructor({ terrain, town, physics, scene, touch, warm, afar, say, lane }) {
    Object.assign(this, { terrain, town, physics, scene, touch, warm, afar, say, lane, state: 0, then: null, fast: false, parts: [] }); this.far = farShape(terrain, town.userData.west); town.add(this.far); this.far.updateMatrixWorld(true);
    // where it is: the outlines of what is seen from afar. It is built by the same rule as every part of the map that has a simple shape (src/core/regionrules.js), so many metres from its edge.
    this.spots = [...SEEN.map(id => town.userData.west.buildings.find(q => q.id === id)).filter(Boolean).map(b => { const X = b.pts.map(p => p[0]), Z = b.pts.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z); return [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2]; }), ...ALSO.map(p => [...p, 0, 0])];
  }
  get ready() { return this.state === 2; }
  gap(x, z) { return Math.min(...this.spots.map(([a, b, w, d]) => Math.hypot(Math.max(0, Math.abs(x - a) - w), Math.max(0, Math.abs(z - b) - d)))); }
  covers(x, z) { return this.gap(x, z) < RULES.simple.load[+!!this.touch]; }
  // Is this a place that is not there yet? Then `f` is called as soon as it is. Only the last one who asks is remembered.
  // `goal`: where they will arrive, so that the rooms there are fetched meanwhile.
  // The same for any region that is not in memory (src/core/regions.js): whoever jumps right into it does so once it stands, or when patience ends.
  wait(x, z, f, to) { if (this.passed) return false; this.then = this.goal = null; const mine = this.covers(x, z), make = mine && this.state < 2, p = { x, z }; this.late = !make && !!this.regions && !this.regions.ready(p); if (!make && !this.late) return false; to ||= mine ? AT : [x, z]; this.what = !mine && this.regions.title(p) || 'the Rocket Center'; this.limit = performance.now() + RULES.patience * 1000; this.then = f; this.goal = { x, z, to }; /* without a height, which nobody knows here: one of 0 would lie below every floor, and no room would think it was meant */ this.fast ||= make; this.say?.(`Opening ${this.what} …`); if (make) this.start(); return true; }
  update(p, h) { if (this.late && !this.preparing && (this.regions.ready(this.goal) || performance.now() > this.limit)) this.ready_(); if (this.state === 0) { if (this.covers(p.x, p.z)) this.start(); } else if (this.state === 2) { for (const q of this.parts) q.step(h.step, h.player, h.driving); } }
  // All is built. Where programs are made one by one, those of what one will see come first, then one is there.
  ready_() { const g = this.goal, w = this.lane?.on && this.prepare?.(g); if (!w) return this.arrive(); this.preparing = true; w.catch(e => console.warn('The programs could not be made', e)).then(() => { this.preparing = false; if (this.late && this.goal === g) this.arrive(); }); }
  arrive() { const f = this.then; this.then = this.goal = null; this.late = false; if (f) queueMicrotask(() => { this.passed = true; try { f(); } finally { this.passed = false; } }); }
  start() { if (this.state === 0) this.done = this.make().catch(e => { console.error('The Rocket Center could not be built', e); this.state = 3; const f = this.then; this.then = this.goal = null; f?.(); }); return this.done; }
  async make() {
    this.state = 1; const { terrain, town, physics, touch } = this, W = town.userData, next = () => new Promise(requestAnimationFrame), rest = rests(4), hurry = rests(14), breathe = () => (this.fast ? hurry : rest)();
    const work = buildRocketCenter(terrain, W.west, touch); const T = this.took = [], time = f => { const t = performance.now(), r = f(); T.push(+(performance.now() - t).toFixed(1)); return r; }; let r = time(() => work.next()); while (!r.done) { await (this.fast ? hurry() : next()); r = time(() => work.next()); }
    const groups = r.value, solid = []; await next();
    for (const [g, , , , wall = true] of groups) {      // what every group goes through at the start of the game as well (main.js)
      time(() => { if (!touch) cells(24000, g); level(g); sets(g); g.updateMatrixWorld(true); }); if (wall) g.traverse(o => { if (o.isMesh) solid.push(o); }); await breathe();
    }
    for (const o of solid) { time(() => physics.firm(o)); await breathe(); } physics.standing += solidStanding(physics, RAPIER, []); await breathe();
    // Seen one group after the other, so that the chip never gets all their shapes in one picture; the plain ones stand until the last is there.
    let points = 0; for (const e of groups) { W.add(...e); still(e[0]); if (this.fast) { e[0].traverse(o => { if (o.isMesh) points += 1000 + o.geometry.attributes.position.count; }); if (points < 60000) continue; points = 0; } await next(); }      // whoever waits to arrive gets several small ones a picture
    this.parts = [new CourtGate(this.scene, physics.world), new ParkRides(this.scene)]; [this.courtGate, this.parkRides] = this.parts; this.warm?.forget(this.far); this.afar.forget(this.far); drop(this.far); /* a plain dispose() would read it back from the chip first (src/render/spare.js) */ this.afar.age = 1e9; await next(); this.warm?.scan();
    if (this.lane?.on && this.goal) await this.programs(next);
    this.state = 2; if (this.goal && this.regions && !this.regions.ready(this.goal)) { this.late = true; this.limit = performance.now() + RULES.patience * 1000; return; }      // the town round it, or a room
    const f = this.then; this.then = this.goal = null; f?.();
  }
  // Where programs are made one after the other (src/render/onebyone.js): for some seconds those of what one will see on arriving, the largest things first. The others wear their plain dress until it is their turn.
  async programs(next) {
    const L = this.lane, at = this.goal, shown = new Set(), end = performance.now() + 8000; this.town.userData.see(at); this.scene.traverseVisible(o => shown.add(o));      // `see`: what is shown from there; from here again in the next picture
    const step = L.work(L.from([this.scene], at, shown), null, () => performance.now() > end); while (!step()) await next();
  }
}
