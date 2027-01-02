// Where the water goes, after photos taken there. The lake by the NSSTC spills over a low dam into a pool between walls of stacked rock, right beside the sidewalk on Knowledge Drive;
// from there it runs under the road into the Duck Pond, and at the pond's south end through four tunnels under the walk and the road into a brook on the other side.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import noise from '../render/noise.glsl.js';
import { touch } from '../player/lite.js';

const UPPER = -3.63, LOWER = -5.22, BANK = -3.3, DAM = -101, POOL = { x0: 51.7, x1: 60.3, z1: -91.5 };
const RUN = { x0: 60, x1: 72, z: x => 342.5 - (x - 60) * .155, back: 346.6 }, BROOK = { x0: 60, x1: 72, z: 364.2, level: -6.15, end: 373.6 };
const mix = (a, b, k) => a + (b - a) * k, dice = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
let G, first;      // the grid, and the heights as they were
const natural = (x, z) => { const u = (x - G.x0) / G.cell, v = (z - G.z0) / G.cell, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = (i, j) => first.get(j * G.nx + i) ?? 0; return mix(mix(h(i, j), h(i + 1, j), a), mix(h(i, j + 1), h(i + 1, j + 1), a), b); };
const each = (x0, x1, z0, z1, f) => { for (let z = z0; z <= z1; z += G.cell) for (let x = x0; x <= x1; x += G.cell) f(x, z, Math.round((z - G.z0) / G.cell) * G.nx + Math.round((x - G.x0) / G.cell)); };

export const atDam = (x, z) => z > DAM - 1.6 && z < -84 && x > POOL.x0 - .5 && x < POOL.x1 + .5;
export const inRun = (x, z) => x > RUN.x0 && x < RUN.x1 && z > 334 && z < RUN.z(x) + 1;
// The two sidewalks of Knowledge Drive at the sign walls: right along the railings and as wide there as anywhere else, with the road beside them. The map has the north one half in the road, and the black top of the junction reached across the south one.
const NORTH = [[35.1, -84.9], [46, -85.7], [55, -86.5], [61.8, -87.95], [70.4, -92], [74.9, -93.7]], SOUTH = [[17.4, -51.85], [28.6, -58], [32.7, -60.2], [54.7, -67.25], [84, -78.1]];
const beside = (l, d) => l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / L * d, p[1] + (b[0] - a[0]) / L * d]; });
function sidewalks(world) {
  const { pts } = world.roads.find(r => r.id === 1494748876), n = pts.findIndex(p => p[0] > 50), m = pts.findIndex(p => p[0] > 74); pts.splice(n, m - n, ...NORTH.slice(1, -1));
  for (const r of world.roads) if ([1494744724, 1494744727, 1494744728].includes(r.id)) for (const p of r.pts) if (p[1] > -84 && p[1] < -60) p[0] = 28.85;      // over the bricks (BRICKS in site.js)
  world.paved = [...(world.paved || []), ...[[NORTH, .95], [SOUTH, 1.05]].map(([l, w]) => ({ pts: [...beside(l, -w), ...beside(l, w).reverse()] }))]; world.tarmac = [...(world.tarmac || []), { pts: [...beside(NORTH, .8).slice(2, 5), ...beside(NORTH, 3).slice(2, 5).reverse()] }];
}

