// Holmes Avenue from John Wright Drive to past Nexus on Holmes, traced on the aerial of January 2026: kerbs, the grass strip in the middle, the walks on both sides, the ramps, the middle lane's
// yellow lines and the crosswalk over the mouth of Brickell Road. The roads in the data are only middle lines, and those bend where the kerbs do not.
import { kerbs, fine } from '../../world/kerbs.js';

const NORTH = [[566, -503.2], [574, -502.4], [580, -501.8], [590, -500.8], [600, -500.1], [620, -498.2], [640, -496.5], [650, -496], [670, -495.3], [690, -494.7], [700, -494.3], [710, -493.7], [720, -493], [730, -492.3], [742, -491.7], [755, -491], [765, -490.3], [775, -489.9], [779, -489.9]];
const SOUTH = [[574, -481.2], [580, -480.7], [590, -479.6], [600, -478.7], [620, -477], [640, -475.4], [650, -474.6], [660, -474.3], [680, -473.7], [690, -473.5], [700, -473.8], [710, -474.3], [720, -474.8], [730, -475.3], [742, -476.1], [755, -476.8], [765, -477.4], [775, -477.9], [779, -478]];
const WCORNER = [[779, -489.9], [781.2, -490.3], [783.2, -491.4], [785, -493.2], [786.2, -495.6], [786.8, -498.4], [787, -503], [787.1, -512.2]], ECORNER = [[795.7, -512.2], [795.6, -499], [796.1, -496.2], [797.2, -494], [798.8, -492], [800.8, -490.6], [803.2, -489.8], [806, -489.5]];
const SWCORNER = [[779, -478], [781, -477.5], [782.4, -476.1], [783.1, -474], [783.4, -471], [783.4, -452]], SECORNER = [[791.2, -452], [791.2, -470], [791.4, -473], [792.2, -475.4], [793.6, -477.2], [795.4, -478], [798, -478.2]];
const NFAR = [[806, -489.5], [830, -489.4], [900, -489.3], [1010, -488.6], [1120, -488], [1240, -487.3]], SFAR = [[798, -478.2], [830, -477.9], [900, -477.7], [1010, -477.2], [1120, -476.6], [1240, -475.9]], CUT = 832;
const ISLAND = [[563.6, -491.1], [565.4, -491.8], [570, -491.6], [580, -490.7], [590, -489.6], [600, -488.6], [620, -486.8], [640, -485.3], [660, -484.5], [680, -484.5], [690, -484.9], [700, -485.9], [710, -486.8], [720, -487.3], [730, -487.6], [745, -487.3], [755, -486.3], [761, -485.8], [763.4, -484.9], [763.4, -484], [761, -483], [755, -482.1], [745, -481.6], [730, -481.3], [710, -480.9], [690, -481.3], [670, -481.7], [660, -482.2], [650, -482.8], [640, -483.4], [620, -484.9], [600, -486.6], [580, -488.3], [570, -489.4], [565.4, -490.2]], NOSE = [[758, -486.1], [761, -485.8], [763.4, -484.9], [763.4, -484], [761, -483], [758, -482.6]];
// middle lines of the walks, and how wide they are
const NWALK = [[574, -505], [590, -503.4], [600, -502.4], [620, -500.6], [640, -498.6], [670, -497.4], [700, -496.6], [720, -495.6], [740, -494.6], [757, -493.2], [775, -492.5], [781.4, -492.6]], SWALK = [[572, -478.8], [590, -477.8], [600, -477], [620, -475.5], [640, -473.5], [655, -472.4], [690, -471.7], [700, -471.6], [710, -472], [720, -472.7], [740, -474.1], [757, -475.2], [775, -475.7], [782.4, -475.8]];
const EWALK = [[792.6, -475.9], [806, -475.9], [CUT, -475.9]], NEWALK = [[799.4, -491.7], [806, -491.7], [CUT, -491.6]], BWALK = [[780.6, -492.6], [783, -495.4], [784.3, -499.4], [784.6, -506], [784.7, -512]], GOWALK = [[796, -475.9], [794.6, -472.6], [794, -468], [794, -452]], WIDE = 1.65;
const RAMPS = [[779.6, -492.5, 7.4, 1.9], [781.7, -491.4, 2.6, 1.6], [802, -491.7, 5, 1.8], [778.8, -475.7, 4.4, 1.8], [794.8, -475.9, 4, 1.8]], PLATES = [[780.5, -492.5], [801.2, -491.6], [780.7, -475.8], [794, -475.9]];
// One lane each way beside the wide part of the strip, two each way before it: where the cars of the town go (the inner lane), and the lines the car that drives itself keeps 3 m to the right of.
const EASTLANE = [[600, -484.3], [620, -482.8], [640, -481.3], [660, -480.1], [680, -478.8], [700, -477.8], [720, -478], [740, -478.7], [760, -479.8], [775, -480.1], [800, -480], [900, -479.6], [1010, -479.1], [1240, -477.9]], WESTLANE = [[600, -492.4], [620, -490.6], [640, -489], [660, -488.4], [680, -488.8], [700, -490.1], [715, -490.4], [730, -490], [745, -489.3], [760, -488.5], [775, -488], [800, -487.6], [900, -487.4], [1010, -486.7], [1240, -485.5]];
const LINE_E = [[600, -484.4], [620, -481.9], [640, -480.3], [660, -479.3], [680, -478.9], [690, -479], [700, -480], [715, -480.8], [730, -481.3], [745, -482], [760, -482.8], [773.23, -483.8]], LINE_W = [[773.23, -483.8], [760, -485.5], [745, -486.3], [730, -487], [715, -487.4], [700, -487.7], [690, -488.4], [680, -489.6], [660, -490.5], [640, -491.7], [620, -493.2], [602.47, -494.4]];
export const PAST_X = 598, lanePast = way => (way > 0 ? EASTLANE : [...WESTLANE].reverse()).map(p => [...p]);
// Two ways over the streets here: the ladder over the mouth of Brickell Road, and the one over Holmes Avenue between the ramps, which has no paint (aerial of January 2026; OpenStreetMap, March 2026).
export const LADDER = { name: 'brickell', a: [784.6, -491.5], b: [799, -491.5], half: 1.2 }, OVER = { name: 'nexus', a: [781.8, -478], b: [782, -489.9], half: 1.5 };

