// The streets of the MidCity District and University Drive on the way to it, from Summer Crossing (x 745) west: lane lines, crosswalks, kerbs, medians, the two bridges over Sparkman Drive,
// traffic lights, street lamps, the bays for parked cars and the sign on the corner. Streets are those of tools/build_midcity.py; where the lines lie across University Drive was read off the
// brightness of the 2024 scan, piece by piece, as were the crosswalks, the bays and the height of the bridges. Guessed: how long a broken line is, the turn arrows, where each lamp and pole stands,
// how long the lights stay green, the piers and beams of the bridges, the look of the corner sign.
import * as THREE from 'three';
import { ROWS } from './traffic.js';
import { PLAIN, METAL, STONE, lots } from './town.js';
import { CONCRETE } from './stuff.js';
import { paintStarbucks, atLane } from './starbucks.js';
import { paintRoadside, paintSpots, paintIslands } from './roadside.js';
import { paintParts } from './midcityparts.js';
import { paintTesla } from './tesla.js';
import { kerbs, fine } from './kerbs.js';
import { painting } from './roadpaint.js';
import { together, lasting } from './areas.js';
import { words } from './midcitykit.js';
import { LOTS, SPORTS, paintLots } from './midcitylots.js';
import noise from './noise.glsl.js';
import { paintGolf } from './golffield.js';
import { paintCourt } from './fitcourt.js';
import { FROM, TO, SOUTH, NORTH } from './mcbrook.js';
import { paintWay, planWay } from './wynnway.js';
import { paintPark, planPark, parkDecks, rural } from './parkway.js';

// University Drive, first the half going east, then the one going west: OpenStreetMap way, whether driven against the order of its points, then metres right of its line: yellow edge, line of the
// lane for turning left (the same as the edge where there is none), two broken lines, white edge; and whether both halves share one road with a turning lane between them.
const EAST = [[56182123, 0, -7, -7, -3.3, .5, 3.7], [595223359, 0, -11, -7.3, -3.8, 0, 3.7], [260867831, 0, -8.6, -8.6, -4.8, -1.3, 2.5], [333094411, 0, -6.8, -6.8, -3, .7, 4], [794497365, 0, -6.6, -6.6, -3, .7, 4.2], [260867835, 0, -6.5, -6.5, -3, .7, 4.2],
  [260867833, 0, 3.7, 3.7, 7.4, 10.9, 13.9, 1], [1366194361, 0, 3.2, 3.2, 6.7, 10.4, 14, 1], [570018749, 0, -6, -6, -2.5, 1, 4.6], [595223360, 0, -6, -6, -2.4, 1.1, 4.8], [77770192, 0, -4.5, -4.5, -1, 2.2, 5.2], [77770193, 0, -5.8, -5.8, -2.3, 1.5, 5],
  [815089583, 0, .9, .9, 4.3, 7.9, 11.4, 1], [794497364, 0, .7, .7, 4.4, 7.7, 11.4, 1], [936752929, 0, .7, .7, 4.4, 7.9, 11.4, 1], [1459073881, 1, 1.2, 1.2, 4.8, 8, 11.6, 1], [1459073885, 1, 8.6, 8.6, 12, 15.5, 19], [1459073886, 1, 9, 9, 12.5, 16, 19.5]],
WEST = [[1459073886, 0, -3.8, -3.8, -.5, 3, 6.5], [1459073885, 0, -3.6, -3.6, .1, 3.5, 7.2], [1459073881, 0, 3.7, 3.7, 7.2, 11, 14.6, 1], [936752929, 1, 4.1, 4.1, 7.6, 11.1, 14.6, 1], [794497364, 1, 4.3, 4.3, 7.6, 11.1, 14.6, 1], [815089583, 1, 4.1, 4.1, 7.6, 11.1, 14.6, 1],
  [7826396, 0, -7.1, -7.1, -3.2, .4, 4.4], [77770189, 0, -6.6, -6.6, -3.1, .4, 4.4], [77770190, 0, -5.2, -5.2, -1.5, 2.2, 5.7], [794497370, 0, -6.6, -6.6, -3, .5, 4.2], [794497368, 0, -5.8, -5.8, -2, 2, 5.6], [1366194361, 1, 1.3, 1.3, 5.1, 8.6, 12.2, 1], [260867833, 1, 3.3, 3.3, 7.2, 10.6, 14, 1],
  [52254235, 0, -5, -5, -.5, 3.2, 6.9], [599013561, 0, -7.8, -4.3, -.8, 3, 6.7], [56182117, 0, -8, -4.3, -.8, 3, 6.7], [260867830, 0, -5.4, -5.4, -1.8, 2, 5.7], [260867832, 0, -5, -5, -1.5, 2, 5.7], [860861550, 0, -4.5, -4.5, -.8, 2.7, 6.5]];
// Junctions with lights: where, how far before it cars stop, and the plate on the arm.
const LIGHTS = [[-1985, -1957, 29, 'Mid City Dr'], [-1664, -1846, 22, 'Old Monrovia Rd'], [-1124, -1651, 18], [-811, -1546, 20], [-192, -1359, 14], [636, -1308, 17]];
// Crosswalks with bars, in the district.
const ZEBRAS = [[-2043, -1858], [-2006, -1848.5], [-2026.5, -1843.6], [-2021.2, -1841.4], [-2156, -1856.7], [-2066, -1715.6], [-2056.4, -1724], [-2046.6, -1716], [-2055.9, -1706.7], [-2130.6, -1724], [-2121, -1714.8], [-2130.6, -1706.7], [-1894.7, -1717.6], [-1885, -1702.6], [-2054.5, -1632], [-2053.7, -1581], [-2065, -1570.1], [-2043.7, -1570.6], [-2053.3, -1557.5], [-2159, -1595], [-2155.5, -1581.8], [-2169, -1581]];
const NAMES = /^(Mid City|Stax|Makers|Fame|Commerce|Nunnuhsae|Topgolf|Americana|Sanderson|Old Monrovia|Research|Amphitheater)/, near = (l, x, z, r) => l.some(q => Math.hypot(q[0] - x, q[1] - z) < (r ?? q[2])), mix = (a, b, t) => a + (b - a) * t;
let S = null;

