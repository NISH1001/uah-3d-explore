// Whatever is hidden and far away for a while leaves the graphics chip, wherever in the world it is. Nobody has to tell this file about a building: it looks at everything there is, and
// what a place is called or where it stands is nowhere in here. So a new building only has to do what every building does anyway: hide its inside while nobody is near (`group.visible = false`), and may say from how far that is seen (`group.userData.see = 42`).
//   Shapes are kept here, pressed small, and pictures in ordinary memory or as the function that paints them (`later` in src/render/letgo.js).
//   Both come back when one gets near, some in each picture, before their building shows them. Should one be late, it is unpacked in the picture that needs it: that takes a moment, but nothing is ever missing.
//   Large pictures whose canvas is empty by now are read back from the chip first (src/render/readback.js).
//   What a material does not show, because it is only handed to it while the thing is drawn, is named by the function that does so: `onBeforeRender.holds`, which gives a list of pictures.
// It never touches what is not hidden, what moves in sets, and what cannot be had again in any of these ways.
// Only the drawing sleeps. What is solid, where people walk and what they do is kept elsewhere and goes on.
import * as THREE from 'three';
import { pack, unpack as beside, sort, packList } from './pack.js';
import { inflateSync } from 'three/addons/libs/fflate.module.js';
import { RULES } from '../core/regionrules.js';
import { packed, afresh } from './spare.js';
import { Readback, readable } from './readback.js';

const at = new THREE.Vector3(), SMALL = 4096;
// `userData.see` on a thing or a group round it: it is only ever shown from that many metres. So it may sleep much nearer than what says nothing.
const seen = o => { for (; o; o = o.parent) if (o.userData.see) return o.userData.see; return Infinity; };
export const pictures = m => { const l = []; for (const k in m) { const v = m[k]; if (v?.isTexture) l.push(v); } if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k]?.value; if (v?.isTexture) l.push(v); else if (Array.isArray(v)) for (const t of v) if (t?.isTexture) l.push(t); } return l; };
// Can it be sent again? Not what was emptied after it was sent, and not what lives on the chip alone. Signs painted on demand would paint themselves if asked for their image, so they are not asked.
export const again = t => !t.isRenderTargetTexture && !t.isVideoTexture && !t.isCompressedTexture && (!!t.userData.later || t.source.dataReady !== false && (t.image?.width || 0) > 1 && (!t.isDataTexture || !!t.image.data));
const room = t => { const [w, h] = t.userData.later || [t.image?.width || 0, t.image?.height || 0]; return w * h * (t.isData3DTexture ? t.image.depth : 1) * (t.format === THREE.RedFormat ? 1 : 4) * (t.generateMipmaps ? 4 / 3 : 1); };
const lists = g => [...new Set([...Object.values(g.attributes), g.index].map(a => a?.isInterleavedBufferAttribute ? a.data : a))].filter(Boolean);      // small numbers (src/render/slim.js) lie in lists of their own kind

// Lists of numbers press far better when the first bytes of all numbers stand together, then the second ones, and so on.
export { sort };
export const unsort = (c, Kind, l) => { const a = new Kind(l), n = a.BYTES_PER_ELEMENT, b = new Uint8Array(a.buffer); for (let k = 0; k < n; k++) for (let i = 0, j = k, o = k * l; i < l; i++, j += n) b[j] = c[o + i]; return a; };
const pause = () => new Promise(r => setTimeout(r)), press = b => pack([b]), pressed = new WeakMap();      // pressed: what a packed list is made of, for whoever unpacks it beside the game

