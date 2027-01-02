import * as THREE from 'three';
import { letgo } from '../../render/letgo.js';
import { Terrain } from '../../world/terrain.js';
import { ROWS } from '../../vehicles/traffic.js';
import { buildGrass } from '../../world/nature.js';
import { Kit, looks, treeBlocks, within } from './outer.js';
import { addTurnLane } from '../../roads/turnlanes.js';
import { buildLanding, LANDING_ROWS, LANDING_WALKS, LANDING_PAVED, LANDING_STUBS, LANDING_BEDS, landingBuildings, nosed, LANDING_PLACES } from './landing.js';
import { buildTown, TOWN_PLACES, TOWN_ROWS } from './westtown.js';
import { lenses } from '../../roads/townlights.js';
import { atExit, LANE, POND, RAILWALK, paintExit, exitIslands } from '../highway/pikeexit.js';
import { atSouth, onEase, inTheWay, southLook, southRoads, southGround, paintSouth, bridgeWalks, SOUTH_MEDIAN, SOUTH_ARMS } from '../highway/pikesouth.js';
import { atWynn, WYNN_ISLANDS, WYNN_PATHS, paintWynn, wynnSignals, arms } from './wynn.js';
import { byHand, layPike, paintPike, pikeGround, pikePockets, pikeSeam } from '../highway/pikelanes.js';
import { wearGround, fade, buildLandingRoad, GRASS, ROBIN, WIDE, LANES } from './landingroad.js';
import { landingTrees, landingEvergreens, inLanding, LEAN, EVERGREENS } from './westwoods.js';
import { HALL_PLACES } from '../rocket-center/rockethall.js';
import { davidsonGround } from '../rocket-center/davidson.js';
import { LOBBY_PAVED } from '../rocket-center/lobbyplan.js';
import { museumGround } from '../rocket-center/museum.js';
import { wearPark, inPark } from '../rocket-center/parkwear.js';
import { parkGround, FLAT as PLATFORM, PARK_BEDS, PARK_ROAD, PARK_EDGE, PARK_ISLE, PARK_WALKS } from '../rocket-center/rocketpark.js';
import { openTile, BLOCKS } from '../rocket-center/parkground.js';
import { SHUTTLE_BEDS, SHUTTLE_WALKS } from '../rocket-center/shuttlepark.js';
import { look } from '../rocket-center/detail.js';
import { ENTRY_WALK, ENTRY_TREES, inEntry } from '../rocket-center/rocketentry.js';
import { frontGone, driveKerbs, newDrive, DRIVE } from '../rocket-center/frontpieces.js';
import { treesBit } from '../../world/realtrees.js';
import { wornDecks } from '../campus/sparkman.js';
import { ROCKET_PLACES, ROCKET_ROWS } from '../rocket-center/rocketcenter.js';
import { straighten, middleWall, FIFTH } from '../highway/middlewall.js';

// The town west and south-west of Technology Hall: Technology Drive, Wynn Drive and Old Madison Pike to Huntsville Landing, Robinhood Lane and the
// Rocket Center. Grounds of their own beside the old map, as in ufcmap.js: fine where one walks (2 m), coarse elsewhere (4 m). Data: tools/build_west.py.
export const WEST_IDS = [], WEST_PLACES = [...LANDING_PLACES, ...TOWN_PLACES, ...ROCKET_PLACES, ...HALL_PLACES];
const pairs = f => { const out = []; for (let i = 0; i < f.length; i += 2) out.push([f[i] / 10, f[i + 1] / 10]); return out; }, FOOT = ['footway', 'cycleway', 'steps'];
// Ways on foot the map does not have: along the verge of Technology Drive, over the side streets, and up Robinhood Lane. Nothing is painted for them.
const LINKS = [[[-262, 411.4], [-300, 401.6], [-352, 407], [-398, 416.4], [-436, 424.4], [-470, 431], [-560, 451], [-640, 469], [-730, 490], [-800, 506], [-830, 514], [-829, 560], [-821.6, 622]], [[-1327.6, 1103.8], [-1331.5, 1090], [-1329.4, 1070], [-1328.2, 1059.4], [-1327.4, 1053], [-1325.2, 1047], [-1324.8, 1041], [-1323.4, 1027.5], [-1316.8, 1027.4]], [[-866.4, 1205.4], [-830, 1201.5], [-782, 1192.4]], [[-753.4, 1281.4], [-753.2, 1287.4]],
  [[-1319.1, 1124.6], [-1320.6, 1138], [-1323, 1156], [-1333.6, 1160.4], [-1340.4, 1161]], [[-1058.6, 1309.6], [-1057.5, 1322], [-1059, 1345], [-1052, 1374], [-1047, 1389], [-1050, 1400], [-1062, 1400.6], [-1070.4, 1399.4]], [[-982.1, 1385.4], [-982.1, 1396.2]], [[-693, 1339.3], [-707.8, 1330.9]], [[-616.3, 1195.2], [-618.8, 1187.5]]];

