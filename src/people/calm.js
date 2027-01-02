// Meditating: sitting down cross-legged on the ground, breathing slowly, and getting up again. The legs and arms are worked out from where the feet and hands should be, so nothing sinks into the grass on the way.
import * as THREE from 'three';
import { trunkRadius } from '../world/trees.js';
import { OLD } from '../places/campus/oldtree.js';

const TREE = OLD, VIEW = [-104, -312], STEP = .26;      // the old one above the north lot, looking down the grass to the other trees and the road; how far the hips travel back while sitting down
export const DROP = .8, still = matchMedia('(prefers-reduced-motion:reduce)');      // how much lower the head ends up
const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
// Places around the trunk: the first is Paradox's own, the next two are for others. `by` is where to walk to first, beside the tree, because the path comes from behind it.
export function shade(world, heightAt) {
  const t = world.trees.reduce((a, b) => Math.hypot(a[0] - TREE[0], a[1] - TREE[1]) < Math.hypot(b[0] - TREE[0], b[1] - TREE[1]) ? a : b), R = trunkRadius(t[2]) + .47, h0 = Math.atan2(t[0] - VIEW[0], t[1] - VIEW[1]);
  return { x: t[0], z: t[1], spots: [0, 1.45, -1.45].map((a, i) => { const h = h0 + a, b = h + (i === 1 ? .75 : -.75); return lie({ x: t[0] - Math.sin(h) * R, z: t[1] - Math.cos(h) * R, h, tree: true, by: [t[0] - Math.sin(b) * 1.9, t[1] - Math.cos(b) * 1.9] }, heightAt); }) };
}
// The way over the grass, from the sidewalk to the tree: it is not drawn, but people know it.
export function treePath(world) {
  const [x, z] = shade(world, () => 0).spots[0].by; let b = null, m = 60; for (const r of world.roads) if (r.kind === 'footway' && !r.signal) for (let i = 1; i < r.pts.length; i++) { const [[ax, az], [cx, cz]] = [r.pts[i - 1], r.pts[i]], ux = cx - ax, uz = cz - az, t = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))), p = [ax + ux * t, az + uz * t], d = Math.hypot(p[0] - x, p[1] - z); if (d < m) { m = d; b = { r, i, p }; } }
  if (b) { b.r.pts = [...b.r.pts.slice(0, b.i), b.p, ...b.r.pts.slice(b.i)]; world.roads.push({ id: -900, kind: 'footway', w: 1.2, bare: true, pts: [b.p, [x, z]] }); }
}
// Paradox's other place: on the bench of the weathered table behind the NSSTC, on the side without the book, with their back to the table.
export function benchSpot(backlot, picnic) {
  const P = backlot.places.find(p => p.seats.length === 3), [a, b] = P.seats.filter(s => s.k > 1), h = a.h + Math.PI, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, S = { x, z, h, lift: .43, bench: true, fall: [0, 0], by: [x - Math.sin(h) * 1.15, z - Math.cos(h) * 1.15] };
  S.free = p => ![a, b].some(s => picnic.taken(s, p)); return S;
}
// How the ground falls away around a spot, forwards and to the side.
export function lie(s, heightAt) { const f = [-Math.sin(s.h), -Math.cos(s.h)], y = (a, b) => heightAt(s.x + f[0] * a - f[1] * b, s.z + f[1] * a + f[0] * b); s.fall = [(y(.4, 0) - y(0, 0)) / .4, (y(.2, .35) - y(.2, -.35)) / .7]; return s; }
// Where somebody is between standing, c = 0, and sitting, c = 1.
export function along(c, s, p) { const k = STEP * (1 - sm(.3, .9, c)); p.x = s.x - Math.sin(s.h) * k; p.z = s.z - Math.cos(s.h) * k; return p; }

