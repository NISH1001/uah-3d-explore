import * as THREE from 'three';
import { UNITS, states } from './museumstate.js';
import { solids } from './museumsolid.js';

// Inside the main building: all its units (museumstate.js says which they are) as one hall for src/rocket-center/rockethall.js. Only those are drawn that one can see from where one is; the next ones already fetch their light.
export async function build(rest, touch) {
  const all = new THREE.Group(), eye = new THREE.Vector3(24, 1.6, 12), units = {}; let dots = 0;
  for (const [name, { load }] of Object.entries(UNITS)) { const u = units[name] = await (await load()).build(rest, touch); u.made = null; /* the kit with its plain lists of numbers, 120 MB: only the tools read it (tools/museum_units.mjs) */ u.all.name = 'unit ' + name; all.add(u.all); dots += u.dots; await rest(); }
  return { all, units, solid: solids(), eye, dots, step: r => { const now = states(eye.x, eye.z, touch); for (const [name, u] of Object.entries(units)) { u.all.visible = now[name] === 3; if (now[name] > 1) { u.eye.copy(eye); u.step(r); } } } };
}
