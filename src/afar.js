// Leaves out what is too small to be seen from here: benches, signs, door handles and lamps a kilometre away cost a draw each and fill less than a dot or two. Whole buildings, roads and ground always stay.
import * as THREE from 'three';
const c = new THREE.Vector3(), m = new THREE.Matrix4(), DOTS = 750;      // dots that one metre fills at one metre away

export class Afar {
  constructor(scene) { this.scene = scene; this.list = []; this.i = 0; this.age = 1e9; this.at = new THREE.Vector3(1e9, 0, 0); this.had = new WeakSet(); }
  scan() {
    this.age = 0; this.list = this.list.filter(q => q.o.parent); this.scene.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || !o.frustumCulled || this.had.has(o) || !o.geometry.attributes.position) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); let e = 0;
      if (o.isInstancedMesh) { if (!o.count) return; if (!o.boundingSphere) o.computeBoundingSphere(); for (let i = 0; i < o.count; i += Math.ceil(o.count / 60)) { o.getMatrixAt(i, m); e = Math.max(e, m.getMaxScaleOnAxis() * g.boundingSphere.radius); } if (!e) return; }
      if (!((o.isInstancedMesh ? o.boundingSphere : g.boundingSphere).radius > 0)) return; this.had.add(o); this.list.push({ o, e });
    });
  }
  look({ o, e }) {
    const s = o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere, k = o.matrixWorld.getMaxScaleOnAxis(), r = s.radius * k, off = !o.layers.mask, n = (c.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(this.at) - r) * (off ? 1.05 : 1);
    const hide = n > 60 && (e ? n > 1250 || e * k * DOTS < n * 1.6 : r * DOTS < n * 2.5 || n > 1250 && r < 15); if (hide !== off) o.layers.mask = hide ? 0 : 1;
  }
  update(p) {
    if (this.age++ > 900) this.scan(); const L = this.list, all = p.distanceTo(this.at) > 40; if (all) { this.at.copy(p); for (const q of L) this.look(q); return; }
    this.at.copy(p); for (let k = Math.ceil(L.length / 24); k--;) { if (this.i >= L.length) this.i = 0; if (L[this.i]) this.look(L[this.i++]); }
  }
}
