// Paper towel dispensers by the sinks: a black box with a sheet hanging out. O pulls one, O again dries your hands.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ask } from '../people/hands.js';
import { motor } from '../audio/tone.js';
const A = new THREE.Vector3(), PI = Math.PI;
// where on the plan, which way it faces, and the floor under it
const F1 = 2.47, F2 = 6.1, F3 = 10.2, F4 = 14.3, N = [0, -1], S = [0, 1], E = [-1, 0];
export const TOWELS = [[288.5, 839, N, F1], [288, 841.5, N, F2], [292.5, 841.96, N, F3], [288, 841.5, N, F4], [523, 311.91, S, F3], [58.8, 863.5, S, F3], [67, 863.5, S, F3], [92.26, 1000, E, F3], [92.26, 1005.5, E, F3], [92.5, 885.5, E, F4], [92.5, 891, E, F4], [92.5, 1000.5, E, F4], [92.5, 1006, E, F4]];
export class Towels {
  // o: indoors, player, acts, coffee (whatever you hold)
  constructor(o) {
    Object.assign(this, o); const I = this.indoors, std = (color, roughness, more = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide, ...more }); m.emissive.copy(m.color); I.glow.push(m); return m; }, parts = { shell: [], front: [], paper: [], mark: [] }, group = new THREE.Group(); group.name = 'Paper towels'; I.group.add(group); this.paper = std(0xf4f3ee, .95);
    const round = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
    const shell = new THREE.ExtrudeGeometry(round(.31, .37, .045), { depth: .17, bevelEnabled: true, bevelThickness: .018, bevelSize: .014, bevelSegments: 3, curveSegments: 6 }), front = new THREE.ShapeGeometry(round(.24, .3, .04), 6), sheet = new THREE.PlaneGeometry(.24, .085), mark = new THREE.PlaneGeometry(.07, .05);
    this.list = TOWELS.map(([x, y, n, f]) => {
      const [wx, wz] = I.world(x, y), g = new THREE.Object3D(); A.set(wx, I.D.base + f, wz); group.updateWorldMatrix(true, false); group.worldToLocal(A); g.position.copy(A); g.rotation.y = Math.atan2(n[0], n[1]); group.add(g); g.updateMatrix(); const put = (k, G, u, v, w, rx = 0) => parts[k].push((G.index ? G.toNonIndexed() : G.clone()).applyMatrix4(new THREE.Matrix4().makeRotationX(rx).setPosition(u, v, w)).applyMatrix4(g.matrix));
      put('shell', shell, 0, 1.36, .012); put('front', front, .012, 1.365, .2035); put('mark', mark, .012, 1.27, .205); put('paper', sheet, 0, 1.125, .12, -.25); return { g };
    });
    const mats = { shell: std(0x121315, .22), front: std(0x3b3d40, .3), paper: this.paper, mark: null }, c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 140; c.height = 100; q.fillStyle = '#3b3d40'; q.fillRect(0, 0, 140, 100); q.strokeStyle = q.fillStyle = '#e6e6e4'; q.lineWidth = 4; q.strokeRect(42, 14, 56, 56); q.fillRect(66, 24, 8, 22); q.beginPath(); q.moveTo(56, 44); q.lineTo(84, 44); q.lineTo(70, 62); q.fill(); for (const e of [-1, 1]) { q.beginPath(); q.moveTo(70 + e * 24, 58); q.lineTo(70 + e * 40, 50); q.lineTo(70 + e * 52, 88); q.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; mats.mark = new THREE.MeshStandardMaterial({ map: t, roughness: .4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .25 });
    for (const [k, L] of Object.entries(parts)) { const m = new THREE.Mesh(mergeGeometries(L), mats[k]); m.receiveShadow = true; group.add(m); }
    this.acts.add(p => this.near(p));
  }
  near(p) {
    if (this.player.pushing || this.coffee.held) return null; for (const { g } of this.list) { g.worldToLocal(A.set(p.x, p.y, p.z)); if (Math.abs(A.y) > .6 || A.z < .1 || A.z > 1.5 || Math.abs(A.x) > .8) continue; const n = [Math.sin(g.rotation.y + g.parent.parent.rotation.y), Math.cos(g.rotation.y + g.parent.parent.rotation.y)], at = o => g.localToWorld(o.set(0, 1.1, .13)); at(A); return { title: 'Paper towels', at: { x: A.x, y: A.y + .25, z: A.z }, actions: [{ label: 'Pull a paper towel', run: () => ask(this.player, { n, at }, () => this.pull()) }] }; } return null;
  }
  pull() { if (!this.coffee.free()) return this.coffee.full(); motor('paper', .45); const G = new THREE.PlaneGeometry(.24, .22, 6, 6), a = G.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, .014 * Math.sin(a.getX(i) * 38) + .012 * Math.sin(a.getY(i) * 31)); G.computeVertexNormals(); this.coffee.hold('towel', { mesh: new THREE.Mesh(G, this.paper), left: 1, item: { name: 'paper towel', bite: 'Dry hands.' } }); }
}
