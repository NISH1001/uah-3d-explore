// What lies between the shops and blocks of midcityrooms.js, piece by piece, each a region of its own (src/core/areas.js): the district and University Drive in squares of the street grid, with kerbs,
// lamps, paint and trees; the houses beside University Drive, stretch by stretch; the walls of the shops and large houses that have no file of their own; and the rolling land around it all.
import * as THREE from 'three';
import { Kit } from './midcitykit.js';
import { Town, lots } from '../../world/town.js';
import { treeBlocks } from '../town/outer.js';
import { woods } from '../../world/trees.js';
import { buildGeneric } from '../../world/buildings.js';
import { Kit as Plain } from '../town/outer.js';
import { arms } from '../town/wynn.js';
import { WAY, wayArms, wayMiddles } from '../highway/wynnway.js';
import { FARWAY, parkArms, parkMiddles } from '../highway/parkway.js';
import { lasting } from '../../core/areas.js';
import { SHOPS } from './midcityshops.js';
import { BLOCKS } from './midcitybuildings.js';
import { buildRoadside, stretches, LONG } from './roadside.js';
import { buildSquare, streetPoints, squareOf, SQUARE } from './midcitystreets.js';

// A kit that builds nothing and only finds out how far a house reaches. On the way the doors and decks become known that other files ask for.
class Outline extends Town { face(k, hex, P) { const B = this.box ||= [1e9, -1e9, 1e9, -1e9]; for (const p of P) { B[0] = Math.min(B[0], p[0]); B[1] = Math.max(B[1], p[0]); B[2] = Math.min(B[2], p[2]); B[3] = Math.max(B[3], p[2]); } } }
const WEST = -1690;      // here the district begins
const SOUTH = -1300;      // and here, east of it, University Drive ends and Wynn Drive goes on
const none = () => {}, walls = [...SHOPS, ...BLOCKS];
export const outlines = (F, y) => walls.map(f => { const K = Object.assign(new Kit(), { T: new Outline(), N: new Outline(), sign: none, poster: none, print: none, glow: none }); f(K, F, y); const [a, b, c, d] = K.T.box; return { f, x: (a + b) / 2, z: (c + d) / 2, w: (b - a) / 2, d: (d - c) / 2 }; });

// Rolling land round the grounds, as high as their edges and grown with trees, so that they do not end at a drop. Nothing real is shown there, and nobody can walk on it.
// box: from where to where
function* around(terrain, grounds, [X0, X1, Z0, Z1]) {
  const S = 10, nx = (X1 - X0) / S + 1, nz = (Z1 - Z0) / S + 1, pos = [], col = [], idx = [], nor = [], on = [], trees = [], r = lots(77), C = [new THREE.Color(0x56643a), new THREE.Color(0x6b7446)], c = new THREE.Color(), wave = (x, z) => Math.sin(x * .021 + z * .013) + Math.sin(z * .031 - x * .007);
  for (let j = 0; j < nz; j++) { if (!(j % 8)) yield; for (let i = 0; i < nx; i++) { const x = X0 + i * S, z = Z0 + j * S; on.push(terrain.inside(x, z, 1) && terrain.inside(x, z, 9)); } }
  const hid = (i, j) => { for (let b = Math.max(0, j - 1); b <= Math.min(nz - 1, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(nx - 1, i + 1); a++) if (!on[b * nx + a]) return false; return true; };      // under the grounds, and no triangle reaches it
  for (let j = 0; j < nz; j++) { yield; for (let i = 0; i < nx; i++) { const x = X0 + i * S, z = Z0 + j * S; if (hid(i, j)) { r(); pos.push(x, 0, z); col.push(0, 0, 0); continue; } let D = 1e9, h = 0, w = 0; for (const T of grounds) { const g = T.g, u = Math.max(g.x0 + .01, Math.min(g.x0 + T.w - .01, x)), v = Math.max(g.z0 + .01, Math.min(g.z0 + T.d - .01, z)), d = Math.hypot(u - x, v - z); D = Math.min(D, d); const k = 1 / (d * d + .001); h += T.heightAt(u, v) * k; w += k; }
    h /= w; pos.push(x, on[j * nx + i] ? h - 6 : h - .06 + Math.min(1, D / 60) * (1 + wave(x, z)), z); c.copy(C[0]).lerp(C[1], .5 + .25 * wave(x * 1.7, z * 1.7)).multiplyScalar(.9 + r() * .2); col.push(c.r, c.g, c.b); if (D > 12 && D < 150 && !terrain.inside(x, z) && r() < .13) { const H = 9 + r() * 11; trees.push(Object.assign([x + r() * 8 - 4, z + r() * 8 - 4, H, H * .33], { own: true })); } } }
  for (let j = 0; j < nz; j++) { if (!(j % 8)) yield; for (let i = 0; i < nx; i++) { const k = j * nx + i, y = pos[k * 3 + 1], Y = (a, b) => a < 0 || b < 0 || a >= nx || b >= nz || !col[(b * nx + a) * 3] ? y : pos[(b * nx + a) * 3 + 1], u = Y(i - 1, j) - Y(i + 1, j), v = Y(i, j - 1) - Y(i, j + 1), l = Math.hypot(u, 2 * S, v); nor.push(u / l, 2 * S / l, v / l); } }
  for (let j = 0; j + 1 < nz; j++) { if (!(j % 16)) yield; for (let i = 0; i + 1 < nx; i++) { const k = j * nx + i; if (on[k] && on[k + 1] && on[k + nx] && on[k + nx + 1]) continue; idx.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); } } yield;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); yield; const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, name: 'nocollide' })); m.receiveShadow = true;
  return { land: m, trees, y: (x, z) => { const u = (x - X0) / S, v = (z - Z0) / S, i = Math.max(0, Math.min(nx - 2, Math.floor(u))), j = Math.max(0, Math.min(nz - 2, Math.floor(v))), k = j * nx + i, Y = n => pos[n * 3 + 1]; return Math.min(Y(k), Y(k + 1), Y(k + nx), Y(k + nx + 1)); } };
}

