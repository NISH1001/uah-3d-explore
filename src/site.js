import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';

// ---- backup generator yard east of the NSSTC back entrance (outline from the aerial photo, equipment typical of a diesel standby set)
const canvasTex = (w, h, draw, repeat) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function warning(head, color, lines, ink = '#fff') {
  return canvasTex(512, 384, (q, w, h) => { q.fillStyle = '#f6f5f0'; q.fillRect(0, 0, w, h); q.fillStyle = color; q.fillRect(14, 14, w - 28, 104); q.fillStyle = ink; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '900 78px Arial'; q.fillText(head, w / 2, 70); q.fillStyle = '#111'; lines.forEach((l, i) => { let f = 50; do q.font = `800 ${f--}px Arial`; while (q.measureText(l).width > w - 50); q.fillText(l, w / 2, 118 + (h - 130) * (i + .5) / lines.length); }); q.strokeStyle = '#111'; q.lineWidth = 6; q.strokeRect(6, 6, w - 12, h - 12); });
}
export function buildYard(terrain) {
  const x0 = -66.3, x1 = -60.1, z0 = -187, z1 = -177.8, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0; let top = -99; for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) top = Math.max(top, terrain.heightAt(x, z)); top += .08;
  const g = new THREE.Group(), M = (c, r = .6, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o }), slab = M(0x9c9a94, .95), cream = M(0xd9d3bf, .55, .1), dark = M(0x1d2022, .7), steel = M(0x8f9598, .4, .7), louver = M(0x55585a, .6, .3), tank = M(0x3e4a52, .5, .3); g.position.y = top;
  const add = (geo, m, x, y, z, solid) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; if (!solid) o.userData.thin = true; g.add(o); return o; }, box = (w, h, d, m, x, y, z, solid) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, solid), cyl = (r, h, m, x, y, z) => add(new THREE.CylinderGeometry(r, r, h, 20), m, x, y, z);
  box(W, 1.6, D, slab, cx, -.8, cz, true);
  for (const [z, l] of [[-181.9, 4.9], [-179.3, 4.6]]) {   // weatherproof generator sets on their fuel tanks
    box(l, .45, 1.5, dark, -63.3, .3, z, true); box(l, 1.65, 1.6, cream, -63.3, 1.35, z, true); box(l + .1, .07, 1.7, cream, -63.3, 2.2, z);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { box(l * .26, .05, .03, louver, -63.3 + l * .29, .85 + i * .12, z + s * .815); }
    for (const s of [-1, 1]) { for (const dx of [-.36, -.10]) { box(.025, 1.35, .02, louver, -63.3 + l * dx, 1.35, z + s * .81); box(.05, .16, .04, steel, -63.3 + l * dx + .12, 1.3, z + s * .82); } } for (let i = 0; i < 10; i++) box(.03, .05, 1.2, louver, -63.3 - l / 2 - .015, .8 + i * .12, z);
    const m = cyl(.16, 1.5, steel, -63.3 + .7, 2.62, z); m.rotation.z = Math.PI / 2; cyl(.075, 1.0, steel, -63.3 - .1, 2.95, z);
  }
  const t = cyl(1.05, 1.5, tank, -61.75, .8, -185.3); t.userData.thin = false; cyl(1.08, .06, steel, -61.75, 1.57, -185.3); box(1.1, 1.75, .6, louver, -64.9, .9, -186.1, true); box(.7, 1.3, .45, cream, -63.6, .68, -186.2, true);
  for (const [a, b] of [[-64.9, -181.9], [-63.6, -181.9]]) box(.09, .09, 3.6, steel, a, .09, (b - 185.8) / 2);
  // solid brick walls hide the generators; the only way in is the green double gate on the lot side
  const H = 2.75, T = .24, GZ = -183.45, GW = 1.64, brick = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, q => { q.fillStyle = '#a89b8c'; q.fillRect(0, 0, 256, 256); for (let r = 0; r < 12; r++) for (let c = -1; c < 4; c++) { const v = Math.random() * 26; q.fillStyle = `rgb(${112 + v},${70 + v * .7},${54 + v * .6})`; q.fillRect(c * 64 + (r % 2) * 32 + 2, r * 21.33 + 2, 60, 17.6); } }, true), roughness: .92 }), cap = M(0xb9b1a2, .9);
  const wall = (w, d, x, z, y = H / 2, h = H) => { const G = new THREE.BoxGeometry(w, h, d), u = G.attributes.uv, L = Math.max(w, d); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * L / .92, u.getY(i) * h / .92); add(G, brick, x, y, z, true); }; const zc = (GZ - GW / 2 + z0) / 2, zd = (GZ + GW / 2 + z1) / 2;
  wall(W, T, cx, z0 + T / 2); wall(W, T, cx, z1 - T / 2); wall(T, D, x0 + T / 2, cz); wall(T, GZ - GW / 2 - z0, x1 - T / 2, zc); wall(T, z1 - GZ - GW / 2, x1 - T / 2, zd); wall(T, GW, x1 - T / 2, GZ, H - .16, .32);
  box(W + .1, .08, T + .1, cap, cx, H + .04, z0 + T / 2); box(W + .1, .08, T + .1, cap, cx, H + .04, z1 - T / 2); box(T + .1, .08, D, cap, x0 + T / 2, H + .04, cz); box(T + .1, .08, D, cap, x1 - T / 2, H + .04, cz);
  const low = terrain.heightAt(x1 + 2, GZ) - top - .04, rs = new THREE.Shape(); rs.moveTo(0, 0); rs.lineTo(2, low); rs.lineTo(2, low - .5); rs.lineTo(0, -1.4); const rg = new THREE.ExtrudeGeometry(rs, { depth: GW + .5, bevelEnabled: false }); add(rg, slab, x1 - .02, 0, GZ - GW / 2 - .25, true);
  const green = M(0x1f6b3a, .5, .35), rib = M(0x18552e, .55, .35), leaves = [1, -1].map(s => { const p = new THREE.Group(), w = GW / 2 - .015; p.position.set(x1 - T / 2, 0, GZ + s * GW / 2); const part = (a, b, c, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.userData.thin = true; p.add(o); }; part(.05, 2.32, w, green, 0, 1.22, -s * w / 2); for (let i = 1; i < 7; i++) part(.075, 2.26, .025, rib, 0, 1.22, -s * w * i / 7); for (const y of [.12, 1.2, 2.32]) part(.085, .07, w, rib, 0, y, -s * w / 2); for (const q of [-1, 1]) part(.03, .26, .035, steel, q * .07, 1.12, -s * (w - .09)); g.add(p); return { p, s, w }; }); g.userData.gate = { leaves, x: x1 - T / 2, z: GZ, top };
  const signs = [warning('DANGER', '#c8102e', ['HIGH NOISE AREA', 'HEARING PROTECTION', 'REQUIRED']), warning('NO ENTRY', '#111', ['AUTHORIZED', 'PERSONNEL ONLY']), warning('WARNING', '#f28c13', ['DIESEL GENERATOR', 'STARTS WITHOUT', 'NOTICE'], '#111')];
  const put = (i, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.86, .645), new THREE.MeshStandardMaterial({ map: signs[i], roughness: .5 })); m.position.set(x, 1.55, z); m.rotation.y = ry; m.userData.thin = true; g.add(m); const b = m.clone(); b.material = steel; b.rotation.y += Math.PI; g.add(b); };
  [[0, -185.4], [1, -181.7], [2, -179.6]].forEach(([i, z]) => { put(i, x0 - .03, z, -Math.PI / 2); put(i, x1 + .03, z, Math.PI / 2); }); put(0, cx - .8, z1 + .03, 0); put(1, cx + .8, z1 + .03, 0); put(0, cx, z0 - .03, Math.PI);
  g.traverse(o => { if (o.isMesh && o.userData.thin) o.material.name = 'nocollide'; }); g.traverse(o => { if (o.isMesh && !o.userData.thin && o.material.name === 'nocollide') o.material = Object.assign(o.material.clone(), { name: '' }); }); return g;
}

