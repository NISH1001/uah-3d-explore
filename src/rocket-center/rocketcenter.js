import * as THREE from 'three';
import { Kit, looks, sign } from '../outer.js';
import { skin } from '../jones.js';
import { buildDavidson, davidsonY } from './davidson.js';
import { lobbyY } from './lobbyplan.js';
import { buildMuseum, museumY } from './museum.js';
import { buildFrontPieces, frontLooks } from './frontpieces.js';
import { buildHabitat, buildYard } from './habitat.js';
import { buildEntry, entryLooks } from './rocketentry.js';
import { buildPark, parkY } from './rocketpark.js';
import { buildMilitary, GROUND_PLACES } from './militarypark.js';
import { buildCourt } from './courtyard.js';
import { moonRocket, paving } from './moonrocket.js';
import { panels, seams } from './outside.js';
import { buildRides, RIDE_PLACES } from './rides.js';
import { buildShuttlePark } from './shuttlepark.js';
import { buildMilitaryRow, ROW_PLACES } from './militaryrow.js';
import { buildUnder, REST_PLACES } from './restrooms.js';
import { lathe, flatGeo, boxGeo, merge, paintMat, WHITE, BLACK } from './rocketshape.js';

// The U.S. Space & Rocket Center from outside: the upright Saturn V, the hall beside it, the museum, the rocket park, the shuttle on its stand and the camp's domes.
// Places and heights from the 2024 lidar, sizes of the rockets as built, markings simplified. No emblems.
export const ROCKET_PLACES = [['U.S. Space & Rocket Center', -1062, 1308.6, -1090, 1342], ['Rocket Center main entrance', -931.4, 1257.6, -940, 1260], ['Rocket Center entrance arch', -846, 1246.6, -857, 1247.2], ['Saturn V rocket', -1078, 1326.6, -1091, 1342], ['Rocket Park', -946, 1396, -945, 1420], ['Space Shuttle Pathfinder', -806, 1398, -808, 1378], ['Davidson Center', -1172, 1355, -1190, 1385], ...GROUND_PLACES, ...RIDE_PLACES, ...ROW_PLACES, ...REST_PLACES];
const D90 = Math.PI / 2, rows = [], pair = (x0, z0, x1, z1, some, gap = 0, bay = 2.75, sides = [-1, 1]) => { const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, n = Math.floor(L / bay); if (n > 0) for (const e of sides) { const o = (2.75 + gap) * e, nx = -uz * e, nz = ux * e; rows.push({ x: x0 + ux * bay / 2 - uz * o, z: z0 + uz * bay / 2 + ux * o, dx: ux, dz: uz, n, bay, h: Math.atan2(nx, nz), some, far: true }); } };
pair(-1256.5, 1310.2, -1238.6, 1364, .04); pair(-1237.7, 1303.1, -1217.3, 1360, .06); pair(-1194.2, 1288.8, -1175, 1337, .12); pair(-1174.7, 1282.9, -1158.8, 1328, .14); pair(-1133, 1280, -1124, 1303, .2); pair(-1116, 1264, -1107, 1291, .2); pair(-1155.6, 1277.6, -1144, 1311, .1, 1.7); pair(-1218, 1297, -1203.6, 1335, .06, 2.4);
// the older lot, its rows bent like a fan round the museum
const fan = (some, gap, sides, ...l) => { for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = i > 1 ? 1.4 / L : 0, v = i < l.length - 1 ? 1 - 1.4 / L : 1, at = t => [a[0] + (b[0] - a[0]) * t + .95, a[1] + (b[1] - a[1]) * t + 1.1]; pair(...at(u), ...at(v), some, gap, 2.7, sides); } }, both = [-1, 1];
fan(.4, 1.1, both, [-797.5, 1211], [-798.5, 1240]); fan(.35, 1.6, both, [-774.5, 1213], [-775.5, 1235], [-781.5, 1259]); fan(.35, 1.2, both, [-752.5, 1211], [-753, 1238], [-760, 1266]); fan(.35, 1.2, both, [-729.5, 1209], [-730, 1240], [-736.5, 1267]); fan(.35, 1.5, both, [-706, 1207], [-708, 1250], [-712, 1274]);
fan(.3, 0, [1], [-829, 1276.2], [-818, 1272], [-806, 1265]); fan(.35, 1, both, [-828, 1297], [-807, 1291], [-791, 1276]); fan(.35, 1.1, both, [-828, 1320], [-803, 1314.5], [-785, 1303], [-771, 1285]); fan(.3, 0, [-1], [-829, 1343], [-803, 1338.3], [-785, 1329.8], [-772, 1320.5]);
pair(-686, 1210, -690, 1262, .4, .4, 2.7); pair(-661, 1207, -662, 1246, .4, .6, 2.7); pair(-639.6, 1207, -640, 1244, .4, .6, 2.7);
pair(-600.6, 1322, -583, 1396, .3, 5, 2.75); pair(-624, 1362, -607, 1424, .15, 0, 2.75);
export const ROCKET_ROWS = rows;

