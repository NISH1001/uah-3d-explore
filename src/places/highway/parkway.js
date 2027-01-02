// The highway 255 (Research Park Boulevard) between Old Madison Pike and MidCity, with its ramps, the exit to Research Drive, and Old Madison Pike from Huntsville Landing to the other side
// of it. Every line, arrow, word, barrier and bridge was measured on aerial pictures and on the lidar of 2024 (public/data/parklanes.json, in centimetres); ground, side streets, houses and
// trees: tools/build_wynnway.py (public/data/parkway.json), as part of MidCity's grounds like Wynn Drive (wynnway.js). Guessed: where lamps and masts stand, and how long the lights stay green.
import { CONCRETE } from '../../world/stuff.js';

// A highway is seen from further than a street between trees, but nobody on the campus (1.7 km away) has anything of it.
export const FARWAY = 750;
const mix = (a, b, t) => a + (b - a) * t, pairs = (l, k = .01) => { const o = []; for (let i = 0; i < l.length; i += 2) o.push([l[i] * k, l[i + 1] * k]); return o; };
let K = null;      // parklanes.json, in metres

// ---- bridges that follow a bend: points down the middle every few metres, with a height each. Gives the same as `deck` in midcitystreets.js.
function curved(d) {
  const p = pairs(d.pts), n = p.length, S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const T = p.map((_, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; }), end = S.at(-1), seat = s => { let i = 1; while (i < n - 1 && S[i] < s) i++; return [i, (s - S[i - 1]) / (S[i] - S[i - 1])]; };
  const P = (s, v) => { const [i, t] = seat(s), x = mix(T[i - 1][0], T[i][0], t), z = mix(T[i - 1][1], T[i][1], t), L = Math.hypot(x, z); return [mix(p[i - 1][0], p[i][0], t) - z / L * v, mix(p[i - 1][1], p[i][1], t) + x / L * v]; };
  const to = (x, z) => { let m = 1e9, r = [-1, 0]; for (let i = 1; i < n; i++) { const a = p[i - 1], X = p[i][0] - a[0], Z = p[i][1] - a[1], L = S[i] - S[i - 1], t = ((x - a[0]) * X + (z - a[1]) * Z) / L / L, c = Math.max(i > 1 ? 0 : -1, Math.min(i < n - 1 ? 1 : 2, t)), u = x - a[0] - X * c, w = z - a[1] - Z * c, q = Math.hypot(u, w); if (q < m) { m = q; r = [S[i - 1] + c * L, ((z - a[1]) * X - (x - a[0]) * Z) / L]; } } return r; };
  const y = (s, v) => { const [i, t] = seat(Math.max(0, Math.min(end, s))); return mix(d.h[i - 1], d.h[i], t) + v * (d.slope || 0) - Math.abs(v) * (d.crown || 0) + .012 + .03 * Math.max(0, Math.min(1, s / 3, (end - s) / 3)); };
  const xs = p.map(q => q[0]), zs = p.map(q => q[1]), R = Math.max(-d.l, d.r) + 2, box = [Math.min(...xs) - R, Math.min(...zs) - R, Math.max(...xs) + R, Math.max(...zs) + R];
  return { kind: 'road', l: d.l, r: d.r, open: false, s0: 0, s1: end, piers: d.piers, plain: d.plain, box, P, to, y, run: T[n >> 1], at: (x, z) => { if (x < box[0] || x > box[2] || z < box[1] || z > box[3]) return undefined; const [s, v] = to(x, z); return s >= 0 && s <= end && v >= d.l && v <= d.r ? y(s, v) : undefined; } };
}
let BRIDGES = []; export const parkDecks = () => BRIDGES;
const onDeck = (x, z, m = 0) => BRIDGES.find(d => { if (x < d.box[0] - m || x > d.box[2] + m || z < d.box[1] - m || z > d.box[3] + m) return false; const [s, v] = d.to(x, z); return s > -m && s < d.s1 + m && v > d.l - m && v < d.r + m; });
// Does a line that runs this way lie on the road beneath the bridge there? The stripes of a median on the bridge run askew to it, at 45 degrees or less; what passes below crosses it more squarely.
// Does a car that heads this way drive on the bridge here, and not on the road beneath it? 255 passes beneath the Pike and Bradford Drive, and over University Drive.
export const rides = (x, z, h) => { const d = onDeck(x, z); return !!d && Math.abs(Math.sin(h) * d.run[0] + Math.cos(h) * d.run[1]) > .5; };
const below = (x, z, ux, uz) => { const d = onDeck(x, z); return !!d && Math.abs(ux * d.run[0] + uz * d.run[1]) < .5; };