// ---- the body. The models have no joints at the ankles and wrists: these are added the first time somebody sits down like this.
const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(), A = v(), B = v(), C = v(), D = v(), hip = v(), knee = v(), foot = v(), sho = v(), elb = v(), wri = v(), u = v(), pole = v(), palm = v(), M = new THREE.Matrix4(), q1 = q(), q2 = q(), q3 = q(), Wh = q(), Ws = q(), Wt = q(), Wl = q(), We = q(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), F = new THREE.Vector3(0, 0, -1), E = new THREE.Euler();
const SIDES = [['L', -1], ['R', 1]].map(([n, s]) => ({ s, thigh: 'thigh' + n, shin: 'shin' + n, foot: 'foot' + n, arm: 'arm' + n, fore: 'fore' + n, hand: 'hand' + n, palm: new THREE.Vector3(-s, 0, 0), knee: v() })), MIX = ['hips', 'spine', 'head', ...SIDES.flatMap(o => [o.thigh, o.shin, o.arm, o.fore])], WAS = MIX.map(q), ENDS = ['footL', 'footR', 'handL', 'handR'], NONE = [0, 0];
function joints(R) {
  const skins = []; R.root.traverse(m => { if (m.isSkinnedMesh) skins.push(m); }); const old = skins[0].skeleton, bones = [...old.bones], inv = [...old.boneInverses], done = new Set(), more = [['footL', 'shinL', .412, .345, .405], ['footR', 'shinR', .412, .345, .405], ['handL', 'foreL', .25, .215, .265], ['handR', 'foreR', .25, .215, .265]].map(([n, from, len, a, b]) => {
    const o = R.bones[from].o, i = bones.indexOf(o), N = new THREE.Bone(), J = inv[i]; N.name = n; N.position.set(0, len, 0); o.add(N); bones.push(N); inv.push(new THREE.Matrix4().makeTranslation(0, -len, 0).multiply(J)); R.bones[n] = { o: N, rest: q(), p: R.bones[from].p.clone().multiply(R.bones[from].rest) }; return { i, k: bones.length - 1, J, a, b };
  });
  for (const skin of skins) {
    const G = skin.geometry; if (!done.has(G)) { done.add(G); const P = G.attributes.position, I = G.attributes.skinIndex, W = G.attributes.skinWeight; for (const { i, k, J, a, b } of more) for (let j = 0; j < P.count; j++) {
      let s = -1, e = -1, m = 9; for (let c = 0; c < 4; c++) { const w = W.getComponent(j, c); if (w > 0 && I.getComponent(j, c) === i) s = c; else if (w < m) { m = w; e = c; } } if (s < 0) continue; const w = sm(a, b, A.fromBufferAttribute(P, j).applyMatrix4(skin.bindMatrix).applyMatrix4(J).y); if (w < .01) continue; const t = W.getComponent(j, s) + m; W.setComponent(j, s, t * (1 - w)); W.setComponent(j, e, t * w); I.setComponent(j, e, k); } I.needsUpdate = W.needsUpdate = true; }
  }
  const S = new THREE.Skeleton(bones, inv); for (const skin of skins) skin.bind(S, skin.bindMatrix); old.dispose();
  const L = n => R.bones[n].o.position.length(), dir = n => v().set(0, 1, 0).applyQuaternion(q().copy(R.bones[n].p).multiply(R.bones[n].rest)), K = { up: R.bones.hips.o.position.y, spine: R.bones.spine.o.position.y, dir: {} }; for (const o of SIDES) for (const n of [o.thigh, o.shin, o.arm, o.fore]) K.dir[n] = dir(n);
  return Object.assign(K, { thigh: L('shinR'), shin: L('footR'), arm: L('foreR'), fore: L('handR'), hip: R.bones.thighR.o.position.clone(), sho: R.bones.armR.o.position.clone(), k: R.bones.hips.o.parent.getWorldScale(v()).y, eyes: lids(skins) });
}
// Eyes shut: the eyeballs take the colour of the lids, with a dark line below. The player's eyes narrow to a line.
function lids(skins) {
  const E_ = skins.find(m => m.name.startsWith('Eyes')); if (E_) { const a = E_.geometry, b = a.clone(), P = b.attributes.position; let y = 0; for (let j = 0; j < P.count; j++) y += P.getY(j) / P.count; for (let j = 0; j < P.count; j++) P.setY(j, y - .012 + (P.getY(j) - y) * .13); return { shut: false, set: on => { E_.geometry = on ? b : a; } }; }
  const G = skins[0].geometry, P = G.attributes.position, c = G.attributes.color; if (!c) return null;
  const white = new THREE.Color(0xe9e3da), eyes = [0, 1].map(() => ({ at: v(), n: 0, r: 0 })), mine = [], lid = [0, 0, 0]; let top = 0, n = 0; for (let j = 0; j < P.count; j++) top = Math.max(top, P.getY(j));
  const ball = []; for (let j = 0; j < P.count; j++) if (P.getY(j) > top - .25 && P.getZ(j) < -.03 && Math.abs(c.getX(j) - white.r) + Math.abs(c.getY(j) - white.g) + Math.abs(c.getZ(j) - white.b) < .06) { ball.push(j); const e = eyes[+(P.getX(j) > 0)]; e.at.add(A.fromBufferAttribute(P, j)); e.n++; } if (eyes.some(e => e.n < 8)) return null;
  for (const e of eyes) e.at.divideScalar(e.n); const own = new Set(ball); for (const j of ball) { const e = eyes[+(P.getX(j) > 0)]; e.r = Math.max(e.r, A.fromBufferAttribute(P, j).distanceTo(e.at)); mine.push([j, e]); }
  for (let j = 0; j < P.count; j++) { if (own.has(j)) continue; A.fromBufferAttribute(P, j); const e = eyes[+(A.x > 0)], d = A.distanceTo(e.at), l = c.getX(j); if (d > e.r * 1.7) continue; if (d < e.r * 1.25 && l < .12 && A.y < e.at.y + e.r) mine.push([j, e]); else if (l > .15 && l < .75 && A.y > e.at.y) { lid[0] += c.getX(j); lid[1] += c.getY(j); lid[2] += c.getZ(j); n++; } } if (!n) return null;
  const L = mine.map(([j, e]) => { const k = P.getY(j) < e.at.y - e.r * .04 ? .26 : .95; return [j, c.getX(j), c.getY(j), c.getZ(j), ...lid.map(x => x / n * k)]; }); return { shut: false, set: on => { for (const l of L) c.setXYZ(l[0], ...l.slice(on ? 4 : 1, on ? 7 : 4)); c.needsUpdate = true; } };
}
const look = (e, shut) => { if (e && e.shut !== shut) { e.shut = shut; e.set(shut); } };

