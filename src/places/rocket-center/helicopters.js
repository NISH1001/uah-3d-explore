import * as THREE from 'three';
import { later } from '../../render/letgo.js';
import { Piece, rib } from './shapes.js';

// The two helicopters of the park, from photographs, lengths and heights checked with the 2024 lidar. No markings.
// The big one stands there as a CH-47D, dark green that looks black; the small one is olive, faded, with a pale belly.
// First the plain ones, seen from afar and bumped into; the same two from close by are in helinear.js.
const DARK = 0x2d302b, GLASS = 0x0e1316, BLADE = 0x17181a, disc = (P, c, x, y, z, r, s) => P.turned([[0, 0], [.001, r, c], [.02, r, c], [.021, 0, c]], [x, y, z], [x, y, z + s], 12);
const blade = (P, hub, a, len, w, drop, r0 = .5) => { const C = Math.cos(a), S = Math.sin(a), at = (r, o, y) => [hub[0] + C * r - S * o, hub[1] + y, hub[2] + S * r + C * o], n = 4; for (let i = 0; i < n; i++) { const r = r0 + (len - r0) * i / n, q = r0 + (len - r0) * (i + 1) / n, f = s => -drop * (s / len) ** 2; P.slab(BLADE, [at(r, -w / 2, f(r)), at(q, -w / 2, f(q)), at(q, w / 2, f(q)), at(r, w / 2, f(r))], [0, .06, 0]); } P.bar(0x2c2d2b, [hub[0], hub[1], hub[2]], at(r0 + .2, 0, .02), .16); };

