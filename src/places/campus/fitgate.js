// The way in at the University Fitness Center: a card reader on the counter, and a turnstile with three steel arms that let one person through at a time. Whoever leaves walks past on the other side of the belts.
// Nobody is held up for good: you can climb over, or come in by the way out. Then the person at the counter asks you, twice at most, to come and scan your card.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { ask, tip } from '../../people/hands.js';
import { gate as sound } from '../../audio/tone.js';

const F = 6, X = 645.25, Z = -379.585, HUB = [X, F + .93, -379.955], READER = [644.6, F + 1.2, -377.76], AXIS = new THREE.Vector3(0, -Math.sin(.955), Math.cos(.955)), PI = Math.PI, STEP = PI * 2 / 3;
export const LANE = { pass: [644.35, -379.5], spots: [[644.5, -378.5], [643.35, -378.85], [642.35, -378.95], [640.35, -378.8], [638.7, -378.8], [637.3, -379], [636.1, -379.4], [634.9, -379.7], [633.7, -379.8], [632.5, -379.8]], through: [[645.25, Z], [646.9, -379.7]], out: [[647.3, -381.9], [645.2, -382.2], [642.8, -382.37], [640.3, -382.37], [638.2, -382.37], [636.4, -381.7]] };
const THANKS = ['Thanks, have a good workout!', 'Thank you! Have a good one.', 'You’re all set. Enjoy!'], pick = a => a[Math.floor(Math.random() * a.length)], inside = p => p.x > 637.3 && p.x < 739 && p.z > -407 && p.z < -321 && p.y > 5, before = p => p.x < 645.95 && p.z < -377.6 && p.z > -386.7 && p.y < 9, lane = p => p.x > 642.4 && p.x < 645.3 && p.z > -380.6 && p.z < -378 && p.y < 7.6;