// ---- clipped evergreen bushes either side of the back walk
export function buildBushes(terrain, extra = []) {
  const spots = []; const line = (ax, az, bx, bz, r, h) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / (r * 1.25))); for (let i = 0; i <= n; i++) spots.push([ax + (bx - ax) * i / n + (Math.random() - .5) * .2, az + (bz - az) * i / n + (Math.random() - .5) * .2, r * (.9 + Math.random() * .25), h * (.88 + Math.random() * .24)]); };
  line(-77.0, -188.0, -71.2, -187.5, .36, .34); line(-80.2, -184.1, -73.6, -183.5, .36, .34);   // low ground bushes only, either side of the one walkway
  extra.forEach(e => line(...e)); const pos = [], nor = [], v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), R = () => Math.random() - .5;
  for (let i = 0; i < 3400; i++) { v.set(R(), R(), R()); if (v.length() > .5 || v.y < -.33) { i--; continue; } v.normalize(); const k = .84 + Math.random() * .2 + .06 * Math.sin(v.x * 7 + v.z * 5), c = v.clone().multiplyScalar(k); a.set(R(), R(), R()).normalize(); b.crossVectors(a, v).normalize(); a.crossVectors(b, v).addScaledVector(v, .8).normalize(); const s = .05 + Math.random() * .028;
    for (const [p, q] of [[-.5, 0], [.5, 0], [0, 1]]) { pos.push(c.x + b.x * p * s + a.x * q * s * 1.5, c.y + b.y * p * s + a.y * q * s * 1.5, c.z + b.z * p * s + a.z * q * s * 1.5); nor.push(v.x, v.y * .8 + .25, v.z); } }
  const leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); leaf.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); leaf.normalizeNormals();
  const g = new THREE.Group(), o = new THREE.Object3D(), col = new THREE.Color(), L = new THREE.InstancedMesh(leaf, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9 }), spots.length), K = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.86, 3), new THREE.MeshStandardMaterial({ color: 0x1f3216, roughness: 1 }), spots.length);
  spots.forEach(([x, z, r, h], i) => { o.position.set(x, terrain.heightAt(x, z) + h * .42, z); o.rotation.y = Math.random() * 6; o.scale.set(r, h * .6, r); o.updateMatrix(); L.setMatrixAt(i, o.matrix); K.setMatrixAt(i, o.matrix); L.setColorAt(i, col.setHSL(.27 + Math.random() * .03, .44, .12 + Math.random() * .05)); }); for (const m of [L, K]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); } g.userData.spots = spots; return g;
}

