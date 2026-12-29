// Getting into a parked car and driving it. The car is moved by simple rules, one step at a time: it rolls along its heading, is pushed out of anything solid, and goes back to where it was if that does not help, so it never ends up inside something.
import { tyreAt } from './bumps.js';
import { sit } from './sit.js';
import { Doors } from './doors.js';
import { comeIn, goOut, near, work, shape, stride } from './climb.js';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Fleet, specOf } from './traffic.js';
import { bake } from './lean.js';
import * as tone from './tone.js';
const R = RAPIER, turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (r, dt) => 1 - Math.exp(-r * dt), pick = a => a[Math.floor(Math.random() * a.length)], $ = id => document.getElementById(id);
const TOP = 14, FAST = 25, GRASS = 6.5, BACK = 4.5, UP0 = { x: 0, y: 0, z: 0, w: 1 };      // metres per second: 50 km/h, 23 on grass, 16 in reverse
const LOOKS = { model3: 'electric sedan', modely: 'electric SUV', cx5: 'SUV', rav4: 'SUV', explorer: 'SUV', f150: 'pickup', sierra: 'pickup' }, TINT = [['white', 0xeeeeec], ['black', 0x101215], ['silver', 0xa3a8ad], ['gray', 0x565b61], ['blue', 0x24406e], ['red', 0x8a1620], ['green', 0x5a6650], ['light blue', 0x9fa9b3]];
const colorName = h => { const c = x => [x >> 16, x >> 8 & 255, x & 255], a = c(h); return TINT.reduce((b, t) => { const q = c(t[1]), d = Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]); return d < b[1] ? [t[0], d] : b; }, ['', 1e9])[0]; };
export const carName = c => `${colorName(c.color)} ${LOOKS[c.kind] || 'sedan'}`, electric = c => c.kind === 'model3' || c.kind === 'modely';
// foot and top edge of the windscreen, for the cabin: z, y, z, y
const CAB = { model3: [-1.28, .95, -.32, 1.41], modely: [-1.36, 1.03, -.42, 1.58], accord: [-1, .95, -.05, 1.43], accord07: [-1.12, .95, -.18, 1.43], camry: [-1.06, .94, -.1, 1.42], cx5: [-1.1, 1.07, -.28, 1.64], rav4: [-1.08, 1.09, -.34, 1.66], f150: [-1.42, 1.32, -.7, 1.91], sierra: [-1.46, 1.46, -.74, 2.04], explorer: [-1.2, 1.13, -.42, 1.75] };
const STEP = .17, CLOSED = [[-121, -143, -105.5, -132]];      // stairs, ramps and stoops are higher than this; and paved ground that is not for cars: the porch at the NSSTC front doors (x, z to x, z)
const HEY = ['Hey!', 'Okay, okay!', 'I’m moving, I’m moving.', 'Nice horn.', 'Whoa!', 'Good morning to you too.'];