// The turn that takes direction d0, with r0 beside it, to d and r.
const basis = (d, r, out) => { B.copy(d).normalize(); C.copy(r).addScaledVector(B, -r.dot(B)).normalize(); return out.setFromRotationMatrix(M.makeBasis(B, C, D.crossVectors(B, C))); };
const aim = (out, d0, r0, d, r) => { basis(d0, r0, q1).invert(); return basis(d, r, out).multiply(q1); };
// Put a joint so that its part of the body is turned by W, when the part it hangs on is turned by from.
const put = (R, n, W, from) => { const b = R.bones[n]; q1.copy(from).invert().multiply(W); b.o.quaternion.copy(b.p).invert().multiply(q1).multiply(b.p).multiply(b.rest); };
// Two bones from a to b: the joint between them, out, lies towards `pole`. Leaves that sideways direction in u.
function bend(a, b, L1, L2, pole, out) { A.subVectors(b, a); const d = Math.max(Math.abs(L1 - L2) + .02, Math.min(L1 + L2 - .002, A.length())); A.normalize(); b.copy(a).addScaledVector(A, d); u.copy(pole).addScaledVector(A, -pole.dot(A)).normalize(); const x = (L1 * L1 - L2 * L2 + d * d) / (2 * d); return out.copy(a).addScaledVector(A, x).addScaledVector(u, Math.sqrt(Math.max(0, L1 * L1 - x * x))); }