// ---- railing above the north end of the Duck Pond, between the Knowledge Drive sidewalk and the water
export const RAIL = [[36.3, -59.7], [41, -61.6], [47, -62.4], [55, -62.4], [61, -61.6], [65, -58.6]], NORTH_FENCE = [[36, -87.0], [46, -86.9], [55, -87.6], [61.5, -89.0], [70, -93.0]];
export function buildRailing(terrain, RAIL) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x1d2123, roughness: .45, metalness: .6, name: 'nocollide' }), A = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), pts = [];
  for (let i = 1; i < RAIL.length; i++) { const [a, b] = [RAIL[i - 1], RAIL[i]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.8); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; pts.push(new THREE.Vector3(x, terrain.heightAt(x, z), z)); } }
  const bar = (a, b, r) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8), m); o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(up, B.copy(b).sub(a).normalize()); o.castShadow = true; g.add(o); };
  pts.forEach((p, i) => { bar(p.clone().setY(p.y - .2), p.clone().setY(p.y + 1.11), .036); if (!i) return; const q = pts[i - 1]; for (const [h, r] of [[1.07, .02], [.9, .015], [.12, .016]]) bar(q.clone().setY(q.y + h), p.clone().setY(p.y + h), r);
    for (let k = 1; k < 18; k++) { A.lerpVectors(q, p, k / 18); bar(A.clone().setY(A.y + .12), A.clone().setY(A.y + 1.06), .008); }
    const s = new THREE.Mesh(new THREE.BoxGeometry(q.distanceTo(p), 1.3, .06), new THREE.MeshBasicMaterial()); s.position.copy(q).add(p).multiplyScalar(.5).y += .5; s.rotation.y = Math.atan2(-(p.z - q.z), p.x - q.x); s.visible = false; g.add(s); }); return g;
}