export class Drive {
  shapes = R;
  tilt(pitch, h, roll) { return (this.tq ||= new THREE.Quaternion()).setFromEuler((this.te ||= new THREE.Euler(0, 0, 0, 'YXZ')).set(pitch, h, roll)); }
  constructor(o) {
    Object.assign(this, o); this.car = null; for (const e of ['keyup', 'blur']) addEventListener(e, k => { if (e === 'blur' || k.code === 'KeyH') { this.unhorn?.(); this.unhorn = null; } }); this.rigs = new Map(); this.left = new Set(); this.shade = 0; this.x = this.y = this.z = this.h = this.u = this.w = 0; this.at = -1e4; const W = this.physics.world;
    this.body = W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -80, 0)); this.hull = W.createCollider(R.ColliderDesc.cuboid(.9, .55, 2.3).setTranslation(0, .9, 0), this.body); this.traffic.others = []; this.cols = new Set(this.traffic.parked.map(c => c.col.handle));
    this.M = new THREE.Object3D(); this.M.rotation.order = 'YXZ'; this.Q = new THREE.Object3D(); this.Q.rotation.order = 'YXZ'; this.M.add(this.Q); this.ray = new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); this.beams(); this.cut = new THREE.Plane(new THREE.Vector3(0, 0, 1), 1e6); this.renderer.localClippingEnabled = true;
  }
  get on() { return !!this.car; }
  spec(k) { return specOf(k); }
  // Where somebody sits, seen from the middle of the car: k -1 behind the wheel, 1 beside it.
  seat(k) { const [, yb, zt] = CAB[this.car.kind]; return { x: k * this.s.W * .195, y: .46 + yb - .95, z: zt + .38 }; }
  // Windows to look through, while people are drawn inside.
  glaze(on) { const m = this.rig?.glass; if (m && m.transparent !== on) Object.assign(m, { transparent: on, opacity: on ? .34 : 1, depthWrite: !on, needsUpdate: true }); }
  bang(v) { tone.thud(v); }
  // ---- the parked cars
  // How far p is from the side of a car, and the nearest point on it.
  gap(c, p) { const s = specOf(c.kind), S = Math.sin(c.h), C = Math.cos(c.h), x = p.x - c.x, z = p.z - c.z, a = clamp(x * C - z * S, -s.W / 2, s.W / 2), b = clamp(x * S + z * C, -s.L / 2, s.L / 2), X = c.x + a * C + b * S, Z = c.z - a * S + b * C; return { d: Math.hypot(p.x - X, p.z - Z), x: X, z: Z }; }
  near(p) {
    if (this.on || this.fading || this.soon || this.player.seat) return null; let b = null, m = 1.25; const look = c => { if (Math.abs(c.x - p.x) > 5 || Math.abs(c.z - p.z) > 5 || Math.abs((c.y ?? this.terrain.heightAt(c.x, c.z)) - p.y) > 1.6 || c.kind === 'police' || c.kind === 'parking' || this.rides?.rolling(c)) return; const g = this.gap(c, p); if (g.d < m) { m = g.d; b = { c, g }; } };
    for (const c of this.traffic.parked) look(c); if (this.commuter.on && this.commuter.state === 'parked') look(this.commuter); return b;
  }
  // What O offers beside a car.
  actions(p) {
    const n = this.near(p); if (!n) return null; const { c, g } = n, own = c.owner || c === this.commuter && c.person?.name, name = own ? `${own}’s Tesla` : carName(c), y = p.y + .8, o = { title: name[0].toUpperCase() + name.slice(1), at: { x: g.x, y, z: g.z }, top: { x: c.x, y, z: c.z }, r: 2.3 }, ride = this.rides?.offer(c, o); if (ride) return ride;
    if (this.locks && !this.locks.open(c)) { const q = this.locks.who(c); return { ...o, actions: this.locks.actions(c, q.on && !q.hidden && !q.leaving && !q.aboard && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < 14, () => this.ask(q, c)) }; }
    return { ...o, hint: name + ': drive, sit inside', actions: [{ label: 'Drive', run: () => this.enter(c) }, ...this.party(p, c), { label: 'Full Self-Driving (FSD)', when: () => !!this.fsd, run: () => { this.enter(c); this.fsd.start = !!this.fading; } }, { label: 'Sit inside', run: () => this.enter(c, true) }, { label: 'Honk', run: () => this.honk(c) }] };
  }
  ask(q, c) { q.say(pick(['Sure, take it. Bring it back in one piece.', 'Okay, but no racing. I know where you park.', 'Go ahead. It drives itself, mostly. Well, no. You drive it.']), 3); q.wave = 1.6; if (this.locks) this.locks.give(c); else this.lent = true; this.soon = { t: 1.3, c }; }
  say(t, s = 4) { this.note = t; this.noteLeft = s; }
  honk(at = this, held) { if (this.beep > 0) return; this.beep = .5; this.unhorn?.(); const kind = (at.kind ? at : this.car).kind, stop = this.unhorn = tone.horn(Math.hypot(at.x - this.player.pos.x, at.z - this.player.pos.z), kind === 'f150' || kind === 'sierra' ? 1 : ['explorer', 'rav4', 'cx5'].includes(kind) ? .6 : .3); if (!held) setTimeout(() => stop?.(), 420); let n = 0; for (const q of this.people.all) if (q.on && !q.hidden && !q.inn && !q.aboard && !q.talking && Math.hypot(q.pos.x - at.x, q.pos.z - at.z) < 9) { q.peek = 1.6; if (n++ < 1) q.say(pick(HEY), 1.8); } }
  // ---- in and out
  fade(f) { this.fading = f; this.player.frozen = true; this.player.keys.clear(); $('fade').classList.add('on'); this.shade = .24; }
  enter(c, inside) { if (this.on || this.fading) return; const P = this.player; if (this.people.talk) this.people.stop('Drive safely.'); this.guide.stop(); P.setMode('walk'); const a = P.pos.x - c.x, b = P.pos.z - c.z, x = a * Math.cos(c.h) - b * Math.sin(c.h), at = { x: P.pos.x, z: P.pos.z }, go = () => { this.take(c, inside); comeIn(this, this.me, at); this.first = inside; if (this.me.k < 1) P.third = true; }; if (x < -.6) return go(); this.fade(() => { const g = this.traffic.pose(c.x, c.z, c.h, c.kind), w = specOf(c.kind).W / 2 + .8; at.x = c.x - Math.cos(c.h) * w; at.z = c.z + Math.sin(c.h) * w; go(); }); }
  // The car itself, for whoever drives it: src/owner.js does this for others.
  load(c) {
    const s = this.s = specOf(c.kind), mine = c === this.commuter; this.car = c; this.charger?.leave(c); this.halfW = s.W / 2; this.halfL = s.L / 2;
    if (mine) { c.state = 'lent'; c.body.setTranslation({ x: 0, y: -80, z: 0 }, true); this.rig = c.fleet; } else { this.vanish(c); c.col.setEnabled(false); this.rig = this.fleet(c); }
    { const G = this.rig, [zb, yb] = CAB[c.kind]; G.doors ||= new Doors(this.scene, G, c.kind, yb, .32 + yb - .95, zb); G.doors.paint(c.color); G.doors.show(true); G.doors.shut(); this.doors = G.doors; for (const m of G.doors.mats) m.clippingPlanes ??= [this.cut]; }
    for (const m of this.rig.sets[c.kind]) m.material.clippingPlanes ??= [this.cut];      // from the driver's seat only the part ahead of the windscreen is drawn
    const f = this.traffic.pose(c.x, c.z, c.h, c.kind); Object.assign(this, { x: c.x, y: c.y ?? f.y, z: c.z, h: c.h, pitch: c.pitch ?? f.pitch, roll: c.roll || 0, u: 0, w: 0, vy: 0, steer: 0, spin: c.spin || 0, dip: 0, dipV: 0, sway: 0, stuck: 0, quiet: 0, leaving: false, halt: false, age: 0, calm: 0, gas: 0, brakes: false, free: false, up: [0, 0, 0, 0] }); this.box = new R.Cuboid(this.halfW - .03, .45, this.halfL - .03); this.hull.setShape(new R.Cuboid(this.halfW, .55, this.halfL)); this.move(true); this.old = this.pose(); this.trail = [this.pose()]; this.mark = null; this.seen = undefined; this.cabin(c.kind);
  }
  take(c, inside) {
    const P = this.player; this.load(c); this.me = { seat: this.host ? 1 : -1 }; this.first = false; this.stepping = null;
    this.was = { third: P.third, pitch: P.pitch }; P.wheel = this; P.third = !inside; P.pitch = inside ? -.06 : -.17; P.yaw = this.set = this.h; this.glaze(true); P.vel.set(0, 0, 0); this.physics.capsule.setEnabled(false); this.boom = undefined; this.eyeY = undefined; P.onMode?.('drive'); document.body.classList.add('driving'); $('jump').textContent = 'Brake';
    this.sound = tone.engine(electric(c)); this.at = performance.now(); this.left.delete(c); this.marks();
  }
  out() {
    if (!this.on || this.fading) return; if (Math.abs(this.u) > .4) { this.leaving = true; return; } this.leaving = false; if (this.climbing) return; const s = this.exit(); if (!s) return this.rescue(); const slow = f => { goOut(this, this.me, s); if (!this.me.spot) { tone.thud(.5); return this.fade(f); } this.player.third = true; for (const q of this.rides?.along || []) goOut(this, q.aboard, this.exit(q.aboard.seat)); this.stepping = f; this.slow = 6; this.climbing = true; }; slow(() => { const t = this.fsd?.left(); this.drop(); const y = this.y; this.player.place(s.x, s.z, s.h); this.player.level(this.floor(s.x, s.z, y)); this.player.pitch = this.was.pitch; if (t) this.walk?.(t); });
  }
  // Wedged in, with no way forward, back or out: the car goes back along its own track to the last place with room.
  trace(dt, f) {
    const T = this.trail, l = T.at(-1); if (this.free && Math.abs(this.pitch) < .2 && Math.abs(this.roll) < .2 && (!l || Math.hypot(l.x - this.x, l.z - this.z) > 2.5)) { T.push(this.pose()); if (T.length > 14) T.splice(1, 1); }      // the first one, where it was parked, stays
    const m = this.mark; if (!m || Math.hypot(m.x - this.x, m.z - this.z) > .5 || this.halt) this.mark = { x: this.x, z: this.z, f: 0, b: 0 }; else if (f > .3) m.f += dt; else if (f < -.3) m.b += dt; if (this.mark.f > 1.1 && this.mark.b > 1.1 && !this.fading) this.rescue();
  }
  rescue() { this.fade(() => { for (let i = this.trail.length; i--;) { const p = this.trail[i]; if (i && Math.hypot(p.x - this.x, p.z - this.z) < 4.5) continue; const y = this.y, was = this.pose(); Object.assign(this, p); if (!this.touching(p.x, p.z, p.h).length || !i) { this.trail.length = i + 1; break; } Object.assign(this, was, { y }); } Object.assign(this, { u: 0, w: 0, vy: 0, steer: 0, mark: null, free: false, leaving: false, boom: undefined, eyeY: undefined }); this.old = this.pose(); this.player.yaw = this.set = this.seen = this.h; this.move(true); this.say('Stuck. The car is back where there is room.'); }); }
  // A spot to stand on: beside the driver's door, the other side, behind, in front, or a few steps further. Dry, level with the car, with nothing between it and the car.
  exit(side = this.host ? 1 : -1) {
    const W = this.halfW + .48, L = this.halfL + .5, T = this.terrain, near = [[-W, -.1], [-W, .7], [W, -.1], [W, .7], [-W, -1.2], [-W, 1.7], [W, -1.2], [W, 1.7], [0, L], [-.7, L], [.7, L], [0, -L], [.7, -L], [-.7, -L]], far = [1, 2, 3.2].flatMap(r => [-1.57, 1.57, -2.3, 2.3, 3.14, -.8, .8, 0].map(a => [Math.sin(a) * (W + r), -Math.cos(a) * (L + r)]));
    this.cap ||= new R.Capsule(.5, .3); this.ball ||= new R.Ball(.2);
    for (const [a_, b] of [...near, ...far]) { const a = -side * a_, [x, z] = this.world(a, b), y = T.floorAt(x, z, this.y + .8); if (Math.abs(y - this.y) > .9 || this.physics.lakeAt(x, z) || this.outside(x, z)) continue; const g = this.floor(x, z, this.y); if (g - y > .35 || this.solid(this.cap, { x, y: g + .87, z }, UP0)) continue;
      const from = { x: this.x, y: this.y + 1, z: this.z }, d = Math.hypot(x - this.x, z - this.z), h = this.physics.world.castShape(from, UP0, { x: (x - this.x) / d, y: 0, z: (z - this.z) / d }, this.ball, 0, d, true, R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, this.body, c => this.counts(c)); if (h) continue;
      return { x, z, h: a < -.5 || a > .5 ? this.h : Math.atan2(x - this.x, z - this.z) + Math.PI }; } return null;
  }
  // Leaves the car where it stands and hands the player back. Also when the map takes you elsewhere.
  drop() {
    const P = this.player, H = this.host; if (!this.car) return; this.rides?.letOut(); this.glaze(false); this.unload(); this.host = null; if (P.rig) { P.rig.root.position.y = 0; P.rig.bones.head.o.scale.setScalar(1); } P.wheel = null; P.third = this.was.third; P.speed = 0; P.boom = P.eyeY = undefined; P.heading = P.yaw; this.physics.capsule.setEnabled(true); P.onMode?.(P.mode); document.body.classList.remove('driving'); $('jump').textContent = 'Jump'; this.sound?.stop(); this.sound = null; this.at = performance.now(); this.hud = ''; H?.left();
  }
  unload() {
    const c = this.car; if (!c) return; this.u = this.w = 0; this.roll ||= 0; const mine = c === this.commuter; Object.assign(c, { x: this.x, y: this.y, z: this.z, h: this.h, pitch: this.pitch, roll: this.roll, spin: this.spin }); this.sway = this.dip = this.lean = 0; this.draw(this.pose());
    if (mine) { c.state = 'parked'; c.v = 0; c.old = null; c.body.setTranslation({ x: c.x, y: c.y, z: c.z }, true); const b = c.bay; c.astray = Math.hypot(c.x - b.x, c.z - b.z) > .9 || Math.abs(Math.sin(c.h - b.h)) > .2 || Math.cos(c.h - b.h) < 0; } else { this.settle(c); this.rig.show(false); this.doors?.show(false); }
    this.body.setTranslation({ x: 0, y: -80, z: 0 }, true); if (mine || c.moved || Math.hypot(c.x - (c.x0 ?? c.x), c.z - (c.z0 ?? c.z)) > .3) this.left.add(c); this.car = null; if (this.inner) this.inner.visible = false; this.light.visible = false; this.guide.cells = null; this.marks();
  }
  // The rows of parked cars are drawn from one list per part: take a car out of it, and put it back wherever it was left.
  rows(c) { const lot = this.traffic.lots.find(f => f.cars.includes(c)), out = []; lot.sets[c.kind].forEach((m, i) => out.push([m, c.i, 'sets', i])); lot.wheels.forEach((m, i) => { for (let k = 0; k < 4; k++) out.push([m, c.n * 4 + k, 'wheels', i, k]); }); return out.map(r => [this.parked.rows.find(q => q.m === r[0]), ...r.slice(1)]); }
  vanish(c) { c.x0 ??= c.x; c.z0 ??= c.z; const none = new Float32Array(16); none[12] = 1e6; for (const [r, i] of this.rows(c)) r.mat.set(none, i * 16); this.parked.x = undefined; }
  settle(c) {
    for (const [r, i, part, j, k = 0] of this.rows(c)) { const m = part === 'sets' ? this.rig.sets[c.kind][j] : this.rig.wheels[j]; r.mat.set(m.instanceMatrix.array.subarray(k * 16, k * 16 + 16), i * 16); }
    this.parked.x = undefined; c.moved = true; this.M.position.set(c.x, c.y, c.z); this.M.rotation.set(c.pitch, c.h, c.roll); c.col.setTranslation(new THREE.Vector3(0, .85, 0).applyEuler(this.M.rotation).add(this.M.position)); c.col.setRotation(new THREE.Quaternion().setFromEuler(this.M.rotation)); c.col.setEnabled(true);
  }
  // One full model for each kind of car, kept for the next time.
  fleet(c) { let f = this.rigs.get(c.kind); if (!f) { f = new Fleet(this.scene, [{ kind: c.kind, color: c.color }]); f.show = on => { for (const m of [...f.sets[c.kind], ...f.wheels]) m.visible = on; }; f.paint = h => { const m = f.sets[c.kind].find(m => m.instanceColor); m.setColorAt(0, new THREE.Color(h)); m.instanceColor.needsUpdate = true; }; if (this.touch) f.wheels.forEach(m => m.castShadow = false); this.rigs.set(c.kind, f); } f.paint(c.color); f.show(true); return f; }
  // ---- the rules of the road
  world(a, b, x = this.x, z = this.z, h = this.h) { const S = Math.sin(h), C = Math.cos(h); return [x + a * C + b * S, z - a * S + b * C]; }      // a to the right, b to the back
  counts(c) { return c.shapeType() !== R.ShapeType.HeightField && !this.physics.folk.has(c.handle); }
  solid(shape, p, q, still) { let hit = false; this.physics.world.intersectionsWithShape(p, q, shape, () => { hit = true; return false; }, (still ? R.QueryFilterFlags.ONLY_FIXED : R.QueryFilterFlags.EXCLUDE_DYNAMIC) | R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, this.body, c => this.counts(c)); return hit; }
  outside(x, z) { return !this.terrain.inside(x, z, 5); }
  closed(x, z) { return CLOSED.some(([a, b, c, d]) => x > a && x < c && z > b && z < d) || this.floor(x, z, this.y) > this.terrain.floorAt(x, z, this.y + .6) + STEP; }
  wet(x, z) { const l = this.physics.lakeAt(x, z); return l ? l.depthAt(x, z) : 0; }
  // The ground under a wheel: the land, the bridge, or anything low enough to roll onto.
  floor(x, z, y) { const T = this.terrain, g = T.floorAt(x, z, y + .6); Object.assign(this.ray.origin, { x, y: y + 1, z }); const h = this.physics.world.castRay(this.ray, 1 + Math.max(0, y - g), true, R.QueryFilterFlags.ONLY_FIXED | R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, undefined, c => this.counts(c) && !this.cols.has(c.handle) && !this.physics.soft.has(c.handle)), t = h ? y + 1 - h.timeOfImpact : -99; return t > g && t < y + .34 ? t : g; }
  get corners() { const W = this.halfW + .15, L = this.halfL + .15; return [[-W, -L], [W, -L], [-W, L], [W, L], [-W, 0], [W, 0]]; }
  // Everything solid at this place: the way out of each thing, and how deep it is in.
  touching(x, z, h) {
    const c = { x, y: this.y + .92, z }, q = this.quat ||= new THREE.Quaternion(), E = this.eul ||= new THREE.Euler(0, 0, 0, 'YXZ'), out = []; q.setFromEuler(E.set(this.pitch, h, this.roll)); this.physics.world.intersectionsWithShape(c, q, this.box, o => { out.push(o); return true; }, R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, this.body, o => this.counts(o));
    const L = []; for (const o of out) { const k = o.contactShape(this.box, c, q, .01); if (!k || k.distance > -.004) continue; let { x: nx, z: nz } = k.normal1; const n = Math.hypot(nx, nz); if (n < .5) continue; nx /= n; nz /= n; L.push({ nx, nz, d: -k.distance, px: k.point2.x - x, pz: k.point2.z - z, o }); }
    for (const [a, b] of this.corners) { const [X, Z] = this.world(a, b, x, z, h), d = this.wet(X, Z); if (d > (this.terrain.paved(X, Z) ? .5 : .1)) { let nx = 0, nz = 0; for (let i = 0; i < 8; i++) { const s = Math.sin(i * .785), k = Math.cos(i * .785), e = Math.max(-.5, this.physics.lakeAt(X + s, Z + k)?.depthAt(X + s, Z + k) ?? -.5); nx -= s * e; nz -= k * e; } const n = Math.hypot(nx, nz) || 1; L.push({ nx: nx / n, nz: nz / n, d: .06, px: X - x, pz: Z - z, lake: true }); } else if (this.outside(X, Z)) { const T = this.terrain, n = (a, b) => +T.inside(X + a, Z + b, 5), dx = n(6, 0) - n(-6, 0), dz = n(0, 6) - n(0, -6), side = !!dx; L.push({ nx: dx, nz: side ? 0 : dz, d: .1, px: 0, pz: 0, lake: true }); } else if (this.closed(X, Z) || this.indoors.room(X, Z, this.y + .4) && this.y < 8) L.push({ nx: (x - X) / this.halfL, nz: (z - Z) / this.halfL, d: .06, px: 0, pz: 0, lake: true }); } return L;
  }
  pose() { return { x: this.x, y: this.y, z: this.z, h: this.h, pitch: this.pitch, roll: this.roll, spin: this.spin, steer: this.steer }; }
  step(dt) {
    this.old = this.pose(); const P = this.player, s = this.s, auto = this.fsd?.on && !this.fading, i = auto ? this.fsd.input(dt) : this.host ? { f: 0, s: 0, jump: 1 } : P.input(), away = this.fading || this.climbing || !i.auto && (P.frozen || this.busy() || this.leaving), f = away ? 0 : clamp(i.f, -1, 1), t = away ? 0 : clamp(i.s, -1, 1), hand = away || !!i.jump, T = this.terrain; let { u, w } = this; this.age += dt;
    const [ax, az] = this.world(0, -s.wb / 2), [bx, bz] = this.world(0, s.wb / 2), paved = T.paved(ax, az) || T.paved(bx, bz), own = auto && i.auto && paved, top = own ? FAST : (paved ? TOP : GRASS) * (f > 0 && f < 1 ? .35 + .65 * f : 1), sign = Math.sign(u); this.paved = paved; this.gas = 0; this.brakes = false;
    // pedals: forward, and back for the brake first and then for reverse
    if (f > .05) { if (u < -.2) { u += 7 * dt; this.brakes = true; } else if (u < top) { u += 4.3 * (own ? f : Math.min(1, .3 + f)) * (1 - (u / top) ** 2 * .92) * dt; this.gas = f; } } else if (f < -.05) { if (u > .2) { u = Math.max(0, u - 8 * -f * dt); this.brakes = true; } else if (u > -BACK * -f) { u -= 2.6 * dt; this.gas = -f * .7; } }
    const drag = (f ? .1 : .7) + .012 * Math.abs(u) + (Math.abs(u) > top ? 3.2 : 0) + (hand ? 6.8 : 0); if (hand) this.brakes = true; u -= Math.sign(u) * Math.min(Math.abs(u), drag * dt);
    const hill = 9.81 * Math.sin(this.pitch); if (Math.abs(u) > .15 || f && !hand) u -= hill * dt; else if (!f || hand) u = 0;
    // people first: brake for whoever is in the way, and let them step aside
    const dir = Math.abs(u) > .05 ? Math.sign(u) : Math.sign(f), room = dir ? this.ahead(dir, u, dt) : 1e3; this.halt = room < .9; if (dir && room < 40) { const v = Math.abs(u), max = Math.sqrt(Math.max(0, 2 * 7.5 * (room - .7))); if (v > max) { u = dir * Math.max(max, v - 12 * dt); if (room < .55) u = 0; this.brakes = true; } }
    // steering: full lock in a car park, a few degrees at speed
    const max = Math.min(.6, Math.atan(s.wb * (paved ? 5.2 : 3.6) / (u * u + .1))); this.steer += (-t * max - this.steer) * ease(t ? 5 : 8, dt); const slide = hand && !away && Math.abs(u) > 3; let r = u * Math.tan(this.steer) / s.wb * (slide ? 1.5 : 1);
    const S0 = Math.sin(this.h), C0 = Math.cos(this.h); let vx = -S0 * u + C0 * w, vz = -C0 * u - S0 * w, h = this.h + r * dt; { const S = Math.sin(h), C = Math.cos(h); u = -vx * S - vz * C; w = (vx * C - vz * S) * Math.exp(-(slide ? 1.6 : paved ? 13 : 6) * dt); vx = -S * u + C * w; vz = -C * u - S * w; }
    // solid things: try the new place, slide along whatever is there, or stay. A push onwards from something that stands still would let it out on the far side of a thin wall, so that counts as blocked
    let x = this.x + vx * dt, z = this.z + vz * dt, hit = 0, L; const mx = vx * dt, mz = vz * dt; let clear = false, wrong = false; for (let n = 0; n < 5; n++) { L = this.touching(x, z, h); if (!L.length) { clear = true; break; } if (this.free && L.some(k => k.o && !k.o.parent() && k.nx * mx + k.nz * mz > 1e-4)) { wrong = true; break; } for (const k of L) { const vn = vx * k.nx + vz * k.nz; if (vn < 0) { hit = Math.max(hit, -vn); vx -= vn * k.nx * 1.12; vz -= vn * k.nz * 1.12; } x += k.nx * (k.d + .002); z += k.nz * (k.d + .002); if (!k.lake) h += clamp((k.pz * k.nx - k.px * k.nz) * k.d * .3, -.03, .03); } }
    if (this.free && Math.hypot(x - this.x - mx, z - this.z - mz) > .4) wrong = true; if (wrong) { x = this.x + mx; z = this.z + mz; h = this.h; if (this.touching(x, z, h).length) { x = this.x; z = this.z; vx = vz = 0; hit = Math.abs(u); } } else if (!clear && (L = this.touching(x, z, h)).some(k => k.d > .03)) { const deep = Math.max(0, ...this.touching(this.x, this.z, this.h).map(k => k.d)), now = Math.max(...L.map(k => k.d)); if (now >= deep - .001) { x = this.x; z = this.z; h = this.h; vx = vz = 0; } }
    this.free = clear || wrong;
    if (hit) { const S = Math.sin(h), C = Math.cos(h); u = -vx * S - vz * C; w = vx * C - vz * S; if (hit > 1.2) { this.bang(Math.min(1, hit / 9)); this.dipV -= Math.min(.9, hit * .09) * (sign || 1); this.shake = Math.min(.05, hit * .005); } }
    const real = u - this.u; this.crash = Math.max(hit, (this.crash || 0) - dt * 8); this.u = u; this.w = w; this.x = x; this.z = z; this.h = h; this.spin += u * dt;
    // wheels on the ground: height, slope and tilt; it drops if the land falls away faster
    const X = s.W / 2 - .15, F = [[-X, -1], [X, -1], [-X, 1], [X, 1]].map(([a, k]) => { const [px, pz] = this.world(a, k * s.wb / 2 - s.wx); const o = tyreAt(px, pz, Math.sin(h), Math.cos(h)); if (o > .02 && !this.onKerb?.[k + a]) this.u *= 1 - Math.min(.12, Math.abs(u) * .02); if (o > .02 && !this.onKerb?.[k + a] && Math.abs(u) > 2.5) { this.bang(Math.min(.35, Math.abs(u) / 24)); this.dipV -= k * Math.min(.5, Math.abs(u) * .05); } (this.onKerb ||= {})[k + a] = o > .02; return Math.max(this.floor(px, pz, this.y), T.heightAt(px, pz) + o); }), ground = (F[0] + F[1] + F[2] + F[3]) / 4 + .01; const e = ease(14, dt);
    this.pitch += (clamp(Math.atan2((F[0] + F[1] - F[2] - F[3]) / 2, s.wb), -.75, .75) - this.pitch) * e; this.roll += (clamp(Math.atan2((F[1] + F[3] - F[0] - F[2]) / 2, X * 2), -.6, .6) - this.roll) * e;
    if (ground >= this.y - .03) { if (this.vy < -2) this.dipV += this.vy * .06; this.vy = 0; this.y += (ground - this.y) * (ground > this.y ? ease(22, dt) : 1); } else { this.vy -= 9.81 * dt; this.y = Math.max(ground, this.y + this.vy * dt); }
    // every wheel on its own spring: one on a kerb goes up by itself, the body follows only partly
    { const U = this.up ||= [0, 0, 0, 0], sp = Math.sin(this.pitch), sr = Math.sin(this.roll); [[-X, -1], [X, -1], [-X, 1], [X, 1]].forEach(([a, k], i) => { const body = this.y - .01 - sp * (k * s.wb / 2 - s.wx) + sr * a, j = (a > 0 ? 2 : 0) + (k > 0 ? 1 : 0), want = clamp(F[i] - body, -.05, .13); U[j] += (want - U[j]) * ease(want > U[j] ? 60 : 16, dt); }); }
    // tilting or dropping into something: not that way either
    if (this.free && this.touching(this.x, this.z, this.h).some(k => k.o && !k.o.parent() && k.d > .03)) { Object.assign(this, this.old, { u: 0, w: 0, vy: 0 }); vx = vz = 0; }
    // a speed bump: the springs give, and a knock when the wheels hit it fast
    if (T.hump) { const over = k => { const [px, pz] = this.world(0, k * s.wb / 2 - s.wx); return T.hump(px, pz); }, a = over(-1), b = over(1); this.dipV += (a - b) * 16 * dt; if ((a || b) && !this.onHump && Math.abs(u) > 3) this.bang(Math.min(.5, Math.abs(u) / 18)); this.onHump = !!(a || b); }
    // the body on its springs: nose down when braking, leaning out of a bend
    const acc = clamp(real / dt, -9, 6); this.dipV += (acc * .009 - this.dip) * 60 * dt - this.dipV * 9 * dt; this.dip = clamp(this.dip + this.dipV * dt, -.07, .07); this.sway += (clamp(-u * r * .011, -.065, .065) - this.sway) * ease(6, dt);
    P.prev.copy(P.cur); P.cur.set(this.x, this.y, this.z); P.vel.set(vx, 0, vz); P.speed = Math.abs(u); P.heading = this.h; P.grounded = true; P.sub = 0; P.auto = null; const c = this.car; c.x = this.x; c.y = this.y; c.z = this.z; c.h = this.h; this.move(); this.marks(); this.trace(dt, f); if (this.leaving && Math.abs(u) < .05) this.out();
  }
  move(jump) { this.M.rotation.set(this.pitch, this.h, this.roll); const q = this.quat2 ||= new THREE.Quaternion(); q.setFromEuler(this.M.rotation); const t = { x: this.x, y: this.y, z: this.z }; if (jump) { this.body.setTranslation(t, true); this.body.setRotation(q, true); } else { this.body.setNextKinematicTranslation(t); this.body.setNextKinematicRotation(q); } }
  // How many metres are free of people in the direction of travel, along the bend. Whoever is close to the way of the car walks to the nearer side.
  ahead(dir, u, dt) {
    let room = 1e3; const S = Math.sin(this.h), C = Math.cos(this.h), v = Math.abs(u), k = Math.tan(this.steer) / this.s.wb, far = v * v / 13 + 3 + v * .5, W = this.halfW, L = this.halfL; const see = (p, q, r) => {
      const x = p.x - this.x, z = p.z - this.z; if (Math.abs(x) + Math.abs(z) > far + 7) return; const a = (-x * S - z * C) * dir, side = x * C - z * S, on = a - L, path = -k * Math.max(0, a) ** 2 / 2, off = side - path; if (a < -.3 && Math.abs(side) > W || a < -L - .3 || on > far) return;
      if (Math.abs(off) < W + r) room = Math.min(room, on < 0 ? Math.abs(side) > W - .1 ? 1e3 : 0 : on); if (q && Math.abs(off) < W + .75 && on < 2.5 + v * 1.7) this.aside(q, off || .01, C, S, dt, on < 0); };
    for (const q of this.people.all) if (q.on && !q.hidden && !q.inn && !q.aboard && Math.abs(q.pos.y - this.y) < 2) see(q.pos, q, .42); for (const p of [this.cat.pos, ...this.critters()]) if (Math.abs((p.y ?? this.y) - this.y) < 1.5) see(p, null, .15); return room;
  }
  aside(q, off, C, S, dt, now) { if (q.talking) return; const s = Math.sign(off), h = Math.atan2(-C * s, S * s); q.h += turn(q.h, h) * ease(9, dt); q.v = Math.max(q.v || 0, 1.5); q.slow = (q.slow || 0) + dt; if (now || q.slow > 1.2 || q.errand || q.act) { const m = this.people.slide(q.pos, C * s * 1.3 * dt, -S * s * 1.3 * dt); q.pos.x += m.x; q.pos.z += m.z; if (q.slow > 4) q.slow = 0; } if (this.age - (q.warned || -99) > 25 && !(q.chat > 0)) { q.warned = this.age; if (Math.random() < .4) q.say(pick(['Oh! Sorry.', 'After you!', 'Coming through, I see.', 'Watch the paint!']), 1.6); } }
  // Where other traffic has to stop: the outline of the car you drive, and of cars you left somewhere.
  // Cars that stand where somebody left them, for people on foot.
  standing() { const L = [...this.left], c = this.commuter; if (c?.on && c.state === 'parked' && !this.left.has(c)) L.push(c); return L.filter(c => c !== this.car && !this.rides?.rolling(c)).map(c => { const s = specOf(c.kind); return { c, W: s.W, L: s.L }; }); }
  marks() { const out = this.traffic.others; out.length = 0; const add = (c, W, L) => { for (const [a, b] of [[-W, -L], [W, -L], [-W, L], [W, L], [-W, 0], [W, 0], [0, -L], [0, L]]) { const [x, z] = this.world(a, b, c.x, c.z, c.h); out.push({ x, z, y: c.y }); } }; if (this.on) add(this, this.halfW, this.halfL); for (const c of this.left) { const s = specOf(c.kind); if (c !== this.commuter || c.astray) add(c, s.W / 2, s.L / 2); } }
  // ---- every frame, driving or not
  update(dt) {
    if (this.shade > 0 && (this.shade -= dt) <= 0) { const f = this.fading; this.fading = null; this.player.frozen = false; f(); $('fade').classList.remove('on'); }
    if (this.car) this.climb(dt);
    if (this.soon && (this.soon.t -= dt) < 0) { const c = this.soon.c; this.soon = null; if (this.gap(c, this.player.pos).d < 5) this.enter(c); }
    if (this.noteLeft > 0) this.noteLeft -= dt; this.beep = (this.beep || 0) - dt; this.fetch(); if (!this.on) return;
    const k = Math.abs(this.u), t = `${Math.round(k * 2.237)}|${Math.round(k * 3.6)}|${this.u < -.3 ? 'R' : ''}`; if (t !== this.hud) { this.hud = t; const [a, b, r] = t.split('|'); $('speed').innerHTML = `<b>${a}</b> mph <span>${b} km/h${r ? ' · reverse' : ''}</span>`; } this.sound?.set(k / TOP, this.gas);
  }
  // Somebody waits for his car while you have it. The keys stay with you, however often you get out, until you leave it in its bay and walk off; left far away, it is back there once nobody is looking.
  fetch() { const c = this.commuter, q = c.person; if (!(c === this.car || this.lent || c.astray)) return; if (q.act && !q.hidden) q.act.left = Math.max(q.act.left, 25); const P = this.player.pos, far = (p, d = 75) => Math.hypot(P.x - p.x, P.z - p.z) > d; if (c !== this.car && !this.soon && this.lent && !c.astray && far(c, 25)) this.lent = false; if (c.astray && c !== this.car && far(c, this.lent ? 300 : 75) && far(c.bay)) { c.astray = this.lent = false; this.left.delete(c); Object.assign(c, { x: c.bay.x, z: c.bay.z, h: c.bay.h, roll: 0 }, this.traffic.pose(c.bay.x, c.bay.z, c.bay.h, c.kind)); this.marks(); } }
  // "Drive with ...": friends who stand near get asked, and get in when you do.
  party(p, c) { if (!this.invite) return []; const L = this.people.all.filter(q => q.on && q.name && !q.hidden && !q.aboard && !q.talking && Math.abs(q.pos.y - p.y) < 1.6 && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < 10).sort((a, b) => Math.hypot(a.pos.x - p.x, a.pos.z - p.z) - Math.hypot(b.pos.x - p.x, b.pos.z - p.z)).slice(0, 3); return L.length ? [{ label: `Drive with ${L.map(q => q.name).join(', ').replace(/, ([^,]*)$/, ' and $1')}`, run: () => { for (const q of L) if (q.errand?.kind !== 'follow') this.invite(q); this.enter(c); } }] : []; }
  // Who stands beside the car while it waits: close enough to talk to through the window.
  beside() { if (!this.on || this.fading || this.leaving || Math.abs(this.u) > .5) return null; let b = null, d = 7; for (const q of this.people.all) { if (!q.on || q.hidden || q.inn || q.aboard || q === this.host?.p || q.car || q.crossing || q.hop || Math.abs(q.pos.y - this.y) > 1.6) continue; const e = Math.hypot(q.pos.x - this.x, q.pos.z - this.z) - (q.name ? 1.5 : 0); if (e < d) { d = e; b = q; } } return b; }
  hint(touch) { if (this.noteLeft > 0) return this.note; if (!this.on || this.fading) return ''; if (this.leaving) return 'Stopping'; if (this.fsd?.on) return ''; if (this.halt && Math.abs(this.u) < .5) return 'Somebody is in the way'; const q = !touch && this.beside(); if (q) return `Enter  talk to ${q.name || 'the ' + q.talkAs.is.toLowerCase()},   O  get out`; return Math.abs(this.u) < 1.5 ? (touch || this.age > 12 ? '' : this.host ? 'F  where to   ' : 'W  drive off   F  Full Self-Driving   ') + 'O  get out' : ''; }
  // Keys while driving; true for the ones that mean nothing in a car.
  key(e) { if (['KeyL', 'KeyR', 'KeyK', 'KeyT', 'KeyM', 'KeyN', 'KeyV'].includes(e.code)) return false; if (e.code === 'KeyO') this.out(); if (e.code === 'KeyH' && !this.host) this.honk(this, true); if (e.code === 'KeyF') this.fsd?.menu(); if (e.code.startsWith('Arrow') || ['Space', 'KeyO', 'KeyB'].includes(e.code)) e.preventDefault(); return true; }
  // ---- what you see
  lerp(a) { const o = this.old, L = k => o[k] + (this[k] - o[k]) * a; return { x: L('x'), y: L('y'), z: L('z'), h: o.h + turn(o.h, this.h) * a, pitch: L('pitch'), roll: L('roll'), spin: L('spin'), steer: L('steer') }; }
  draw(p) {
    const { M, Q, s, rig } = this, k = this.car.kind; M.position.set(p.x, p.y, p.z); M.rotation.set(p.pitch, p.h, p.roll); M.updateMatrix(); let n = 0; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { Q.position.set(sx * (s.W / 2 - .15), s.r + (this.up?.[n] || 0), sz * s.wb / 2 - s.wx); Q.rotation.set(-p.spin / s.r, sz < 0 ? p.steer : 0, 0); Q.scale.set(.34, s.r, s.r); Q.updateMatrix(); Q.matrixWorld.multiplyMatrices(M.matrix, Q.matrix); for (const m of rig.wheels) m.setMatrixAt(n, Q.matrixWorld); n++; }
    M.rotation.set(p.pitch + this.dip, p.h, p.roll + this.sway); M.updateMatrix(); for (const m of rig.sets[k]) m.setMatrixAt(0, M.matrix); rig.flush(); rig.doors?.update(0, M.matrix); this.fsd?.roof(M.matrix, CAB[k][3], CAB[k][2]);
  }
  follow(camera, dt, a) {
    const P = this.player, p = this.lerp(a), d = this.traffic.time || 0; P.pos.lerpVectors(P.prev, P.cur, a); this.draw(p); this.sit_(dt, p); this.rig.tail.emissiveIntensity = this.brakes ? 4 : [.25, 1.2, 2.5][d]; this.rig.head.emissiveIntensity = [.6, 3, 7][d]; if (!P.third && this.nav && $('map').width === 360 && !(this.ticks = ((this.ticks || 0) + 1) % 6)) this.nav.needsUpdate = true; this.shine(p, d);
    // the view turns with the car, and settles behind it again a while after you looked around
    if (Math.abs(turn(this.set, P.yaw)) > 1e-4) this.calm = 0; else this.calm += dt; const by = turn(this.seen ?? p.h, p.h), free = this.calm < 1.5; this.seen = p.h; P.yaw += by * (P.third && !free ? .55 : 1); if (!free && Math.abs(this.u) > .8) { P.yaw += turn(P.yaw, p.h) * ease(this.u < 0 ? .0 : 2.6, dt); P.pitch += ((P.third ? -.17 : -.06) - P.pitch) * ease(1.2, dt); }
    this.inner.visible = true; this.inner.sides.visible = !P.third;      /* seen from outside, the body has side mirrors of its own */ if (P.third) { this.inner.matrix.copy(this.M.matrix); this.inner.matrixWorldNeedsUpdate = true; this.wheel.rotation.z = p.steer * 5; } this.cut.constant = 1e6; const E = this.E ||= new THREE.Vector3(), B = this.B ||= new THREE.Vector3(); let near = .1, fov = (P.fov || 62) + Math.min(9, Math.abs(this.u) * .6);
    if (!P.third) {
      const [zb, , zt, yt] = CAB[this.car.kind]; near = .05; fov += 6; const rel = clamp(turn(p.h, P.yaw), -2.5, 2.5); P.yaw = p.h + rel; const m = this.M; this.inner.matrix.copy(m.matrix); this.inner.matrixWorldNeedsUpdate = true; this.wheel.rotation.z = p.steer * 5; this.cut.normal.set(0, 0, -1).applyEuler(m.rotation); this.cut.constant = -this.cut.normal.dot(E.set(0, 0, zb + .12).applyMatrix4(m.matrix));
      E.set((this.host ? 1 : -1) * this.s.W * .195, yt - .2, zt + .3).applyMatrix4(m.matrix); camera.position.copy(E); camera.quaternion.setFromEuler(m.rotation).multiply((this.q3 ||= new THREE.Quaternion()).setFromEuler((this.e3 ||= new THREE.Euler(0, 0, 0, 'YXZ')).set(P.pitch, rel, 0)));
    } else {
      camera.rotation.set(P.pitch, P.yaw, this.sway * .25, 'YXZ'); E.set(p.x, p.y + 1.5, p.z); this.eyeY = this.eyeY === undefined || Math.abs(this.eyeY - E.y) > 2 ? E.y : this.eyeY + (E.y - this.eyeY) * ease(10, dt); E.y = Math.max(this.eyeY, p.y + 1.2); B.set(0, 0, 1).applyEuler(camera.rotation); const want = this.halfL + 3.1 + Math.abs(this.u) * .08, safe = this.physics.roam(E, B, want, .25);
      this.boom = this.boom === undefined ? safe : this.boom + (safe - this.boom) * ease(safe < this.boom ? 16 : 3, dt); const b = Math.min(this.boom, safe); E.addScaledVector(B, b); E.y = Math.max(E.y, this.terrain.floorAt(E.x, E.z, E.y + .5) + .35, ...P.lakes.map(l => l.depthAt(E.x, E.z) > 0 ? l.level + .3 : -99)); camera.position.copy(E);
    }
    this.set = P.yaw; if (this.shake > .001) { camera.position.y += (Math.random() - .5) * this.shake; this.shake *= Math.exp(-9 * dt); } if (near !== camera.near || Math.abs(fov - camera.fov) > .02) { camera.near = near; camera.fov += (fov - camera.fov) * ease(4, dt); camera.updateProjectionMatrix(); }
  }
  // Who is on the way in or out; the car stands still for that long.
  climb(dt) {
    const L = (this.riders?.() || []).map(q => q.aboard); if (this.me && this === this.player.wheel) L.push(this.me); const was = this.climbing; this.climbing = work(this, L, dt); if (was && !this.climbing && this.first && this.me?.k === 1 && this === this.player.wheel) { this.first = false; this.player.third = false; }
    if (this.stepping && (!this.climbing || (this.slow -= dt) < 0)) { const f = this.stepping; this.stepping = null; this.climbing = false; f(); }
  }
  // You, in your seat: behind the wheel, or beside a friend who drives. With your own eyes you see yourself from the neck down.
  sit_(dt, p) {
    const P = this.player, R = P.rig, b = P.body; if (!R) return; const k = this.host ? 1 : -1, s = this.seat(k), G = shape(this, this.me || { seat: k }, s), K = G.sit, drv = k < 0 && K === 1, t = performance.now() / 1000; b.visible = true; P.cycle.visible = P.board.visible = false; b.position.set(G.x, G.y, G.z).applyMatrix4(this.M.matrix); b.rotation.order = 'YXZ'; b.rotation.copy(this.M.rotation); b.rotation.y += G.yaw; P.person.position.set(0, 0, 0); P.person.rotation.set(0, 0, 0); P.lean = P.tilt = 0;
    const y = clamp(turn(p.h, P.yaw), -1.2, 1.2), e = ease(9, dt); P.lookY += ((P.third && drv && Math.abs(this.u) > 1 ? -p.steer * .6 : y) - P.lookY) * e; P.lookX += (clamp(P.pitch, -.6, .6) * (P.third ? 0 : 1) - P.lookX) * e;
    sit(R, K, t, { lookX: P.third ? P.lookX : 0, lookY: P.third ? P.lookY : 0, talk: 0, ...(drv ? { arm: .72, fore: .95, in: .1 } : {}) }); const w = drv ? p.steer * .35 : 0; for (const [n, e] of [['L', -1], ['R', 1]]) { R.pose('thigh' + n, 1.62 * K, e * .05); R.pose('shin' + n, -.75 * K); if (drv) { R.pose('arm' + n, 1.308 + w * e * .5, -e * .5); R.pose('fore' + n, .662 + w * e * .5, e * .111); } } if (G.step) stride(R, G.step); R.bones.head.o.scale.setScalar(P.third ? 1 : .001);
  }
  // Light on the road ahead. A real lamp would make every surface in the game be prepared again, so it is a glow laid over the ground.
  beams() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), I = q.createImageData(128, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const x = (i + .5) / 64 - 1, y = 1 - (j + .5) / 128, w = o => Math.exp(-(((x * (.28 + y) - o * .16) / (.13 + y * .3)) ** 2) * 1.6), v = (w(-1) + w(1)) * Math.min(1, y * 14) * (1 - y) ** 1.6 * .85, k = (j * 128 + i) * 4; I.data[k] = I.data[k + 1] = I.data[k + 2] = 255 * Math.min(1, v); I.data[k + 3] = 255; } q.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c);
    const g = new THREE.PlaneGeometry(1, 1, 8, 12); this.light = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, color: 0xffedc8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, fog: false })); this.light.visible = false; this.light.frustumCulled = false; this.light.renderOrder = 1; this.scene.add(this.light);
  }
  shine(p, d) { const m = this.light; m.visible = d > 0; if (!d) return; m.material.opacity = d > 1 ? .5 : .13; const A = m.geometry.attributes, G = A.position, V = A.uv, T = this.terrain; for (let i = 0; i < G.count; i++) { const v = V.getY(i), b = -this.halfL + .1 - v * 24, [x, z] = this.world((V.getX(i) - .5) * 15, b, p.x, p.z, p.h); G.setXYZ(i, x, T.floorAt(x, z, p.y + 1.5) + .03, z); } G.needsUpdate = true; }
  // The small map, on the screen in the middle of the dashboard.
  screen() { const c = $('map'), t = this.nav = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1, .59); t.offset.set(0, .2); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return new THREE.MeshBasicMaterial({ map: t, color: 0xb8c0c8, toneMapped: false }); }
  // The inside of the car, for the view from the driver's seat: dashboard, doors, pillars, roof, seats and a steering wheel that turns.
  cabin(kind) {
    this.cabs ||= new Map(); if (this.inner) this.inner.visible = false; let g = this.cabs.get(kind); if (!g) {
      const s = specOf(kind), [zb, yb, zt, yt] = CAB[kind], W = s.W / 2 - .1, wt = W * .8, col = c => this.mats[c] ||= new THREE.MeshStandardMaterial({ color: +c, roughness: .85 }); this.mats ||= {}; g = new THREE.Group(); g.matrixAutoUpdate = false; const sides = g.sides = new THREE.Group(); g.add(sides); const panes = [], pane = (e, w, h, x, y, z) => { const m = this.mirrors.pane(e, w, h); m.position.set(x, y, z); (e ? sides : g).add(m); panes.push(m); }; const V = (x, y, z) => new THREE.Vector3(x, y, z), add = (geo, c, x = 0, y = 0, z = 0, rx = 0, on = g) => { const m = new THREE.Mesh(geo, col(c)); m.position.set(x, y, z); m.rotation.x = rx; on.add(m); return m; }, B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
      const bar = (a, b, w, d, c) => { const m = add(B(w, a.distanceTo(b), d), c); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); }, prof = (pts, w, c, x = 0) => { const q = new THREE.Shape(); pts.forEach(([z, y], i) => i ? q.lineTo(z, y) : q.moveTo(z, y)); const e = new THREE.ExtrudeGeometry(q, { depth: w, bevelEnabled: false }); e.rotateY(-Math.PI / 2); e.translate(w / 2 + x, 0, 0); return add(e, c); };
      const D = 0x1b1d20, G = 0x2b2e33, K = 0x3a3d42, zd = zt - .3, yd = yb - .03, y0 = .32 + (yb - .95); prof([[zb - .12, yd - .06], [zb + .1, yd - .015], [zd - .16, yd], [zd - .04, yd - .035], [zd, yd - .12], [zd - .06, yd - .3], [zd - .22, yd - .42], [zb - .12, yd - .42]], W * 2 - .06, D); add(B(W * 2 - .16, .018, .012), 0x8b8f94, 0, yd - .115, zd + .004);
      const E = -s.W * .195; add(B(.34, .02, .16), 0x0c0d0f, E, yd + .045, zd - .1, .1); add(B(.3, .085, .01), 0x101820, E, yd + .0, zd - .035, -.2); { const m = add(new THREE.PlaneGeometry(.27, .16), 0x0d1a24, 0, yd + .03, zd + .015, -.12); m.material = this.mats.screen ||= this.screen(); add(B(.29, .18, .012), 0x0a0b0d, 0, yd + .03, zd + .006, -.12); } add(B(.22, .3, .8), G, 0, y0 + .12, zd + .42);
      const col2 = this.steerings ||= new Map(), w = new THREE.Group(), h = new THREE.Group(); h.position.set(E, yd - .055, zd + .17); h.rotation.x = -.38; h.add(w); g.add(h); add(new THREE.TorusGeometry(.178, .015, 10, 40), 0x121315, 0, 0, 0, 0, w); add(new THREE.CylinderGeometry(.052, .06, .04, 20), G, 0, 0, 0, Math.PI / 2, w); for (const a of [0, Math.PI, -Math.PI / 2]) { const m = add(B(.13, .028, .014), G, Math.cos(a) * .11, Math.sin(a) * .11, 0, 0, w); m.rotation.z = a; } add(new THREE.CylinderGeometry(.03, .035, .22, 12), D, 0, 0, -.13, Math.PI / 2, h); col2.set(kind, w);
      for (const e of [-1, 1]) { const x = e * W; add(B(.07, yb - y0 + .04, .34), D, x, (yb + y0) / 2, zb + .22); bar(V(x * .985, yb, zb + .1), V(e * wt, yt - .03, zt + .02), .04, .06, K); add(B(.215, .145, .05), 0x17191c, e * (s.W / 2 + .115), yb + .075, zb + .5, 0, sides); pane(e, .195, .122, e * (s.W / 2 + .115), yb + .075, zb + .528); bar(V(x, yb, zt + .72), V(e * wt, yt - .03, zt + .66), .05, .12, D); bar(V(e * wt, yt - .035, zt), V(e * wt, yt - .035, zt + 1.35), .06, .05, K); bar(V(x * .97, yb, zt + 1.75), V(e * wt * .97, yt - .05, zt + 1.3), .07, .2, D);
        const X = e * s.W * .195, seat = (z, back) => { prof([[z - .28, y0 + .14], [z + .24, y0 + .1], [z + .24, y0 - .04], [z - .28, y0 - .04]], .48, G, X); prof([[z + .18, y0 + .08], [z + .32 + back, y0 + .66], [z + .42 + back, y0 + .64], [z + .3, y0 + .04]], .46, G, X); add(B(.25, .16, .1), K, X, y0 + .76, z + .41 + back); }; seat(zt + .34, .1); if (kind !== 'f150' && kind !== 'sierra') seat(zt + 1.22, .08); }
      add(B(wt * 2, .03, .09), K, 0, yt - .02, zt + .02); add(B(wt * 2, .02, 1.4), 0x55585c, 0, yt - .012, zt + .7); add(B(W * 2, .04, 2.7), D, 0, y0 - .08, zb + 1.35); add(B(W * 1.9, yb - y0, .05), D, 0, (yb + y0) / 2, zt + 1.85); add(B(.23, .065, .03), D, 0, yt - .13, zt + .02, .1); pane(0, .212, .053, 0, yt - .13, zt + .038);
      this.wheel = w; bake(g, [h, sides, ...panes]); g.panes = panes; this.scene.add(g); this.cabs.set(kind, g);
    } this.wheel = this.steerings.get(kind); this.inner = g; g.visible = false;
  }
}
