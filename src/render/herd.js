// Cars, drawn in few calls. Beside you each is drawn part by part in full; further off it is one lighter piece with all its parts, wheels included, and the further the lighter.
// Shadows and the mirror images in lakes and car mirrors have sets of their own, so each picture draws only the cars that are in it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { thinLater } from './thin.js';
import { touch } from '../player/lite.js';

export const pass = { mirror: false, eye: new THREE.Vector3() };      // whether the picture being drawn is a mirror image, and from where; main.js keeps it up to date
export const SHADE = 2;      // the layer of things that only throw a shadow
export const STEPS = touch ? [9, 20, 45] : [14, 38, 90];      // metres: full, then three lighter ones
const TRIS = [[3000, 1000, 340], [520, 150, 60]];      // of the body and of one wheel

// One piece with the looks of all its parts in its points. `tint`: the colour, below 0 where the car's own paint goes; `look`: roughness, metalness, clear coat, which lamp; `glow`: what it shines.
const looks = new Map(); export function look(lamps) {
  const m = new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .05, side: THREE.FrontSide }); m.userData.lamps = { value: new THREE.Vector2(...lamps) };
  m.onBeforeCompile = s => { s.uniforms.lamps = m.userData.lamps;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tint,glow;attribute vec4 look;varying vec3 vLook,vGlow;uniform vec2 lamps;').replace('#include <color_vertex>', '#include <color_vertex>\nif(tint.x>=0.)vColor.rgb=tint;vLook=look.xyz;vGlow=glow*(look.w>1.5?lamps.y:look.w>.5?lamps.x:1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLook,vGlow;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vLook.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vLook.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vGlow;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=vLook.z;'); };
  m.customProgramCacheKey = () => 'car'; return m;
}
const join = list => {      // [geometry, material, own paint]
  const L = list.map(([g, m, paint, lamp]) => { const n = g.attributes.position.count, C = g.attributes.color, t = new Float32Array(n * 3), l = new Float32Array(n * 4), e = new Float32Array(n * 3), q = new THREE.BufferGeometry(); q.setAttribute('position', g.attributes.position); q.setAttribute('normal', g.attributes.normal); q.setIndex(g.index || [...Array(n).keys()]); const E = m.emissive.clone().multiplyScalar(lamp ? 1 : m.emissiveIntensity);
    for (let i = 0; i < n; i++) { if (paint) t[i * 3] = -1; else { t[i * 3] = m.color.r * (C ? C.getX(i) : 1); t[i * 3 + 1] = m.color.g * (C ? C.getY(i) : 1); t[i * 3 + 2] = m.color.b * (C ? C.getZ(i) : 1); } l.set([m.roughness, m.metalness, m.clearcoat || 0, lamp], i * 4); e.set([E.r, E.g, E.b], i * 3); }
    q.setAttribute('tint', new THREE.BufferAttribute(t, 3)); q.setAttribute('look', new THREE.BufferAttribute(l, 4)); q.setAttribute('glow', new THREE.BufferAttribute(e, 3)); return q; });
  return mergeGeometries(L);
};
const only = (g, T, keep) => {      // the points these triangles need, and no more
  const at = new Map(), ix = [], P = g.attributes.position, N = g.attributes.normal; for (let t = 0; t < T.length; t += 3) { if (keep && !keep(P, N, T[t], T[t + 1], T[t + 2])) continue; for (let j = 0; j < 3; j++) { const i = T[t + j]; let k = at.get(i); if (k === undefined) at.set(i, k = at.size); ix.push(k); } }
  const o = new THREE.BufferGeometry(); for (const n in g.attributes) { const a = g.attributes[n], s = a.itemSize, v = new Float32Array(at.size * s); for (const [i, k] of at) for (let j = 0; j < s; j++) v[k * s + j] = a.array[i * s + j]; o.setAttribute(n, new THREE.BufferAttribute(v, s)); } o.setIndex(ix); return o;
};
let rims = null;
// The furthest: a dark ring round a grey disc, on both sides.
const disc = like => { const g = new THREE.BufferGeometry(), n = 8, P = [], N = [], T = [], L = [], G = [], ix = []; for (const s of [-1, 1]) for (const [r, q, c, m] of [[1.03, .7, .007, 0], [.72, 0, .13, .5]]) for (let i = 0; i < n; i++) { const b = P.length / 3; for (const [e, d] of [[r, i], [r, i + 1], [q, i + 1], [q, i]]) { const a = d / n * 6.2832; P.push(s * (q ? .5 : .52), Math.cos(a) * e, Math.sin(a) * e); N.push(s, 0, 0); T.push(c, c, c); L.push(.6, m, 0, 0); G.push(0, 0, 0); } ix.push(...s > 0 ? [b, b + 1, b + 2] : [b, b + 2, b + 1]); if (q) ix.push(...s > 0 ? [b, b + 2, b + 3] : [b, b + 3, b + 2]); }
  for (const [k, v, s] of [['position', P, 3], ['normal', N, 3], ['tint', T, 3], ['look', L, 4], ['glow', G, 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), s)); for (const k in like.attributes) if (!g.attributes[k]) throw new Error('a wheel without ' + k); g.setIndex(ix); return g; };
