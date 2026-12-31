// University Drive from Summer Crossing west to the MidCity District, and the district itself with its shops. Ten more grounds beside the old map, from tools/build_midcity.py, which reads
// the 2024 lidar and OpenStreetMap. The buildings beside University Drive are in roadside.js. All of it is hidden while you are far away.
import * as THREE from 'three';
import { letgo } from './letgo.js';
import { Terrain } from './terrain.js';
import { treeBlocks } from './outer.js';
import { unpack } from './eastmap.js';
import { lots } from './town.js';
import { worn } from './worn.js';
import { Kit } from './midcitykit.js';
import { buildShops, DOORS } from './midcityshops.js';
import { buildStarbucks, STARBUCKS_DOOR, mine } from './starbucks.js';
import { buildDragon, DRAGON_DOOR } from './dragonalley.js';
import { OPEN, LAMPS, NEON, dusk } from './realstuff.js';
import { buildBlocks, BLOCK_PLACES } from './midcitybuildings.js';
import { buildRooms } from './midcityrooms.js';
import { buildBakery, BAKERY_DOOR, bakeryTree } from './touslesjours.js';
import { buildJoes, joesTree, JOES_DOOR } from './traderjoes.js';
import { buildTesla } from './tesla.js';
import { tidy, settle } from './tidyland.js';
import { lotTree } from './midcitylots.js';
import { golfTree } from './golffield.js';
import { courtTree } from './fitcourt.js';
import { openRoadside, buildRoadside, roadsideTree, roadsidePlaces, moreIslands } from './roadside.js';
import { buildParts, partTree } from './midcityparts.js';
import { SPOTS } from './traffic.js';
import { openStreets, paintGround, walksBeside, EDGES, joinDecks, buildStreets } from './midcitystreets.js';

const WEST = -1690, EDGE = 745;      // the district lies west of the first; the second is where the ground of Summer Crossing begins
export const MIDCITY_PLACES = [['MidCity District', -2047, -1716, -2052, -1650], ...BLOCK_PLACES];      // the doors of the shops join them once they are built
const middle = p => [p.x0 + p.nx - 1, p.z0 + p.nz - 1];

// Before the ground is made: streets, trees and ponds join the lists of the whole map.
export async function openMidcity(world, d) {
  await Promise.all(d.parts.map(async p => { p.h = await unpack(p.z, p.nx, p.nz); const i = new Image(); i.src = 'data:image/png;base64,' + p.ground; await i.decode(); p.image = i; }));
  for (const r of d.roads) r.lines = true; for (const r of d.roads) if (r.id === 659440056) for (const q of r.pts) if (q[1] < -1575 && q[1] > -1720) q[0] -= 1.5;      // the map has this street a little east of its middle between the parked cars
  world.roads.push(...d.roads);      // their paint is in midcitystreets.js
  openRoadside(d); SPOTS.push(...d.cars || []);
  d.wood = d.trees.filter(t => !mine(t[0], t[1]) && !roadsideTree(t) && !partTree(t) && !lotTree(t) && !golfTree(t) && !courtTree(t) && !(t[0] > 736 && t[0] < 747 && t[1] > -1329 && t[1] < -1296 || t[0] === 688.5 && t[1] === -1296.5)      /* three in the lanes of University Drive */).map(t => Object.assign([...t], { own: true })); world.trees.push(...d.wood);
  moreIslands(onTar(d.parts.filter(p => p.x0 < WEST), d.wood).filter(t => !bakeryTree(t) && !joesTree(t)));
  for (const w of d.water) world.water.push({ level: w.y, pts: w.pts, small: true, name: w.id === 1014427446 ? "Joe's Tradin' Pond" : '' });
  openStreets(world, d);
}

// The trees for which the picture from the scan shows black top at the trunk.
const onTar = (parts, trees) => parts.flatMap(p => { const c = document.createElement('canvas'), w = c.width = p.image.width, h = c.height = p.image.height, q = c.getContext('2d'), W = (p.nx - 1) * 2, H = (p.nz - 1) * 2; q.drawImage(p.image, 0, 0); const D = q.getImageData(0, 0, w, h).data; return trees.filter(([x, z]) => { const i = Math.floor((x - p.x0) / W * w), j = Math.floor((z - p.z0) / H * h), k = (j * w + i) * 4; return i >= 0 && j >= 0 && i < w && j < h && D[k] > 110 && D[k] >= D[k + 1]; }); });

