// John Wright Drive at Holmes Avenue: traffic lights on four arms, ladder crosswalks on all sides with push buttons and a countdown, and the stop lines.
// Every line, pole and arm is where the 2024 lidar shows it. The signal itself is one of those in turns.js.
import * as THREE from 'three';

const CROSS = [[[543.1, -505.4], [542.2, -483.3], 1.3, 14], [[564.1, -504], [566.1, -483], 1.2, 13], [[545.6, -506.6], [562.6, -506.2], 1, 10], [[547, -478.5], [565.6, -477.6], 1.05, 11]];      // the middle of each crossing from end to end, half its width, bars
const STOPS = [[[539.9, -496.6], [539.2, -484]], [[567.7, -503.4], [567.3, -491]], [[547.4, -509.4], [555.2, -509.4]], [[553.6, -475.3], [565, -474.7]]];
const WAYS = [666616583, 666616584, 666616581, 1494782672];
// the arms: where the pole stands, which way the lamps look, how far out each head hangs (see Traffic.signals)
export const MASTS = [[542.3, -508.9, -1, [4.6, 8.2, 11.6], 'main', -Math.PI / 2], [572.4, -477, -1, [5, 8.6, 12.2], 'main', Math.PI / 2], [542.4, -476.7, -1, [6, 9.6], 'side', 0], [567, -507.4, 1, [-5.4, -9, -12.2], 'side', 0]];
export const POSTS = { name: 'wright', reach: 3, posts: [[541.2, -482, Math.PI], [540.6, -506.9, 0], [568, -481.6, Math.PI], [566, -505.6, 0]], zones: [[540, -508.5, 545, -480], [562, -508, 568.5, -480], [540, -508.5, 568, -504.8], [543, -480.6, 569.5, -475.6]] };

// Near the lights John Wright Drive is 18.5 metres wide, with a lane more on the right.
const MOUTH = [[547.1, -396], [560.6, -396], [561.6, -407], [563.2, -417], [565, -425], [565.5, -450], [565.7, -479], [547.1, -480]];
// The mapped paths over the streets count as crossings with a signal.
export function newJunction(world) {
  world.tarmac = [...(world.tarmac || []), { pts: MOUTH }]; for (const t of world.trees) if (t[1] > -481 && t[1] < -396 && t[0] > 546 && t[0] < 567.2) t[0] = t[0] < 554 ? 543.4 : 570.4;
  for (const id of WAYS) { const r = world.roads.find(q => q.id === id); if (!r) continue; r.signal = 'wright'; world.crossings = [...(world.crossings || []), { a: r.pts[0], b: r.pts.at(-1), sig: 'wright' }]; }
}

export function buildJunction(terrain, scene) {
  const pos = [], ix = [], strip = (a, b, w) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / L, v = (b[1] - a[1]) / L, m = Math.ceil(L / .8); for (let i = 0; i <= m; i++) { const x = a[0] + (b[0] - a[0]) * i / m, z = a[1] + (b[1] - a[1]) * i / m, n = pos.length / 3; for (const s of [1, -1]) { const X = x + v * w * s, Z = z - u * w * s; pos.push(X, terrain.heightAt(X, Z) + .017, Z); } if (i) ix.push(n - 2, n - 1, n, n, n - 1, n + 1); } };
  for (const [a, b, h, n] of CROSS) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / L, v = (b[1] - a[1]) / L; for (const s of [1, -1]) strip([a[0] + v * h * s, a[1] - u * h * s], [b[0] + v * h * s, b[1] - u * h * s], .1); for (let i = 0; i < n; i++) { const t = L * (i + .5) / n, x = a[0] + u * t, z = a[1] + v * t; strip([x + v * h, z - u * h], [x - v * h, z + u * h], .2); } }
  for (const [a, b] of STOPS) strip(a, b, .2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xe4e4de, roughness: .8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; scene.add(m); return m;
}
