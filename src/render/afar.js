// Leaves out what is too small to be seen from here: benches, signs, door handles and lamps a kilometre away cost a draw each and fill less than a dot or two. Whole buildings, roads and ground always stay; of the woods, each part goes when the haze has all but swallowed it.
// What lies wholly beyond the haze has its colour and nothing else: there only the ground and the plain walls of large buildings stay, whose outlines one still sees against the sky (`mist`: the rest).
import * as THREE from 'three';
import { reach } from './cells.js';
const c = new THREE.Vector3(), DOTS = 750, HAZE = 1520;      // dots that one metre fills at one metre away

const ball = o => { const g = o.isInstancedMesh ? o : o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); return g.boundingSphere; };      // a shape that was changed since has to be measured again
export class Afar {
  constructor(scene) { this.scene = scene; this.list = []; this.i = 0; this.age = 1e9; this.at = new THREE.Vector3(1e9, 0, 0); this.had = new WeakSet(); this.gone = new WeakMap(); }
  scan() {
    this.age = 0; const here = o => { while (o.parent) o = o.parent; return o === this.scene; }; this.list = this.list.filter(q => here(q.o)); this.scene.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || !o.frustumCulled || o.cell || this.had.has(o) || !o.geometry.attributes.position) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); let e = 0;
      if (o.isInstancedMesh) { if (!o.count) return; if (!o.boundingSphere) o.computeBoundingSphere(); e = o.whole?.e || reach(o); if (!e) return; }
      if (!((o.isInstancedMesh ? o.boundingSphere : g.boundingSphere).radius > 0)) return; this.had.add(o); this.list.push({ o, e, mist: !o.land && !o.isInstancedMesh && [o.material].flat().every(m => m.isMeshStandardMaterial && m.fog) && (o.strip || (g.index || g.attributes.position).count > 12000 || g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() < 20), flat: !!o.flat && g.type === 'PlaneGeometry' && o.material.side === THREE.FrontSide && !o.castShadow });
    });
  }
  // What is taken away for good is not to be kept alive here.
  forget(group) { const G = new Set(); group.traverse(o => G.add(o)); this.list = this.list.filter(q => !G.has(q.o)); }
  look(q) {
    const { o, e, flat, mist } = q, s = o.whole?.s || ball(o),      // a part of a larger set goes when the whole set would
      k = o.matrixWorld.getMaxScaleOnAxis(), r = s.radius * k, off = !o.layers.mask, n = (c.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(this.at) - r) * (off ? 1.05 : 1);
    const hide = n > 60 && (e ? n > 1250 || e * k * DOTS < n * 1.6 : r * DOTS < n * 2.5 || n > 1250 && r < 15) || mist && n * (off ? 1 / 1.05 : 1) > (off ? HAZE - 15 : HAZE) || o.whole && this.lost(o) || flat && this.behind(o); if (hide === off) return; if (hide) { q.mask = o.layers.mask; o.layers.mask = 0; } else o.layers.mask = q.mask ?? 1;      // back to the layer it was on
  }
  // Part of a large set, and as good as gone in the haze.
  lost(o) { const s = ball(o); return c.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(this.at) - s.radius > (o.layers.mask ? 1400 : 1360); }
  // Sets whose pieces move about have no ball that holds them all, so they were drawn wherever one stood. One set a frame: how far off is its nearest piece?
  // An empty set costs nothing and stays awake: its first piece may turn up right beside you (a car, drawn in full from 14 m on), long before the next look at it.
  roam(p) {
    if (!this.age || !this.free) { this.free = []; this.scene.traverse(o => { if (o.isInstancedMesh && !o.frustumCulled && !o.indoor_ && o.geometry.attributes.position) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); this.free.push(o); } }); }
    const jump = p.distanceTo(this.at) > 40; for (let k = jump ? this.free.length : 1; k--;) {
      const o = this.free[this.j = ((this.j || 0) + 1) % (this.free.length || 1)]; if (!o) return; const M = o.instanceMatrix.array, r = o.geometry.boundingSphere.radius, off = this.gone.has(o); let near = !(r < 40) || !o.count;
      for (let i = 0; i < o.count && !near; i++) { c.set(M[i * 16 + 12], M[i * 16 + 13], M[i * 16 + 14]).applyMatrix4(o.matrixWorld); near = c.distanceTo(p) - r * 2 < (off ? 1200 : 1250); }
      if (near === !off) continue; if (near) { o.layers.mask = this.gone.get(o); this.gone.delete(o); } else if (o.layers.mask) { this.gone.set(o, o.layers.mask); o.layers.mask = 0; }
    }
  }
  // A sign on a wall has only one side: from more than three metres behind it there is nothing to draw.
  behind(o) { const e = o.matrixWorld.elements, l = Math.hypot(e[8], e[9], e[10]), p = this.at; return Math.abs(e[9]) < .01 * l && (p.x - e[12]) * e[8] + (p.z - e[14]) * e[10] < -3 * l; }
  update(p) {
    if (this.age++ > 900) this.scan(); this.roam(p); const L = this.list, all = p.distanceTo(this.at) > 40; if (all) { this.at.copy(p); for (const q of L) this.look(q); return; }
    this.at.copy(p); for (let k = Math.ceil(L.length / 24); k--;) { if (this.i >= L.length) this.i = 0; if (L[this.i]) this.look(L[this.i++]); }
  }
}