// First: the lake ends at the dam, clear of the sidewalk. It used to reach across it.
export function endLake(world, H) {
  G = world.grid; first = new Map(); each(50, 82, 334, 376, (x, z, k) => first.set(k, H[k]));
  const w = world.water.find(w => w.id === 87456880), P = w.pts, a = P.findIndex(p => Math.hypot(p[0] - 62.5, p[1] + 89.7) < 1), b = P.findIndex(p => Math.hypot(p[0] - 50.7, p[1] + 87.2) < 1), cut = [[70.4, -105.2], [68, DAM], [64, DAM], [60, DAM], [56, DAM], [52, DAM], [48, DAM], [45.4, -102.6]];
  if (a < b) P.splice(a, 2, ...cut); else P.splice(b, 2, ...cut.reverse());
  for (const t of world.trees) if (Math.hypot(t[0] - 75.5, t[1] + 95.5) < 1) { t[0] = 80; t[1] = -92.5; }      // it stood in the middle of the sidewalk
  sidewalks(world);
}
// Then, when the banks have been shaped: the pool, the run to the tunnels, the brook.
export function digWaterways(world, H) {
  each(52, 80, 340, 344, (x, z, k) => { if (x < 60 || x > 72) H[k] = Math.max(H[k], mix(H[k], natural(x, z < 342 ? 344 : 346) - .02, x < 56 || x > 76 ? .6 : 1) - (z < 342 ? .35 : 0)); }); const lake = world.water.find(w => w.id === 87456880), duck = world.water.find(w => w.name === 'Duck Pond');
  each(38, 76, -110, -86, (x, z, k) => { if (x >= 52 && x <= 60 && z <= -92) H[k] = -6.4; else if (z > -91 || lake.far(x, z) > 0) H[k] = Math.max(H[k], z > -89 ? -3.6 : BANK); });
  world.water.push({ id: -5, small: true, level: LOWER, pts: [[POOL.x0 - .3, DAM + .3], [POOL.x1 + .3, DAM + .3], [POOL.x1 + .3, POOL.z1 + 1.6], [POOL.x0 - .3, POOL.z1 + 1.6], [POOL.x0 - .3, DAM + .3]] });
  each(60, 72, 336, 344, (x, z, k) => { H[k] = Math.min(H[k], LOWER - 1); }); each(58, 74, 364, 374, (x, z, k) => { H[k] = x < 60 || x > 72 || z > 372 ? Math.max(H[k], z < 366 ? -9 : BROOK.level + .4) : Math.min(H[k], BROOK.level - .75); });
  world.lawn = [...(world.lawn || []), { pts: [[50, 363], [84, 367], [84, 384], [50, 384]] }]; world.paved = [...(world.paved || []), { pts: [[57.6, 342.6], [74.4, 340], [74.4, 344.5], [57.6, 344.5]] }];
  const far = duck.far; duck.far = (x, z) => inRun(x, z) ? -1 : far(x, z);
  const P = duck.pts, i = P.map((p, i) => i).filter(i => P[i][1] > 330 && P[i][0] > RUN.x0 && P[i][0] < RUN.x1); const lo = Math.min(...i), hi = Math.max(...i), west = P[lo][0] < P[hi][0], ends = [[RUN.x0, 336.5], [RUN.x0, RUN.z(RUN.x0) + 1], [RUN.x1, RUN.z(RUN.x1) + 1], [RUN.x1, 334.5]]; P.splice(lo, hi - lo + 1, ...(west ? ends : ends.reverse()));
}
const deckAt = (x, z) => Math.max(natural(x, z), natural(x, 344) - .06, -3.62) + .012;

const flat = g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; };
const poly = P => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap(p => [p[0] + p[2], p[1]]), 2)); g.computeVertexNormals(); return g; };
const quad = (a, b, c, d) => [a, b, c, a, c, d];
const far = () => { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 128; c.height = 64; q.fillStyle = '#0a0b0a'; q.fillRect(0, 0, 128, 64); const g = q.createLinearGradient(0, 20, 0, 44); g.addColorStop(0, '#8fa8a0'); g.addColorStop(.55, '#6d8059'); g.addColorStop(1, '#5a6f72'); q.fillStyle = g; q.fillRect(47, 22, 34, 21); q.fillStyle = '#2c3431'; q.fillRect(47, 43, 34, 21); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };      // the light at the other end

