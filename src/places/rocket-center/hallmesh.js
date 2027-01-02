import { WORN } from './concrete.js';
import { letgo } from '../../render/letgo.js';
import * as THREE from 'three';
import { light } from '../campus/fitlight.js';
import { A, U, N, FLOOR, LEN } from './davidson.js';
import { LIGHT, CANS, lightUniforms } from './halllight.js';

// Shapes and light for the insides of the Rocket Center: the Davidson Center (room 0) and the front of the main building (room 1). Everything in there is drawn with one program: what a surface is made of comes with its corners.
// Places are in the hall's own measure: x along it from the west, y over its floor, z across it from the north, all in metres.
export const AXIS = [8.5, 15.7];      // the middle of the lying rocket: height (measured, within .1), place across
// what it is made of: kind, gloss, metal or glow, ribs (times four, once round or along the whole length). A print is plain from behind; on CLOTH it shows through. A glowing one that follows the daylight: litroom.js
export const MATT = [0, 25, 0, 0], PAINT = [0, 130, 0, 0], METAL = [1, 150, 255, 0], DULL = [1, 60, 150, 0], RIB = n => [2, 90, 0, n], PRINT = [3, 60, 0, 0], CLOTH = [3, 60, 0, 1], FOIL = [4, 160, 255, 0], GROUND = [5, 220, 0, 0], GLOW = [6, 0, 255, 0], TUBES = n => [7, 110, 170, n], CLEAR = [8, 255, 0, 0], VEIL = [9, 0, 0, 0], CARPET = [10, 0, 0, 0], ROCKS = [11, 70, 0, 0], PANORAMA = [12, 20, 0, 0], CONCRETE = [13, 20, 0, 0], PANELS = [13, 20, 0, 1], STONE = [14, 215, 0, 0], SCREEN = [15, 0, 0, 0], MIRRORS = [20, 0, 0, 0];
// the case of the capsule: its middle, corner radius, the heights of its mirroring floor and ceiling, and of the capsule's lowest point
export const CASE = { x: 8.1, z: 21, R: 2.85, floor: .44, top: 4.36, base: .86 };
const TAU = Math.PI * 2, V = a => new THREE.Vector3(...a);

export class Shape {
  constructor(f = [A, U, N, FLOOR]) { this.f = f; this.P = []; this.N = []; this.C = []; this.K = []; this.U = []; this.I = []; this.m = new THREE.Matrix4(); this.n = 0; }
  // draws what f draws, moved by m
  at(m, f) { const old = this.m; this.m = old.clone().multiply(m); f(); this.m = old; }
  move(x, y, z, turn, f) { this.at(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z), f); }
  dot(x, y, z, a, b, c, col, k, u = 0, v = 0) {
    const e = this.m.elements, p = e[0] * x + e[4] * y + e[8] * z + e[12], q = e[1] * x + e[5] * y + e[9] * z + e[13], r = e[2] * x + e[6] * y + e[10] * z + e[14]; let i = e[0] * a + e[4] * b + e[8] * c, j = e[1] * a + e[5] * b + e[9] * c, l = e[2] * a + e[6] * b + e[10] * c; const L = Math.hypot(i, j, l) || 1, [A, U, N, FLOOR] = this.f;
    this.P.push(A[0] + U[0] * p + N[0] * r, FLOOR + q, A[1] + U[1] * p + N[1] * r); this.N.push(i / L * 127, j / L * 127, l / L * 127, 0); this.C.push(col >> 16 & 255, col >> 8 & 255, col & 255, 255); this.K.push(...k); this.U.push(Math.min(1, Math.max(0, u)) * 65535, Math.min(1, Math.max(0, v)) * 65535); return this.n++;
  }
  // four corners: seen from the front, upper left, upper right, lower right, lower left
  quad(a, b, c, d, col, k = MATT, r = [0, 0, 1, 1]) { const u = V(b).sub(V(a)), n = V(d).sub(V(a)).cross(u).normalize(), i = this.dot(...a, n.x, n.y, n.z, col, k, r[0], r[1]); this.dot(...b, n.x, n.y, n.z, col, k, r[2], r[1]); this.dot(...c, n.x, n.y, n.z, col, k, r[2], r[3]); this.dot(...d, n.x, n.y, n.z, col, k, r[0], r[3]); this.I.push(i, i + 2, i + 1, i, i + 3, i + 2); }
  // a sheet of points in rows
  sheet(G, col, k = MATT, uv) { const h = G.length, w = G[0].length, b = this.n; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = G[j][i], u = V(G[j][Math.min(w - 1, i + 1)]).sub(V(G[j][Math.max(0, i - 1)])), v = V(G[Math.min(h - 1, j + 1)][i]).sub(V(G[Math.max(0, j - 1)][i])); u.cross(v); const c = typeof col === 'function' ? col(i, j) : col; this.dot(...p, u.x, u.y, u.z, c, k, ...(uv ? uv(i / (w - 1), j / (h - 1)) : [i / (w - 1), j / (h - 1)])); } for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = b + j * w + i; this.I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } }
  // turned round the y axis: rings [height, radius, colour, kind]; colour and kind belong to the piece that ends there. A colour may be a rule (part of the round 0..1).
  lathe(R, { seg = 32, a0 = 0, a1 = TAU, k = MATT, smooth = false, x = 0, z = 0 } = {}) {
    const cs = Array.from({ length: seg + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / seg; return [Math.cos(a), Math.sin(a)]; }), nor = R.map(() => null), slope = i => { const dy = R[i][0] - R[i - 1][0], dr = R[i][1] - R[i - 1][1], l = Math.hypot(dy, dr) || 1; return [dy / l, -dr / l]; };
    for (let i = 1; i < R.length; i++) { const [y0, r0] = R[i - 1], [y1, r1, col = 0xffffff, kk = k] = R[i]; if (Math.abs(y1 - y0) + Math.abs(r1 - r0) < 1e-5) continue; let n0 = slope(i), n1 = n0; if (smooth) { const mix = (a, b) => a[0] * b[0] + a[1] * b[1] > .6 ? [a[0] + b[0], a[1] + b[1]] : null; if (i > 1) n0 = mix(slope(i - 1), n0) || n0; if (i < R.length - 1) n1 = mix(n1, slope(i + 1)) || n1; }
      if (typeof col === 'function') { for (let s = 0; s < seg; s++) { const c = col((s + .5) / seg), [p, q] = cs[s], [u, v] = cs[s + 1], b = this.n; this.dot(x + p * r0, y0, z + q * r0, p * n0[0], n0[1], q * n0[0], c, kk, s / seg, 0); this.dot(x + u * r0, y0, z + v * r0, u * n0[0], n0[1], v * n0[0], c, kk, (s + 1) / seg, 0); this.dot(x + p * r1, y1, z + q * r1, p * n1[0], n1[1], q * n1[0], c, kk, s / seg, 1); this.dot(x + u * r1, y1, z + v * r1, u * n1[0], n1[1], v * n1[0], c, kk, (s + 1) / seg, 1); this.I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } continue; }
      const b = this.n; for (const [y, r, n, v] of [[y0, r0, n0, 0], [y1, r1, n1, 1]]) cs.forEach(([p, q], s) => this.dot(x + p * r, y, z + q * r, p * n[0], n[1], q * n[0], col, kk, s / seg, v)); for (let s = 0; s < seg; s++) { const a = b + s, c = a + seg + 1; this.I.push(a, c, a + 1, a + 1, c, c + 1); } }
  }
  box(w, h, d, x, y, z, col, k = MATT, turn = 0) { this.move(x, y, z, turn, () => { const a = w / 2, b = d / 2, q = (...p) => this.quad(...p, col, k); q([-a, h, b], [a, h, b], [a, 0, b], [-a, 0, b]); q([a, h, -b], [-a, h, -b], [-a, 0, -b], [a, 0, -b]); q([a, h, b], [a, h, -b], [a, 0, -b], [a, 0, b]); q([-a, h, -b], [-a, h, b], [-a, 0, b], [-a, 0, -b]); q([-a, h, -b], [a, h, -b], [a, h, b], [-a, h, b]); q([-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b]); }); }
  along(a, b, f) { const p = V(a), d = V(b).sub(p), l = d.length(); this.at(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l)), new THREE.Vector3(1, 1, 1)), () => f(l)); }
  tube(a, b, r, col, k = PAINT, seg = 8, r1 = r) { this.along(a, b, l => this.lathe([[0, r], [l, r1, col, k]], { seg })); }
  pipe(L, r, col, k = METAL, seg = 6) { for (let i = 1; i < L.length; i++) this.tube(L[i - 1], L[i], r, col, k, seg); }
  bar(a, b, w, h, col, k = PAINT) { this.along(a, b, l => this.box(w, l, h, 0, 0, 0, col, k)); }
  ball(r, x, y, z, col, k = METAL, seg = 14) { const R = [], n = Math.max(5, seg >> 1); for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; R.push([y + Math.sin(a) * r, Math.max(1e-4, Math.cos(a) * r), col]); } this.lathe(R, { seg, k, smooth: true, x, z }); }
  // a hoop round the y axis; the pipe may grow thinner on its way
  hoop(R, r, y, col, k = METAL, { seg = 32, n = 8, a0 = 0, a1 = TAU, r1 = r } = {}) { const G = []; for (let i = 0; i <= seg; i++) { const f = i / seg, a = a0 + (a1 - a0) * f, q = r + (r1 - r) * f; G.push(Array.from({ length: n + 1 }, (_, j) => { const b = j / n * TAU, e = R + Math.cos(b) * q; return [Math.cos(a) * e, y + Math.sin(b) * q, Math.sin(a) * e]; })); } this.sheet(G, col, k); }
  // print on a round body, up along its axis; `mid` is the middle of it, seen from outside
  wrap(r, y0, y1, mid, w, slot, col, k = PRINT) { const n = 8, d = w / r, G = [y1, y0].map(y => Array.from({ length: n + 1 }, (_, i) => { const a = mid + d / 2 - d * i / n; return [Math.cos(a) * r, y, Math.sin(a) * r]; })), b = this.n; G.forEach((l, j) => l.forEach((p, i) => { this.dot(...p, p[0], 0, p[2], col, k, slot[0] + (slot[2] - slot[0]) * i / n, j ? slot[3] : slot[1]); })); for (let i = 0; i < n; i++) this.I.push(b + i, b + n + 1 + i, b + i + 1, b + i + 1, b + n + 1 + i, b + n + 2 + i); }
  // an upright board that looks towards (fx, fz)
  board(x, y, z, w, h, fx, fz, slot, col = 0x202326, k = PRINT) { const l = Math.hypot(fx, fz), a = fz / l * w / 2, b = -fx / l * w / 2; this.quad([x - a, y + h, z - b], [x + a, y + h, z + b], [x + a, y, z + b], [x - a, y, z - b], col, k, slot); }
  mesh(mat) { const g = new THREE.BufferGeometry(), I = this.n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I); g.setIndex(new THREE.BufferAttribute(I, 1)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('side', new THREE.BufferAttribute(new Int8Array(this.N), 4, true)); g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(this.C), 4, true)); g.setAttribute('make', new THREE.BufferAttribute(new Uint8Array(this.K), 4)); g.setAttribute('spot', new THREE.BufferAttribute(new Uint16Array(this.U), 2, true)); g.computeBoundingSphere(); g.computeBoundingBox(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = false; return m; }
}

