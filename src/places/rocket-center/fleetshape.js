import * as THREE from 'three';
import NOISE from '../../render/noise.glsl.js';

// Shapes and the one material for the big machines in the open: the shuttle, the aeroplanes, the helicopters, the army's pieces and the two rides. Metres, x forward, y up, z to the right, set down as a whole.
// What a surface is: [kind, roughness, metal, size]. The size is the distance of seams, ribs or tiles in metres, 0 for none.
export const PAINT = 0, RIBS = 1, FOAM = 2, TILES = 3, STONE = 4, ARMY = 5, RUBBER = 6, CLEAN = 7, GRAVEL = 8, MESH = 9, EARTH = 10, TAR = 11;
export const make = (kind, rough = .55, metal = .02, size = 0) => [kind, rough, metal, size];
const TAU = Math.PI * 2, { sin, cos, hypot, min, max, floor } = Math, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = hypot(...a); return l < 1e-9 ? null : [a[0] / l, a[1] / l, a[2] / l]; };
const linear = new Map(), rgb = h => { let c = linear.get(h); if (!c) { const q = new THREE.Color(h); linear.set(h, c = [q.r, q.g, q.b]); } return c; };

// A smooth line through a table of [x, a, b, ...] that never swings past its points: gives [a, b, ...] at any x.
export function curve(T) {
  const n = T.length, m = T[0].length - 1, D = [], S = []; for (let i = 0; i < n - 1; i++) D.push(T[i + 1].slice(1).map((v, k) => (v - T[i][k + 1]) / (T[i + 1][0] - T[i][0])));
  for (let i = 0; i < n; i++) S.push(Array.from({ length: m }, (_, k) => { if (i === 0) return D[0][k]; if (i === n - 1) return D[n - 2][k]; const a = D[i - 1][k], b = D[i][k]; return a * b <= 0 ? 0 : 3 * (a * b) / (a + b + Math.sign(a) * max(Math.abs(a), Math.abs(b))) * 1; }));
  return x => { x = min(T[n - 1][0], max(T[0][0], x)); let i = 0; while (i < n - 2 && x > T[i + 1][0]) i++; const h = T[i + 1][0] - T[i][0], t = (x - T[i][0]) / h, u = t * t, w = u * t; return Array.from({ length: m }, (_, k) => T[i][k + 1] * (2 * w - 3 * u + 1) + S[i][k] * h * (w - 2 * u + t) + T[i + 1][k + 1] * (3 * u - 2 * w) + S[i + 1][k] * h * (w - u)); };
}

