// The white sculptures on the lawn in front of the Student Services Building, after a photo: hollow lumps woven from broad bands, with small square gaps between the bands and round openings with a thick rim.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { touch } from '../../player/lite.js';

// Each is made of soft lumps [x, y, z, radii]; `eye` is where it is hollowed from; holes: [direction, how wide]. All in metres, turned by `a`.
const WORKS = [
  { x: 277.5, z: -170.2, a: .5, eye: [0, 1.15, 0], lumps: [[0, .7, 0, 2.7, .95, 1.35], [-.3, 1.95, 0, 2.9, .62, 1.5], [1.9, 1.7, .2, 1.2, .8, 1.3], [-1.9, .5, .4, 1, .8, 1.1]], holes: [[[.75, -.1, .9], .42], [[-1, .1, .5], .32]] },
  { x: 279.2, z: -165.8, a: 1.1, eye: [0, .5, 0], lumps: [[-.5, .35, 0, .7, .55, .6], [.6, .42, .1, .75, .62, .65], [0, .7, -.2, .6, .4, .5]], holes: [[[.9, .35, .8], .27], [[-.9, .3, .7], .2], [[.2, 1, .3], .2]] },
  { x: 281.8, z: -161.9, a: .15, eye: [0, 1.25, 0], lumps: [[0, .75, 0, 2.1, 1.1, 1.6], [.9, .7, .8, 1.2, .95, 1], [-1.4, .85, .5, 1, .9, .9], [-.6, 2.15, 0, 1.3, .6, 1], [1, 2.2, .1, 1.15, .85, 1.05]], holes: [[[-1.5, -.25, .85], .6], [[.95, .75, .75], .4], [[.3, .3, -1], .45]] },
  { x: 286.2, z: -155.6, a: -.4, eye: [0, .42, 0], lumps: [[-.6, .3, 0, .85, .5, .6], [.65, .42, 0, .8, .6, .6], [0, .35, .35, .7, .4, .5]], holes: [[[.2, .8, .7], .25], [[1, .5, .3], .22], [[-.7, .5, .7], .18]] }];

function bands() {      // two by two crossings: a band lies on top, then underneath
  const N = 128, c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = N; q.clearRect(0, 0, N, N); const s = N / 2; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const over = (i + j) % 2, G = over ? q.createLinearGradient(i * s, 0, i * s + s, 0) : q.createLinearGradient(0, j * s, 0, j * s + s); for (const [k, v] of [[0, 150], [.16, 214], [.5, 246], [.84, 214], [1, 150]]) G.addColorStop(k, `rgb(${v},${v},${v - 3})`); q.fillStyle = G; q.fillRect(i * s, j * s, s, s); }
  const h = 13; for (let j = 0; j <= 2; j++) for (let i = 0; i <= 2; i++) if ((i + j) % 2 === 0) q.clearRect(i * s - h, j * s - h, h * 2, h * 2); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function* shell({ eye, lumps, holes }) {
  const n0 = lumps.length, thin = lumps.map(([, , , u, v, w]) => Math.min(u, v, w)), near = (x, y, z) => { let s = 0; for (let i = 0; i < n0; i++) { const q = lumps[i], X = (x - q[0]) / q[3], Y = (y - q[1]) / q[4], Z = (z - q[2]) / q[5]; s += Math.exp(-7 * (Math.sqrt(X * X + Y * Y + Z * Z) - 1) * thin[i]); } return -Math.log(s) / 7; };      // less than 0 inside
  const reach = d => { let r = .1; while (r < 6 && near(eye[0] + d.x * r, eye[1] + d.y * r, eye[2] + d.z * r) < 0) r += .06; let a = r - .06, b = r; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; near(eye[0] + d.x * m, eye[1] + d.y * m, eye[2] + d.z * m) < 0 ? a = m : b = m; } return new THREE.Vector3(eye[0] + d.x * a, eye[1] + d.y * a, eye[2] + d.z * a); };
  const n = touch ? 20 : 36, P = [], U = [], I = [], rims = holes.map(([d, r]) => { const D = new THREE.Vector3(...d).normalize(), p = reach(D), e = .12, X = new THREE.Vector3(D.z, 0, -D.x).normalize(), Y = new THREE.Vector3().crossVectors(D, X), a = reach(D.clone().addScaledVector(X, e).normalize()).sub(reach(D.clone().addScaledVector(X, -e).normalize())), b = reach(D.clone().addScaledVector(Y, e).normalize()).sub(reach(D.clone().addScaledVector(Y, -e).normalize())), N = a.cross(b).normalize(); if (N.dot(D) < 0) N.negate(); return { p, r, N }; });
  const size = Math.max(...lumps.map(l => Math.abs(l[0]) + l[3])), tiles = Math.max(3, Math.round(size * 1.5 / .42)); for (let f = 0; f < 6; f++) { const o = P.length / 3; for (let j = 0; j <= n; j++, yield) for (let i = 0; i <= n; i++) { const a = Math.tan((i / n * 2 - 1) * Math.PI / 4), b = Math.tan((j / n * 2 - 1) * Math.PI / 4), d = new THREE.Vector3(...[[1, b, -a], [-1, b, a], [a, 1, -b], [a, -1, b], [a, b, 1], [-a, b, -1]][f]).normalize(), p = reach(d); P.push(p.x, Math.max(p.y, -.12), p.z); U.push(i / n * tiles, j / n * tiles); }
    yield; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const A = o + j * (n + 1) + i, B = A + 1, C = A + n + 1, D = C + 1; for (const t of [[A, B, D], [A, D, C]]) { const m = [0, 1, 2].map(k => t.reduce((s, v) => s + P[v * 3 + k], 0) / 3); if (m[1] < -.1 || rims.some(h => Math.hypot(m[0] - h.p.x, m[1] - h.p.y, m[2] - h.p.z) < h.r)) continue; I.push(...t); } } }
  yield; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); yield;
  const ring = rims.map(({ p, r, N }) => new THREE.TorusGeometry(r, Math.min(.13, r * .32), 10, 30).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), N)).translate(p.x, p.y, p.z)); return [g, mergeGeometries(ring)];
}
// In pieces (src/core/areas.js).
export function* buildWoven(terrain) {
  const group = new THREE.Group(), web = new THREE.MeshStandardMaterial({ map: bands(), alphaTest: .5, side: THREE.DoubleSide, roughness: .55 }), rim = new THREE.MeshStandardMaterial({ color: 0xd9dad6, roughness: .5 }); group.name = 'Woven sculptures';
  for (const w of WORKS) { const y = Math.min(...[[-1.5, 0], [1.5, 0], [0, 1], [0, -1]].map(([a, b]) => terrain.heightAt(w.x + a, w.z + b))), [a, b] = yield* shell(w); for (const [g, m] of [[a, web], [b, rim]]) { const o = new THREE.Mesh(g.rotateY(w.a).translate(w.x, y, w.z), m); o.castShadow = o.receiveShadow = true; group.add(o); } yield; } return group;
}
