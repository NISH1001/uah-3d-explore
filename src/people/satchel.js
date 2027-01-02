// Token's leather side bag. It hangs across the body from the left shoulder to the right hip, comes along from the car, and is taken off at the desk:
// down on the table, laptop out, lid open. Before going home the same thing backwards.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { reach } from './hands.js';
import { deskPlace } from './say.js';
import { STAND } from '../places/campus/deskgear.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const W = .36, H = .265, D = .085, END = 6.2, LONG = 560, WHO = 'token';
// Where it hangs, as seen by the wearer (x right, y up, -z ahead), and which way its front looks. Where things lie at the desk: to the right, ahead, above the floor.
const HIP = { x: .165, y: .8, z: .135, turn: .82 }, BAG = { r: -.885, f: .7, y: .76 }, TOP = { r: -.63, f: .62, y: .761 + STAND.h, turn: STAND.turn }, STEP = .3;

const hide = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'); q.fillStyle = '#7a4524'; q.fillRect(0, 0, 256, 256); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 1500; i++) { q.fillStyle = `rgba(${r() < .5 ? '40,18,6' : '176,112,66'},${.03 + r() * .07})`; const a = r() * 256, b = r() * 256, w = 2 + r() * 16; q.beginPath(); q.ellipse(a, b, w, w * (.2 + r() * .6), r() * 3, 0, 6.3); q.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const code = () => { const c = document.createElement('canvas'); c.width = 384; c.height = 240; const q = c.getContext('2d'); q.fillStyle = '#12151c'; q.fillRect(0, 0, 384, 240); let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, C = ['#7fb4ff', '#c792ea', '#8fd18f', '#e6c07b', '#9aa4b2']; for (let i = 0; i < 17; i++) { let x = 14 + Math.floor(r() * 3) * 14; for (let k = 0; k < 1 + r() * 4; k++) { const w = 16 + r() * 60; q.fillStyle = C[Math.floor(r() * 5)]; q.fillRect(x, 12 + i * 13, w, 5); x += w + 8; if (x > 240) break; } } q.fillStyle = '#1b202b'; q.fillRect(270, 0, 114, 240); q.fillStyle = '#8fd18f'; for (let i = 0; i < 9; i++) q.fillRect(280, 16 + i * 22, 30 + r() * 60, 5); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