// One half of University Drive as a chain of points 3 m apart down the middle of its three lanes, each with its own lines. Where the road splits, the map draws both halves from one point:
// there 24 m are left out and bridged straight, as the road runs.
function chain(ways, by) {
  let P = []; for (const [id, back, ...o] of ways) { const r = by.get(id); if (!r) continue; const l = fine(back ? [...r.pts].reverse() : r.pts, 3), two = !!o[5], c = (o[2] + o[3]) / 2, q = l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: p[0] - (b[1] - a[1]) / L * c, z: p[1] + (b[0] - a[0]) / L * c, o: o.slice(0, 5).map(v => v - c), two }; }), e = P.at(-1); if (e && e.two !== two) { if (two) P = P.slice(0, -8); else q.splice(0, 8); } P.push(...q); }
  const e = P[0].x > P.at(-1).x ? P[0] : P.at(-1), more = { ...e, x: 752, z: e.z - .012 * (752 - e.x) }; if (e.x > 700) e === P[0] ? P.unshift(more) : P.push(more);
  const N = [P[0]]; for (const p of P.slice(1)) { const l = N.at(-1), d = Math.hypot(p.x - l.x, p.z - l.z), n = Math.max(1, Math.round(d / 3)); if (d < 1.4) continue; for (let i = 1; i <= n; i++) N.push({ x: mix(l.x, p.x, i / n), z: mix(l.z, p.z, i / n), o: p.o.map((v, k) => mix(l.o[k], v, i / n)), two: p.two }); }
  const raw = N.map(p => [p.x, p.z, ...p.o]), G = N.map((_, i) => { const h = Math.min(4, i, N.length - 1 - i), w = raw.slice(i - h, i + h + 1); return raw[0].map((_, k) => w.reduce((t, q) => t + q[k], 0) / w.length); }); N.forEach((p, i) => { [p.x, p.z] = G[i]; p.o = G[i].slice(2); }); N.forEach((p, i) => { const a = N[Math.max(0, i - 1)], b = N[Math.min(N.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z); p.ux = (b.x - a.x) / l; p.uz = (b.z - a.z) / l; }); return N;
}
const at = (p, o) => [p.x - p.uz * o, p.z + p.ux * o], nearest = (P, x, z) => { let m = 1e9, k = 0; P.forEach((p, i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < m) { m = d; k = i; } }); return [k, m]; };

// Bays from one end of the kerb to the other, the kerb on the left hand. `isles`: planted islands in the row, where nobody parks.
// `slant`: they stand at an angle, noses the way the traffic beside them goes: 60 degrees, or the one given.
function row(a, b, n, some, deep = 2.6, isles = [], slant = false) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / L, z = (b[1] - a[1]) / L, B = L / n, kx = z, kz = -x, sn = Math.sin((slant === true ? 60 : slant || 90) * Math.PI / 180), cs = Math.sqrt(1 - sn * sn), fx = kx * sn - x * cs, fz = kz * sn - z * cs, r = { x: a[0] + x * B / 2 - kx * deep, z: a[1] + z * B / 2 - kz * deep, dx: x, dz: z, n, h: Math.atan2(-fx, -fz), some, far: true, bay: B, slant, worn: true };      // worn: their lines are painted here, not in bays.js
 
  const keep = []; for (let i = 0; i < n; i++) if (near(isles, a[0] + x * B * (i + .5), a[1] + z * B * (i + .5), 4.6)) keep.push(i); if (keep.length) r.keep = keep; ROWS.push(r); S.rows.push({ r, a, x, z, B, n, fx, fz, deep, keep });
}
const both = (a, b, n, some, isles) => { row(a, b, n, some, 2.6, isles); row(b, a, n, some, 2.6, isles); };
function bays() {
  row([-1993.8, -1877.4], [-1978, -1914.5], 14, .4); both([-1965.6, -1902], [-1975.8, -1866], 13, .45); row([-1947.6, -1914.5], [-1907, -1901], 15, .3); row([-1921.7, -1832.2], [-1957.7, -1843.4], 13, .5); row([-1948, -1820.6], [-1900.5, -1805.8], 17, .35);      // round Trader Joe's
  row([-2133.4, -1863.4], [-2090.6, -1863.4], 15, .4);      // Starbucks; the rest round it is in midcitylots.js
  LOTS.forEach(([a, b, n, some, two, isles], i) => { if (two) both(a, b, n, some, isles); else row(a, b, n, some); if (SPORTS[i]) ROWS.at(-1).cars = SPORTS[i]; });
  row([-2042.3, -1736], [-2042.3, -1752.5], 6, .5); row([-2042.3, -1765.4], [-2042.3, -1781.9], 6, .5);      // the Tesla chargers
  row([-2063.7, -1644], [-2063.7, -1697], 10, .55, 2.6, [[-2063.7, -1686], [-2063.7, -1690]], 30); row([-2047.6, -1696.5], [-2047.6, -1644.5], 14, .55, 2.75, [[-2047.6, -1649], [-2047.6, -1654]], 45); row([-2063.2, -1587.5], [-2063.2, -1621.5], 6, .55, 2.6, [], 30); row([-2047.3, -1621.5], [-2047.3, -1587.5], 9, .55, 2.8, [], 45);      // along Mid City Drive
  both([-1994, -1630], [-1953, -1630], 15, .4); both([-1997, -1648.6], [-1954, -1648.6], 16, .35); row([-1942, -1609.8], [-1996, -1609.8], 19, .3); row([-2204.7, -1801.5], [-2185.6, -1682], 43, .3); row([-2219, -1666.3], [-2245, -1821.7], 56, .3); row([-2270, -1589.5], [-2222.5, -1613.7], 18, .4);      // behind the shops; Topgolf
}

