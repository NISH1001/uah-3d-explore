// Phones and tablets: touch controls and a lighter scene. Add ?touch to the address to try it on a computer.
export const touch = matchMedia('(hover: none) and (pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');

// Draws only the instances near the player. The full list is kept aside, and copied down again after a few steps.
export class Near {
  constructor(meshes, range) {
    this.range = range; this.sets = meshes.filter(m => m.isInstancedMesh).map(m => { m.computeBoundingSphere(); return { m, mat: m.instanceMatrix.array.slice(), col: m.instanceColor?.array.slice(), n: m.count }; });
  }
  update(p) {
    if (this.x !== undefined && Math.hypot(p.x - this.x, p.z - this.z) < 5) return; this.x = p.x; this.z = p.z;
    for (const { m, mat, col, n } of this.sets) {
      let k = 0; const M = m.instanceMatrix.array, C = m.instanceColor?.array;
      for (let i = 0; i < n; i++) { const o = i * 16; if (Math.hypot(mat[o + 12] - p.x, mat[o + 14] - p.z) > this.range) continue; for (let j = 0; j < 16; j++) M[k * 16 + j] = mat[o + j]; if (C) for (let j = 0; j < 3; j++) C[k * 3 + j] = col[i * 3 + j]; k++; }
      m.count = k; m.visible = k > 0; m.instanceMatrix.needsUpdate = true; if (C) m.instanceColor.needsUpdate = true;
    }
  }
}
