// A golf swing for any figure with the joints of calm.js. The figure looks at the ball: -z is towards it, -x towards the target, so it is a right-handed player. Arms and club turn in two planes through the ball:
// the arms round a point between the shoulders, the club round the hands, and the wrists fold and open between them, which is where the speed comes from. After pictures of real swings, position by position:
// the club level behind the head at the top with the back to the target, hips first on the way down, the wrists still folded half way, the shaft leaning forward at the ball, and the end on the left foot, belly to the target.
import * as THREE from 'three';
import { figure } from '../people/calm.js';

const { sin, cos, hypot, max, min, PI } = Math, D = PI / 180, HUB = [0, 1.115, -.155], HANDS = [0, .745, -.40], GRIP = .11;
// time: 0 at the ball, 1 top, 2 impact, 3 the end. arm, club, hips, chest, head in degrees, + away from the target; hip x, y, z; how far chest and hips lean; right heel; how long the arms are held
const KEYS = [
  [0, 0, 0, 0, 0, 0, 0, .845, .10, .60, .32, 0, 1],
  [.3, 27, 42, 8, 26, 2, .01, .845, .10, .60, .32, 0, 1],
  [.62, 72, 128, 28, 64, 5, .022, .848, .095, .58, .30, 0, .97],
  [1, 116, 222, 42, 92, 8, .028, .852, .09, .54, .28, 0, .90],
  [1.4, 78, 192, 14, 66, 7, -.012, .838, .09, .56, .30, .04, .94],
  [1.72, 34, 118, -14, 30, 5, -.042, .835, .088, .59, .29, .12, .99],
  [2, -3, -1, -38, -14, 3, -.066, .85, .08, .58, .25, .28, 1],
  [2.2, -42, -52, -56, -42, -2, -.085, .862, .06, .52, .2, .5, 1],
  [2.45, -88, -132, -74, -76, -26, -.105, .876, .035, .38, .11, .8, .97],
  [2.72, -120, -212, -86, -100, -62, -.118, .884, .02, .22, .05, .97, .86],
  [3, -132, -252, -92, -110, -78, -.122, .887, .012, .12, .03, 1, .78]], N = KEYS[0].length, C = KEYS.length;
// slopes, so that everything runs smoothly through the positions and rests at the top and at the end
const S = KEYS.map((k, i) => k.map((v, c) => { if (!i || i === C - 1 || i === 3 || !c) return 0; const a = KEYS[i - 1], b = KEYS[i + 1]; return (b[c] - a[c]) / (b[0] - a[0]); }));
const at = (t, out) => { t = max(0, min(3, t)); let i = 1; while (i < C - 1 && KEYS[i][0] < t) i++; const a = KEYS[i - 1], b = KEYS[i], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u; for (let c = 1; c < N; c++) out[c] = (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * h * S[i - 1][c] + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * h * S[i][c]; return out; };

const A = new Float64Array(N), B = new Float64Array(N), T = new Float64Array(N), M = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), V = new THREE.Vector3(), W = new THREE.Vector3();
// Where the ball lies before the feet of a player of size k, for a club of this length.
export const reach = (long, k = 1) => { const L = long - GRIP, y = HANDS[1] * k - .03; return -HANDS[2] * k + Math.sqrt(max(.01, L * L - y * y)); };
const set = (a, x, y, z) => { a[0] = x; a[1] = y; a[2] = z; };
// up and look of a part that leans forward by l and is then turned by t about itself
const way = (w, l, t) => { set(w[0], 0, cos(l), -sin(l)); set(w[1], sin(t), -sin(l) * cos(t), -cos(l) * cos(t)); };

