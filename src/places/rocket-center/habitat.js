import * as THREE from 'three';
import { skin } from '../campus/jones.js';

// The camp's long house: on both sides two white tubes lie one over the other above a set-back floor, cut by crosswise blocks with round white towers.
// Outline from the map, heights of roof, tubes and towers from the 2024 lidar; how far the lowest floor stands back, and its windows, are guesses.
const O = [-714.3, 1297.4], D = [.643, .766], N = [-.766, .643], G = 3.7, ROOF = 16, TOWER = 17.9;
const at = (s, t) => [O[0] + D[0] * s + N[0] * t, O[1] + D[1] * s + N[1] * t], WINGS = [[0, 21.3], [32.1, 62.9], [73.4, 95.3]], TUBE = { r: 2.2, t: 6.45, y: [9.75, 14.2] };
const arc = (s, t, r, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [s + Math.cos(a) * r, t + Math.sin(a) * r]; }), P = Math.PI;
const CROSS = [[23.5, 30.5, [...arc(27, -8.6, 3.5, P, 2 * P), [30.5, 14.2], [23.5, 14.2]]], [64.8, 71.8, [...arc(68.3, 8, 3.5, 0, P), [64.8, -10.1], [71.8, -10.1]]]];

// Beside the car park of the hall: two very tall flagpoles (tops from the lidar) and the board on two posts. West of the hall two round pieces of a rocket's skin, open at the top; their heights follow from the length of their shadows.
const POLES = [[-1141.4, 1316.4, 45.5], [-1150.6, 1292.8, 45.6]], BOARD = [[-1138.7, 1267.2], [-1137, 1274.6]], SHELLS = [[-1325.4, 1444.3, 4.9, 10.5, 0xdfe1e2], [-1313.2, 1444.5, 5.05, 5.6, 0xc9bda6]];
export function buildYard(K, T, X, L, y, say) {
  for (const [x, z, top] of POLES) { const g = y(x, z); K.box(L.stone, x, g - .3, z, 2.2, .42, 2.2, -.3); K.tube(L.white, x, g, z, .3, .11, top - g, 14); K.put(L.white, new THREE.SphereGeometry(.26, 12, 8).translate(x, top + .15, z)); T.bar(L.steel, [x + .32, g + 1.2, z], [x + .16, top - .5, z], .012); X.tube(L.no, x, g, z, .32, .32, 5, 8); }
  { const [a, b] = BOARD, d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], turn = -Math.atan2(u[1], u[0]), g = y(-1138, 1271), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], p = s => [m[0] + u[0] * s, m[1] + u[1] * s];
    for (const s of [-2.4, 2.4]) { const [x, z] = p(s); K.box(L.grey, x, g - .3, z, .42, 7.4, .42, turn); X.box(L.no, x, g - .3, z, .5, 5, .5, turn); }
    for (const [c, y0, h] of [[L.boardblue, 14.35, 1.7], [L.white, 12.55, 1.8], [L.truss, 11.6, .95]]) K.box(c, m[0], y0, m[1], d, h, .85, turn);
    for (const e of [-1, 1]) { const n = [-u[1] * e, u[0] * e], at_ = v => [m[0] + n[0] * .45, v, m[1] + n[1] * .45]; say('U.S. Space &', 6.4, 1.25, at_(15.2), n, '#f4f5f6'); say('Rocket Center', 6.6, 1.35, at_(13.45), n, '#1d2f63'); } }
  for (const [x, z, r, h, c] of SHELLS) { const g = y(x, z), m = skin(c, 'float f=abs(fract(vW.x)-.5),k=clamp(1.-fwidth(vW.x)*2.,0.,1.);diffuseColor.rgb*=(1.-.14*k*smoothstep(.46,.5,f))*(.78+.34*fbm(vW*vec2(1.7,.35)));', { roughness: .6, metalness: .15 }), ring = (r0, r1, y0, y1) => { const o = new THREE.CylinderGeometry(r1, r0, y1 - y0, 40, 1, true), v = o.attributes.uv; for (let i = 0; i < v.count; i++) v.setXY(i, v.getX(i) * 16, v.getY(i) * (y1 - y0)); o.translate(x, (y0 + y1) / 2, z); K.put(m, o); };
    ring(r, r, g - .4, g + h); ring(r - .12, r - .12, g - .1, g + h); for (const v of [.1, h - .3]) ring(r + .1, r + .1, g + v, g + v + .24); const top = new THREE.RingGeometry(r - .13, r + .1, 40); top.rotateX(-Math.PI / 2); top.translate(x, g + h, z); K.put(m, top); const low = new THREE.CircleGeometry(r - .12, 32); low.rotateX(-Math.PI / 2); low.translate(x, g + .12, z); K.put(L.stain, low); X.tube(L.no, x, g - .4, z, r + .1, r + .1, Math.max(h, 5), 24); }
}

