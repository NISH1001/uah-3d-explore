import * as THREE from 'three';
import { hand, tapping } from './hands.js';

// Nexus is always on the way to somebody. A lunch bag in the hand, and round and round: the open space by the back stairs, the two collaborative spaces, the Cave,
// back again, and up to the fourth floor with the elevator. The last stop is the desk in the shared office up there (src/places/campus/sharedoffice.js), for a longer sit.
// Stops are in plan units, like everything in src/places/campus/inside.js. An order, a call or a talk goes first, and the round goes on from there afterwards.
const STOPS = [
  { at: [404, 652], stay: [22, 38], say: ['Has anybody seen my other bag?', 'I had lunch in here somewhere.'] },
  { at: [322, 646], stay: [16, 26], say: ['Quick question, anybody. No, a different quick question.', 'You two should talk. You are doing the same thing.'] },
  { meet: true, at: [440, 760], stay: [12, 20], say: ['Nobody has time. Good sign, or bad sign?', 'The room is free. The people are not.'] },
  { at: [470, 808], stay: [16, 26], say: ['Is this the meeting? It looks like a meeting.', 'Don’t get up. I’m only passing.'] },
  { at: [350, 150], stay: [18, 30], say: ['It is always night in the Cave.', 'Who broke it, and who is already fixing it?'] },
  { at: [322, 646], stay: [10, 18], say: ['Me again.', 'I forgot what I came for. It will come back.'] },
  { lift: true, stay: [50, 95] },
];
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], turn = (a, b) => ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI, W = new THREE.Vector3(), Q = new THREE.Quaternion();

function lunch() {
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#d9ceb4'; q.fillRect(0, 0, 128, 128); for (let i = 0; i < 1500; i++) { q.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.10)' : 'rgba(80,60,30,.08)'; q.fillRect(Math.random() * 128, Math.random() * 128, 3, 1); }
  q.strokeStyle = '#2f5d62'; q.lineWidth = 5; q.beginPath(); for (let i = 0; i < 3; i++) { q.moveTo(34 + i * 30, 46); q.lineTo(64, 86); } q.stroke(); q.fillStyle = '#2f5d62'; for (const [x, y] of [[34, 46], [64, 46], [94, 46], [64, 86]]) { q.beginPath(); q.arc(x, y, 9, 0, 7); q.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const cloth = new THREE.MeshStandardMaterial({ map: t, roughness: .95 }), plain = new THREE.MeshStandardMaterial({ color: 0xcdbf9f, roughness: .95 });
  // a small upright bag with a folded top and two short handles
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const b = new THREE.BoxGeometry(.13, .2, .23, 2, 4, 4), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const k = (p.getY(i) + .1) / .2; p.setX(i, p.getX(i) * (1 - .55 * k * k)); } b.computeVertexNormals(); add(b, cloth, 0, -.19, 0); add(new THREE.BoxGeometry(.05, .03, .225), new THREE.MeshStandardMaterial({ color: 0x2f5d62, roughness: .8 }), 0, -.085, 0);
  for (const x of [-.022, .022]) add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[x, -.09, -.06], [x * .6, -.03, -.05], [0, 0, -.02], [0, 0, .02], [x * .6, -.03, .05], [x, -.09, .06]].map(v => new THREE.Vector3(...v))), 20, .007, 6), plain, 0, 0, 0);
  return g;
}