// ---- lights: the junctions as outlines that end at the stop lines (townlights.js)
export const PARK_TOWN = { exchange: { off: 27, area: [[-2240.9, 1093.4], [-2205.3, 1093.4], [-2205.3, 1119], [-2240.9, 1119]] }, ramps: { off: 41, area: [[-2361.5, 1087.8], [-2328.4, 1087.8], [-2328.4, 1118], [-2361.5, 1118]] } };
const ARMS = [['exchange', [-2241.5, 1092.5], [-2241.5, 1102], [1, 0]], ['exchange', [-2204.5, 1120.5], [-2204.5, 1110.5], [-1, 0]], ['exchange', [-2231, 1121], [-2223, 1121], [0, -1]], ['exchange', [-2206.5, 1092.5], [-2215, 1092.5], [0, 1]], ['ramps', [-2363, 1091], [-2363, 1101], [1, 0]], ['ramps', [-2327, 1118], [-2327, 1108], [-1, 0]], ['ramps', [-2356, 1119], [-2348, 1119], [0, -1]]];
export const parkArms = () => ARMS.map(([name, a, b, f]) => [name, [a, b, [.5, .82], f]]), parkMiddles = () => [['exchange', -2223, 1106], ['ramps', -2345, 1104]];

// ---- before the ground is made. world: the streets of the whole map; d: what belongs to MidCity; w: parkway.json; l: parklanes.json
const START = -1556, NO = (x, z) => x > START && z > 900;      // east of it lies the map with Huntsville Landing, which has its own paint
const PIKE = 648624521, side = (r, x) => { for (let i = 1; i < r.length; i++) { const [a, b] = [r[i - 1], r[i]]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return r.at(-1)[1]; };
const thin = (l, gap) => { const o = [l[0]]; for (const p of l.slice(1, -1)) if (Math.hypot(p[0] - o.at(-1)[0], p[1] - o.at(-1)[1]) >= gap) o.push(p); return [...o, l.at(-1)]; };
export function openParkway(world, d, w, l) {
  K = { ...l, lines: l.lines.map(([k, p]) => [k, pairs(p)]), wall: pairs(l.wall), wall2: pairs(l.wall2), lawn: l.lawn.map(p => pairs(p)), walks: l.walks.map(p => pairs(p)), clear: l.clear.map(p => pairs(p)), rails: l.rails.map(p => pairs(p)), areas: l.areas.map(p => pairs(p)), lanes: Object.fromEntries(Object.entries(l.lanes).map(([k, p]) => [k, pairs(p)])) }; BRIDGES = Object.values(l.decks).map(curved); const { w1, w2, e1, e2, route, slip } = K.lanes;
  const out = [], lay = (name, pts, more) => out.push({ id: -92000 - out.length, name, kind: 'unclassified', w: 9, pts, ...more });
  // the Pike: one street for both ways, whose line is the middle between the lanes; `off` is the lane on the right
  const road = world.roads.find(r => r.id === PIKE), old = road.pts, k = old.findIndex(p => p[0] < START), mid = x => (side(w1, x) + side(w2, x) + side(e1, x) + side(e2, x)) / 4, off = x => (side(e2, x) - side(w2, x)) / 2; road.pts = old.slice(0, k); const X = []; for (let x = START - 14; x > -2436; x -= 20) X.push(x); X.push(-2436, -2523, -2540, -2556, -2563.2);      // the last: where the loop from 255 south comes out { const i = X.findIndex(x => x < -2276); X.splice(i, 0, -2276); }
  let a = road.pts.at(-1); for (const x of X) { const b = [x, mid(x)]; lay('Old Madison Pike Northwest', [[...a], [...b]], { w: 18.8, mid: true, off: +off((a[0] + x) / 2).toFixed(2), v: 20, bridge: a[0] === -2436 || undefined }); a = b; }
  // off the Pike to the right: the line leaves from the middle of the street and draws near while the lane keeps its own way; then the ramp, 255, the exit, and Research Drive
  const P0 = [-2276, mid(-2276)], n = slip.length - 1, D = off(-2276), lean = i => D * (1 - (t => t * t * (3 - 2 * t))(i / n)), L = slip.map((p, i) => { if (!i) return P0; const q = slip[Math.min(n, i + 1)], o = slip[i - 1], g = Math.hypot(q[0] - o[0], q[1] - o[1]), ux = (q[0] - o[0]) / g, uz = (q[1] - o[1]) / g; return [p[0] + uz * lean(i), p[1] - ux * lean(i)]; }); for (let i = 1; i <= n; i++) lay('Research Park Boulevard', [[...L[i - 1]], [...L[i]]], { one: true, off: +Math.max(.02, (lean(i - 1) + lean(i)) / 2).toFixed(2), v: 12 });
  const way = thin(route.filter(([x, z]) => !onDeck(x, z, 2)), 12), fast = ([x, z]) => z > 1000 ? 14 : z > 930 ? 19 : z > -870 ? 29 : z > -960 ? 22 : z > -1040 ? 17 : 12, E = [-2170.8, -1095.6]; lay('Research Park Boulevard', [[...L[n]], [...way[0]]], { one: true, off: .02, v: 13 });
  for (let i = 1; i < way.length; i++) lay('Research Park Boulevard', [[...way[i - 1]], [...way[i]]], { one: true, off: .02, v: fast(way[i]) }); lay('Research Drive', [[...way.at(-1)], [-2182, -1094.4], E], { one: true, off: .02, v: 8 });
  // straight on past Topgolf instead, off to the right behind it, and onto University Drive: there too the line of the street lies beside the lane one comes on
  // It leaves `route` where that begins to draw over to the lane for the exit, and keeps to the third lane (nb3) as far as `uni` begins: it used to follow `route` into the exit lane and step back 3.7 m within 9 m, which slowed whoever drove straight on to 20 mph in the middle of the highway.
  { const u = K.lanes.uni, nb3 = K.lanes.nb3, far3 = p => { let m = 1e9; for (let k = 1; k < nb3.length; k++) { const a = nb3[k - 1], b = nb3[k], X = b[0] - a[0], Z = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * X + (p[1] - a[1]) * Z) / (X * X + Z * Z || 1))); m = Math.min(m, Math.hypot(a[0] + X * t - p[0], a[1] + Z * t - p[1])); } return m; };
    let i = way.findIndex(p => p[1] < u[0][1] - 9); for (let k = i; k > 0 && way[k][1] < u[0][1] + 400; k--) if (far3(way[k]) < .3) { i = k; break; }      // the last point of `route` that still lies on the third lane
    const third = thin(nb3.filter(p => p[1] < way[i][1] - 34 && p[1] > u[0][1] + 6 && !onDeck(p[0], p[1], 2)), 12), n = [-.308, .951], q = thin([...third, ...u.filter(p => p[1] < way[i][1] - 9 && p[0] < -2172)], 11), J = [[[-2170, -2001], 0], [[-2156, -1996.4], 0], [[-2140, -1991.3], .6], [[-2120, -1985.9], 1.9], [[-2100.9, -1980.45], 3.07]], A = [[way[i], 0], ...q.map(p => [p, 0]), ...J].map(([p, o]) => [[p[0] - n[0] * o, p[1] - n[1] * o], o]), quick = ([x, z]) => z > -1740 ? 29 : z > -1800 ? 23 : z > -1850 ? 18 : 15;
    for (let k = 1; k < A.length; k++) lay('Research Park Boulevard', [[...A[k - 1][0]], [...A[k][0]]], { one: true, off: +Math.max(.02, (A[k - 1][1] + A[k][1]) / 2).toFixed(2), v: quick(A[k][0]), across: true }); }
  // south on 255: from where the ramp from University Drive ends (a street of parkway.json), down the lane it becomes and then the second lane, to where the loop for the Pike leaves (another such street)
  { const { sb2, sb3 } = K.lanes, on = w.roads.find(r => r.id === 7806800)?.pts.at(-1), leave = w.roads.find(r => r.id === 7799091)?.pts[0];
    if (on && leave) { const a = sb3.filter(p => p[1] > on[1] + 30), b = sb2.filter(p => p[1] > a.at(-1)[1] + 60 && p[1] < leave[1] - 12), S = thin([...a, ...b].filter(p => !onDeck(p[0], p[1], 2)), 12), south = [on, ...S, leave];
      for (let i = 1; i < south.length; i++) lay('Research Park Boulevard', [[...south[i - 1]], [...south[i]]], { one: true, off: .02, v: i < 3 || south[i][1] > 1150 ? 20 : 29 }); } }
  const last = [[-2174.1, -1078.6], [-2173.1, -1086.5], [-2171.7, -1093], [...E], [-2169.7, -1098.7], [-2167.7, -1104], [-2163.8, -1111.8], [-2159.8, -1118.2], [-2154, -1125.6], [-2149.77, -1130]]; const on = d.roads.find(r => r.id === 7821089).pts, i = on.findIndex(p => p[1] < -1146); lay('', [...last, ...on.slice(1, i + 1).map(p => [...p])], { w: 8.6, across: true });
  const over = new Set([52657612, 52657623]); for (const r of w.roads) if (over.has(r.id)) r.bridge = true;
  // the ramps one drives: from University Drive west left onto the ramp, down it to 255 south; and off 255 south round the loop to the Pike east. The car that drives itself knows no ramps otherwise (roads.js).
  const ramps = new Map([[7814536, 9], [260867811, 12], [7806800, 17], [7799091, 17], [573660752, 12], [7815670, 9]]); for (const r of w.roads) if (ramps.has(r.id)) Object.assign(r, { kind: 'unclassified', one: true, v: ramps.get(r.id) });
  d.roads.push(...w.roads.filter(r => r.id !== 936921993), ...out); for (const p of w.parts) p.way = FARWAY; d.parts.push(...w.parts); d.way.buildings.push(...w.buildings);
  const boxes = K.areas.map(a => [Math.min(...a.map(p => p[0])), Math.min(...a.map(p => p[1])), Math.max(...a.map(p => p[0])), Math.max(...a.map(p => p[1]))]), into = (x, z) => K.areas.some((a, i) => { const b = boxes[i]; if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) return false; let c = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) if ((a[i][1] > z) !== (a[j][1] > z) && x < (a[j][0] - a[i][0]) * (z - a[i][1]) / (a[j][1] - a[i][1]) + a[i][0]) c = !c; return c; });
  d.trees.push(...w.trees.filter(([x, z, , R]) => { const m = 1 + R * .12; return ![[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].some(([a, b]) => into(x + a, z + b)) && !onDeck(x, z, 6); }));      // right beside a bridge the scan takes its edge for trees
}

