// The outfield of Topgolf Huntsville. Where the targets are and how large comes from two sources that agree within a metre: a satellite picture of 2026 and the dents their nets left in the 2024 lidar.
// Their distances from the tees are 25, 50, 90, 125, 150 and 185 yards, with a trench before the end net. In the picture: bright even turf, a darker band of rough with a wavy edge along the east side, a pale
// green ring round each target, dark netting parted by thin pale lines like slices of a cake, a white bunker, black poles. Guessed: which colour each target has, the lit tubes on the rims, flags and number boards, how deep the
// nets hang (the lidar says about two metres), the poles' height, and that the rough on the west side is like that on the east.
import * as THREE from 'three';
import noise from '../render/noise.glsl.js';
import { Mould, LAMPS } from '../render/realstuff.js';

const { hypot, min, max, abs, cos, sin, PI } = Math, sm = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// colour, points for the outer, middle and inner ring, yards, and its places [x, z, radius]
export const TARGETS = [
  { name: 'Red', hex: 0xe0392b, pts: [3, 3, 3], yd: 25, at: [[-2301, -1670, 2.25], [-2278.4, -1669.8, 2.25], [-2256.2, -1673.4, 2.25]] },
  { name: 'Yellow', hex: 0xf2c21c, pts: [5, 7, 10], yd: 50, at: [[-2294.4, -1692.6, 7], [-2266.8, -1694.3, 7]] },
  { name: 'Green', hex: 0x35b34a, pts: [8, 11, 15], yd: 90, at: [[-2283.2, -1728.7, 11.4]] },
  { name: 'Brown', hex: 0xb9713a, pts: [10, 14, 18], yd: 125, at: [[-2274.3, -1762, 11.4]] },
  { name: 'Blue', hex: 0x2f7fe0, pts: [12, 17, 22], yd: 150, at: [[-2299.6, -1783.3, 11.4]] },
  { name: 'White', hex: 0xf4f6f8, pts: [15, 21, 28], yd: 185, at: [[-2278.3, -1816.3, 11.4]] }];
export const TRENCH = { name: 'Trench', hex: 0x9aa4ad, pts: 20, z0: -1841.5, z1: -1835, x0: -2306, x1: -2259 };
export const HOLES = TARGETS.flatMap((T, k) => T.at.map(([x, z, r]) => ({ T, k, x, z, r, y: 0 })));
// the poles stand on this line; the south side follows the front of the building
export const POLES = [[-2330.6, -1654], [-2332, -1700], [-2332.4, -1748], [-2331, -1795], [-2327, -1833], [-2309, -1840], [-2275, -1842], [-2258.6, -1840], [-2247.5, -1795], [-2239.4, -1757], [-2233.6, -1700], [-2229.6, -1657]];
const FRONT = [[-2238, -1654.4], [-2246.2, -1652.3], [-2256.8, -1649.6], [-2266.9, -1647.8], [-2278, -1646.5], [-2291.5, -1646.2], [-2300.5, -1646.6], [-2308.6, -1647.6], [-2321.4, -1650]], EDGE = [...POLES, ...FRONT], TALL = 45;
export const within = (x, z, P = EDGE) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const rim = (x, z) => { let m = 1e9; for (let i = 0, j = EDGE.length - 1; i < EDGE.length; j = i++) { const [ax, az] = EDGE[j], X = EDGE[i][0] - ax, Z = EDGE[i][1] - az, t = max(0, min(1, ((x - ax) * X + (z - az) * Z) / (X * X + Z * Z))); m = min(m, hypot(ax + X * t - x, az + Z * t - z)); } return m; };

