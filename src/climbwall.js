// The climbing walls of High Point as something one can climb: their faceted faces, the kinds of hold, how a body hangs on four holds, how far it reaches, and what all of this costs the forearms. Nothing here draws or
// knows the browser, so tools/check_climb.mjs can climb every route by itself and prove that it goes. Metres; x, y, z are the axes of the room (roomkit.js), s runs along the foot of a wall, to the right as one faces it, y up.
// Lengths of arms and legs are those of the player's figure. Guessed: how much each kind of grip costs; the order (jug, pinch, sloper, pocket, crimp) is what climbers say, and slopers get worse the more a wall leans.
const { hypot, max, min, abs, sqrt, sin, cos, atan2, exp, PI } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------------- the faces: rows of points along the floor, heights, and how far the wall comes forward at each. The hall is on the left hand as one goes along the points.
export class Wall {
  constructor(pts, tall, out) {
    const n = this.n = pts.map((p, k) => { const a = pts[max(0, k - 1)], b = pts[min(pts.length - 1, k + 1)], x = b[0] - a[0], z = b[1] - a[1], l = hypot(x, z); return [-z / l, x / l]; }); this.pts = pts; this.tall = tall; this.V = pts.map((p, k) => tall.map((y, j) => { const d = out(k, j); return [p[0] + n[k][0] * d, y, p[1] + n[k][1] * d]; })); this.L = [0]; for (let k = 1; k < pts.length; k++) this.L.push(this.L[k - 1] + hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); this.long = this.L.at(-1); this.high = tall.at(-1); this.K = pts.length - 1; this.a = [0, 0, 0]; this.b = [0, 0, 0];
  }
  // The point at s, y: o.p the place, o.N the way its facet looks, o.n the way the wall as a whole looks there (level).
  at(s, y, o) {
    const { L, V, tall, n } = this; let k = 0, j = 0; s = clamp(s, 0, this.long); while (k < this.K - 1 && L[k + 1] < s) k++; while (j < tall.length - 2 && tall[j + 1] < y) j++; const t = (s - L[k]) / (L[k + 1] - L[k]), v = clamp((y - tall[j]) / (tall[j + 1] - tall[j]), 0, 1), A = V[k][j], B = V[k + 1][j], C = V[k + 1][j + 1], D = V[k][j + 1]; let a, b, c, u0, u1, u2;
    if ((k + j) % 2) { if (t >= v) { a = A; b = B; c = C; u0 = 1 - t; u1 = t - v; u2 = v; } else { a = A; b = C; c = D; u0 = 1 - v; u1 = t; u2 = v - t; } } else if (t + v <= 1) { a = A; b = B; c = D; u0 = 1 - t - v; u1 = t; u2 = v; } else { a = B; b = C; c = D; u0 = 1 - v; u1 = t + v - 1; u2 = 1 - t; }
    for (let i = 0; i < 3; i++) o.p[i] = a[i] * u0 + b[i] * u1 + c[i] * u2; const e0 = b[0] - a[0], e1 = b[1] - a[1], e2 = b[2] - a[2], f0 = c[0] - a[0], f1 = c[1] - a[1], f2 = c[2] - a[2], x = e1 * f2 - e2 * f1, w = e2 * f0 - e0 * f2, z = e0 * f1 - e1 * f0, l = sqrt(x * x + w * w + z * z); o.N[0] = x / l; o.N[1] = w / l; o.N[2] = z / l;
    const nx = n[k][0] * (1 - t) + n[k + 1][0] * t, nz = n[k][1] * (1 - t) + n[k + 1][1] * t, m = hypot(nx, nz); o.n[0] = nx / m; o.n[1] = 0; o.n[2] = nz / m; return o;
  }
  // Which s lies behind a place in the hall, at that height.
  find(x, y, z) {
    const { V, tall, L } = this; let j = 0; while (j < tall.length - 2 && tall[j + 1] < y) j++; const v = clamp((y - tall[j]) / (tall[j + 1] - tall[j]), 0, 1); let best = 1e9, s = 0; for (let k = 0; k < this.K; k++) { const a = V[k][j], b = V[k][j + 1], c = V[k + 1][j], d = V[k + 1][j + 1], ax = a[0] + (b[0] - a[0]) * v, az = a[2] + (b[2] - a[2]) * v, ex = c[0] + (d[0] - c[0]) * v - ax, ez = c[2] + (d[2] - c[2]) * v - az, t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1), q = (x - ax - ex * t) ** 2 + (z - az - ez * t) ** 2; if (q < best) { best = q; s = L[k] + (L[k + 1] - L[k]) * t; } } return s;
  }
}
export const SWEEP = [[.7, -18.4], [.7, -21.4], [.7, -24.6], [.8, -28], [1.3, -31.6], [3.2, -34.8], [6.4, -36.8], [10, -37.3], [13.6, -37.4], [17.2, -37.3], [20.6, -36.9], [23.8, -35.6], [26, -33.4]], CAVE = [[29.6, -26.6], [32, -26.8], [34.4, -26.6], [36.4, -25.4], [37.3, -23], [37.3, -20.4], [37.3, -17.8], [37.3, -15.2]];
const LEANS = [[0, .15, .5, .9, 1.2], [0, .1, .3, .5, .7], [.1, .5, 1.1, 1.3, 1.1], [0, .2, .4, .9, 1.4], [0, .1, .2, .5, .8], [0, .2, .3, .2, .3], [0, .1, .1, .4, .5], [0, 0, .2, .3, .2], [0, .1, .5, 1.3, .9], [0, .1, 1.5, 2, 1.3], [0, .2, .7, 1.8, 1.5], [0, .1, .4, .8, 1.3], [0, .1, .2, .3, .4]], LEAN = [[0, .1, .5, 1.0], [0, .2, 1.0, 1.7], [0, .3, 1.5, 2.3], [0, .4, 1.4, 2.4], [0, .2, 1.2, 2.2], [0, .5, 1.7, 2.6], [0, .2, .9, 1.7], [0, .1, .4, .8]];
export const WALL = { sweep: new Wall(SWEEP, [0, 2.5, 5, 7.6, 10.8], (k, j) => LEANS[k][j]), cave: new Wall(CAVE, [0, 1.1, 2.9, 4.6], (k, j) => LEAN[k][j]) }, MATS = { sweep: .13, cave: .18 }; WALL.sweep.fat = 1.14; WALL.cave.fat = 1.36;      // holds are bigger on the low walls