export class Shape {
  constructor() { this.P = []; this.N = []; this.C = []; this.M = []; this.R = []; this.I = []; this.n = 0; this.shift = null; }
  dot(p, n, c, m, r) { this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.C.push(c[0], c[1], c[2]); this.M.push(m[0], m[1], m[2], m[3]); this.R.push(r[0], r[1]); return this.n++; }
  // A smooth skin over rows of points, all rows equally long. o.close: each row is a ring. o.col, o.make: a value or a rule (row, place) for the field after it, null leaves it open. o.run: [along, around] in metres.
  skin(G, o) {
    const a = G.length, b = G[0].length, { close = false } = o, k1 = close ? b : b - 1, F = v => typeof v === 'function' ? v : null, cf = F(o.col), mf = F(o.make), one = !cf && !mf, N = [], S = [], W = [];
    const at = (i, k) => G[i][close ? (k + b) % b : min(b - 1, max(0, k))];
    for (let i = 0; i < a; i++) { const l = []; for (let k = 0; k < b; k++) { const u = sub(at(min(a - 1, i + 1), k), at(max(0, i - 1), k)), v = sub(at(i, k + 1), at(i, k - 1)); l.push(unit(cross(u, v))); } N.push(l); }
    for (let i = 0; i < a; i++) for (let k = 0; k < b; k++) if (!N[i][k]) { let s = [0, 0, 0]; for (const j of [i + 1, i - 1]) if (N[j]) for (const q of N[j]) if (q) s = [s[0] + q[0], s[1] + q[1], s[2] + q[2]]; N[i][k] = unit(s) || [0, 1, 0]; }
    if (!o.run) { let r = 0; for (let i = 0; i < a; i++) { if (i) { let d = 0; for (let k = 0; k < b; k++) d += hypot(...sub(G[i][k], G[i - 1][k])); r += d / b; } S.push(r); const w = [0]; for (let k = 1; k <= b; k++) w.push(w[k - 1] + hypot(...sub(at(i, k), at(i, k - 1)))); W.push(w); } }
    const wide = W.length ? W.reduce((q, w) => w[k1] > q[k1] ? w : q) : null, run = o.run || ((i, k) => [S[i], wide[k]]);      // around: measured on the widest ring, so that seams run straight
    if (one) { const c = rgb(o.col), base = this.n, L = k1 + 1; for (let i = 0; i < a; i++) for (let k = 0; k < L; k++) this.dot(at(i, k), N[i][close ? k % b : k], c, o.make, run(i, k)); for (let i = 1; i < a; i++) for (let k = 0; k < k1; k++) { const p = base + (i - 1) * L + k, q = p + L; this.I.push(p, q, q + 1, p, q + 1, p + 1); } return this; }
    for (let i = 1; i < a; i++) for (let k = 0; k < k1; k++) { const h = cf ? cf(i - 1, k) : o.col; if (h === null) continue; const c = rgb(h), m = mf ? mf(i - 1, k) : o.make, n = this.n; for (const [e, f] of [[i - 1, k], [i, k], [i, k + 1], [i - 1, k + 1]]) this.dot(at(e, f), N[e][close ? f % b : f], c, m, run(e, f)); this.I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    return this;
  }
  // Flat, corners in order round it; `run`: which way its seams go, else by the plate's own plane.
  plate(p, col, m, run = null) { const n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))) || unit(cross(sub(p[2], p[0]), sub(p.at(-1), p[0]))) || [0, 1, 0], c = rgb(col), u = Math.abs(n[1]) > .7 ? [1, 0, 0] : unit(cross([0, 1, 0], n)), v = cross(n, u), b = this.n, f = run || (q => [q[0] * u[0] + q[1] * u[1] + q[2] * u[2], q[0] * v[0] + q[1] * v[1] + q[2] * v[2]]); for (const q of p) this.dot(q, n, c, m, f(q)); for (let i = 2; i < p.length; i++) this.I.push(b, b + i - 1, b + i); return this; }
  // A body between two outlines with the same corners, flat all over.
  hull(A, B, col, m, lids = 3) { const mid = [0, 0, 0]; for (const q of [...A, ...B]) for (let i = 0; i < 3; i++) mid[i] += q[i] / (A.length + B.length); const face = v => { const n = cross(sub(v[1], v[0]), sub(v[2], v[0])), d = sub(v[0], mid); this.plate(n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0 ? [...v].reverse() : v, col, m); }; if (lids & 1) face(A); if (lids & 2) face(B); A.forEach((p, i) => { const j = (i + 1) % A.length; face([p, A[j], B[j], B[i]]); }); return this; }
  // a plate with thickness along t
  slab(p, t, col, m) { return this.hull(p, p.map(q => [q[0] + t[0], q[1] + t[1], q[2] + t[2]]), col, m); }
  // middle of its foot, width along x, height, depth along z; `r`: how much its edges are cut
  box(x, y, z, w, h, d, col, m, turn = 0, r = 0) { const C = cos(turn), S = sin(turn), q = (u, v, e) => [x + u * C + v * S, y + e, z - u * S + v * C], ring = (e, c) => { const a = w / 2 - c, b = d / 2 - c; return r ? [q(-a + r, -b, e), q(a - r, -b, e), q(a, -b + r, e), q(a, b - r, e), q(a - r, b, e), q(-a + r, b, e), q(-a, b - r, e), q(-a, -b + r, e)] : [q(-a, -b, e), q(a, -b, e), q(a, b, e), q(-a, b, e)]; }; if (!r) return this.hull(ring(0, 0), ring(h, 0), col, m); this.hull(ring(0, 0), ring(h - r, 0), col, m, 1); return this.hull(ring(h - r, 0), ring(h, r), col, m, 2); }
  // a round rod, bent through the points given
  rod(L, r, col, m, seg = 8, lids = false) {
    const V = L.map(p => new THREE.Vector3(...p)), n = V.length; let u = null; const G = V.map((p, i) => { const d = V[min(n - 1, i + 1)].clone().sub(V[max(0, i - 1)]).normalize(); if (!u) u = new THREE.Vector3(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0); u = u.clone().addScaledVector(d, -u.dot(d)).normalize(); const w = d.clone().cross(u), R = typeof r === 'function' ? r(i) : r; return Array.from({ length: seg }, (_, k) => { const a = k / seg * TAU, c = cos(a) * R, s = sin(a) * R; return [p.x + u.x * c + w.x * s, p.y + u.y * c + w.y * s, p.z + u.z * c + w.z * s]; }); });
    this.skin(G, { close: true, col, make: m }); if (lids) { this.plate(G[0], col, m); this.plate(G.at(-1), col, m); } return this;
  }
  // a square bar
  bar(a, b, w, col, m, h = w) { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A).normalize(), u = new THREE.Vector3(Math.abs(d.y) > .95 ? 1 : 0, Math.abs(d.y) > .95 ? 0 : 1, 0); const s = d.clone().cross(u).normalize().multiplyScalar(w / 2), t = s.clone().cross(d).normalize().multiplyScalar(h / 2), q = p => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [p[0] + s.x * i + t.x * j, p[1] + s.y * i + t.y * j, p[2] + s.z * i + t.z * j]); return this.hull(q(a), q(b), col, m); }
  // Turned round the line from a to b. rings: [distance, radius, colour or rule(share of the round), make]; a sharp edge where two rings differ in slope by much
  turned(L, a, b, seg = 24, o = {}) {
    const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A).normalize(), u = new THREE.Vector3(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0); u.addScaledVector(d, -u.dot(d)).normalize(); const w = d.clone().cross(u), start = o.turn || 0, big = max(...L.map(l => l[1])), ring = (y, r) => Array.from({ length: seg + 1 }, (_, k) => { const t = start + k / seg * TAU, c = cos(t) * r, s = sin(t) * r; return [A.x + d.x * y + u.x * c + w.x * s, A.y + d.y * y + u.y * c + w.y * s, A.z + d.z * y + u.z * c + w.z * s]; });
    const slope = i => Math.atan2(L[i][1] - L[i - 1][1], L[i][0] - L[i - 1][0]); let way = 0; const S = L.map((l, i) => way += i ? hypot(l[0] - L[i - 1][0], l[1] - L[i - 1][1]) : 0);
    for (let i = 1; i < L.length; i++) { const [y0, r0] = L[i - 1], [y1, r1, col, m] = L[i]; if (!m || hypot(y1 - y0, r1 - r0) < 1e-4) continue; const f = slope(i), join = j => { if (j < 1 || j >= L.length) return f; const g = slope(j); let e = g - f; while (e > Math.PI) e -= TAU; while (e < -Math.PI) e += TAU; return Math.abs(e) < .5 ? f + e / 2 : f; }, n0 = join(i - 1), n1 = join(i + 1), G = [ring(y0, r0), ring(y1, r1)], by = typeof col === 'function' ? col : null;
      const nor = (s, k) => { const t = start + k / seg * TAU, c = cos(s) * cos(t), e = cos(s) * sin(t), x = -sin(s); return [d.x * x + u.x * c + w.x * e, d.y * x + u.y * c + w.y * e, d.z * x + u.z * c + w.z * e]; }, run = (j, k) => o.up ? o.up(G[j][k]) : [S[i - 1 + j], k / seg * TAU * big];
      const put = (j, k, c) => { const q = nor(j ? n1 : n0, k); return this.dot(G[j][k], [-q[0], -q[1], -q[2]], c, m, run(j, k)); };      // wound the other way round, so the normal too: the chip turns both
      if (!by) { const c = rgb(col), n = this.n; for (const j of [0, 1]) for (let k = 0; k <= seg; k++) put(j, k, c); for (let k = 0; k < seg; k++) { const p = n + k, q = p + seg + 1; this.I.push(p, q, q + 1, p, q + 1, p + 1); } }
      else for (let k = 0; k < seg; k++) { const h = by((k + .5) / seg); if (h === null) continue; const c = rgb(h), n = this.n; put(0, k, c); put(1, k, c); put(1, k + 1, c); put(0, k + 1, c); this.I.push(n, n + 1, n + 2, n, n + 2, n + 3); } }
    return this;
  }
  // a wheel lying across: tyre with its tread and bulge, rim, hub and nuts
  wheel(x, y, z, r, w, side, rim = 0x4d5338, seg = 28, fine = true) {
    const T = make(RUBBER, .92, 0, .11), G = make(ARMY, .7, .05, 0), k = r * .62, a = [x, y, z - side * w / 2], b = [x, y, z + side * w / 2], t = 0x232322; this.turned([[0, 0], [.001, k, rim, G], [.002, k + .01, t, T], [.02, r * .9, t, T], [w * .16, r * .985, t, T], [w * .25, r, t, T], [w * .75, r, t, T], [w * .84, r * .985, t, T], [w - .02, r * .9, t, T], [w, k + .01, t, T], [w - .005, k, rim, G], [w - .05, k * .93, rim, G], [w * .62, k * .7, rim, G], [w * .66, k * .34, rim, G], [w * .9, k * .3, rim, G], [w * .92, k * .2, rim, G], [w * .921, 0, rim, G]], a, b, seg);
    if (fine) for (let i = 0; i < 6; i++) { const q = i / 6 * TAU, u = x + cos(q) * k * .52, v = y + sin(q) * k * .52; this.turned([[0, .02], [.03, .02, 0x8a8a80, make(CLEAN, .5, .6)], [.031, 0, 0x8a8a80, make(CLEAN, .5, .6)]], [u, v, z + side * w * .13], [u, v, z + side * w], 6); } return this;
  }
  // what there is so far as one shape, and begin anew
  take(...at) { const g = this.geo(...at); this.P = []; this.N = []; this.C = []; this.M = []; this.R = []; this.I = []; this.n = 0; return g; }
  get tris() { return this.I.length / 3; }
  geo(x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0) {
    const g = new THREE.BufferGeometry(), put = (k, a, n, s = false) => g.setAttribute(k, new THREE.BufferAttribute(a, n, s)), M = new Uint8Array(this.n * 4); for (let i = 0; i < this.n; i++) { M[i * 4] = this.M[i * 4]; M[i * 4 + 1] = this.M[i * 4 + 1] * 255; M[i * 4 + 2] = this.M[i * 4 + 2] * 255; M[i * 4 + 3] = this.M[i * 4 + 3] * 50 + .5; }
    put('position', new Float32Array(this.P), 3); put('normal', new Float32Array(this.N), 3); put('color', Uint16Array.from(this.C, v => min(1, v) * 65535), 3, true); put('make', M, 4); put('run', new Float32Array(this.R), 2); g.setIndex(this.n < 65536 ? new THREE.BufferAttribute(new Uint16Array(this.I), 1) : new THREE.BufferAttribute(new Uint32Array(this.I), 1));
    if (x || y || z || yaw || pitch || roll) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(roll, yaw, pitch, 'YZX')).setPosition(x, y, z)); return g;
  }
}