// ---- the crosswalk over Knowledge Drive between the two sign walls: orange-brown brick pavers from kerb to kerb, through the gap in the median (place and colour from the aerial photo)
export const BRICKS = { x: 28.6, half: 1.45, z0: -84.6, z1: -59.6 };
function brickWalk(terrain) {
  const { x, half, z0, z1 } = BRICKS, tones = ['#a5583a', '#b4663f', '#9a4f35', '#ad6a49', '#bb7049'], map = canvasTex(512, 512, (q, w, h) => { q.fillStyle = '#7d6a58'; q.fillRect(0, 0, w, h); const n = 8, u = w / n; for (let r = 0; r < n * 2; r++) for (let c = -1; c < n / 2; c++) { q.fillStyle = tones[(r * 7 + ((c + n / 2) % (n / 2)) * 3 + (r * c) % 5 + 10) % 5]; q.fillRect((c + (r % 2) / 2) * u * 2 + 2, r * u / 2 + 1.5, u * 2 - 4, u / 2 - 3); } }, true);
  const n = Math.round((z1 - z0) / .5), p = [], uv = [], ix = []; for (let i = 0; i <= n; i++) for (let k = 0; k < 4; k++) { const a = x - half + k * half * 2 / 3, b = z0 + (z1 - z0) * i / n; p.push(a, terrain.heightAt(a, b) + .024, b); uv.push(a / .9, b / .9); if (i && k) { const o = i * 4 + k; ix.push(o - 5, o - 1, o, o - 5, o, o - 4); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, color: 0xc2b6ab, roughness: .92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, name: 'nocollide' })); m.receiveShadow = true; return m;
}

