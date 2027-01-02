// Stop signs on the streets east of campus, by the aerial of January 2026: painted lines and the shadows of the eight-cornered plates. Self-driving comes to a full stop there, lets the
// through street go first, and drives on. [the crossing, from which side one comes, how far from its middle one stops, painted line, plate below the sign]
import * as THREE from 'three';
import { METAL } from '../world/town.js';
const AT = [
  [[1049.1, -981.5], [-.6, -.8], 7.4, true, true], [[1049.1, -981.5], [.3, 1], 7, true, true],      // Henderson Road at Hunt Drive, which runs through: lines and shadows on both sides
  [[1078.8, -598.1], [0, -1], 6.6], [[1184.7, -597.2], [0, -1], 6.6], [[793.6, -600.3], [1, 0], 5.8, true], [[1079, -711], [-1, 0], 6.6], [[793.6, -713.6], [1, 0], 6.6], [[1080.2, -823.2], [-1, 0], 6.6], [[794.6, -825.9], [1, 0], 6.6], [[1188, -879.6], [1, 0], 6.6], [[1146.2, -1026], [-1, .4], 6.6], [[1198.7, -1279.6], [0, 1], 6.6], [[1065.4, -1309.9], [0, 1], 16, true], [[1115.3, -383.4], [-1, 0], 6.6], [[1117.1, -480.7], [0, 1], 9.6],      // seen
  [[790.6, -483.6], [0, -1], 11, true],      // the line is painted, the sign inferred
  [[793.6, -713.6], [-1, 0], 6.6], [[795.6, -937.6], [1, 0], 6.6], [[948.6, -482.1], [0, 1], 9.6]];      // inferred: a side street that ends at a larger one, or the arm across from a sign that is there
export const STOPS = [];

// Where the stop lines lie, from the middle lines of the streets.
export function stopLines(world) {
  STOPS.length = 0; for (const [j, f, d, line, plate] of AT) {
    let best = null, m = .5; for (const r of world.roads) if (r.kind === 'residential') r.pts.forEach((p, i) => { if (Math.hypot(p[0] - j[0], p[1] - j[1]) > 1.6) return; for (const e of [-1, 1]) { const q = r.pts[i + e]; if (!q) continue; const L = Math.hypot(q[0] - p[0], q[1] - p[1]), c = ((q[0] - p[0]) * f[0] + (q[1] - p[1]) * f[1]) / L / Math.hypot(...f); if (c > m) { m = c; best = [r, i, e]; } } }); if (!best) continue;
    const [r, i, e] = best; let k = i, left = d, x = 0, z = 0, h = null; for (; r.pts[k + e]; k += e) { const [a, b] = [r.pts[k], r.pts[k + e]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); h = [(a[0] - b[0]) / L, (a[1] - b[1]) / L]; x = a[0] - h[0] * Math.min(L, left); z = a[1] - h[1] * Math.min(L, left); if (left <= L) break; left -= L; }
    const o = [-h[1], h[0]], at = (u, v) => [x + o[0] * u + h[0] * v, z + o[1] * u + h[1] * v]; STOPS.push({ a: at(.35, 0), b: at(3.75, 0), h, full: true, line, plate, sign: at(5.45, d > 9 ? .4 : -1), j }); }
  return STOPS;
}
// Somebody is on the through street, near enough to matter, or still in the crossing.
export const passing = (Y, cars) => { for (const c of cars) { const x = Y.j[0] - c.x, z = Y.j[1] - c.z, d = Math.hypot(x, z), a = -Math.sin(c.h), b = -Math.cos(c.h), own = Math.abs(a * Y.h[0] + b * Y.h[1]) > .75; if (d > 60 || c.v < .3 && d > 7) continue; if (d < 7 || !own && (x * a + z * b) / d > .8 && d / Math.max(c.v, 2) < 5.5) return true; } return false; };

function face(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, roughness: .45 }); }
export function buildStops(T, y) {
  const g = new THREE.Group(), H = y, oct = (q, r) => { q.beginPath(); for (let i = 0; i < 8; i++) q.lineTo(128 + r * Math.cos((i + .5) * Math.PI / 4), 128 + r * Math.sin((i + .5) * Math.PI / 4)); q.closePath(); q.fill(); };
  const red = face(256, 256, q => { q.fillStyle = '#eceae4'; oct(q, 137); q.fillStyle = '#a81c20'; oct(q, 128); q.fillStyle = '#eceae4'; q.font = '700 84px "Arial Narrow", Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('STOP', 128, 134, 206); }), back = new THREE.MeshStandardMaterial({ color: 0x8f9493, metalness: .5, roughness: .6 });
  const below = face(256, 128, q => { q.fillStyle = '#17171a'; q.fillRect(0, 0, 256, 128); q.fillStyle = '#e2b01c'; q.fillRect(5, 5, 246, 118); q.fillStyle = '#17171a'; q.font = '700 40px "Arial Narrow", Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('CROSS TRAFFIC', 128, 40, 228); q.fillText('DOES NOT STOP', 128, 90, 228); });
  const two = STOPS.filter(s => s.plate), O = new THREE.Object3D(), many = (geo, mat, list, dz, y, turn = 0) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((s, i) => { const [x, z] = s.sign; O.position.set(x - s.h[0] * dz, H(x, z) + y, z - s.h[1] * dz); O.rotation.y = Math.atan2(-s.h[0], -s.h[1]) + turn; O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.castShadow = true; m.computeBoundingSphere(); m.name = 'nocollide'; g.add(m); };
  const plate = new THREE.PlaneGeometry(.76, .76), disc = new THREE.CircleGeometry(.395, 8, Math.PI / 8); many(plate, red, STOPS, .03, 2.45); many(disc, back, STOPS, .024, 2.45, Math.PI); many(new THREE.PlaneGeometry(.61, .3), below, two, .03, 1.9); many(new THREE.PlaneGeometry(.61, .3), back, two, .024, 1.9, Math.PI);
  for (const s of STOPS) { const [x, z] = s.sign; T.at = [x, z]; T.block(METAL, 0x7e8483, x, H(x, z) - .1, z, .05, 2.95, .035, Math.atan2(-s.h[0], -s.h[1]), { solid: true }); } return g;
}
