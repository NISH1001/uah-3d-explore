// A few people without names who walk along Wynn Drive (wynnway.js), up one block and back. They are there only while somebody is near the road, always within sight of a short walk, and have a
// little to say about the road, the weather and where they are off to. Built like the passers-by of the campus (passers.js). Nobody walks along the highway.
import * as THREE from 'three';
import { Passer, Passers } from './passers.js';
import { KINDS } from './people.js';
import { roadAt, kerbAt, alongRoad } from '../places/highway/wynnway.js';

const NEAR = 170, AWAY = 190, BLOCKS = [[45, 628], [694, 1560], [1620, 1835]], pick = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a);
const TALKS = [
  { is: 'Neighbor', hi: ['Morning!', 'Hey there.'], topics: [['Out for a walk?', { say: 'Every day, if it’s dry. Up to the light and back. The light is the exciting part.', ask: [['How long does it take?', 'Half an hour. Forty minutes if I meet somebody who asks questions.'], ['Have a good one!', 'You too. Watch the cars.']] }], ['Where does this road go?', 'South you come to the campus. North is University Drive, and MidCity is a bit west of that.']] },
  { is: 'Walker', hi: ['Hi!', 'Hello.'], topics: [['Is it far to MidCity?', { say: 'On foot? Far enough to regret the shoes. By car it’s only a few minutes.', ask: [['Which way?', 'Up to University Drive, then left. You can’t miss it: everybody there is looking for parking.'], ['I’ll drive, then.', 'Smart. There’s coffee at the other end.']] }]] },
  { is: 'Commuter', hi: ['Hey.', 'Oh, hi.'], topics: [['Did you miss your ride?', { say: 'I parked too far away on purpose. My watch says I have to move more.', ask: [['Is the watch right?', 'It’s always right. That’s what’s so annoying about it.'], ['Good for you.', 'Tell that to my knees.']] }]] },
  { is: 'Student', hi: ['Hey, how’s it going?', 'Hi there.'], topics: [['Are you walking to campus?', { say: 'Yes. It’s straight down the road, and I think better when nobody can email me.', ask: [['What are you thinking about?', 'Lunch, mostly. And one equation that won’t behave.'], ['Good luck today.', 'Thanks!']] }], ['Is there a lot of traffic here?', 'Mornings and evenings. In between you can hear the birds.']] },
  { is: 'Neighbor', hi: ['Nice day, isn’t it?', 'Hello!'], topics: [['Do you live around here?', { say: 'Close by. It’s quiet, there are trees, and everything’s ten minutes away.', ask: [['Everything?', 'Everything except a parking spot on a Friday night.'], ['Sounds nice.', 'It is. Don’t tell too many people.']] }]] }];