// Mid City Drive between Fame Avenue and Stax Street, and its lamps
const MAIN = 659440056, POSTS = [[-2062.3, -1702.6, 1, 0], [-2046.8, -1678, 1, 0], [-2064.5, -1652.8, 1, 0], [-2046.5, -1618.7, 1, 0], [-2064, -1603.2, 1, 0]];
export const EDGES = [], lanes = () => ({ E: S.E, W: S.W });      // both halves of University Drive
export function openStreets(world, data) {
  for (const r of data.roads) if (r.id === MAIN) r.pts = r.pts.map(([x, z]) => [x - ({ '-1580': 1.2, '-1605': 2.2, '-1632': 2.2, '-1706': .9 }[Math.round(z)] || 0), z]);      // the yellow line lies nearer to REI than the map says: the bays before the shops are deeper
  DECKS.push(...parkDecks()); const by = new Map(); for (const r of data.roads) if (!by.has(r.id)) by.set(r.id, r); S = { rows: [], roads: data.roads, streets: data.roads.filter(r => NAMES.test(r.name || '') && r.kind !== 'footway' && r.pts.some(p => p[0] < -1690)), foot: data.roads.filter(r => r.kind === 'footway'), under: data.roads.filter(r => /^Sparkman/.test(r.name || '')) };
  S.E = chain(EAST, by); S.W = chain(WEST, by); bays();
  // where streets meet: points that three or more pieces share, and where a street comes out on University Drive
  const deg = new Map(), key = p => `${p[0].toFixed(0)},${p[1].toFixed(0)}`; for (const r of S.streets) r.pts.forEach((p, i) => { const k = key(p), v = deg.get(k) || [p[0], p[1], 0]; v[2] += i && i < r.pts.length - 1 ? 2 : 1; deg.set(k, v); }); S.meet = [...deg.values()].filter(v => v[2] > 2).map(v => [v[0], v[1]]);
  S.side = []; for (const r of data.roads) if (!/University/.test(r.name || '') && ['unclassified', 'residential', 'secondary'].includes(r.kind) && !/^Sparkman/.test(r.name || '')) for (const p of [r.pts[0], r.pts.at(-1)]) if ([S.E, S.W].some(P => nearest(P, ...p)[1] < 6)) S.side.push([p[0], p[1], 8]);
  for (const P of [S.E, S.W]) for (const p of P) p.off = near(LIGHTS, p.x, p.z) || near(S.side, p.x, p.z);
  // strips of concrete between the halves, where the scan shows a narrow gap
  S.medians = []; let run = []; const end = () => { if (run.length > 5) S.medians.push([...run.map(r => r[0]), ...run.map(r => r[1]).reverse()]); run = []; }; for (const p of S.E) { const w = S.W[nearest(S.W, p.x, p.z)[0]], a = at(p, p.o[0]), b = at(w, w.o[0]), X = b[0] - a[0], Z = b[1] - a[1], g = Math.hypot(X, Z), left = X * p.uz - Z * p.ux; if (p.two || w.two || p.off || w.off || g < 1.3 || g > 4.5 || left < g * .7 || p.x > -44 && p.x < 54) { end(); continue; } const k = .4 / g; run.push([[a[0] + X * k, a[1] + Z * k], [b[0] - X * k, b[1] - Z * k]]); } end();
}

// The middle of the sidewalk on either side of University Drive.
export const walksBeside = () => [S.E, S.W].flatMap(P => { const out = []; let run = []; for (const p of P) { if (p.x > -75 && p.x < 75 || p.x > 735) { if (run.length > 1) out.push(run); run = []; } else run.push(at(p, p.o[4] + 3.1)); } return [...out, run]; });

// On the picture of the ground: red is black top, green is concrete.
export function paintGround(q) {
  const line = (l, w, c) => { q.strokeStyle = c; q.lineWidth = w; q.beginPath(); l.forEach(([x, z], i) => q[i ? 'lineTo' : 'moveTo'](x, z)); q.stroke(); }, area = (l, c) => { q.fillStyle = c; q.beginPath(); l.forEach(([x, z], i) => q[i ? 'lineTo' : 'moveTo'](x, z)); q.closePath(); q.fill(); };
  q.save(); q.lineCap = 'butt'; q.lineJoin = 'round'; paintIslands(q); for (const r of S.foot) line(r.pts, 1.8, '#0f0'); for (const r of S.roads) if (r.kind === 'service' && !r.bridge) line(r.pts, 4.6, '#f00'); for (const r of S.streets) line(r.pts, r.one ? 5 : 7.4, '#f00'); for (const r of S.under) line(r.pts, 9, '#f00');
  for (const P of [S.E, S.W]) { let run = []; const end = () => { if (run.length > 1) area([...run.map(p => at(p, p.o[0] - .4)), ...run.map(p => at(p, p.o[4] + .6)).reverse()], '#f00'); run = []; }; for (const p of P) if (p.x > -36 && p.x < 46) end(); else run.push(p); end(); }
  for (const m of S.medians) area(m, '#0f0'); paintStarbucks(q); paintTesla(q); paintRoadside(q); paintParts(q); paintLots(q); paintGolf(q); paintCourt(q); paintSpots(q); paintWay(q); paintPark(q); q.restore();
}

// The bridges: a point on the line, which way it runs, from where to where along it, how far left and right, and the height every so often (metres along it from x = 0).
const deck = (a, b, l, r, slope, H, kind = 'road') => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, o = kind === 'road' ? [0, a[1] - uz / ux * a[0]] : a, s0 = H[0][0], s1 = H.at(-1)[0], P = (s, v) => [o[0] + ux * s - uz * v, o[1] + uz * s + ux * v], to = (x, z) => [(x - o[0]) * ux + (z - o[1]) * uz, -(x - o[0]) * uz + (z - o[1]) * ux], y = (s, v) => { let i = 1; while (i < H.length - 1 && H[i][0] < s) i++; const [p, q] = [H[i - 1], H[i]], end = Math.min(1, Math.min(s - s0, s1 - s) / 3); return mix(p[1], q[1], (s - p[0]) / (q[0] - p[0])) + (slope.call ? slope(v) : v * slope) + .012 + .03 * Math.max(0, end); }; return { kind, l, r, open: kind === 'street' || !!slope.call, s0, s1, P, to, y, at: (x, z) => { const [s, v] = to(x, z); return s >= s0 && s <= s1 && v >= l && v <= r ? y(s, v) : undefined; } }; };
const DECKS = [deck([-34.36, -1330.46], [44.03, -1323.64], -7.6, 7, .02, [[-37, 15.08], [-30, 15.28], [-18, 15.6], [0, 16], [18, 16.35], [36, 16.6], [48, 16.76]]), deck([-28.32, -1312.04], [43.09, -1303.43], -5.9, 6, .025, [[-35, 15.49], [-30, 15.64], [-18, 15.93], [0, 16.37], [18, 16.7], [36, 16.94], [48, 17.06]]),
  // over the brook by Topgolf: the street and a walk on either side, one filled block between the stone walls of mcbrook.js, and the long footbridge further south
  deck(FROM, TO, -4.7, 4.7, 0, [[-1.5, 17.4], [.6, 17.48], [3.4, 17.49], [7, 17.45], [13.5, 17.38]], 'street'), deck(FROM, TO, SOUTH, -4.7, v => .52 * Math.min(1, Math.max(0, (v + 6.8) / 1.9)), [[-3.5, 16.98], [14.8, 17]], 'foot'), deck(FROM, TO, 4.7, NORTH, v => .27 * Math.min(1, Math.max(0, (6.6 - v) / 1.8)), [[-1.5, 17.24], [14.3, 17.25]], 'foot'), deck([-2256.22, -1535.17], [-2232.52, -1514.45], -1.4, 1.4, 0, [[-1, 15.3], [33.5, 15.56]], 'foot')];