function ground(world, d, p, dots) {
  const W = (p.nx - 1) * 2, H = (p.nz - 1) * 2, make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; }, [land, q] = make(dots, dots);
  // the picture from the scan has dots of 40 cm: drawn a few times a little beside itself its edges are smooth
  if (p.x0 >= WEST) p.image = settle(p.image, p, walksBeside()); q.imageSmoothingQuality = 'high'; q.fillStyle = '#000'; q.fillRect(0, 0, dots, dots); q.scale(dots / W, dots / H); q.translate(-p.x0, -p.z0); let n = 0; for (const i of [-.3, 0, .3]) for (const j of [-.3, 0, .3]) { q.globalAlpha = 1 / ++n; q.drawImage(p.image, p.x0 + i, p.z0 + j, W, H); } q.globalAlpha = 1; q.save(); paintGround(q); q.restore(); p.image = null; { const e = tidy(land, p); EDGES.push(...e.tar.map(l => ({ l, rim: e.rim }))); }
  const [air, a] = make(Math.round(W * 1.5), Math.round(H * 1.5)), r = lots(41); a.fillStyle = '#5d6b45'; a.fillRect(0, 0, air.width, air.height); for (let i = 0; i < W * H / 260; i++) { a.fillStyle = r() < .5 ? '#7a80551c' : '#3f55301c'; a.beginPath(); a.ellipse(r() * air.width, r() * air.height, 10 + r() * 50, 8 + r() * 30, r() * 3, 0, 6.3); a.fill(); }
  const [ink, k] = make(air.width, air.height); k.drawImage(land, 0, 0, air.width, air.height); const im = k.getImageData(0, 0, air.width, air.height), c = im.data; for (let i = 0; i < c.length; i += 4) { const m = Math.max(c[i], c[i + 1]), g = c[i + 1] > c[i]; c[i] = g ? 201 : 112; c[i + 1] = g ? 194 : 114; c[i + 2] = g ? 178 : 116; c[i + 3] = m; } k.putImageData(im, 0, 0); a.drawImage(ink, 0, 0);
  a.scale(air.width / W, air.height / H); a.translate(-p.x0, -p.z0); a.fillStyle = '#33472a'; for (const [x, z, , R] of d.wood) if (x > p.x0 - 9 && x < p.x0 + W + 9 && z > p.z0 - 9 && z < p.z0 + H + 9) { a.beginPath(); a.arc(x, z, R, 0, 6.3); a.fill(); }
  a.fillStyle = '#b9b4a8'; for (const h of d.houses || []) { a.beginPath(); h.pts.forEach(([x, z], i) => a[i ? 'lineTo' : 'moveTo'](x, z)); a.fill(); }
  const t = letgo(new THREE.CanvasTexture(air)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; const T = new Terrain({ ...world, grid: { x0: p.x0, z0: p.z0, nx: p.nx, nz: p.nz, cell: 2 }, dots, roads: [], parking: [], cleared: [], tarmac: [], islands: [], lawn: [], paved: [], litter: [], look: s => { worn(s); s.fragmentShader = s.fragmentShader.replace('float ww=smoothstep(745.,790.,w.x);', 'float ww=1.;').replace('(1.-smoothstep(745.,790.,vW.x))', '0.').replace('lf*.8', 'lf*.12'); } }, p.h, t, land); T.mesh.material.customProgramCacheKey = () => 'worn midcity'; T.air = air; T.west = T.midcity = true;      // west: westmap.js grows its grass
  return T;
}

export function joinMidcity(terrain, world, d, touch) {
  terrain.join([...(terrain.more || []), ...d.parts.map(p => ground(world, d, p, p.x0 < WEST ? touch ? 1280 : 2048 : touch ? 1024 : 1408))]); joinDecks(terrain);
}

// Rolling land round the new grounds, as high as their edges and grown with trees, so that they do not end at a drop. Nothing real is shown there, and nobody can walk on it.
function around(terrain, grounds) {
  const X0 = -2700, X1 = 800, Z0 = -2380, Z1 = -900, S = 10, nx = (X1 - X0) / S + 1, nz = (Z1 - Z0) / S + 1, pos = [], col = [], idx = [], on = [], trees = [], r = lots(77), C = [new THREE.Color(0x56643a), new THREE.Color(0x6b7446)], c = new THREE.Color(), wave = (x, z) => Math.sin(x * .021 + z * .013) + Math.sin(z * .031 - x * .007);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = X0 + i * S, z = Z0 + j * S; let D = 1e9, h = 0, w = 0; for (const T of grounds) { const g = T.g, u = Math.max(g.x0 + .01, Math.min(g.x0 + T.w - .01, x)), v = Math.max(g.z0 + .01, Math.min(g.z0 + T.d - .01, z)), d = Math.hypot(u - x, v - z); D = Math.min(D, d); const k = 1 / (d * d + .001); h += T.heightAt(u, v) * k; w += k; } h /= w; const deep = terrain.inside(x, z, 1) && terrain.inside(x, z, 9); on.push(deep); pos.push(x, deep ? h - 6 : h - .06 + Math.min(1, D / 60) * (1 + wave(x, z)), z); c.copy(C[0]).lerp(C[1], .5 + .25 * wave(x * 1.7, z * 1.7)).multiplyScalar(.9 + r() * .2); col.push(c.r, c.g, c.b); if (D > 12 && D < 150 && !terrain.inside(x, z) && r() < .13) { const H = 9 + r() * 11; trees.push(Object.assign([x + r() * 8 - 4, z + r() * 8 - 4, H, H * .33], { own: true })); } }
  for (let j = 0; j + 1 < nz; j++) for (let i = 0; i + 1 < nx; i++) { const k = j * nx + i; if (on[k] && on[k + 1] && on[k + nx] && on[k + nx + 1]) continue; idx.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, name: 'nocollide' })); m.receiveShadow = true; m.userData.trees = trees; m.userData.y = (x, z) => { const u = (x - X0) / S, v = (z - Z0) / S, i = Math.max(0, Math.min(nx - 2, Math.floor(u))), j = Math.max(0, Math.min(nz - 2, Math.floor(v))), k = j * nx + i, Y = n => pos[n * 3 + 1]; return Math.min(Y(k), Y(k + 1), Y(k + nx), Y(k + nx + 1)); }; return m;
}

