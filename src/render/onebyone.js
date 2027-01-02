// Where only one program can be made at a time without the pictures standing still for long (`single` in src/render/ready.js), this makes those that are needed soon, the most conspicuous first, and draws each thing once.
// Elsewhere `on` is false and nothing here does anything.
import * as THREE from 'three';
import { fence } from './ready.js';

const QUICK = 45;      // ms: what was done so soon had been made on an earlier visit
export class OneByOne {
  // gate: `Ready`, whose `fly` holds what is under way; warm: `Warm`, which can draw a few things alone
  constructor({ renderer, scene, camera, gate, warm }) {
    Object.assign(this, { renderer, scene, camera, gate, warm, on: gate.single, seen: new Set(), at: 0, left: 0, all: 0, since: 0, turns: [], both: true });
  }
  // Is something being made, and did it go on lately?
  get busy() { return this.on && this.left > 0 && performance.now() - this.at < 8000; }
  // How far it is, 0 to 1, for whoever waits for it; null while it is not worth a word.
  get part() { return this.on && this.turns.length && performance.now() - this.since > 400 ? 1 - this.left / Math.max(1, this.all) : null; }
  // One of every kind of thing under `roots` that has not been here yet and for which `want` holds.
  kinds(roots, want) {
    const out = []; const go = o => {
      if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && [o.material].flat().every(m => m?.isMaterial) && want(o)) { const k = [[o.material].flat().map(m => m.uuid), o.isInstancedMesh, !!o.instanceColor, o.isSkinnedMesh, o.receiveShadow, o.castShadow, ...Object.keys(o.geometry.attributes)].join(); if (!this.seen.has(k)) { this.seen.add(k); const e = [o]; e.key = k; out.push(e); } }
      for (const c of o.children) go(c);
    }; for (const r of roots) go(r); return out;
  }
  // What one sees from a place, looking towards `to` and, on the start page (`both`), the other way, from where one sees the figure's face. `shown`: which of it is there at all, or nothing for everything.
  from(roots, { x, z, to }, shown) {
    const s = new THREE.Sphere(), a = Math.atan2(to[0] - x, to[1] - z), dirs = this.both ? [a, a + 2.7] : [a];
    return this.kinds(roots, o => {
      o.size_ = 9; if (shown && !shown.has(o)) return false; if (!o.frustumCulled || o.isSprite || o.isSkinnedMesh) return true; const g = o.isInstancedMesh ? o : o.geometry; if (!g.boundingSphere) { if (!o.geometry.attributes.position?.array || o.isInstancedMesh && !o.instanceMatrix.array.length) return true; g.computeBoundingSphere(); }
      s.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); const X = s.center.x - x, Z = s.center.z - z, d = Math.hypot(X, Z); o.size_ = s.radius / Math.max(d, 1); const wide = Math.asin(Math.min(1, s.radius / Math.max(d, .01))) + .85; return d < s.radius + 12 || dirs.some(q => Math.abs(Math.atan2(Math.sin(Math.atan2(X, Z) - q), Math.cos(Math.atan2(X, Z) - q))) < wide);
    }).sort((a, b) => b[0].size_ - a[0].size_);
  }
  // `things`: [thing, picture it is drawn into; none: the screen]. Gives a function to be called once in every picture, which says whether all are ready. `more`: asked for further things when these are done.
  // `drop`: says when what is left is no longer wanted. Of several who work at the same time the last one goes first.
  work(things, more, drop) {
    let i = 0, made = [], room = 1, news = 0, out = null, sent = 0, done = false; const me = {}; this.at = performance.now(); if (!this.turns.length) this.since = this.at; this.turns.push(me); this.left = this.all = things.length; const { gate, renderer: R, warm } = this;
    return () => {
      if (done) return true; if (this.turns.at(-1) !== me) return false; const t = performance.now(); warm.hold = gate.then = t + 300; for (const p of gate.fly) if (p.done ||= p.isReady()) gate.fly.delete(p); if (gate.fly.size || out && !out()) return false;
      if (out) { if (news) room = t - sent < QUICK * Math.sqrt(news) ? Math.min(32, room * 2) : 1; this.at = t; }
      if (i < things.length && drop?.()) { for (const e of things.slice(i)) this.seen.delete(e.key); things = []; i = 0; }
      if (i >= things.length && !made.length) { things = more?.() || []; i = 0; if (!things.length) { this.turns.pop(); this.left = 0; return done = true; } }
      // First what was made last time is drawn once, into a single dot: the first use costs time as well. Then comes what is new, behind which nothing has to wait.
      const dot = made; made = []; if (dot.length) this.draw(dot);
      const all = R.info.programs, n = all.length; for (let k = 0; i < things.length && all.length - n < room && k < room * 2 && performance.now() - t < 12; k++) { const e = things[i++]; this.make(e); if (e.length < 2) made.push(e[0]); }
      news = all.length - n; this.left = things.length - i + made.length; this.all = things.length; out = fence(R); sent = performance.now(); return false;
    };
  }
  // `t`: the picture it is drawn into; `q`: what it wears there
  make([o, t, q]) { const { renderer: R, scene, camera } = this, old = R.getRenderTarget(), m = o.material; try { if (q) o.material = q; if (t) { R.setRenderTarget(t); R.compile(o, camera); } else R.compile({ traverse: f => f(o), traverseVisible() {} }, camera, scene); } finally { o.material = m; R.setRenderTarget(old); } }
  draw(list) {
    const { renderer: R, scene, warm, gate } = this, S = R.shadowMap, cut = R.getScissorTest(), box = R.getScissor(new THREE.Vector4()), back = scene.background, shade = list.some(o => o.castShadow), on = gate.on; warm.lamps = []; scene.traverseVisible(o => { if (o.isLight) warm.lamps.push(o); });
    gate.on = false; for (const o of list) for (const m of [o.material].flat()) for (const p of R.properties.get(m).programs?.values() || []) p.there |= 1;
    R.setScissor(0, 0, 1, 1); R.setScissorTest(true); scene.background = null; try { warm.alone(list, false, c => { if (shade) S.needsUpdate = gate.shade = true; R.render(scene, c); }); } finally { gate.on = on; scene.background = back; R.setScissor(box); R.setScissorTest(cut); }
  }
}
