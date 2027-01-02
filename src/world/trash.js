// Trash cans, inside and outside: at one of them you can throw away whatever you hold, and so can friends who drink from a paper cup.
import { mood } from '../places/campus/cave.js';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { ask } from '../people/hands.js';
import { thud } from '../audio/tone.js';
import { MORE } from '../people/say.js';
import { BINS } from '../activities/picnic.js';
import { CAN } from '../places/campus/sharedoffice.js';
const F1 = 2.47, F2 = 6.1, F3 = 10.2, F4 = 14.3, V = () => new THREE.Vector3();
// plan x, y, floor, height, width; `is`: the box is there already (src/places/campus/floor3.js), it only gets its opening
const CANS = [[292.5, 839.6, F3, .6, .32, 1], [88.6, 896, F3, .7, .34, 1], [88.6, 996, F3, .7, .34, 1], [288.5, 836.7, F1, .6, .32], [288, 839.1, F2, .6, .32], [288, 839.1, F4, .6, .32], [402, 840.6, F3, .6, .32], [...CAN, F4, .5, .28], [251.8, 735, F4, .66, .38], [251.8, 742, F4, .66, .38]];
export class Trash {
  // o: indoors, player, acts, coffee (what you hold), terrain, scene, agents, errands, runs, tools
  constructor(o) {
    Object.assign(this, o, { flying: [], thrown: 0 }); const I = this.indoors, std = (color, r) => { const m = new THREE.MeshStandardMaterial({ color, roughness: r }); m.emissive.copy(m.color); I.glow.push(m); return mood(m); }, body = std(0x23272b, .55), rim = std(0x3a3f44, .5), hole = std(0x050607, .95), g = new THREE.Group(), turn = new THREE.Quaternion(); g.name = 'Trash cans'; I.group.add(g); I.group.updateWorldMatrix(true, true); const inv = I.group.matrixWorld.clone().invert(); I.group.getWorldQuaternion(turn);
    this.list = CANS.map(([x, y, f, h, w, is]) => { const [X, Z] = I.world(x, y), base = I.D.base + f, p = V().set(X, base, Z).applyMatrix4(inv), put = (m, W, H, y0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(W, H, W), m); b.position.set(p.x, p.y + y0 + H / 2, p.z); b.castShadow = b.receiveShadow = true; g.add(b); };
      if (!is) { put(body, w, h, 0); this.player.physics.world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, w / 2).setTranslation(X, base + h / 2, Z).setRotation(turn)); } put(rim, w + .02, .025, h); put(hole, w - .09, .004, h + .0235); return { x: X, z: Z, y: base, h: h + .03, f: Math.round((f - F1) / 4), indoor: true }; });
    for (const [x, z] of BINS) this.list.push({ x, z, y: this.terrain.heightAt(x, z), h: .95, f: 0 });
    this.acts.add(p => this.near(p)); this.runs.trash = this.coffee.trash = this; const O = this; MORE.throw_away = function (T) { return O.friend(this, T); }; this.tools.throw_away = ['throw away what you have in your hand, in the nearest trash can', {}];
  }
  best(p, far) { let b = null, m = far; for (const c of this.list) { if (Math.abs(c.y - p.y) > 1.5) continue; const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < m) { m = d; b = c; } } return b; }
  touch(c, p) { const d = Math.hypot(p.x - c.x, p.z - c.z) || 1; return { n: [(p.x - c.x) / d, (p.z - c.z) / d], lean: c.h < .8 ? .55 : .1, at: o => o.set(c.x + (p.x - c.x) / d * .1, c.y + c.h + .14, c.z + (p.z - c.z) / d * .1) }; }
  near(p) {
    const h = this.coffee.held; if (!h || h.k === 'basket' || h.k === 'tray' || h.k === 'towel' && !h.used || this.player.pushing || this.coffee.sip > 0) return null; const c = this.best(p, 1.35), P = this.player, a = P.third ? P.heading : P.yaw; if (!c || ((p.x - c.x) * Math.sin(a) + (p.z - c.z) * Math.cos(a)) / (Math.hypot(p.x - c.x, p.z - c.z) || 1) < .6 || c.indoor && !this.open(c, p)) return null; const name = h.k === 'cup' ? h.left > 4 ? 'coffee' : 'coffee cup' : h.item.name;
    return { title: 'Trash can', at: { x: c.x, y: c.y + c.h + .1, z: c.z }, first: 1, hint: `throw away your ${name}`, actions: [{ label: `Throw away your ${name}`, run: () => ask(this.player, this.touch(c, p), () => { const q = this.coffee.held; if (!q || q.k === 'basket') return; this.coffee.held = null; this.toss(q.mesh, c); }) }, ...this.coffee.mouth(p)?.actions || []] };
  }
  // It drops out of the hand into the can.
  toss(mesh, c, done) { this.scene.attach(mesh); this.flying.push({ mesh, c, done, t: 0, from: mesh.position.clone() }); this.thrown++; }
  update(dt) { for (const f of this.flying) { f.t += dt; const k = Math.min(1, f.t / .42); f.mesh.position.set(f.from.x + (f.c.x - f.from.x) * Math.min(1, k * 1.5), f.from.y + .1 * Math.sin(Math.min(1, k * 1.5) * Math.PI) + (f.c.y + f.c.h - .12 - f.from.y) * k * k, f.from.z + (f.c.z - f.from.z) * Math.min(1, k * 1.5)); f.mesh.rotation.x += dt * 5; if (k === 1) { f.mesh.removeFromParent(); f.mesh.rotation.set(0, 0, 0); f.over = true; f.done?.(); if (Math.hypot(this.player.pos.x - f.c.x, this.player.pos.z - f.c.z) < 7) thud(.25); } } if (this.flying.some(f => f.over)) this.flying = this.flying.filter(f => !f.over); }
  // No wall between them and the can.
  open(c, q) { const d = Math.hypot(q.x - c.x, q.z - c.z), dir = V().set((c.x - q.x) / d, 0, (c.z - q.z) / d), from = V().set(q.x, c.y + 1.4, q.z); return Math.min(this.player.physics.roam(from, dir, d, .05), this.indoors.boom(from, dir, { x: 0, y: 0, z: 0 }, d)) > d - .03; }
  // Where to stand at a can: on the side somebody comes from, or as near to that as there is room.
  beside(c, p, f) {
    const a0 = Math.atan2(p.x - c.x, p.z - c.z), at = (a, d) => ({ name: 'the trash can', x: c.x + Math.sin(a) * d, z: c.z + Math.cos(a) * d, indoor: c.indoor, f, landing: (x, z) => [x, z] }); if (!c.indoor) return at(a0, .7);
    for (const d of [.6, .72, .85]) for (const s of [0, .5, -.5, 1, -1, 1.5, -1.5, 2.1, -2.1, 3.1]) { const q = at(a0 + s, d); if (this.open(c, q) && this.indoors.way([p.x, p.z], [q.x, q.z], f)) return q; } return at(a0, .7);
  }
  // A friend walks to the nearest can and lets go of a paper cup. Nobody throws away their own mug.
  async friend(A, T) {
    const { p } = T, m = this.runs.cups.get(p); if (!m) return { ok: false, text: 'You have nothing in your hand to throw away.' }; if (!m.paper) return { ok: false, text: 'It is your own mug, you want to keep it.' }; const c = this.best(p.pos, 60); if (!c) return { ok: false, text: 'There is no trash can near you.' };
    const r = await A.walk(T, this.beside(c, p.pos, A.errands.floor(p.pos))); if (!r.ok) return r; A.errands.take(p).wait(30); let hit = false; ask(p, this.touch(c, p.pos), () => { hit = true; }); for (let i = 0; i < 40 && !hit; i++) await A.sleep(T, 100); if (!hit) p.pushing = null;
    if (this.runs.cups.get(p) === m) { m.table = true; this.toss(m.g, c, () => this.runs.away(p)); await A.sleep(T, 700); } return { ok: true, text: 'You threw your paper cup in the trash can.' };
  }
}