const YN = [[755, -486.1], [782, -485.7], [830, -485.5], [1010, -484.7], [1240, -483.5]], YS = [[755, -482], [782, -481.9], [830, -481.8], [1010, -480.8], [1240, -479.7]];
const at = (L, x) => { let i = 1; while (i < L.length - 1 && L[i][0] < x) i++; const [a, b] = [L[i - 1], L[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
const onRoad = (x, z) => x < 779 ? z > at(NORTH, x) - 3.2 && z < at(SOUTH, x) + 3.2 : x > 786 && x < 796.5 && z < -489 ? z > -512 : z > -493 && z < -474.6;
// a strip of even width along a line
function band(P, w) { const s = [[], []]; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / L * w / 2, z = (b[0] - a[0]) / L * w / 2; s[0].push([p[0] + x, p[1] + z]); s[1].push([p[0] - x, p[1] - z]); }); return [...s[0], ...s[1].reverse()]; }

export function newHolmes(world) {
  const id = n => world.roads.find(r => r.id === n), put = (n, f) => { const r = id(n); if (r) r.pts = f(r.pts); }, near = (p, a) => Math.hypot(p[0] - a[0], p[1] - a[1]) < .6, copy = L => L.map(p => [...p]);
  { const n = id(7824718), s = id(610302555), M = id(7824722); if (n && s) { world.roads.push({ ...n, id: -961, one: true, off: 3, zip: true, lines: true, pts: copy(LINE_W) }, { ...s, id: -962, one: true, off: 3, zip: true, lines: true, pts: copy(LINE_E) }); n.pts = [[...LINE_W.at(-1)], ...n.pts.filter(p => p[0] < 600)]; s.pts = [...s.pts.filter(p => p[0] < 600), [...LINE_E[0]]]; n.lines = s.lines = true; } if (M) M.lines = true; }
  // the walks as they lie, and the two ways over the streets from ramp to ramp
  const W = [780.6, -475.8], N = [780.6, -492.5]; for (const r of world.roads) for (const p of r.pts) if (near(p, [785.21, -475.06])) [p[0], p[1]] = W; else if (near(p, [783.78, -490.81])) [p[0], p[1]] = N;
  put(66644007, P => [...P.filter(p => p[0] >= 780).flatMap(p => near(p, [788.71, -474.94]) ? [[794, -475.9]] : [p]), ...copy(SWALK).filter(p => p[0] > 590 && p[0] < 780).reverse(), ...P.filter(p => p[0] < 590)]); put(66540973, P => [...P.filter(p => p[0] < 590), ...copy(NWALK).filter(p => p[0] > 590 && p[0] < 780), [...N]]);
  put(597421784, () => copy([W, OVER.a, OVER.b, N])); put(66643770, P => [...copy([N, LADDER.a, [791.11, -491.5], LADDER.b, [802, -491.7]]), ...P.filter(p => p[0] > 806)]); put(58323486, P => { const far = P.filter(p => p[1] < -512), b = copy(BWALK).slice(1); return P[0][1] > P.at(-1)[1] ? [[...N], ...b, ...far] : [...far, ...b.reverse(), [...N]]; });
  // on the older ground: the last metres before its edge run over into the true kerbs
  world.lawn = [...(world.lawn || []), { pts: [[574, -503.6], [580, -502.4], [591, -500.7], [591, -506], [574, -508]] }, { pts: [[574, -480.4], [580, -480.4], [591, -479.5], [591, -473], [574, -474]] }, { pts: ISLAND }]; world.paved = [...(world.paved || []), { pts: band([[574, -504.9], [591, -503.3]], WIDE) }, { pts: band([[572, -478.6], [591, -477.7]], WIDE) }];
  world.trees = world.trees.filter(t => !(t[0] > 590 && t[0] < CUT && onRoad(t[0], t[1])));
  // paint: the lane in the middle for turning left either way, solid outside and dashed inside; lane lines; the ladder and its stop line
  const Y = world.yellow ||= [], w = world.white ||= []; for (const [a, b] of [[759, 781.8], [797, 939], [953, 1109], [1122, 1236]]) for (const [L, k] of [[YN, 1], [YS, -1]]) { const z = x => at(L, x), n = Math.ceil((b - a) / 12); for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n; Y.push([p, z(p), q, z(q), .055]); } for (let x = a + 3; x < b - 3; x += 12.2) Y.push([x, z(x) + k * .3, x + 3, z(x + 3) + k * .3, .055]); }
  for (const [x, z] of [[592.5, -496.8], [604.5, -495.7], [617, -494.5], [629, -493.6], [641.5, -492.7], [653.8, -492], [666, -491.5], [678.5, -491.1], [691, -490.8]]) w.push([x - 1.4, z - .1, x + 1.4, z + .1, .055]); for (const [x, z] of [[596.5, -482.9], [608.7, -481.9], [621, -480.8], [633, -479.8], [645, -479.1], [657.5, -478.5]]) w.push([x - 1.4, z - .1, x + 1.4, z + .1, .055]);
  { const { a, b, half } = LADDER; w.push([785.2, a[1] - half, 798, a[1] - half, .12], [784, a[1] + half, 800.2, a[1] + half, .12]); for (const x of [786.2, 788.05, 789.9, 791.75, 793.6, 795.45, 797.3]) w.push([x, a[1] - half, x, a[1] + half, .15]); w.push([787.6, -494.7, 791.2, -494.7, .2]); }
}