// Gives what areas.add() asks for. houses: what `outlines` found; trees: those of the district; on: who shows the pieces, whose `userData.show(P)` is called in every picture
export function pieces({ terrain, data, houses, trees, U, touch, grounds, on }) {
  const FAR = touch ? 420 : 1100, ROAD = touch ? 420 : 900 /* University Drive and its land, so that the middle of the campus holds nothing of it */, farOf = (x, z = -1e4) => x < WEST && z > -1130 ? Math.min(FAR, FARWAY) /* the highway (parkway.js) */ : x > WEST && z > SOUTH ? Math.min(FAR, WAY) /* beside Wynn Drive */ : x > WEST ? ROAD : FAR, MID = touch ? 220 : 520, NEAR = touch ? 60 : 130, list = [], kit = woods(U), some = o => o.geometry?.attributes.position?.count > 0; lasting(kit.leaf, kit.bark);
  // `unload`: 100 m and more beyond where it is fetched, and it is never seen from there
  const gap = (x, z, w, d, P) => Math.hypot(Math.max(0, Math.abs(P.x - x) - w), Math.max(0, Math.abs(P.z - z) - d)), add = (name, spots, near, make, more) => list.push({ name: 'MidCity: ' + name, title: 'MidCity', spots, in: p => spots.some(([x, z, , w = 0, d = 0]) => gap(x, z, w, d, p) < near), at: { load: [70, 50], unload: [180, 150] }, slim: true, on, make, ...more });
  // What a kit has built, and from how far each of it is seen: walls, what stands before them, signs, woods.
  const shown = function* (K, g) {
    const B = yield* K.build(), far = (o, P, least = 0) => { const s = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); return Math.hypot(s.center.x + o.position.x - P.x, s.center.z + o.position.z - P.z) - Math.max(s.radius, least); }, at = (o, P) => Math.hypot(o.position.x - P.x, o.position.z - P.z), always = B.always.filter(some), wood = g.userData.wood?.children || [], { show } = g.userData; let last = null; for (const o of [...B.far, ...B.near, ...always, ...B.signs]) g.add(o); g.userData.solid = [...g.userData.solid || [], ...B.solid.filter(some)];
    g.userData.show = P => { show?.(P); if (last && Math.hypot(P.x - last.x, P.z - last.z) < 5) return; last = { x: P.x, z: P.z }; for (const m of B.far) m.visible = far(m, P, 80 /* as if its whole square of the town were full */) < FAR; for (const m of B.near) m.visible = far(m, P) < NEAR; for (const m of B.signs) m.visible = at(m, P) < (m.geometry.parameters.width > 3 ? MID : NEAR); for (const m of always) m.visible = far(m, P) < MID; for (const b of wood) b.visible = at(b, P) < MID; }; return g;
  };
  // squares of the street grid
  const all = new Map(), take = (x, z) => { const k = squareOf(x, z); let s = all.get(k); if (!s) all.set(k, s = Object.assign([], { box: [1e9, -1e9, 1e9, -1e9] })); const B = s.box; B[0] = Math.min(B[0], x); B[1] = Math.max(B[1], x); B[2] = Math.min(B[2], z); B[3] = Math.max(B[3], z); return s; }; for (const t of trees) take(t[0], t[1]).push(t); for (const [x, z] of streetPoints()) for (const a of [-16, 16]) for (const b of [-16, 16]) if (terrain.inside(x + a, z + b)) take(x + a, z + b);
  for (const [k, wood] of all) { const [a, b, c, d] = wood.box, x = (a + b) / 2, z = (c + d) / 2, far = farOf(x, z); let first = true;
    add('square ' + k, [[x, z, far, (b - a) / 2, (d - c) / 2]], 90, function* () { const K = new Kit(touch), S = yield* buildSquare(K, terrain, data, k, first), { g } = S; first = false; g.name = 'Streets ' + k; g.userData.solid = S.solid; if (wood.length) { yield; g.add(g.userData.wood = treeBlocks(wood, terrain, U, touch, undefined, kit)); } yield* shown(K, g); const { show } = g.userData; g.userData.show = P => { if (g.visible = gap(x, z, (b - a) / 2, (d - c) / 2, P) < far) show(P); }; return [[g, x, z, far, false]]; }); }
  // University Drive between Summer Crossing and the district
  for (const { k, x, z, half } of stretches()) add('roadside ' + k, [[x, z, 560, LONG / 2, half]], 90, function* () { const K = new Kit(touch), g = yield* buildRoadside(K, terrain, k); g.name = 'Roadside ' + k; yield; const B = yield* K.build(); g.userData.solid = B.solid.filter(some); const { show } = g.userData; g.userData.show = P => { show(P); g.visible = gap(x, z, LONG / 2, half, P) < 560; }; return [[g, x, z, 560, false]]; }, { in: p => gap(x, z, LONG / 2, half, p) < 90, at: { load: [70, 50], unload: [Infinity] }, busy: () => true /* its pictures and its lamps are shared with others: what is hidden sleeps instead (src/render/asleep.js) */ });
  // walls of shops and large houses
  houses.forEach(({ f, x, z, w, d }, i) => add('walls ' + (i + 1), [[x, z, FAR, w, d]], 150, function* () { const K = new Kit(touch), g = new THREE.Group(); g.name = 'Walls ' + (i + 1); f(K, data.floors, (x, z) => terrain.heightAt(x, z)); yield; yield* shown(K, g); return [[g, x, z, FAR, false]]; }));
  // the land around, in one; its trees in woods of their own, so that no step takes long
  const beside = [...grounds, terrain, ...terrain.more.filter(T => T.g.z0 === 300 && T.west)], land = (name, box, spots) =>
  add(name, spots, 150, function* () { const { land, trees, y } = yield* around(terrain, beside, box), G = new THREE.Group(), sets = new Map(); G.name = 'Land around'; G.add(land); for (const t of trees) { const k = Math.floor(t[0] / 720) + ',' + Math.floor(t[1] / 720); if (!sets.has(k)) sets.set(k, []); sets.get(k).push(t); } const out = [[G, 0, 0, Infinity, false]]; for (const l of sets.values()) { yield; const g = treeBlocks(l, { heightAt: y }, U, touch, [180, 180], kit); g.name = 'Trees around'; out.push([g, 0, 0, Infinity, false]); } return out; }, { in: p => !terrain.inside(p.x, p.z, 200) && spots.some(([x, z, , w, d]) => gap(x, z, w, d, p) < 150) });      // nobody sees it from the middle of the district
  const spotsOf = l => l.map(({ g, w, d }) => [g.x0 + w / 2, g.z0 + d / 2, farOf(g.x0 + w / 2, g.z0 + d / 2), w / 2, d / 2]);
  land('land around', [-2700, 800, -2380, -900], spotsOf(grounds.filter(T => !T.way || T.g.z0 < -900 && T.g.x0 > WEST || T.g.z0 < -1130))); land('land beside Wynn Drive', [-1700, -400, -900, 320], spotsOf(grounds.filter(T => T.way === WAY))); land('land beside the highway', [-2860, -1700, -900, 200], spotsOf(grounds.filter(T => T.way === FARWAY && T.g.z0 < 200))); land('land by Old Madison Pike', [-2860, -1560, 200, 1500], spotsOf(grounds.filter(T => T.way === FARWAY && T.g.z0 > -200)));
  // Wynn Drive (wynnway.js): its houses, plain ones, and the lights at its two junctions
  for (const T of grounds.filter(T => T.way)) { const mine = data.way.buildings.filter(b => T.on(...b.pts[0])), [[x, z, far, w, d]] = spotsOf([T]); if (mine.length) add(`houses by Wynn Drive ${T.g.z0}`, [[x, z, far, w, d]], 90, function* () { const g = new THREE.Group(); g.name = 'Houses by Wynn Drive'; for (const b of mine) { g.add(buildGeneric([b])); yield; } return [[g, x, z, far]]; }); }
  for (const [name, x, z] of [...wayMiddles(), ...parkMiddles()]) add(`lights ${name}`, [[x, z, MID, 20, 30]], 90, function* () { const S = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o }), L = { mast: S(0xa9adaf, { metalness: .4 }), black: S(0x1a1b1c, { name: 'nocollide' }) }, K = new Plain(L); arms(K, L, terrain, [...wayArms(), ...parkArms()].filter(a => a[0] === name).map(a => a[1]), () => name); const g = yield* K.pieces(); g.name = 'Lights ' + name; g.traverse(o => { if (o.material?.emissive?.getHex()) lasting(o.material); }); /* all lights of a junction share theirs (townlights.js) */ return [[g, x, z, MID]]; });
  return list;
}
