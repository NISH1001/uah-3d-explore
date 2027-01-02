// Something to do in the Charger Café (src/places/campus/cafe.js): take food and a drink on a tray, sit down with it at any table, eat, and bring the tray to the dish return.
// It uses what the game has already: O and its list (src/player/actions.js), hands that touch (src/people/hands.js), chairs (src/people/company.js), and the hand that holds a cup of coffee (src/activities/coffee.js), so nobody carries two things.
import * as THREE from 'three';
import { Kit } from '../places/town/outer.js';
import { bake, paint } from '../places/campus/fitgear.js';
import { ask, reach } from '../people/hands.js';
import { motor, thud } from '../audio/tone.js';
import { Steam } from './pour.js';
import { F, P } from '../places/campus/ctc.js';
import { inCafe } from '../places/campus/cafe.js';
import * as Fd from '../places/campus/cafefood.js';
const V = () => new THREE.Vector3(), A = V(), B = V(), C = V(), smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, BITES = 3, BITE = 1.25;
const HAS = { salad: ['salad', 'fruit'], 'salad end': ['soup', 'salad'], granary: ['cereal', 'bread'], deli: ['sandwich', 'bread'], 'entrées': ['pasta', 'chicken', 'rice'], pizza: ['pizza'], grill: ['burger', 'fries'], desserts: ['cake', 'cookie', 'fruit'] }, NAMES = { salad: 'Salad bar', 'salad end': 'Soup and salad', granary: 'Granary', deli: 'Deli', 'entrées': 'Entrées', pizza: 'Pizza', grill: 'Grill', desserts: 'Desserts', plates: 'Trays and plates', drinks: 'Drinks' };
const SLOTS = [[-.11, .04], [-.02, .045], [-.065, -.045]];      // where on the plate the first, second and third thing goes

