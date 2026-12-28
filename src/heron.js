// A great blue heron that now and then flies low over the Duck Pond, with slow deep wing beats and long glides.
import * as THREE from 'three';
const PATH = [[116, 80], [98, 120], [80, 170], [84, 230], [100, 285], [122, 262], [128, 215], [118, 160], [104, 110], [90, 60], [70, 20], [84, 10]];
export class Heron {
  constructor(scene, level) {
    const m = c => new THREE.MeshStandardMaterial({ color: c, roughness: .9, side: THREE.DoubleSide }), blue = m(0x5a6674), dark = m(0x23282e), pale = m(0xb9b6ac), g = this.g = new THREE.Group(), add = (geo, mat, to = g) => { const o = new THREE.Mesh(geo, mat); o.castShadow = true; to.add(o); return o; };
    add(new THREE.SphereGeometry(1, 12, 8).scale(.1, .1, .34), blue); add(new THREE.SphereGeometry(1, 10, 8).scale(.055, .08, .17).translate(0, .05, -.36), pale); add(new THREE.SphereGeometry(1, 8, 6).scale(.035, .04, .08).translate(0, .09, -.52), pale); add(new THREE.ConeGeometry(.018, .17, 6).rotateX(-Math.PI / 2).translate(0, .085, -.66), m(0xb58a35)); add(new THREE.CylinderGeometry(.012, .012, .5, 5).rotateX(Math.PI / 2).translate(0, -.02, .52), dark);
    const strip = P => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); o.setIndex([0, 1, 2, 1, 3, 2]); o.computeVertexNormals(); return o; };
    this.wings = [-1, 1].map(s => { const a = new THREE.Group(), b = new THREE.Group(); a.position.set(s * .07, .05, -.05); b.position.x = s * .45; add(strip([[0, 0, -.14], [0, 0, .2], [s * .45, 0, -.2], [s * .45, 0, .2]]), blue, a); add(strip([[0, 0, -.2], [0, 0, .2], [s * .5, 0, -.02], [s * .42, 0, .18]]), dark, b); a.add(b); g.add(a); return [s, a, b]; });
    this.curve = new THREE.CatmullRomCurve3(PATH.map(([x, z], i) => new THREE.Vector3(x, level + (i > 9 ? 9 : i ? 1.5 + .5 * Math.sin(i * 2) : 5), z)), true); this.long = this.curve.getLength(); this.s = Math.random() * this.long; this.rest = 0; this.t = 0; this.p = new THREE.Vector3(); this.q = new THREE.Vector3(); g.name = 'Heron'; scene.add(g);
  }
  update(dt) {
    if (this.rest > 0) { this.rest -= dt; this.g.visible = false; return; } this.g.visible = true; this.t += dt; this.s += dt * 7.5; if (this.s > this.long) { this.s = 0; this.rest = 25 + Math.random() * 40; }
    const u = Math.min(.9999, this.s / this.long); this.curve.getPointAt(u, this.p); this.curve.getPointAt((u + .004) % 1, this.q); this.g.position.copy(this.p); const h = Math.atan2(this.p.x - this.q.x, this.p.z - this.q.z), d = Math.atan2(Math.sin(h - (this.h ?? h)), Math.cos(h - (this.h ?? h))); this.h = h; this.g.rotation.set(0, h, Math.max(-.5, Math.min(.5, dt ? d / dt * .5 : 0)), 'YXZ');
    const beat = Math.max(0, Math.sin(this.t * .7) + .45), f = Math.min(1, beat) * Math.sin(this.t * 13) * .55; for (const [s, a, b] of this.wings) { a.rotation.z = s * (.1 + f); b.rotation.z = s * (-.12 + f * .7); }
  }
}
