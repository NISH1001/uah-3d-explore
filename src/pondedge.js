// The edges of the two lakes, after photos taken there. The Duck Pond: a low wall of stone blocks all the way round, lawn right behind it, a concrete walk along the south-east bank with a gangway to the outlet tower,
// and a concrete spillway with three fins under the road at the south end. The north end, where the turtles lie, keeps its loose rocks.
// The lake by the NSSTC: big pale split blocks along the west bank, stepping up towards the south end, and a low concrete kerb along the lawn on the east bank.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { touch } from './lite.js';
import { isOld } from './oldtree.js';
import { atDam, digWaterways, endLake } from './waterways.js';

const TOP = .36, WIDE = 3.1, WALK = [.3, 1.75], NORTH = -50, STEP = .5, SPILL = { x0: 59.6, x1: 73, d: 5.2 };
const GANG = [109, 308], ROADS = [587521335, 1494754089];
const LAMPS = [[151.4, 94.6, 1], [148.4, 141, 1], [147.6, 181, 1], [146.6, 232, 1], [144.8, 272, 1], [53, 347.3, 0], [86, 342.2, 0]], SLABS = [[146.2, 219, .25], [147.6, 160, -.1]];
const mix = (a, b, k) => a + (b - a) * k, sm = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const DUCK = { name: 'Duck Pond', from: NORTH, len: .44, high: .2, deep: .32, rows: 3, tone: () => 1, walk: (x, z) => z > NORTH + 7 && x > (z < 312 ? 58 : 71) && !spill(x, z) };      // all along the bank away from Sparkman Drive, from the rocks to the spillway
const west = (x, z) => x < 64 && z < -84, STEPS = [[-101, 3], [-111, 2], [-121, 1]];      // how many more blocks high, up to where
const SPACE = { id: 87456880, from: -1e4, len: 1.15, high: .42, deep: .5, rows: 2, pale: true, tone: (x, z) => west(x, z) ? 1 : 0, walk: () => false };
const LAKES = [];      // for each: the smooth outline, which way is out, the distance from it

function smooth(P) {      // a round curve through the surveyed corners, about a point a metre
  const n = P.length, out = []; for (let i = 0; i < n; i++) { const [a, b, c, d] = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]], m = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]))); for (let k = 0; k < m; k++) { const t = k / m; out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } return out;
}
// How far a place lies from the water's edge: outside is more than 0.
function far(E, x, z) { const { g, x0, z0, nx, nz } = E, u = (x - x0) / STEP, v = (z - z0) / STEP; if (!(u >= 0 && v >= 0 && u < nx - 1 && v < nz - 1)) return 99; const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * nx + i; return mix(mix(g[k], g[k + 1], a), mix(g[k + nx], g[k + nx + 1], a), b); }
const spill = (x, z) => z > 336.9 - (x - 60) * .155 && x > SPILL.x0 - .5 && x < SPILL.x1 + .5;

