// Calm music for anything in the game that can play some. One player for all of it: nothing is loaded before somebody turns music on, then only the chosen set, and it is let go of when it stops.
// public/music/sets.json: { sets: [{ id, name, file (beside it), pieces: [{ song, at, d, busy, deep, with, w }] }] }. What a piece says: river.js, which weaves them.
import { River } from './river.js';
const num = (v, a, b, or) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : or, FROM = 'music/';
const clean = q => typeof q?.id === 'string' && /^[\w-]+$/.test(q.id) && typeof q.file === 'string' && /^[\w-]+\.\w+$/.test(q.file) && Array.isArray(q.pieces) && q.pieces.length ? { id: q.id, name: typeof q.name === 'string' && q.name ? q.name.slice(0, 24) : q.id, file: q.file, pieces: q.pieces.slice(0, 120).map(p => ({ song: num(p.song, 0, 99, 0), at: num(p.at, 0, 3600, 0), d: num(p.d, 2, 90, 8), busy: num(p.busy, 0, 1, .5), deep: num(p.deep, 0, 1, 0), w: num(p.w, 0, 10, 1), with: Array.isArray(p.with) ? p.with.filter(Number.isInteger) : [] })) } : null;
export class Music {
  constructor() { this.sets = []; this.ctx = this.vol = this.now = this.id = null; this.leaving = new Set(); this.loud = 0; }
  // The names of what there is; a small file, asked for once.
  list() { return this.asked ||= fetch(FROM + 'sets.json').then(r => r.ok ? r.json() : Promise.reject()).then(j => this.sets = j.sets.map(clean).filter(Boolean)).catch(() => { this.asked = null; return this.sets; }); }
  // Browsers allow sound only from a key or a tap: call this in it.
  wake() { try { this.ctx ||= new (window.AudioContext || window.webkitAudioContext)(); this.ctx.resume(); } catch { this.ctx = null; } }
  // One way out for all of it: a door that may be shut, how loud, and a limit.
  out() { const C = this.ctx, f = this.soft = C.createBiquadFilter(), v = this.vol = C.createGain(), l = C.createDynamicsCompressor(), a = this.meter = C.createAnalyser(); f.type = 'lowpass'; f.frequency.value = 14000; v.gain.value = 0; l.threshold.value = -9; l.ratio.value = 20; l.attack.value = .004; l.release.value = .3; l.knee.value = 4; a.fftSize = 1024; this.wave = new Float32Array(1024); f.connect(a); f.connect(v).connect(l).connect(C.destination); }
  // Play a set, over what still sounds; without an id the first one. The old one goes only when the new one is ready.
  async start(id, secs = 3.5) {
    const C = this.ctx, turn = this.turn = {}; this.id = id; if (!C) return false; await this.list(); if (this.turn !== turn) return false; const q = id ? this.sets.find(q => q.id === id) : this.sets[0]; if (!q) { this.stop(secs); return false; } this.id = q.id; if (this.now?.id === q.id) return true;
    let tune; try { const r = await fetch(FROM + q.file); if (!r.ok) throw 0; tune = await C.decodeAudioData(await r.arrayBuffer()); } catch { if (this.turn === turn) this.stop(secs); return false; } if (this.turn !== turn) return false;
    this.sink(secs); if (!this.vol) this.out(); const g = C.createGain(), t = C.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + secs); g.connect(this.soft); const river = new River(C, tune, q.pieces, g); this.now = { id: q.id, g, river }; river.flow(3); return true;
  }
  stop(secs = 3.5) { this.turn = this.id = null; this.sink(secs); }
  sink(secs) { const r = this.now, C = this.ctx; this.now = null; if (!r) return; const t = C.currentTime, p = r.g.gain; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(0, t + secs); r.river.stop(t + secs + .05); r.until = t + secs + .1; this.leaving.add(r); }
  // Every frame while it is wanted. volume: 0 to 1; dull: heard through something shut. Without frames, as in a pause, it falls silent and later goes on from there.
  tick(volume = 1, dull = false) {
    const C = this.ctx; if (!C) return; this.seen = performance.now(); const quiet = !this.now && !this.leaving.size; if (quiet !== (C.state === 'suspended')) { if (quiet) C.suspend(); else C.resume(); } this.tidy(); this.now?.river.flow(C.currentTime - this.now.river.t0 + 3);
    if (this.vol) { this.vol.gain.setTargetAtTime(volume, C.currentTime, .12); this.soft.frequency.setTargetAtTime(dull ? 420 : 14000, C.currentTime, .2); }
    this.watch ||= setInterval(() => { this.tidy(); if (!this.now && !this.leaving.size) { if (C.state === 'running') C.suspend(); clearInterval(this.watch); this.watch = null; } else if (this.now && performance.now() - this.seen > 350 && C.state === 'running') C.suspend(); }, 200);
  }
  tidy() { for (const r of this.leaving) if (this.ctx.currentTime > r.until) { r.g.disconnect(); this.leaving.delete(r); } }
  // How strong it is at this moment, 0 to 1, whatever the volume; null when nothing plays.
  get level() { if (!this.now || !this.meter) return null; this.meter.getFloatTimeDomainData(this.wave); let q = 0; for (const x of this.wave) q += x * x; return Math.min(1, Math.sqrt(q / 1024) * 7); }
}
export const music = new Music();
