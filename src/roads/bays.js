import * as THREE from 'three';
import { ROWS, BAY } from '../vehicles/traffic.js';

// Paint on the ground: the lines between parking bays, lane lines, crosswalks and stop lines, as thin strips laid on it in one mesh.
// In the ground picture (terrain.js) one dot is wider than a line, so they faded there more and more as the map grew.
// stop lines at Knowledge Drive and at Bradford/Holmes, from the lidar (the one on the way out of the campus is a guess)
const STOPS = [[-26.3, -69.8, -26.3, -64.3, .28], [4.3, -76.4, 4.3, -72.6, .28], [-9.7, -56.2, 1.2, -55.9, .28], [-20.2, -86.8, -5.6, -85.9, .22], [22.2, -329.6, 22.5, -323.2, .28], [25.8, -322.6, 25.9, -316.3, .28], [3, -301.2, 10.2, -300.8, .28], [-11.5, -342.8, 2.8, -342.8, .28]];
// between the lanes for turning, on the side streets there
const SPLIT = [[48, -80, 32, -76.9, .08], [32, -76.9, 27.8, -76.4, .08]];
const W = .055, L = 2.6, UP = .015;
export function bayLines(terrain, world) {
  const pos = [], idx = [], done = new Set(), inside = (x, z) => terrain.inside(x, z, 2);
  const strip = (x0, z0, x1, z1, w) => { const l = Math.hypot(x1 - x0, z1 - z0), a = (x1 - x0) / l, b = (z1 - z0) / l, m = Math.ceil(l / .9); if (!inside(x0, z0) || !inside(x1, z1)) return;
    for (let k = 0; k <= m; k++) { const n = pos.length / 3; for (const o of [-w, w]) { const X = x0 + (x1 - x0) * k / m - b * o, Z = z0 + (z1 - z0) * k / m + a * o; pos.push(X, terrain.heightAt(X, Z) + UP, Z); } if (k) idx.push(n - 2, n, n - 1, n - 1, n, n + 1); } };
  const line = (x, z, ux, uz) => { const key = `${Math.round(x * 4)},${Math.round(z * 4)}`; if (done.has(key)) return; done.add(key); strip(x - ux * L, z - uz * L, x + ux * L, z + uz * L, W); };
  // `bay` is the spacing where it is not the usual one, `slant` marks bays that are not at right angles to the row
  for (const r of ROWS) if (!r.worn) for (let i = 0, B = r.bay || BAY; i <= r.n; i++) line(r.x + r.dx * B * (i - .5), r.z + r.dz * B * (i - .5), r.slant ? Math.sin(r.h) : r.dz, r.slant ? Math.cos(r.h) : -r.dx);
  // the dashed line down the middle of the larger roads, except where they have lines of their own or cross
  for (const r of world.roads) if (['secondary', 'tertiary', 'trunk'].includes(r.kind) && !r.bridge && !r.lines) for (let i = 1, s = 0; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = t => [a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l];
    for (let d = -(s % 9); d < l; d += 9) { const p = at(Math.max(0, d)), q = at(Math.min(l, d + 3)); if (d + 3 > .2 && !(world.junctions || []).some(j => p[0] > j[0] && p[0] < j[2] && q[1] > j[1] && p[1] < j[3])) strip(...p, ...q, .1); } s += l; }
  for (let x = -17.2; x < .4; x += 1.55) strip(x, -85.5, x, -82.5, .42); for (const z of [-85.6, -82.4]) strip(-17.9, z, .5, z, .3);          // crossing at Knowledge Drive
  for (let x = 147.3; x < 157; x += 1.12) strip(x, 201.1, x, 204.1, .28); for (const z of [199.4, 205.8]) strip(z < 202 ? 147 : 153.9, z, z < 202 ? 153.1 : 156.9, z, .16);          // crossing by the pond on John Wright Drive, with its stop lines
  for (const l of [...STOPS, ...SPLIT, ...world.lines || []]) strip(...l);
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx); o.computeVertexNormals();
  const m = new THREE.Mesh(o, new THREE.MeshStandardMaterial({ color: 0xd2d2cc, roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; m.name = 'bay lines'; return m;
}
