// Shadows and the mirror images of near lakes need not be drawn anew in every frame while the picture hardly changes. With a quick turn, a jump or a fast ride they do:
// what was drawn for the last frame would then miss something at the edge, or trail behind.
import * as THREE from 'three';

export class Alternate {
  constructor() { this.p = new THREE.Vector3(1e9, 0, 0); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.a = new THREE.Vector3(); this.b = new THREE.Quaternion(); this.c = new THREE.Vector3(); }
  calm(camera, sun, fast) {
    camera.matrixWorld.decompose(this.a, this.b, this.c); const turn = this.b.angleTo(this.q), ok = !fast && this.a.distanceTo(this.p) < .15 && turn < .03 && this.s.equals(sun);
    this.level = ok && turn < .003;      // for the lakes: their picture ends where the screen does, so that even a slow turn would show its edge
   
    this.p.copy(this.a); this.q.copy(this.b); this.s.copy(sun); return ok;
  }
}
