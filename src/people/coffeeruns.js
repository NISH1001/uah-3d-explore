// Friends come up to the kitchen on the third floor with a cup of their own, alone or with somebody they asked along, and fill it at the same coffee maker you use (src/activities/coffee.js).
// An empty pot means that they make a new one, step by step. Paradox and Void only take hot water, for tea.
import * as THREE from 'three';
import { ask, reach } from './hands.js';
import { MORE } from './say.js';
import { note } from './lately.js';
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], V = new THREE.Vector3();
const MUGS = { pixel: 0x3f8f5f, vortex: 0xd8d4c8, vertex: 0x26467a, quasar: 0xb23a32, widget: 0xe0a526, raster: 0x5a3d7c, kernel: 0x22262b, lambda: 0x2c8c93, paradox: 0x6d4a35, void: 0x1a1a22, token: 0x35506b }, TEA = new Set(['paradox', 'void']);
const INVITE = ['Coffee?', 'I’m getting coffee. Coming along?', 'Kitchen run. You in?'], YES = ['Always.', 'Yes. Let me grab my cup.', 'You read my mind.'], NO = ['Not now, I’m in the middle of something.', 'Next round. I just had one.'];
const EMPTY = ['Empty. Of course it is.', 'Who left the pot empty? There is a sign.', 'Okay, I’ll make a new one.'], GOT = ['That smells good.', 'Finally.', 'Right. That should last an hour.'], HOT = ['Just hot water for me. Tea.', 'Hot water, tea bag, done.'], TALK = [['How is it going?', 'Ask me again after this cup.'], ['Did your run finish?', 'It finished. It was not happy, but it finished.'], ['How many is that today?', 'I stopped counting at three.'], ['Is the grinder always that loud?', 'It’s how you know that it’s fresh.']];
const JOIN = ['Oh, you’re already making some? I’ll take a cup of that.', 'Perfect timing. Mind if I share that pot?', 'You’re making coffee? Then I’ll just wait.'], DRIP = ['It’s already brewing. I’ll just wait.', 'Somebody started a pot. Good.'], FIRST = ['It’s ready. You made it, you go first.', 'After you. It’s your pot.'], THANKS = ['Thanks for making it.', 'You saved me a whole pot of work. Thanks.', 'Good coffee. Thanks for making it.'], HALF = ['Half done and nobody here. I’ll finish it.', 'Somebody got called away. Let me finish this.'];
export class CoffeeRuns {
  // o: errands, agents, coffee, player, indoors, scene
  constructor(o) {
    Object.assign(this, o, { t: rnd(60, 120), cups: new Map(), turn: null, log: { runs: 0, together: 0, made: 0, filled: 0, tea: 0 } }); const R = this;
    MORE.coffee_run = async function (T, a) { return R.run(this, T, a); };
  }
  crew(p) { return p.kind in MUGS && !!p.name; }
  free(p) { const c = this.coffee.counter; if (!this.crew(p) || p.kind === 'token' || !p.on || p.errand || p.talking || p.calling || p.car || p.jog || p.group || this.agents.tasks.has(p)) return false; c.getWorldPosition(V); return Math.hypot(V.x - p.pos.x, V.z - p.pos.z) < 130; }
  get list() { return this.errands.everyone.filter(p => this.free(p)); }
  // Who goes, and whom they take along: nobody, or one or two of the others.
  go(p, n = Math.random() < .5 ? 0 : Math.random() < .75 ? 1 : 2) {
    p ||= pick(this.list); if (!p || !this.free(p)) return null; const L = this.list.filter(q => q !== p).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos)).slice(0, 5).sort(() => Math.random() - .5).slice(0, n); this.log.runs++; if (L.length) this.log.together++; this.start(p, L); return [p, ...L];
  }
  start(p, along = []) { this.agents.run(p, TEA.has(p.kind) ? 'get hot water for tea in the kitchen on the third floor' : 'get a coffee in the kitchen on the third floor', { own: true, plan: [['coffee_run', { along }]] }); }
  spot(u, w, name = 'the coffee maker') { this.coffee.counter.localToWorld(V.set(u, 0, w)); return { name, x: V.x, z: V.z, indoor: true, f: 2 }; }
  // Their own mug, or now and then a paper cup from the stack.
  mug(p) {
    let m = this.cups.get(p); if (m) return m; const paper = !TEA.has(p.kind) && (this.paper ?? Math.random() < .4), g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: paper ? 0xf4f1e8 : MUGS[p.kind], roughness: .35, side: THREE.DoubleSide }), wet = new THREE.MeshStandardMaterial({ color: TEA.has(p.kind) ? 0x9a5a1e : 0x2a1409, roughness: .25 }); for (const x of [mat, wet]) { x.emissive.copy(x.color); x.emissiveIntensity = .2; }
    g.add(new THREE.Mesh(new THREE.LatheGeometry((paper ? [[0, 0], [.03, 0], [.041, .095]] : [[0, 0], [.036, 0], [.041, .006], [.041, .095]]).map(q => new THREE.Vector2(...q)), 20), mat)); const c = new THREE.Mesh(new THREE.CylinderGeometry(.038, .038, .004, 18), wet); c.position.y = .078; c.visible = false; g.add(c); g.traverse(x => { x.castShadow = true; }); this.scene.add(g); m = { g, c, paper, sip: 0, left: 1e9, mats: [mat, wet] }; this.cups.set(p, m); return m;
  }
  away(p) { const m = this.cups.get(p); if (!m) return; this.scene.remove(m.g); m.g.traverse(x => x.geometry?.dispose()); m.mats.forEach(x => x.dispose()); this.cups.delete(p); }
  async touch(A, T, s) {      // the hand on something at the counter; it counts even when they cannot quite get there
    const { p } = T, c = this.coffee; if (A.errands.take(p).kind !== 'wait') A.errands.take(p).wait(600); let hit = false; if (!ask(p, c.spot(c.counter, s.u, s.v, s.w), () => { hit = true; })) { await A.sleep(T, 600); return s.done?.(); } for (let i = 0; i < 40 && !hit; i++) await A.sleep(T, 150); if (!hit) p.pushing = null; s.done?.(); await A.sleep(T, 500);
  }
  // You are at it already: they see that, stand aside until the pot is ready, and let you pour first. False when it takes too long.
  async share(A, T, say) {
    const { p } = T, c = this.coffee, P = this.player, here = () => Math.hypot(P.pos.x - p.pos.x, P.pos.z - p.pos.z) < 6 && Math.abs(P.pos.y - p.pos.y) < 1.5; if (!c.making) return true; this.log.shared = (this.log.shared || 0) + 1; note(p, 'You came to the kitchen for a coffee and the visitor was already making a pot, so you waited for that one.'); await say(pick(here() ? JOIN : DRIP));
    for (let i = 0; i < 260 && c.making; i++) await A.sleep(T, 700); if (c.making) { await say('I’ll come back later.'); return false; }
    if (c.stage === 'old' && c.yours && here() && c.held?.k !== 'cup' && !c.offered) { c.offered = true; await say(pick(FIRST)); for (let i = 0; i < 16 && here() && c.serving?.who !== P && c.held?.k !== 'cup'; i++) await A.sleep(T, 600); }
    for (let i = 0; i < 60 && c.serving?.who === P; i++) await A.sleep(T, 500); return true;
  }
  async make(A, T) {
    const c = this.coffee, { p } = T; c.by = p; this.log.made++; try {
      for (let i = 0; i < 14 && c.stage !== 'brewing'; i++) { if (c.stage === 'grinding') { await A.sleep(T, 700); i--; continue; } const s = c.steps().at(-1); if (!s) break; await this.touch(A, T, s); }
    } finally { c.release(p); }
  }
  async run(A, T, { along = [], called } = {}) {
    const { p } = T, c = this.coffee, tea = TEA.has(p.kind), say = s => A._say(T, { text: s }), E = () => A.errands.take(p), near = q => q.on && Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) < 5 && Math.abs(q.pos.y - p.pos.y) < 1.5; this.mug(p).left = 1e9; let n = called ? called.n : 0; const team = called ? called.team : { list: [p], n: 0 };
    try {
      along = [...along].sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos));
      for (const q of along) {      // first the others: whoever sits close is asked at the desk, everybody else gets a call
        if (!this.free(q)) continue; if (Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) > 14 || Math.abs(q.pos.y - p.pos.y) > 1.5) { if (!await this.phone(A, T, q)) continue; } else { const r = await A.walk(T, { name: q.name, who: q, x: q.pos.x, z: q.pos.z, indoor: !!(q.inn || q.indoor), f: A.errands.floor(q.pos), landing: (x, z) => [x, z] }); if (!r.ok || !this.free(q)) continue; await say(pick(INVITE)); if (Math.random() < .15) { q.say(pick(NO), 3); await A.sleep(T, 1500); continue; }
        q.say(pick(YES), 3); await A.sleep(T, 1400); } team.list.push(q); this.agents.run(q, TEA.has(q.kind) ? 'get hot water for tea in the kitchen on the third floor' : `get a coffee with ${p.name} in the kitchen on the third floor`, { own: true, plan: [['coffee_run', { called: { n: ++team.n, team } }]] });
      }
      const wait = this.spot([-.3, -1.0, -.6][n % 3], [1.55, 1.6, 2.3][n % 3], 'the kitchen'); let r = await A.walk(T, wait); if (!r.ok) return r; E().wait(600);
      if (!tea && !await this.share(A, T, say)) return { ok: true, text: 'The visitor was still busy at the coffee maker, so you will come back later.' };
      for (let i = 0; i < 120 && this.turn && this.turn !== p; i++) await A.sleep(T, 700); this.turn = p; r = await A.walk(T, this.spot(tea ? 1.0 : 1.12, .98)); E().wait(600);
      if (tea) { this.turn = p; await this.touch(A, T, { u: 1.028, v: 1.335, w: .56 }); c.noise('pour', 1.2); this.fill(p); this.log.tea++; await say(pick(HOT)); }
      else {
        for (let i = 0; i < 60 && c.used; i++) await A.sleep(T, 700); if (c.used) { await say('I’ll come back later.'); return { ok: true, text: 'The coffee maker was taken.' }; }
        if (c.stage !== 'brewing' && (c.cups < 1 || c.stage !== 'old')) { await say(pick(c.stage === 'old' ? EMPTY : HALF)); if (c.stage !== 'brewing') await this.make(A, T); } for (let i = 0; i < 60 && c.stage === 'brewing'; i++) await A.sleep(T, 700);
        if (c.cups < 1 || c.used) return { ok: true, text: 'There was no coffee.' }; await this.touch(A, T, { u: 1.17, v: 1.06, w: .45 }); if (c.cups >= 1 && !c.used) { const m = this.mug(p); m.table = true; try { c.serve({ who: p, cup: m.g, level: k => { m.c.visible = k > .01; m.c.position.y = .012 + .07 * k; }, done: k => { m.table = false; this.scene.add(m.g); m.c.visible = k > .12; m.c.position.y = .078; } }); for (let i = 0; i < 200 && c.serving?.who === p; i++) await A.sleep(T, 200); } finally { if (c.serving?.who === p) c.served(); m.table = false; } this.log.filled++; } const P = this.player, m = this.cups.get(p); if (c.maker === P && m?.c.visible) { T.shared = true; note(p, 'You filled your cup from the pot of coffee that the visitor had made.'); await say(Math.hypot(P.pos.x - p.pos.x, P.pos.z - p.pos.z) < 7 && Math.abs(P.pos.y - p.pos.y) < 1.5 ? pick(THANKS) : pick(GOT)); } else if (Math.random() < .7) await say(pick(GOT));
      }
      if (this.turn === p) this.turn = null; await A.walk(T, this.spot([-.75, -.05, -1.2][n % 3], [1.45, 2.0, 2.2][n % 3], 'the kitchen')); E().wait(600);
      // a few sips before going back, and a word if somebody came along
      for (let k = 0; k < 3; k++) { await A.sleep(T, rnd(2500, 6000)); const q = team.list.find(q => q !== p && near(q) && this.cups.get(q)?.c.visible); if (q && k === 1 && !team.said) { team.said = true; const [a, b] = pick(TALK); p.say(a, 3); await A.sleep(T, 2600); if (near(q)) q.say(b, 3.5); } this.sip(p); }
      if (this.cups.get(p)?.paper && this.trash) { await A.sleep(T, 2200); await this.trash.friend(A, T); }
      return { ok: true, text: tea ? 'You got hot water for your tea in the kitchen on the third floor.' : T.shared ? 'You got a coffee in the kitchen on the third floor, from the pot that the visitor had made.' : 'You got a coffee in the kitchen on the third floor.' };
    } finally { if (this.turn === p) this.turn = null; c.release(p); const m = this.cups.get(p); if (m) m.left = m.c.visible ? rnd(40, 80) : 4; }
  }
  // A short call: both have the phone at the ear. True when the other one comes along.
  async phone(A, T, q) {
    const { p } = T, E = A.errands.take(p); E.wait(600); p.calling = q; p.dial = true; try {
      await A.sleep(T, 1600); p.dial = false; p.say(`Calling ${q.name}…`, 2.6); await A.sleep(T, 2800); if (!this.free(q)) { p.say('Busy. Never mind.', 2.5); await A.sleep(T, 1500); return false; }
      q.calling = p; q.say('Hello?', 1.5); await A.sleep(T, 1300); p.say(pick(INVITE), 3); await A.sleep(T, 2200); const yes = Math.random() > .15, s = pick(yes ? YES : NO); q.say(s, 3); p.say(`${q.name} on the phone: ${s}`, 3); await A.sleep(T, 2400); return yes;
    } finally { p.calling = null; p.dial = false; if (q.calling === p) q.calling = null; }
  }
  fill(p) { this.mug(p).c.visible = true; }
  sip(p) { const m = this.cups.get(p); if (m) m.sip = 1.5; }
  update(dt, camera) {
    if ((this.t -= dt) < 0) { this.t = rnd(170, 330); if (!this.cups.size) this.go(); }
    for (const [p, m] of this.cups) {
      if ((m.left -= dt) < 0 || p.car || !p.on) { this.away(p); continue; } m.sip = Math.max(0, m.sip - dt); const see = p.g.visible && !p.hidden && camera.position.distanceTo(p.pos) < 32 && !(p.errand?.s > .1); m.g.visible = see || m.table; if (see && !m.table) this.coffee.inHand(m.g, p.rig, p.g.position, p.h, false, m.sip, .05);
    }
  }
}