// The one with two rotors: nose to the east, the ramp at its western end let down, so that one can look, and walk, into the cabin.
export function chinook() {
  const P = new Piece(), F = new Piece(), W = 1.42, U = (x, w, yb, top, n = 13) => Array.from({ length: n }, (_, k) => { const a = k / (n - 1) * Math.PI, c = Math.cos(a), s = Math.sin(a), m = Math.max(yb, 1.7), f = v => Math.sign(v) * Math.abs(v) ** .5; return k === 0 || k === n - 1 ? [x, yb, w * Math.sign(c)] : [x, m + (top - m) * f(s), w * f(c)]; });
  P.skin([[5, W, .55, 3.45], [5.7, 1.4, .58, 3.4], [6.4, 1.25, .66, 2.95], [7, .95, .8, 2.35], [7.4, .55, 1, 1.85], [7.55, .12, 1.3, 1.5]].map(q => rib(...q, 16, 3.4)), () => DARK); P.skin([rib(-4.4, W, .55, 3.45, 16, 4), rib(5, W, .55, 3.45, 16, 3.4)], () => DARK);
  P.skin([[-4.4, .95], [-5.6, 1.25], [-6.8, 2], [-7.9, 2.75]].map(([x, yb]) => U(x, W, yb, 3.45)), () => DARK, false);
  // inside: floor, ribbed lining, red seats along both walls
  P.slab(0x4a4b45, [[-4.4, .95, -1.28], [5, .95, -1.28], [5, .95, 1.28], [-4.4, .95, 1.28]], [0, -.1, 0]); P.slab(0x4d4e48, [[-4.4, .95, -1.2], [-4.4, .95, 1.2], [-8.1, .06, 1.2], [-8.1, .06, -1.2]], [0, -.09, 0]); P.box(0x1a1c18, 4.98, .95, 0, .06, 2.4, 2.6);
  const ribs = Array.from({ length: 15 }, (_, i) => U(-4.4 + i * .67, 1.3, .95, 3.3)); F.skin(ribs, i => i % 2 ? 0x5c5a38 : 0x47472f, false); for (const x of ribs.map(r => r[0][0])) F.skin([U(x - .04, 1.27, .95, 3.27), U(x + .04, 1.27, .95, 3.27)], () => 0x74704a, false);
  for (const e of [-1, 1]) { P.box(0x7d1f22, .2, 1.32, e * 1.04, 8.6, .06, .42); F.box(0x8e2427, .2, 1.4, e * 1.22, 8.6, .85, .04); for (let i = 0; i < 8; i++) F.bar(0x9b9c96, [-3.8 + i * 1.15, .95, e * .84], [-3.8 + i * 1.15, 1.34, e * .84], .03);
    P.skin([[-4.6, .2, .7, 1.2], [-3.6, .46, .5, 1.62], [2.8, .46, .5, 1.62], [3.8, .16, .7, 1.2]].map(([x, w, a, b]) => rib(x, w, a, b, 10, 3, e * 1.5)), () => DARK);
    for (let i = 0; i < 6; i++) disc(F, GLASS, -3.2 + i * 1.35, 2.42, e * 1.42, .23, e); for (const [x, z, r] of [[3, 1.5, .33], [2.98, 1.72, .33], [-4, 1.62, .33]]) P.wheel(x, r - .02, e * z, r, .2); P.bar(0x3a3c36, [3, .3, e * 1.55], [3, .8, e * 1.5], .12); P.bar(0x3a3c36, [-4, .3, e * 1.55], [-4, .8, e * 1.5], .12);
    P.turned([[0, .22], [.25, .46, 0x2c2e27], [1.9, .46, 0x2c2e27], [2.5, .34, 0x3b3832], [2.51, .26, 0x0c0c0c], [2.3, 0, 0x0c0c0c]], [-4.6, 4.05, e * 1.42], [-8, 4.05, e * 1.42], 14); P.box(DARK, -5.7, 3.7, e * .95, 1.1, .5, .7);
    F.slab(GLASS, [[6.08, 2.45, e * 1.38], [6.6, 2.4, e * 1.16], [6.42, 2.86, e * 1.1], [6.02, 3.05, e * 1.27]], [0, .01, e * .02]); F.slab(GLASS, [[6.55, 2.92, e * .06], [6.55, 2.86, e * .98], [7.08, 2.34, e * .74], [7.1, 2.4, e * .06]], [.04, .04, 0]); }
  // the two towers that carry the rotors
  const ring = (y, x0, x1, w) => [[x1, y, 0], [x1 - .35, y, w * .8], [(x0 + x1) / 2, y, w], [x0 + .4, y, w * .7], [x0, y, 0], [x0 + .4, y, -w * .7], [(x0 + x1) / 2, y, -w], [x1 - .35, y, -w * .8]]; for (const l of [[ring(3, 2.8, 6.12, 1.1), ring(3.8, 3.8, 6.14, .8), ring(4.7, 4.55, 6.28, .6)], [ring(3.2, -8, -2.6, 1.05), ring(4.2, -8, -3.9, .55), ring(5.5, -7.7, -4.7, .42)]]) { P.skin(l, () => DARK); P.plate(DARK, l.at(-1)); }
  for (const [x, y, as] of [[5.5, 5.05, [-139, 87, -27]], [-5.8, 5.95, [-79, 163, 38]]]) { P.rod(0x2c2d2b, [x, y - .5, 0], [x, y + .12, 0], .2, .16); P.rod(0x2c2d2b, [x, y - .1, 0], [x, y + .16, 0], .42, .36, 12); for (const a of as) blade(P, [x, y, 0], a / 57.29578, 9.1, .7, .95); }
  return [P, F];
}