// Which triangles the lighter copies of each kind keep is worked out beside the game: Each colour counts as a part of its own. `early` starts it as soon as the models are there, `ready` is when all are done. k: the kind, or `wheel`.
const kept = new Map(), jobs = [];
export function early(k, list) {
  let n = 0; for (const g of list) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), part = new Uint8Array(n), ix = []; let b = 0; list.forEach((g, i) => { const { position: p, normal } = g.attributes; P.set(p.array, b * 3); N.set(normal.array, b * 3); const C = g.attributes.color, seen = []; for (let j = 0; j < p.count; j++) { let c = 0; if (C) { const q = Math.round(C.getX(j) * 4000) * 4001 + Math.round(C.getZ(j) * 4000); c = seen.indexOf(q); if (c < 0) c = seen.push(q) - 1; } part[b + j] = i * 16 + c; } for (let j = 0, m = g.index ? g.index.count : p.count; j < m; j++) ix.push(b + (g.index ? g.index.array[j] : j)); b += p.count; });
  jobs.push(thinLater(P, N, part, Uint32Array.from(ix), TRIS[k === 'wheel' ? 1 : 0]).then(T => kept.set(k, T)));
}
export const ready = () => Promise.all(jobs);
// The three lighter copies of a kind of car. f: a Fleet that has one, at: where its wheels are, as matrices.
export function light(f, k, at) {
  if (looks.has(k)) return looks.get(k); if (!rims) { const w = join(f.wheels.map(m => [m.geometry, m.material, false, 0])); rims = kept.get('wheel').map(T => only(w, T)); rims[2] = disc(rims[2]); }
  const body = join(f.sets[k].map(m => [m.geometry, m.material, !!m.instanceColor, m.material === f.head ? 1 : m.material === f.tail ? 2 : 0])), M = new THREE.Matrix4();
  const out = kept.get(k).map((T, l) => { const parts = [only(body, T, (P, N, a, b, c) => N.getY(a) + N.getY(b) + N.getY(c) > -2.6 || P.getY(a) > .5)];      // not what lies flat underneath
    for (const m of at) { const s = Math.sign(m.elements[12]), g = only(rims[l], rims[l].index.array, (P, N, a, b, c) => (P.getX(a) + P.getX(b) + P.getX(c)) * s > -.5 && (N.getX(a) + N.getX(b) + N.getX(c)) * s > -1.5); parts.push(g.applyMatrix4(M.copy(m))); } const g = mergeGeometries(parts); g.computeBoundingSphere(); return g; });
  looks.set(k, out); return out;
}

// Makes a set draw only those of `list` (`far` in a mirror) that are in the picture. Each place is copied from `mat`, its colour from `col`; `r`: how large one is, `up`: how high its middle.
const ball = new THREE.Sphere(), none = [];
export function pick(m, mat, col, r, up = 0) {
  m.list = m.far = none; m.has = new Int32Array(m.instanceMatrix.count).fill(-1); m.fresh = false; m.frustumCulled = true; m.cell = true; m.count = 0; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.intersectsFrustum = function (F) {
    const L = pass.mirror ? this.far : this.list, A = this.instanceMatrix.array, C = this.instanceColor?.array, H = this.has; let k = 0, any = this.fresh; ball.radius = r;
    for (const i of L) { const o = i * 16; ball.center.set(mat[o + 12], mat[o + 13] + up, mat[o + 14]); if (!F.intersectsSphere(ball)) continue; if (any || H[k] !== i) { any = true; H[k] = i; for (let j = 0, q = k * 16; j < 16; j++) A[q + j] = mat[o + j]; if (C) for (let j = 0; j < 3; j++) C[k * 3 + j] = col[i * 3 + j]; } k++; }
    if (!k) return false; this.count = k; if (any) { this.fresh = false; const a = this.instanceMatrix, c = this.instanceColor; a.clearUpdateRanges(); a.addUpdateRange(0, k * 16); a.needsUpdate = true; if (C) { c.clearUpdateRanges(); c.addUpdateRange(0, k * 3); c.needsUpdate = true; } } return true;
  };
  return m;
}
// All cars of one kind of one fleet, seen from further off: three sets to look at and three for shadows.
export class Herd {
  constructor(scene, shapes, material, mat, col, n, shade = true) {
    const make = (g, cast) => { const m = new THREE.InstancedMesh(g, material, n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); if (cast) { m.layers.mask = SHADE; m.castShadow = true; } else m.receiveShadow = true; pick(m, mat, col, 3.4, .8); scene.add(m); return m; };
    this.see = shapes.map(g => make(g)); this.cast = shade ? shapes.map(g => make(g, true)) : []; this.sets = [...this.see, ...this.cast]; for (const m of this.sets) m.visible = false;
  }
  // `at`: how far each car is, or anything above `range` if it is not to be drawn. `full`: those drawn in full elsewhere, up to that far.
  sort(D, range, moved) {
    const S = [[], [], []], C = [[], [], []], F = [[], [], []]; for (let i = 0; i < D.length; i++) { const d = D[i]; if (!(d < range)) continue; const l = d < STEPS[1] ? 0 : d < STEPS[2] ? 1 : 2; if (d >= STEPS[0]) S[l].push(i); C[l].push(i); F[Math.max(1, l)].push(i); }
    this.see.forEach((m, l) => { m.list = S[l]; m.far = F[l]; m.fresh ||= moved; m.visible = S[l].length + F[l].length > 0; }); this.cast.forEach((m, l) => { m.list = C[l]; m.fresh ||= moved; m.visible = C[l].length > 0; });
  }
}