// Everything that stands there; `userData.solid` is what one cannot walk through.
export function buildMidcity(terrain, world, d, U, touch, grass) {
  for (const [name, x, z] of [['MidCity District', -2050, -1640], ['Topgolf', -2280, -1637], ['The Orion', -2235, -1205]]) world.buildings.push({ name, pts: [[x, z], [x + .1, z], [x, z + .1], [x, z]] });      // only for the names on the map
  const out = new THREE.Group(), K = new Kit(touch), y = (x, z) => terrain.heightAt(x, z); buildShops(K, d.floors); const coffee = buildStarbucks(K, terrain); const dragon = buildDragon(K, terrain), tesla = buildTesla(K, terrain), bakery = buildBakery(K, terrain), joes = buildJoes(K, terrain); DOORS["Trader Joe's"] = JOES_DOOR; DOORS['Tous Les Jours'] = BAKERY_DOOR; DOORS.Starbucks = STARBUCKS_DOOR; DOORS['Dragon Alley'] = DRAGON_DOOR; DOORS['Tesla Supercharger'] = [-2037.5, -1751, -2043, -1748]; buildBlocks(K, d.floors, d.shells, y); const roadside = buildRoadside(K, terrain), parts = buildParts(K, terrain), rooms = buildRooms(K, d.floors, terrain); const S = buildStreets(K, terrain, world, d), B = K.build(), solid = new THREE.Group(); solid.add(...B.solid, S.solid); out.add(B.g, S.g, solid, coffee, dragon, tesla, bakery, joes, roadside, parts, rooms); out.userData.solid = solid;
  MIDCITY_PLACES.push(...Object.entries(DOORS).map(([n, p]) => [n, ...p]), ...roadsidePlaces());
  const grounds = terrain.more.filter(T => T.midcity), land = around(terrain, grounds), wood = treeBlocks(d.wood.filter(t => !bakeryTree(t) && !joesTree(t)), terrain, U, touch), edge = treeBlocks(land.userData.trees, { heightAt: land.userData.y }, U, touch, [180, 180]); out.add(land, wood, edge);
  const R = touch ? [420, 220, 60] : [1100, 520, 130], far = (o, P) => { const s = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); return Math.hypot(s.center.x + o.position.x - P.x, s.center.z + o.position.z - P.z) - s.radius; }; let last = null;
  const show = P => {
    out.visible = P.x < EDGE + R[0] && P.z < -1130 + R[0]; if (out.visible) { S.tick(performance.now() / 1000); LAMPS.dark.value = dusk(OPEN.eye); LAMPS.look(P); NEON.look(P); roadside.userData.show(P); parts.userData.show(P, OPEN.eye, innerHeight); rooms.userData.show(P, OPEN.eye, innerHeight); coffee.userData.show(P, OPEN.eye, innerHeight); dragon.userData.show(P, OPEN.eye, innerHeight); tesla.userData.show(P); bakery.userData.show(P, OPEN.eye, innerHeight); joes.userData.show(P, OPEN.eye, innerHeight); } if (last && Math.hypot(P.x - last.x, P.z - last.z) < 5) return; last = { x: P.x, z: P.z }; for (const T of grounds) { const [x, z] = middle(T.g); T.mesh.visible = Math.abs(P.x - x) < T.w / 2 + R[0] && Math.abs(P.z - z) < T.d / 2 + R[0]; } solid.visible = out.visible; if (!out.visible) return;
    for (const m of B.far) m.visible = far(m, P) < R[0]; for (const m of B.near) m.visible = far(m, P) < R[2]; for (const m of B.signs) m.visible = Math.hypot(m.position.x - P.x, m.position.z - P.z) < (m.geometry.parameters.width > 3 ? R[1] : R[2]); for (const b of wood.children) b.visible = Math.hypot(b.position.x - P.x, b.position.z - P.z) < R[1]; const town = P.x < WEST + R[1]; for (const m of B.always) m.visible = town; };
  const before = grass.userData.update; grass.userData.update = v => { before(v); show(v); };
  out.userData.houses = rooms.userData.houses; out.userData.people = p => { bakery.userData.people(p); joes.userData.people(p); parts.userData.people(p); rooms.userData.people(p); }; show({ x: 0, z: 0 }); return out;
}