const deckOf = (x, z) => { if (x < -2290 && z > -870) { for (const d of parkDecks()) if (d.at(x, z) !== undefined) return d; return undefined; } if (z > -1290 || !(x > -40 && x < 52 && z < -1290 && z > -1342 || x > -2262 && x < -2170 && z > -1616 && z < -1508)) return undefined; for (const d of DECKS) if (d.at(x, z) !== undefined) return d; }, deckAt = (x, z) => deckOf(x, z)?.at(x, z);
let bare = null;
export function joinDecks(terrain) {
  const D = terrain.deck, old = D.heightAt.bind(D), over = terrain.over; bare = terrain.tar.bind(terrain); D.heightAt = (x, z) => deckAt(x, z) ?? old(x, z); terrain.over = (x, z) => deckAt(x, z) !== undefined || !!over?.(x, z);
  for (const k of ['tar', 'paved']) { const f = terrain[k].bind(terrain); terrain[k] = (x, z) => { const d = deckOf(x, z); return d ? k === 'paved' || d.kind !== 'foot' : f(x, z); }; }
}
// The decks look like the ground they join: asphalt with grain and stains; concrete with a joint every metre and a half along the street
const grained = (m, code) => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vB;${noise}`).replace('#include <color_fragment>', `#include <color_fragment>\n{vec2 q=vB.xz;float f=clamp(1.-fwidth(q.x)*28.,0.,1.);${code}}`); }; m.customProgramCacheKey = () => 'deck' + code; return m; };
let stone = null;
function bridges(terrain, decks) {
  const g = new THREE.Group(), mats = stone ||= { top: grained(new THREE.MeshStandardMaterial({ color: 0x6b6966, roughness: .95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, name: 'deck' }), 'diffuseColor.rgb*=.86+.2*fbm(q*.9)+.42*(vn(q*46.)-.5)*f+.1*(vn(q*9.)-.5);'), walk: grained(new THREE.MeshStandardMaterial({ color: 0xb9b5ac, roughness: .92, name: 'deckwalk' }), `vec2 d=vec2(${TO[0] - FROM[0]},${TO[1] - FROM[1]});d/=length(d);vec2 k=vec2(dot(q,d),dot(q,vec2(-d.y,d.x)))/1.52,e=abs(fract(k)-.5),w=fwidth(k);float j=max(smoothstep(.488-w.x,.5,e.x),smoothstep(.488-w.y,.5,e.y));diffuseColor.rgb*=(.9+.16*fbm(q*1.3)+.16*(vn(q*60.)-.5)*f)*(1.-.34*j)*(.97+.06*vn(floor(k+.5)*7.3));`), wall: new THREE.MeshStandardMaterial({ color: 0xa8a297, roughness: .92, side: THREE.DoubleSide, name: 'wall' }), under: new THREE.MeshStandardMaterial({ color: 0x77736a, roughness: .95, side: THREE.DoubleSide, name: 'nocollide' }) }, pos = { top: [], walk: [], wall: [], under: [] }, quad = (m, a, b, c, d) => pos[m].push(...a, ...b, ...c, ...a, ...c, ...d);
  for (const d of decks) { const big = d.kind === 'road', skin = d.kind !== 'foot' ? 'top' : d.open ? 'walk' : 'wall';
    const V = (s, v, dy = 0) => { const p = d.P(s, v); return [p[0], d.y(s, v) + dy, p[1]]; }, n = Math.ceil((d.s1 - d.s0) / 2), at = i => d.s0 + (d.s1 - d.s0) * i / n, m = Math.ceil((d.r - d.l) / 2.4), av = j => d.l + (d.r - d.l) * j / m;
    for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1); for (let j = 0; j < m; j++) quad(skin, V(a, av(j + 1)), V(b, av(j + 1)), V(b, av(j)), V(a, av(j))); quad('under', V(a, d.l, -.35), V(b, d.l, -.35), V(b, d.r, -.35), V(a, d.r, -.35));
      for (const [e, k] of d.open ? [] : [[d.l, 1], [d.r, -1]]) { const f = e + k * .32; for (const v of [e, f]) quad('wall', V(a, v, v === e ? -.8 : -.05), V(b, v, v === e ? -.8 : -.05), V(b, v, .84), V(a, v, .84)); quad('wall', V(a, e, .84), V(b, e, .84), V(b, f, .84), V(a, f, .84)); }
      if (d.kind === 'street') for (const e of [-1, 1]) { const v = e * 4.7, w = e * 4.88; quad('wall', V(a, v, -.05), V(b, v, -.05), V(b, v, .15), V(a, v, .15)); quad('wall', V(a, v, .15), V(b, v, .15), V(b, w, .15), V(a, w, .15)); }
      if (big && a > d.s0 + 5 && b < d.s1 - 5) for (let v = d.l + 1; v < d.r; v += 2.5) { for (const o of [-.25, .25]) quad('under', V(a, v + o, -1.5), V(b, v + o, -1.5), V(b, v + o, -.35), V(a, v + o, -.35)); quad('under', V(a, v - .25, -1.5), V(b, v - .25, -1.5), V(b, v + .25, -1.5), V(a, v + .25, -1.5)); } }
    if (!big) continue; for (const s of [d.s0 + 5, d.s1 - 5]) quad('wall', V(s, d.l, -5), V(s, d.r, -5), V(s, d.r, -.02), V(s, d.l, -.02));
    // piers on spots beside the lanes of Sparkman Drive
    const posts = []; for (let v = d.l + 1.2, n = d.piers ? Math.round((d.r - d.l - 2.4) / 6) : 2, k = 0; k <= n; k++) posts.push(d.piers ? v + (d.r - d.l - 2.4) * k / n : [v, 0, d.r - 1.2][k]); for (const c of d.piers || [-14, 3, 19]) { const free = s => [d.l + 1.2, 0, d.r - 1.2].every(v => [-.8, 0, .8].every(e => !bare(...d.P(s + e, v)))), s = d.piers ? c : [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5].map(k => c + k).find(free); if (s === undefined) continue; for (const v of posts) { const q = d.P(s, v), y0 = terrain.heightAt(...q) - .3, y1 = d.y(s, v) - 1.9, w = .45, C = [[-w, -w], [w, -w], [w, w], [-w, w]].map(([e, f]) => d.P(s + e, v + f)); if (y1 - y0 < 1) continue; C.forEach((a, i) => { const b = C[(i + 1) % 4]; quad('wall', [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]); }); } for (const e of [-.55, .55]) quad('wall', V(s + e, d.l + .3, -2.1), V(s + e, d.r - .3, -2.1), V(s + e, d.r - .3, -1.45), V(s + e, d.l + .3, -1.45)); quad('wall', V(s - .55, d.l + .3, -2.1), V(s + .55, d.l + .3, -2.1), V(s + .55, d.r - .3, -2.1), V(s - .55, d.r - .3, -2.1)); }
  }
  for (const k in pos) { if (!pos[k].length) continue; const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos[k], 3)); o.computeVertexNormals(); const m = new THREE.Mesh(o, mats[k]); m.receiveShadow = true; m.castShadow = k !== 'under'; g.add(m); } return g;
}