class Stroller extends Passer {
  get nameless() { return true; }      // the bubble says only what they are
  *live() {
    yield; for (;;) { const [a, b] = this.block; if (this.s > b - 12) this.dir = -1; else if (this.s < a + 12) this.dir = 1; else if (Math.random() < .2) this.dir *= -1;
      const to = Math.max(a, Math.min(b, this.s + this.dir * rnd(50, 160))), pts = []; for (let s = this.s + this.dir * 9; (to - s) * this.dir > 0; s += this.dir * 9) pts.push({ ...this.M.step(s, this.hand), s }); for (const p of pts) { yield* this.along([p]); this.s = p.s; }
      if (Math.random() < .5) { this.act = { k: Math.random() < .6 ? 'phone' : 'look' }; const h = this.h; for (let t = rnd(5, 16); t > 0;) { const dt = yield; t -= dt; this.still(h, dt); } this.act = null; } }
  }
}
export class WayWalkers {
  constructor({ people, scene, physics, traffic, touch, cars, trees }) {
    Object.assign(this, { people, scene, physics, traffic, touch, cars, list: [], on_: [], taken: new Set(), eye: new THREE.Vector3(), dir: new THREE.Vector3(), now: [], warm: false, awake: false, count: 0, n: 0, max: touch ? 3 : 5, spots: new Map(), trees: trees.filter(([x, z]) => { const r = alongRoad(x, z); return r && Math.abs(r[1]) < 30; }).map(([x, z]) => [x, z]) });
    const old = people.passing, me = this; people.passing = { setCount(n) { old.setCount(n); me.setCount(n); }, get on() { return [...old.on || [], ...me.awake ? me.on_ : []]; }, update(...a) { old.update(...a); me.update(...a); } };
  }
  get on() { return this.on_; }
  ground(x, z) { return this.people.ground(x, z); }
  avoid(...a) { return Passers.prototype.avoid.apply(this, a); }
  chat() { return []; }
  unseen(p) { const x = p.x - this.eye.x, z = p.z - this.eye.z, d = Math.hypot(x, z); return d > 130 || d > 30 && (x * this.dir.x + z * this.dir.z) / d < .3; }
  // Where one walks at s metres along the road, on its east (1) or west (-1) side: behind the kerb, and round the trees there
  step(s, hand) {
    const key = Math.round(s / 3) * hand + (hand < 0 ? -.5 : 0); let p = this.spots.get(key); if (p) return p;
    for (const m of [2.2, 3, 1.5, 4, 5.2, 6.5]) { const [x, z] = roadAt(s, kerbAt(s, hand) + hand * m); p = { x, z }; if (!this.trees.some(([a, b]) => Math.hypot(a - x, b - z) < 1.3)) break; } this.spots.set(key, p); return p;
  }
  setCount(n) { this.count = n; this.on_ = this.list.slice(0, this.wanted); this.wake(this.awake); }
  get wanted() { return this.count ? Math.max(1, Math.min(this.max, Math.ceil(this.count * .4))) : 0; }
  wake(on) { this.awake = on; this.list.forEach((p, i) => p.show(on && i < this.on_.length)); if (this.people.list) this.people.all = [...this.people.list, ...this.people.passing.on || []]; }
  // To a place near whoever plays that they do not see just now
  settle(p, s0) {
    for (let k = 0; k < 24; k++) { const s = s0 + rnd(25, AWAY - 30) * (Math.random() < .5 ? -1 : 1), block = BLOCKS.find(([a, b]) => s > a && s < b), hand = Math.random() < .6 ? 1 : -1; if (!block) continue; const q = this.step(s, hand); if (!this.unseen(q) || this.on_.some(o => o !== p && !o.hidden && Math.hypot(o.pos.x - q.x, o.pos.z - q.z) < 22)) continue;
      Object.assign(p, { s, hand, block, dir: Math.random() < .5 ? 1 : -1, act: null }); p.put(q.x, q.z, 0); const r = this.step(s + p.dir * 9, hand); p.h = Math.atan2(q.x - r.x, q.z - r.z); p.life = p.live(); p.life.next(); p.hide(false); return true; } return false;
  }
  add() { const i = this.list.length, kind = KINDS[(i * 5 + this.seed) % KINDS.length], p = new Stroller(this, this.people.figure(kind, i + 2), { kind, does: 'walk', talkAs: TALKS[(i + this.seed) % TALKS.length] }); p.gait = rnd(1.15, 1.5); this.list.push(p); p.hide(true); }
  update(dt, player, camera, time) {
    const P = player.pos, r = alongRoad(P.x, P.z), near = !!r && Math.abs(r[1]) < NEAR && r[0] > -120 && r[0] < 1960; if (near && !this.awake) this.seed ??= Math.floor(Math.random() * 30); if (near !== this.awake) this.wake(near); if (!near) return;
    this.player = player; this.eye.copy(camera.position); camera.getWorldDirection(this.dir); this.now = this.cars(); this.n++; if (this.list.length < this.wanted && !(this.n % 20)) { this.add(); this.on_ = this.list.slice(0, this.wanted); this.wake(true); }
    this.on_.forEach((p, i) => { if (p.hidden ? !((this.n + i * 7) % 40) : !p.talking && !((this.n + i * 7) % 60) && Math.abs(p.s - r[0]) > AWAY && this.unseen(p.pos)) { if (!this.settle(p, r[0])) p.hide(true); } if (p.hidden) return; p.owed = (p.owed || 0) + dt; if (this.eye.distanceTo(p.pos) > 120 && (this.n + i) % 3) return; p.tick(Math.min(p.owed, .25), player, time); p.owed = 0; });
  }
}
