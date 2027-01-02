// The bed beside the upper north-west doors: rocks on dark soil, and what is left of a party on top of them. Its walls are in src/places/campus/upper.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cut } from '../../render/cut.js';
import { TINT } from './inside.js';
import { UP, BED } from './upper.js';
import { touch } from '../../player/lite.js';
const COLORS = [0x0d3478, 0x0d3478, 0x5c3580, 0x0d3478, 0x7a559a, 0x08090c, 0x5c3580, 0xa8977a, 0x15508f, 0x5c3580, 0x0a2860, 0x7a559a, 0x15508f, 0x08090c];
const HEAD = 8.6;

// The model's own pane there is dark and closed: take it out and leave its bars. Before the physics are made.
export function openBed(root, D) {
  const [ox, oz, th] = D.origin, k = D.k, c = Math.cos(th), s = Math.sin(th), u = ((BED[0] + BED[2]) / 2 - D.px[0]) * k, v = (830 - D.px[1]) * k, L = []; root.traverse(o => { if (o.isMesh && /^Glass([._]?\d+)?$/.test(o.name)) L.push(o); });
  for (const o of L) cut(o, { at: [ox + u * c - v * s, oz + u * s + v * c], u: [c, s], w: (BED[2] - BED[0]) * k + .06, y0: D.base + 6, y1: D.base + HEAD + .02, near: -.12, far: .12 });
}

