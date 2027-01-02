// The coffee maker on the third floor and the snack machines, worked with O like everything else: each press does the next step.
// Coffee: basket out, old filter out and a new one in, grind into it, basket back in, BREW, pour, drink. Snacks: pay, pick, take, eat; the machine on the first floor steals money, as the note on it says.
import * as THREE from 'three';
import { ask, reach } from '../people/hands.js';
import { motor, thud } from '../audio/tone.js';
import { Jug, Flow, Rings, Steam, brewing, pouring, filled, carryJug, GRIP, GRAB, FROM, TILL, HOME } from './pour.js';
const V = () => new THREE.Vector3(), A = V(), B = V(), C = V(), D = V(), LOOK = new THREE.Matrix4(), TURN = new THREE.Quaternion(), smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const M = 1.17, W = .36, G = .755, T = .92, POT = T + .067, BREW = 24, GRIND = 4.5, CUPS = 6;      // along the counter: coffee maker, grinder
const REST = new THREE.Vector3(M, POT, W), CUP = new THREE.Vector3(.985, T + .002, .54), OUT = new THREE.Vector3(-.13, .02, 0), HEAD = new THREE.Vector3(M, 1.155, W), DOWN = new THREE.Vector3(0, .04, 0), LIP_ = V(), drips = brewing(BREW);
export const SNACKS = [{ name: 'bag of chips', k: 0, i: 2, cost: 1.5, color: '#d8342b', bite: 'Crunch.' }, { name: 'cookie', k: 2, i: 4, cost: 1.5, color: '#ef7d22', bite: 'Mostly chocolate chips.' }, { name: 'candy bar', k: 3, i: 1, cost: 1.25, color: '#8d4bb0', bite: 'Lunch, basically.' }, { name: 'soda', k: 4, i: 3, cost: 1.25, color: '#c51a20', can: true, bite: 'Fizzy.' }, { name: 'bottle of water', k: 5, i: 5, cost: 1.25, color: '#2f7fd0', can: true, bite: 'Responsible.' }];
const money = n => `$${n.toFixed(2)}`;

// A little lit display whose words change.
class Screen {
  constructor(w, h, back, ink) { const c = document.createElement('canvas'); c.width = 210; c.height = 66; Object.assign(this, { q: c.getContext('2d'), back, ink, t: new THREE.CanvasTexture(c) }); this.t.colorSpace = THREE.SRGBColorSpace; this.o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: this.t, emissive: 0xffffff, emissiveMap: this.t, emissiveIntensity: .75 })); }
  write(a, b = '') { const s = a + '|' + b; if (s === this.s) return; this.s = s; const { q } = this; q.fillStyle = this.back; q.fillRect(0, 0, 210, 66); q.fillStyle = this.ink; q.font = '700 24px "Courier New", monospace'; q.textAlign = 'center'; q.textBaseline = 'middle'; if (b) { q.fillText(a, 105, 20, 200); q.fillText(b, 105, 48, 200); } else q.fillText(a, 105, 34, 200); this.t.needsUpdate = true; }
}