// Before the ground is made. H: the heights.
export function newPondedge(world, H) { endLake(world, H); edge(world, H, DUCK, world.water.find(w => w.name === DUCK.name)); edge(world, H, SPACE, world.water.find(w => w.id === SPACE.id)); digWaterways(world, H); pines(world); }
function edge(world, H, K, w) {
  const P = w.pts.slice(); { const a = P[0], b = P.at(-1); if (Math.hypot(a[0] - b[0], a[1] - b[1]) < .01) P.pop(); } for (const p of P) if (K === DUCK && p[1] < 316 && p[1] > 311 && p[0] > 90 && p[0] < 101) { P[P.indexOf(p)] = [p[0] - .4, p[1] - 3]; }      // the point of land where the walk swings out
  const L = w.level, R = smooth(P), n = R.length; let area = 0; R.forEach(([x, z], i) => { const q = R[(i + 1) % n]; area += x * q[1] - q[0] * z; }); const s = area > 0 ? 1 : -1; w.pts = [...R, R[0]];
  const N = R.map((_, i) => { const a = R[(i + n - 1) % n], b = R[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l * s, -(b[0] - a[0]) / l * s]; });
  const xs = R.map(p => p[0]), zs = R.map(p => p[1]), M = 12, x0 = Math.min(...xs) - M, z0 = Math.min(...zs) - M, nx = Math.ceil((Math.max(...xs) + M - x0) / STEP) + 1, nz = Math.ceil((Math.max(...zs) + M - z0) / STEP) + 1, g = new Float32Array(nx * nz).fill(99), best = new Float32Array(nx * nz).fill(1e9);
  R.forEach((a, i) => { const b = R[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz; for (let j = Math.max(0, Math.floor((Math.min(a[1], b[1]) - M - z0) / STEP)); j < Math.min(nz, (Math.max(a[1], b[1]) + M - z0) / STEP); j++) for (let k = Math.max(0, Math.floor((Math.min(a[0], b[0]) - M - x0) / STEP)); k < Math.min(nx, (Math.max(a[0], b[0]) + M - x0) / STEP); k++) {
    const x = x0 + k * STEP - a[0], z = z0 + j * STEP - a[1], t = Math.max(0, Math.min(1, (x * dx + z * dz) / q)), X = x - dx * t, Z = z - dz * t, d = Math.hypot(X, Z), o = j * nx + k; if (d < best[o]) { best[o] = d; const m = N[i], e = N[(i + 1) % n]; g[o] = X * (m[0] + e[0]) + Z * (m[1] + e[1]) < 0 ? -d : d; } } });
  // the middle of the pond is further off than the grid was filled
  for (let j = 0; j < nz; j++) for (let k = 1; k < nx; k++) if (g[j * nx + k] === 99 && g[j * nx + k - 1] < -2) g[j * nx + k] = -20;
  const E = { K, R, N, n, g, x0, z0, nx, nz, L }; LAKES.push(E); w.far = (x, z) => z > K.from + 5 ? far(E, x, z) : -1;
  const G = world.grid; for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) { const x = G.x0 + i * G.cell, z = G.z0 + j * G.cell; if (x < x0 || x > x0 + nx * STEP || z < z0 || z > z0 + nz * STEP) continue; const d = far(E, x, z), k = sm((z - K.from) / 8), o = j * G.nx + i; if (d > 9 || k <= 0) continue;
    const h = H[o], t = d < 0 ? Math.min(h, L - .2 + .45 * d) : d < WIDE + .1 ? L - .2 + .17 * d : mix(L + TOP - .02, h, sm((d - WIDE) / 5)); H[o] = mix(h, t, k); }
  if (K !== DUCK) return;
  for (const side of [() => true]) { const strip = [], back = []; const at = R.findIndex((p, i) => side(p) && K.walk(...p) && !(side(R[(i + n - 1) % n]) && K.walk(...R[(i + n - 1) % n]))); for (let k = 0; k < n; k++) { const i = (at + k) % n, [x, z] = R[i], [a, b] = N[i]; if (!side(R[i]) || !K.walk(x, z)) break; strip.push([x + a * WALK[0], z + b * WALK[0]]); back.unshift([x + a * WALK[1], z + b * WALK[1]]); } world.paved = [...(world.paved || []), { pts: [...strip, ...back] }]; }
  world.lawn = [...(world.lawn || []), { pts: [[52, 337], [76, 335], [78, 338.8], [52, 344]] }, { pts: [[116, 78], [142, 78], [146, 90], [146, 112], [127.5, 112], [124.5, 100], [120.5, 92]] }]; world.plain = [...(world.plain || []), ...ROADS];
}
// The tall trees round both lakes are pines.
const FRONT = [[-35.5, -174.5], [-44.5, -169.5], [-39.5, -187.5], [-42.5, -213.5], [-49.5, -225.5], [-49.5, -231.5]], MORE = [[148, 98.8, 21.5], [143.4, 96.4, 22.5], [130.8, 90.2, 21]];
function pines(world) {
  for (const t of world.trees) { const [x, z, h] = t; if (t.own || t.pine || isOld(t)) continue; if (FRONT.some(p => Math.hypot(p[0] - x, p[1] - z) < 1)) t.pine = true; if (h < 18.5) continue; const d = Math.min(...LAKES.map(E => E.R.reduce((m, p) => Math.min(m, Math.hypot(p[0] - x, p[1] - z)), 1e9))); if (d < 48) t.pine = true; }
  for (const [x, z, h] of MORE) world.trees.push(Object.assign([x, z, h, 6], { pine: true }));
}