export function fillBed(I) {
  const D = I.D, X = x => (x - D.px[0]) * D.k, Z = y => (y - D.px[1]) * D.k, x0 = X(BED[0]), x1 = X(BED[2]), z0 = Z(BED[1]), z1 = Z(BED[3]), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, G = new THREE.Group(); G.name = 'Balloons';
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, mat = (color, roughness, more) => new THREE.MeshStandardMaterial({ color, roughness, ...more }), put = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  { const o = new THREE.Mesh(new THREE.BoxGeometry(W + .08, HEAD - UP, .02), TINT); o.position.set(cx, (UP + HEAD) / 2, Z(830)); G.add(o); }
  // the frame around that pane: sill, head and ends, so that nothing shows past its edges
  { const m = mat(0x24272b, .6), L = [[cx, UP - .02, W + .16, .2], [cx, HEAD + .02, W + .16, .2], [x0, (UP + HEAD) / 2, .1, HEAD - UP], [x1, (UP + HEAD) / 2, .1, HEAD - UP]]; put(mergeGeometries(L.map(([x, y, w, h]) => new THREE.BoxGeometry(w, h, .13).translate(x, y, Z(830)))), m); }
  put(new THREE.BoxGeometry(W - .02, .06, z1 - z0 - .06).translate(cx, UP + .03, cz), mat(0x3a2c20, 1));
  // the edge towards the hall: three courses of brick, laid in half bond around the corner
  { const lay = [], b = .203, h = .066, g = .009, d = .095, T = UP + 3 * (h + g), run = (ax, w, p, q, n) => { let a = p, first = n % 2 ? b / 2 : b; while (a < q - .02) { const e = Math.min(q, a + first); lay.push([ax, w, (a + e) / 2, UP + n * (h + g) + h / 2 + g / 2, e - a - g]); a = e; first = b; } };
    for (let n = 0; n < 3; n++) { const c = n % 2 ? d / 2 : -d / 2; run(0, z1, x0, x1 + c, n); run(1, x1, z0 + .02, z1 - c, n + 1); }
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, h, d), mat(0xffffff, .9), lay.length), o = new THREE.Object3D(), c = new THREE.Color(); lay.forEach(([ax, w, t, y, l], i) => { o.position.set(ax ? w : t, y, ax ? t : w); o.rotation.set(0, ax ? Math.PI / 2 : 0, 0); o.scale.set(l, 1, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setHex([0x7d3b26, 0x8a452d, 0x6f3322, 0x84402a][i * 7 % 4])); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); G.add(m);
    put(mergeGeometries([new THREE.BoxGeometry(x1 - x0 + d / 2 - .014, T - UP - .006, d - .012).translate((x0 + x1 + d / 2 - .014) / 2, (UP + T) / 2 - .003, z1), new THREE.BoxGeometry(d - .012, T - UP - .006, z1 - z0 - .02).translate(x1 - .001, (UP + T) / 2 - .003, (z0 + z1) / 2 + .01)]), mat(0x8f877c, 1)); }
  // rocks, half sunk into the soil
  const rocks = [], hard = []; for (const [a, b, r] of [[.1, .74, .25], [.27, .8, .3], [.47, .72, .22], [.16, .3, .24], [.4, .28, .27], [.62, .8, .2], [.66, .34, .25], [.86, .62, .24], [.88, .2, .2]]) {
    const g = new THREE.IcosahedronGeometry(1, touch ? 2 : 4), p = g.attributes.position, q = rnd() * 9, x = x0 + W * a, z = z0 + (z1 - z0) * b; for (let i = 0; i < p.count; i++) { const e = p.getX(i), f = p.getY(i), h = p.getZ(i), n = 1 + .16 * Math.sin(e * 3 + q) * Math.cos(h * 3.4 - q) + .08 * Math.sin(f * 8 + e * 5 + q) + .035 * Math.sin(e * 19 + h * 23 + q); p.setXYZ(i, e * n, f * n, h * n); }
    g.computeVertexNormals(); g.scale(r, r * .6, r * .78).rotateY(rnd() * 6.28).translate(x, UP + .1, z); rocks.push(g); hard.push([x, UP + .02, z, r * .74]); }
  put(mergeGeometries(rocks), mat(0x7a5c3c, .95));
  // the balloons: dropped in, pushed apart until none is inside another, a rock or the glass
  const B = COLORS.map((c, i) => ({ c, r: .125 + rnd() * .035, x: x0 + W * (.12 + .8 * rnd() ** .75), y: UP + .4 + i * .09, z: z0 + .2 + (z1 - z0 - .4) * rnd() })), foil = [{ r: .24, x: x0 + W * .22, y: UP + .55, z: z0 + .5, fix: 1 }, { r: .22, x: x0 + W * .63, y: UP + .5, z: z1 - .42, fix: 1 }], all = [...foil, ...B];
  for (let k = 0; k < 420; k++) { for (const o of all) if (!o.fix) o.y -= .006; for (let n = 0; n < 3; n++) { for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-3, m = a.r + b.r - d; if (m <= 0) continue; const s = a.fix && b.fix ? 0 : a.fix || b.fix ? m : m / 2; for (const [o, e] of [[a, -1], [b, 1]]) if (!o.fix) { o.x += dx / d * s * e; o.y += dy / d * s * e; o.z += dz / d * s * e; } }
    for (const o of all) if (!o.fix) { for (const [x, y, z, r] of hard) { const dx = o.x - x, dy = o.y - y, dz = o.z - z, d = Math.hypot(dx, dy, dz) || 1e-3, m = o.r + r - d; if (m > 0) { o.x += dx / d * m; o.y += dy / d * m; o.z += dz / d * m; } } o.x = Math.min(x1 - o.r - .05, Math.max(x0 + o.r + .03, o.x)); o.z = Math.min(z1 - o.r - .06, Math.max(z0 + o.r + .04, o.z)); o.y = Math.max(UP + .06 + o.r, o.y); } } }
  const prof = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI, s = Math.sin(a), y = -Math.cos(a); prof.push(new THREE.Vector2(Math.max(.02, s * (y < 0 ? 1 + y * .1 : 1)), y < 0 ? y * 1.13 : y)); } prof.unshift(new THREE.Vector2(.09, -1.22), new THREE.Vector2(.03, -1.14));
  const skin = new THREE.InstancedMesh(new THREE.LatheGeometry(prof, touch ? 16 : 28), mat(0xffffff, .24, { envMapIntensity: .55 }), B.length), o = new THREE.Object3D(), c = new THREE.Color(); B.forEach((b, i) => { o.position.set(b.x, b.y, b.z); o.rotation.set((rnd() - .5) * 2.4, rnd() * 6.28, (rnd() - .5) * 2.4); o.scale.setScalar(b.r * .93); o.updateMatrix(); skin.setMatrixAt(i, o.matrix); skin.setColorAt(i, c.setHex(b.c)); }); skin.castShadow = skin.receiveShadow = true; skin.computeBoundingSphere(); G.add(skin);
  // a foil balloon: two sheets welded at the rim, with creases running in from it
  const pillow = (w, h, d) => { const g = new THREE.SphereGeometry(1, 72, 28).rotateX(Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), e = Math.hypot(x, y), a = Math.atan2(y, x), k = e ** 6; p.setXYZ(i, x * w * (1 + .02 * k * Math.sin(a * 36)), y * h * (1 + .02 * k * Math.sin(a * 36)), z * d * (1 + .1 * k * Math.sin(a * 36))); } g.computeVertexNormals(); return g; };
  const on = (P, [x, y], [w, h], d, m, z = 0) => { const g = new THREE.SphereGeometry(1, 32, 12, 0, 6.2832, 0, 1.5708).rotateX(Math.PI / 2).scale(w, h, d); const q = new THREE.Mesh(g, m); q.position.set(x, y, z); P.add(q); return q; }, shine = (c, r) => mat(c, r, { metalness: .55, envMapIntensity: .8 }), dark = shine(0x0a1220, .1), white = mat(0xf2ead8, .3);
  const doll = (f, ry, rz, rx) => { const P = new THREE.Group(); P.position.set(f.x, f.y, f.z); P.rotation.set(rx, ry, rz, 'YXZ'); G.add(P); return P; }, face = (w, h, d, x, y) => d * Math.sqrt(Math.max(0, 1 - (x / w) ** 2 - (y / h) ** 2));
  { const P = doll(foil[0], .35, -.12, -.1), [w, h, d] = [.31, .26, .15], add = (g, m) => { const q = new THREE.Mesh(g, m); q.castShadow = true; P.add(q); return q; }; add(pillow(w, h, d), shine(0xa8957a, .34)); on(P, [0, -.005], [.24, .185], .077, shine(0x174f8c, .25), .085); on(P, [0, -.005], [.195, .145], .05, dark, .125); on(P, [-.09, .02], [.02, .075], .012, white, .165).rotation.z = -.2; for (const e of [-1, 1]) { const q = add(new THREE.CylinderGeometry(.055, .065, .07, 14).rotateZ(Math.PI / 2), shine(0xb9a68c, .4)); q.position.set(e * .315, -.01, 0); } }
  { const P = doll(foil[1], -.25, .3, -.45), [w, h, d] = [.27, .25, .15], q = new THREE.Mesh(pillow(w, h, d), shine(0x257a08, .26)); q.castShadow = true; P.add(q); for (const e of [-1, 1]) { on(P, [e * .105, .01], [.075, .1], face(w, h, d, .105, .01) + .022, dark).rotation.z = e * -.45; on(P, [e * .105 - .02, .045], [.02, .024], face(w, h, d, .125, .045) + .038, white); on(P, [e * .105 + .015, .005], [.009, .011], face(w, h, d, .1, .01) + .034, white); } }
  I.group.add(G); return G;
}
