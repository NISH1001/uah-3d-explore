// Trees and bushes outside the first map, as things you cannot walk or ride through: whoever draws them tells this file where they stand.
import { trunkRadius } from './trees.js';
const TREES = [], SHRUBS = [], seen = new Set();
export const trees = (list, y) => { for (const t of list) TREES.push([t[0], t[1], t[2], y]); };      // x, z, height
export const shrubs = (list, y) => { for (const s of list) if (s[2] > .28 && s[3] > .4) SHRUBS.push([s[0], s[1], s[2], s[3], y]); };      // x, z, radius, height
// May be called again when more has been planted: only what is new is added then.
export function solidStanding(physics, C, known) {
  const W = physics.world, key = (x, z) => `${Math.round(x * 2)},${Math.round(z * 2)}`; for (const t of known) seen.add(key(t[0], t[1])); let n = 0;
  const post = (x, z, r, h, y) => { if (Math.hypot(x + 1428.9, z - 895.6) < .5) return; const k = key(x, z); if (seen.has(k)) return; seen.add(k); n++; physics.soft.add(W.createCollider(C.ColliderDesc.cylinder(h / 2, r).setTranslation(x, y(x, z) + h / 2 - .2, z)).handle); };
  for (const [x, z, h, y] of TREES.splice(0)) post(x, z, Math.max(.1, trunkRadius(h)), Math.min(6, h * .5), y); for (const [x, z, r, h, y] of SHRUBS.splice(0)) post(x, z, r * .62, h * .85 + .2, y); return n;
}
