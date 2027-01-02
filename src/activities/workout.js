// Working out upstairs in the Fitness Center: running on a treadmill and riding an exercise bike. The place stays, the legs go; W is faster, S is slower, and a small sign counts the time, the distance and the calories.
import * as THREE from 'three';
import { F1 } from '../places/campus/fitin.js';
import { MILLS } from '../people/ufclife.js';
import { figure, upright } from '../people/calm.js';
import './workout.css';

const { sin, cos, PI, hypot, max, min, abs } = Math, sm = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, turn = (a, b) => Math.atan2(sin(b - a), cos(b - a)), EAST = -PI / 2;
const ZS = [-375.3, -374.1, -372.9, ...Array.from({ length: 14 }, (_, k) => -370.9 + k * 1.2)], MPH = 2.23694;
// back: how far behind the middle one gets on; y: how high one is on it; levels in metres a second
const KIND = {
  mill: { title: 'Treadmill', back: 1.4, y: .186, low: .45, top: 5.4, levels: [['Walk', 1.35], ['Jog', 2.7], ['Run', 4.2]] },
  bike: { title: 'Exercise bike', back: 1, y: 0, low: 1, top: 13, levels: [['Easy ride', 4.5], ['Steady ride', 7], ['Hard ride', 10]] } };
export const MACHINES = ZS.flatMap((z, i) => [i > 2 && ['bike', 660.9, z], i % 2 === 0 && ['mill', 657.6, z], i % 2 === 0 && i < 14 && ['mill', 654.3, z]]).filter(Boolean).map(([kind, x, z]) => ({ kind, x, z, run: kind === 'mill' && x > 656 ? MILLS.find(m => abs(m[1] - z) < .1) : null }));
// Calories in a second for somebody of 70 kg: walking and running after the usual formulas for oxygen, riding by its effort. Standing still burns next to nothing and is not counted.
const burn = (kind, v) => v < .3 ? 0 : kind === 'mill' ? (3.5 + v * 60 * (.1 + .1 * sm((v - 1.9) / .5))) * 70 / 200 / 60 : (.6 + .8 * v) * 70 / 3600;
// The bike: its pedals go round this point, so far from the middle, and this far out
const CRANK = { y: .34, z: -.03, r: .155, x: .13 }, P = a => [[0, cos(a), sin(a)], [0, sin(a), -cos(a)]];
const riding = (a, bob) => { const foot = s => { const q = a + (s > 0 ? PI : 0), dip = -.12 - .2 * cos(q); return { p: [s * CRANK.x, CRANK.y + CRANK.r * cos(q) + .095, CRANK.z - CRANK.r * sin(q) + .06], toe: [0, dip, -1], up: [0, 1, dip] }; }; return { hip: [bob * .012, 1.035, .33], pel: P(-.3), chest: P(-.52), head: P(-.12), feet: [foot(-1), foot(1)], knee: [[-.05, .2, -1], [.05, .2, -1]], arms: [-1, 1].map(s => ({ p: [s * .2, 1.15, -.4], f: [0, -.15, -1], n: [0, -1, 0], pole: [s * .5, -1, .2] })) }; };