// ---- the main entrance on Knowledge Drive: curved brick sign walls either side of the road, limestone caps, square piers (plan from the aerial photo, look from photographs)
export const GATE_HEDGES = [[22.4, -111.6, 25.4, -105.4, .55, .85], [25.8, -104.8, 31.6, -101.6, .55, .85], [22.4, -32.6, 25.2, -38.4, .55, .85], [25.6, -39.0, 31.2, -42.6, .55, .85]];
export function buildGate(terrain) {
  const g = new THREE.Group(), stone = new THREE.MeshStandardMaterial({ color: 0xc9bfa8, roughness: .9 }), panel = new THREE.MeshStandardMaterial({ color: 0xb9c0c8, roughness: .6 });
  const brickTex = canvasTex(512, 512, (q, w, h) => { q.fillStyle = '#a89a88'; q.fillRect(0, 0, w, h); const rows = 16, cols = 5; for (let r = 0; r < rows; r++) for (let c = -1; c <= cols; c++) { const bw = w / cols, bh = h / rows, k = ((r * 7 + ((c + cols) % cols) * 13) % 11) / 11, l = 27 + k * 11; q.fillStyle = `hsl(${12 + k * 7},${48 + k * 10}%,${l}%)`; q.fillRect((c + (r % 2) / 2) * bw + 2, r * bh + 2, bw - 4, bh - 4); } }, true), brick = new THREE.MeshStandardMaterial({ map: brickTex, roughness: .9 });
  const soldier = new THREE.MeshStandardMaterial({ color: 0x7c3a28, roughness: .9 }), add = (geo, m, solid) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); if (!solid) o.userData.thin = true; return o; };
  const uvBox = (w, h, d) => { const b = new THREE.BoxGeometry(w, h, d), u = b.attributes.uv, n = b.attributes.normal; for (let i = 0; i < u.count; i++) { const sx = Math.abs(n.getX(i)) > .5 ? d : w, sy = Math.abs(n.getY(i)) > .5 ? d : h; u.setXY(i, u.getX(i) * sx / 1.12, u.getY(i) * sy / 1.2); } return b; };
  const low = pts => Math.min(...pts.map(([x, z]) => terrain.heightAt(x, z)));
  // A wall of one top height swept along points; the ends butt into piers.
  const wall = (pts, h, t = .42) => {
    const y0 = low(pts) - .5, top = Math.max(...pts.map(([x, z]) => terrain.heightAt(x, z))) + h; let run = 0;
    for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), place = (o, y) => { o.position.set((ax + bx) / 2, y, (az + bz) / 2); o.rotation.y = yaw; }, b = uvBox(L + .05, top - y0, t), u = b.attributes.uv; for (let k = 0; k < u.count; k++) u.setX(k, u.getX(k) + run / 1.12); run += L; place(add(b, brick, true), (top + y0) / 2); place(add(new THREE.BoxGeometry(L + .06, .2, t + .025), soldier), top - .11); place(add(new THREE.BoxGeometry(L + .1, .1, t + .14), stone), top + .05); } return top;
  };
  const text = (s, font, color, w, h) => canvasTex(w, h, q => { q.font = font; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = color; q.fillText(s, w / 2, h / 2); });
  const pier = (x, z, h, w, yaw, sign) => {
    const y = low([[x - w / 2, z - w / 2], [x + w / 2, z + w / 2], [x - w / 2, z + w / 2], [x + w / 2, z - w / 2]]), p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = yaw; g.add(p); const put = (geo, m, yy, solid) => { const o = add(geo, m, solid); p.add(o); o.position.y = yy; return o; };
    put(uvBox(w, h, w), brick, h / 2 - .3, true); put(new THREE.BoxGeometry(w + .2, .85, w + .2), stone, .15, true); put(new THREE.BoxGeometry(w + .1, .1, w + .1), stone, .62); put(new THREE.BoxGeometry(w + .05, .3, w + .05), soldier, h - .47); put(new THREE.BoxGeometry(w + .16, .14, w + .16), stone, h - .25); put(new THREE.BoxGeometry(w + .3, .1, w + .3), stone, h - .13);
    const cap = put(new THREE.ConeGeometry((w + .24) / Math.SQRT2, .34, 4), stone, h + .09); cap.rotation.y = Math.PI / 4;
    if (sign) { const m = new THREE.MeshStandardMaterial({ map: text('UAH', '700 150px Georgia', '#1f56a8', 384, 384), transparent: true, roughness: .6 }); put(new THREE.BoxGeometry(w + .10, 1.12, w + .10), stone, h * .52); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, f = put(new THREE.PlaneGeometry(w - .1, .96), panel, h * .52), l = put(new THREE.PlaneGeometry(w - .1, w - .1), m, h * .52); l.castShadow = f.castShadow = false; for (const [o, d] of [[f, .054], [l, .058]]) { o.position.x = Math.sin(a) * (w / 2 + d); o.position.z = Math.cos(a) * (w / 2 + d); o.rotation.y = a; } } }
  };
  // [outer wall], [sign wall], big pier, low wall to small pier
  const arc = (a, c, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });
  const sides = [{ out: [[12.4, -115.2], [23.4, -115.2]], sign: arc([23.8, -114.6], [25.2, -105.2], [34.6, -103.2]), big: [35.2, -103], small: [35.3, -87.9], north: true }, { out: [[13.2, -28.6], [23.4, -28.6]], sign: arc([23.8, -29.2], [25.0, -38.6], [34.4, -41]), big: [35, -41.2], small: [35.7, -58.9], north: false }];
  const V = new THREE.Vector3(), alongText = (pts, top, s) => {   // letters bent along the wall, on the side facing the road
    const p = s.north ? pts : [...pts].reverse(), acc = [0]; for (let i = 1; i < p.length; i++) acc.push(acc[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const L = acc.at(-1), at = d => { let i = 1; while (i < p.length - 1 && acc[i] < d) i++; const t = (d - acc[i - 1]) / (acc[i] - acc[i - 1]), a = p[i - 1], b = p[i], l = acc[i] - acc[i - 1], nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, nx, nz]; };
    const band = (W, H, yc, off, mat, mid = L / 2) => { const N = 48, geo = new THREE.PlaneGeometry(W, H, N, 1), q = geo.attributes.position; for (let i = 0; i < q.count; i++) { const [x, z, nx, nz] = at(mid + q.getX(i)); V.set(x + nx * off, yc + q.getY(i), z + nz * off).toArray(q.array, i * 3); } geo.computeVertexNormals(); const o = add(geo, mat); o.castShadow = false; };
    const T = (off, color) => new THREE.MeshStandardMaterial({ map: text('The University of Alabama in Huntsville', '700 104px Georgia', color, 2300, 170), transparent: true, roughness: .4, metalness: .25, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -off });
    const W = Math.min(L - 1.2, 11.4); band(W, W * 170 / 2300, top - .92, .222, T(1, '#1a0f0b')); band(W, W * 170 / 2300, top - .90, .25, T(2, '#e4e7ea'));
    band(4.6, .36, top - 1.62, .226, new THREE.MeshStandardMaterial({ color: 0xa9adb0, roughness: .5, side: THREE.DoubleSide })); band(4.6, .36, top - 1.62, .232, new THREE.MeshStandardMaterial({ map: text('MAIN ENTRANCE', '600 74px Arial', '#16181a', 1150, 90), transparent: true, side: THREE.DoubleSide }));
  };
  for (const s of sides) { wall(s.out, 1.5); const top = wall(s.sign, 2.45); alongText(s.sign, top, s); pier(...s.big, 3.55, 1.15, 0, true); const d = Math.sign(s.small[1] - s.big[1]); wall([[s.big[0], s.big[1] + d * .55], [s.small[0], s.small[1] - d * .4]], 1.15); pier(...s.small, 2.05, .8, 0); pier(s.out[0][0] - .4, s.out[0][1], 2.05, .8, 0); }
  pier(65.6, -58, 2.05, .8, 0); pier(70.7, -93.4, 2.05, .8, .4);
  g.add(brickWalk(terrain));
  g.traverse(o => { if (o.isMesh && o.userData.thin) { o.material = o.material.clone(); o.material.name = 'nocollide'; } }); return g;
}

