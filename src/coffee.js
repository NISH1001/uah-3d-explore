// The coffee maker on the third floor and the snack machines, worked with O like everything else: each press does the next step.
// Coffee: basket out, old filter out and a new one in, grind into it, basket back in, BREW, pour, drink. Snacks: pay, pick, take, eat; the machine on the first floor steals money, as the note on it says.
import * as THREE from 'three';
import { ask, reach } from './hands.js';
import { motor, thud } from './tone.js';
const V = () => new THREE.Vector3(), A = V(), B = V(), C = V(), smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const M = 1.17, W = .36, G = .755, T = .92, POT = T + .067, BREW = 24, GRIND = 4.5, CUPS = 6;      // along the counter: coffee maker, grinder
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
    this.brew = lathe([[0, .004], [.064, .004], [.079, .021], [.083, .045], [0, .05]], m.coffee); this.brew.position.set(M, POT, W); this.stream = new THREE.Mesh(new THREE.CylinderGeometry(.0022, .0022, .13, 6), m.coffee); this.stream.position.set(M, 1.09, W); this.beans = new THREE.Mesh(new THREE.CylinderGeometry(.007, .012, .05, 8), brown); this.beans.position.set(G, 1.05, .47); this.counter.add(this.brew, this.stream, this.beans);
    for (let i = 0; i < 5; i++) { const f = lathe([[0, 0], [.05, 0], [.086, .05]], paper); f.position.set(.42, T + .002 + i * .007, .36); this.counter.add(f); } for (let i = 0; i < 4; i++) { const f = lathe([[0, 0], [.03, 0], [.041, .095]], white); f.position.set(.42, T + .002 + i * .014, .15); this.counter.add(f); }
    this.cup = new THREE.Group(); this.cup.add(lathe([[0, 0], [.03, 0], [.041, .095]], white)); this.in = new THREE.Mesh(new THREE.CylinderGeometry(.037, .037, .003, 18), m.coffee); this.cup.add(this.in);
    this.panel = new Screen(.112, .036, '#2432c8', '#a9b8ff'); this.panel.o.position.set(M + .0247, 1.385, .503); this.counter.add(this.panel.o);
    this.machines = K.vends.map((v, i) => { const g = this.place(v), s = new Screen(.142, .048, '#1a2fae', '#7fd0ff'); s.o.position.set(.345, 1.326, .804); g.add(s.o); return { g, s, thief: i === 1, busy: 0, spent: 0, tries: 0, bangs: 0, item: null, state: 'idle' }; });
    this.set('old'); this.acts.add(p => this.counterAt(p)); this.acts.add(p => this.vendAt(p)); this.acts.add(p => this.mouth(p));
  }
  place(F) { const g = new THREE.Group(); g.applyMatrix4(F); this.root.add(g); return g; }
  // Something to press or to take hold of, in the measures of the counter or a machine: right, up, out.
  spot(g, u, v, w) { const n = B.set(0, 0, 1).transformDirection(g.matrixWorld), l = Math.hypot(n.x, n.z); return { n: [n.x / l, n.z / l], at: o => g.localToWorld(o.set(u, v, w)) }; }
  touch(g, u, v, w, done) { if (this.player.pushing || this.next) return false; return ask(this.player, this.spot(g, u, v, w), done); }
  at(g, u, v, w) { g.localToWorld(A.set(u, v, w)); return { x: A.x, y: A.y, z: A.z }; }
  set(s) {
    this.stage = s; this.t = 0; const hand = ['dirty', 'clean', 'full'].includes(s), tray = ['under', 'grinding', 'ground'].includes(s); if (!hand) this.down = false; if (hand && !this.down && this.by) this.scene.add(this.basket); else if (hand && !this.down) this.hold('basket'); else { if (this.held?.k === 'basket') this.held = null; this.counter.add(this.basket); this.basket.rotation.set(0, 0, 0); this.basket.position.set(tray ? G : this.down ? .15 : M, tray || this.down ? T + .025 : 1.153, tray ? .5 : W); }
    this.old.visible = s === 'old' || s === 'dirty'; this.fresh.visible = ['ground', 'full', 'loaded', 'brewing'].includes(s); this.beans.visible = s === 'grinding'; this.stream.visible = s === 'brewing'; this.pot();
  }
  pot() { this.brew.visible = this.cups > .05; this.brew.scale.y = .25 + 1.25 * this.cups / CUPS; }
  hold(k, o = {}) { const x = k === 'basket' ? this.basket : k === 'cup' ? this.cup : o.mesh; this.held = { k, mesh: x, left: 0, ...o }; this.scene.add(x); x.visible = true; }
  free() { return !this.held; }
  // A friend at the machine (src/coffeeruns.js). `used`: you are in the middle of making some. Whoever is called away leaves the basket on the counter.
  get used() { return !this.by && !['old', 'brewing'].includes(this.stage) && !!this.near(this.counter, this.player.pos, 4); }
  release(p) { if (this.by !== p) return; this.by = null; if (['dirty', 'clean', 'full'].includes(this.stage)) { this.down = true; this.set(this.stage); } }
  noise(kind, secs) { const d = this.by || kind === 'pour' ? this.counter.getWorldPosition(C).distanceTo(this.player.pos) : 0; motor(kind, secs, Math.max(0, Math.min(1, (11 - d) / 8))); }
  full() { this.say(this.held?.k === 'basket' ? 'You have the filter basket in your hand.' : this.held.k === 'towel' ? 'Dry your hands first.' : `Your hands are full. Finish your ${this.held.k === 'cup' ? 'coffee' : this.held.item.name} first.`); }
  // ---- the counter
  steps() {
    const c = this.counter, S = (label, u, v, w, done) => ({ label, u, v, w, done, run: () => this.touch(c, u, v, w, done) }), hands = f => () => this.by || this.free() ? f() : this.full(), out = S('Take out the old filter', M, 1.2, .48, hands(() => this.set('dirty')));
    if (this.down) return [S('Pick up the filter basket', .15, 1.0, .47, hands(() => { this.down = false; this.set(this.stage); }))];
    return { old: this.cups >= 1 ? [S('Pour a cup of coffee', M, 1.06, .45, hands(() => this.pour())), { ...out, label: 'Make a fresh pot' }] : [out], dirty: [S('Throw out the old filter, put in a new one', .42, .97, .43, () => { this.set('clean'); this.noise('paper', .3); })], clean: [S('Put the basket under the grinder', G, 1.0, .58, () => this.set('under'))], under: [S('Start the grinder', G + .0525, 1.09, .425, () => { this.set('grinding'); this.noise('grind', GRIND); })], ground: [S('Take the ground coffee', G, 1.0, .6, hands(() => this.set('full')))], full: [S('Slide the basket into the coffee maker', M, 1.2, .48, () => { this.set('loaded'); if (!this.by) thud(.35); })], loaded: [S('Press BREW', M + .055, 1.317, .507, () => { this.cups = 0; this.last = false; this.set('brewing'); this.noise('brew', BREW); })] }[this.stage] || [];
  }
  pour() { this.cups--; this.pot(); this.hold('cup', { left: 5 }); this.fill(); motor('pour', 1.1); if (this.cups < 1) { this.last = true; this.say('That was the last cup. The sign says: make more coffee.'); } }
  fill() { const k = this.held.left / 5; this.in.position.y = .012 + .072 * k; this.in.scale.setScalar(.8 + .2 * k); this.in.visible = this.held.left > 0; }
  near(g, p, r) { g.worldToLocal(C.set(p.x, p.y, p.z)); return Math.abs(C.y) < .6 && C.z > .2 && C.z < r ? C : null; }
  counterAt(p) {
    const c = this.near(this.counter, p, 1.9); if (!c || c.x < -.35 || c.x > 2 || this.player.pushing) return null; if (this.by) return { title: 'Coffee maker', at: this.at(this.counter, M, 1.3, .45), note: `${this.by.name} is making coffee`, actions: [{ label: 'Wait', run: () => this.say(`${this.by?.name || 'Somebody'} is making a new pot.`) }] }; const title = 'Coffee maker', here = (u, v, w) => this.at(this.counter, u, v, w);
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
    const h = this.held; if (!h || h.k === 'basket' || this.sip > 0 || this.player.pushing) return null; const cup = h.k === 'cup', can = h.item?.can, name = cup ? 'coffee' : h.item.name; return { title: cup ? 'Coffee' : name, first: -1.1, at: { x: p.x, y: p.y + 1.2, z: p.z }, actions: [{ label: h.k === 'towel' ? 'Dry your hands' : `${cup || can ? 'Drink' : 'Eat'} your ${name}`, run: () => { this.sip = 1.5; this.took = false; } }] };
  }
  swallow() { const h = this.held; h.left--; if (h.k === 'cup') { this.fill(); motor('sip', .35); if (h.left < 1) { this.drop(); this.say('Good coffee. You made that yourself.'); } } else { motor(h.item.can ? 'sip' : 'paper', .3); h.mesh.scale.y = h.item.can ? 1 : .35 + .65 * h.left / 3; if (h.left < 1) { const { item } = h; this.drop(); this.say(item.bite); } } }
  drop() { const { mesh } = this.held; this.scene.remove(mesh); this.held = null; }
  // In the left hand of a friend: what it is, whose, where they stand and which way they face.
  inHand(o, rig, c, a, big, sip, tall) {
    const k = sip > 0 ? smooth((1.5 - sip) / .45) * smooth(sip / .45) : 0, s = rig?.root.scale.y || 1, up = (big ? 1.06 : 1.1) + .33 * k, out = (big ? .36 : .32) - .13 * k, left = (big ? .1 : .17) * (1 - .75 * k); A.set(c.x - Math.sin(a) * out - Math.cos(a) * left, c.y + up * s, c.z - Math.cos(a) * out + Math.sin(a) * left); if (rig) { rig.root.updateWorldMatrix(true, true); reach(rig, 'L', B.copy(A), 1); } o.position.copy(A); o.position.y -= tall; o.rotation.set(0, a, 0); if (k) o.rotateX(.75 * k);
  }
  carry(camera, dt) {
    const h = this.held, P = this.player, o = h.mesh, k_ = this.sip > 0 ? smooth((1.5 - this.sip) / .45) * smooth(this.sip / .45) : 0, big = h.k === 'basket' || h.k === 'towel', wipe = h.k === 'towel' && this.sip > 0, k = wipe ? 0 : k_, tall = h.k === 'basket' ? .06 : h.k === 'cup' ? .05 : 0; o.visible = true;
    if (P.third) { const c = P.pos, s = P.rig?.root.scale.y || 1, a = P.heading, up = (big ? 1.06 : 1.1) + .33 * k, out = (big ? .36 : .32) - .13 * k, left = (big ? .1 : .17) * (1 - .75 * k); A.set(c.x - Math.sin(a) * out - Math.cos(a) * left, c.y + up * s, c.z - Math.cos(a) * out + Math.sin(a) * left); if (P.rig) { P.rig.root.updateWorldMatrix(true, true); reach(P.rig, 'L', B.copy(A), 1); if (wipe) { const r = this.sip * 13; B.x += .03 * Math.cos(a) + .035 * Math.sin(r) * Math.cos(a); B.y += .035 * Math.cos(r); B.z -= .03 * Math.sin(a) + .035 * Math.sin(r) * Math.sin(a); reach(P.rig, 'R', B, Math.min(1, k_ * 1.4)); } } o.position.copy(A); o.rotation.set(0, a, 0); }
    else { A.set(-.2 * (1 - .8 * k), -.24 + .1 * k, -.5 + .16 * k); camera.updateMatrixWorld(); camera.localToWorld(A); o.position.copy(A); o.rotation.set(0, P.yaw, 0); } o.position.y -= tall; if (k && !big) o.rotateX(.75 * k);
  }
  update(dt, camera) {
    const P = this.player; this.t += dt; if (this.next && !P.pushing) { const f = this.next; this.next = null; f(); }
    if (this.stage === 'grinding' && this.t > GRIND) this.set('ground'); if (this.stage === 'grinding') { this.fresh.visible = this.t > 1; this.fresh.position.y = .03 + .045 * this.t / GRIND; } else this.fresh.position.y = .075;
    if (this.stage === 'brewing') { this.cups = CUPS * Math.min(1, this.t / BREW); this.pot(); this.panel.write('NOW BREWING', this.clock()); if (this.t >= BREW) { this.cups = CUPS; this.set('old'); if (this.near(this.counter, P.pos, 6)) motor('done', .5), this.say('The coffee is ready.'); } } else this.panel.write(this.stage === 'loaded' ? 'PRESS BREW' : this.cups >= 1 ? 'READY' : 'POT EMPTY');
    for (const m of this.machines) { if (m.busy > 0 && (m.busy -= dt) <= 0) this.vended(m); if (m.state === 'fall') { m.t += dt; m.from ??= m.mesh.position.y; const y = m.from - 4.9 * m.t * m.t; m.mesh.position.y = Math.max(.215, y); if (y <= .215) { m.from = undefined; m.mesh.position.x = -.108; m.mesh.rotation.z = 1.45; m.state = 'slot'; m.s.write('THANK YOU'); thud(.9); } } else if (m.state === 'idle' && !m.busy && !m.want && !m.s.s) m.s.write('READY'); }
    const h = this.held; if (h?.k === 'basket') { const c = this.near(this.counter, P.pos, 5); if (!c || Math.abs(c.x) > 6 || P.mode !== 'walk') { this.down = true; this.set(this.stage); this.say('You left the filter basket on the counter.'); } } else if (h && (P.mode !== 'walk' || P.swim > .1)) this.drop();
    if (this.last && this.cups < 1 && this.stage === 'old' && !this.near(this.counter, P.pos, 6.5)) { this.last = false; this.say('You left the pot empty. Somewhere, a man in a Spartan helmet warms up his leg.'); }
    if (this.sip > 0) { this.sip -= dt; if (this.held && !this.took && this.sip < .75) { this.took = true; this.swallow(); } if (this.sip <= 0) this.sip = 0; } if (this.held) this.carry(camera, dt); if (this.by && this.basket.parent === this.scene) this.inHand(this.basket, this.by.rig, this.by.g.position, this.by.h, true, 0, .06);
  }
}
