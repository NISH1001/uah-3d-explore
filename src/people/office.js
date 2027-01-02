// People at work inside NSSTC: at their desks in the shared rooms, and walking the hallways with somewhere to be.
import * as THREE from 'three';
import { turnOf } from './unseen.js';
import { Rig } from './character.js';
import { card } from './people.js';
import { sit } from './sit.js';
import { UP } from '../places/campus/upper.js';

const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), ease = (r, dt) => 1 - Math.exp(-r * dt);
const DESK = [
  ['Did the overnight run finish?', 'Half of it. The other half ran out of disk.'], ['Is that rain, or ground clutter?', 'Clutter. It never moves.'], ['Can you look at this plot?', 'Your axis is upside down.', 'So we discovered cooling.'],
  ['The satellite pass is in ten minutes.', 'Then we have time for coffee.'], ['Why is this map blank?', 'You are looking at the ocean.'], ['Reviewer two is back.', 'What do they want now?', 'More figures.'], ['It works on my machine.', 'Then we ship your machine.'], ['Who changed the color scale?', 'Nobody ever admits to that.'],
];
// Plan points of the hallway loops: front wing and back wing on the first floor, then the same two on the second.
const LOOPS = [[[233, 850], [512, 850], [512, 1031], [234, 1033]], [[318, 112], [510, 112], [510, 300], [510, 416], [362, 416], [510, 416], [510, 300], [510, 112]], [[236, 852], [517, 852], [517, 1038], [236, 1038]], [[544.5, 230], [544.5, 418], [322, 418], [322, 230]]];   // a third number: how far apart the two directions walk there, to fit a doorway

// Whoever has a fixed desk: name, clothes, colours, and which conversation they are good for.
// name, which conversation they are good for, and the pattern on the shirt
const MATES = { orbit: ['Orbit', 1, { top: 0xefece8 }, 3, 0x1b1c20], lambda: ['Lambda', 4], cipher: ['Cipher', 6, { top: 0xe8e2d8 }, 3, 0xb4c4da], kernel: ['Kernel', 3], raster: ['Raster', 7], tensor: ['Tensor', 9, { top: 0x8d1f33 }, 2, 0x2a0d15], quasar: ['Quasar', 8], vertex: ['Vertex', 2], epoch: ['Epoch', 5] };

