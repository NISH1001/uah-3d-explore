import * as THREE from 'three';
import { UNITS, needs, states } from './museumstate.js';
import { solids } from './museumsolid.js';

// Inside the main building, for src/places/rocket-center/rockethall.js. The whole is only what one bumps into, for all rooms at once: guide and visitors find their way also through rooms that are not made.
// The rooms themselves are its units (museumstate.js says which they are, and which are needed where); each is a region of its own (src/core/regions.js). Only those are drawn that one can see from where one is.
export const MB = { shop: [19, 16], tickets: [9, 5], way: [20, 7], tunnel: [36, 11], craze: [10, 6], great: [77, 42], mars: [51, 16], weather: [29, 10], lab: [17, 9], station: [67, 34], exit: [10, 6], flags: [12, 7], dining: [8, 5], planetarium: [19, 13] };      // pictures and shapes, measured: computer, phone
export async function build(rest, touch) {
  const all = new THREE.Group(), eye = new THREE.Vector3(24, 1.6, 12), units = {};
  return { all, units, solid: solids(), eye, get dots() { return Object.values(units).reduce((s, u) => s + u.dots, 0); },
    // Is everything there that one sees from here?
    whole: () => { const s = states(eye.x, eye.z, touch); return Object.keys(s).every(n => s[n] < 3 || units[n]?.up); },
    step: r => { const s = states(eye.x, eye.z, touch), n = needs(eye.x, eye.z, touch); for (const [name, u] of Object.entries(units)) { u.all.visible = u.up && s[name] === 3; if (u.up && n[name].need === 2) { u.eye.copy(eye); u.step(r); } } } };
}
// One unit into a hall. `draw` gives one shape to the graphics chip, `settle` waits for the programs of all of them.
export async function make(hall, name, job, draw, renderer, touch, settle) {
  const u = await (await job.wait(UNITS[name].load())).build(() => job.rest(), touch); job.check(); u.made = null;      // the kit with its plain lists of numbers, 120 MB for all units: only the tools read it (tools/museum_units.mjs)
  u.all.name = 'unit ' + name; u.all.visible = false; u.all.still_ = true; u.all.traverse(o => { o.indoor_ = o.whole_ = true; }); u.up = false; hall.units[name] = u; hall.all.add(u.all);
  const G = new Set(); u.all.traverse(o => { if (o.isMesh) G.add(o); }); const seen = new Set(); const l = [...G].filter(o => !seen.has(o.geometry) && seen.add(o.geometry)); await settle?.(l); await job.each(l, draw); u.up = true; u.since = performance.now(); u.eye.copy(hall.eye); u.step(renderer); await job.until(() => lit(u));      // it can be drawn now; its light is fetched at once, also when one is not there yet (a jump)
}
// with its light, or after a while without
export const lit = u => { if (!u?.up) return false; if (performance.now() - u.since > 8000) return true; let ok = true; u.all.traverse(o => { if (o.material?.uniforms?.uOn?.value === 0) ok = false; }); return ok; };
