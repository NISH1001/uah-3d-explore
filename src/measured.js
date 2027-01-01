// The first time a thing may be in the picture, three.js goes through all its corners to learn how large it is. A street block that appears all at once cost up to a twentieth of a second for that, and a few people as much again, since each of their corners is moved by the bones first.
// So whatever is built while somebody walks about is measured bit by bit before it is shown (`measured`), and of people a few dozen corners are enough, with some room to spare.
import * as THREE from 'three';

const FEW = 60, SPARE = 1.25, v = new THREE.Vector3();
THREE.SkinnedMesh.prototype.computeBoundingSphere = function () {
  const s = this.boundingSphere ||= new THREE.Sphere(), n = this.geometry.attributes.position.count, step = Math.max(1, Math.floor(n / FEW)), box = new THREE.Box3(); for (let i = 0; i < n; i += step) box.expandByPoint(this.getVertexPosition(i, v));
  box.getBoundingSphere(s); s.radius *= SPARE;
};
const PART = 20000;      // corners in one go
export function* measured(group) {
  const l = new Set(), p = new THREE.Vector3(); group.traverse(o => { const g = o.geometry; if (g && !g.boundingSphere && g.attributes.position?.array) l.add(g); }); yield;
  for (const g of l) {
    const a = g.attributes.position; if (g.boundingSphere) continue; if (a.count <= PART || g.morphAttributes.position) { g.computeBoundingSphere(); yield; continue; }
    const s = new THREE.Sphere(), box = new THREE.Box3(); let r = 0; for (let i = 0; i < a.count; i++) { box.expandByPoint(p.fromBufferAttribute(a, i)); if (i % PART === PART - 1) yield; }
    box.getCenter(s.center); for (let i = 0; i < a.count; i++) { r = Math.max(r, s.center.distanceToSquared(p.fromBufferAttribute(a, i))); if (i % PART === PART - 1) yield; } s.radius = Math.sqrt(r); g.boundingSphere ||= s;
  }
}
