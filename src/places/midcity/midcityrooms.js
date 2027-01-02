// What stands in MidCity, each a region of its own (src/core/areas.js): built when one comes near, the nearest first. The insides of the shops are made with roomkit.js, one file each.
import * as THREE from 'three';
import { nextFrame } from '../../world/roomkit.js';
import { buildKamado } from './roomkamado.js';
import { buildREI } from './roomrei.js';
import { buildBlueOak } from './roomblueoak.js';
import { buildCmm } from './roomcmm.js';
import { buildKungfu } from './roomkungfu.js';
import { buildBao } from './roombao.js';
import { buildSalt } from './roomsalt.js';
import { buildDave } from './roomdave.js';
import { buildHigh } from './roomhigh.js';
import { buildTupelo } from './roomtupelo.js';
import { buildFranklin } from './roomfranklin.js';
import { buildBarre } from './roombarre.js';
import { buildMaison } from './roommaison.js';
import { buildPerseus } from './roomperseus.js';
import { buildSqueeze } from './roomsqueeze.js';
import { buildGfiber } from './roomgfiber.js';
import { buildIndie, hotel } from './roomindie.js';
import { buildJeff, outside } from './roomjeff.js';
import { buildStarbucks } from './starbucks.js';
import { buildDragon } from './dragonalley.js';
import { buildBakery } from './touslesjours.js';
import { buildJoes } from './traderjoes.js';
import { buildTesla } from './tesla.js';
import { PARTS } from './midcityparts.js';
import { Kit } from './midcitykit.js';
import { slim } from '../../render/slim.js';

const ROOMS = [buildKamado, buildREI, buildBlueOak, buildCmm, buildKungfu, buildBao, buildSalt, buildDave, buildHigh, buildTupelo, buildFranklin, buildBarre, buildMaison, buildPerseus, buildSqueeze, buildGfiber, buildIndie, buildJeff];
// houses with their outside: name, build, middle, from how far one sees them, how large
const HOUSES = [['Starbucks', buildStarbucks, A => A['Starbucks'], 420, 15], ['Dragon Alley', buildDragon, A => A['Dragon Alley'], 420, 20], ['Tous Les Jours', buildBakery, A => A['Tous Les Jours'], 400, 15], ["Trader Joe's", buildJoes, A => A["Trader Joe's"], 480, 30], ['Chargers', buildTesla, A => A['Tesla Supercharger'], 320, 20], ['Hotel Indigo', hotel, A => A['The Indie'], 620, 40], ['Jeff & Blues, outside', outside, A => A['Jeff & Blues'], 380, 15]];
// What a file builds, step by step where it gives steps
const made = function* (r) { if (!r?.next) return r; let q = r.next(); while (!q.done) { yield; q = r.next(); } return q.value; };
// F: the heights of the floors; doors: name => [x, z, ...]; on: who shows them. Gives what areas.add() asks for.
export function places({ F, terrain, touch, doors, on }) {
  const build = (f, more = () => {}) => function* () {      // a kit of its own, so that nothing here waits for the streets or for another shop
    const K = new Kit(touch), g = yield* made(more === true ? f(K, terrain) : f(K, F, terrain)); yield; const B = yield* K.build(); const some = o => o.geometry?.attributes.position?.count > 0, rest = new THREE.Group(); rest.name = (g.name || 'part') + ', plain'; for (const o of B.g.children.flatMap(o => o.isGroup ? [...o.children] : [o]).filter(some)) rest.add(o);
    g.userData.solid = B.solid.filter(some); if (rest.children.length) g.add(rest); return g; };
  const list = [], add = (name, spot, far, near, make, after) => list.push({ name: 'MidCity: ' + name, title: name, spots: [spot], in: p => Math.hypot(Math.max(0, Math.abs(p.x - spot[0]) - (spot[3] || 0)), Math.max(0, Math.abs(p.z - spot[1]) - (spot[4] || 0))) < near, at: { load: [70, 50], unload: [Infinity] }, busy: () => true /* its pictures are partly those of others: what is hidden sleeps instead (src/render/asleep.js) */, slim: true, on,
    make: function* () { const g = yield* make(); g.name ||= name; after?.(g); return [[g, spot[0], spot[1], far, false]]; } });
  for (const f of ROOMS) { let q = null; try { made(f({ ask: s => { q = s; throw s; } }, F, terrain)).next(); } catch (e) { if (e !== q || !q) throw e; }
    const { a, b, D, see } = q, W = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / W, (b[1] - a[1]) / W], P = [a, b, ...[a, b].map(p => [p[0] + u[1] * D, p[1] - u[0] * D])], x = P.map(p => p[0]), z = P.map(p => p[1]), mid = l => (Math.min(...l) + Math.max(...l)) / 2, half = l => (Math.max(...l) - Math.min(...l)) / 2;
    add('inside ' + q.name, [mid(x), mid(z), see, half(x), half(z)], see, 25, build(f), g => { g.userData.see = see; }); list.at(-1).title = q.name; }
  for (const [name, f, at, far, r] of HOUSES) { const [x, z] = at(doors); add(name, [x, z, far, r, r], far, 90, build(f, true)); }
  PARTS.forEach((p, i) => { let far = 1150; add('block ' + (i + 1), [...p.MIDDLE, p.SIGHT], far = p.SIGHT, 200, build(p.build, true), g => { const { show } = g.userData; g.userData.show = (P, e, high) => { g.visible = Math.hypot(P.x - p.MIDDLE[0], P.z - p.MIDDLE[1]) < far; if (g.visible) show?.(P, e, high); }; }); list.at(-1).title = 'MidCity'; });
  return list;
}
export { nextFrame };