// all writing and pictures of the hall on one sheet
export class Sheet {
  constructor(size, tall = 1) { const c = this.c = document.createElement('canvas'); c.width = this.S = size; c.height = this.H = size * tall; this.q = c.getContext('2d'); this.k = size / 2048; this.free = [[0, 0, size, this.H]]; }
  put(w, h, draw) { const k = this.k, W = Math.round(w * k), H = Math.round(h * k); const w4 = W + 4, h4 = H + 4, F = this.free, b = F.filter(r => r[2] >= w4 && r[3] >= h4).sort((a, b) => Math.min(a[2] - w4, a[3] - h4) - Math.min(b[2] - w4, b[3] - h4))[0]; if (!b) throw new Error('hall sheet is full'); const [X, Y] = b, G = [];
    // what is free is kept as the largest rectangles there are; they may overlap, which leaves far less waste than cutting the sheet up
    for (const r of F) { const [p, t, A, B] = r; if (X >= p + A || X + w4 <= p || Y >= t + B || Y + h4 <= t) { G.push(r); continue; } if (X > p) G.push([p, t, X - p, B]); if (X + w4 < p + A) G.push([X + w4, t, p + A - X - w4, B]); if (Y > t) G.push([p, t, A, Y - t]); if (Y + h4 < t + B) G.push([p, Y + h4, A, t + B - Y - h4]); }
    this.free = G.filter((r, i) => r[2] > 8 && r[3] > 8 && !G.some((o, j) => j !== i && o[0] <= r[0] && o[1] <= r[1] && o[0] + o[2] >= r[0] + r[2] && o[1] + o[3] >= r[1] + r[3] && (j < i || o[2] > r[2] || o[3] > r[3]))); const { q, S, H: V } = this, x = X + 2, y = Y + 2; q.save(); q.beginPath(); q.rect(x, y, W, H); q.clip(); q.translate(x, y); q.scale(k, k); draw(q, w, h); q.restore(); return [(x + .5) / S, (y + .5) / V, (x + W - .5) / S, (y + H - .5) / V]; }
  // the same picture with fewer dots, f times as many each way
  less(f, w, h, draw) { return this.put(Math.round(w * f), Math.round(h * f), q => { q.scale(f, f); draw(q, w, h); }); }
  text(t, h, color, font = '700', w) { const { q } = this; q.font = `${font} ${h * .8}px Arial`; const L = t.split('\n'), W = w || Math.ceil(Math.max(...L.map(l => q.measureText(l).width)) + h * .3); return Object.assign(this.put(W, h * L.length, (q, a) => { q.font = `${font} ${h * .8}px Arial`; q.fillStyle = color; q.textAlign = 'center'; q.textBaseline = 'middle'; L.forEach((l, i) => q.fillText(l, a / 2, h * (i + .54))); }), { ratio: W / (h * L.length) }); }
  stack(t, color, s = 56) { return this.put(s, s * t.length, (q, a) => { q.font = `700 ${s * .98}px Arial`; q.fillStyle = color; q.textAlign = 'center'; q.textBaseline = 'middle'; [...t].forEach((c, i) => q.fillText(c, a / 2, s * (i + .55))); }); }
  // the canvas is emptied once the chip has it
  texture() { const t = letgo(new THREE.CanvasTexture(this.c)); t.flipY = false; t.premultiplyAlpha = true; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t; }
}