// ---------------- holds. w, h, d: half width, half height, how far it stands out at size 1; cost: what it asks of the fingers; lean: how much worse it gets on a leaning wall
export const KIND = { jug: { w: .088, h: .058, d: .078, cost: .40, lean: 0, say: 'jug' }, pinch: { w: .046, h: .098, d: .072, cost: .84, lean: .3, say: 'pinch' }, sloper: { w: .135, h: .10, d: .078, cost: .82, lean: 1.1, say: 'sloper' }, pocket: { w: .074, h: .064, d: .05, cost: .98, lean: .15, say: 'pocket' }, crimp: { w: .072, h: .021, d: .026, cost: 1.14, lean: .25, say: 'crimp' }, chip: { w: .036, h: .026, d: .032, cost: 1.9, lean: .5, say: 'foothold' }, big: { w: .27, h: .18, d: .15, cost: .72, lean: .9, say: 'big sloper' } };
// From [s, y, kind, size, turn] to everything that is asked of a hold: its place, its facet, where a hand and a foot go.
export function hold(wall, [s, y, kind, size = 1, roll = 0], i = 0) { const o = wall.at(s, y, { p: [0, 0, 0], N: [0, 0, 0], n: [0, 0, 0] }), K0 = KIND[kind], big = (wall.fat || 1) ** (kind === 'chip' || kind === 'crimp' ? .6 : 1), K = { ...K0, w: K0.w * big, h: K0.h * big, d: K0.d * big, big }, N = o.N, up = [-N[0] * N[1], 1 - N[1] * N[1], -N[2] * N[1]], l = hypot(...up); up[0] /= l; up[1] /= l; up[2] /= l; return Object.assign(o, { i, s, y: o.p[1], kind, K, size, roll, up, r: [N[2] * up[1] - N[1] * up[2] || 0, N[0] * up[2] - N[2] * up[0], N[1] * up[0] - N[0] * up[1]], lean: max(0, Math.asin(clamp(-N[1], -1, 1))), hold: true }); }