// ---- three electric vehicle chargers at the end of the Student Services Building lot; the middle one is in use
export function buildChargers(terrain, bays) {
  const g = new THREE.Group(), M = (c, r = .5, m = .1, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o }), body = M(0xe9ecee, .35, .2), dark = M(0x15191d, .3, .3), green = M(0x1f9d57, .5), rub = M(0x0c0d0f, .7), led = M(0x35e08a, .4, 0, { emissive: 0x2bd47c, emissiveIntensity: 1.6 }), base = M(0x9c9a94, .95); for (const m of [dark, green, rub, led]) m.name = 'nocollide';
  const paint = canvasTex(256, 512, (q, w, h) => { q.fillStyle = '#2a9a5bcc'; q.fillRect(0, 0, w, h); q.fillStyle = '#f4f6f4'; q.font = '800 120px Arial'; q.textAlign = 'center'; q.fillText('EV', w / 2, 250); q.font = '700 34px Arial'; q.fillText('CHARGING', w / 2, 305); q.fillText('ONLY', w / 2, 345); }), sign = canvasTex(256, 384, (q, w, h) => { q.fillStyle = '#fff'; q.fillRect(0, 0, w, h); q.fillStyle = '#157a43'; q.fillRect(10, 10, w - 20, h - 20); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = '700 40px Arial'; q.fillText('ELECTRIC', w / 2, 262); q.fillText('VEHICLE', w / 2, 306); q.fillText('CHARGING', w / 2, 350); q.beginPath(); [[150, 40], [84, 136], [124, 136], [104, 214], [176, 108], [134, 108]].forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); q.fill(); });
  bays.forEach((b, i) => {
    const fx = -Math.sin(b.h), fz = -Math.cos(b.h), x = b.x + fx * 2.72, z = b.z + fz * 2.72, y = terrain.heightAt(x, z), p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = b.h + Math.PI; p.rotation.y = Math.atan2(-fx, -fz); g.add(p);   // its face (+z) looks at the bay
    const add = (geo, m, a, c, d) => { const o = new THREE.Mesh(geo, m); o.position.set(a, c, d); o.castShadow = o.receiveShadow = true; p.add(o); return o; }, B = (...a) => new THREE.BoxGeometry(...a);
    add(B(.62, .3, .46), base, 0, .0, 0); add(B(.36, 1.45, .22), body, 0, .87, 0); add(B(.30, .34, .02), dark, 0, 1.33, .112); add(B(.37, .05, .23), green, 0, 1.06, 0); add(B(.2, .025, .02), led, 0, 1.55, .112); add(B(.09, .16, .07), rub, .2, 1.0, .03);
    add(new THREE.CylinderGeometry(.025, .025, 2.3, 10), M(0x8d9396, .4, .7), -.48, 1.15, 0).material.name = 'nocollide'; for (const s of [0, Math.PI]) { const o = add(new THREE.PlaneGeometry(.34, .51), new THREE.MeshStandardMaterial({ map: sign, roughness: .5, name: 'nocollide' }), -.48, 2.02, s ? -.03 : .03); o.rotation.y = s; }
    const cable = pts => { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => new THREE.Vector3(...a))), 40, .017, 8), rub); o.castShadow = true; p.add(o); return o; };
    const plug = cable([[.2, .98, .06], [.34, .5, .1], [.62, .05, .2], [.98, .05, .62], [1.1, .3, .98], [.94, .78, 1.06]]), hook = cable([[.2, .98, .06], [.3, .5, .06], [.26, .32, .08], [.14, .5, .13], [.17, .9, .125]]); plug.visible = i === 1; hook.visible = i !== 1; (g.userData.posts ||= []).push({ x, z, y, bay: b, plug, hook });      // src/charger.js moves the plug
    const N = 6, geo = new THREE.PlaneGeometry(2.4, 4.9, N, N * 2), P = geo.attributes.position; for (let k = 0; k < P.count; k++) { const u = P.getX(k), v = P.getY(k), wx = b.x - fz * u + fx * v, wz = b.z + fx * u + fz * v; P.setXYZ(k, wx, terrain.heightAt(wx, wz) + .02, wz); } geo.computeVertexNormals(); const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: paint, transparent: true, roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, name: 'nocollide' })); o.receiveShadow = true; g.add(o);
  }); return g;
}

