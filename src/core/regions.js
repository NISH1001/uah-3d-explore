import { RULES } from './regionrules.js';

// The one place that decides which parts of the world are in memory. A region says what it is; when it is made and when it goes is decided here alone, with the numbers of src/core/regionrules.js.
//   regions.add({ name, gap: p => metres from it (0: in it), load: async job => {}, unload: () => {}, size: () => MB })
// and if it needs them:
//   inside: true                    the inside of a building: shorter distances
//   within: 'name'                  a part of another region: is only there when that one is, and goes with it
//   at: { load: [..], unload: [..] }  distances of its own
//   in: p => true                   is p in it? Else: where the distance is 0
//   middle: p => metres             how far it really is, where many have the distance 0 because one sees them from afar: the nearest of them comes first
//   next: ['name']                  is needed as soon as one is in this region
//   wants: (p, seen) => {...}       its own answer instead of the distances: { need: 0 may go, 1 may stay, 2 has to be there, seen: can one see it from there, far: metres }
//   busy: () => true                somebody is in it, or it is being seen: never taken away
//   ready: () => true               is it fit to be seen by whoever arrives (light fetched ...)
//   far: on => {}                   shows its simple far version, or hides it: that one is always there
// `load` works in pieces: `await job.rest()` between any two of them; `await job.draw(f)` has f done inside a picture, one a picture; `await job.until(f)` and `await job.wait(promise)` wait, for something to be true or to be fetched, without holding up others.
// If it is let go meanwhile, the next of these throws GONE and `unload` tidies up what is there: it has to cope with half a region.
export const GONE = new Error('let go');
class Job {
  constructor(R) { this.R = R; this.gone = false; this.idle = false; this.t = R.now(); this.fresh = true; this.worked = 0; this.longest = 0; }
  check() { if (this.gone) throw GONE; }
  stop() { const d = this.R.now() - this.t; this.worked += d; if (d > this.longest) this.longest = d; }
  go() { this.fresh = false; this.t = this.R.now(); this.check(); }
  async rest() { this.check(); if ((!this.fresh || this.R.fast) && this.R.now() - this.t < this.R.slice) return; this.stop(); await this.R.pause(); this.go(); }      // fresh: it began within a picture, and what that one still has to do is no work of ours; whoever waits to arrive does not mind
  async draw(f) { this.check(); if (this.R.fast && this.R.now() - this.t < this.R.slice) { f(); return; } /* whoever waits to arrive would only wait longer */ this.stop(); await new Promise((yes, no) => this.R.draws.push(() => { if (!this.gone) try { f(); } catch (e) { no(e); } yes(); })); this.go(); }
  // f for each of the list: one a picture, or while somebody waits to arrive as many as fit
  async each(list, f) { const l = [...list]; while (l.length) await this.draw(() => { const t = this.R.now(); do f(l.shift()); while (l.length && this.R.fast && this.R.now() - t < this.R.rules.slice * 2); }); }
  async wait(p) { this.check(); this.stop(); this.idle = true; let v; try { v = await p; } finally { this.idle = false; } this.go(); return v; }
  async until(f) { this.check(); this.stop(); this.idle = true; try { while (!f() && !this.gone) await this.R.pause(); } finally { this.idle = false; } this.go(); }
}
const frame = () => new Promise(r => { const c = new MessageChannel(); requestAnimationFrame(() => { c.port1.onmessage = r; c.port2.postMessage(0); }); });
export class Regions {
  // eyes: () => places from which things are seen or soon will be; keep: () => other places near which everything stays. hurry: () => does somebody wait to arrive? Then more is done in each picture. kind: 0 computer, 1 phone, 2 strong computer
  constructor({ eyes, keep = () => [], hurry = () => false, kind = 0, rules = RULES, now = () => performance.now(), pause = frame, warn = console.warn }) { Object.assign(this, { eyes, keep, hurry, fast: false, kind, rules, now, pause, warn, list: [], names: new Map(), draws: [], t: 0, clock: 0, still: 0, log: [], loads: 0, unloads: 0 }); }
  get slice() { return this.rules[this.fast ? 'hurried' : 'slice']; }
  of(v) { return v[Math.min(this.kind, v.length - 1)]; }
  add(def) { const r = { ...def, def, state: 0, idle: 0, last: -1e9, wait: 0, need: 0, seen: false, hold: false, away: Infinity, job: null }; if (r.within && !this.names.has(r.within)) throw new Error(`${r.name}: ${r.within} comes first`); this.list.push(r); this.names.set(r.name, r); r.far?.(true); return r; }
  get(name) { return this.names.get(name); }
  dist(r, k) { const v = r.at?.[k] || (r.inside ? this.rules.inside : this.rules.outside)[k]; return v[Math.min(this.kind === 1 ? 1 : 0, v.length - 1)]; }
  // What somebody at p needs of it.
  look(r, p) { if (r.wants) return r.within && this.get(r.within).state !== 2 ? { need: 0, seen: false, far: Infinity } : r.wants(p); const d = r.gap(p); return { need: d < this.dist(r, 'load') ? 2 : d < this.dist(r, 'unload') ? 1 : 0, seen: r.in ? r.in(p) : d === 0, far: d }; }
  // `still`: seconds since anything was built
  // ---- every picture. `paused`: nothing is drawn then, so nothing is made, but what is due still goes.
  step(dt, paused = false) { this.paused = paused; this.fast = !!this.hurry(); this.still = this.list.some(r => r.job && !r.job.idle) ? 0 : this.still + dt; const f = !paused && this.draws.shift(); if (f) f(); this.clock += dt; if ((this.t += dt) < (this.fast ? 0 : this.rules.every)) return; const gone = this.t; this.t = 0; this.think(gone, paused); }
  think(dt, paused = false) {
    const E = this.eyes(), K = this.keep(), next = new Set();
    for (const r of this.list) {
      let need = 0, seen = false, away = Infinity, close = Infinity; for (const p of E) { if (r.middle) close = Math.min(close, r.middle(p)); const w = this.look(r, p); need = Math.max(need, w.need); seen ||= w.seen; away = Math.min(away, w.far); }
      const hold = r.state > 0 && (!!r.busy?.() || !r.wants && K.some(p => r.gap(p) < this.dist(r, 'unload'))); Object.assign(r, { need, seen, hold, away, close: r.middle ? close : away }); if (r.wait > 0) r.wait -= dt; if (r.next && r.state === 2 && away === 0) for (const n of r.next) next.add(n);
    }
    for (const n of next) { const r = this.get(n); if (r) r.need = 2; }
    for (const r of this.list) { if (r.need === 2 || r.hold) r.last = this.clock; r.idle = r.need || r.hold ? 0 : r.idle + dt; }
    const out = this.over() || this.list.find(r => r.state && !r.job?.gone && r.idle > this.rules.away); if (out) this.unload(out);
    if (paused || this.list.some(r => r.job && !r.job.idle)) return; const l = this.list.filter(r => r.need === 2 && !r.state && !(r.wait > 0) && (!r.within || this.get(r.within).state === 2)).sort((a, b) => b.seen - a.seen || a.away - b.away || a.close - b.close); if (l[0]) this.load(l[0]);
  }
  // ---- the budget
  get used() { return this.list.reduce((s, r) => s + (r.state === 2 ? r.size() : 0), 0); }
  get room() { return Math.max(this.of(this.rules.least), this.of(this.rules.budget) - this.of(this.rules.fixed)); }
  // The one that has not been used for longest, if there is too much. What is needed, seen, or has somebody in it is never touched, even if it is too much then.
  over() { if (this.used <= this.room) return null; return this.list.filter(r => r.state === 2 && r.need < 2 && !r.hold && this.clock - r.last > this.rules.spare && !this.list.some(q => q.within === r.name && q.state && (q.need === 2 || q.hold))).sort((a, b) => a.last - b.last)[0] || null; }
  // ---- coming and going
  async load(r) {
    const job = r.job = new Job(this), t = this.now(); r.state = 1; r.idle = 0; this.loads++;
    try { await r.load(job); job.stop(); job.check(); r.state = 2; r.far?.(false); this.log.push({ name: r.name, ms: Math.round(this.now() - t), worked: Math.round(job.worked), longest: Math.round(job.longest) }); if (this.log.length > 60) this.log.shift(); } catch (e) { r.state = 0; try { r.unload(); } catch (q) { this.warn('A region was not tidied up', r.name, q); } if (e !== GONE) { r.wait = this.rules.again; this.warn('A region did not load', r.name, e); } } finally { r.job = null; this.t = this.rules.every; /* who is next is asked in the next picture, or at once */ if (this.hurry() && !this.paused) this.think(0); }
  }
  unload(r) {
    for (const q of this.list) if (q.within === r.name && q.state) this.unload(q);
    if (r.job) { r.job.gone = true; return; }      // tidied up when its work notices
    if (r.state !== 2) return; r.state = 0; r.idle = 0; this.unloads++; r.far?.(true); try { r.unload(); } catch (e) { this.warn('A region was not tidied up', r.name, e); }      // the picture goes on all the same
  }
  // ---- whoever wants to go somewhere asks first: is everything there that one sees on arriving at p?
  // also: p => true, somebody else who has something to get ready (src/render/asleep.js)
  ready(p) { const more = this.also?.(p) ?? true; return more && this.list.every(r => { if (r.within && this.get(r.within).state !== 2) return true; const w = this.look(r, p); return !w.seen || r.state === 2 && r.ready?.() !== false; }); }
  // Before the game runs: the pieces of the map around p, at once (whoever goes on where he was last time).
  async bring(p) { this.fast = true; for (const r of this.list) if (r.area && !r.state && r.in(p)) { let on = true; this.load(r).finally(() => { on = false; }); while (on) { this.draws.shift()?.(); await this.pause(); } } }
  // What somebody who arrives at p waits for: its title, or nothing.
  title(p) { return this.list.find(r => r.area && r.title && r.state !== 2 && r.in(p))?.title; }
  // for tests and for tools/check.js
  table() { return this.list.map(r => ({ region: r.name, state: ['not there', 'loading', 'there'][r.state], need: r.need, seen: r.seen, held: r.hold, 'unused s': Math.round(r.idle), MB: r.state === 2 ? Math.round(r.size()) : 0 })); }
}
// Takes a group out of the world and off the graphics chip: shapes, pictures. The programs stay: they are small, and making them is what takes long on a first visit. `gone(texture)` hears of every picture.
const none = new Float32Array(0);
export function drop(group, gone) {
  group.removeFromParent();
  group.traverse(o => { const g = o.geometry; if (!g) return; for (const a of [...Object.values(g.attributes), g.index]) if (a) (a.data || a).array = none; /* emptied first: else the lists would be read back from the chip (spare.js) */ g.dispose(); if (o.isInstancedMesh) o.dispose(); for (const m of [o.material].flat()) for (const v of [...Object.values(m || {}), ...Object.values(m?.uniforms || {}).map(u => u?.value)].flat()) if (v?.isTexture) { gone?.(v); v.dispose(); } });
}