// The picture that tells asphalt (red) from paving (green; yellow is both: the gutter, paved but driven on). The same for every ground it lies on.
export function paintHolmes(q) {
  const path = l => { q.beginPath(); l.forEach(([x, z], i) => q[i ? 'lineTo' : 'moveTo'](x, z)); }, fill = (l, c) => { q.fillStyle = c; path(l); q.fill(); }, line = (l, w, c) => { q.strokeStyle = c; q.lineWidth = w; path(l); q.stroke(); }, upto = L => [L[0], [CUT, at(L, CUT)]]; q.save(); q.lineJoin = 'round'; q.lineCap = 'butt';
  fill([[588, -512], [797.4, -512], [799, -497], [CUT, -492.6], [CUT, -475.2], [798, -475.2], [796, -470], [796.6, -452], [781, -452], [781, -469], [588, -469]], '#000');
  const N = [...NORTH, ...WCORNER.slice(1), ...ECORNER, ...upto(NFAR).slice(1)], S = [...SOUTH, ...SWCORNER.slice(1), ...SECORNER, ...upto(SFAR).slice(1)]; fill([...N, ...[...S].reverse()], '#f00');
  fill(ISLAND, '#000'); fill(NOSE, '#0f0'); for (const l of [NWALK, SWALK, EWALK, NEWALK, BWALK, GOWALK]) line(l, WIDE, '#0f0'); for (const [x, z, w, d] of RAMPS) { q.fillStyle = '#0f0'; q.fillRect(x - w / 2, z - d / 2, w, d); }
  for (const l of [NORTH, WCORNER, ECORNER, upto(NFAR), SOUTH, SWCORNER, SECORNER, upto(SFAR), [...ISLAND, ISLAND[0]]]) line(l, .5, '#ff0'); q.restore();
}

// Kerbs, with a gap at each ramp, and the red plates in the ramps.
export function buildHolmes(T, y) {
  const upto = L => [L[0], [CUT, at(L, CUT)]], gaps = [[782.6, -491.1, 1.3], [798.9, -491.8, 1.5], [782.4, -476.1, 1.3], [792.5, -475.9, 1.3]], open = P => { const out = [[]]; for (const p of P) if (gaps.some(([x, z, r]) => Math.hypot(p[0] - x, p[1] - z) < r)) { if (out.at(-1).length) out.push([]); } else out.at(-1).push(p); return out.filter(l => l.length > 1); };
  for (const l of [NORTH, SOUTH, WCORNER, ECORNER, SWCORNER, SECORNER, upto(NFAR), upto(SFAR)]) for (const p of open(fine(l))) kerbs(T, y, p); kerbs(T, y, fine([...ISLAND, ISLAND[0]]));
  for (const [x, z] of PLATES) { T.at = [x, z]; T.block(11, 0x7a3f30, x, y(x, z) - .03, z, .65, .055, 1.4); }
}
