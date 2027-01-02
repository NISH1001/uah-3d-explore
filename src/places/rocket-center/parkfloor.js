import * as THREE from 'three';
import { drape, sheet } from '../town/outer.js';
import { surface } from './outside.js';
import { contact } from './moonrocket.js';

// The ground of the Rocket Park by formula, after free photographs of September 2025 on Wikimedia Commons (Rocket Park 2025 b, c, d, f, g). Guessed: where each stain, crack, patch and leaf is.
const glsl = c => { const k = new THREE.Color(c); return `vec3(${[k.r, k.g, k.b].map(v => v.toFixed(4)).join()})`; };
// The picture only says which floor lies where: red slate pavers, green pale concrete, blue shredded bark, black sand-coloured concrete, red with green asphalt, white lawn. Its edges are cut sharp here.
// The same in one plain colour each, for as long as the real floor is not ready (src/render/ready.js)
const KEY = 'vec3 kF=step(.5,diffuseColor.rgb);float lF=kF.r*kF.g*kF.b,tF=kF.r*kF.g*(1.-kF.b);kF*=1.-lF-tF;diffuseColor.rgb=lF*vec3(.15,.18,.06)+tF*vec3(.15,.14,.12)+kF.r*vec3(.27,.12,.08)+kF.g*vec3(.4,.37,.32)+kF.b*vec3(.13,.07,.04)+(1.-max(max(kF.r,kF.g),max(kF.b,lF+tF)))*vec3(.34,.29,.22);';
export const floorMat = (map, o) => Object.assign(surface('park floor', 0xffffff, `vec3 z=c;vec2 p=P.xz;vec3 e=max(fwidth(z)*.6,vec3(.02)),k=smoothstep(vec3(.5)-e,vec3(.5)+e,z);float lawn=k.r*k.g*k.b,tar=k.r*k.g*(1.-k.b);k*=1.-lawn-tar;
float a=fbm(p*.31),b=fbm(p*1.55),g=mix(.5,vn(p*63.),near),d=fbm(p*vec2(.12,.5)+3.),brush=fbm(mat2(.6,-.8,.8,.6)*p*vec2(.55,3.1));
// poured concrete: big fields with long sawn joints, each a little different, streaks left by water, a few fine cracks, the darker rim along the joints
vec2 q=mat2(.914,-.407,.407,.914)*p/vec2(4.6,3.8),f=fract(q),id=floor(q);float n=h21(id+5.),j=max(line(q.x,.0022),line(q.y,.0026)),rim=1.-smoothstep(0.,.045,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
float w=(f.x-.5)*(n-.5)*1.7+.22*vn(p*1.2+id*7.)+.05*vn(p*7.),crack=step(.84,n)*near*(1.-smoothstep(.0005,.0018,abs(w+.02))),stain=smoothstep(.54,.8,a),spot=smoothstep(.64,.8,b),wash=smoothstep(.42,.75,brush);
vec3 sand=mix(${glsl('#cba27c')},${glsl('#dcbd98')},.4+.35*wash)*(.95+.08*n)*(.9+.18*b)*(.94+.12*g),pale=${glsl('#c4bdb0')}*(.95+.08*n)*(.9+.18*b)*(.94+.12*g);float dirt=(1.-.2*stain)*(1.-.13*spot)*(1.-.08*rim)*(1.-.62*j)*(1.-.4*crack);sand*=dirt;pale*=mix(1.,dirt,.85);
// slate pavers, 40 by 10 cm, each row pushed along by another step
vec2 s=mat2(.94,.342,-.342,.94)*p/vec2(.405,.102);s.x+=h21(vec2(floor(s.y),2.));vec2 t=fract(s),i=floor(s),v=fwidth(s);float fine=clamp(1.25-v.y*1.1,0.,1.),m=h21(i),gap=max(smoothstep(.5-.016-v.x*.5,.5-.008+v.x*.2,abs(t.x-.5)),smoothstep(.5-.05-v.y*.5,.5-.025+v.y*.2,abs(t.y-.5)))*fine;vec3 set_=mix(${glsl('#66645f')},${glsl('#85827b')},mix(.5,m,fine))*(.84+.3*b)*(.9+.2*g)*(1.-.42*gap)*(1.-.2*stain);
// shredded bark: three layers of chips, each chip turned its own way
vec3 bark=vec3(0.);if(k.b>.002){float hi=.35+.25*b;for(int l=0;l<3;l++){vec2 u=p*(11.+4.5*float(l))+vec2(7.3,3.1)*float(l),o=floor(u);u=fract(u)-.5;float r=h21(o+float(l)*13.),A=r*6.283;u=mat2(cos(A),-sin(A),sin(A),cos(A))*u;float in_=smoothstep(.46,.4,abs(u.x))*smoothstep(.19,.12,abs(u.y)+.07*h21(o+3.)+.05*vn(p*90.));hi=mix(hi,(.38+.5*h21(o+9.))*(1.-.35*smoothstep(0.,.14,u.y)),in_);}hi=mix(.58,hi*(.8+.4*vn(p*70.)),near);bark=mix(${glsl('#4b4038')},${glsl('#948373')},hi*hi)*(.62+.6*b);}
// asphalt: grains, paler where wheels and feet go, sealed cracks, patches laid later
vec3 pitch=vec3(0.);if(tar>.002){vec2 y=p/7.3,o=floor(y);float r=h21(o+21.),grain=mix(.5,vn(p*110.),near),in_=step(.72,r)*step(abs(fract(y.x)-.5),.24+.1*r)*step(abs(fract(y.y)-.5),.2),c1=abs(fbm(p*.13+9.)-.5),seal=1.-smoothstep(.0009,.0016+.12*fwidth(p.x),c1);pitch=mix(${glsl('#6b6864')},${glsl('#827d75')},smoothstep(.35,.7,a))*(.84+.3*grain)*(.92+.16*b)*(1.-.25*in_)*(1.-.3*seal*smoothstep(.45,.55,fbm(p*.21+4.)));}
// mown grass: warm and cool patches, thin places where the soil shows, blades that lie two ways
vec3 turf=vec3(0.);if(lawn>.002){float y=mix(.5,vn(mat2(.8,-.6,.6,.8)*p*vec2(120.,34.)),near),u=mix(.5,vn(mat2(.5,.866,-.866,.5)*p*vec2(30.,96.)),near);turf=mix(${glsl('#4b5c28')},${glsl('#787c3b')},clamp(.12+.62*a+.5*(b-.5),0.,1.))*(.55+.5*y+.42*u);turf=mix(turf,${glsl('#77654a')}*(.7+.5*y),.55*smoothstep(.66,.8,fbm(p*.9+21.)));}
c=mix(mix(sand,pale,k.g),set_,k.r);
// what the wind leaves on the paving: crumbs and a film of soil beside a bed, single dry leaves
float bed=textureLod(map,vMapUv,4.5).b*(1.-k.b),crumb=step(.8-.42*bed,vn(p*41.))*step(.45,vn(p*17.))*near*step(.03,bed);c*=1.-.24*smoothstep(0.,.5,bed)*(.6+.8*b);c=mix(c,${glsl('#5b4a3e')},crumb*.75);
if(near>.02){vec2 u=p/1.25,o=floor(u);u=fract(u)-.5;float r=h21(o+31.),A=r*40.;u+=.34*vec2(sin(A),cos(A*1.7));u=mat2(cos(A),-sin(A),sin(A),cos(A))*u*1.25;float l=step(length(u*vec2(1.,2.1)),.036+.014*r)*step(.52-.42*bed,h21(o+77.))*near;c=mix(c,mix(${glsl('#7a5230')},${glsl('#a98a4a')},h21(o+5.))*(1.-.35*step(abs(u.y),.0025)),l*(1.-k.b));}
c=c*(1.-lawn-tar)*(1.-k.b)+bark*k.b+turf*lawn+pitch*tar;h=mix(-.003*j,-.004*gap+.0012*m*fine,k.r);rough=mix(.93-.14*stain-.05*spot,.8+.12*m,k.r);rough=mix(rough,.97,clamp(k.b+lawn,0.,1.));`, { map, name: 'nocollide', ...o }), { key_: KEY });
// one floor everywhere: its picture is a single dot
export const only = (r, g, b, o) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return floorMat(t, o); };