// c: 0 standing to 1 seated. The body must already be in its standing pose when c is small. o: lookY, awake, talk, fall.
export function calm(R, c, t, o) {
  const K = R.calm ||= joints(R), k = K.k, B_ = R.bones, first = sm(0, .1, c); if (first < 1) for (let i = 0; i < MIX.length; i++) WAS[i].copy(B_[MIX[i]].o.quaternion);
  const down = sm(.24, .9, c), set = sm(.7, 1, c), open = sm(.25, .85, c), back = STEP * sm(.3, .9, c), air = Math.sin(t * 1.15) * set * (still.matches ? .5 : 1), lean = -.95 * Math.sin(Math.PI * Math.min(1, down * 1.02)) ** 1.2 * (1 - set * .6), wake = o.awake || 0;
  look(K.eyes, c > .97 && wake < .5); const Hy = mix(K.up + K.hip.y, .108, down) * k; R.root.position.y = Hy - (K.up + K.hip.y) * k;
  Wh.setFromAxisAngle(X, lean * .5 + .03 * set); Ws.setFromAxisAngle(X, lean + .045 * set + air * .014); put(R, 'hips', Wh, q3.identity()); put(R, 'spine', Ws, Wh); B_.spine.o.scale.set(1 + .012 * air, 1 + .006 * air, 1 + .026 * air);
  Wt.setFromEuler(E.set(lean * .35 + mix(-.24 - air * .02, .03 + (o.talk > 0 ? .035 * Math.sin(t * 3.2) : 0), Math.max(wake, 1 - set)), (o.lookY || 0) * .8, 0, 'YXZ')); put(R, 'head', Wt, Ws);
  const by = R.root.position.y + K.up * k, [ff, fs] = o.fall || NONE;
  for (const S of SIDES) {
    const { s } = S, L = s < 0, over = L ? sm(0, .19, c) : sm(.12, .31, c), z0 = (L ? -.075 : .075) * over;
    hip.copy(K.hip).multiplyScalar(k); hip.x = Math.abs(hip.x) * s; hip.applyQuaternion(Wh); hip.y += by;
    // the ankle: a step across, then still while the hips go down, then turned over on its side
    foot.set(mix(s * .097, -s * .05, over) * k, (.085 + .05 * Math.sin(Math.PI * over)) * k, mix(z0 - back, (L ? -.385 : -.262) * k, set)); foot.y = mix(foot.y, (L ? .062 : .056) * k, open) + open * (-foot.z * ff + foot.x * fs);
    pole.set(mix(s * .06, s, open), .42 * open, mix(-1, -.2, open)); bend(hip, foot, K.thigh * k, K.shin * k, pole, knee); S.knee.copy(knee); palm.copy(u);
    aim(Wt, K.dir[S.thigh], F, A.subVectors(knee, hip), palm); put(R, S.thigh, Wt, Wh); aim(Wl, K.dir[S.shin], F, A.subVectors(foot, knee), palm); put(R, S.shin, Wl, Wt);
    // toes pointed along the shin at the end, flat on the ground until then
    A.subVectors(foot, knee).normalize(); C.copy(palm).addScaledVector(A, -palm.dot(A)).normalize(); wri.copy(C).multiplyScalar(.62).addScaledVector(A, .78); elb.copy(C).multiplyScalar(.78).addScaledVector(A, -.62); wri.y = (wri.y + .02) * (1 - set) - .02; aim(We, F, Y, wri, elb); q2.identity().slerp(We, sm(.3, .85, c)); put(R, S.foot, q2, Wl);
    // the arms: hanging, then reaching forward for balance, then resting on the knees
    sho.copy(K.sho).multiplyScalar(k); sho.x = Math.abs(sho.x) * s; sho.applyQuaternion(Ws).add(A.set(0, K.spine * k, 0).applyQuaternion(Wh)); sho.y += by + .006 * air; const m1 = sm(.06, .45, c), m2 = sm(.55, .97, c);
    wri.copy(K.dir[S.arm]).multiplyScalar(K.arm * k).addScaledVector(K.dir[S.fore], K.fore * k).add(sho); wri.lerp(A.set(s * .24, sho.y - .30, sho.z - .33), m1); elb.copy(hip).addScaledVector(A.subVectors(S.knee, hip), .74); elb.y += .098 * k; wri.lerp(elb, m2);
    pole.set(s * mix(.25, .75, m2), -.25, .8); bend(sho, wri, K.arm * k, K.fore * k, pole, elb); u.negate(); aim(Wt, K.dir[S.arm], F, A.subVectors(elb, sho), u); put(R, S.arm, Wt, Ws);
    aim(Wl, K.dir[S.fore], F, A.subVectors(wri, elb), u); palm.copy(S.palm).applyQuaternion(Wl).lerp(C.set(0, -1, 0), .5 * m2).normalize(); aim(Wl, K.dir[S.fore], S.palm, A.subVectors(wri, elb), palm); put(R, S.fore, Wl, Wt);
    A.subVectors(S.knee, hip).normalize(); A.y -= .22; palm.set(0, -1, 0); aim(We, K.dir[S.fore], S.palm, A, palm); q2.copy(Wl).slerp(We, m2); put(R, S.hand, q2, Wl);
  }
  // a soft shadow where they touch the ground
  const g = R.root.parent, m = K.blob ||= blob(); if (m.parent !== g) g.add(m); m.visible = set > .02; if (m.visible) { m.position.set(0, .018 + .16 * ff, -.16); m.rotation.set(-Math.PI / 2 + Math.atan(ff), Math.atan(-fs), 0); m.scale.setScalar(.6 + .4 * set); }
  if (first < 1) for (let i = 0; i < MIX.length; i++) { const b = B_[MIX[i]].o.quaternion; q1.copy(b); b.copy(WAS[i]).slerp(q1, first); }
}
// Any other pose, from src/people/yoga.js: between a and b at k, laid over the present one by w. Everything as seen by the body, -z ahead, z added because it stands that far from the origin of the pose.
const qa = q(), qb = q(), qc = q(), va = v(), vb = v(), vc = v(), Wa = q(), at_ = v(), was2 = ENDS.map(q);
const way = ([up, face], out) => aim(out, Y, F, va.fromArray(up), vb.fromArray(face)), swing = (a, b, k, out) => { const la = a.length(), lb = b.length(); qa.setFromUnitVectors(va.copy(a).normalize(), vb.copy(b).normalize()); return out.copy(va).applyQuaternion(qb.identity().slerp(qa, k)).multiplyScalar(la + (lb - la) * k); }, blend = (a, b, k, out) => out.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
export function figure(R, { a, b, k, w, z, y, t, sway }) {
  const K = R.calm ||= joints(R), s_ = K.k, B_ = R.bones, air = Math.sin(t * 1.5); for (let i = 0; i < MIX.length; i++) WAS[i].copy(B_[MIX[i]].o.quaternion); look(K.eyes, false); if (K.blob) K.blob.visible = false;
  const turnTo = (n, out) => { way(a[n], out); way(b[n], qc); return out.slerp(qc, k); }; turnTo('pel', Wh); turnTo('chest', Ws); turnTo('head', Wt); if (sway) { q3.setFromAxisAngle(F, Math.sin(t * 2.3) * .018 * sway + Math.sin(t * 3.7) * .008 * sway); Wh.premultiply(q3); Ws.premultiply(q3); }
  const H = blend(a.hip, b.hip, k, v()); H.z += z; H.y += y;
  // where the ankles are; a foot that moves on the ground is lifted a little, one after the other if it goes far
  const feet = SIDES.map((S, i) => { const p = a.feet[i], n = b.feet[i], far = Math.hypot(p.p[0] - n.p[0], p.p[1] - n.p[1], p.p[2] - n.p[2]), both = Math.hypot(a.feet[1 - i].p[2] - b.feet[1 - i].p[2]) > .5 && far > .5, e = both ? sm(i ? .35 : 0, i ? 1 : .65, k) : k, o = blend(p.p, n.p, e, v()); o.z += z; o.y += y + (far > .12 && Math.max(p.p[1], n.p[1]) < .2 ? Math.sin(Math.PI * e) * Math.min(.12, far * .16) : 0); return { o, e }; });
  // the hips come along where a leg would be too short
  for (let r = 0; r < 3; r++) for (const [i, S] of SIDES.entries()) { hip.copy(K.hip).multiplyScalar(s_); hip.x = Math.abs(hip.x) * S.s; hip.applyQuaternion(Wh).add(H); A.subVectors(feet[i].o, hip); const m = (K.thigh + K.shin) * s_ * .998, l = A.length(); if (l > m) H.addScaledVector(A, (l - m) / l); }
  R.root.position.lerpVectors(D.set(0, 0, 0), C.set(H.x, H.y - K.up * s_, H.z), w); put(R, 'hips', Wh, q3.identity()); put(R, 'spine', Ws, Wh); put(R, 'head', Wt, Ws); B_.spine.o.scale.set(1 + .008 * air, 1 + .004 * air, 1 + .018 * air);
  for (const [i, S] of SIDES.entries()) {
    const { s } = S; hip.copy(K.hip).multiplyScalar(s_); hip.x = Math.abs(hip.x) * s; hip.applyQuaternion(Wh).add(H); foot.copy(feet[i].o); blend(a.knee[i], b.knee[i], k, pole); if (pole.lengthSq() < .01) pole.set(0, 0, -1); bend(hip, foot, K.thigh * s_, K.shin * s_, pole, knee); palm.copy(u);
    aim(Wa, K.dir[S.thigh], F, A.subVectors(knee, hip), palm); put(R, S.thigh, Wa, Wh); aim(Wl, K.dir[S.shin], F, A.subVectors(foot, knee), palm); put(R, S.shin, Wl, Wa); aim(We, F, Y, va.fromArray(a.feet[i].toe), vb.fromArray(a.feet[i].up)); aim(qc, F, Y, va.fromArray(b.feet[i].toe), vb.fromArray(b.feet[i].up)); We.slerp(qc, feet[i].e); put(R, S.foot, We, Wl);
    // the hand: a place on the ground, a direction from the shoulder, or a place before the chest
    sho.copy(K.sho).multiplyScalar(s_); sho.x = Math.abs(sho.x) * s; sho.applyQuaternion(Ws).add(A.set(0, K.spine * s_, 0).applyQuaternion(Wh)).add(H); at_.set(0, K.spine * s_, 0).applyQuaternion(Wh).add(H).add(A.set(0, K.sho.y * s_, 0).applyQuaternion(Ws)); const long = (K.arm + K.fore) * s_ * .985, rel = (h, W, out) => h.p ? out.fromArray(h.p).add(A.set(0, y, z)).sub(sho) : h.c ? out.fromArray(h.c).applyQuaternion(W).add(at_).sub(sho) : out.fromArray(h.d).normalize().multiplyScalar(long);
    const p = a.arms[i], n = b.arms[i]; rel(p, Ws, vc); rel(n, Ws, wri); if (p.p && n.p) vc.lerp(wri, k); else swing(vc, D.copy(wri), k, vc); wri.copy(sho).add(vc); blend(p.pole, n.pole, k, pole); if (pole.lengthSq() < .01) pole.set(0, 0, 1); bend(sho, wri, K.arm * s_, K.fore * s_, pole, elb); u.negate(); aim(Wa, K.dir[S.arm], F, A.subVectors(elb, sho), u); put(R, S.arm, Wa, Ws);
    // the palm: as asked for, or towards the body in line with the arm
    const ref = v().copy(u), arm_ = v().subVectors(wri, elb), hold = (h, out) => { const f = h.f ? va.fromArray(h.f) : va.copy(arm_); if (h.n) return aim(out, K.dir[S.fore], S.palm, f, vb.fromArray(h.n)); return aim(out, K.dir[S.fore], F, f, vb.copy(ref)); }; hold(p, We); hold(n, qc); We.slerp(qc, k); aim(Wl, K.dir[S.fore], F, arm_, ref); palm.copy(S.palm).applyQuaternion(Wl).lerp(C.copy(S.palm).applyQuaternion(We), .55).normalize(); aim(Wl, K.dir[S.fore], S.palm, arm_, palm); put(R, S.fore, Wl, Wa); put(R, S.hand, We, Wl);
  }
  if (w < 1) { for (let i = 0; i < MIX.length; i++) { const o = B_[MIX[i]].o.quaternion; q1.copy(o); o.copy(WAS[i]).slerp(q1, w); } for (let i = 0; i < ENDS.length; i++) { const o = B_[ENDS[i]].o.quaternion; was2[i].copy(o); o.identity().slerp(was2[i], w); } }
}
let G_, M_; const blob = () => { G_ ||= new THREE.PlaneGeometry(1.25, 1); M_ ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 vP;void main(){vP=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vP;void main(){gl_FragColor=vec4(.01,.02,.01,.62*smoothstep(1.,.25,length(vP)));}' }); return new THREE.Mesh(G_, M_); };
// On their feet again: everything back to how the other poses expect it.
export function upright(R) { const K = R?.calm; if (!K) return; if (K.blob) K.blob.visible = false; look(K.eyes, false); R.root.position.y = 0; R.bones.spine.o.scale.set(1, 1, 1); for (const n of ENDS) R.bones[n].o.quaternion.identity(); }

// A few small stars that drift around him while he sits, wider with every breath. One draw call, and only while somebody is near enough to see them.
export class Motes {
  constructor(n = 34) {
    const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3), b = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 3] = i * 2.4; a[i * 3 + 1] = .12 + 1.35 * ((i * .618) % 1); a[i * 3 + 2] = .5 + .4 * ((i * .377 + .2) % 1); b[i * 2] = (i * .731) % 1; b[i * 2 + 1] = i % 5 === 0 ? 1.7 : 1; }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('aStar', new THREE.BufferAttribute(b, 2)); this.u = { uT: { value: 0 }, uOn: { value: 0 }, uAir: { value: 0 }, uPx: { value: 1 } };
    this.o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: 'attribute vec2 aStar;uniform float uT,uAir,uPx;varying float vA;varying vec3 vC;void main(){float a=position.x+uT*(.035+.05*aStar.x),r=position.z*(1.+.05*uAir);vec3 p=vec3(sin(a)*r,position.y+.05*sin(uT*.31+aStar.x*40.),cos(a)*r);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(uPx*.028*aStar.y/-m.z,1.5,15.);vA=(.55+.45*sin(uT*(.5+aStar.x)+aStar.x*40.))*smoothstep(38.,14.,-m.z);vC=mix(vec3(.66,.80,1.),vec3(1.,.86,.62),aStar.x);}',
      fragmentShader: 'uniform float uOn;varying float vA;varying vec3 vC;void main(){vec2 q=gl_PointCoord*2.-1.;float d=length(q),c=max(0.,1.-abs(q.x)*7.)*max(0.,1.-abs(q.y))+max(0.,1.-abs(q.y)*7.)*max(0.,1.-abs(q.x)),k=smoothstep(.42,.05,d)+.5*c;if(k<.02)discard;gl_FragColor=vec4(mix(vC,vec3(1.),smoothstep(.3,0.,d)),min(1.,k)*vA*uOn);}' })); this.o.frustumCulled = false; this.o.visible = false; this.o.onBeforeRender = r => { this.u.uPx.value = r.domElement.height; };
  }
  set(g, on, t) { const { o, u } = this; o.visible = on > .01; if (!o.visible) return; if (o.parent !== g) g.add(o); u.uT.value = still.matches ? 0 : t % 3600; u.uAir.value = still.matches ? 0 : Math.sin(t * 1.15); u.uOn.value = on * .9; }
}
