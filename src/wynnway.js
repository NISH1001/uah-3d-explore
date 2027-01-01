// Wynn Drive from Technology Drive north to University Drive, two kilometres of it: the lanes, the strips of lawn between the halves, stop lines, arrows, lamps and the lights at Bradford Drive
// and Holmes Avenue. Measured to about 30 cm on aerial pictures that were laid out straight along the line C. Ground, side streets, houses and trees: tools/build_wynnway.py, as part of MidCity's
// grounds (midcity.js), and its paint and lamps as part of MidCity's squares (midcitystreets.js). Guessed: where each lamp and mast stands, and how long the lights stay green.

const C0 = [-929.1, 306.2, -968.4, 271.1, -1015.9, 228.3, -1019.5, 224.9, -1022.4, 222.0, -1025.0, 219.1, -1028.2, 215.3, -1035.0, 206.6, -1037.4, 203.4, -1039.0, 201.0, -1041.1, 197.6, -1047.1, 187.3, -1049.0, 183.8, -1050.3, 181.2, -1051.9, 177.5, -1053.8, 172.9, -1056.2, 166.3, -1058.1, 160.6, -1059.3, 156.8, -1060.6, 152.0, -1063.6, 139.3, -1065.0, 132.5, -1066.3, 125.6, -1070.2, 102.9, -1071.8, 93.1, -1085.6, -3.9, -1089.2, -27.7, -1109.5, -149.0, -1111.7, -162.8, -1119.3, -215.3, -1120.0, -221.2, -1121.3, -234.2, -1123.0, -248.0, -1123.5, -254.0, -1124.0, -261.0, -1124.7, -274.0, -1124.9, -280.0, -1124.9, -286.0, -1122.9, -373.9, -1121.8, -478.9, -1121.5, -488.9, -1119.2, -528.9, -1118.1, -550.8, -1117.2, -562.8, -1116.4, -571.7, -1111.9, -607.5, -1109.9, -620.3, -1104.2, -652.8, -1103.0, -658.7, -1101.7, -664.5, -1094.7, -693.7, -1092.6, -701.4, -1086.4, -723.6, -1082.7, -736.0, -1069.9, -776.1, -1066.5, -786.5, -1056.2, -816.8, -1036.8, -874.6, -1019.4, -925.7, -993.1, -1003.4, -983.6, -1030.8, -960.3, -1100.0, -942.8, -1151.1, -906.8, -1254.0, -877.9, -1342.3, -853.4, -1414.3, -839.5, -1456.0, -837.8, -1460.7, -836.0, -1465.4, -831.5, -1476.1, -819.0, -1507.7];
// Wynn Drive passes the campus at 800 m. It is a street between trees and not a town one sees from afar: it comes, and is shown, only from so near. So whoever stays on the campus has nothing of it.
export const WAY = 450;
// s: metres along the road from its south end, going north (0 is 42 m from the start of the line). Everything else is metres right of the line for somebody who drives north.
const FROM = -42, C = (() => { const l = []; for (let i = 0; i < C0.length; i += 2) l.push([C0[i], C0[i + 1]]); let s = FROM; return l.map((p, i) => { if (i) s += Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]); return [...p, s]; }); })();
const mix = (a, b, t) => a + (b - a) * t, look = (T, s) => { if (s <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (s <= T[i][0]) return mix(T[i - 1][1], T[i][1], (s - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T.at(-1)[1]; };
const seat = s => { let i = 1; while (i < C.length - 1 && C[i][2] < s) i++; const [a, b] = [C[i - 1], C[i]], L = b[2] - a[2], t = (s - a[2]) / L; return [mix(a[0], b[0], t), mix(a[1], b[1], t), (b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
// which way the road runs there, without the small corners of the line
const way = s => { const a = seat(s - 5), b = seat(s + 5), L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
export const at = (s, o) => { const [x, z] = seat(s), [u, v] = way(s); return [x - v * o, z + u * o]; };
const reach = C.at(-1)[2], box = [Math.min(...C.map(p => p[0])) - 30, Math.min(...C.map(p => p[1])) - 30, Math.max(...C.map(p => p[0])) + 30, Math.max(...C.map(p => p[1])) + 30];
const find = (x, z) => { let m = 1e9, r = null; for (let i = 1; i < C.length; i++) { const [a, b] = [C[i - 1], C[i]], X = b[0] - a[0], Z = b[1] - a[1], L = X * X + Z * Z, t = Math.max(0, Math.min(1, ((x - a[0]) * X + (z - a[1]) * Z) / L)), p = x - a[0] - X * t, q = z - a[1] - Z * t, d = Math.hypot(p, q); if (d < m) { m = d; r = [a[2] + (b[2] - a[2]) * t, d * Math.sign(X * q - Z * p)]; } } return r; };

// The kerbs on the west and the east side, and the strips of lawn: from, to, west edge, east edge
const W = [[-42, -11.7], [40, -11.7], [60, -12.5], [80, -14.6], [150, -14.6], [180, -14], [230, -13.5], [370, -13.1], [400, -12.7], [745, -12.7], [775, -11.2], [800, -9.7], [840, -10.5], [1000, -10.5], [1110, -10], [1470, -9.9], [1500, -10.9], [1900, -11]];
const E = [[-42, 9.9], [200, 9.6], [370, 9.8], [400, 10.3], [560, 10.3], [600, 11.5], [640, 11.6], [690, 9.1], [800, 8.4], [1100, 8.4], [1470, 8.7], [1500, 7.7], [1790, 7.7], [1820, 9.6], [1845, 12.2], [1900, 12.8]];
const LAWNS = [[241, 315, -3.1, 2.6], [341, 470, -3.2, 2.5], [497, 554, -2.8, 2.9]];
const JUNCTIONS = { bradford: [637, 681, -17, 20], holmes: [1569.5, 1610.5, -15, 15] };
// Paint: lines of the lanes. `u`: all along, `b`: broken
const YELLOW = [[[-42, -1.7], [90, -1.7], [115, -3.6], [152, -4.1], [170, -3.5], [215, -3.5], [236, -3.6]], [[-42, 1.6], [100, 1.7], [152, 1.3]], [[170, -3.1], [215, -3.1]], [[238, -3.6], [318, -3.6]], [[238, 3.1], [318, 3.1]], [[338, -3.7], [370, -3.6], [400, -3.3], [473, -3.3]], [[338, 3], [473, 3.1]], [[494, -3.3], [557, -3.3]], [[494, 3.3], [557, 3.4]], [[560, -3.2], [585, -1.9], [636, -1.9]], [[683, 1.9], [758, 1.9]],
  [[758, -1.9], [800, -2.2], [840, -2.9], [1000, -2.9], [1110, -2.4], [1470, -2.4], [1500, -3.4], [1568, -3.4]], [[758, 1.6], [800, 1.6], [840, .8], [1000, .8], [1110, 1.4], [1470, 1.4], [1500, .4], [1568, .4]], [[1612, -3.6], [1800, -3.6], [1850, -4.2], [1879, -4.2]], [[1612, .2], [1790, .2], [1822, .8]]];
const TURN = [[-42, 90, .32, 0], [-42, 100, -.32, 1], [762, 1535, .32, 11], [762, 1535, -.32, 12], [1650, 1790, .32, 13], [1650, 1790, -.32, 14]];      // the lane in the middle is for turning from both sides: a broken line inside the whole one
const BROKEN = [[[-42, -8.3], [80, -8.3], [110, -9.6], [152, -10.5], [370, -9.9], [400, -9.2], [634, -9.2]], [[-42, -5], [90, -5], [115, -6.9], [152, -7.3], [180, -6.7], [370, -6.5], [400, -5.7], [634, -5.7]], [[-42, 5.3], [152, 5.5], [320, 6], [370, 6.4], [400, 6.9], [560, 7], [600, 7.6], [634, 7.8]],
  [[684, -5.5], [760, -5.5], [800, -5.9], [840, -6.7], [1000, -6.7], [1110, -6.2], [1470, -6.2], [1500, -7.1], [1568, -7.1]], [[690, 5.4], [760, 5.2], [800, 5.1], [840, 4.6], [1000, 4.6], [1110, 5.1], [1470, 5.1], [1500, 4.1], [1566, 4.1]], [[1613, -7.2], [1850, -7.5], [1879, -7.5]], [[1612, 3.9], [1790, 3.9], [1830, 4.1]]];
const WHOLE = [[[82, -11.1], [138, -11]], [[183, 2.3], [216, 2.5]], [[684, -8.9], [745, -8.9]], [[684, -1.9], [745, -1.9]], [[578, 3.5], [600, 2.4], [636, 2.2]], [[578, 3.5], [600, 4.3], [636, 4.2]], [[1835, -.8], [1879, -.7]], [[1835, 2.6], [1879, 2.6]], [[1835, 5.9], [1879, 5.9]], [[1835, 9.2], [1879, 9.2]]];
const STOPS = [[636, -1.9, 11.2], [683, -8.9, 1.9], [1568.5, -3.4, 7.4], [1611.5, -10.7, -3.6], [1880, -4.1, 12.3]];
// Arrows: where, and to which side (-1 left, 1 right) for somebody driving north (1) or south (-1)
const ARROWS = [[192, .3, -1, 1], [212, .3, -1, 1], [592, .1, -1, 1], [618, .1, -1, 1], [700, 0, -1, -1], [724, 0, -1, -1], [700, -10.8, 1, -1], [90, -12.8, 1, -1], [1556, -1.5, -1, 1], [1624, -1.7, -1, -1], [1850, -2.4, -1, 1], [1850, 1, -1, 1], [1850, 10.8, 1, 1]];
// Masts of the lights: the foot, the end of the arm, and which way those look who wait for it
const MASTS = [['bradford', [689, 11.4], [689, 1.4], 1, 0], ['bradford', [633, -14.6], [633, -4.2], -1, 0], ['bradford', [644, 15.5], [655, 15.5], 0, 1], ['bradford', [675, -16], [663, -16], 0, -1], ['holmes', [1613.5, 10], [1613.5, .2], 1, 0], ['holmes', [1566.5, -13], [1566.5, -4], -1, 0], ['holmes', [1577, 13], [1588, 13], 0, 1], ['holmes', [1604, -14], [1593, -14], 0, -1]];
const off = (s, more = 0) => Object.values(JUNCTIONS).some(([a, b]) => s > a - more && s < b + more);

// What the lights and the car that drives itself need to know (townlights.js): the junctions as outlines that end at the stop lines
export const WAY_TOWN = Object.fromEntries(Object.entries(JUNCTIONS).map(([k, [a, b, l, r]], i) => [k, { off: 15 + i * 23, area: [at(a, l), at(a, r), at(b, r), at(b, l)] }]));

// The lane one drives in, as far right of the line as its middle is: going north, going south. They begin and end where the streets that are there already go on.
const NB = [[-42, 7.8], [40, 3.5], [100, 3.6], [170, 4], [320, 4.6], [560, 5.2], [600, 6], [636, 6], [690, 3.7], [760, 3.5], [800, 3.4], [840, 2.7], [1000, 2.7], [1110, 3.2], [1470, 3.2], [1500, 2.2], [1790, 2.1], [1900, 6]];
const SB = [[-42, -7.6], [40, -3.3], [90, -3.3], [115, -5.2], [320, -5.1], [370, -5], [400, -4.5], [560, -4.5], [600, -3.8], [690, -3.7], [760, -3.8], [800, -4], [840, -4.8], [1000, -4.8], [1110, -4.3], [1470, -4.3], [1500, -5.3], [1790, -5.4], [1900, -8.3]];
const A = 40, B = 1780, STEP = 20;      // between these both ways are one street; before and after, each half is its own, up to the streets on either side

// Before the ground is made. world: the streets of the whole map; d: what belongs to MidCity; w: data/wynnway.json
export function openWay(world, d, w) {
  const all = [...world.roads, ...d.roads], road = id => all.find(r => r.id === id), out = [], lay = (pts, off, more) => out.push({ id: -91000 - out.length, name: 'Wynn Drive Northwest', kind: 'unclassified', w: 18, v: 15, off, pts, ...more });
  // the corners of other streets in the middle of this one
  const hubs = [...all, ...w.roads].filter(r => /^(Bradford|Holmes)/.test(r.name || '')).flatMap(r => [r.pts[0], r.pts.at(-1)]).map(p => [p, find(...p)]).filter(([, [s, o]]) => Math.abs(o) < 4 && s > A && s < B);
  const mid = s => (look(NB, s) + look(SB, s)) / 2, half = s => (look(NB, s) - look(SB, s)) / 2, S = []; for (let s = A; s <= B + .1; s += STEP) S.push(s); for (const [, [s]] of hubs) { const k = S.findIndex(q => Math.abs(q - s) < STEP / 2 + .1); if (k > 0) S[k] = s; }
  const P = S.map(s => { const h = hubs.find(([, [q]]) => Math.abs(q - s) < .5); return h ? [...h[0]] : at(s, mid(s)); }); for (let i = 1; i < S.length; i++) lay([[...P[i - 1]], [...P[i]]], +half((S[i - 1] + S[i]) / 2).toFixed(2), {});
  // a half by itself, from a street that is there to the one street: its line draws near while the lane keeps its own way
  const join = (p, o0, k, north) => { const [s0, a] = find(...p), e = s0 < A ? A : B, T = north ? NB : SB, side = north ? 1 : -1, n = Math.round(Math.abs(e - s0) / 10), q = []; for (let i = 0; i <= n; i++) { const t = i / n, s = mix(s0, e, t), l = i === n ? mid(e) : mix(a, mid(e), t * t * (3 - 2 * t)); q.push([s, l]); } const pts = q.map(([s, l], i) => !i ? [...p] : i === n ? [...P[k]] : at(s, l)), lane = i => { const [s, l] = q[i], t = i / n; return side * mix(a + side * o0, look(T, s), Math.min(1, t * 2)) - side * l; };
    for (let i = 1; i <= n; i++) { const two = [pts[i - 1], pts[i]].map(c => [...c]); lay(north === (s0 < A) ? two : two.reverse(), +Math.max(.02, (lane(i - 1) + lane(i)) / 2).toFixed(2), { one: true, w: 9 }); } };
  const cross = (r, z) => { for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]]; if ((a[1] - z) * (b[1] - z) < 0) return [i, [mix(a[0], b[0], (z - a[1]) / (b[1] - a[1])), z]]; } };
  const south = road(7821236), north = road(332323744); { const [i, p] = cross(south, 301); south.pts.splice(0, i, p); join(p, south.off, 0, false); } { const [i, p] = cross(north, 301); north.pts.splice(i, 1e9, p); join(p, north.off, 0, true); }
  const up = road(332477354), down = road(645048697); up.pts.shift(); join(up.pts[0], 0, P.length - 1, true); down.pts.pop(); join(down.pts.at(-1), 0, P.length - 1, false);
  d.roads = d.roads.filter(r => r.id !== 7821235); d.roads.push(...w.roads, ...out); for (const p of w.parts) p.way = WAY; d.parts.push(...w.parts); d.trees.push(...w.trees.filter(([x, z, , R]) => !inWay(x, z, 1 + R * .1))); d.way = w;
}
export const inWay = (x, z, m = 0) => { if (x < box[0] || x > box[2] || z < box[1] || z > box[3]) return false; const [s, o] = find(x, z); return o > look(W, s) - m && o < look(E, s) + m; };

// On the picture of the ground: red is black top, black is lawn
export function paintWay(q) {
  const S = []; for (let s = FROM + 1; s <= 1884; s += 3) S.push(s); const area = (l, c) => { q.fillStyle = c; q.beginPath(); l.forEach(([x, z], i) => q[i ? 'lineTo' : 'moveTo'](x, z)); q.closePath(); q.fill(); };
  area([...S.map(s => at(s, look(W, s))), ...[...S].reverse().map(s => at(s, look(E, s)))], '#f00');
  for (const [a, b, l, r] of LAWNS) { const m = (l + r) / 2, h = (r - l) / 2, o = []; for (let k = 0; k <= 8; k++) { const t = Math.PI * k / 8; o.push(at(a + h - Math.sin(t) * h, m + Math.cos(t) * h)); } for (let s = a + h + 6; s < b - h; s += 6) o.push(at(s, l)); for (let k = 0; k <= 8; k++) { const t = Math.PI * k / 8; o.push(at(b - h + Math.sin(t) * h, m - Math.cos(t) * h)); } for (let s = b - h - 6; s > a + h; s -= 6) o.push(at(s, r)); area(o, '#000'); }
}

// Paint and lamps, for the squares of midcitystreets.js. seg: one stroke; arrow: one arrow; job: something built in the square of a spot; clear: lawn, where a post can stand
export function* planWay({ seg, arrow, job, clear, y, METAL }) {
  const near = z => z < 299, stroke = (L, a, b, w) => { if (near(a[1]) && near(b[1])) seg(L, a, b, w); }, along = (L, T, w, o = 0, from = T[0][0], to = T.at(-1)[0], on = 3, gap = 0) => { for (let s = from; s < to - .5; s += on + gap) { const e = Math.min(to, s + on); stroke(L, at(s, look(T, s) + o), at(e, look(T, e) + o), w); } };
  for (const T of YELLOW) { along('yellow', T, .055); yield; } for (const [a, b, o, k] of TURN) { along('yellow', YELLOW[k], .055, o, a, b, 3, 9); yield; } for (const T of BROKEN) { along('white', T, .055, 0, T[0][0], T.at(-1)[0], 3, 9); yield; } for (const T of WHOLE) along('white', T, .06);
  for (const [s, a, b] of STOPS) stroke('white', at(s, a), at(s, b), .28); for (let s = 606; s < 636; s += 5) { stroke('white', at(s, 2.4), at(s + 1, 3.3), .07); stroke('white', at(s + 1, 3.3), at(s, 4.2), .07); } yield;
  for (let o = -12; o < 11.2; o += 1.3) stroke('white', at(638.6, o), at(641, o), .28); for (let s = 644; s < 671; s += 1.3) stroke('white', at(s, 15.8), at(s, 18.2), .28);      // on foot over Wynn Drive and over Bradford Drive
  for (const [s, o, t, d] of ARROWS) { const [x, z] = at(s, o), [u, v] = way(s); arrow(x, z, u * d, v * d, t); } yield;
  for (let s = -30, k = 0; s < 1800; s += 34, k++) { if (off(s, 8)) continue; const right = k % 2 === 0, e = right ? 1 : -1, q = [1.5, 2.2, 3].map(m => at(s, look(right ? E : W, s) + e * m)).find(p => near(p[1]) && clear(...p)); if (!q) continue; const [u, v] = way(s), ix = v * e, iz = -u * e, [x, z] = q, h = y(x, z); job(x, z, ({ T }) => { T.at = [x, z]; T.block(METAL, 0x9fa3a5, x, h - .2, z, .2, 9.4, .2, 0, { solid: true }); T.bar(0x9fa3a5, [x, h + 9, z], [x + ix * 3, h + 9.5, z + iz * 3], .09); T.block(METAL, 0x8c9092, x + ix * 3.2, h + 9.42, z + iz * 3.2, .34, .14, .75, Math.atan2(iz, ix) + Math.PI / 2); }); yield; }
}

// The arms of the lights as wynn.js builds them: the foot, the end of the arm, how far along the heads hang, and where they look; by junction
export const wayArms = () => MASTS.map(([name, a, b, n, e]) => { const [u, v] = way(a[0]), f = n ? [-u * n, -v * n] : [v * e, -u * e]; return [name, [at(...a), at(...b), [.45, .72, .95], f]]; });
export const wayMiddles = () => Object.entries(JUNCTIONS).map(([k, [a, b]]) => [k, ...at((a + b) / 2, 0)]);

// The lanes the moving cars keep to (waycars.js), two each way, in the direction they drive. They end at the stop lines on either side.
export function wayLanes() {
  const line = (T, from, to) => { const l = [], d = Math.sign(to - from) * 8; for (let s = from; (to - s) * d > 0; s += d) l.push(at(s, look(T, s))); l.push(at(to, look(T, to))); return l; }, N = [...NB.slice(1, -1), [1840, 4.2], [1900, 4.2]], R = [[-42, 7.6], [152, 7.5], [370, 8.1], [400, 8.6], [600, 9.4], [690, 7.2], [840, 6.5], [1000, 6.5], [1110, 6.8], [1470, 6.8], [1500, 5.9], [1790, 5.8], [1840, 7.5], [1900, 7.5]], I = [[-42, -3.4], ...SB.slice(1, -2), [1790, -5.4], [1900, -5.6]], O = [[-42, -6.7], [90, -6.7], [115, -8.3], [152, -8.9], [370, -8.2], [400, -7.5], [634, -7.5], [690, -7.2], [760, -7.3], [840, -8.6], [1000, -8.6], [1110, -8.1], [1470, -8.1], [1500, -9], [1900, -9.1]];
  const stops = a => a.map(([name, s]) => [name, 'main', at(s, 0)[1]]), up = stops([['bradford', 634.5], ['holmes', 1567]]), down = stops([['holmes', 1613], ['bradford', 684.5]]), lane = (pts, stops) => ({ pts, v: 17.5, n: 5, stops, axis: 1 }); return [lane(line(N, 30, 1877), up), lane(line(R, 30, 1877), up), lane(line(I, 1870, -36), down), lane(line(O, 1870, -36), down)];
}
// For those on foot (waywalkers.js): a place on the road, how far out its kerb is on the east (1) or west (-1) side, and where along the road a place of the map lies (nothing if it is far off)
export const roadAt = at, kerbAt = (s, hand) => look(hand > 0 ? E : W, s), alongRoad = (x, z) => x < box[0] - 170 || x > box[2] + 170 || z < box[1] - 90 || z > box[3] + 90 ? null : find(x, z);