class Worker {
  constructor(o, scene, people) { Object.assign(this, { on: true, indoor: true, pos: new THREE.Vector3(), h: 0, v: 0, phase: rnd(0, 6), seed: rnd(0, 100), talk: 0, cool: 9, rest: 0, chat: 0, lookX: 0, lookY: 0, glance: 0, ...o }); this.g = new THREE.Group(); this.wear(this.root); this.g.visible = false; if (this.root.later) people.later(this, this.root, scene); else scene.add(this.g); }
  // As in src/people/people.js: whoever's figure has not arrived has only its bones so far.
  wear(root) { this.rig?.root.removeFromParent(); this.root = root; this.g.add(root); this.rig = new Rig(root); root.traverse(m => { if (m.isSkinnedMesh) { m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.5); } }); }
  say(text, t = 4) { if (this.bubble) { this.g.remove(this.bubble); this.bubble.material.map.dispose(); this.bubble.material.dispose(); } this.bubble = card(text, true); this.bubble.position.y = this.top + (this.name ? .2 : 0); this.g.add(this.bubble); this.talk = t; }
  get top() { return this.seat && !this.seat.stand ? 1.5 : 1.95; }
  update(dt, player, t) {
    if (this.errand) return this.errand.step(dt, player, t); const p = this.pos, d = Math.abs(player.pos.y - p.y) > 2 ? 99 : Math.hypot(player.pos.x - p.x, player.pos.z - p.z), to = Math.atan2(p.x - player.pos.x, p.z - player.pos.z); this.talk -= dt; if (this.bubble) this.bubble.visible = this.talk > 0 && !this.quiet && d < 14; if (this.tag) this.tag.visible = d < 14;
    if (this.path) {
      const q = this.path[this.at], dx = q[0] - p.x, dz = q[1] - p.z, L = Math.hypot(dx, dz), want = Math.atan2(-dx, -dz), ahead = d < 1.5 && Math.abs(turn(this.h, to)) < .9; if (L < .35) { this.at = (this.at + 1) % this.path.length; if (Math.random() < .25) this.stop_ = rnd(3, 9); }
      this.stop_ = (this.stop_ || 0) - dt; const go = this.talking || ahead || this.stop_ > 0 || this.behind?.() ? 0 : this.pace; this.v += (go - this.v) * ease(5, dt); if (this.talking) this.h += turn(this.h, to) * ease(5, dt); else if (this.v > .05) this.h += turn(this.h, want) * ease(6, dt); p.x -= Math.sin(this.h) * this.v * dt; p.z -= Math.cos(this.h) * this.v * dt; this.phase += this.v * dt * 3.5; if (!this.talking) { this.inside.apart(p, this.around(), dt); this.inside.apart(p, [player.pos], dt, 1.8); }
    }
    if ((this.next = (this.next || 0) - dt) < 0) { this.next = rnd(3, 11); this.glance = this.seat && Math.random() < .5 ? rnd(-.7, .7) : 0; this.typing = Math.random() < .7; }
    const rel = turn(this.h, to); this.rest -= dt; this.peek = (this.peek || 0) - dt; if (d < 1.8 && this.rest < 0 && Math.abs(rel) < 1.4) { this.rest = rnd(40, 90); if (Math.random() < .45) this.peek = rnd(.6, 1.2); } const see = this.talking || this.peek > 0; this.lookY += ((see ? Math.max(-1.1, Math.min(1.1, rel)) : this.mate ? Math.max(-1, Math.min(1, turn(this.h, Math.atan2(p.x - this.mate.pos.x, p.z - this.mate.pos.z)))) : this.glance) - this.lookY) * ease(4, dt); this.lookX += ((see ? .06 : this.seat ? -.1 : 0) - this.lookX) * ease(4, dt);
    this.g.position.copy(p); this.g.rotation.y = this.h; this.seat?.stand ? this.stand(t + this.seed) : this.seat ? this.sit(t + this.seed) : this.walk(t + this.seed);
  }
  sit(t) { sit(this.rig, 1, t, { lookX: this.lookX, lookY: this.lookY, talk: this.talk, typing: this.typing && !this.talking && !this.mate }); }
  stand(t) {   // at a raised desk
    const R = this.rig, type = this.typing && !this.talking && !this.mate; R.root.position.y = 0; R.pose('hips', 0, Math.sin(t * .4) * .015); R.pose('spine', .03 + Math.sin(t * 1.5) * .008, 0, this.lookY * .18); R.pose('head', this.lookX, 0, this.lookY * .72);
    for (const [i, s] of ['L', 'R'].entries()) { const d = i ? 1 : -1, g = this.talk > 0 && i ? .3 + .15 * Math.sin(t * 2.3) : 0; R.pose('thigh' + s, .02, d * .03); R.pose('shin' + s, -.03); R.pose('arm' + s, .3 + g, -d * .04); R.pose('fore' + s, 1.2 + g * .4 + (type ? Math.sin(t * 13 + i * 2) * .03 : 0), -d * .2); }
  }
  walk(t) {
    const R = this.rig, p = this.phase, A = Math.min(1, this.v / 1.3) * .42, g = this.talk > 0 ? 1 - A / .42 : 0; R.root.position.y = (Math.abs(Math.cos(p)) - 1) * .045 * A / .45; R.pose('hips', 0, Math.sin(p) * .03 * A); R.pose('spine', Math.sin(t * 1.6) * .008, -Math.sin(p) * .05 * A, -Math.sin(p) * .1 * A + this.lookY * .18); R.pose('head', this.lookX, 0, this.lookY * .72);
    for (const [i, s] of ['L', 'R'].entries()) { const a = p + i * Math.PI, d = i ? 1 : -1, carry = this.carry && !i; R.pose('thigh' + s, Math.sin(a) * A * 1.05 + .02, d * .01); R.pose('shin' + s, -Math.max(0, Math.cos(a)) * A * 1.35 - .03); R.pose('arm' + s, carry ? .25 : -Math.sin(a) * A * .85 + g * .22, -d * .05); R.pose('fore' + s, carry ? 1.35 : .12 + A * .35 + g * (.8 + .2 * Math.sin(t * 2.1 + i * 2)), carry ? .3 : 0); }
  }
}

