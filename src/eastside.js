// What stands along the way from Nexus on Holmes to University Drive: the streets of low houses round Henderson Road and Austin Drive, the church, and the shops at the top.
// Outlines and roofs are measured (tools/build_east.py); colours, windows and doors of the houses are made up, the shops follow the aerial and their known signs.
import * as THREE from 'three';
import { BRICK, LAP, BATTEN, SHINGLE, FLAT, METAL, GARAGE, STONE, STORE, PLAIN, FENCE, LAMP, RAIL, lots } from './town.js';

const WALLS = [[BRICK, 0x8a4c38], [BRICK, 0x955c42], [BRICK, 0x7a4434], [BRICK, 0x9c7355], [BRICK, 0x8c604c], [BRICK, 0xaa9074], [LAP, 0xcfcabb], [LAP, 0xb7b3a4], [LAP, 0x98a39f], [LAP, 0xb09f7a], [LAP, 0x7f929c], [LAP, 0x8a8f74], [STONE, 0xbfb6a2]], ROOFS = [0x6e665c, 0x5a5550, 0x7b7063, 0x4a4846, 0x837a6e, 0x665348], DOORS = [0x4a2f22, 0x7a1f1c, 0x24405a, 0xece9e0, 0x2f4634, 0x1d1f22];
const inside = (r, x, z, m = 0) => { const c = Math.cos(r[4]), s = Math.sin(r[4]), X = x - r[0], Z = z - r[1]; return Math.abs(X * c + Z * s) < r[2] / 2 + m && Math.abs(-X * s + Z * c) < r[3] / 2 + m; };

export function houses(T, list, roads, y) {
  const streets = roads.filter(r => r.kind === 'residential' || r.kind === 'secondary'), toRoad = (x, z) => { let m = 1e9, q = null; for (const r of streets) for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], X = b[0] - a[0], Z = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (z - a[1]) * Z) / (X * X + Z * Z || 1))), p = [a[0] + X * t, a[1] + Z * t], d = Math.hypot(p[0] - x, p[1] - z); if (d < m) { m = d; q = p; } } return q; };
  for (const b of list) {
    const some = lots(Math.abs(b.id) % 99991 + 7), pick = a => a[some() * a.length | 0], shed = b.kind === 'shed', R = b.roof, big = R.reduce((a, r) => r[2] * r[3] > a[2] * a[3] ? r : a), wall = shed ? pick([[LAP, 0xcfc8b8], [METAL, 0xc9cdcd], [LAP, 0x9c8a74], [BATTEN, 0x8d8272]]) : pick(WALLS), roof = [SHINGLE, shed ? pick([0x6e665c, 0x8b8e8f]) : pick(ROOFS)], floor = b.base + (shed ? .08 : .32), road = toRoad(big[0], big[1]) || [big[0], big[1] + 9], face = pick(DOORS); T.at = [big[0], big[1]];
    let best = null; for (const r of R) {
      let [x, z, W, L, t, ax, hip, eave, top] = r; if (!ax && Math.min(W, L) > 2.4) { ax = W >= L ? 1 : 2; hip = shed ? 0 : 1; top = eave + Math.min(W, L) / 2 * (shed ? .18 : .36); }
      eave = Math.max(eave, b.base + (shed ? 1.9 : 2.35)); top = Math.max(top, eave + .4); const h = T.hall({ x, z, W, L, t, ax, hip, eave, top }, y(x, z) - .7, wall, roof, { in_: shed ? .15 : .42, gable: wall[0] === BRICK && some() < .6 ? [LAP, 0xc9c4b4] : null }); if (shed) { const f = h.sides.reduce((a, s) => { const m = s.at(s.L / 2, 0, 0), d = Math.hypot(m[0] - road[0], m[2] - road[1]); return !a || d < a.d ? { s, d } : a; }, null).s; f.door(f.L / 2, floor, Math.min(1.5, f.L * .6), 1.85, 0x8b8272); continue; }
      for (const s of h.sides) { const open = u => { const p = s.at(u, 0, .7); return !R.some(q => q !== r && inside(q, p[0], p[2], -.2)); }, m = s.at(s.L / 2, 0, 0), d = Math.hypot(m[0] - road[0], m[2] - road[1]), out = (road[0] - m[0]) * s.n[0] + (road[1] - m[2]) * s.n[1]; if (s.L > 4 && out > 0 && open(s.L / 2) && (!best || d < best.d)) best = { s, d, r, high: h.yWall }; s.free = open; s.high = h.yWall; (b.sides ||= []).push(s); }
    }
    if (shed) continue;
    for (const s of b.sides) { const n = Math.floor(s.L / 3.3); if (n < 1) continue; const g = s.L / n, H = Math.min(1.35, s.high - floor - 1.05); if (H < .6) continue; for (let i = 0; i < n; i++) { const u = g * (i + .5); if (!s.free(u)) continue; const front = s === best?.s; if (front && i === (n >> 1)) { s.door(u, floor, 1, 2.05, face); s.box(STONE, 0xb9b3a5, u, y(...[0, 2].map(k => s.at(u, 0, 1)[k])) - .3, .8, 1.9, floor - y(...[0, 2].map(k => s.at(u, 0, 1)[k])) + .28, 1.5, { solid: true }); } else if (some() < (front ? .95 : .7)) s.window(u, s.high - .32 - H, front ? 1.75 : 1.05, H, 0xf0eee8, front ? 2 : 1, 2); } }
    if (some() < .75) { const c = big, s = b.sides[2] || b.sides[0], p = s.at(s.L * .2, 0, -.02); if (s.L > 6) s.box(BRICK, 0x8b5341, s.L * .2, c[7] - .3, -.9, .8, c[8] - c[7] + 1.1, .55); }
    { const s = b.sides.find(s => s !== best?.s && s.L > 5 && s.free(s.L * .85)); if (s) s.box(METAL, 0xb9bdb6, s.L * .85, y(...[0, 2].map(k => s.at(s.L * .85, 0, .9)[k])) - .05, .95, .8, .8, .8); }
  }
}