const clean = g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; };
const bar = (a, b, r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); return clean(g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2)); };

// The height of the ground behind the wall, or nothing where there is only the plain ground.
let T; export function edgeAt(x, z) { if (T && !spill(x, z) && !atDam(x, z)) for (const E of LAKES) { const d = far(E, x, z); if (d > -.05 && d < WIDE && z > E.K.from + 6) return lie(E, x, z, d); } }
const lie = (E, x, z, d) => { const h = T.heightAt(x, z); return Math.max(h + .008, mix(E.L + TOP, h, sm((d - WALK[1] - .1) / (WIDE - WALK[1] - .1)))); };

export function buildPondedge(terrain, world) {
  T = terrain; const group = new THREE.Group(), rnd = (a, b) => a + Math.random() * (b - a), mat = (c, r = .9, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), M = { conc: mat(0x8f897b, .95), rail: mat(0x77706a, .6, .3), pole: mat(0xa9afb3, .45, .5), dark: mat(0x2b2d2f, .8), blue: mat(0x2c5f8d, .6), pale: mat(0xc9ccca, .7), yellow: mat(0xe0b400, .6) }, parts = {}, add = (k, g) => (parts[k] ||= []).push(clean(g)), solids = []; group.userData.foot = [];
  for (const E of LAKES) { const { K, R, N, n, L } = E, on = i => { const [x, z] = R[i % n]; return z > K.from + 6 && !(K === DUCK && spill(x, z)) && !atDam(x, z); };
  // ---- the lawn and the walk behind the wall, in the same colours as the ground, and what feet stand on: the same, with a slope down into the water so everybody can get out again
  { const D = [.24, 1, WALK[1], 2.4, WIDE], p = [], ix = [], q = [], iq = [], row = D.length, S = [[-1.1, -.72], [.02, TOP]]; for (let i = 0; i < n; i++) { const [x, z] = R[i], [a, b] = N[i]; let most = WIDE; while (most > .4 && far(E, x + a * most, z + b * most) < most * .86) most -= .1; const at = d => { const e = Math.min(d, most); return [x + a * e, z + b * e]; };      // where the bank bends sharply the strip gets narrower instead of folding over
      for (const d of D) { const [X, Z] = at(d); p.push(X, d === WIDE ? T.heightAt(X, Z) - .02 : lie(E, X, Z, d), Z); } for (const [d, y] of S) { const [X, Z] = at(d); q.push(X, L + y, Z); } for (const d of [WALK[1], 2.4, WIDE]) { const [X, Z] = at(d); q.push(X, lie(E, X, Z, d), Z); }
      if (on(i) && on(i + 1)) { const j = (i + 1) % n; for (const [I, w] of [[ix, row], [iq, 5]]) for (let k = 0; k < w - 1; k++) { const A = i * w + k, B = j * w + k; I.push(A, A + 1, B, B, A + 1, B + 1); } } }
    const face = (p, ix) => { const [a, b, c] = ix.slice(0, 3).map(k => p.slice(k * 3, k * 3 + 3)), up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); if (up < 0) for (let k = 0; k < ix.length; k += 3) [ix[k + 1], ix[k + 2]] = [ix[k + 2], ix[k + 1]]; }; face(p, ix); face(q, iq);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, terrain.mesh.material); m.receiveShadow = true; m.name = 'Pond bank'; group.add(m); group.userData.foot.push([new Float32Array(q), new Uint32Array(iq)]); }
  // ---- the wall: courses of split blocks, each a little out of line
  { const g = new THREE.BoxGeometry(1, 1, 1, 2, 1, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getZ(i) > 0) { const e = Math.abs(a.getX(i)) > .4; a.setZ(i, e ? .4 : .52); if (e) a.setX(i, a.getX(i) * .95); a.setY(i, a.getY(i) * .93); } g.computeVertexNormals(); const B = [], c = new THREE.Color(), o = new THREE.Object3D(), len = K.len, rows = touch ? 2 : K.rows; for (let r = 0; r < rows; r++) { let left = r % 2 * len / 2; for (let i = 0; i < n; i++) { const A = R[i], C = R[(i + 1) % n], l = Math.hypot(C[0] - A[0], C[1] - A[1]); for (; left < l; left += len) if (on(i)) { const t = left / l; { const x = mix(A[0], C[0], t), z = mix(A[1], C[1], t); B.push([x, z, N[i], r]); if (K.pale && !r && west(x, z)) { const up = STEPS.find(q => z > q[0])?.[1] || 0; for (let u = 1; u <= up; u++) B.push([x, z, N[i], -u]); if (up) solids.push([x + N[i][0] * .25, L + TOP + up * .21, z + N[i][1] * .25, len, up * .42, .5, Math.atan2(-N[i][0], -N[i][1])]); } } } left -= l; } }
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 1 }), B.length); B.forEach(([x, z, [a, b], r], i) => { const d = K.deep / 2 - .03 + rnd(-.02, .02), low = K.pale && !west(x, z); o.position.set(x + a * d, L + TOP + .022 - K.high * .475 - r * K.high, z + b * d); o.rotation.set(0, Math.atan2(-a, -b) + rnd(-.04, .04), rnd(-.012, .012)); o.scale.set(len * (low ? 1 : rnd(.95, .985)), K.high * .965, K.deep * (low ? .8 : 1)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); const v = K.pale ? rnd(.34, .48) * (r > 0 ? .75 : 1) : rnd(.09, .17) * (r ? .65 : 1.1); K.pale ? m.setColorAt(i, c.setRGB(v, v * .96, v * .88)) : m.setColorAt(i, c.setRGB(v * 1.06, v * .94, v * .76)); }); m.castShadow = !touch; m.receiveShadow = true; m.name = 'Pond wall'; group.add(m); }
  }
  const { R, N, L } = LAKES[0];
  // ---- the gangway to the outlet tower
  { let i = 0; R.forEach(([x, z], k) => { if (Math.hypot(x - GANG[0], z - GANG[1]) < Math.hypot(R[i][0] - GANG[0], R[i][1] - GANG[1])) i = k; }); const [x, z] = R[i], [a, b] = N[i], h = Math.atan2(a, b), y = L + TOP, put = (k, g) => add(k, g.rotateY(h).translate(x, y, z)), solid = (v, d, w, H, l, Y) => solids.push([x + a * d + b * v, y + Y, z + b * d - a * v, w, H, l, h]);
    put('conc', new THREE.BoxGeometry(1.5, .3, .8).translate(0, -.09, .55)); put('rail', new THREE.BoxGeometry(1.05, .2, 5).translate(0, -.03, -2.3)); solid(0, -2.1, 1.05, .2, 5.5, -.02); put('conc', new THREE.BoxGeometry(1.7, 3, 1.5).translate(0, -1.44, -5.5)); solid(0, -5.5, 1.7, 3, 1.5, -1.44); put('conc', new THREE.BoxGeometry(1.7, 1, .25).translate(0, .5, -6.1)); solid(0, -6.1, 1.7, 1.1, .25, .5);
    for (const s of [-1, 1]) { const v = s * .5; for (let k = 0; k <= 4; k++) put('rail', bar([v, 0, .15 - k * 1.45], [v, 1.07, .15 - k * 1.45], .025)); for (const e of [.55, 1.07]) put('rail', bar([v, e, .15], [v, e, -5.95], .024)); solid(v, -2.9, .06, 1.1, 6.1, .55); } }
  // ---- lamps along the road, two slabs of a sign, the walkers' sign at the crossing
  for (const [x, z, e] of LAMPS) { const y = T.heightAt(x, z); add('conc', new THREE.CylinderGeometry(.26, .28, .7, 14).translate(x, y + .05, z)); add('pole', new THREE.CylinderGeometry(.06, .1, 9, 10).translate(x, y + 4.8, z)); const g = new THREE.BoxGeometry(.8, .08, .1).translate(.4, y + 9.25, 0), q = new THREE.BoxGeometry(.6, .09, .32).translate(.95, y + 9.25, 0), h = e ? 0 : -Math.PI / 2; add('pole', g.rotateY(h).translate(x, 0, z)); add('pole', q.rotateY(h).translate(x, 0, z)); solids.push([x, y + 2, z, .3, 4, .3, 0]); }
  for (const [x, z, h] of SLABS) { const y = T.heightAt(x, z), put = (k, g) => add(k, g.rotateY(h).translate(x, y, z)); put('conc', new THREE.BoxGeometry(.6, .3, 1.7).translate(0, 0, 0)); put('pale', new THREE.BoxGeometry(.28, 1.25, 1.4).translate(0, .75, 0)); put('dark', new THREE.BoxGeometry(.3, .85, 1.4).translate(0, 1.8, 0)); put('blue', new THREE.BoxGeometry(.32, .35, 1.42).translate(0, 2.4, 0)); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) put('pale', new THREE.BoxGeometry(.01, .045, 1 - i * .18).translate(s * .156, 2.05 - i * .19, 0)); solids.push([x, y + 1.2, z, .35, 2.5, 1.5, h]); }
  { const x = 147.2, z = 206.4, y = T.heightAt(x, z); add('pole', new THREE.CylinderGeometry(.03, .03, 2.9, 8).translate(x, y + 1.4, z)); add('yellow', new THREE.BoxGeometry(.62, .62, .02).rotateZ(Math.PI / 4).translate(x, y + 2.5, z + .04)); add('dark', new THREE.CylinderGeometry(.05, .05, .012, 12).rotateX(Math.PI / 2).translate(x, y + 2.67, z + .055)); for (const [a, b] of [[[0, 2.6], [0, 2.42]], [[0, 2.42], [-.09, 2.25]], [[0, 2.42], [.09, 2.25]], [[0, 2.56], [.1, 2.45]], [[0, 2.56], [-.1, 2.47]]]) add('dark', bar([x + a[0], y + a[1], z + .055], [x + b[0], y + b[1], z + .055], .018)); solids.push([x, y + 1.4, z, .08, 2.8, .08, 0]); }
  // ---- two yellow lines down the middle of the road; south of the crosswalk they are in campusroads.js
  { const p = [], ix = []; for (const id of ROADS) { const r = world.roads.find(r => r.id === id); if (!r) continue; const Q = []; for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let k = i > 1 ? 1 : 0; k <= m; k++) { const x = mix(a[0], b[0], k / m), z = mix(a[1], b[1], k / m); if (z > 4 && z < 186) Q.push([x, z]); } }
      for (const o of [-.17, .07]) Q.forEach(([x, z], i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, k = p.length / 3; for (const e of [o, o + .1]) { const X = x + nx * e, Z = z + nz * e; p.push(X, T.heightAt(X, Z) + .012, Z); } if (i) ix.push(k - 2, k - 1, k, k - 1, k + 1, k); }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xb98a1c, roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.receiveShadow = true; m.renderOrder = 1; group.add(m); }
  M.fin = mat(0x6d685d, .95); M.fin.side = THREE.DoubleSide; for (const k in parts) { const m = new THREE.Mesh(mergeGeometries(parts[k]), M[k]); m.name = 'Pond edge ' + k; m.castShadow = m.receiveShadow = true; group.add(m); } group.userData.solids = solids; const old = terrain.padAt; terrain.padAt = (x, z) => old?.(x, z) ?? edgeAt(x, z); return group;
}
// What stops you and what carries you.
export function solidPondedge(group, W, R) {
  const C = R.ColliderDesc, { foot, tris = [], solids } = group.userData; for (const f of foot) W.createCollider(C.trimesh(...f).setFriction(.9)); for (const t of tris) W.createCollider(C.trimesh(new Float32Array(t), new Uint32Array(t.length / 3).map((_, i) => i)).setFriction(.9));
  for (const [x, y, z, w, h, d, r] of solids) W.createCollider(C.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(r / 2), z: 0, w: Math.cos(r / 2) }).setFriction(.8));
}