export function buildWaterways(terrain, U) {
  const group = new THREE.Group(), parts = {}, add = (k, g) => (parts[k] ||= []).push(flat(g)), solids = [], tris = [], R = dice(4242), rr = (a, b) => a + R() * (b - a), light = far(), move = [];
  // a concrete face with n openings, s: which way it looks along z; the bore runs back into the dark
  const tunnels = (x0, x1, z, s, n, level, top, open, deep = 3.8) => {
    const W = x1 - x0, bay = W / n, half = bay / 2 - .24, low = level - 1, y1 = level + open, shape = new THREE.Shape([[x0 - .6, low], [x1 + .6, low], [x1 + .6, top], [x0 - .6, top]].map(p => new THREE.Vector2(...p))), at = z instanceof Function ? z : () => z;
    for (let i = 0; i < n; i++) { const c = x0 + bay * (i + .5), r = .3, h = new THREE.Path(); h.moveTo(c - half, low + .02); h.lineTo(c - half, y1 - r); h.quadraticCurveTo(c - half, y1, c - half + r, y1); h.lineTo(c + half - r, y1); h.quadraticCurveTo(c + half, y1, c + half, y1 - r); h.lineTo(c + half, low + .02); shape.holes.push(h);
      const zz = at(c), b = zz - s * deep, q = (...v) => add('bore', poly(quad(...v))); q([c - half, low, zz], [c - half, y1, zz], [c - half, y1, b], [c - half, low, b]); q([c + half, low, zz], [c + half, y1, zz], [c + half, y1, b], [c + half, low, b]); q([c - half, y1, zz], [c + half, y1, zz], [c + half, y1, b], [c - half, y1, b]);
      const e = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, y1 - level + .3), new THREE.MeshBasicMaterial({ map: light, side: THREE.DoubleSide, name: 'nocollide' })); e.position.set(c, (y1 + level - .3) / 2, b); if (s < 0) e.rotation.y = Math.PI; group.add(e); }
    const g = new THREE.ExtrudeGeometry(shape, { depth: .4, bevelEnabled: false }), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, at(p.getX(i)) - s * p.getZ(i)); if (s > 0) { const u = g.attributes.uv; for (let i = 0; i < p.count; i += 3) { const [a, b] = [[0, 1, 2].map(k => [p, u][0].getComponent(i + 1, k)), [0, 1, 2].map(k => p.getComponent(i + 2, k))]; p.setXYZ(i + 1, ...b); p.setXYZ(i + 2, ...a); } void u; } g.computeVertexNormals(); add('conc', g);
    const m = (x0 + x1) / 2; solids.push([m, (low + top) / 2, at(m) - s * .2, W + 1.2, top - low, .4, Math.atan((at(x0) - at(x1)) / W)]); return { bay, half, at };
  };
  // ---- the Duck Pond's south end: the face, piers running out into the water, the walk above, a rail
  { const { x0, x1 } = RUN, top = Math.max(...[x0, 66, x1].map(x => deckAt(x, 344))) + .1, t = tunnels(x0, x1, RUN.z, -1, 4, LOWER, top, 1.12, 2.1);
    for (let i = 1; i < 4; i++) { const x = x0 + t.bay * i, z = RUN.z(x), w = .2, a = LOWER + 1.05, b = LOWER + .12, L = 4.6, P = []; for (const s of [-1, 1]) P.push(...quad([x + s * w, LOWER - 1, z], [x + s * w, a, z], [x + s * w, b, z - L], [x + s * w, LOWER - 1, z - L])); P.push(...quad([x - w, a, z], [x + w, a, z], [x + w, b, z - L], [x - w, b, z - L]), ...quad([x - w, LOWER - 1, z - L], [x + w, LOWER - 1, z - L], [x + w, b, z - L], [x - w, b, z - L])); add('pier', poly(P)); tris.push(P); }
    for (const [i, o] of [[x0, x0 - 2.2], [x1, x1 + 2.2]]) { const z = RUN.z(i) + .1, f = z - 7.2, h0 = LOWER + .34, h1 = top - .02, P = [...quad([i, LOWER - 1.2, f], [i, h0, f], [i, h1, z], [i, LOWER - 1.2, z]), ...quad([i, h0, f], [o, h0, f], [o, h1, z], [i, h1, z]), ...quad([o, LOWER - 1.2, f], [o, h0, f], [o, h1, z], [o, LOWER - 1.2, z]), ...quad([i, LOWER - 1.2, f], [o, LOWER - 1.2, f], [o, h0, f], [i, h0, f])]; add('pier', poly(P)); tris.push(P); }
    const nx = 20, nz = 7, p = [], ix = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = mix(x0 - 2.1, x1 + 2.1, i / nx), z = mix(RUN.z(x) - .02, RUN.back, j / nz); p.push(x, deckAt(x, z) - (j === nz ? .07 : 0), z); if (i && j) { const k = j * (nx + 1) + i; ix.push(k - nx - 2, k, k - nx - 1, k - nx - 2, k - 1, k); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, terrain.mesh.material); m.receiveShadow = true; m.name = 'Walk over the tunnels'; group.add(m); tris.push(ix.map(k => p.slice(k * 3, k * 3 + 3)));
    const bar = (a, b, r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); add('rail', g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2)); }, N = 8; for (let i = 0; i <= N; i++) { const x = mix(x0 - .5, x1 + .5, i / N), z = RUN.z(x) + .2; bar([x, top - .2, z], [x, top + 1.05, z], .028); if (i) { const X = mix(x0 - .5, x1 + .5, (i - 1) / N); for (const h of [.35, .7, 1.05]) bar([X, top + h, RUN.z(X) + .2], [x, top + h, z], .022); } } solids.push([66, top + .5, RUN.z(66) + .2, x1 - x0 + 1, 1.1, .08, Math.atan(.155)]); }
  // ---- the other side of the road: the same face, and the brook
  { const top = -3.72, z = BROOK.z; tunnels(BROOK.x0, BROOK.x1, z, 1, 4, BROOK.level, top, 1.12, .7); solids.push([66, top + .05, z - .9, 13.2, .3, 1.4, 0]); add('conc', new THREE.BoxGeometry(13.2, .3, 2.1).translate(66, top - .16, z - 1.1)); }
  // ---- the dam and the pool
  { const { x0, x1, z1 } = POOL, mx = (x0 + x1) / 2; add('wet', new THREE.BoxGeometry(x1 - x0 + 2, 5.4, .8).translate(mx, UPPER - .05 - 2.7, DAM + .1)); solids.push([mx, UPPER - .05 - 2.7, DAM + .1, x1 - x0 + 2, 5.4, .8, 0]); tunnels(x0 + 1.6, x1 - 1.6, z1, -1, 2, LOWER, BANK + .14, 1.05, 1.3);
    for (const [x, w] of [[x0 + .5, 2.2], [x1 - .5, 2.2]]) { add('conc', new THREE.BoxGeometry(w, 4, .5).translate(x, BANK - 1.86, z1 + .25)); solids.push([x, BANK - 1.86, z1 + .25, w, 4, .5, 0]); } add('wet', new THREE.BoxGeometry(x1 - x0 + 2.2, .3, 1.7).translate(mx, BANK - .06, z1 + .85)); solids.push([mx, BANK + .02, z1 + .85, x1 - x0 + 2.2, .3, 1.7, 0]);
    for (const s of [-1, 1]) solids.push([s < 0 ? x0 - .7 : x1 + .7, BANK - 1.7, (DAM + z1) / 2, 1.5, 3.7, z1 - DAM + 1, 0]);
    tris.push(quad([x1 - 3.4, LOWER - 1.25, z1 - 5], [x1 - 3.4, BANK + .12, z1 - .1], [x1 + .4, BANK + .12, z1 - .1], [x1 + .4, LOWER - 1.25, z1 - 5])); }      // big flat rocks in the corner lead out of the pool again
  // ---- stacked rock
  { const g = new THREE.BoxGeometry(1, 1, 1, 3, 2, 2), p = g.attributes.position, seen = new Map(), r = dice(99); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); if (!seen.has(k)) { const e = [p.getX(i), p.getY(i), p.getZ(i)].filter(v => Math.abs(v) > .49).length; seen.set(k, [0, 1, 2].map(() => (r() - .5) * .16).concat(1 - .07 * (e - 1))); } const [a, b, c, s] = seen.get(k); p.setXYZ(i, p.getX(i) * s + a, p.getY(i) * s + b, p.getZ(i) * s + c); } const rock = g.toNonIndexed(); rock.computeVertexNormals();
    const list = [], put = (x, y, z, w, h, d, a) => list.push([x, y, z, w, h, d, a, rr(-.06, .06), rr(-.06, .06)]), { x0, x1, z1 } = POOL;
    for (const s of [-1, 1]) for (let y = LOWER - .5, c = 0; y < BANK + .1; c++) { const h = rr(.24, .46); for (let z = DAM - .7 - rr(0, .5); z < z1 + .1;) { const w = rr(.6, 1.5); put((s < 0 ? x0 - .55 : x1 + .55) + rr(-.13, .13) - s * -.0 + s * c * .035, y + h / 2, z + w / 2, rr(1, 1.4), h * 1.06, w * 1.03, 0); z += w; } y += h * .94; }
    for (const s of [-1, 1]) for (let i = 0; i < 13; i++) { const k = i / 13; put((s < 0 ? x0 : x1) + s * rr(-.75, .2) * (1.2 - k), LOWER - .1 + k * 1.75 + rr(-.1, .1), DAM + 1 + rr(-.3, 1.1) * (1.2 - k), rr(.6, 1.2), rr(.3, .55), rr(.6, 1.1), rr(-.7, .7)); }
    for (let i = 0; i < 7; i++) for (const s of [0, 1]) { const k = (i + .5) / 7; put(x1 - 2.4 + s * 1.7 + rr(-.15, .15), mix(LOWER - 1.3, BANK - .12, k), z1 - 5 + 4.9 * k, 1.9, .42, .95, rr(-.15, .15)); }
    for (let r = 0; r < 3; r++) for (let x = x0 - 1 - rr(0, .4); x < x1 + .9;) { const w = rr(.7, 1.5); put(x + w / 2, BANK + .07 + rr(-.03, .03), z1 + .22 + r * .62, w * 1.05, .24, .74, 0); x += w; }
    for (let i = 0; i < 9; i++) put(rr(x0 + .3, x0 + 2.4), LOWER - .25, rr(z1 - 1.6, z1 - .3), rr(.4, .9), rr(.3, .6), rr(.4, .8), rr(0, 3));
    // a bar of gravel in the pool with a pale boulder on it, loose stones round it, and rubble along the west wall
    const pale = list.length; put(56.6, LOWER + .1, -96.7, .85, .5, .6, .4); for (let i = 0; i < (touch ? 45 : 95); i++) { const a = rr(0, 6.283), k = Math.sqrt(R()), u = Math.cos(a) * k, v = Math.sin(a) * k, e = rr(.12, .34) * (1.15 - .4 * k); put(56 + u * 1.9 + v * .3, LOWER - .02 + .13 * (1 - k), -96.8 + v * .55 + u * .25, e * 1.3, e * .7, e, rr(0, 3)); }
    for (let i = 0; i < 16; i++) { const e = rr(.15, .42); put(rr(x0 + .8, x1 - .6), LOWER - .02, rr(-98.6, -93.2), e * 1.3, e * .6, e, rr(0, 3)); } for (let i = 0; i < (touch ? 40 : 80); i++) { const k = R(), e = rr(.18, .5); put(x0 + .2 + k * 1.3, LOWER + .5 - k * .62, rr(-93.9, z1 - .2), e * 1.25, e * .7, e, rr(0, 3)); } const gravel = list.length;
    for (const x of [BROOK.x0 - .3, BROOK.x1 + .3]) for (let i = 0; i < 15; i++) { const X = x + rr(-.7, .7), Z = BROOK.z + .6 + i * .56; put(X, terrain.heightAt(X, Z) + .05, Z, rr(.5, 1.1), rr(.3, .6), rr(.5, 1), rr(0, 3)); }
    const m = new THREE.InstancedMesh(rock, new THREE.MeshStandardMaterial({ roughness: .95 }), list.length), o = new THREE.Object3D(), c = new THREE.Color(); list.forEach(([x, y, z, w, h, d, a, b, e], i) => { o.position.set(x, y, z); o.rotation.set(b, a, e); o.scale.set(w, h, d); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, i === pale ? c.setHSL(.1, .12, .5) : i > pale && i < gravel ? c.setHSL(rr(.07, .1), rr(.14, .32), rr(.12, .3)) : c.setHSL(rr(.07, .1), rr(.28, .44), rr(.08, .22) * (y < LOWER + .25 ? .55 : 1))); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.name = 'Stacked rock'; group.add(m); }
  // ---- a pipe in the west wall
  { const x = POOL.x0 + .32, y = LOWER + .28, z = -95; add('conc', new THREE.TorusGeometry(.52, .1, 8, 26).rotateY(Math.PI / 2).translate(x, y, z)); add('black', new THREE.CircleGeometry(.5, 24).rotateY(Math.PI / 2).translate(x - .03, y, z)); }
  // ---- falling water, the foam it makes, spray
  { const { x0, x1 } = POOL, W = x1 - x0, H = UPPER - LOWER + .06, common = { uTime: U.uTime, amb: U.amb, sunC: U.sunC, sun: U.sun }, tail = '#include <tonemapping_fragment>\n#include <colorspace_fragment>\n', lit = '(amb*.85+sunC*(.12+.22*max(sun.y,0.)))';
    const g = new THREE.PlaneGeometry(W, 1, 40, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = .5 - p.getY(i), x = p.getX(i); p.setXYZ(i, x + (x0 + x1) / 2, t < .1 ? UPPER + .012 - t * .2 : UPPER - .008 - (t - .1) / .9 * H, DAM + .1 + (t < .1 ? (t - .1) * 9 + .42 : .42 + .42 * Math.sqrt((t - .1) / .9) + .05 * Math.sin(x * 3.1) * t)); }
    const fall = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: common, vertexShader: 'varying vec2 v;varying vec3 w;void main(){v=vec2(uv.x,1.-uv.y);w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v;varying vec3 w;uniform float uTime;uniform vec3 amb,sunC,sun;${noise}
void main(){float t=v.y,x=w.x,dn=sqrt(max(t-.1,0.));float a=vn(vec2(x*13.,dn*3.-uTime*2.6)),b=vn(vec2(x*31.+4.,dn*6.-uTime*4.1)),c=vn(vec2(x*2.3,dn*1.2-uTime*.9));float s=a*.5+b*.35+c*.35;
float thread=smoothstep(.42,.86,s);float over=smoothstep(.02,.16,t);float white=mix(.08,.35+.75*thread,over)*(.6+.5*smoothstep(.3,1.,t));
float al=mix(.35,clamp(.30+.75*thread+.3*smoothstep(.75,1.,t),0.,.97),over);gl_FragColor=vec4(mix(vec3(.05,.09,.10)*(amb+sunC*.1)*2.,vec3(.93,.97,1.)*${lit},clamp(white,0.,1.)),al);\n${tail}}` })); fall.renderOrder = 4; fall.material.name = 'nocollide'; group.add(fall);
    const foam = (cx, cz, w, d, y, sp, way, amount) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: common, vertexShader: 'varying vec2 v;varying vec3 w;void main(){v=uv;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader: `varying vec2 v;varying vec3 w;uniform float uTime;uniform vec3 amb,sunC,sun;${noise}
void main(){float n=${way ? `vn(vec2(w.x*2.6,w.z*.7-uTime*${sp.toFixed(1)}))*.6+vn(vec2(w.x*7.,w.z*1.6-uTime*${(sp * 1.4).toFixed(1)}))*.4` : `fbm(w.xz*3.+vec2(uTime*.3,-uTime*${sp.toFixed(1)}))*.75+vn(w.xz*9.+vec2(-uTime*.8,-uTime*1.7))*.35`};float e=${way ? 'smoothstep(0.,.2,v.x)*smoothstep(1.,.8,v.x)*smoothstep(0.,.3,v.y)*smoothstep(1.,.5,v.y)' : 'smoothstep(0.,.04,v.x)*smoothstep(1.,.96,v.x)*smoothstep(0.,.75,v.y)'};
float a=smoothstep(${way ? '.55,.85' : '.72,.34'},${way ? 'n' : 'n+(1.-e)*.45'})*e*${amount.toFixed(2)};gl_FragColor=vec4(vec3(.93,.97,1.)*${lit},a);\n${tail}}` })); f.position.set(cx, y, cz); f.renderOrder = 5; f.material.name = 'nocollide'; group.add(f); };
    foam((x0 + x1) / 2, DAM + 1.7, W, 2, LOWER + .03, 1.1, false, .95); foam((x0 + x1) / 2, POOL.z1 - 1.6, W - 4, 4, LOWER + .025, .5, true, .22); foam(66, RUN.z(66) - 1.4, 11.4, 4.4, LOWER + .025, .5, true, .26); foam(66, BROOK.z + 4, 11.4, 8, BROOK.level + .02, .7, true, .4);
    const n = touch ? 90 : 260, s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = R(); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); q.setAttribute('s', new THREE.BufferAttribute(s, 4));
    const spray = new THREE.Points(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: common, vertexShader: `attribute vec4 s;uniform float uTime;varying float a;void main(){float t=fract(uTime*(1.1+s.w)+s.x),v=1.2+1.3*s.y;vec3 p=vec3(mix(${x0.toFixed(2)},${x1.toFixed(2)},s.z),${LOWER.toFixed(2)}+v*t*.7-1.9*t*t*.49,${(DAM + .95).toFixed(2)}+(s.w-.25)*t*1.1);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp((26.+50.*t)/-m.z,1.2,16.);a=.5*(1.-t);}`,
      fragmentShader: `varying float a;uniform vec3 amb,sunC,sun;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(${lit},a*smoothstep(.5,.1,d));\n${tail}}` })); spray.frustumCulled = false; spray.renderOrder = 6; group.add(spray);
    const brook = new THREE.Mesh(new THREE.PlaneGeometry(BROOK.x1 - BROOK.x0 + 1.6, BROOK.end - BROOK.z + 4, 1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1c2a25, roughness: .07, metalness: .1, transparent: true, opacity: .84 })); brook.position.set(66, BROOK.level, (BROOK.end + BROOK.z) / 2 - 2); brook.renderOrder = 2; brook.receiveShadow = true; group.add(brook); }
  const mat = (c, r = .92, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, side: THREE.DoubleSide, ...o }), M = { conc: mat(0x8f897b), pier: mat(0x7d776a), bore: mat(0x2f302b, 1), wet: mat(0x2b2d28, .5), rail: mat(0x77706a, .6, { metalness: .3 }), black: mat(0x050505, 1) };
  for (const k in parts) { const m = new THREE.Mesh(mergeGeometries(parts[k]), M[k]); m.name = 'Waterway ' + k; m.castShadow = m.receiveShadow = true; group.add(m); }
  const old = terrain.padAt; terrain.padAt = (x, z) => x > RUN.x0 - 2.1 && x < RUN.x1 + 2.1 && z > RUN.z(x) && z < RUN.back ? deckAt(x, z) : old?.(x, z);
  Object.assign(group.userData, { solids, tris, splash: lake => { for (let i = 0; i < 3; i++) lake.drop(mix(POOL.x0, POOL.x1, Math.random()), DAM + .9 + Math.random() * .5, .45, -.05 - Math.random() * .05); } }); return group;
}
export function solidWaterways(group, W, R) {
  const C = R.ColliderDesc; for (const t of group.userData.tris) { const v = new Float32Array(t.flat()); W.createCollider(C.trimesh(v, new Uint32Array(v.length / 3).map((_, i) => i)).setFriction(.9)); }
  for (const [x, y, z, w, h, d, r] of group.userData.solids) W.createCollider(C.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(r / 2), z: 0, w: Math.cos(r / 2) }).setFriction(.8));
}