// Which bays of the car parks stay empty; asked before the cars are put there.
export function keepRows(terrain) { const tar = (x, z) => terrain.tar(x, z);
  for (const { r, a, x, z, B, n, fx, fz, deep, keep } of S.rows) { for (let i = 0; i < n; i++) if (!keep.includes(i) && ![-2.45, -1.2, 0, 1.2, 2.45].every(f => [-1, 0, 1].every(o => tar(r.x + x * B * i + fx * f - fz * o, r.z + z * B * i + fz * f + fx * o)))) keep.push(i); if (keep.length) r.keep = keep; }      // no car on a lawn, not even its nose: it could not drive off by itself
}

// The streets are built square by square (midcitysquares.js). What goes where is worked out once for all squares, by whoever comes first: a lamp keeps its distance from the one before it, and a
// kerb runs on from one square into the next. What one draws by hand, such as a mast, is a small function in `jobs`.
export const SQUARE = 330, squareOf = (x, z) => `${Math.floor(x / SQUARE)},${Math.floor(z / SQUARE)}`;
export const streetPoints = () => [...[S.E, S.W].flat().map(p => [p.x, p.z]), ...S.streets.flatMap(r => fine(r.pts, 20)), ...EDGES.flatMap(e => e.l)];
const plan = together(function* (terrain, data) {
  const squares = new Map(), sq = (x, z) => { const k = squareOf(x, z); let s = squares.get(k); if (!s) squares.set(k, s = { white: [], yellow: [], lowwhite: [], lowyellow: [], wheels: [], kerbs: [], globes: [], decks: [], jobs: [] }); return s; }, y = (x, z) => terrain.floorAt(x, z), WH = 'white', YE = 'yellow', tar = (x, z) => terrain.tar(x, z), on = (x, z) => terrain.inside(x, z, 1), seg = (L, a, b, w = .06) => sq(a[0], a[1])[L].push([a[0], a[1], b[0], b[1], w]);
  for (const d of DECKS) sq(...d.P((d.s0 + d.s1) / 2, (d.l + d.r) / 2)).decks.push(d);
  // an arrow for turning: where, which way one drives, which side it turns to (1 right, -1 left)
  const arrow = (x, z, ux, uz, t) => { const p = (u, v) => [x + ux * u - uz * v * t, z + uz * u + ux * v * t], P = [[-1.3, -.5], [-.3, -.5], [.35, -.2], [.65, .35]].map(a => p(...a)); for (let i = 1; i < P.length; i++) seg(WH, P[i - 1], P[i], .11); for (const e of [-1, 1]) for (const k of [.25, .55, .85]) seg(WH, p(.7 + .02 * k, 1.05), p(.65 + e * .5 * k, .35), .07); };
  // University Drive
  for (const [P, way] of [[S.E, 1], [S.W, -1]]) { for (let i = 1; i < P.length; i++) { if (!(i % 50)) yield; const a = P[i - 1], b = P[i]; if (a.off || b.off) continue; const l = (L, k, w, o = 0) => seg(L, at(a, a.o[k] + o), at(b, b.o[k] + o), w); l(YE, 0, .055); if (way > 0 && a.x > -2182 && a.x < -2030) { const u = at(a, a.o[4]), v = at(b, b.o[4]); seg(WH, u, [mix(u[0], v[0], .33), mix(u[1], v[1], .33)], .075); } /* the lane from the highway runs beside it there */ else l(WH, 4, .06); if (a.two && i % 4 === 0) l(YE, 0, .055, -.32); if (a.o[1] - a.o[0] > 1.8) { l(WH, 1, .06); if (i % 14 === 0) { const c = at(a, (a.o[0] + a.o[1]) / 2); arrow(c[0], c[1], a.ux, a.uz, -1); } } else if (a.two && i % 44 === (way > 0 ? 8 : 30)) { const c = at(a, a.o[0] - 2.3); arrow(c[0], c[1], a.ux, a.uz, -1); } if (i % 4 === 0) for (const k of [2, 3]) l(WH, k, .055); }
    for (const [x, z, R] of LIGHTS) { const [k, m] = nearest(P, x, z), p = P[k - Math.round((R + 1) / 3)]; if (m < 22 && p) seg(WH, at(p, p.o[0] + .25), at(p, p.o[4] - .2), .28); } }
  yield* planWay({ seg, arrow, y, METAL, job: (x, z, f) => sq(x, z).jobs.push(f), clear: (x, z) => on(x, z) && ![[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5]].some(([a, b]) => tar(x + a, z + b)) });
  yield* planPark({ seg, arrow, terrain, METAL, job: (x, z, f) => sq(x, z).jobs.push(f), clear: (x, z) => on(x, z) && ![[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5]].some(([a, b]) => tar(x + a, z + b)) });
  // Mid City Drive between University Drive and Commerce Place, as the aerial picture has it. Out to University Drive: three lanes. In: two lanes, the right one for turning right, that become
  // three before Commerce Place (right, straight on, left) and end at a stop line. Between the two ways a striped wedge that closes half way down, then a double yellow line.
  const road = S.streets.find(r => r.id === 7805502); if (road) { const P = fine(road.pts, 3).map(([x, z], i, l) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x, z, ux: (b[0] - a[0]) / L, uz: (b[1] - a[1]) / L }; }), n = P.length - 3; for (let i = 8; i < n; i++) { const [a, b] = [P[i - 1], P[i]]; for (const o of [-7.7, -3.9]) seg(WH, at(a, o), at(b, o), .06); if (i === 11 || i === 19) for (const [o, t] of [[-9.6, 1], [-5.8, -1], [-2, -1]]) arrow(...at(a, o), -a.ux, -a.uz, t); } if (P[7]) seg(WH, at(P[7], -11.2), at(P[7], -.4), .28);
    const line = (L, l, w, on, gap) => { let s = 0; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), p = t => [mix(a[0], b[0], t / d), mix(a[1], b[1], t / d)]; if (!on) { seg(L, a, b, w); continue; } for (let t = 0; t < d - .01;) { const u = (s + t) % (on + gap), e = Math.min(d, t + (u < on ? on - u : on + gap - u) + .001); if (u < on) seg(L, p(t), p(e), w); t = e; } s += d; } };
    const EAST = [[-1996.9, -1932.7], [-1997.9, -1929.6], [-2000, -1922.9], [-2002.3, -1916.7], [-2004.6, -1911.25], [-2006.7, -1905.4], [-2007.5, -1904]], WEST = [[-1996.9, -1932.7], [-2000.8, -1930.8], [-2002.3, -1926.9], [-2004.8, -1920.4], [-2006, -1914.2], [-2007.1, -1907.5], [-2007.5, -1904]], ON = [[-2007.5, -1904], [-2008.3, -1900.8], [-2011.7, -1891.25], [-2014.2, -1881.7], [-2017.5, -1872.1], [-2018.5, -1869.6]];
    line(YE, EAST, .06); line(YE, WEST, .06); for (const o of [-.13, .13]) line(YE, ON.map(([x, z]) => [x + .95 * o, z + .31 * o]), .05); for (const [a, b] of [[[-1998.3, -1928.3], [-2002.1, -1926.9]], [[-2000.4, -1922.3], [-2004.6, -1920.8]], [[-2002.5, -1916.7], [-2005.8, -1915.8]], [[-2004.6, -1911], [-2006.7, -1910.2]]]) seg(YE, a, b, .12);
    line(WH, [[-2005, -1931.7], [-2009, -1920], [-2012.7, -1907.9], [-2016.9, -1896], [-2021, -1884.6], [-2024.9, -1871.8]], .06, 1.5, 3); line(WH, [[-2012.5, -1898.3], [-2017.2, -1884], [-2021.6, -1870.8]], .06); seg(WH, [-2029, -1872.1], [-2018.5, -1868.75], .28);
    const U = [-.31, .95], ahead = (x, z) => { const to = (u, v) => [x + U[0] * u - U[1] * v, z + U[1] * u + U[0] * v]; seg(WH, to(-1.6, 0), to(.5, 0), .11); for (const e of [-1, 1]) for (const k of [.25, .55, .85]) seg(WH, to(1.5, 0), to(.45, e * .45 * k), .07); };
    arrow(-2009.6, -1925.8, ...U, 1); ahead(-2005.6, -1924.6); arrow(-2020, -1892.5, ...U, 1); ahead(-2016.7, -1891.25); arrow(-2013.3, -1890.2, ...U, -1); }
  for (const [a, b] of [[[-2009.5, -1945], [-1982.6, -1936]], [[-1978, -1938], [-1966.8, -1969.7]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L * 1.5, nz = (b[0] - a[0]) / L * 1.5; for (const s of [-1, 1]) seg(WH, [a[0] + nx * s, a[1] + nz * s], [b[0] + nx * s, b[1] + nz * s], .12); }
  yield;
  // the streets of the district: double yellow lines, crosswalks, and a stop line before each crosswalk at a corner
  const segs = S.streets.flatMap(r => r.pts.slice(1).map((b, i) => [r.pts[i], b, r])), foot = (x, z) => { let m = [1e9]; for (const [a, b] of segs) { const X = b[0] - a[0], Z = b[1] - a[1], L = X * X + Z * Z || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * X + (z - a[1]) * Z) / L)), p = [a[0] + X * t, a[1] + Z * t], d = Math.hypot(p[0] - x, p[1] - z), l = Math.sqrt(L); if (d < m[0]) m = [d, p, X / l, Z / l]; } return m; }, edge = (x, z, nx, nz, max = 15) => { let d = 0; while (d < max && (tar(x + nx * d, z + nz * d) || tar(x + nx * (d + .7), z + nz * (d + .7)))) d += .3; return d; };
  for (const r of S.streets) { if (r.one || r.id === 7805502) continue; const P = fine(r.pts, 2.5); yield; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[0] - a[0]) / L, z = (b[1] - a[1]) / L; if ([a, b].some(p => near(S.meet, ...p, 9) || near(ZEBRAS, ...p, 3.6) || near(LIGHTS, ...p) || !tar(...p))) continue; for (const o of [-.13, .13]) seg(YE, [a[0] - z * o, a[1] + x * o], [b[0] - z * o, b[1] + x * o], .05); } }
  for (const [x, z] of ZEBRAS) { yield; const [d, p, ux, uz] = foot(x, z); if (d > 8 || !on(...p)) continue; const l = Math.min(6.5, edge(p[0], p[1], uz, -ux, 7)), r = Math.min(6.5, edge(p[0], p[1], -uz, ux, 7)); for (let o = -l + .5; o < r - .3; o += 1.15) seg(WH, [p[0] - uz * o - ux * 1.3, p[1] + ux * o - uz * 1.3], [p[0] - uz * o + ux * 1.3, p[1] + ux * o + uz * 1.3], .26);
    const c = S.meet.filter(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 16).sort((a, b) => Math.hypot(a[0] - p[0], a[1] - p[1]) - Math.hypot(b[0] - p[0], b[1] - p[1]))[0]; if (!c) continue; const k = (p[0] - c[0]) * ux + (p[1] - c[1]) * uz > 0 ? 1 : -1, X = p[0] + ux * k * 2.7, Z = p[1] + uz * k * 2.7, w = k > 0 ? l : r; seg(WH, [X + uz * k * .35, Z - ux * k * .35], [X + uz * k * Math.min(w - .3, 4), Z - ux * k * Math.min(w - .3, 4)], .25); }      // cars come towards the corner on the right-hand side
  for (const { r, x, z, B, n, fx, fz, deep, keep } of S.rows) { yield; for (let i = 0; i <= n; i++) { if (keep.includes(i) && keep.includes(i - 1)) continue; const p = [r.x + x * B * (i - .5), r.z + z * B * (i - .5)], q = [p[0] - fx * 2.5, p[1] - fz * 2.5], s = [p[0] + fx * (r.slant ? 2.5 : deep - .2), p[1] + fz * (r.slant ? 2.5 : deep - .2)]; if ((r.slant ? [-.75, 0, .75] : [0]).every(f => tar((s[0] + q[0]) / 2 + (s[0] - q[0]) / 2 * f, (s[1] + q[1]) / 2 + (s[1] - q[1]) / 2 * f))) seg(WH, s, q, .05); } }
  for (const [a, b, c, d] of data.bays || []) if (tar((a + c) / 2, (b + d) / 2)) seg(WH, [a, b], [c, d], .05);      // round the parked cars of University Drive
  yield; for (const P of [S.E, S.W]) for (let i = 1; i < P.length; i++) if (!((P === S.E ? P[i - 1] : P[i]).x > 738)) sq(P[i - 1].x, P[i - 1].z).wheels.push([P, i]);
  // kerbs: all along where the black top ends (tidyland.js), but for ramps at the crosswalks, bridges, doors of the car park, and the lane of Starbucks, which has its own
  for (const { l, rim } of EDGES) {
    const P = fine([...l, l[0]], 2), skip = p => rim(p) || rural(...p) || !on(...p) || deckOf(...p) || near(ZEBRAS, ...p, 1.9) || atLane(...p); let run = [], n = 0; const end = () => { let m = 0, last = null; for (let i = 1; i < run.length; i++) { const s = sq(...run[i - 1]); if (s !== last) s.kerbs.push({ P: run, from: i, to: i, run: m }); else s.kerbs.at(-1).to = i; last = s; m += Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]); } run = []; };
    for (const p of P) { skip(p) ? end() : run.push(p); if (!(++n % 100)) yield; } end(); yield;
  } EDGES.length = 0;
  // lamps: two globes on a black post in the district, one arm over the lanes on University Drive
  const globes = [], clear = (x, z) => on(x, z) && ![[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5]].some(([a, b]) => tar(x + a, z + b)); let side = 1;
  const lamp = (x, z, nx, nz) => { const h = y(x, z), at = sq(x, z), add = p => { globes.push(p); at.globes.push(p); }; at.jobs.push(({ N }) => { N.at = [x, z]; N.block(METAL, 0x1b1c1e, x, h - .1, z, .34, .5, .34, 0, { solid: true }); N.block(METAL, 0x1b1c1e, x, h + .4, z, .12, 3.7, .12, 0, { solid: true }); N.bar(0x1b1c1e, [x - nz * .5, h + 3.95, z + nx * .5], [x + nz * .5, h + 3.95, z - nx * .5], .07); }); for (const k of [-1, 1]) add([x - nz * .5 * k, z + nx * .5 * k, h + 4.2]); };
  for (const p of POSTS) lamp(...p);
  for (const r of S.streets) { if (r.bridge || r.id === 7805502 || r.id === MAIN) continue; const P = fine(r.pts, 1); for (let i = 8; i < P.length - 4; i += 25) { yield; side = -side; const p = P[i], b = P[i + 1], L = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1, nx = -(b[1] - p[1]) / L * side, nz = (b[0] - p[0]) / L * side, d = edge(p[0], p[1], nx, nz, 13) + .75, x = p[0] + nx * d, z = p[1] + nz * d; if (d > 13 || !clear(x, z) || rural(x, z, 15) || near(ZEBRAS, x, z, 3) || near(LIGHTS, x, z, 24) || near(globes, x, z, 14)) continue; lamp(x, z, nx, nz); } }
  // beyond the white edge to the first spot off the road
  const verge = (p, max = 13) => { for (let d = 1.2; d < max; d += .5) { const q = at(p, p.o[4] + d); if (clear(...q)) return q; } }, corner = (P, k, s) => { for (const e of [0, 1, 2, 3, 4, 5, -1, -2]) { const p = P[k + (e + 0) * s], q = p && verge(p, 15); if (q) return [p, q]; } return []; };
  for (const P of [S.E, S.W]) for (let i = P === S.E ? 6 : 16; i < P.length; i += 20) { yield; const p = P[i], q = verge(p); if (!q || p.off || p.x > -46 && p.x < 54 || p.x > 740) continue; const [x, z] = q, h = y(x, z), ix = p.uz, iz = -p.ux; sq(x, z).jobs.push(({ T }) => { T.at = [x, z]; T.block(METAL, 0x9fa3a5, x, h - .2, z, .2, 9.4, .2, 0, { solid: true }); T.bar(0x9fa3a5, [x, h + 9, z], [x + ix * 3, h + 9.5, z + iz * 3], .09); T.block(METAL, 0x8c9092, x + ix * 3.2, h + 9.42, z + iz * 3.2, .34, .14, .75, Math.atan2(iz, ix) + Math.PI / 2); }); }
  yield;
  // traffic lights: arms on the far side of each junction, for both ways along University Drive and for those who come from the side
  const mast = (x, z, dx, dz, L, fx, fz, set, name) => sq(x, z).jobs.push(({ T, K, lens }) => { const h = y(x, z), turn = Math.atan2(dz, dx); T.at = [x, z]; T.block(METAL, 0xa9adaf, x, h - .2, z, .3, 7.4, .3, 0, { solid: true }); T.bar(0xa9adaf, [x, h + 6.6, z], [x + dx * L, h + 7, z + dz * L], .18); for (let k = L - 1; k > Math.max(2.5, L - 11.5); k -= 3.6) { const X = x + dx * k, Z = z + dz * k, Y = h + 5.75; T.block(PLAIN, 0x1a1b1c, X, Y - .1, Z, .38, 1.1, .26, turn); for (let i = 0; i < 3; i++) lens[set][i].push([X + fx * .14, Y + .84 - i * .33, Z + fz * .14]); } if (name) { const k = 2.4, X = x + dx * k + fx * .14, Z = z + dz * k + fz * .14; K.poster(2.6, .5, [X, h + 6.05, Z], [X + fx * 9, h + 6.05, Z + fz * 9], words(name, { bg: '#0b6b3a', size: .72 })); } });
  for (const [x, z, R, name] of LIGHTS) { const ends = []; for (const P of [S.E, S.W]) { const [k, m] = nearest(P, x, z); if (m > 24) continue; ends.push([P, k, R]); const [p, q] = corner(P, k + Math.round(R * .55 / 3), 1); if (!q) continue; const L = Math.min(16, (q[0] - p.x) * -p.uz + (q[1] - p.z) * p.ux - p.o[0]); mast(q[0], q[1], p.uz, -p.ux, L, -p.ux, -p.uz, 0, name); }
    for (const [P, k] of ends) { const [p, q] = corner(P, k - Math.round(R * .55 / 3), -1); if (q) mast(q[0], q[1], p.ux, p.uz, 11, p.uz, -p.ux, 1); } }
  // the sign of the district on the corner of University and Mid City Drive: a dark slab on a stone foot, read from both sides
  sq(-2022, -1936).jobs.push(({ T, K }) => { const x = -2022, z = -1936, h = y(x, z), a = .32, c = Math.cos(a), s = Math.sin(a); T.at = [x, z]; T.block(STONE, 0x8d857a, x, h - .3, z, 4.4, 1.1, 1.2, a, { solid: true, top: CONCRETE, lid: 0xb0aa9e }); T.block(METAL, 0x24272a, x, h + .8, z, 3.4, 7.6, .5, a, { solid: true }); T.block(METAL, 0xc8552b, x - c * 1.78, h + .8, z - s * 1.78, .16, 8.1, .62, a); for (const f of [1, -1]) { const nx = -s * f, nz = c * f; for (const [t, Y, w, H] of [['MID', 7, 2.9, 1.25], ['CITY', 5.7, 2.9, 1.25], ['HUNTSVILLE', 4.6, 2.7, .42]]) K.sign(t, w, H, [x + nx * .27, h + Y, z + nz * .27], [x + nx * 9, h + Y, z + nz * 9], t === 'HUNTSVILLE' ? '#e98a55' : '#f5f4f0'); } });
  return squares;
});