export class Rounds {
  constructor(people, indoors, player) { Object.assign(this, { people, I: indoors, player, i: 0, left: 0, state: 'new', walk: 0 }); }
  get who() { return this.p ||= this.people.cast.find(p => p.kind === 'nexus'); }
  get lift() { return this.I.lifts.list.filter(l => !l.big).at(-1); }      // the small one by the back entrance
  at(s) { return this.I.world(...s); }
  car() { const [a, b, c, d] = this.lift.car; return this.at([(a + c) / 2, (b + d) / 2]); }
  go(p, to, tail = []) { const w = this.I.way([p.pos.x, p.pos.z], to); if (!w) return false; p.inn.path = [...w, ...tail]; p.pace = 1.35; this.walk = 0; return true; }
  next() { this.i = (this.i + 1) % STOPS.length; this.state = 'start'; }
  update(dt, time) {
    const p = this.who; if (!p?.g || !p.on) return; if (!this.bag) { this.bag = lunch(); p.g.add(this.bag); } const N = p.inn, busy = p.errand || p.talking;
    if (p.up) this.away(p, dt, time);
    else if (N && !busy) {
      p.act.left = 1e9; if (N.seat) { N.seat.who = null; N.seat = null; N.path = []; } const s = STOPS[this.i];
      if (this.state === 'new') { const [x, z] = this.at(s.at); p.pos.set(x, this.I.room(x, z)[4] + this.I.D.base, z); N.y = p.pos.y; N.s = 0; N.path = []; this.state = 'stay'; this.left = rnd(...s.stay); }
      else if (this.held) { this.held = false; if (this.state === 'walk' || this.state === 'press') this.state = 'start'; }      // an order or a talk came between: go on from here
      else if (this.state === 'start') { const A = this.people.errands?.agents; if (s.lift && A && this.I.seats.some(q => q.own === p.kind)) { this.next(); A.run(p, 'work at your desk for a while', { own: true, plan: [['go_to', { place: 'your desk' }]] }); this.carry(p); return; } if (s.meet && this.day?.meet(false)) { this.next(); this.carry(p); return; } this.state = 'walk'; if (!this.go(p, s.lift ? this.lift.call[0] : this.at(s.at))) this.next(); }
      else if (this.state === 'walk') { if ((this.walk += dt) > 150) this.next(); else if (!N.path.length) { this.state = s.lift ? 'press' : 'stay'; this.left = s.lift ? 0 : rnd(...s.stay); this.rung = false; if (!s.lift && Math.random() < .6) p.say(pick(s.say), 3.4); } }
      else if (this.state === 'stay') { if ((this.left -= dt) < 0) this.next(); }
      else if (this.state === 'press') this.press(p, dt);
    } else if (busy) this.held = true;
    this.carry(p);
  }
  // Presses the button with the free hand, once, and waits until the elevator is there, open, and nobody else is in it.
  press(p, dt) {
    const l = this.lift, k = tapping(p, dt); if (k) { p.h += turn(p.h, k.want) * (1 - Math.exp(-9 * dt)); if (k.go) { const v = Math.min(k.go, k.r / dt); p.pos.x += k.x * v * dt; p.pos.z += k.z * v * dt; p.phase += v * dt * 3.5; } p.g.position.copy(p.pos); p.g.rotation.y = p.h; hand(p, dt); return; }
    if (this.I.lifts.of(this.player.cur) === l) return; if (!this.rung) { this.rung = true; if (l.open < .95) { this.I.lifts.ask(l, 0, false, p); if (p.pushing) return; } }
    if (l.trip) return; if (l.floor !== 0) { if (l.go === undefined) { l.go = 0; l.want = 0; } return; } l.want = 1; l.wait = 4; if (l.open > .95) { p.up = 2; this.state = 'in'; }
  }
  // In the doorway and on the fourth floor the round walks by itself; whoever phones meanwhile waits until the doors open.
  away(p, dt, time) {
    const l = this.lift, mine = this.I.lifts.of(this.player.cur) === l, call = l.call[0]; p.talk -= dt;
    if (this.state === 'in') {
      l.want = 1; l.wait = 3; if (this.step(p, this.car(), dt, time)) this.state = 'shut';
    } else if (this.state === 'shut') {      // looks out, and the doors close
      this.step(p, null, dt, time, call); if (mine) { p.say('Fourth floor, badge only. You take this one.', 3.5); this.state = 'back'; return; }
      l.want = 0; if (l.open <= .01) { p.up = 1; p.g.visible = false; p.body.setEnabled(false); p.pos.set(call[0], this.I.lifts.base + l.floors[0], call[1]); this.state = 'four'; this.left = rnd(...STOPS.at(-1).stay); }
    } else if (this.state === 'four') { this.left -= dt; if ((this.left < 0 || p.errand) && !mine && !l.trip && l.open <= .01) { if (l.floor !== 0) { l.go ??= 0; l.want = 0; } else { const [x, z] = this.car(); p.pos.set(x, this.I.lifts.base + l.y, z); p.h = Math.atan2(x - call[0], z - call[1]); p.v = 0; p.up = 2; p.g.visible = true; p.body.setEnabled(true); this.state = 'doors'; } } }
    else if (this.state === 'doors') { l.want = 1; l.wait = 4; this.step(p, null, dt, time, call); if (l.open > .95) this.state = 'out'; }
    else if (this.state === 'out' || this.state === 'back') { l.want = 1; l.wait = 3; if (this.step(p, call, dt, time)) { p.up = 0; if (p.inn) p.inn.y = p.pos.y; if (this.state === 'out') { this.i = STOPS.length - 1; this.next(); } else { this.state = 'stay'; this.left = 9; this.i = STOPS.length - 2; } } }
  }
  // One step straight ahead, or on the spot with a look at something.
  step(p, to, dt, time, look) {
    const q = to || look, dx = q[0] - p.pos.x, dz = q[1] - p.pos.z, r = Math.hypot(dx, dz), w = Math.atan2(-dx, -dz), go = to && r > .08 && Math.abs(turn(p.h, w)) < .7 ? 1.15 : 0; if (r > .05) p.h += turn(p.h, w) * (1 - Math.exp(-7 * dt)); p.v += (go - p.v) * (1 - Math.exp(-8 * dt)); if (go) { const k = Math.min(r, p.v * dt) / r; p.pos.x += dx * k; p.pos.z += dz * k; }
    p.phase += p.v * dt * 3.5; p.g.position.copy(p.pos); p.g.rotation.y = p.h; p.body.setTranslation(p.pos, false); const d = Math.hypot(this.player.pos.x - p.pos.x, this.player.pos.z - p.pos.z); p.g.visible = d < 60; if (p.tag) p.tag.visible = d < 14; if (p.bubble) p.bubble.visible = p.talk > 0 && d < 16; p.phone.visible = false; p.pose(time); return !!to && r <= .1;
  }
  // The bag hangs straight down from the left hand; whoever sits puts it on the floor.
  carry(p) {
    const b = this.bag, sits = Math.max(p.inn?.s || 0, p.errand?.s || 0); if (!p.g.visible) return; if (sits > .3) { b.position.set(-.42, .3, -.1); b.rotation.set(0, .3, 0); return; }
    p.g.updateMatrixWorld(true); const f = p.rig.bones.foreL.o; f.getWorldPosition(W); f.getWorldQuaternion(Q); const h = new THREE.Vector3(0, .32 * p.rig.root.scale.x, 0).applyQuaternion(Q).add(W); p.g.worldToLocal(h); const side = Math.sign(h.x) || -1; b.position.set(h.x + side * .035, h.y, h.z); b.rotation.set(-h.z * .35, 0, side * .05);
  }
}