// ---------------- the body: two points, the middle of the hips and of the shoulders, that settle between the holds; the rest hangs on them
export const BODY = { back: .311, sho: .173, pel: .076, arm: .4955, leg: .789, legMin: .325 };
const SO = o => o.p ? o : 0, Q = { p: [0, 0, 0], N: [0, 0, 0], n: [0, 0, 0] }, W3 = [0, 0, 0];
// The wrist when the fingers lie on a hold, and the ankle when the toes stand on it. side: -1 left, 1 right. two: both hands share it.
export function wrist(h, side, out, two) { const K = h.K, z = h.size, a = K.h * z * .72 - .115, b = K.d * z * .55 + .035, c = side * (two ? min(.075, .03 + K.w * z * .5) : h.kind === 'pinch' ? .03 : 0); for (let i = 0; i < 3; i++) out[i] = h.p[i] + h.up[i] * a + h.N[i] * b + h.r[i] * c; return out; }
export function ankle(h, side, out, two) { const K = h.K, z = h.size, a = h.smear ? .02 : K.h * z * .75 + .055, b = h.smear ? .15 : .115 + K.d * z * .3, c = two ? side * .06 : 0; out[0] = h.p[0] + h.n[0] * b + h.r[0] * c; out[1] = h.p[1] + a - (h.lean || 0) * .03; out[2] = h.p[2] + h.n[2] * b + h.r[2] * c; return out; }
export const newBody = () => ({ H: [0, 0, 0], C: [0, 0, 0], n: [0, 0, 1], r: [1, 0, 0], lean: 0, err: 0, s: 0 });
const T = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], X = [0, 0, 0];
const pull = (P, x, y, z, to, lo, hi, k) => { const a = to[0] - x, b = to[1] - y, c = to[2] - z, d = sqrt(a * a + b * b + c * c) || 1e-6, e = d > hi ? d - hi : d < lo ? d - lo : 0; if (e) { const m = e / d * k; P[0] += a * m; P[1] += b * m; P[2] += c * m; } return e; };
// c: [left hand, right hand, left foot, right foot], each a hold or null. rest: hang low on long arms (true) or stand up close under the next hold. Says in B.err by how many metres the worst limb is too short.
export function settle(wall, c, B, high = 0) {
  const [a, b, f, g] = c, H = B.H, C = B.C; let nh = 0, nf = 0, x = 0, z = 0, hx = 0, hy = 0, hz = 0, fx = 0, fy = 0, fz = 0; if (a) wrist(a, -1, T[0], a === b); if (b) wrist(b, 1, T[1], a === b); if (f) ankle(f, -1, T[2], f === g); if (g) ankle(g, 1, T[3], f === g);
  for (let i = 0; i < 4; i++) if (c[i]) { const t = T[i]; if (i < 2) { hx += t[0]; hy += t[1]; hz += t[2]; nh++; } else { fx += t[0]; fy += t[1]; fz += t[2]; nf++; } } if (nh) { hx /= nh; hy /= nh; hz /= nh; } if (nf) { fx /= nf; fy /= nf; fz /= nf; }
  // to begin with: hips between hands and feet, sideways more over the feet; shoulders one arm under the hands
  const wf = nf ? .55 : 0; x = nh ? hx * (1 - wf) + fx * wf : fx; z = nh ? hz * (1 - wf) + fz * wf : fz; const y = nh ? hy - .40 + high * .3 : fy + 1.0; C[0] = nh ? hx * .65 + x * .35 : x; C[2] = nh ? hz * .65 + z * .35 : z; C[1] = y; H[0] = x; H[2] = z; H[1] = y - BODY.back; const s = wall.find(x, y - .1, z); wall.at(s, max(.1, y - .1), Q); B.s = s; const n = B.n, r = B.r; n[0] = Q.n[0]; n[2] = Q.n[2]; r[0] = n[2]; r[2] = -n[0]; B.lean = max(0, Math.asin(clamp(-Q.N[1], -1, 1))); let err = 0;
  for (let it = 0; it < 26; it++) {
    const last = it > 22, k = .7; err = 0; let ux = C[0] - H[0], uy = C[1] - H[1], uz = C[2] - H[2], m = sqrt(ux * ux + uy * uy + uz * uz) || 1, side = clamp((ux * r[0] + uz * r[2]) / m, -.75, .75), rx = r[0] * sqrt(1 - side * side), ry = -side, rz = r[2] * sqrt(1 - side * side);
    for (let i = 0; i < 2; i++) if (c[i]) { const e = i ? 1 : -1, w = BODY.sho * e; err = max(err, pull(C, C[0] + rx * w, C[1] + ry * w, C[2] + rz * w, T[i], .12, BODY.arm, k)); }
    // nobody pulls the shoulders far above the hand that holds: a little over a jug, hardly over an edge
    for (let i = 0; i < 2; i++) if (c[i]) { const top = T[i][1] + (c[i].kind === 'jug' || c[i].kind === 'big' ? .24 : .12), e = C[1] - top; if (e > 0) { C[1] -= e * k; err = max(err, e); } }
    for (let i = 0; i < 2; i++) if (c[2 + i]) { const w = BODY.pel * (i ? 1 : -1); err = max(err, abs(pull(H, H[0] + rx * w, H[1] + ry * w - .039, H[2] + rz * w, T[2 + i], BODY.legMin, BODY.leg, k))); }
    ux = C[0] - H[0]; uy = C[1] - H[1]; uz = C[2] - H[2]; m = sqrt(ux * ux + uy * uy + uz * uz) || 1e-6; const e = (m - BODY.back) / m * .5; H[0] += ux * e; H[1] += uy * e; H[2] += uz * e; C[0] -= ux * e; C[1] -= uy * e; C[2] -= uz * e; err = max(err, abs(m - BODY.back) * .6);
    if (C[1] < H[1] + .13) { const v = (H[1] + .13 - C[1]) / 2; C[1] += v; H[1] -= v; }
    // hips and chest stay before the wall, close to it when it is upright, further off when it leans
    for (let i = 0; i < 2; i++) { const P = i ? C : H, near = i ? .20 + B.lean * .16 : .185 + B.lean * .22, q = wall.at(wall.find(P[0], P[1], P[2]), max(.05, P[1]), Q), d = (P[0] - q.p[0]) * n[0] + (P[2] - q.p[2]) * n[2], v = near - d, far = d - near - .16; if (v > 0) { P[0] += n[0] * v; P[2] += n[2] * v; } else if (far > 0 && nf) { P[0] -= n[0] * far * .3; P[2] -= n[2] * far * .3; } }
    if (!nf) { H[0] += (C[0] - H[0]) * .5; H[2] += (C[2] - H[2]) * .3; }
  }
  B.err = nh ? err : 9; return B;
}
export const FITS = .03, LUNGE = .36, HIGH = .24;

