import * as THREE from 'three';
import { tick } from '../audio/tone.js';

// Turn signals: an orange lamp at each corner of the car, just inside the head and tail lamps. One pair of meshes for each car that somebody drives.
export class Blink {
  constructor(scene) { this.scene = scene; this.kinds = {}; this.t = 0; this.side = 0; }
  // Where the lamps sit follows from the car's own head and tail lamps.
  make(rig, k) {
    const r = {}; this.mat ||= new THREE.MeshBasicMaterial({ color: 0xff9a08, toneMapped: false });
    // on the skin of the lamp, a hand in from its outer end; e: -1 in front, 1 behind
    const at = (m, e) => { const p = rig.sets[k].find(q => q.material === m)?.geometry.attributes.position; if (!p) return null; let X = 0; for (let i = 0; i < p.count; i++) X = Math.max(X, p.getX(i)); let z = -1e9, y = 0, n = 0, d = 1e9; const x = X - .17; for (let i = 0; i < p.count; i++) d = Math.min(d, Math.abs(p.getX(i) - x)); for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - x) < d + .05) { z = Math.max(z, p.getZ(i) * e); y += p.getY(i); n++; } return [x, y / n, (z - .05) * e]; }, L = [at(rig.head, -1), at(rig.tail, 1)].filter(Boolean);
    for (const s of [-1, 1]) { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.visible = false; for (const [x, y, z] of L) { const m = new THREE.Mesh(this.geo ||= new THREE.BoxGeometry(.15, .09, .14), this.mat); m.position.set(s * x, y, z); g.add(m); } this.scene.add(g); r[s] = g; } return r;
  }
  // heard: how loud the relay clicks, for whoever sits in the car. side: -1 left, 1 right, 0 off. M: where the car is drawn. dark: the tail lamps glow, so these are larger.
  show(rig, k, M, side, now, dark, heard = 0, inside = false) {
    if (side !== this.side) { this.side = side; this.t = now; } const was = this.lit; this.lit = !!side && (now - this.t) % 720 < 400; if (this.lit !== was && heard && (side || was)) tick(this.lit, heard); if (this.kind !== k) { this.hide(); this.kind = k; } if (!side && !this.kinds[k]) return;
    const r = this.kinds[k] ||= this.make(rig, k); for (const s of [-1, 1]) if (r[s]) { r[s].visible = this.lit && s === side && !inside; if (r[s].visible) { r[s].matrix.copy(M); for (const m of r[s].children) if (m.scale.x !== (dark ? 1.6 : 1)) m.scale.set(dark ? 1.6 : 1, dark ? 1.6 : 1, dark ? 1.3 : 1); r[s].matrixWorldNeedsUpdate = true; } }
  }
  hide() { for (const k in this.kinds) for (const s of [-1, 1]) if (this.kinds[k][s]) this.kinds[k][s].visible = false; }
}