// The panes of the two buildings: there from the start, since the halls behind them ask for them; the shapes follow with the rest.
const glazing = () => ({ mesh: [], mat: new THREE.MeshStandardMaterial({ color: 0x1c242b, roughness: .06, metalness: .6, envMapIntensity: 1.1, side: THREE.DoubleSide, name: 'nocollide' }) }); export const PANES = { pane: glazing(), front: glazing() }; PANES.pane.shut = []; PANES.front.mat.color.set(0x173230);
// One material for two walls, told apart by their colour: pale ribs, and darker raw concrete that was cast between boards: a joint every few metres, the holes of the ties, rain marks that run down.
const OLD_CONCRETE = `if(diffuse.r>.38){float f=abs(fract(vW.x/1.2)-.5),k=clamp(1.-fwidth(vW.x)*2.,0.,1.);diffuseColor.rgb*=1.-.3*k*smoothstep(.3,.5,f);}else if(vW.y>2.){float w=fwidth(vW.x),k=clamp(1.-w*7.,0.,1.),k2=clamp(1.-w*1.2,0.,1.),big=fbm(vW*.17+3.),run=vn(vec2(vW.x*2.7,vW.y*.13));vec2 j=abs(fract(vec2(vW.x/4.6,(vW.y-6.)/3.7)+.5)-.5)*vec2(4.6,3.7),t=abs(fract(vec2(vW.x/1.533,(vW.y-6.)/1.233)+.5)-.5)*vec2(1.533,1.233)-vec2(.7665,.6165);
diffuseColor.rgb*=(.8+.36*big+.08*vn(vW*vec2(1.3,.5)))*(1.-.05*k*step(.95,fract(vW.x/.19)))*(1.-.03*k*(h21(floor(vec2(vW.x/.19,vW.y/3.7+.4)))-.5));
diffuseColor.rgb*=1.-.42*k2*smoothstep(.03+w,.008,j.x);diffuseColor.rgb*=1.-.16*k2*smoothstep(.03+w,.008,j.y);diffuseColor.rgb*=1.-.35*k*smoothstep(.04,.015,length(t));
diffuseColor.rgb*=1.-.32*smoothstep(.45,.95,vn(vec2(vW.x*.31,7.)))*smoothstep(.3,1.,run)*smoothstep(14.5,16.5,vW.y);diffuseColor.rgb*=.82+.18*smoothstep(7.8,9.6,vW.y+big);}`;
// In pieces: whoever calls it goes on after each `yield` when there is time (src/rocket-center/grounds.js).
export function* buildRocketCenter(terrain, o, touch) {
  const L = looks(), S = (color, p) => new THREE.MeshStandardMaterial({ color, roughness: .85, side: THREE.DoubleSide, ...p }), K = new Kit(L), T = new Kit(L), y = (x, z) => terrain.heightAt(x, z), extra = [], say = (t, w, h, at, n, c) => extra.push(sign(t, w, h, at, [at[0] + n[0] * 9, at[1], at[2] + n[1] * 9], c)); L.glass.name = 'nocollide';
  Object.assign(L, { clad: panels(0xbfc3c7), ribs: seams(0x84888f), beton: skin(0xb3a890, 'float a=step(.93,fract(vW.y/1.2)),k=clamp(1.-fwidth(vW.y)*3.,0.,1.);diffuseColor.rgb*=(.84+.3*fbm(vW*.35))*(1.-.18*a*k);'), old: S(0x8f8a80), pale: S(0xd4d8dd), tent: S(0xe9eaec, { roughness: .7 }), brickred: S(0x8d4a3a), tar: S(0x55565a), steel: S(0x8f979c, { roughness: .4, metalness: .6 }), fluted: skin(0xb0a088, OLD_CONCRETE, { roughness: .92, metalness: 0 }), folded: skin(0x9a8467, OLD_CONCRETE, { roughness: .95 }), sand: skin(0xb7a184, 'float a=step(.93,fract(vW.y/1.2)),k=clamp(1.-fwidth(vW.y)*3.,0.,1.);diffuseColor.rgb*=(.84+.3*fbm(vW*.35))*(1.-.18*a*k);'), green: PANES.front.mat, nostepwarm: S(0xc9b59a, { roughness: .95, name: 'nocollide' }), boardred: S(0xb3262b), nostepdark: S(0x6f6a62, { roughness: .95, name: 'nocollide' }), nostep: S(0xb9b1a2, { roughness: .95, name: 'nocollide' }), olive: S(0x4f5638), rust: S(0xc46a24, { roughness: .8 }), pier: S(0xe3dfd6, { roughness: .9 }), kerb: S(0xb7ae9f, { roughness: .95 }), pave: S(0xd2bfa8, { roughness: .95 }), slate: S(0x6e7277, { roughness: .9 }), turf: S(0x38531f, { roughness: 1 }), rail: S(0x2c2f31, { roughness: .5, metalness: .4 }), rail2: S(0xb9bcbd, { roughness: .5 }), whiterail: S(0xe6e6e2, { roughness: .5, name: 'nocollide' }), sailpost: S(0x8b9196, { roughness: .5, metalness: .4 }), table: S(0xb3302b, { roughness: .6 }), table2: S(0x2f5fb0, { roughness: .6 }), brolly: S(0xd8552c, { roughness: .8, name: 'nocollide' }), sail: S(0x8d9196, { roughness: .8 }), bronze: S(0x57534d, { roughness: .5, metalness: .3 }), panel: S(0x2f3338, { roughness: .6 }), shut: S(0x2f3338, { roughness: .6, name: 'nocollide' }), portal: S(0xb01e2c, { roughness: .5 }), orange: S(0xd8512a), blue: S(0x3b4fd0, { emissive: 0x2a3bd0, emissiveIntensity: .5 }), pane: PANES.pane.mat, no: new THREE.MeshBasicMaterial({ visible: false }) });
  { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 64, 64); q.fillStyle = '#000'; for (const [x, y] of [[16, 16], [48, 48]]) { q.beginPath(); q.arc(x, y, 12, 0, 7); q.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12); L.pierced = S(0xa9afb2, { roughness: .45, metalness: .6, alphaMap: t, alphaTest: .45, name: 'nocollide' }); L.flags = skin(0x8d908e, 'vec2 g=abs(fract(vW/1.2)-.5);float k=clamp(1.-fwidth(vW.x)*3.,0.,1.);diffuseColor.rgb*=(.9+.16*h21(floor(vW/1.2)))*(1.-.4*k*step(.488,max(g.x,g.y)));'); L.hedge = skin(0x3f5a2c, 'diffuseColor.rgb*=.6+.8*fbm(vW*9.);'); }      // rails of pierced metal, hedges
  entryLooks(L, S); frontLooks(L, S); L.panelling = S(0xb7a98d, { roughness: .8 }); L.leaf = S(0xbdb8ae, { roughness: .5, metalness: .35, name: 'nocollide' }); const near = [], far = [], groups = [], pads = [];      // pads: round floors one can stand on, [x, z, radius, height]
  // ---- the Saturn V on its plaza
  const sx = -1091, sz = 1342, floor = 5.06 + .1; { const V = moonRocket(sx, floor, sz, touch), base = new THREE.CylinderGeometry(11, 11, .8, 48); base.translate(sx, floor - .4, sz); const disc = new THREE.Mesh(base, paving(0xbab2a3, [sx, sz])); disc.receiveShadow = true; far.push(V.o, disc); groups.push([V.near, sx, sz, touch ? 160 : 420]); pads.push([sx, sz, 11, floor]); }
  yield;
  // ---- Davidson Center: src/rocket-center/davidson.js
  const X = new Kit({}); for (let k = 0; k < 5; k++) X.tube(L.no, sx + (k ? Math.cos(k * D90 + D90 / 2) * 4.62 : 0), floor, sz + (k ? Math.sin(k * D90 + D90 / 2) * 4.62 : 0), 1.9, 1.7, 3, 8);      // the engines stop you
  const pane = buildDavidson(K, T, X, L, y, say);
  yield;
  // ---- the museum: src/rocket-center/museum.js, and beside it what src/rocket-center/frontpieces.js holds
  let front = null; { const r = o.buildings.find(b => b.id === 477340414); if (r) front = buildMuseum(K, T, X, L, r.pts, y, say, extra);
    groups.push(...buildFrontPieces(K, T, X, L, y, say, extra, touch)); }
  yield;
  // ---- the rocket park: the Redstone family upright, Saturn I, the moon crater, rides, lying rockets, the sails and the round tent
  { const list = [], put = (g, x, z, h = 0) => { g.translate(x, y(x, z) + h, z); list.push(g); };
    const marks = []; groups.push(...(yield* buildPark(K, T, X, L, y, list, marks, pads, touch))); extra.push(...marks); yield;

    // the black spy plane at the west end of the lot
    { const x = -1268, z = 1346, g = y(x, z) + 2.2, t = -.32, c = Math.cos(t), s = Math.sin(t), q = (u, v, h) => [x + u * c + v * s, g + h, z - u * s + v * c], f = [[0, -20, .4], [1, -6, 0], [8.4, 5, 0], [8.4, 9.6, 0], [3, 12, 0]], P = []; for (const e of [-1, 1]) for (const h of [0, .35]) { const l = f.map(([u, v]) => q(u * e, v, h)); P.push(l[0], l[1], l[4], l[1], l[2], l[4], l[2], l[3], l[4], q(0, -20, h), l[4], q(0, 12, h)); } list.push(flatGeo(P, 0x1b1c20)); for (const e of [-1, 1]) { const n = lathe([[0, .1], [2, .8, BLACK], [11, .8, BLACK], [12, .5, 0x3b3c3e]], 12); n.rotateX(D90); n.rotateY(-t); const p = q(e * 4.6, -1, .2); n.translate(...p); list.push(n); const w = q(e * 4.6, 9, 1.8); list.push(boxGeo(.14, 2.6, 2.6, ...w, 0x1b1c20, t)); } const b = lathe([[0, .05], [6, .75, BLACK], [30, .8, BLACK], [32, .2, BLACK]], 12); b.rotateX(D90); b.rotateY(t); b.translate(...q(0, -20, .2)); list.push(b); for (const [u, v] of [[0, -8], [2.4, 4], [-2.4, 4]]) K.box(L.steel, ...((p) => [p[0], g - 2.2, p[2]])(q(u, v, 0)), .2, 2.2, .2); }
    const m = new THREE.Mesh(merge(list), paintMat()); m.castShadow = m.receiveShadow = true; near.push(m); }
  yield;
  // ---- the camp's white tents: src/rocket-center/camptent.js
  yield; L.boardblue = S(0x2b4a93, { roughness: .6 }); buildHabitat(K, T, X, L); buildYard(K, T, X, L, y, say);
  // ---- the walk to the front doors: src/rocket-center/rocketentry.js
  const plants = buildEntry(K, T, X, L, y, extra, touch);
  // lamps over the big lots
  if (!touch) for (const [x, z] of [[-1236, 1338], [-1206, 1317], [-1184, 1307], [-1164, 1298], [-1112, 1277], [-768, 1226], [-744, 1234], [-720, 1236], [-697, 1238], [-650, 1226], [-593, 1360]]) { const g = y(x, z); K.tube(L.grey, x, g - .2, z, .12, .08, 10, 6); T.box(L.dark, x, g + 9.7, z, 1.8, .16, .5); }
  terrain.storeys = lobbyY;      // two floors over each other: whoever has a height gets the floor belonging to it
  // where one stands on something built, its height counts, not that of the ground under it: for people, bicycles and whoever is set down there
  { const old = terrain.padAt; terrain.padAt = (x, z) => { const p = old?.(x, z); if (p !== undefined || x < -1270 || x > -780 || z < 1235 || z > 1480) return p; for (const [a, b, r, h] of pads) if ((x - a) ** 2 + (z - b) ** 2 < r * r) return h; return parkY(x, z) ?? davidsonY(x, z) ?? museumY(x, z); }; }
  yield; const under = buildUnder(terrain, L, say);
  yield; under.push(...buildCourt(terrain, L, say));
  yield; const solid = K.build();
  yield; const hard = X.build(), glass = pane.build([L.pane]), wing = front?.build([L.green]), small = T.build([L.glass]);
  for (const e of extra) small.add(e); for (const m of near) solid.add(m); for (const m of [...hard.children, ...(X.hulls || [])]) { m.castShadow = m.receiveShadow = false; solid.add(m); } for (const g of [glass, wing]) if (g) for (const m of [...g.children]) solid.add(m);
  for (const m of solid.children) { for (const k in PANES) if (m.material === PANES[k].mat) PANES[k].mesh.push(m); if (m.material === L.shut) PANES.pane.shut.push(m); }
  groups.push([plants, -880, 1248, touch ? 90 : 160], [solid, -1000, 1370, 1250], [small, -1000, 1370, 700]);
  const big = new THREE.Group(); for (const m of far) big.add(m);
  groups.push([big, sx, sz, 1e9], ...under);
  for (const part of [buildMilitary, buildRides, buildShuttlePark, buildMilitaryRow]) { yield; groups.push(...part(terrain, L, touch)); }
  return groups;
}