// ---------------- reaching. Fills R: how 0 no, 1 in reach, 2 only with a lunge; far: metres that are missing; feet: which of them stay on; c: the holds after it
export const newReach = () => ({ how: 0, why: '', far: 0, c: [null, null, null, null], limb: 0 });
const B1 = newBody(), TRY = [[1, 1], [1, 0], [0, 1], [0, 0]], C1 = [null, null, null, null];
export function reach(wall, c, limb, h, R) {
  R.how = 0; R.why = ''; R.limb = limb; R.far = 9; const D = R.c; for (let i = 0; i < 4; i++) D[i] = c[i]; if (!h || c[limb] === h) return R;
  if (limb > 1) {      // a foot: it must fit under the hands that hold, and nobody stands on a hold in their own hands
    if (h === c[0] || h === c[1] || !(c[0] || c[1])) return R; const o = c[5 - limb]; if (h === o && h.K.w * h.size < .06) return R; D[limb] = h; settle(wall, D, B1); R.far = B1.err; const e = limb === 2 ? -1 : 1, x = ((h.p[0] - B1.H[0]) * B1.r[0] + (h.p[2] - B1.H[2]) * B1.r[2]) * e, up = B1.H[1] - h.p[1], apart = o ? ((h.p[0] - o.p[0]) * B1.r[0] + (h.p[2] - o.p[2]) * B1.r[2]) * e : 1;
    // Normally no higher than the middle of the thigh. A high step wants the hips beside it and a hand that holds well; a foot as high as the hips goes nowhere. And the feet do not cross.
    if (up < HIGH) { const well = i => c[i] && c[i].K.cost * (1 + c[i].K.lean * c[i].lean) / clamp(c[i].size, .6, 1.5) < 1.1; if (up < .14 || x < .10 || !(well(0) || well(1))) { R.why = 'high'; return R; } } if (apart < -.14 || x < -.24) { R.why = 'cross'; return R; } if (B1.err < FITS) R.how = 1; else R.why = up < .5 && B1.err < .2 && B1.H[1] < h.p[1] + .4 ? 'high' : ''; return R;
  }
  const o = c[1 - limb]; if (!o || h.kind === 'chip' || h === c[2] || h === c[3] || h === o && (h.kind === 'pocket' || h.K.w * h.size < .05)) return R; const had = !!(c[2] || c[3]); let best = 9;
  for (const [l, r] of TRY) { if (l && !c[2] || r && !c[3]) continue; if (!l && !r && had) continue; D[limb] = h; D[2] = l ? c[2] : null; D[3] = r ? c[3] : null; settle(wall, D, B1, 1); if (B1.err < FITS) { R.how = 1; R.far = B1.err; return R; } best = min(best, B1.err); if (!had) break; }
  // a jump: from the feet, or from the arms alone. What is caught must be near enough to the hand that stays.
  D[2] = D[3] = null; settle(wall, D, B1, 1); if (B1.err > FITS || !had) return R; R.far = best; if (best < LUNGE) R.how = 2;
  // the feet that still fit stay, the others swing free
  for (const [l, r] of TRY) { if (l && !c[2] || r && !c[3]) continue; D[2] = l ? c[2] : null; D[3] = r ? c[3] : null; settle(wall, D, B1); if (B1.err < FITS) break; } return R;
}

