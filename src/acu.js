// The Alabama Credit Union on John Wright Drive and the ground round it, from the 2024 lidar: one way in from the street, north of the grass strip under the trees. It leads to the lot in front of the door,
// or straight on round the back, where cars pass under a roof beside the wall with the cash machines.
import * as THREE from 'three';
import { Kit } from './outer.js';
import { KERB } from './sparkman.js';
import { Along, concrete } from './roadlook.js';
const ID = 413730426;
// kerbs, each with the pavement on its left: round the outside of the drive, round the lawn north of the building, and up the strip between lot and street
const OUTER = [[571.4, -79.9], [571.3, -78.7], [570.3, -77.6], [568.8, -77.1], [560, -76.4], [553, -75.6], [547, -72.3], [542.6, -66.3], [540.7, -58], [540.3, -44], [540.3, -22]];
const LAWN = [[550.2, -46], [550.1, -60], [552.4, -65], [557, -67.2], [561.5, -67.4], [563.2, -65.7], [562.1, -63.4], [559.1, -62], [562.2, -50.8], [562.5, -46]];
const STRIP = [[566.5, 2], [568, -4], [572.4, -7.4], [574.4, -12], [574.3, -20], [573.5, -35], [573.2, -50], [572.5, -58], [572.5, -62], [573.4, -64], [574.8, -64.5], [575.7, -63]];
const STREET = [[576.3, -60], [577, -56], [577.6, -52.2], [578.1, -48.9], [578.6, -43.8], [578.9, -38], [579.3, -32], [579.7, -26], [579.95, -20], [580, -12]];
// the corner across the street: grass on both sides of the drive to the houses
const NORTH = [[583.6, -87.2], [585.4, -80], [587.1, -73], [588.7, -66], [589.9, -59.6], [590.6, -56.6], [592.2, -54.4], [594.6, -53.4], [606, -53.2]], SOUTH = [[592.4, -38], [592.2, -41.5], [592.5, -43.8], [593.8, -45.8], [596, -46.7], [606, -46.9]];
// where the map takes you: the front door, and the cash machines round the back
export const ACU_PLACES = [['Alabama Credit Union (ACU UAH)', 574.2, -36.5, 562, -30], ['Alabama Credit Union (ACU) drive-thru ATM', 546.9, -40.5, 548.6, -34]];
export const EAST_KERBS = { north: NORTH.slice(5), south: SOUTH.slice(1) };
const walk = (l, w) => { const a = [], b = []; l.forEach((p, i) => { const u = l[Math.max(0, i - 1)], v = l[Math.min(l.length - 1, i + 1)], L = Math.hypot(v[0] - u[0], v[1] - u[1]), x = -(v[1] - u[1]) / L * w, z = (v[0] - u[0]) / L * w; a.push([p[0] + x, p[1] + z]); b.push([p[0] - x, p[1] - z]); }); return { pts: [...a, ...b.reverse()] }; };
const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if (b > z !== e > z && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };

export function newAcu(world) {
  const b = world.buildings.find(b => b.id === ID); if (b) { b.pts = [[566.5, -20.4], [549.5, -20.6], [549.9, -36.7], [550, -45.2], [566.9, -44.9], [566.8, -35.3], [567.2, -35.3], [567.1, -29.9], [566.7, -29.9], [566.5, -20.4]]; delete b.bounds; }
  const front = world.roads.find(r => r.id === 7808725); if (front) for (const p of front.pts) if (p[1] < -9 && p[1] > -56) p[0] = 570.4 + (p[1] > -20 ? .6 : 0);
  // through under the roof, in the lane beside the wall
  for (const [id, pts] of [[406371869, [[566.5, -71.2], [555.3, -71.2], [549.6, -68.4], [546.4, -61.4], [546.6, -46], [547.7, -36.9]]], [666708266, [[547.7, -36.9], [547.5, -27.3]]], [666708267, [[547.5, -27.3], [546.6, -23], [543.6, -18.2], [542.6, -13.9], [543.5, -7.7]]]]) { const r = world.roads.find(r => r.id === id); if (r) r.pts = pts; }
  const paved = [...OUTER, [541.5, -9], [549, -9], [548.3, -17], [549.6, -20.5], [549.9, -45], ...LAWN.slice(1), [567.6, -50.5], [569.4, -46], [569.4, -17], [566, -9], [566.5, 2], ...STRIP.slice(1), [577.4, -63]];
  world.tarmac = [...(world.tarmac || []), { pts: paved }];
  world.lawn = [...(world.lawn || []), { pts: [...STRIP, ...STREET] }, { pts: [...NORTH, [606, -87.2]] }, { pts: [...SOUTH, [606, -38]] }];
  world.paved = [...(world.paved || []), walk([[567.9, -50.6], [568.1, -36], [568.2, -17.4]], .95)];
  const walks = [walk([[591.2, -88.1], [593.2, -80], [594.2, -72], [594.7, -61], [594.7, -53.6]], 1), walk([[586.6, -76.4], [606, -76]], 1), walk([[594.7, -60.8], [606, -60.9]], 1)]; world.paved = [...(world.paved || []), ...walks];
  world.corner = [['#000', [[...NORTH, [606, -87.2]], [...SOUTH, [606, -38]]]], ['#f00', [[[588, -53.2], [606, -53.2], [606, -46.9], [588, -46.9]]]], ['#0f0', walks.map(w => w.pts)]];
  world.trees = world.trees.filter(([x, z]) => !(x > 538 && x < 582 && z > -82 && z < 4) || !inside(paved, x, z) && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => inside(paved, x + a * .8, z + c * .8)));
}
const card = (w, h, draw, px = 200) => { const c = document.createElement('canvas'); c.width = w * px; c.height = h * px; const q = c.getContext('2d'); q.scale(px, px); draw(q, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export function buildAcu(terrain) {
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o }), L = { brick: M(0x8a4a38), pale: M(0xcfc8b8), under: M(0xe4e1d8), steel: M(0x9ea3a6, { roughness: .45, metalness: .5 }), dark: M(0x2a2d31, { roughness: .5 }), kerb: concrete({ name: 'wall' }), post: M(0xd9b521, { roughness: .6 }) }, K = new Kit(L), out = new THREE.Group(), y = terrain.heightAt(546, -40), add = (map, w, h, x, Y, z, turn, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: .5, name: 'nocollide', ...o })); m.position.set(x, Y, z); m.rotation.y = turn; out.add(m); };
  out.name = 'Alabama Credit Union, the back';
  // the roof over the lanes, on brick piers; a raised island between the two lanes
  K.box(L.pale, 545.6, y + 3.5, -31.95, 8.9, 1.25, 9.9); K.box(L.under, 545.6, y + 3.44, -31.95, 8.5, .06, 9.5); K.box(L.brick, 545.6, y + 4.75, -31.95, 8.3, .35, 9.3);
  for (const z of [-35.9, -28]) { K.box(L.brick, 541.7, y - .3, z, .7, 3.8, .7); K.box(L.brick, 545, y - .3, z, .6, 3.8, .7); } K.box(L.kerb, 545, y - .2, -31.95, 1, .36, 10.6);
  for (const z of [-37.9, -26]) for (const x of [545]) K.tube(L.post, x, y - .2, z, .09, .09, 1.2);
  // the wall with the machines
  K.box(L.brick, 549.62, y - .3, -31.95, .5, 3.85, 9.7);
  const face = card(.92, 1.5, (q, w, h) => { q.fillStyle = '#b9bec1'; q.fillRect(0, 0, w, h); q.fillStyle = '#1e4d86'; q.fillRect(0, 0, w, .3); q.fillStyle = '#f3f5f7'; q.font = '700 .22px Arial'; q.textAlign = 'center'; q.fillText('ATM', w / 2, .23); q.fillStyle = '#15181c'; q.fillRect(.1, .38, .5, .4); q.fillStyle = '#3f7fbe'; q.fillRect(.13, .41, .44, .34); q.fillStyle = '#e9eef2'; q.font = '700 .075px Arial'; q.fillText('Welcome', .35, .55); q.font = '.05px Arial'; q.fillText('Insert your card', .35, .66); q.fillStyle = '#23272b'; q.fillRect(.68, .42, .16, .05); q.fillRect(.68, .56, .16, .03); for (let i = 0; i < 12; i++) q.fillRect(.14 + i % 3 * .1, .88 + Math.floor(i / 3) * .085, .075, .06); q.fillRect(.5, 1.0, .34, .05); }, 420);
  for (const z of [-34.2, -30.2]) { K.box(L.steel, 549.2, y + .5, z, .36, 1.56, .98); K.box(L.kerb, 549.1, y - .1, z, .7, .6, 1.2); add(face, .92, 1.5, 549.01, y + 1.28, z, -Math.PI / 2); K.box(L.dark, 549.15, y + 2.12, z, .6, .06, 1.2); for (const d of [-.95, .95]) K.tube(L.post, 548.75, y - .2, z + d, .08, .08, 1.15); }
  add(card(3.2, .42, (q, w, h) => { q.fillStyle = '#1e4d86'; q.fillRect(0, 0, w, h); q.fillStyle = '#f3f5f7'; q.font = '700 .26px Arial'; q.textAlign = 'center'; q.fillText('DRIVE-THRU ATM', w / 2, .3); }), 3.2, .42, 545.6, y + 4.15, -36.92, Math.PI);
  // kerbs
  const A = new Along((x, z) => terrain.heightAt(x, z)); for (const l of [OUTER, LAWN, STRIP]) A.add(l, KERB, 1.7); const k = A.mesh(concrete({ color: 0x8f897b, stain: .7 })); out.add(k);
  for (const [m, l] of K.parts) { const n = l.reduce((s, g) => s + g.attributes.position.count, 0), g = new THREE.BufferGeometry(); for (const [a, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const v = new Float32Array(n * s); let o = 0; for (const p of l) { v.set(p.attributes[a].array, o); o += p.attributes[a].array.length; } g.setAttribute(a, new THREE.BufferAttribute(v, s)); } const e = new THREE.Mesh(g, m); e.castShadow = e.receiveShadow = true; out.add(e); }
  return out;
}