// ---- two large blue front-load containers at the south-west corner of the upper NSSTC lot, where the aerial photo shows them
export function buildDumpsters(terrain) {
  const g = new THREE.Group(), M = (c, r = .6, m = .3) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), blue = M(0x1c4f9c), dark = M(0x163f7d), lid = M(0x17191c, .75, 0), rust = M(0x5b3a28, .9, .1), pad = M(0x9c9a94, .95, 0);
  g.userData.bins = []; [[-171.6, -89.6, 0], [-167.4, -89.5, .03]].forEach(([x, z, a]) => {
    const p = new THREE.Group(); p.position.set(x, terrain.heightAt(x, z), z); p.rotation.y = Math.PI + a; p.scale.set(1.72, 1.3, 1.4); p.userData.size = p.scale.clone(); g.userData.bins.push(p); g.add(p); const add = (geo, m, X, Y, Z, thin) => { const o = new THREE.Mesh(geo, m); o.position.set(X, Y, Z); o.castShadow = o.receiveShadow = true; if (thin) { o.material = m.clone(); o.material.name = 'nocollide'; } p.add(o); return o; }, B = (...v) => new THREE.BoxGeometry(...v);
    const side = new THREE.Shape(); [[-.68, 0], [.62, 0], [.82, .95], [.82, 1.12], [-.74, 1.5], [-.74, .2]].forEach(([u, v], i) => i ? side.lineTo(u, v) : side.moveTo(u, v)); const body = new THREE.ExtrudeGeometry(side, { depth: 1.86, bevelEnabled: false }); body.rotateY(-Math.PI / 2); body.translate(.93, .16, 0); add(body, blue, 0, 0, 0);
    for (const X of [-.98, .98]) { add(B(.13, .2, 1.2), dark, X, .86, 0, true); for (const Z of [-.45, 0, .45]) add(B(.05, .95, .06), dark, X * .965, .66, Z, true); } for (const X of [-.62, 0, .62]) add(B(.06, .8, .05), dark, X, .62, .80, true).rotation.x = .2; add(B(1.92, .07, .08), dark, 0, 1.28, .84, true);
    for (const X of [-.47, .47]) { const o = add(B(.9, .045, 1.62), lid, X, 1.52, .03, true); o.rotation.x = .24; for (const s of [-.25, 0, .25]) { const r = add(B(.05, .03, 1.5), lid, X + s, 1.55, .03, true); r.rotation.x = .24; } } add(new THREE.CylinderGeometry(.02, .02, 1.9, 8), rust, 0, 1.70, -.76, true).rotation.z = Math.PI / 2;
    for (const X of [-.75, .75]) for (const Z of [-.5, .5]) { const w = add(new THREE.CylinderGeometry(.08, .08, .06, 14), lid, X, .08, Z, true); w.rotation.z = Math.PI / 2; } const f = new THREE.Mesh(B(4.2, .5, 3.6), pad); f.position.set(x, terrain.heightAt(x, z) - .2, z); f.receiveShadow = true; g.add(f);
  }); return g;
}

// The yard's gate: walk into it and both leaves swing inwards; it closes again once you have gone.
export class YardGate {
  constructor(yard, physics) { Object.assign(this, yard.userData.gate, { open: 0, held: 0 }); for (const l of this.leaves) { l.body = physics.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(l.p.position.x, this.top, l.p.position.z)); physics.world.createCollider(RAPIER.ColliderDesc.cuboid(.04, 1.17, l.w / 2).setTranslation(0, 1.22, -l.s * l.w / 2), l.body); } }
  step(h, player) {
    const P = player.cur, d = Math.hypot(P.x - this.x, P.z - this.z), near = Math.abs(P.y - this.top) < 1.6; if (near && d < 1.25 && player.speed > .15 || near && d < 1.25 && (player.keys.size || player.stick?.f || player.stick?.s)) this.held = 1; if (d > 4.5) this.held = 0;
    this.open += Math.max(-h * .9, Math.min(h * 1.6, this.held - this.open)); const e = this.open * this.open * (3 - 2 * this.open) * 1.52; for (const l of this.leaves) { const a = l.s * e; if (a === l.a) continue; l.a = a; l.p.rotation.y = a; l.body.setNextKinematicRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }); }
  }
}