export class FitGate {
  constructor({ group, mats, physics, player, acts, life, people, bake, Kit, P }) {
    Object.assign(this, { player, life, people, physics }); this.line = []; this.scanned = false; this.sneak = 0; this.turned = 0; this.k = 0; this.green = 0; this.was = null; this.log = { through: 0, scans: 0 }; life.gate = this;
    const k = new Kit({}), v = new THREE.Vector3(0, 0, 1), rod = (a, b, r) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), l = D.length(), g = new THREE.CylinderGeometry(r, r, l, 12); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize())); g.translate(A.x + D.x * l / 2, A.y + D.y * l / 2, A.z + D.z * l / 2); k.put(P.steel, g); };
    for (let i = 0; i < 3; i++) { const d = v.clone().applyAxisAngle(AXIS, -i * STEP); rod([0, 0, 0], d.clone().multiplyScalar(.62).toArray(), .019); const g = new THREE.SphereGeometry(.019, 10, 8); g.translate(...d.multiplyScalar(.62).toArray()); k.put(P.steel, g); } rod(AXIS.clone().multiplyScalar(-.05).toArray(), AXIS.clone().multiplyScalar(.05).toArray(), .06); this.arms = bake(k, mats); this.arms.position.set(...HUB); group.add(this.arms);
    this.lamp = new THREE.Mesh(new THREE.BoxGeometry(.07, .008, .1), new THREE.MeshBasicMaterial({ color: 0xc01810, name: 'nocollide' })); this.lamp.position.set(READER[0], READER[1] + .012, READER[2] - .008); this.lamp.rotation.x = -.6; group.add(this.lamp);
    const w = physics.world; this.bar = w.createCollider(RAPIER.ColliderDesc.cuboid(.05, .47, .37).setTranslation(X, F + .47, Z)); physics.soft.add(this.bar.handle); this.card = new THREE.Mesh(new THREE.BoxGeometry(.054, .086, .003), new THREE.MeshStandardMaterial({ color: 0xf3f4f6, roughness: .35, name: 'nocollide' })); { const s = new THREE.Mesh(new THREE.BoxGeometry(.055, .022, .004), new THREE.MeshStandardMaterial({ color: 0x1f58b4, name: 'nocollide' })); s.position.y = .024; this.card.add(s); }
    acts.add(p => this.near(p));
  }
  get clerk() { return this.life.on.find(p => p.does === 'desk' && !p.hidden); }
  say(t, s = 3.4, look = 6) { const c = this.clerk; if (!c || c.talking) return; c.say(t, s); c.watch = look; }
  // What stands to choose from in the lane; after sneaking in, the reader can be reached from the hall as well.
  near(p) {
    const d = Math.hypot(p.x - READER[0], p.z - READER[2]), here = lane(p) && d < 2.4, back = this.sneak && d < 2.1 && p.y < 7.6; if (!here && !back || this.climbing) return null;
    const at = { x: READER[0], y: READER[1], z: READER[2] }; if (this.scanned) return null; return { title: 'Card reader', hint: 'scan your card', at, r: .2, first: .5, actions: [{ label: 'Scan your card', run: () => this.show(here) }, { label: 'Climb over the arms', when: () => here && p.x < X && p.x > 643.7 && !this.busy, run: () => this.climb() }] };
  }
  show(here = true) { const P = this.player, done = () => this.scan(P); this.hold(P); here ? ask(P, { n: [0, -1], at: o => o.set(...READER) }, done) : done(); }
  // a card in the hand that reaches out
  hold(who) { if (!who.rig) return; this.held = { who, t: 3.2 }; }
  scan(who) {
    const me = who === this.player, d = Math.hypot(this.player.pos.x - READER[0], this.player.pos.z - READER[2]); this.green = 2.6; this.log.scans++; sound.beep(me ? 0 : d); if (this.held?.who === who) this.held.t = Math.min(this.held.t, .5);
    if (me) { const late = this.sneak; this.scanned = true; this.sneak = 0; this.say(late ? 'Thanks for coming back! Have a good workout.' : pick(THANKS), 3.6); } else if (Math.random() < .4) this.say(pick(THANKS), 2.4, 0);
  }
  climb() { const P = this.player; this.climbing = { t: 0, x: P.cur.x, z: P.cur.z }; P.frozen = true; }
  // Set down inside by the list of places, or by a reload: that counts as having shown the card.
  watch(dt) {
    const P = this.player, p = P.pos, now = !inside(p) ? 0 : before(p) ? 1 : 2, w = this.was, far = !w || Math.hypot(p.x - w.x, p.z - w.z) > 3;
    if (now === 0 || now === 1 && w?.k === 2 && !far) { this.scanned = false; this.sneak = 0; } /* out is out: whoever comes back scans again */ else if (now === 2 && !this.scanned) { if (w?.k !== 2 || far) { if (far) { this.scanned = true; this.sneak = 0; } else { this.sneak = 1; this.wait = .5; } } }
    if (this.sneak && now === 2) { const c = this.clerk, d = c ? Math.hypot(c.pos.x - p.x, c.pos.z - p.z) : 99; if ((this.wait -= dt) < 0 && this.sneak < 3 && c && !c.talking && d < 24 && p.y < 9) { this.say(this.sneak === 1 ? 'Hey, can you scan your card, please?' : 'Excuse me, could you come back and scan your card, please?', 4.6, 9); this.sneak++; this.wait = 8; } }
    if (P.auto && !this.scanned && lane(p) && (p.x > 644.7 || Math.hypot(p.x - READER[0], p.z - READER[2]) < 1.1)) this.scan(P); this.was = { x: p.x, z: p.z, k: now };
  }
  update(dt) {
    const P = this.player; if (this.climbing) { const c = this.climbing; c.t += dt; const u = Math.min(1, c.t / 1.15), s = u * u * (3 - 2 * u); P.cur.set(THREE.MathUtils.lerp(c.x, 646.15, s), F + 1.02 * Math.sin(PI * u), THREE.MathUtils.lerp(c.z, Z, Math.min(1, s * 2.4))); P.prev.copy(P.cur); P.vel.set(0, 0, 0); if (u >= 1) { this.climbing = null; P.frozen = false; } }
    this.watch(dt); this.bar.setEnabled(!this.scanned && !this.climbing);
    // the arms go round with whoever is between them
    let u = 0, who = null; const d_ = Math.hypot(P.pos.x - X, P.pos.z - Z); const L = [P, ...this.life.on]; if (d_ < 12) for (const q of this.people?.all || []) if (q.g?.visible && q.errand) L.push(q);      /* friends who come along */ for (const q of L) { const p = q.pos; if (q.hidden || p.y > F + .3 || p.y < F - .4 || Math.abs(p.z - Z) > .42 || p.x < 644.9 || p.x > 645.72 || q === P && !this.scanned) continue; u = Math.max(u, (p.x - 644.9) / .72); who = q; } this.busy = who; const s = u * u * (3 - 2 * u), d = Math.hypot(P.pos.x - X, P.pos.z - Z);
    if (who) { this.k = Math.max(0, s); this.last = who; } else if (this.k > .001) { if (this.k > .5) { this.k = Math.min(1, this.k + dt * 5); if (this.k >= 1) { this.k = 0; this.log.through++; sound.click(d); } } else this.k = Math.max(0, this.k - dt * 4); } if (this.k > .12 !== !!this.half) { this.half = this.k > .12; if (this.half) sound.click(d); } this.arms.quaternion.setFromAxisAngle(AXIS, -STEP * this.k);
    this.green -= dt; this.lamp.material.color.setHex(this.green > 0 ? 0x18d048 : 0xc01810); this.line = this.line.filter(p => p.on && !p.hidden);
    const h = this.held; if (h && (h.t -= dt) > 0) { const b = h.who.rig?.bones['fore' + (h.who.pushing?.s || 'R')]?.o; if (b && this.card.parent !== b) { b.add(this.card); this.card.position.copy(tip(h.who.rig, h.who.pushing?.s || 'R')); } } else if (h) { this.card.removeFromParent(); this.held = null; }
  }
}
