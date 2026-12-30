import * as THREE from 'three';
import NOISE from '../noise.glsl.js';

// Surfaces and small things for the outside of the Rocket Center, all by formula: cast concrete, metal panels, iron grates round the trees, shrubs and grasses.
const BUMP = 'vec3 bump(vec3 n,vec2 g){vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition),A=cross(Y,n),B=cross(n,X);float d=dot(X,A);return normalize(abs(d)*n-sign(d)*(g.x*A+g.y*B));}\nfloat line(float x,float w){float d=abs(fract(x+.5)-.5),f=max(fwidth(x),1e-5);return clamp(w/f,0.,1.)*(1.-smoothstep(max(w,f)*.5,max(w,f)*1.5,d));}';
// color: glsl on `c` (vec3), `rough`, `h` (height of the surface in metres) with P (place in the world), W (metres along and up the wall), near (1 close by, 0 where a centimetre is finer than a dot)
export function surface(name, color, code, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: .9, side: THREE.DoubleSide, ...o }); m.defines = { ...m.defines, USE_UV: '' }; m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP_;varying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=uv;').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq_=instanceMatrix*q_;\n#endif\nvP_=(modelMatrix*q_).xyz;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP_;varying vec2 vW;${NOISE}\n${BUMP}\nfloat h_=0.,rough_=0.,near_=0.;vec3 tilt_=vec3(0.);`).replace('#include <color_fragment>', `#include <color_fragment>\n{vec3 P=vP_,c=diffuseColor.rgb;vec2 W=vW;float h=0.,rough=roughness,near=clamp(1.3-length(fwidth(P))*16.,0.,1.);vec3 tilt=vec3(0.);${code}\ndiffuseColor.rgb=c;h_=h;rough_=rough;near_=near;tilt_=tilt;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rough_,.05,1.);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec2 g_=vec2(dFdx(h_),dFdy(h_));if(dot(g_,g_)>0.)normal=bump(normal,g_*near_);normal=normalize(normal+(viewMatrix*vec4(tilt_,0.)).xyz);}');
  }; m.customProgramCacheKey = () => 'surface ' + name; return m;
}
// cast concrete with fine pores, rain marks and a paler rubbed look
export const cast = color => surface('cast', color, 'float a=fbm(P.xz*1.9+P.y*2.3),b=vn(P.xz*31.+P.y*37.),s=smoothstep(.5,.8,fbm(vec2(P.x*3.1+P.z*2.7,P.y*.6)));vec3 q=P*230.;float fine_=clamp(1.3-length(fwidth(P))*90.,0.,1.),pore=fine_*smoothstep(.86,.95,vn(q.xz*.5+q.y*.37)*vn(q.xy*.31+q.z*.5)*1.35);c*=(.86+.24*a)*(.95+.1*mix(.5,b,near))*(1.-.2*s)*(1.-.3*pore);rough=.93-.08*s;');
// a low wall of blocks: joints every 2.4 m, a darker foot
export const block = color => surface('block', color, 'float a=fbm(P.xz*.9+P.y*1.7),b=vn(W*vec2(23.,41.)),j=line(W.x/2.4,.0042),s=smoothstep(.45,.75,fbm(vec2(W.x*2.2,W.y*.35)));c*=(.86+.22*a)*(.94+.12*mix(.5,b,near))*(1.-.5*j)*(1.-.24*s);h=-.004*j;');
// painted aluminium panels, 3 by 1.2 m, each a hair out of line with the next, so that the sky breaks up in them
export const panels = (color, o) => surface('panels', color, 'vec2 g=W/vec2(3.,1.2),id=floor(g+.5);g+=.5;id=floor(g);vec2 f=fract(g);float j=max(line(g.x,.006),line(g.y,.015)),n=h21(id),m=h21(id+17.);float run=smoothstep(.45,.8,fbm(vec2(W.x*2.4,W.y*.16)))*exp(-(1.-f.y)*2.2);c*=(.955+.07*n)*(.97+.06*fbm(W*.4))*(1.-.62*j)*(1.-.13*run);tilt=vec3(n-.5,(m-.5)*.8,h21(id+31.)-.5)*.017*(1.-j);rough=roughness+.06*(m-.5)+.16*run;', { roughness: .4, metalness: .35, ...o });
// standing seams of a metal roof, 0.6 m apart
export const seams = (color, o) => surface('seams', color, 'float x=W.x/.6,l=line(x,.05),n=h21(vec2(floor(x+.5),3.)),d=fbm(W*vec2(.7,.09));c*=(.93+.09*n)*(.86+.24*d)*(1.-.35*l);h=.02*l;rough=roughness+.2*d-.1;', { roughness: .5, metalness: .4, ...o });

