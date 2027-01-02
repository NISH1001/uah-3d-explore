import * as THREE from 'three';
import { Along, Paint, concrete, zinc } from '../../roads/roadlook.js';
import { Kit } from '../town/outer.js';

// Interstate 565 between the bridge of Sparkman Drive and the western edge of the map: a wall of concrete along the middle, pale shoulders beside it, and lamps with two arms on the wall.
// LAMPS: feet of the lamps that can be told on the aerial picture of early 2026, from west to east; between two of them stand others at the same distance. The wall runs from lamp to lamp.
const LAMPS = [[-1508.4, 1329.5], [-1379.4, 1286], [-1336, 1271.8], [-1249, 1242.9], [-1206.2, 1228.9], [-1075.6, 1185.7], [-1032.1, 1171.1], [-944.6, 1146.3], [-900, 1134.8], [-719.8, 1104.5], [-631.7, 1092.7], [-586.6, 1085], [-361.9, 1046.1]], EVERY = 44;
const ENDS = [[-1640, 1374.5], [-1556, 1346]], JOIN = [[-300, 1031.8], [-258, 1021]], SIDE = 11.4;   // SIDE: from the wall to the middle of the four lanes
const knots = [...ENDS, ...LAMPS, ...JOIN];
// a smooth line through all of them, a point about every ten metres
const MIDDLE = knots.flatMap((p, i) => { const q = knots[i + 1]; if (!q) return [p]; const a = knots[i - 1] || p, b = knots[i + 2] || q, D = q[0] - p[0], n = Math.max(1, Math.round(D / 10)), s = (u, v) => (v[1] - u[1]) / (v[0] - u[0]), m0 = s(a, q), m1 = s(p, b); return Array.from({ length: n }, (_, k) => { const t = k / n, t2 = t * t, t3 = t2 * t; return [p[0] + D * t, (2 * t3 - 3 * t2 + 1) * p[1] + (t3 - 2 * t2 + t) * D * m0 + (3 * t2 - 2 * t3) * q[1] + (t3 - t2) * D * m1]; }); });
const beside = (l, d) => l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / L * d, p[1] + (b[0] - a[0]) / L * d]; });

// The map's own lines for the two sides lie up to four metres beside the road; here they follow the wall.
export function straighten(roads) {
  for (const r of roads) if (r.kind === 'motorway') { const east = r.pts.at(-1)[0] > r.pts[0][0], l = beside(MIDDLE, east ? SIDE : -SIDE), out = r.pts.filter(p => p[0] < MIDDLE[0][0] || p[0] > MIDDLE.at(-1)[0]), w = out.filter(p => p[0] < -900), e = out.filter(p => p[0] > -900); r.pts = east ? [...w, ...l, ...e] : [...e, ...l.reverse(), ...w]; }
}
// West of here each side has a fifth lane, from one exit to the next.
export const FIFTH = -770;

export function middleWall(terrain, touch) {
  const out = [], floor = (x, z) => terrain.heightAt(x, z), l = MIDDLE.filter(p => p[0] >= -1556), wall = concrete({ color: 0xa9a396, every: 6, stain: .3, name: 'wall' }), steel = zinc(0x8d9396, 'lamp'), head = new THREE.MeshStandardMaterial({ color: 0x9aa0a2, roughness: .5, name: 'nocollide' });
  const posts = LAMPS.flatMap((p, i) => { const q = LAMPS[i + 1]; if (!q) return [p]; const n = Math.max(1, Math.round((q[0] - p[0]) / EVERY)); return Array.from({ length: n }, (_, k) => { const x = p[0] + (q[0] - p[0]) * k / n, j = MIDDLE.findIndex(m => m[0] > x), a = MIDDLE[j - 1], b = MIDDLE[j]; return [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])]; }); });
  for (let i = 0; i < l.length - 1; i += 22) {
    const s = l.slice(i, i + 23), [cx, cz] = s[s.length >> 1], A = new Along(floor), P = new Paint(floor), K = new Kit({ steel, head }); A.add(s, [[-.32, -.05], [-.28, .1], [-.14, .32], [-.09, 1.05], [.09, 1.05], [.14, .32], [.28, .1], [.32, -.05]], 5); const w = A.mesh(wall); w.castShadow = true; out.push([w, cx, cz, 900, true]);
    for (const o of [.95, 2.15, 3.3]) for (const d of [-1, 1]) P.line(beside(s, o * d), .6, [.36, .335, .31]); out.push([P.mesh(.4), cx, cz, 700, false]);
    for (const [x, z] of posts) { if (x < s[0][0] || x >= s.at(-1)[0]) continue; const j = Math.max(1, l.findIndex(p => p[0] > x)), a = l[j - 1], b = l[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, y = floor(x, z); K.tube(steel, x, y + .9, z, .13, .08, 11.6, touch ? 6 : 9);
      for (const d of [-1, 1]) { K.bar(steel, [x, y + 11.6, z], [x + nx * d * 1.6, y + 12.3, z + nz * d * 1.6], .07); const g = new THREE.SphereGeometry(1, 8, 5); g.scale(.17, .08, .42); g.rotateY(Math.atan2(nx, nz)); g.translate(x + nx * d * 1.95, y + 12.34, z + nz * d * 1.95); K.put(head, g); } }
    const k = K.build(); if (k) out.push([k, cx, cz, 900, false]);
  }
  return out;
}