export class Satchel {
  get long() { return LONG; }
  // o: errands, player, scene, indoors
  constructor(o) {
    Object.assign(this, o); this.t = 0; this.way = 0; const std = (color, r, m = 0, more) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m, ...more }); this.m = { hide: std(0xffffff, .62, 0, { map: hide() }), dark: std(0x4a2813, .7), brass: std(0xb58a45, .35, .8), alu: std(0x9da1a6, .38, .7), keys: std(0x17181b, .7) };
  }
  // The bag: body, a flap over the front hinged at the back edge, two straps with buckles. Its front looks along +z.
  make() {
    const B = new THREE.Group(), add = (g, m, p = B) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; p.add(q); return q; }, box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), wall = .006;
    add(mergeGeometries([box(W, H, wall, 0, 0, D / 2), box(W, H + .012, wall, 0, .006, -D / 2), box(wall, H, D, W / 2 - wall / 2, 0, 0), box(wall, H, D, -W / 2 + wall / 2, 0, 0), box(W, wall, D, 0, -H / 2 + wall / 2, 0)]), this.m.hide); add(box(W - .02, .004, D - .008, 0, H / 2 - .06, 0), this.m.dark);
    const F = B.flap = new THREE.Group(); F.position.set(0, H / 2 + .012, -D / 2); B.add(F); add(mergeGeometries([box(W + .008, .006, D + .012, 0, 0, D / 2 + .003), box(W + .008, H * .66, .006, 0, -H * .33, D + .01)]), this.m.hide, F);
    add(mergeGeometries([-1, 1].flatMap(e => [box(.026, H * .8, .004, e * W * .27, -H * .4, D + .016), box(.026, .004, D, e * W * .27, .005, D / 2)])), this.m.dark, F); add(mergeGeometries([-1, 1].flatMap(e => [box(.036, .006, .006, e * W * .27, -H * .55, D + .02), box(.036, .006, .006, e * W * .27, -H * .67, D + .02), box(.006, .036, .006, e * W * .27 - .016, -H * .61, D + .02), box(.006, .036, .006, e * W * .27 + .016, -H * .61, D + .02)])), this.m.brass, F);
    add(mergeGeometries([-1, 1].map(e => new THREE.TorusGeometry(.016, .003, 6, 14).translate(e * W / 2, H / 2 + .004, 0))), this.m.brass); return B;
  }
  // The strap follows the clothes: at each point on its way the outermost skin of the trunk, a few millimetres further out.
  strap(p) {
    const P = [], g = p.g; g.updateWorldMatrix(true, true); p.rig.root.traverse(o => { if (!o.isSkinnedMesh || P.length) return; const a = o.geometry.attributes, N = o.skeleton.bones.map(b => b.name), v = V(); for (let i = 0; i < a.position.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (/^(hips|spine|thigh)/.test(N[a.skinIndex.getComponent(i, k)])) w += a.skinWeight.getComponent(i, k); if (w > .55) { v.fromBufferAttribute(a.position, i); P.push(v.x, v.y, v.z); } } });
    const X = -.105, seek = (x, y, s) => { for (let r = .022; r < .12; r += .016) { let b = null; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i] - x) < r && Math.abs(P[i + 1] - y) < r && (b === null || P[i + 2] * s > b * s)) b = P[i + 2]; if (b !== null) return b; } return 0; }; let top = 0; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i] - X) < .02) top = Math.max(top, P[i + 1]);
    const c = Math.cos(HIP.turn), s = Math.sin(HIP.turn), end = e => V(HIP.x + e * W / 2 * c, HIP.y + H / 2 + .015, HIP.z - e * W / 2 * s), [a, b] = [end(1), end(-1)].sort((p, q) => p.z - q.z), L = [a], n = 9;
    for (let i = 1; i < n; i++) { const t = i / n, x = a.x + (X - a.x) * t, y = a.y + (top - a.y) * t; L.push(V(x, y, seek(x, y, -1) - .009)); } L.push(V(X, top + .008, 0)); for (let i = n - 1; i > 0; i--) { const t = i / n, x = b.x + (X - b.x) * t, y = b.y + (top - b.y) * t; L.push(V(x, y, seek(x, y, 1) + .009)); } L.push(b);
    for (let k = 0; k < 2; k++) for (let i = 2; i < L.length - 2; i++) { if (i === n) continue; const z = (L[i - 1].z + L[i + 1].z) / 2; L[i].z = i < n ? Math.min(L[i].z, z) : Math.max(L[i].z, z); }
    return this.band(L, q => V(q.x * .35, Math.max(0, q.y - top + .06) * 3, q.z).normalize());
  }
  band(L, out, w = .034) {
    const C = new THREE.CatmullRomCurve3(L, false, 'centripetal'), n = 72, pos = [], uv = [], ix = []; for (let i = 0; i <= n; i++) { const q = C.getPoint(i / n), t = C.getTangent(i / n), o = out(q); o.addScaledVector(t, -o.dot(t)).normalize(); const s = V().crossVectors(t, o).multiplyScalar(w / 2); o.multiplyScalar(.0035); for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { pos.push(q.x + s.x * a + o.x * b, q.y + s.y * a + o.y * b, q.z + s.z * a + o.z * b); uv.push(a * .06 + .5, i / n * 4); } if (i < n) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; ix.push(a, b, a + 4, b, b + 4, a + 4); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, this.m.belt ||= Object.assign(this.m.dark.clone(), { side: THREE.DoubleSide })); m.castShadow = true; return m;
  }
  build(p) {
    this.p = p; p.satchel = this; const R = p.rig.bones.spine, q = R.p.clone().multiply(R.rest).invert(), rest = V(0, 1.044, 0), w = this.worn = new THREE.Group(), hang = this.hang = this.make(); hang.position.set(HIP.x, HIP.y, HIP.z); hang.rotation.y = HIP.turn; w.add(hang, this.strap(p)); w.quaternion.copy(q); w.position.copy(rest).negate().applyQuaternion(q); R.o.add(w);
    const B = this.bag = this.make(); B.add(this.band([V(-W / 2, H / 2, 0), V(-W / 2 - .03, H / 2 - .07, .02), V(-W / 2 - .02, -H / 2 + .03, .06), V(-W / 4, -H / 2 + .012, .085), V(W / 5, -H / 2 + .012, .09), V(W / 2 + .02, -H / 2 + .03, .07), V(W / 2 + .03, H / 2 - .07, .02), V(W / 2, H / 2, 0)], () => V(0, 1, .4).normalize())); B.visible = false; this.scene.add(B);
    const T = this.top = new THREE.Group(), base = new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(.325, .014, .225).translate(0, .007, 0)]), this.m.alu), keys = new THREE.Mesh(new THREE.BoxGeometry(.28, .001, .1).translate(0, .0146, -.03), this.m.keys), lid = this.lid = new THREE.Group(), back = new THREE.Mesh(new THREE.BoxGeometry(.325, .006, .215).translate(0, .003, .1075), this.m.alu), face = new THREE.Mesh(new THREE.PlaneGeometry(.305, .19).rotateX(Math.PI / 2).translate(0, -.0005, .11), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: code(), emissiveIntensity: .8, roughness: .3 })); face.geometry.attributes.uv.needsUpdate = true;
    lid.position.set(0, .0155, -.108); lid.add(back, face); this.face = face; T.add(base, keys, lid); T.traverse(o => o.isMesh && (o.castShadow = true)); T.visible = false; this.scene.add(T); this.show();
  }
  get down() { return this.t > 0; }
  // Where a thing at the desk is in the world: from the chair, to the right and ahead.
  spot(s, o, out = V()) { const c = Math.cos(s.h), n = Math.sin(s.h); return out.set(s.at[0] + c * o.r - n * o.f, s.y + o.y, s.at[1] - n * o.r - c * o.f); }
  by(s) { return Math.hypot(this.p.pos.x - s.at[0], this.p.pos.z - s.at[1]) < 1 && Math.abs(this.p.pos.y - s.y) < 1.2; }
  // Asked by the errand when it sits down: whether this is the desk where the bag comes off. The errand stays on its feet while anything is on the way (`way`).
  unload(s) { if (s?.own !== WHO || this.t >= END || !this.worn) return false; this.seat = s; this.way = 1; return true; }
  // And before leaving for good: true while it still has to be packed, or fetched first.
  pack(E) { if (!this.t || !this.seat) return false; if (this.day?.stays(E)) return true; if (!this.by(this.seat)) { if (!this.tried) { this.tried = true; const d = deskPlace(this.p); if (d && E.goTo(d, true)) return true; } this.tried = false; this.wear(); return false; } this.tried = false; this.way = -1; E.chair = null; E.kind = 'wait'; E.left = 60; E.pts = []; return true; }
  wear() { this.t = 0; this.way = 0; this.show(); }
  show() { const t = this.t; this.worn.visible = t < .9; this.bag.visible = t >= .9; this.top.visible = t > 2.9; }
  update(dt) {
    const p = this.p || this.errands.everyone.find(q => q.kind === WHO && q.rig); if (!p?.rig || p.coming) return; if (!this.p) this.build(p); this.hang.rotation.z = Math.sin(p.phase || 0) * .035 * Math.min(1, p.v || 0); if (!this.way) return;
    const s = this.seat, E = p.errand; if (!this.by(s) || this.way > 0 && E?.kind !== 'sit') { this.t = this.way > 0 ? 0 : END; this.way = 0; return this.show(); } if (this.way < 0 && E?.s > .02) return;      // up from the chair first
    p.h += Math.atan2(Math.sin(s.h - p.h), Math.cos(s.h - p.h)) * Math.min(1, dt * 14); p.g.rotation.y = p.h; this.t = clamp(this.t + dt * this.way, 0, END); const t = this.t; this.show();
    const B = this.bag, a = V(HIP.x, HIP.y, HIP.z).applyAxisAngle(V(0, 1, 0), p.h).add(p.pos), k = sm(.9, 2.3, t), z = this.spot(s, { ...BAG, y: BAG.y + H / 2 }); B.position.lerpVectors(a, z, k); B.position.y += Math.sin(k * Math.PI) * .22; const h0 = p.h + HIP.turn, h1 = s.h + Math.PI * .5 + .12; B.rotation.y = h0 + Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0)) * k; B.flap.rotation.x = -2.3 * (sm(2.3, 2.9, t) - sm(4.3, 5, t));
    const T = this.top, up = sm(2.9, 3.5, t), go = sm(3.4, 4.5, t), q = this.spot(s, TOP), from = z.clone(); from.y += up * .3 - .03; T.position.lerpVectors(from, q, go); T.position.y += Math.sin(go * Math.PI) * .05; T.rotation.order = 'YXZ'; const w0 = h1, w1 = s.h + TOP.turn; T.rotation.set((1 - go) * Math.PI / 2, w0 + Math.atan2(Math.sin(w1 - w0), Math.cos(w1 - w0)) * go, 0); this.lid.rotation.x = -1.88 * sm(4.6, 5.5, t); this.face.visible = t > 4.7;
    { const o = STEP * (sm(1, 1.9, t) - sm(5.3, 6.1, t)), c = Math.cos(s.h), n = Math.sin(s.h); p.g.position.x -= c * o; p.g.position.z += n * o; }      // one step to the left, where the bag goes
    this.arms(p, t, dt); if (this.t === (this.way > 0 ? END : 0)) { const w = this.way; this.way = 0; if (w < 0 && E?.kind === 'wait') E.home(); }
  }
  // The right hand lifts the strap over the head and sets the bag down, the left one takes the laptop out and opens it.
  arms(p, t, dt) {
    const R = p.rig, lean = .34 * (sm(1.5, 2.2, t) - sm(5.5, 6.1, t)); R.pose('spine', -lean, 0, .22 * (sm(1.2, 2, t) - sm(5.4, 6, t))); R.root.updateWorldMatrix(true, true);
    const at = (side, to, w) => { if (w <= .01) return; const S = R.bones['arm' + side].o.getWorldPosition(V()), d = to.clone().sub(S), L = .56; if (d.length() > L) to = S.add(d.setLength(L)); reach(R, side, to, w); }, chest = V(-.02, 1.27, -.17).applyAxisAngle(V(0, 1, 0), p.h).add(p.pos), top = this.bag.position.clone(); top.y += H / 2 + .02; at('R', chest.lerp(top, sm(.8, 1.1, t)), sm(.1, .7, t) - sm(2.4, 3, t)); const l = this.top.position.clone(); l.y += .03 + .2 * sm(4.5, 5.1, t) * (1 - sm(5.1, 5.5, t)); at('L', top.lerp(l, sm(2.7, 3, t)), sm(2.2, 2.8, t) - sm(5.5, 6.1, t));
  }
}
