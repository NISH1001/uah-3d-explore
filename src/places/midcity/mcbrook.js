// MidCity District, outside: the stone bridge of Topgolf Drive over the brook, the banks beside it, and the red garden chairs on the lawns. From the owner's photos of November 2026 and the satellite picture:
// the bridge is one filled block with the street and a walk on either side, faced with split limestone in thin uneven courses under a smooth coping, with a small arch where the brook goes through.
// Guessed: how high the arch is to the centimetre, the inside of it, the north face (no photo shows it: made like the south one), where exactly each chair stands (they get moved about).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lots } from '../../world/town.js';
import { soon, later, small, dots } from '../../render/letgo.js';
import { touch } from '../../player/lite.js';
import { Mould } from '../../render/realstuff.js';

// The bridge's own measure: s metres along the street towards Topgolf, v across it to the north. midcitystreets.js lays the decks in the same measure.
export const FROM = [-2181.3, -1597.9], TO = [-2192.15, -1604.5], SOUTH = -9.7, NORTH = 10.9;
const L = Math.hypot(TO[0] - FROM[0], TO[1] - FROM[1]), ux = (TO[0] - FROM[0]) / L, uz = (TO[1] - FROM[1]) / L, P = (s, v) => [FROM[0] + ux * s - uz * v, FROM[1] + uz * s + ux * v], O = [-2185, -1600], WATER = 14.33;
const JUNIPER = [0x4d6656, 0x5b7564, 0x42594a], RUST = [0x8a5a34, 0x9c6b3e, 0x754a2c], WILD = [0x6a6a40, 0x7c5a3a, 0x59663c], RED = 0xb42c3e;
// x, z and which way a chair looks (front: sin, cos)
export const CHAIRS = [[-2162.6, -1791.6, .5], [-2159.8, -1790.4, .1], [-2145.4, -1744.6, -1.5], [-2145, -1741.8, -1.75], [-2142.6, -1709, -1.4], [-2142.8, -1706.2, -1.7], [-2183.6, -1571.4, -1.2], [-2185.2, -1568.8, -1], [-1999.6, -1690.6, .6], [-1996.8, -1689.2, -.1], [-1994.4, -1691, -.7], [-1977, -1697.4, 2.6],
  [-2039.8, -1449.6, .9], [-2037.4, -1447.2, -.5], [-2040.6, -1442.2, 2.3], [-2038.2, -1441.4, 3], [-2036.4, -1443.4, -1.9]];
const LAWN = [[[-2188.4, -1590.4], [-2181.4, -1586.2], [-2178.6, -1580], [-2183, -1571.6], [-2199, -1546.6], [-2214, -1555]], [[-2204, -1600.6], [-2186.6, -1589.8], [-2208, -1552], [-2222, -1561], [-2210, -1579]], [[-2176.6, -1608.4], [-2170, -1604.4], [-2164, -1616], [-2154.8, -1637], [-2162, -1640], [-2171, -1622]]];

