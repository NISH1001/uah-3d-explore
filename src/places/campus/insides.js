import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { measured } from '../../core/measured.js';
import { ROOMS } from './ctc.js';

// The insides of the Fitness Center and of the café: furnished right after the start, some milliseconds in each picture, and then kept. Both lie far from where one starts, and through the glass
// one sees them only from close by (src/places/campus/fitroom.js, src/places/campus/cafe.js). Until then their groups are empty, and whoever jumps to them, or was there last time, waits until they stand (src/core/regions.js).
//   room: { make: function* () => ({ solid: [meshes that stop people, never drawn], parts: [groups], put: () => {} }), clear: () => {} }; put shows it all at once, clear takes it out again
//   gap: p => metres from the building; near: from this close it may be seen
//   done: () => {}: is told when it stands
function inside({ name, title, room, gap, near, physics, warm, done }) {
  let hard = 0;      // how much of it is solid already: that stays, whatever happens
  return { name, title, area: true, gap, in: p => gap(p) < near, at: { load: [Infinity], unload: [Infinity] }, size: () => 0 /* part of `fixed` in src/core/regionrules.js, as it always was */,
    load: async job => {
      const work = room.make(); let r = work.next(); while (!r.done) { await job.rest(); r = work.next(); } await job.rest(); const { solid, parts, put } = r.value; for (const g of parts) for (const _ of measured(g)) await job.rest();
      while (hard < solid.length) { physics.firm(solid[hard++]); await job.rest(); }
      await job.draw(() => { put(); done?.(); warm?.scan(); });
    }, unload: () => room.clear() };
}
const from = ([x0, x1, z0, z1]) => p => Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1));
export function insides({ fit, cafe, physics, warm, guide, touch }) {
  // the guide remembers where there is room to stand, and may be leading somebody there already
  const known = at => { guide.cells = null; if (guide.to && !guide.to.indoor && at(guide.to)) { const path = guide.plan(); if (path) { guide.path = path; guide.fresh(); } } }, gym = from(GYM), dining = from(CAFE);
  return [fit.inner.make && inside({ name: 'inside the gym', title: 'the Fitness Center', room: fit.inner, gap: gym, near: touch ? 90 : 140, physics, warm, done: () => { fit.furnished(); known(p => gym(p) === 0); } }),
    cafe.inner.make && inside({ name: 'inside the café', title: 'the Charger Café', room: cafe.inner, gap: dining, near: touch ? 50 : 65, physics, warm, done: () => known(p => dining(p) === 0) })].filter(Boolean);
}
const GYM = [637, 739, -407, -300], CAFE = [0, 1].flatMap(k => { const l = ROOMS[0].map(p => p[k]); return [Math.min(...l), Math.max(...l)]; });

// What stops people, out of a kit: in portions, because the engine takes each in one go.
const plain = new THREE.MeshBasicMaterial();
export function* solids(kit, most = 3000) {
  const out = []; for (const list of kit.parts.values()) { let l = [], n = 0; const end = () => { if (l.length) { const g = mergeGeometries(l); out.push(new THREE.Mesh(g, plain)); } l = []; n = 0; };
    for (const g of list) { for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); l.push(g); if ((n += g.attributes.position.count) >= most) { end(); yield; } } end(); yield; }
  return out;
}
// Fills the lasting groups with what was made for them, and empties them again.
export const fill = (pairs) => { for (const [to, from] of pairs) for (const o of [...from.children]) { o.traverse(q => { q.indoor_ = true; /* src/places/campus/outlook.js */ q.furnished = true; }); to.add(o); } };
export const empty = groups => { for (const g of groups) for (const o of [...g.children]) if (o.furnished) { o.removeFromParent(); o.traverse(q => { q.geometry?.dispose(); if (q.isInstancedMesh) q.dispose(); }); } };
