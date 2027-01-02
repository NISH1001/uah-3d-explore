// Music that never plays the same way twice. Short calm pieces, all in one key, are woven while they sound: two to four at a time, always from different songs, swelling and sinking over each other,
// with a soft bed below and a long room around. How dense and how bright it is drifts over minutes, like a current. Works in any audio context, also one that renders to a file.
// pieces: [{ song, at, d (seconds in the buffer), busy 0..1, deep 0..1, with: [which others it goes well with, by place in this list], w: how readily it is chosen, 1 as usual }]
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export class River {
  constructor(ctx, buffer, pieces, out, rand = Math.random) {
    Object.assign(this, { ctx, buffer, pieces, rand }); this.t0 = ctx.currentTime; this.t = 0; this.next = .2; this.live = []; this.last = []; this.log = []; this.phase = [0, 1, 2, 3, 4].map(() => rand() * TAU); this.nodes = [];
    const g = v => { const n = ctx.createGain(); n.gain.value = v; return n; }, f = hz => { const n = ctx.createBiquadFilter(); n.type = 'lowpass'; n.frequency.value = hz; n.Q.value = .3; return n; };
    this.end = g(1); this.dry = g(.8); this.send = g(.55); this.tone = f(2200); this.tone.connect(this.end); this.dry.connect(this.tone); { const even = ctx.createDynamicsCompressor(); even.threshold.value = -30; even.knee.value = 14; even.ratio.value = 3.2; even.attack.value = .12; even.release.value = .9; this.end.connect(even).connect(out); }      // no swell stands out
    // the room: a long soft tail made of noise that grows darker, and two slow echoes that feed each other
    const n = Math.floor(ctx.sampleRate * 6), ir = ctx.createBuffer(2, n, ctx.sampleRate), room = ctx.createConvolver(); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let q = 0; for (let i = 0; i < n; i++) { const s = i / ctx.sampleRate; q += ((rand() * 2 - 1) - q) * (.5 * Math.exp(-s * .7) + .04); d[i] = q * Math.min(1, s / .06) * Math.exp(-s * 1.05); } } room.buffer = ir; this.send.connect(room); const wet = g(.75); room.connect(wet).connect(this.tone);
    const a = ctx.createDelay(8), b = ctx.createDelay(8), fa = g(.34), fb = g(.34), la = f(1500), lb = f(1300), pa = ctx.createStereoPanner(), pb = ctx.createStereoPanner(); a.delayTime.value = 2.7; b.delayTime.value = 4.1; pa.pan.value = -.6; pb.pan.value = .6; this.send.connect(a); a.connect(la).connect(fa).connect(b); b.connect(lb).connect(fb).connect(a); la.connect(pa).connect(this.tone); lb.connect(pb).connect(room);
    // the bed: a few still tones that come and go one by one and never all leave
    this.bed = [[110, .055, .021], [164.81, .036, .017], [220, .024, .029], [261.63, .012, .013], [329.63, .009, .023]].map(([hz, v, w], i) => { const m = g(0), p = ctx.createStereoPanner(); for (const d of [-.09, .08]) { const s = ctx.createOscillator(); s.frequency.value = hz + d; s.connect(m); s.start(); this.nodes.push(s); } p.pan.value = [0, -.3, .3, -.6, .6][i]; m.connect(p); p.connect(this.dry); p.connect(this.send); return { m, v, w, p: rand() * TAU }; });
  }
  // How it runs at a time: slow waves of different lengths that never meet the same way again.
  current(t) { const P = this.phase, s = (T, i) => Math.sin(t * TAU / T + P[i]); return { many: clamp(3 + .8 * s(143, 0) + .5 * s(61, 1), 2, 4.1), bright: 1500 * 2 ** (.75 * s(191, 2) + .4 * s(77, 3)), wet: .5 + .2 * s(113, 4), drift: s(89, 1) }; }
  // Sets down everything up to `until` seconds from its start, in steps of half a second.
  flow(until) { while (this.t < until) { this.step(this.t); this.t += .5; } }
  step(t) {
    const c = this.current(t), at = this.t0 + t, P = this.pieces; this.live = this.live.filter(v => v.to > t);
    if (t % 2 === 0) { this.tone.frequency.setTargetAtTime(c.bright, at, 3); this.send.gain.setTargetAtTime(c.wet, at, 3); for (const b of this.bed) b.m.gain.setTargetAtTime(b.v * (.35 + .65 * (.5 + .5 * Math.sin(t * b.w * TAU + b.p))), at, 4); }
    const full = this.live.filter(v => t < v.to - v.fall * .55).length; if (t < this.next || full >= Math.round(c.many)) return;
    let sum = 0; const songs = this.live.map(v => v.p.song), busy = this.live.reduce((s, v) => s + v.p.busy, 0), deep = this.live.some(v => v.p.deep > .3), few = full < 2, late = this.last.slice(few ? -5 : -10);
    const pick = P.map((p, i) => { if (songs.includes(p.song) || late.includes(i) || busy + p.busy > (few ? 1.35 : 1.15) || deep && p.deep > .3) return 0; const odd = this.live.filter(v => !p.with.includes(v.i)).length; if (odd && !few) return 0; const since = late.map(k => P[k].song).lastIndexOf(p.song), w = (since < 0 ? 4 : 1 + .3 * (late.length - 1 - since)) * (1.25 - .6 * p.busy) * (p.w ?? 1) * .04 ** odd; sum += w; return w; });
    if (!sum) { this.next = t + .5; return; } let r = this.rand() * sum, i = 0; while ((r -= pick[i]) > 0 && i < P.length - 1) i++; const p = P[i], slow = p.deep < .12 && this.rand() < .3 ? .5 : 1; this.play(p, i, t, slow, c); this.last.push(i); if (this.last.length > 10) this.last.shift(); this.next = t + (this.live.length < 2 ? 1 : 1.8 + this.rand() * 2.6);
  }
  play(p, i, t, rate, c) {
    const x = this.ctx, at = this.t0 + t, D = p.d / rate, rise = D * (.34 + .12 * this.rand()), fall = D * (.4 + .1 * this.rand()), hold = D - rise - fall, s = x.createBufferSource(), v = x.createGain(), pan = x.createStereoPanner(), loud = (.8 + .35 * this.rand()) * (rate < 1 ? .8 : 1), N = 48, up = new Float32Array(N), down = new Float32Array(N); for (let k = 0; k < N; k++) { up[k] = loud * Math.sin(k / (N - 1) * Math.PI / 2) ** 2; down[N - 1 - k] = up[k]; }
    s.buffer = this.buffer; s.playbackRate.value = rate; v.gain.setValueAtTime(0, at); v.gain.setValueCurveAtTime(up, at + .001, rise); v.gain.setValueCurveAtTime(down, at + rise + Math.max(.02, hold), fall - .06); const from = clamp(c.drift * .5 + (this.rand() - .5) * 1.1, -.8, .8); pan.pan.setValueAtTime(from, at); pan.pan.linearRampToValueAtTime(clamp(-from * .5 + (this.rand() - .5) * .6, -.8, .8), at + D);
    s.connect(v).connect(pan); pan.connect(this.dry); pan.connect(this.send); s.start(at, p.at, p.d); s.stop(at + D + .1); this.nodes.push(s); s.onended = () => { this.nodes.splice(this.nodes.indexOf(s), 1); pan.disconnect(); }; this.live.push({ p, i, from: t, to: t + D, fall, rate }); this.log.push([t, t + D, p.song, i, rate]); if (this.log.length > 400) this.log.shift();
  }
  stop(at) { for (const s of [...this.nodes]) { s.onended = null; try { s.stop(at); } catch { /* not begun yet */ } } this.nodes = []; }
}