// The smaller one on its post, tail up, as if it were just coming in over the bank.
export function huey() {
  const P = new Piece(), F = new Piece(), C = 0x4a5038, ribs = [[3.95, .2, -.6, -.3], [3.7, .66, -.8, -.1], [3.2, 1.03, -.95, .06], [2.85, 1.14, -.98, .17], [2.1, 1.25, -1, 1.04], [1.7, 1.28, -1, 1.18], [-1.4, 1.28, -1, 1.18], [-2.4, .95, -.75, 1.16], [-3.3, .48, -.18, .98], [-8.3, .18, .38, .78]].map(q => rib(...q, 14, 3)); P.skin(ribs, () => C);
  P.skin([[1.1, .15, 1.1, 1.3], [.7, .5, 1.1, 1.62], [-1.8, .52, 1.1, 1.66], [-3, .3, .9, 1.35]].map(q => rib(...q, 10, 3)), () => C); P.turned([[0, .2], [.9, .24, 0x3a372f], [.91, 0, 0x111111]], [-2.6, 1.3, 0], [-3.8, 1.45, 0], 10); P.rod(0x2f312a, [0, 1.6, 0], [0, 2.55, 0], .09); P.box(0x2f312a, 0, 2.42, 0, .5, .16, .3);
  for (const a of [0, Math.PI]) blade(P, [0, 2.5, 0], a, 7.3, .53, .25, .3); P.bar(0x2f312a, [0, 2.3, -1.35], [0, 2.3, 1.35], .05);
  P.slab(C, [[-7.5, .5, -.06], [-8.4, .4, -.06], [-9.35, 2.65, -.06], [-8.75, 2.75, -.06]], [0, 0, .12]); for (const e of [-1, 1]) P.slab(C, [[-5.4, .55, e * .2], [-6.2, .55, e * .2], [-6.3, .55, e * 1.4], [-5.6, .55, e * 1.4]], [0, .06, 0]); for (const a of [.9, .9 + Math.PI]) P.slab(BLADE, [[-9, 2.45, .2], [-9 + Math.cos(a) * 1.3 - .1, 2.45 + Math.sin(a) * 1.3, .2], [-9 + Math.cos(a) * 1.3 + .1, 2.45 + Math.sin(a) * 1.3 - .06, .2]], [0, 0, .03]); P.rod(0x2f312a, [-9, 2.45, 0], [-9, 2.45, .26], .07);
  for (const e of [-1, 1]) { P.rod(C, [-2, -1.6, e * 1.28], [2.3, -1.6, e * 1.28], .05); P.rod(C, [2.3, -1.6, e * 1.28], [2.8, -1.35, e * 1.28], .05); for (const x of [1.1, -1.1]) P.rod(C, [x, -.95, e * .6], [x, -1.6, e * 1.28], .05); F.slab(GLASS, [[1.55, .12, e * 1.29], [2.3, .12, e * 1.21], [2.12, .88, e * 1.13], [1.55, .98, e * 1.22]], [0, 0, e * .02]); F.slab(GLASS, [[.05, .1, e * 1.3], [1.3, .1, e * 1.3], [1.3, .92, e * 1.24], [.05, .92, e * 1.24]], [0, 0, e * .02]); F.slab(GLASS, [[2.18, 1, e * .05], [2.16, .94, e * .98], [2.8, .22, e * 1], [2.88, .22, e * .05]], [.05, .05, 0]); F.bar(0x2f3424, [-.05, -.85, e * 1.3], [-.05, 1, e * 1.27], .03); F.bar(0x2f3424, [1.42, -.85, e * 1.3], [1.42, 1, e * 1.27], .03); }
  return [P, F];
}

// the dark letters on the boom of the small one
export function heliMarks(hu, touch) {
  const { PI } = Math, word = (w, h, W, H, col, t, font, at, m, yaw = 0) => { const map = later(W, H, (c, W, H) => { c.fillStyle = col; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, W / 2, H / 2, W * .97); }); const g = new THREE.PlaneGeometry(w, h); g.rotateY(yaw); g.translate(...at); g.applyMatrix4(m); const q = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, roughness: .7, depthWrite: false, name: 'nocollide' })); q.receiveShadow = true; return q; };
  const M = at => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, at[3] || 0, at[4] || 0, 'YZX')).setPosition(at[0], at[1], at[2]), k = touch ? 1 : 2, H = M(hu), l = [];
  for (const e of [1, -1]) { const b = e > 0 ? 0 : PI; l.push(word(1.9, .3, 128 * k, 20 * k, '#20251d', 'UNITED STATES ARMY', `bold ${17 * k}px Arial, sans-serif`, [-4.9, .54, e * .425], H, b - e * .063)); }
  return l;
}