export class Asleep {
  // eyes: () => places from which things are seen or soon will be; hurry: () => does somebody wait to arrive?; kind: 0 computer, 1 phone
  constructor({ scene, renderer, eyes, hurry = () => false, kind = 0, rules = RULES, pack = press, unpack = pack === press ? beside : null, now = () => performance.now(), others = () => false, readback = null }) {      // others: t => does somebody else look after this picture?
    Object.assign(this, { scene, renderer, eyes, hurry, rules, pack, unpack, now, others, readback, k: kind === 1 ? 1 : 0, clock: 0, things: new Map(), mats: new WeakMap(), work: [], sweep: null, busy: 0, stat: { slept: 0, woke: 0, late: 0, chip: 0, here: 0 } });
    this.can = pack !== press || typeof CompressionStream !== 'undefined';
  }
  thing(key, kind) { let q = this.things.get(key); if (!q) this.things.set(key, q = { key, kind, asleep: false, last: this.clock, need: true, round: 0 }); else return q; if (kind === 'picture' && this.readback?.tiny(key)) { q.asleep = q.small = true; q.mb = this.readback.mb(this.readback.facts(q)); this.stat.chip += q.mb; } return q; }
  // Once through everything there is, a little in each picture: who is needed?
  *look() {
    const round = this.round = (this.round || 0) + 1, of = m => { let l = this.mats.get(m); if (!l || round - l.round > 8 + l.k) { l = pictures(m); l.round = round; l.k = this.dice = ((this.dice || 0) + 1) % 8; this.mats.set(m, l); } return l; } /* which pictures a material has changes rarely */, E = this.eyes(), wake = this.rules.asleep.wake[this.k], sleep = this.rules.asleep.sleep[this.k], [more, less] = this.rules.asleep.seen || [50, 110], stack = [], ups = []; for (const c of this.scene.children) { stack.push(c); ups.push(this.scene.visible); } let n = 0, far = 0, X = 0, Z = 0, R = 0, near = wake, off = sleep;
    const fixed = new Set([this.scene.background, this.scene.environment]), use = (key, kind, need, d) => { const q = this.thing(key, kind); if (q.round !== round) { q.round = round; q.need = false; q.spots = []; } if (!q.need && (need || d < (q.asleep ? near : off))) q.need = true; if (need) q.spots = null; else if (q.spots) q.spots.push(X, Z, R, near); return q; };
    while (stack.length) {
      const o = stack.pop(), up = ups.pop() && o.visible, L = o.children; for (let i = 0; i < L.length; i++) { stack.push(L[i]); ups.push(up); } if (!(++n % 24)) yield; if (!o.material) continue; const g = o.geometry, need = up && o.layers.mask !== 0; let d = 0; far = 0;
      if (!need) { let s = null; if (o.isInstancedMesh) s = o.boundingSphere; else if (g) { if (!g.boundingSphere) g.computeBoundingSphere(); s = g.boundingSphere; } if (s && s.radius >= 0) { at.copy(s.center).applyMatrix4(o.matrixWorld); const r = s.radius * o.matrixWorld.getMaxScaleOnAxis(); X = at.x; Z = at.z; R = r; d = Infinity; for (const p of E) d = Math.min(d, Math.sqrt((p.x - X) * (p.x - X) + (p.z - Z) * (p.z - Z)) - r); if (up) far = Math.min(1520, r * 300); /* left out only because it is too small to be seen from here (src/render/afar.js): from that far on it may be */ if (far) { near = far * 1.1 + 40; off = far * 1.25 + 80; } else { const e = seen(o); near = Math.min(wake, e + more); off = Math.min(sleep, e + less); } } }
      if (g && o.isMesh) use(g, 'shape', need || o.isSkinnedMesh || o.isInstancedMesh, d);
      const held = o.onBeforeRender.holds?.(); if (held) for (const t of held) use(t, 'picture', need, d);
      for (const m of [o.material].flat()) if (m) for (const t of of(m)) if (!fixed.has(t)) use(t, 'picture', need, d);
    }
    const by = new Map(); n = 0; const rest = () => !(++n % 60);      // the same in small pieces: there are thousands of them
    for (const q of [...this.things.values()]) { if (rest()) yield; if (q.round !== round) this.things.delete(q.key); /* no longer in the world */ else if (q.kind === 'shape') for (const a of q.lists ||= lists(q.key)) { const l = by.get(a); if (l) l.push(q); else by.set(a, [q]); } }
    for (const l of by.values()) { if (rest()) yield; if (l.length > 1 && l.some(q => q.need)) for (const q of l) q.stay = round; }      // shapes that share a list go together or not at all
    for (const q of [...this.things.values()]) { if (rest()) yield; const need = q.need || q.stay === round; if (need) { q.last = this.clock; if (q.asleep) this.work.push(q); } else if (!q.asleep && !q.never && !q.busy && this.clock - q.last > this.rules.away) this.work.push(q); q.up = need; }
  }
  // ---- every picture
  step(dt) {
    this.clock += dt; const fast = this.hurry(), end = this.now() + (fast ? 5 : 1.5); if (!this.work.length && !fast && (this.sweep || this.due())) { this.sweep ||= this.look(); while (this.now() < end) if (this.sweep.next().done) { this.sweep = null; this.rested = this.clock; this.from = this.eyes().map(p => [p.x, p.z]); break; } }
    this.readback?.step(end, fast ? 10 : 2);
    while (this.work.length && this.now() < end) { const q = this.work.shift(); if (!this.things.has(q.key)) continue; if (q.up) this.wake(q, !fast); else if (q.kind === 'picture') this.away(q); else { if (this.busy < 4) this.put(q); else { this.work.push(q); break; } } }
  }
  // Nothing changes quickly for whoever stands still: then it looks round once a second, and at once when one has gone a few steps. It used to begin again in every picture, a tenth of all script time.
  due() { return this.from === undefined || this.clock - this.rested > 1 || this.eyes().some((p, i) => { const f = this.from[i]; return !f || Math.abs(p.x - f[0]) + Math.abs(p.z - f[1]) > 6; }); }
  sent(t) { return !!this.renderer.properties.get(t).__webglTexture; }
  away(q) { const t = q.key; if (!this.sent(t)) { return; } if (this.others(t)) return; if (!again(t)) { this.keep(q); return; } t.dispose(); q.asleep = true; q.mb = room(t) / 1e6; this.stat.slept++; this.stat.chip += q.mb; }
  // A picture that only the chip has any more.
  keep(q) {
    const t = q.key, B = this.readback; if (q.busy) return; if (!B?.chip.can || !readable(t)) { q.never = true; return; } const x = B.chip.at(q.pic || { t }); for (const o of this.things.values()) if (o !== q && o.kind === 'picture' && B.chip.at({ t: o.key }) === x) { q.never = true; return; }      // one place on the chip for several pictures: it stays
    B.away(q, () => !q.up && this.things.has(t), ok => { if (!ok) return; q.asleep = q.small = true; q.mb = B.mb(q.pic); this.stat.slept++; this.stat.chip += q.mb; if (q.up) this.work.push(q); });
  }
  // A shape: pressed beside the game, then given up here and on the chip.
  async put(q) {
    const g = q.key; if (q.busy || q.asleep) return; if (!this.can) { q.never = true; return; } if (lists(g).some(a => !packed.has(a) && (a.array.length < a.count * (a.itemSize || a.stride) || !a.array.length)))      /* a packed list is whole, and asking for its length would unpack it: lists that two shapes share did that, some tens of milliseconds in one picture */ { this.things.delete(g); return; } /* its region has gone since */ q.busy = true; this.busy++;
    try {
      const big = (g.attributes.position?.count || 0) > 20000; if (!g.boundingSphere) { g.computeBoundingSphere(); if (big) await pause(); } if (!g.boundingBox) { g.computeBoundingBox(); if (big) await pause(); }      // each in a picture of its own: for a large shape the two together were a visible halt on a slow machine
      const L = []; for (const a of lists(g)) { if (packed.has(a) || a.usage !== THREE.StaticDrawUsage) continue; const list = a.array; if (list.byteLength < SMALL) continue; const v = a.version, b = await (this.pack === press ? packList(list) : this.pack(sort(list))); L.push([a, list.constructor, list.length, v, b]); }
      if (q.up || L.some(([a, , , v]) => a.version !== v)) return;
      let mb = 0; for (const [a, Kind, n, , b] of L) { mb += n * Kind.BYTES_PER_ELEMENT / 1e6; this.stat.here += b.length / 1e6; packed.add(a); afresh(a); this.lay(a, Kind, n, b); }
      g.dispose(); q.asleep = true; q.mb = mb; this.stat.slept++; this.stat.chip += mb;
    } catch (e) { q.never = true; console.warn('A shape could not be put away', e); } finally { q.busy = false; this.busy--; }
  }
  // From now on whoever asks for the list gets it unpacked. It is held as long as somebody needs it, and until the chip has it again.
  lay(a, Kind, n, b) {
    pressed.set(a, [Kind, n, b]); let ref = null; const S = this.stat; Object.defineProperty(a, 'array', { configurable: true, enumerable: true, set(v) { packed.delete(a); Object.defineProperty(a, 'array', { value: v, writable: true, configurable: true, enumerable: true }); },
      get() { const old = ref?.deref(); if (old) return old; const v = unsort(inflateSync(b, { out: new Uint8Array(n * Kind.BYTES_PER_ELEMENT) }), Kind, n); if (packed.has(a)) S.late++; ref = new WeakRef(v); return v; } });
  }
  // soft: nobody waits for it. Then its lists are unpacked beside the game, one after the other: here that stopped the game for up to a tenth of a second on a slow machine. Whoever needs one before it is back gets it at once, as ever.
  wake(q, soft) {
    if (!q.asleep || q.busy) return; if (q.small) { this.readback.back(q, ok => { if (!ok) return; q.asleep = q.small = false; q.last = this.clock; this.stat.woke++; this.stat.chip -= q.mb; }); return; } q.asleep = false; this.stat.woke++; this.stat.chip -= q.mb; if (q.kind === 'picture') { if (!this.sent(q.key)) this.renderer.initTexture(q.key); return; }
    if (soft && this.unpack) { this.rise(q); return; }
    for (const a of lists(q.key)) if (packed.has(a)) { const late = this.stat.late, v = a.array; this.stat.late = late; a.array = v; }
  }
  async rise(q) {
    for (const a of lists(q.key)) { const f = pressed.get(a); if (!f || !packed.has(a)) continue; try { const c = await this.unpack(f[2]); if (q.asleep) return; if (packed.has(a) && pressed.get(a) === f) a.array = unsort(c, f[0], f[1]); } catch { return; } }      // it went to sleep again meanwhile, or the helper is gone: then it is unpacked when somebody needs it
  }
  // Is everything awake that one would see from p? Asked again and again before somebody arrives there. The first time, whatever sleeps near p is woken: only that is looked at, not the whole world.
  ready(p) {
    if (!this.goal || Math.hypot(p.x - this.goal.x, p.z - this.goal.z) > 1 || this.clock - this.asked > 1) {
      this.goal = { x: p.x, z: p.z }; this.work = this.work.filter(q => q.up); this.sweep = null; this.from = undefined;
      for (const q of this.things.values()) if (q.asleep && !q.up) { const L = q.spots; let near = !L; for (let i = 0; !near && i < L.length; i += 4) near = Math.hypot(p.x - L[i], p.z - L[i + 1]) - L[i + 2] < L[i + 3]; if (near) { q.up = true; q.last = this.clock; this.work.push(q); } }
    }
    this.asked = this.clock; return !this.work.some(q => q.asleep && q.up) && !this.readback?.coming;
  }
}
