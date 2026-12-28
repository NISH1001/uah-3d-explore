// What makes a road look driven on: worn black top with grain, cracks, tar in the cracks, darker patches and the paler tracks of the wheels; paint with bits missing; kerbs in cast pieces with a stained gutter; steel rails.
// All of it is drawn here, nothing comes from a picture.
import { bump } from './bumps.js';
import * as THREE from 'three';
import noise from './noise.glsl.js';

const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
// One square of old asphalt that repeats: red cracks, green tar lines, blue the stones in it.
let shared; export function asphalt() {
  if (shared) return shared; const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const q = c.getContext('2d', { willReadFrequently: true }), r = rng(4711); q.fillStyle = '#000'; q.fillRect(0, 0, N, N); q.globalCompositeOperation = 'lighter'; q.lineCap = 'round';
  const walk = (x, y, a, len, w, col, turn, fork) => { while (len > 0) { const s = 6 + r() * 14, b = a + (r() - .5) * turn, X = x + Math.cos(b) * s, Y = y + Math.sin(b) * s; q.strokeStyle = col; q.lineWidth = w * (.6 + r() * .8); for (const u of [-N, 0, N]) for (const v of [-N, 0, N]) { if (Math.max(x, X) + u < -9 || Math.min(x, X) + u > N + 9 || Math.max(y, Y) + v < -9 || Math.min(y, Y) + v > N + 9) continue; q.beginPath(); q.moveTo(x + u, y + v); q.lineTo(X + u, Y + v); q.stroke(); } if (fork && r() < fork) walk(X, Y, b + (r() < .5 ? -1 : 1) * (.6 + r() * .9), len * .35, w * .7, col, turn, 0); x = X; y = Y; len -= s; } };
  for (let i = 0; i < 13; i++) walk(r() * N, r() * N, r() * 6.28, 200 + r() * 650, 1.3, '#d00000', 1.5, .09);
  for (let i = 0; i < 3; i++) { const x = r() * N, y = r() * N; for (let k = 0; k < 24; k++) walk(x + (r() - .5) * 170, y + (r() - .5) * 170, r() * 6.28, 50 + r() * 60, 1, '#a00000', 1.9, .2); }      // where it breaks up like a crocodile's back
  for (let i = 0; i < 7; i++) walk(r() * N, r() * N, r() < .5 ? r() * .3 : 1.57 + r() * .3, 250 + r() * 500, 5, '#00d000', .5, 0);
  const im = q.getImageData(0, 0, N, N), d = im.data; for (let i = 0; i < d.length; i += 4) { const g = r(); d[i + 2] = 255 * (g > .93 ? .72 + r() * .28 : g < .1 ? r() * .25 : .35 + r() * .3); } q.putImageData(im, 0, 0);
  const t = shared = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// `road(p, far, w)`: the colour of asphalt at p; w is what the traffic has done to it, .5 where nobody drives.
export const ROAD = /* glsl */`
uniform sampler2D uDet;
vec3 road(vec2 p,float far,float w){vec4 a=texture2D(uDet,p/9.7),b=texture2D(uDet,vec2(p.y,-p.x)/23.+.37);float age=fbm(p*.045),g=mix(a.b,.5,far*.7),wet=vn(p*.31+40.);
vec3 c=vec3(.152,.143,.123)*(.62+.6*g*mix(1.,.65+.7*texture2D(uDet,p/2.3).b,1.-far)+.3*fbm(p*.33)+.2*(age-.45));c*=.42+1.16*w;
float cr=max(a.r*smoothstep(.4,.7,vn(p*.07+9.)),b.r*.3*smoothstep(.3,.6,vn(p*.05)))*(.3+.7*age);c*=1.-.5*clamp(cr,0.,1.);c=mix(c,vec3(.047,.046,.046),clamp(b.g*1.15,0.,1.)*.55*smoothstep(.5,.72,vn(p*.06+70.)));
// round the all-way stop at Charger Way: pale worn islands with ragged edges, and more cracks
float u=smoothstep(556.,572.,p.x)*(1.-smoothstep(604.,616.,p.x))*smoothstep(-70.,-44.,p.y)*(1.-smoothstep(70.,110.,p.y));if(u>.01){vec2 q=p+(vec2(vn(p*1.9),vn(p*1.9+21.))-.5)*1.1+(vec2(vn(p*7.),vn(p*7.+5.))-.5)*.22;float n=fbm(q*vec2(.27,.17)+4.),is=smoothstep(.45,.50,n);c*=mix(1.,mix(.84,1.13,is),u);vec4 d=texture2D(uDet,p/6.3+.21);c*=1.-u*(1.-far*.6)*.62*clamp(max(d.r,a.r),0.,1.);c=mix(c,vec3(.05),u*.35*d.g);}
return mix(c,c*vec3(1.05,1.,.93),wet*.5);}`;

const once = (T, f, key) => { const m = T.mesh.material, old = m.onBeforeCompile; m.onBeforeCompile = s => { old(s); f(s); }; m.customProgramCacheKey = () => key; m.needsUpdate = true; };
// The ground of a map part in that asphalt. `wear`: a picture of the whole part, .5 grey where nothing happened. `mix_`: GLSL, how much of the new look at vW.
export function dress(T, wear, { mix_ = '1.', edge = 0 } = {}) {
  const none = !wear && new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); if (none) none.needsUpdate = true;
  once(T, s => { s.uniforms.uDet = { value: asphalt() }; s.uniforms.uWear = { value: wear || none }; s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform sampler2D uWear;${ROAD}\nvoid main() {`)
    .replace('vec3 conc=', `{float k=${mix_};if(k>0.&&m.r>.2)asphalt=mix(asphalt,road(vW.xz,far,texture2D(uWear,g).r),k);}\nvec3 conc=`)
    .replace('vec2 slab=', edge ? 'conc*=vec3(.8,.755,.7)*(.8+.4*fbm(vW.xz*.23));vec2 slab=' : 'vec2 slab=').replace('vec3 c=mix(grass,asphalt,smoothstep(.35,.65,m.r));', edge ? `m.r+=(vn(vW.xz*3.1)+vn(vW.xz*11.)-1.)*${edge.toFixed(2)}*step(.02,m.r)*step(m.r,.98);vec3 c=mix(grass,asphalt,smoothstep(.35,.65,m.r));` : 'vec3 c=mix(grass,asphalt,smoothstep(.35,.65,m.r));'); }, `road${mix_}${edge}`);
}
// The picture for it. `lanes`: lines along the middle of each lane; two pale tracks, oil between them, seams along the edges, some patches.
export function wearOf({ x0, z0, w, d }, lanes, px, seed = 5) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(d * px); const q = c.getContext('2d'), r = rng(seed); q.fillStyle = '#808080'; q.fillRect(0, 0, c.width, c.height); q.scale(px, px); q.translate(-x0, -z0); q.lineCap = 'butt'; q.lineJoin = 'round';
  const side = (l, o) => l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / L * o, p[1] + (b[0] - a[0]) / L * o]; }), draw = (l, w, s) => { q.strokeStyle = s; q.lineWidth = w; q.beginPath(); l.forEach(([x, z], i) => q[i ? 'lineTo' : 'moveTo'](x, z)); q.stroke(); };
  for (const l of lanes) { for (const o of [-.85, .85]) { draw(side(l, o), .95, '#96969655'); draw(side(l, o), .5, '#a0a0a055'); } draw(l, .9, '#5a5a5a40'); draw(l, .45, '#40404048'); if (r() < .75) draw(side(l, 1.82), .22, '#2c2c2c80');
    for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; for (let s = r() * 40; s < L; s += 14 + r() * 60) { const x = a[0] + ux * s, z = a[1] + uz * s, k = r(); q.save(); q.transform(ux, uz, -uz, ux, x, z); if (k < .22) { q.fillStyle = r() < .6 ? '#34343499' : '#9a9a9a88'; q.fillRect(0, -1.75, 2 + r() * 9, 1.4 + r() * 2.1); } else if (k < .8) { q.strokeStyle = '#2a2a2a90'; q.lineWidth = .16; q.beginPath(); q.moveTo(0, -1.9); for (let v = -1.4; v < 2; v += .5) q.lineTo((r() - .5) * .5, v); q.stroke(); } q.restore(); } } }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 8; return t;
}

// Paint that has been driven on for years: thinner in places, with flecks of asphalt showing, and dirt on it. Colour comes with the corners.
export function paintLook(worn = 1) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide, transparent: true, depthWrite: false, name: 'nocollide' });
  m.onBeforeCompile = s => { s.uniforms.uDet = { value: asphalt() }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform sampler2D uDet;${noise}`).replace('#include <color_fragment>', `#include <color_fragment>
vec2 p=vW.xz;float far=smoothstep(18.,90.,distance(vW,cameraPosition)),n=vn(p*17.)*.55+vn(p*43.)*.45,a=vn(p*.35+3.);vec4 k=texture2D(uDet,p/9.7);diffuseColor.rgb*=.78+.26*mix(n,.5,far)+.1*a;diffuseColor.a=mix(smoothstep(.13,.36,n+.22*a-${(.06 * worn).toFixed(3)}),.86,far)*(1.-.75*k.r)*(.8+.16*a);`); };
  m.customProgramCacheKey = () => 'worn' + worn; return m;
}
// Lines and marks on the ground or the deck under them, all in one mesh.
export class Paint {
  constructor(floor) { Object.assign(this, { floor, pos: [], col: [], idx: [], W: [.63, .62, .575], Y: [.63, .39, .05] }); }
  v(x, z, c) { this.pos.push(x, this.floor(x, z) + .021, z); this.col.push(...c); return this.pos.length / 3 - 1; }
  tri(a, b, c, k = this.W) { const i = this.v(...a, k); this.v(...b, k); this.v(...c, k); this.idx.push(i, i + 1, i + 2); }
  strip(a, b, w, c = this.W) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .02) return; this.line([a, b], w, c); }
  line(l, w = .06, c = this.W) { let last = -1; const add = (x, z, ux, uz) => { const m = this.v(x - uz * w, z + ux * w, c); this.v(x + uz * w, z - ux * w, c); if (last >= 0) this.idx.push(last, m, last + 1, last + 1, m, m + 1); last = m; }; l.forEach((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; add(p[0], p[1], (b[0] - a[0]) / L, (b[1] - a[1]) / L); const n = l[i + 1]; if (n) { const M = Math.hypot(n[0] - p[0], n[1] - p[1]), k = Math.ceil(M / 1.2); for (let j = 1; j < k; j++) add(p[0] + (n[0] - p[0]) * j / k, p[1] + (n[1] - p[1]) * j / k, (n[0] - p[0]) / M, (n[1] - p[1]) / M); } }); }
  dash(l, on = 3, every = 12, w = .06, c = this.W, from = 0) { let s = -from; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = t => [a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L]; for (let d = -(((s % every) + every) % every); d < L; d += every) if (d + on > 0) this.strip(at(Math.max(0, d)), at(Math.min(L, d + on)), w, c); s += L; } }
  // u to the driver's right, w ahead of (x, z)
  frame(x, z, [dx, dz]) { const L = Math.hypot(dx, dz), a = dx / L, b = dz / L; return (u, w) => [x - b * u + a * w, z + a * u + b * w]; }
  // An arrow four metres long, as painted on highways: 0 ahead, 1 right, -1 left, 2 ahead and right, -2 ahead and left.
  arrow(x, z, d, t = 0) { const f = this.frame(x, z, d), head = (a, b, c) => this.tri(f(...a), f(...b), f(...c)); if (t === 0 || Math.abs(t) === 2) { this.strip(f(0, -1.9), f(0, .7), .075); head([-.3, .6], [.3, .6], [0, 1.9]); } if (t) { const s = Math.sign(t), o = Math.abs(t) === 2 ? -.35 : 0; this.line([f(0, -1.9 + (o ? .5 : 0)), f(0, .2 + o), f(.1 * s, .62 + o), f(.42 * s, .82 + o)], .085); head([.4 * s, 1.3 + o], [.4 * s, .34 + o], [1.12 * s, .82 + o]); } }
  word(x, z, d, text) { const f = this.frame(x, z, d), H = 1.2, W = .2, G = { O: [[-W, -H, -W, H], [W, -H, W, H], [-W, -H, W, -H], [-W, H, W, H]], N: [[-W, -H, -W, H], [W, -H, W, H], [-W, H, W, -H]], L: [[-W, -H, -W, H], [-W, -H, W, -H]], Y: [[0, -H, 0, 0], [0, 0, -W, H], [0, 0, W, H]], E: [[-W, -H, -W, H], [-W, H, W, H], [-W, 0, W * .8, 0], [-W, -H, W, -H]], A: [[-W, -H, 0, H], [0, H, W, -H], [-W * .5, -.35, W * .5, -.35]], S: [[W, H, -W, H], [-W, H, -W, 0], [-W, 0, W, 0], [W, 0, W, -H], [W, -H, -W, -H]], T: [[0, -H, 0, H], [-W, H, W, H]], W: [[-W, H, -W * .5, -H], [-W * .5, -H, 0, .3], [0, .3, W * .5, -H], [W * .5, -H, W, H]] }; [...text].forEach((k, i) => { for (const [a, b, c, e] of G[k]) this.strip(f(a + (i - (text.length - 1) / 2) * .6, b), f(c + (i - (text.length - 1) / 2) * .6, e), .06); }); }
  // Bars along the way of the cars, between a and b; `half` their length.
  zebra(a, b, half, w = .3, gap = .62) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / L, v = (b[1] - a[1]) / L, n = Math.max(2, Math.round(L / (w * 2 + gap))); for (let i = 0; i < n; i++) { const s = L * (i + .5) / n, x = a[0] + u * s, z = a[1] + v * s; this.strip([x - v * half, z + u * half], [x + v * half, z - u * half], w); } }
  mesh(worn) { const g = new THREE.BufferGeometry(), P = this.pos, ix = this.idx; for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3]; if ((P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2]) < 0) { ix[i + 1] = c / 3; ix[i + 2] = b / 3; } } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, paintLook(worn)); m.receiveShadow = true; m.renderOrder = 1; return m; }
}

