// People with a car of their own. They walk to it, get in, drive by themselves on the same roads and with the same car as you (src/fsd.js, src/drive.js), give others a lift, and bring the car back to its bay.
// Whose car it is stands in one place: `owner` on the parked cars in src/traffic.js. Nobody ever drives a car that is not theirs.
import { nick } from './nick.js';
import * as THREE from 'three';
import * as tone from './tone.js';
import { sit } from './sit.js';
import { ring, DECLINE } from './errand.js';
import { slots, place, MORE } from './say.js';
const pick = a => a[Math.floor(Math.random() * a.length)], far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), V = new THREE.Vector3(), call = nick, NONE = { f: 0, s: 0, fast: 0, jump: 1 };
const SEATS = [{ seat: 1, back: 0 }, { seat: 1, back: .85 }, { seat: -1, back: .85 }];      // for people who ride along with you
const LONG = 220;      // from this far on, in metres, somebody with a car takes it

// ---- lifts in plain words, as steps for src/agent.js; or null
const TO = String.raw`(?:to|over to|down to|up to)\s+(?:the\s+)?(.+)`, LIFT = '(?:lift|ride|pick[- ]?up)', R = s => new RegExp(s, 'i');
const ASK = [R(String.raw`^(?:phone|ring|call|ask|get)\s+(\S+?)(?:\s+up)?\s*(?:,|and)?\s*(?:to|for|and)?\s*(?:ask\s+(?:(?:him|her|them)\s+)?)?(?:to|for|if)?\s*(?:(?:he|she|they) can\s+)?(?:give you|get you|a|come)?\s*(?:a\s+)?(?:quick\s+)?${LIFT}\b(.*)$`), R(String.raw`^(?:get|ask for|take)\s+a\s+${LIFT}\s+(?:from|with)\s+(\S+)(.*)$`)];
export const RIDES = /\b(?:lift|ride|pick(?:ed)?[- ]?up|drive|car)\b|\bpick\s+(?:the\s+)?\S+\s+up\b/i;
export function rideFor(raw) {
  let s = String(raw).trim().replace(/[’]/g, '\'').replace(/[?.!\s]+$/, '').replace(/(?:[\s,]+(?:please|now|right now|for me|thanks|if you can|in your car|by car|with your car))+$/i, m => /car/i.test(m) ? ' by car' : ''); for (let i = 0; i < 4; i++) s = s.replace(/^(?:hey|hi|ok|okay|so|and|now|please|can you|could you|would you|will you|can i|could i|i need|i want|i'd like|i would like|you to|just|come and|go and|come)\s*[,!.]?\s+/i, ''); if (!RIDES.test(s)) return null; let m;
  const clean = t => t?.replace(/\s+by car$/i, '').replace(/^(?:the|a)\s+/i, '').trim() || '', dest = t => clean((t || '').match(/^(?:.*\s)?to\s+(?:the\s+)?(?!pick)([^,]+)$/i)?.[1]), at = t => clean((t || '').match(/^\s*(?:from|at|by|in front of)\s+(?:the\s+)?(.+?)(?:\s*,?\s+(?:and|then)\b.*|\s+to\s+.*)?$/i)?.[1]);
  let me = 'me'; const a = s.replace(/\bpick\s+(you|me|him|her|them|us)\s+up\b/i, (x, w) => { if (/me|us/i.test(w)) me = 'the visitor'; return 'pick up'; }); for (const r of ASK) if ((m = a.match(r)) && !/^(?:me|us|a|you|in|to|it)$/i.test(m[1])) { const w = at(m[2]), to = dest(m[2]), them = me === 'me' ? me : 'them', does = `pick ${me} up${to ? ` and take ${them} to ${to}` : ''}`; return { steps: [['phone', { person: m[1], message: `Hey, can you ${does}?${w && !to.includes(w) ? ` I am at ${w}.` : ''}`, then: does }]], yes: pick(['Good idea. Let me call.', 'Okay, I’ll ask for a lift.']) }; }
  const yes = pick(['Sure, let me get the car.', 'Okay. The car is charged.', 'No problem, I’ll drive.']), lift = (person, to) => ({ steps: [['give_ride', { person, to }]], yes });
  if (m = s.match(R(String.raw`^give\s+(\S+)\s+a\s+(?:quick\s+)?${LIFT}\b(.*)$`))) return lift(m[1], dest(m[2])); if ((m = s.match(/^pick\s+(the visitor|\S+)\s+up\b(.*)$/i) || s.match(/^pick\s+up\s+(\S+)(.*)$/i)) && !/^(?:the|it|a|an|this|that|your|my|some.*)$/i.test(m[1])) return lift(m[1], dest(m[2]));
  if (m = s.match(R(String.raw`^(?:(?:get|have|take)\s+)?a\s+${LIFT}\b(.*)$`))) return lift('me', dest(m[1])); if (m = s.match(R(String.raw`^(?:drive|take|bring)\s+(?:the car|your car)\s+${TO}$`)) || s.match(R(String.raw`^drive\s+${TO}$`))) return { steps: [['go_to', { place: clean(m[1]), by: 'car' }]], yes };
  if (m = s.match(R(String.raw`^drive\s+(\S+)\s+${TO}$`)) || / by car$/i.test(s) && s.match(R(String.raw`^(?:take|bring)\s+(\S+)\s+${TO}$`))) return lift(m[1], clean(m[2])); return null;
}
// "me" in what somebody asked for is whoever asked.
export const mine = (steps, p) => steps.map(([t, a]) => t === 'give_ride' && /^(?:me|us)$/i.test(a.person) ? [t, { ...a, person: p }] : [t, a]);

// ---- a car driven by somebody else: the same rules as yours, without the wheel, the screen and the camera
function motor(rides, name) {
  const { drive, fsd } = rides; fsd.net(); const W = drive.physics.world, R = drive.shapes, D = Object.create(drive), F = Object.create(fsd), P = drive.player, me = { get pos() { return P.pos; }, get h() { return P.heading; }, get v() { return P.speed; }, get on() { return !P.wheel; }, hidden: false, talking: true, say() {} };
  const folk = { all: [], slide: (...a) => drive.people.slide(...a) }, body = W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -80, 0)), M = new THREE.Object3D(), Q = new THREE.Object3D(); M.rotation.order = Q.rotation.order = 'YXZ'; M.add(Q);
  Object.assign(D, { name, car: null, host: null, rides, fsd: F, people: folk, body, hull: W.createCollider(R.ColliderDesc.cuboid(.9, .55, 2.3).setTranslation(0, .9, 0), body), M, Q, rigs: new Map(), cabs: new Map(), steerings: new Map(), crash: 0, inner: null, box: null, quat: null, eul: null, quat2: null, disc: null, cap: null, ball: null, tq: null, te: null, shade: 0, fading: null, soon: null, unhorn: null, beep: 0, cut: new THREE.Plane(new THREE.Vector3(0, 0, 1), 1e6),
    player: { prev: new THREE.Vector3(), cur: new THREE.Vector3(), vel: new THREE.Vector3(), get pos() { return P.pos; }, keys: new Set(), input: () => NONE, third: true }, busy: () => false, say() {}, marks: () => drive.marks(), fade: f => f(), bang(v) { const d = far(D, P.pos); if (d < 60) tone.thud(v * (1 - d / 60)); }, out: () => D.stopped?.() });
  const over = (ok, text) => { F.on = false; F.path = null; F.to = null; D.due = [ok, text]; }; Object.assign(F, { drive: D, people: folk, player: D.player, on: false, path: null, end: null, jam: null, eyes: null, log: [], still: () => true, show_() {}, roof(M) { this.blinks(M); }, badge() {}, last: null, arrive: () => over(true), fail: t => over(false, t), stop: t => over(false, t) }); fsd.all.push(D);
  D.tick = dt => { folk.all = [...drive.people.all, me]; D.beep -= dt; D.step(dt); const w = D.due; D.due = null; if (w && D.car) D.over?.(...w); }; return D;
}