// The street trees before Hotel Indigo: thin and young in the photos, with the last yellow leaves, where the scan's thick crowns hid the wall with the painting
const YOUNG = [[-2221.5, -1457.5], [-2222.5, -1448.5], [-2217.5, -1434.5], [-2211.5, -1495.5], [-2207.5, -1503.5], [-2202.5, -1514.5], [-2197.5, -1521.5]], GOLD = [0xb98a34, 0xc79a45, 0x9c6f2c, 0xa87a30];
const near = (x, z) => x > -2262 && x < -2130 && z > -1660 && z < -1540;
// scan trees in the walls or on the walks of the bridge
export const drop = ([x, z]) => { if (YOUNG.some(t => Math.hypot(t[0] - x, t[1] - z) < 2.6)) return true; if (!near(x, z)) return false; const s = (x - FROM[0]) * ux + (z - FROM[1]) * uz, v = -(x - FROM[0]) * uz + (z - FROM[1]) * ux; return s > -8.5 && s < 22 && v > SOUTH - 5 && v < NORTH + 2.5; };
// North of the bridge a paved walk follows each bank, from the satellite picture: width, then the middle line; the scan had them as blotches (BANKS: the grass that belongs beside them).
// South of it the older satellite picture has strips of bare soil along the water; the owner's photo of November 2026 shows grass there (SOIL)
const BANKS = [[[-2187, -1660], [-2164, -1660], [-2167, -1640], [-2177.4, -1618], [-2180.8, -1609], [-2187.4, -1612.6], [-2186, -1624], [-2182, -1640]], [[-2178, -1608.6], [-2165.4, -1602.8], [-2160.6, -1611], [-2156.4, -1624], [-2153, -1634], [-2160, -1642], [-2168, -1630], [-2176.4, -1616]]];
const WALKS = [[5, [-2171.9, -1662], [-2172.2, -1648.9], [-2173.3, -1637.8], [-2176.1, -1628.9], [-2179.6, -1621.1], [-2183.2, -1612]], [3.6, [-2177.2, -1609], [-2171.7, -1617.2], [-2166.2, -1625.6], [-2158.3, -1633.3], [-2151.7, -1638.4]]], SOIL = [[7.5, [-2193.6, -1596.2], [-2201.7, -1586.7], [-2212.8, -1577.2], [-2226.1, -1569.4], [-2234, -1564.6]], [6, [-2187.4, -1592], [-2193.4, -1581.1], [-2197, -1573.3], [-2203, -1557]]];
export function paint(q) { for (const l of [...LAWN, ...BANKS]) { q.fillStyle = '#000'; q.beginPath(); l.forEach(([x, z], i) => q[i ? 'lineTo' : 'moveTo'](x, z)); q.closePath(); q.fill(); } q.save(); q.lineJoin = 'round'; q.lineCap = 'butt'; for (const [w, ...l] of [...SOIL, ...WALKS]) { q.strokeStyle = w > 5 ? '#000' : '#0f0'; q.lineWidth = w; q.beginPath(); l.forEach(([x, z], i) => q[i ? 'lineTo' : 'moveTo'](x, z)); q.stroke(); } q.restore(); }

