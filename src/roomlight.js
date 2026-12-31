// The light in a bright room, worked out for every dot: each lamp by its place and distance, soft shadows where things stand close together, a little colour thrown from one thing on the next, and blurred reflections in whatever is smooth.
// For this the finished room is put into a coarse block of coloured cells, which the picture card can also read blurred: looking a little way out from a surface tells how much stands around it, and of what colour.
// There can be several such rooms, far from each other: the one somebody is near calls use().
import * as THREE from 'three';
const MAX = 24;
const V = n => Array.from({ length: MAX }, () => new THREE[n]());
export const ROOM = { uCells: { value: null }, uLow: { value: new THREE.Vector3() }, uSize: { value: new THREE.Vector3(1, 1, 1) }, uStep: { value: 1 }, uTo: { value: new THREE.Matrix4() }, uEye: { value: 1 }, uDay: { value: 1 }, uL: { value: V('Vector4') }, uC: { value: V('Vector3') }, uPanel: { value: new THREE.Vector4() }, uPanelAt: { value: new THREE.Vector4() } };
const inv = new THREE.Matrix4();
// Most of a room is air, and along a wall one cell is like the next: until the picture card asks for the block, only how many of each there are in a row is kept, some hundredths of its size.
function pack(T, D) {
  const A = new Uint32Array(D.buffer), out = []; for (let i = 0; i < A.length;) { let j = i + 1; while (j < A.length && A[j] === A[i]) j++; out.push(j - i, A[i]); i = j; } const runs = Uint32Array.from(out), n = A.length;
  Object.defineProperty(T.image, 'data', { configurable: true, enumerable: true, get() { const B = new Uint32Array(n); for (let k = 0, i = 0; k < runs.length; k += 2) B.fill(runs[k + 1], i, i += runs[k]); return new Uint8Array(B.buffer); } });
}
// One triangle, from its corner along e and f, into the cells it goes through.
function fill(W, n, low, cell, x0, y0, z0, ex, ey, ez, fx, fy, fz, a, b, c) {
  const [nx, ny, nz] = n, [lx, ly, lz] = low; for (let i = 0; i <= a; i++) { const u = i / a, most = 1 - u + 1e-6, X = x0 + ex * u, Y = y0 + ey * u, Z = z0 + ez * u; for (let j = 0; j / b <= most; j++) { const v = j / b, x = (X + fx * v - lx) / cell | 0, y = (Y + fy * v - ly) / cell | 0, z = (Z + fz * v - lz) / cell | 0; if (x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz) W[x + nx * (y + ny * z)] = c; } }
}
// lamps: [x, y, z, how strong, colour, how wide]; more: boxes that are not in M, [x0, x1, y0, y1, z0, z1, colour]; panels: lamps in rows in the ceiling, { step: [x, z], half: [x, z], at: [x, z] of a corner between them, y }
export function lightRoom(M, low, high, lamps, { cell = .06, more = [], panels } = {}) {
  const n = [0, 1, 2].map(i => Math.ceil((high[i] - low[i]) / cell)); let D = new Uint8Array(n[0] * n[1] * n[2] * 4); const put = (x, y, z, c) => { x = (x - low[0]) / cell | 0; y = (y - low[1]) / cell | 0; z = (z - low[2]) / cell | 0; if (x < 0 || y < 0 || z < 0 || x >= n[0] || y >= n[1] || z >= n[2]) return; const k = (x + n[0] * (y + n[1] * z)) * 4; D[k] = c[0]; D[k + 1] = c[1]; D[k + 2] = c[2]; D[k + 3] = 255; }, ink = (r, g, b, k = .7) => [r, g, b].map(v => Math.sqrt(Math.min(1, v * k)) * 255);
  const W = new Uint32Array(D.buffer), four = new Uint8Array(4), word = new Uint32Array(four.buffer), was = [-1, -1, -1]; four[3] = 255; const shade = (r, g, b) => { if (r !== was[0] || g !== was[1] || b !== was[2]) { was[0] = r; was[1] = g; was[2] = b; const c = ink(r, g, b); four[0] = c[0]; four[1] = c[1]; four[2] = c[2]; } return word[0]; };
  for (const s of M.sets.values()) { if (s.indoors !== 'day' || ['glass', 'clear', 'light', 'neon', 'leaf'].includes(s.name)) continue; const P = s.pos; for (let t = 0; t < P.length; t += 9) { const e = [0, 1, 2].map(i => P[t + 3 + i] - P[t + i]), f = [0, 1, 2].map(i => P[t + 6 + i] - P[t + i]), a = Math.min(600, Math.ceil(Math.hypot(...e) / cell * 1.5) + 1), b = Math.min(600, Math.ceil(Math.hypot(...f) / cell * 1.5) + 1); fill(W, n, low, cell, P[t], P[t + 1], P[t + 2], e[0], e[1], e[2], f[0], f[1], f[2], a, b, shade(s.col[t], s.col[t + 1], s.col[t + 2])); } }
  const C = new THREE.Color(); for (const [x0, x1, y0, y1, z0, z1, hex] of more) { C.set(hex); const c = ink(C.r, C.g, C.b, .85); for (let x = x0; x <= x1; x += cell) for (let y = y0; y <= y1; y += cell) for (let z = z0; z <= z1; z += cell) put(x, y, z, c); }
  const T = new THREE.Data3DTexture(D, ...n); T.format = THREE.RGBAFormat; T.minFilter = THREE.LinearMipmapLinearFilter; T.magFilter = THREE.LinearFilter; T.generateMipmaps = true; pack(T, D); D = null; T.needsUpdate = true;
  const L = lamps.slice(0, MAX).map(([x, y, z, w, hex, soft = .25]) => { const c = new THREE.Color(hex); return [new THREE.Vector4(x, y, z, soft), new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(w)]; });
  const room = { use() { if (ROOM.now === room) return; ROOM.now = room; ROOM.uCells.value = T; ROOM.uLow.value.set(...low); ROOM.uSize.value.set(...n).multiplyScalar(cell); ROOM.uStep.value = cell / .06; for (let i = 0; i < MAX; i++) { if (L[i]) { ROOM.uL.value[i].copy(L[i][0]); ROOM.uC.value[i].copy(L[i][1]); } else { ROOM.uL.value[i].set(0, 99, 0, 1); ROOM.uC.value[i].set(0, 0, 0); } } if (panels) { ROOM.uPanel.value.set(...panels.step, ...panels.half); ROOM.uPanelAt.value.set(...panels.at, panels.y, 1); } else ROOM.uPanelAt.value.set(0, 0, 0, 0); } }; return room;
}
// call before a thing of this room is drawn: from the eye of whoever looks to the axes of the room
ROOM.sky = 1;      // how light it is outside; `open` of a room: how much of that comes in
export const inRoom = (o, g) => { o.onBeforeRender = (r, s, camera) => { const d = g.userData; d.room?.use(); ROOM.uDay.value = ROOM.sky * (d.open ?? 1); ROOM.uTo.value.copy(inv.copy(g.matrixWorld).invert()).multiply(camera.matrixWorld); }; };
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
