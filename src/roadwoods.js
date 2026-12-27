// Woods along a road: pines like those in the grove by the Duck Pond, broad-leaved trees as on campus, and the scrub that closes the edge of a wood. In blocks, with simpler ones further away.
import * as THREE from 'three';
import { buildTrees, woods, trunkRadius } from './trees.js';
import { pine, needles, leafOf, barkOf } from './grove.js';
const H = 20, hash = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
let kinds; const makes = touch => kinds ||= [[17, 0], [148, 9.5], [279, 0], [410, 6.8]].slice(0, touch ? 2 : 4).map(([seed, fork]) => { const T = pine(seed, fork), U = { tufts: T.tufts, r: T.r }, pole = new THREE.CylinderGeometry(trunkRadius(H) * .3, trunkRadius(H) * 1.05, H * .95, 6, 1).translate(0, H * .47, 0); return { wood: T.wood, pole, near: needles(U), mid: needles(U, touch ? 170 : 520, touch ? 1.5 : 1.75), far: needles(U, touch ? 90 : 150, touch ? 2.1 : 2.9) }; });
const blocks = (list, [sx, sz]) => { const m = new Map(); for (const t of list) { const k = `${Math.floor(t[0] / sx)},${Math.floor(t[1] / sz)}`; m.get(k)?.push(t) || m.set(k, [t]); } return [...m.values()].map(s => [s, s.reduce((a, t) => a + t[0], 0) / s.length, s.reduce((a, t) => a + t[1], 0) / s.length]); };
export function pineBlocks(list, terrain, U, touch, size = [70, 70], out = touch ? 420 : 900) {
  const g = new THREE.Group(), leaf = leafOf(U), bark = barkOf(), K = makes(touch), o = new THREE.Object3D(), c = new THREE.Color();
  for (const [set, x, z] of blocks(list, size)) { const L = new THREE.LOD(); L.position.set(x, 0, z);
    for (const [far, needle, wood, shade] of [[0, 'near', 'wood', true], [touch ? 45 : 75, 'mid', 'wood', true], [touch ? 100 : 170, 'far', 'pole', false]]) { const b = new THREE.Group(); K.forEach((k, n) => { const mine = set.filter(t => Math.floor(hash(t[0], t[1]) * K.length) === n); if (!mine.length) return; const W = new THREE.InstancedMesh(k[wood], bark, mine.length), N = new THREE.InstancedMesh(k[needle], leaf, mine.length);
      mine.forEach(([X, Z, h, R], i) => { const q = hash(Z, X), wide = Math.min(1.35, Math.max(.75, (R || 4) / (h * .2))); o.position.set(X - x, terrain.heightAt(X, Z) - .05, Z - z); o.rotation.set((q - .5) * .05, q * 6.283, (hash(X, X) - .5) * .05); o.scale.set(h / H * wide, h / H, h / H * wide); o.updateMatrix(); W.setMatrixAt(i, o.matrix); N.setMatrixAt(i, o.matrix); const v = .72 + q * .4; W.setColorAt(i, c.setRGB(v, v, v)); N.setColorAt(i, c.setRGB(v * (.92 + .25 * hash(X, Z)), v, v * .86)); });
      for (const m of [W, N]) { m.castShadow = shade; m.receiveShadow = true; b.add(m); } if (needle === 'near') { const all = N.geometry.index.count, thin = f => N.geometry.setDrawRange(0, Math.floor(all * f / 6) * 6); N.onBeforeShadow = () => thin(.55); N.onBeforeRender = (r, s, cam) => thin(cam.userData.mirror ? .4 : 1); } }); L.addLevel(b, far); }
    L.addLevel(new THREE.Object3D(), out); g.add(L); } return g;
}
// Broad-leaved trees: greens from yellowish to bluish, no two the same, and thinner sets of leaves further off.
export function leafBlocks(list, terrain, U, touch, size = [80, 80], out = touch ? 420 : 900) {
  const g = new THREE.Group(), kit = woods(U), c = new THREE.Color(), hsl = {}; let n = 0; kit.leaf.color = new THREE.Color(.8, .84, .78);
  for (const [set, x, z] of blocks(list, size)) { const L = new THREE.LOD(), first = n++ % 4, V = Math.min(touch ? 1 : 3, set.length); L.position.set(x, 0, z);
    const add = (o, d, shade) => { const b = buildTrees(set, terrain, U, true, { V, first, kit, ...o }); b.position.set(-x, 0, -z); b.traverse(m => { if (!m.isMesh) return; m.castShadow = shade; if (m.material !== kit.leaf || !m.instanceColor) return; for (let i = 0; i < m.count; i++) { m.getColorAt(i, c); c.getHSL(hsl); const q = hash(i * 7.7 + x, z + first), u = hash(z + i, x * 3.1); c.setHSL(.17 + .12 * q, .2 + .16 * u, hsl.l * (.72 + .3 * hash(u * 91, q * 37))); m.setColorAt(i, c); } }); L.addLevel(b, d); };
    add(touch ? { cards: 260, size: 1.5 } : { cards: 620, size: 1.1 }, 0, true); add(touch ? { cards: 120, size: 2.1, bare: true, V: 1 } : { cards: 260, size: 1.6, bare: true }, touch ? 60 : 80, !touch); add({ cards: touch ? 60 : 110, size: 2.3, bare: true, V: 1 }, touch ? 130 : 190, false); L.addLevel(new THREE.Object3D(), out); g.add(L); }
  return g;
}
// Scrub: bushes and saplings as [x, z, height, radius], low crowns that begin at the ground.
export function scrub(list, terrain, U, touch, size = [60, 60]) {
  const low = { heightAt: (x, z) => terrain.heightAt(x, z) - .45 }, g = leafBlocks(list, low, U, touch, size, touch ? 110 : 260); return g;
}
