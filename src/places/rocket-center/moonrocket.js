import * as THREE from 'three';
import NOISE from '../../render/noise.glsl.js';
import { letgo } from '../../render/letgo.js';
import { loadModel } from '../../core/models.js';

// The standing Saturn V: a full-size copy of 1999, painted anew in 2019. The heights of its stages are those of the flown rocket, in metres over the joints of the engines, which stand 9.3 m over the
// paving; colours, letters, seams and ribs after a free photograph on Wikimedia Commons. Guessed: which letters are on the sides that no picture shows, and how the weather has worn the paint.
const WHITE = 0xeceae4, BLACK = 0x151618, GREY = 0x9a9da0, SILVER = 0xc3c8cc, PIER = 0xcfc6b8, RED = '#a3202a', TAU = Math.PI * 2;
// what a surface is: [ribs, metres apart; roughness; metal; seams, metres apart (0: none)]
const TANK = [0, .42, .02, 2.62], SKIRT = [.146, .5, .02, 0], PLAIN = [0, .5, .02, 0], METAL = [0, .34, .85, 1.1], BARE = [0, .5, .7, 0], DULL = [0, .58, .55, 1.1], CONCRETE = [0, .93, 0, 1.22];

export class Paint {
  constructor() { this.P = []; this.N = []; this.C = []; this.M = []; this.R = []; this.c = new THREE.Color(); }
  // p, n: three numbers; run: metres round it and up it, which seams, ribs and streaks go by
  dot(p, n, col, make, run) { this.P.push(...p); this.N.push(...n); this.c.set(col); this.C.push(this.c.r, this.c.g, this.c.b); this.M.push(...make); this.R.push(...run); }
  quad(v, n, col, make, run) { for (const j of [0, 1, 2, 0, 2, 3]) this.dot(v[j], n[j], col, make, run[j]); }
  // rings [height, radius, colour or rule(part of the round), make] about an axis which may lean: `mid(h)` gives where it is
  lathe(L, seg = 64, mid = () => [0, 0], round = null) {
    for (let i = 1; i < L.length; i++) { const [y0, r0] = L[i - 1], [y1, r1, col, make] = L[i]; if (Math.abs(y1 - y0) + Math.abs(r1 - r0) < 1e-4 || !make) continue; const l = Math.hypot(y1 - y0, r1 - r0), nr = (y1 - y0) / l, ny = (r0 - r1) / l, w = round || Math.max(r0, r1), [ax, az] = mid(y0), [bx, bz] = mid(y1);
      for (let s = 0; s < seg; s++) { const a = s / seg * TAU, b = (s + 1) / seg * TAU, c = typeof col === 'function' ? col((s + .5) / seg) : col, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
        this.quad([[ax + ca * r0, y0, az + sa * r0], [bx + ca * r1, y1, bz + sa * r1], [bx + cb * r1, y1, bz + sb * r1], [ax + cb * r0, y0, az + sb * r0]], [[ca * nr, ny, sa * nr], [ca * nr, ny, sa * nr], [cb * nr, ny, sb * nr], [cb * nr, ny, sb * nr]], c, make, [[a * w, y0], [a * w, y1], [b * w, y1], [b * w, y0]]); } }
  }
  // a flat plate with straight edges
  plate(v, col, make) { const a = new THREE.Vector3(...v[0]), n = new THREE.Vector3(...v[2]).sub(a).cross(new THREE.Vector3(...v[1]).sub(a)).normalize().negate().toArray(), at = p => [Math.hypot(p[0], p[2]) + p[0] * .31, p[1]]; for (let i = 2; i < v.length; i++) for (const p of [v[0], v[i - 1], v[i]]) this.dot(p, n, col, make, at(p)); }
  // a body between two outlines with the same number of corners, one over (or beside) the other
  hull(A, B, col, make) { const m = [...A, ...B].reduce((s, p) => s.map((q, i) => q + p[i] / (A.length * 2)), [0, 0, 0]); const face = v => { const a = new THREE.Vector3(...v[0]), n = new THREE.Vector3(...v[1]).sub(a).cross(new THREE.Vector3(...v[2]).sub(a)); if (n.dot(a.sub(new THREE.Vector3(...m))) < 0) v = [...v].reverse(); const e = new THREE.Vector3(...v[0]), k = new THREE.Vector3(...v[1]).sub(e).cross(new THREE.Vector3(...v[2]).sub(e)).normalize().toArray(); for (let i = 2; i < v.length; i++) for (const p of [v[0], v[i - 1], v[i]]) this.dot(p, k, col, make, [Math.abs(k[0]) > Math.abs(k[2]) ? p[2] : p[0], p[1]]); }; face(A); face(B); A.forEach((p, i) => { const j = (i + 1) % A.length; face([p, A[j], B[j], B[i]]); }); }
  rod(a, b, r, col, make, seg = 6) { const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), l = d.length(); d.normalize(); const u = new THREE.Vector3(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(), w = d.clone().cross(u); for (let s = 0; s < seg; s++) { const q = [s, s + 1].map(k => { const t = k / seg * TAU; return u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)); }), at = (n, e) => [a[0] + d.x * e + n.x * r, a[1] + d.y * e + n.y * r, a[2] + d.z * e + n.z * r]; this.quad([at(q[0], 0), at(q[0], l), at(q[1], l), at(q[1], 0)], [q[0].toArray(), q[0].toArray(), q[1].toArray(), q[1].toArray()], col, make, [[0, 0], [0, l], [r, l], [r, 0]]); } }
  geo() { const g = new THREE.BufferGeometry(), N = Int8Array.from(this.N, v => Math.round(v * 127)); for (const [k, a, n] of [['position', new Float32Array(this.P), 3], ['color', new Float32Array(this.C), 3], ['make', new Float32Array(this.M), 4], ['run', new Float32Array(this.R), 2]]) g.setAttribute(k, new THREE.BufferAttribute(a, n)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); return g; }
}