// Even roofs in the scan that are no houses: canopies, trailers, and what the files beside this one build by hand.
const NOHOMES = [[-1318, 1040, -1262, 1102], [-1476, 1056, -1330, 1102], [-1480, 790, -1392, 1058], [-1380, 1130, -1230, 1200], [-1290, 1240, -590, 1480]];
// Distance to a line; and mapped paths that touch or cross without a common point get one, or nobody could turn from one into the other.
const foot = (a, b, x, z) => { const u = b[0] - a[0], v = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))), p = [a[0] + u * t, a[1] + v * t]; return [Math.hypot(p[0] - x, p[1] - z), p, t]; }, near = (l, x, z) => { let d = 1e9; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; if (Math.min(a[0], b[0]) - x > 12 || x - Math.max(a[0], b[0]) > 12 || Math.min(a[1], b[1]) - z > 12 || z - Math.max(a[1], b[1]) > 12) continue; d = Math.min(d, foot(a, b, x, z)[0]); } return d; };
const boxOf = l => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const p of l) { if (p[0] < a) a = p[0]; if (p[0] > c) c = p[0]; if (p[1] < b) b = p[1]; if (p[1] > d) d = p[1]; } return [a, b, c, d]; };
function knit(ways) {
  const B = new Map(ways.map(r => [r, boxOf(r.pts)]));      // most ways are nowhere near each other
  const key = p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`, put = (r, i, p) => { if (key(r.pts[i - 1]) !== key(p) && key(r.pts[i]) !== key(p)) r.pts.splice(i, 0, p); };
  for (const r of ways) for (const s of ways) { if (r.id >= s.id) continue; { const p = B.get(r), q = B.get(s); if (p[0] > q[2] + 1 || q[0] > p[2] + 1 || p[1] > q[3] + 1 || q[1] > p[3] + 1) continue; } for (let i = 1; i < r.pts.length; i++) for (let j = 1; j < s.pts.length; j++) { const [a, b, c, d] = [r.pts[i - 1], r.pts[i], s.pts[j - 1], s.pts[j]]; if (Math.max(a[0], b[0]) < Math.min(c[0], d[0]) || Math.max(c[0], d[0]) < Math.min(a[0], b[0]) || Math.max(a[1], b[1]) < Math.min(c[1], d[1]) || Math.max(c[1], d[1]) < Math.min(a[1], b[1])) continue; const ux = b[0] - a[0], uz = b[1] - a[1], vx = d[0] - c[0], vz = d[1] - c[1], q = ux * vz - uz * vx; if (Math.abs(q) < 1e-6) continue; const t = ((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / q, k = ((c[0] - a[0]) * uz - (c[1] - a[1]) * ux) / q; if (t < 0 || t > 1 || k < 0 || k > 1) continue; const p = [+(a[0] + ux * t).toFixed(1), +(a[1] + uz * t).toFixed(1)]; put(r, i, p); put(s, j, p); } }
  const n = new Map(); for (const r of ways) for (const k of new Set(r.pts.map(key))) n.set(k, (n.get(k) || 0) + 1);
  for (const r of ways) for (const e of [0, r.pts.length - 1]) { const p = r.pts[e]; if (n.get(key(p)) > 1) continue; let m = 3.6, at = null; for (const s of ways) if (s !== r && p[0] > B.get(s)[0] - 5 && p[0] < B.get(s)[2] + 5 && p[1] > B.get(s)[1] - 5 && p[1] < B.get(s)[3] + 5) for (let j = 1; j < s.pts.length; j++) { const f = foot(s.pts[j - 1], s.pts[j], p[0], p[1]); if (f[0] < m) { m = f[0]; at = [s, j, f[1]]; } } if (at) { const q = at[2].map(v => +v.toFixed(1)); put(at[0], at[1], q); if (e) r.pts.push(q); else r.pts.unshift(q); B.set(r, boxOf(r.pts)); } }
}
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function heights(p) {
  const n = p.nx * p.nz, b = new Uint8Array(await new Response(new Blob([bytes(p.h)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), k = new Int32Array(n), h = new Float32Array(n);
  for (let j = 0, i = 0; j < p.nz; j++) for (let x = 0; x < p.nx; x++, i++) { const v = b[i] | b[n + i] << 8, d = v >>> 1 ^ -(v & 1), a = x ? k[i - 1] : 0, c = j ? k[i - p.nx] : 0; k[i] = d + a + c - (x && j ? k[i - p.nx - 1] : 0); h[i] = k[i] / 50; } return h;
}

export async function openWest(world, o) {
  for (const l of [o.roads, o.parking]) for (const r of l) if (typeof r.pts[0] === 'number') r.pts = pairs(r.pts); o.rails = o.rails.map(pairs); o.trees = Array.from({ length: o.trees.length / 4 }, (_, i) => o.trees.slice(i * 4, i * 4 + 4).map(v => v / 10));
  { const r = o.roads.find(r => r.id === 7819429); r.pts = [...r.pts.filter(p => p[1] > 1100), [-1318, 1096], [-1317.7, 1085], [-1317.4, 1072], ...ROBIN.map(p => [...p]), ...r.pts.filter(p => p[1] < 812)]; }
  straighten(o.roads); layPike(o.roads); o.homes = o.homes.filter(([x, z]) => !NOHOMES.some(([a, b, c, d]) => x > a && x < c && z > b && z < d)); o.ends = []; for (const r of o.roads) { r.lines = true; if (r.kind.startsWith('motorway')) r.fast = true; for (const e of [0, r.pts.length - 1]) for (const q of world.roads) for (const f of [0, -1]) { const p = q.pts.at(f); if (Math.hypot(p[0] + .9 - r.pts[e][0], p[1] + 1.1 - r.pts[e][1]) < .2) o.ends.push([r, e, q.id, f]); } }
  [...LINKS.map(pts => ({ pts, w: 1.5, bare: true })), ...LANDING_WALKS.map(pts => ({ pts, w: 1.4 }))].forEach((r, i) => o.roads.push({ id: -7000 - i, kind: 'footway', ...r }));
  southRoads(world, o.roads); knit(o.roads.filter(r => FOOT.includes(r.kind))); const boxes = o.roads.map(r => boxOf(r.pts)); o.trees = o.trees.filter(t => !o.roads.some((r, i) => t[0] > boxes[i][0] - 12.1 && t[0] < boxes[i][2] + 12.1 && t[1] > boxes[i][1] - 12.1 && t[1] < boxes[i][3] + 12.1 && near(r.pts, t[0], t[1]) < (FOOT.includes(r.kind) ? .95 : r.w / 2 + .8)));
  o.trees = o.trees.filter(t => !inTheWay(t) && !frontGone(t)); o.trees.push(LEAN, ...ENTRY_TREES); o.own = [...o.buildings]; const flats = landingBuildings(); world.buildings.push(...o.buildings, ...flats); WEST_IDS.push(...o.buildings.map(b => b.id), ...flats.map(b => b.id)); world.roads.push(...o.roads); o.rows = [...LANDING_ROWS, ...TOWN_ROWS, ...ROCKET_ROWS]; o.stand = [...LANDING_ROWS.map(nosed), ...TOWN_ROWS, ...ROCKET_ROWS]; ROWS.push(...o.stand); o.trees = o.trees.filter(t => !o.rows.some(r => { const x = t[0] - r.x, z = t[1] - r.z, u = x * r.dx + z * r.dz; return u > -r.bay * .6 && u < r.bay * (r.n - .4) && Math.abs(x * r.dz - z * r.dx) < 3.2; }));
  const ring = f => { const out = []; for (let i = 0, x = 0, z = 0; i < f.length; i += 2) out.push([(x += f[i]) / 10, (z += f[i + 1]) / 10]); return out; }, box = l => [0, 1].flatMap(k => [Math.min(...l.map(p => p[k])), Math.max(...l.map(p => p[k]))]); o.pave = o.pave.map(l => l.map(q => { const rings = q.map(ring); return { rings, box: box(rings[0]) }; })); newDrive(o.pave);
  // The drive south of the lights of Robinhood Lane: the map has a bulge of grass in it that is not there (aerial picture of 2026)
  { const r = o.pave[0].flatMap(a => a.rings).find(r => r.some(p => Math.hypot(p[0] + 1321.6, p[1] - 1135.5) < .3)), out = p => p[0] > -1324.6 && p[1] > 1130 && p[1] < 1137; if (r) { const i = r.findIndex(out), j = r.findLastIndex(out); r.splice(i, j - i + 1, [-1325, 1131], [-1324.7, 1135], [-1324.4, 1137.2]); } }
  driveKerbs(o.pave[0].flatMap(a => a.rings));
  await Promise.all(o.parts.map(async p => { p.H = await heights(p); davidsonGround(p); museumGround(p); parkGround(p); })); await openTile(o, heights); world.buildings.push(...BLOCKS); WEST_IDS.push(...BLOCKS.map(b => b.id)); return o;
}

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const strip = (a, b, w) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / L * w, z = (b[0] - a[0]) / L * w; return [[a[0] + x, a[1] + z], [b[0] + x, b[1] + z], [b[0] - x, b[1] - z], [a[0] - x, a[1] - z]]; };
function pictures(o, p, dots) {
  const W = (p.nx - 1) * p.cell, H = (p.nz - 1) * p.cell, path = (q, l) => { q.beginPath(); l.forEach(([x, z], i) => q[i ? 'lineTo' : 'moveTo'](x, z)); }, place = q => { q.scale(q.canvas.width / W, q.canvas.height / H); q.translate(-p.x0, -p.z0); q.lineCap = q.lineJoin = 'round'; };
  const [land, q] = canvas(dots, dots); q.fillStyle = '#000'; q.fillRect(0, 0, dots, dots); q.save(); place(q); const fill = (l, c) => { q.fillStyle = c; for (const a of l) { path(q, a); q.fill(); } }, line = (l, w, c) => { q.strokeStyle = c; q.lineWidth = w; for (const a of l) { path(q, a); q.stroke(); } };
  // walks, then the asphalt over them with a pale kerb all along, islands left out: outlines, so the edges are as clean as on campus
  const spread = (l, f) => { for (const a of l) { if (a.box[0] > p.x0 + W + 2 || a.box[1] < p.x0 - 2 || a.box[2] > p.z0 + H + 2 || a.box[3] < p.z0 - 2) continue; q.beginPath(); for (const r of a.rings) { r.forEach(([x, z], i) => q[i ? 'lineTo' : 'moveTo'](x, z)); q.closePath(); } f(); } }, stalls = (w, c) => { q.strokeStyle = c; q.lineCap = 'butt'; q.lineWidth = w; for (const r of o.rows) { const e = (w - 6.8) / 2 / r.bay; path(q, [[r.x - r.dx * r.bay * (.55 + e), r.z - r.dz * r.bay * (.55 + e)], [r.x + r.dx * r.bay * (r.n - .45 + e), r.z + r.dz * r.bay * (r.n - .45 + e)]]); q.stroke(); } q.lineCap = 'round'; }, flat = p.x0 < -1200 && p.z0 > 700 && p.z0 < 800;
  q.fillStyle = '#0f0'; spread(o.pave[1], () => q.fill('evenodd')); if (flat) { fill(LANDING_PAVED, '#0f0'); line(LANDING_WALKS, 1.4, '#0f0'); }
  q.strokeStyle = '#0f0'; q.lineWidth = .5; { const [x0, x1, z0, z1] = DRIVE, near = p.x0 < x1 && p.x0 + W > x0 && p.z0 < z1 && p.z0 + H > z0; if (near) { q.save(); q.beginPath(); q.rect(p.x0 - 9, p.z0 - 9, W + 18, H + 18); q.rect(x0, z0, x1 - x0, z1 - z0); q.clip('evenodd'); } spread(o.pave[0], () => q.stroke()); if (near) q.restore(); } stalls(7.3, '#0f0'); if (flat) { q.lineWidth = .5; for (const l of LANES) { path(q, l); q.stroke(); } } q.fillStyle = '#f00'; spread(o.pave[0], () => q.fill('evenodd')); stalls(6.8, '#f00'); if (flat) fill([...WIDE, ...LANES], '#f00'); line([[[-777, 893], [-768, 914], [-760, 936]]], 7, '#f00'); pikeGround(q, () => spread(o.pave[1], () => q.fill('evenodd'))); q.strokeStyle = '#0f0'; q.lineWidth = .4; for (const l of WYNN_ISLANDS) { path(q, l); q.closePath(); q.fillStyle = '#000'; q.fill(); q.stroke(); } pikeSeam(q); line(WYNN_PATHS, 1.5, '#0f0'); line(LANE, 6.4, '#f00'); fill(POND, '#000'); line(RAILWALK, 1.4, '#0f0'); if (p.x0 < -850 && p.x0 + W > -930 && p.z0 < 1260 && p.z0 + H > 1245) { q.globalCompositeOperation = 'lighter'; for (const [x, z, , R] of o.trees.filter(inEntry)) { const g = q.createRadialGradient(x, z, 0, x, z, R * 1.25); g.addColorStop(0, '#00f'); g.addColorStop(.45, '#00d'); g.addColorStop(1, '#000'); q.fillStyle = g; q.beginPath(); q.arc(x, z, R * 1.25, 0, 6.3); q.fill(); } q.globalCompositeOperation = 'source-over';      /* bare earth under the trees before the front doors */ fill([...ENTRY_WALK, PLATFORM], '#0f0'); fill(PARK_BEDS, '#00f'); fill(SHUTTLE_BEDS, '#0f0'); fill([PARK_ROAD, ...PARK_EDGE], '#f00'); fill([PARK_ISLE], '#000'); fill([...PARK_WALKS, ...SHUTTLE_WALKS], '#0f0'); } southGround(q); (p.paint || p.over)?.(q);      // bays long enough for a pickup, and one mask dot more
 
  if (p.x0 < -1100 && p.z0 + H > 1360) fill(LOBBY_PAVED, '#0f0');
  if (flat) {
    fill(GRASS, '#000');
    const im = q.getImageData(0, 0, dots, dots).data, red = (x, z) => im[(Math.floor((z - p.z0) / H * dots) * dots + Math.floor((x - p.x0) / W * dots)) * 4] > 120;
    line(LANDING_STUBS.map(([x, z, nx, nz, max]) => { let d = 1; while (d < max && !red(x + nx * (d + .3), z + nz * (d + .3))) d += .2; return [[x, z], [x + nx * d, z + nz * d]]; }), 1.5, '#0f0');      // from every stoop to the walk or the kerb
  } q.restore();
  const [air, a] = canvas(Math.round(W * .9), Math.round(H * .9)); a.fillStyle = '#5d6b45'; a.fillRect(0, 0, air.width, air.height); let s = 13; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < W * H / 260; i++) { a.fillStyle = r() < .5 ? '#7a80551c' : '#3f55301c'; a.beginPath(); a.ellipse(r() * air.width, r() * air.height, 5 + r() * 25, 4 + r() * 15, r() * 3, 0, 6.3); a.fill(); }
  const [ink, k] = canvas(air.width, air.height); k.drawImage(land, 0, 0, air.width, air.height); const im = k.getImageData(0, 0, air.width, air.height), d = im.data; for (let i = 0; i < d.length; i += 4) { const m = Math.max(d[i], d[i + 1]), g = d[i + 1] > d[i]; d[i] = g ? 201 : 112; d[i + 1] = g ? 194 : 114; d[i + 2] = g ? 178 : 116; d[i + 3] = m; } k.putImageData(im, 0, 0); a.drawImage(ink, 0, 0);
  place(a); a.fillStyle = '#33472a'; for (const [x, z, , R] of o.trees) if (x > p.x0 - 9 && x < p.x0 + W + 9 && z > p.z0 - 9 && z < p.z0 + H + 9) { a.beginPath(); a.arc(x, z, R, 0, 6.3); a.fill(); } a.fillStyle = '#c4c4be'; for (const b of o.own) { path(a, b.pts); a.fill(); } a.fillStyle = '#8a7160'; for (const b of landingBuildings()) { path(a, b.pts); a.fill(); } a.fillStyle = '#8d8a86'; for (const [x, z, L, B, t] of o.homes) { a.save(); a.translate(x, z); a.rotate(t); a.fillRect(-L / 2, -B / 2, L, B); a.restore(); } return [land, air];
}

// The two bridges of Old Madison Pike, over the railway and over the interstate. The height is a surface fitted to the scan.
const at = d => (x, z) => { const X = (x - d.at[0]) / 30, Z = (z - d.at[1]) / 30, c = d.co; let k = 0, y = 0; for (let i = 0, a = 1; i < 4; i++, a *= X) for (let j = 0, b = a; j < 4 - i; j++, b *= Z) y += c[k++] * b; return y; };
let spans = [];
const deckAt = (x, z) => { if (x < -400 || x > -308 || z < 880 || z > 1075) return undefined; for (const d of spans) if (within(d.pts, x, z)) return d.y(x, z); };

export function joinWest(terrain, world, o, touch) {
  // streets meet where they met before newLanes() moved the old ones onto their paint
  const by = id => world.roads.find(r => r.id === id); for (const r of [384343740]) for (const p of by(r).pts) if (p[0] < -452) { p[0] += .9; p[1] += 1.1; } for (const [r, e, id, f] of o.ends) { const q = by(id); if (q) r.pts[e] = [...q.pts.at(f)]; }
  world.litter = [...(world.litter || [])]; const rails = o.rails.flatMap(l => l.slice(1).map((b, i) => ({ pts: strip(l[i], b, 2.1) })));
  const parts = o.parts.map(p => { const fine = p.cell === 2 && p.x0 < -1200, dots = p.paint ? 1024 : touch ? fine ? 2048 : 1024 : fine ? 2560 : p.cell === 2 ? 1280 : 2048, [land, air] = pictures(o, p, dots), t = letgo(new THREE.CanvasTexture(air)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4;
    const T = new Terrain({ ...world, grid: { x0: p.x0, z0: p.z0, nx: p.nx, nz: p.nz, cell: p.cell }, dots, roads: [], parking: [], cleared: [], tarmac: [], islands: [], lawn: [], paved: [], litter: fine ? [...rails, ...LANDING_BEDS] : rails }, p.H, t, land); T.air = air; T.west = !p.paint; T.under = p.under; if (fine && T.on(-1400, 950)) wearGround(T); p.H = null; return T; });
  const known = new Map(), each = (T, f) => { const { nx, nz, x0, z0, cell } = T.g; for (let i = 0; i < nx; i++) for (const j of [0, nz - 1]) f(j * nx + i, x0 + i * cell, z0 + j * cell); for (let j = 1; j < nz - 1; j++) for (const i of [0, nx - 1]) f(j * nx + i, x0 + i * cell, z0 + j * cell); };
  for (const T of [terrain, ...parts]) { const n = T.mesh.geometry.attributes.normal; each(T, (k, x, z) => { const key = x * 4096 + z, v = known.get(key); if (v) n.setXYZ(k, ...v); else known.set(key, [n.getX(k), n.getY(k), n.getZ(k)]); }); }
  terrain.join([...(terrain.more || []), ...parts]);
  southLook(terrain); wearPark(terrain, touch); spans = o.decks.map(d => ({ ...d, y: at(d) })); const D = terrain.deck, old = D.heightAt.bind(D); D.heightAt = (x, z) => x < -300 && z > 870 ? deckAt(x, z) : old(x, z);
  for (const k of ['tar', 'paved']) { const f = terrain[k].bind(terrain); terrain[k] = (x, z) => deckAt(x, z) !== undefined || f(x, z); }
  // lanes for turning left, beside the median, before Wynn Drive and at both ends of it
  const lane = (l, way) => addTurnLane(world, l.map(p => p.slice(0, 2)), l.map(p => p.slice(2)), way); lane([[-856, 494, -853.5, 497.4], [-800, 482.6, -799.2, 486], [-760, 473.6, -759.2, 477]], [-.97, .2]); pikePockets((a, b, way) => addTurnLane(world, a, b, way));
  return parts;
}

// Lines on the streets, laid on the ground or on the bridge under them. White and yellow, in one mesh.
const Y = [.72, .47, .06], WHITE = [.76, .76, .72];
function* paint(terrain, world, o) {
  const pos = [], col = [], idx = [], roads = o.roads.filter(r => !FOOT.includes(r.kind)), big = [...roads, ...world.roads.filter(r => [384343740, 384343734].includes(r.id))].filter(r => r.kind !== 'service'), cells = new Map(), key = (i, j) => i * 4096 + j;
  for (const r of big) for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 4) || 1; for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, c = key(Math.floor(x / 16), Math.floor(z / 16)); if (!cells.has(c)) cells.set(c, []); cells.get(c).push([x, z, r, (b[0] - a[0]) / (L || 1), (b[1] - a[1]) / (L || 1)]); } }
  // no lines where another street crosses or runs in
  const crossed = (x, z, { id }, ux, uz) => { const i = Math.floor(x / 16), j = Math.floor(z / 16); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const [X, Z, q, vx, vz] of cells.get(key(i + a, j + b)) || []) if (q.id !== id && Math.abs(ux * vz - uz * vx) > .5 && Math.hypot(X - x, Z - z) < q.w / 2 + 2.6) return true; return false; };
  const line = (r, off, c, dash = 0, w = .07) => { let run = 0, last = -1; for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) continue; const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, n = Math.ceil(L / (dash === 2 ? .6 : 1.5));
    for (let k = 0; k <= n; k++) { const s = L * k / n, x = a[0] + ux * s - uz * off, z = a[1] + uz * s + ux * off; if (dash && (dash === 2 ? (run + s) % 3.7 > 1 : (run + s) % 12 > 3) || !terrain.inside(x, z, 1) || crossed(a[0] + ux * s, a[1] + uz * s, r, ux, uz) || !terrain.tar(x, z) || byHand(r, x) || atWynn(x, z) || atExit(x, z) || atSouth(x, z) || onEase(x, z)) { last = -1; continue; } const m = pos.length / 3; for (const t of [-w, w]) { const X = x - uz * t, Z = z + ux * t; pos.push(X, terrain.floorAt(X, Z) + .02, Z); col.push(...c); } if (last >= 0) idx.push(last, m, last + 1, last + 1, m, m + 1); last = m; } run += L; } };
  const twin = r => { line(r, .16, Y); line(r, -.16, Y); };
  for (const r of roads) { yield; if (r.kind === 'motorway') { for (const o of [-3.6, 0, 3.6]) line(r, o, WHITE, 1); line(r, -7.3, Y); const w = { ...r, pts: r.pts.filter(p => p[0] < FIFTH) }, e = { ...r, pts: r.pts.filter(p => p[0] >= FIFTH) }; line(w, 7.3, WHITE, 2); line(w, 10.95, WHITE); line(e, 7.3, WHITE); } else if (r.kind === 'motorway_link') { line(r, -r.w / 2 + .5, Y); line(r, r.w / 2 - .5, WHITE); } else if (r.kind === 'service') continue; else if (r.mid && r.w > 15) { for (const s of [-1, 1]) { line(r, 1.8 * s, Y); line(r, 5.4 * s, WHITE, 1); line(r, 9.1 * s, WHITE); } } else if (r.one && r.w > 7) { line(r, 0, WHITE, 1); line(r, -3.7, Y); line(r, 3.7, WHITE); } else if (r.kind === 'unclassified' && !r.one) { twin(r); for (const s of [-1, 1]) line(r, s * (r.w / 2 - .3), WHITE); } else if (r.id === 7819429 || r.id === 1463641611) twin(r); }
  // crosswalks: ladders at the lights
  const bar = (a, b, w) => { const m = pos.length / 3; for (const [x, z] of strip(a, b, w)) { pos.push(x, terrain.floorAt(x, z) + .022, z); col.push(...WHITE); } idx.push(m, m + 1, m + 2, m, m + 2, m + 3); };
  for (const [a, b] of [[[-1330, 1103.6], [-1313.6, 1104]], [[-1329.4, 1106], [-1329.8, 1121]], [[-1327.6, 1123.8], [-1315, 1124]], [[-1534, 1104.9], [-1529.6, 1119.6]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / L, z = (b[1] - a[1]) / L; for (let s = .5; s < L; s += 1.3) { const X = a[0] + x * s, Z = a[1] + z * s; bar([X - z * 1.25, Z + x * 1.25], [X + z * 1.25, Z - x * 1.25], .3); } }
  // at Robinhood Lane, and at the lights west of it, each has a line along both sides
  for (const [a, b] of [[[-1330, 1103.6], [-1313.6, 1104]], [[-1329.4, 1106], [-1329.8, 1121]], [[-1327.6, 1123.8], [-1315, 1124]], [[-1534, 1104.9], [-1529.6, 1119.6]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / L, z = (b[1] - a[1]) / L; for (const e of [-1.4, 1.4]) for (let s = 0; s < L; s += 2) { const t = Math.min(L, s + 2); bar([a[0] + x * s - z * e, a[1] + z * s + x * e], [a[0] + x * t - z * e, a[1] + z * t + x * e], .13); } }
  // Robinhood Lane before the lights: a lane to turn left, and one for straight on and right, with a line to stop at
  const shape = (l, c = WHITE) => { const m = pos.length / 3; for (const [x, z] of l) { pos.push(x, terrain.floorAt(x, z) + .022, z); col.push(...c); } for (let i = 2; i < l.length; i++) idx.push(m, m + i - 1, m + i); }, trace = (l, w, c) => { for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 1.5), at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let k = 0; k < n; k++) shape(strip(at(k / n), at((k + 1) / n), w), c); } };
  yield; paintWynn(trace, shape, Y); yield; paintExit(trace, Y); yield; paintPike(trace, shape, Y); yield;
  trace([[-1321, 1066], [-1321.2, 1082], [-1321.4, 1100.4]], .06); trace([[-1326, 1100.6], [-1318.6, 1100.7]], .2);
  trace([[-1320.4, 1077], [-1320.35, 1078], [-1320.1, 1078.7], [-1319.7, 1079]], .1); shape([[-1319.7, 1078.4], [-1318.9, 1079.1], [-1319.7, 1079.7]]);
  trace([[-1322.4, 1077], [-1322.5, 1080.2]], .1); shape([[-1323, 1080.2], [-1322, 1080.2], [-1322.5, 1081.4]]); trace([[-1322.45, 1077.8], [-1322.7, 1078.4], [-1323.2, 1078.6]], .1); shape([[-1323.2, 1078], [-1323.2, 1079.2], [-1324, 1078.6]]);
  // the lights west of Huntsville Landing: where one stops, the lane to turn left, and the two lanes of the side street
  trace([[-1510.1, 1104.8], [-1510, 1114.1]], .2); trace([[-1535.5, 1110.3], [-1535.5, 1119.3]], .2); trace([[-1527, 1086], [-1527, 1098.5]], .07);
  trace([[-1499.3, 1111.4], [-1500.6, 1111.6], [-1501.4, 1112.1], [-1501.7, 1112.9]], .1); shape([[-1502.3, 1112.8], [-1501.1, 1113], [-1501.8, 1114]]);
  // bays run through the usual mesh in bays.js
  yield; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, fade(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, name: 'nocollide' }), .42)); m.receiveShadow = true; m.name = 'street lines west'; return m;
}

// Decks, parapets, fascias, piers and the fence along the walks.
function bridges(terrain) {
  const L = looks(), K = new Kit(L), SIDES = [[1, 2, 3, 4, 9, 10, 11, 12, 13], [1, 3]]; L.road = new THREE.MeshStandardMaterial({ color: 0x5d5d5b, roughness: .92 }); L.conc = new THREE.MeshStandardMaterial({ color: 0xb3aea2, roughness: .9, side: THREE.DoubleSide });
  spans.forEach((d, k) => { const P = d.pts, tri = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(...p)), []), pos = [], cut = (a, b, c, n) => { const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], l = [[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1])), i = l.indexOf(Math.max(...l)); if (l[i] < 5 || !n) { const s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); for (const p of s > 0 ? [a, c, b] : [a, b, c]) pos.push(p[0], d.y(...p), p[1]); return; } const [p, q, r] = [[a, b, c], [b, c, a], [c, a, b]][i], o = m(p, q); cut(p, o, r, n - 1); cut(o, q, r, n - 1); };
    for (const [a, b, c] of tri) cut(P[a], P[b], P[c], 12); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); K.put(L.road, g); const under = g.clone(), a = under.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) - .95); L.under ||= new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: .95, side: THREE.DoubleSide, name: 'nocollide' }); K.put(L.under, under);
    for (const i of SIDES[k]) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 5)), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; for (let j = 0; j < n; j++) { const s = l * j / n, e = l * (j + 1) / n, A = [a[0] + ux * s, a[1] + uz * s], B = [a[0] + ux * e, a[1] + uz * e], ya = d.y(...A), yb = d.y(...B); for (const o of [0, .3]) { const f = p => [p[0] - uz * o, p[1] + ux * o]; const [u, v] = [f(A), f(B)]; K.quad(L.conc, [[u[0], ya - 1.1, u[1]], [v[0], yb - 1.1, v[1]], [v[0], yb + .82, v[1]], [u[0], ya + .82, u[1]]]); } K.quad(L.conc, [[A[0], ya + .82, A[1]], [B[0], yb + .82, B[1]], [B[0] - uz * .3, yb + .82, B[1] + ux * .3], [A[0] - uz * .3, ya + .82, A[1] + ux * .3]]); K.bar(L.grey, [A[0] - uz * .15, ya + .8, A[1] + ux * .15], [A[0] - uz * .15, ya + 2, A[1] + ux * .15], .07); K.bar(L.grey, [A[0] - uz * .15, ya + 2, A[1] + ux * .15], [B[0] - uz * .15, yb + 2, B[1] + ux * .15], .06); K.bar(L.grey, [A[0] - uz * .15, ya + 1.4, A[1] + ux * .15], [B[0] - uz * .15, yb + 1.4, B[1] + ux * .15], .04); } }
    // piers: in the middle of the interstate, and on both banks of the railway
    for (const [x, z, w, h] of k ? [[-335, 1040, 21, -1.24]] : [[-376, 903.5, 24, -1.1], [-366, 925, 20, -1.25]]) { const c = Math.cos(h + Math.PI / 2 + .15), s = Math.sin(h + Math.PI / 2 + .15); for (let i = 0; i < 4; i++) { const t = (i / 3 - .5) * w * .86, X = x + c * t, Z = z + s * t, y = terrain.heightAt(X, Z); if (deckAt(X, Z) !== undefined) K.tube(L.conc, X, y - .3, Z, .5, .5, d.y(X, Z) - .9 - y + .3, 10); } }
    // the slopes under the ends
    for (const [i, j] of k ? [[0, 1], [2, 3]] : [[0, 1], [6, 8]]) { const a = P[i], b = P[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 4); for (let s = 0; s < n; s++) { const A = [a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n], B = [a[0] + (b[0] - a[0]) * (s + 1) / n, a[1] + (b[1] - a[1]) * (s + 1) / n]; K.quad(L.conc, [[A[0], d.y(...A) - 6, A[1]], [B[0], d.y(...B) - 6, B[1]], [B[0], d.y(...B) - .02, B[1]], [A[0], d.y(...A) - .02, A[1]]]); } }
  }); return K.build();
}

// Rails and sleepers on their bed; lights at the crossings (those at Robinhood Lane and at the next one west hang on wires, westcorner.js) (townlights.js says when they change).
function* furniture(terrain, world, o) {
  const L = looks(), K = new Kit(L); L.steel = new THREE.MeshStandardMaterial({ color: 0x6e5a4c, roughness: .6, metalness: .5, name: 'nocollide' }); L.wood = new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 1, name: 'nocollide' });
  for (const l of o.rails) for (let i = 1; i < l.length; i++) { if (!(i % 12)) yield; const [a, b] = [l[i - 1], l[i]], D = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / D, uz = (b[1] - a[1]) / D, n = Math.ceil(D / 12); for (let k = 0; k < n; k++) for (const t of [-.72, .72]) { const p = [0, 1].map(e => { const s = D * (k + e) / n, x = a[0] + ux * s - uz * t, z = a[1] + uz * s + ux * t; return [x, terrain.heightAt(x, z) + .16, z]; }); K.bar(L.steel, ...p, .11); } for (let s = 0; s < D; s += 1.6) { const x = a[0] + ux * s, z = a[1] + uz * s, y = terrain.heightAt(x, z) + .06, h = [x - uz * 1.25, y, z + ux * 1.25]; K.bar(L.wood, h, [x + uz * 1.25, y, z - ux * 1.25], .2); } }
  L.mast = new THREE.MeshStandardMaterial({ color: 0x8d9396, roughness: .45, metalness: .6 }); L.black = new THREE.MeshStandardMaterial({ color: 0x14150f, roughness: .6, name: 'nocollide' });
  const streets = o.roads.filter(r => ['secondary', 'unclassified', 'residential'].includes(r.kind)); for (const [x, z, name] of [[-855, 496, 'lakes'], [-1070, 1097, 'middle']]) { yield; const dirs = []; for (const r of [...streets, ...world.roads.filter(r => r.id === 384343740 || r.id === 384343734)]) for (const [e, n] of r.pts.flatMap((_, i) => [[i, i + 1], [i, i - 1]])) { const p = r.pts[e], q = r.pts[n]; if (!q || Math.hypot(p[0] - x, p[1] - z) > 16 || Math.hypot(q[0] - x, q[1] - z) < 16) continue; const l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; if (!dirs.some(e => e[0] * d[0] + e[1] * d[1] > .8)) dirs.push(d); }
    const ways = [...streets, ...o.roads.filter(r => r.kind === 'service')], off = (X, Z) => ways.every(r => near(r.pts, X, Z) > r.w / 2 + 1.2), walk = (X, Z) => o.roads.some(r => FOOT.includes(r.kind) && near(r.pts, X, Z) < 1.5);
    for (const [dx, dz] of dirs) { yield; let X, Z, R; for (const hard of [false, true]) { for (R = 9; R < 26; R += 1) { X = x + dx * 13 - dz * R; Z = z + dz * 13 + dx * R; if (!walk(X, Z) && (hard ? off(X, Z) : !terrain.tar(X, Z) && !terrain.tar(X - dz, Z + dx) && !terrain.tar(X + dz * .8, Z - dx * .8))) break; } if (R < 26) break; } if (R > 25 || deckAt(X, Z) !== undefined || deckAt(x, z) !== undefined) continue; const y = terrain.heightAt(X, Z), arm = Math.min(R + 1, 13), E = [X + dz * arm, y + 6.4, Z - dx * arm]; K.tube(L.mast, X, y - .3, Z, .16, .12, 7, 8); K.bar(L.mast, [X, y + 6.2, Z], E, .13); for (const t of [.55, .92]) { const hx = X + dz * arm * t, hz = Z - dx * arm * t, hy = y + 5.5; K.box(L.black, hx, hy, hz, .36, 1, .3, Math.atan2(dx, dz)); lenses(name, [dx, dz]).forEach((m, i) => K.box(m, hx + dx * .17, hy + .12 + i * .29, hz + dz * .17, .2, .2, .04, Math.atan2(dx, dz))); } } }
  yield; wynnSignals(K, L, terrain); arms(K, L, terrain, SOUTH_ARMS, (x, z) => z < 1040 ? 'pike' : 'base'); yield; return yield* K.pieces([L.steel, L.wood]);
}

// Everything that stands on it, in two areas (src/core/areas.js) that are built after the start: the roads and the town, which one sees through the haze from the campus and which then stay, and the apartments at the
// Landing with their trees, by far the largest part, which nobody sees from there. Here are only what other files ask for, the lawns, and the road at the Landing, which is measured on the picture of the ground as long as that is there.
// Pieces further off than `far` are not drawn.
export function buildWest(terrain, world, o, U, touch, grass) {
  const out = new THREE.Group(); let things = [], tick = 0, seen = { x: 0, z: 0 }; const add = (g, x, z, far) => { things.push([g, x, z, far]); g.visible = Math.hypot(seen.x - x, seen.z - z) < far; out.add(g); }, take = g => { things = things.filter(t => t[0] !== g); };
  const mine = o.trees, y = (x, z) => terrain.heightAt(x, z), apart = t => inEntry(t) || inPark(t); world.trees.push(...mine); { const road = buildLandingRoad(terrain, o); add(road, -1396, 940, 420); for (const m of road.userData.more) add(...m); }
  out.userData.areas = [{ name: 'west', title: 'the town', on: { add, take }, in: p => p.x < -250 && p.z > 300, spots: [[-850, 800, 1500], [-350, 980, 1100], [-1500, 700, 1300], [-700, 1250, 1300]], at: { load: [400], unload: [Infinity] }, *make() {
    const L = [[wornDecks(bridges(terrain)), -350, 980, 1100]]; yield; L.push([exitIslands(terrain, [SOUTH_MEDIAN]), -350, 960, 700], [bridgeWalks(terrain), -335, 1040, 700]); yield; L.push([paintSouth(terrain), -340, 1100, 900, false]); yield; L.push([yield* furniture(terrain, world, o), -850, 800, 1500]); yield; L.push([yield* paint(terrain, world, o), -850, 800, 1300, false]); yield;
    L.push(...middleWall(terrain, touch)); yield; L.push(...(yield* buildTown(terrain, o, touch))); yield;
    const woods = treeBlocks(mine.filter(t => !inLanding(t) && !apart(t)), terrain, U, touch, [150, 150]); for (const l of woods.children) l.addLevel(new THREE.Object3D(), touch ? 420 : 760); L.push([woods, -850, 800, Infinity, false]); yield; L.push([yield* treesBit(mine.filter(apart), y, U, touch), -970, 1320, Infinity, false]); return L.filter(q => q[0]);
  } }, { name: 'landing', title: 'Huntsville Landing', on: { add, take }, in: p => Math.hypot(p.x + 1400, p.z - 940) < 330, spots: [[-1396, 930, 1150]], *make() {
    const L = yield* buildLanding(terrain, o, touch, U); yield; L.push([yield* landingTrees(mine.filter(t => inLanding(t) && !EVERGREENS.some(e => Math.hypot(e[0] - t[0], e[1] - t[1]) < .2)), terrain, U, touch), -1400, 950, Infinity, false]); yield; L.push([landingEvergreens(EVERGREENS, terrain, U, touch), -1450, 930, touch ? 260 : 480, false]); return L;
  } }];
  // grass, made when one first comes near
  const lawns = terrain.more.filter(T => T.west).map(T => ({ T, m: null })), before = grass.userData.update, see = v => { seen = { x: v.x, z: v.z }; for (const [g, x, z, far] of things) g.visible = Math.hypot(v.x - x, v.z - z) < far; look(v); };
  grass.userData.update = v => { before(v); for (const l of lawns) { const on = l.T.on(v.x, v.z, -18); if (on && !l.m) { l.m = buildGrass(l.T, U, touch ? 26000 : 70000); l.T.dry?.(l.m); out.add(l.m); } if (l.m) { l.m.visible = on; if (on) l.m.userData.update(v); } } if (!(tick++ % 12) || Math.hypot(v.x - seen.x, v.z - seen.z) > 20) see(v); };      // at once after a jump: else one stands before a building that is not there yet
  Object.assign(out.userData, { see, west: o, add }); return out;
}