// What the wheels did to the lanes of University Drive: two paler, polished tracks and a dark line of drips between them, laid over the black top
const tracks = together(function* () {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const q = c.getContext('2d'), r = lots(63), im = q.createImageData(128, 512), row = Array.from({ length: 512 }, () => r()), bell = (u, a, w) => Math.exp(-(((u - a) / w) ** 2)), across = Array.from({ length: 128 }, (_, i) => [bell(i / 128, .24, .085) + bell(i / 128, .76, .085), bell(i / 128, .5, .1)]);
  for (let j = 0; j < 512; j++) { if (!(j % 32)) yield; const wob = .75 + .25 * Math.sin(j / 512 * 6.283 * 2 + 1) * Math.cos(j / 512 * 6.283 * 3); for (let i = 0; i < 128; i++) { const [pale, oil] = across[i], k = pale * .11 - oil * wob * .2, n = .75 + .5 * r() * (.7 + .3 * row[j]), o = (j * 128 + i) * 4, v = k > 0 ? 205 : 12; im.data[o] = v; im.data[o + 1] = v - (k > 0 ? 6 : 0); im.data[o + 2] = v - (k > 0 ? 16 : 0); im.data[o + 3] = Math.min(255, Math.abs(k) * n * 255); } } q.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; const mat = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .85, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, name: 'nocollide' }); lasting(mat); return mat;
});
function* wheels(list, y, mat) {
  const pos = [], uv = [], m = [0, .5, 1]; let c = 0; for (const [P, i] of list) { if (!(++c % 15)) yield; const a = P[i - 1], b = P[i]; for (const l of [1, 2, 3]) { if (a.o[l + 1] - a.o[l] < 2.4 || b.o[l + 1] - b.o[l] < 2.4) continue; const p = (s, f) => { const [x, z] = at(s, s.o[l] + (s.o[l + 1] - s.o[l]) * f); return [x, y(x, z) + .013, z]; }; for (let j = 0; j < 2; j++) { const A = p(a, m[j]), B = p(a, m[j + 1]), C = p(b, m[j + 1]), E = p(b, m[j]), v0 = i * 3 / 14 + l * .37, v1 = v0 + 3 / 14, up = (B[0] - A[0]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[0] - A[0]) < 0, Q = [[A, m[j], v0], [B, m[j + 1], v0], [C, m[j + 1], v1], [E, m[j], v1]]; for (const n of up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(...Q[n][0]); uv.push(Q[n][1], Q[n][2]); } } } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.computeVertexNormals(); const M = new THREE.Mesh(o, mat); M.receiveShadow = true; M.renderOrder = -1; return M;
}
// The lenses of the traffic lights, for both ways: red, yellow, green. All squares share them, so that they change together.
const M = [0, 1].map(() => [0xff2a1c, 0xffb21c, 0x2cff6a].map(c => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, name: 'nocollide' })));
export const tick = t => { t %= 66; const a = t < 34 ? 2 : t < 38 ? 1 : 0, b = t < 40 ? 0 : t < 60 ? 2 : t < 64 ? 1 : 0; [a, b].forEach((k, j) => M[j].forEach((m, i) => m.emissiveIntensity = i === k ? 2.2 : .03)); }; tick(0);
const O = new THREE.Object3D(), many = (geo, mat, list, dy = 0) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z], i) => { O.position.set(x, y + dy, z); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.computeBoundingSphere(); return m; }, pts = l => l.map(p => new THREE.Vector2(...p));
let black = null, lit = null;