// skins that follow the ground, a centimetre and a half over it. `y`: its height. In small steps, so that no frame waits
export function* lay(outlines, mat, y, name) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const l of outlines) for (const [x, z] of l) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } x0 = Math.floor(x0) - 1; z0 = Math.floor(z0) - 1; const nx = Math.ceil(x1) - x0 + 3, nz = Math.ceil(z1) - z0 + 3, h = new Float32Array(nx * nz), out = sheet();
  for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) { h[i] = y(x0 + k, z0 + j) + .015; if (i % 2500 === 2499) yield; }
  let n = 0; for (const l of outlines) { const T = THREE.ShapeUtils.triangulateShape(l.map(([x, z]) => new THREE.Vector2(x, z)), []); yield; for (const f of T) { drape({ g: { x0, z0, cell: 1, nx }, h }, f.map(i => l[i]), () => [], out); if (++n % 110 === 0) yield; } } yield;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out.nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.pos.length / 3 * 2), 2)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = name; return m;
}
// a bed's edge as a rake leaves it, no straight cut
export const raked = (l, k = .16) => { const out = []; l.forEach(([a, b], i) => { const [c, d] = l[(i + 1) % l.length], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / .45)); for (let j = 0; j < n; j++) { const x = a + (c - a) * j / n, z = b + (d - b) * j / n; out.push([x + k * Math.sin(x * 5.1 + z * 3.7) * Math.sin(z * 7.3), z + k * Math.sin(z * 4.7 - x * 6.1) * Math.cos(x * 8.9)]); } }); return out; };
// Soft dark where a wall meets the ground: strips beside its foot and a lower one up its face. `add(line, w, y, up)`: the wall's middle line, its thickness, the ground's height, how high the wall is.
export class Foot {
  P = []; U = []; D = []; L = [];
  add(...a) { this.L.push(a); }      // worked out later, in small steps
  tri(a, b, c, n, u, d) { const e = b.map((v, i) => v - a[i]), f = c.map((v, i) => v - a[i]), x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = x[0] * n[0] + x[1] * n[1] + x[2] * n[2] < 0 ? [[a, u[0]], [c, u[2]], [b, u[1]]] : [[a, u[0]], [b, u[1]], [c, u[2]]]; for (const [p, v] of l) { this.P.push(...p); this.U.push(v, 0); this.D.push(d); } }
  *grow() { let n = 0; for (const a of this.L) { this.one(...a); if ((n += a[0].length) > 45) { n = 0; yield; } } }
  one(l, w, y, up = 1, dark = .62, reach = .6) {
    const N = l.map((_, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / n, (b[0] - a[0]) / n]; }), r = Math.min(reach, .25 + up * .4), f = Math.min(.42, up * .7);      // the same bends as the wall's own skin
    for (const s of [-1, 1]) { const at = (i, o) => { const p = l[i][0] + N[i][0] * s * (w / 2 + o), q = l[i][1] + N[i][1] * s * (w / 2 + o); return [p, y(p, q) + .035, q]; }, lift = (i, e) => { const p = at(i, .004); p[1] += e - .03; return p; };
      for (let i = 1; i < l.length; i++) { const k = i - 1, A = at(k, 0), B = at(i, 0), C = at(i, r), D = at(k, r), E = lift(k, 0), F = lift(i, 0), I = lift(i, f), J = lift(k, f), n = [N[i][0] * s, 0, N[i][1] * s];
        this.tri(A, B, C, [0, 1, 0], [0, 0, 1], dark); this.tri(A, C, D, [0, 1, 0], [0, 1, 1], dark); this.tri(E, F, I, n, [0, 0, 1], dark * .7); this.tri(E, I, J, n, [0, 1, 1], dark * .7); } } }
  mesh() { const m = contact([], 0), g = new THREE.BufferGeometry(); for (const [k, q, n] of [['position', this.P, 3], ['uv', this.U, 2], ['dark', this.D, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(q, n)); m.geometry.dispose(); m.geometry = g; m.name = 'shade at the walls'; return m; }
}
