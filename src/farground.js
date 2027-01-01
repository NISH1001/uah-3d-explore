// The ground is there from everywhere, but its pictures are only needed at full size near by. A piece of ground far away keeps a smaller version of each of them on the graphics chip, in which
// no dot is missing that could be told from there: the chip makes smaller and smaller copies of every picture anyway and takes the one whose dots are as large as those of the screen. Those finer than that go.
// Before the first time the picture is read back from the chip, a strip at a time, and kept here pressed small, to the last bit as it was; near by again it is unpacked beside the game and handed over in strips,
// and only when all of it is there does it take the place of the small one. So there is always a whole picture, and never an empty one.
// This goes for every piece of terrain.js there is or will be: what lies on it is asked of its material, and no place is known here by name or position. What a picture may say of itself (`userData`):
//   dots: [w, h]  its size, since its canvas may be empty by now (src/letgo.js)
//   wide: metres  how far it reaches, if not over the whole piece
//   soft: n       the ground reads it so many steps coarser than the screen asks for (the third number of texture2D)
import * as THREE from 'three';
import { RULES } from './regionrules.js';
import { fence } from './ready.js';

export const WAIT = 'wait', SENT = 'sent'; const LEAST = 200000, STRIP = 1 << 20;      // smaller pictures stay; bytes handed over at once
export const KINDS = { RGB565: ['RGB565', 2, 'RGB', 'UNSIGNED_SHORT_5_6_5'], R8: ['R8', 1, 'RED', 'UNSIGNED_BYTE'], srgb: ['SRGB8_ALPHA8', 4, 'RGBA', 'UNSIGNED_BYTE'], '': ['RGBA8', 4, 'RGBA', 'UNSIGNED_BYTE'] };
export const kindOf = t => t.internalFormat ? t.internalFormat : t.format === THREE.RGBAFormat ? t.colorSpace === THREE.SRGBColorSpace ? 'srgb' : '' : 'other';
// Is it a picture of this ground alone, and do we know how the chip keeps it? Not the small patterns that repeat all over it, and nothing that is drawn into.
const ours = t => t?.isTexture && !t.isRenderTargetTexture && !t.isDataTexture && !t.isCompressedTexture && !t.isVideoTexture && !t.isCubeTexture && t.version > 0 && t.type === THREE.UnsignedByteType && !!KINDS[kindOf(t)] && t.wrapS === THREE.ClampToEdgeWrapping && t.wrapT === THREE.ClampToEdgeWrapping && t.generateMipmaps && t.minFilter === THREE.LinearMipmapLinearFilter && t.magFilter === THREE.LinearFilter;
const sizeOf = t => t.userData.dots || (t.image?.width > 1 ? [t.image.width, t.image.height] : null);
const flow = (Kind, b) => new Response(new Blob([].concat(b)).stream().pipeThrough(new Kind('deflate-raw'))).arrayBuffer().then(b => new Uint8Array(b));
// A promise, for work that is done in steps.
function* until(p) { let v, e, done = false; p.then(x => { v = x; done = true; }, x => { e = x; done = true; }); while (!done) yield WAIT; if (e) throw e; return v; }

// Dots that differ little from the one before press better as what they differ by. Plain areas, as on the pictures that only say what lies where, press well as they are.
export const differ = (a, n, w) => { if (n < 4) return a; for (let e = a.length; e > 0; e -= w * n) for (let i = e - 1, l = e - w * n + n; i >= l; i--) a[i] -= a[i - n]; return a; };
export const same = (a, n, w) => { if (n < 4) return a; for (let s = 0; s < a.length; s += w * n) for (let i = s + n, e = s + w * n; i < e; i++) a[i] += a[i - n]; return a; };

