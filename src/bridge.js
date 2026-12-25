import * as THREE from 'three';

// Holmes Avenue over John Wright Drive. Outline and deck heights are fitted to the bridge points of the 2024 lidar.
// s runs along the road, t across it, q follows the skew of the abutments.
export const Q = [1.2, 36.1], T = [-6.6, 11.8];
export class Deck {
  constructor(b) { Object.assign(this, b); }
  st(x, z) { const a = x - this.p0[0], c = z - this.p0[1]; return [a * this.u[0] + c * this.u[1], a * this.n[0] + c * this.n[1]]; }
  xz(q, t) { const s = q - this.skew * t; return [this.p0[0] + this.u[0] * s + this.n[0] * t, this.p0[1] + this.u[1] * s + this.n[1] * t]; }
  y(s, t) { const c = this.co; return c[0] + c[1] * s + c[2] * t + c[3] * s * s; }
  heightAt(x, z) { const [s, t] = this.st(x, z), q = s + this.skew * t; return t > T[0] && t < T[1] && q > Q[0] - 3.6 && q < Q[1] + 3.6 ? this.y(s, t) : undefined; }
}
export function buildBridge(deck, terrain) {
  const g = new THREE.Group(), M = (c, r = .9, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), road = M(0x7d7b75), conc = M(0xb3aea2), beam = M(0x9a958a), steel = M(0x8d9396, .45, .7), white = M(0xe6e6e0, .7), yellow = M(0xd9a520, .7); white.name = yellow.name = steel.name = 'nocollide';
  const low = (q, t) => { const [x, z] = deck.xz(q, t); return terrain.heightAt(x, z); };
  // a bar with a rectangular section, y measured from the deck surface (or from the ground when `floor` is set)
  const bar = (q0, q1, t0, t1, y0, y1, m, floor) => {
    const n = Math.max(1, Math.ceil((q1 - q0) / 4)), P = [], I = []; for (let i = 0; i <= n; i++) { const q = q0 + (q1 - q0) * i / n; for (const [t, y] of [[t0, y0], [t1, y0], [t1, y1], [t0, y1]]) { const [x, z] = deck.xz(q, t), s = q - deck.skew * t; P.push([x, y === y0 && floor ? low(q, t) - .6 : deck.y(s, t) + y, z]); } }
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; I.push([a, b, b + 4, a + 4]); } I.push([3, 2, 1, 0], [n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 3]);
    const pos = []; for (const [a, b, c, d] of I) for (const k of [a, b, c, a, c, d]) pos.push(...P[k]); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const mid = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length, s[2] + p[2] / P.length], [0, 0, 0]), nn = geo.attributes.normal, f = [0, 1, 2].reduce((s, k) => s + nn.array[12 * 18 * 0 + k] * (pos[k] - mid[k]), 0); if (f < 0) { for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) [pos[i + 3 + k], pos[i + 6 + k]] = [pos[i + 6 + k], pos[i + 3 + k]]; geo.attributes.position.array.set(pos); geo.computeVertexNormals(); }
    const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o;
  };
  const [a, b] = Q, e = 2.6; bar(a - e, b + e, T[0], T[1], -.28, 0, road);
  for (const t of [T[0], T[1] - 1.5]) bar(a - e, b + e, t, t + (t < 0 ? .95 : 1.5), 0, .22, conc);   // raised kerbs, the wider one is a sidewalk
  for (const t of [T[0], T[1] - .28]) { bar(a - e, b + e, t, t + .28, .2, .78, conc); bar(a - e, b + e, t + .09, t + .19, 1.08, 1.18, steel); for (let q = a - e + .1; q < b + e; q += 2.42) bar(q, q + .14, t + .08, t + .2, .76, 1.1, steel); }
  for (let i = 0; i < 7; i++) { const t = T[0] + .75 + i * 2.7; bar(a - .3, b + .3, t, t + .62, -1.08, -.26, beam); } for (const t of [T[0], T[1] - .2]) bar(a - .2, b + .2, t, t + .2, -.55, -.2, conc);
  for (const q of [a - .3, b - 1.0]) bar(q, q + 1.3, T[0], T[1], -6, -1.0, conc, true); for (const t of [T[0] - .3, T[1]]) { bar(a - 4, a + 1, t, t + .3, -6, .02, conc, true); bar(b - 1, b + 4, t, t + .3, -6, .02, conc, true); }
  for (const q of [7.0, 28.6]) { bar(q, q + .9, T[0] + .5, T[1] - .5, -1.75, -1.06, conc); for (const t of [-4.6, .2, 5, 9.8]) bar(q + .08, q + .82, t - .37, t + .37, -6, -1.7, conc, true); }
  const L = b - a + 2 * e; for (const t of [2.22, 2.46]) bar(a - e, b + e, t, t + .1, 0, .012, yellow); for (const t of [-1.6, 6.3]) for (let q = 0; q < L - 3; q += 9) bar(a - e + q, a - e + q + 3, t, t + .12, 0, .012, white); for (const t of [-5.4, 10.0]) bar(a - e, b + e, t, t + .1, 0, .012, white);
  g.traverse(o => { if (o.isMesh && (o.material === white || o.material === yellow)) o.castShadow = false; });
  const rail = new THREE.Group(); for (const t of [T[0] + .14, T[1] - .14]) { const wall = bar(a - e, b + e, t - .05, t + .05, .7, 1.2, new THREE.MeshBasicMaterial({ visible: false })); wall.castShadow = false; rail.add(wall); } g.add(rail); return g;
}