export class Workout {
  // o: scene, player, acts, guide, life, say
  constructor(o) {
    Object.assign(this, o); this.state = null; this.k = 0; this.a = 0; this.v = 0; const M = new THREE.MeshStandardMaterial({ color: 0x8c9196, roughness: .35, metalness: .7 }), D = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: .8 }); this.bikes = MACHINES.filter(m => m.kind === 'bike');
    // arms and pedals, apart from the frame so that they can turn
    const at = (g, x, y, z) => g.translate(x, y, z), arm = s => at(new THREE.BoxGeometry(.018, CRANK.r + .03, .03), s * .085, s * -CRANK.r / 2, 0), pedal = s => at(new THREE.BoxGeometry(.095, .025, .09), s * .14, 0, 0), n = this.bikes.length, inst = (g, m, k = n) => { const q = new THREE.InstancedMesh(g, m, k); q.castShadow = false; q.receiveShadow = true; q.frustumCulled = false; this.g.add(q); return q; };
    this.g = new THREE.Group(); this.g.name = 'pedals'; this.scene.add(this.g); this.arms = [-1, 1].map(s => inst(arm(s), M)); this.axle = inst(new THREE.CylinderGeometry(.018, .018, .19, 10).rotateZ(PI / 2), M); this.pedals = [-1, 1].map(s => inst(pedal(s), D)); this.O = new THREE.Object3D(); this.bikes.forEach((_, i) => this.crank(i, i * 1.3));
    const e = this.sign = document.createElement('div'); e.id = 'workout'; e.hidden = true; document.getElementById('hud').append(e); this.acts.add(p => this.menu(p));
    addEventListener('keydown', q => { if (this.state === 'on' && !q.repeat && q.code === 'Space' && !this.player.frozen) this.stand(); });
  }
  crank(i, a) { const O = this.O, m = this.bikes[i]; O.rotation.order = 'YXZ'; const put = (q, y, z, r) => { const f = -z; O.position.set(m.x + f, F1 + y, m.z); O.rotation.set(r, EAST, 0); O.updateMatrix(); q.setMatrixAt(i, O.matrix); q.instanceMatrix.needsUpdate = true; }; for (const q of [...this.arms, this.axle]) put(q, CRANK.y, CRANK.z, -a); [-1, 1].forEach((s, k) => { const b = a + (s > 0 ? PI : 0); put(this.pedals[k], CRANK.y + CRANK.r * cos(b), CRANK.z - CRANK.r * sin(b), 0); }); }
  behind(m) { return m.x - KIND[m.kind].back; }
  taken(m) { return !!m.run && !!this.life?.taken.has(m.run) || (this.life?.on || []).some(q => !q.hidden && q.lv === 2 && hypot(q.pos.x - m.x, q.pos.z - m.z) < .6); }
  menu(p) {
    const { player } = this; if (this.state) { if (this.state !== 'on') return null; const m = this.m, K = KIND[m.kind]; return { title: K.title, seated: true, hint: 'change the speed', at: { x: m.x, y: F1 + 1.2, z: m.z }, first: 2, r: .5, actions: [{ label: 'Faster', run: () => this.set(this.want + K.top * .09) }, { label: 'Slower', run: () => this.set(this.want - K.top * .09) }, ...K.levels.map(([label, v]) => ({ label, run: () => this.set(v) })), { label: 'Get off', run: () => this.stand() }] }; }
    if (abs(p.y - F1) > .5 || p.x < 651.5 || p.x > 661.5 || player.mode !== 'walk') return null; let b = null, d = .85; for (const m of MACHINES) { const q = hypot(p.x - this.behind(m), p.z - m.z); if (q < d) { d = q; b = m; } } if (!b) return null; const K = KIND[b.kind];
    return { title: K.title, hint: this.taken(b) ? '' : b.kind === 'mill' ? 'use the treadmill' : 'ride the exercise bike', note: this.taken(b) ? 'Somebody is on this treadmill' : '', at: { x: b.x, y: F1 + 1.1, z: b.z }, first: .4, r: .6, actions: this.taken(b) ? [{ label: 'Somebody is on this treadmill', run: () => this.say('Try the next one.', 3) }] : K.levels.map(([label, v]) => ({ label, run: () => this.start(b, v) })) };
  }
  set(v) { const K = KIND[this.m.kind]; if (v < K.low * .9) return this.stand(); this.want = min(K.top, max(K.low, v)); }
  start(m, v) { const { player } = this; if (this.state || player.seat) return; this.guide.stop(); this.m = m; this.want = v; this.state = 'walk'; this.t = 0; this.k = 0; this.v = 0; this.secs = 0; this.far = 0; this.kcal = 0; player.keys.clear(); if (m.run) this.life?.taken.add(m.run); }
  stand() { if (this.state === 'walk') this.end(); else if (this.state === 'on' || this.state === 'up') this.state = 'slow'; }
  // At once, wherever the player is: also when they are carried off to another place.
  leave() { this.end(); }
  end() { const { player, m } = this; if (!this.state) return; this.state = null; player.auto = null; if (player.seat === this.seat) player.seat = null; this.seat = null; player.speed = 0; player.vel.set(0, 0, 0); if (player.rig) { if (m.kind === 'bike') upright(player.rig); player.rig.root.position.set(0, 0, 0); } if (m.run) this.life?.taken.delete(m.run); this.sign.hidden = true; if (this.secs > 5) this.say(`${m.kind === 'mill' ? 'Treadmill' : 'Bike'}: ${this.count()}`, 5); }
  count() { const s = Math.floor(this.secs); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}, ${(this.far / 1609.34).toFixed(2)} miles, ${Math.floor(this.kcal)} cal`; }
  place(x, y, z) { const P_ = this.player; for (const q of [P_.cur, P_.prev, P_.pos]) q.set(x, y, z); }
  update(dt) {
    const { player } = this, P_ = player.cur; this.g.visible = P_.x > 620 && P_.x < 745 && P_.z > -412 && P_.z < -335; if (!this.state) return; const m = this.m, K = KIND[m.kind], x0 = this.behind(m), stick = player.stick || {}, on = (...k) => k.some(q => player.keys.has(q));
    if (hypot(P_.x - m.x, P_.z - m.z) > 4 || abs(P_.y - F1) > 1.5 || this.guide.on && this.state === 'walk' || this.seat && player.seat !== this.seat) return this.end();
    if (this.state === 'walk') { const x = x0 - P_.x, z = m.z - P_.z, r = hypot(x, z); this.t += dt; if (r > .1 && this.t < 2.5) { const v = min(.6, .2 + r * .6); player.auto = { x: x / r * v, z: z / r * v }; return; } player.auto = null; player.heading += turn(player.heading, EAST) * (1 - Math.exp(-9 * dt)); if (abs(turn(player.heading, EAST)) > .06) return; if (r > .9) return this.end();
      this.from = { x: P_.x, z: P_.z }; this.state = 'up'; player.vel.set(0, 0, 0); player.seat = this.seat = { c: 0, fixed: true, stand: () => this.stand(), leave: () => this.leave() }; this.sign.hidden = false; }
    const off = this.state === 'slow' || this.state === 'down', free = !player.frozen, f = free ? (on('KeyW', 'ArrowUp') ? 1 : 0) - (on('KeyS', 'ArrowDown') ? 1 : 0) + (abs(stick.f || 0) > .4 ? stick.f : 0) : 0;
    if (this.state === 'on') { if (f) { const v = this.want + max(-1, min(1, f)) * K.top * .2 * dt; if (v < K.low) this.stand(); else this.want = min(K.top, v); } } else if (this.guide.on) this.stand();
    const to = this.state === 'on' ? this.want : 0; this.v += max(-dt * K.top * .45, min(dt * K.top * .22, to - this.v)); if (this.state === 'slow' && this.v < .05) { this.v = 0; this.state = 'down'; }
    if (this.state === 'up') { this.k = min(1, this.k + dt / 1.5); if (this.k === 1) this.state = 'on'; } else if (this.state === 'down') { this.k -= dt / 1.5; if (this.k <= 0) { this.place(this.from.x, F1 + .02, this.from.z); return this.end(); } }
    if (this.state === 'on' || this.state === 'slow') { this.secs += dt; this.far += this.v * dt; this.kcal += burn(m.kind, this.v) * dt; }
    const k = sm(this.k), bike = m.kind === 'bike', x = this.from.x + (m.x + (bike ? 0 : -.12) - this.from.x) * k, z = this.from.z + (m.z - this.from.z) * k, side = bike ? sin(PI * k) * .42 : 0; this.place(x, F1 + .02 + (K.y - .02) * sm((this.k - .15) * 3), z + side); player.heading = EAST; player.grounded = true; player.air = 0; player.vel.set(0, 0, 0); this.seat.c = bike ? -.1 * k : 0;
    player.speed = this.state === 'up' || this.state === 'down' ? sin(PI * k) * 1.1 : bike ? 0 : this.v; if (bike) { this.a += this.v * dt * 1.05; this.crank(this.bikes.indexOf(m), this.a); }
    const s = `${(this.v * MPH).toFixed(1)} mph`, c = this.count().split(', '), line = `${s}|${c}`; if (line !== this.line) { this.line = line; this.sign.replaceChildren(...[s, ...c].map((t, i) => Object.assign(document.createElement(i ? 'span' : 'b'), { textContent: t }))); }
  }
  // After the body has been put in its standing or running pose for this frame.
  pose(t) { const R = this.player.rig; if (!R || !this.seat || this.m.kind !== 'bike') return; const p = riding(this.a, sin(this.a) * min(1, this.v / 6)); figure(R, { a: p, b: p, k: 1, w: sm((this.k - .35) / .65), z: 0, y: 0, t, sway: 0 }); }
}
