// The first time a material comes into sight, the graphics chip has to be given its program, and everything stands still until it has it: turning round for the first time
// could stop the picture for most of a second. So this gets them ready beforehand, a few in each frame: first the programs (those made for the lakes' mirror images are
// different ones), then, once the chip says that they are there, each thing is drawn once into a single dot, which readies the rest: its shape, its pictures and its shadow.
// Its pictures go one in a frame, and so do new programs: a large picture takes up to 40 ms, the first use of a program up to 30.
// Where making a program stops the pictures (Firefox, `single` in src/render/ready.js), and on phones, which have no room for pictures and shapes
// nobody has seen yet, only the programs are made (`light`): one or two in a frame, and nobody asks for one before some frames have passed. Where the picture stands still after asking all the same (a first visit), there is a pause before the next.
// On a first visit a computer does as phones do until all programs are there (`first`), and only then draws each thing once: doing both at the same time held up the picture while one walked.
// What is hidden and far away (FAR) gets its program and nothing else: nobody may ever go there, and its shape and pictures would only take room. They come when it is near enough to be seen.
// All of this happens with only those few things in the scene, whether or not they are hidden just now.
import * as THREE from 'three';
import { asMirror, bare } from './ready.js';
import { atOnce } from '../core/atonce.js';

const none = [], FAR = 700, mid = new THREE.Vector3();
export class Warm {
  constructor({ renderer, scene, camera, mirror, hide, gate, light = false }) {
    Object.assign(this, { gate, renderer, scene, camera, mirror, hide, todo: [], ready: [], n: 0, seen: new Set(), some: 4, wiped: false, used: new WeakSet(), walks: new Set(), light, rest: 0, then: 1e9, asked: -99, hold: 0, last: light ? 2000 : 60, at: new THREE.Vector3(1e9) });
    this.dot = asMirror(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }));      // like the lakes' mirrors
  }
  get busy() { return this.gate.busy; }
  scan() { atOnce(this.look()); }
  // The same with pauses, for what is built while somebody walks about. What is taken away meanwhile is not looked at any more (`forget`).
  *look() {
    const p = this.camera.position.clone(), v = new THREE.Vector3(), key = (o, m) => { let k = `${m.uuid},${o.isInstancedMesh},${!!o.instanceColor},${o.isSkinnedMesh},${o.receiveShadow},${o.castShadow}`; for (const a in o.geometry.attributes) k += ',' + a; return k; }, w = { all: [], no: [], off: [], i: 0, out: [] }, all = w.all, drawn = m => m?.isMaterial;
    const add = (o, no, off) => { off ||= !o.visible; if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && (Array.isArray(o.material) ? o.material.every(drawn) : drawn(o.material))) { all.push(o); w.no.push(no); w.off.push(off); } for (const c of o.children) add(c, no || this.hide.includes(c), off); };
    add(this.scene, false); this.walks.add(w); yield;
    try { for (; w.i < all.length; w.i++) { if (w.i % 500 === 499) yield; const o = all[w.i], no = w.no[w.i]; if (o) for (const m of Array.isArray(o.material) ? o.material : [o.material]) { const k = key(o, m); if (this.seen.has(k)) continue; this.seen.add(k); const d = v.setFromMatrixPosition(o.matrixWorld).distanceTo(p) - (o.isInstancedMesh ? 0 : o.geometry.boundingSphere?.radius || 0); const s = w.off[w.i] && !o.isInstancedMesh && o.geometry.boundingSphere, far = !!s && mid.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(p) - s.radius > FAR; w.out.push({ o, m, d, far }); if (!no) w.out.push({ o, m, d: d + this.last, mirror: true, far }); } } } finally { this.walks.delete(w); this.todo.push(...w.out); this.todo.sort((a, b) => b.d - a.d); }      // the nearest last, which is taken first
  }
  // What is taken away for good is not to be kept alive here.
  forget(group) { const G = new Set(); group.traverse(o => G.add(o)); this.todo = this.todo.filter(e => !G.has(e.o)); this.ready = this.ready.filter(e => !e.o || !G.has(e.o)); for (const w of this.walks) { w.all.forEach((o, i) => { if (G.has(o)) w.all[i] = null; }); w.out = w.out.filter(e => !G.has(e.o)); } }
  // Runs `f` with nothing but these things and the lamps in the scene.
  alone(list, mirror, f) {
    const { renderer: R, scene } = this, S = R.shadowMap, kids = scene.children, was = list.map(o => [o.children, o.visible, o.frustumCulled, o.count]), old = [R.getRenderTarget(), S.autoUpdate, S.needsUpdate, scene.matrixWorldAutoUpdate];
    scene.children = [...this.lamps, ...list]; for (const o of list) { o.children = none; o.visible = true; o.frustumCulled = false; if (o.isInstancedMesh) o.count = 1; }
    S.autoUpdate = S.needsUpdate = false; scene.matrixWorldAutoUpdate = false; if (mirror) R.setRenderTarget(this.dot);
    try { mirror ? bare(R, () => f(this.mirror.cam)) : f(this.camera); } finally {
      scene.children = kids; list.forEach((o, i) => { [o.children, o.visible, o.frustumCulled] = was[i]; if (o.isInstancedMesh) o.count = was[i][3]; });
      R.setRenderTarget(old[0]); [, S.autoUpdate, S.needsUpdate, scene.matrixWorldAutoUpdate] = old;
    }
  }
  // Whoever goes somewhere else gets what stands there first.
  nearest() {
    const v = new THREE.Vector3(), p = v.setFromMatrixPosition(this.camera.matrixWorld).clone(); if (p.distanceTo(this.at) <= 100) return;
    this.at.copy(p); for (const e of this.todo) e.d = v.setFromMatrixPosition(e.o.matrixWorld).distanceTo(p) - (e.o.isInstancedMesh ? 0 : e.o.geometry.boundingSphere?.radius || 0) + (e.mirror ? this.last : 0); this.todo.sort((a, b) => b.d - a.d);
  }
  // The light way.
  programs(ms, most) {
    if (this.gate.single) most = 1; const { renderer: R, scene, todo, ready } = this, all = R.info.programs, t0 = performance.now(), d = t0 - this.then; this.then = t0; if (d > 90 && this.n - this.asked < 5) this.rest = t0 + d * 5; if (t0 < this.rest) return; this.nearest();
    for (let i = 0; i < most && ready.length && (ready[0].p.program || ready.shift()) && ready.length && this.n - ready[0].n > 12; i++) { if (!ready[0].p.isReady()) break; const q = ready.shift().p; if (q.program) q.getUniforms(); }      // first, so that the question does not wait behind new ones
    let k = all.length; const end = k + most; if (this.gate.busy && this.n % 4) return; while (todo.length && all.length < end && this.gate.fly.size < (this.gate.slow ? this.gate.room : 3) && this.gate.last >= this.gate.then && performance.now() < t0 + ms) { const e = todo.pop(); this.alone([e.o], e.mirror, q => R.compile(scene, q)); for (; k < all.length; k++) { ready.push({ p: all[k], n: this.n }); this.asked = this.n; } }
  }
  // Hands over what `e` still needs and has not got: its pictures and its program. False: one of them took long, so the rest waits for another frame. Asked once for each thing, not again.
  given(e) {
    const { renderer: R, used } = this, t0 = performance.now(), long = () => performance.now() - t0 > 4; if (!e.wants) { e.wants = []; for (const t of [...Object.values(e.m), ...Object.values(R.properties.get(e.m).uniforms || {}).map(u => u?.value)]) if (t?.isTexture && !t.isRenderTargetTexture && !t.isVideoTexture && !e.wants.includes(t)) e.wants.push(t); }
    while (e.wants.length) { if (this.gate.full) return false; const t = e.wants.pop(); if (used.has(t) || !t.version || !t.image || t.image.complete === false) continue; used.add(t); if (R.properties.get(t).__version === t.version) continue; this.gate.send(t); if (long()) return false; }
    if (e.program && !used.has(e.program)) { used.add(e.program); if (e.program.program) e.program.getUniforms(); if (long()) return false; } return e.ok = true;
  }
  // Is its program there, and is there room in this frame for its first use?
  may(e, shade) { const p = e.program, k = e.mirror ? 2 : 1, G = this.gate; if (!p) return true; if (!(p.done ||= p.isReady())) return false; if (p.there & k) return true; if (G.left <= 0) return false; G.left--; p.there |= k; return true; }
  // `ms`: how much time there is in this frame; `shade`: the shadows are drawn anew in this frame anyway. Call it just before the picture is drawn.
  // `wiped`: the shadows have to be drawn anew now, since those few things were drawn in their place.
  before(ms, shade) {
    this.wiped = false; if (this.n === 0 || this.n === 1500) this.scan(); this.n++; if (performance.now() < this.hold) return;      // somebody needs the chip for himself (rockethall.js)
    if (!this.todo.length && !this.ready.length) return;
    const { renderer: R, scene } = this, t0 = performance.now(), lamps = this.lamps = []; scene.traverseVisible(o => { if (o.isLight) lamps.push(o); }); if (this.first === undefined && this.gate.on && (this.first = this.gate.slow && !this.light)) { this.todo.push(...this.ready); this.ready = []; }
    if (this.light || this.first) { if (ms > 5 || this.n % 2) this.programs(ms, ms > 5 ? 3 : 1); if (this.first && !this.todo.length && !this.ready.length) { this.first = false; this.seen.clear(); this.scan(); } return; }
    if (this.gate.busy && this.n % 4) return;      // what is in the picture and not there yet goes first
    this.nearest(); while (this.todo.length && this.gate.fly.size < (this.gate.slow ? this.gate.room : 2) && performance.now() < t0 + ms) { const e = this.todo.pop(), o = e.o; this.alone([o], e.mirror, c => R.compile(scene, c)); e.program = R.properties.get(e.m).currentProgram; if (!e.far && !Object.hasOwn(o, 'onAfterRender') && o.layers.mask) this.ready.push(e); }
    // Those for the picture itself take turns with those for the mirrors.
    let full = false; const go = [], left = []; for (const e of this.ready) (go.length < this.some && !!e.mirror === !shade && !full && !go.some(q => q.o === e.o) && this.may(e, shade) && (e.ok || (this.given(e) ? performance.now() < t0 + ms || !(full = true) : !(full = true))) ? go : left).push(e);
    if (!go.length) return; this.ready = left; const t = performance.now(), cut = R.getScissorTest(), box = R.getScissor(new THREE.Vector4());
    if (shade) { R.setScissor(0, 0, 1, 1); R.setScissorTest(true); }
    this.alone(go.map(e => e.o), !shade, c => { if (shade && go.some(e => e.o.castShadow)) this.wiped = R.shadowMap.needsUpdate = true; R.render(scene, c); });
    if (shade) { R.setScissor(box); R.setScissorTest(cut); }
    const took = performance.now() - t; this.some = took > ms ? Math.max(1, this.some >> 1) : Math.min(ms > 5 ? 48 : 10, this.some + 1);
  }
}
