// The Fitness Court of MidCity Huntsville: an outdoor gym on the lawn between Nunnuhsae Park Drive and the pond (OpenStreetMap way 1347696838), built after the owner's photo of 17 November 2026 and named after
// the campaign that sets such courts up all over the country. The camera of that photo was worked out from the picture: with the wall taken as 9.8 m long, the ends of the wall, the joints of the tiles, Anthem House
// behind it and the fall of the lawn all fit the place on the map to within a metre, and nearly every size below was measured that way.
// Axes of the court: x along the wall from left to right as one looks at it, y up from the tiles, z away from its painted face, across the tiles towards the pond.
// Seen in the photo: everything on the front. Guessed: the back of the wall, how thick it is, how the boxes look from behind, the small signs on the tiles, and who trains there.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Mould, stuff, OPEN, dusk } from '../../render/realstuff.js';
import { letgo, soon } from '../../render/letgo.js';
import { lots } from '../../world/town.js';
import { paintArt, paintLetters, paintFloor, WIDE, LOW, HIGH, DEEP } from './fitcourtart.js';
import { Trainees, Exercise } from '../../activities/fitcourtmoves.js';
import { O, TURN, H, world, local, BOXES } from './fitcourtplace.js';

const PI = Math.PI;

const APRON = [-H - .85, H + .85, -.62, DEEP + 1.02], ring = m => [[APRON[0] - m, APRON[2] - m], [APRON[1] + m, APRON[2] - m], [APRON[1] + m, APRON[3] + m], [APRON[0] - m, APRON[3] + m]].map(p => world(...p));
export const COURT_PLACES = [['Fitness Court', ...world(-1.8, 14.6), ...world(0, 0)]];
// Ground paint, on a canvas in metres of the map: '#0f0' is concrete, '#000' lawn. Only what lies under the slab, so that no grass grows through it.
export function paintCourt(q) { q.fillStyle = '#0f0'; q.beginPath(); ring(-.02).forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](...p)); q.closePath(); q.fill(); }
// Trees of the scan that would stand on the court or hang over it.
export const courtTree = t => { const [x, z] = local(t[0], t[1]); return x > APRON[0] - 2 && x < APRON[1] + 2 && z > APRON[2] - 1.5 && z < APRON[3] + 2; };
// The scan of the ground is older than the court. As the builders did, the ground is made level under it and a little round it, before anything is made of the heights; then the lawn meets the apron, and falls away from there as in the photo.
let level = null;
export function levelCourt(d) {
  for (const p of d.parts) { const at = (i, j) => { const [x, z] = local(p.x0 + i * 2, p.z0 + j * 2); return Math.hypot(Math.max(APRON[0] - x, 0, x - APRON[1]), Math.max(APRON[2] - z, 0, z - APRON[3])); }, near = []; for (let j = 0; j < p.nz; j++) for (let i = 0; i < p.nx; i++) { const e = at(i, j); if (e < 6) near.push([j * p.nx + i, e]); } if (!near.length) continue;
    level ??= Math.max(...near.filter(n => n[1] === 0).map(n => p.h[n[0]])) - .03; for (const [k, e] of near) { const t = Math.max(0, Math.min(1, (e - 2) / 4)), w = 1 - t * t * (3 - 2 * t); p.h[k] += (level - p.h[k]) * w; } }
}
// Its name on the map and in the corner of the screen.
export function nameCourt(w) { const P = [[-H, -.3], [H, -.3], [H, .1], [-H, .1], [-H, -.3]].map(p => world(...p)); w.buildings.push({ name: 'Fitness Court', pts: P }); }

