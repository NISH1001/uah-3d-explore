// The inside of NSSTC: first-floor hallways, a few open rooms, and the doors. Laid out by tools/build_interior.py.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

const tex = (w, h, draw, repeat) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / repeat, 1 / repeat); } return t; };
const speck = (q, w, h, n, a) => { for (let i = 0; i < n; i++) { q.fillStyle = Math.random() < .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; q.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
// Tinted glass: nearly black from outside, and easy to see out through from inside.
export const TINT = new THREE.MeshStandardMaterial({ color: 0x0c1319, roughness: .05, metalness: .55, transparent: true, opacity: .9 });
const CLOSE = 7;   // seconds a door stays open once nobody is near

class Mesher {   // quads and boxes, gathered by material; what is solid also goes to the physics
  constructor() { this.b = {}; this.sv = []; this.si = []; this.solid = []; }
  quad(m, p, n, uv, solid = true) {
    const b = this.b[m] ||= { p: [], n: [], u: [], i: [] }, o = b.p.length / 3; for (const v of p) b.p.push(...v), b.n.push(...n); b.u.push(...uv.flat());
    const a = new THREE.Vector3(...p[1]).sub(new THREE.Vector3(...p[0])), c = new THREE.Vector3(...p[2]).sub(new THREE.Vector3(...p[0])), f = a.cross(c).dot(new THREE.Vector3(...n)) > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; b.i.push(...f.map(k => k + o));
    if (solid) { const s = this.sv.length / 3; for (const v of p) this.sv.push(...v); this.si.push(...f.map(k => k + s)); }
  }
  box(m, x, y, z, w, h, d, solid = false) {   // x, z centre; y underside
    const X = [x - w / 2, x + w / 2], Y = [y, y + h], Z = [z - d / 2, z + d / 2], P = (i, j, k) => [X[i], Y[j], Z[k]];
    if (solid) this.solid.push([X[0], Z[0], X[1], Z[1]]);
    for (const s of [0, 1]) { const e = s * 2 - 1;
      this.quad(m, [P(s, 0, 0), P(s, 0, 1), P(s, 1, 1), P(s, 1, 0)], [e, 0, 0], [[Z[0], Y[0]], [Z[1], Y[0]], [Z[1], Y[1]], [Z[0], Y[1]]], solid);
      this.quad(m, [P(0, 0, s), P(1, 0, s), P(1, 1, s), P(0, 1, s)], [0, 0, e], [[X[0], Y[0]], [X[1], Y[0]], [X[1], Y[1]], [X[0], Y[1]]], solid);
      this.quad(m, [P(0, s, 0), P(1, s, 0), P(1, s, 1), P(0, s, 1)], [0, e, 0], [[X[0], Z[0]], [X[1], Z[0]], [X[1], Z[1]], [X[0], Z[1]]], solid); }
  }
}

export class Inside {
  static async load(scene, physics) { return new Inside(await (await fetch('data/nsstc_inside.json')).json(), scene, physics); }
  constructor(D, scene, physics) {
    Object.assign(this, { D, physics, doors: [], glow: [] }); const [ox, oz, th] = D.origin, K = D.k, g = this.group = new THREE.Group(), M = new Mesher(); g.position.set(ox, D.base, oz); g.rotation.y = -th; scene.add(g);
    const X = x => (x - D.px[0]) * K, Z = y => (y - D.px[1]) * K, c = Math.cos(th), s = Math.sin(th); this.world = (x, y) => [ox + X(x) * c - Z(y) * s, oz + X(x) * s + Z(y) * c];
    const at = this.at = (x, y) => D.flat.find(r => x >= r[0] && x < r[2] && y >= r[1] && y < r[3]);
    for (const [x0, y0, x1, y1, f, h, k] of D.flat) {
      const a = X(x0), b = X(x1), e = Z(y0), d = Z(y1), uv = [[a, e], [b, e], [b, d], [a, d]];
      M.quad(k, [[a, f, e], [b, f, e], [b, f, d], [a, f, d]], [0, 1, 0], uv); M.quad('ceiling', [[a, h, e], [b, h, e], [b, h, d], [a, h, d]], [0, -1, 0], uv);
    }
    for (const [ax, w, p, q, lo, hi, side, kind] of D.segs) {
      const L = ax ? X : Z, T = ax ? Z : X, v = L(w), a = T(p), b = T(q), n = ax ? [side, 0, 0] : [0, 0, side], P = (t, y, o = 0) => ax ? [v + side * o, y, t] : [t, y, v + side * o];
      M.quad(kind === 'r' ? 'riser' : 'wall', [P(a, lo), P(b, lo), P(b, hi), P(a, hi)], n, [[a, lo], [b, lo], [b, hi], [a, hi]]);
      if (kind === 'w' && hi - lo > 2.3) M.quad('base', [P(a, lo, .012), P(b, lo, .012), P(b, lo + .1, .012), P(a, lo + .1, .012)], n, [[a, 0], [b, 0], [b, 1], [a, 1]], false);
    }
    // closed doors: frame, leaf, handle and a plain name plate without a name
    for (const [ax, w, p, wd, f, side] of D.doors) {
      const W = Math.min(wd * K, 1.9), v = (ax ? X : Z)(w), u = (ax ? Z : X)(p), B = (m, a, y, o, ww, h, d) => ax ? M.box(m, v + side * o, y, u + a, d, h, ww) : M.box(m, u + a, y, v + side * o, ww, h, d), two = W > 1.4, n = two ? 2 : 1;
      B('frame', 0, f, .02, W + .1, 2.19, .05); for (let i = 0; i < n; i++) { const lw = W / n - .03, o = two ? (i - .5) * W / 2 : 0, e = two ? (i ? -1 : 1) : 1; B(wd > 13 ? 'steel' : 'wood', o, f + .01, .045, lw, 2.11, .03); B('metal', o + e * (lw / 2 - .1), f + 1, .085, .12, .025, .05); }
      if (!two) B('plate', W / 2 + .2, f + 1.45, .012, .2, .15, .02);
    }
    // elevators, waiting for the upper floors
    this.lifts = []; for (const [x, y, ax, side, W, f] of [[53.5, 924, 0, 1, 1.15, 2.47], [78.5, 924, 0, 1, 1.15, 2.47], [409.5, 579, 1, 1, 1.15, 1.15], [409.5, 547, 1, 1, 2.3, 1.15]]) { const big = W > 2, T = big ? 2.55 : 2.12;
      const v = ax ? X(x) : Z(y), u = ax ? Z(y) : X(x), B = (m, a, h0, o, ww, h, d) => ax ? M.box(m, v + side * o, h0, u + a, d, h, ww) : M.box(m, u + a, h0, v + side * o, ww, h, d);
      B('metal', 0, f, .03, W + .24, T + .15, .06); if (!big) for (const e of [-1, 1]) B('lift', e * W / 4, f + .02, .07, W / 2 - .012, T, .03);
      else { for (const e of [0, 1]) B('steel', 0, f + .02 + e * T / 2, .07, W - .02, T / 2 - .012, .03); B('hazard', 0, f + T / 2 - .07, .09, W - .02, .18, .02); for (const e of [-1, 1]) { B('hazard', e * (W / 2 + .17), f, .1, .1, 1.1, .2); B('metal', e * W / 4, f + .55, .1, .5, .05, .05); } }   // the freight doors part up and down B('metal', W / 2 + .32, f + 1.02, .015, .13, .3, .03); B('lamp', W / 2 + .32, f + 1.16, .035, .04, .04, .02); this.lifts.push({ big, p: this.world(x, y), y: f + D.base });
    }
    // ceiling lights
    for (let y = 105; y < 1056; y += 12) for (let x = 45; x < 548; x += 12) { if ((Math.round((x - 45) / 12) + 2 * Math.round((y - 105) / 12)) % 5) continue; const r = at(x, y); if (!r || ![[-7, -4], [7, -4], [-7, 4], [7, 4]].every(([a, b]) => at(x + a, y + b)?.[5] === r[5]) || r[5] - r[4] < 2.3) continue; const a = X(x), b = Z(y), h = r[5] - .012; M.quad('lamp', [[a - .6, h, b - .3], [a + .6, h, b - .3], [a + .6, h, b + .3], [a - .6, h, b + .3]], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], false); }
    this.furnish(M, X, Z); this.pictures(g, X, Z);
    const plain = (color, r = .85, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, ...more }), map = (t, r) => plain(0xffffff, r, { map: t }), F = 2.4;
    const mats = {
      wall: map(tex(256, 256, (q, w, h) => { q.fillStyle = '#d9d4c7'; q.fillRect(0, 0, w, h); speck(q, w, h, 5000, .018); }, true, 2), .92), base: plain(0x3c3a37, .7), riser: plain(0x8e887c), frame: plain(0x5a564f, .6), wood: map(tex(128, 256, (q, w, h) => { q.fillStyle = '#8a5f38'; q.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { q.fillStyle = `rgba(${i % 2 ? '50,28,10' : '190,140,90'},.12)`; q.fillRect(Math.random() * w, 0, 1 + Math.random() * 3, h); } }, 1), .55), steel: plain(0x767c80, .5, { metalness: .3 }), metal: plain(0xa9adb0, .3, { metalness: .85 }), hazard: map(tex(64, 64, (q, w, h) => { q.fillStyle = '#e2b21c'; q.fillRect(0, 0, w, h); q.fillStyle = '#1b1b1b'; for (let i = -1; i < 2; i++) { q.beginPath(); q.moveTo(i * 64, 64); q.lineTo(i * 64 + 32, 64); q.lineTo(i * 64 + 96, 0); q.lineTo(i * 64 + 64, 0); q.fill(); } }, .3), .6), lift: plain(0xb9bdc0, .28, { metalness: .8 }), plate: plain(0x25486e, .5),
      tile: map(tex(512, 512, (q, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const l = 176 + ((i * 7 + j * 5) % 4) * 5; q.fillStyle = `rgb(${l},${l - 5},${l - 16})`; q.fillRect(i * 128, j * 128, 128, 128); } speck(q, w, h, 9000, .06); q.strokeStyle = '#8f8a7d'; q.lineWidth = 2; for (let i = 0; i <= 4; i++) { q.strokeRect(i * 128, -5, 0, 600); q.strokeRect(-5, i * 128, 600, 0); } }, F), .38),
      carpet: map(tex(256, 256, (q, w, h) => { q.fillStyle = '#4c5a6b'; q.fillRect(0, 0, w, h); speck(q, w, h, 16000, .09); }, 1.2), .98),
      ceiling: map(tex(256, 512, (q, w, h) => { q.fillStyle = '#e9e7df'; q.fillRect(0, 0, w, h); speck(q, w, h, 2600, .1); q.strokeStyle = '#c9c7bf'; q.lineWidth = 7; q.strokeRect(0, 0, w, h); }), .95),
      pane: plain(0xbfd6de, .05, { metalness: .1, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false }), lamp: plain(0xffffff, 1, { emissive: 0xfff6e4, emissiveIntensity: 2.6 }), table: plain(0x7a5a3c, .45), desk: plain(0xd8d5cc, .5), dark: plain(0x24272b, .6), chair: plain(0x2f4a68, .85), sofa: plain(0x37566f, .95), counter: plain(0x4a4c50, .35), cabinet: plain(0xb79a74, .6), leaf: plain(0x3d6b2f, .9), pot: plain(0x6d6a65, .8), screen: plain(0x0c1118, .2, { emissive: 0x2b62a8, emissiveIntensity: .5 }), white: plain(0xf4f4f0, .3) };
    mats.ceiling.map.wrapS = mats.ceiling.map.wrapT = THREE.RepeatWrapping; mats.ceiling.map.repeat.set(1 / .61, 1 / 1.22);
    for (const [k, b] of Object.entries(M.b)) {
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); G.setIndex(b.i);
      const m = mats[k]; if (!['lamp', 'screen', 'pane'].includes(k)) { m.emissive.copy(m.color); m.emissiveMap = m.map; this.glow.push(m); } const o = new THREE.Mesh(G, m); o.receiveShadow = true; o.castShadow = k === 'ceiling'; o.name = k; g.add(o);
    }
    { const L = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 6), mats.leaf, this.plants.length * 16), o = new THREE.Object3D(); mats.leaf.emissive.copy(mats.leaf.color); this.glow.push(mats.leaf); this.plants.forEach(([x, y, z], n) => { for (let i = 0; i < 16; i++) { const a = i * 2.4 + n, t = .25 + (i % 4) * .2; o.position.set(x + Math.cos(a) * t * .26, y + .16 + (i / 16) * .62, z + Math.sin(a) * t * .26); o.rotation.set(Math.sin(a) * t, -a, -Math.cos(a) * .2 - t * .9); o.scale.set(.055, .27, .02); o.updateMatrix(); L.setMatrixAt(n * 16 + i, o.matrix); } }); L.computeBoundingSphere(); g.add(L); }
    g.updateMatrixWorld(true); const v = new THREE.Vector3(), V = new Float32Array(M.sv.length); for (let i = 0; i < M.sv.length; i += 3) v.fromArray(M.sv, i).applyMatrix4(g.matrixWorld).toArray(V, i);
    physics.world.createCollider(RAPIER.ColliderDesc.trimesh(V, new Uint32Array(M.si)).setFriction(.8));
    // doors that open. yaw 0: the doorway runs along x
    const add = (x, z, yaw, y, W, h, style, more = {}) => this.addDoor(x, z, yaw, y + D.base, W, h, style, mats, scene, more);
    for (const w of D.ways) { const [x0, y0, x1, y1] = w.r, ax = x1 - x0 < y1 - y0, p = this.world((x0 + x1) / 2, (y0 + y1) / 2); add(p[0], p[1], -th + (ax ? Math.PI / 2 : 0), w.f, (ax ? y1 - y0 : x1 - x0) * K - .02, 2.13, w.style); }
    for (const e of [-.975, .975]) add(-115.725 + e + .089, -137.07 + (-115.725 + 160.36) * .0288 + e * .0288 - 3.1, -th, 2.54, 1.84, 2.06, 'glass', { name: 'front' });
    add(-82.5, -186.15, Math.PI / 2, 1.17, 1.8, 2.1, 'glass', { name: 'back', card: true }); add(-106.84, -198, Math.PI / 2, 1.15, 3.4, 3.0, 'roll', { name: 'slope', card: true, wide: 1.2 }); add(-76.4, -191.27, 0, 1.15, 1.03, 2.14, 'steel', { name: 'exit', out: [0, 1] });
    this.solid = M.solid; this.plan(); this.badgeZ = this.badge.position.z; this.light(.5);
  }
  furnish(M, X, Z) {
    const F = 2.47, B = 1.15, box = (m, x, y, z, w, h, d, solid) => M.box(m, X(x), y, Z(z), w, h, d, solid);
    this.seats = []; const chair = (x, z, r, f, desk) => { if (desk) this.seats.push({ at: this.world(x, z), y: f + this.D.base, h: r + Math.PI - this.D.origin[2] }); const a = X(x), b = Z(z), s = Math.sin(r), c = Math.cos(r); M.solid.push([a - .24, b - .24, a + .24, b + .24]); M.box('chair', a, f + .43, b, .48, .08, .48); M.box('chair', a - s * .22, f + .55, b - c * .22, Math.abs(c) > .5 ? .46 : .06, .42, Math.abs(c) > .5 ? .06 : .46); M.box('dark', a, f, b, .07, .43, .07); M.box('dark', a, f, b, .5, .04, .5); };
    const table = (x, z, w, d, f, n, along) => { box('table', x, f + .7, z, w, .05, d); M.box('dark', X(x), f, Z(z), w * .7, .7, d * .5, true); const L = along ? d : w; for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const t = ((i + .5) / n - .5) * L / .0985, o = e * ((along ? w : d) / 2 + .32) / .0985; along ? chair(x + o, z + t, e > 0 ? -Math.PI / 2 : Math.PI / 2, f) : chair(x + t, z + o, e > 0 ? Math.PI : 0, f); } };
    const plant = (x, z, f) => { box('pot', x, f, z, .36, .4, .36, true); (this.plants ||= []).push([X(x), f + .4, Z(z)]); };
    table(153, 905, 1.7, 7.2, F, 8, true); box('screen', 153, F + 1.05, 851.3, 2.2, 1.2, .05); box('white', 185.9, F + .95, 905, .03, 1.2, 3.2);
    table(343, 938, 1.6, 4.4, F, 5, true); box('screen', 343, F + 1.05, 901.8, 1.7, .95, .05);
    for (const [x, z] of [[398, 782], [434, 782], [470, 782], [398, 815], [434, 815], [470, 815], [228, 655], [262, 655], [296, 655]]) { box('desk', x, F + .7, z, 2.4, .04, 1.5); M.box('desk', X(x), F, Z(z), 2.2, .7, .06, true); box('dark', x, F + .74, z, 2.3, .38, .03); for (const [a, e] of [[-5.5, -1], [5.5, -1], [-5.5, 1], [5.5, 1]]) { chair(x + a, z + e * 11, e > 0 ? Math.PI : 0, F, 1); box('screen', x + a, F + .82, z + e * 2.6, .55, .33, .03); } }
    box('white', 439, F + .95, 761.4, 4, 1.2, .03); box('white', 262, F + .95, 637.4, 3.4, 1.2, .03); table(364, 643.5, 1.9, .8, F, 3, false);
    box('table', 421, F + .42, 640, .9, .04, .9); box('dark', 421, F, 640, .5, .42, .5, true); chair(421, 631, 0, F); chair(429, 641, -Math.PI / 2, F); chair(413, 641, Math.PI / 2, F);
    box('cabinet', 296.5, F, 822, .62, .88, 2.9, true); box('counter', 296.4, F + .88, 822, .66, .04, 2.95); box('cabinet', 298, F + 1.45, 822, .34, .7, 2.9); box('white', 296.5, F, 806.8, .7, 1.75, .5, true); table(262, 816, 1.5, .85, F, 2, false); box('dark', 296.8, F + .92, 829, .3, .32, .22);
    // reception: a glazed room straight ahead of the front doors, with a counter through the glass and a slot to pass things
    const GF = 1024, GW = 117.9, wide = (188 - GW) * .0985, mx = (188 + GW) / 2, SLOT = 146, g0 = F + 1.08, top = 5 - g0;
    box('cabinet', mx, F, GF, wide, 1.02, .1, true); box('counter', mx, F + 1.02, GF, wide, .05, .62, true); for (const z of [971.5, 988.5, 1006, 1023.6]) box('dark', GW, F, z, .06, 2.53, .06); box('dark', GW, F, 997.5, .05, .1, 5.2, true); box('dark', GW, F + 2.1, 997.5, .05, .05, 5.2);
    const gx = (a, b, y, h) => M.box('pane', (X(a) + X(b)) / 2, y, Z(GF), X(b) - X(a), h, .02, true), S0 = SLOT - 2.6, S1 = SLOT + 2.6;   // the slot is half a metre wide and 14 cm high
    gx(GW, S0, F + 1.07, top); gx(S1, 188, F + 1.07, top); gx(S0, S1, F + 1.21, top - .13); M.box('pane', X(GW), F + .1, (Z(971) + Z(GF)) / 2, .02, 2.43, Z(GF) - Z(971), true);
    for (const x of [GW, S0, S1, 167, 187.6]) box('dark', x, F + 1.07, GF, .04, top, .05); box('dark', SLOT, F + 1.2, GF, .52, .03, .05); box('dark', mx, 4.96, GF, wide, .04, .06);
    for (let a = 0; a < 7; a++) box('metal', SLOT, F + 1.5 + a * .025, GF, .26 - Math.abs(a - 3) * .05, .01, .045);   // speaking vent
    box('desk', SLOT, F + .72, 1017.2, 2.6, .04, .75); box('cabinet', SLOT - 11, F, 1017.2, .45, .72, .7, true); box('cabinet', SLOT + 11, F, 1017.2, .45, .72, .7, true);
    box('dark', SLOT + 5, F + .76, 1017.5, .22, .02, .2); box('dark', SLOT + 5, F + .78, 1017.8, .05, .16, .04); box('dark', SLOT + 5, F + .92, 1017.8, .58, .36, .03); M.box('screen', X(SLOT + 5), F + .94, Z(1017.8) - .02, .54, .32, .01); box('dark', SLOT + 5, F + .76, 1013.8, .42, .02, .14); box('dark', SLOT + 8.6, F + .76, 1013.8, .06, .03, .1); box('white', SLOT - 5, F + .76, 1016, .22, .02, .3);
    chair(SLOT + 3, 1008, Math.PI, F); box('cabinet', 183.5, F, 990, .5, 1.3, 2.4, true); box('table', 135, F + .42, 985, .9, .04, .9); box('dark', 135, F, 985, .5, .42, .5, true);
    box('sofa', 171, F + .06, 1052, 1.75, .36, .78, true); box('sofa', 171, F + .4, 1055.2, 1.75, .48, .2, true); for (const e of [-1, 1]) { box('sofa', 171 + e * 8.2, F + .4, 1052, .17, .22, .78, true); box('sofa', 171 + e * 3.7, F + .42, 1051, .7, .07, .56); box('dark', 171 + e * 7.5, F, 1052, .06, .06, .6); } this.desk = { at: this.world(SLOT, 1029.5), y: F + .02 };
    { const b = this.badge = new THREE.Mesh(new THREE.BoxGeometry(.09, .008, .13), new THREE.MeshStandardMaterial({ color: 0x2b6cb8, emissive: 0x2b6cb8, emissiveIntensity: .3 })); b.position.set(X(SLOT), F + 1.076, Z(GF) - .16); this.group.add(b); }
    for (const p of [[122, 975], [184.5, 975], [186.5, 1052], [99, 972], [428, 670], [210, 640]]) plant(...p, F); plant(366, 525, B); plant(518, 101 + 3, B); plant(546, 412, B);
    for (const z of [160, 200, 240]) { box('desk', 272, B + .88, z, 3.6, .05, .9); M.box('steel', X(272), B, Z(z), 3.4, .88, .75, true); box('dark', 262, B + .93, z, .5, .45, .4); box('screen', 282, B + .98, z, .5, .34, .04); box('metal', 272, B + .93, z, .3, .6, .3); }
    box('cabinet', 517, B, 461, .8, .9, .55, true); box('counter', 517, B + .9, 461, .84, .04, .6); box('dark', 516, B + .94, 461.5, .3, .38, .3);
    this.lab(M, X, Z, box, chair, table, plant, B);
    for (const [x, z, f] of [[250, 1040.4, F], [507, 700, F], [326, 404.9, B]]) box('metal', x, f + .85, z, .5, .35, .3);
  }
  // The two big shared rooms of the back wing: desks in groups with people around them, and the high bay with its benches.
  lab(M, X, Z, box, chair, table, plant, B) {
    for (const [x, z] of [[361, 180], [399, 180], [361, 216], [399, 216], [361, 252], [399, 252]]) { box('desk', x, B + .7, z, 2.4, .04, 1.5); M.box('desk', X(x), B, Z(z), 2.2, .7, .06, true); box('dark', x, B + .74, z, 2.3, .38, .03); for (const [a, e] of [[-5.5, -1], [5.5, -1], [-5.5, 1], [5.5, 1]]) { chair(x + a, z + e * 11, e > 0 ? Math.PI : 0, B, 1); box('screen', x + a, B + .82, z + e * 2.6, .55, .33, .03); box('dark', x + a, B + .74, z + e * 5.6, .4, .015, .13); } }
    box('white', 422.6, B + .95, 215, .03, 1.2, 4.2); box('screen', 378, B + 1.0, 128.5, 2.4, 1.3, .05); table(385, 146, 2.8, 1.1, B, 4, false); plant(338, 281, B); plant(418, 133, B); box('cabinet', 341, B, 134, .9, 1.1, .5, true);
    for (const x of [252, 280]) { box('counter', x, B + .88, 420, 2.0, .05, .9); M.box('steel', X(x), B, Z(420), 1.9, .88, .8, true); box('metal', x - 5, B + .93, 420, .45, .35, .4); box('screen', x + 5, B + .95, 419, .5, .34, .04); box('dark', x + 5, B + .93, 422, .4, .015, .13); }
    for (const z of [404, 434, 474]) for (const y of [0, .62, 1.24]) { box('steel', 299.5, B + y, z, .55, .05, 1.8, y === 0); box(y ? 'cabinet' : 'hazard', 299.5, B + y + .05, z - 4, .4, .38, .5); box('white', 299.5, B + y + .05, z + 4, .4, .3, .6); }
    box('cabinet', 246, B, 476, 1.2, .9, 1.1, true); box('cabinet', 260, B, 477, 1.0, .7, .9, true); box('cabinet', 246, B + .9, 476, .8, .6, .8); box('hazard', 268, B + .01, 440, 5.2, .01, .08); box('hazard', 268, B + .01, 464, 5.2, .01, .08);
    // a radar dish on a stand, in for repair
    box('steel', 270, B, 452, 1.1, .12, 1.1, true); box('steel', 270, B, 452, .24, 1.5, .24, true); { const pts = []; for (let i = 0; i <= 14; i++) { const r = i / 14 * 1.05; pts.push(new THREE.Vector2(Math.max(r, .001), r * r * .28)); } const m = new THREE.MeshStandardMaterial({ color: 0xdfe1df, roughness: .5, side: THREE.DoubleSide, emissive: 0xdfe1df }), d = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), m), a = new THREE.Mesh(new THREE.CylinderGeometry(.02, .05, .62, 10), m); a.position.y = .4; d.add(a); d.position.set(X(270), B + 1.75, Z(452)); d.rotation.set(.75, 0, .5); d.castShadow = true; this.group.add(d); this.glow.push(m); }
  }
  pictures(g, X, Z) {   // drawn here, so there is nothing to license: storms, rain maps, star fields and the way-finding signs
    const wall = (t, w, h, x, y, yy, n, lit = .25) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: lit })); o.position.set(X(x) + n[0] * .03, yy, Z(y) + n[1] * .03); o.rotation.y = Math.atan2(n[0], n[1]); g.add(o); return o; };
    const art = k => tex(384, 256, (q, w, h) => { const R = Math.random; q.fillStyle = ['#0a1c33', '#10263a', '#05060d'][k]; q.fillRect(0, 0, w, h);
      if (k === 0) for (let i = 0; i < 900; i++) { const a = i * .045 + (i % 2) * Math.PI, r = 6 + i * .16; q.fillStyle = `rgba(240,246,255,${.35 - i * .0003})`; q.beginPath(); q.arc(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r * .72, 3 + R() * 7, 0, 7); q.fill(); }
      if (k === 1) for (let i = 0; i < 46; i++) { const x = R() * w, y = R() * h, r = 12 + R() * 34; for (const [c, e] of [['#1d8f3c', 1], ['#e8d22a', .62], ['#e0542a', .34], ['#c2189a', .14]]) { q.globalAlpha = .55; q.fillStyle = c; q.beginPath(); q.ellipse(x, y, r * e, r * e * .6, .6, 0, 7); q.fill(); } q.globalAlpha = 1; }
      if (k === 2) { for (let i = 0; i < 500; i++) { q.fillStyle = `rgba(255,${220 + R() * 35},${190 + R() * 65},${R()})`; q.fillRect(R() * w, R() * h, 1 + R() * 1.6, 1 + R() * 1.6); } const G = q.createRadialGradient(w * .55, h * .5, 4, w * .55, h * .5, 120); G.addColorStop(0, '#ffd9a0cc'); G.addColorStop(.3, '#b04a8a66'); G.addColorStop(1, '#0000'); q.fillStyle = G; q.fillRect(0, 0, w, h); }
      q.strokeStyle = '#14161a'; q.lineWidth = 12; q.strokeRect(0, 0, w, h); });
    const arts = [0, 1, 2, 0, 1, 2].map(art); let k = 0;
    for (const [ax, w, p, q, lo, hi, side, kind] of this.D.segs) { if (kind !== 'w' || hi - lo < 2.3 || q - p < 30) continue; const busy = this.D.doors.filter(d => d[0] === ax && Math.abs(d[1] - w) < 4).map(d => [d[2], d[3] / 2 + 3]); for (let t = p + 14; t < q - 12; t += 42) if (busy.every(([c, r]) => Math.abs(c - t) > r + 9) && !this.D.ways.some(o => { const c = [(o.r[0] + o.r[2]) / 2, (o.r[1] + o.r[3]) / 2]; return Math.abs(c[ax ? 0 : 1] - w) < 6 && Math.abs(c[ax ? 1 : 0] - t) < 22; })) { const x = ax ? w : t, y = ax ? t : w; if (x > 38 && x < 98 && y > 918 && y < 930 || x > 435 && x < 445 || y > 1050 || x < 312 && x > 234 && y < 280 || x === 409.5 || x === 436) continue; wall(arts[k++ % 6], 1.3, .87, x, y, lo + 1.6, ax ? [side, 0] : [0, side]); } }
    const sign = (s, bg = '#25486e') => tex(512, 128, (q, w, h) => { q.fillStyle = bg; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; q.font = '700 64px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(s, w / 2, h / 2 + 4, w - 30); });
    wall(sign('Elevators  <'), 1.2, .26, 117.5, 966, 4.66, [-1, 0]); wall(sign('Elevators'), .9, .2, 66, 924, 4.84, [0, 1]); wall(sign('Reception', '#1d2329'), 1.5, .36, 160, 1024.4, 4.66, [0, 1]); wall(sign('Loading dock'), 1.3, .2, 362, 516, 3.72, [1, 0]); wall(sign('Stairs'), .6, .15, 386, 675, 4.86, [0, -1]); wall(sign('Elevator'), .8, .2, 409.5, 579, 3.68, [1, 0]); wall(sign('Freight elevator', '#6b4a10'), 1.5, .2, 409.5, 547, 3.85, [1, 0]); wall(sign('Restroom'), .7, .17, 96, 882, 4.4, [1, 0]); wall(sign('Restroom'), .7, .17, 96, 1004, 4.4, [1, 0]); wall(sign('Stairs'), .6, .15, 96, 836.5, 4.4, [1, 0]);
    wall(sign('EXIT', '#b3141b'), .5, .16, 519.8, 505, 3.5, [0, -1], 1.2); wall(sign('EXIT', '#b3141b'), .5, .16, 544.7, 464, 3.5, [0, -1], 1.2); wall(sign('EXIT', '#b3141b'), .5, .16, 436, 570, 3.6, [-1, 0], 1.2);
  }
  addDoor(x, z, yaw, y, W, h, style, mats, scene, more) {
    if (style === 'roll') return this.addRoll(x, z, yaw, y, W, h, scene, more); const two = W > 1.4, n = two ? 2 : 1, lw = W / n - .012, d = { x, z, y, yaw, open: 0, want: 0, left: 0, leaves: [], style, ...more }, w = this.physics.world;
    for (let i = 0; i < n; i++) {
      const s = i ? -1 : 1, p = new THREE.Group(), hx = -s * W / 2, box = (m, a, b, ww, hh, t, o = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, t), m); q.position.set(s * a, b, o); q.castShadow = m !== this.pane; q.receiveShadow = true; p.add(q); return q; };
      p.position.set(x + Math.cos(yaw) * hx, y, z - Math.sin(yaw) * hx); p.rotation.y = yaw;
      if (style === 'glass') { this.pane ||= TINT; const f = mats.dark; box(this.pane, lw / 2, h / 2, lw - .1, h - .2, .02); for (const a of [.035, lw - .035]) box(f, a, h / 2, .07, h, .05); for (const b of [.12, h - .05]) box(f, lw / 2, b, lw, b < 1 ? .24 : .1, .05); for (const o of [-.07, .07]) box(mats.metal, lw - .13, 1.05, .03, .7, .03, o); }
      else { box(style === 'wood' ? mats.wood : mats.steel, lw / 2, h / 2 + .005, lw, h - .01, .045); for (const o of [-1, 1]) { if (style === 'steel') { box(mats.dark, lw - .28, 1.5, .16, .7, .01, o * .025); if (d.out) box(mats.metal, lw / 2, 1.0, lw * .8, .06, .05, -.05); } box(mats.metal, lw - .1, 1.02, .13, .03, .04, o * .05); } }
      const b = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.position.x, y, p.position.z).setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) })); w.createCollider(RAPIER.ColliderDesc.cuboid(lw / 2, h / 2, .03).setTranslation(s * lw / 2, h / 2, 0), b); scene.add(p); d.leaves.push({ p, b, s });
    }
    if (d.out) { const t = tex(256, 128, (q, w, h) => { q.fillStyle = '#f2f2ee'; q.fillRect(0, 0, w, h); q.fillStyle = '#b3141b'; q.font = '800 46px Arial'; q.textAlign = 'center'; q.fillText('EXIT ONLY', w / 2, 80); }), o = new THREE.Mesh(new THREE.PlaneGeometry(.5, .25), new THREE.MeshStandardMaterial({ map: t })); o.position.set(lw * .42, 1.55, .035); d.leaves[0].p.add(o); }
    this.doors.push(d);
  }
  // The loading door: ribbed steel that rolls up into the drum above it.
  addRoll(x, z, yaw, y, W, h, scene, more) {
    const ribs = tex(32, 512, (q, w, H) => { for (let i = 0; i < 32; i++) { const G = q.createLinearGradient(0, i * 16, 0, i * 16 + 16); G.addColorStop(0, '#8d949a'); G.addColorStop(.35, '#d3d7d9'); G.addColorStop(.85, '#b2b7bb'); G.addColorStop(1, '#5b6166'); q.fillStyle = G; q.fillRect(0, i * 16, w, 16); } }), geo = new THREE.BoxGeometry(W, h, .05), p = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: ribs, roughness: .5, metalness: .35 })); geo.translate(0, -h / 2, 0); p.position.set(x, y + h, z); p.rotation.y = yaw; p.castShadow = p.receiveShadow = true; scene.add(p);
    const b = this.physics.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y + h / 2, z).setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) })); this.physics.world.createCollider(RAPIER.ColliderDesc.cuboid(W / 2, h / 2, .03), b);
    this.doors.push({ x, z, y, yaw, open: 0, want: 0, left: 0, leaves: [], style: 'roll', roll: { p, b, h, map: ribs }, ...more });
  }
  light(exposure) { for (const m of this.glow) m.emissiveIntensity = .27 * .5 / exposure; }
  near(p, r = 2.1) { let b = null, e = r; for (const d of this.doors) { const q = Math.hypot(p.x - d.x, p.z - d.z) - (d.wide || 0); if (q < e && Math.abs(p.y - d.y) < 1.5) { e = q; b = d; } } return b; }
  side(d, p) { return Math.sign((p.x - d.x) * Math.sin(d.yaw) + (p.z - d.z) * Math.cos(d.yaw)) || 1; }
  locked(d, p) { return d.out && !d.want && (p.x - d.x) * d.out[0] + (p.z - d.z) * d.out[1] > 0; }
  atDesk(p) { return Math.hypot(p.x - this.desk.at[0], p.z - this.desk.at[1]) < 1.1 && Math.abs(p.y - this.desk.y - this.D.base) < 1; }
  use(p) { if (this.atDesk(p)) { this.taken = !this.taken; this.slide = 1; return true; } const d = this.near(p); if (!d || this.locked(d, p)) return false; if (d.want) d.want = 0; else { d.want = this.side(d, p); d.left = CLOSE; } return true; }
  hint(p) {
    if (Math.hypot(p.x + 107.2, p.z + 230.6) < 1.8 && p.y > 4) return 'Badge only: the second floor is not open yet';
    if (this.atDesk(p)) return this.taken ? 'Visitor badge on. O  hand it back' : 'Reception. O  take a visitor badge from the slot';
    const d = this.near(p); if (d) return this.locked(d, p) ? 'Exit only: this door opens from the inside' : d.want ? 'O  close door' : d.roll ? 'Loading bay. O  tap badge and roll the door up' : d.card ? 'O  tap badge and open' : 'O  open door';
    const l = this.lifts.find(l => Math.hypot(p.x - l.p[0], p.z - l.p[1]) < 1.7 && Math.abs(p.y - l.y) < 1.5); return l ? `${l.big ? 'Freight elevator' : 'Elevator'}: the upper floors are not built yet` : '';
  }
  // ---- finding a way through the building, for the people who work here: a coarse grid over the plan
  toPlan(x, z) { const [ox, oz, th] = this.D.origin, c = Math.cos(th), s = Math.sin(th), a = x - ox, b = z - oz, K = this.D.k; return [(a * c + b * s) / K + this.D.px[0], (b * c - a * s) / K + this.D.px[1]]; }
  room(x, z) { return this.at(...this.toPlan(x, z)); }
  plan() {
    const C = this.cell = 3, W = this.nw = 200, H = this.nh = 366, ok = this.ok = new Uint8Array(W * H), K = this.D.k, [px, py] = this.D.px, r = 2.4; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i + .5) * C, y = (j + .5) * C; if ([[-r, -r], [r, -r], [-r, r], [r, r]].every(([a, b]) => this.at(x + a, y + b))) ok[j * W + i] = 1; }
    for (const [x0, z0, x1, z1] of this.solid) { const m = 2.2, a = Math.ceil((x0 / K + px - m) / C - .5), b = Math.floor((x1 / K + px + m) / C - .5), c = Math.ceil((z0 / K + py - m) / C - .5), d = Math.floor((z1 / K + py + m) / C - .5); for (let j = Math.max(0, c); j <= Math.min(H - 1, d); j++) for (let i = Math.max(0, a); i <= Math.min(W - 1, b); i++) ok[j * W + i] = 0; }
    const w = (x, y) => this.world(x, y); this.gates = { front: { y: 2.47, in: [w(147, 1062), w(147, 1050)], out: [w(127.5, 1062), w(127.5, 1050)] }, back: { y: 1.15, in: [[-81, -185.7], w(438, 571.5), w(428, 571.5)], out: [[-81, -186.6], w(438, 566.5), w(428, 566.5)] } };
  }
  free(x, y) { const i = Math.floor(x / this.cell), j = Math.floor(y / this.cell); return i >= 0 && j >= 0 && i < this.nw && j < this.nh && this.ok[j * this.nw + i] === 1; }
  open_(a, b) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.4); for (let i = 0; i <= n; i++) if (!this.free(a[0] + (b[0] - a[0]) * i / (n || 1), a[1] + (b[1] - a[1]) * i / (n || 1))) return false; return true; }
  spot(x, y) { const C = this.cell; let b = null, m = 1e9; for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const X = (Math.floor(x / C) + i + .5) * C, Y = (Math.floor(y / C) + j + .5) * C, d = Math.hypot(X - x, Y - y); if (d < m && this.free(X, Y)) { m = d; b = [X, Y]; } } return b; }
  // World points from one world point to another, or null when there is no way.
  way(from, to) {
    const C = this.cell, W = this.nw, a = this.spot(...this.toPlan(...from)), b = this.spot(...this.toPlan(...to)); if (!a || !b) return null; const id = p => Math.floor(p[1] / C) * W + Math.floor(p[0] / C), s = id(a), e = id(b), g = new Float32Array(W * this.nh).fill(1e9), par = new Int32Array(W * this.nh).fill(-1), q = [[], [], []], ex = e % W, ey = Math.floor(e / W);
    const heap = []; const push = (f, i) => { let k = heap.push([f, i]) - 1; while (k) { const u = (k - 1) >> 1; if (heap[u][0] <= heap[k][0]) break; [heap[u], heap[k]] = [heap[k], heap[u]]; k = u; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[k][0] <= heap[c][0]) break; [heap[c], heap[k]] = [heap[k], heap[c]]; k = c; } } return t; };
    g[s] = 0; push(0, s); while (heap.length) { const [, i] = pop(); if (i === e) break; const x = i % W, y = Math.floor(i / W); for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v) continue; const k = i + v * W + u; if (!this.ok[k] || (u && v && (!this.ok[i + u] || !this.ok[i + v * W]))) continue; const tight = !this.ok[k - 1] || !this.ok[k + 1] || !this.ok[k - W] || !this.ok[k + W], n = g[i] + (u && v ? 1.414 : 1) * (tight ? 1.7 : 1); if (n < g[k] - 1e-4) { g[k] = n; par[k] = i; push(n + Math.hypot(x + u - ex, y + v - ey), k); } } }
    if (g[e] > 1e8) return null; const cells = []; for (let i = e; i >= 0; i = par[i]) cells.push([(i % W + .5) * C, (Math.floor(i / W) + .5) * C]); cells.reverse(); const out = [cells[0]]; let i = 0; while (i < cells.length - 1) { let j = Math.min(cells.length - 1, i + 30); while (j > i + 1 && !this.open_(cells[i], cells[j])) j--; out.push(cells[j]); i = j; } return out.map(([x, y]) => this.world(x, y));
  }
  // How far the camera may trail behind before it would leave the room, through a wall or the ceiling.
  boom(eye, back, side, d) { const r0 = this.room(eye.x, eye.z), B = this.D.base; if (!r0 || eye.y > B + r0[5] || eye.y < B + r0[4]) return d; for (let t = 0; t <= d; t += .08) { const x = eye.x + back.x * t + side.x, y = eye.y + back.y * t + side.y, z = eye.z + back.z * t + side.z, r = this.room(x + back.x * .12, z + back.z * .12); if (!r || y > B + r[5] - .16 || y < B + r[4] + .12) return Math.max(0, t - .1); } return d; }
  within(x, z) { const [ox, oz, th] = this.D.origin, c = Math.cos(th), s = Math.sin(th), a = x - ox, b = z - oz, K = this.D.k; return !!this.at((a * c + b * s) / K + this.D.px[0], (b * c - a * s) / K + this.D.px[1]); }
  view(camera, dt) { const want = this.within(camera.position.x, camera.position.z) && camera.position.y < 6 ? .38 : .9; TINT.opacity += (want - TINT.opacity) * (1 - Math.exp(-6 * dt)); }
  step(h, player) {
    const P = player.cur; this.group.visible = Math.hypot(P.x + 90, P.z + 185) < 110;
    if (this.slide > 0) { this.slide -= h * 1.6; const k = Math.max(0, this.slide), out = this.taken ? 1 - k : k; this.badge.position.z = this.badgeZ + out * .42; this.badge.visible = !this.taken || k > 0; }
    for (const d of this.doors) {
      for (const v of this.visitors || []) if (v.inn && !(v.cat && d.name) && Math.hypot(v.pos.x - d.x, v.pos.z - d.z) < 1.9 && Math.abs(v.pos.y - d.y) < 1.2) { if (!d.want) d.want = this.side(d, v.pos); d.left = Math.max(d.left, 1.6); }
      if (d.want) { const q = Math.hypot(P.x - d.x, P.z - d.z) - (d.wide || 0); if (q < 2) d.left = CLOSE; else if ((d.left -= h) < 0) d.want = 0; }
      if (Math.abs(d.want - d.open) < 1e-4) continue; const rate = h * (d.roll ? .75 : 1.7); d.open += Math.max(-rate, Math.min(rate, d.want - d.open)); if (d.roll) { const r = d.roll, u = Math.abs(d.open), up = u * u * (3 - 2 * u) * .97; r.p.scale.y = 1 - up; r.map.repeat.y = 1 - up; r.b.setNextKinematicTranslation({ x: d.x, y: d.y + r.h / 2 + r.h * up, z: d.z }); continue; } const k = Math.abs(d.open), e = k * k * (3 - 2 * k) * 1.5 * Math.sign(d.open);
      const solid = k < .2; if (solid !== (d.solid ?? true)) { d.solid = solid; for (const l of d.leaves) l.b.collider(0).setEnabled(solid); }   // a door standing open never pins anyone
      for (const l of d.leaves) { const a = d.yaw + l.s * e; l.p.rotation.y = a; l.b.setNextKinematicRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }); }
    }
  }
}
