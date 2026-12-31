import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { cells, strips } from './cells.js';
import { level } from './sight.js';
import { sets } from './plainer.js';
import { still } from './still.js';
import { drop } from './regions.js';
import { solidStanding } from './standing.js';

// A piece of the map as a region (src/regions.js): built after the start, some milliseconds in each picture, and given back when nobody is near. A new part of the map only has to call
//   areas.add({ name, title, spots, make, on })
// title: what the screen calls it while somebody waits to arrive there
// spots: [[x, z, far], ...] from which it is seen: within `far` metres of any of them. What is less than the haze away has to be in this list.
// make: function* () => [[group, x, z, far, wall = true], ...]; it goes on after each `yield` when there is time. Everything in these groups is made anew each time and shared with nobody; shapes that others use as well, such as the model of a tree, are told to `lasting` and stay.
// on: { add(group, x, z, far), take(group) }: who shows the groups, and hides each when it is further off than its `far`
// if needed: in: p => true    is one in the middle of it? Whoever jumps there waits until it stands (else: within 300 m of a spot)
//   solid: () => {}           what else becomes solid, the first time
//   busy: () => true          it must not go now
//   at: { load, unload }      distances of its own
// The ground, the roads and the way-finding are not part of it: they are always there. What is solid stays once it has been made: it takes little room, and nobody falls through anything while a region is built again.
const shared = new WeakSet(); export const lasting = (...shapes) => { for (const g of shapes) shared.add(g); };
export class Areas {
  // regions; physics; touch; warm, afar: see there; woods: the far woods (cells.js), or null
  constructor(o) { Object.assign(this, o, { list: [] }); }
  add(d) {
    const { regions, physics, touch } = this, gap = p => Math.max(0, Math.min(...d.spots.map(([x, z, far]) => Math.hypot(p.x - x, p.z - z) - far))), here = d.in || (p => d.spots.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 300)); let groups = [], hard = 0, mb = 0;      // hard: how many of its pieces are solid already
    const load = async job => {
      const work = d.make(); let r = work.next(); while (!r.done) { await job.rest(); r = work.next(); } await job.rest(); const made = r.value;
      for (const [g] of made) {      // what everything goes through that is built before the start (main.js)
        if (!touch) { const l = []; g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && /^(bay lines|Lane paint|street lines)/.test(o.name)) l.push(o); }); strips(300, ...l); }
        cells(touch ? 60000 : 24000, g); level(g); sets(g); g.updateMatrixWorld(true); await job.rest();
      }
      if (hard < Infinity) { const l = []; for (const [g, , , , wall = true] of made) if (wall) g.traverse(o => { if (o.isMesh) l.push(o); }); while (hard < l.length) { physics.firm(l[hard++]); await job.rest(); } d.solid?.(); hard = Infinity; }
      physics.standing += solidStanding(physics, RAPIER, []); mb = weight(made);
      for (const e of made) await job.draw(() => { groups.push(e[0]); d.on.add(...e); still(e[0]); this.woods?.add(e[0]); });      // one a picture, so that the chip does not get everything at once
      this.afar.age = 1e9; this.warm?.scan();
    };
    const unload = () => { const G = groups; groups = []; for (const g of G) { this.woods?.forget(g); this.warm?.forget(g); this.afar.forget(g); d.on.take(g); g.traverse(o => { if (shared.has(o.geometry)) o.geometry = new THREE.BufferGeometry(); }); drop(g); } };
    const region = regions.add({ name: d.name, title: d.title, area: true, gap, in: here, at: d.at, busy: d.busy, size: () => mb, load, unload }); this.list.push(region); return region;
  }
}
// MB on the chip
function weight(made) { const seen = new Set(); let n = 0; for (const [g] of made) g.traverse(o => { const q = o.geometry; if (q) for (const a of [...Object.values(q.attributes), q.index, o.instanceMatrix, o.instanceColor]) { const A = a?.data || a; if (A?.array && !seen.has(A)) { seen.add(A); n += A.array.byteLength; } } }); return n / 1e6; }