export class Coffee {
  // o: indoors, player, scene, acts, say(text)
  constructor(o) {
    Object.assign(this, o, { stage: 'old', down: false, cups: 0, t: 0, held: null, sip: 0, last: false, next: null, lost: 0 }); const K = this.indoors.kitchen, m = this.mats = K.mats, two = k => { const n = m[k].clone(); n.side = THREE.DoubleSide; this.indoors.glow.push(n); return n; }, black = two('black'), paper = new THREE.MeshStandardMaterial({ color: 0xf6f3ea, roughness: .9, side: THREE.DoubleSide }), white = paper.clone(), brown = m.beans; paper.emissive.copy(paper.color); white.emissive.copy(white.color); this.indoors.glow.push(paper, white);
    this.root = new THREE.Group(); this.root.name = 'Coffee'; this.indoors.group.add(this.root); this.counter = this.place(K.counter); const lathe = (pts, mat) => { const x = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 24), mat); x.castShadow = true; return x; }, disc = (r, mat) => { const x = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .9, .02, 20), mat); return x; };
    // the filter basket: a paper filter and coffee in it, or not
    const b = this.basket = new THREE.Group(); b.add(lathe([[0, 0], [.058, 0], [.07, .035], [.078, .035], [.086, .075], [.094, .075], [.1, .12]], black)); const h = new THREE.Mesh(new THREE.BoxGeometry(.034, .1, .022), black); h.position.set(0, .052, .115); b.add(h); this.filter = lathe([[0, .012], [.05, .012], [.088, .116]], paper); this.old = disc(.07, brown); this.old.position.y = .05; this.fresh = disc(.078, brown); this.fresh.position.y = .075; b.add(this.filter, this.old, this.fresh); this.counter.add(b);
    // what is in the pot, the stream from the basket, a stack of filters and one of cups
    this.jug = new Jug(m, two('coffee')); this.jug.position.copy(REST); this.jug.rotation.y = -.5; this.level = this.jug.level; const wet = m.coffee.clone(); wet.color.set(0x34190a); wet.roughness = .2; wet.envMapIntensity = .5; const top = m.coffee.clone(); top.envMapIntensity = .3; top.roughness = .4; this.indoors.glow.push(top); this.indoors.glow.push(wet); this.stream = new Flow(wet); this.rings = new Rings(); this.steam = new Steam(.15, .24); this.steam.position.set(M, POT + .15, W); this.puff = new Steam(.09, .17); this.hot = 0; this.beans = new THREE.Mesh(new THREE.CylinderGeometry(.007, .012, .05, 8), brown); this.beans.position.set(G, 1.05, .47); this.counter.add(this.jug, this.stream, this.rings, this.steam, this.beans);
    for (let i = 0; i < 5; i++) { const f = lathe([[0, 0], [.05, 0], [.086, .05]], paper); f.position.set(.42, T + .002 + i * .007, .36); this.counter.add(f); } for (let i = 0; i < 4; i++) { const f = lathe([[0, 0], [.03, 0], [.041, .095]], white); f.position.set(.42, T + .002 + i * .014, .15); this.counter.add(f); }
    this.cup = new THREE.Group(); this.cup.add(lathe([[0, 0], [.03, 0], [.041, .095]], white)); this.in = new THREE.Mesh(new THREE.CylinderGeometry(.037, .037, .003, 24), top); this.cup.add(this.in, this.puff);
    this.panel = new Screen(.112, .036, '#2432c8', '#a9b8ff'); this.panel.o.position.set(M + .0247, 1.385, .503); this.counter.add(this.panel.o);
    this.machines = K.vends.map((v, i) => { const g = this.place(v), s = new Screen(.142, .048, '#1a2fae', '#7fd0ff'); s.o.position.set(.345, 1.326, .804); g.add(s.o); return { g, s, thief: i === 1, busy: 0, spent: 0, tries: 0, bangs: 0, item: null, state: 'idle' }; });
    this.set('old'); this.acts.add(p => this.counterAt(p)); this.acts.add(p => this.vendAt(p)); this.acts.add(p => this.mouth(p)); this.acts.add(p => this.leftAt(p));
  }
  place(F) { const g = new THREE.Group(); g.applyMatrix4(F); this.root.add(g); return g; }
  // Something to press or to take hold of, in the measures of the counter or a machine: right, up, out.
  spot(g, u, v, w) { const n = B.set(0, 0, 1).transformDirection(g.matrixWorld), l = Math.hypot(n.x, n.z); return { n: [n.x / l, n.z / l], at: o => g.localToWorld(o.set(u, v, w)) }; }
  touch(g, u, v, w, done) { if (this.player.pushing || this.next) return false; if (g === this.counter) this.closer([u, v, w]); return ask(this.player, this.spot(g, u, v, w), done); }
  // Close up, through your own eyes with your hands in view, for as long as you are at it. Moving or looking around takes you back out.
  closer(aim) { const P = this.player, e = this.eye ||= { k: 0, at: V(), to: V() }; if (!e.on) { e.was = P.third; P.third = true; e.x = P.pos.x; e.z = P.pos.z; if (!e.was) e.k = 1, e.new = true; } e.on = true; e.aim = aim; e.idle = 0; e.yaw = undefined; }
  look(dt, camera) {
    const e = this.eye, P = this.player; if (!e || !e.on && e.k <= 0) return; const s = this.serving?.who === P, busy = s || P.pushing || this.next || !this.by && ['grinding', 'brewing'].includes(this.stage), keys = [...P.keys].some(k => /^(Key[WASD]|Arrow)/.test(k)) || Math.hypot(P.stick?.f || 0, P.stick?.s || 0) > .3;
    if (e.on) { e.idle = busy ? 0 : e.idle + dt; e.yaw ??= P.yaw; e.pitch ??= P.pitch; const looks = Math.abs(P.yaw - e.yaw) + Math.abs(P.pitch - e.pitch) > .05; e.yaw = P.yaw; e.pitch = P.pitch; if (keys && !P.pushing || looks || e.idle > 4 || !P.third || P.mode !== 'walk' || Math.hypot(P.pos.x - e.x, P.pos.z - e.z) > 2.6) { e.on = false; e.pitch = undefined; if (P.third) P.third = e.was; } }
    e.k = Math.max(0, Math.min(1, e.k + (e.on ? dt / .8 : -dt / .55))); const h = P.rig?.bones.head?.o, a = P.heading, aim = s ? [CUP.x + .05, T - .03, .56] : this.stage === 'brewing' ? [M, 1.02, W + .04] : this.stage === 'grinding' ? [G, 1.02, .47] : e.aim, left = s ? .2 : this.stage === 'brewing' ? .1 : 0; if (h) h.getWorldPosition(A); else A.copy(P.pos).setY(P.pos.y + 1.5);
    A.x -= Math.sin(a) * .2 + Math.cos(a) * left; A.z -= Math.cos(a) * .2 - Math.sin(a) * left; A.y += s ? -.02 : .04; this.counter.localToWorld(B.set(...aim)); const f = e.new || e.k <= dt * 2 && e.on ? 1 :  1 - Math.exp(-5 * dt); e.new = false; e.at.lerp(A, f); e.to.lerp(B, f); const k = smooth(e.k); LOOK.lookAt(e.at, e.to, camera.up); TURN.setFromRotationMatrix(LOOK); camera.position.lerp(e.at, k); camera.quaternion.slerp(TURN, k); camera.updateMatrixWorld();
  }
  at(g, u, v, w) { g.localToWorld(A.set(u, v, w)); return { x: A.x, y: A.y, z: A.z }; }
  set(s) {
    this.stage = s; this.t = 0; if (s !== 'old') this.maker = this.by || this.player; if (s === 'brewing') this.pots = (this.pots || 0) + 1, this.offered = false; const hand = ['dirty', 'clean', 'full'].includes(s), tray = ['under', 'grinding', 'ground'].includes(s); if (!hand) this.down = false; if (hand && !this.down && this.by) this.scene.add(this.basket); else if (hand && !this.down) this.hold('basket'); else { if (this.held?.k === 'basket') this.held = null; this.counter.add(this.basket); this.basket.rotation.set(0, 0, 0); this.basket.position.set(tray ? G : this.down ? .15 : M, tray || this.down ? T + .025 : 1.153, tray ? .5 : W); }
    this.old.visible = s === 'old' || s === 'dirty'; this.fresh.visible = ['ground', 'full', 'loaded', 'brewing'].includes(s); this.beans.visible = s === 'grinding'; if (s !== 'brewing' && !this.serving) this.stream.visible = this.rings.visible = false; this.pot();
  }
  pot() { this.jug.liquid.visible = this.cups > .02; this.counter.updateWorldMatrix(true, false); this.level.value = this.counter.localToWorld(C.copy(this.jug.position)).y + .005 + .072 * this.cups / CUPS; }
  hold(k, o = {}) { const x = k === 'basket' ? this.basket : k === 'cup' ? this.cup : o.mesh; this.held = { k, mesh: x, left: 0, ...o }; this.scene.add(x); x.visible = true; }
  free() { return !this.held && !this.serving; }
  // A friend at the machine (src/people/coffeeruns.js). `used`: you are in the middle of making some. Whoever is called away leaves the basket on the counter.
  get used() { return !!this.serving || !this.by && !['old', 'brewing'].includes(this.stage) && !!this.near(this.counter, this.player.pos, 4); }
  // You are making a pot, or one of yours is dripping. `yours`: what is in the pot is your work.
  get making() { return !this.by && this.maker === this.player && (this.used || this.stage === 'brewing'); }
  get yours() { return this.maker === this.player && this.cups >= 1; }
  release(p) { if (this.serving?.who === p) this.served(); if (this.by !== p) return; this.by = null; if (['dirty', 'clean', 'full'].includes(this.stage)) { this.down = true; this.set(this.stage); } }
  noise(kind, secs) { const d = this.by || kind === 'pour' ? this.counter.getWorldPosition(C).distanceTo(this.player.pos) : 0; motor(kind, secs, Math.max(0, Math.min(1, (11 - d) / 8))); }
  full() { if (this.serving) return; this.say(this.held?.k === 'basket' ? 'You have the filter basket in your hand.' : this.held.k === 'towel' ? 'Dry your hands first.' : `Your hands are full. Finish your ${this.held.k === 'cup' ? 'coffee' : this.held.item.name} first.`); }
  // ---- the counter
  steps() {
    const c = this.counter, S = (label, u, v, w, done) => ({ label, u, v, w, done, run: () => this.touch(c, u, v, w, done) }), hands = f => () => this.by || this.free() ? f() : this.full(), out = S('Take out the old filter', M, 1.2, .48, hands(() => this.set('dirty')));
    if (this.down) return [S('Pick up the filter basket', .15, 1.0, .47, hands(() => { this.down = false; this.set(this.stage); }))];
    return { old: this.cups >= 1 ? [S('Pour a cup of coffee', M, 1.06, .45, hands(() => this.pour())), { ...out, label: 'Make a fresh pot' }] : [out], dirty: [S('Throw out the old filter, put in a new one', .42, .97, .43, () => { this.set('clean'); this.noise('paper', .3); })], clean: [S('Put the basket under the grinder', G, 1.0, .58, () => this.set('under'))], under: [S('Start the grinder', G + .0525, 1.09, .425, () => { this.set('grinding'); this.noise('grind', GRIND); })], ground: [S('Take the ground coffee', G, 1.0, .6, hands(() => this.set('full')))], full: [S('Slide the basket into the coffee maker', M, 1.2, .48, () => { this.set('loaded'); if (!this.by) thud(.35); })], loaded: [S('Press BREW', M + .055, 1.317, .507, () => { this.cups = 0; this.last = false; this.set('brewing'); this.noise('brew', BREW); })] }[this.stage] || [];
  }
  // The pour takes its time, for you and for friends. o: who, cup (a group), level(k) as it fills, done(k) when the pot is back.
  pour() { this.serve({ who: this.player, cup: this.cup, level: k => this.fill(k), done: k => { if (k > .12) this.hold('cup', { left: Math.max(1, Math.round(5 * k)), from: this.cup.getWorldPosition(V()), age: 0 }); else this.cup.removeFromParent(); if (this.cups < 1) { this.last = true; this.say('That was the last cup. The sign says: make more coffee.'); } } }); }
  serve(o) { if (o.cup === this.cup) this.left?.k === 'cup' && (this.left = null); const p = (o.who.cur || o.who.g.position), s = this.serving = { ...o, t: 0, cups: this.cups, k: 0, x: p.x, z: p.z }; this.counter.add(o.cup); o.cup.visible = true; o.cup.position.copy(CUP); o.cup.rotation.set(0, 0, 0); s.level(0); }
  served() { const s = this.serving; if (!s) return; this.serving = null; this.stream.visible = this.rings.visible = false; this.cups = Math.max(0, s.cups - s.k); if (this.cups < .08) this.cups = 0; this.jug.position.copy(REST); this.jug.rotation.set(0, -.5, 0); this.pot(); s.done(s.k); }
  serveOn(dt) {
    const s = this.serving, P = s.who.cur || s.who.pos || s.who.g.position; s.t += dt;
    // Too close to the counter the arm would have to fold up: half a step back first.
    const near = this.counter.worldToLocal(C.set(P.x, P.y, P.z)).z; if (near < .84) { const k = Math.min(.84 - near, dt * .7), o = this.counter.localToWorld(D.set(0, 0, 0)), n = this.counter.localToWorld(A.set(0, 0, 1)).sub(o); P.x += n.x * k; P.z += n.z * k; s.x += n.x * k; s.z += n.z * k; }
    if (Math.hypot(P.x - s.x, P.z - s.z) > (s.who.cur ? .55 : 1.3) || s.who.cur && s.who.mode !== 'walk') { if (s.t < TILL) s.k = Math.min(s.k, filled(s.t)); return this.served(); }
    const tip = carryJug(this.jug, s.t, REST, CUP, s.cups / CUPS, LIP_), was = s.k; s.k = filled(s.t); s.level(s.k); this.cups = s.cups - s.k; this.pot(); const y = this.level.value, L = this.counter.localToWorld(A.copy(LIP_)).y; this.level.value = y + (L + .001 - y) * smooth(tip * 1.15);
    const f = this.stream.run(LIP_, OUT, CUP.y + .012 + .072 * s.k, s.t, pouring); this.rings.run(s.t, Math.max(CUP.x - .02, f.x), CUP.y + .0135 + .072 * s.k, f.z, .022, f.hit / .0043 * Math.min(1, s.k * 8)); if (s.t > FROM && !s.heard) { s.heard = true; this.noise('pour', TILL - FROM + .3); }
    const rig = s.who.rig; if (rig && (!s.who.cur || s.who.third)) { const w = smooth(s.t / GRAB) * (1 - smooth((s.t - HOME) / .35)); rig.root.updateWorldMatrix(true, true); reach(rig, 'R', this.counter.localToWorld(B.copy(GRIP).applyEuler(this.jug.rotation).add(this.jug.position)), w); }
    if (s.t > HOME + .35) this.served();
  }
  fill(k = this.held.left / 5) { this.in.position.y = .012 + .072 * k; this.in.scale.setScalar(.8 + .2 * k); this.in.visible = k > .01; this.puff.position.y = this.in.position.y; this.hot = k; }
  near(g, p, r) { g.worldToLocal(C.set(p.x, p.y, p.z)); return Math.abs(C.y) < .6 && C.z > .2 && C.z < r ? C : null; }
  counterAt(p) {
    const c = this.near(this.counter, p, 1.9); if (!c || c.x < -.35 || c.x > 2 || this.player.pushing) return null; if (this.by) return { title: 'Coffee maker', at: this.at(this.counter, M, 1.3, .45), note: `${this.by.name} is making coffee`, actions: [{ label: 'Wait', run: () => this.say(`${this.by?.name || 'Somebody'} is making a new pot.`) }] }; const title = 'Coffee maker', here = (u, v, w) => this.at(this.counter, u, v, w); if (this.serving) return { title, at: here(M, 1.3, .45), note: this.serving.who === this.player ? 'Pouring…' : `${this.serving.who.name} is pouring a cup`, actions: [{ label: 'Wait', run: () => {} }] };
    if (this.stage === 'brewing') return { title, at: here(M, 1.3, .45), note: `Brewing, ${this.clock()} on the display`, actions: [{ label: 'Wait for the coffee', run: () => this.say('Still dripping. Patience.') }] }; if (this.stage === 'grinding') return { title, at: here(G, 1.1, .45), note: 'Grinding…', actions: [{ label: 'Wait for the grinder', run: () => {} }] };
    if (this.held && this.held.k !== 'basket') return null; const L = this.steps(); if (!L.length) return null; const s = L[0]; return { title, at: here(s.u, s.v, s.w), first: .3, hint: L.length > 1 ? 'pour a cup, or make a fresh pot' : undefined, actions: L };
  }
  clock() { const s = Math.max(0, Math.round(239 * (1 - this.t / BREW))); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  // ---- the snack machines
  vendAt(p) {
    if (this.player.pushing) return null; for (const m of this.machines) {
      const c = this.near(m.g, p, 2.3); if (!c || Math.abs(c.x) > .75 || this.held && m.state === 'idle' && !(m.busy > 0)) continue; const at = this.at(m.g, 0, 1.1, .8), title = 'Vending machine', bang = { label: 'Bang on the machine', run: () => this.touch(m.g, -.12, 1.15, .81, () => this.bang(m)) };
      if (m.busy > 0 || this.next || m.state === 'fall') return { title, at, note: 'Whirrr…', actions: [{ label: 'Wait', run: () => {} }] };
      if (m.state === 'slot') return { title, at, actions: [{ label: `Take your ${m.item.name}`, run: () => this.touch(m.g, -.108, .3, .84, () => this.take(m)) }] };
      if (m.state === 'stuck') return { title, at, hint: `the ${m.item.name} is stuck`, actions: [bang, { label: `Pay ${money(m.item.cost)} again to push it out`, run: () => this.buy(m, m.item, true) }] };
      return { title, at, hint: 'buy a snack', actions: [...SNACKS.map(s => ({ label: `${s.name[0].toUpperCase()}${s.name.slice(1)}, ${money(s.cost)}`, run: () => this.buy(m, s) })), ...m.robbed ? [bang] : []] };
    } return null;
  }
  buy(m, s, again) { const code = 'ABCDEF'[s.k] + (s.i + 1); this.touch(m.g, .345, .703, .815, () => { motor('coin', .3); m.spent = s.cost; m.s.write(money(s.cost)); this.next = () => ask(this.player, this.spot(m.g, .345, 1.08, .815), () => { m.s.write(code); motor('vend', 1.9); m.busy = 2; m.want = s; m.again = again; }); }); }
  vended(m) {
    const s = m.want, r = Math.random(); m.want = null; m.tries++; if (m.again) { this.lost += s.cost; m.state = 'fall'; m.t = 0; return this.say(`It worked. A ${money(s.cost * 2)} ${s.name}.`); } if (m.thief && (m.tries === 1 || r < .3)) { this.lost += s.cost; m.robbed = true; m.bangs = 0; m.s.write('READY'); return this.say(`Nothing. It kept your ${money(s.cost)}. The note was right. Stolen so far: ${money(this.lost)}.`); }
    this.show(m, s); if (m.thief && (m.tries === 2 || r < .7)) { m.state = 'stuck'; m.bangs = 0; m.mesh.rotation.z = .35; m.mesh.position.y -= .025; this.say(`The ${s.name} moves forward… and gets stuck.`); } else { m.state = 'fall'; m.t = 0; }
  }
  show(m, s) {
    const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 64; q.fillStyle = s.color; q.fillRect(0, 0, 64, 64); q.fillStyle = '#ffffffd0'; q.fillRect(0, 22, 64, 18); q.fillStyle = '#222'; q.font = '700 13px Arial'; q.textAlign = 'center'; q.fillText(s.name.toUpperCase(), 32, 36, 60); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(s.can ? new THREE.CylinderGeometry(.03, .03, .12, 18) : new THREE.BoxGeometry(.085, .125, .028), new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .25 })); mesh.castShadow = true; mesh.position.set(((56 + s.i * 58) / 512 - .5) * .91, .945 + (.5 - (105 + s.k * 128) / 1000) * 1.73, .822); m.g.add(mesh); m.item = s; m.mesh = mesh;
  }
  bang(m) {
    thud(2.2); m.bangs++; this.shake = .3; if (m.state === 'stuck') { if (m.bangs > 2 || Math.random() < .4) { m.state = 'fall'; m.t = 0; this.say(`That did it. The ${m.item.name} drops.`); } else this.say(['It wobbles. Not enough.', 'It moved. A little.'][m.bangs - 1]); return; }
    if (m.bangs > 2 || Math.random() < .25) { m.robbed = false; this.show(m, SNACKS[Math.floor(Math.random() * SNACKS.length)]); m.state = 'fall'; m.t = 0; this.say(`Something fell out: a ${m.item.name}. Justice.`); } else this.say('It hums as if nothing happened.');
  }
  take(m) { if (!this.free()) return this.full(); const { mesh, item } = m; m.state = 'idle'; m.mesh = m.item = null; m.s.write('READY'); this.hold('snack', { mesh, item, left: 3 }); }
  // ---- what is in your hand
  mouth(p) {
    const h = this.held; if (h?.k === 'tray') return this.canteen.mouth(p); if (!h || h.k === 'basket' || this.sip > 0 || this.player.pushing) return null; if (h.used) return { title: 'Used paper towel', first: -1.1, hint: 'the trash can is right here, or put it down', at: { x: p.x, y: p.y + 1.2, z: p.z }, actions: [{ label: 'Put it down here', run: () => this.putDown() }] }; const cup = h.k === 'cup', can = h.item?.can, name = cup ? 'coffee' : h.item.name; return { title: cup ? 'Coffee' : name, first: -1.1, hint: h.k === 'towel' ? undefined : `${cup || can ? 'drink' : 'eat'} your ${name}, or put it down`, at: { x: p.x, y: p.y + 1.2, z: p.z }, actions: [{ label: h.k === 'towel' ? 'Dry your hands' : `${cup || can ? 'Drink' : 'Eat'} your ${name}`, run: () => { this.sip = 1.5; this.took = false; } }, ...h.k === 'towel' ? [] : [{ label: 'Put it down here', run: () => this.putDown() }]] };
  }
  swallow() { const h = this.held; h.left--; if (h.k === 'cup') { this.fill(); motor('sip', .35); if (h.left < 1) { this.drop(); this.say('Good coffee. You made that yourself.'); } } else { motor(h.item.can ? 'sip' : 'paper', .3); if (h.k === 'towel' && this.trash?.best(this.player.pos, 3)) { h.used = true; h.item = { ...h.item, name: 'used paper towel' }; h.mesh.scale.set(.55, .5, 1); return; } h.mesh.scale.y = h.item.can ? 1 : .35 + .65 * h.left / 3; if (h.left < 1) { const { item } = h; this.drop(); this.say(item.bite); } } }
  // Down on the desk, counter or table in front of you, or on the floor if there is none; it stays there until you pick it up.
  putDown() {
    const h = this.held, P = this.player, p = P.pos, a = P.third ? P.heading : P.yaw, ray = new THREE.Raycaster(), I = this.indoors; let to = null; this.left?.mesh.removeFromParent(); this.left = null; h.mesh.visible = false; ray.far = 1.5;
    const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, ups = I.group.visible ? [[.5, 0], [.62, 0], [.5, .4], [.5, -.4], [.74, 0], [.65, .7], [.65, -.7], [.4, 0], [.6, 1], [.6, -1]] : [];
    for (const [d, s] of ups) { ray.set(A.set(p.x - Math.sin(a + s) * d, p.y + 1.45, p.z - Math.cos(a + s) * d), B.set(0, -1, 0)); const q = ray.intersectObject(I.group, true).find(q => q.object.isMesh && q.face && q.object.material.colorWrite !== false && !q.object.material.isShaderMaterial && seen(q.object)); if (q && q.face.normal.clone().transformDirection(q.object.matrixWorld).y > .95 && q.point.y - p.y > .35 && q.point.y - p.y < 1.25) { to = q.point.clone(); break; } }
    h.mesh.visible = true; const low = !to; to ||= V().set(p.x - Math.sin(a) * .42, p.y + .005, p.z - Math.cos(a) * .42); if (h.item && !h.item.can) to.y += .015; else if (h.item) to.y += .06; this.held = null; this.left = { ...h, from: h.mesh.position.clone(), to, t: 0, low, turn: h.mesh.rotation.y }; h.mesh.rotation.set(h.item && !h.item.can ? -Math.PI / 2 : 0, a, 0); this.say(low ? 'No table here, so it goes on the floor. O picks it up again.' : 'O picks it up again.');
  }
  leftAt(p) {
    const l = this.left; if (!l || l.t < .5 || !this.free() || this.player.pushing || Math.abs(l.to.y - p.y) > 1.4) return null; const d = Math.hypot(l.to.x - p.x, l.to.z - p.z); if (d > 1.15) return null; const cup = l.k === 'cup', name = cup ? 'coffee' : l.item.name, n = [(p.x - l.to.x) / (d || 1), (p.z - l.to.z) / (d || 1)], take = () => { if (this.left !== l || !this.free()) return; this.left = null; this.hold(l.k, { mesh: l.mesh, item: l.item, left: l.left, from: l.to.clone(), age: 0 }); };
    return { title: cup ? 'Your coffee' : `Your ${name}`, at: { x: l.to.x, y: l.to.y + .05, z: l.to.z }, first: .35, actions: [{ label: `Pick up your ${name}`, run: () => l.low ? take() : ask(this.player, { n, lean: l.to.y - p.y < .9 ? .5 : 0, at: o => o.copy(l.to).setY(l.to.y + .06) }, take) }] };
  }
  drop() { const { mesh } = this.held; this.scene.remove(mesh); this.held = null; }
  // In the left hand of a friend: what it is, whose, where they stand and which way they face.
  inHand(o, rig, c, a, big, sip, tall) {
    const k = sip > 0 ? smooth((1.5 - sip) / .45) * smooth(sip / .45) : 0, s = rig?.root.scale.y || 1, up = (big ? 1.06 : 1.1) + .33 * k, out = (big ? .36 : .32) - .13 * k, left = (big ? .1 : .17) * (1 - .75 * k); A.set(c.x - Math.sin(a) * out - Math.cos(a) * left, c.y + up * s, c.z - Math.cos(a) * out + Math.sin(a) * left); if (rig) { rig.root.updateWorldMatrix(true, true); reach(rig, 'L', B.copy(A), 1); } o.position.copy(A); o.position.y -= tall; o.rotation.set(0, a, 0); if (k) o.rotateX(.75 * k);
  }
  carry(camera, dt) {
    const h = this.held; if (h.from && (h.age += dt) > .6) h.from = null; const P = this.player, o = h.mesh, k_ = this.sip > 0 ? smooth((1.5 - this.sip) / .45) * smooth(this.sip / .45) : 0, big = h.k === 'basket' || h.k === 'towel', wipe = h.k === 'towel' && this.sip > 0, k = wipe ? 0 : k_, tall = h.k === 'basket' ? .06 : h.k === 'cup' ? .05 : 0; o.visible = true;
    if (P.third) { const c = P.pos, s = P.rig?.root.scale.y || 1, a = P.heading, up = (big ? 1.06 : 1.1) + .33 * k, out = (big ? .36 : .32) - .13 * k, left = (big ? .1 : .17) * (1 - .75 * k); A.set(c.x - Math.sin(a) * out - Math.cos(a) * left, c.y + up * s, c.z - Math.cos(a) * out + Math.sin(a) * left); if (h.from) A.lerpVectors(D.copy(h.from).setY(h.from.y + tall), A.clone(), smooth(h.age / .6)); if (P.rig) { P.rig.root.updateWorldMatrix(true, true); reach(P.rig, 'L', B.copy(A), 1); if (wipe) { const r = this.sip * 13; B.x += .03 * Math.cos(a) + .035 * Math.sin(r) * Math.cos(a); B.y += .035 * Math.cos(r); B.z -= .03 * Math.sin(a) + .035 * Math.sin(r) * Math.sin(a); reach(P.rig, 'R', B, Math.min(1, k_ * 1.4)); } } o.position.copy(A); o.rotation.set(0, a, 0); }
    else { A.set(-.2 * (1 - .8 * k), -.24 + .1 * k, -.5 + .16 * k); camera.updateMatrixWorld(); camera.localToWorld(A); if (h.from) A.lerpVectors(D.copy(h.from).setY(h.from.y + tall), A.clone(), smooth(h.age / .6)); o.position.copy(A); o.rotation.set(0, P.yaw, 0); } o.position.y -= tall; if (k && !big) o.rotateX(.75 * k);
  }
  update(dt, camera) {
    const P = this.player; this.t += dt; if (this.next && !P.pushing) { const f = this.next; this.next = null; f(); }
    if (this.stage === 'grinding' && this.t > GRIND) this.set('ground'); if (this.stage === 'grinding') { this.fresh.visible = this.t > 1; this.fresh.position.y = .03 + .045 * this.t / GRIND; } else this.fresh.position.y = .075;
    if (this.stage === 'brewing') { this.cups = CUPS * smooth(.5 + .5 * Math.min(1, this.t / BREW)) * Math.min(1, Math.max(0, this.t - .9) / (BREW - 2)); this.cups = Math.min(CUPS, this.cups); this.pot(); { const y = this.jug.position.y + .005 + .072 * this.cups / CUPS, f = this.stream.run(HEAD, DOWN, y, this.t, drips); this.rings.run(this.t, M, y, W, .05, Math.min(1, f.hit / .002) * Math.min(1, this.cups * 4)); } this.panel.write('NOW BREWING', this.clock()); if (this.t >= BREW) { this.cups = CUPS; this.set('old'); if (this.near(this.counter, P.pos, 6)) motor('done', .5), this.say('The coffee is ready.'); } } else this.panel.write(this.stage === 'loaded' ? 'PRESS BREW' : this.cups >= 1 ? 'READY' : 'POT EMPTY');
    if (this.left) { const l = this.left; if (l.t < .5) { l.t += dt; const k = smooth(l.t / .5); l.mesh.position.lerpVectors(l.from, l.to, k); l.mesh.position.y += .05 * Math.sin(Math.PI * k); } }
    if (this.serving) this.serveOn(dt); { const near = this.near(this.counter, P.pos, 7); this.warm = Math.max(0, Math.min(1, (this.warm || 0) + (this.stage === 'brewing' ? dt / 5 : -dt / 40))); this.steam.run(this.clock_ = (this.clock_ || 0) + dt, near ? this.warm * (this.serving ? .3 : 1) : 0); this.puff.run(this.clock_ + 7, this.held?.k === 'cup' || this.serving?.cup === this.cup ? Math.min(1, this.hot * 2) : 0); }
    for (const m of this.machines) { if (m.busy > 0 && (m.busy -= dt) <= 0) this.vended(m); if (m.state === 'fall') { m.t += dt; m.from ??= m.mesh.position.y; const y = m.from - 4.9 * m.t * m.t; m.mesh.position.y = Math.max(.215, y); if (y <= .215) { m.from = undefined; m.mesh.position.x = -.108; m.mesh.rotation.z = 1.45; m.state = 'slot'; m.s.write('THANK YOU'); thud(.9); } } else if (m.state === 'idle' && !m.busy && !m.want && !m.s.s) m.s.write('READY'); }
    const h = this.held; if (h?.k === 'basket') { const c = this.near(this.counter, P.pos, 5); if (!c || Math.abs(c.x) > 6 || P.mode !== 'walk') { this.down = true; this.set(this.stage); this.say('You left the filter basket on the counter.'); } } else if (h && (P.mode !== 'walk' || P.swim > .1)) this.drop();
    if (this.last && this.cups < 1 && this.stage === 'old' && !this.near(this.counter, P.pos, 6.5)) { this.last = false; this.say('You left the pot empty. Somewhere, a man in a Spartan helmet warms up his leg.'); }
    if (this.sip > 0) { this.sip -= dt; if (this.held && !this.took && this.sip < .75) { this.took = true; this.swallow(); } if (this.sip <= 0) this.sip = 0; } if (this.held) this.carry(camera, dt); if (this.by && this.basket.parent === this.scene) this.inHand(this.basket, this.by.rig, this.by.g.position, this.by.h, true, 0, .06); this.look(dt, camera);
  }
}