export function buildHabitat(K, T, X, L) {
  const M = { hull: skin(0xe6e8ea, 'float f=abs(fract(vW.x/3.05)-.5),k=clamp(1.-fwidth(vW.x)*1.4,0.,1.);diffuseColor.rgb*=(1.-.16*k*smoothstep(.485,.495,f))*(.93+.1*fbm(vW*vec2(.25,.6)));', { roughness: .45, metalness: .12 }), roof: skin(0xb9b3a0, 'diffuseColor.rgb*=.78+.36*fbm(vW*.45);', { roughness: .95 }), low: skin(0x8c9296, 'float f=step(.5,fract(vW.x/1.5));diffuseColor.rgb*=mix(.45,1.,f);', { roughness: .5 }) };
  const poly = l => l.map(q => at(...q)), v3 = (s, t, y) => { const [x, z] = at(s, t); return [x, y, z]; };
  for (const [a, b] of WINGS) {
    K.prism(M.low, poly([[a + .5, -5], [b - .5, -5], [b - .5, 5], [a + .5, 5]]), G - .6, 7.7, L.old); K.prism(M.hull, poly([[a + .1, -5.6], [b - .1, -5.6], [b - .1, 5.6], [a + .1, 5.6]]), 7.6, ROOF, M.roof); K.slab(L.old, poly([[a + .1, -5.6], [b - .1, -5.6], [b - .1, 5.6], [a + .1, 5.6]]), 7.6);
    for (const e of [-1, 1]) for (const y of TUBE.y) { const n = 16, c = i => { const w = i / n * 2 * P; return [e * TUBE.t + Math.cos(w) * TUBE.r, y + Math.sin(w) * TUBE.r]; }, pos = [], nor = [], uv = [];
        for (let i = 0; i < n; i++) { const [p, q] = [c(i), c(i + 1)], tri = [[a, p, i], [b, p, i], [b, q, i + 1], [a, p, i], [b, q, i + 1], [a, q, i + 1]]; for (const [s, [t, v], k] of tri) { pos.push(...v3(s, t, v)); const w = k / n * 2 * P; nor.push(N[0] * Math.cos(w), Math.sin(w), N[1] * Math.cos(w)); uv.push(s, k / n * 13.8); }
          for (const s of [a, b]) for (const [t, v] of [[e * TUBE.t, y], p, q]) { pos.push(...v3(s, t, v)); nor.push(D[0] * (s === a ? -1 : 1), 0, D[1] * (s === a ? -1 : 1)); uv.push(.4, .4); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); K.put(M.hull, g); }
    for (const e of [-1, 1]) for (let s = a + 2; s < b - 1; s += 6) { const [x, z] = at(s, e * 7.2); K.tube(L.white, x, G - .5, z, .28, .28, 4.6, 8); }
    for (let s = a + 4; s < b - 2; s += 5.6) { const [x, z] = at(s, 0); K.box(L.grey, x, ROOF, z, 1.4, .8, 1.1, -Math.atan2(D[1], D[0])); }
    X.prism(L.no, poly([[a, -8.4], [b, -8.4], [b, 8.4], [a, 8.4]]), 7.6, ROOF); X.prism(L.no, poly([[a + .5, -5], [b - .5, -5], [b - .5, 5], [a + .5, 5]]), G - 1, 7.7);
  }
  // the crosswise blocks with their round ends, the narrow joints beside them, and the round stair towers at both ends
  for (const [s0, s1, l] of CROSS) { K.prism(M.hull, poly(l), G - .8, TOWER, M.roof); X.prism(L.no, poly(l), G - .8, TOWER); for (const [a, b] of [[s0 - 2.3, s0 + .1], [s1 - .1, s1 + 1.8]]) { const r = poly([[a, -5.1], [b, -5.1], [b, 5.4], [a, 5.4]]); K.prism(M.low, r, G - .8, ROOF - .3, M.roof); X.prism(L.no, r, G - .8, ROOF); } for (const [t, v] of [[-3, .9], [2.5, 1.1], [5.5, .8]]) { const [x, z] = at((s0 + s1) / 2, t); K.box(L.grey, x, TOWER, z, 2.6, v, 1.9, -Math.atan2(D[1], D[0])); } }
  for (const [s, e, t] of [[0, -1, 0], [95.3, 1, -.5]]) { const l = poly(e < 0 ? [...arc(s - .6, t, 2.25, P / 2, 1.5 * P), [s + .3, t - 2.25], [s + .3, t + 2.25]] : [...arc(s + .6, t, 2.05, -P / 2, P / 2), [s - .3, t + 2.05], [s - .3, t - 2.05]]); K.prism(M.hull, l, G - .8, TOWER, M.roof); X.prism(L.no, l, G - .8, TOWER); }
}