// What is done on the graphics chip. Each of these works in steps: a `yield` wherever it may pause, WAIT where there is nothing to do until the next picture, SENT after a strip for the chip, which takes its time there as well.
export class Chip {
  constructor(renderer) { Object.assign(this, { renderer, gl: renderer.getContext(), state: renderer.state, frame: null }); this.can = typeof CompressionStream !== 'undefined' && !!this.gl.getBufferSubData; }
  at(q) { return this.renderer.properties.get(q.t).__webglTexture; }
  look(x, level, f) { const { gl, state } = this; state.bindFramebuffer(gl.READ_FRAMEBUFFER, this.frame ||= gl.createFramebuffer()); gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, level); try { f(); } finally { gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); state.bindFramebuffer(gl.READ_FRAMEBUFFER, null); } }
  fresh(q, k) {
    const { gl, state } = this, x = gl.createTexture(), P = gl.TEXTURE_2D, F = this.renderer.extensions.get('EXT_texture_filter_anisotropic'); state.bindTexture(P, x); gl.texStorage2D(P, q.levels - k, gl[q.kind[0]], Math.max(1, q.w >> k), Math.max(1, q.h >> k));
    for (const [side, way] of [[gl.TEXTURE_WRAP_S, q.t.wrapS], [gl.TEXTURE_WRAP_T, q.t.wrapT]]) gl.texParameteri(P, side, way === THREE.RepeatWrapping ? gl.REPEAT : way === THREE.MirroredRepeatWrapping ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(P, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(P, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (F && q.t.anisotropy > 1) gl.texParameterf(P, F.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(q.t.anisotropy, this.renderer.capabilities.getMaxAnisotropy())); return x;
  }
  // From here on everybody who draws with this picture gets the other one.
  swap(q, x) { const { gl, state } = this, P = this.renderer.properties.get(q.t); state.unbindTexture(); gl.deleteTexture(P.__webglTexture); P.__webglTexture = q.x = x; }
  // The picture as the chip has it, pressed.
  *read(q) {
    const { gl } = this, { w, h } = q, n = q.kind[1], rows = Math.max(1, Math.floor(STRIP / 4 / w)), x = this.at(q), box = gl.createBuffer(), parts = []; let whole = true;
    try {
      for (let y = 0; y < h; y += rows) {
        const r = Math.min(rows, h - y); this.look(x, 0, () => { if (!y) whole = gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; if (!whole) return; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, box); gl.bufferData(gl.PIXEL_PACK_BUFFER, w * r * 4, gl.STREAM_READ); gl.readPixels(0, y, w, r, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); }); if (!whole) throw new Error('the chip does not give it back');
        const there = fence(this.renderer); do yield WAIT; while (!there()); if (gl.isContextLost()) throw new Error('the chip is gone'); if (this.at(q) !== x) return null;
        const d = new Uint8Array(w * r * 4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, box); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, d); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); yield;
        let b = d; if (n === 2) { b = new Uint16Array(w * r); for (let i = 0, j = 0; i < b.length; i++, j += 4) b[i] = d[j] >> 3 << 11 | d[j + 1] >> 2 << 5 | d[j + 2] >> 3; } else if (n === 1) { b = new Uint8Array(w * r); for (let i = 0; i < b.length; i++) b[i] = d[i * 4]; } else differ(d, 4, w); parts.push(b); yield;
      }
    } finally { gl.deleteBuffer(box); }
    return yield* until(flow(CompressionStream, parts));
  }
  // Only the copies from `k` on, as the chip has them: nothing is worked out anew.
  cut(q, k) {
    const { gl } = this, by = k - q.k, old = this.at(q), x = this.fresh(q, k); for (let l = 0; l < q.levels - k; l++) this.look(old, by + l, () => gl.copyTexSubImage2D(gl.TEXTURE_2D, l, 0, 0, 0, 0, Math.max(1, q.w >> k + l), Math.max(1, q.h >> k + l))); this.swap(q, x); q.k = k;
  }
  *full(q) {
    const { gl, state } = this, [, n, format, type] = q.kind, { w, h } = q, d = yield* until(flow(DecompressionStream, q.kept)), old = this.at(q); if (d.length !== w * h * n) throw new Error('a picture of the ground has the wrong size'); if (old !== q.x) return;
    const x = this.fresh(q, 0), rows = Math.max(1, Math.floor(STRIP / w / n)); let done = false;
    try {
      for (let y = 0; y < h; y += rows) {
        const r = Math.min(rows, h - y), b = same(d.subarray(y * w * n, (y + r) * w * n), n, w); state.bindTexture(gl.TEXTURE_2D, x); state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); state.pixelStorei(gl.UNPACK_ALIGNMENT, 1);      // as it lay there, so it goes back
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, r, gl[format], gl[type], n === 2 ? new Uint16Array(b.buffer, b.byteOffset, b.length / 2) : b); yield SENT;
      }
      if (this.at(q) !== old) return; state.bindTexture(gl.TEXTURE_2D, x); gl.generateMipmap(gl.TEXTURE_2D); this.swap(q, x); q.k = 0; done = true;
    } finally { if (!done) { state.unbindTexture(); gl.deleteTexture(x); } }
  }
}

