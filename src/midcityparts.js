// The parts of the MidCity District that have files of their own. Each gives drop (trees to leave out), paint (its ground) and build; what it builds is hidden while one is far away.
import * as THREE from 'three';
import * as mccorner from './mccorner.js';
import * as mcstrip from './mcstrip.js';
import * as mcwest from './mcwest.js';
import * as mcsouth from './mcsouth.js';
import * as mceast from './mceast.js';
import * as mcbrook from './mcbrook.js';

const PARTS = [mccorner, mcstrip, mcwest, mcsouth, mceast, mcbrook];
export const partTree = t => PARTS.some(p => p.drop(t));
export const paintParts = q => { for (const p of PARTS) { q.save(); p.paint(q); q.restore(); } };
// a part may tell where its middle is and how far off it is still drawn (userData.at, userData.far), and take show(P, eye, height of the window) and people(people)
export function* buildParts(K, terrain) {
  const out = new THREE.Group(), L = []; for (const p of PARTS) { L.push(p.build(K, terrain)); yield 'part ' + L.length; } out.userData.list = L;
  out.userData.show = (P, e, high) => { for (const g of L) { const { at, far = 450, show } = g.userData; g.visible = !at || Math.hypot(P.x - at[0], P.z - at[1]) < far; if (g.visible) show?.(P, e, high); } };
  out.userData.people = p => { for (const g of L) g.userData.people?.(p); }; return out;
}
