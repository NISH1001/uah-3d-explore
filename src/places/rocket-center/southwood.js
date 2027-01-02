import * as THREE from 'three';
import { later } from '../../render/letgo.js';

// The wood south of the park, behind the railway. The scan of the ground and of its trees ends just before it, and without it one looked from every rocket onto bare country.
// Three rows of tree tops cut out of one picture, one behind the other; one mesh. How high it stands is by eye, from a walk filmed in April 2026.
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647, WIDE = 74;
function crowns(q, W, H) {
  const r = rng(4711); q.clearRect(0, 0, W, H); const tree = (x, top, w, dark) => {
    for (let i = 0; i < 300; i++) { const v = Math.sqrt(r()), a = r() * 6.283, h = (1 - top) * H, cy = H * top + h * .36, X = x + Math.cos(a) * v * w * (.8 + .2 * Math.sin(a * 5 + x)), Y = cy + Math.sin(a) * v * h * .37, up = (cy - Y) / h, lit = .55 + up * .95 + Math.cos(a) * v * -.12 + (r() - .5) * .34, k = 22 * dark * Math.max(.35, lit), s = 3 + r() * 4.5;
      q.fillStyle = `rgb(${k * 1.2 | 0},${k * 1.72 | 0},${k * .62 | 0})`; for (const d of [0, W, -W]) { if (X + d < -20 || X + d > W + 20) continue; q.beginPath(); q.ellipse(X + d, Y, s * 1.2, s * .75, r() * 3, 0, 6.3); q.fill(); } } };
  // below the crowns it is dark and closed
  const g = q.createLinearGradient(0, H * .5, 0, H); g.addColorStop(0, '#16200d'); g.addColorStop(.6, '#0f150a'); g.addColorStop(1, '#1d1d12'); q.fillStyle = g; q.fillRect(0, H * .56, W, H);
  for (const [n, a, b, dark] of [[17, .03, .2, .8], [15, .12, .34, 1], [16, .34, .52, .85]]) for (let i = 0; i < n; i++) tree((i + r() * .7) / n * W, a + r() * (b - a), W / n * (.62 + r() * .3), dark * (.82 + r() * .36));
}
export function southWood(y) {
  const pos = [], uv = [], nor = [], idx = [], edge = (x, z) => y(x, Math.min(z, 1476));
  for (const [z0, tall, off] of [[1489, 19, 0], [1499, 23, .37], [1512, 27, .71]]) { const L = [[-1290, z0 - 34], [-1235, z0 - 8], [-1180, z0], [-1140, z0 + 2], [-1100, z0 - 1], [-1060, z0 + 1], [-1020, z0], [-980, z0 + 2], [-945, z0 - 1], [-915, z0 - 5], [-890, z0 - 2], [-850, z0]]; let run = off * WIDE; const base = pos.length / 3;
    L.forEach(([x, z], i) => { if (i) run += Math.hypot(x - L[i - 1][0], z - L[i - 1][1]); const g = edge(x, z), h = tall * (1 + .07 * Math.sin(x * .05 + off * 9)); pos.push(x, g - 1.5, z, x, g + h, z); uv.push(run / WIDE, 0, run / WIDE, 1); nor.push(0, .55, -.83, 0, .75, -.66); if (i) { const k = base + i * 2; idx.push(k - 2, k, k + 1, k - 2, k + 1, k - 1); } }); }
  const map = later(1024, 256, crowns); map.wrapS = THREE.RepeatWrapping; map.anisotropy = 4; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, alphaTest: .5, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .5, name: 'nocollide' })); m.name = 'south wood'; return m;
}
