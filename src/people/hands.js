import * as THREE from 'three';
// Hands that really touch things. ask() has somebody press something, tapping() walks them up to it and keeps the time, hand() lays the arm over whatever the body is doing.
// Works for the player and for everybody else: whoever has a rig. What the press does happens at the touch.
const V = () => new THREE.Vector3(), S = V(), E = V(), T = V(), D = V(), P = V(), A = V(), B = V(), N = V(), Q = new THREE.Quaternion(), W = new THREE.Quaternion(), M = new THREE.Matrix4(), KEEP = [new THREE.Quaternion(), new THREE.Quaternion()];
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, TOUCH = .36, END = .74;

// The fingertip as the forearm sees it: the end of what hangs on that bone. The same for everybody with the same figure.
const tips = new WeakMap();
export function tip(rig, s) {
  const bone = rig.bones['fore' + s]?.o; if (!bone) return null; let t = tips.get(bone); if (t) return t; rig.root.traverse(o => { if (t || !o.isSkinnedMesh || o.name.startsWith('Eyes')) return; const g = o.geometry.attributes, i = o.skeleton.bones.indexOf(bone); if (i < 0) return; M.multiplyMatrices(o.skeleton.boneInverses[i], o.bindMatrix); const pts = []; let top = -9;
    for (let v = 0; v < g.position.count; v++) for (let k = 0; k < 4; k++) if (g.skinIndex.getComponent(v, k) === i && g.skinWeight.getComponent(v, k) > .6) { const q = V().fromBufferAttribute(g.position, v).applyMatrix4(M); pts.push(q); top = Math.max(top, q.y); break; }
    const end = pts.filter(q => q.y > top - .012); if (end.length) { t = V(); for (const q of end) t.add(q); t.divideScalar(end.length); t.y = top; } }); tips.set(bone, t ||= V().set(0, .4, 0)); return t;
}
// Shoulder, how long the arm is, and how far it is to a point.
function arm(rig, s, to) { const a = rig.bones['arm' + s].o, f = rig.bones['fore' + s].o, t = tip(rig, s); a.getWorldPosition(S); f.getWorldPosition(E); B.copy(t); f.localToWorld(B); const up = S.distanceTo(E), low = E.distanceTo(B); return { up, low, all: up + low, far: S.distanceTo(to) }; }
// Bends shoulder and elbow so that the fingertip is exactly on a point; w blends it over the present pose. False if it cannot get there: arms never stretch.
export function reach(rig, s, to, w = 1) {
  const d = arm(rig, s, to); if (d.far > d.all * .985 || d.far < Math.abs(d.up - d.low) + .02) return false; if (w <= 0) return true; const a = rig.bones['arm' + s].o, f = rig.bones['fore' + s].o; KEEP[0].copy(a.quaternion); KEEP[1].copy(f.quaternion);
  D.copy(to).sub(S).normalize(); const along = (d.up * d.up - d.low * d.low + d.far * d.far) / (2 * d.far), off = Math.sqrt(Math.max(0, d.up * d.up - along * along));
  A.set(s === 'R' ? .22 : -.22, 0, .75).applyQuaternion(rig.root.getWorldQuaternion(Q)); P.set(0, -1, 0).add(A); P.addScaledVector(D, -P.dot(D)).normalize();      // the elbow hangs down, a little outward, and goes back when the thing is close and low
  T.copy(S).addScaledVector(D, along).addScaledVector(P, off); aim(a, E.sub(S).normalize(), A.copy(T).sub(S).normalize()); a.updateWorldMatrix(false, true);
  f.getWorldPosition(E); B.copy(tip(rig, s)); f.localToWorld(B); aim(f, B.sub(E).normalize(), A.copy(to).sub(E).normalize());
  if (w < 1) { Q.copy(a.quaternion); a.quaternion.copy(KEEP[0]).slerp(Q, w); Q.copy(f.quaternion); f.quaternion.copy(KEEP[1]).slerp(Q, w); } a.updateWorldMatrix(false, true); return true;
}
// Turn a bone in the world so that one direction becomes another.
function aim(o, from, to) { o.getWorldQuaternion(W); Q.setFromUnitVectors(from, to).multiply(W); o.parent.getWorldQuaternion(W); o.quaternion.copy(W.invert().multiply(Q)); }