// Heights of the turf, every two metres. The scan's bumps, the dents of the nets and the noise go; the long gentle waves of the real ground stay.
const G = { x0: -2350, z0: -1860, nx: 69, nz: 110, h: null };
export function levelGolf(d) {
  const p = d.parts.find(p => p.x0 === -2350 && p.z0 === -2030); if (!p) return; const at = (x, z) => p.h[(z - p.z0) / 2 * p.nx + (x - p.x0) / 2], n = G.nx * G.nz, raw = new Float32Array(n), ok = new Uint8Array(n), out = G.h = new Float32Array(n);
  for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) { const x = G.x0 + i * 2, z = G.z0 + j * 2, k = j * G.nx + i; raw[k] = at(x, z); ok[k] = within(x, z) && z < -1656 && z > -1835 && !HOLES.some(h => hypot(h.x - x, h.z - z) < h.r + 2.4) ? 1 : 0; }
  const W = Array.from({ length: 19 }, (_, a) => Math.exp(-((a - 9) ** 2) * 4 / 2 / 36));
  for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) { const k = j * G.nx + i, x = G.x0 + i * 2, z = G.z0 + j * 2, inn = within(x, z), e = inn ? rim(x, z) : 0; out[k] = raw[k] + .04; const lap = !inn && z > -1662 && x > -2320 && x < -2240 && rim(x, z) < 4.5; if (!inn && !lap) continue; let s = 0, w = 0; for (let b = -9; b <= 9; b++) for (let a = -9; a <= 9; a++) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= G.nx || v >= G.nz) continue; const q = v * G.nx + u; if (!ok[q]) continue; const m = W[a + 9] * W[b + 9]; s += raw[q] * m; w += m; } if (w > 1e-6) out[k] += (s / w - raw[k]) * (lap ? 1 : sm(0, z > -1665 ? 1.5 : 5, e + (z > -1660 && x > -2322 && x < -2239 ? 2 : 0))); }
  // the ground itself lies a little lower, so that its grass does not come through the turf, and deeper under the nets
  for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) { const x = G.x0 + i * 2, z = G.z0 + j * 2; const inn = within(x, z), e = rim(x, z), lap = !inn && z > -1662 && x > -2320 && x < -2240 && e < 4.5; if (!inn && !lap) continue; let low = lap || z > -1659 && x > -2320 && x < -2240 ? .28 : .04 + .24 * sm(.5, 3, e); for (const h of HOLES) if (hypot(h.x - x, h.z - z) < h.r + 1.5) low = h.r > 4 ? 2.9 : 1.6; p.h[(z - p.z0) / 2 * p.nx + (x - p.x0) / 2] = out[j * G.nx + i] - low; }
  for (const h of HOLES) h.y = golfY(h.x, h.z);
}
export function golfY(x, z) { const u = min(max((x - G.x0) / 2, 0), G.nx - 1.001), v = min(max((z - G.z0) / 2, 0), G.nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, h = G.h, k = j * G.nx + i; return a + b <= 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + G.nx] - h[k]) * b : h[k + G.nx + 1] + (h[k + G.nx] - h[k + G.nx + 1]) * (1 - a) + (h[k + 1] - h[k + G.nx + 1]) * (1 - b); }
export function golfN(x, z, out) { const e = 1.5, a = (golfY(x + e, z) - golfY(x - e, z)) / 2 / e, b = (golfY(x, z + e) - golfY(x, z - e)) / 2 / e, l = 1 / hypot(a, 1, b); out[0] = -a * l; out[1] = l; out[2] = -b * l; return out; }
// How a net hangs: depth below its rim at q, from 0 in the middle to 1 at the rim. The small red ones are plain cups.
export const sag = (q, r) => (r > 4 ? 2.1 : .9) * (1 - sm(.42, 1.02, q)) + (r > 4 ? .22 * (1 - q) : 0);

// For the picture of the ground: all of it is lawn. And no tree of the scan stands inside.
export function paintGolf(q) { q.save(); q.fillStyle = q.strokeStyle = '#000'; q.lineWidth = 2.5; q.lineJoin = 'round'; q.beginPath(); EDGE.forEach(([x, z], i) => q[i ? 'lineTo' : 'moveTo'](x, z)); q.closePath(); q.fill(); q.stroke(); q.restore(); }
export const golfTree = t => within(t[0], t[1]) || rim(t[0], t[1]) < 2.5;