// ---------------- what it costs. load[0], load[1]: how much each forearm works, 1: as much as one can hold for some seconds
export function loads(c, B, out, only = -1) {
  let feet = 0, x = 0; for (let i = 2; i < 4; i++) if (c[i]) { const q = c[i].smear ? .45 : c[i].kind === 'chip' ? .85 : 1; feet += q; x += q * ((c[i].p[0] - B.H[0]) * B.r[0] + (c[i].p[2] - B.H[2]) * B.r[2]); } const steep = clamp(B.lean / .9, 0, 1), swing = feet ? max(0, abs(x / feet) - .22) * .5 : 0, two = min(1, feet / 1.7), share = feet ? min(1, .16 + steep * .52 + (1 - two) * .22 + swing) : 1; let W = 0; const w = X; for (let i = 0; i < 2; i++) { w[i] = c[i] && only !== 1 - i ? 1 / (.18 + abs((c[i].p[0] - B.H[0]) * B.r[0] + (c[i].p[2] - B.H[2]) * B.r[2])) : 0; W += w[i]; }
  for (let i = 0; i < 2; i++) { const h = c[i]; out[i] = w[i] ? share * w[i] / W * h.K.cost * (1 + h.K.lean * h.lean) / clamp(h.size, .6, 1.5) ** 1.1 : 0; } return out;
}
// Time passes for both forearms: p: 0 fresh, 1 the fingers open. chalk: 0 none left, 1 fresh. shake: the arm that hangs free, or -1.
export const PUMP = .235, REST = .017, SHAKE = .105;
export function tire(p, load, dt, chalk, shake = -1) { for (let i = 0; i < 2; i++) p[i] = max(0, p[i] + dt * (i === shake ? -SHAKE * (.4 + .6 * p[i]) : load[i] * PUMP * (1.22 - .22 * chalk) - REST * (1.2 - load[i] > 0 ? 1.2 - load[i] : 0))); return p; }
// The time of a movement, and how long somebody shakes one arm before the other
export const MOVE = .46, SWAP = 1.7, PULL = .012;

