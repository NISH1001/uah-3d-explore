// Large sheets of signs and shelves are painted once, and their canvas is emptied as soon as the chip has them (src/render/letgo.js): so they could not be sent a second time, and would stay there for good.
// For src/render/asleep.js: such a picture is read back from the chip and kept here pressed small, to the last bit (the means are those of src/render/farground.js). On the chip stays a tiny version of it, so there is never
// nothing; and when somebody gets near the whole one is handed over in strips and then takes its place.
// Those that the chip keeps in blocks of its own (src/render/squeeze.js) go and come the same way, by the hands of whoever made the blocks (`blocks`).
import * as THREE from 'three';
import { Chip, KINDS, WAIT, SENT, kindOf } from './farground.js';

const LEAST = 200000;      // dots; smaller ones stay
const sizeOf = t => t.userData.dots || (t.image?.width > 1 ? [t.image.width, t.image.height] : null);
export const readable = t => !t.isRenderTargetTexture && !t.isDataTexture && !t.isData3DTexture && !t.isCompressedTexture && !t.isVideoTexture && !t.isCubeTexture && t.type === THREE.UnsignedByteType && !!KINDS[kindOf(t)] && t.generateMipmaps && t.minFilter === THREE.LinearMipmapLinearFilter && t.magFilter === THREE.LinearFilter && !!sizeOf(t) && sizeOf(t)[0] * sizeOf(t)[1] >= LEAST;

export class Readback {
  constructor(renderer, { chip = new Chip(renderer), blocks = null, now = () => performance.now() } = {}) { Object.assign(this, { chip, blocks, now, jobs: [], known: new WeakMap(), stat: { away: 0, back: 0, here: 0 } }); }
  by(c) { return this.blocks?.has(c.t) ? this.blocks : this.chip; }
  // What lies on the chip only once may be used by several pictures: then all of them go and come together, or they stay.
  facts(q) { const was = this.known.get(q.key); if (was) return q.pic = was; const [w, h] = sizeOf(q.key), levels = Math.floor(Math.log2(Math.max(w, h))) + 1; const c = { t: q.key, w, h, levels, kind: KINDS[kindOf(q.key)], k: 0, x: null, kept: null, version: -1 }; this.known.set(q.key, c); return q.pic = c; }
  // Is only the tiny version on the chip? This is known of the picture itself: what it hangs on may leave the world and come back.
  tiny(t) { const c = this.known.get(t); return !!c && c.k > 0 && this.chip.at(c) === c.x; }
  mb(c) { return c.w * c.h * (this.by(c) === this.chip ? c.kind[1] : 1) * 4 / 3e6; }
  // done: called with true if it worked
  away(q, still, done) { this.start(q, this.away_(this.facts(q), still), done); }
  back(q, done) { this.start(q, this.back_(this.facts(q)), done); }
  start(q, work, done) { q.busy = true; this.jobs.push({ q, work, done }); }
  *away_(c, still) {
    const x = this.chip.at(c), by = this.by(c); if (!x) return false; if (c.version !== c.t.version || c.by !== by) { c.version = c.t.version; c.by = by; this.stat.here -= (c.kept?.length || 0) / 1e6; c.kept = null; }
    if (!c.kept) { const v = c.t.version, b = yield* by.read(c); if (!b || c.t.version !== v) return false; c.kept = b; this.stat.here += b.length / 1e6; yield; }
    if (!still() || this.chip.at(c) !== x || this.by(c) !== by) return false; c.x = x; c.k = 0; by.cut(c, Math.max(1, c.levels - 5)); this.stat.away++; return true;
  }
  *back_(c) { if (this.chip.at(c) !== c.x) return true; /* gone, or painted anew: no longer ours */ yield* this.by(c).full(c); if (!c.k) this.stat.back++; return !c.k || this.chip.at(c) !== c.x; }
  get coming() { return this.jobs.some(j => j.q.up); }
  // ---- every picture; `room`: strips for the chip
  step(end, room = 2) {
    for (const j of this.jobs.slice(0, 4)) { let r; do { try { r = j.work.next(); } catch (e) { r = { done: true, value: false }; j.q.never = !j.q.asleep; console.warn('A picture could not be put away or fetched', e); } if (!r.done && r.value === SENT) room--; } while (!r.done && r.value !== WAIT && room > 0 && this.now() < end); if (r.done) { j.q.busy = false; this.jobs.splice(this.jobs.indexOf(j), 1); j.done(r.value); } if (room <= 0 || this.now() >= end) break; }
  }
}