// Split limestone, 3.2 m square: courses 5 to 17 cm high, stones 20 cm to 1 m long, cream to grey, hardly any joint. As a picture and as a height map from the same throws.
const SIDE = 3.2;
function ledge(bump) {
  return soon(later(1024, 1024, q => { const r = lots(4711), N = 1024, k = N / SIDE; q.fillStyle = bump ? '#000' : '#857d70'; q.fillRect(0, 0, N, N); let y = 0; while (y < N - 2) { let h = (.05 + r() ** 1.6 * .12) * k; if (N - y - h < 14) h = N - y; const off = r() * 300; let x = -off; while (x < N) { const w = Math.min(N + 300, (.2 + r() ** 1.4 * .85) * k), t = r(), g = r(), e = 1.6;
    if (bump) { const v = 120 + t * 110; const G = q.createLinearGradient(0, y, 0, y + h); G.addColorStop(0, `rgb(${v * .8},${v * .8},${v * .8})`); G.addColorStop(.3, `rgb(${v},${v},${v})`); G.addColorStop(1, `rgb(${v * .72},${v * .72},${v * .72})`); q.fillStyle = G; } else { const v = 196 + t * 34; q.fillStyle = `rgb(${v + 6 | 0},${v - 5 - g * 6 | 0},${v - 24 - g * 16 | 0})`; }
    q.fillRect(x + e, y + e, w - e * 2, h - e * 2);
    // the split face: slanting ridges and small breaks
    for (let i = 0, n = w * h / 150; i < n; i++) { const a = x + e + r() * (w - 8), b = y + e + r() * (h - 4), l = Math.min(6 + r() * 34, x + w - a - 2), d = r(); q.strokeStyle = bump ? (d < .5 ? '#0003' : '#fff2') : d < .5 ? 'rgba(120,108,92,.16)' : 'rgba(255,252,242,.22)'; q.lineWidth = .7 + r() * 2; q.beginPath(); q.moveTo(a, b); q.lineTo(a + l, Math.max(y + e, Math.min(y + h - e, b + (r() - .6) * 9))); q.stroke(); }
    if (!bump && g > .82) { q.fillStyle = 'rgba(150,120,84,.14)'; q.fillRect(x + e, y + e, w - e * 2, h - e * 2); } x += w; } y += h; } }, touch ? dots(1024, SIDE) : 1));
}
const stone = () => { const map = ledge(false), bump = small(ledge(true), 'R8'); map.colorSpace = THREE.SRGBColorSpace; for (const t of [map, bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / SIDE, 1 / SIDE); t.anisotropy = 8; } const m = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.2, roughness: .93, name: 'nocollide' }); return wet(m); };
// Damp and brown just over the water, streaks of rain below the coping
function wet(m) { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <color_fragment>', `#include <color_fragment>\n{float a=vB.x+vB.z,h=vB.y-${WATER.toFixed(2)},w=.5+.5*sin(a*2.1)*sin(a*.77+1.3);diffuseColor.rgb*=mix(vec3(.5,.46,.38),vec3(1.),smoothstep(.02,.32+.3*w,h));diffuseColor.rgb*=1.-.13*smoothstep(1.4,3.4,h)*pow(.5+.5*sin(a*5.3+sin(a*1.7)*2.),4.);}`); }; m.customProgramCacheKey = () => 'brookstone'; return m; }

function* bridge(g, K, G) {
  const face = [], smooth = [], dark = [], X = new THREE.Vector3(ux, 0, uz), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(-uz, 0, ux), arcs = [], A = -7.4, B = 20.6, W = 1.15, UP = 1.05;
  for (const [v0, v1, out, top] of [[SOUTH - .45, SOUTH, -1, 17.92], [NORTH, NORTH + .45, 1, 18.17]]) {
    const put = (o, v) => o.applyMatrix4(new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(P(0, v)[0], 0, P(0, v)[1])), low = s => Math.min(...[-.6, 0, .6].map(e => G(...P(s, (v0 + v1) / 2 + e)))) - .6; let m = 0, y = 1e9; for (let s = 0; s < 13; s += .25) { let t = 0; for (let e = -1; e <= 1; e += .25) t += low(s + e); if (t < y) { y = t; m = s; } }
    const S = new THREE.Shape(), arc = (r, n = 22) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [m + Math.cos(a) * r, WATER + UP + Math.sin(a) * r * 1.12]; }); S.moveTo(A, low(A)); for (let s = A + .5; s < m - W; s += .5) S.lineTo(s, low(s)); S.lineTo(m - W, low(m) - .4); for (const p of arc(W)) S.lineTo(...p); S.lineTo(m + W, low(m) - .4); for (let s = m + W + .3; s < B; s += .5) S.lineTo(s, low(s)); S.lineTo(B, low(B)); S.lineTo(B, top); S.lineTo(A, top); yield;
    face.push(put(new THREE.ExtrudeGeometry(S, { depth: v1 - v0, bevelEnabled: false }), v0)); const R = new THREE.Shape(), o = arc(W + .3); R.moveTo(m - W - .3, WATER - 1); for (const p of o) R.lineTo(...p); R.lineTo(m + W + .3, WATER - 1); R.lineTo(m + W, WATER - 1); for (const p of arc(W).reverse()) R.lineTo(...p); R.lineTo(m - W, WATER - 1); smooth.push(put(new THREE.ExtrudeGeometry(R, { depth: .07, bevelEnabled: false }), out < 0 ? v0 - .07 : v1));
    for (let s = A - .04; s < B; s += 1.22) { const w = Math.min(1.212, B + .04 - s); smooth.push(put(new THREE.BoxGeometry(w, .13, .57).translate(s + w / 2, top + .065, (v1 - v0) / 2), v0)); } arcs.push([[m - W, WATER - 1.4], ...arc(W), [m + W, WATER - 1.4]].map(([s, y]) => { const q = P(s, out < 0 ? SOUTH : NORTH); return [q[0], y, q[1]]; }));
  }
  for (let i = 1; i < arcs[0].length; i++) { const [a, b, c, d] = [arcs[0][i - 1], arcs[0][i], arcs[1][i], arcs[1][i - 1]]; dark.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const add = (o, mat) => { const m = new THREE.Mesh(o, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; }, F = mergeGeometries(face.map(o => o.index ? o.toNonIndexed() : o)), M = mergeGeometries(smooth.map(o => o.index ? o.toNonIndexed() : o)), T = new THREE.BufferGeometry(); add(F, stone()); add(M, wet(new THREE.MeshStandardMaterial({ color: 0xcfc9bc, roughness: .86, name: 'nocollide' })));
  T.setAttribute('position', new THREE.Float32BufferAttribute(dark, 3)); T.computeVertexNormals(); add(T, new THREE.MeshStandardMaterial({ color: 0x77736a, roughness: .95, side: THREE.DoubleSide, name: 'nocollide' })); for (const o of [F, M, T]) { K.T.hard.push(...o.attributes.position.array); yield; } yield;
}

// A chair of painted boards with a low seat, a fan of five slats behind and broad arms
function chair(M, x, y, z, t) {
  M.at(x - O[0], y, z - O[1], t, () => { const b = (w, h, d, X, Y, Z, rx = 0, rz = 0) => M.geo('paint', RED, new THREE.BoxGeometry(w, h, d), X, Y, Z, rx, 0, rz);
    for (const e of [-1, 1]) { b(.034, .56, .1, e * .315, .27, .33, -.06); b(.03, .125, 1.02, e * .275, .235, -.07, -.31); b(.135, .026, .76, e * .345, .56, .1, -.05); b(.03, .11, .09, e * .345, .5, .34); b(.034, .42, .055, e * .315, .37, -.27, .12); }
    for (let i = 0; i < 6; i++) b(.55, .022, .083, 0, .405 - i * .0285, .345 - i * .092, -.31); b(.56, .1, .024, 0, .355, .395);
    for (let i = -2; i <= 2; i++) { const h = [.8, .775, .7][Math.abs(i)]; b(.1, h, .02, i * .108, .27 + h / 2 * .94, -.2 - h / 2 * .34, -.35, -i * .035); M.geo('paint', RED, new THREE.CylinderGeometry(.05, .05, .02, 10), i * .108 + i * .035 * h * .5, .27 + h * .94, -.2 - h * .34, Math.PI / 2 - .35); }
    for (const [Y, Z] of [[.42, -.275], [.78, -.41]]) b(.56, .06, .024, 0, Y, Z, -.35); M.block(-.36, .36, 0, .5, -.35, .38); });
}

export const MIDDLE = [-2170, -1580], SIGHT = 700;
export function* build(K, terrain) {
  const G = (x, z) => terrain.heightAt(x, z), M = new Mould(), r = lots(99), g = new THREE.Group(), out = new THREE.Group(); yield* bridge(out, K, G);
  // bark round a tree or before the wall, laid over the slope
  const bark = (x, z, R, S, turn, n = 26) => { const at = (k, i) => { const a = i / n * 6.2832, w = 1 + .1 * Math.sin(a * 3 + x), c = Math.cos(a) * R * k * w, d = Math.sin(a) * S * k * w, X = x + c * Math.cos(turn) - d * Math.sin(turn), Z = z + c * Math.sin(turn) + d * Math.cos(turn); return [X - O[0], G(X, Z) + (k > .95 ? .015 : .07), Z - O[1]]; }; for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const q = [at((k + 1) / 4, i + 1), at((k + 1) / 4, i), at(k / 4, i), at(k / 4, i + 1)]; M.quad('mulch', 0x8f9a94, q, q.map(p => [p[0], p[2]])); } };
  // a young bald cypress in its autumn brown
  const cypress = (x, z, h) => { const X = x - O[0], Z = z - O[1], y = G(x, z); M.rod('felt', 0x7a6a58, [[X, y - .1, Z], [X + .03, y + h * .5, Z], [X, y + h * .97, Z]], .035, 7); for (let i = 0; i < 9; i++) { const t = i / 8; M.bush(r, X, y + h * (.3 + t * .62), Z, h * .25 * (1 - t * .85) + .04, h * .12, RUST, 'leaf', 26, .17); } };
  { const [x, z] = P(-4.6, SOUTH - 3.3), a = Math.atan2(uz, ux); bark(x, z, 4.4, 2.7, a); cypress(...P(-5.4, SOUTH - 2.9), 3.3); for (let i = 0; i < 17; i++) { const [X, Z] = P(-8 + i * .47 + r() * .4, SOUTH - 1.1 - r() * 2.3 - (i % 3) * .5); M.bush(r, X - O[0], G(X, Z), Z - O[1], .45 + r() * .3, .45 + r() * .5, [JUNIPER, WILD, JUNIPER, RUST][i % 4], 'leaf', 38, .17); } } yield;
  for (const [x, z, h] of [[-2181.6, -1577.4, 3.4], [-2190.6, -1563, 3.1], [-2199, -1549.6, 3.3]]) { bark(x, z, 1, 1, 0, 14); cypress(x, z, h); }
  for (const [x, z] of YOUNG) { const X = x - O[0], Z = z - O[1], y = G(x, z), h = 5 + r() * 1.2; M.rod('felt', 0x6e6358, [[X, y - .1, Z], [X + .04, y + h * .4, Z], [X, y + h, Z]], .045, 7); bark(x, z, .9, .9, 0, 12);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, t = .28 + .62 * i / 26, l = h * .3 * (1.15 - t) + .25, b = [X + Math.cos(a) * l, y + h * t + l * 1.15, Z + Math.sin(a) * l]; M.rod('felt', 0x6e6358, [[X, y + h * t, Z], b], .011, 4); M.bush(r, b[0], b[1] - .4, b[2], .34, .7, GOLD, 'leaf', 5, .13); } }
  for (const c of CHAIRS) { chair(M, c[0], G(c[0], c[1]) - .01, c[1], c[2]); yield; } yield;
  const m = yield* M.steps(); m.position.set(O[0], 0, O[1]); m.updateMatrixWorld(true); { const v = new THREE.Vector3(); for (const p of M.hard) { v.copy(p).applyMatrix4(m.matrixWorld); K.T.hard.push(v.x, v.y, v.z); } } M.empty(); g.add(out, m);  return g;
}

