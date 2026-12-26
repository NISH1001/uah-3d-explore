// Skipping a stone: down for one, up and round with the arm out behind, then a low flat throw from the side. The stone lies in the hand until it is let go.
import * as THREE from 'three';
import { tip } from './hands.js';
const PICK = .42, WIND = .86, LET = 1.03, END = 1.55, sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), H = new THREE.Vector3(), QA = new THREE.Quaternion();
// Poses: how far down, spine bend, spine lean, spine twist, arm forward, arm out, elbow. Between them it glides.
const KEYS = [[0, 0, 0, 0, 0, 0, .27, .1], [PICK, 1, -.75, -.22, -.35, 1.15, .22, .15], [.5, 1, -.75, -.22, -.35, 1.15, .22, .15], [WIND, .32, -.22, -.24, -.95, -.75, 1.05, .95], [LET, .38, -.34, -.2, .35, .62, .95, .12], [1.2, .3, -.36, -.05, .85, 1.2, .1, .3], [END, 0, 0, 0, 0, 0, .27, .1]];
const at = t => { let i = 1; while (i < KEYS.length - 1 && KEYS[i][0] < t) i++; const a = KEYS[i - 1], b = KEYS[i], k = i === 4 ? Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))) ** 1.6 : sm((t - a[0]) / (b[0] - a[0])); return a.map((v, j) => v + (b[j] - v) * k); };
// make() gives the stone to hold, go(stone, from) lets it fly.
export function toss(player, make, go) { if (player.throwing || player.pushing) return false; const free = player.mode === 'walk' && !player.sat && !player.seat && !(player.swim > .1); player.throwing = { t: free ? 0 : PICK + .08, free, make, go, stone: null, gone: false }; return true; }
export function throwing(player, dt, scene) {
  const T = player.throwing; if (!T) return; const R = player.rig, was = T.t; T.t += dt;
  if (!player.third || !R) { if (!T.gone && T.t > (T.free ? .3 : PICK + .3)) { T.gone = true; T.go(null, null); } if (T.t > (T.free ? .55 : PICK + .5)) player.throwing = null; return; }
  if (T.free && Math.abs(player.speed) < 2.4) player.heading += turn(player.heading, player.yaw) * (1 - Math.exp(-14 * dt));
  const [, low, bend, lean, twist, fwd, out, elbow] = at(T.t), still = T.free && Math.abs(player.speed) < .6 ? 1 : 0; T.w = (T.w ?? still) + (still - (T.w ?? still)) * (1 - Math.exp(-10 * dt)); const w = T.w, on = T.free ? sm(T.t / .16) * (1 - sm((T.t - 1.25) / (END - 1.25))) : sm((T.t - PICK - .08) / .12) * (1 - sm((T.t - 1.25) / (END - 1.25)));
  const lay = (name, x, z = 0, y = 0, k = on) => { const b = R.bones[name]; if (!b || k <= 0) return; QA.copy(b.o.quaternion); R.pose(name, x, z, y); const q = b.o.quaternion; q.copy(QA.slerp(q, k)); };
  if (w > .01 && T.free) { const d = low * w, a = 1.02 * d; player.person.position.y -= .43 * (1 - Math.cos(a)) + .43 * (1 - Math.cos(a * .95)); lay('thighL', a + .12 * d, 0, 0, on * w); lay('shinL', -a * 1.95, 0, 0, on * w); lay('thighR', a - .1 * d, 0, 0, on * w); lay('shinR', -a * 1.95 + .05, 0, 0, on * w); }
  if (T.free) lay('spine', bend * (.35 + .65 * w), lean, twist); lay('armR', fwd, -out); lay('foreR', elbow, 0); if (T.free) lay('armL', -.25 + bend * -.5 - twist * .4, .45, 0, on * .9);
  R.root.updateWorldMatrix(true, true); const f = R.bones.foreR.o; H.copy(tip(R, 'R')); f.localToWorld(H);
  if (!T.stone && T.t > (T.free ? PICK : 0) && !T.gone) { T.stone = T.make(); scene.add(T.stone); } if (T.stone) T.stone.position.copy(H);
  if (!T.gone && was < LET && T.t >= LET) { T.gone = true; const s = T.stone; T.stone = null; T.go(s, H.clone()); }
  if (T.t > END) player.throwing = null;
}
// Something came in between (a car, a seat): the stone is dropped.
export const drop = (player, scene) => { const T = player.throwing; if (T?.stone) scene.remove(T.stone); player.throwing = null; };
