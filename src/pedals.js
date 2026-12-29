// Turning the pedals of a bicycle, for the player and for everybody else. `a` is how far the left crank has gone round: 0 at the top, then forward and down.
import * as THREE from 'three';
export const CRANK = .165, BB = [.3, .08];      // the axle of the cranks: height, and how far behind the middle of the bicycle

// One step: the gear fits the speed, so that the legs go round at 75 a minute at most speeds. They rest while rolling, braking or going backwards.
export function spin(o, v, drive, dt) {
  const to = drive && v > .15 ? 2 * Math.PI * v / Math.max(2.7, Math.min(7.2, v / 1.25)) : 0; o.rate = (o.rate || 0) + (to - (o.rate || 0)) * (1 - Math.exp(-(to ? 7 : 10) * dt)); if (!to && o.rate < .05) o.rate = 0;
  return o.crank = ((o.crank || 0) + o.rate * dt) % (2 * Math.PI);
}

const V = new THREE.Vector3(), at = (R, n) => R.root.worldToLocal(R.bones[n].o.getWorldPosition(V)).clone().multiplyScalar(R.root.scale.x), lim = x => Math.max(-1, Math.min(1, x));
// How long the legs are, measured once with the figure standing up.
// Legs on a flight of stairs or a steep bank: the feet of the usual step are put where the slope is, higher ahead and lower behind, and the knees bend to it.
// `a` is where in its step the leg is, `grade` the climb per metre, `k` 0 to 1 how much of this to use.
export function onStairs(R, n, a, th, sh, grade, k, step) {      // step: how much, how high that foot's own step is above the body's ground, how wide the stride is
  const M = R.stairs ||= measure(R), A = M.thigh, B = M.sole, x = (A * Math.sin(th) + B * Math.sin(th + sh)) * (1 - .2 * k), y = -(A * Math.cos(th) + B * Math.cos(th + sh)) + k * lift(step, grade * x + .07 * Math.max(0, Math.cos(a)), Math.max(0, Math.cos(a))), D = Math.min(A + B - .004, Math.max(.3, Math.hypot(x, y))), c = v => Math.acos(Math.max(-1, Math.min(1, v)));
  R.pose('thigh' + n, Math.atan2(x, -y) + c((A * A + D * D - B * B) / (2 * A * D))); R.pose('shin' + n, c((A * A + B * B - D * D) / (2 * A * B)) - Math.PI);
}
// How far ahead of the hips a foot is in a step on stairs; A: how wide the step.
export function stride(R, a, A) { const M = R.stairs ||= measure(R), th = Math.sin(a) * A, sh = -Math.max(0, Math.cos(a)) * A * 1.35 - .03; return (M.thigh * Math.sin(th) + M.sole * Math.sin(th + sh)) * .8; }
const lift = (s, slope, swing) => s ? slope * (1 - s[0]) + s[0] * (s[1] + .1 * swing * Math.min(1, s[2] * 2)) : slope;
function measure(R) { for (const n of ['hips', 'thighL', 'thighR', 'shinL', 'shinR']) R.pose(n, 0); R.root.updateWorldMatrix(true, true); const p = at(R, 'hips'), h = at(R, 'thighR'), k = at(R, 'shinR'); return { py: p.y, pz: p.z, y: h.y - p.y, z: h.z - p.z, thigh: Math.hypot(h.y - k.y, h.z - k.z), lean: Math.atan2(h.z - k.z, h.y - k.y), sole: k.y - .004, toe: .075 }; }
// Both feet on the pedals. The figure stands y up and z back from the middle of the bicycle, with its hips leaning by `hips`.
export function feet(R, a, hips, y, z) {
  const M = R.legs ||= measure(R), C = Math.cos(hips), S = Math.sin(hips), hy = y + M.py + M.y * C - M.z * S, hz = z + M.pz + M.y * S + M.z * C, low = Math.hypot(M.sole, M.toe), heel = Math.atan2(M.toe, M.sole); R.pose('hips', hips);
  for (const [i, s] of ['L', 'R'].entries()) {
    const q = a + i * Math.PI, dy = hy - (BB[0] + CRANK * Math.cos(q) + .02), f = hz - (BB[1] - CRANK * Math.sin(q)), d = Math.min(M.thigh + low - .002, Math.hypot(dy, f)), to = Math.atan2(f, dy), knee = Math.acos(lim((M.thigh ** 2 + d * d - low * low) / (2 * M.thigh * d))), A = to + knee, bend = Math.acos(lim((M.thigh ** 2 + low * low - d * d) / (2 * M.thigh * low)));
    R.pose('thigh' + s, A - M.lean - hips); R.pose('shin' + s, -(Math.PI - bend) - heel + M.lean);
  }
}