const STEEL = 0xb3b8bb, BLACK = 0x17181a, POST = ['coat', BLACK];
// The arms on the wall, a pair each: x of both, how far the top stands out, how high it is, bars [z, y, ends bent down], and what hangs from them: [which arm, z, y where it is tied, y of the ring's middle, turn, kind]
const ARMS = [
  { x: [-4.83, -4.17], z: 1.25, y: 2.46, bars: [[1.2, 2.37], [.7, 2.03]], hang: [[0, 1.26, 2.36, .8, .1, 'loop'], [1, 1.26, 2.36, .8, 1.25, 'loop']] },
  { x: [-2.44, -1.79], z: 1.2, y: 2.46, bars: [[1.15, 2.37], [.68, 2.03]], hang: [[0, 1.21, 2.36, .8, .2, 'loop'], [1, 1.21, 2.36, .8, -.15, 'loop']] },
  { x: [.35, 1.01], z: .36, y: 2.16, bars: [[.35, 2.09, 1]], hang: [] },
  { x: [1.63, 2.29], z: 1.15, y: 2.77, bars: [[1.1, 2.68]], hang: [[0, 1.16, 2.62, 2.04, .85, 'ring'], [1, 1.16, 2.62, 2.04, .3, 'ring'], [0, .8, 2.28, .94, .1, 'ring'], [1, .8, 2.28, .93, 1.2, 'ring'], [.22, 1.1, 2.68, .72, .2, 'step']] },
  { x: [2.8, 3.61], z: .55, y: 2.46, bars: [[.54, 2.38, 1]], hang: [] },
  { x: [4.13, 4.79], z: 1.17, y: 3.11, bars: [[.72, 2.37]], hang: [[0, 1.2, 2.9, 2.04, .2, 'ring'], [1, 1.2, 2.9, 2.04, .55, 'ring'], [0, .86, 2.4, .94, 1.1, 'ring'], [1, .86, 2.4, .93, .15, 'ring']] }];
// The low blocks for lunges: x0, x1, z of the front, height of the upright foot, height of the top
const BLOCKS = [[-.65, -.28, 3.5, .055, .18], [-.65, -.28, 5.68, .055, .18], [-.65, -.28, 8, .055, .18], [.14, .9, 4.6, .12, .27], [.12, .89, 6.92, .12, .27], [1.2, 1.72, 3.56, .055, .17], [1.17, 1.7, 5.74, .055, .17], [1.16, 1.69, 8.05, .055, .17]];

// A bent pipe: straight pieces with round corners.
class Bent extends THREE.CurvePath { constructor(P, r) { super(); const V = P.map(p => new THREE.Vector3(...p)); let a = V[0]; for (let i = 1; i < V.length - 1; i++) { const u = V[i - 1].clone().sub(V[i]), w = V[i + 1].clone().sub(V[i]), d = Math.min(r, u.length() * .48, w.length() * .48), b = V[i].clone().addScaledVector(u.normalize(), d), c = V[i].clone().addScaledVector(w.normalize(), d); this.add(new THREE.LineCurve3(a, b)); this.add(new THREE.QuadraticBezierCurve3(b, V[i], c)); a = c; } this.add(new THREE.LineCurve3(a, V.at(-1))); } }
const pipe = (M, P, r = .02, bend = .08, n = 9, hex = STEEL) => { const c = new Bent(P, bend); M.geo('steel', hex, new THREE.TubeGeometry(c, Math.max(4, P.length * 6), r, n, false)); };
const wall6 = (M, name, hex, P, y0, y1) => P.forEach((a, i) => { const b = P[(i + 1) % P.length]; M.quad(name, hex, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]]); });
const hardQuad = (M, a, b, c, d) => { for (const p of [a, b, c, a, c, d]) M.hard.push(new THREE.Vector3(...p)); };