// Old paint on metal with its colour in the corners: rain has run down it, what lies flat is dusty, black has gone chalky. seam: rings of rivets and joints so many metres apart (0: none).
export const enamel = (o = {}) => { const { seam = 0, ...q } = o; return surface('enamel' + seam, 0xffffff, `vec3 N=normalize(cross(dFdx(P),dFdy(P)));float up=abs(N.y),side=1.-smoothstep(.45,.8,up),s=fbm(vec2(P.x*2.9+P.z*2.1,P.y*.17+(P.x-P.z)*.21)),b=fbm(vec2(P.x*.8+P.y*.31,P.z*.8-P.y*.27)),g=vn(vec2(P.x*41.+P.y*13.,P.z*41.+P.y*29.)),light=dot(c,vec3(.333));float dirt=clamp(side*smoothstep(.42,.74,s)*.75+smoothstep(.48,.8,b)*.4,0.,1.),dust=step(0.,N.y*(gl_FrontFacing?1.:1.))*smoothstep(.75,.97,up)*(.35+.4*b);
c*=mix(vec3(1.),light>.22?vec3(.77,.73,.65):vec3(.9),dirt*.75)*(.96+.08*mix(.5,g,near));c+=light<.22?vec3(.02,.021,.02)*dirt:vec3(0.);c=mix(c,vec3(.33,.3,.25),dust*.22);
${seam ? `float y=P.y/${seam.toFixed(2)},l=line(y,.0075/${seam.toFixed(2)})*side,d=abs(fract(y+.5)-.5)*${seam.toFixed(2)};c*=1.-.3*l;h=-.002*l;` : ''}
rough=roughness+.24*dirt+.3*dust-.05;h+=.0035*b;`, { vertexColors: true, roughness: .55, ...q }); };

