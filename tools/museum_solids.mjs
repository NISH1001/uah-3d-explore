// What one bumps into in the main building of the Rocket Center, written down for all rooms at once: src/places/rocket-center/museumsolid.js. Run it after every change to a room.
// node tools/museum_solids.mjs [check]      with check nothing is written: it fails if the list is no longer that of the rooms
import { readFileSync, writeFileSync, existsSync } from 'fs'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url'; import { units } from './museum_units.mjs';
const file = join(dirname(fileURLToPath(import.meta.url)), '../src/places/rocket-center/museumsolid.js'), t = v => { const s = String(Math.round((v || 0) * 1e3) / 1e3 || 0); return s.replace(/^(-?)0\./, '$1.'); };
const list = async touch => (await units(touch)).map(({ name, bodies }) => `  // ${name}\n` + bodies.map(b => `  [${(b.r ? [b.r, b.h, b.x, b.y, b.z] : [b.w, b.h, b.d, b.x, b.y, b.z, b.turn]).map(t).join(',')}],`).join('\n')).join('\n');
const l = await list(false), low = await list(true); if (l !== low) { console.error('The rooms give phones other bodies than computers'); process.exit(1); }
const text = `// Written by tools/museum_solids.mjs, not by hand: what one bumps into in the main building, room by room. Blocks [width, height, depth, a, y, b, turn], posts [radius, height, a, y, b].
import * as THREE from 'three';
const L = [
${l}
];
export const solids = () => L.map(q => q.length === 5 ? { r: q[0], h: q[1], x: q[2], y: q[3], z: q[4] } : { w: q[0], h: q[1], d: q[2], x: q[3], y: q[4], z: q[5], turn: q[6] });
// for src/places/rocket-center/halls.js: all of them come before the first room, because the guide looks for its way between them
export const build = async () => ({ all: new THREE.Group(), solid: solids() });
`;
if (process.argv[2] === 'check') { if (!existsSync(file) || readFileSync(file, 'utf8') !== text) { console.error('museumsolid.js is out of date: node tools/museum_solids.mjs'); process.exit(1); } console.log('museumsolid.js is that of the rooms:', l.split('\n').filter(x => x.includes('[')).length, 'bodies'); }
else { writeFileSync(file, text); console.log('written:', l.split('\n').filter(x => x.includes('[')).length, 'bodies'); }
