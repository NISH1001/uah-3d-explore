// John Wright Drive at Holmes Avenue: traffic lights on four arms, ladder crosswalks on all sides with push buttons and a countdown, and the stop lines.
// Every line, pole and arm is where the 2024 lidar shows it. The signal itself is one of those in turns.js.
import * as THREE from 'three';

const CROSS = [[[543.1, -506.4], [542.1, -481.7], 1.3, 16], [[564.1, -504.7], [566.4, -479.4], 1.2, 16], [[547, -506.9], [560.9, -506.6], 1, 9], [[547.2, -478.6], [565.5, -477.7], 1.05, 11]];      // the middle of each crossing from end to end, half its width, bars
const STOPS = [[[539.9, -496.6], [539.2, -484]], [[567.7, -503.4], [567.3, -491]], [[547.4, -509.4], [555.2, -509.4]], [[553.6, -475.3], [565, -474.7]]];
const WAYS = [666616583, 666616584, 666616581, 1494782672];
// the arms: where the pole stands, which way the lamps look, how far out each head hangs (see Traffic.signals)
export const MASTS = [[542.3, -508.9, -1, [4.6, 8.2, 11.6], 'main', -Math.PI / 2], [572.4, -477, -1, [5, 8.6, 12.2], 'main', Math.PI / 2], [542.4, -476.7, -1, [6, 9.6], 'side', 0], [567, -507.4, 1, [-5.4, -9, -12.2], 'side', 0]];
// The walk signals and the buttons hang on the poles of the traffic lights, two on each: one for the way across Holmes Avenue, one for the way across John Wright Drive.
export const POSTS = { name: 'wright', reach: 4.6, posts: [], masts: MASTS.map(([x, z]) => { const s = z < -492 ? 1 : -1, e = x < 554 ? 1 : -1; return [x, z, [[[0, s], [e, 0]], [[e, 0], [0, -s]]]]; }), zones: [[540, -508.5, 545, -480], [562, -508, 568.5, -478], [540, -508.5, 568, -504.8], [543, -480.6, 569.5, -475.6]] };

// Near the lights John Wright Drive is 18.5 metres wide, with a lane more on the right.
const MOUTH = [[547.1, -396], [560.6, -396], [561.6, -407], [563.2, -417], [565, -425], [565.5, -450], [565.7, -479], [547.1, -480]];
// The mapped paths over the streets count as crossings with a signal.
// Holmes Avenue is mapped as two streets with a gap between them. In truth that is asphalt with a narrow concrete strip in the middle, which ends before the crossings.
const NORTH = [302.2, 319.3, 352.4, 381.3, 411.9, 421.9, 441.7, 473.1, 507.5, 542.8, 563.7, 602.5, 661, 694.8, 729.4, 762.9, 773.2], NZ = [-482.4, -489.1, -499.4, -505.6, -509, -509.1, -509.3, -507.1, -503.7, -500.6, -498.8, -495.4, -490.6, -489.9, -489.6, -487.4, -483.8], SOUTH = [312.6, 341.2, 364, 389.6, 404.5, 411.9, 447.4, 471.9, 498.8, 520.8, 542.1, 565.6, 621.4, 669.6, 730.6, 765.6, 773.2], SZ = [-472.8, -482.8, -488.7, -493.1, -494.6, -495.4, -496.1, -494.1, -491.6, -489.5, -487.5, -485.2, -479.7, -477.1, -476.5, -479.7, -483.8];
const along = (X, Z, x) => { let i = 1; while (i < X.length - 1 && X[i] < x) i++; return Z[i - 1] + (Z[i] - Z[i - 1]) * (x - X[i - 1]) / (X[i] - X[i - 1]); }, middle = x => (along(NORTH, NZ, x) + along(SOUTH, SZ, x)) / 2;
const STRIPS = [[326, 538.4], [570, 752]], CORNERS = [[[565.5, -479.1], [574, -478.2], [574, -474.6], [570, -473.5], [565.5, -473.5]], [[537, -481.8], [546.8, -480.9], [546.8, -474.5], [541, -474.5], [537, -478.5]], [[561.4, -505.2], [571, -504.3], [571, -508.6], [566, -510], [561.4, -509]], [[536, -507.4], [546.6, -506.5], [546.6, -510], [543, -511], [536, -510.5]]], ARM = [[546.8, -504], [561.2, -504], [560.4, -512], [559.6, -535], [552.2, -535], [547.6, -512]];
const strips = () => STRIPS.map(([a, b]) => { const L = [], n = Math.ceil((b - a) / 8); for (let i = 0; i <= n; i++) L.push(a + (b - a) * i / n); return [...L.map(x => [x, middle(x) - .55]), ...L.reverse().map(x => [x, middle(x) + .55])]; });
// The same avenue for the ground further east (src/ufcmap.js): what is cleared there first, its walks, the black top and the strip.
export const EASTERN = (() => { const L = []; for (let x = 560; x <= 766; x += 6) L.push(x); const band = (n, s, to = 766) => { const M = L.filter(x => x <= to); return [...M.map(x => [x, along(NORTH, NZ, x) - n]), ...M.reverse().map(x => [x, along(SOUTH, SZ, x) + s])]; }; return { clear: [band(11, 11)], walks: [band(8, 8, 706)], road: [band(6, 6), [[764, -492], [774, -489.6], [800, -489.4], [812, -489.2], [812, -476.6], [774, -476.8], [764, -473.6]]], strips: strips() }; })();
export function newJunction(world) {
  world.tarmac = [...(world.tarmac || []), { pts: [...SOUTH.map((x, i) => [x, SZ[i]]), ...NORTH.map((x, i) => [x, NZ[i]]).reverse()] }, { pts: ARM }];
  world.paved = [...(world.paved || []), ...[...strips(), ...CORNERS].map(pts => ({ pts }))];
  world.tarmac = [...(world.tarmac || []), { pts: MOUTH }]; for (const t of world.trees) if (t[1] > -481 && t[1] < -396 && t[0] > 546 && t[0] < 567.2) t[0] = t[0] < 554 ? 543.4 : 570.4;
  for (const id of WAYS) { const r = world.roads.find(q => q.id === id); if (!r) continue; r.signal = 'wright'; world.crossings = [...(world.crossings || []), { a: r.pts[0], b: r.pts.at(-1), sig: 'wright' }]; }
}

export function buildJunction(terrain, scene) {
  const pos = [], ix = [], strip = (a, b, w) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / L, v = (b[1] - a[1]) / L, m = Math.ceil(L / .8); for (let i = 0; i <= m; i++) { const x = a[0] + (b[0] - a[0]) * i / m, z = a[1] + (b[1] - a[1]) * i / m, n = pos.length / 3; for (const s of [1, -1]) { const X = x + v * w * s, Z = z - u * w * s; pos.push(X, terrain.heightAt(X, Z) + .017, Z); } if (i) ix.push(n - 2, n - 1, n, n, n - 1, n + 1); } };
  for (const [a, b, h, n] of CROSS) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / L, v = (b[1] - a[1]) / L; for (const s of [1, -1]) strip([a[0] + v * h * s, a[1] - u * h * s], [b[0] + v * h * s, b[1] - u * h * s], .1); for (let i = 0; i < n; i++) { const t = L * (i + .5) / n, x = a[0] + u * t, z = a[1] + v * t; strip([x + v * h, z - u * h], [x - v * h, z + u * h], .2); } }
  for (const [a, b] of STOPS) strip(a, b, .2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xe4e4de, roughness: .8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; scene.add(m); return m;
}