// On the picture of the ground: red is black top
// The scan takes the rough ground beside the highway for concrete here and there: a strip along it is made grass again first. The island and the walks by the ramp are drawn by hand.
export function paintPark(q) {
  if (!K) return; const path = a => { q.beginPath(); a.forEach(([x, z], i) => q[i ? 'lineTo' : 'moveTo'](x, z)); q.closePath(); }, fill = (l, c) => { for (const a of l) { q.fillStyle = c; path(a); q.fill(); } };
  q.save(); q.beginPath(); for (const [a, b, x = -2285] of GREEN) q.rect(-2560, a, x + 2560, b - a); q.clip(); q.strokeStyle = '#000'; q.lineWidth = 17; for (const i of K.verge) { path(K.areas[i]); q.stroke(); } q.restore();
  const own = new Set(Object.values(K.decks).flatMap(d => d.own || [])); fill(K.clear, '#000'); fill(K.areas.filter((_, i) => own.has(i)), '#f00');
  // beneath a bridge its own road is not there: between the abutments lies a slope of concrete, and whatever road runs through below
  for (const d of BRIDGES) { if (d.plain) continue;      // a bridge over a street of another map: that street's own black top lies beneath it
    const n = Math.ceil((d.s1 - 10) / 4), at = (i, v) => d.P(5 + (d.s1 - 10) * i / n, v), a = []; for (let i = 0; i <= n; i++) a.push(at(i, d.l)); for (let i = n; i >= 0; i--) a.push(at(i, d.r)); fill([a], '#0f0'); }
  fill(K.areas.filter((_, i) => !own.has(i)), '#f00'); fill(K.walks, '#0f0'); fill(K.lawn, '#000');
}
// From where to where (north to south, and how far east) there is nothing but grass beside the highway and its ramps; the gaps are Bradford Drive and the exit to Research Drive.
const GREEN = [[-2030, -1845, -2215], [-1845, -1150], [-760, -420], [-180, 1060]];
// Is this beside the highway or a ramp, where there are neither kerbs nor lamps for people on foot?
let beside = null; export function rural(x, z, r = 4) {
  if (!K || x > (z < -1845 ? r > 9 ? -2172 : -2215 : -2285) || z > 1062 || z < -900 && z > -1150) return false; if (!beside) { beside = new Map(); for (const i of K.verge) { const a = K.areas[i]; a.forEach((p, j) => { const o = a[(j + 1) % a.length], n = Math.ceil(Math.hypot(o[0] - p[0], o[1] - p[1]) / 2); for (let k = 0; k < n; k++) { const X = mix(p[0], o[0], k / n), Z = mix(p[1], o[1], k / n), c = Math.floor(X / 16) * 65536 + Math.floor(Z / 16); beside.has(c) ? beside.get(c).push([X, Z]) : beside.set(c, [[X, Z]]); } }); } }
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of beside.get((Math.floor(x / 16) + i) * 65536 + Math.floor(z / 16) + j) || []) if (Math.hypot(p[0] - x, p[1] - z) < r) return true; return false;
}
// Where whoever turns off the Pike gives way to those on the ramp: for the car that drives itself (fsd.js), and the sign
export const PARK_YIELDS = [{ a: [-2333.2, 1071], b: [-2330.4, 1069.3], h: [-.58, -.81], sign: [-2328.1, 1067.6], box: [-2344, 1052, -2334.5, 1096], dir: [0, -1] }];