// All the poles, 24 metres apart at most.
const posts = () => { const O = []; POLES.forEach((a, i) => { if (!i) return O.push(a); const b = POLES[i - 1], m = max(1, Math.round(hypot(a[0] - b[0], a[1] - b[1]) / 24)); for (let k = 1; k <= m; k++) O.push([b[0] + (a[0] - b[0]) * k / m, b[1] + (a[1] - b[1]) * k / m]); }); return O; };
// What is solid: the turf and the nets of the targets to stand on, and the tall nets with a gate at their south-west end.
export function fieldSolid(push) {
  const quad = (a, b, c, d) => push(a, b, c, a, c, d), S = 4; for (let z = -1844; z < -1644; z += S) for (let x = -2334; x < -2228; x += S) { const m = [x + S / 2, z + S / 2]; if (!within(...m) || rim(...m) < 1.2) continue; const near = HOLES.some(h => hypot(h.x - m[0], h.z - m[1]) < h.r + 4); if (near) { for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const X = x + a, Z = z + b, p = (u, v) => { let y = golfY(u, v); for (const h of HOLES) { const d = hypot(h.x - u, h.z - v) / h.r; if (d < 1) y = h.y - sag(d, h.r); } return [u, y, v]; }; quad(p(X, Z), p(X, Z + 1), p(X + 1, Z + 1), p(X + 1, Z)); } continue; } const p = (u, v) => [u, golfY(u, v), v]; quad(p(x, z), p(x, z + S), p(x + S, z + S), p(x + S, z)); }
  const O = posts(); for (let i = 1; i < O.length; i++) { const [a, b] = [O[i - 1], O[i]], y0 = min(golfY(...a), golfY(...b)) - .5, y1 = y0 + 5, t = i === 1 ? .14 : 0, c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; quad([c[0], y0, c[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [c[0], y1, c[1]]); }
}

const geometry = (o, ix) => { const g = new THREE.BufferGeometry(); for (const k in o) g.setAttribute(k, new THREE.Float32BufferAttribute(o[k][1], o[k][0])); if (ix) g.setIndex(ix); return g; };
const VW = ['#include <common>', '#include <common>\nvarying vec3 vW;', '#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;'];
const patch = (m, key, f) => { m.name = 'nocollide'; m.onBeforeCompile = s => { s.uniforms.uDark = LAMPS.dark; f(s); }; m.customProgramCacheKey = () => key; return m; };
// The lamps on the edge of the roof light the field: strong before the tees, weaker far out.
export const FLOOD = 'vec3 flood(vec3 w){float d=-1648.-w.z;return vec3(1.,.97,.89)*(.30+.55*exp(-d/75.))*(.9+.1*sin(w.x*.21));}';

function turf() {
  const pos = [], nor = [], tgt = [], n = [0, 0, 0], V = (x, z, T, y) => { golfN(x, z, n); pos.push(x, y ?? golfY(x, z), z); nor.push(...n); tgt.push(...T); }, clip = (P, a, b) => { const out = [], side = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], s = side(p), t = side(q); if (s >= 0) out.push(p); if (s >= 0 !== t >= 0) { const k = s / (s - t); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } } return out; };
  let area = 0; EDGE.forEach((a, i) => { const b = EDGE[(i + 1) % EDGE.length]; area += a[0] * b[1] - b[0] * a[1]; }); const E = area > 0 ? EDGE : [...EDGE].reverse();
  for (let j = 0; j + 1 < G.nz; j++) for (let i = 0; i + 1 < G.nx; i++) { const x = G.x0 + i * 2, z = G.z0 + j * 2, mx = x + 1, mz = z + 1, d = rim(mx, mz), inn = within(mx, mz); if (!inn && d > 1.6) continue; let T = [0, 0, -9], m = 1e9; for (const h of HOLES) { const q = hypot(h.x - mx, h.z - mz) - h.r; if (q < m) { m = q; T = [h.x, h.z, h.r]; } }
    for (const t of [[[x, z], [x, z + 2], [x + 2, z]], [[x + 2, z], [x, z + 2], [x + 2, z + 2]]]) { let P = t; if (d < 3) for (let k = 0; k < E.length && P.length; k++) P = clip(P, E[k], E[(k + 1) % E.length]); for (let k = 2; k < P.length; k++) for (const q of [P[0], P[k - 1], P[k]]) V(q[0], q[1], T); } }
  const m = patch(new THREE.MeshStandardMaterial({ roughness: .93, envMapIntensity: .55, side: THREE.DoubleSide }), 'golf turf', s => {
    s.vertexShader = s.vertexShader.replace(VW[0], VW[1] + 'attribute vec3 tgt;varying vec3 vT;').replace(VW[2], VW[3] + 'vT=tgt;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vT;uniform float uDark;${noise}${FLOOD}`).replace('#include <color_fragment>', `
vec2 p=vW.xz;float D=distance(p,vT.xy)-vT.z,px=max(length(fwidth(p)),1e-4),near=clamp(1.-px*9.,0.,1.);if(D<0.)discard;
vec3 c=mix(vec3(.058,.142,.022),vec3(.080,.172,.028),fbm(p*.11));
// rolls of turf, 4.6 m wide, laid across the field: each a shade off the next, a hair of a seam between them
float r=p.y/4.57,k=floor(r);c*=.965+.07*h21(vec2(k,3.));c*=1.-.22*(1.-smoothstep(.0,.03+px*.35,abs(fract(r)-.5)<.48?1.:.0))*clamp(1.-px*2.,0.,1.);
// rough along both sides, darker, with a wavy edge
float e=min(-2252.+6.*sin(p.y*.058+.6)+3.*sin(p.y*.13)-p.x,p.x+2320.+4.*sin(p.y*.05));float ro=1.-smoothstep(-.12-px,.12+px,e);ro*=smoothstep(-1658.,-1664.,p.y);c=mix(c,vec3(.030,.078,.018)*(.85+.3*vn(p*1.7)),ro*.85);
// the pale ring of short turf round a target
float pale=(1.-smoothstep(1.35-px,1.35+px,D))*step(4.,vT.z)+(1.-smoothstep(.5-px,.5+px,D))*step(vT.z,4.);c=mix(c,vec3(.20,.37,.10),pale);
// blades: a fine nap that melts into one tone further off, and the worn, brushed look of a field that is swept by a cart
c*=1.+near*(.55*(vn(p*vec2(140.,95.))-.5)+.35*(vn(p*41.)-.5));c*=.95+.10*vn(vec2(p.x*.9,p.y*.12));diffuseColor.rgb=c;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*flood(vW)*uDark;'); });
  const o = new THREE.Mesh(geometry({ position: [3, pos], normal: [3, nor], tgt: [3, tgt] }), m); o.receiveShadow = true; o.name = 'golf turf'; return o;
}

// the nets of the targets, hanging into the ground, with their pale seams
function dishes() {
  const pos = [], uv = [], hue = [], idx = [], N = 56, Q = [0, .3, .5, .62, .74, .86, 1], c = new THREE.Color(); for (const h of HOLES) { const n0 = pos.length / 3; c.set(h.T.hex); for (const q of Q) for (let i = 0; i <= N; i++) { const a = i / N * 2 * PI, x = h.x + cos(a) * h.r * q, z = h.z + sin(a) * h.r * q; pos.push(x, (q === 1 ? golfY(x, z) + .02 : h.y - sag(q, h.r)), z); uv.push(q, h.r); hue.push(c.r, c.g, c.b); } for (let j = 0; j + 1 < Q.length; j++) for (let i = 0; i < N; i++) { const a = n0 + j * (N + 1) + i, b = a + N + 1; if (j) idx.push(a, a + 1, b); idx.push(b, a + 1, b + 1); } }
  const g = geometry({ position: [3, pos], uv: [2, uv], hue: [3, hue] }, idx); g.computeVertexNormals();
  const m = patch(new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide, envMapIntensity: .6 }), 'golf net', s => {
    s.vertexShader = s.vertexShader.replace(VW[0], VW[1] + 'attribute vec3 hue;varying vec3 vH;varying vec2 vR;attribute vec2 mid;varying vec2 vM;').replace(VW[2], VW[3] + 'vH=hue;vR=uv;vM=mid;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vH;varying vec2 vR,vM;uniform float uDark;${noise}${FLOOD}`).replace('#include <color_fragment>', `
vec2 p=vW.xz-vM;float R=vR.y,q=length(p)/R,big=step(4.,R),a=atan(p.y,p.x)/6.28318*12.,px=max(length(fwidth(p)),1e-4),near=clamp(1.-px*7.,0.,1.);
vec2 g=abs(fract(p*9.)-.5);float knot=max(smoothstep(.36,.5,g.x),smoothstep(.36,.5,g.y));vec3 c=mix(vec3(.028,.040,.040),mix(vec3(.010,.014,.013),vec3(.062,.078,.076),knot),near);c*=.75+.5*vn(p*.8);
float w=abs(fract(a+.5)-.5)/12.*6.28318*q*R;float seam=(1.-smoothstep(.035,.05+px,w))*step(.06,q)*big;
float ring=0.;for(int i=1;i<3;i++)ring=max(ring,1.-smoothstep(.07,.09+px,abs(q-float(i)/3.)*R));ring*=big;float cup=(1.-smoothstep(.5,.52+px,q*R))*big;
c=mix(c,vec3(.30,.34,.33),seam*.8);c=mix(c,vH*.8,max(ring,cup));diffuseColor.rgb=c;float lit=max(ring,cup);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=(diffuseColor.rgb*flood(vW)+vH*lit*.9)*uDark;'); });
  const mid = []; for (const h of HOLES) for (let i = 0; i < Q.length * (N + 1); i++) mid.push(h.x, h.z); g.setAttribute('mid', new THREE.Float32BufferAttribute(mid, 2)); const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.name = 'golf nets'; return o;
}

// the bunker: three round lobes that run into one, white sand raked in lines; and the pale kerb and dark net of the trench
function flats() {
  const pos = [], uv = [], fan = (P, c, k) => P.forEach((a, i) => { const b = P[(i + 1) % P.length]; for (const [q, e] of [[c, 0], [b, 1], [a, 1]]) { pos.push(q[0], golfY(q[0], q[1]) + .035, q[1]); uv.push(k, e); } }), L = [[-2251.3, -1776.2, 3.2], [-2255, -1770.6, 2.7], [-2249.8, -1765.6, 3.3]], c = [-2251.8, -1770.8], P = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * 2 * PI; let r = .5; for (; r < 12; r += .12) { const x = c[0] + cos(a) * r, z = c[1] + sin(a) * r; let f = 0; for (const [u, v, R] of L) f += R * R / ((x - u) ** 2 + (z - v) ** 2 + .01); if (f < 1.05) break; } return [c[0] + cos(a) * r, c[1] + sin(a) * r]; }); fan(P, c, 0);
  const { x0, x1, z0, z1 } = TRENCH, strip = (za, zb, k, h) => { for (let u = za; u < zb; u += .5) for (let x = x0; x < x1; x++) { const X = x + 1, v = min(zb, u + .5); if (!within(x + .5, u)) continue; for (const [a, b] of [[x, v], [X, v], [X, u], [x, v], [X, u], [x, u]]) { pos.push(a, golfY(a, b) + h, b); uv.push(k, 0); } } }; strip(z0, z1, 1, .05); strip(z1, z1 + .55, 2, .09);
  const g = geometry({ position: [3, pos], uv: [2, uv] }); g.computeVertexNormals(); const m = patch(new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }), 'golf sand', s => { s.vertexShader = s.vertexShader.replace(VW[0], VW[1] + 'varying vec2 vR;').replace(VW[2], VW[3] + 'vR=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;varying vec2 vR;uniform float uDark;${noise}${FLOOD}`).replace('#include <color_fragment>', `vec2 p=vW.xz;float px=length(fwidth(p));vec3 c=vR.x<.5?vec3(.56,.52,.43)*(.93+.12*vn(p*2.))*(1.-.10*clamp(1.-px*8.,0.,1.)*step(.5,fract((p.x+.6*sin(p.y))*7.)))*mix(1.,.72,smoothstep(.93,1.,vR.y)):vR.x<1.5?vec3(.022,.026,.028)*(.8+.4*vn(p*3.)):vec3(.72,.74,.74);diffuseColor.rgb=c;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*flood(vW)*uDark;'); });
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
}

// The tall nets: thin black twine that one looks through; the flatter one looks along it, the darker it is.
export function netting(quads) {
  const pos = [], uv = [], nor = []; for (const [a, b, c, d] of quads) { const L = hypot(b[0] - a[0], b[2] - a[2]) || 1, n = [-(b[2] - a[2]) / L, 0, (b[0] - a[0]) / L]; for (const [p, u, v] of [[a, 0, 0], [b, L, 0], [c, L, 1], [a, 0, 0], [c, L, 1], [d, 0, 1]]) { pos.push(...p); uv.push(u, v ? hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) : 0); nor.push(...n); } }
  const m = patch(new THREE.MeshBasicMaterial({ color: 0x0c0f11, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 'golf twine', s => { s.vertexShader = s.vertexShader.replace(VW[0], VW[1] + 'varying vec3 vN2;varying vec2 vR;').replace(VW[2], VW[3] + 'vN2=normal;vR=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vN2;varying vec2 vR;uniform float uDark;${noise}`).replace('#include <opaque_fragment>', `vec2 q=vR*22.;float px=max(length(fwidth(q)),1e-4),near=clamp(1.4-px*1.6,0.,1.);vec2 g=abs(fract(vec2(q.x+q.y,q.x-q.y)*.5)-.5);float twine=max(smoothstep(.43-px*.5,.47,g.x),smoothstep(.43-px*.5,.47,g.y)),f=abs(dot(normalize(cameraPosition-vW),normalize(vN2)));
float a=1.-pow(.875,1./max(f,.12));a*=.8+.4*vn(vec2(vR.x*.5,vR.y*.06));float hem=1.-smoothstep(.03,.05+fwidth(vR.y),abs(fract(vR.y/9.)-.5)*9.);diffuseColor.a=max(mix(a,twine*.75,near),hem*.4);\n#include <opaque_fragment>`); });
  const o = new THREE.Mesh(geometry({ position: [3, pos], uv: [2, uv], normal: [3, nor] }), m); o.renderOrder = 3; o.name = 'golf twine'; return o;
}

// boards with the yards, one picture for all
function boards() {
  const L = TARGETS.filter(T => T.yd > 25), c = document.createElement('canvas'); c.width = 512; c.height = 160 * L.length; const q = c.getContext('2d'); L.forEach((T, i) => { const y = i * 160, hex = '#' + T.hex.toString(16).padStart(6, '0'); q.fillStyle = '#0d1116'; q.fillRect(0, y, 512, 160); q.fillStyle = hex; q.fillRect(0, y, 26, 160); q.fillRect(0, y + 148, 512, 12); q.fillStyle = '#fff'; q.font = '800 132px Arial'; q.textBaseline = 'middle'; q.textAlign = 'center'; q.fillText(T.yd, 235, y + 78); q.font = '600 44px Arial'; q.fillStyle = '#c9d2da'; q.fillText('YD', 425, y + 104); }); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const pos = [], uv = []; for (const h of HOLES) { const i = L.indexOf(h.T); if (i < 0) continue; const w = h.r > 9 ? 1.9 : 1.35, H = w * .32, z = h.z - h.r - 1.7, y = golfY(h.x, z) + .75, v0 = 1 - (i + 1) / L.length, v1 = 1 - i / L.length; for (const [a, b, u, v] of [[-w, 0, 0, v0], [w, 0, 1, v0], [w, 1, 1, v1], [-w, 0, 0, v0], [w, 1, 1, v1], [-w, 1, 0, v1]]) { pos.push(h.x + a, y + b * H * 2, z); uv.push(u, v); } }
  const g = geometry({ position: [3, pos], uv: [2, uv] }); g.computeVertexNormals(); return new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ map, roughness: .5, side: THREE.DoubleSide }), 'golf board', s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDark;').replace('#include <color_fragment>', '#include <color_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb=vec3(.02);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uDark*.9;'); }));
}

export function buildField() {
  const g = new THREE.Group(), M = new Mould(), C = new Mould(), BLACK = 0x15181a; g.name = 'golf field'; g.add(turf(), dishes(), flats(), boards());
  for (const h of HOLES) { const P = Array.from({ length: h.r > 4 ? 40 : 18 }, (_, i, L) => { const a = i / (h.r > 4 ? 40 : 18) * 2 * PI, x = h.x + cos(a) * h.r, z = h.z + sin(a) * h.r; return [x, golfY(x, z) + .07, z]; }); M.tube('coat', 0x2a2f31, P, h.r > 4 ? .11 : .06, { round: true, n: 6, fine: 2 }); M.tube('neon', h.T.hex, P.map(([x, y, z]) => [x, y + (h.r > 4 ? .1 : .06), z]), h.r > 4 ? .055 : .035, { round: true, n: 6, fine: 2 });
    const y0 = h.y - sag(0, h.r), H = h.r > 4 ? 3.4 : 1.6; M.can('coat', 0xdadfe2, h.x, y0, h.z, .035, H + (h.y - y0), { n: 8 }); const y = h.y + H, w = h.r > 4 ? 1.15 : .5, k = w * .55, F = 5; for (let i = 0; i < F; i++) { const p = (s, t) => [h.x + s / F * w, y - .05 - t * k - s * .02, h.z + sin(s * 1.1 + h.x) * .07 * s / F * 2]; M.quad('cloth', h.T.hex, [p(i, 1), p(i + 1, 1), p(i + 1, 0), p(i, 0)]); } M.ball('neon', h.T.hex, h.x, y + .04, h.z, .07, 10); }
  for (const h of HOLES) if (h.T.yd > 25) for (const s of [-1, 1]) { const w = h.r > 9 ? 1.6 : 1.1, z = h.z - h.r - 1.74; M.can('coat', BLACK, h.x + s * w, golfY(h.x, z) - .1, z, .04, .9, { n: 6 }); }
  const O = posts(), y = p => golfY(p[0], p[1]), nets = []; O.forEach((p, i) => { const b = y(p); M.can('coat', BLACK, p[0], b - .5, p[1], .34, TALL + .5, { top: .15, n: 12 }); M.can('stone', 0xb0aca2, p[0], b - .4, p[1], .62, .6, { n: 14 }); if (!i) return; const o = O[i - 1], a = y(o), gate = i === 1 ? .14 : 0, c = [o[0] + (p[0] - o[0]) * gate, o[1] + (p[1] - o[1]) * gate], n = 6, at = (t, k) => { const h = 1 - (1 - (2 * t - 1) ** 2) * .012; return [c[0] + (p[0] - c[0]) * t, a + (b - a) * t + TALL * k * (k > .5 ? h : 1), c[1] + (p[1] - c[1]) * t]; };
    for (let j = 0; j < n; j++) nets.push([at(j / n, 0), at((j + 1) / n, 0), at((j + 1) / n, .985), at(j / n, .985)]); for (const k of [.012, .33, .66, .985]) C.rod('coat', BLACK, Array.from({ length: n + 1 }, (_, j) => at(j / n, k)), .022, 4); if (gate) nets.push([[o[0], a + 2.4, o[1]], [c[0], a + 2.4, c[1]], [c[0], a + TALL * .985, c[1]], [o[0], a + TALL * .985, o[1]]]); });
  // from the last poles to the corners of the building
  for (const [a, b] of [[O[0], [-2320.2, -1649.6]], [O.at(-1), [-2239.8, -1654.4]]]) { const A = y(a), top = 30; nets.push([[a[0], A, a[1]], [b[0], A, b[1]], [b[0], top, b[1]], [a[0], A + TALL * .985, a[1]]]); C.rod('coat', BLACK, [[a[0], A + TALL * .985, a[1]], [b[0], top, b[1]]], .022, 4); }
  const shapes = M.build(); const wires = C.build(); for (const m of wires.children) m.castShadow = false; g.add(shapes, wires, netting(nets));
  // balls that were hit before, where they came to rest
  { const pos = [], n = [900]; let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n[0]; i++) { const x = -2281 + (r() + r() + r() - 1.5) * 52, z = -1658 - 172 * r() ** .8; if (!within(x, z) || rim(x, z) < 1) continue; const h = HOLES.find(h => hypot(h.x - x, h.z - z) < h.r + .2); if (h) { const a = r() * 7, q = .1 + .3 * r(); pos.push(h.x + cos(a) * h.r * q, h.y - sag(q, h.r) + .03, h.z + sin(a) * h.r * q); } else pos.push(x, golfY(x, z) + .021, z); }
    const P = g.userData.balls = dots(pos); g.add(P); }
  return g;
}
// Balls from afar: a white dot, never smaller than a little over one dot of the screen.
export function dots(pos, low = 1.3) { const m = new THREE.ShaderMaterial({ name: 'nocollide', uniforms: { uDark: LAMPS.dark, H: { value: 900 }, low: { value: low } }, transparent: true, vertexShader: 'uniform float H,low;varying float a;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float s=.0427*H*projectionMatrix[1][1]*.5/-p.z;gl_PointSize=max(low,s);a=min(1.,s/low+.25);}', fragmentShader: 'uniform float uDark;varying float a;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float n=.62+.38*(-q.y*.7+sqrt(1.-r)*.5);gl_FragColor=vec4(vec3(.62,.63,.62)*n*mix(1.,.55,uDark),a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const p = new THREE.Points(o, m); p.renderOrder = 2; return p; }