// b: { at(out) -> where it is now, n: [x, z] the way it faces, lean: how far to bend over for something low that has an edge in front of it }. done: what pressing it does. False if they are at something already.
export function ask(who, b, done) {
  if (who.pushing || b.by?.pushing?.b === b) return false; const body = who.cur ? who.mode === 'walk' && !who.seat && !who.sat && !who.frozen && !(who.swim > .1) : !(who.sat > 0) && !(who.ride > .3) && !who.scoot?.on; if (!body || !who.rig) { done(); return true; }
  b.by = who; who.pushing = { b, done, t: 0, go: 0, idle: 0, s: who.calling || who.ph > .3 || who.ear > .1 ? 'L' : 'R', on: false }; return true;
}
// How far to turn past facing it so that the shoulder comes near enough; null if it stays out of reach from here.
function twist(who, t, aim) {
  const a = arm(who.rig, t.s, t.b.at(P)), L = t.b.lean || 0, tall = L ? S.y - who.rig.bones.spine.o.getWorldPosition(E).y : 0, p = at(who), h = who.cur ? who.heading : who.h, dx = S.x - p.x, dz = S.z - p.z, c = Math.cos(h), n = Math.sin(h), x = dx * c - dz * n, z = dx * n + dz * c - tall * Math.sin(L), y = S.y - tall * (1 - Math.cos(L));
  for (const f of t.f ? [t.f] : t.go > 1.2 || t.halt ? [0, .35, .7] : [0]) { const H = aim + (t.s === 'R' ? f : -f), C = Math.cos(H), K = Math.sin(H); if (Math.hypot(p.x + x * C + z * K - P.x, y - P.y, p.z - x * K + z * C - P.z) < a.all * .93) { t.f = f; return H; } } return null;
}
const at = who => who.cur || who.pos, scale = who => who.rig.root.scale.y;
// Where to stand for it, the pressing shoulder in front of the thing: the lower it is, the closer.
function stand(who, t, out) { t.b.at(T); const [x, z] = t.b.n, k = t.s === 'R' ? -.13 : .13, s = scale(who), low = 1.43 * s - (T.y - at(who).y), d = t.b.lean ? .44 : Math.max(.32, Math.min(.47, Math.sqrt(Math.max(0, (.56 * s) ** 2 - low * low)))); return out.set(T.x + x * d + k * z, 0, T.z + z * d - k * x); }
const drop = who => { who.pushing = null; if (who.cur) who.auto = null; };
// The player meets solid things on the way: after a quarter of a second without getting nearer, once around it by way of the open side, and then it is done from where they stand.
function blocked(who, t, r, dt) {
  if (t.halt || t.on) return; if (t.round > 0) { t.round -= dt; t.best = r; t.held = 0; return; } if (r < (t.best ?? 99) - .02) { t.best = r; t.held = 0; } else t.held = (t.held || 0) + dt; if (t.held < .25) return;
  const p = at(who), [x, z] = t.b.n; if (t.round === undefined && Math.hypot(p.x - T.x, p.z - T.z) > .8) { const k = Math.sign((N.x - p.x) * z - (N.z - p.z) * x) || 1; t.round = .55; t.way = [x * .75 + z * k * .66, z * .75 - x * k * .66]; } else t.halt = true;
}
// Once per frame while they are at it: where to turn and how fast to walk. Null when there is nothing to press.
export function tapping(who, dt) {
  const t = who.pushing; if (!t) return null; const p = at(who), h = who.cur ? who.heading : who.h; t.idle = 0; stand(who, t, N); const dx = N.x - p.x, dz = N.z - p.z, r = Math.hypot(dx, dz), aim = Math.atan2(p.x - T.x, p.z - T.z); let want = aim;
  if (t.on) { want = t.want; const was = t.t; t.t += dt; if (was < TOUCH && t.t >= TOUCH) { t.t = TOUCH; t.hit = true; t.done(); t.done = null; } if (t.t > END) drop(who); return { want, go: 0 }; }
  t.go += dt; if (who.cur) { blocked(who, t, r, dt); if (t.round > 0) return { want: Math.atan2(-t.way[0], -t.way[1]), go: .8, x: t.way[0], z: t.way[1], r }; } const d = Math.hypot(p.x - T.x, p.z - T.z), front = ((p.x - T.x) * t.b.n[0] + (p.z - T.z) * t.b.n[1]) / (d || 1), H = d > .3 && d < .75 && front > .55 ? twist(who, t, aim) : null, ok = H !== null; if (ok && (who.cur || t.go > 1.6 || r < .1)) want = H;
  if (who.cur) { if (ok) { t.halt = true; t.last = H; } else if (t.halt) want = t.last ?? aim; }      // once near enough the feet stay where they are
  if ((r < .1 || t.halt || ok && (who.cur || t.go > 1.6)) && Math.abs(turn(h, want)) < .12) { t.on = true; t.want = want; return { want, go: 0 }; }
  if (t.go > 4.5) { t.done(); drop(who); return { want, go: 0 }; }      // somebody or something in the way: it works all the same
  if (!who.cur && r < .4) { const k = Math.min(1, dt * .8 / r); p.x += dx * k; p.z += dz * k; return { want, go: 0 }; }      // the last bit in side steps, already facing it
  return r < .1 || t.halt || ok && who.cur ? { want, go: 0 } : { want: r < (who.cur ? .6 : .25) ? want : Math.atan2(-dx, -dz), go: Math.min(1.2, .22 + r * 1.7), x: dx / r, z: dz / r, r };
}
// After the pose of the frame. For people whose story has moved on it lets go by itself.
export function hand(who, dt) {
  const t = who.pushing; if (!t) return; if ((t.idle += dt) > .4) return drop(who); if (!t.on || !who.rig) return; const k = t.t, w = k < TOUCH ? smooth(k / .27) : 1 - smooth((k - TOUCH - .07) / .29), back = k < TOUCH ? .055 * (1 - smooth((k - .2) / (TOUCH - .2))) : .055 * smooth((k - TOUCH - .05) / .16);
  who.rig.root.updateWorldMatrix(true, true); if (t.b.lean) { const o = who.rig.bones.spine.o, h = who.cur ? who.heading : who.h, l = t.b.lean * w; aim(o, A.set(0, 1, 0), D.set(-Math.sin(h) * Math.sin(l), Math.cos(l), -Math.cos(h) * Math.sin(l))); o.updateWorldMatrix(false, true); } t.b.at(T); const to = N.set(T.x + t.b.n[0] * back, T.y, T.z + t.b.n[1] * back).clone(); if (t.miss === undefined && k > .12) { const a = arm(who.rig, t.s, T); t.miss = a.far > a.all * .985; } if (t.miss) return;
  if (!reach(who.rig, t.s, to, w)) return; if (t.hit) { t.hit = false; const f = who.rig.bones['fore' + t.s].o; f.localToWorld(B.copy(tip(who.rig, t.s))); t.gap = B.distanceTo(t.b.at(T)); }      // measured at the touch, for the tests
}
// The player: walks the last step by itself unless you steer, and turns to it. In first person there are no arms to see, so it only takes the moment.
const STEER = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
export function mine(player, dt) {
  const t = player.pushing; if (!t) return; if (player.mode !== 'walk' || player.seat) return drop(player); const steers = STEER.some(k => player.keys.has(k)) || Math.hypot(player.stick?.f || 0, player.stick?.s || 0) > .2;
  if (!player.third) { player.auto = null; t.t += dt; if (t.t > .3) { t.done?.(); drop(player); } return; }
  if (steers && t.done && Math.hypot(player.cur.x - t.b.at(T).x, player.cur.z - T.z) > 1.6) return drop(player);      // walked off: nothing pressed
  const k = tapping(player, dt); if (!player.pushing) return; player.auto = steers ? null : k.go ? { x: k.x * k.go, z: k.z * k.go } : { x: 0, z: 0 }; if (!steers || t.on) player.heading += turn(player.heading, k.want) * (1 - Math.exp(-12 * dt)); hand(player, dt);
}