// The words on the lanes, two and a half metres tall, as strokes in a box of one by one: across, up
const GLYPH = { O: [[0, 0, 0, 1], [0, 1, 1, 1], [1, 1, 1, 0], [1, 0, 0, 0]], N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], L: [[0, 1, 0, 0], [0, 0, 1, 0]], Y: [[0, 1, .5, .5], [1, 1, .5, .5], [.5, .5, .5, 0]], E: [[1, 1, 0, 1], [0, 1, 0, 0], [0, 0, 1, 0], [0, .5, .8, .5]], X: [[0, 0, 1, 1], [0, 1, 1, 0]], I: [[.5, 0, .5, 1]], T: [[0, 1, 1, 1], [.5, 1, .5, 0]] };
// Paint, barrier, rails and lamps, for the squares of midcitystreets.js: as planWay in wynnway.js. What lies on a road beneath a bridge goes to the lists of the ground below.
export function* planPark({ seg, arrow, job, clear, terrain, METAL }) {
  if (!K) return; const low = (x, z) => terrain.heightAt(x, z), stroke = (L, a, b, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .05 || NO(...a) || NO(...b)) return; const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; seg(below(x, z, (b[0] - a[0]) / l, (b[1] - a[1]) / l) ? 'low' + L : L, a, b, w); };
  // along a chain of points: `on` metres of paint, then `gap` metres none
  const DASH = { w: [3, 0], y: [3, 0], d: [3.05, 9.15], t: [.9, 2.7], yd: [3.05, 9.15] };
  for (const [k, P] of K.lines) { const [on, gap] = DASH[k], L = k[0] === 'y' ? 'yellow' : 'white', w = k === 't' ? .08 : .065; let s = 0; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = t => [mix(a[0], b[0], t / l), mix(a[1], b[1], t / l)]; for (let t = 0; t < l - .01;) { const u = (s + t) % (on + gap), e = Math.min(l, t + Math.max(.002, u < on - .001 ? on - u : on + gap - u)); if (u < on - .001) stroke(L, at(t), at(e), w); t = e; } s += l; } yield; }
  for (const [a, b, c, d, w] of K.strokes) stroke('white', [a, b], [c, d], w); yield;
  for (const [x, z, a, b, t] of K.arrows) { if (NO(x, z)) continue; if (t) { arrow(x, z, a, b, t); continue; } const to = (u, v) => [x + a * u - b * v, z + b * u + a * v]; stroke('white', to(-1.6, 0), to(.5, 0), .11); for (const e of [-1, 1]) for (const k of [.25, .55, .85]) stroke('white', to(1.5, 0), to(.45, e * .45 * k), .07); }      // straight on
  for (const [x, z, a, b, word] of K.words) { const W = .5, G = .28, all = word.length * W + (word.length - 1) * G; [...word].forEach((c, i) => { for (const [p, q, r, s] of GLYPH[c]) { const to = (u, v) => { const o = i * (W + G) - all / 2 + u * W, f = (v - .5) * 2.5; return [x + a * f - b * o, z + b * f + a * o]; }; stroke('white', to(p, q), to(r, s), .06); } }); } yield;
  // the wall of concrete between the two halves, broad at the foot, in pieces of eight metres
  const chain = (P, step) => { const o = [P[0]]; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let j = 1; j <= n; j++) o.push([mix(a[0], b[0], j / n), mix(a[1], b[1], j / n)]); } return o; }, FORM = [[.31, -.3], [.31, .08], [.17, .33], [.09, .86]];
  for (const line of [K.wall, K.wall2]) { const P = chain(line, line === K.wall ? 8 : 4), N = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; }); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); job(...a, ({ T }) => { T.at = a; const ya = low(...a), yb = low(...b), A = (o, h, e) => [a[0] + N[i - 1][0] * o * e, ya + h, a[1] + N[i - 1][1] * o * e], B = (o, h, e) => [b[0] + N[i][0] * o * e, yb + h, b[1] + N[i][1] * o * e]; for (const e of [1, -1]) for (let k = 1; k < FORM.length; k++) { const [o0, h0] = FORM[k - 1], [o1, h1] = FORM[k], Q = [A(o0, h0, e), B(o0, h0, e), B(o1, h1, e), A(o1, h1, e)]; T.face(CONCRETE, 0xb9b4a8, e > 0 ? Q.reverse() : Q, e > 0 ? [[0, h1], [L, h1], [L, h0], [0, h0]] : [[0, h0], [L, h0], [L, h1], [0, h1]], undefined, true); } const [o, h] = FORM.at(-1); T.face(CONCRETE, 0xb9b4a8, [A(o, h, 1), B(o, h, 1), B(o, h, -1), A(o, h, -1)], [[0, 0], [L, 0], [L, .2], [0, .2]], undefined, true); }); if (!(i % 60)) yield; } }
  // the sign at the yield line: a white triangle with a red edge, its point down
  for (const { sign: [x, z], h: [a, b] } of PARK_YIELDS) { const y = low(x, z); job(x, z, ({ T }) => { T.at = [x, z]; T.block(METAL, 0x9fa3a5, x, y - .2, z, .06, 2.75, .06, 0, { solid: true }); const tri = (m, c, r, o, back) => { const p = (u, v) => [x - b * u - a * o, y + 2.2 + v, z + a * u - b * o], L = [p(-r, r * .58), p(0, -r * 1.16), p(r, r * .58)]; if (back) L.reverse(); T.face(m, c, [L[0], L[1], L[2], L[2]], [[0, 0], [1, 0], [1, 1], [1, 1]], undefined, true); }; tri(METAL, 0xb3191f, .46, .05); tri(METAL, 0xf2f2ee, .27, .058); tri(METAL, 0x8d9194, .46, .045, true); }); }
  // guard rails: a beam on posts
  for (const R of K.rails) { const P = chain(R, 3.8); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); job(...a, ({ T }) => { T.at = a; const ya = low(...a), yb = low(...b), q = (p, y, h) => [p[0], y + h, p[1]], U = [[0, 0], [L, 0], [L, .32], [0, .32]], Q = [q(a, ya, .45), q(b, yb, .45), q(b, yb, .78), q(a, ya, .78)]; T.face(METAL, 0xa9adaf, Q, U, undefined, true); T.face(METAL, 0xa9adaf, [Q[1], Q[0], Q[3], Q[2]], U, undefined, true); T.block(METAL, 0x8d9194, a[0], ya - .1, a[1], .12, .84, .12); }); } yield; }
  // lamps along the Pike, on one side and the other
  const { w2, e2 } = K.lanes; for (let x = START - 20, k = 0; x > -2425; x -= 38, k++) { if (x < -2198 && x > -2250 || x < -2285 && x > -2375) continue; const s = k % 2 ? 1 : -1, z0 = side(s > 0 ? e2 : w2, x), z = [3.6, 4.4, 5.4].map(o => z0 + s * o).find(z => clear(x, z)); if (z === undefined) continue; const h = low(x, z); job(x, z, ({ T }) => { T.at = [x, z]; T.block(METAL, 0x9fa3a5, x, h - .2, z, .2, 9.4, .2, 0, { solid: true }); T.bar(0x9fa3a5, [x, h + 9, z], [x, h + 9.5, z - s * 3], .09); T.block(METAL, 0x8c9092, x, h + 9.42, z - s * 3.2, .34, .14, .75); }); }
}