// ---- one owner
class Owner {
  constructor(rides, p, c) { Object.assign(this, { rides, p, c, home: { x: c.x, z: c.z, h: c.h }, state: '', t: 0, job: null, miss: 0, rest: 200 + Math.random() * 240 }); }
  get D() { return this.d ||= motor(this.rides, this.p.name); }
  get E() { return this.rides.errands.take(this.p); }
  get borrowed() { return this.lent || this.opened; }
  get out_() { return this.rides.drive.car === this.c && !this.rides.drive.host; }      // you have it
  door(k = -1) { const { c } = this, w = (this.rides.width(c.kind) / 2 + .5) * k, x = c.x + Math.cos(c.h) * w + Math.sin(c.h) * .1, z = c.z - Math.sin(c.h) * w + Math.cos(c.h) * .1; return { name: k < 0 ? 'the car' : `${this.p.name}’s car`, x, z, landing: (a, b) => [a, b] }; }
  // Why there is no lift right now, or ''.
  no() { return this.p.aboard && this.p.aboard.own !== this ? 'I’m sitting in your car.' : this.out_ || this.lent ? 'I would, but you have my car.' : this.job ? pick(['Not now, I’m driving somebody already.', 'One at a time. I’m on another trip.']) : this.p.errand?.still ? 'After my meditation, okay?' : ''; }
  // who: you, a person, or nobody (alone). to: a place, or null when they will say later. Gives how it went, once they are out of the car.
  take(who, to, lend) {
    this.lost = false; const no = this.no(); if (no) return Promise.resolve({ ok: false, text: no, tell: no }); return new Promise(done => { const J = this.job = { who, to, done, lend, player: who === this.rides.player }; if (who && !J.player) { const E = this.rides.errands.take(who); who.then = null; if (!who.aboard && !this.rides.agents.busy(who)) E.wait(600); }
      if (this.p.aboard) { this.D.leaving = false; this.leg(); } else this.walk(); });
  }
  end(ok, text, tell = ok ? '' : text) { const J = this.job; this.job = null; if (J) { if (J.who && !J.player && J.who.errand?.kind === 'wait' && !J.who.aboard) J.who.errand.left = Math.min(J.who.errand.left, 20); J.done({ ok, text, tell }); } }
  is(s, t = 0) { this.state = s; this.t = t; }
  // On foot to the driver's door. Out of your sight the walk is skipped.
  walk() { const { player, near } = this.rides, P = player.pos, door = this.door(); this.is('walk', 150); if (far(this.p.pos, P) > 75 && far(this.c, P) > 75 && !near(this.p)) return this.enter(); const E = this.E; E.queue = []; if (!E.goTo(door, true)) return this.enter(); E.fast = far(this.p.pos, door) > 20 ? 3.4 : 1.8; }
  enter() {
    if (this.out_) return this.quit('The visitor has your car.', 'I would, but you have my car.'); const { p, c } = this, E = this.E; E.fast = 0; E.queue = []; E.wait(600); if (E.s) E.s = 0; this.D.load(c); this.D.glaze(true); this.D.rides.drive.left.add(c); this.board(p, this.D, -1); this.astray = true; this.is('in', 1.6);
  }
  board(q, D, seat) { q.aboard = { D, seat, own: this }; q.v = 0; q.hidden = false; q.crossing = false; q.body?.setEnabled(false); const E = this.rides.errands.take(q); E.told = null; E.pts = []; if (!['wait', 'meet'].includes(E.kind)) E.wait(600); if (far(q.pos, this.rides.player.pos) < 40) tone.thud(.3); }
  alight(q, D) { const s = D.exit(q.aboard.seat) || D.exit() || { x: D.x + 2 * Math.cos(D.h) * q.aboard.seat, z: D.z - 2 * Math.sin(D.h) * q.aboard.seat, h: D.h }; q.aboard = null; q.pos.set(s.x, this.rides.drive.terrain.floorAt(s.x, s.z, D.y + .8), s.z); q.h = s.h; q.g.rotation.set(0, q.h, 0); q.g.position.copy(q.pos); q.body?.setEnabled(q.on); q.v = 0; if (far(q.pos, this.rides.player.pos) < 40) tone.thud(.3); }
  go(to) { const F = this.D.fsd; this.D.due = null; this.D.over = (ok, why) => this.arrived(ok, why); this.D.stopped = null; F.go(to); F.armed = false; }
  // The next thing to do, once behind the wheel.
  leg() {
    const J = this.job, D = this.D; if (!J) return this.back(); const q = J.who; if (!q) { this.is('trip'); return this.go(J.to); } if (q.aboard) { if (!J.to) return this.is('await', 90); this.is('ride'); return this.go(J.to); }
    if (far(q.pos, D) < 28 && Math.abs(q.pos.y - D.y) < 3) return this.here(); this.is('fetch'); this.go({ name: J.player ? 'you' : call(q), x: q.pos.x, z: q.pos.z, tx: q.pos.x, tz: q.pos.z, curb: true });
  }
  here() {
    const J = this.job, q = J.who, D = this.D; if (J.lend) { this.off(); this.lent = true; const s = far(q.pos, D) > 30 ? 'My car is parked near you, unlocked. Bring it back in one piece.' : 'There you go. Bring it back in one piece.'; this.p.say(s, 4); if (far(q.pos, D) > 12) this.rides.text(this.p, s); this.is(''); return this.end(true, 'You brought the visitor your car and lent it to them.'); }
    this.is('await', J.player ? 150 : 70 + far(q.pos, D) / 1.2); this.miss = 0; if (J.player) { const s = `I’m here${far(q.pos, D) > 30 ? `, about ${Math.round(far(q.pos, D) * 3.281 / 50) * 50} feet from you` : ''}. Hop in.`; this.p.say(s, 5); if (far(q.pos, D) > 12) this.rides.text(this.p, s); } else { this.p.say(`${q.name || 'Hey'}! Over here.`, 3.5); if (this.rides.near(this.p, 60)) D.honk(D); } }
  arrived(ok, why) {
    const J = this.job; if (this.state === 'fetch') { if (!J) return this.back(); if (!ok && far(J.who.pos, this.D) > 150) { this.end(false, `There is no way by car to ${J.player ? 'the visitor' : call(J.who)}.`, `I can’t get to ${J.player ? 'you' : call(J.who)} by car.`); if (J.player) this.rides.text(this.p, 'I can’t find a way to you by car. Sorry!'); return this.back(); } return this.here(); }
    if (this.state === 'ride' && J) { const q = J.who, on = ok || far(J.to, this.D) < 150; this.p.say(on ? pick(['Here we are.', 'And here you go.', 'This is it.']) : 'I can’t get any closer. Sorry.', 4); if (!J.player) { this.is('drop', 1.6); this.fine = on; } return; }
    if (this.state === 'trip') { this.off(); this.is('parked', .5); this.how = { ok: ok || !J?.to || far(J.to, this.p.pos) < 400, text: ok ? 'You parked your car.' : `You could not get all the way by car: ${why}.` }; return; }
    if (this.state === 'back') { this.failed = ok ? '' : why; if (ok) { if (this.any) this.lost = true; if (far(this.c, this.home) < 1.2) { Object.assign(this.c, this.home); this.D.x = this.home.x; this.D.z = this.home.z; this.D.h = this.home.h; this.astray = false; } this.off(); if (!this.astray) this.rides.charger?.plug(this.c); this.is(''); return this.p.errand?.home(); } if (!this.any) { this.any = true; return this.go({ name: 'the parking lot', ...this.home, tx: this.home.x, tz: this.home.z }); } this.lost = true; this.off(); this.is(''); this.p.errand?.home(); }
  }
  // Out of the car, which stays where it is.
  off() { if (!this.p.aboard) return; const D = this.D; this.alight(this.p, D); D.unload(); if (!this.astray) this.rides.drive.left.delete(this.c); this.rides.drive.marks(); this.E.wait(3); }
  back() { const D = this.D; this.any = false; this.is('back'); D.leaving = false; if (Math.abs(D.u) < .1 && far(D, this.home) < .6 && Math.cos(D.h - this.home.h) > .95) return this.arrived(true); this.go({ name: 'the charger', ...this.home, tx: this.home.x, tz: this.home.z, bay: this.home }); }
  quit(why, tell) { this.end(false, why, tell); this.is(''); }
  // Called away in the middle of it: stop at the side, let everybody out, and do what was asked.
  pull(then, who) { if (this.state === 'pull') return; this.end(false, who ? `${call(who)} had to go somewhere else.` : 'You were called away.', who ? `${call(who)} changed plans on the way.` : 'I had to stop on the way.'); this.is('pull', 25); this.D.leaving = true; this.D.stopped = () => { this.D.leaving = false; this.D.fsd.on = false; for (const q of this.with) this.alight(q, this.D); this.off(); this.is(''); then?.(); }; }
  get with() { return this.rides.errands.everyone.filter(q => q !== this.p && q.aboard?.own === this); }
  // You got in beside them, or out again.
  hop() {
    const { rides, c } = this, { drive, player } = rides; if (!this.p.aboard || drive.on || drive.fading || this.with.length) return; if (this.job && !this.job.player) return; if (!this.job) this.job = { who: player, to: null, player: true, done() {} }; this.D.fsd.on = false; this.D.leaving = false; this.is('ride'); if (player.seat) player.seat.stand?.();
    rides.guide.stop(); player.setMode('walk'); tone.thud(.4); drive.fade(() => { this.D.unload(); drive.host = this; document.body.classList.add('lift'); drive.take(c); drive.glaze(true); drive.left.add(c); this.p.aboard.D = drive; const J = this.job; if (J?.to) { this.p.say(`${J.to.name}, coming up.`, 3); rides.fsd.go(J.to); } else { this.p.say(pick(['Hey! Where to?', 'Welcome aboard. Where are we going?']), 4); rides.fsd.start = true; } });
  }
  left() { const { drive } = this.rides; document.body.classList.remove('lift'); drive.glaze(false); if (drive.inner) drive.inner.visible = false; const J = this.job; this.D.load(this.c); this.D.glaze(true); drive.left.add(this.c); this.p.aboard = { D: this.D, seat: -1, own: this }; if (J) this.end(true, 'You gave the visitor a ride.'); this.p.say(pick(['See you!', 'Take care!', 'Any time.']), 3); this.is('linger', 5); }
  tell() { const n = this.state, J = this.job, w = J?.player ? 'the visitor' : J?.who && call(J.who), to = J?.to?.name; return `in your own car, ${n === 'fetch' ? `driving to pick up ${w}` : n === 'await' ? `waiting for ${w} to get in` : n === 'ride' ? `driving ${w}${to ? ` to ${to}` : ''}` : n === 'trip' ? `driving to ${to}` : n === 'back' ? 'driving it back to the charger' : 'at the wheel'}`; }
  update(dt) {
    const { rides, p, c } = this, { drive, player } = rides, J = this.job, D = this.d;
    if (p.aboard && p.aboard.own !== this) { if (this.out_) this.astray = true; return; } if (p.aboard) { const A = rides.agents; if (!J && A.tasks.get(p)?.own) A.stop(p); p.then = null; if (!p.errand) this.E.wait(600); if (D.car) { D.draw(D.lerp(rides.alpha)); const n = far(D, player.pos) < 90, d = drive.traffic.time || 0; D.inner.visible = n; if (n) { D.inner.matrix.copy(D.M.matrix); D.inner.matrixWorldNeedsUpdate = true; D.wheel.rotation.z = D.steer * 5; } D.rig.tail.emissiveIntensity = D.brakes ? 4 : [.25, 1.2, 2.5][d]; D.rig.head.emissiveIntensity = [.6, 3, 7][d]; if (n) D.shine(D, d); else D.light.visible = false; } }
    if (this.out_) { if (!this.saw && !this.lent && !p.aboard && Math.abs(drive.u) < 6 && far(p.pos, drive) < 20 && !p.talking) { this.saw = true; p.say(pick(['Hey! That’s my car!', 'Is that... my car?', 'Okay, but bring it back. With charge in it.']), 4); p.wave = 1.5; } this.astray = true; if (this.state === 'walk') { this.quit('Somebody has taken your car.', 'Somebody has taken my car.'); p.say('Where is my car?', 3); } return; } this.saw = false;
    if (this.state) this.t -= dt; const k = this.state;
    if (k === 'walk') { const E = p.errand, at = this.door(), d = far(p.pos, at); if (d < 1.1 && Math.abs(p.pos.y - (c.y ?? p.pos.y)) < 2) return this.enter(); if (p.talking) this.t += dt; if (E?.to?.name !== 'the car' || E.kind !== 'go' && E.kind !== 'meet') return d < 6 && E?.kind !== 'follow' ? this.enter() : this.quit('You were called away.', 'Never mind the car then.'); if (this.t < 0) return this.enter(); }
    else if (k === 'in') { if (this.t < 0) this.leg(); }
    else if (k === 'fetch' && J) { const q = J.who, d = far(q.pos, D); this.stood = d < 16 && Math.abs(D.u) < .3 && Math.abs(q.pos.y - D.y) < 3 ? (this.stood || 0) + dt : 0; if (this.stood > 1.2 && D.fsd.path) { D.fsd.on = false; D.due = null; this.here(); } }      // close enough: they are in the way themselves
    else if (k === 'await') this.wait_(dt);
    else if (k === 'drop' && this.t < 0) { const q = J.who, ok = this.fine; this.alight(q, this.D); q.say(pick([`Thanks, ${p.name}!`, 'Thanks for the lift!', 'You’re the best. Thanks!']), 3.5); q.wave = 1.5; rides.errands.take(q).wait(40); this.end(ok, ok ? `You drove ${call(q)} to ${J.to.name}.` : `You could not get to ${J.to.name}. You let ${call(q)} out nearby.`, ok ? '' : `I couldn’t get all the way to ${J.to.name}, so ${call(q)} walks the rest.`); this.is('linger', 6); }
    else if (k === 'parked') { if (this.t < 0) { drive.guide.cells = null; this.job = null; this.is(''); J?.done(this.how); } }      // the walk on is planned once the car stands there for the walls too
    else if (k === 'linger') { if (this.t < 0) this.back(); } else if (k === 'pull') { if (this.t < 0) this.D.stopped?.(); }
    else if (!k) this.idle(dt);
    if ((k === 'fetch' || k === 'await') && J?.player && drive.on) { this.end(false, 'The visitor took another car.'); this.back(); }
  }
  wait_(dt) {
    const { rides, p } = this, J = this.job, D = this.D, q = J?.who; if (!J) return this.back(); if (p.calling) this.t += dt; if (this.t < 0) { this.end(false, `${J.player ? 'The visitor' : call(q)} did not come to the car.`, J.player ? 'You didn’t come, so I left.' : `${call(q)} never showed up.`); if (J.player) rides.text(p, 'I have to go. Call me if you still need a ride.'); return this.back(); } if (J.player) return;
    if (q.aboard) return this.leg(); const at = this.door(1), d = far(q.pos, at), E = rides.errands.take(q), b = this.door(-1); if (Math.min(d, far(q.pos, b)) < 1.2 && Math.abs(q.pos.y - D.y) < 2) { E.fast = 0; this.board(q, D, 1); q.say(pick(['Thanks for coming!', 'Hey! Perfect timing.', 'Nice car.']), 3); this.is('in', 1.8); return; }
    if (E.kind === 'follow' || rides.agents.busy(q) && ++this.miss > 1200) { this.end(false, `${call(q)} went somewhere else.`); return this.back(); } if ((this.look = (this.look || 0) - dt) > 0) return; this.look = 2; if (rides.agents.busy(q) || q.talking || E.kind === 'meet' || E.kind === 'go' && E.to?.car === this) return; E.queue = []; q.then = null; if (E.goTo({ ...at, car: this }, true)) E.fast = d > 25 ? 3 : 1.7;
  }
  idle(dt) {
    if (this.lent) return; if (this.due) { const { p } = this, A = this.rides.agents; if (!this.astray || this.lost) this.due = false; else { p.then = null; if (A.tasks.get(p)?.own) A.stop(p); if (!p.talking && !p.calling && !A.busy(p) && (!p.errand || ['wait', 'home', 'go'].includes(p.errand.kind))) { this.job = null; this.walk(); } return; } }      // given back: that comes first
    const { rides, p, c } = this, P = rides.player.pos; if (this.astray && far(c, P) > 80 && far(this.home, P) > 80 && !p.errand) { this.astray = false; rides.put(c, this.home); return; }
    if (rides.agents.idle > 1e6 || p.errand || p.talking || p.group || rides.agents.busy(p) || (this.rest -= dt) > 0) return; this.rest = 300 + Math.random() * 400; const to = pick(rides.guide.places.filter(t => far(t, c) > LONG && far(t, c) < 900)); if (to) rides.agents.run(p, 'something of your own', { own: true, plan: [['go_to', { place: to.name, by: 'car' }], ['wait', { seconds: 25 }]] });
  }
}