// Paint, bare metal and concrete that have stood outside for years, all by formula. Ribs and seams fade out where they would be finer than a dot.
export function worn(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o }); m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 make;attribute vec2 run;varying vec4 vMake;varying vec2 vRun;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMake=make;vRun=run;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vMake;varying vec2 vRun;${NOISE}
float line(float x,float w){float d=abs(fract(x+.5)-.5),f=fwidth(x);return clamp(w/max(f,1e-5),0.,1.)*(1.-smoothstep(max(w,f)*.5,max(w,f)*1.5,d));}
vec3 bump(vec3 n,vec2 g){vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition),A=cross(Y,n),B=cross(n,X);float d=dot(X,A);return normalize(abs(d)*n-sign(d)*(g.x*A+g.y*B));}
float seam_=0.,dirt_=0.,rivet_=0.;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec2 r=vRun;float light=dot(diffuseColor.rgb,vec3(.333)),stone=step(.9,vMake.y),near=clamp(1.2-fwidth(r.y)*14.,0.,1.);
if(vMake.w>0.){float w=.011/vMake.w;seam_=max(line(r.y/vMake.w,w),(1.-stone)*line(r.x/(vMake.w*1.508),w*.7));}
if(vMake.w>0.&&near>0.){vec2 q=vec2(r.x/.075,abs(fract(r.y/vMake.w+.5)-.5)*vMake.w);rivet_=near*(1.-stone)*(1.-smoothstep(.007,.012,length(vec2((fract(q.x)-.5)*.075,q.y-.045))));}
float broad=fbm(r*vec2(.42,.17)+vn(r*.6)*.7),run_=fbm(vec2(r.x*2.6,r.y*.11)),fine=mix(.5,vn(r*vec2(46.,9.)),near);
float lap=vMake.w>0.?exp(-fract(-r.y/vMake.w)*vMake.w*1.5):exp(-fract(-r.y/3.1)*4.);dirt_=clamp(smoothstep(.36,.7,run_)*(.45+.6*lap)+smoothstep(.45,.72,broad)*.4,0.,1.);      // streaks begin under a seam and run down
vec3 old=light>.3?mix(vec3(1.),vec3(.70,.665,.59),dirt_*(.6+.3*fine)):vec3(1.)+vec3(.95,1.,1.08)*dirt_*(1.1+fine);
diffuseColor.rgb*=mix(old,vec3(.86+.22*broad)*(1.-.22*dirt_)*(.94+.12*fine),stone);
diffuseColor.rgb*=(1.-.34*seam_)*(1.-.22*rivet_);if(vMake.x>0.)diffuseColor.rgb*=.93+.07*cos(r.x/vMake.x*6.2832)*clamp(1.4-fwidth(r.x)/vMake.x*3.,0.,1.);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMake.y+.22*dirt_-.03,.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMake.z*(1.-.35*dirt_);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec2 r=vRun;if(vMake.x>0.){float k=clamp(1.6-fwidth(r.x)/vMake.x*3.6,0.,1.);if(k>0.)normal=bump(normal,-sin(r.x/vMake.x*6.2832)*.62*k*vec2(dFdx(r.x),dFdy(r.x)));}
else if(vMake.y<.9){float h=fbm(r*vec2(.8,.55))*.011*(1.-vMake.x);normal=bump(normal,vec2(dFdx(h),dFdy(h))*clamp(1.5-fwidth(r.y)*9.,0.,1.));}}`)
      // seen from far over the town: the haze never quite swallows it
      .replace('#include <fog_fragment>', '#ifdef USE_FOG\ngl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.62*smoothstep(fogNear,2600.,vFogDepth));\n#endif');
  }; m.customProgramCacheKey = () => 'worn'; return m;
}

// The quarters: an eighth of the round white, the next black, and so on; the fins stand where black turns to white.
const quarter = t => Math.floor(t * 8) % 2 ? BLACK : WHITE, some = t => { const k = (t * 360 + 360 - 338 + 5.6) % 180; return k < 45 ? WHITE : BLACK; };
const BODY = [[.4, 4.9], [.42, 5.03, GREY, PLAIN], [6.2, 5.03, quarter, SKIRT], [6.24, 5.06, quarter, PLAIN], [6.34, 5.06, quarter, PLAIN], [6.36, 5.03, quarter, PLAIN], [12.75, 5.03, quarter, TANK], [12.78, 5.07, WHITE, PLAIN], [19.4, 5.07, WHITE, SKIRT], [19.43, 5.03, WHITE, PLAIN], [33, 5.03, WHITE, TANK], [33.03, 5.07, quarter, PLAIN], [36.55, 5.07, quarter, SKIRT], [36.6, 5.1, quarter, PLAIN], [36.75, 5.1, quarter, PLAIN], [36.8, 5.07, quarter, PLAIN], [40.2, 5.07, quarter, SKIRT], [42.2, 5.07, BLACK, SKIRT], [42.25, 5.09, WHITE, PLAIN], [43.3, 5.07, WHITE, SKIRT], [43.33, 5.03, WHITE, PLAIN], [58.9, 5.03, WHITE, TANK], [58.93, 5.07, WHITE, PLAIN], [61.4, 5.07, WHITE, SKIRT], [61.45, 5.03, some, PLAIN], [64.1, 4.26, some, SKIRT], [67.3, 3.33, BLACK, SKIRT], [67.33, 3.36, WHITE, PLAIN], [69.3, 3.36, WHITE, SKIRT], [69.33, 3.3, WHITE, PLAIN], [76.4, 3.3, WHITE, TANK], [76.43, 3.34, WHITE, PLAIN], [77.9, 3.34, WHITE, SKIRT], [79.3, 3.34, BLACK, SKIRT], [80.2, 3.33, BLACK, PLAIN], [80.23, 3.3, WHITE, PLAIN], [83.1, 2.85, WHITE, TANK], [88.8, 1.96, WHITE, TANK], [88.82, 1.98, 0x7d8286, METAL], [89.3, 1.98, 0x7d8286, METAL], [89.32, 1.96, SILVER, METAL], [91.9, 1.96, SILVER, METAL], [92.6, 1.96, 0x8fa0b8, METAL], [92.75, 1.99, SILVER, METAL], [93, 1.99, SILVER, METAL], [96.1, .56, WHITE, PLAIN], [96.5, .36, WHITE, PLAIN]];

// Letters, flags and plates on one sheet, drawn here; places on it in parts of a thousand and twenty-four.
const CELLS = { usa: [4, 4, 216, 760], us: [230, 4, 60, 1016], flag: [300, 4, 480, 286], A: [300, 300, 78, 110], B: [384, 300, 78, 110], C: [468, 300, 78, 110], D: [552, 300, 78, 110], I: [300, 420, 60, 110], II: [366, 420, 60, 110], III: [432, 420, 60, 110], IV: [498, 420, 60, 110] };
function letters() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const q = c.getContext('2d'); q.textAlign = 'center'; q.textBaseline = 'middle';
  const put = (t, x, y, w, h, font) => { q.save(); q.font = font; const m = q.measureText(t), H = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, W = m.actualBoundingBoxLeft + m.actualBoundingBoxRight; q.translate(x + w / 2, y + h / 2); q.scale(w / W, h / H); q.fillText(t, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); q.restore(); };
  q.fillStyle = RED; { const [x, y, w] = CELLS.usa; [...'USA'].forEach((l, i) => put(l, x + 14, y + 8 + i * 254, w - 28, 196, '700 200px Arial, Helvetica, sans-serif')); } { const [x, y, w] = CELLS.us; [...'UNITED STATES'].forEach((l, i) => { if (l !== ' ') put(l, x + (l === 'I' ? w / 2 - 5 : 9), y + 6 + i * 78, l === 'I' ? 10 : w - 18, 58, '700 60px Arial, Helvetica, sans-serif'); }); }
  { const [x, y, w, h] = CELLS.flag, s = h / 13; for (let i = 0; i < 13; i++) { q.fillStyle = i % 2 ? '#f1efe9' : RED; q.fillRect(x, y + i * s, w, s + .5); } const W = w * .4, H = s * 7; q.fillStyle = '#27325c'; q.fillRect(x, y, W, H); q.fillStyle = '#f1efe9'; for (let r = 0; r < 9; r++) for (let k = 0; k < (r % 2 ? 5 : 6); k++) { const X = x + W * (k * 2 + 1 + r % 2) / 12, Y = y + H * (r + 1) / 10; q.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, R = i % 2 ? 2.5 : 6.2; q[i ? 'lineTo' : 'moveTo'](X + Math.cos(a) * R, Y + Math.sin(a) * R); } q.fill(); } }
  for (const k of ['A', 'B', 'C', 'D', 'I', 'II', 'III', 'IV']) { const [x, y, w, h] = CELLS[k]; q.fillStyle = '#141414'; q.fillRect(x, y, w, h); q.fillStyle = '#efede6'; q.fillRect(x + 4, y + 4, w - 8, h - 8); q.fillStyle = '#141414'; const n = k.length > 1 ? w - 22 : k === 'I' ? 9 : w - 32; put(k, x + (w - n) / 2, y + 20, n, h - 40, '700 80px Arial, Helvetica, sans-serif'); }
  const t = letgo(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function marks() {
  const P = [], N = [], U = [], n = 6, put = (cell, at, w, h) => { const [x, y, W, H] = CELLS[cell], g = (i, j) => at(i / n - .5, j - .5), u = (i, j) => [(x + W * i / n) / 1024, 1 - (y + H * (1 - j)) / 1024]; for (let i = 0; i < n; i++) for (const [a, b] of [[i, 0], [i + 1, 0], [i + 1, 1], [i, 0], [i + 1, 1], [i, 1]]) { const [p, m] = g(a, b); P.push(...p); N.push(...m); U.push(...u(a, b)); } };
  // on the round body: from outside, to the right is towards smaller angles
  const wrap = (cell, a, h, r, w, tall) => put(cell, (i, j) => { const t = a - i * w / r; return [[Math.cos(t) * (r + .014), h + j * tall, Math.sin(t) * (r + .014)], [Math.cos(t), 0, Math.sin(t)]]; });
  const E = TAU / 8; for (let k = 0; k < 4; k++) { const mid = k * TAU / 4 + E / 2; wrap('usa', mid, 9.35, 5.03, 1.5, 5.3); wrap('flag', mid, 28.1, 5.03, 3.7, 2.2); wrap('us', mid + E, 51.05, 5.03, .78, 13.2); wrap(['I', 'II', 'III', 'IV'][k], mid - E / 2 - .02, 7.2, 5.06, .42, .77); }
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + TAU / 8, c = Math.cos(a), s = Math.sin(a); for (const e of [-1, 1]) put('ABCD'[k], (i, j) => { const r = 8.5 + i * .62 * e, y = .62 + j * .88; return [[c * r - s * .15 * e, y, s * r + c * .15 * e], [-s * e, 0, c * e]]; }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
}

// A soft dark spot where something meets the floor. list: [x, z, half width, half depth, turn, how dark]
export function contact(list, y) {
  const P = [], U = [], D = []; for (const [x, z, a, b, t, k] of list) { const c = Math.cos(t), s = Math.sin(t); for (const [u, v] of [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]]) { P.push(x + u * a * c + v * b * s, y, z - u * a * s + v * b * c); U.push(u, v); D.push(k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('dark', new THREE.Float32BufferAttribute(D, 1));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'nocollide', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'attribute float dark;varying vec2 vU;varying float vD;void main(){vU=uv;vD=dark;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vU;varying float vD;void main(){float d=length(vU);gl_FragColor=vec4(.02,.018,.016,vD*pow(max(0.,1.-d),1.6));}' })); m.renderOrder = 1; return m;
}

// Returns what stands there: `body` for every distance, `near` for close by. Its foot is the floor at height y, the engines' joints are 9.3 m over it. The engines are fetched when one first comes near.
export function moonRocket(x, y, z, touch) {
  const B = new Paint(), D = new Paint(), up = 9.3, o = new THREE.Group(), near = new THREE.Group(); B.lathe(BODY);
  B.lathe([[.41, 4.95], [.42, .01, 0xa79a72, BARE]], 32);      // the plate over the engines
  for (let k = 0; k < 4; k++) {
    const a = k * TAU / 4 + TAU / 8, c = Math.cos(a), s = Math.sin(a), p = (r, h, e = 0) => [c * r - s * e, h, s * r + c * e], mid = h => { const r = 4.62 + (h + 2) / 8.3 * .32; return [c * r, s * r]; };
    // over each outer engine half a cone: white on the one side, black on the other; its lowest part bare metal
    B.lathe([[-2, 2.16], [-1.9, 2.2, GREY, BARE], [-.2, 2, 0x85888b, DULL], [-.18, 1.94, t => side(t), PLAIN], [6.2, .3, t => side(t), [.36, .5, .02, 0]], [6.7, .02, t => side(t), PLAIN]], 40, mid, 1.5); function side(t) { return Math.sin(t * TAU - a) > 0 ? BLACK : WHITE; }
    B.hull([p(5.3, 3.9, .17), p(9.7, .95, .07), p(9.7, -.05, .1), p(5.6, -.1, .19)], [p(5.3, 3.9, -.17), p(9.7, .95, -.07), p(9.7, -.05, -.1), p(5.6, -.1, -.19)], 0x999c9e, DULL); B.hull([p(5.6, -.1, .19), p(9.7, -.05, .1), p(9.7, -.95, .06), p(6, -1.15, .1)], [p(5.6, -.1, -.19), p(9.7, -.05, -.1), p(9.7, -.95, -.06), p(6, -1.15, -.1)], 0x6a6d70, DULL);
  }
  // the four piers of concrete under the white and black quarters' edges, their outer face leaning in
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4, c = Math.cos(a), s = Math.sin(a), q = (r, h, e) => [c * r - s * e, h, s * r + c * e], ring = (r0, r1, w, h) => [q(r0, h, -w), q(r1, h, -w), q(r1, h, w), q(r0, h, w)]; B.hull(ring(3.9, 7.7, 1.55, -up), ring(3.9, 7.55, 1.5, -up + 4.6), PIER, CONCRETE); B.hull(ring(3.9, 7.4, 1.42, -up + 4.6), ring(4.1, 5.5, 1.4, .4), PIER, CONCRETE); }
  // the escape tower: its frame, the motor, the tip
  { const f = [0, 1, 2, 3].map(k => k * TAU / 4), at = (a, r, h) => [Math.cos(a) * r, h, Math.sin(a) * r]; f.forEach((a, i) => { const b = f[(i + 1) % 4]; B.rod(at(a, .5, 96.2), at(a, .3, 99.4), .05, WHITE, PLAIN, 5); for (const [h0, r0, h1, r1] of [[96.4, .49, 97.9, .4], [97.9, .4, 99.3, .31]]) { D.rod(at(a, r0, h0), at(b, r1, h1), .028, WHITE, PLAIN, 4); D.rod(at(b, r0, h0), at(a, r1, h1), .028, WHITE, PLAIN, 4); D.rod(at(a, r1, h1), at(b, r1, h1), .028, WHITE, PLAIN, 4); } }); B.lathe([[99.3, .3], [99.4, .42, WHITE, PLAIN], [99.9, .42, WHITE, PLAIN], [100, .33, WHITE, PLAIN], [104.2, .33, WHITE, PLAIN], [104.9, .16, WHITE, PLAIN], [105.2, .02, WHITE, PLAIN]], 20); }
  // what is bolted on: the long cable tunnels, the pointed fairings of the second stage's pipes, small motors, boxes, the seven dark windows
  const on = (a, r) => h => [Math.cos(a) * r, Math.sin(a) * r], tip = (a, r, h0, h1, w, col = WHITE) => D.lathe([[h0, .02], [h0 + w * 1.2, w, col, PLAIN], [h1 - w * 4, w, col, PLAIN], [h1, .02, col, PLAIN]], 12, on(a, r)), box = (a, r, h, w, t, d, col, make = PLAIN) => { const c = Math.cos(a), s = Math.sin(a), q = (R, e, y) => [c * R - s * e, y, s * R + c * e], ring = R => [q(R, -w / 2, h), q(R, w / 2, h), q(R, w / 2, h + t), q(R, -w / 2, h + t)]; D.hull(ring(r - .05), ring(r + d), col, make); };
  const E = TAU / 8; for (const a of [E * 1.55, E * 5.55]) { box(a, 5.03, 13, .5, 29, .2, WHITE); box(a + .06, 5.03, 43.4, .4, 17.6, .17, WHITE); box(a + .1, 3.3, 69.4, .36, 7, .15, WHITE); }
  for (const k of [0, 4]) { for (const e of [.02, .4, 1.28, 1.62]) tip(E * (k + e), 5.2, e > 1 ? 40.6 : 39.4, 47, e === .4 ? .42 : .3); for (let i = 0; i < 7; i++) box(E * (k + .1), 5.03, 50.6 + i * 1.16, .34, .42, .02, 0x202226); box(E * (k + .5), 5.07, 14.8, 1.55, 3.4, .06, 0xe2e0d9); box(E * (k + .5), 5.07, 18.2, .9, 1.05, .06, 0xd3d1ca); for (const e of [1.5, 3.5]) box(E * (k + e), 5.03, 57.7, .5, .5, .42, WHITE); box(E * (k + 1.2), 3.36, 68, 1, 2.2, .62, WHITE); }
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + .2; box(a, 1.96, 91.2, .34, .7, .1, WHITE); for (const [u, v] of [[.32, 0], [-.32, 0], [0, .38], [0, -.38]]) { const c = Math.cos(a), s = Math.sin(a), r = 2.14; D.rod([c * r - s * u * .4, 91.55 + v * .5, s * r + c * u * .4], [c * (r + .05) - s * u * 1.25, 91.55 + v * 1.3, s * (r + .05) + c * u * 1.25], .07, 0xb9b6ae, BARE, 8); } for (const e of [-.16, .16]) D.lathe([[82.2, .02], [82.6, .13, WHITE, PLAIN], [83, .02, WHITE, PLAIN]], 8, on(a + e, 2.98)); }
  const mat = worn(), body = new THREE.Mesh(B.geo(), mat), bits = new THREE.Mesh(D.geo(), mat), sign = new THREE.Mesh(marks(), new THREE.MeshStandardMaterial({ map: letters(), transparent: true, roughness: .55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, name: 'nocollide' }));
  body.castShadow = body.receiveShadow = bits.castShadow = bits.receiveShadow = sign.receiveShadow = true; body.name = 'moon rocket'; bits.name = 'moon rocket bits'; sign.name = 'moon rocket letters'; o.position.set(x, y + up, z); near.position.copy(o.position); o.add(body, sign); near.add(bits);
  let asked = false; bits.onBeforeRender = (r, s, cam) => { if (asked || near.position.distanceTo(cam.position) > 320) return; asked = true; engines(near, touch).catch(e => console.warn('The engines did not load', e)); }; return { o, near, mat, up };
}

// The five F-1 engines: the model made for the rocket lying in the hall, in its two lighter forms (tools/build_saturn_tail.py). There +x points out of the bell and +y to the pump.
async function engines(near, touch) {
  const shade = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide, name: 'nocollide' }), file = await loadModel('f1_far'), L = new THREE.LOD(), O = new THREE.Object3D(), c = new THREE.Color(); file.updateMatrixWorld(true); const at = [[0, 0, 0], ...[0, 1, 2, 3].map(k => { const a = k * TAU / 4 + TAU / 8; return [Math.cos(a) * 4.62, Math.sin(a) * 4.62, a]; })];
  for (const [name, from] of [['engine1', 0], ['engine2', touch ? 24 : 48]]) { const G = new THREE.Group(); file.getObjectByName(name).traverse(q => { if (!q.isMesh) return; const g = q.geometry.clone().applyMatrix4(q.matrixWorld), C = g.attributes.color, l = new Float32Array(C.count * 3); for (let i = 0; i < C.count; i++) { c.setRGB(C.getX(i), C.getY(i), C.getZ(i), THREE.SRGBColorSpace).multiplyScalar((C.itemSize > 3 ? C.getW(i) : 1) * .8).toArray(l, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(l, 3));
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: Math.min(1, q.material.roughness + .1), metalness: q.material.metalness, side: THREE.DoubleSide, name: 'nocollide' }), 5); at.forEach(([x, z, a], i) => { O.position.set(x, 0, z); O.rotation.set(0, -a, -Math.PI / 2, 'YXZ'); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.receiveShadow = true; m.name = 'F-1 engines'; m.computeBoundingSphere(); G.add(m);
    if (name === 'engine2') { const s = new THREE.InstancedMesh(g, shade, 5); s.instanceMatrix = m.instanceMatrix; s.castShadow = true; s.name = 'F-1 shadows'; s.computeBoundingSphere(); near.add(s); } }); L.addLevel(G, from); }
  near.add(L);
}

// Poured concrete seen from above: slabs 2.44 m a side with sawn joints, each a little different, with stains, fine cracks and the paler worn middle. `round`: [x, z] of a middle its joints run to instead.
export function paving(color, round = null, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: .93, side: THREE.DoubleSide, ...o }); m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPave;').replace('#include <project_vertex>', '#include <project_vertex>\nvPave=(modelMatrix*vec4(transformed,1.)).xyz;');
    const joints = round ? `vec2 d=p-vec2(${round[0].toFixed(2)},${round[1].toFixed(2)});float R=length(d),T=atan(d.y,d.x)/6.28319*16.;vec2 g=vec2(T,(R-1.)/3.333),w=vec2(16./(6.28319*max(R,.6)),.3);` : 'vec2 q=mat2(.9553,-.2955,.2955,.9553)*p,g=q/2.44,w=vec2(.41);';
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vPave;${NOISE}\nfloat joint_=0.,wet_=0.;`).replace('#include <color_fragment>', `#include <color_fragment>
if(abs(normalize(cross(dFdx(vPave),dFdy(vPave))).y)>.6){vec2 p=vPave.xz;${joints}
vec2 e=abs(fract(g)-.5)*-1.+.5,f=max(fwidth(p.x)+fwidth(p.y),1e-4)*w,t=w*.006;f*=.62;vec2 l=clamp(t/f*1.6,0.,1.)*(1.-smoothstep(max(t,f*.5),max(t,f*.5)*2.2,e));joint_=max(l.x,l.y);
vec2 id=floor(g);float n=h21(id+3.),near=clamp(1.3-fwidth(p.x)*22.,0.,1.),a=fbm(p*.33),b=fbm(p*1.7+n*9.),c=mix(.5,vn(p*57.),near),k=(g.x-floor(g.x))*.8+(g.y-floor(g.y))*(n-.5)*1.4+.22*vn(p*1.3+id*5.)+.05*vn(p*6.);
float crack=step(.86,n)*near*(1.-smoothstep(.001,.0035,abs(k-.52)));wet_=smoothstep(.56,.75,a)*.6+smoothstep(.62,.8,b)*.4;
vec2 edge=e/w;float rim=1.-smoothstep(0.,.16,min(edge.x,edge.y));
diffuseColor.rgb*=(.9+.16*n)*(.86+.24*b)*(.93+.14*c)*(1.-.26*wet_)*(1.-.10*rim)*(1.-.55*joint_)*(1.-.38*crack);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.333)))*vec3(1.06,1.,.92),.22);}`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(roughness-.14*wet_+.05*joint_,.3,1.);');
  }; m.customProgramCacheKey = () => 'paving' + (round || ''); return m;
}
