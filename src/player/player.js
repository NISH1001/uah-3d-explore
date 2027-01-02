import * as THREE from 'three';
import { thinShadow } from '../render/thinshadow.js';
import { meet } from '../world/bumps.js';
import { mine } from '../people/hands.js';
import { throwing } from '../people/throw.js';
import { stepAt, settle } from '../world/flights.js';
import { spin, feet, CRANK, BB, onStairs, stride } from '../vehicles/pedals.js';
import { crawlArm, rolled, breath, Spray } from '../people/crawl.js';

const mat = (c, r = .8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
export const MAC = /Mac/.test(navigator.platform) && !navigator.maxTouchPoints;
export class Player {
  constructor(scene, terrain, physics, lakes) {
    Object.assign(this, { scene, terrain, physics, lakes, vel: new THREE.Vector3(), cur: new THREE.Vector3(), prev: new THREE.Vector3(), grounded: true, air: 0, steer: 0, sub: 0, lookX: 0, lookY: 0, pos: new THREE.Vector3(), yaw: 0, pitch: -.08, speed: 0, heading: 0, bike: false, third: true, phase: 0, keys: new Set(), splash: 0 });
    this.body = new THREE.Group(); scene.add(this.body);
    this.person = new THREE.Group(); this.body.add(this.person);
    this.cycle = this.makeBike(); this.board = this.makeBoard(); this.body.add(this.cycle, this.board); this.cycle.traverse(o => { if (o.isMesh) { o.customDepthMaterial = thinShadow(); o.thin = o.geometry.parameters?.radiusTop < .005; } });
    this.body.traverse(o => { if (o.isMesh) o.castShadow = true; });
  }
  setCharacter(c) { if (this.rig) this.person.remove(this.rig.root); this.rig = c; this.person.add(c.root); c.root.scale.multiplyScalar(.9716); }   // 5 ft 5.5
  get walks() { return 2.7 * (this.going || 1); }      // metres a second on foot; Shift runs
  get mode() { return this.wheel ? 'drive' : this.kick ? 'scooter' : this.bike ? 'bike' : this.skate ? 'skate' : 'walk'; }
  setMode(m) {
    if (this.seat && m !== 'walk') return this.seat.stand();      // on the ground: get up first
    if (this.wheel) return;      // in a car: src/vehicles/drive.js
    if ((m === 'bike' || m === 'skate') && this.roofed?.()) return this.onRoof?.();      // no riding inside buildings
    if (m === this.mode || (m !== 'walk' && this.sub > .15)) return; const u = Math.min(Math.hypot(this.vel.x, this.vel.z), 6);
    if (this.mode === 'walk') this.heading = this.yaw; if (this.kick) { const k = this.kick; this.kick = null; this.offKick?.(k); } this.bike = m === 'bike'; this.skate = m === 'skate'; this.steer = this.pushT = 0; this.speed = u; this.onMode?.(m);
  }
  makeBoard() {
    const g = new THREE.Group(), s = new THREE.Shape(); s.absarc(0, .3, .105, 0, Math.PI); s.absarc(0, -.3, .105, Math.PI, 2 * Math.PI);
    const deck = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .014, bevelEnabled: false, curveSegments: 12 }), [mat(0x17181a, .95), mat(0x0077c8, .5)]); deck.rotation.x = -Math.PI / 2; deck.position.y = .095; g.add(deck);
    const w = new THREE.CylinderGeometry(.028, .028, .035, 14); w.rotateZ(Math.PI / 2);
    for (const z of [-.25, .25]) { const t = new THREE.Mesh(new THREE.BoxGeometry(.15, .03, .04), mat(0x9a9da1, .35)); t.position.set(0, .065, z); g.add(t); for (const x of [-.085, .085]) { const o = new THREE.Mesh(w, mat(0xf2ead8, .5)); o.position.set(x, .028, z); g.add(o); } }
    return g;
  }
  makeBike() {
    const g = new THREE.Group(), fr = mat(0x0077c8, .3), blk = mat(0x111111, .6), st = mat(0xaaaaaa, .3); st.metalness = .8;
    const tube = (a, b, r, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), m); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); g.add(o); };
    this.wheels = [-.52, .52].map(z => { const w = new THREE.Group(); w.position.set(0, .34, z); const t = new THREE.Mesh(new THREE.TorusGeometry(.32, .018, 8, 36), blk); w.add(t); for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.002, .002, .63, 3), st); s.rotation.z = i * Math.PI / 9; w.add(s); } const h = new THREE.Group(); h.rotation.y = Math.PI / 2; h.position.copy(w.position); w.position.set(0, 0, 0); h.add(w); g.add(h); return w; });
    const bb = [0, .3, .08], seat = [0, .86, .22], head = [0, .84, -.38], hd2 = [0, .7, -.41];
    tube(bb, seat, .016, fr); tube(seat, head, .016, fr); tube(bb, hd2, .02, fr); tube(bb, [0, .34, .52], .011, fr); tube(seat, [0, .34, .52], .011, fr); tube(hd2, [0, .34, -.52], .014, fr); tube(head, [0, 1.02, -.4], .014, st); tube([-.27, 1.03, -.38], [.27, 1.03, -.38], .013, blk); tube([0, .9, .1], [0, .92, .34], .045, blk);
    // cranks with a chainring on the right, the left one up at first, and the chain
    const c = this.cranks = new THREE.Group(), part = (geo, m, x, y) => { const o = new THREE.Mesh(geo.rotateZ(Math.PI / 2), m); o.position.set(x, y, 0); c.add(o); }; c.position.set(0, BB[0], BB[1]); part(new THREE.CylinderGeometry(.014, .014, .15, 8), st, 0, 0); part(new THREE.CylinderGeometry(.085, .085, .006, 24), blk, .05, 0);
    for (const d of [-1, 1]) { part(new THREE.BoxGeometry(CRANK, .014, .024), st, d * .072, -d * CRANK / 2); part(new THREE.CylinderGeometry(.018, .018, .095, 6), blk, d * .125, -d * CRANK); } g.add(c);
    for (const [y, r] of [[.083, .035], [-.083, -.035]]) tube([.05, BB[0] + y, BB[1]], [.05, .34 + r, .52], .005, blk);
    return g;
  }
  // stand at height y, on whatever level of a building that is
  level(y) { this.cur.y = y + .05; this.prev.copy(this.cur); this.pos.copy(this.cur); }
  place(x, z, yaw, pitch = -.06) {
    this.seat?.leave();
    this.wheel?.drop();
    this.cur.set(x, this.terrain.floorAt(x, z) + .05, z); this.prev.copy(this.cur); this.pos.copy(this.cur); this.vel.set(0, 0, 0); this.eyeY = undefined; this.yaw = this.heading = yaw; this.pitch = pitch; this.speed = this.steer = this.sub = this.swim = this.crawl = this.tilt = this.lean = 0; const y = this.floor_?.(x, z); if (y) this.level(y);
  }
  input() {
    if (this.frozen || this.seat) return { f: 0, s: 0, fast: 0, jump: 0 };
    const k = (...c) => c.some(x => this.keys.has(x)) ? 1 : 0;
    if (this.auto) { const { x, z } = this.auto, S = Math.sin(this.yaw), C = Math.cos(this.yaw); return { f: -S * x - C * z, s: C * x - S * z, fast: k('ShiftLeft', 'ShiftRight'), jump: 0 }; }   // being walked somewhere
    return { f: k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') + (this.stick?.f || 0), s: k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + (this.stick?.s || 0), fast: k('ShiftLeft', 'ShiftRight') ? 1 : this.stick?.fast || 0, jump: k('Space') };
  }
  // Fixed 60 Hz simulation. Drawing interpolates between the last two states.
  step(h) {
    if (this.wheel) return this.wheel.step(h);
    if (this.seat?.fixed) { this.prev.copy(this.cur); return; }      // on a bench: src/people/company.js moves you
    this.prev.copy(this.cur); if (this.sat) { this.vel.set(0, 0, 0); this.speed = 0; return; } this.cur.y += this.ride || 0; const i = this.input(), v = this.vel, c = this.cur, lake = this.physics.lakeAt(c.x, c.z), sub = this.sub = lake ? Math.max(0, lake.level - c.y) : 0, wet = Math.min(1, sub / 1.25);
    if ((this.bike && sub > .5) || (this.skate && sub > .12)) this.setMode('walk');   // too deep to ride
    if ((this.bike || this.skate || this.kick) && (this.roofT = (this.roofT || 0) + 1) % 6 === 0 && this.roofed?.()) { this.setMode('walk'); this.onRoof?.(); }      // rode in through a door: get off
    const wheels = this.bike || this.skate, paved = wheels && this.terrain.paved(c.x, c.z);
    if (this.skate) {
      // Hold W: a few strokes, then the speed stays. Let go and it rolls out, S puts a foot down. Grass is slower, not a wall; a slope only pulls a little.
      let u = this.speed; const top = (this.kick ? i.fast ? 6.9 : 5 : i.fast ? 13 : 8) * (paved ? 1 : .6), go = i.f > .2, brake = i.f < -.2; this.pushT = Math.max(0, (this.pushT || 0) - h); this.foot = brake && u > .1; if (Math.abs(this.steer) > .5) this.pushT = 0;
      if (this.grounded) {
        if (go) { if (u < top) u = Math.min(top, u + (this.kick ? i.fast ? 4 : 3 : i.fast ? 7 : 5) * (this.pushT > .3 ? 1.3 : .7) * h); else u = Math.max(top, u - 1.5 * h); this.idle = (this.idle || 0) + h; if (this.pushT === 0 && !this.kick && Math.abs(this.steer) < .5 && (u < top - .3 || this.idle > 2.8)) { this.pushT = .9; this.idle = 0; } }
        else if (brake) u = u > 0 ? Math.max(0, u - 5.5 * h) : this.rest ? Math.max(-1, u - 2 * h) : 0;
        else u -= Math.sign(u) * Math.min(Math.abs(u), ((paved ? .4 : 1.1) + .02 * u * u) * h);
        if (Math.abs(u) > .3 && !brake) { const w = u - 9.81 * Math.sin(this.tilt || 0) * (go ? .2 : .6) * h; u = go ? Math.max(w, Math.min(u, top * .6)) : w; } u = Math.min(u, this.kick ? 9.5 : 15); if (!brake) this.rest = Math.abs(u) < .1; else if (u > 0) this.rest = false; }      // a new press of S at a standstill rolls back
      this.speed = u; v.x = -Math.sin(this.heading) * u; v.z = -Math.cos(this.heading) * u;
    } else if (this.bike) {
      let u = this.speed; const power = i.fast ? 21 : 8.5;
      if (i.f > 0) u += Math.min(4.2, power / Math.max(Math.abs(u), .5)) * h; else if (i.f < 0) u = u > .2 ? Math.max(0, u - 6.5 * h) : Math.max(-1.2, u - 2 * h);
      u -= 9.81 * Math.sin(this.tilt || 0) * h * (Math.abs(u) > .05 || i.f ? 1 : 0); u -= (Math.sign(u) * (paved ? .06 : .2) + .0038 * u * Math.abs(u)) * h; u *= 1 - Math.min(1, sub * 6 * h); if (!i.f && Math.abs(u) < .06) u = 0;
      this.speed = u; v.x = -Math.sin(this.heading) * u; v.z = -Math.cos(this.heading) * u;
    } else {
      // set faster than normal: the first two seconds are normal, then it builds up; standing still starts it over
      { const k = this.pace || 1; this.moved = i.f || i.s ? Math.min(5, (this.moved || 0) + h) : Math.max(0, (this.moved || 0) - 5 * h); const q = Math.min(1, Math.max(0, (this.moved - 2) / 2)); this.going = k > 1 ? 1 + (k - 1) * q * q * (3 - 2 * q) : k; }
      const n = Math.hypot(i.f, i.s) || 1, top = (this.calm ? i.fast ? 2.5 : 1.35 : i.fast ? 6.2 * (this.going || 1) : this.walks) * (this.auto ? 1 : Math.min(1, Math.max(.35, n))) * (1 - .55 * wet), S = Math.sin(this.yaw), C = Math.cos(this.yaw), tx = (-S * i.f + C * i.s) / n * top, tz = (-C * i.f - S * i.s) / n * top;
      const g = 1 - Math.exp(-h * (this.grounded ? (i.f || i.s ? 9 : 13) : sub > .8 ? 4 : 1.6)); v.x += (tx - v.x) * g; v.z += (tz - v.z) * g;
    }
    this.air = this.grounded ? 0 : this.air + h; let jumped = false;
    if (i.jump && !this.held && !this.bike && !this.kick && this.air < .12) { v.y = this.skate ? 3.9 : 4.5; jumped = true; this.air = 1; } this.held = i.jump;
    v.y += (-9.81 - (this.car ? this.push : 0) + 9.81 * Math.min(1.7, sub / 1.25)) * h;      // a jump in an elevator is heavier or lighter while it gathers or loses speed
    v.y *= 1 - Math.min(.5, 3 * wet * h);
    const T = this.terrain, out = !T.inside(c.x, c.z, 8), may = (x, z) => T.inside(x, z, 8) || out && T.inside(x, z, 3), bx = may(c.x + v.x * h, c.z) ? v.x * h : 0, bz = may(c.x + bx, c.z + v.z * h) ? v.z * h : 0, was = this.grounded, fall = v.y;
    const r = this.physics.move(c, { x: bx, y: v.y * h, z: bz }, was && !jumped && sub < 1.1); this.grounded = r.grounded && !jumped;
    if (this.grounded) { if (!was) this.land = Math.min(1, -fall / 7); if (sub < 1.1) v.y = -.1; } else if (r.m.y < v.y * h - 1e-4 && v.y > 0) v.y = 0;
    if (lake && !was && sub > 0 && fall < -2 && !this.dunk) { this.dunk = true; lake.drop(c.x, c.z, .9, -.45); } if (!sub) this.dunk = false;
    const real = Math.hypot(r.m.x, r.m.z) / h, want = Math.hypot(v.x, v.z); if (r.wall && want > .3 && real < want * .7) { const q = real / want; if (this.skate) this.along(r.m, real, q, h); else { v.x *= q; v.z *= q; if (this.bike) this.speed *= q; } } else this.bump = 0; if (!wheels) this.speed = Math.hypot(v.x, v.z); meet(this, h);
    if (lake && sub > .03 && Math.abs(this.speed) > .3 && (this.splash -= h) < 0) { this.splash = .14; if (this.swim > .5) { const k = (this.stroke % 6.283 < 3.14 ? 1 : -1) * .3, q = this.speed > .4 ? .75 : .3, S = Math.sin(this.heading), C = Math.cos(this.heading); lake.drop(c.x - S * q + C * k, c.z - C * q - S * k, .4, -.09); lake.drop(c.x + S * .8, c.z + C * .8, .4, -.07); } else lake.drop(c.x, c.z, .5, -.05 - .02 * Math.min(3, Math.abs(this.speed))); }
  }
  // On the board, a kerb or a bump that holds it for a moment does not stop it, and a wall met at an angle turns it along the wall.
  along(m, real, q, h) {
    if ((this.bump = (this.bump || 0) + h) < .1) return; if (real > .4 && this.speed > 0) { const t = Math.atan2(-m.x, -m.z), d = Math.atan2(Math.sin(t - this.heading), Math.cos(t - this.heading)) * (1 - Math.exp(-6 * h)); this.heading += d; this.yaw += d; } this.speed *= Math.max(q, 1 - 6 * h);
  }
  // Steering the board: at once, tight when slow, on the spot when standing. Without A or D it carves to where you look.
  carve(i, dt) {
    const u = this.speed, w = Math.abs(u), most = Math.min(2.4, 7 / Math.max(w, .1)) * (.8 + .2 * Math.min(1, w)) * (this.grounded ? 1 : .5); let to = -Math.sign(i.s) * Math.min(1, Math.abs(i.s)) ** 1.3;
    const d = Math.atan2(Math.sin(this.yaw - this.heading), Math.cos(this.yaw - this.heading)), follow = Math.abs(i.s) < .1 && i.f > .2 && Math.abs(d) < 2.2; if (follow) to = Math.max(-.9, Math.min(.9, d * 3 / most));
    this.steer += (to - this.steer) * (1 - Math.exp(-(to ? 11 : 14) * dt)); const rate = this.steer * most; this.heading += rate * dt; if (!follow) this.yaw += rate * dt; this.wantLean = Math.max(-.42, Math.min(.42, Math.atan(u * rate / 9.81)));
  }
  update(dt, camera, alpha) {
    if (this.wheel) return this.wheel.follow(camera, dt, alpha);
    const i = this.input();
    if (this.skate) this.carve(i, dt);
    else if (this.bike) { const lim = .62; this.steer += (-i.s * lim - this.steer) * (1 - Math.exp(-5 * dt)); const u = this.speed, rate = Math.sign(u) * Math.min(Math.abs(u * Math.tan(Math.abs(this.steer)) / 1.04), 4.6 / Math.max(Math.abs(u), .8)) * Math.sign(this.steer); this.heading += rate * dt; this.yaw += rate * dt; this.wantLean = Math.atan(u * rate / 9.81); }
    else { this.wantLean = 0; if (this.speed > .25 && (i.f || i.s) && !(this.pushing && this.auto)) { const t = Math.atan2(-this.vel.x, -this.vel.z), d = Math.atan2(Math.sin(t - this.heading), Math.cos(t - this.heading)); this.heading += d * (1 - Math.exp(-11 * dt)); } }
    this.pos.lerpVectors(this.prev, this.cur, alpha); if (this.bumps && !this.seat) this.pos.y += this.bumps.y; this.animate(dt); throwing(this, dt, this.scene); mine(this, dt); this.follow(camera, dt);
  }
  // The head follows the camera: up only when you look up, and to the side as far as a neck allows.
  look(dt, lean, base = 0) {
    let y = Math.atan2(Math.sin(this.yaw - this.heading), Math.cos(this.yaw - this.heading)); if (this.intro || Math.abs(y) > 2.2) y = 0; y += base; const R = base ? 1.7 : 1.15;
    const e = 1 - Math.exp(-9 * dt); this.lookY += (Math.max(-R, Math.min(R, y)) - this.lookY) * e; this.lookX += ((this.intro ? 0 : Math.max(-.7, Math.min(.85, this.pitch))) - this.lookX) * e;
    this.rig.pose('head', this.lookX * .8 - lean, 0, this.lookY * .72); return [this.lookX * .2, this.lookY * .28];
  }
  animate(dt) {
    this.body.position.copy(this.pos); this.body.rotation.y = this.heading; this.body.visible = this.third && !this.within_; this.cycle.visible = this.bike; this.board.visible = !!this.skate && !this.kick;
    this.lean = (this.lean || 0) + ((this.wantLean || 0) - (this.lean || 0)) * (1 - Math.exp(-8 * dt));
    const fx = -Math.sin(this.heading), fz = -Math.cos(this.heading), T = this.terrain, slope = this.bike || this.skate ? Math.atan2(T.floorAt(this.pos.x + fx * .52, this.pos.z + fz * .52, this.pos.y) - T.floorAt(this.pos.x - fx * .52, this.pos.z - fz * .52, this.pos.y), 1.04) : 0;
    this.tilt = (this.tilt || 0) + (slope - (this.tilt || 0)) * (1 - Math.exp(-10 * dt)); this.body.rotation.order = 'YXZ'; this.body.rotation.x = this.tilt + (this.bumps?.tilt || 0); this.body.rotation.z = this.lean;
    const dash = this.bike || this.skate ? 0 : Math.min(1, Math.max(0, (this.speed - 5.7) / 2.2));      // flat out
    this.phase += this.speed * dt * (this.speed > this.walks + .4 ? 2.3 - .45 * dash : 3.4 - .5 * Math.min(1, Math.max(0, this.speed - 1.9))); const p = this.phase;
    const R = this.rig; if (!R) return; if (this.sat) return this.sat(dt, R); const sides = ['L', 'R'], ease = 1 - Math.exp(-10 * dt);
    this.person.rotation.y = 0; if (this.kick) return this.kickPose(dt, R); if (this.skate) return this.skatePose(dt, R, sides);
    if (this.spray) { const u = this.lakes[0]?.mat.uniforms, c = this.sprayC ||= new THREE.Color(); if (u?.amb) c.copy(u.amb.value).multiplyScalar(.9).add((this.sprayS ||= new THREE.Color()).copy(u.sunC.value).multiplyScalar(.22)); this.spray.step(dt, c); }
    const swimTo = !this.bike && this.sub > 1.05 ? 1 : 0; this.swim = (this.swim || 0) + (swimTo - (this.swim || 0)) * (1 - Math.exp(-5 * dt));
    if (this.swim > .02 && !this.bike) return this.swimPose(dt, R, sides);
    if (this.bike) {
      this.person.position.set(0, .045, .2); this.person.rotation.x = 0; this.wheels.forEach(w => w.rotation.z -= this.speed * dt / .34); const a = spin(this, this.speed, this.input().f > 0 && this.grounded, dt); this.cranks.rotation.x = -a;
      feet(R, a, -.18, .045, .2); const [lx, ly] = this.look(dt, -.6); R.pose('spine', -.42 + lx * .4, 0, ly);
      sides.forEach((s, i) => { const d = i ? 1 : -1; R.pose('arm' + s, 1.67, -d * .22); R.pose('fore' + s, .12, 0); });
    } else {
      const run = Math.min(1, Math.max(0, (this.speed - this.walks - .1) / 2.5)), A = Math.min(1, Math.abs(this.speed) / 1.7) * (.46 + .46 * run + .14 * dash), breathe = Math.sin(performance.now() * .0016) * .012;
      this.person.position.set(0, (Math.abs(Math.cos(p)) - 1) * .05 * A, 0); this.person.rotation.x = -.13 * run - .12 * dash;
      this.land = (this.land || 0) * Math.exp(-7 * dt); this.fly = (this.fly || 0) + ((!this.grounded && this.sub < .3 && this.air > .06 ? 1 : 0) - (this.fly || 0)) * (1 - Math.exp(-12 * dt)); const J = this.fly, L = this.land; this.person.position.y -= L * .16;
      const [lx, ly] = this.look(dt, -.18 * run - L * .3);
      R.pose('hips', 0, Math.sin(p) * .035 * A); R.pose('spine', breathe - .05 * run + lx - L * .3, -Math.sin(p) * .05 * A, ly);
      // On stairs the ground under you is a slope through the middle of the treads: stand a little higher, and set the feet on the steps.
      { const at = this.wasAt ||= new THREE.Vector3().copy(this.pos), run_ = Math.hypot(this.pos.x - at.x, this.pos.z - at.z), up = this.pos.y - at.y, g = this.grounded && !this.car && run_ > 1e-4 && run_ < 1 && this.speed > .3 ? Math.max(-.9, Math.min(.9, up / run_)) : Math.abs(this.speed) > .3 ? 0 : this.grade || 0; at.copy(this.pos); this.grade = (this.grade || 0) + (g - (this.grade || 0)) * (1 - Math.exp(-9 * dt)); }
      const C = Math.min(1, Math.max(0, (Math.abs(this.grade) - .28) / .14)) * (1 - J); {      // where the steps are known, the body comes down to the lower foot and each foot stands on its own step
        const Q = this.steps ||= { k: 0, y: 0, s: 0, f: [0, 0] }, fx = -Math.sin(this.heading), fz = -Math.cos(this.heading), e = q => 1 - Math.exp(-q * dt), Y = this.pos.y, still = Math.abs(this.speed) < .3 && this.grounded && !this.car, to = still ? settle(this.pos.x, this.pos.z, Y, fx, fz) : 0, look = d => stepAt(this.pos.x + fx * (d + Q.s), this.pos.z + fz * (d + Q.s), Y), h = [0, 1].map(i => { if (!this.grounded || this.car) return null; const a = p + i * Math.PI, d = stride(R, a, A), s = look(d); return s !== null && Math.cos(a) > .1 && A > .1 ? Math.max(s, look(d + .1) ?? s) : s; }), on = h[0] !== null && h[1] !== null;
        if (on) { const r = h.map(v => Math.max(Y - .34, Math.min(Y + .3, v))), low = Math.min(...r) + .012 - .05 * Math.min(1, A * 1.6) - Y; if (Q.k < .02) { Q.f = [...r]; Q.y = low; } r.forEach((v, i) => { Q.f[i] += (v - Q.f[i]) * e(v > Q.f[i] ? 40 : 26); }); Q.y += (low - Q.y) * e(12); } Q.k += ((on ? 1 : 0) - Q.k) * e(12); Q.s += (to - Q.s) * e(still ? 9 : 6); this.person.position.z -= Q.s; this.person.position.y += .06 * C * (1 - Q.k) + Q.y * Q.k * (1 - J);
      }
      sides.forEach((s, i) => { const a = p + i * Math.PI, d = i ? 1 : -1; R.pose('thigh' + s, Math.sin(a) * A * (1 - J * .6) + J * (i ? .55 : .15) + L * .6); R.pose('shin' + s, -Math.max(0, Math.cos(a)) * A * 1.35 * (1 - J) - .03 - J * (i ? .9 : .5) - L * 1.15); R.pose('arm' + s, -Math.sin(a) * A * .85, -d * (.27 - J * .5)); R.pose('fore' + s, .08 + A * .35 + run * .8 + dash * .35, -d * .05); const Q = this.steps, c = Math.max(C, Q.k * (1 - J)); if (c > .01) onStairs(R, s, a, Math.sin(a) * A, -Math.max(0, Math.cos(a)) * A * 1.35 - .03, this.grade, c, Q.k > .01 ? [Q.k, Q.f[i] - this.pos.y - Q.y, A] : null); });
    }
  }
  // On a scooter: one foot behind the other, both hands on the bar.
  kickPose(dt, R) {
    this.person.position.set(0, .125, 0); this.person.rotation.x = 0; const [lx, ly] = this.look(dt, 0), b = Math.sin(performance.now() * .009) * .006 * Math.min(1, Math.abs(this.speed) / 5);
    R.pose('hips', -.03, 0, -.12); R.pose('spine', -.06 + b + lx, 0, .1 + ly); R.pose('thighL', .34, -.02); R.pose('shinL', -.24); R.pose('thighR', -.12, .02); R.pose('shinR', -.3); for (const [s, e] of [['L', -1], ['R', 1]]) { R.pose('arm' + s, .6 + b, -e * .2); R.pose('fore' + s, 1 + b, -e * .3); }
  }
  // Side-on stance, front foot planted; the back foot steps off to push and the hips open towards the front.
  skatePose(dt, R, sides) {
    const e = 1 - Math.exp(-9 * dt), T = (this.pushT > 0 || this.foot) && this.grounded ? 1 : 0, w = this.pushW = (this.pushW || 0) + (T - (this.pushW || 0)) * e, q = Math.max(0, Math.min(1, 1 - (this.pushT || 0) / .9)), sw = this.drag = (this.drag || 0) + ((this.foot ? -.25 : Math.cos(q * Math.PI)) - (this.drag || 0)) * (1 - Math.exp(-22 * dt));
    if (this.weight) this.land = Math.max(this.land || 0, Math.min(.55, -this.weight.x * 6));
    const J = this.fly = (this.fly || 0) + ((this.grounded || this.air < .06 ? 0 : 1) - (this.fly || 0)) * e; this.land = (this.land || 0) * Math.exp(-7 * dt); const c = .12 + J * .25 + this.land * .35 + Math.min(.1, Math.abs(this.speed) * .015);
    this.board.rotation.z = -this.lean * .75; this.board.rotation.x = J * .22 + .14 * Math.abs(this.steer) * Math.max(0, 1 - Math.abs(this.speed)); this.board.position.y = J * .05;
    const turn = -Math.PI / 2 * (1 - .62 * w); this.person.rotation.set(0, turn, 0); this.person.position.set(0, .115 - .42 * (2 - Math.cos(.25 + c) - Math.cos(.2 + c)) - .035 * w + J * .06, .05 * w);
    const [lx, ly] = this.look(dt, -.12 - c * .4, -turn); R.pose('hips', -.1 - c * .3); R.pose('spine', -.12 - c * .3 + lx, 0, ly);
    sides.forEach((s, i) => { const d = i ? 1 : -1, back = i ? w : 0;
      R.pose('thigh' + s, (.25 + c + .1) * (1 - back) + back * (.55 * sw), d * .26 * (1 - w)); R.pose('shin' + s, -(.45 + 2 * c) * (1 - back) - back * (.12 + .45 * Math.max(0, Math.sin(q * Math.PI * 2 - 2.4))));
      R.pose('arm' + s, .15 + w * d * -sw * .5, d * (.35 + J * .5 + Math.min(.25, Math.abs(this.lean)))); R.pose('fore' + s, .35, 0); });
  }
  // Front crawl while moving, upright sculling while still, blended by speed and depth.
  swimPose(dt, R, sides) {
    const w = this.swim, go = this.crawl = (this.crawl || 0) + (Math.min(1, this.speed / .7) - (this.crawl || 0)) * (1 - Math.exp(-4 * dt)), m = w * go, ang = 1.5 * m, H = 1.1, TAU = Math.PI * 2;
    const was = this.stroke || 0; this.stroke = was + dt * (2.2 + 1.5 * Math.min(2.5, this.speed)); const t = this.stroke, idle = w * (1 - go), mix = (a, b) => a * m + b * idle, part = k => { const q = t / TAU + k; return q - Math.floor(q); }, pr = part(0);
    this.ride = (this.ride ?? .05) + (Math.max(-.2, Math.min(.3, this.sub - H - .02)) - (this.ride ?? .05)) * (1 - Math.exp(-8 * dt));      // flat out, the body lies just under the surface
    this.person.rotation.x = -ang; this.person.position.set(0, H + this.ride * m + .03 * Math.sin(t * .9) * idle - H * Math.cos(ang), H * Math.sin(ang));   // pivot at the chest, which rides at the surface
    const [lx, ly] = this.look(dt, 0), roll = rolled(pr) * m, air = breath(pr, Math.floor(t / TAU)) * m;
    R.pose('hips', 0, 0, roll * .45); R.pose('spine', .04 * m + lx * (1 - m), 0, roll * .55 + ly * (1 - m)); R.pose('head', this.lookX * .8 * (1 - m) + .32 * m * (1 - air), 0, this.lookY * .72 * (1 - m) - roll * (1 - air) - .75 * air);
    sides.forEach((s, i) => {
      const d = i ? 1 : -1, a = t + i * Math.PI, kick = t * 3 + i * Math.PI;
      R.pose('arm' + s, .75 + .2 * Math.sin(t * 1.4), d * (.35 + .3 * Math.sin(t * 1.4 + 1))); R.pose('fore' + s, .45, 0); if (m > .01) crawlArm(R, s, d, part(i ? 0 : .5), m);
      R.pose('thigh' + s, mix(.04 + .17 * Math.sin(kick), .55 + .4 * Math.sin(a)), 0, -roll * .3); R.pose('shin' + s, mix(-.16 - .15 * Math.cos(kick), -.85 + .4 * Math.cos(a)));
    });
    this.splashes(dt, R, sides, m, k => { const a = was / TAU + k, b = t / TAU + k; return Math.floor(b) > Math.floor(a); }, Math.floor(t * 3 / Math.PI) > Math.floor(was * 3 / Math.PI));
  }
  // Drops where a hand goes in and comes out, and behind the feet.
  splashes(dt, R, sides, m, past, kick) {
    const lake = this.physics.lakeAt(this.pos.x, this.pos.z); if (!lake || m < .5 || !this.third) return; const S = this.spray ||= new Spray(this.scene), V = this.wet_ ||= new THREE.Vector3(), y = lake.level, fx = -Math.sin(this.heading), fz = -Math.cos(this.heading), at = (n, l) => { this.body.updateWorldMatrix(true, false); const o = R.bones[n].o; o.updateWorldMatrix(true, false); return o.localToWorld(V.set(0, l, 0)); }, hard = .7 + .3 * Math.min(2.5, this.speed);
    sides.forEach((s, i) => { const k = i ? 0 : .5; if (past(k - .02)) { const p = at('fore' + s, .27); S.burst(p.x, y, p.z, 16, 1.5 * hard, .55, fx * .5, fz * .5); lake.drop(p.x, p.z, .35, -.07); } if (past(k - .68)) { const p = at('fore' + s, .27); S.burst(p.x, y, p.z, 7, 1.2 * hard, .3, fx * .9, fz * .9); } });
    if (kick) { const p = at(Math.random() < .5 ? 'shinL' : 'shinR', .4); S.burst(p.x, y, p.z, 9, 1.35 * hard, .45, -fx * .3, -fz * .3); lake.drop(p.x, p.z, .4, -.045); }
  }
  follow(camera, dt) {
    const eye = new THREE.Vector3(this.pos.x, this.pos.y + (this.bike ? 1.67 : 1.57) - (this.seat?.c || 0) * (this.third ? this.seat?.fixed ? .3 : .55 : this.seat?.fixed ? .42 : .8), this.pos.z);
    // Ease the eye, not the aim: mouse look stays immediate while steps and slopes are smoothed out.
    if (this.car) { if (this.eyeY !== undefined && this.carAt !== undefined) this.eyeY += this.car.ry - this.carAt; this.carAt = this.car.ry; } else this.carAt = undefined;      // an elevator takes the eyes along at once; only the knees give
    this.eyeY = this.eyeY === undefined || Math.abs(this.eyeY - eye.y) > 3 ? eye.y : this.eyeY + (eye.y - this.eyeY) * (1 - Math.exp(-12 * dt)); eye.y = this.eyeY + (this.weight?.x || 0) + (this.bumps?.jolt > .02 ? this.bumps.jolt * .035 * Math.sin(performance.now() * .05) : 0);
    this.roll = (this.roll || 0) + ((this.bike ? this.lean || 0 : 0) * .35 - (this.roll || 0)) * (1 - Math.exp(-6 * dt));
    const fov = (this.fov || 62) + (this.calm || this.indoors?.room(eye.x, eye.z, eye.y) && eye.y < 16.4 ? 0 : Math.min(12, Math.abs(this.speed) * 1.25));      // the rush of speed is for outdoors
    if (Math.abs(fov - camera.fov) > .02) { camera.fov += (fov - camera.fov) * (1 - Math.exp(-4 * dt)); camera.updateProjectionMatrix(); }
    camera.rotation.set(this.pitch, this.yaw, this.roll, 'YXZ');
    const inside = !!this.calm || !!this.indoors?.room(eye.x, eye.z, eye.y) && eye.y < 16.4; if ((inside ? .06 : .1) !== camera.near) { camera.near = inside ? .06 : .1; camera.updateProjectionMatrix(); }
    if (this.third) {
      // The camera moves as a ball, not a line, so its edges stay out of the walls.
      const I = this.indoors, back = new THREE.Vector3(0, 0, 1).applyEuler(camera.rotation), aim = new THREE.Vector3(), none = { x: 0, y: 0, z: 0 };
      const reach = (from, dir, far) => { let d = this.physics.roam(from, dir, far, inside ? .17 : .16); if (I) d = Math.min(d, I.boom(from, dir, none, d)); return this.leaves ? this.leaves(from, dir, d) : d; };
      const grow = (want, dt) => { if (this.boom === undefined) this.boom = want; if (want < this.boom) this.boom += (want - this.boom) * (1 - Math.exp(-(inside ? 22 : 12) * dt)); else this.boom += (want - this.boom) * (1 - Math.exp(-(inside ? 3 : 4) * dt)); return this.boom; };
      // A landing or a porch: a roof close above and a wall close behind. Or a narrow passage, such as the cabins of the space station: a roof and a wall on either side. There it stays near too, until there has been room for a while.
      if (this.calm || inside || this.bike || this.intro || this.skate) this.snug = false; else { const roof = this.physics.roam(eye, aim.set(0, 1, 0), 2.2, .1) < 2.2, back_ = roof ? this.physics.roam(eye, back, 3.6, .16) : 3.6, side = e => this.physics.roam(eye, aim.set(e, 0, 0).applyEuler(camera.rotation), 2, .1), narrow = roof && back_ >= 2.2 && side(1) + side(-1) < 3; if (roof && back_ < 2.2 || narrow) { this.snug = true; this.open_ = 0; } else if (this.snug && (this.open_ += roof ? dt * .4 : dt) > .8) this.snug = false; }
      const tight = this.calm || this.snug;
      if (tight) {
        // Small rooms: it stays over your shoulder at one height and only slides nearer and back. With no room at all behind you, you look through your own eyes for that moment.
        const ball = (from, dir, far) => Math.min(this.physics.roam(from, dir, far, .11), I ? I.boom(from, dir, none, far) : far), side = new THREE.Vector3(1, 0, 0).applyEuler(camera.rotation), from = eye.clone(); from.y += Math.min(.1, ball(eye, aim.set(0, 1, 0), .1));
        const far = Math.max(1.45, this.boom ?? 0), free = ball(from, back, far), wall = ball(from, side, .26); let s = 0; for (const f of [1, .75, .5, .25]) if (ball(from.clone().addScaledVector(side, wall * f), back, far) > free - .06) { s = wall * f; break; } this.shoulder = Math.min(wall, (this.shoulder ?? s) + (s - (this.shoulder ?? s)) * (1 - Math.exp(-(s < this.shoulder ? 14 : 4) * dt))); from.addScaledVector(side, this.shoulder);
        const r = ball(from, back, far); let want = Math.min(r, 1.45); for (const a of [-.35, -.17, .17, .35]) want = Math.min(want, Math.max(r * .55, ball(from, aim.copy(back).applyAxisAngle(camera.up, a), 1.45)));
        this.boom ??= want; this.boom = Math.min(r, this.boom + (want - this.boom) * (1 - Math.exp(-(want < this.boom ? 9 : 2.2) * dt))); this.roomy = this.boom > .7 ? (this.roomy || 0) + dt : 0; this.within_ = this.within_ ? this.roomy < .5 : this.boom < .36;
        this.sunk = (this.sunk ?? 0) + ((this.within_ ? 1 : 0) - (this.sunk ?? 0)) * (1 - Math.exp(-6 * dt)); eye.lerp(from.addScaledVector(back, this.boom), 1 - this.sunk); this.far = 1.8; this.lift = this.back_ = undefined; this.over = (this.over || 0) * Math.exp(-8 * dt);
      } else if (inside && !this.bike && !this.intro) {
        // Indoors it follows straight behind you. With a wall close behind, it climbs over your head and looks down past it instead of backing into it, so you never drop out of the picture.
        this.far = 1.8 + ((this.far ?? 1.8) - 1.8) * Math.exp(-2.6 * dt); const far = this.far; let safe = reach(eye, back, far), want = safe; for (const [a, share] of [[-.14, .75], [.14, .75], [-.32, .4], [.32, .4]]) { aim.copy(back).applyAxisAngle(camera.up, a); want = Math.min(want, safe + (Math.min(safe, reach(eye, aim, far)) - safe) * share); }
        const b = grow(want, dt), k = Math.max(0, Math.min(1, (1.55 - b) / 1.05)), up = .1 + .66 * k * k * (3 - 2 * k), rise = reach(eye, aim.set(0, 1, 0), up); this.lift = Math.min(rise, (this.lift ?? rise) + (rise - (this.lift ?? rise)) * (1 - Math.exp(-14 * dt)));
        const from = eye.clone(); from.y += this.lift; const w = .3 * (1 - k), side = aim.set(1, 0, 0).applyEuler(camera.rotation), s = w > .02 ? reach(from, side, w) : 0; this.shoulder = Math.min(s, (this.shoulder ?? s) + (s - (this.shoulder ?? s)) * (1 - Math.exp(-6 * dt))); from.addScaledVector(side, this.shoulder);
        const head = eye.y - .06; const r = reach(from, back, b); this.back_ = this.calm ? Math.min(b, r) : Math.min(b, r < (this.back_ ?? r) ? this.back_ + (r - this.back_) * (1 - Math.exp(-22 * dt)) : r); eye.copy(from).addScaledVector(back, this.back_);      // a corner that suddenly gets in the way moves it in over a tenth of a second, not in one frame
        const down = Math.atan2(eye.y - head, Math.max(.05, Math.hypot(eye.x - this.pos.x, eye.z - this.pos.z))), tilt = Math.max(0, Math.min(1.05, down - .28) + this.pitch); this.over = (this.over || 0) + (tilt - (this.over || 0)) * (1 - Math.exp(-12 * dt));
      } else {
        this.far = this.bike || this.intro ? 1.8 : this.boom ?? 3.6; this.over = (this.over || 0) * Math.exp(-8 * dt); this.lift = this.back_ = undefined; const side = new THREE.Vector3(this.intro ? -1.15 : .35, .15, 0).applyEuler(camera.rotation), w = side.length(), s = reach(eye, aim.copy(side).normalize(), w) / w; this.shoulder = undefined; const from = eye.clone().addScaledVector(side, s), safe = reach(from, back, this.bike ? 5 : 3.6); eye.copy(from).addScaledVector(back, Math.min(grow(safe, dt), safe));
      }
      camera.rotation.x = this.pitch - this.over;
      eye.y = Math.max(eye.y, inside ? -99 : this.terrain.heightAt(eye.x, eye.z) + .3, ...this.lakes.map(l => eye.x > l.x0 && eye.x < l.x0 + l.w && eye.z > l.z0 && eye.z < l.z0 + l.d ? l.level + .25 : -99));
      this.close = false; if (!tight) this.within_ = false;
    } else this.close = this.within_ = false;
    camera.position.copy(eye);
  }
}