function build(M, N) {      // M: seen from far away, N: small things, only near by
  // ---- the slab: a pale concrete apron with the black bevelled edge on it, down to the lawn on every side
  const [x0, x1, z0, z1] = APRON, A = -.045, E = .27, pale = 0xcfc3aa; for (const [a, b, c, d] of [[x0, x1, DEEP + E, z1], [x0, -H - E, z0, DEEP + E], [H + E, x1, z0, DEEP + E], [-H - E, H + E, z0, -.3]]) M.box('plaster', pale, a, b, -.9, A, c, d);
  for (const x of [-3.9, -1.95, 0, 1.95, 3.9]) M.box('paint', 0x5d5748, x - .003, x + .003, A, A + .0015, DEEP + E, z1); for (const z of [2.4, 4.9, 7.4, DEEP + E]) for (const s of [-1, 1]) M.box('paint', 0x5d5748, s > 0 ? H + E : x0, s > 0 ? x1 : -H - E, A, A + .0015, z - .003, z + .003);
  const a = [-H, -.3], bevel = (P, Q) => M.quad('paint', 0x25272b, [[P[0], A + .012, P[1]], [Q[0], A + .012, Q[1]], [Q[2], 0, Q[3]], [P[2], 0, P[3]]]), lip = (P, Q) => M.quad('paint', 0x111214, [[P[0], A, P[1]], [Q[0], A, Q[1]], [Q[0], A + .012, Q[1]], [P[0], A + .012, P[1]]]);
  for (const [P, Q] of [[[-H - E, DEEP + E, -H, DEEP], [H + E, DEEP + E, H, DEEP]], [[H + E, DEEP + E, H, DEEP], [H + E, -.3, H, -.3]], [[-H - E, -.3, -H, -.3], [-H - E, DEEP + E, -H, DEEP]]]) { bevel(P, Q); lip(P, Q); } for (let i = 1; i < 8; i++) { const x = -H + i * WIDE / 8; M.quad('paint', 0x0b0b0c, [[x - .002, A + .0135, DEEP + E], [x + .002, A + .0135, DEEP + E], [x + .002, .0015, DEEP], [x - .002, .0015, DEEP]]); } 
  M.block(x0, x1, -.9, A, z0, z1); hardQuad(M, [-H, 0, DEEP], [H, 0, DEEP], [H, 0, a[1]], [-H, 0, a[1]]); hardQuad(M, [-H - E, A, DEEP + E], [H + E, A, DEEP + E], [H, 0, DEEP], [-H, 0, DEEP]); hardQuad(M, [H + E, A, DEEP + E], [H + E, A, -.3], [H, 0, -.3], [H, 0, DEEP]); hardQuad(M, [-H - E, A, -.3], [-H - E, A, DEEP + E], [-H, 0, DEEP], [-H, 0, -.3]);
  // ---- the wall: red ends, a red and black back, seven black ribs before the letters
  const D = -.3, RED = 0x9c3022; M.box('coat', RED, -H - .03, -H, 0, HIGH, D, .012); M.box('coat', RED, H, H + .03, 0, HIGH, D, .012); M.box('coat', 0x2a2b2d, -H - .03, H + .03, HIGH, HIGH + .012, D, .014); M.box('coat', RED, -H, H, LOW, HIGH, D, D + .01); M.box('coat', BLACK, -H, H, 0, LOW, D, D + .01); for (let k = 0; k < 7; k++) M.box('coat', BLACK, -H, H, .05 + k * .14, .1 + k * .14, D - .02, D);
  for (let k = 0; k < 7; k++) { const y = .198 + (k - 1) * .156 - .041, t = Math.min(LOW + .004, y + .077), b = Math.max(0, y + .003); M.quad('coat', BLACK, [[-H, b, .02], [H, b, .02], [H, t - .012, .045], [-H, t - .012, .045]]); M.quad('coat', 0x232427, [[-H, t - .012, .045], [H, t - .012, .045], [H, t, .004], [-H, t, .004]]); M.quad('coat', 0x0b0b0c, [[-H, b, .002], [H, b, .002], [H, b, .02], [-H, b, .02]]); }
  for (let x = -H + 1.225; x < H - .5; x += 1.225) for (let k = 0; k < 7; k++) N.ball('chrome', 0x8d9194, x, .2 + (k - 1) * .156, .034, .006, 6); M.block(-H - .03, H + .03, -.1, HIGH, D, .03);
  // ---- arms, bars, cables and what hangs from them
  for (const { x: X, z, y, bars, hang } of ARMS) {
    for (const x of X) { const w = .042, L = [[.014, 1.4], [.07, 1.385], [z + .055, y - .1], [z + .06, y - .02], [z - .02, y], [z - .1, y - .03], [-.03, HIGH + .03], [-.03, HIGH + .013], [.014, HIGH + .013]], F = new THREE.Shape(L.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(F, { depth: w * 2, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 1 }); g.rotateY(-PI / 2); g.translate(x + w, 0, 0); M.geo(...POST, g);
      N.ball('chrome', 0xc9cccd, x, 1.44, .072, .012, 8); for (const k of [.38, .72]) { const Y = 1.62 + (y - 1.62) * k, Z = z * k * .96; for (const s of [-1, 1]) N.geo('steel', STEEL, new THREE.CylinderGeometry(.02, .02, .014, 10), x + s * (w + .01), Y, Z, 0, 0, PI / 2); }
      // the arm itself stops nobody below; its outer half does higher up
      const q = [[.02, 1.4], [z + .06, y - .1], [z - .1, y], [-.03, HIGH + .03]].map(([Z, Y]) => [[x - w, Y, Z], [x + w, Y, Z]]); for (let i = 0; i < 4; i++) { const m = q[i], n = q[(i + 1) % 4]; hardQuad(M, m[0], m[1], n[1], n[0]); } }
    for (const [Z, Y, bent] of bars) { const l = X[0], r = X[1]; if (bent) pipe(M, [[l - .27, Y - .1, Z], [l - .02, Y, Z], [r + .02, Y, Z], [r + .27, Y - .1, Z]], .0165, .04); else pipe(M, [[l, Y, Z], [r, Y, Z]], .0165); }
    for (const [i, Z, top, y, t, kind] of hang) { const x = X[0] + (X[1] - X[0]) * i, R = .112, tie = kind === 'loop' ? y + .27 : kind === 'step' ? y + .5 : y + R + .06; N.rod('steel', 0x9a9ea1, [[x, top - .14, Z], [x, tie, Z]], .0028, 4); for (let k = 0; k < 6; k++) N.geo('steel', STEEL, new THREE.TorusGeometry(.012, .003, 4, 8), x, top - .012 - k * .021, Z, 0, k % 2 * PI / 2, 0); N.geo('steel', STEEL, new THREE.TorusGeometry(.018, .004, 5, 10).scale(.7, 1.2, 1), x, tie + .012, Z, 0, t, 0);
      N.at(x, y, Z, t, () => { if (kind === 'ring') N.geo('steel', 0xa7adb1, new THREE.TorusGeometry(R, .0155, 8, 26)); else if (kind === 'loop') { pipe(N, [[0, .27, 0], [0, .19, 0], [-.045, .13, 0], [-.1, .07, 0], [-.115, 0, 0], [-.085, -.075, 0], [0, -.115, 0], [.085, -.075, 0], [.11, 0, 0], [.095, .07, 0], [.075, .1, 0]], .0165, .06, 8); N.rod('steel', 0x9a9ea1, [[.004, .21, 0], [.075, .1, 0]], .0028, 4); } else { for (let k = 0; k < 20; k++) N.geo('steel', STEEL, new THREE.TorusGeometry(.013, .0032, 4, 8).scale(.7, 1.15, 1), 0, .47 - k * .0215, 0, 0, k % 2 * PI / 2, 0); N.box('steel', STEEL, -.1, .1, -.016, -.004, -.045, .045); N.box('steel', STEEL, -.1, .1, .02, .026, -.05, -.044); for (const s of [-1, 1]) N.rod('steel', STEEL, [[s * .09, -.01, 0], [s * .09, .05, 0], [0, .06, 0]], .005, 6); } }); }
  }
  // ---- two frames of bent pipe: hands go higher or lower on them, for rows and leaning push-ups
  const W = [[.44, .14], [.3, .39], [.31, .46], [.52, .5], [.52, .65], [.27, .68], [.26, .82], [.46, .91], [.25, 1.05]]; for (const [x, z] of [[-3.25, 1.3], [-.94, 1.1]]) { pipe(M, [...W.map(([a, y]) => [x - a, y, z]), ...[...W].reverse().map(([a, y]) => [x + a, y, z])], .021, .07); pipe(M, [[x - .5, 0, z], [x - .5, .14, z], [x + .5, .14, z], [x + .5, 0, z]], .023, .05); for (const s of [-1, 1]) N.can('steel', STEEL, x + s * .5, 0, z, .05, .006); M.block(x - .52, x + .52, 0, 1.05, z - .025, z + .025); }
  // ---- four pairs of hoops for dips: each pipe goes up behind, over the top, bulges out to the front, turns back and comes down again; the inner ones of two neighbours swing towards their own mate on the way
  const loop = (x, k) => [[x, 0, 1.17], [x, .3, .97], [x, .62, .85], [x, .88, .87], [x, 1.07, 1.02], [x, 1.13, 1.25], [x, 1.07, 1.52], [x, .97, 1.67], [x + k * .1, .87, 1.6], [x + k * .55, .8, 1.42], [x + k, .73, 1.34], [x + k * .95, .6, 1.33], [x, 0, 1.38]]; for (const [l, inner] of [[.3, 1], [1.26, 0], [2.55, 1], [3.63, 0]]) { const r = l + .27; for (const [x, k] of [[l, inner ? 0 : .17], [r, inner ? -.17 : 0]]) { const c = new THREE.CatmullRomCurve3(loop(x, k).map(p => new THREE.Vector3(...p)), false, 'catmullrom', .5); M.geo('steel', STEEL, new THREE.TubeGeometry(c, 52, .0195, 8, false)); } for (const [y, z] of [[1.125, 1.18], [1.03, .97], [.8, .845]]) M.rod('steel', STEEL, [[l, y, z], [r, y, z]], .016, 7); N.box('steel', 0x8d9296, l - .05, r + .05, 0, .008, 1.1, 1.45); for (const x of [l - .03, r + .03]) for (const z of [1.12, 1.43]) N.can('chrome', 0xc9cccd, x, .008, z, .008, .008, { n: 6 }); M.block(l - .02, r + .02, 0, 1.13, .86, 1.62); }
  // ---- the low blocks: an upright foot, four slopes and a flat top, dull grey rubber
  for (const [l, r, f, h, t] of BLOCKS) { const b = f - .67, dx = .09, dz = .18, G = 0xa4a498, K = [[l, h, b], [r, h, b], [r, h, f], [l, h, f]], T = [[l + dx, t, b + dz], [r - dx, t, b + dz], [r - dx, t, f - dz], [l + dx, t, f - dz]], q = (c, ...P) => { M.quad('plaster', c, P); hardQuad(M, ...P); }; q(0xacac9f, T[3], T[2], T[1], T[0]); for (const [i, j] of [[3, 2], [2, 1], [1, 0], [0, 3]]) { q(G, K[i], K[j], T[j], T[i]); q(0x9c9c90, [K[i][0], 0, K[i][2]], [K[j][0], 0, K[j][2]], K[j], K[i]); } for (const z of [f - .15, b + .15]) for (const [x, s] of [[l, -1], [r, 1]]) N.geo('chrome', 0xc9cccd, new THREE.CylinderGeometry(.011, .011, .004, 8), x + s * .001, h * .5, z, 0, 0, PI / 2); }
  // ---- grey tops of the painted boxes, and a steel strip under each
  for (const [a, b, c, d, z0, z1, h] of BOXES) { M.box('plaster', 0x74777a, c - .012, d + .012, h - .014, h, z0 - .012, z1 + .012); N.box('steel', STEEL, c - .006, d + .006, h - .02, h - .014, z0 - .006, z1 + .006); for (const [x, y] of [[.12, .12], [.88, .12], [.12, .86], [.88, .86]]) { const Y = h * y, l = a + (c - a) * y, r = b + (d - b) * y; N.ball('chrome', 0xd8dad8, l + (r - l) * x, Y, z1 + .001, .006, 6); }
    const P = z => [[a, 0, z], [b, 0, z], [d, h, z], [c, h, z]], F = P(z1), B = P(z0); hardQuad(M, ...F); hardQuad(M, B[1], B[0], B[3], B[2]); hardQuad(M, F[1], B[1], B[2], F[2]); hardQuad(M, B[0], F[0], F[3], B[3]); hardQuad(M, F[3], F[2], B[2], B[3]); }
}
// Soft dark round the foot of each box and block, where the sun's shadow map leaves a line of light
function contact() {
  const pos = [], col = [], idx = [], R = .2, foot = (x0, x1, z0, z1, k) => { const n = pos.length / 3, P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], o = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; P.forEach(([x, z]) => { pos.push(x, .012, z); col.push(0, 0, 0, k); }); P.forEach(([x, z], i) => { pos.push(x + o[i][0] * R, .012, z + o[i][1] * R); col.push(0, 0, 0, 0); }); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; idx.push(n + i, n + 4 + i, n + 4 + j, n + i, n + 4 + j, n + j); } };
  for (const [a, b, , , z0, z1] of BOXES) foot(a, b, z0, z1, .62); for (const [l, r, f] of BLOCKS) foot(l, r, f - .67, f, .5);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, name: 'nocollide' })); m.renderOrder = 1; return m;
}
// One picture for the painting: the wall and all faces of the boxes are pieces of it.
function painted() {
  const pos = [], nor = [], uv = [], add = (P, [u0, u1, v0, v1]) => { const [a, b, , d] = P.map(p => new THREE.Vector3(...p)), n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(), T = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...P[i]); nor.push(n.x, n.y, n.z); uv.push((T[i][0] + H) / WIDE, (T[i][1] - LOW) / (HIGH - LOW)); } };
  add([[-H, LOW, .012], [H, LOW, .012], [H, HIGH, .012], [-H, HIGH, .012]], [-H, H, LOW, HIGH]);
  BOXES.forEach(([a, b, c, d, z0, z1, h, w], i) => { const t = h - .014, F = [[a, 0, z1], [b, 0, z1], [d, t, z1], [c, t, z1]], B = [[b, 0, z0], [a, 0, z0], [c, t, z0], [d, t, z0]], strip = i % 2 ? .07 : 0; if (strip) { const m = l => l[0] + strip; add([F[0], [m(F[0]), 0, z1], [m(F[3]), t, z1], F[3]], [2.9, 3, 1.2, 1.6]); add([[m(F[0]), 0, z1], F[1], F[2], [m(F[3]), t, z1]], w); } else add(F, w); add(B, i % 2 ? [-.2, .3, 1.15, 1.6] : [-4.4, -3.9, 1.05, 1.6]); add([[b, 0, z1], [b, 0, z0], [d, t, z0], [d, t, z1]], i % 2 ? [-3.5, -3.1, 1.15, 1.7] : [1.2, 1.6, 1.2, 1.75]); add([[a, 0, z0], [a, 0, z1], [c, t, z1], [c, t, z0]], i % 2 ? [3, 3.6, 1.15, 1.7] : [-4.7, -4.45, 1.1, 1.7]); });
  const o = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) o.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); return o;
}
// Tufts of dry grass that nobody mows, against the edge of the apron: thin bent blades and a few stalks with ears.
function tufts(M) { const r = lots(77); for (const [x, z, n, big] of [[.25, 10.86, 64, 1], [-2.95, 10.82, 34, .55], [4.6, 10.8, 26, .5], [-5.85, 6.2, 30, .6], [5.88, 3.3, 26, .5]]) for (let i = 0; i < n; i++) { const ear = i < n * .16, a = r() * 6.28, l = (ear ? .3 + r() * .26 : .1 + r() * .16) * big, out = (.12 + r() * (ear ? .5 : .9)) * l, w = ear ? .0019 : .0026, bx = x + (r() - .5) * .16 * big, bz = z + (r() - .5) * .1 * big, u = [Math.cos(a), Math.sin(a)], s = [-u[1] * w, u[0] * w], c = [0xa8965a, 0x8f8a4c, 0xc4b27a, 0x6f7a3c][r() * 4 | 0], P = k => [bx + u[0] * out * k * k, -.2 + (l + .14) * Math.sin(k * 1.5), bz + u[1] * out * k * k]; for (let k = 0; k < 4; k++) { const A = P(k / 4), B = P((k + 1) / 4), f = 1 - k / 4.6, g = 1 - (k + 1) / 4.6; M.quad('paint', c, [[A[0] - s[0] * f, A[1], A[2] - s[1] * f], [A[0] + s[0] * f, A[1], A[2] + s[1] * f], [B[0] + s[0] * g, B[1], B[2] + s[1] * g], [B[0] - s[0] * g, B[1], B[2] - s[1] * g]]); } if (ear) { const T = P(1), Q = P(.9); M.rod('paint', 0x8c7a4e, [Q, T, [T[0] + u[0] * .02, T[1] + .02, T[2] + u[1] * .02]], .0034, 5); } } }

