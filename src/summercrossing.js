// Summer Crossing: eleven rows of two-storey town houses, four deep blocks of flats, the office with its pool, and what stands in the lots between them.
// Places, sizes, roof steps, gables and heights are measured in the lidar of 2024 and on the aerial of 2026 (tools/east_homes.json); no photo of the walls was to be had, so brick and siding,
// their colours, windows, doors and railings are guesses that fit the year they were built (1974).
import * as THREE from 'three';
import { BRICK, LAP, SHINGLE, WOOD, METAL, STONE, PLAIN, FENCE, RAIL, FLAT } from './town.js';

const WALL = [BRICK, 0x8f6248], SIDE = [LAP, 0xb8aa8c], ROOF = [SHINGLE, 0x7c705f], TRIM = 0xd6d0c0, DOOR = 0x5a2d24, UP = 2.72;      // UP: from floor to floor
const at = (b, u, v) => [b.x + u * Math.cos(b.t) - v * Math.sin(b.t), b.z + u * Math.sin(b.t) + v * Math.cos(b.t)];

export function buildCrossing(T, e, y, bush, sign) {
  const top = (b, u, v) => { const p = at(b, u, v); return y(p[0], p[1]); };
  for (const b of e.apart) { T.at = [b.x, b.z]; (b.kind === 'row' ? row : block)(b); }

  function stretch(b, [u0, u1, v0, v1, ridge], in_ = .45) {
    const c = at(b, (u0 + u1) / 2, (v0 + v1) / 2), h = T.hall({ x: c[0], z: c[1], W: u1 - u0, L: v1 - v0, t: b.t, ax: 1, hip: 0, eave: b.eave, top: ridge ?? b.top }, b.g - .8, WALL, ROOF, { in_, flush: true, gable: SIDE, trim: TRIM }), F = b.g + .18;
    for (const s of h.sides) s.patch(...SIDE, 0, s.L, F + UP - .12, h.yWall, .03); for (const s of h.sides) s.patch(PLAIN, TRIM, 0, s.L, F + UP - .2, F + UP - .1, .05); return { ...h, F, front: b.side > 0 ? h.sides[0] : h.sides[2], back: b.side > 0 ? h.sides[2] : h.sides[0], f: u => b.side > 0 ? u - u0 : u1 - u, r: u => b.side > 0 ? u1 - u : u - u0 };
  }

  // the small gables over the front: `w` half as wide as they are, `r` how high above the eaves
  function gable(b, S, c, w, r) { const s = S.find(q => c > q[0] && c < q[1]), v = b.side > 0 ? s[3] : s[2], k = (b.top - b.eave) / ((s[3] - s[2]) / 2), d = r / k, q = (u, o, h) => { const p = at(b, u, v - b.side * o); return [p[0], h, p[1]]; }, A = q(c - w, 0, b.eave), B = q(c + w, 0, b.eave), M = q(c, -.05, b.eave + r), N = q(c, d, b.eave + r), a = q(c - w + .25, .42, b.eave - .1), e_ = q(c + w - .25, .42, b.eave - .1), m = q(c, .42, b.eave + r - .16);
    for (const E of [A, B]) T.face(...ROOF, [E, M, N], [[0, 0], [2, 0], [2, 2]]); T.face(...SIDE, b.side > 0 ? [a, e_, m] : [e_, a, m], [[0, 0], [w * 2, 0], [w, r]]); T.bar(TRIM, A, M, .14); T.bar(TRIM, B, M, .14); }

  function row(b) {
    const F = b.g + .18; for (const S of b.parts) {
      const h = stretch(b, S), n = Math.max(1, Math.round((S[1] - S[0]) / 6.7)), w = (S[1] - S[0]) / n;
      for (let i = 0; i < n; i++) { const c = S[0] + w * (i + .5), d = c + w * .28 * (i % 2 ? -1 : 1), o = c - w * .2 * (i % 2 ? -1 : 1), f = h.front, r = h.back;
        f.door(h.f(d), F, .95, 2.05, DOOR, .06); f.box(PLAIN, TRIM, h.f(d), F + 2.25, .45, 1.7, .14, .95, { top: SHINGLE, lid: ROOF[1], under: true }); for (const k of [-.72, .72]) f.box(PLAIN, TRIM, h.f(d) + k, F, .82, .1, 2.25, .1); { const p = f.at(h.f(d), 0, .7); T.block(STONE, 0xbdb7aa, p[0], b.g - .5, p[2], 1.8, .62, 1.4, b.t, { solid: true }); }
        f.window(h.f(o), F + .75, 1.8, 1.35, 0xefece4, 2, 2); for (const u of [d, o]) f.window(h.f(u), F + UP + .75, u === o ? 1.6 : 1, 1.25, 0xefece4, u === o ? 2 : 1, 2);
        r.window(h.r(c - .9), F, 1.8, 2.05, 0xe5e2d9, 2, 2); r.window(h.r(c + 1.5), F + 1, .9, 1, 0xefece4, 1); for (const u of [-1.5, 1.3]) r.window(h.r(c + u), F + UP + .8, 1.15, 1.2, 0xefece4, 1); r.box(METAL, 0xb9bdb6, h.r(c + 2.6), b.g - .1, .7, .8, .85, .8);
        // on the garden side a fence between two homes, with a small store at its end
        const v = b.side > 0 ? S[2] + .45 : S[3] - .45, q = k => at(b, c - w / 2, v - b.side * k), y0 = top(b, c, v - b.side * 2) - .15; if (i % 2 === 0) { T.wall(FENCE, 0x8d7a64, q(0), q(2.4), y0, y0 + 2); T.wall(FENCE, 0x8d7a64, q(2.4), q(0), y0, y0 + 2, { solid: false }); const p = q(3.2); T.block(LAP, SIDE[1], p[0], y0, p[1], 2.3, 2.25, 1.5, b.t, { top: SHINGLE, lid: ROOF[1], solid: true }); }
        for (const k of [-1, 1]) { const p = at(b, d + k * 1.5, (b.side > 0 ? S[3] : S[2]) + b.side * .45); bush(p[0], p[1], .5, .75); } { const p = at(b, o, (b.side > 0 ? S[3] : S[2]) + b.side * .4); bush(p[0], p[1], .55, .7); } }
      for (const s of [h.sides[1], h.sides[3]]) if (s.L > 5) s.window(s.L / 2, F + UP + .8, .9, 1.1, 0xefece4, 1);
    }
    for (const c of b.gables) gable(b, b.parts, c, 2.25, 1.9); { const m = (b.parts[1][0] + b.parts[1][1]) / 2; for (const c of [m - 3.7, m + 3.7]) gable(b, b.parts, c, 1, .62); }
  }

  function block(b) {
    const F = b.g + .18; for (const S of b.parts) {
      const wide = S[3] - S[2] > 18, h = stretch(b, S, wide ? 2.15 : .45), L = S[1] - S[0]; for (const f of [h.front, h.back]) {
        if (wide) {      // a roof wide enough for two porches side by side, one above the other
          f.box(PLAIN, 0xcfc8b8, L / 2, F + UP - .22, .85, L - .1, .2, 1.7, { under: true, solid: true }); { const p = f.at(L / 2, 0, .85); T.block(STONE, 0xb9b4a8, p[0], b.g - .5, p[2], L - .1, .62, 1.7, b.t, { solid: true }); }
          for (const u of [.1, L / 2, L - .1]) f.box(...SIDE, u, F, .85, .16, b.eave - F, 1.7, { solid: true }); for (const u of [L * .25, L * .75]) f.box(PLAIN, TRIM, u, F, 1.62, .14, b.eave - F, .14, { solid: true });
          for (const k of [0, 1]) { const a = f.at(.2 + k * L / 2, 0, 1.66), c = f.at(L / 2 * (k + 1) - .1, 0, 1.66); T.wall(RAIL, 0x3a3632, [a[0], a[2]], [c[0], c[2]], F + UP, F + UP + 1.05); for (const l of [0, 1]) { f.window(L * (.16 + k * .5), F + l * UP, 1.9, 2.05, 0xe5e2d9, 2, 2); f.window(L * (.38 + k * .5), F + l * UP + .8, 1.3, 1.2, 0xefece4, 1); } }
        } else { const n = Math.max(1, Math.round(L / 7.6)), w = L / n; for (let i = 0; i < n; i++) { const c = w * (i + .5); if (L > 6) { for (const l of [0, 1]) { f.window(c, F + l * UP, 1.9, 2.05, 0xe5e2d9, 2, 2); for (const k of [-.33, .33]) f.window(c + w * k, F + l * UP + .85, 1.15, 1.2, 0xefece4, 1); } f.box(PLAIN, 0xcfc8b8, c, F + UP - .22, .7, 3.2, .2, 1.4, { under: true, solid: true });
          const r = [f.at(c - 1.55, 0, 0), f.at(c - 1.55, 0, 1.36), f.at(c + 1.55, 0, 1.36), f.at(c + 1.55, 0, 0)].map(p => [p[0], p[2]]); for (let k = 0; k < 3; k++) T.wall(RAIL, 0x3a3632, r[k], r[k + 1], F + UP, F + UP + 1.05); for (const k of [-1.5, 1.5]) f.box(PLAIN, TRIM, c + k, F - .3, 1.32, .12, UP + .1, .12, { solid: true }); } else for (const l of [0, 1]) f.window(c, F + l * UP + .85, 1.3, 1.2, 0xefece4, 2, 2); { const p = f.at(c + w * .36, 0, .8); bush(p[0], p[2], .5, .7); } } }
      }
    }
    for (const S of [b.parts[0], b.parts.at(-1)]) { const i = S === b.parts[0] ? 3 : 1, c = at(b, S[i === 3 ? 0 : 1], (S[2] + S[3]) / 2), d = i === 3 ? -1 : 1, n = [Math.cos(b.t) * d, Math.sin(b.t) * d], f = T.on([c[0] + n[1] * 5, c[1] - n[0] * 5], [c[0] - n[1] * 5, c[1] + n[0] * 5]); for (const u of [2.5, 7.5]) for (const l of [0, 1]) f.window(u, F + l * UP + .85, 1, 1.2, 0xefece4, 1, 2, .07); }
    // the open passage through the house: a walk below, stairs on one side of it, and the landing the upper flats open on
    for (const [u0, u1, v0, v1, ridge] of b.gaps) {
      const c = at(b, (u0 + u1) / 2, (v0 + v1) / 2), W = u1 - u0, s = b.side, vf = s > 0 ? v1 - .5 : v0 + .5, vb = s > 0 ? v0 + .5 : v1 - .5, inn = k => vf - s * k, us = u0 + .56, uw = u0 + 1.12 + (W - 1.12) / 2, run = 4.7, a = 1.1; T.hall({ x: c[0], z: c[1], W, L: v1 - v0, t: b.t, ax: 1, hip: 0, eave: b.eave - .25, top: ridge }, b.g, WALL, ROOF, { walls: false, flush: true, trim: TRIM });
      T.block(STONE, 0xb9b4a8, c[0], b.g - .5, c[1], W, .62, v1 - v0 - .6, b.t, { solid: true }); for (let i = 0; i < 15; i++) { const p = at(b, us, inn(a + run * (i + .5) / 15)); T.block(STONE, 0xa9a498, p[0], F - .06 + UP * (i + 1) / 15 - .07, p[1], 1.06, .07, .36, b.t); } const q = (u, k, h) => { const p = at(b, u, inn(k)); return [p[0], h, p[1]]; };
      T.hard.push(...q(u0, a - .12, F - .06), ...q(u0 + 1.1, a - .12, F - .06), ...q(u0 + 1.1, a + run, F + UP), ...q(u0, a - .12, F - .06), ...q(u0 + 1.1, a + run, F + UP), ...q(u0, a + run, F + UP)); T.bar(0x4a443d, q(u0 + 1.1, a, F + .9), q(u0 + 1.1, a + run, F + UP + .95), .06); T.bar(0x4a443d, q(u0 + 1.1, a, F - .1), q(u0 + 1.1, a + run, F + UP - .1), .16); T.bar(0x4a443d, q(u0 + 1.1, a, F - .05), q(u0 + 1.1, a, F + .9), .06);
      const deep = Math.abs(vb - vf) - a - run, m = at(b, (u0 + u1) / 2, inn(a + run + deep / 2)); T.block(PLAIN, 0xcfc8b8, m[0], F + UP - .2, m[1], W, .2, deep, b.t, { solid: true, under: true, top: STONE, lid: 0xb0aa9d }); T.wall(RAIL, 0x3a3632, at(b, u0, vb), at(b, u1, vb), F + UP, F + UP + 1.05); T.wall(RAIL, 0x3a3632, at(b, u0 + 1.12, inn(a + run)), at(b, u1, inn(a + run)), F + UP, F + UP + 1.05);
      for (const [u, d] of [[u0, 1], [u1, -1]]) { const A = at(b, u, s * d > 0 ? inn(a + run) : vb), B = at(b, u, s * d > 0 ? vb : inn(a + run)), flip = ((B[0] - A[0]) * -Math.sin(b.t) + (B[1] - A[1]) * Math.cos(b.t)) * d < 0, f = flip ? T.on(A, B) : T.on(B, A); for (const l of [0, 1]) for (const k of [.3, .75]) f.door(f.L * k, F + l * UP, .92, 2.03, DOOR, .05); }
    }
  }

  // ---- the office: gables side by side, a porch, and the pool behind it
  { const [x, z, , , t] = e.buildings.find(b => b.kind === 'office').roof[0], g = Math.max(...[-8, 0, 8].map(u => y(x + u * Math.cos(t), z + u * Math.sin(t)))), c = Math.cos(t), s = Math.sin(t), P = (u, v) => [x + u * c - v * s, z + u * s + v * c]; T.at = [x, z];
    for (const [u0, u1, v0, v1] of [[-10, -3.2, -9.5, 9.5], [-3.2, 3.6, -9.5, 8], [3.6, 10, -7, 5.5]]) { const p = P((u0 + u1) / 2, (v0 + v1) / 2), h = T.hall({ x: p[0], z: p[1], W: u1 - u0, L: v1 - v0, t, ax: 2, hip: 0, eave: g + 2.9, top: 17.05 }, g - .7, WALL, ROOF, { gable: SIDE, trim: TRIM }); for (const f of h.sides) { if (f.L < 7) { f.window(f.L / 2, g + .3, 2.4, 2.2, 0xefece4, 3, 3); } else for (let u = 2.2; u < f.L - 1; u += 3.4) f.window(u, g + 1, 1.2, 1.3, 0xefece4, 1); } }
    sign('LEASING OFFICE', 3.4, .42, (p => [p[0], g + 2.75, p[1]])(P(6.8, 5.62)), (p => [p[0], g + 2.75, p[1]])(P(6.8, 30)), '#3b3128'); const p = P(12.6, -1); T.hall({ x: p[0], z: p[1], W: 4.6, L: 7, t, ax: 2, hip: 0, eave: g + 2.5, top: g + 3.8 }, g, WALL, ROOF, { walls: false, trim: TRIM }); for (const [u, v] of [[10.6, -4], [14.6, -4], [10.6, 2], [14.6, 2]]) { const q = P(u, v); T.block(PLAIN, TRIM, q[0], y(...q) - .2, q[1], .18, g + 2.7 - y(...q), .18, t, { solid: true }); }
  }
  const deck = [[1015, -1139], [1024.5, -1147.5], [1029.5, -1152], [1031.5, -1148], [1037.4, -1135.6], [1035.8, -1131.8], [1020, -1125.5], [1016, -1127], [1010.5, -1134.5]], Y = Math.max(...e.pool.map(p => y(...p))) + .06, water = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(e.pool.map(([x, z]) => new THREE.Vector2(x, -z)))), new THREE.MeshStandardMaterial({ color: 0x1f6f78, roughness: .06, metalness: .1, name: 'nocollide' })); water.rotation.x = -Math.PI / 2; water.position.y = Y; T.at = [1022, -1138];
  e.pool.forEach((a, i) => { const b = e.pool[(i + 1) % e.pool.length]; T.bar(0xd9d4c8, [a[0], Y - .03, a[1]], [b[0], Y - .03, b[1]], .34); });
  deck.forEach((a, i) => { const b = deck[(i + 1) % deck.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3); for (let k = 0; k < n; k++) { if (i === 8 && k === 1) continue; const p = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], q = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n], h = Math.min(y(...p), y(...q)) - .04; T.wall(RAIL, 0x2c2e30, p, q, h, h + 1.35); T.bar(0x2c2e30, [p[0], h, p[1]], [p[0], h + 1.4, p[1]], .07); } });
  for (const [x, z, a] of [[1017.5, -1128.2, .4], [1020.2, -1127.6, .4], [1023, -1128.6, .4], [1035.4, -1137.6, 1.9], [1034.2, -1140.4, 1.9], [1033, -1143, 1.9]]) lounger(T, x, y(x, z), z, a, 0xe8e6df);

  // ---- in the lots: bins behind fences, the roof over a few bays, the sign on the strip between the ways in, lamps, letter boxes, the lawn for dogs
  for (const [x, z, a] of [[890.2, -1074, 0], [1086.6, -1153, -.18]]) { T.at = [x, z]; const c = Math.cos(a), s = Math.sin(a), q = (u, v) => [x + u * c - v * s, z + u * s + v * c], g = y(x, z) - .05, P = [q(3.4, 2.4), q(3.4, -2.6), q(-3.4, -2.6), q(-3.4, 2.4)]; for (let i = 0; i < 3; i++) { T.wall(FENCE, 0x84705a, P[i], P[i + 1], g, g + 1.9); } for (const u of [-1.5, 1.5]) { const p = q(u, -.9); T.block(METAL, 0x2f5a3e, p[0], g + .1, p[1], 1.9, 1.35, 1.6, a, { solid: true, top: PLAIN, lid: 0x24282a }); } }
  { const x = 1104.7, z = -1138.2, a = 1.0961, g = y(x, z), c = Math.cos(a), s = Math.sin(a); T.at = [x, z]; T.block(METAL, 0x8fa3b3, x, g + 2.75, z, 14, .22, 5.4, a, { under: true, solid: true }); for (const u of [-6.4, 0, 6.4]) for (const v of [-2.3, 2.3]) { const X = x + u * c - v * s, Z = z + u * s + v * c; T.block(METAL, 0xd5d8d6, X, y(X, Z) - .2, Z, .13, g + 2.9 - y(X, Z), .13, a, { solid: true }); } }
  { const x = 1006.4, z = -1099.6, a = .5, g = y(x, z); T.at = [x, z]; T.block(BRICK, WALL[1], x, g - .3, z, 3.9, 1.75, .5, a, { solid: true, top: STONE, lid: 0xcfc9bb }); for (const k of [1, -1]) { const nx = -Math.sin(a) * k, nz = Math.cos(a) * k; T.block(STONE, 0xe6dfcd, x + nx * .27, g + .35, z + nz * .27, 3.3, .85, .04, a); sign('SUMMER CROSSING', 3, .4, [x + nx * .31, g + .8, z + nz * .31], [x + nx * 9, g + .8, z + nz * 9], '#3b4a34'); } for (const u of [-2.6, -1.3, 0, 1.3, 2.6]) bush(x + u * Math.cos(a) - .9 * -Math.sin(a), z + u * Math.sin(a) - .9 * Math.cos(a), .4, .5); }
  for (const [x, z] of [[839, -1052], [868, -1051.8], [896, -1051.8], [913, -1049], [955, -1063.6], [987, -1067.5], [948, -1027.5], [1036.5, -1187.5], [1050, -1158.5], [1031, -1149.5], [1078, -1216.4], [1078.2, -1191], [1111, -1215], [1108.6, -1184], [1099, -1127], [1128.6, -1132.2], [1142.6, -1103.5], [1059.5, -1104.5], [1043.5, -1100.5], [1032, -1056]]) { T.at = [x, z]; const g = y(x, z); T.block(METAL, 0x3c3a37, x, g - .2, z, .13, 6.2, .13, 0, { solid: true }); T.block(METAL, 0x3c3a37, x, g + 5.95, z, .75, .16, .32, x * 3, { under: true }); }
  { const x = 1006.2, z = -1165.6, g = y(x, z); T.at = [x, z]; for (let i = 0; i < 4; i++) T.block(METAL, 0xb8b4a8, x + i * .85, g - .1, z + i * .1, .78, 1.55, .45, .12, { solid: true }); }
  { const P = [[1021, -1095.6], [1036.6, -1104.8], [1042, -1099.6], [1032, -1086], [1023.4, -1086.6]]; T.at = [1030, -1095]; P.forEach((a, i) => { const b = P[(i + 1) % P.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3); for (let k = 0; k < n; k++) { if (i === 4 && k === 1) continue; const p = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], q = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n], h = Math.min(y(...p), y(...q)) - .04; T.wall(RAIL, 0x8f9596, p, q, h, h + 1.25); T.bar(0x8f9596, [p[0], h, p[1]], [p[0], h + 1.3, p[1]], .07); } }); const g = y(1030, -1093); T.block(WOOD, 0x7b6248, 1030, g + .42, -1093, 1.7, .07, .45, .5, { solid: true }); for (const k of [-.65, .65]) T.block(METAL, 0x33363a, 1030 + k * .88, g - .1, -1093 + k * .48, .08, .52, .4, .5); T.block(PLAIN, 0xe9e6da, 1022.93, y(1022.9, -1088.1) + .6, -1088.08, 1.5, .5, .04, 1.309); sign('DOG PARK', 1.3, .3, [1022.87, y(1022.9, -1088.1) + .85, -1088.06], [1003.55, y(1022.9, -1088.1) + .85, -1082.9], '#2f4a33'); }
  return [water];
}

export function lounger(T, x, g, z, a, hex) { const c = Math.cos(a), s = Math.sin(a), q = (u, h, v) => [x + u * c - v * s, g + h, z + u * s + v * c]; T.face(PLAIN, hex, [q(-.32, .34, -.4), q(.32, .34, -.4), q(.32, .34, .95), q(-.32, .34, .95)], [[0, 0], [1, 0], [1, 1], [0, 1]]); T.face(PLAIN, hex, [q(-.32, .34, -.4), q(.32, .34, -.4), q(.32, .85, -1), q(-.32, .85, -1)], [[0, 0], [1, 0], [1, 1], [0, 1]]); for (const u of [-.3, .3]) for (const v of [-.35, .85]) T.bar(0x8d9092, q(u, 0, v), q(u, .34, v), .04); }