// For the player: a red chair near by to sit in. Seats as picnic.js has them.
export class Chairs {
  constructor(terrain, company, taken) { Object.assign(this, { company, taken }); this.seats = CHAIRS.map(([x, z, t]) => { const f = [Math.sin(t), Math.cos(t)], out = d => [x + f[0] * d, z + f[1] * d], y = terrain.heightAt(x, z), at = out(-.1), stand = out(.5), h = t + Math.PI, B = { kind: 'bench', x, z, y, h, r: .8, near: 1.3, seats: [], cool: 1e9 }, S = { by: out(1.1), in: [stand], at, h, hands: { arm: .34, fore: .95, in: .02, lean: -.24 }, along(c, o) { const k = Math.sin(1.5 * c) / Math.sin(1.5); o.x = stand[0] + (at[0] - stand[0]) * k; o.z = stand[1] + (at[1] - stand[1]) * k; o.h = h; return o; }, bench: B, k: 0, y: y - .08, x: at[0], z: at[1], side: 1 }; B.seats.push(S); return S; }); }
  actions(p) { const b = p.x < -1960 && this.seats.find(s => Math.hypot(s.x - p.x, s.z - p.z) < 1.9 && Math.abs(p.y - s.y) < 1.6); return b && !this.taken(b) ? { title: 'Garden chair', at: { x: b.x, y: b.y + .55, z: b.z }, r: .5, actions: [{ label: 'Sit down', run: () => this.company.take(b) }] } : null; }
}