const vert = `attribute vec4 side,tint,make;attribute vec2 spot;uniform vec3 uFrom;uniform vec2 uAlong;varying vec3 vP,vN;varying vec4 vT;varying vec2 vU;flat varying vec4 vK;
vec3 own(vec3 q){return vec3(dot(q.xz,uAlong),q.y,dot(q.xz,vec2(-uAlong.y,uAlong.x)));}
// most shapes are written down where they stand; models (saturntail.js) are put there by their matrix, and their sides turn with it
void main(){vec4 w=modelMatrix*vec4(position,1.);vP=own(w.xyz-uFrom);vN=dot(modelMatrix[3].xyz,modelMatrix[3].xyz)<.5?side.xyz:own(mat3(modelMatrix)*side.xyz);vT=tint;vU=spot;vK=make;gl_Position=projectionMatrix*viewMatrix*w;}`;
const body_ = `uniform vec3 uDay,uLamp,uSun,uSunC;uniform sampler2D uSheet,uNear,uFeet,uStand;uniform float uTail;uniform vec2 uMaps;uniform vec3 eye;varying vec3 vP,vN;varying vec4 vT;varying vec2 vU;
#define vC vT.rgb
flat varying vec4 vK;
const vec2 AX=vec2(${AXIS[0]},${AXIS[1]});const float LEN=${LEN.toFixed(1)},TN=2.,TS=29.4,TOP=19.;
const float TAU_=6.2831853;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
#if H5
${WORN}#endif
#if HALL||H8
float body(float s){return s<14.4?0.:s<20.?.4:s<24.5?1.2:s<29.?1.95:s<37.4?2.7:s<40.?0.:s<41.?3.3:s<43.5?0.:s<56.5?3.3:s<59.?1.4:s<66.?0.:s<88.5?5.03:s<90.?3.:s<95.5?0.:s<133.?5.03:s<138.?4.4:0.;}
#endif
#if HALL||H8
vec2 hull(float s,float w){float k=smoothstep(s-w,s+w,39.),m=smoothstep(s-w,s+w,61.);return vec2(mix(mix(5.03,3.3,m),mix(.4,2.7,clamp((s-14.4)/23.,0.,1.)),k),clamp(smoothstep(14.4-w,14.4+w,s)-smoothstep(37.4-w,37.4+w,s)+smoothstep(43.5-w,43.5+w,s)-smoothstep(56.5-w,56.5+w,s)+smoothstep(66.-w,66.+w,s)-.75*(smoothstep(88.5-w,88.5+w,s)-smoothstep(95.5-w,95.5+w,s))-smoothstep(133.-w,133.+w,s),0.,1.));}
#endif
${LIGHT}
float gBare=0.;      // 1 where the soft shadows of the rocket come from a picture
#if HALL
float pass(vec3 p,vec3 q){if(gBare>.99)return 1.;vec2 a=p.yz-AX,d=(q-p).yz;float k=clamp(-dot(a,d)/max(dot(d,d),.001),0.,1.);vec2 h=hull(mix(p.x,q.x,k),1.6);return mix(mix(1.,mix(.12,1.,smoothstep(h.x*.45,h.x*1.12,length(a+d*k))),h.y),1.,gBare);}
#endif
#if HALL
float north(vec3 p,vec3 n,float a,float b){vec3 q=vec3(mix(clamp(p.x,a,b),(a+b)*.5,.3),mix(clamp(p.y,2.9,15.1),9.,.5),TN),d=q-p;float r=dot(d,d);vec3 l=d/sqrt(r);float A=(b-a)*12.2;return A/(3.1416*r+A)*max(0.,dot(n,l)*.72+.28)*max(0.,.1-l.z)*pass(p,q);}
#endif
#if HALL
float east(vec3 p,vec3 n){vec3 q=vec3(LEN,mix(clamp(p.y,.2,15.),8.,.5),mix(clamp(p.z,7.3,25.1),16.2,.4)),d=q-p;float r=dot(d,d);vec3 l=d/sqrt(r);return 268./(3.1416*r+268.)*max(0.,dot(n,l)*.72+.28)*max(0.,l.x+.05);}
#endif
#if HALL
float lamps(vec3 p,vec3 n){float e=0.;for(int i=0;i<2;i++){vec3 q=vec3(p.x,17.,i==0?5.:26.5),d=q-p;float r=length(d);e+=max(0.,dot(n,d/max(r,.1))*.8+.2)*pass(p,q)*(7./(r+4.));}return e;}
#endif
float edge(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x);}
// what a shiny surface sees in a direction; w: how blurred
#if HALL||H8
vec3 seen(vec3 o,vec3 d,float w){
  vec3 k=1./(abs(d)+1e-4)*sign(d+1e-6),a=(vec3(.05,0.,TN)-o)*k,b=(vec3(LEN,TOP,TS)-o)*k,m=max(a,b);float t=min(m.x,min(m.y,m.z));vec3 q=o+d*t;w=w*t+.05;vec3 c=vec3(.03)*uLamp;
  if(d.z<0.){vec3 e=o+d*m.z;float v=min(3.,w*m.z/max(t,.1));c+=uDay*2.6*max(max(edge(e.x,112.1,140.1,v),edge(e.x,79.1,107.1,v)),edge(e.x,46.1,74.1,v))*edge(e.y,0.,15.1,v);}if(d.x>0.){vec3 e=o+d*m.x;float v=min(3.,w*m.x/max(t,.1));c+=uDay*2.4*edge(e.z,7.3,25.1,v)*edge(e.y,0.,15.1,v);}
  if(t<m.y);else if(d.y>0.){vec2 e=vec2(abs(fract(q.x/8.)-.5)*8.,min(abs(q.z-5.),abs(q.z-26.5)));c+=uLamp*(.05+5.*exp(-dot(e,e)/(.05+w*w*1.5))*min(1.,.12/(.04+w*w)));}
  else c+=(uDay*.16*(1.+smoothstep(45.,95.,q.x))+uLamp*.12);
  vec2 f=o.yz-AX,g=d.yz;float A=dot(g,g),B=dot(f,g);if(A>1e-4){float x=o.x-d.x*B/A,R=body(x),D=B*B-A*(dot(f,f)-R*R);if(R>.1&&D>0.){float h=(-B-sqrt(D))/A;if(h>.02&&h<t){vec2 n=(f+g*h)/R;float s=smoothstep(0.,R*R*.25*A*(w+.2),D);c=mix(c,uDay*(.10+.5*max(0.,-n.y))*smoothstep(32.,62.,x)+uLamp*(.10+.3*max(0.,n.x)),s);}}}
  return c;}
#endif
// what the polished floor shows: the tall windows with their frames, drawn out downwards; then the engines and the posts of their stand, softer the higher they are
#if H5
float frames(float x,float n,float v){float f=abs(fract(x/n)-.5)*n;return 1.-min(1.,.14/(.14+v))*smoothstep(n*.5-.14-v,n*.5-.02,f);}
#endif
#if H5
vec3 polish(vec3 o,vec3 d,vec3 c){
  vec3 k=1./(abs(d)+1e-4)*sign(d+1e-6);vec3 far=vec3(.035)*uLamp+uDay*vec3(.09,.12,.155)*(.55+.45*smoothstep(45.,95.,o.x));if(uBaked>0.)far=mix(far,min(all_(o,d,3.2),uDay*.5+uLamp*.5),uBaked);c=far;
  if(d.z<0.){float t=(TN-o.z)*k.z;vec3 e=o+d*t;float v=.30+.075*t,y=.9+.26*t;c+=uDay*(1.+.3*uBaked)*vec3(1.55,2.0,2.65)*max(max(edge(e.x,112.1,140.1,v),edge(e.x,79.1,107.1,v)),edge(e.x,46.1,74.1,v))*edge(e.y,2.9,15.1,y)*frames(mod(e.x-13.1,33.),3.11,v)*frames(e.y,1.52,y);}
  if(d.x>0.){float t=(LEN-o.x)*k.x;vec3 e=o+d*t;float v=.30+.075*t,y=.9+.26*t;c+=uDay*(1.+.3*uBaked)*vec3(1.45,1.9,2.5)*edge(e.z,7.3,25.1,v)*edge(e.y,.4,15.1,y)*frames(e.z-7.3,2.96,v)*frames(e.y,1.52,y);}
  if(uBaked<1.){float t=(16.2-o.y)*k.y;vec3 q=o+d*t;float w=.05+.05*t;vec2 a=d.xz/(length(d.xz)+1e-4);float x0=(floor(q.x/8.)+.5)*8.,g=0.;for(int i=0;i<6;i++){vec2 e=q.xz-vec2(x0+8.*float(i/2-1),i%2==0?5.:26.5);float u=dot(e,a),v=e.x*a.y-e.y*a.x;g+=exp(-v*v/(.05+w*w)-u*u/(.2+min(w*w*14.,9.)));}c+=uLamp*vec3(28.,23.,16.)*g*min(1.,.2/(.06+w*w*1.4));}
  if(uBaked>0.){float t=(${CANS.h.toFixed(1)}-o.y)*k.y,h=max(0.,-dot(o.yz-AX,d.yz)/max(dot(d.yz,d.yz),1e-4));vec2 hl=hull(o.x+d.x*h,.5);float free=1.-hl.y*(1.-smoothstep(hl.x-.6,hl.x+.5,length(o.yz-AX+d.yz*h)));vec3 q=o+d*t;float w=.04+.02*t;vec2 a=d.xz/(length(d.xz)+1e-4);float x0=clamp(floor((q.x-${CANS.from.toFixed(1)})/${CANS.step.toFixed(1)}+.5),0.,${(CANS.n-1).toFixed(1)}),g=0.;for(int i=0;i<18;i++){int j=i%6;float z=j<3?(j==0?${CANS.t[0].toFixed(1)}:j==1?${CANS.t[1].toFixed(1)}:${CANS.t[2].toFixed(1)}):j==3?${CANS.t[3].toFixed(1)}:j==4?${CANS.t[4].toFixed(1)}:${CANS.t[5].toFixed(1)};vec2 e=q.xz-vec2(${CANS.from.toFixed(1)}+${CANS.step.toFixed(1)}*(x0+float(i/6-1)),z);float u=dot(e,a),v=e.x*a.y-e.y*a.x;g+=(.12+.88*step(.6,h1(vec2(x0+float(i/6-1),z))))*exp(-v*v/(.03+w*w)-u*u/(.15+min(w*w*40.,12.)));}c+=uBaked*free*uLamp*vec3(4.6,3.6,2.5)*g*min(1.,.14/(.05+w*w));}      // drawn out towards whoever looks
  vec2 f=o.yz-AX,g=d.yz;float A=max(dot(g,g),1e-4),h=max(0.,-dot(f,g)/A),b=.7+.16*h;vec2 m=f+g*h,hu=hull(o.x+d.x*h,.8+.2*h);vec3 skin=uDay*vec3(.34,.38,.41)*(.5+.5*smoothstep(32.,72.,o.x))+uLamp*.15;if(uBaked>0.&&hu.y>.01){vec2 u=g/sqrt(A),n=normalize(m-u*sqrt(max(.05,hu.x*hu.x-dot(m,m))));skin=mix(skin,.75*air(vec3(o.x+d.x*h,AX+n*(hu.x+.5)),vec3(0.,n)),uBaked);}c=mix(c,skin,hu.y*(1.-smoothstep(hu.x-b*1.6,hu.x+b,length(m)))*mix(.72,.93,uBaked));
  return c;}
#endif
#if H5&&FINE
// what stands on the floor, from a small map seen from above (its colour, and in alpha its height in 5 m): some steps along the mirrored look, each longer than the last and each read over its whole length, so that no edge falls between two of them
vec3 stand(vec3 o,vec3 d,vec3 c){
  vec2 g=d.xz;float l=length(g)+1e-4,s=d.y/l,a=0.,h=.10,in_=smoothstep(.0,.12,textureLod(uStand,(o.xz-vec2(0.,2.))/vec2(145.25,27.5),0.).a);if(in_>.99)return c*.12;g/=l;vec3 e=vec3(0.);float m=0.;
  for(int i=0;i<21;i++){float w=max(.13,h*.195),y=s*h,b=.05+.11*h;if(y>5.||a>.97)break;vec4 t=textureGrad(uStand,(o.xz+g*h-vec2(0.,2.))/vec2(145.25,27.5),g*w*1.9/vec2(145.25,27.5),vec2(-g.y,g.x)*(.08+.10*w)/vec2(145.25,27.5));float v=smoothstep(y-b,y+b,t.a*5.)*smoothstep(0.,.05,t.a)*(1.-a);e+=t.rgb*t.rgb*v;a+=v;m+=v*h;h+=w;}
  if(a>=.01&&uBaked>0.){m/=a;vec3 l=air(o+d*max(0.,m-.45),normalize(vec3(-g.x,.35,-g.y)));return mix(c,e/a*l*1.15,a*.9)*(1.-.88*in_);}
  return a<.01?c*(1.-.88*in_):mix(c,e/a*(uDay*vec3(.34,.40,.46)*(.55+.45*smoothstep(32.,72.,o.x))+uLamp*.42)*1.8,a*.88)*(1.-.88*in_);}
#endif
#if H5
vec3 tail(vec3 o,vec3 d,vec3 c){
  vec2 g=d.yz;float A=max(dot(g,g),1e-4);for(int i=0;i<5;i++){float a=float(i)*1.5708-.7854;      // the two upper ones first
    vec2 m=AX+(i==4?vec2(0.):4.623*vec2(cos(a),sin(a))),f=o.yz-m;
    // where the look passes closest to the engine's axis, and how much of it lies within the engine there: no edge is sharper than b
    float h=max(0.,-dot(f,g)/A),x=o.x+d.x*h,b=.04+.075*h,R=mix(.55,1.8,clamp((x-133.4)/5.,0.,1.)),q=length(f+g*h);vec2 n=(f+g*h)/max(q,.01);
    float e=(1.-smoothstep(-b,b,q-R))*smoothstep(133.2-b,133.4+b,x)*(1.-smoothstep(138.5-b*1.5,138.5+b*1.5,x));c=mix(c,vec3(.31,.31,.31)*(uDay*(.24+.28*max(0.,-n.y))+uLamp*.3)*(1.-.3*exp(-.3*h)*(.5+.5*sin(x*27.))),e*(.12+.8*exp(-.06*h)));}
  for(int i=0;i<8;i++){vec2 m=vec2(134.06-2.44*float(i/2),i%2==0?20.64:10.76)-o.xz;float l=length(d.xz)+1e-4;vec2 g=d.xz/l;float h=dot(m,g),b=abs(m.x*g.y-m.y*g.x),y=d.y/l*h,v=.02+.028*h;if(h>0.)c=mix(c,vec3(.03,.20,.44)*(uDay*.5+uLamp*.45),(1.-smoothstep(.24-v,.24+v,b))*min(1.,.24/v)*(1.-smoothstep(4.0,5.4,y)));}
  return c;}
#endif
// ---- the main building
#if H11||H12||H13||H5
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.15+vn(p*8.3)*.08;}
#endif
// flakes of stone: how far inside one, and which
#if H11
vec2 flake(vec2 p){vec2 i=floor(p),f=p-i;float a=9.,b=9.,id=0.;for(int k=0;k<9;k++){vec2 g=vec2(float(k%3)-1.,float(k/3)-1.),c=i+g,o=vec2(h1(c),h1(c+37.))-f+g;float d=max(abs(o.x)*.9+abs(o.y)*.5,abs(o.y));if(d<a){b=a;a=d;id=h1(c+11.);}else b=min(b,d);}return vec2(b-a,id);}
#endif
#if H11
vec3 stones(vec2 p,float px){vec3 c=mix(vec3(.10,.028,.014),vec3(.21,.062,.028),fb(p*1.6));float big=smoothstep(.42,.62,vn(p*.8+5.));for(int k=0;k<2;k++){float s=k==0?3.2:8.5;vec2 q=flake(p*s+fb(p*3.)*.5);float on=step(k==0?.8:.74,q.y)*(k==0?big:1.),e=smoothstep(.06,.16+px*s,q.x)*on;c=mix(c,mix(vec3(.42,.13,.04),vec3(.70,.29,.10),fb(p*9.+q.y*9.)),e*.9);}return c;}
#endif
// the picture of Mars: s metres from its left end, y over the floor
#if H12
vec3 mars(float s,float y,float px){
  float far=1.12+.16*vn(vec2(s*.35,1.))+.05*vn(vec2(s*1.7,4.)),k=s-5.,up=smoothstep(6.4,9.6,k),down=1.-smoothstep(9.4,18.6,k),hill=1.02+1.62*min(pow(up,1.5),pow(max(down,0.),.8))+.09*(vn(vec2(s*2.1,9.))-.5)+.035*(vn(vec2(s*8.,2.))-.5);
  vec3 sky=mix(vec3(.74,.43,.18),vec3(.88,.55,.25),smoothstep(1.,3.,y));vec3 c=sky;float e=.012+px;
  c=mix(c,mix(vec3(.40,.15,.065),vec3(.55,.25,.11),fb(vec2(s*1.3,y*5.))),1.-smoothstep(far-e,far+e,y));
  vec3 h=mix(vec3(.27,.085,.032),vec3(.47,.18,.075),fb(vec2(s*1.1,y*2.2)));float crag=smoothstep(.55,.0,hill-y)*smoothstep(7.4,8.6,k)*(1.-smoothstep(10.8,12.4,k));h*=1.-.6*crag*smoothstep(.4,.62,vn(vec2(s*2.4+y*3.,y*17.))*.6+vn(vec2(s*13.,y*31.))*.4);h*=.6+.42*vn(vec2(s*6.,y*7.))+.42*vn(vec2(s*19.,y*23.));h=mix(h,vec3(.12,.05,.03),.35*smoothstep(.62,.72,vn(vec2(s*5.,y*9.))));c=mix(c,h,1.-smoothstep(hill-e,hill+e,y));
  // the plain in front, strewn with stones that grow towards the lower edge; a few lie on the slope too
  float g=1.03+.02*vn(vec2(s*3.,2.)),low=1.-smoothstep(g-.02,g,y),z=1.-clamp(y,0.,1.);vec3 q=mix(vec3(.23,.07,.028),vec3(.47,.165,.06),fb(vec2(s*(1.2+2.*y),y*(4.+9.*y))));q*=.78+.44*vn(vec2(s*11.,y*30.));q=mix(q,vec3(.40,.16,.07),smoothstep(.75,1.03,y)*.6);c=mix(c,q,low);
  for(int k=0;k<4;k++){float w=k==0?.46:k==1?.25:k==2?.13:.07,a=k==0?.0:k==1?.12:k==2?.4:.72,b=k==0?.42:k==1?.72:k==2?1.7:1.9;if(y<a||y>b||y>hill-.12&&y>g)continue;vec2 r=vec2(s,y*1.5)/w+float(k)*17.,o=floor(r),f=r-o-.5;float n=h1(o+3.),R=n>(y>g?.86:.66)?.1+.26*h1(o+31.):0.;f+=.36*(vec2(h1(o+5.),h1(o+8.))-.5);if(R>.0){float d=length(f*vec2(.9,1.15))-R*(.72+.5*vn(r*3.7)),v=px/w+.03;c*=1.-.5*(1.-smoothstep(-.02,.1+v,length((f+vec2(-R*.5,R*.55))*vec2(1.,2.4))-R));c=mix(c,mix(vec3(.10,.05,.036),vec3(.37,.20,.12),clamp(.5+f.y/R*.6-f.x/R*.25,0.,1.))*(.8+.4*vn(r*9.)),1.-smoothstep(-v,v,d));}}
  return c;}
#endif
#if MUS
vec3 inFront(vec3 P,vec3 n,float up){
  bool red=P.x<-37.2&&P.z>48.2&&P.z<65.6;if(red){P=vec3(P.z-48.,P.y-.45,-18.55-P.x);n=vec3(n.z,n.y,-n.x);}      // the gallery of Mars, written down in the measure of its picture
  bool blue=!red&&P.x<-28.6&&P.x>-37.2&&P.z<38.3&&(P.z>23.8||P.z>23.3&&length(vec2(P.x+30.72,max(0.,P.y-1.85)))<1.97);
  vec3 L;if(blue){float y=P.y-.45*clamp((P.z-23.6)/11.1,0.,1.),g=0.;for(int i=0;i<3;i++){vec3 d=vec3(-29.1,clamp(P.y,.3,3.4),25.6+float(i)*3.)-P;g+=1./(1.+2.2*dot(d,d))*(.35+.65*max(0.,dot(n,normalize(d))));}L=uLamp*(vec3(.17,.36,.47)*(.5+.35*up+.1*n.x)+vec3(.12,.75,1.)*g*1.5+vec3(.1,.35,.5)*.6*smoothstep(36.,37.9,P.z));}
  else if(!red&&P.x<-37.2&&P.z>34.6&&P.z<48.){float e=min(min(P.z-34.9,47.8-P.z),min(P.x+51.3,P.x>-44.7?abs(P.z-40.2)+.2:9.)),y=P.y-.45,in_=(1.-smoothstep(.44,.5,e))*step(.72,y)*step(y,2.36);L=uLamp*vec3(1.,.92,.8)*(in_*1.15+(1.-in_)*(.1+.55*max(0.,n.y)*step(y,1.2)+.3*exp(-e*.7)*step(y,2.6))*(y>2.5?.35:1.));return L;}
  else if(!red&&P.z>24.3){L=uLamp*(.74+.5*max(0.,n.y)+.2*abs(n.x)+.1*n.z);}
  else if(red){
    // dark, but for the lamps that point at the picture and at what stands before it
    float in_=smoothstep(29.1,30.2,P.z)*smoothstep(-.3,1.2,P.x)*(1.-smoothstep(17.,17.7,P.x)),pool=.72+.28*cos((P.x-.4)*2.55)*smoothstep(1.2,3.,P.y);
    vec3 d=vec3((8.9-P.x)*.18,3.9-P.y,27.4-P.z);float a=max(0.,dot(n,normalize(d))*.8+.2),b=max(0.,dot(n,normalize(vec3(P.x<9.?1.5:-1.5,2.2,-1.2)))),t=P.y<3.3?1.:exp(-(P.y-3.3)*1.6);
    L=uLamp*vec3(1.,.87,.7)*(in_*(1.55*a+.55*b+.22)*pool*t+.17+.1*up);
    L+=uLamp*vec3(1.,.8,.58)*.3*exp(-abs(P.z-28.6)*.7)*(.25+.75*up)*smoothstep(-2.,1.,P.x)*(1.-smoothstep(17.,20.,P.x));
    L+=uLamp*vec3(1.,.9,.72)*(.75*max(0.,-n.z)*smoothstep(3.05,3.4,P.y)*smoothstep(28.,29.4,P.z)*(.55+.45*cos(P.x*2.99))+.3*exp(-abs(P.y-3.7)*1.2)*max(0.,.6-.5*n.y)*smoothstep(23.,30.,P.z)+.22*exp(-abs(P.x-1.9)*.5-(P.z-24.6)*.4));
    float s=length(P.xz-vec2(-.9,29.6));L+=uLamp*.5*step(-1.,P.x)*exp(-s*s*.5)*(1.-smoothstep(2.6,3.2,P.y));}
  else if(P.x>0.&&P.z<24.5){vec3 q=vec3(clamp(mix(P.x,13.4,.35),1.,26.),mix(P.y,3.2,.5),0.),d=q-P;float r=dot(d,d);vec3 l=d/sqrt(r);float w=110./(3.1416*r+110.)*max(0.,dot(n,l)*.7+.3);q=vec3(26.9,mix(P.y,3.2,.5),clamp(mix(P.z,12.,.35),1.,24.));d=q-P;r=dot(d,d);l=d/sqrt(r);w+=100./(3.1416*r+100.)*max(0.,dot(n,l)*.7+.3);L=uDay*(w*1.15+.1)+uLamp*(.34+.3*max(0.,n.y)+.1*abs(n.x));}
  else L=uLamp*(.42+.42*max(0.,n.y)+.12*abs(n.x))+uDay*.12*smoothstep(-12.,0.,P.x);
  if(!blue&&!red&&P.z<24.3&&P.x<-20.){vec3 d=vec3(-31.,1.5,24.2)-P;L+=uLamp*vec3(.02,.42,.62)*2.2*(.35+.65*max(0.,dot(n,normalize(d))))/(1.+.55*dot(d,d));}
  if(P.y<3.)L*=.84+.16*smoothstep(0.,1.2,P.y+max(0.,n.y)*2.);return L;}
#endif
#if MUS
vec3 seenFront(vec3 o,vec3 d,float w){
  bool red=o.x<-37.2&&o.z>48.2&&o.z<65.6;if(red){o=vec3(o.z-48.,o.y-.45,-18.55-o.x);d=vec3(d.z,d.y,-d.x);}
  if(red){float t=(34.3-o.z)/max(d.z,1e-3);vec3 q=o+d*t;float v=w*t+.1;return uLamp*(d.z>0.?vec3(.75,.38,.15)*edge(q.x,.4,17.4,v)*edge(q.y,.9,3.05,v)*.8:vec3(.02))+uLamp*.035;}
  if(o.x>0.&&o.z<24.5){vec3 c=uLamp*.1;if(d.z<0.){float t=-o.z/d.z;vec3 q=o+d*t;float v=w*t+.05;c+=uDay*1.5*edge(q.x,0.,26.9,v)*edge(q.y,.85,5.7,v);}if(d.x>0.){float t=(26.9-o.x)/d.x;vec3 q=o+d*t;float v=w*t+.05;c+=uDay*1.4*edge(q.z,0.,25.,v)*edge(q.y,.85,5.7,v);}if(d.y>0.){float t=(4.3-o.y)/d.y;vec2 e=abs(fract((o.xz+d.xz*t-vec2(1.3,1.25))/vec2(3.4,3.5))-.5)*vec2(3.4,3.5);float v=.15+w*t;c+=uLamp*1.6*(1.-smoothstep(.6-v,.6+v,e.x))*(1.-smoothstep(.3-v,.3+v,e.y));}return c;}
  if(o.x<-28.6&&o.x>-37.2&&o.z>23.8&&o.z<38.3){float t=(-29.1-o.x)/max(d.x,1e-3);float z=o.z+d.z*t,y=o.y+d.y*t,v=.05+w*t;vec3 c=uLamp*vec3(.03,.1,.15);if(d.x>0.)for(int i=0;i<3;i++)c+=uLamp*vec3(.1,.8,1.)*1.5*edge(z,25.52+float(i)*3.,25.68+float(i)*3.,v)*step(y,3.4);return c;}
  if(o.x<-37.2&&o.z<48.&&o.z>34.6)return uLamp*.04;
  if(o.x<-.8&&o.x>-37.2&&o.z>38.2&&o.z<76.){if(d.y>0.){float t=(10.9-o.y)/max(d.y,1e-3),v=.15+w*t;vec2 q=o.xz+d.xz*t;if(q.x<-.8&&q.x>-37.2&&q.y>38.2&&q.y<76.){vec2 e=abs(fract(q/6.)-.5)*6.;return uLamp*(.3+.1*sin(q.y*5.46)*clamp(1.-w*4.,0.,1.)+1.5*(1.-smoothstep(.5-v,.6+v,e.x))*(1.-smoothstep(.3-v,.4+v,e.y)));}}return uLamp*mix(.16,.42,smoothstep(-.12-w,.12+w,d.y));}
  bool way=o.z>24.3;float t=((way?4.2:4.16)-o.y)/max(d.y,1e-3),v=.12+w*t;vec2 h=o.xz+d.xz*t,e=way?vec2(abs(fract((h.x+49.4)/4.-.5)-.5)*4.,abs(h.y-36.6)):abs(fract((h-vec2(-28.,5.6))/vec2(3.2,3.6))-.5)*vec2(3.2,3.6);return uLamp*(.1+(d.y>0.?(1.-smoothstep(.3-v,.4+v,e.x))*(1.-smoothstep(.3-v,.4+v,e.y))*.9:0.));}
#endif
// ---- the lobby of the Davidson Center (src/places/rocket-center/lobbyplan.js): a round room above, windows along a bow below; the sun comes in only through the skylight
const vec2 RO=vec2(152.41,36.55),BO=vec2(193.19,-6.72),WD=vec2(.844,-.536);
// floor and ceiling of the capsule's case are mirrors: what a ray meets there is worked out from the capsule's plain form (a cone, its rim, the round top), and the lamps
#if H20
const vec2 CM=vec2(${CASE.x.toFixed(2)},${CASE.z.toFixed(2)});const float CF=${CASE.floor.toFixed(2)},CT=${CASE.top.toFixed(2)},CB=${CASE.base.toFixed(2)};
vec3 lampsOf(vec2 q,float w){float g=0.;for(int i=0;i<16;i++){float a=float(i)*2.4,r=.45+.56*sqrt(float(i));float d=length(q-CM-vec2(cos(a),sin(a))*min(r,2.4));g+=(1.-smoothstep(.045,.045+w,d))+.05*exp(-d*d*60.);}return vec3(1.7,1.55,1.3)*g;}
vec3 caseSeen(vec3 o,vec3 d,float w){
  float best=1e4;vec3 c=vec3(.004,.005,.007);vec2 f=o.xz-CM;
  for(int k=0;k<2;k++){float ya=CB+(k==0?.6:2.4),yb=CB+(k==0?2.42:3.05),ra=k==0?1.95:.84,m=k==0?-.5795:-.45;float q=ra+(o.y-ya)*m,A=dot(d.xz,d.xz)-m*m*d.y*d.y,B=dot(f,d.xz)-m*d.y*q,C=dot(f,f)-q*q,D=B*B-A*C;if(D>0.){float s=sqrt(D);for(int j=0;j<2;j++){float t=(j==0?-B-s:-B+s)/A,y=o.y+d.y*t;if(t>.001&&t<best&&y>ya&&y<yb){best=t;vec3 p=o+d*t;float a=atan(p.z-CM.y,p.x-CM.x);float w=vn(vec2(a*9.,y*2.))*.5+vn(vec2(a*30.,y*3.))*.3;c=k==0?mix(vec3(.10,.07,.05),vec3(.30,.22,.17),clamp((y-ya)/1.8,0.,1.))*(.6+w):vec3(.20,.20,.12)*(.4+step(.5,fract(a*.955)));}}}}
  for(int k=0;k<3;k++){float y=CB+(k==0?3.2:k==1?2.42:.3),r=k==0?.55:k==1?.93:1.75,t=(y-o.y)/d.y;vec2 p=f+d.xz*t;float l=length(p);if(t>.001&&t<best&&l<r&&(k<2?d.y<0.:d.y>0.)){best=t;c=k==0?vec3(.07,.075,.08)*(1.+2.*step(.46,l)+step(abs(l-.3),.02)):k==1?mix(vec3(.05,.05,.035),vec3(.50,.42,.24),step(.8,l)):vec3(.07,.05,.038)*(.7+.6*vn(p*5.));}}
  float t=((d.y>0.?CT:CF)-o.y)/d.y;if(best>9e3&&t>0.){vec2 p=o.xz+d.xz*t;float r=length(p-CM);c+=lampsOf(CM+mod(p-CM+2.6,5.2)-2.6,.006+w*(1.+t))*(d.y>0.?1.:.35)*(r<2.6?1.:.55);}      // beyond the panes the lamps go on, because the panes mirror as well
  return c;}
#endif
#if LOB_
vec3 sunny(vec3 P,vec3 n){vec2 c=P.xz-RO;float r=length(c);if(uSun.y>.03){float t=(5.05-P.y)/uSun.y,u=(6.15-P.y)/uSun.y,e=.05+.006*u;vec2 q=c+uSun.xz*u;float m=1.-smoothstep(2.95-e,2.95+e,length(q));if(t>0.){vec2 p=c+uSun.xz*t;m*=(1.-smoothstep(2.95-e,2.95+e,length(p)))*smoothstep(.17-e,.17+e,abs(dot(p,vec2(.674,.738))))*smoothstep(.17-e,.17+e,abs(dot(p,vec2(-.738,.674))));}float a=abs(fract(atan(q.y,q.x)*1.9099)-.5)*length(q)*.52;m*=.55+.45*smoothstep(.03,.03+e,a);if(P.y<-.6&&r>9.3)m=0.;return uSunC*m*max(0.,dot(n,uSun));}return vec3(0.);}
#endif
#if LOB_
vec3 inLobby(vec3 P,vec3 n,float up){
  vec2 c=P.xz-RO,b=BO-P.xz;float r=length(c),l=length(b),sky=exp(-r*r/36.);b/=l;vec3 L;
  if(P.y<-.6){float d=max(0.,l-47.6),f=1./(1.+d*d/34.);L=uDay*(f*(.17+.8*max(0.,dot(n.xz,b))+.42*max(0.,n.y)+.14*max(0.,-n.y))+sky*(.07+.34*max(0.,n.y)))+uLamp*(.26+.24*max(0.,n.y)+.08*up);}
  else if(P.y>5.02&&r<3.1)L=uDay*(1.+.3*n.y);
  else L=uDay*(.2+.5*max(0.,dot(n.xz,WD))+.16*max(0.,-n.y)+sky*.55*max(0.,n.y))*smoothstep(-20.,-6.,-r)+uLamp*(.3+.2*up);
  return L+sunny(P,n);}
#endif
#if LOB_||H8
vec3 seenLobby(vec3 o,vec3 d,float w){
  float A=dot(d.xz,d.xz)+1e-5;if(o.y<-.6){vec2 f=o.xz-BO;float B=dot(f,d.xz),D=B*B-A*(dot(f,f)-2294.);vec3 c=uLamp*.09;if(D>0.&&B<0.){float h=(-B-sqrt(D))/A,y=o.y+d.y*h,v=.04+w*h;c+=uDay*1.25*edge(y,-3.9,-1.65,v)+uLamp*vec3(.35,.02,.03)*edge(y,-1.6,-.9,v);}return c;}
  vec2 f=o.xz-RO;float B=dot(f,d.xz),D=B*B-A*(dot(f,f)-87.4),h=(-B+sqrt(max(D,0.)))/A,y=o.y+d.y*h,v=.04+w*h;vec2 q=f+d.xz*h;return uLamp*.1+uDay*1.25*edge(y,.45,4.3,v)*smoothstep(.3,.36,dot(normalize(q),WD));}
#endif
void main(){
  int kind=int(vK.x+.5);float wear=1.,gloss=vK.y/255.,metal=K6?0.:vK.z/255.,px=length(fwidth(vP));vec3 P=vP,I=normalize(P-eye),n=normalize(vN),gn=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(gn,I)>0.)gn=-gn;if(dot(n,gn)<0.)n=-n;vec3 col=pow(vC,vec3(2.2));float alpha=1.;
  if(false);
#if H15
  else if(K15){vec4 t=texture2D(uSheet,vU);gl_FragColor=vec4(pow(mix(vC,t.rgb/max(t.a,.01),t.a),vec3(2.2))*uLamp*1.1,1.);}
#endif
#if H6
  else if(K6){gl_FragColor=vec4(col*uLamp*vK.z/60.,1.);}
#endif
#if H20
  else if(K20){vec3 c=lampsOf(P.xz,.004+px*.8)*(P.y>2.?1.:0.);vec3 d=vec3(I.x,-I.y,I.z);c+=caseSeen(P,d,px*.8)*(P.y>2.?.62:.5);gl_FragColor=vec4(c*uLamp,1.);}
#endif
#if H9
  else if(K9){gl_FragColor=vec4(uDay*vec3(1.5,1.6,1.65),.5);}
#endif
  else{
  if(false);
#if H3
  else if(K3){vec4 t=texture2D(uSheet,vU);vec2 du=dFdx(vU),dv=dFdy(vU);if(vK.w<.5&&du.x*dv.y-du.y*dv.x>0.)t=vec4(0.);col=mix(col,pow(t.rgb/max(t.a,.01),vec3(2.2)),t.a);}
#endif
#if H2
  else if(K2){float x=vU.x*vK.w*4.,f=fwidth(x),k=clamp(1.4-f*2.5,0.,1.),a=x*6.2832;col*=1.+k*.32*cos(a);vec3 u=dFdx(vP)*dFdx(x)+dFdy(vP)*dFdy(x);n=normalize(n+normalize(u+1e-6)*sin(a)*.38*k);}
#endif
#if H7
  else if(K7){float x=vU.x*vK.w*4.,f=fwidth(x),k=clamp(1.2-f*2.,0.,1.);col*=1.-.42*k*pow(abs(cos(x*3.1416)),6.);col*=.82+.3*vn(vec2(vU.x*90.,vU.y*5.))+.12*vn(vP.xy*3.);}
#endif
  // the engine: worn metal, streaked along; quilted plates in its mouth; the painted plate behind it with seams and rivets; painted steel
#if H17
  else if(K17){float a=vU.x*40.,s=vn(vec2(a*2.3,vU.y*7.))*.5+vn(vec2(a*9.,vU.y*19.))*.3+vn(P.xy*7.+P.zz*5.)*.2;col*=(.66+.62*s)*vec3(.70,.72,.75);col=mix(col,col*vec3(1.13,.97,.80),smoothstep(.45,.75,vn(vec2(a*.4,vU.y*5.)+3.))*.55);gloss*=.72+.4*s;}
#endif
#if H16
  else if(K16){vec2 q=vec2(vU.x*76.,vU.y*15.);float row=floor(q.y);q.x+=.5*mod(row,2.);vec2 i=floor(q),f=fract(q);float w=fwidth(q.y)*1.2,k=clamp(1.3-w*2.2,0.,1.),k2=clamp(1.3-fwidth(q.x)*2.2,0.,1.);float e=smoothstep(.0,.10+w,f.y)*smoothstep(1.,.93-w,f.y);col*=mix(.80,.62+.42*e,k)*mix(1.,.86+.14*smoothstep(0.,.08,f.x)*smoothstep(1.,.92,f.x),k2);col*=mix(1.,.80+.38*h1(i),k2)*(.80+.4*vn(vec2(vU.x*31.,vU.y*4.)));vec3 u=normalize(dFdx(vP)*dFdx(vU.y)+dFdy(vP)*dFdy(vU.y)+1e-6);n=normalize(n+u*(f.y-.5)*.34*k);}
#endif
#if H18
  else if(K18){vec2 q=P.yz-AX;float r=length(q),a=atan(q.y,q.x),w=px*1.2+.004;col*=.86+.2*vn(q*1.4)+.1*vn(q*9.);col*=1.-.10*smoothstep(.55,.8,vn(vec2(q.x*.6,q.y*4.)));if(r<3.9){vec2 g=mat2(.7071,.7071,-.7071,.7071)*q;float l=min(abs(abs(g.x)-.98),min(abs(g.y),abs(abs(g.y)-2.05)));col*=1.-.45*(1.-smoothstep(.004,.004+w,l))*min(1.,.02/w);}
    for(int i=0;i<4;i++){float R=i==0?3.80:i==1?4.10:i==2?4.52:4.93,m=floor(R*TAU_/.085);float c=(fract(a/TAU_*m)-.5)*R*TAU_/m;float f=1.-smoothstep(.009,.012+w,length(vec2(c,r-R)));col*=1.-.4*f*clamp(1.6-w*90.,0.,1.);}}
#endif
#if H19
  else if(K19){float s=vn(P.xy*2.1+P.zz)*.6+vn(P.zy*13.+P.xx*7.)*.4;col*=.86+.24*s;gloss*=.75+.4*s;}
#endif
#if H4
  else if(K4){vec2 w=P.xz;float e=.35;vec2 z=w*vec2(1.,.45)+.6*vec2(vn(w*1.1),vn(w*1.3+4.));vec3 q=vec3(vn(z*3.1)-.5,0.,vn(z*2.7+7.)-.5)+.8*vec3(vn(z*9.)-.5,0.,vn(z*8.+3.)-.5)+.6*vec3(vn(z*21.)-.5,0.,vn(z*19.+3.)-.5);n=normalize(n+q*e*.75);col*=.8+.3*vn(w*1.3);float g_=min(abs(fract(P.x/1.85)-.5),abs(fract(P.z/1.55)-.5));col*=.55+.45*smoothstep(.0,.035,g_);}
#endif
#if H10
  else if(K10){vec2 q=P.xz/vec2(.09,.05),i=floor(q);float f=clamp(1.2-px*24.,0.,1.);col*=mix(1.,.6+.8*h1(i),f)*mix(1.,.8+.4*h1(floor(q*.25)+3.),clamp(1.2-px*7.,0.,1.))*(.85+.3*vn(P.xz*1.3));}
#endif
#if H11
  else if(K11){vec3 a=abs(gn);vec2 q=a.y>.55?P.xz:a.z>a.x?P.xy:P.zy;col=stones(q,px);}
#endif
#if H12
  else if(K12)col=mars(vU.x*27.3,(1.-vU.y)*3.05,px);
#endif
  // tall walls: upright ribs up to a ledge, smooth panels above it
#if H13
  else if(K13&&vK.w>.5){float h=abs(gn.x)>.5?P.z:P.x,s=P.y-5.2;col*=.86+.12*vn(vec2(h*.7,P.y*.5))+.1*vn(vec2(h*5.,P.y*1.3));if(s<0.){float f=clamp(1.3-px*9.,0.,1.);col*=.9-.2*f*smoothstep(.25,.95,cos(h*20.944));}else{vec2 j=abs(fract(vec2(h/2.4,s/1.9))-.5)*vec2(2.4,1.9);col*=1.-.4*max(smoothstep(1.185-px,1.195,j.x),smoothstep(.935-px,.945,j.y))*min(1.,.03/px);}col*=1.-.45*smoothstep(.12+px,.1,abs(s));}
#endif
#if H13
  else if(K13){float y=abs(gn.y)>.6?P.x*.35:P.y,f=clamp(1.2-px*18.,0.,1.),b=floor(y/.14);col*=(.58+.62*fb(vec2(P.x*.9+P.z*.35,P.y*1.3+P.z*.8)))*(1.+f*(.12*(h1(vec2(b,3.))-.5)-.16*smoothstep(.9,1.,fract(y/.14))))*(.92+.16*vn(vec2(P.x*9.+P.z*7.,P.y*9.+P.z*3.)));}
#endif
#if H14
  else if(K14){float m=vn(P.xz*.6)*.5+vn(P.xz*2.3)*.5,f=clamp(1.-px*22.,0.,1.);col*=.82+.22*m+f*.5*(h1(floor(P.xz*52.))-.5);vec2 j=abs(fract(P.xz/3.2)-.5)*3.2;col*=1.-.35*smoothstep(1.592-px,1.598,max(j.x,j.y))*min(1.,.012/px);}
#endif
#if H5
  else if(K5){
    float m=vn(P.xz*.45)*.5+vn(P.xz*1.7)*.3+vn(P.xz*7.)*.2,busy=.75*exp(-pow((P.z-7.6)*.45,2.))+.75*exp(-pow((P.z-21.2)*.5,2.))+.45*exp(-pow((P.z-15.7)*.4,2.));vec4 cf=concrete(P.xz,px,vec2(7.4,6.6),min(1.,busy));wear=cf.z;
    col=vec3(.118,.114,.105)*cf.x*(1.+cf.y*vec3(.10,.01,-.12));
    vec3 blue=(MUS==1)?vec3(.035,.24,.56):vec3(.026,.135,.30);float r=length(P.xz-vec2(126.,15.7)),q=px+.01,lane=abs(P.z-15.75),bow=length(P.xz-vec2(161.5,4.));
    float b=max((1.-smoothstep(1.25-q,1.25+q,lane))*step(P.x,122.)*step(43.5,P.x),max(edge(r,3.3,5.1,q),edge(bow,16.,27.7,q)));col=mix(col,blue*(.85+.3*m),b*.93);
    float y=edge(lane,1.25,1.62,q)*step(P.x,121.)*step(43.5,P.x);col=mix(col,mix(vec3(.21,.22,.24),vec3(.8,.58,.04),step(fract(P.x/2.95),.5)),y);      // blue between two rows of yellow and grey fields
    if(r<3.3+q){vec2 d=P.xz-vec2(126.,15.7);vec3 c=d.x*d.y>0.?vec3(.8,.42,.02):vec3(.5,.028,.02);c=mix(c,vec3(.75,.72,.66),max(edge(d.x,-1.5,-.7,q)*edge(d.y,-1.7,1.7,q),edge(d.x,-.7,1.7,q)*edge(d.y,-.5,.5,q)));c*=1.-.8*edge(r,3.12,3.3,q);col=mix(c,col,smoothstep(3.3-q,3.3+q,r));wear*=mix(1.-.5*uBaked,1.,smoothstep(3.3-q,3.3+q,r));}
    // the pale round floor about the Moon with its dark edge, and from the Moon to the rocket's feet a dark lane between two yellow broken lines
    if(P.x<64.){float z=length(P.xz-vec2(24.3,15.7)),g=abs(P.z-15.8);if(z<16.1){float on=1.-smoothstep(15.1-q,15.1+q,z);col=mix(col,vec3(.36,.35,.345)*(.90+.16*m)*mix(1.,cf.x,.34),on);wear=mix(wear,.95+.25*(cf.z-.95),on);col=mix(col,vec3(.03),edge(z,15.1,15.9,q));}float s=step(27.3,P.x)*step(P.x,43.5);col=mix(col,vec3(.075,.078,.082)*(.85+.3*m),(1.-smoothstep(1.3-q,1.3+q,g))*s);col=mix(col,vec3(.8,.58,.04),edge(g,1.3,1.62,q)*s*step(fract((P.x-27.3)/2.95),.5));
      z*=1.247;if(z<4.4){vec3 c=vec3(.23,.21,.18)*(.55+.9*vn(P.xz*1.4)*vn(P.xz*4.+3.));c=mix(c,vec3(.03),edge(z,2.9,3.7,q));c=mix(c,vec3(.34,.27,.17),max(edge(z,2.86,2.95,q),edge(z,3.62,3.72,q)));col=mix(c,col,smoothstep(3.72-q,3.72+q,z));}}
    n=normalize(n+.006*vec3(vn(P.xz*3.)-.5,0.,vn(P.xz*3.+9.)-.5)+.010*vec3(vn(P.xz*.9+4.)-.5,0.,vn(P.xz*.9+13.)-.5));}
#endif
  vec3 L=vec3(0.),near=vec3(1.);float up=.5+.5*n.y,open_=vT.a;
#if H5
  if(K5&&uTail>.5&&P.x>90.){vec2 q=vec2((P.x-90.)/55.,(P.z-2.)/27.4);gBare=smoothstep(0.,.08,q.x);near=mix(vec3(1.),texture2D(uNear,q).rgb,gBare);}
  if(K5&&uMaps.x>.5&&P.x<LEN){float f=texture2D(uFeet,(P.xz-vec2(0.,2.))/vec2(145.1,27.4)).r;near*=mix(vec3(mix(.25,1.,f),mix(.18,1.,f),mix(.10,1.,f)),vec3(1.),gBare);}
#endif
#if MUS
  L=inFront(P,n,up);
#elif LOB_
  L=inLobby(P,n,up);if(uBaked>0.)L=mix(L,airL(P+n*.3,n)+(uDay*.15+uLamp*.12)*(.85-.15*n.y)+sunny(P,n),uBaked);
#elif HALL
  if(uBaked<1.){float w=north(P,n,112.1,140.1)+north(P,n,79.1,107.1)+north(P,n,46.1,74.1)+.4*north(P,n,14.,33.),e=east(P,n);vec2 v=AX-P.yz;vec2 hu=hull(P.x,1.6);float d=length(v),o=hu.y*clamp(hu.x/max(d,.1),0.,1.),shut=1.-.62*o*o*max(0.,dot(n.yz,v/max(d,.1)));
    float open=.65+.35*smoothstep(12.,90.,P.x);float far=(1.-smoothstep(12.,55.,P.x))*(K5?.8:1.);L=uDay*((1.35*w+1.1*e)*near.r+open*(.035+.055*(1.-up))*shut*near.b)+uLamp*((1.05+1.1*far)*lamps(P,n)*near.g+(.085+.05*(1.-up)+far*(.07+.05*(1.-up)))*shut*near.b);L*=1.22;if(K3&&P.y<4.8)L+=uLamp*.26;if(K5)L*=mix(.62,1.,gBare);if(P.y>12.2&&P.y<16.4&&abs(n.x)>.8){float x=(fract((P.x-4.)/8.)-.5)*8.,g=0.;for(int i=0;i<2;i++){vec3 d=vec3(-x,16.1-P.y,(i==0?5.:26.5)-P.z);float r=length(d);g+=max(0.,dot(n,d/r)+.15)/(1.+r*r*.16);}L+=uLamp*vec3(1.1,.95,.72)*1.5*g*(.45+1.1*vn(vec2(P.z*11.,P.y*.5+P.x)));}{vec2 z=P.xz-vec2(${CASE.x.toFixed(2)},${CASE.z.toFixed(2)});if(P.y<4.6&&P.y>.27&&dot(z,z)<8.4)L+=uLamp*(.7+.9*max(0.,dot(n,normalize(vec3(-z.x,4.6-P.y,-z.y+.01))))+.3*max(0.,.6-P.y*.2));}if(P.y<4.)L*=.82+.18*smoothstep(0.,1.5,P.y+max(0.,n.y)*2.);}
  if(uBaked>0.){vec3 B=K5||P.y<.05&&n.y>.7?ground(P):air(P+n*.34,n);B+=(uDay*.09+uLamp*(.07*LAMPK))*(.85+.15*n.y);if(K3&&P.y<4.8)B+=uLamp*.3;L=mix(L,B,uBaked);}
#endif
#if H4&&HALL
  if(K4&&uBaked<.5){L=L+uLamp*.05+uDay*.035;float x=(fract((P.x-4.)/8.)-.5)*8.;for(int i=0;i<2;i++){vec3 d=vec3(-x,-2.9,(i==0?5.:26.5)-P.z);float r=length(d);d/=r;L+=uLamp*2.6*max(0.,dot(n,d))/(1.+r*r*.3);col+=vec3(1.,.93,.80)*uLamp*pow(max(0.,dot(normalize(d-I),n)),26.)*1.7/(1.+r*r*.16);}}
#endif
  L*=mix(.12,1.,open_);float c=max(0.,-dot(n,I)),F=pow(1.-c,5.)*(K5?1.2*wear:K14?.38+.3*vn(P.xz*vec2(.9,2.3)):1.),rough=1.-gloss;vec3 r=reflect(I,n),E=L*.25;
#if MUS
  if(gloss>.15)E=seenFront(P+n*.02,r,K14?.05:.07+rough*.55);
#endif
#if LOB_||H8
  if(gloss>.15&&LOB)E=seenLobby(P+n*.02,r,K14?.05:.07+rough*.55);
#endif
#if HALL||H8
  if(gloss>.15&&!LOB)E=seen(P+n*.02,r,K4?.8:.07+rough*.55);
#endif
#if H8
  if(!LOB&&uBaked>0.)E=mix(E,all_(P+n*.02,r,1.),uBaked);
#endif
#if H5
  if(K5&&!LOB&&MUS==0){E=polish(P,r,E);if(uTail>.5&&P.x>100.)E=mix(E,tail(P,r,E),smoothstep(100.,110.,P.x));
#if FINE
    if(uMaps.y>.5)E=stand(P,r,E);
#endif
  }
#endif
#if HALL&&!H5||LOB_
  if(uBaked>0.&&gloss>.15){vec3 e=all_(P+n*.02,r,.6+rough*4.4);e*=min(1.,.2+3.*dot(L,vec3(.33)));E=mix(E,e,uBaked);}
#endif
  E*=mix(.25,1.,open_)*mix(1.,near.b,.6);
  if(false);
#if H8
  else if(K8){gl_FragColor=vec4(mix(E,vec3(.006)+uDay*.015,vK.w),.06+.5*F+.5*vK.w);}      // vK.w: thin black cloth
#endif
  else{vec3 base=K5||K14?vec3(K5&&!(MUS==1)?(HALL==1?.36:.17)*wear:.1):mix(vec3(.04),col,metal);if(K4)E*=.8;gl_FragColor=vec4((col+.006*uBaked)*L*(1.-metal*.72)+E*(base+(1.-base)*F*gloss)*mix(gloss,1.,metal),alpha);}
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Each room has a program of its own out of this text, with only the kinds that occur there: the first drawing with a program stops the picture, and the longer, the larger it is.
// Whoever adds a kind says here where it is used. Museum: src/places/rocket-center/museumhall.js.
const ZONES = { hall: [0, 1, 2, 3, 4, 6, 7, 15], floor: [5], rocket: [0, 1, 2, 3, 16, 17, 18, 19], lobby: [0, 1, 2, 3, 6, 10, 14, 15], glass: [8, 9, 20], museum: [0, 1, 2, 3, 4, 6, 10, 11, 12, 13, 14, 15] };
const frag = (zone, lite) => { const Z = ZONES[zone], yes = b => b ? 1 : 0; return Array.from({ length: 21 }, (_, k) => `#define H${k} ${yes(Z.includes(k))}\n#define K${k} ${!Z.includes(k) ? 'false' : Z.length > 1 ? `(kind==${k})` : 'true'}\n`).join('')
  + `#define FINE ${yes(zone === 'floor' && !lite)}\n#define MUS ${yes(zone === 'museum')}\n#define LOB_ ${yes(zone === 'lobby')}\n#define HALL ${yes(['hall', 'floor', 'rocket'].includes(zone))}\n#define LOB ${zone === 'lobby' ? 'true' : zone === 'glass' ? '(P.x>LEN+.2)' : 'false'}\n` + body_; };
// one material for each zone, made when it is asked for; `of(zone)`
export function materials(sheet, [A_, U_, , F_] = [A, U, N, FLOOR], room = 0, lite = false) {
  const uniforms = { uFrom: { value: new THREE.Vector3(A_[0], F_, A_[1]) }, uAlong: { value: new THREE.Vector2(...U_) }, uDay: light.uDay, uLamp: light.uLamp, uSheet: { value: sheet }, uNear: { value: null }, uTail: { value: 0 }, uFeet: { value: null }, uStand: { value: null }, uMaps: { value: new THREE.Vector2() }, eye: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3(0, -1, 0) }, uSunC: { value: new THREE.Color(0, 0, 0) }, ...lightUniforms() }, made = {};
  const of = z => made[z] ??= new THREE.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag(z, lite), side: THREE.DoubleSide, name: 'nocollide', ...z === 'glass' ? { transparent: true, depthWrite: false, forceSinglePass: true } : {} });
  return { of, solid: of(room ? 'museum' : 'hall'), uniforms, eye: uniforms.eye.value, sun: uniforms.uSun.value, sunC: uniforms.uSunC.value };
}