// The one material. Everything finer than a dot fades into its mean, so nothing flickers from afar.
let only = null;
export const fleet = () => only ||= skin();
// `o`: for a second one of the same program, such as ground that lies on other ground
export function skin(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, name: 'nocollide', ...o }); m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 make;attribute vec2 run;varying vec4 vMake;varying vec2 vRun;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMake=make;vRun=run;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vMake;varying vec2 vRun;${NOISE}
float line(float x,float w,float f){float d=abs(fract(x+.5)-.5);return clamp(w/f,0.,1.)*(1.-smoothstep(max(w,f)*.5,max(w,f)*1.5,d));}
vec3 bump(vec3 n,vec2 g){vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition),A=cross(Y,n),B=cross(n,X);float d=dot(X,A);return normalize(abs(d)*n-sign(d)*(g.x*A+g.y*B));}
float h_=0.,rough_=.5,metal_=0.;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec2 r=vRun,fw=max(fwidth(r),vec2(1e-5));float K=floor(vMake.x+.5),w=vMake.w*.02,f=max(fw.x,fw.y),close=clamp(1.4-f*45.,0.,1.),mid=clamp(1.4-f*7.,0.,1.);vec3 c=diffuseColor.rgb;float light=dot(c,vec3(.333));rough_=vMake.y/255.;metal_=vMake.z/255.;
if(K<1.5||K==5.){float a=fbm(r*vec2(.5,.37)+2.),run_=fbm(vec2(r.x*2.3,r.y*.35)),fine=mix(.5,vn(r*vec2(43.,17.)),close),dirt=clamp(smoothstep(.42,.75,run_)*.6+smoothstep(.48,.75,a)*.5,0.,1.);
 if(K==5.){c*=.82+.36*a;c=mix(c,min(vec3(.30,.27,.2),c*2.6+.012),dirt*.3*(.6+.8*fine));float chip=close*smoothstep(.80,.86,vn(r*31.)*.6+vn(r*7.)*.4);c=mix(c,min(vec3(.2,.13,.08),c*3.+.02),chip*.5);rough_+=.1*dirt;h_=.0016*fbm(r*3.);}
 else{c*=light>.25?mix(vec3(1.),vec3(.74,.7,.62),dirt*(.35+.25*fine)):vec3(1.)+vec3(.55,.58,.62)*dirt*fine*1.6;rough_+=.16*dirt;h_=.004*fbm(r*vec2(.9,.6));}
 if(K==1.&&w>0.){float q=abs(fract(r.y/w)-.5)*2.,t=clamp(fw.y/w*2.5,0.,1.),b=smoothstep(.42-t*.4,.62+t*.4,q);c*=mix(.5+.62*b,.88,smoothstep(.5,1.,t));h_=.05*w/.25*b*(1.-t);}
 else if(w>0.){float l=max(line(r.x/w,.007/w,fw.x/w),line(r.y/w,.007/w,fw.y/w));vec2 e=abs(fract(r/w+.5)-.5)*w;c*=1.-.5*l;h_-=.002*l;
  if(K==5.&&close>0.){vec2 g=vec2(e.x<e.y?e.x:e.y,e.x<e.y?r.y:r.x);float d=length(vec2(g.x-.035,(fract(g.y/.07)-.5)*.07)),b=close*(1.-smoothstep(.006,.011,d));c*=1.+.22*b;h_+=.0025*b;}}
}else if(K==2.){float band=fbm(r*vec2(.8,.45)),big=fbm(r*vec2(.4,.33)+5.),lump=fbm(r*vec2(4.2,1.)),ring=mix(.5,vn(vec2(r.x*6.5,r.y*.5)),mid),spray=mix(.5,vn(vec2(r.x*21.,r.y*3.1)),clamp(1.4-f*18.,0.,1.));c=mix(c,vec3(.4,.115,.018),smoothstep(.34,.78,band*.5+big*.5)*.55);c=mix(c,vec3(.72,.33,.06),smoothstep(.55,.8,fbm(r*vec2(.7,.9)+11.))*.35);c*=.7+.3*lump+.12*ring+.12*band+.14*spray;h_=.03*lump+.012*ring+.006*spray;
}else if(K==3.){vec2 g=r/w,i=floor(g);float n=h21(i),b=fbm(r*vec2(.8,1.9)),t=clamp(1.5-f/w*2.,0.,1.),l=max(line(g.x,.045,fw.x/w),line(g.y,.045,fw.y/w)),scr=vn(r*vec2(9.,38.));c*=mix(1.25,.62+1.2*n*n,t)*(.7+.7*b);c+=vec3(.10,.095,.085)*smoothstep(.52,.8,b*.55+n*.4*t+.18*scr*mid)*mid;c=mix(c,vec3(.12,.115,.105),l*.5*t);h_=-.0035*l*t+.002*n*t;rough_+=.2*n-.1;
}else if(K==4.){float a=fbm(r*vec2(.7,.5)),s_=smoothstep(.45,.75,fbm(vec2(r.x*3.,r.y*.32))),p=close*smoothstep(.86,.95,vn(r*113.)*(.55+.6*vn(r*9.+7.)));c*=(.86+.22*a)*(1.-.16*s_)*(1.-.3*p)*(.96+.08*mix(.5,vn(r*37.),close));if(w>0.)c*=1.-.3*line(r.y/w,.008/w,fw.y/w);h_=-.003*p;
}else if(K==6.){float q=step(.5,fract(r.y/w+.5*step(.0,sin(r.x*52.)))),t=clamp(1.5-fw.y/w*2.5,0.,1.);c*=mix(1.,.55+.6*q,t*.7)*(.8+.5*fbm(r*5.));c=mix(c,vec3(.24,.2,.15),.28*fbm(r*2.3));h_=.008*q*t;
}else if(K==8.){vec2 g=r*44.;float n=vn(g),e=h21(floor(g)),b=fbm(r*.45),t=close;c*=mix(vec3(1.),mix(vec3(.55,.5,.48),vec3(1.5,1.35,1.2),e*.5+n*.5),t)*(.72+.5*b);h_=.006*n*t;
}else if(K==9.){vec2 g=r/.028;g=vec2(g.x+g.y,g.x-g.y);vec2 q=abs(fract(g)-.5);float t=clamp(1.5-f/.028,0.,1.),o=1.-smoothstep(.3,.36,max(q.x,q.y));c*=mix(.6,1.-.93*o,t);h_=-.004*o*t;
}else if(K==10.){float a=fbm(r*.33+7.),b=fbm(r*vec2(1.5,1.1)),q=fbm(r*4.3+3.),n=mix(.5,vn(r*27.),mid),g=mix(.5,vn(r*97.),close),crust=smoothstep(.34,.68,b*.42+q*.4+.18*fbm(r*vec2(2.1,9.))),st=close*smoothstep(.84,.9,vn(r*61.)*.7+vn(r*13.)*.3);c*=mix(vec3(1.22,1.19,1.14),vec3(.5,.5,.51)*(.65+.7*n),crust)*(.8+.4*g)*(.8+.4*a);c=mix(c,vec3(.25,.15,.09),.4*smoothstep(.62,.78,a)*(1.-crust*.6));c=mix(c,vec3(.36,.34,.31),st*.6);h_=.035*crust*q+.007*n+.004*st;
}else if(K==11.){float lane=floor(r.y/w),wob=.03*(vn(vec2(r.x*.9,lane*7.))-.5),y_=r.y/w+wob,x_=r.x/4.9+h21(vec2(lane,3.))+.05*(vn(vec2(r.y*2.1,lane+9.))-.5),j=line(y_,.024,fw.y/w),k_=line(x_,.006,fw.x/4.9),a=fbm(r*vec2(.22,.5)),g=mix(.5,vn(r*115.),close),fine=close*(1.-smoothstep(.0,.018+f*2.,abs(fbm(r*vec2(1.1,1.7)+lane*5.)-.5)))*step(.45,h21(vec2(lane,floor(r.x/3.))));c*=(.84+.3*g)*(.86+.28*a)*(.95+.1*h21(vec2(lane,1.)));c*=(1.-.58*max(j,k_))*(1.-.35*fine);rough_-=.12*smoothstep(.45,.7,a);h_=.0025*g*close-.004*max(j,k_);}
diffuseColor.rgb=c;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rough_,.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metal_;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec2 g_=vec2(dFdx(h_),dFdy(h_));if(dot(g_,g_)>0.)normal=bump(normal,g_*clamp(1.35-length(fwidth(vRun))*7.,0.,1.));}');
  }; m.customProgramCacheKey = () => 'fleet'; return m;
}
export const mesh = (g, name = '') => { const m = new THREE.Mesh(g, fleet()); m.castShadow = m.receiveShadow = true; m.name = name; return m; };