// ---- the lanes the moving cars keep to (waycars.js): chains of points in the direction they drive; v: metres per second; level: 'low' beneath the bridges, true on them; open: both ends lie at the edge of what there is
export function parkLanes(world) {
  const { nb1, nb2, nb3, sb1, sb2, sb3, w1, w2, e1, e2 } = K.lanes, hw = [nb1, nb2, nb3, sb1, sb2, sb3].map((pts, i) => ({ pts, v: [31.5, 29.5, 27.5][i % 3], level: 'low', open: true, n: 9 }));
  // the Pike goes on past Huntsville Landing, on the map to the east: its streets there have their lanes 3.6 and 7.25 m from the line
  const line = [648624518, 1494705284, PIKE].flatMap(id => world.roads.find(r => r.id === id).pts.map(p => [...p])).sort((a, b) => b[0] - a[0]).filter((p, i, l) => !i || l[i - 1][0] - p[0] > 1), beside = o => line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / L * o, p[1] + (b[0] - a[0]) / L * o]; });
  const west = l => l.filter(p => p[0] < -1562), W = [['west', -1509, 1], ['robinhood', -1307, 1], ['middle', -1048, 1], ['exchange', -2205.3, 1], ['ramps', -2328.4, 1]], E = [['west', -1537], ['robinhood', -1332.5], ['middle', -1086], ['exchange', -2240.9], ['ramps', -2361.5]], pike = (pts, stops) => ({ pts, v: 18.5, level: true, n: 7, stops: stops.map(([name, x]) => [name, 'side', x]), axis: 0 });
  return [...hw, pike([...beside(3.6), ...west(w1)], W), pike([...beside(7.25), ...west(w2)], W), pike([...west(e1), ...beside(-3.6).reverse()], E), pike([...west(e2), ...beside(-7.25).reverse()], E)];
}
