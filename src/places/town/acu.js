// The Alabama Credit Union on John Wright Drive and the ground round it, from the 2024 lidar: one way in from the street, north of the grass strip under the trees. It leads to the lot in front of the door,
// or straight on round the back, where cars pass under a roof beside the wall with the cash machines.
// The front follows a photo taken from the street, the roof the lidar: seamed metal on four slopes, a steep gable over the glass entrance, one more slope out over the drive-through. The other three walls
// have the bricks, blocks and window bars of the front, but where their windows are is a guess.
import * as THREE from 'three';
import { Kit, looks } from './outer.js';
import { skin } from '../campus/jones.js';
import { KERB } from '../campus/sparkman.js';
import { Along, Paint, concrete } from '../../roads/roadlook.js';
import { buildShrubs } from '../../world/shrubs.js';
export const ACU = 413730426;
const ID = ACU;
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
// The building: roof edge, ridge and gables from the scan, walls set back under it. MID: the middle of the entrance.
const R = { w: 549.35, e: 567, n: -45.3, s: -20.3, ridge: 558.2, eave: 4.47, top: 7.72 }, W = { w: 550.3, e: 566, n: -44.55, s: -21.1, in: 564.2 }, MID = -32.85, GABLE = { y: 7.93, x0: 555.2, x1: 567.4, half: 3.38 }, BACK = { x: 541, ridge: 546, z: -32, half: 5, y: 6.42 }, SOFFIT = 3.7;
// bark round the building: where the scan and the aerial show planting instead of lawn
const BEDS = { north: [[549.9, -47.4], [562.6, -47.4], [562.8, -50], [566.7, -50.4], [566.9, -44.4], [549.9, -44.4]], south: [[549.6, -21.2], [549.2, -19.1], [566.9, -19.1], [566.9, -21.2]], east: [[[564, -44.8], [567.1, -44.8], [567.1, -37], [564, -37]], [[564, -28.7], [567.1, -28.7], [567.1, -20.9], [564, -20.9]]], isle: [[545.2, -15.6], [547.8, -15.6], [547.6, -13.2], [546.6, -12.6], [545.4, -13.2]], nose: [[566.1, -17.2], [567.5, -17.2], [567.5, -12.3], [566.9, -11.9], [566.1, -12.6]] };
const BAY_KERB = [[565.7, -11.6], [565.7, -17.35], [548.1, -17.35], [548.1, -13.2], [547.2, -12.3], [545.6, -12.5], [544.9, -14], [545.4, -17], [548, -20.4]];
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
  world.paved = [...(world.paved || []), walk([[567.9, -50.6], [568.1, -36], [568.2, -17.4], [568.5, -11.6]], .9), walk([[548.3, -18.2], [568, -18.2]], .85), { pts: [[567.4, MID - 4], [562.6, MID - 3.4], [562.6, MID + 3.4], [567.4, MID + 4]] }];
  world.litter = [...(world.litter || []), ...[[...STRIP.slice(2, 9), ...STREET], BEDS.north, BEDS.south, BEDS.east[0], BEDS.east[1], BEDS.isle, BEDS.nose].map(pts => ({ pts }))];
  const walks = [walk([[591.2, -88.1], [593.2, -80], [594.2, -72], [594.7, -61], [594.7, -53.6]], 1), walk([[586.6, -76.4], [606, -76]], 1), walk([[594.7, -60.8], [606, -60.9]], 1)]; world.paved = [...(world.paved || []), ...walks];
  world.corner = [['#000', [[...NORTH, [606, -87.2]], [...SOUTH, [606, -38]]]], ['#f00', [[[588, -53.2], [606, -53.2], [606, -46.9], [588, -46.9]]]], ['#0f0', walks.map(w => w.pts)]];
  // the scan has these two a little off the street and off the walk, and a small one more
  for (const [a, b, x, z] of [[581.5, -24.5, 577, -26.4], [556.5, -18.5, 556.4, -19.9]]) { const t = world.trees.find(t => t[0] === a && t[1] === b); if (t) { t[0] = x; t[1] = z; } } world.trees.push([577.6, -14.7, 4.9, 2.4]);
  world.trees = world.trees.filter(([x, z]) => !(x > 538 && x < 582 && z > -82 && z < 4) || !inside(paved, x, z) && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => inside(paved, x + a * .8, z + c * .8)));
}
const card = (w, h, draw, px = 200) => { const c = document.createElement('canvas'); c.width = w * px; c.height = h * px; const q = c.getContext('2d'); q.scale(px, px); draw(q, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// The bank itself.
function shell(K, L, F) {
  const top = SOFFIT, FOOT = F - .7, B = .43, front = K.side([W.e, W.s], [W.e, W.n]), at = z => W.s - z, m = MID;
  // a wall with openings: o = [from, to, sill, head]; the glass stands back behind it, between blocks
  const wall = (S, s0, s1, open = [], mat = L.brick) => {
    let s = s0; for (const [a, b, lo, hi, n, bars] of open) { if (a > s) S.face(mat, s, a, FOOT, top); S.face(mat, a, b, FOOT, lo); S.face(mat, a, b, hi, top); const d = -.17, q = (...p) => K.quad(L.block, p.map(([s, y, o]) => S.at(s, y, o)), [[.1, .1], [.2, .1], [.2, .2], [.1, .2]]);
      q([a, lo, 0], [a, lo, d], [a, hi, d], [a, hi, 0]); q([b, lo, d], [b, lo, 0], [b, hi, 0], [b, hi, d]); q([a, lo, 0], [b, lo, 0], [b, lo, d], [a, lo, d]); q([a, hi, d], [b, hi, d], [b, hi, 0], [a, hi, 0]);
      S.glaze(a, b, lo, hi, n, bars, d); S.box(L.block, (a + b) / 2, lo - .14, .02, b - a + .24, .14, .16); S.box(L.block, (a + b) / 2, hi, .005, b - a + .3, .24, .06); s = b; }
    if (s1 > s) S.face(mat, s, s1, FOOT, top); }, tile = (S, s, y) => S.box(L.block, s, y, .008, B - .018, B - .018, .05), grid = (lo, hi, n) => Array.from({ length: n - 1 }, (_, i) => lo + (hi - lo) * (i + 1) / n - .03);
  // ---- the front: brick to both sides, and beside the entrance pale blocks that go down like stairs
  const G = [F, F + 2.7], open = 4.1, half = 2.75;
  for (const q of [-1, 1]) {
    const e = at(m + q * open), end = at(q > 0 ? W.s - 1.3 : W.n + 1.3), a = Math.min(e, end), b = Math.max(e, end); wall(front, a, b); const d = Math.sign(end - e);
    for (let r = 0; r < 6; r++) for (let k = 0; k < Math.max(2, 7 - r); k++) tile(front, e + d * (k + .5) * B, F + .03 + r * B);
    for (const k of [.13, .4, .68]) tile(front, end - d * (.35 + (Math.abs(end - e) - 1.4) * k * .85 + .3), F + 2.04); tile(front, end - d * .95, F + .36);
    // back into the entrance: a slip of glass, a pier, and the doors at the far end
    const z = p => m + q * p, X = 565.1, IN = 563.4, face = (p, r, x) => { const u = q > 0 ? K.side([x, z(p)], [x, z(r)]) : K.side([x, z(r)], [x, z(p)]); return u; };
    { const u = K.side([W.e, z(open)], [X, z(open)]); u.face(L.block, 0, u.L, FOOT, top); } { const u = face(open, 3.3, X); u.glaze(0, u.L, ...G, 1, grid(...G, 5)); u.face(L.trim, 0, u.L, G[1], top); u.face(L.block, 0, u.L, FOOT, F); }
    { const u = face(3.3, half, X); u.face(L.block, 0, u.L, FOOT, top); } { const u = K.side([X, z(half)], [IN, z(half)]); u.face(L.block, 0, u.L, FOOT, top); }
    // the corner of the building stands open, with a column under the roof
    const c = q > 0 ? W.s : W.n, i = c - q * 1.3; { const u = K.side([W.e, i], [W.in, i]); u.face(L.brick, 0, u.L, FOOT, top); } { const u = q > 0 ? K.side([W.in, c], [W.in, i]) : K.side([W.in, i], [W.in, c]); u.face(L.block, 0, u.L, FOOT, F + .1); u.glaze(0, u.L, F + .1, SOFFIT - .05, 2, grid(F + .1, SOFFIT, 6)); }
    column(K, L, 566.15, c + q * .02, F - .25, SOFFIT); column(K, L, 566.15, z(3.2), F - .25, SOFFIT); K.box(L.trim, W.e + .06, F - .3, i - q * .1, .1, SOFFIT - F + .3, .1);
  }
  { const u = K.side([563.4, m + half], [563.4, m - half]), D = .95; u.glaze(D, u.L - D, ...G, 4, grid(...G, 5)); u.face(L.trim, 0, u.L, G[1], top); for (const s of [0, u.L - D]) { u.glaze(s, s + D, ...G, 1, [F + 2.1]); for (const y of [F + .02, F + 1.02]) u.box(K.M.white, s + D / 2, y, .07, D, y > F + .5 ? .07 : .2, .06); const h = s ? s + .16 : s + D - .16; u.box(L.steel, h, F + .82, .14, .035, .5, .035); for (const y of [F + .84, F + 1.28]) u.box(L.steel, h, y, .1, .03, .03, .1); } }
  K.box(L.floor, 565, F - .35, m, 4.2, .375, 8.1);
  // ---- the other sides
  const P = [F + .95, F + 2.45], bars = grid(...P, 3); const south = K.side([W.w, W.s], [W.in, W.s]), north = K.side([W.in, W.n], [W.w, W.n]), west = K.side([W.w, W.n], [W.w, W.s]);
  for (const S of [south, north]) { const w = 2.4, c = [2.3, 6.95, 11.6]; wall(S, 0, S.L, c.map(c => [c - w / 2, c + w / 2, ...P, 3, bars])); for (const k of [4.62, 9.28]) { tile(S, k, F + 2.04); tile(S, k, F + .36); } }
  wall(west, 0, west.L, [[2.4, 4.8, ...P, 3, bars], [11.1, 13.6, F + 1, F + 2.2, 2, []], [18.7, 21.1, ...P, 3, bars]]); for (const k of [1.2, 6, 17.5, 22.3]) { tile(west, k, F + 2.04); tile(west, k, F + .36); }
  for (const [x, z] of [[W.w, W.n], [W.w, W.s]]) K.box(L.trim, x - .06, F - .4, z + (z < -30 ? .2 : -.2), .1, SOFFIT - F + .4, .1);
  // ---- letters on the brick, north of the entrance
  return front;
}
function column(K, L, x, z, y0, y1, r = .33) { const H = y1 - y0; K.box(L.trim, x, y0, z, r * 2.75, .42, r * 2.75); K.tube(L.trim, x, y0 + .42, z, r * 1.28, r * 1.22, .09, 20); K.tube(L.trim, x, y0 + .51, z, r * 1.1, r * .9, H - .76, 20); K.tube(L.trim, x, y1 - .25, z, r * .95, r * 1.28, .12, 20); K.box(L.trim, x, y1 - .13, z, r * 2.75, .13, r * 2.75); }
// Seamed metal: each slope with its seams running from the ridge to the edge.
function roof(K, L) {
  const { w, e, n, s, ridge: x, eave: y, top: t } = R, zn = n + (x - w), zs = s - (e - x), c = L.seam;
  const slope = (p, ax) => { const o = new THREE.BufferGeometry(), v = [], u = [], P = p.map(q => new THREE.Vector3(...q)), N = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])); if (N.y < 0) P.reverse(); const k = Math.hypot(N.x, N.y, N.z) / Math.hypot(N.x, N.z); for (let i = 1; i + 1 < P.length; i++) for (const q of [P[0], P[i], P[i + 1]]) { v.push(q.x, q.y, q.z); u.push(ax ? q.z : q.x, q.y * k); } o.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); o.computeVertexNormals(); K.put(c, o); };
  slope([[w, y, n], [w, y, s], [x, t, zs], [x, t, zn]], 1); slope([[e, y, n], [e, y, s], [x, t, zs], [x, t, zn]], 1); slope([[w, y, n], [e, y, n], [x, t, zn]]); slope([[w, y, s], [e, y, s], [x, t, zs]]);
  // over the drive-through
  const B = BACK, xi = w + (B.y - y) * (x - w) / (t - y); for (const q of [-1, 1]) slope([[B.x, y, B.z + q * B.half], [w, y, B.z + q * B.half], [xi, B.y, B.z], [B.ridge, B.y, B.z]]); slope([[B.x, y, B.z - B.half], [B.x, y, B.z + B.half], [B.ridge, B.y, B.z]], 1);
  // the steep gable: it runs right through the ridge and ends in a small upright face behind it
  const g = GABLE, k = (g.y - y) / g.half, off = h => (g.y - h) / k, hw = y + (g.x0 - w) * (t - y) / (x - w); for (const q of [-1, 1]) { slope([[g.x1, g.y, MID], [g.x0, g.y, MID], [g.x0, hw, MID + q * off(hw)], [x, t, MID + q * off(t)], [e, y, MID + q * g.half], [g.x1, y, MID + q * g.half]]); K.bar(L.trim, [g.x1 - .06, y - .1, MID + q * (g.half + .02)], [g.x1 - .06, g.y - .12, MID], .2); K.quad(L.trim, [[g.x1 - .1, y - .12, MID + q * g.half], [566.6, y - .12, MID + q * g.half], [566.6, g.y - .13, MID], [g.x1 - .1, g.y - .13, MID]]); K.bar(L.dark, [g.x1, y + .02, MID + q * (g.half + .06)], [g.x1, g.y + .01, MID], .08); }
  K.quad(L.trim, [[g.x0, hw, MID - off(hw)], [g.x0, hw, MID + off(hw)], [g.x0, g.y, MID], [g.x0, g.y, MID]]); const X = 566.72; K.quad(L.trim, [[X, y - .1, MID + g.half], [X, y - .1, MID - g.half], [X, g.y, MID], [X, g.y, MID]]);
  // two small vents in the short slopes
  for (const [z, q] of [[-42.8, 1], [-23.4, -1]]) { const a = 1.25, h = y + Math.abs(z - (q > 0 ? n : s)) * (t - y) / (x - w), p = 6.45, far = z + q * (p - h) * (x - w) / (t - y); for (const d of [-1, 1]) slope([[x, p, z - q * .12], [x, p, far], [x + d * a, h, z], [x + d * a, h, z - q * .12]], 1); K.quad(L.dark, [[x - a, h, z], [x + a, h, z], [x, p, z], [x, p, z]]); }
  // round window in the gable
  const o = 5.5, r = .88, ring = new THREE.TorusGeometry(r, .09, 6, 32); ring.rotateY(Math.PI / 2); ring.translate(X + .05, o, MID); K.put(L.trim, ring); const pane = new THREE.CircleGeometry(r, 32); pane.rotateY(Math.PI / 2); pane.translate(X + .03, o, MID); K.put(K.M.glass, pane); for (const d of [-.42, 0, .42]) { const l = 2 * Math.sqrt(r * r - d * d); K.box(L.trim, X + .06, o - l / 2, MID + d, .05, l, d ? .035 : .06); K.box(L.trim, X + .06, o + d - .02, MID, .05, d ? .035 : .06, l); }
  // the deep board under the edge, the gutter on it and the ceiling between it and the walls
  const h = y - SOFFIT, A = [[w, n, e, n], [e, n, e, s], [e, s, w, s], [w, s, w, B.z + B.half], [w, B.z + B.half, B.x, B.z + B.half], [B.x, B.z + B.half, B.x, B.z - B.half], [B.x, B.z - B.half, w, B.z - B.half], [w, B.z - B.half, w, n]];
  for (const [x0, z0, x1, z1] of A) { const l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, nx = uz, nz = -ux, put = (m, o, a, H, d, add) => K.box(m, (x0 + x1) / 2 - nx * o, a, (z0 + z1) / 2 - nz * o, Math.abs(ux) > .5 ? l + add : d, H, Math.abs(ux) > .5 ? d : l + add); put(L.trim, .22, SOFFIT, h - .02, .16, -.28); put(L.trim, .17, SOFFIT - .02, .14, .16, -.18); put(L.dark, .05, y - .13, .14, .12, .02); }
  for (const q of [-1, 1]) { K.box(L.trim, w + .1, SOFFIT, B.z + q * (B.half - .1), .5, h - .02, .5); K.box(L.dark, w + .02, y - .13, B.z + q * (B.half - .02), .2, .14, .2); }
  K.box(L.trim, X + .1, SOFFIT, MID, .2, y - SOFFIT + .06, g.half * 2 + .3);
  K.box(L.trim, (w + e) / 2, SOFFIT, (n + s) / 2, e - w - .4, .04, s - n - .4); K.box(L.under, (B.x + w) / 2 + .1, SOFFIT + .01, B.z, w - B.x, .04, B.half * 2 - .4);
}
export function buildAcu(terrain, touch) {
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o }), Y = looks(), L = {
    brick: skin(0x74402f, 'vec2 q=vec2(vW.x/.215+.5*mod(floor(vW.y/.075),2.),vW.y/.075),f=fract(q);float fd=clamp(1.35-fwidth(q.y)*2.6,0.,1.);diffuseColor.rgb*=(.78+.5*mix(.45,h21(floor(q)),fd))*(.88+.24*fbm(vW*.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.29,.24),max(step(.95,f.x),step(.86,f.y))*fd*.62);diffuseColor.rgb*=1.-.22*fd*smoothstep(.72,.86,f.y)*step(f.y,.86);'),
    seam: skin(0x8b9dad, 'float w=fwidth(vW.x)/.42,f=(fract(vW.x/.42)-.5)*.42,k=clamp(1.-w*1.6,0.,1.);diffuseColor.rgb*=(.93+.12*fbm(vec2(vW.x*.6,vW.y*.25)))*(1.-k*(.34*step(.012,f)*step(f,.045)-.22*step(abs(f),.012)));', { roughness: .42, metalness: .35 }),
    block: skin(0x9c9a94, 'vec2 f=abs(fract(vW/.43)-.5);diffuseColor.rgb*=(.86+.2*fbm(vW*2.3))*(1.-.25*max(step(.48,f.x),step(.48,f.y))*clamp(1.-fwidth(vW.x+vW.y)*9.,0.,1.));', { roughness: .95 }),
    trim: M(0x565857, { roughness: .85, envMapIntensity: .7, side: THREE.DoubleSide }), floor: concrete({ name: 'wall', every: 2.7, stain: .2 }), under: M(0xc9c9c4), steel: M(0x9ea3a6, { roughness: .45, metalness: .5 }), dark: M(0x2a2d31, { roughness: .5, side: THREE.DoubleSide }), kerb: concrete({ name: 'wall' }), post: M(0xd9b521, { roughness: .6 }), glass: Y.glass, white: M(0xc9cccb, { roughness: .5, metalness: .2 }) }, K = new Kit(L), out = new THREE.Group(), floor = (x, z) => terrain.heightAt(x, z), y = floor(546, -40), add = (map, w, h, x, Y, z, turn, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: .5, name: 'nocollide', ...o })); m.position.set(x, Y, z); m.rotation.y = turn; out.add(m); };
  out.name = 'Alabama Credit Union'; const F = Math.max(...[-36, -33, -30].flatMap(z => [563.4, 565, 567].map(x => floor(x, z)))) + .02;
  shell(K, L, F); roof(K, L);
  add(card(2.35, .74, (q, w, h) => { q.font = '700 .3px Arial'; q.textAlign = 'center'; for (const [d, c] of [[.012, '#3a3d40'], [0, '#c3c8cb']]) { q.fillStyle = c; q.fillText('ALABAMA', w / 2 + d, .3 + d); q.fillText('CREDIT UNION', w / 2 + d, .66 + d, 2.3); } }, 300), 2.35, .74, W.e + .03, F + 1.5, -41, Math.PI / 2, { transparent: true, alphaTest: .4, metalness: .35 });
  // columns under the roof at the back; a raised island between the two lanes
  for (const z of [-35.9, -28]) { column(K, L, 541.7, z, y - .3, SOFFIT, .27); column(K, L, 545, z, y - .1, SOFFIT, .27); } K.box(L.kerb, 545, y - .2, -31.95, 1, .36, 10.6);
  for (const z of [-37.9, -26]) K.tube(L.post, 545, y - .2, z, .09, .09, 1.2);
  // the outer lane has a post with a call button and a drawer
  K.box(L.steel, 545, y + .16, -31.95, .5, 1.25, .62); K.box(L.dark, 544.74, y + .95, -31.95, .03, .3, .4); K.box(L.dark, 544.74, y + .55, -31.95, .05, .2, .44);
  // the wall with the machines, and a window between them
  { const S = K.side([549.4, -36.6], [549.4, -27.3]), a = F - .7; for (const [s0, s1, lo, hi] of [[0, 3.75, a, SOFFIT], [5.05, S.L, a, SOFFIT], [3.75, 5.05, a, y + 1], [3.75, 5.05, y + 2.1, SOFFIT]]) S.face(L.brick, s0, s1, lo, hi); S.glaze(3.75, 5.05, y + 1, y + 2.1, 1, [], -.06); S.box(L.block, 4.4, y + .88, .04, 1.5, .12, .22); S.box(L.steel, 4.4, y + .5, .06, .7, .32, .3); for (const [p, q] of [[[W.w, -36.6], [549.4, -36.6]], [[549.4, -27.3], [W.w, -27.3]]]) { const e = K.side(p, q); e.face(L.brick, 0, e.L, a, SOFFIT); } }
  const face = card(.92, 1.5, (q, w, h) => { q.fillStyle = '#b9bec1'; q.fillRect(0, 0, w, h); q.fillStyle = '#1e4d86'; q.fillRect(0, 0, w, .3); q.fillStyle = '#f3f5f7'; q.font = '700 .22px Arial'; q.textAlign = 'center'; q.fillText('ATM', w / 2, .23); q.fillStyle = '#15181c'; q.fillRect(.1, .38, .5, .4); q.fillStyle = '#3f7fbe'; q.fillRect(.13, .41, .44, .34); q.fillStyle = '#e9eef2'; q.font = '700 .075px Arial'; q.fillText('Welcome', .35, .55); q.font = '.05px Arial'; q.fillText('Insert your card', .35, .66); q.fillStyle = '#23272b'; q.fillRect(.68, .42, .16, .05); q.fillRect(.68, .56, .16, .03); for (let i = 0; i < 12; i++) q.fillRect(.14 + i % 3 * .1, .88 + Math.floor(i / 3) * .085, .075, .06); q.fillRect(.5, 1.0, .34, .05); }, 420);
  for (const z of [-34.2, -30.2]) { K.box(L.steel, 549.2, y + .5, z, .36, 1.56, .98); K.box(L.kerb, 549.1, y - .1, z, .7, .6, 1.2); add(face, .92, 1.5, 549.01, y + 1.28, z, -Math.PI / 2); K.box(L.dark, 549.15, y + 2.12, z, .6, .06, 1.2); for (const d of [-.95, .95]) K.tube(L.post, 548.75, y - .2, z + d, .08, .08, 1.15); }
  add(card(3.2, .42, (q, w, h) => { q.fillStyle = '#1e4d86'; q.fillRect(0, 0, w, h); q.fillStyle = '#f3f5f7'; q.font = '700 .26px Arial'; q.textAlign = 'center'; q.fillText('DRIVE-THRU ATM', w / 2, .3); }), 3.2, .42, 545.6, 4.02, BACK.z - BACK.half + .1, Math.PI);
  // two lamps on tall posts by the south walk, low ones along the front, and the cooling unit
  for (const [x, z] of [[550.6, -20], [563.7, -19.4]]) { const g = floor(x, z); K.tube(L.kerb, x, g - .3, z, .22, .22, .75, 12); K.box(L.dark, x, g + .4, z, .13, 5.55, .13); K.box(L.dark, x, g + 5.9, z + .42, .34, .16, .74); K.box(L.under, x, g + 5.885, z + .42, .26, .02, .6); }
  for (const z of [-22.7, -27.6, -39.4, -43.5]) { const g = floor(567, z); K.box(L.trim, 566.95, g - .1, z, .17, .95, .17); K.box(L.under, 566.95, g + .85, z, .13, .13, .13); K.box(L.trim, 566.95, g + .98, z, .17, .07, .17); }
  { const g = floor(552.7, -20.2); K.box(L.kerb, 552.7, g - .2, -20.2, 1.9, .3, 1); K.box(L.steel, 552.7, g + .1, -20.2, 1.66, 1.2, .8); for (let i = 0; i < 9; i++) K.box(L.dark, 552.7, g + .22 + i * .115, -20.2, 1.5, .035, .83); }
  // kerbs
  const A = new Along((x, z) => terrain.heightAt(x, z)); for (const l of [OUTER, LAWN, STRIP, BAY_KERB]) A.add(l, KERB, 1.7); const k = A.mesh(concrete({ color: 0x8f897b, stain: .7 })); out.add(k);
  // bays: straight ones in front of the south wall, one of them with a hatched space beside it, and slanted ones by the lawn
  { const P = new Paint(floor); for (const x of [550.6, 553.3, 556.05, 558.8, 561.5, 563.1]) P.strip([x, -17.1], [x, -12.1], .055); for (let i = 0; i < 6; i++) P.strip([561.5, -16.9 + i * .82], [563.1, -16.1 + i * .82], .05); for (let i = 0; i < 4; i++) { const k = i / 3, x = 560.6 + 1.9 * k, z = -57.6 + 6 * k; P.strip([x + .4, z - .1], [x + 4.9, z - 1.4], .055); } out.add(P.mesh()); }
  // planting
  { const l = []; for (const x of [551.8, 553.4, 554.9, 556.6]) l.push([x, -45.95, .66, 3.1, 1]); const gold = 0xd2b548; for (const [x, z] of [[562.9, -48.6], [563.8, -49.3], [564.7, -48.8], [565.6, -49.5], [566.3, -48.9], [566.2, -47.8], [564.3, -47.9]]) l.push([x, z, .62, .72, 0, gold]); for (const [x, z] of [[545.9, -15], [547, -15.1], [547.2, -14.1], [546, -13.9], [546.6, -13.1]]) l.push([x, z, .55, .7, 0, gold]);
    for (const z of [-21.6, -23.8, -25, -26.6, -39.2, -41.3, -42.4, -43.9]) l.push([566.5, z, .4, .5, 0, 0x6f8f58]); for (const x of [554.6, 558.3, 559.6, 560.9, 562.3, 565, 566]) l.push([x, -20.1, .5, .6, 0, 0x6f8f58]); for (const z of [-16.4, -15.1, -13.8, -12.8]) l.push([566.8, z, .45, .55, 0, 0x7a9a55]); out.add(...buildShrubs(l, floor, touch).children); }
  for (const [m, l] of K.parts) { const n = l.reduce((s, g) => s + g.attributes.position.count, 0), g = new THREE.BufferGeometry(); for (const [a, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const v = new Float32Array(n * s); let o = 0; for (const p of l) { v.set(p.attributes[a].array, o); o += p.attributes[a].array.length; } g.setAttribute(a, new THREE.BufferAttribute(v, s)); } const e = new THREE.Mesh(g, m); e.castShadow = e.receiveShadow = true; out.add(e); }
  return out;
}