export class FitCourt {
  // o: scene, terrain, physics, player, acts, guide, people, say, touch, sign; coming: is MidCity being made just now? Then its pictures are painted along with it, wherever one is
  constructor(o) {
    Object.assign(this, o); const { terrain, physics, touch } = this; let top = level; if (top === null) { top = -1e9; for (let x = -H; x <= H; x += .7) for (let z = -.3; z <= DEEP; z += .7) top = Math.max(top, terrain.heightAt(...world(x, z))); } this.y = top + .06;
    const g = this.g = new THREE.Group(); g.name = 'fitness court'; g.position.set(O[0], this.y, O[1]); g.rotation.y = TURN; const M = new Mould(), N = new Mould(); build(M, N); tufts(N); const V = new Float32Array(M.hard.length * 3); g.updateMatrixWorld(true); M.hard.forEach((p, i) => p.clone().applyMatrix4(g.matrixWorld).toArray(V, i * 3)); physics.world.createCollider(RAPIER.ColliderDesc.trimesh(V, Uint32Array.from({ length: V.length / 3 }, (_, i) => i)).setFriction(.8));
    this.big = M.build(); this.small = N.build(); for (const m of this.small.children) m.castShadow = !touch; g.add(this.big, this.small, contact()); const base = stuff('paint'), todo = [], pic = (w, h, draw, rough) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.version = 0; /* nothing to hand to the chip yet */ todo.push([c, t, draw]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, roughness: rough, name: 'nocollide' }); m.onBeforeCompile = base.onBeforeCompile; m.customProgramCacheKey = base.customProgramCacheKey; return m; }, put = (o, m) => { const q = new THREE.Mesh(o, m); q.castShadow = q.receiveShadow = true; this.big.add(q); return q; };
    const k = touch ? 2048 : 4096; put(painted(), pic(k, Math.round(k * .0837), paintArt, .48)).material.shadowSide = THREE.DoubleSide; /* the near faces throw the shade too, or it starts a hand away from the box and the box seems to float */ const l = put(new THREE.PlaneGeometry(WIDE, LOW).translate(0, LOW / 2, .006), pic(k >> 1, Math.round(k * .051), paintLetters, .5)); l.castShadow = false; const f = put(new THREE.PlaneGeometry(WIDE, DEEP + .3).rotateX(-PI / 2).translate(0, 0, DEEP / 2 - .15), pic(touch ? 1024 : 2048, touch ? 1044 : 2088, paintFloor, .9)); f.castShadow = false;
    // The three pictures (40 million dots, a fifth of a second) are painted when somebody comes within sight of the court, a piece in each frame, and go to the chip in quiet frames (letgo.js) before the court is shown.
    this.paint = (function* () { for (const [c, t, draw] of todo) { const r = draw(c.getContext('2d'), c.width, c.height); if (r?.next) yield* r; t.source.wide = c.width * c.height; t.needsUpdate = true; soon(letgo(t)); yield; } })();
    this.scene.add(g); this.people_ = new Trainees(this, touch ? 1 : 2); this.move = new Exercise(this); this.acts.add(p => this.move.menu(p));
  }
  // Is somebody of the guests on this bar?
  busy(b) { return !!b.guest && this.people_.on; }
  pose(t) { this.move.pose(t); }
  update(dt) { const P = this.eye(), d = Math.hypot(P.x - O[0], P.z - O[1]); this.g.visible = d < (this.touch ? 260 : 620); if (this.paint && (d < (this.touch ? 420 : 900) || this.coming?.())) do { if (this.paint.next().done) this.paint = null; } while (this.paint && this.g.visible);      /* whoever arrives all at once gets them at once */ this.small.visible = d < (this.touch ? 45 : 100); this.people_.update(dt, d, dusk(OPEN.eye)); this.move.update(dt); }
}