// ---------------- the next foot up: which foot and which hold somebody would take without looking for long
const R1 = newReach(), B2 = newBody();
export function foot(wall, holds, c, out) {
  out.how = 0; let best = -1e9; settle(wall, c, B2); const hx = B2.H[0], hy = B2.H[1], hz = B2.H[2], r = B2.r, low = c[2] && c[3] ? c[2].p[1] <= c[3].p[1] ? 2 : 3 : 0; for (let l = 2; l < 4; l++) { const now = c[l]; if (low && l !== low && c[5 - l].p[1] < now.p[1] - .02) continue; if (!low && now) continue; const e = l === 2 ? -1 : 1; for (const h of holds) { if (h === now || abs(h.p[1] - hy) > 1.1 || h.p[1] > hy - .12 || now && h.p[1] < now.p[1] + .05) continue; const x = ((h.p[0] - hx) * r[0] + (h.p[2] - hz) * r[2]) * e, y = hy - h.p[1], v = -abs(x - .14) * 1.3 - abs(y - .5) * 1.0 - (x < -.12 ? 1 : 0) + (h.kind === 'chip' ? 0 : .06) - (c[5 - l] === h ? .3 : 0); if (v <= best || v < -1.1) continue; if (reach(wall, c, l, h, R1).how) { best = v; out.how = 1; out.limb = l; out.hold = h; out.far = R1.far; for (let i = 0; i < 4; i++) out.c[i] = R1.c[i]; } } } return out;
}
// The hand somebody would use for this hold.
const R2 = newReach();
export function hand(wall, c, h, out) { out.how = 0; out.far = 9; let best = 1e9; settle(wall, c, B2); const r = B2.r; for (let l = 0; l < 2; l++) { reach(wall, c, l, h, R2); if (!R2.how) { if (!out.how && R2.far < out.far) { out.far = R2.far; out.limb = l; } continue; } const o = c[1 - l], cross = ((h.p[0] - o.p[0]) * r[0] + (h.p[2] - o.p[2]) * r[2]) * (l ? -1 : 1), v = (R2.how - 1) * 2 + max(0, cross + .05) * 1.6 + (c[l] && c[l].p[1] > o.p[1] + .02 ? .35 : 0) + (o === h ? -.6 : 0); if (v < best) { best = v; out.how = R2.how; out.limb = l; out.far = R2.far; for (let i = 0; i < 4; i++) out.c[i] = R2.c[i]; } } return out; }
// ---------------- choosing freely. From one hold to the next with an arrow key: x, y: the way on the wall as one looks at it. The nearest one that lies in that quarter, and only if there is none a little beside it; hands: footholds are left out; H: the hips, nothing further than 2 m from them.
export function step(holds, t, x, y, hands, H) {
  if (!t) return null; for (const wide of [.7, .34]) { let b = null, m = 2.6; for (const h of holds) { if (h === t || hands && h.kind === 'chip') continue; const a = h.s - t.s, c = h.p[1] - t.p[1], d = hypot(a, c); if (d >= m || a * x + c * y < wide * d || H && hypot(h.p[0] - H[0], h.p[1] - H[1], h.p[2] - H[2]) > 2) continue; m = d; b = h; } if (b) return b; } return null;
}
// What somebody does who knows nothing of a route: the lower hand to the nearest higher hold in reach, else the other one; the feet follow when they are far down or no hand goes further. Then both hands on one hold, a foot to a better place, a jump last.
// Fills out: how (0: no idea), limb, hold, c.
const R3 = newReach(), B3 = newBody();
export function simple(wall, holds, top, c, out, jumps = true) {
  const lay = (l, h) => { reach(wall, c, l, h, R3); out.how = R3.how; out.limb = l; out.hold = h; out.far = R3.far; for (let i = 0; i < 4; i++) out.c[i] = R3.c[i]; return out; }; settle(wall, c, B3); const { H, r } = B3, hx = H[0], hy = H[1], hz = H[2], rx = r[0], rz = r[2], lo = c[0].p[1] <= c[1].p[1] ? 0 : 1;
  const up = (how, both) => { for (const l of [lo, 1 - lo]) { const o = c[1 - l]; let b = null, m = 1e9; for (const h of holds) { if (h.kind === 'chip' || h === c[l] || h === o && h !== top && !both || h.p[1] < c[l].p[1] + .06 && h !== top) continue; const d = hypot(h.p[0] - c[l].p[0], h.p[1] - c[l].p[1], h.p[2] - c[l].p[2]); if (d >= m || reach(wall, c, l, h, R3).how !== how) continue; m = d; b = h; } if (b) return lay(l, b); } return null; };
  const place = (h, l) => h ? abs(((h.p[0] - hx) * rx + (h.p[2] - hz) * rz) * (l === 2 ? -1 : 1) - .14) * 1.3 + abs(hy - h.p[1] - .5) : 2, better = () => { let b = null, bl = 0, m = .1; for (let l = 2; l < 4; l++) { const now = place(c[l], l); for (const h of holds) { const v = now - place(h, l); if (v > m && h !== c[l] && reach(wall, c, l, h, R3).how) { m = v; b = h; bl = l; } } } return b && lay(bl, b); };
  if ((!c[2] || !c[3] || min(c[2].p[1], c[3].p[1]) < hy - .72) && foot(wall, holds, c, out).how) return out; const a = up(1); if (a) return a; if (foot(wall, holds, c, out).how) return out; const b = better() || up(1, true) || jumps && up(2); if (b) return b; out.how = 0; return out;
}
// Free choice takes longer than following a ring: so much slower do the arms tire between moves, and on the easy routes slower still.
export const EASE = { free: .6, easy: .15 }, EASY = new Set(['V0', 'V1', 'V2', '5.7', '5.8', '5.9']);
