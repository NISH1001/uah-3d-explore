import { measured } from './measured.js';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { cells, strips } from '../render/cells.js';
import { level } from '../render/sight.js';
import { sets } from '../render/plainer.js';
import { still } from '../render/still.js';
import { slimmer } from '../render/slim.js';
import { drop } from './regions.js';
import { solidStanding } from '../world/standing.js';

// A piece of the map as a region (src/core/regions.js): built after the start, some milliseconds in each picture, and given back when nobody is near. A new part of the map only has to call
//   areas.add({ name, title, spots, make, on })
// title: what the screen calls it while somebody waits to arrive there
// spots: [[x, z, far, w = 0, d = 0], ...] from which it is seen: within `far` metres of any of them; one may be a rectangle, reaching w to the sides and d up and down from its middle. What is less than the haze away has to be in this list.
// make: function* () => [[group, x, z, far, wall = true], ...]; it goes on after each `yield` when there is time. Everything in these groups is made anew each time and shared with nobody; shapes that others use as well, such as the model of a tree, are told to `lasting` and stay.
// on: { add(group, x, z, far), take(group) }: who shows the groups, and hides each when it is further off than its `far`
// if needed: in: p => true    is one in the middle of it? Whoever jumps there waits until it stands (else: within 300 m of a spot)
//   solid: () => {}           what else becomes solid, the first time
//   busy: () => true          it must not go now
//   at: { load, unload }      distances of its own
//   slim: true                its shapes may be written with smaller numbers (src/render/slim.js); a group may have userData.solid, meshes that stop people and are not drawn
// The ground, the roads and the way-finding are not part of it: they are always there. What is solid stays once it has been made: it takes little room, and nobody falls through anything while a region is built again.
// Materials with pictures that others use as well are told to it in the same way.
const shared = new WeakSet(), bare = new THREE.MeshBasicMaterial(); export const lasting = (...things) => { for (const g of things) shared.add(g); };
// Work that several areas wait for: done once, bit by bit, by whoever comes first. If that one is let go in the middle, the next goes on from there.
export const together = f => { let w = null, r = null; return function* (...a) { w ||= f(...a); while (!r?.done) { try { r = w.next(); } catch (e) { w = null; throw e; } if (!r.done) yield; } return r.value; }; };
export class Areas {
  // regions; physics; touch; warm, afar: see there; woods: the far woods (cells.js), or null
  constructor(o) { Object.assign(this, o, { list: [] }); }
  add(d) {
    const { regions, physics, touch } = this, from = (p, [x, z, , w = 0, h = 0]) => Math.hypot(Math.max(0, Math.abs(p.x - x) - w), Math.max(0, Math.abs(p.z - z) - h)), gap = p => Math.max(0, Math.min(...d.spots.map(s => from(p, s) - s[2]))), here = d.in || (p => d.spots.some(s => from(p, s) < (s[3] ? 1 : 300))); let groups = [], hard = 0, mb = 0;      // hard: how many of its pieces are solid already
    const load = async job => {
      const work = d.make(); let r = work.next(); while (!r.done) { await job.rest(); r = work.next(); } await job.rest(); const made = r.value;
      for (const [g] of made) {      // what everything goes through that is built before the start (main.js)
        if (!touch) { const l = []; g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && /^(bay lines|Lane paint|street lines)/.test(o.name)) l.push(o); }); strips(300, ...l); }
        cells(touch ? 60000 : 24000, g); await job.rest(); for (const o of g.isMesh ? [g] : [...g.children]) { level(o); sets(o); await job.rest(); } g.updateMatrixWorld(true); await job.rest(); if (d.slim) for (const _ of slimmer(() => false, g)) await job.rest(); await job.rest(); for (const _ of measured(g)) await job.rest();
      }
      if (hard < Infinity) { const l = []; for (const [g, , , , wall = true] of made) if (wall) g.traverse(o => { if (o.isMesh) l.push(o); }); for (const [g] of made) for (const o of g.userData.solid || []) { o.updateMatrixWorld(true); l.push(o); } while (hard < l.length) { physics.firm(l[hard++]); await job.rest(); } d.solid?.(); hard = Infinity; }
      physics.standing += solidStanding(physics, RAPIER, []); mb = weight(made);
      for (const e of made) await job.draw(() => { groups.push(e[0]); d.on.add(...e); still(e[0]); this.woods?.add(e[0]); });      // one a picture, so that the chip does not get everything at once
      this.afar.age = 1e9; if (this.warm) for (const _ of this.warm.look()) await job.rest();
    };
    const unload = () => { const G = groups; groups = []; for (const g of G) { this.woods?.forget(g); this.warm?.forget(g); this.afar.forget(g); d.on.take(g); g.traverse(o => { if (shared.has(o.geometry)) o.geometry = new THREE.BufferGeometry(); if (shared.has(o.material)) o.material = bare; }); drop(g); } };
    const region = regions.add({ name: d.name, title: d.title, area: true, gap, in: here, middle: p => Math.min(...d.spots.map(s => from(p, s))), at: d.at, busy: d.busy, size: () => mb, load, unload }); this.list.push(region); return region;
  }
}
// MB on the chip
function weight(made) { const seen = new Set(); let n = 0; for (const [g] of made) g.traverse(o => { const q = o.geometry; if (q) for (const a of [...Object.values(q.attributes), q.index, o.instanceMatrix, o.instanceColor]) { const A = a?.data || a; if (A?.array && !seen.has(A)) { seen.add(A); n += A.array.byteLength; } } }); return n / 1e6; }