// Upright invisible walls, one solid body for each stretch. `list`: [p, q, height below them, height above them]; p, q: [x, y, z]
export function shut(list, m, thick = .12) {
  const P = []; for (const [p, q, lo, hi] of list) { const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, x = (q[2] - p[2]) / l * thick / 2, z = (p[0] - q[0]) / l * thick / 2; for (const v of [p, q]) for (const e of [-1, 1]) for (const h of [-lo, hi]) P.push(v[0] + x * e, v[1] + h, v[2] + z * e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const o = new THREE.Mesh(g, m); o.userData.hulls = true; return o;
}
// Iron grates round the trunks: a square of 1.5 m in four parts, its slots in rings, a round hole with bark in the middle.
export function grates(list, y) {
  const g = new THREE.PlaneGeometry(1.52, 1.52); g.rotateX(-Math.PI / 2); const m = surface('grate', 0x2e2b29, 'vec2 q=(W-.5)*1.52;float r=length(q),R=r/.046,a=atan(q.y,q.x)/6.28319,w=fwidth(R),slot=smoothstep(.5+w,.5-w,abs(fract(R)-.5)*2.)*step(.33,r)*step(max(abs(q.x),abs(q.y)),.69)*step(.09,abs(fract(a*8.+.5)-.5)*r*1.6);slot=mix(slot,.42*step(.33,r)*step(max(abs(q.x),abs(q.y)),.69),clamp(w*1.4-.4,0.,1.));float seam=1.-smoothstep(.003,.006+fwidth(q.x),min(abs(q.x),abs(q.y)));float soil=step(r,.3);vec3 rust=mix(c,vec3(.13,.062,.034),smoothstep(.35,.75,fbm(P.xz*3.))*.75);c=mix(rust*(.8+.4*vn(P.xz*60.)),vec3(.012),max(slot,seam*step(.3,r)));c=mix(c,vec3(.075,.05,.033)*(.4+1.1*vn(P.xz*48.))*(.6+.8*fbm(P.xz*12.)),soil);h=-.012*slot+soil*.01*vn(P.xz*48.);rough=mix(.72,1.,max(slot,soil));', { metalness: .25, name: 'nocollide', polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const o = new THREE.InstancedMesh(g, m, list.length), M = new THREE.Object3D(); list.forEach(([x, z], i) => { M.position.set(x, y, z); M.rotation.y = .3; M.updateMatrix(); o.setMatrixAt(i, M.matrix); }); o.receiveShadow = true; o.computeBoundingSphere(); return o;
}

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// Shrubs clipped by nobody: lumps of small leaves with a ragged rim. list: [x, y, z, radius, height]
export function shrubs(list) {
  const P = [], N = [], C = [], U = [], c = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (const [x, y, z, R, H] of list) { const hue = .23 + rnd() * .05, many = Math.round(330 * Math.min(1.5, R * 1.5)); for (let i = 0; i < many; i++) {
      const t = rnd() * 6.2832, u = Math.pow(rnd(), .8), k = .72 + .3 * rnd() + .12 * Math.sin(t * 3 + x), s = Math.sqrt(1 - u * u); n.set(Math.cos(t) * s, u * .9 + .12, Math.sin(t) * s).normalize(); v.set(x + Math.cos(t) * s * R * k, y + u * H * k, z + Math.sin(t) * s * R * k); const L = .06 + rnd() * .06, spin = rnd() * 6.28; a.set(Math.cos(spin), rnd() - .3, Math.sin(spin)).normalize(); b.crossVectors(n, a).normalize(); a.addScaledVector(n, .35).normalize();
      c.setHSL(hue, .5 + rnd() * .16, .1 + .09 * u + rnd() * .05).multiplyScalar(.45 + .55 * Math.min(1, k * u + .35)); for (const [p, q] of [[-1, 0], [0, .42], [1, 0], [-1, 0], [1, 0], [0, -.42]]) { P.push(v.x + a.x * L * p + b.x * L * q, v.y + a.y * L * p + b.y * L * q, v.z + a.z * L * p + b.z * L * q); N.push(n.x, n.y, n.z); C.push(c.r, c.g, c.b); U.push(0, 0); } } }
  const g = new THREE.BufferGeometry(); for (const [k, q, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(q, s)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: .55, side: THREE.DoubleSide, name: 'nocollide' })); m.castShadow = m.receiveShadow = true; m.name = 'shrubs'; return m;
}
// Tufts of long grass. list: [x, y, z, height]
export function tufts(list) {
  const P = [], N = [], C = [], c = new THREE.Color(); for (const [x, y, z, H] of list) for (let i = 0; i < 26; i++) { const t = rnd() * 6.2832, l = .25 + rnd() * .5, w = .006 + rnd() * .006, h = H * (.6 + .5 * rnd()), X = Math.cos(t), Z = Math.sin(t), r = rnd() * .06, at = k => [x + X * (r + l * H * k * k), y + h * (1.35 * k - .5 * k * k), z + Z * (r + l * H * k * k)]; for (let j = 0; j < 3; j++) { const k0 = j / 3, k1 = (j + 1) / 3, p = at(k0), q = at(k1), w0 = w * (1 - k0 * .8), w1 = w * (1 - k1 * .97); for (const [o, s, k] of [[p, -w0, k0], [q, -w1, k1], [q, w1, k1], [p, -w0, k0], [q, w1, k1], [p, w0, k0]]) { P.push(o[0] - Z * s, o[1], o[2] + X * s); N.push(X * .3, .95, Z * .3); c.setHSL(.2 + .03 * Math.sin(i), .4, .1 + .17 * k); C.push(c.r, c.g, c.b); } } }
  const g = new THREE.BufferGeometry(); for (const [k, q] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new THREE.Float32BufferAttribute(q, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide, name: 'nocollide' })); m.receiveShadow = true; m.name = 'grasses'; return m;
}
// Square bars standing in a row: list of [x, y, z, turn], all of one height
export function bars(list, h, w, mat) { const o = new THREE.InstancedMesh(new THREE.BoxGeometry(w, h, w).translate(0, h / 2, 0), mat, list.length), M = new THREE.Object3D(); list.forEach(([x, y, z, t], i) => { M.position.set(x, y, z); M.rotation.y = t; M.updateMatrix(); o.setMatrixAt(i, M.matrix); }); o.castShadow = false; o.receiveShadow = true; o.computeBoundingSphere(); o.name = 'fence bars'; return o; }