// Something of one shape drawn out along a line: `prof` [how far to the right, how high], and where the ground is. uv: metres along, metres round.
export class Along {
  constructor(floor) { Object.assign(this, { floor, pos: [], uv: [], idx: [] }); }
  add(l, prof, step = 2, level) { { const top = Math.max(...prof.map(p => p[1])); if (top > .06 && top < .2 && !level) { const O = prof.filter(p => p[1] > top * .6).map(p => p[0]), lo = Math.min(...O), hi = Math.max(...O); for (let i = 1; i < l.length; i++) bump(l[i - 1], l[i], (lo + hi) / 2, (hi - lo) / 2, top); } } let run = 0, last = -1, R = 0; const K = prof.length, D = prof.map((p, i) => i ? R += Math.hypot(p[0] - prof[i - 1][0], p[1] - prof[i - 1][1]) : 0), put = (x, z, nx, nz, s) => { const m = this.pos.length / 3, y0 = level ? level(x, z) : null; prof.forEach(([o, h], i) => { const X = x + nx * o, Z = z + nz * o; this.pos.push(X, (y0 ?? this.floor(X, Z)) + h, Z); this.uv.push(s, D[i]); }); if (last >= 0) for (let i = 0; i < K - 1; i++) this.idx.push(last + i, last + i + 1, m + i, m + i, last + i + 1, m + i + 1); last = m; };
    const shut = l.length > 2 && Math.hypot(l[0][0] - l.at(-1)[0], l[0][1] - l.at(-1)[1]) < .01, dir = i => { const a = i ? l[i - 1] : shut ? l.at(-2) : l[0], b = i < l.length - 1 ? l[i + 1] : shut ? l[1] : l[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
    l.forEach((p, i) => { const n = dir(i); put(p[0], p[1], n[0], n[1], run); const q = l[i + 1]; if (!q) return; const M = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.ceil(M / step), e = dir(i + 1); for (let j = 1; j < k; j++) { const t = j / k, x = n[0] + (e[0] - n[0]) * t, z = n[1] + (e[1] - n[1]) * t, L = Math.hypot(x, z) || 1; put(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, x / L, z / L, run + M * t); } run += M; }); }
  mesh(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setIndex(this.idx); const h = g.toNonIndexed(); h.computeVertexNormals(); const m = new THREE.Mesh(h, mat); m.receiveShadow = true; return m; }
}
// Old concrete, cast in pieces: `every` metres a joint along u; `stain`: rust-brown, dirty places, as in a gutter.
export function concrete({ color = 0x9d978a, every = 3, stain = .5, name = 'nocollide' } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: .94, side: THREE.DoubleSide, name }); m.defines = { USE_UV: '' };
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;${noise}`).replace('#include <color_fragment>', `#include <color_fragment>
float far=smoothstep(12.,70.,distance(vW,cameraPosition)),n=mix(vn(vW.xz*37.+vW.y*31.),.5,far),big=fbm(vW.xz*.7+vW.y);diffuseColor.rgb*=.66+.24*n+.42*big;
float st=smoothstep(.5,.78,fbm(vW.xz*.42+13.))*${stain.toFixed(2)};diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.74,.53,.4),st);
float j=abs(fract(vUv.x/${every.toFixed(2)})-.5)*${every.toFixed(2)},e=max(fwidth(vUv.x),.004);diffuseColor.rgb*=1.-.6*clamp((.018-j)/e+.5,0.,1.)*min(1.,.036/e);`); };
  m.customProgramCacheKey = () => `cast${every}${stain}`; return m;
}
// Zinc on steel after years outdoors.
export function zinc(color = 0x8b9092, name = 'nocollide') {
  const m = new THREE.MeshStandardMaterial({ color, roughness: .58, metalness: .45, side: THREE.DoubleSide, name }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;${noise}`).replace('#include <color_fragment>', '#include <color_fragment>\nfloat n=vn(vec2(vW.x+vW.z,vW.y*2.)*9.),b=fbm(vec2(vW.x-vW.z,vW.y*3.)*.8);diffuseColor.rgb*=.72+.2*n+.36*b;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.12,.07),smoothstep(.72,.9,b+.25*n)*.35);'); }; m.customProgramCacheKey = () => 'zinc'; return m;
}
// The usual rail along a road: a folded steel band on posts, with a striped plate where it begins. `floor` as above; to the left of the line is the road.
export function guardrail(K, A, l, floor, { post, every = 1.9, plate = true } = {}) {
  A.add(l, [[.05, .42], [-.035, .47], [-.035, .53], [.035, .575], [-.035, .62], [-.035, .68], [.05, .73]], 1.9); let run = 0;
  for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), h = -Math.atan2(b[1] - a[1], b[0] - a[0]); for (let s = (every - run % every) % every; s < L; s += every) { const x = a[0] + (b[0] - a[0]) * s / L, z = a[1] + (b[1] - a[1]) * s / L, ox = -(b[1] - a[1]) / L * .17, oz = (b[0] - a[0]) / L * .17, y = floor(x + ox, z + oz); K.box(post, x + ox, y - .25, z + oz, .16, .97, .2, h); } run += L; }
  if (plate) K.ends ||= [], K.ends.push([l[0], l[1]]);
}
// A street sign drawn in plain lettering: `rows` of text, or a function that paints it.
export function board(w, h, bg, draw, px = 200) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); const q = c.getContext('2d'); q.scale(px, px); const r = Math.min(w, h) * .07; q.fillStyle = bg; q.beginPath(); q.roundRect(0, 0, w, h, r); q.fill(); q.textAlign = 'center'; q.textBaseline = 'middle'; draw?.(q, w, h, (s, x, y, size, color = '#f3f4f0', wide = 9) => { q.fillStyle = color; q.font = `600 ${size}px "Arial Narrow", Arial, sans-serif`; q.fillText(s, x, y, wide); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// Nothing in such a group ever moves: after the first few frames its thousands of places need not be worked out again each time, which costs a millisecond or two even when it is hidden.
export function still(g) { let n = 0; const go = g.updateMatrixWorld; g.updateMatrixWorld = function (force) { if (n < 4 || force) { n++; go.call(this, force); } }; return g; }
