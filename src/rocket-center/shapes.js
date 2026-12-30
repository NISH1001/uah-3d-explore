import * as THREE from 'three';
import { lathe, flatGeo, boxGeo, merge } from './rocketshape.js';

// Building blocks for the machines that stand in the open at the Rocket Center: everything in metres in a measure of its own, x forward, y up, z to the right, and then set down as a whole.
const V = p => new THREE.Vector3(...p), UP = new THREE.Vector3(0, 1, 0);
export class Piece {
  constructor() { this.list = []; }
  add(...g) { this.list.push(...g.flat()); return this; }
  box(c, x, y, z, w, h, d, turn = 0) { return this.add(boxGeo(w, h, d, x, y + h / 2, z, c, turn)); }
  // a square bar or a round rod between two points; the rod may taper
  bar(c, a, b, w, h = w) { const A = V(a), B = V(b), g = boxGeo(w, h, A.distanceTo(B), 0, 0, 0, c); g.lookAt(B.clone().sub(A)); const m = A.add(B).multiplyScalar(.5); g.translate(m.x, m.y, m.z); return this.add(g); }
  rod(c, a, b, r0, r1 = r0, n = 8) { return this.turned([[0, r0], [V(a).distanceTo(V(b)), r1, c]], a, b, n); }
  // rings [distance from a, radius, colour] turned round the line from a to b
  turned(rings, a, b, n = 16) { const A = V(a), g = lathe(rings, n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, V(b).sub(A).normalize())); g.translate(A.x, A.y, A.z); return this.add(g); }
  tris(c, t) { return this.add(flatGeo(t, c)); }
  // a flat plate with corners in order round it
  plate(c, p) { const t = []; for (let i = 2; i < p.length; i++) t.push(p[0], p[i - 1], p[i]); return this.tris(c, t); }
  // a plate with thickness along `t`
  slab(c, p, t) { const q = p.map(v => v.map((k, i) => k + t[i])); this.plate(c, p); this.plate(c, q); const s = []; p.forEach((v, i) => { const j = (i + 1) % p.length; s.push(v, p[j], q[j], v, q[j], q[i]); }); return this.tris(c, s); }
  // a skin over ribs: each rib a list of as many points; colour(i, k) for the field between rib i and i+1, or null to leave it open
  skin(ribs, colour, closed = true) { const by = new Map(), n = ribs[0].length; for (let i = 1; i < ribs.length; i++) for (let k = 0; k < (closed ? n : n - 1); k++) { const c = colour(i - 1, k); if (c === null) continue; const m = (k + 1) % n; if (!by.has(c)) by.set(c, []); by.get(c).push(ribs[i - 1][k], ribs[i][k], ribs[i][m], ribs[i - 1][k], ribs[i][m], ribs[i - 1][m]); } for (const [c, t] of by) this.tris(c, t); return this; }
  // a wheel lying across
  wheel(x, y, z, r, w, c = 0x1c1d1c, hub = 0x4d5338) { return this.turned([[0, 0], [.001, r, c], [w, r, c], [w + .001, r * .55, c], [w + .002, 0, hub]], [x, y, z - w / 2], [x, y, z + w / 2], 14); }
  // turned about y by `yaw`, nose up by `pitch`, leaning by `roll`
  geo(x, y, z, yaw = 0, pitch = 0, roll = 0) { const g = merge(this.list); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(roll, yaw, pitch, 'YZX')).setPosition(x, y, z)); return g; }
}
// a rib like a rounded box: half width w, from y0 to y1
export const rib = (x, w, y0, y1, n = 16, p = 3, z = 0) => Array.from({ length: n }, (_, k) => { const a = k / n * 6.28319, c = Math.cos(a), s = Math.sin(a), f = v => Math.sign(v) * Math.abs(v) ** (2 / p); return [x, (y0 + y1) / 2 + f(s) * (y1 - y0) / 2, z + f(c) * w]; });
