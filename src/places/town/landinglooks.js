import * as THREE from 'three';
import noise from '../../render/noise.glsl.js';
import { looks } from './outer.js';

// What Huntsville Landing is made of: painted brick with its courses, lapped boards, shingles, worn paint. All of it is worked out in the shader, in metres, with a relief that the sun
// catches; near the ground the walls are stained, so they need to know where the ground is: a small picture of its height.
const G = { uG: { value: null }, uGB: { value: new THREE.Vector4(-1490, 785, 200, 340) } };
export function layGround(terrain) { const N = 160, px = new Uint16Array(N * N), b = G.uGB.value; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) px[j * N + i] = THREE.DataUtils.toHalfFloat(terrain.heightAt(b.x + (i + .5) / N * b.z, b.y + (j + .5) / N * b.w)); const t = new THREE.DataTexture(px, N, N, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; G.uG.value = t; }

// `code` changes diffuseColor and may set `bh`, how far the surface stands out in metres, and `rough`. vW: metres along and up the wall, vP: the place in the world.
export function worn(color, code, { dirt = 1, streak = .14, ...o } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: .85, side: THREE.DoubleSide, ...o }); m.defines = { ...m.defines, USE_UV: '' };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, G); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=uv;vP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vW;varying vec3 vP;uniform sampler2D uG;uniform vec4 uGB;${noise}`).replace('#include <color_fragment>', `float bh=0.,rough=1.;{${code}}
{float gy=vP.y-texture2D(uG,(vP.xz-uGB.xy)/uGB.zw).r,w=fbm(vP.xz*2.1+vP.y*1.3),low=smoothstep(.62,.02,gy+(w-.45)*.8)*${dirt.toFixed(2)};diffuseColor.rgb*=mix(vec3(1.),vec3(.6,.51,.38),low*.75);
float drip=smoothstep(.5,.85,vn(vec2(vP.x*2.6+vP.z*2.6,vP.y*.22)))*(.4+.6*vn(vec2(vP.x*9.+vP.z*9.,vP.y*.6)));diffuseColor.rgb*=1.-${streak.toFixed(2)}*drip;}`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness*rough;')
    .replace('#include <normal_fragment_maps>', '{vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition);vec3 r1=cross(Y,normal),r2=cross(normal,X);float D=dot(X,r1)*faceDirection;vec3 gr=sign(D)*(dFdx(bh)*r1+dFdy(bh)*r2);normal=normalize(abs(D)*normal-gr);}'); };
  m.customProgramCacheKey = () => 'worn' + code + dirt + streak; return m;
}
// Painted brick: the paint runs over the joints, so they show as a dent more than as a colour.
const brick = (c, d, v) => worn(c, `vec2 q=vec2(vW.x/.215+.5*mod(floor(vW.y/.077),2.),vW.y/.077),f=fract(q),e=min(f,1.-f)*vec2(.215,.077);float fd=clamp(1.2-fwidth(q.y)*1.5,0.,1.),id=h21(floor(q)),j=1.-smoothstep(.003,.011,min(e.x,e.y));diffuseColor.rgb*=(1.+${v}*fd*(id-.5))*(.93+.14*fbm(vW*.6))*(1.-${d}*mix(.22,j,fd));diffuseColor.rgb*=1.-.1*fd*step(.93,h21(floor(q)+7.));bh=clamp(1.15-fwidth(q.y)*4.,0.,1.)*(-.006*j+.0035*(id-.5)*(1.-j)+.0014*vn(vW*70.));`);
// Boards laid over one another: a dark line of shadow under each edge, a faint grain, ends that meet now and then.
const boards = (c, w, d = .5) => worn(c, `float y=vW.y/${w},f=fract(y),w=fwidth(y),k=clamp(1.25-w*2.,0.,1.),kb=clamp(1.15-w*6.,0.,1.),n=floor(y),cut=step(.996,fract(vW.x/3.66+h21(vec2(n,3.))));diffuseColor.rgb*=(.95+.1*fbm(vec2(vW.x*.8,vW.y*2.)))*(1.+.05*(h21(vec2(n,9.))-.5))*(1.-${d}*k*(.1/(.1+w))*smoothstep(.9-w*1.3,.985,f)-.22*kb*cut*step(.55,h21(vec2(n,floor(vW.x/3.66)))))*(1.-.04*k*vn(vec2(vW.x*7.,vW.y*160.)))*(1.-.05*(1.-k));bh=kb*(.009*(1.-f)*smoothstep(0.,.09,f)+.0005*vn(vec2(vW.x*8.,vW.y*90.)));`);
const shingles = c => worn(c, 'float r=vW.y/.143,n=floor(r),s=vW.x/.31+.5*mod(n,2.)+.2*h21(vec2(n,1.));vec2 id=vec2(floor(s),n);float fy=fract(r),fx=fract(s),fd=clamp(1.25-fwidth(r)*1.3,0.,1.),t=h21(id);diffuseColor.rgb*=mix(1.,.72+.5*t,fd)*(.8+.4*fbm(vW*.33))*(1.-.42*fd*smoothstep(.86,.99,fy))*(1.-.3*fd*smoothstep(.95,.99,fx))*(.9+.2*fd*vn(vW*150.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.13,.115),.45*smoothstep(.52,.8,fbm(vec2(vW.x*.7,vW.y*.12))));bh=clamp(1.15-fwidth(r)*5.,0.,1.)*.005*(1.-fy)*smoothstep(0.,.12,fy);', { dirt: 0, streak: 0, roughness: 1 });
const paint = (c, o) => worn(c, 'diffuseColor.rgb*=.93+.14*fbm(vP.xz*1.7+vP.y*2.3);', o);

export function materials() {
  const no = { name: 'nocollide' }, S = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .8, side: THREE.DoubleSide, ...o }), N = m => Object.assign(m, no);
  const glass = (code, o) => N(worn(0xffffff, code, { dirt: 0, streak: 0, roughness: .1, envMapIntensity: 1, ...o }));
  return Object.assign(looks(), {
    white_: brick(0xcfc8b8, '.22', '.05'), slate: brick(0x525754, '.34', '.13'), pale: boards(0xbab4a5, .27), blue: boards(0x66787d, .2), deep: boards(0x4b585c, .17), ash: boards(0x605f58, .17), shingle: shingles(0x584d44), tan_: shingles(0x80695a), grey_: shingles(0x6d6f72),
    // windows: dark rooms, blinds, curtains; the light of the sky lies on all of them
    pane: glass('diffuseColor.rgb=vec3(.017,.02,.022)*(.6+.9*vn(vW*1.3));', { metalness: .35 }), blind: glass('float y=vW.y/.05,k=clamp(1.2-fwidth(y)*1.6,0.,1.),f=fract(y);diffuseColor.rgb=vec3(.31,.33,.31)*(.86+.2*vn(vW*vec2(.9,2.)))*(1.-.45*k*smoothstep(.62,.95,f));bh=0.;', { roughness: .16 }), veil: glass('float f=sin(vW.x*46.+3.*vn(vec2(vW.x*3.,0.)))*.5+.5;diffuseColor.rgb=vec3(.24,.25,.24)*(.6+.42*f)*(.75+.35*vn(vW*vec2(1.1,.7)));', { roughness: .16 }),
    trim: N(paint(0xcfccc2, { dirt: .5, roughness: .62 })), cream: N(paint(0xb3aa96, { dirt: .6, roughness: .7 })), black: S(0x17181a, { roughness: .6, ...no }), cloth: N(worn(0x131416, 'float f=vn(vW*vec2(9.,30.));diffuseColor.rgb*=.8+.35*f+.35*smoothstep(.55,.8,fbm(vP.xz*3.));bh=.002*vn(vW*vec2(400.,400.));', { dirt: 0, streak: 0, roughness: 1 })), gutter: N(paint(0x373937, { dirt: .5, roughness: .55 })),
    door: N(leafed(0x5a7580)), beige: N(leafed(0xa89f8d)), dusk: N(leafed(0x3b3634)), glow: S(0xefe6cf, { emissive: 0xffdc9c, emissiveIntensity: .45, roughness: .4, ...no }), red: N(paint(0x8f1719, { dirt: 0, roughness: .45 })), vent: S(0x24272a, { roughness: .9, ...no }),
    soffit: paint(0xa9a69b, { dirt: 0, streak: .05 }), ceil: paint(0xbab8ad, { dirt: 0, streak: .05 }), iron: N(paint(0x343836, { dirt: .4, roughness: .55 })), steel: paint(0x414442, { dirt: .3, roughness: .6 }), tread: N(worn(0x4a4f50, 'float e=fbm(vP.xz*5.);diffuseColor.rgb*=.7+.6*e;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.17,.13),.4*smoothstep(.5,.7,e));bh=.002*vn(vP.xz*90.);', { roughness: .9 })), slab: paint(0xb9b5a8, { dirt: 0, streak: .25 }),
    pad: worn(0x827b6c, 'float n=vn(vP.xz*55.+vP.y*40.),w=fbm(vP.xz*.9+vP.y);diffuseColor.rgb*=(.72+.4*w)*(.86+.28*n);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.1,.065),.45*smoothstep(.5,.72,fbm(vP.xz*2.2+9.)));bh=.0022*n;', { dirt: .4, roughness: .97 }),
    cover: paint(0x7d8284, { roughness: .6, metalness: .3 }), wood: planks(0x442d21, .14), panel: planks(0x8b8f86, .3), cabinet: paint(0x6f8088, { roughness: .5 }), green: paint(0x33503c, { roughness: .5 }), fence: planks(0x64594b, .14), hut: boards(0xaeb1ae, .14), wall: new THREE.MeshBasicMaterial({ visible: false }), water: S(0x2a8f97, { roughness: .06, metalness: .1, ...no }), mesh: S(0x1b1c1e, { roughness: .6, transparent: true, opacity: .4, depthWrite: false, ...no }), zinc: N(paint(0x827f77, { dirt: .5, roughness: .5, metalness: .4 }))
  });
}
// a door of six panels; its uv run from 0 to 1
const leafed = c => worn(c, 'vec2 p=vec2(vW.x*2.,vW.y<.42?vW.y/.42:vW.y<.8?(vW.y-.42)/.38:(vW.y-.8)/.2),f=fract(p),h=vec2(.46,vW.y<.8?.8:.44),e=min(f,1.-f)*h;float d=min(e.x,e.y),r=smoothstep(.07,.085,d)-smoothstep(.1,.115,d);diffuseColor.rgb*=(.94+.12*fbm(vP.xz*2.+vP.y*2.))*(1.-.24*r);bh=-.006*r;', { dirt: .6, roughness: .55 });
const planks = (c, w) => worn(c, `float x=vW.x/${w},f=fract(x),id=h21(vec2(floor(x),4.)),k=clamp(1.2-fwidth(x)*1.6,0.,1.);diffuseColor.rgb*=mix(1.,.7+.6*id,k)*(.75+.5*vn(vec2(vW.x*60.,vW.y*2.)))*(1.-.65*k*smoothstep(.9,.99,f));bh=k*(-.01*smoothstep(.88,.99,f)+.0015*vn(vec2(vW.x*90.,vW.y*3.)));`, { roughness: 1 });

// The small pieces every building here shares, on a side `f` of the kit for small things.
export function pieces(K, M) {
  const card = (f, m, s0, s1, y0, y1, o, u) => K.quad(m, [f.at(s0, y0, o), f.at(s1, y0, o), f.at(s1, y1, o), f.at(s0, y1, o)], u || [[0, 0], [1, 0], [1, 1], [0, 1]]), deep = .085;
  // the four sides of an opening, from the wall in to what fills it
  const cheeks = (f, m, a, b, y0, y1, o) => { const q = (s, t) => [f.at(s, y0, o - deep), f.at(s, y0, o), f.at(s, y1, o), f.at(s, y1, o - deep)]; K.quad(m, q(a)); K.quad(m, q(b)); for (const y of [y0, y1]) K.quad(m, [f.at(a, y, o - deep), f.at(b, y, o - deep), f.at(b, y, o), f.at(a, y, o)], [[0, 0], [1, 0], [1, .1], [0, .1]]); };
  // A sliding window in a hole of the wall: `n` lights, what hangs behind them taken from where it stands, `pale`: with a broad white frame.
  const win = (f, s0, s1, y0, y1, o, { n = 2, pale = false, seed = s0 * 7.3 + y0 * 3.1 } = {}) => { const w = s1 - s0, r = Math.abs(Math.sin(seed * 12.9898) * 43758.5) % 1, F = M.trim, X = n === 3 ? [0, .24, .78, 1] : n === 2 ? [0, .5, 1] : [0, 1], back = o - deep, h = y1 - y0; cheeks(f, F, s0, s1, y0, y1, o);
    for (let i = 1; i < X.length; i++) { const a = s0 + w * X[i - 1], b = s0 + w * X[i], side = n === 3 && i !== 2, hang = side ? M.pane : r < .42 ? M.blind : r < .72 ? M.veil : M.pane, up = hang === M.blind && r < .16 ? y0 + h * (.25 + r) : y0; K.quad(hang, [f.at(a, up, back), f.at(b, up, back), f.at(b, y1, back), f.at(a, y1, back)], [[a, up], [b, up], [b, y1], [a, y1]]); if (up > y0) K.quad(M.pane, [f.at(a, y0, back), f.at(b, y0, back), f.at(b, up, back), f.at(a, up, back)], [[a, y0], [b, y0], [b, up], [a, up]]); f.box(M.zinc, i < X.length - 1 ? b : s1 - .02, y0, back + .025, .04, h, .04); }
    f.box(M.zinc, s0 + .02, y0, back + .025, .04, h, .04); for (const y of [y0, y1 - .04]) f.box(M.zinc, (s0 + s1) / 2, y, back + .025, w, .04, .04); const t = pale ? .09 : .04, k = pale ? .035 : .015; for (const s of [s0 - t / 2, s1 + t / 2]) f.box(F, s, y0 - t, o + k / 2, t, h + 2 * t, k + .02); f.box(F, (s0 + s1) / 2, y1, o + k / 2, w + 2 * t, t, k + .02); f.box(F, (s0 + s1) / 2, y0 - .06, o + .03, w + 2 * t, .06, .1); };
  const door = (f, s, y, o, m) => { cheeks(f, M.cream, s - .46, s + .46, y, y + 2.05, o); card(f, m, s - .46, s + .46, y + .02, y + 2.05, o - deep); for (const e of [-1, 1]) f.box(M.cream, s + e * .52, y, o + .015, .12, 2.17, .05); f.box(M.cream, s, y + 2.05, o + .015, 1.16, .12, .05); f.box(M.zinc, s, y, o + .02, .94, .025, .2); f.box(M.zinc, s + .37, y + .95, o - deep + .03, .05, .07, .07); f.box(M.zinc, s + .37, y + 1.12, o - deep + .02, .05, .06, .04); };
  const lamp = (f, s, y, o) => { f.box(M.glow, s, y, o + .08, .17, .24, .1); for (const e of [-.035, .05, .12, .19, .24]) f.box(M.cream, s, y + e, o + .08, .195, .022, .125); f.box(M.cream, s, y - .02, o + .015, .16, .28, .03); };
  const box = (f, s, y, o) => { f.box(M.red, s, y, o + .015, .27, .72, .03); for (const e of [-1, 1]) f.box(M.red, s + e * .125, y, o + .1, .02, .72, .18); for (const h of [0, .7]) f.box(M.red, s, y + h, o + .1, .27, .02, .18); K.tube(M.red, ...(p => [p[0], p[1], p[2]])(f.at(s, y + .06, o + .1)), .062, .062, .44, 10); K.tube(M.black, ...(p => [p[0], p[1], p[2]])(f.at(s, y + .5, o + .1)), .02, .02, .08, 6); };
  return { card, win, door, lamp, box };
}