export class Office {
  constructor(indoors, people, scene, phone) {
    this.indoors = indoors; this.list = []; const seats = indoors.seats.filter(q => !q.who && !q.own).sort(() => Math.random() - .5).sort((a, b) => b.stand - a.stand), n = Math.min(seats.length - 7, indoors.seats.length * (phone ? .3 : .55)), taken = []; let i = 0;
    for (const s of seats) { if (taken.length >= n) break; const w = new Worker({ ...people.extra(i++), seat: s }, scene, people); w.pos.set(s.at[0], s.y, s.at[1]); w.h = s.h; s.who = w; taken.push(w); this.list.push(w); }
    for (const s of indoors.seats) { const m = MATES[s.own]; if (!m) continue; s.who = m; people.fetch(s.own).then(() => {   // their figures arrive just after the start, so nobody waits for them
      const w = new Worker({ ...people.extra(m[1], s.own, m[2] || {}, m[3], m[4]), seat: s, name: m[0] }, scene, people); w.pos.set(s.at[0], s.y, s.at[1]); w.h = s.h; s.who = w; this.list.push(w); w.tag = card(m[0]); w.tag.position.y = w.top; w.g.add(w.tag); people.physics.folk.set(w, w); }); }
    for (const s of phone ? [] : indoors.seats2) { const w = new Worker({ ...people.extra(i++), seat: s }, scene, people); w.pos.set(s.at[0], s.y, s.at[1]); w.h = s.h; this.list.push(w); }      // a few in the second floor's rooms
    const F = [2.47, 1.15, UP, UP]; LOOPS.forEach((loop, k) => { for (let j = 0; j < (phone ? 1 : k < 2 ? 3 : 2); j++) { const back = j % 2, path = (back ? [...loop].reverse() : loop).map(([x, y, o = 3]) => indoors.world(x + (back ? o : -o), y + (back ? o : -o))), L = path.length, at = Math.floor(j * L / 4) % L, a = path[(at + L - 1) % L], b = path[at], f = rnd(.2, .8), w = new Worker({ ...people.extra(i++), path, at, pace: rnd(1, 1.35), carry: j === 1 }, scene, people); w.pos.set(a[0] + (b[0] - a[0]) * f, F[k] + indoors.D.base, a[1] + (b[1] - a[1]) * f); this.list.push(w); w.inside = indoors; w.around = () => [...this.list, ...indoors.visitors].filter(o => o !== w && !o.seat && !(o.inn?.s > 0)).map(o => o.pos); w.behind = () => this.list.some(o => o !== w && o.path && Math.abs(o.pos.y - w.pos.y) < 1 && Math.hypot(o.pos.x - w.pos.x, o.pos.z - w.pos.z) < 1 && Math.abs(turn(w.h, Math.atan2(w.pos.x - o.pos.x, w.pos.z - o.pos.z))) < .7 && Math.abs(turn(w.h, o.h)) < 1); } });
    this.wait = 3; people.others = this.list; for (const w of this.list) people.physics.folk.set(w, w);   // solid to the player, like everybody else
  }
  // Something they have not just said.
  fresh() { const L = DESK.filter(l => !(this.past ||= []).includes(l)), l = pick(L); this.past = [...this.past, l].slice(-Math.floor(DESK.length / 2)); return l; }
  update(dt, player, t) {
    const P = player.pos, near = P.y < 16 && (this.indoors.within(P.x, P.z, P.y) || this.indoors.near(P, 6)), tall = this.indoors.within(P.x, P.z, P.y) ? 3.4 : 7; for (const w of this.list) { const d = Math.hypot(w.pos.x - P.x, w.pos.z - P.z); if (!w.errand) w.g.visible = !!near && d < 42 && Math.abs(w.pos.y - P.y) < tall; if (w.g.visible || w.path || w.errand) { const s = turnOf(w, dt); if (s) w.update(s, player, t); } }
    for (const d of this.indoors.doors) if (d.hold && !d.want && this.list.some(w => w.path && Math.hypot(w.pos.x - d.x, w.pos.z - d.z) < 1.9)) d.want = d.hold;
    if (!near) return;
    if (this.chat) { const c = this.chat; if ((c.t -= dt) < 0) { const line = c.lines[c.i], n = c.who.length, k = c.i++, w = c.who[k < 2 || n < 3 || k % 2 ? k % 2 : 2 + (k / 2 - 1) % (n - 2)]; if (!line || c.who.some(q => q.talking || q.errand)) { for (const q of c.who) q.mate = null; this.chat = null; this.wait = rnd(5, 14); } else { c.t = 1.4 + line.length * .06; for (const q of c.who) if (q !== w) q.mate = w; w.say(line, c.t); this.ties?.heard(w, c.who, line); } } }
    else if ((this.wait -= dt) < 0) { this.wait = 4; const s = this.list.filter(w => w.seat && !w.talking && Math.abs(w.pos.y - P.y) < 2 && Math.hypot(w.pos.x - P.x, w.pos.z - P.z) < 13), a = s.length && pick(s), b = a && s.find(w => w !== a && Math.hypot(w.pos.x - a.pos.x, w.pos.z - a.pos.z) < 2.8); if (b) { const more = s.filter(w => w !== a && w !== b && Math.min(Math.hypot(w.pos.x - a.pos.x, w.pos.z - a.pos.z), Math.hypot(w.pos.x - b.pos.x, w.pos.z - b.pos.z)) < 3.6).slice(0, 2); a.mate = b; b.mate = a; for (const w of more) w.mate = a; this.chat = { who: [a, b, ...more], lines: this.fresh(), i: 0, t: .5 }; } }
  }
}