// what a flat-roofed shop looks like: [id, wall sort, colour, trim, height of the trim, sides with shop windows (their outward direction: x, z), sign, letters' colour, side the sign is on]
const SHOPS = {
  961073132: { wall: [STONE, 0xd9d2c4], trim: 0xb8242a, glass: [[1, -1]], sign: [['HARBOR FREIGHT', 0, -1, 12, 1.7, '#ffffff', '#b8242a', .62]], band: 1.2 }, 961073133: { wall: [BRICK, 0xa98464], trim: 0x2f5a3c, glass: [[0, -1], [1, 0]], sign: [["MAGGIE MEYER'S IRISH PUB", 0, -1, 11, 1.1, '#f0e6c4', '#234a30', .5]], band: .9 },
  961072660: { wall: [STONE, 0xcfc4b0], trim: 0x5a4a3c, glass: [[0, -1]], sign: [] , band: .7 }, 961073127: { wall: [STONE, 0xe6dfcf], trim: 0x1f5c40, glass: [[0, -1], [-1, 0]], sign: [["SCHLOTZSKY'S", 0, -1, 6.4, 1, '#ffffff', '#1f5c40', .5]], band: .8 },
  961073128: { wall: [STONE, 0xd8cfc6], trim: 0x5b2a7c, glass: [[0, -1], [-1, 0]], sign: [['TACO BELL', 0, -1, 5, 1, '#ffffff', '#5b2a7c', .5]], band: .9 }, 1396479371: { wall: [LAP, 0xe9e6de], trim: 0x24303a, glass: [[1, 0]], sign: [["SCOOTER'S COFFEE", 0, -1, 4.6, .8, '#ffffff', '#24303a', .5]], band: .7 },
  961073129: { wall: [STONE, 0xe7e4dc], trim: 0xb3262c, glass: [[0, -1]], sign: [['MARATHON', 0, -1, 5, .8, '#ffffff', '#b3262c', .5]], band: .7 }, 961073130: { wall: [BRICK, 0xa07a5c], trim: 0x6d6257, glass: [[1, 0], [0, 1]], sign: [], band: .6 }, 1507557006: { wall: [METAL, 0xc9c6bb], trim: 0x6d6f70, glass: [], sign: [], band: .4, doors: 3 } };