export class FarGround {
  // eyes: () => places from which things are seen or soon will be; hurry: () => does somebody wait to arrive?; clock: () => seconds of the game; dots: () => how many dots one metre fills at one metre away
  constructor({ terrain, renderer, eyes, dots, clock, hurry = () => false, rules = RULES, chip = new Chip(renderer), now = () => performance.now() }) { Object.assign(this, { terrain, renderer, eyes, dots, clock, hurry, rules, chip, now, list: new Map(), jobs: [], age: 0, wait: 0, stat: { away: 0, back: 0, longest: 0 } }); }
  // Every picture that lies on a piece of ground. The programs of the ground are made late, and with them it becomes known what they read.
  find() {
    const seen = new Map(); for (const T of [this.terrain, ...this.terrain.more || []]) { const U = this.renderer.properties.get(T.mesh.material).uniforms; if (U) for (const k in U) { const t = U[k]?.value; if (!ours(t)) continue; const s = sizeOf(t); if (!s || s[0] * s[1] < LEAST) continue; const l = seen.get(t); if (l) l.add(T); else seen.set(t, new Set([T])); } }
    for (const t of this.list.keys()) if (!seen.has(t)) this.list.delete(t);
    for (const [t, on] of seen) { let q = this.list.get(t); if (!q) { const [w, h] = sizeOf(t), levels = Math.floor(Math.log2(Math.max(w, h))) + 1; this.list.set(t, q = { t, w, h, levels, most: Math.max(0, levels - 5), kind: KINDS[kindOf(t)], k: 0, x: null, kept: null, version: -1, last: this.clock(), never: false, job: null }); } q.on = [...on]; }
  }
  // How many of the finest copies nobody at p can tell are missing, were one `k` times as far off and `by` metres nearer?
  spare(q, p, by = 0, k = 1) {
    let n = q.most; for (const T of q.on) { const g = T.g, d = Math.hypot(Math.max(0, g.x0 - p.x, p.x - g.x0 - T.w), Math.max(0, g.z0 - p.z, p.z - g.z0 - T.d)) * k - by; if (!(d > 1)) return 0; const wide = q.t.userData.wide, dot = Math.min((wide || T.w) / q.w, (wide || T.d) / q.h); n = Math.min(n, Math.max(0, Math.floor(Math.log2(d / this.per / dot) + (q.t.userData.soft || 0)))); } return n;
  }
  least(q, E, by, k) { let n = q.most; for (const p of E) n = Math.min(n, this.spare(q, p, by, k)); return n; }
  // Who should be larger, who may be smaller?
  look() {
    if (!this.age--) { this.age = 20; this.find(); } const E = this.eyes(), t = this.clock(), { ahead } = this.rules.ground; this.per = this.dots(); let up = [], down = [];
    for (const q of this.list.values()) {
      const x = this.chip.at(q); if (!x || q.never || q.job) continue; if (x !== q.x) { q.x = x; q.k = 0; q.last = t; } if (q.version !== q.t.version) { q.version = q.t.version; q.kept = null; q.last = t; }      // sent for the first time, or painted anew
      const n = this.least(q, E, ahead, 1); if (q.k > n) { q.to = n; up.push(q); continue; } const m = this.least(q, E, ahead * 2, .85); if (m <= q.k) q.last = t; else if (t - q.last > this.rules.away) { q.to = m; down.push(q); }
    }
    up.sort((a, b) => b.k - b.to - a.k + a.to || a.w * a.h - b.w * b.h); this.up = up; this.down = down;
  }
  *work(q) { const up = q.to < q.k; if (up) { yield* this.chip.full(q); this.stat.back++; } else if (!q.kept) { const v = q.t.version, b = yield* this.chip.read(q); if (!b || q.t.version !== v) return; q.kept = b; this.stat.away++; yield; } if (q.to > q.k) this.chip.cut(q, q.to); q.last = this.clock(); }
  // ---- every picture
  step() {
    if (!this.chip.can) return; const t = this.now(), fast = this.hurry(), end = t + (fast ? 6 : 1.5); if (--this.wait < 0 || fast) { this.wait = 15; this.look(); }
    while (this.jobs.length < (fast ? 4 : 2)) { const q = this.up?.shift() || !fast && this.down?.shift(); if (!q) break; if (!q.job) this.jobs.push(q.job = Object.assign(this.work(q), { q })); }
    let room = fast ? 10 : 2; for (const j of [...this.jobs]) { let r; do { const a = this.now(); try { r = j.next(); } catch (e) { r = { done: true }; if (!j.q.k) j.q.never = true; /* else it is small, and has to be tried again */ if (!j.q.told) console.warn('A picture of the ground stays as it is', e); j.q.told = true; } this.stat.longest = Math.max(this.stat.longest, this.now() - a); if (r.value === SENT) room--; } while (!r.done && r.value !== WAIT && room > 0 && this.now() < end); if (r.done) { j.q.job = null; this.jobs.splice(this.jobs.indexOf(j), 1); } if (room <= 0 || this.now() >= end) break; }
  }
  // Is the ground round p as it should be? Further off it may still be getting there when somebody arrives.
  ready(p) { if (!this.per) return true; const near = this.rules.asleep.wake[0]; for (const q of this.list.values()) if (q.k && !q.never && this.chip.at(q) === q.x && q.k > this.spare(q, p) && this.spare(q, p, near) === 0) return false; return true; }
  // for tests: MB on the chip now, and if all were whole; MB kept here
  table() { let now = 0, whole = 0, here = 0; for (const q of this.list.values()) { if (!this.chip.at(q)) continue; const b = q.w * q.h * q.kind[1] * 4 / 3e6; whole += b; now += b / 4 ** q.k; here += (q.kept?.length || 0) / 1e6; } return { now, whole, here, pictures: this.list.size, ...this.stat }; }
}
