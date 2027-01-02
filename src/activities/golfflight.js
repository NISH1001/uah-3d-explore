// A golf ball in the air and on the ground: gravity, drag and the lift of its spin (Magnus), worked out in steps of 4 ms, then bounces and rolling. Nothing here knows about the picture.
// Drag and lift grow with S, the speed of the skin over the speed of the ball. Their curves were fitted so that the published TrackMan averages of the men's and women's tours come out within 6 %
// in distance (driver 275 and 218 yards, 7 iron 172 and 141, pitching wedge 136).
export const YD = .9144, MPH = .44704, R = .02135, H = .004;
const RHO = 1.17, K = .5 * RHO * Math.PI * R * R / .04593, G = 9.81, { hypot, min, max, abs, cos, sin, PI } = Math;
const drag = S => .24 + .22 * S, lift = S => min(.323, .548 * S ** .47);
// A good hit of an amateur: ball speed in miles an hour, launch in degrees, spin in turns a minute; `long`: the club in metres, `loft` its face. Speeds are set so that the carry fits what amateurs are said to hit.
export const CLUBS = [
  { id: 'D', name: 'Driver', mph: 146, up: 12.8, rpm: 2850, long: 1.15, loft: 10.5, kind: 'wood', big: 1 },
  { id: '3W', name: '3 wood', mph: 137, up: 11.8, rpm: 3500, long: 1.09, loft: 15, kind: 'wood', big: .78 },
  { id: '5', name: '5 iron', mph: 119, up: 14.2, rpm: 5000, long: .965, loft: 26, kind: 'iron' },
  { id: '7', name: '7 iron', mph: 108, up: 18.4, rpm: 6300, long: .94, loft: 33, kind: 'iron' },
  { id: '9', name: '9 iron', mph: 97, up: 23.4, rpm: 7700, long: .915, loft: 42, kind: 'iron' },
  { id: 'PW', name: 'Pitching wedge', mph: 90, up: 27, rpm: 8500, long: .908, loft: 46, kind: 'iron' },
  { id: 'SW', name: 'Sand wedge', mph: 77, up: 32, rpm: 9300, long: .902, loft: 56, kind: 'iron' }];

export class Ball { constructor() { this.x = this.y = this.z = this.vx = this.vy = this.vz = this.wx = this.wy = this.wz = 0; this.state = 'rest'; this.t = this.hits = 0; } }
// aim: 0 is north (towards smaller z), growing to the left as yaw does. curve: how far the axis of the spin leans, to the right of the ball's way.
export function launch(b, x, y, z, mph, up, rpm, aim, curve) {
  const v = mph * MPH, c = cos(up * PI / 180), fx = -sin(aim), fz = -cos(aim), w = rpm * PI / 30, a = curve * PI / 180; b.x = x; b.y = y; b.z = z; b.vx = fx * c * v; b.vz = fz * c * v; b.vy = sin(up * PI / 180) * v;
  // backspin turns round the axis that points to the right; leaning that axis down on the right side bends the ball to the right
  b.wx = -fz * cos(a) * w; b.wz = fx * cos(a) * w; b.wy = -sin(a) * w; b.state = 'air'; b.t = 0; b.hits = 0; return b;
}
export function air(b, h = H) {
  const { vx, vy, vz } = b, v = hypot(vx, vy, vz) || 1e-6, w = hypot(b.wx, b.wy, b.wz) || 1e-6, D = K * v * drag(w * R / v), L = K * v * v * lift(w * R / v), cx = b.wy * vz - b.wz * vy, cy = b.wz * vx - b.wx * vz, cz = b.wx * vy - b.wy * vx, c = hypot(cx, cy, cz) || 1e-6;
  b.vx += h * (-D * vx + L * cx / c); b.vy += h * (-D * vy + L * cy / c - G); b.vz += h * (-D * vz + L * cz / c); b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; const k = 1 - h / 24; b.wx *= k; b.wy *= k; b.wz *= k; b.t += h;
}
// The ball meets ground whose upward direction is n. Artificial turf on a firm base: it keeps little of the fall, and backspin holds the ball back.
export function bounce(b, nx, ny, nz) {
  const vn = b.vx * nx + b.vy * ny + b.vz * nz; if (vn >= 0) return 0; const hard = -vn, e = hard > 20 ? .12 : .44 - .016 * hard; let tx = b.vx - vn * nx, ty = b.vy - vn * ny, tz = b.vz - vn * nz;
  // slip of the skin on the ground: way of the middle plus what the spin adds; friction takes away what it can of it
  const sx = tx + -R * (b.wy * nz - b.wz * ny), sy = ty + -R * (b.wz * nx - b.wx * nz), sz = tz + -R * (b.wx * ny - b.wy * nx), s = hypot(sx, sy, sz) || 1e-6, j = min(2 / 7 * s, .42 * (1 + e) * hard); tx -= sx / s * j; ty -= sy / s * j; tz -= sz / s * j;
  b.vx = tx - vn * e * nx; b.vy = ty - vn * e * ny; b.vz = tz - vn * e * nz; b.wx = (ny * tz - nz * ty) / R; b.wy = (nz * tx - nx * tz) / R; b.wz = (nx * ty - ny * tx) / R; b.hits++; return hard;
}
export function roll(b, nx, ny, nz, h = H) { b.vx += G * nx * ny * h * 5 / 7; b.vz += G * nz * ny * h * 5 / 7; const v = hypot(b.vx, b.vz), q = 2.1 * h; if (v <= q) { b.vx = b.vz = 0; b.state = 'rest'; return; } b.vx -= b.vx / v * q; b.vz -= b.vz / v * q; b.x += b.vx * h; b.z += b.vz * h; b.t += h; }
// How far it would carry over level ground, in metres, with nothing in its way.
const T = new Ball(); export function carry(mph, up, rpm, curve = 0) { launch(T, 0, 0, 0, mph, up, rpm, 0, curve); let top = 0; while (T.t < 14) { air(T); top = max(top, T.y); if (T.y <= 0) break; } return { far: hypot(T.x, T.z), side: T.x, top, t: T.t }; }
export const rest = (b, low = 0) => { let n = 0; const c = Object.assign(new Ball(), b); while (c.y > low && n++ < 4000) air(c); return c; };

// What the hands made of it. power: 0 to 1.12, off: -1 (the club came through too early: hook) to 1 (too late: slice). dice: gives 0..1
export function strike(club, power, off, dice = Math.random) {
  const over = max(0, power - 1), e = max(-1.15, min(1.15, off * (1 + over * 6))), a = abs(e), g = () => dice() + dice() - 1, wood = club.kind === 'wood' ? 1.25 : .85; let k = .3 + .7 * min(1, power) + over * .25, v = club.mph * k * (1 - .1 * e * e) * (1 + .008 * g()), up = club.up * (1.05 - .05 * k) + g() * .7, rpm = club.rpm * (.45 + .55 * k) * (1 + .05 * g()), curve = wood * (e * 9 + e * a * 32) + g() * 1.2, start = e * 2.2 + e * a * 1.4 + g() * .4, word = a < .16 ? 'Pure strike' : a < .42 ? e > 0 ? 'Fade' : 'Draw' : e > 0 ? 'Slice' : 'Hook';
  const bad = a > .62 && dice() < .55 + over * 2 || over > .09 && dice() < .4; if (bad) { if (dice() < .5) { word = 'Thin'; up *= .34; v *= .88; rpm *= .55; } else { word = 'Fat'; v *= .7; up *= 1.12; rpm *= .6; } } if (power < .3 && a < .62) word = 'Chip'; return { v, up, rpm, curve, start, word };
}