export function shops(T, list, y, sign) {
  for (const b of list) {
    const S = SHOPS[b.id]; T.at = [b.roof[0][0], b.roof[0][1]];
    if (b.kind === 'roof') { const [x, z, W, L, t] = b.roof[0], g = y(x, z), c = Math.cos(t), s = Math.sin(t); T.block(METAL, 0xe9e7e2, x, g + 4.6, z, W, .85, L, t, { top: FLAT, lid: 0xcfcdc6, under: true, solid: true }); T.block(PLAIN, 0xb3262c, x, g + 4.8, z, W + .06, .22, L + .06, t); for (const u of [-W * .36, -W * .12, W * .12, W * .36]) for (const v of [-L * .27, L * .27]) { const X = x + u * c - v * s, Z = z + u * s + v * c; T.block(METAL, 0xdad8d2, X, y(X, Z) - .2, Z, .32, 4.9 + g - y(X, Z), .32, t, { solid: true }); if (v < 0) { T.block(STONE, 0xbcb8ae, x + u * c, y(x + u * c, z + u * s) - .1, z + u * s, 1.3, .3, 5.2, t); for (const d of [-1.4, 1.4]) T.block(METAL, 0xe3e0da, x + u * c - d * s, g + .15, z + u * s + d * c, .7, 1.75, .5, t, { solid: true, top: PLAIN, lid: 0xb3262c }); } } sign('MARATHON', 6.5, .7, [x, g + 5.02, z - L / 2 - .08], [x, g + 5.02, z - 99], '#ffffff'); continue; }
    if (!S) { church(T, b, y); continue; }
    b.roof.forEach((r, i) => {
      const [x, z, W, L, t, , , , top] = r, g = b.base, H = top - g, h = T.hall({ x, z, W, L, t, ax: 0, hip: 0, eave: top, top: top - .55 }, g - .6, S.wall, [FLAT, b.id === 961073132 && i ? 0x4c4e50 : 0xc9c6bd], { in_: 0, walls: false }); const c = Math.cos(t), s = Math.sin(t), P = [[-W / 2, L / 2], [W / 2, L / 2], [W / 2, -L / 2], [-W / 2, -L / 2]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]);
      for (let k = 0; k < 4; k++) { const A = P[k], B = P[(k + 1) % 4], f = T.on(A, B); T.wall(...S.wall, A, B, g - .6, top + .1); T.wall(FLAT, 0xb7b4ab, B, A, top - .6, top + .1, { solid: false }); f.patch(PLAIN, S.trim, -.04, f.L + .04, top + .1 - S.band, top + .14, .05); const free = u => { const p = f.at(u, 0, .6); return !b.roof.some(q => q !== r && inside(q, p[0], p[2])); }; if (!free(f.L / 2)) continue;
        if (S.glass.some(([gx, gz]) => gx * f.n[0] + gz * f.n[1] > .8 || gx && gz && f.n[1] < -.8)) { const w = Math.min(f.L * .72, 30); f.store(f.L / 2, g + .25, w, Math.min(2.9, H * .62)); f.patch(METAL, S.trim, f.L / 2 - w / 2 - .4, f.L / 2 + w / 2 + .4, g + Math.min(3.25, H * .72), g + Math.min(3.45, H * .76), .9); f.door(f.L / 2, g + .1, 1.9, 2.3, 0x33373a, .09); } else { f.door(f.L * .3, g + .05, 1.1, 2.15, 0x8a8a84); if (f.L > 20) for (let u = f.L * .5; u < f.L - 5; u += 9) f.patch(GARAGE, 0xb9b7ae, u - 1.6, u + 1.6, g + .1, g + 3.2, .04); }
        for (const [text, sx, sz, w, hh, ink, , at] of S.sign) if (sx * f.n[0] + sz * f.n[1] > .8 && !b.said) { b.said = true; const p = f.at(f.L * at, top + .1 - S.band / 2, .12), q = f.at(f.L * at, top + .1 - S.band / 2, 9); sign(text, w, hh, p, q, ink); } }
      for (let k = 0, n = Math.round(W * L / 260) + 1; k < n; k++) { const u = (k * .618 % 1 - .5) * W * .7, v = (k * .381 % 1 - .5) * L * .6; T.block(METAL, 0xb4b7b6, x + u * c - v * s, top - .6, z + u * s + v * c, 2.2, 1.35, 1.6, t); }
    });
  }
}
function church(T, b, y) {
  const wall = b.name === 'Valleywide Dental' ? [LAP, 0xc4bca9] : [BRICK, 0xa06a50], roof = [SHINGLE, b.name === 'Valleywide Dental' ? 0x3c3f42 : 0x5d5850]; for (const [x, z, W, L, t, ax, hip, eave, top] of b.roof) { const h = T.hall({ x, z, W, L, t, ax: ax || 1, hip, eave: Math.max(eave, b.base + 3), top }, b.base - .6, wall, roof, { in_: .5 }); for (const s of h.sides) for (let u = 2.4; u < s.L - 1.5; u += 3.6) { const p = s.at(u, 0, 1); if (b.roof.some(q => inside(q, p[0], p[2], -.1))) continue; s.window(u, b.base + 1, 1.3, 1.7, 0xf0eee8, 1); } }
  const f = b.roof[0], m = b.name?.startsWith('Grace') ? [903, -326] : b.id === 1396480727 ? [993, -1263.4] : [1033, -1262.9]; T.at = [f[0], f[1]]; T.block(LAP, 0xe9e6dc, m[0], b.base + 2.6, m[1], 4.6, .35, 2.6, 0, { top: SHINGLE, lid: roof[1], solid: true, under: true }); for (const u of [-2, 2]) T.block(PLAIN, 0xf0eee6, m[0] + u, y(m[0], m[1]) - .2, m[1] + (m[1] > -400 ? 1 : -1), .25, 2.95, .25, 0, { solid: true });
}

