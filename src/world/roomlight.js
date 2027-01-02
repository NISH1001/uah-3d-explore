// The light in a bright room, worked out for every dot: each lamp by its place and distance, soft shadows where things stand close together, a little colour thrown from one thing on the next, and blurred reflections in whatever is smooth.
// For this the finished room is put into a coarse block of coloured cells, which the picture card can also read blurred: looking a little way out from a surface tells how much stands around it, and of what colour.
// There can be several such rooms, far from each other: the one somebody is near calls use().
import * as THREE from 'three';
import { touch } from '../player/lite.js';
import { atOnce } from '../core/atonce.js';
const MAX = 24;
const V = n => Array.from({ length: MAX }, () => new THREE[n]());
export const ROOM = { uCells: { value: null }, uLow: { value: new THREE.Vector3() }, uSize: { value: new THREE.Vector3(1, 1, 1) }, uStep: { value: 1 }, uTo: { value: new THREE.Matrix4() }, uEye: { value: 1 }, uDay: { value: 1 }, uL: { value: V('Vector4') }, uC: { value: V('Vector3') }, uPanel: { value: new THREE.Vector4() }, uPanelAt: { value: new THREE.Vector4() } };
const inv = new THREE.Matrix4();
// Runs a step-by-step builder to its end in one go.
export { atOnce };
// Most of a room is air, and along a wall one cell is like the next: until the picture card asks for the block, only how many of each there are in a row is kept, some hundredths of its size.
function* pack(T, D) {
  const A = new Uint32Array(D.buffer), out = [], n = A.length; for (let i = 0, rest = 5e5; i < n;) { const a = A[i]; let j = i + 1; while (j < n && A[j] === a) j++; out.push(j - i, a); i = j; if (i > rest) { rest = i + 5e5; yield 'light pack'; } } const runs = Uint32Array.from(out);
  Object.defineProperty(T.image, 'data', { configurable: true, enumerable: true, get() { const B = new Uint32Array(n); for (let k = 0, i = 0; k < runs.length; k += 2) B.fill(runs[k + 1], i, i += runs[k]); return new Uint8Array(B.buffer); } });
}
// One triangle, from its corner O along E and F, into the cells it goes through: a + 1 steps along E, up to b + 1 along F. Most are small or lie along the axes: a number that stays in one cell is not looked at again, one
// that changes only along E is worked out once a row, one that changes only along F once a triangle, and only what is left once a dot.
const V_ = new Float64Array(603), ROW = new Int32Array(603), ALONG = [0, 1, 2].map(() => new Float64Array(603)), KIND = [0, 0, 0];
function fill(W, n, by, low, cell, O, E, F, a, b, c) {
  let at = 0, left = 0, some = 0, p = 0, q = 0, r = 0; for (let k = 0; k < 3; k++) { const o = O[k], e = E[k], f = F[k], lo = Math.min(0, e, f), hi = Math.max(0, e, f), t = (hi - lo) * 1e-5 + 1e-9, x = (o + lo - t - low[k]) / cell | 0, y = (o + hi + t - low[k]) / cell | 0; if (y < 0 || x >= n[k]) return; KIND[k] = 0; if (x === y) at += x * by[k]; else { left++; KIND[k] = f === 0 ? 1 : e === 0 ? 2 : 3; if (f !== 0 && e !== 0) { if (!some++) p = k; else if (some === 2) q = k; else r = k; } } }
  if (!left) { W[at] = c; return; }
  // Walls, floors and all else that lies along two axes: whatever is in one line is one run of cells, as the steps are shorter than a cell. Only its two ends are worked out.
  const rows = KIND[0] !== 2 && KIND[1] !== 2 && KIND[2] !== 2; if (some === 1 && a * b > 30 && (rows ? Math.abs(F[p]) / b : KIND[0] !== 1 && KIND[1] !== 1 && KIND[2] !== 1 ? Math.abs(E[p]) / a : cell) < cell * .999) {
    const [G, H, g, h] = rows ? [E, F, a, b] : [F, E, b, a], o = O[p], l = low[p], m = n[p] - 1, s = by[p]; for (let i = 0; i <= g; i++) {
      const u = i / g, left = 1 - u + 1e-6; let j = Math.min(h + 1, Math.ceil(left * h) + 1); while (rows ? j / h > left : u > 1 - j / h + 1e-6) j--; if (j < 0) break; let t = at; for (let k = 0; k < 3; k++) if (KIND[k] && k !== p) { const x = (O[k] + G[k] * u - low[k]) / cell | 0; if (x < 0 || x >= n[k]) { t = -1; break; } t += x * by[k]; } if (t < 0) continue;
      const v = j / h; let x, y; if (rows) { const X = o + G[p] * u; x = (X - l) / cell | 0; y = (X + H[p] * v - l) / cell | 0; } else { const w = G[p] * u; x = (o + w - l) / cell | 0; y = (o + H[p] * v + w - l) / cell | 0; } if (x > y) { const z = x; x = y; y = z; } if (x < 0) x = 0; if (y > m) y = m; if (s === 1) W.fill(c, t + x, t + y + 1); else for (let z = t + x * s, e = t + y * s; z <= e; z += s) W[z] = c; }
    return;
  }
  for (let j = 0; j <= b + 1; j++) { V_[j] = j / b; ROW[j] = 0; } const [A, B, C] = ALONG;
  for (let k = 0, m = 0; k < 3; k++) if (KIND[k] === 2) { const o = O[k], f = F[k], l = low[k], m = n[k], s = by[k]; for (let j = 0; j <= b; j++) { const x = (o + f * V_[j] - l) / cell | 0; ROW[j] = x < 0 || x >= m || ROW[j] < 0 ? -1 : ROW[j] + x * s; } } else if (KIND[k] === 3) { const f = F[k], A = ALONG[m++]; for (let j = 0; j <= b; j++) A[j] = f * V_[j]; }
  const op = O[p], ep = E[p], lp = low[p], np = n[p], sp = by[p], lq = low[q], nq = n[q], sq = by[q], lr = low[r], nr = n[r], sr = by[r];
  for (let i = 0; i <= a; i++) {
    const u = i / a, most = 1 - u + 1e-6; let base = at; for (let k = 0; k < 3; k++) if (KIND[k] === 1) { const x = (O[k] + E[k] * u - low[k]) / cell | 0; if (x < 0 || x >= n[k]) { base = -1; break; } base += x * by[k]; } if (base < 0) continue;
    if (!some) for (let j = 0; V_[j] <= most; j++) { const t = ROW[j]; if (t >= 0) W[base + t] = c; }
    else { const X = op + ep * u; if (some === 1) for (let j = 0; V_[j] <= most; j++) { const t = ROW[j], x = (X + A[j] - lp) / cell | 0; if (t >= 0 && x >= 0 && x < np) W[base + t + x * sp] = c; }
      else { const Y = O[q] + E[q] * u, Z = some > 2 ? O[r] + E[r] * u : 0; for (let j = 0; V_[j] <= most; j++) { const t = ROW[j], x = (X + A[j] - lp) / cell | 0, y = (Y + B[j] - lq) / cell | 0; if (t < 0 || x < 0 || y < 0 || x >= np || y >= nq) continue; let o = base + t + x * sp + y * sq; if (some > 2) { const z = (Z + C[j] - lr) / cell | 0; if (z < 0 || z >= nr) continue; o += z * sr; } W[o] = c; } } }
  }
}
// lamps: [x, y, z, how strong, colour, how wide]; more: boxes that are not in M, [x0, x1, y0, y1, z0, z1, colour]; panels: lamps in rows in the ceiling, { step: [x, z], half: [x, z], at: [x, z] of a corner between them, y }
export const lightRoom = (...a) => atOnce(lightSteps(...a));
// The same bit by bit; M must keep its shapes until this is through.
export function* lightSteps(M, low, high, lamps, { cell = .06, more = [], panels } = {}) {
  if (touch) cell *= 1.25;      // half the cells
  const n = [0, 1, 2].map(i => Math.ceil((high[i] - low[i]) / cell)); let D = new Uint8Array(n[0] * n[1] * n[2] * 4), done = 0; const ink = (r, g, b, k = .7) => [r, g, b].map(v => Math.sqrt(Math.min(1, v * k)) * 255);
  const W = new Uint32Array(D.buffer), four = new Uint8Array(4), word = new Uint32Array(four.buffer), one = c => { four[0] = c[0]; four[1] = c[1]; four[2] = c[2]; return word[0]; }; four[3] = 255;
  const by = [1, n[0], n[0] * n[1]], O = [0, 0, 0], E = [0, 0, 0], F = [0, 0, 0]; for (const s of M.sets.values()) { if (s.indoors !== 'day' || ['glass', 'clear', 'light', 'neon', 'leaf'].includes(s.name)) continue; const P = s.P, H = s.hues.map(c => one(ink(c.r, c.g, c.b))), m = s.n * 3; for (let t = 0; t < m; t += 9) { for (let i = 0; i < 3; i++) { O[i] = P[t + i]; E[i] = P[t + 3 + i] - P[t + i]; F[i] = P[t + 6 + i] - P[t + i]; } const a = Math.min(600, Math.ceil(Math.hypot(E[0], E[1], E[2]) / cell * 1.5) + 1), b = Math.min(600, Math.ceil(Math.hypot(F[0], F[1], F[2]) / cell * 1.5) + 1); fill(W, n, by, low, cell, O, E, F, a, b, H[s.C[t / 3]]); if ((done += a * b / 3 + 100) > 1.5e5) { done = 0; yield 'light fill'; } } }
  const C = new THREE.Color(), cells = (a, b, i, s) => { const L = []; for (let x = a; x <= b; x += cell) { const k = (x - low[i]) / cell | 0; if (k >= 0 && k < n[i] && L.at(-1) !== k * s) L.push(k * s); } return L; };
  for (const [x0, x1, y0, y1, z0, z1, hex] of more) { C.set(hex); const c = one(ink(C.r, C.g, C.b, .85)), X = cells(x0, x1, 0, 1), Y = cells(y0, y1, 1, n[0]), Z = cells(z0, z1, 2, n[0] * n[1]); for (const z of Z) for (const y of Y) for (const x of X) W[x + y + z] = c; if ((done += X.length * Y.length * Z.length + 200) > 1.5e5) { done = 0; yield 'light more'; } }
  const T = new THREE.Data3DTexture(D, ...n); T.format = THREE.RGBAFormat; T.minFilter = THREE.LinearMipmapLinearFilter; T.magFilter = THREE.LinearFilter; T.generateMipmaps = true; yield 'light pack'; yield* pack(T, D); D = null; T.needsUpdate = true;
  const L = lamps.slice(0, MAX).map(([x, y, z, w, hex, soft = .25]) => { const c = new THREE.Color(hex); return [new THREE.Vector4(x, y, z, soft), new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(w)]; });
  const room = { light: [T], use() { if (ROOM.now === room) return; ROOM.now = room; ROOM.uCells.value = T; ROOM.uLow.value.set(...low); ROOM.uSize.value.set(...n).multiplyScalar(cell); ROOM.uStep.value = cell / .06; for (let i = 0; i < MAX; i++) { if (L[i]) { ROOM.uL.value[i].copy(L[i][0]); ROOM.uC.value[i].copy(L[i][1]); } else { ROOM.uL.value[i].set(0, 99, 0, 1); ROOM.uC.value[i].set(0, 0, 0); } } if (panels) { ROOM.uPanel.value.set(...panels.step, ...panels.half); ROOM.uPanelAt.value.set(...panels.at, panels.y, 1); } else ROOM.uPanelAt.value.set(0, 0, 0, 0); } }; return room;
}
// call before a thing of this room is drawn: from the eye of whoever looks to the axes of the room
ROOM.sky = 1;      // how light it is outside; `open` of a room: how much of that comes in
export const inRoom = (o, g) => { const f = o.onBeforeRender = (r, s, camera) => { const d = g.userData; d.room?.use(); ROOM.uDay.value = ROOM.sky * (d.open ?? 1); ROOM.uTo.value.copy(inv.copy(g.matrixWorld).invert()).multiply(camera.matrixWorld); }; f.holds = () => g.userData.room?.light; };      // `holds`: for src/render/asleep.js
// lite: for small things and people, where fewer looks around will do
export function roomShader(s, lite) { lite = lite === true;
  Object.assign(s.uniforms, ROOM); delete s.uniforms.now; delete s.uniforms.sky;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uTo;varying vec3 vRoom;').replace('#include <project_vertex>', '#include <project_vertex>\nvRoom=(uTo*mvPosition).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform mediump sampler3D uCells;uniform mat4 uTo;uniform vec3 uLow,uSize,uC[${MAX}];uniform vec4 uL[${MAX}],uPanel,uPanelAt;uniform float uEye,uDay,uStep;varying vec3 vRoom;
vec4 tap(vec3 p,float l){return textureLod(uCells,(p-uLow)/uSize,max(0.,l));}
#define TAP(r,l,k) {vec4 s=tap(p+d*r*uStep,l);float o=min(1.,s.a*k);vec3 q=s.rgb/max(s.a,.02);c+=a*o*q*q;a*=1.-o;}
vec4 cone(vec3 p,vec3 d){vec3 c=vec3(0.);float a=1.;TAP(.12,.8,.85)TAP(.27,2.,1.1)TAP(.58,3.,1.3)TAP(1.15,4.,1.2)return vec4(c,a);}`)
    .replace('#include <opaque_fragment>', `{vec3 N=normalize(mat3(uTo)*normal),V=normalize((uTo*vec4(0.,0.,0.,1.)).xyz-vRoom),p=vRoom+N*.07*uStep,a=normalize(abs(N.y)<.9?cross(N,vec3(0,1,0)):cross(N,vec3(1,0,0))),b=cross(N,a);
 vec4 k0=cone(p,N),kk=${lite ? '(cone(p,normalize(N*.6+a))+cone(p,normalize(N*.6-a)))*2.' : 'cone(p,normalize(N*.6+a))+cone(p,normalize(N*.6-a))+cone(p,normalize(N*.6+b))+cone(p,normalize(N*.6-b))'};float ao=k0.a*.32+kk.a*.17,up=cone(p,normalize(vec3(.12,1.,.1)+N*.25)).a;
 vec3 E=vec3(.30,.275,.24)*(.75+.25*N.y)*ao+(k0.rgb*.32+kk.rgb*.17)*.34,G=vec3(0.),R=reflect(-V,N);float gl=1.-roughnessFactor,po=exp2(2.+gl*gl*8.);
 for(int i=0;i<${MAX};i++){vec3 L=uL[i].xyz-vRoom;float d=dot(L,L);L*=inversesqrt(d);vec3 c=uC[i]/(d+uL[i].w);E+=c*max(0.,dot(N,L)*.85+.15)*mix(ao,up,step(.3,L.y)*.6);G+=c*pow(max(0.,dot(R,L)),po)*(.3+gl*gl*2.5);}
 E+=vec3(.55,.68,.85)*uDay*ao*exp(min(0.,vRoom.z)*.55)*max(0.,.35+.65*N.z);
 vec3 F=mix(vec3(.04),diffuseColor.rgb,metalnessFactor);float nv=pow(1.-max(0.,dot(N,V)),5.),rim=nv*gl*.35;vec3 S=vec3(0.);
 if(gl>${lite ? '2.' : '.6'}){vec3 d=R;float t=.16*uStep,A=1.;for(int i=0;i<7;i++){vec4 s=tap(p+d*t,log2(max(1.,t*roughnessFactor*1.1/(.06*uStep)))+.4);float o=min(1.,s.a*1.5);vec3 q=s.rgb/max(s.a,.02);S+=A*o*q*q*.62;A*=1.-o;t*=1.6;}
  if(uPanelAt.w>.5&&R.y>.04){float h=(uPanelAt.z-vRoom.y)/R.y;vec2 q=abs(mod(vRoom.xz+R.xz*h-uPanelAt.xy,uPanel.xy)-uPanel.xy*.5);float bl=.04+h*roughnessFactor*.3;vec2 m=smoothstep(uPanel.zw+bl,uPanel.zw-bl,q);S+=A*(m.x*m.y*2.3+.28);G*=.02;}S*=gl;}
 outgoingLight=outgoingLight*ao*.35+(diffuseColor.rgb*(1.-.6*metalnessFactor)*E+G*(F+rim)*ao+S*(F+(1.-F)*nv*.7))*uEye+totalEmissiveRadiance*.65;}
#include <opaque_fragment>`);
}
