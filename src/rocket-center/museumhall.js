import * as THREE from 'three';
import { UNITS, needs, states, unitAt } from './museumstate.js';
import { solids } from './museumsolid.js';

// Inside the main building: its units (museumstate.js says which they are, and which are needed where) as one hall for src/rocket-center/rockethall.js. A unit is made when one comes near and let go when it has not been needed for a minute; only those are drawn that one can see from where one is.
// What one bumps into is there for the whole building at once: guide and visitors find their way also through rooms that are not made.
const WAIT = 60, PATIENCE = 8;
export async function build(rest, touch, from = [24, -20]) {
  const all = new THREE.Group(), eye = new THREE.Vector3(24, 1.6, 12), units = {}, hall = { all, units, solid: solids(), eye, dots: 0, gone: false, log: [] }; let making = null, now = {}, at = [Infinity, 0], again = 0;
  const make = async (name, first) => { const t = performance.now(), u = await (await UNITS[name].load()).build(rest, touch); if (hall.gone) { u.free(); return; }
    u.made = null; /* the kit with its plain lists of numbers, 120 MB for all: only the tools read it (tools/museum_units.mjs) */ Object.assign(u, { up: first, idle: 0, age: 0, asked: t, built: performance.now() }); u.all.name = 'unit ' + name; u.all.visible = false; u.all.still_ = true; u.all.traverse(o => { o.indoor_ = o.whole_ = true; }); if (!first) { const G = new Set(); u.food = []; u.all.traverse(o => { if (o.isMesh && !G.has(o.geometry)) { G.add(o.geometry); u.food.push(o); } }); } units[name] = u; all.add(u.all); hall.dots += u.dots; };
  const order = N => Object.keys(UNITS).filter(n => N[n].need === 2 && !units[n]).sort((a, b) => N[b].seen - N[a].seen || N[a].far - N[b].far), lit = u => { let ok = u.up; u.all.traverse(o => { if (o.material?.uniforms?.uOn?.value === 0) ok = false; }); return ok || u.up && u.age > PATIENCE; };
  // Every picture, also when nothing of it is drawn: (a, b) is where one is or is about to be. Returns a unit that is to go, and says with `food` what the chip is to get next, one shape in a picture.
  hall.tend = (dt, a, b) => {
    if (Math.abs(a - at[0]) + Math.abs(b - at[1]) > .3) { at = [a, b]; now = needs(a, b, touch); } for (const u of Object.values(units)) if (u.up) u.age += dt; if (again > 0) again -= dt;
    if (!making && again <= 0) { const n = order(now)[0]; if (n) making = make(n, false).catch(e => { console.warn('A room did not load', e); again = 20; }).finally(() => { making = null; }); }
    let out = null; for (const [n, u] of Object.entries(units)) { u.idle = now[n].need || all.visible && u.all.visible ? 0 : u.idle + dt; if (u.idle > WAIT && !out) out = n; } if (!out) return null; const u = units[out]; delete units[out]; hall.dots -= u.dots; return u;
  };
  hall.food = () => { for (const u of Object.values(units)) if (!u.up) { if (u.food.length) return u.food.pop(); u.up = true; u.food = null; hall.log.push([u.all.name, Math.round(u.built - u.asked), Math.round(performance.now() - u.asked)]); } return null; };
  // Is everything there that one sees on arriving at (a, b)?
  hall.ready = (a, b) => { const N = needs(a, b, touch); return Object.keys(N).every(n => !N[n].seen || units[n] && lit(units[n])); };
  hall.step = r => { const s = states(eye.x, eye.z, touch); for (const [name, u] of Object.entries(units)) { u.all.visible = u.up && s[name] === 3; if (u.up && (s[name] > 1 || now[name]?.need === 2)) { u.eye.copy(eye); u.step(r); } } };
  { const N = needs(...from, touch), l = order(N); for (const n of l.length ? l.filter(n => N[n].seen).concat(l.filter(n => !N[n].seen).slice(0, 2)) : Object.keys(UNITS).sort((a, b) => N[a].far - N[b].far).slice(0, 2)) await make(n, true); } return hall;
}