// Soft dark spots where something stands on the ground, following it. list: [x, z, half width, half depth, turn, how dark]; `contact`: the maker of the ones on level floors, whose material this takes
export function shade(list, y, contact) {
  const m = contact(list, 0), P = [], U = [], D = []; for (const [x, z, a, b, t, k] of list) { const c = cos(t), s = sin(t), n = max(1, Math.ceil(max(a, b) / 2)), at = (i, j) => { const u = i / n * 2 - 1, v = j / n * 2 - 1, X = x + u * a * c + v * b * s, Z = z - u * a * s + v * b * c; P.push(X, y(X, Z) + .03, Z); U.push(u, v); D.push(k); }; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const [e, f] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) at(i + e, j + f); }
  const g = new THREE.BufferGeometry(); for (const [k, q, n] of [['position', P, 3], ['uv', U, 2], ['dark', D, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(q, n)); m.geometry.dispose(); m.geometry = g; m.name = 'soft shade'; return m;
}
// Flat ground of any outline laid exactly on the terrain: cut into triangles, each draped. Gives a mesh with the material given; for the fleet's own material, `m` says what it is.
export function laid(terrain, drape, outlines, mat, m = null, col = 0xffffff) {
  const out = { pos: [], nor: [], cor: [] }; for (const l of outlines) { const v = l.map(([x, z]) => new THREE.Vector2(x, z)); for (const f of THREE.ShapeUtils.triangulateShape(v, [])) { const t = f.map(i => l[i]); drape(terrain.part ? terrain.part(...t[0]) : terrain, t, () => [], out); } }
  const g = new THREE.BufferGeometry(), n = out.pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out.nor, 3));
  if (m) { const c = rgb(col), C = new Float32Array(n * 3), M = new Uint8Array(n * 4), R = new Float32Array(n * 2); for (let i = 0; i < n; i++) { C.set(c, i * 3); M.set([m[0], m[1] * 255, m[2] * 255, m[3] * 50], i * 4); R[i * 2] = out.pos[i * 3]; R[i * 2 + 1] = out.pos[i * 3 + 2]; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('make', new THREE.BufferAttribute(M, 4)); g.setAttribute('run', new THREE.BufferAttribute(R, 2)); }
  const o = new THREE.Mesh(g, mat); o.receiveShadow = true; return o;
}

