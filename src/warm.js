// The first time a material comes into sight, the graphics chip has to be given its program, and everything stands still until it has it: turning round for the first time
// could stop the picture for most of a second. So this gets them ready beforehand, a few in each frame: first the programs (those made for the lakes' mirror images are
// different ones), then, once the chip says that they are there, each thing is drawn once into a single dot, which readies the rest: its shape, its pictures and its shadow.
// Its pictures go one in a frame, and so do new programs: a large picture takes up to 40 ms, the first use of a program up to 30.
// Where making a program stops the pictures (Firefox, `single` in src/ready.js), and on phones, which have no room for pictures and shapes
// nobody has seen yet, only the programs are made (`light`): one or two in a frame, and nobody asks for one before some frames have passed. Where the picture stands still after asking all the same (a first visit), there is a pause before the next.
// On a first visit a computer does as phones do until all programs are there (`first`), and only then draws each thing once: doing both at the same time held up the picture while one walked.
// All of this happens with only those few things in the scene, whether or not they are hidden just now.
import * as THREE from 'three';
import { asMirror, bare } from './ready.js';

const none = [];
export class Warm {
  constructor({ renderer, scene, camera, mirror, hide, gate, light = false }) {
    Object.assign(this, { gate, renderer, scene, camera, mirror, hide, todo: [], ready: [], n: 0, seen: new Set(), some: 4, wiped: false, used: new WeakSet(), light, rest: 0, then: 1e9, asked: -99, hold: 0, last: light ? 2000 : 60, at: new THREE.Vector3(1e9) });
    this.dot = asMirror(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }));      // like the lakes' mirrors
  }
  get busy() { return this.gate.busy; }
  scan() {
    const p = this.camera.position, v = new THREE.Vector3(), key = (o, m) => [m.uuid, o.isInstancedMesh, !!o.instanceColor, o.isSkinnedMesh, o.receiveShadow, o.castShadow, ...Object.keys(o.geometry.attributes)].join();
    const add = (o, no) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && [o.material].flat().every(m => m?.isMaterial)) for (const m of [o.material].flat()) { const k = key(o, m); if (this.seen.has(k)) continue; this.seen.add(k); const d = v.setFromMatrixPosition(o.matrixWorld).distanceTo(p) - (o.isInstancedMesh ? 0 : o.geometry.boundingSphere?.radius || 0); this.todo.push({ o, m, d }); if (!no) this.todo.push({ o, m, d: d + 400, mirror: true }); } for (const c of o.children) add(c, no || this.hide.includes(c)); };
    add(this.scene, false); if (this.n) this.todo.sort((a, b) => b.d - a.d); else this.todo.sort((a, b) => !!b.mirror - !!a.mirror || b.d - a.d);      // the nearest last, which is taken first
  }
  // What is taken away for good is not to be kept alive here.
  forget(group) { const G = new Set(); group.traverse(o => G.add(o)); this.todo = this.todo.filter(e => !G.has(e.o)); this.ready = this.ready.filter(e => !e.o || !G.has(e.o)); }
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
  // Orders programs, a handful in one go, until the time is up.
  ask(end) {
    const { renderer: R, scene, todo } = this; while (todo.length && performance.now() < end) {
      const L = [todo.pop()], has = new Set([L[0].m]), on = new Set([L[0].o]); while (todo.length && L.length < 12) { const e = todo.at(-1); if (!!e.mirror !== !!L[0].mirror || has.has(e.m) || on.has(e.o)) break; has.add(e.m); on.add(e.o); L.push(todo.pop()); }
      this.alone(L.map(e => e.o), L[0].mirror, c => R.compile(scene, c)); for (const e of L) { e.program = R.properties.get(e.m).currentProgram; if (!Object.hasOwn(e.o, 'onAfterRender') && e.o.layers.mask) this.ready.push(e); }
    }
  }
  // Before the first picture, while the page waits for the chip anyway: orders them all, so that they are there when one starts to walk. True when that is done.
  order(ms) { if (this.n === 0) { this.scene.updateMatrixWorld(); this.scan(); this.n = 1; } const lamps = this.lamps = []; this.scene.traverseVisible(o => { if (o.isLight) lamps.push(o); }); this.ask(performance.now() + ms); return !this.todo.length; }
  // `ms`: how much time there is in this frame; `shade`: the shadows are drawn anew in this frame anyway. Call it just before the picture is drawn.
  // `wiped`: the shadows have to be drawn anew now, since those few things were drawn in their place.
  before(ms, shade) {
    this.wiped = false; if (this.n === 0 || this.n === 1500) this.scan(); this.n++; if (!this.todo.length && !this.ready.length) return;
    const { renderer: R, scene } = this, t0 = performance.now(), lamps = this.lamps = []; scene.traverseVisible(o => { if (o.isLight) lamps.push(o); });
    this.ask(t0 + ms);
    // Those for the picture itself take turns with those for the mirrors.
    // Every question whether a program is there makes the page wait for the chip a little, so only a few are asked for. What is hidden by now, being small and far away (afar.js), is forgotten.
    const go = [], left = [], not = new Set(), there = p => { if (!p) return true; if (not.has(p) || not.size > 5) return false; const y = p.isReady(); if (!y) not.add(p); return y; }; for (const e of this.ready) if (e.o.layers.mask) (go.length < this.some && !!e.mirror === !shade && !go.some(q => q.o === e.o) && there(e.program) ? go : left).push(e);
    if (!go.length) return; this.ready = left; const t = performance.now(), cut = R.getScissorTest(), box = R.getScissor(new THREE.Vector4());
    if (shade) { R.setScissor(0, 0, 1, 1); R.setScissorTest(true); }
    this.alone(go.map(e => e.o), !shade, c => { if (shade && go.some(e => e.o.castShadow)) this.wiped = R.shadowMap.needsUpdate = true; R.render(scene, c); });
    if (shade) { R.setScissor(box); R.setScissorTest(cut); }
    const took = performance.now() - t; this.some = took > ms ? Math.max(1, this.some >> 1) : Math.min(ms > 5 ? 48 : 10, this.some + 1);
  }
}
