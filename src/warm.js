// The first time a material comes into sight, the graphics chip has to be given its program, and everything stands still until it has it: turning round for the first time
// could stop the picture for most of a second. So this gets them ready beforehand, a few in each frame: first the programs (those made for the lakes' mirror images are
// different ones), then, once the chip says that they are there, each thing is drawn once into a single dot, which readies the rest: its shape, its pictures and its shadow.
// Only for browsers that make programs beside the picture: in others (Firefox) each one stops the picture, so there they are made when they are needed.
// All of this happens with only those few things in the scene, whether or not they are hidden just now.
import * as THREE from 'three';

const none = [];
export class Warm {
  constructor({ renderer, scene, camera, mirror, hide }) {
    Object.assign(this, { renderer, scene, camera, mirror, hide, todo: [], ready: [], n: 0, seen: new Set(), some: 4, wiped: false });
    this.dot = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 });      // like the lakes' mirrors
  }
  scan() {
    const p = this.camera.position, v = new THREE.Vector3(), key = (o, m) => [m.uuid, o.isInstancedMesh, !!o.instanceColor, o.isSkinnedMesh, o.receiveShadow, o.castShadow, ...Object.keys(o.geometry.attributes)].join();
    const add = (o, no) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && [o.material].flat().every(m => m?.isMaterial)) for (const m of [o.material].flat()) { const k = key(o, m); if (this.seen.has(k)) continue; this.seen.add(k); const d = v.setFromMatrixPosition(o.matrixWorld).distanceTo(p) - (o.isInstancedMesh ? 0 : o.geometry.boundingSphere?.radius || 0); this.todo.push({ o, m, d }); if (!no) this.todo.push({ o, m, d: d + 60, mirror: true }); } for (const c of o.children) add(c, no || this.hide.includes(c)); };
    add(this.scene, false); this.todo.sort((a, b) => b.d - a.d);      // the nearest last, which is taken first
  }
  // Runs `f` with nothing but these things and the lamps in the scene.
  alone(list, mirror, f) {
    const { renderer: R, scene } = this, S = R.shadowMap, kids = scene.children, was = list.map(o => [o.children, o.visible, o.frustumCulled, o.count]), old = [R.getRenderTarget(), R.toneMapping, S.autoUpdate, S.needsUpdate, scene.matrixWorldAutoUpdate];
    scene.children = [...this.lamps, ...list]; for (const o of list) { o.children = none; o.visible = true; o.frustumCulled = false; if (o.isInstancedMesh) o.count = 1; }
    S.autoUpdate = S.needsUpdate = false; scene.matrixWorldAutoUpdate = false; if (mirror) { R.setRenderTarget(this.dot); R.toneMapping = THREE.NoToneMapping; }
    try { f(mirror ? this.mirror.cam : this.camera); } finally {
      scene.children = kids; list.forEach((o, i) => { [o.children, o.visible, o.frustumCulled] = was[i]; if (o.isInstancedMesh) o.count = was[i][3]; });
      R.setRenderTarget(old[0]); [, R.toneMapping, S.autoUpdate, S.needsUpdate, scene.matrixWorldAutoUpdate] = old;
    }
  }
  // `ms`: how much time there is in this frame; `shade`: the shadows are drawn anew in this frame anyway. Call it just before the picture is drawn.
  // `wiped`: the shadows have to be drawn anew now, since those few things were drawn in their place.
  before(ms, shade) {
    this.wiped = false; if (this.n === 0 || this.n === 1500) this.scan(); this.n++; if (!this.todo.length && !this.ready.length) return;
    const { renderer: R, scene } = this, t0 = performance.now(), lamps = this.lamps = []; scene.traverseVisible(o => { if (o.isLight) lamps.push(o); });
    while (this.todo.length && performance.now() < t0 + ms) { const e = this.todo.pop(), o = e.o; this.alone([o], e.mirror, c => R.compile(scene, c)); e.program = R.properties.get(e.m).currentProgram; if (!Object.hasOwn(o, 'onAfterRender') && o.layers.mask) this.ready.push(e); }
    // Those for the picture itself take turns with those for the mirrors.
    const go = [], left = []; for (const e of this.ready) (go.length < this.some && !!e.mirror === !shade && !go.some(q => q.o === e.o) && (!e.program || e.program.isReady()) ? go : left).push(e);
    if (!go.length) return; this.ready = left; const t = performance.now(), cut = R.getScissorTest(), box = R.getScissor(new THREE.Vector4());
    if (shade) { R.setScissor(0, 0, 1, 1); R.setScissorTest(true); }
    this.alone(go.map(e => e.o), !shade, c => { if (shade && go.some(e => e.o.castShadow)) this.wiped = R.shadowMap.needsUpdate = true; R.render(scene, c); });
    if (shade) { R.setScissor(box); R.setScissorTest(cut); }
    const took = performance.now() - t; this.some = took > ms ? Math.max(1, this.some >> 1) : Math.min(ms > 5 ? 48 : 10, this.some + 1);
  }
}