// The close-up of something, piece by piece. work: generators over one Shape which stop after every few milliseconds; at: where it stands, as in geo()
export async function pieces(G, rest, at, ...work) { const S = new Shape(), done = () => { if (S.n) G.add(mesh(S.take(...at))); }; for (const f of work) { for (const _ of f(S)) { if (S.tris > 7000) { await rest(); done(); } await rest(); } } done(); return G; }
export const whole = (at, ...work) => { const S = new Shape(); for (const f of work) for (const _ of f(S)); return S.geo(...at); };
// A window with round corners between four corners, counted round it: rubber or metal round it, glass a little deeper. `out`: which way is outside
export function pane(S, c, out, o = {}) {
  const { edge = .035, round = .22, up = .014, frame = 0x1b1c1a, glass = 0x1a2226, n = 3 } = o, W = hypot(...sub(c[1], c[0])), H = hypot(...sub(c[3], c[0])), at = (u, v, h) => [0, 1, 2].map(k => (c[0][k] * (1 - u) + c[1][k] * u) * (1 - v) + (c[3][k] * (1 - u) + c[2][k] * u) * v + out[k] * h), ring = (g, h) => { const l = [], r = round * min(W, H), a = r / W, b = r / H, e = g / W, f = g / H; for (const [x, y, t] of [[1 - a, 1 - b, 0], [a, 1 - b, 1], [a, b, 2], [1 - a, b, 3]]) for (let i = 0; i <= n; i++) { const q = (t + i / n) * Math.PI / 2; l.push(at(x + cos(q) * (a + e), y + sin(q) * (b + f), h)); } return l; };
  const A = ring(edge, 0), B = ring(edge * .8, up), C = ring(0, up), D = ring(-.004, up * .3), M = make(CLEAN, .65, .05); S.skin([A, B, C, D], { close: true, col: frame, make: M }); S.plate(D, glass, make(CLEAN, .06, .55)); return S;
}
// Fins round the line from a to b: from s to e along it, from r0 out to r1, thin at the edges. `cut`: how much shorter they are outside
export function vanes(S, a, b, s, e, r0, r1, n, turn, cut, t, col, m) { const A = new THREE.Vector3(...a), u = new THREE.Vector3(...b).sub(A).normalize(), v = new THREE.Vector3(Math.abs(u.y) > .9 ? 1 : 0, Math.abs(u.y) > .9 ? 0 : 1, 0); v.addScaledVector(u, -u.dot(v)).normalize(); const w = u.clone().cross(v); for (let i = 0; i < n; i++) { const q = turn + i / n * TAU, d = v.clone().multiplyScalar(cos(q)).addScaledVector(w, sin(q)), z = w.clone().multiplyScalar(cos(q)).addScaledVector(v, -sin(q)), at = (l, r, k) => A.clone().addScaledVector(u, l).addScaledVector(d, r).addScaledVector(z, k * t / 2).toArray(), end = e - (e - s) * cut, mid = (l, f) => l + ((s + e) / 2 - l) * f, o = [[s, r0], [s, r1], [end, r1], [e, r0]]; for (const k of [1, -1]) { const G = [o.map(([l, r]) => at(l, r, 0)), o.map(([l, r]) => at(mid(l, .16), r - (r - r0) * (r === r1 ? .05 : 0), k))]; S.skin(k > 0 ? G : G.map(l => [...l].reverse()), { close: true, col, make: m }); S.plate(k > 0 ? G[1] : [...G[1]].reverse(), col, m); } } return S; }
