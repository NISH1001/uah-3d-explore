// The traffic lights at Sparkman and Technology Drive as they are: dark bronze poles that run on above the arm, black heads with a wide black plate behind them, the street's name on the arm.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Kit } from '../places/town/outer.js';
import { zinc, board } from './roadlook.js';
let M; const looks = () => M ||= { bronze: zinc(0x3d342c, 'pole'), shell: new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: .95, envMapIntensity: .3 }), hood: new THREE.MeshStandardMaterial({ color: 0x101214, roughness: .6, side: THREE.DoubleSide }), base: new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: .95 }) };
// x, z: the pole; the arm runs along its own x axis to the furthest of `xs`, the lamps look to +z or -z (dir), all turned by ry; lamp: the three materials; name: what the sign says.
export function mast(scene, physics, y, [x, z, dir, xs, , ry = 0, sx], lamp, sign, name) {
  const L = looks(), K = new Kit(L), g = new THREE.Group(), s = Math.sign(xs[0]), end = s * (Math.max(...xs.map(Math.abs)) + .75); g.position.set(x, y, z); g.rotation.y = ry;
  K.tube(L.base, 0, -.3, 0, .42, .42, .36, 16); K.box(L.bronze, 0, .05, 0, .52, .04, .52); K.tube(L.bronze, 0, 0, 0, .175, .12, 8.7, 14); K.tube(L.bronze, 0, 8.7, 0, .13, .13, .05, 14); K.tube(L.bronze, 0, 6.2, 0, .19, .19, .5, 14);
  { const a = new THREE.CylinderGeometry(.062, .115, Math.abs(end), 10); a.rotateZ(-s * Math.PI / 2); a.translate(end / 2, 6.45, 0); K.put(L.bronze, a); }
  for (const X of xs) { K.box(L.shell, X, 5.72, dir * .2, .36, 1.18, .22); K.box(L.shell, X, 5.56, dir * .09, .84, 1.5, .03); K.box(L.bronze, X, 5.7, dir * .06, .06, 1.2, .05); ['red', 'yellow', 'green'].forEach((k, i) => { const o = new THREE.CircleGeometry(.148, 16); if (dir < 0) o.rotateY(Math.PI); o.translate(X, 6.68 - i * .38, dir * .315); K.put(lamp[k], o); const v = new THREE.CylinderGeometry(.17, .17, .2, 12, 1, true, -1.7, 3.4); v.rotateX(dir * Math.PI / 2); v.translate(X, 6.69 - i * .38, dir * .4); K.put(L.hood, v); }); }
  if (sx) { K.box(L.shell, sx, 5.76, dir * .14, .98, 1.18, .16); const o = new THREE.Mesh(new THREE.PlaneGeometry(.88, 1.08), sign); o.position.set(sx, 6.35, dir * .225); if (dir < 0) o.rotation.y = Math.PI; g.add(o); }
  if (name) { const w = 1.95, map = board(w, .44, '#0b6b46', (q, a, b, t) => { q.strokeStyle = '#e9ebe6'; q.lineWidth = .025; q.strokeRect(.03, .03, a - .06, b - .06); t(name, a / 2, b / 2 + .01, .27, '#f3f4f0', a - .16); }, 160), f = new THREE.Mesh(new THREE.PlaneGeometry(w, .44), new THREE.MeshStandardMaterial({ map, roughness: .6, side: THREE.DoubleSide })); f.position.set(s * 1.45, 6.5, dir * .13); if (dir < 0) f.rotation.y = Math.PI; g.add(f); }
  g.add(K.build()); g.traverse(m => { if (m.isMesh) m.castShadow = true; }); scene.add(g); physics.world.createCollider(RAPIER.ColliderDesc.cylinder(4.2, .18).setTranslation(x, y + 4.2, z)); return g;
}