// One square. K: a kit of its own; first: whether it is built for the first time. Gives what is to be seen besides the kit, and what of it is solid.
export function* buildSquare(K, terrain, data, key, first) {
  const s = (yield* plan(terrain, data)).get(key), y = (x, z) => terrain.floorAt(x, z), on = (x, z) => terrain.inside(x, z, 1), g = new THREE.Group(), solid = []; if (!s) return { g, solid }; yield;
  if (s.decks.length) { const b = bridges(terrain, s.decks); g.add(b); solid.push(...b.children); yield; }
  if (s.wheels.length) g.add(yield* wheels(s.wheels, y, yield* tracks())); yield;
  const own = l => l.filter(([a, b, c, d]) => [[a, b], [c, d]].every(p => on(...p) && !terrain.on(...p))), white = own(s.white); yield; const paint = yield* painting({ inside: () => true, heightAt: y }, white, own(s.yellow)); if (paint.geometry.attributes.position.count) g.add(paint); yield; if (s.lowwhite.length || s.lowyellow.length) { g.add(yield* painting({ inside: () => true, heightAt: (x, z) => terrain.heightAt(x, z) }, own(s.lowwhite), own(s.lowyellow))); yield; } /* beneath a bridge */
  // kerbs: all along where the black top ends (tidyland.js), but for ramps at the crosswalks, bridges, doors of the car park, and the lane of Starbucks, which has its own
  for (const k of s.kerbs) { let { run } = k; for (let i = k.from; i <= k.to; i += 40) { const to = Math.min(k.to, i + 39); kerbs(K.T, y, k.P, { h: .13, w: .2, hex: 0xb2a48a, gutter: .42, from: i, to, run, bumps: first }); for (let j = i; j <= to; j++) run += Math.hypot(k.P[j][0] - k.P[j - 1][0], k.P[j][1] - k.P[j - 1][1]); yield; } }
  K.T.at = null; const lens = [0, 1].map(() => [[], [], []]); for (const f of s.jobs) { f({ T: K.T, N: K.N, K, lens }); yield; }
  if (s.globes.length) { const P = s.globes.map(([x, z, h]) => [x, h, z]), add = (...a) => { const m = many(...a); m.castShadow = true; g.add(m); }; black ||= new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: .5, metalness: .3, side: THREE.DoubleSide, name: 'nocollide' }); lit ||= new THREE.MeshStandardMaterial({ color: 0xf3eee0, emissive: 0xffd9a0, emissiveIntensity: .5, roughness: .3, name: 'nocollide' });
    add(new THREE.LatheGeometry(pts([[0, .5], [.05, .47], [.1, .38], [.42, .33], [.43, .3], [.12, .33]]), 20), black, P, -.1); add(new THREE.LatheGeometry(pts([[0, -.12], [.07, -.1], [.09, 0], [.12, .02], [.1, .04]]), 14), black, P, -.1); add(new THREE.CylinderGeometry(.14, .1, .3, 14, 1, true), lit, P, .08); }
  lens.forEach((l, j) => l.forEach((P, i) => { if (P.length) g.add(many(new THREE.SphereGeometry(.12, 10, 8), M[j][i], P)); })); return { g, solid };
}