// Wooden poles with their wires: along Holmes Avenue, University Drive and the lane behind the substation.
export function poles(T, list, y) {
  const lines = [list.filter(p => p[1] > -520).sort((a, b) => a[0] - b[0]), list.filter(p => p[1] < -1330).sort((a, b) => a[0] - b[0]), list.filter(p => p[0] < 744).sort((a, b) => a[1] - b[1])];
  for (const L of lines) L.forEach((p, i) => { const [x, z, H] = p, g = y(x, z), q = L[i + 1] || L[i - 1], a = Math.atan2(q[1] - z, q[0] - x) + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), at = (o, h, r = p) => [r[0] + c * o, y(r[0], r[1]) + h * r[2], r[1] + s * o]; T.at = [x, z]; T.block(PLAIN, 0x6b5a48, x, g - .3, z, .3, H + .3, .3, a, { solid: true }); for (const h of [.93, .78]) T.block(PLAIN, 0x75634f, x, g + H * h, z, 2.6, .12, .12, a); if (i % 3 === 1) T.block(METAL, 0xa7aaa6, x + c * .5, g + H * .62, z + s * .5, .6, 1, .6);
    const n = L[i + 1]; if (n) for (const [o, h] of [[-1.15, .945], [0, .945], [1.15, .945], [-1.1, .795], [1.1, .795], [.2, .55]]) { const A = at(o, h), B = at(o, h, n), sag = Math.hypot(B[0] - A[0], B[2] - A[2]) * .02, m = 5; let e = A; for (let k = 1; k <= m; k++) { const u = k / m, f = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u - 4 * sag * u * (1 - u), A[2] + (B[2] - A[2]) * u]; T.bar(0x1c1d1e, e, f, h < .6 ? .06 : .035); e = f; } } });
}

// Traffic lights over University Drive, as in the aerial: a pole on two corners of each crossing and arms over the lanes. They change on their own.
export function signals(T, y) {
  const spots = [[921.5, -1295.8, 0, -1, 13], [942.5, -1323.5, 0, 1, 13], [1013.5, -1297, 0, -1, 13], [995, -1324.5, 0, 1, 13]], group = new THREE.Group(), geo = new THREE.SphereGeometry(.11, 10, 8), M = [0xff2a1c, 0xffb21c, 0x2cff6a].map(c => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, name: 'nocollide' })), sets = M.map(() => []);
  for (const [x, z, dx, dz, L] of spots) { const g = y(x, z); T.at = [x, z]; T.block(METAL, 0xa9adaf, x, g - .2, z, .28, 7.4, .28, 0, { solid: true }); T.bar(0xa9adaf, [x, g + 6.6, z], [x + dx * L, g + 7, z + dz * L], .18); for (const k of [5, 8.5, 12]) for (const s of [-1, 1]) { const X = x + dx * k + s * .2, Z = z + dz * k, Y = g + 5.75; T.block(PLAIN, 0x1a1b1c, X - s * .1, Y - .1, Z, .26, 1.1, .36); for (let i = 0; i < 3; i++) sets[i].push([X + s * .06, Y + .84 - i * .33, Z]); } }
  sets.forEach((l, i) => { const m = new THREE.InstancedMesh(geo, M[i], l.length), o = new THREE.Object3D(); l.forEach((p, k) => { o.position.set(...p); o.updateMatrix(); m.setMatrixAt(k, o.matrix); }); m.computeBoundingSphere(); group.add(m); });
  group.userData.tick = t => { t %= 60; const on = t < 34 ? 2 : t < 38 ? 1 : 0; M.forEach((m, i) => m.emissiveIntensity = i === on ? 2.2 : .03); }; return group;
}

// The fenced yard of the substation west of Summer Crossing.
export function substation(T, y) {
  const P = [[748, -1038], [789, -1038], [789, -1009], [748, -1009]]; T.at = [768, -1024]; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], n = 8; for (let k = 0; k < n; k++) { const A = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], B = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n], h = y(...A), e = y(...B); T.wall(RAIL, 0x9aa0a0, A, B, Math.min(h, e) - .05, Math.min(h, e) + 2.3); } }
  for (let i = 0; i < 5; i++) for (const z of [-1031, -1024, -1016]) { const x = 754 + i * 7, g = y(x, z); T.block(METAL, 0x9aa19f, x, g, z, .3, 7, .3, 0, { solid: true }); if (i < 4) T.bar(0x8d9492, [x, g + 6.8, z], [x + 7, g + 6.8, z], .22); } for (const x of [760, 774]) { const g = y(x, -1020); T.block(METAL, 0x7f8a86, x, g, -1020, 4, 3.2, 2.6, 0, { solid: true }); T.block(METAL, 0x949d9a, x, g + 3.2, -1020, 2.6, 1, .9); }
}