export class Canteen {
  // o: room (what buildCafe returns), scene, player, acts, company, coffee, say(text)
  constructor(o) { Object.assign(this, o); this.t = 0; this.steam = [[1361.5, 734.5, 1.18], [1364, 742, 1.18], [1321.5, 868, 1], [1306, 854, 1]].map(([x, y, h]) => { const s = new Steam(.2, .34), [a, b] = P(x, y); s.position.set(a, F + h, b); s.visible = false; this.room.eat.add(s); return s; }); this.tray = null; this.at = null; this.bite = null; this.gone = []; this.coffee.canteen = this; this.acts.add(p => this.table(p)); this.acts.add(p => this.counter(p)); this.acts.add(p => this.hatch(p)); this.acts.add(p => this.chair(p)); }
  get held() { return this.tray && this.coffee.held?.mesh === this.tray.g; }
  build(draw, seed = 7) { const K = new Kit({}); draw(Fd.frame(K, 0, 0, 0, 0), Fd.dice(seed)); return bake(K, this.room.mats); }
  fresh() { const g = new THREE.Group(); g.add(this.build(o => { Fd.tray(o, 0, 0, 0); Fd.plate(o, -.065, .008, 0); o.box(Fd.A.paper, .125, .008, .07, .11, .004, .11); o.box(Fd.A.steel, .1, .012, .07, .012, .003, .17); o.box(Fd.A.steel, .13, .012, .07, .012, .003, .17); })); g.rotation.order = 'YXZ'; this.tray = { g, food: [], cup: null }; this.coffee.hold('tray', { mesh: g, item: { name: 'lunch' }, left: 1, from: null, age: 0 }); return this.tray; }
  // What the hands are full of, if it is not a tray.
  busy() { const h = this.coffee.held; return !this.coffee.free() && h?.k !== 'tray'; }
  add(k) { const T = this.tray || this.fresh(), s = SLOTS[[0, 1, 2].find(i => !T.food.some(f => f.slot === i))], m = this.build(Fd.SERVE[k][1], 11 + k.length); m.position.set(s[0], .012, s[1]); m.scale.setScalar(k === 'pizza' ? 1 : .8); T.g.add(m); T.food.push({ k, name: Fd.SERVE[k][0], m, left: BITES, slot: SLOTS.indexOf(s) }); motor('paper', .2); }
  pour(k) { const T = this.tray || this.fresh(); T.cup?.m.removeFromParent(); const [name, c] = Fd.DRINKS[k], m = this.build(o => Fd.cup(o, 0, 0, 0)), l = this.build(o => o.tube(paint(c, 'gloss'), 0, 0, 0, .033, .033, .003, 14)); m.add(l); m.position.set(.14, .008, -.075); T.g.add(m); T.cup = { k, name, m, l, left: BITES }; this.level(); motor('sip', .6); }
  level() { const c = this.tray.cup; c.l.position.y = .012 + .082 * c.left / BITES; c.l.scale.set(.75 + .25 * c.left / BITES, 1, .75 + .25 * c.left / BITES); c.l.visible = c.left > 0; }
  get food() { return this.tray?.food.findLast(f => f.left > 0); }
  // Eat and drink, one bite at a time.
  meals() { const T = this.tray, f = this.food, c = T?.cup; return [f && { label: `Eat the ${f.name}`, run: () => this.start(f) }, c?.left > 0 && { label: `Drink the ${c.name}`, run: () => this.start(c, true) }].filter(Boolean); }
  start(f, cup) { if (this.bite || f.left < 1) return; this.bite = { f, cup, t: 0 }; }
  swallow({ f, cup }) { f.left--; if (cup) { this.level(); motor('sip', .35); } else { motor('paper', .25); if (f.left < 1) f.m.visible = false; else f.m.scale.multiplyScalar(.82); } if (f.left < 1) { if (!cup) { f.m.removeFromParent(); this.tray.food = this.tray.food.filter(q => q !== f); } if (!this.meals().length) this.say('All gone. The dish return is beside the drinks.'); } }
  // ---- O
  counter(p) {
    const P = this.player; if (P.pushing || this.busy() || this.bite || !inCafe(p) || P.mode !== 'walk') return null; let b = null, m = 1.1; for (const s of this.room.stops) { const x = p.x - s.x, z = p.z - s.z, u = x * s.right[0] + z * s.right[1], v = x * s.out[0] + z * s.out[1], island = s.name.startsWith('salad'), d = Math.hypot(Math.max(0, Math.abs(u) - s.w / 2), Math.max(0, Math.abs(v) - s.d / 2)); if (d > m || !island && v < s.d / 2 - .1) continue; const e = Math.max(-s.w / 2 + .15, Math.min(s.w / 2 - .15, u)), k = v < 0 ? -1 : 1; m = d; b = { s, e, k }; }
    if (!b) return null; const { s, e, k } = b, spot = { n: [s.out[0] * k, s.out[1] * k], lean: .25, at: o => o.set(s.x + s.right[0] * e + s.out[0] * k * (s.d / 2 - .04), F + .97, s.z + s.right[1] * e + s.out[1] * k * (s.d / 2 - .04)) }, q = spot.at(C), T = this.tray, held = this.held, here = { title: NAMES[s.name], at: { x: q.x, y: F + 1.05, z: q.z } }, take = f => () => ask(P, spot, () => { if (!this.busy() && (!this.tray || this.held || this.clear())) f(); });
    if (s.name === 'plates') return held ? null : { ...here, actions: [{ label: 'Take a tray', run: take(() => this.fresh()) }] };
    if (s.name === 'drinks') return { ...here, hint: held && T.cup?.left ? 'get another drink' : 'get a drink', actions: Object.entries(Fd.DRINKS).map(([k, [n]]) => ({ label: `A cup of ${n}`, run: take(() => this.pour(k)) })) };
    if (held && T.food.length >= SLOTS.length) return { ...here, note: 'Your plate is full', actions: [{ label: 'Find a table', run: () => this.say('Your plate is full. Find a table.') }] };
    return { ...here, hint: `take some food`, actions: HAS[s.name].map(k => ({ label: `Take ${/s$|pasta|chicken|rice|fries/.test(Fd.SERVE[k][0]) ? 'some' : /^[aeiou]/.test(Fd.SERVE[k][0]) ? 'an' : 'a'} ${Fd.SERVE[k][0]}`, run: take(() => this.add(k)) })) };
  }
  // A new tray while the last one still stands on some table: somebody has cleared it away.
  clear() { this.tray?.g.removeFromParent(); if (this.coffee.left?.k === 'tray') this.coffee.left = null; this.tray = this.at = this.bite = null; return true; }
  chair(p) {
    const P = this.player; if (P.pushing || P.seat || this.bite || !inCafe(p)) return null; const l = this.coffee.left; if (l?.k === 'tray' && Math.hypot(l.to.x - p.x, l.to.z - p.z) < 1.15) return null;      /* first take your tray */ let b = null, m = 1.15; for (const s of this.room.seats) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d > 1.15) continue; const e = d + .35 * this.acts.off(s); if (e < m) { m = e; b = s; } }
    const put = this.held && this.room.tables.find(t => this.over(t, p, .75)); return b ? { title: b.high ? 'High table' : 'Table', first: .4, at: { x: b.x, y: F + .7, z: b.z }, hint: put ? 'sit down, or put your tray on the table' : undefined, actions: [{ label: 'Sit down', run: () => this.company.take(this.seat(b)) }, ...put ? [{ label: 'Put your tray on the table', run: () => this.down(put, p) }] : []] } : put ? { title: 'Table', at: { x: put.x, y: F + .7, z: put.z }, actions: [{ label: 'Put your tray on the table', run: () => this.down(put, p) }] } : null;
  }
  // the nearest place on a table for the tray, or nothing if it is further than r
  over(t, p, r) { const x = p.x - t.x, z = p.z - t.z, u = x * t.c - z * t.s, v = x * t.s + z * t.c, a = t.w / 2 - .22, b = t.d / 2 - .19, i = Math.max(-a, Math.min(a, u)), j = Math.max(-b, Math.min(b, v)); return Math.hypot(Math.max(0, Math.abs(u) - t.w / 2), Math.max(0, Math.abs(v) - t.d / 2)) < r ? { x: t.x + i * t.c + j * t.s, z: t.z - i * t.s + j * t.c } : null; }
  down(t, p) { const s = this.over(t, p, 9), g = this.tray.g; this.leave(new THREE.Vector3(s.x, F + t.h, s.z), t.a + Math.round((g.rotation.y - t.a) / (Math.PI / 2)) * Math.PI / 2, g.position.clone()); }
  // It stays where it is until you take it again (src/activities/coffee.js offers that).
  leave(to, a, from = to.clone()) { const g = this.tray.g; if (this.coffee.held?.mesh === g) this.coffee.held = null; g.rotation.set(0, a, 0); this.coffee.left = { k: 'tray', mesh: g, item: { name: 'tray' }, left: 1, from, to, t: 0, low: false }; }
  // A chair for src/people/company.js: from beside it on to the seat, looking at the table.
  seat(s) {
    const h = s.h, b = [Math.sin(h), Math.cos(h)], w = [b[1], -b[0]], k = (s.by[0] - s.x) * w[0] + (s.by[1] - s.z) * w[1] < 0 ? -1 : 1, s0 = [s.x + b[0] * .22 + w[0] * k * .36, s.z + b[1] * .22 + w[1] * k * .36], lift = s.high ? .28 : 0, hands = { arm: .62, fore: .78, in: .16, lean: -.08 };
    return { cafe: s, indoor: true, stool: s.high, bench: { kind: 'table' }, side: k, by: s.by, in: [s0], at: [s.x, s.z], x: s.x, y: F, z: s.z, h, hands, along(c, o) { const t = Math.sin(1.5 * c) / Math.sin(1.5); o.x = s0[0] + (s.x - s0[0]) * t; o.z = s0[1] + (s.z - s0[1]) * t; if (o.y !== undefined) o.y = F + lift * t; o.h = h; return o; } };
  }
  // Seated, with a tray before you.
  table() { const s = this.at; if (!s || !this.player.seat || this.bite) return null; const L = this.meals(); return L.length ? { title: 'Your lunch', seated: true, first: 3, at: { x: s.p.x, y: s.p.y + .1, z: s.p.z }, r: .3, actions: L } : null; }
  hatch(p) {
    const H = this.room.hatch, P = this.player; if (!this.held || P.pushing || P.mode !== 'walk' || Math.abs(p.y - F) > 1 || Math.hypot(p.x - H.x, p.z - H.z) > 1.9) return null; const at = { x: H.x, y: F + 1, z: H.z };
    return { title: 'Dish return', at, first: .8, actions: [{ label: 'Put your tray in the dish return', run: () => ask(P, { n: H.n, lean: .2, at: o => o.set(H.x, F + 1, H.z) }, () => { if (!this.held) return; const T = this.tray; this.coffee.held = null; this.gone.push({ g: T.g, t: 0, from: T.g.position.clone(), more: this.meals().length > 0 }); this.tray = this.at = this.bite = null; thud(.4); }) }] };
  }
  // In the hand: asked for by src/activities/coffee.js.
  mouth(p) { if (this.bite || this.player.pushing) return null; const L = this.meals(); return L.length ? { title: 'Your tray', first: -1.8, hint: 'eat something from your tray', at: { x: p.x, y: p.y + 1.2, z: p.z }, actions: L } : null; }
  // ---- after everything else has moved
  update(dt, camera) {
    if (this.room.eat.visible) { this.t += dt; for (const [i, s] of this.steam.entries()) s.run(this.t + i * 3.7, camera.position.distanceTo(s.position) < 8 ? .55 : 0); }
    for (const q of this.gone) { q.t += dt; const H = this.room.hatch, k = smooth(q.t / .5), j = Math.max(0, q.t - .6) * .45; q.g.position.set(q.from.x + (H.x - q.from.x) * k - H.n[0] * j, q.from.y + (F + .9 - q.from.y) * k, q.from.z + (H.z - q.from.z) * k - H.n[1] * j); q.g.rotation.y = Math.atan2(...H.n); if (j > .62) { q.g.removeFromParent(); q.over = true; this.say(q.more ? 'Off it goes, half eaten.' : 'Off it goes to the dishwasher.'); } } if (this.gone.length) this.gone = this.gone.filter(q => !q.over);
    const T = this.tray, P = this.player, c = this.coffee; if (!T) return; const S = this.company.bench?.cafe && this.company.state === 'sit' ? this.company.bench.cafe : null;
    // sitting down puts it on the table, getting up leaves it there
    if (S && !this.at) { const b = [Math.sin(S.h), Math.cos(S.h)], p = new THREE.Vector3(S.x - b[0] * S.deep, S.y, S.z - b[1] * S.deep), l = c.left?.mesh === T.g && c.left; if (this.held || l && l.to.distanceTo(p) < .55) { this.at = { p, a: S.h, s: S, t: 0, from: T.g.position.clone() }; if (l) c.left = null; else c.held = null; if (this.meals().length) this.say('Enjoy your meal. O to eat and drink.'); } }
    if (this.at) { const t = this.at; if (!P.seat) { this.at = this.bite = null; this.leave(t.p.clone(), t.a); if (this.acts.on && this.acts.now?.title === 'Your lunch') this.acts.close(); } else { t.t += dt; const k = smooth(t.t / .7); T.g.position.lerpVectors(t.from, t.p, k); T.g.position.y += .08 * Math.sin(Math.PI * k); T.g.rotation.set(0, t.a, 0); } }
    else if (this.held) { if (!inCafe(P.pos)) { c.held = null; this.clear(); this.say('The tray stays in the café.'); return; } this.carry(camera); }
    else if (c.left?.mesh !== T.g) { this.clear(); return; } else T.g.visible = this.room.all.visible;
    if (this.bite) this.chew(dt);
  }
  // before the chest, a hand on each side
  carry(camera) {
    const P = this.player, g = this.tray.g, a = P.heading, R = P.rig; g.visible = true; if (!P.third) { camera.updateMatrixWorld(); camera.localToWorld(g.position.set(0, -.315, -.6)); g.rotation.set(.1, P.yaw, 0); return; }
    const s = R?.root.scale.y || 1; g.position.set(P.pos.x - Math.sin(a) * .4, P.pos.y + 1.0 * s, P.pos.z - Math.cos(a) * .4); g.rotation.set(0, a, 0); if (!R || P.pushing) return; R.root.updateWorldMatrix(true, true); for (const [h, k] of [['L', -1], ['R', 1]]) reach(R, h, A.set(g.position.x + Math.cos(a) * k * .2, g.position.y, g.position.z - Math.sin(a) * k * .2), 1);
  }
  // The right hand goes from the plate or the cup to the mouth and back; a cup goes along.
  chew(dt) {
    const b = this.bite, P = this.player, R = P.rig, g = this.tray.g; b.t += dt; const m = b.f.m; if (!b.done && b.t > BITE * .55) { b.done = true; this.swallow(b); } if (b.t > BITE) { this.bite = null; if (b.cup) { m.position.set(.14, .008, -.075); m.rotation.set(0, 0, 0); } return; }
    const k = smooth((b.t - .3) / .3) * (1 - smooth((b.t - .8) / .35)), w = smooth(b.t / .25) * (1 - smooth((b.t - 1) / .25)); g.updateWorldMatrix(true, false); g.localToWorld(A.set(b.cup ? .14 : -.05, .06, b.cup ? -.075 : .03)); const h = R?.bones.head?.o; if (h) { h.getWorldPosition(B); B.x -= Math.sin(P.heading) * .13; B.z -= Math.cos(P.heading) * .13; B.y += .03; } else B.copy(P.pos).setY(P.pos.y + 1.5); A.lerp(B, k);
    if (b.cup) { m.position.copy(g.worldToLocal(C.copy(A))); m.position.y -= .05; m.rotation.x = .7 * k; } if (R && P.third) { R.root.updateWorldMatrix(true, true); reach(R, 'R', A, w); }
  }
}
