// The first time a material comes into sight, the graphics chip has to be given its program, and everything stands still until it has it: turning round for the first time
// could stop the picture for most of a second. So this gets them ready beforehand, a few in each frame: first the programs (those made for the lakes' mirror images are
// different ones), then, once they are there, one frame in which the thing is drawn outside the picture, which readies the rest.
import * as THREE from 'three';

export class Warm {
  constructor({ renderer, scene, camera, mirror, hide }) { Object.assign(this, { renderer, scene, camera, mirror, hide, todo: [], ready: [], n: 0, seen: new Set() }); }
  scan() {
    const p = this.camera.position, v = new THREE.Vector3(), key = (o, m) => [m.uuid, o.isInstancedMesh, !!o.instanceColor, o.isSkinnedMesh, o.receiveShadow, ...Object.keys(o.geometry.attributes)].join();
    const add = (o, no) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && [o.material].flat().every(m => m?.isMaterial)) for (const m of [o.material].flat()) { const k = key(o, m); if (this.seen.has(k)) continue; this.seen.add(k); const d = v.setFromMatrixPosition(o.matrixWorld).distanceTo(p) - (o.isInstancedMesh ? 0 : o.geometry.boundingSphere?.radius || 0); this.todo.push({ o, d }); if (!no) this.todo.push({ o, d: d + 400, mirror: true }); } for (const c of o.children) add(c, no || this.hide.includes(c)); };
    add(this.scene, false); this.todo.sort((a, b) => b.d - a.d);      // the nearest last, which is taken first
  }
  compile(list, mirror) {
    const { renderer: R, scene, camera } = this, some = { traverse: f => list.forEach(e => f(e.o)), traverseVisible() {} }; if (!mirror) return R.compile(some, camera, scene);
    const rt = R.getRenderTarget(), tone = R.toneMapping; R.setRenderTarget(this.mirror.mirror); R.toneMapping = THREE.NoToneMapping; R.compile(some, this.mirror.cam, scene); R.setRenderTarget(rt); R.toneMapping = tone;
  }
  // `ms`: how much time there is in this frame. Call it just before the picture is drawn, and `after` right behind it.
  before(ms) {
    if (this.n === 0 || this.n === 1500) this.scan(); this.n++; const end = performance.now() + ms; this.out = null;
    while (this.todo.length && performance.now() < end) { const e = this.todo.pop(); this.compile([e], e.mirror); if (!e.mirror) this.ready.push({ o: e.o, at: this.n + 45 }); }
    for (let k = ms > 5 ? 6 : 2; k-- && this.ready.length && this.ready[0].at < this.n;) { const { o } = this.ready.shift(); if (!o.frustumCulled || !o.layers.mask) continue; o.frustumCulled = false; (this.out ||= []).push(o); }
  }
  after() { if (this.out) for (const o of this.out) o.frustumCulled = true; }
}
