// Clipped shrubs as clouds of small leaves round a dark heart: broad ones, slim upright ones and flowering ones, many of each in one draw call.
import * as standing from './standing.js';
import * as THREE from 'three';
import { lots } from './town.js';

function leaves(bloom) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), r = lots(bloom ? 91 : 37); for (let i = 0; i < 230; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 56, l = 62 + r() * 80; q.save(); q.translate(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); q.rotate(r() * 6.283); q.fillStyle = bloom && r() < .5 ? `rgb(${215 + r() * 40},${205 + r() * 45},${220 + r() * 35})` : `rgb(${l * 1.05},${l * 1.35},${l * .62})`; q.beginPath(); q.ellipse(0, 0, 6.2, 3, 0, 0, 6.283); q.fill(); q.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// unit shrub: radius 1, height 1, standing on the ground; `box`: how square it is clipped
function cloud(n, seed, size, box) {
  const r = lots(seed), pos = [], nor = [], uv = [], ix = [], v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), N = new THREE.Vector3(); for (let i = 0; i < n; i++) {
    const t = r() * 6.283, h = r(), w = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(h * 1.9 - .8), 2.6 + box * 3)), .5), k = (.72 + .28 * r()) * w * (1 + .1 * Math.sin(t * 3 + seed)), x = Math.cos(t) * k, z = Math.sin(t) * k; N.set(x, (h - .35) * 1.3, z).normalize(); v.set(r() - .5, r() - .5, r() - .5).multiplyScalar(1.5).add(N).normalize(); a.set(r() - .5, r() - .5, r() - .5).cross(v).normalize(); b.crossVectors(v, a); const s = size * (.7 + r() * .6), m = pos.length / 3;
    for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x + (a.x * p + b.x * q) * s, Math.max(.02, h + (a.y * p + b.y * q) * s), z + (a.z * p + b.z * q) * s); nor.push(N.x, N.y, N.z); uv.push(p * .5 + .5, q * .5 + .5); } ix.push(m, m + 1, m + 2, m, m + 2, m + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
const TINTS = [[0x8fae62, 0x7a9a55, 0xa3b36a, 0x6f8f58, 0x93a06a], [0x5f7f4c, 0x55744a, 0x6b8a58], [0xd9a6d0, 0xf0e2a0, 0xc79be0, 0xf4c6cf, 0xe8e2f2]];
// list: [x, z, radius, height, sort]: 0 broad, 1 upright, 2 in flower. In squares of `cell` metres, so that far ones cost nothing.
// `solid`: which of them one cannot walk through, all unless told
export function buildShrubs(list, y, touch, cell = 90, solid = null) {
  standing.shrubs(solid ? list.filter(solid) : list, y); const g = new THREE.Group(), sets = new Map(), r = lots(5), O = new THREE.Object3D(), C = new THREE.Color(), n = touch ? 34 : 90, geo = [cloud(n, 11, touch ? .4 : .27, .4), cloud(n, 23, touch ? .4 : .28, 1), cloud(n, 7, touch ? .4 : .27, 0)], M = leaves(false), F = leaves(true), mat = [M, M, F].map(map => { const m = new THREE.MeshStandardMaterial({ map, alphaTest: .42, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .55, name: 'nocollide' }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; m.customProgramCacheKey = () => 'shrub'; return m; });
  for (const p of list) { const k = `${Math.floor(p[0] / cell)},${Math.floor(p[1] / cell)},${p[4] | 0}`; sets.get(k)?.push(p) || sets.set(k, [p]); }
  for (const l of sets.values()) { const k = l[0][4] | 0, m = new THREE.InstancedMesh(geo[k], mat[k], l.length), T = TINTS[k]; l.forEach(([x, z, R, h, , tint], i) => { O.position.set(x, y(x, z) - .04, z); O.rotation.y = r() * 6.283; O.scale.set(R * (.9 + r() * .3), h * (.9 + r() * .25), R * (.9 + r() * .3)); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, C.setHex(tint ?? T[r() * T.length | 0]).multiplyScalar(.85 + r() * .4)); }); m.castShadow = !touch; m.receiveShadow = true; m.computeBoundingSphere(); g.add(m); }
  return g;
}