export class Swing {
  constructor() { const v = () => [0, 0, 0]; this.pose = { hip: v(), pel: [v(), v()], chest: [v(), v()], head: [v(), v()], feet: [0, 1].map(() => ({ p: v(), toe: v(), up: [0, 1, 0] })), knee: [v(), v()], arms: [0, 1].map(() => ({ p: v(), f: v(), n: v(), pole: v() })) }; this.k = 1; this.known = false; this.G = new THREE.Vector3(); this.dir = new THREE.Vector3(); this.ball = .8; this.long = .94; }
  // q: where in the swing; top: how far back it went (0..1), power: how full the end is; waggle: small movements while waiting; w: how much of the pose
  set(R, club, long, q, { top = 1, power = 1, t = 0, wag = 0, look = 0, w = 1 } = {}) {
    const k = this.k; if (q <= 1) at(min(1, q), A); else if (q <= 2) { at(q, A); at(top, B); at(1, T); const e = (2 - q) ** 2; for (let c = 1; c < N; c++) A[c] += (B[c] - T[c]) * e; } else { at(q, A); at(2, B); const m = .55 + .45 * min(1, power); for (let c = 1; c < N; c++) A[c] = B[c] + (A[c] - B[c]) * m; }
    const P = this.pose, breathe = sin(t * 1.5) * .004, wg = wag * sin(t * 2.6) * max(0, sin(t * .7)), arm = (A[1] + wg * 2) * D, cl = (A[2] + wg * 9) * D, L = long - GRIP; this.long = long; const zb = this.ball = reach(long, k);
    set(P.hip, A[6] * k, A[7] * k, A[8] * k); way(P.pel, A[10], A[3] * D); way(P.chest, A[9] + breathe, A[4] * D); { const e = max(0, min(1, -A[5] / 78)); way(P.head, .74 * (1 - e) + .02 * e, (A[5] * (1 - look) - 74 * look) * D); if (look) { P.head[0][1] = .97; P.head[0][2] = -.25; P.head[1][1] = -.05; } }
    const wide = long > 1 ? .21 : .16, h = A[11]; set(P.feet[0].p, -wide * k, .075 * k, .02); set(P.feet[0].toe, -.28, 0, -1); set(P.feet[1].p, (wide - .05 * h) * k, (.075 + .10 * h) * k, .02 - .05 * h); set(P.feet[1].toe, .12 - .75 * h, -1.25 * h, -1 + .35 * h); set(P.feet[1].up, -.5 * h, 1 - .45 * h, -.9 * h); set(P.knee[0], -.12 + .2 * max(0, A[3] / 42), 0, -1); set(P.knee[1], .12 - .85 * h, 0, -1);
    // the planes: d from the hub down to the hands, s from the hands down to the ball
    const dy = (HANDS[1] - HUB[1]) * k, dz = (HANDS[2] - HUB[2]) * k, r = hypot(dy, dz), sy = .03 - HANDS[1] * k, sz = -zb - HANDS[2] * k, sl = hypot(sy, sz), straight = (.60 - A[9]), hx = HUB[0] + A[6] * k - sin(A[4] * D) * .02, hy = HUB[1] * k + (A[7] - .845) * k + straight * .13 * k, hz = HUB[2] * k + straight * .30 * k + (A[8] - .1) * k, R0 = r * A[12], ca = cos(arm) * R0 / r;
    const G = this.G.set(hx + sin(arm) * R0, hy + ca * dy, hz + ca * dz), d = this.dir.set(sin(cl), cos(cl) * sy / sl, cos(cl) * sz / sl), tan = X.set(cos(cl), -sin(cl) * sy / sl, -sin(cl) * sz / sl); V.set(sin(arm), cos(arm) * dy / r, cos(arm) * dz / r).multiplyScalar(.75).addScaledVector(d, .5).normalize();
    for (let i = 0; i < 2; i++) { const a = P.arms[i], s = i ? 1 : -1, off = (i ? .05 : -.025) * k; set(a.p, G.x + d.x * off - V.x * .07 * k + s * tan.x * .018, G.y + d.y * off - V.y * .07 * k + s * tan.y * .018, G.z + d.z * off - V.z * .07 * k + s * tan.z * .018); set(a.f, V.x, V.y, V.z); set(a.n, -s * tan.x, -s * tan.y, -s * tan.z); set(a.pole, s * .55, -1, .25); }
    figure(R, { a: P, b: P, k: 1, w, z: 0, y: 0, t, sway: 0 }); if (!this.known) { this.known = true; this.k = R.calm.k * R.calm.up / .894; }
    if (!club) return; const g = club.parent; g.updateWorldMatrix(true, false); M.copy(g.matrixWorld).invert(); W.set(0, 0, 0); for (const n of ['handL', 'handR']) { const o = R.bones[n].o; o.updateWorldMatrix(true, false); W.add(Y.setFromMatrixPosition(o.matrixWorld).applyMatrix4(M)); } W.multiplyScalar(.5).addScaledVector(V, .07 * k).addScaledVector(d, -.0125 * k);      // where the hands really are
    Y.copy(G).addScaledVector(d, L).sub(W).normalize().negate(); Z.crossVectors(tan, Y).normalize(); X.crossVectors(Y, Z); club.matrixAutoUpdate = true; club.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); club.position.copy(W).addScaledVector(Y, GRIP);
  }
}