export class Rides {
  // o: drive, fsd, player, guide, errands, agents, charger, phone, traffic
  constructor(o) { Object.assign(this, o); this.alpha = 0; this.owners = this.traffic.parked.filter(c => c.owner).map(c => { const p = this.errands.people.cast.find(p => p.name === c.owner); return p && new Owner(this, p, c); }).filter(Boolean); this.drive.rides = this.errands.rides = this.agents.rides = this.agents.chat.rides = this; const R = this; slots.rides = p => !!R.of(p); MORE.lend_car = function (T) { return R.lend(T); }; MORE.fetch_car = async T => { const o = R.of(T.p); if (!o) return { ok: false, text: 'You have no car here.' }; o.lent = false; o.lost = false; o.due = true; o.E.wait(5); T.done = true; return { ok: true, text: 'You have your car back.' }; }; slots.lift = (t, p) => R.lift(t, p); slots.ride = function (T, a) { return a.alone ? R.self(T, a.to) : R.give(T, { person: a.person || 'me', to: a.to }); }; }
  // Lifts asked for in plain words, for src/say.js: { steps, … } to do, { ask } or { answer }, or null when it is something else. With nobody named (p) it is for whoever does it.
  lift(text, p) {
    const l = this.full(text, p) || this.loan(text, p) || this.join(text, p); if (l) return l;
    const r = rideFor(text) || this.loose(text, p); if (!r) return null; if (r.answer) return r; const [k, a] = r.steps[0], o = p && this.of(p), done = goal => ({ steps: r.steps, yes: r.yes, goal, sig: goal, order: { k: 'do', goal, to: goal, plan: r.steps } }); if (!p) return done(text); if (k === 'phone') { const q = this.errands.whom(a.person, p); if (!q) return null; a.person = q.who.name; const w = a.then.match(/ to (.+)$/)?.[1], t = w && place(w, p); if (t?.to?.name) for (const f of ['then', 'message']) a[f] = a[f].replace(` to ${w}`, ` to ${t.to.name}`); return done(text); } if (!o) return null; const no = o.no(); if (no) return { answer: no };
    const f = k === 'go_to' ? 'place' : 'to', w = a[f]; if (!w || w.x !== undefined) return done(text); if (k === 'give_ride' && /\b(?:somewhere|some place|someplace|anywhere|drive me|around)\b/i.test(w)) { delete a[f]; return done(text); } const t = place(String(w).toLowerCase(), p); if (t?.to) { a[f] = t.to; return done(text); } return /^pick|\bpick .*\b(and|to)\b/.test(text) ? { ask: `Sure, but I don’t know “${w}”. Where to?`, pick: [...this.guide.places].filter(t => far(t, this.player.pos) > 40).sort((a, b) => far(a, this.player.pos) - far(b, this.player.pos)).slice(0, 3).map(t => [t.name, `drive me to ${t.name}`]) } : null;
  }
  of(p) { return this.owners.find(o => o.p === p); }
  // The same, said more loosely to somebody with a car: "need your car", "can you pick me up from there? I want you to drive me somewhere".
  loose(text, p) {
    if (!p || !this.of(p)) return null; const s = String(text).toLowerCase().replace(/[’]/g, "'"); if (/\b(?:pick (?:me|us) up|(?:drive|chauffeur) (?:me|us)|(?:need|want|give me|give us|get) (?:a |an? \w+ )?(?:ride|lift)|(?:come|be here|get here) (?:with|by|in) (?:your |the )?car)\b/.test(s)) return { steps: [['give_ride', { person: 'me', to: this.dest(s, p) }]], yes: pick(['Sure, let me get the car.', 'On my way with the car.']) };
    return /\b(?:need|want|use|borrow|take|have|drive)\b[^.?!]{0,14}\byour (?:car|tesla)\b/.test(s) && !/\b(?:do not|don't|dont|never)\b/.test(s) ? { steps: [['lend_car', {}]], yes: 'Sure. Be nice to it.' } : null;
  }
  dest(s, p) { const w = s.match(/\b(?:take|drive|bring|go|get|ride|lift)\b(?:(?!\bpick\b)[^.?!])*?\bto\s+(?:the\s+)?([^,.?!]+)/i)?.[1]; return w && place(w.trim().toLowerCase(), p)?.to || undefined; }
  // Somebody (p) asks an owner (q) for a lift in their own words: the steps for q, or null. "Me and my visitor": the car comes for you, and p gets in with you.
  asked(q, p, text) {
    const o = this.of(q), s = String(text).replace(/[’]/g, "'"); if (!o || !/\b(?:pick|lift|ride|drive|car)\b/i.test(s) || !/\?|\b(?:can|could|would|will|please|need|want|like)\b/i.test(s)) return null; const us = /\bvisitor\b|\bguest\b/i.test(s), t = this.dest(s, p); if (!us && !t) return null;
    if (us) p.join = { o, t: 420 }; return { steps: [['give_ride', { person: us ? 'visitor' : p, to: t || undefined }]] };
  }
  // Somebody drives it just now.
  rolling(c) { return this.owners.some(o => o.c === c && o.d?.car === c && Math.abs(o.d.u) > .3); }
  width(k) { return this.drive.spec(k).W; }
  near = (p, d = 75) => far(p.pos, this.player.pos) < d;
  text(p, s) { this.phone.receive(p, s); }
  step(h) { for (const o of this.owners) if (o.d?.car) o.d.tick(h); }
  update(dt, alpha) { this.alpha = alpha; if (slots.own && !this.own) this.list(slots.own); for (const o of this.owners) o.update(dt); this.guests(dt); }
  put(c, at) { const f = this.traffic.pose(at.x, at.z, at.h, c.kind), o = this.owners.find(o => o.c === c), D = o.D; D.load(c); Object.assign(D, at, f, { roll: 0, steer: 0 }); D.unload(); this.drive.left.delete(c); this.drive.marks(); this.charger?.plug(c); }
  // Seats nobody has taken or is walking to.
  free() { const D = this.drive, all = this.errands.everyone; return (D.host ? SEATS.length - 1 : SEATS.length) - this.along.length - all.filter(q => q.hop).length; }
  // Off on foot: to where you are driving, when you said it, else back to what they did.
  onfoot(p) { const E_ = this.errands, t = p.bound && performance.now() - p.bound.t < 6e5 ? p.bound.to : null; p.hop = null; p.hopon = 0; p.join = null; p.full = 0; const T = this.agents.tasks.get(p); if (T) this.agents.stop(p); setTimeout(() => { const E = E_.take(p); if (!t || !E.goTo(t, true)) E.home(); }, 2500); }
  // "Sorry, the car is full": they take it well, and walk there if they know where you are going.
  full(text, p) {
    const s = text.replace(/[ .!?]+$/, ''); if (!p || p.aboard || !/\b(?:car|truck|it|we) (?:is|are) (?:already |all |totally |completely )?(?:full|packed)\b|\b(?:no|not any|not enough|out of|ran out of|dont have (?:any|enough|a)|do not have (?:any|enough|a)|there isnt (?:any|enough|a)|there is not (?:any|enough|a)) (?:more |free |empty |other )?(?:seats?|space|room)(?: left| free| for you| in (?:my|the) car| anymore| available)*(?:$| ?[,.;])|\b(?:seats? (?:is|are)|car is) (?:all |already )?(?:taken|full)\b/.test(s)) return null;
    const m = s.match(/\b(?:meet|see) (?:me|us|you) (?:at|by|in|there at) (.+)$/), g = m && place(m[1], p); if (g?.to && !g.to.who) p.bound = { to: g.to, t: performance.now() }; const b = p.bound && performance.now() - p.bound.t < 6e5 && p.bound.to, n = b && (b.name === 'Technology Hall front entrance' ? 'OKT' : b.name);
    return { car: true, answer: b ? pick([`No worries, I’ll walk. See you at ${n}!`, `All good. I’ll meet you at ${n}.`, `Ha, okay. Race you to ${n}!`]) : pick(['No worries, next time!', 'All good, you can take me next time.', 'Ah, okay. Shotgun next time!']), run: () => this.onfoot(p) };
  }
  // "Get in", "hop in my car", "can I drive you home?": they come along and get in when you do.
  join(text, p) {
    const s = text.replace(/[ .!?,]+$/, ''), WANT = '(?:(?:do|would|will) you (?:want|like) to|you want to|want to|wanna|do you wanna|care to|why dont you|can you|will you|you should)', WITH = '(?:come|join|ride|tag|go|hop in|get in)(?: along)?(?: with)?(?: me| us)?(?: in (?:my|the) car)?';      // "I am going to ..., do you want to come with me?"
    const going = new RegExp(`\\b(?:i am|im|i will be|we are) (?:going|driving|heading|headed|off)(?: over| out| down| up)? ?(?:to .+?|somewhere|for a drive|there|home)?[ ,.;]+(?:so |and )?(?:${WANT} ${WITH}|come with me|come along|join me|hop in|get in)$`).test(s) || new RegExp(`^(?:.*[ ,])?(?:lets|let us|we can|we should) (?:all )?(?:get|go|hop|jump|sit) (?:in|inside|into) (?:my|the|this) (?:car|truck)\\b`).test(s);
    const loose = !/\b(?:your|not|dont|never|out|off|touch|line|who|what|where|when|why)\b/.test(s) && (/\b(?:come|get|hop|jump|climb|sit|step|ride|hang)\b(?: \w+){0,2} (?:in|inside|into|on)(?: \w+)? (?:car|truck|tesla|vehicle)\b/.test(s) || this.drive.on && far(p.pos, this.drive) < 40 && s.split(' ').length < 9 && /\b(?:(?:come|get|hop|jump|climb|step|sit)(?: \w+)? (?:in|inside|on board|aboard)|(?:sit|ride) (?:with|beside|next to) me|come sit|shotgun)$/.test(s.replace(/ (?:now|please|then|man|bro|dude|here|with me|quickly|quick)$/, '')));      // however it is put, when it can only mean the car
    if (!p || p.aboard || !going && !loose && !/^(?:(?:hey|ok|so|please|now|come on|come|let us|do you want to|want to|would you like to|can you|could you|you can|lets) )*(?:(?:get|hop|jump|climb|sit) (?:in|inside|into)(?: with me)?(?: (?:to )?(?:my|the|this) (?:car|truck))?$|(?:ride|come|drive|go) (?:along )?(?:with me )?in(?:side)? (?:my|the|this) (?:car|truck)\b|(?:follow|come with|walk with) me (?:to|into|in) (?:my|the|this) (?:car|truck)\b|(?:come|go|walk|head) (?:over )?to (?:my|the|this) (?:car|truck)\b|(?:get|go|hop|jump) (?:in|inside|into) (?:my|the|this) (?:car|truck)\b|(?:go|come) (?:by|with) (?:my |the )?car\b|ride with me\b|(?:go|come) for a (?:ride|drive|spin)\b|(?:can|could|may|let me|shall|should) ?(?:i )?(?:drive|give) you\b)/.test(s)) return null; if (/\b(scooter|bike|bicycle)\b/.test(s)) return null;
    const w = s.match(/\b(?:going|driving|heading|headed|off)(?: over| out| down| up)? ?to (.+?)(?: ?[,.;] ?| (?:so|and|do you|would you|wanna|want|come|you want)\b|$)/), g = w && place(w[1], p); p.bound = g?.to && !g.to.who ? { to: g.to, t: performance.now() } : null;
    if (this.drive.on && far(p.pos, this.drive) < 40 && this.free() < 1) return { car: true, answer: pick(['I’d love to, but it looks full. Where do I sit?', 'In there? All the seats are taken!', 'Looks pretty packed. On the roof?']), pick: [p.bound ? ['Sorry, meet me there', 'sorry, the car is full'] : ['Sorry, next time', 'sorry, the car is full'], ['Never mind', 'never mind']] };
    const goal = 'come along in the visitor’s car', steps = [['follow_visitor', {}]]; return { steps, yes: this.drive.on ? pick(['Sure, coming.', 'Okay, unlock the door.']) : pick(['Sure! I’ll ride with you. Which car is yours?', 'Okay! You drive, I’ll sit next to you.', 'A drive? Yes please. Lead the way to your car.']), goal, sig: goal, order: { k: 'follow' } };
  }
  // ---- lending: "can I borrow your car?", "here is your car back". Only to you; for others the owner drives.
  loan(text, p) {
    const s = text.replace(/[ .!?,]+$/, '').replace(/^(?:(?:hey|hi|ok|so|well|please|now|and|then|also|just) )+/, ''); if (!/\b(?:your|the) (?:car|tesla|model 3)\b/.test(s) || /\b(?:car|tesla|3) (?:over )?to (?!me\b|us\b|the visitor)/.test(s)) return null; const o = this.of(p), does = (step, goal, yes) => ({ steps: [[step, {}]], yes, goal, sig: goal, order: { k: 'do', goal, to: goal, plan: [[step, {}]] } });
    if (/^(?:here is your|(?:you can )?(?:take|have) your \S+ back|i am done with|(?:can i |i (?:want to |would like to )?)?(?:return|give back|bring back|give you back))\b/.test(s)) return !o ? null : o.out_ ? { answer: 'Park it and get out first, then I’ll take it.' } : !o.lent && far(o.c, o.home) < 2 ? { answer: 'It’s at the charger already. Thanks!' } : does('fetch_car', 'take your car back', pick(['Thanks! I’ll take it from here.', 'Oh good, still in one piece.']));
    const w = s.match(/^(?:(?:can|could|may|would|will) (?:you|i|we)|let me|let us|i (?:would like to|want to|need to|need|want)|is it ok if i|do you mind if i)?(?: please| maybe)? ?(borrow|use|drive|try|take|have|lend|loan|give|hand|bring|need|get)\b(?: (me|us|the visitor|\w+))??(?: (?:drive|use|borrow|have|try))? (?:your|the) (?:car|tesla|model 3)\b/); if (!w) return null; const yes = pick(['Sure. Be nice to it.', 'Okay, but I want it back with some charge in it.']); if (!p) return does('lend_car', 'lend the visitor your car', yes); if (!o) return null;
    if (w[2] && !/^(?:me|us|the visitor|to|please)$/.test(w[2])) return { answer: 'I only lend it to you. I can drive them, though.' }; if (o.lent || o.out_) return { answer: 'You have it already.' }; const no = o.no(); return no ? { answer: no } : does('lend_car', 'lend the visitor your car', yes);
  }
  // Close to the car it is only a word; otherwise it is brought.
  async lend(T) {
    const o = this.of(T.p), P = this.player; if (!o) return { ok: false, text: 'You have no car here.', tell: 'I don’t have a car here.' }; const no = o.no(); if (no) return { ok: false, text: no, tell: no }; if (!T.p.aboard && far(o.c, P.pos) < 45) { o.lent = true; T.p.say('It’s unlocked. Have fun.', 3); return { ok: true, text: 'You lent the visitor your car.' }; }
    return this.run(T, o, P, null, true);
  }
  // For src/own.js.
  list(O) { this.own = O; for (const o of this.owners) O.list.push({ name: 'car', words: /\b(car|tesla|model 3)\b/, kind: 'car', car: o.c, first: o.p.kind, owner: o.p, get holder() { return o.lent || o.out_ ? O.player : o.p; }, set holder(q) { o.lent = q === O.player; }, at: () => ({ x: o.c.x, y: o.c.y ?? 0, z: o.c.z }) }); }
  // ---- for src/errand.js: somebody in a car
  sit(E, dt, player, time) {
    const { p } = E, A = p.aboard, D = A.D, s = D.seat(A.seat), P = player.pos, o = A.own, C = this.errands.people; s.z += A.back || 0; if (o === this.party && !['wait', 'meet'].includes(E.kind)) { if (E.kind !== 'home' && E.kind !== 'follow') { const k = E.kind, to = E.to, al = E.alone; A.out = () => { const e = this.errands.take(p); if (k !== 'go' || !to || !e.goTo(to, al)) e.home(); }; p.say('Can you let me out when you stop?', 4); } else if (E.kind === 'home') A.out = () => p.errand?.home(); E.kind = 'wait'; E.pts = []; }
    if (!['wait', 'meet'].includes(E.kind)) { const k = E.kind, to = E.to, al = E.alone; E.kind = 'wait'; E.pts = []; E.left = 600; const on = () => { const e = p.errand; if (!e) return; if (k === 'go' && to) e.goTo(to, al) || e.home(); else if (k === 'follow') e.follow(); else e.home(); }; if (p === o.p) D.host ? 0 : o.pull(on); else if (k !== 'home') o.pull(on, p); } E.left = 600; E.jam = 0;
    p.talk -= dt; p.wave = 0; p.rest = p.cool = 5; p.v = 0; p.move = null; p.pos.set(D.x, D.y, D.z); p.h = D.h; V.set(s.x, s.y - .47, s.z).applyMatrix4(D.M.matrix); p.g.position.copy(V); p.g.rotation.copy(D.M.rotation); const d = Math.hypot(P.x - D.x, P.z - D.z), cam = D.on && D === this.drive; p.g.visible = p.on && (d < 90 || cam); if (p.body) p.body.setEnabled(false); const I = this.errands.indoors.visitors, i = I.indexOf(p); if (i >= 0) I.splice(i, 1); p.inn = null; p.hidden = false;
    if (p.bubble) { p.bubble.visible = p.talk > 0 && d < 30 && !(cam && !player.third); p.bubble.position.y = p === o.p ? 2.05 : 2.4; } if (p.tag) { p.tag.visible = d < 22 && !cam && p !== o.p; p.tag.position.y = 2.02; } for (const k of ['phone', 'held']) if (p[k]) p[k].visible = false; if (p.scoot) p.scoot.k = 0; if (!p.g.visible) return; const drv = A.seat < 0, look = drv ? -D.steer * .6 : .25 * Math.sin(time * .4 + p.seed); p.lookY += ((p.talk > 0 ? drv ? -.5 : .5 : look) - p.lookY) * Math.min(1, dt * 4); p.lookX = 0;
    sit(p.rig, 1, time + p.seed, { lookX: 0, lookY: p.lookY, talk: p.talk, ...(drv && { arm: .72, fore: .95, in: .1 }) }); const B = p.rig, w = drv ? D.steer * .35 : 0; for (const [n, e] of [['L', -1], ['R', 1]]) { B.pose('thigh' + n, 1.62, e * .05); B.pose('shin' + n, -.75); if (drv) B.pose('arm' + n, .72 + w * e, e * .02); } ring(p, dt, C);
  }
  // Told to go home: the car goes first. True when that is taken care of.
  back(E) { const o = this.of(E.p); if (!o || !o.astray || o.lost || o.out_ || o.lent) return false; if (E.p.aboard) { if (o.p !== E.p || E.p.aboard.own !== o) return false; if (o.job) { if (o.with.length || this.drive.host) return true; o.end(false, 'You were called away.'); } if (!['back', 'linger', 'in', 'ride', 'pull'].includes(o.state)) o.back(); return true; } if (o.state || far(o.c, o.home) < 2) return false; o.job = null; o.walk(); return true; }
  // What somebody knows who rides along with you: which car, which seat, who else, where to, how it goes, and what was just said in there.
  aboard_(p) {
    const D = this.drive, A = p.aboard, CAR = { modely: 'Tesla Model Y', model3: 'Tesla Model 3', f150: 'Ford F-150 pickup', sierra: 'GMC Sierra pickup', rav4: 'Toyota RAV4', camry: 'Toyota Camry', accord: 'Honda Accord', accord07: '2007 Honda Accord', cx5: 'Mazda CX-5', explorer: 'Ford Explorer' }[D.car?.kind] || 'car', others = this.along.filter(q => q !== p).map(q => q.name), self = D.fsd?.on, to = self && D.fsd.to?.name || p.bound?.to.name, mph = Math.round(Math.abs(D.u) * 2.237), C = this.chatter, L = C?.heard?.filter(h => C.now - h.t < 120).slice(-5).map(h => `${h.who === p ? 'you' : h.who.name}: "${h.text}"`), E = C?.felt && C.now - C.felt.t < 90 ? { hit: 'the car just hit something', brake: 'the car just braked very hard', fast: 'the car was going too fast a moment ago' }[C.felt.k] : '';
    return `sitting in the ${A.seat > 0 && !A.back ? 'front passenger seat' : 'back seat'} of a ${CAR}${D.car?.owner ? (D.car.owner === p.name ? ', your own car' : `, which belongs to ${D.car.owner}`) : ''}. You are a passenger. The visitor is ${self ? 'in the driver’s seat while the car drives itself' : 'driving'}${others.length ? `, and ${others.join(' and ')} ${others.length > 1 ? 'are' : 'is'} in the car with you` : ', and it is just the two of you'}. ${mph < 2 ? 'The car is standing still' : `The car is moving at about ${mph} miles an hour`}${to ? `, on the way to ${to}` : ', and you were not told where you are going'}.${E ? ` ${E[0].toUpperCase() + E.slice(1)}.` : ''}${L?.length ? ` Said in the car just now: ${L.join(' ')}` : ''} You cannot walk anywhere until the car stops and you get out`;
  }
  tell(p) { const A = p.aboard; if (A.own === this.party) return this.aboard_(p); return p === A.own.p ? A.own.tell() : `sitting in ${A.own.p.name}’s car${A.own.job?.to ? `, on the way to ${A.own.job.to.name}` : ''}`; }
  // ---- for src/agent.js
  who(name, p) { if (typeof name !== 'string') return name?.pos ? name : null; return /^(?:me|us|visitor|the visitor|player|you)?$/i.test(name.trim()) ? this.player : this.errands.whom(name, p)?.who; }
  brief(p) { const o = this.of(p), L = this.owners.filter(o => o.p !== p).map(o => o.p.name); return o ? `You have your own car, a gray electric sedan${o.astray ? '' : ' at the charger by the student building'}. ${o.out_ ? 'Right now the visitor has it.' : 'You can drive to places that are far away and give people a ride with give_ride. You never drive any other car.'}` : p === this.drive.commuter?.person ? `You have your own car, a black electric SUV that you drive to work and home. ${this.drive.commuter.astray || this.drive.lent ? 'The visitor has borrowed it right now.' : 'You lend it to the visitor when they ask beside it, and you can unlock it for them from the app on your phone.'} You do not give rides during the work day.` : `You have no car here and cannot drive.${L.length ? ` ${L.join(' and ')} ${L.length > 1 ? 'have cars' : 'has a car'}: to get a lift, phone them and ask to be picked up and taken somewhere.` : ''}`; }
  tools(p, T) { if (this.of(p)) return T; const { give_ride, ...rest } = T; return rest; }
  async give(T, { person, to }) {
    const o = this.of(T.p); if (!o) return { ok: false, text: 'You have no car here.', tell: 'I don’t have a car here.' }; const q = this.who(person, T.p); if (!q || q === T.p) return { ok: false, text: `You do not know where ${person} is.`, tell: `I couldn’t find ${person}.` }; const t = to && (to.x !== undefined ? to : this.errands.find(String(to), T.p)); if (to && !t) return { ok: false, text: `You do not know a place called ${to}.`, tell: `I don’t know where ${to} is.` };
    if (!t && q !== this.player) return { ok: false, text: 'You need to know where to take them.', tell: 'Sure, but where to?' }; return this.run(T, o, q, t && { ...t });
  }
  run(T, o, q, t, lend) { return Promise.race([o.take(q, t, lend), new Promise((_, no) => T.stop.signal.addEventListener('abort', () => { if (o.job && o.job.who === q && o.state !== 'pull') { if (!o.p.aboard) o.quit('You were called away.'); else if (q === this.player && this.drive.host) return no(Error('stopped')); else o.end(false, 'You were called away.'), o.with.length ? o.pull(() => o.p.errand?.home()) : o.back(); } no(Error('stopped')); }, { once: true }))]); }
  far(p, to, by) { const o = this.of(p); if (!o || !to || to.car || o.no() || p.aboard && p !== o.p) return false; const d = far(p.pos, to); return by ? d > 60 : d > LONG && far(p.pos, o.c) < d * .6 && far(o.c, to) > d * .6; }
  // By car as far as it goes; the rest is on foot.
  self(T, to) { return this.run(T, this.of(T.p), null, { ...to, x: to.x, z: to.z }); }
  // ---- people who go with you get in when you do, and out again: one beside you, two in the back
  get party() { return this.party_ ||= Object.assign(Object.create(Owner.prototype), { rides: this, p: null }); }
  get along() { return this.errands.everyone.filter(q => q.aboard?.own === this.party); }
  guests(dt) {
    const D = this.drive, E_ = this.errands, all = E_.everyone, own = D.on && D.car && !D.fading, seats = D.host ? SEATS.slice(1) : SEATS; let wait = false; for (const p of all) if (p.join) { const { o } = p.join, E = p.errand; if ((p.join.t -= dt) < 0 || p.aboard) { p.join = null; continue; } if (['fetch', 'await', 'ride'].includes(o.state) && E?.kind !== 'follow' && !p.hop && !p.talking && !p.calling && !this.agents.busy(p)) { p.then = null; E_.take(p).follow(); } } if (!own) { if (!D.car) for (const p of all) p.hop = null; D.boarding = false; return; }
    const along = this.along; for (const p of along) { const A = p.aboard, T = this.agents.tasks.get(p); p.then = null; if (T?.own) this.agents.stop(p); if (!p.errand) E_.take(p).wait(600); if (A.out && Math.abs(D.u) < .4) { const f = A.out; this.party.alight(p, D); f(); } }
    const still = Math.abs(D.u) < .6; for (const p of all) {
      if (p.hopon && !p.aboard && !p.hop && !p.talking && !p.calling && performance.now() - p.hopon < 9e5 && p.errand?.kind === 'wait' && far(p.pos, D) < 7) { p.hopon = 0; const T = this.agents.tasks.get(p); if (T) this.agents.stop(p); E_.take(p).follow(); }      // came because you phoned, and you sit in the car
      const E = p.errand; if (p.aboard || !p.name && !E) continue; if (!p.hop) { if (!still || E?.kind !== 'follow' || p.talking || p.calling || far(p.pos, D) > 35 || Math.abs(p.pos.y - D.y) > 3) continue; const slot = seats.find(s => !along.some(q => q.aboard?.seat === s.seat && q.aboard.back === s.back) && !all.some(q => q.hop?.slot === s)); if (!slot) { if (!(p.full > 0)) { const b = p.bound && performance.now() - p.bound.t < 6e5; p.say(b ? pick(['Oh, it’s full. I’ll walk, see you there!', 'No seat for me? Fine, I’ll meet you there.']) : pick(['Oh, no seat left. Next time then!', 'It’s full? I’ll catch the next one.']), 3.5); this.onfoot(p); p.full = 60; } continue; } const at = this.gate(slot); p.hop = { slot, t: 22 }; if (E.goTo(at, true)) E.fast = far(p.pos, at) > 12 ? 3.4 : 1.8; continue; }
      const H = p.hop, at = this.gate(H.slot), d = far(p.pos, at), tight = H.t < 18 && far(p.pos, D) < 5.5 && Math.abs(p.pos.y - D.y) < 2; H.t -= dt; if (!still || !E && !tight || E && !['go', 'meet', 'wait'].includes(E.kind)) { p.hop = null; if (E && E.kind !== 'home') E.follow(); continue; } if (d < 1.3 || tight || H.t < 0 && d < 12) { p.hop = null; if (E) { E.fast = 0; E.queue = []; }      // between two cars parked close together they squeeze in
        this.party.board(p, D, H.slot.seat); p.aboard.back = H.slot.back; p.say(pick(['Shotgun!', 'Nice. Where to?', 'Seat belt on.', 'Drive carefully, please.', 'Road trip!']), 3); } else if (H.t < 0) { p.hop = null; E.follow(); p.full = 60; } else wait = true;
    }
    for (const p of all) if (p.full > 0) p.full -= dt; const n = this.along.length; D.boarding = wait; if (n !== (D.guests || 0)) { D.guests = n; D.glaze(!!n); }
  }
  gate(s) { const D = this.drive, w = (this.width(D.car.kind) / 2 + .5) * s.seat, b = s.back + .1; return { name: 'your car', x: D.x + Math.cos(D.h) * w + Math.sin(D.h) * b, z: D.z - Math.sin(D.h) * w + Math.cos(D.h) * b, landing: (a, c) => [a, c] }; }
  letOut() { const D = this.drive; for (const p of this.along) { const b = p.aboard.back, f = p.aboard.out; this.party.alight(p, D); if (b) { p.pos.x += Math.sin(D.h) * b; p.pos.z += Math.cos(D.h) * b; p.g.position.copy(p.pos); } if (f) f(); else this.errands.take(p).follow(); } for (const p of this.errands.everyone) p.hop = null; if (D.guests) { D.guests = 0; D.glaze(false); } D.boarding = false; }
  // ---- choices
  spots(f) { const P = this.player.pos; return this.guide.places.filter(t => far(t, P) > 40).sort((a, b) => far(a, P) - far(b, P)).map(t => ({ label: t.name, run: () => f(t) })); }
  // Beside somebody's car while they sit in it.
  offer(c, o) {
    const w = this.owners.find(q => q.c === c); if (!w?.p.aboard) return null; const J = w.job, n = w.p.name, busy = J && !J.player || w.with.length; if (busy) return { ...o, note: `${n} is waiting for ${J ? call(J.who || w.p) : 'somebody'}`, actions: [{ label: `Talk to ${n}`, run: () => w.p.say('Can’t take you right now, somebody is getting in.', 3) }] };
    return { ...o, lead: true, hint: `get in${J?.to ? `, ${J.to.name}` : ''}`, actions: [{ label: J?.to ? `Get in (${J.to.name})` : 'Get in', run: () => w.hop() }, { label: `Tell ${n} never mind`, when: () => !!J, run: () => { w.end(false, 'The visitor changed their mind.'); w.p.say('No problem. See you!', 3); w.is('linger', 2); } }] };
  }
  // In "Ask them to...": people(f) gives the list.
  asks(p, menu, people) {
    const o = this.of(p), order = (text, step) => { const no = o?.no(); if (no) return menu.order(p, text, { k: 'wait' }, [no]); menu.order(p, text, { k: 'do', goal: text, to: text, plan: [step] }, o ? ['Sure, let me get the car.', 'Okay. The car is charged.', 'No problem, I’ll drive.'] : ['Good idea. Let me call.', 'Okay, I’ll ask for a lift.']); };
    if (o) return [{ label: 'Drive me to…', more: () => ({ title: 'Drive me to', actions: this.spots(t => order(`Can you drive me to ${t.name}?`, ['give_ride', { person: 'me', to: t.name }])) }) }, { label: 'Drive somebody to…', more: () => ({ title: 'Who needs a ride?', actions: people(q => setTimeout(() => menu.acts.open({ title: `Drive ${q.name} to`, at: { x: p.pos.x, y: p.pos.y + 1.2, z: p.pos.z }, r: .45, actions: this.spots(t => order(`Can you pick up ${q.name} and drive to ${t.name}?`, ['give_ride', { person: q.name, to: t.name }])) }))) }) }];
    return this.owners.map(({ p: v }) => ({ label: `Get a ride from ${v.name} to…`, more: () => ({ title: `With ${v.name} to`, actions: this.spots(t => { const r = rideFor(`call ${v.name} for a ride to ${t.name}`); order(`Call ${v.name} and get a ride to ${t.name}.`, r.steps[0]); }) }) }));
  }
  // In the "Me" list: a call to somebody with a car.
  self_() { return this.owners.map(o => ({ label: `Call ${o.p.name} for a ride…`, when: () => !this.drive.on && !o.p.aboard && !this.player.wheel, more: () => ({ title: `With ${o.p.name} to`, actions: this.spots(t => this.ring(o.p, `Hi! Can you pick me up and take me to ${t.name}?`)) }) })); }
  async ring(p, text) { const C = this.phone; C.open(p); await C.call(p); if (C.live && C.with === p) C.send(text); }
}
