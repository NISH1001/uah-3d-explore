// How the car moves while you drive it yourself: a "bicycle" model, one tyre in front and one behind. Tyres push sideways when they point another way than they roll, up to what the
// weight on them allows; braking shifts weight to the front, the engine has only so much power, and the air holds the car back. Below walking pace the wheels simply roll where they point.
// Keys are on or off, feet and hands are not: pedals and wheel move towards what the keys ask for (`feel`), so a tap is a small correction and holding a key is a real turn.
// Full Self-Driving and other drivers keep the simpler rules in drive.js. Lengths in metres, everything per kilogram of car.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (r, dt) => 1 - Math.exp(-r * dt), to = (x, y, d) => x + clamp(y - x, -d, d), G = 9.81, SUB = 4;
const ROAD = 1.15, GRIP = .4, LAWN = .7, STOP = 1.35, STOPS = .35;      // sideways grip on the road, how much more at speed, on grass; the same for the brakes
const POWER = 130, BACKING = 5.5, HIGH = .5, PAUSE = .22;      // engine power, top speed in reverse, height of the centre of weight, seconds at rest before S backs up
const SWING = .9, SWUNG = .6;      // fastest the car comes round, in radians per second: forwards and in reverse
const GEARS = [14, 24, 35, 52], SHIFT = .16;      // metres per second each gear reaches, and seconds a change takes; electric cars have none
const tyre = slip => Math.sin(1.5 * Math.atan(14 * slip));      // share of the grip used at this slip angle: most at 7 degrees, a little less beyond
export const fresh = () => ({ turn: 0, go: 0, stop: 0, rest: 0, gear: 0, cut: 0, rev: 0, skid: 0 });
// c: the car, with u forwards, w to the right, yaw (turning rate, left is positive), steer and feel. f, t: pedals and wheel, -1 to 1; air: no wheel on the ground. Returns the new speeds and the heading.
export function motion(c, { f, t, hand, paved, top, wb, pitch, dt, ev = false, air = false }) {
  const F = c.feel ||= fresh(); let { u, w, steer } = c, v = -w, r = u || w ? c.yaw || 0 : 0, h = c.h; const fast = clamp((Math.abs(u) - 10) / 25, 0, 1), grip = G * (paved ? ROAD + GRIP * fast : LAWN), bite = G * (paved ? STOP + STOPS * fast : LAWN), d = dt / SUB, a = wb / 2, L = wb;
  // the wheel turns in within a quarter of a second in a car park and more calmly at speed, and comes back faster
  F.turn = to(F.turn, -t, (!t || F.turn * -t < 0 ? 6.5 : 4.6 - 1.8 * fast) * dt); const most = Math.min(.58, Math.atan(L * (u < 0 ? SWUNG : SWING) / Math.max(Math.abs(u), .1)), Math.atan(L * grip * .87 / (u * u + .1)) + .03 * clamp(u / 15, 0, 1)); steer += (Math.sign(F.turn) * Math.abs(F.turn) ** 1.35 * most - steer) * ease(20, dt);
  // the pedals: S brakes first, holds the car a moment, then backs up
  F.rest = Math.abs(u) < .25 ? F.rest + dt : u < 0 ? PAUSE : 0; const back = f < -.05 && u <= .25, braking = f < -.05 && !back || f > .05 && u < -.25;
  F.stop = to(F.stop, braking ? Math.abs(f) : 0, 9 * dt); F.go = to(F.go, !braking && (f > .05 || back && F.rest >= PAUSE) ? Math.abs(f) : 0, (f ? 6 : 10) * dt);
  if (!ev && u > 0) { const up = GEARS[F.gear], low = GEARS[F.gear - 1]; if (u > up * .96 && GEARS[F.gear + 1]) { F.gear++; F.cut = SHIFT; } else if (low && u < low * .72) F.gear--; } else F.gear = 0; F.cut = Math.max(0, F.cut - dt); F.rev += (clamp(Math.abs(u) / GEARS[F.gear], 0, 1) - F.rev) * ease(14, dt);
  let used_ = 0; for (let n = 0; n < SUB; n++) {
    let push = 0; const s = Math.abs(u);
    if (!air && F.go > 0) { if (back) push = u > -BACKING * -f ? -4 * F.go : 0; else if (u < top) push = Math.min(paved ? ev ? 7 : 6.2 : 4.3, POWER / Math.max(s, 1)) * Math.min(1, .3 + F.go) * Math.min(1, F.go * 3) * clamp((top - u) / .25, 0, 1) * (F.cut > 0 ? .3 : 1); }
    // brakes hold just short of locking, as with ABS, and ease off at the very end so the car does not nod; the hand brake locks the back wheels
    const soft = clamp(.4 + s / 2.4, 0, 1), slow = air ? 0 : Math.max(F.stop * bite * .95 * soft, hand ? bite * .8 * soft : 0) + .15 + (f || hand ? 0 : ev ? 1.3 : .8) * clamp(s / 2, .4, 1) + (s > (u < 0 ? BACKING : top) + .5 ? 3.2 : 0);
    const was = u; u += push * d; u -= Math.sign(u) * Math.min(Math.abs(u), (slow + .0009 * s * s) * d); const ax = clamp((u - was) / d, -bite, bite);
    const hill = G * Math.sin(pitch); if (Math.abs(u) > .15 || F.go > .05 && !hand) u -= hill * d; else u = 0;
    if (!air) {      // sideways: rolling where the wheels point when slow, tyre forces when fast
      const roll = u * Math.tan(steer) / L, k = clamp((u - 3) / 4, 0, 1); let r1 = r, v1 = v;
      if (k > 0) {
        const lean = ax * HIGH / L / G * (hand ? 1 : .4), used = Math.sqrt(1 - .6 * Math.min(1, Math.abs(ax) / bite) ** 2), drift = Math.atan2(v, u), front = steer + clamp(drift * .5, -.3, .3), sf = front - Math.atan2(v + a * r, u), sb = -Math.atan2(v - a * r, u);
        const P = grip * clamp(.5 - lean, .2, .8) * used * tyre(sf), B = grip * 1.12 * clamp(.5 + lean, .2, .8) * used * (hand ? .45 : 1) * tyre(sb); used_ = Math.max(used_, Math.abs(sf), Math.abs(sb));
        v1 = v + (P * Math.cos(front) + B) * d; r1 = r + (P * Math.cos(front) - B) * a / (a * a * 1.1) * d; u = Math.max(0, u - Math.abs(P * Math.sin(front)) * k * d);      // front tyres at an angle also hold it back
        if (!hand) r1 += (clamp(roll, -grip / u, grip / u) - r1) * ease(F.stop > .1 ? 14 : 4, d);      // stability control, firmer under braking
      }
      const r0 = r + (roll - r) * ease(25, d), v0 = v * Math.exp(-(paved ? 13 : 6) * d); r = r0 + (r1 - r0) * k; v = v0 + (v1 - v0) * k;
    }
    // the car turns, its way through the world does not
    const S = Math.sin(r * d), C = Math.cos(r * d), q = u; u = q * C + v * S; v = v * C - q * S; h += r * d;
  }
  const slide = air || !paved ? 0 : clamp((used_ - .085) / .12, 0, 1) * clamp(Math.hypot(u, v) / 6, 0, 1); F.skid += (Math.max(slide, hand && u > 3 ? .6 : 0) - F.skid) * ease(14, dt);
  return { u, w: -v, yaw: r, steer, h, gas: F.go, brakes: hand || braking };
}
