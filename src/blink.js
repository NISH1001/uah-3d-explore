import * as THREE from 'three';

// Turn signals: an orange lamp at each corner of the car, just inside the head and tail lamps. One pair of meshes for each car that somebody drives.
export class Blink {
  constructor(scene) { this.scene = scene; this.kinds = {}; this.t = 0; this.side = 0; }
  // Where the lamps sit follows from the car's own head and tail lamps.
  make(rig, k) {
    const at = m => { const g = rig.sets[k].find(q => q.material === m)?.geometry; if (!g) return null; g.boundingBox || g.computeBoundingBox(); return g.boundingBox; }, H = at(rig.head), T = at(rig.tail); if (!H || !T) return {};
    this.mat ||= new THREE.MeshBasicMaterial({ color: 0xff8a10, toneMapped: false }); const r = {};
    for (const s of [-1, 1]) { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.visible = false; for (const [b, z] of [[H, H.min.z + .1], [T, T.max.z - .08]]) { const m = new THREE.Mesh(this.geo ||= new THREE.BoxGeometry(.15, .1, .16), this.mat); m.position.set(s * (b.max.x - .19), (b.min.y + b.max.y) / 2, z); g.add(m); } this.scene.add(g); r[s] = g; } return r;
  }
  // side: -1 left, 1 right, 0 off. M: where the car is drawn.
  show(rig, k, M, side, now) {
    if (side !== this.side) { this.side = side; this.t = now; } this.lit = !!side && (now - this.t) % 720 < 400; if (this.kind !== k) { this.hide(); this.kind = k; } if (!side && !this.kinds[k]) return;
    const r = this.kinds[k] ||= this.make(rig, k); for (const s of [-1, 1]) if (r[s]) { r[s].visible = this.lit && s === side; if (r[s].visible) { r[s].matrix.copy(M); r[s].matrixWorldNeedsUpdate = true; } }
  }
  hide() { for (const k in this.kinds) for (const s of [-1, 1]) if (this.kinds[k][s]) this.kinds[k][s].visible = false; }
}
