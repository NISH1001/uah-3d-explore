// Light and surfaces inside the University Fitness Center. The light in every cubic metre was worked out beforehand (tools/light_ufc.py): how much daylight
// and how much lamplight comes from above and from below. A small picture holds it, so walls, floors and machines are bright by the glass and dim under the deck at no cost.
import * as THREE from 'three';
import noise from './noise.glsl.js';

export const AIR = { x: 637, y: 5.5, z: -407, nx: 102, ny: 16, nz: 87 };      // one cell is a cubic metre
const N = AIR, start = new THREE.Data3DTexture(new Uint8Array([165, 120, 130, 90]), 1, 1, 1); start.needsUpdate = true;
export const light = { uAir: { value: start }, uDay: { value: new THREE.Color(1, 1, 1) }, uLamp: { value: new THREE.Color(1, .93, .82) } };
export async function loadAir(url = 'data/ufc_light.png') {
  const im = new Image(); im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(im, 0, 0); const d = q.getImageData(0, 0, c.width, c.height).data, out = new Uint8Array(N.nx * N.ny * N.nz * 4);
  // four grey pictures side by side, the layers of each below one another
  for (let k = 0; k < 4; k++) for (let y = 0; y < N.ny; y++) for (let z = 0; z < N.nz; z++) for (let x = 0; x < N.nx; x++) out[((y * N.nz + z) * N.nx + x) * 4 + k] = d[((y * N.nz + z) * c.width + k * N.nx + x) * 4];
  const t = new THREE.Data3DTexture(out, N.nx, N.nz, N.ny); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; light.uAir.value = t;
}
// Which hour it is outside, and how the picture is exposed; lamps look the same at any hour.
const DAY = [[1, .97, .92], [1, .78, .52], [.16, .18, .28]], glows = [];
export function hour(time, exposure) { const g = .5 / exposure; light.uDay.value.setRGB(...DAY[time] || DAY[0]).multiplyScalar(g * .98); light.uLamp.value.setRGB(1, .93, .82).multiplyScalar(g * 1.25); for (const m of glows) if (m.userData.day) m.color.copy(light.uDay.value).multiplyScalar(m.userData.s); else m.color.setScalar(m.userData.s * g); }

const HEAD = `uniform highp sampler3D uAir;uniform vec3 uDay,uLamp;varying vec3 vP;${noise}
vec3 roomLight(vec3 p,vec3 n){vec3 q=(p+n*.55-vec3(${N.x}.,${N.y},${N.z}.))/vec3(${N.nx}.,${N.ny}.,${N.nz}.);vec4 a=texture(uAir,q.xzy);a*=a*1.6;float u=.5+.5*n.y;return uDay*mix(a.g,a.r,u)+uLamp*mix(a.a,a.b,u);}`;
// code: works on `col` from `w` (metres along the surface), `px` (how large a dot of the screen is there) and `vP`; it may change `rough`. bump: slope along x and z of a floor.
export function indoor(m, code = '', o = {}) {
  m.name = 'nocollide'; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, light);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvP=(modelMatrix*q).xyz;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}`)
      .replace('#include <roughnessmap_fragment>', `vec3 wn=inverseTransformDirection(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),viewMatrix),an=abs(wn);vec2 w=an.y>.6?vP.xz:an.x>an.z?vP.zy:vP.xy;float px=max(length(fwidth(vP)),.0005),rough=roughness,wet=1.;vec3 col=diffuseColor.rgb;${code}\ndiffuseColor.rgb=col;float roughnessFactor=rough;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.bump ? `{vec2 slope=vec2(0.);${o.bump}\nnormal=normalize(normal-mat3(viewMatrix)*vec3(slope.x,0.,slope.y));}` : ''}`)
      .replace('#include <opaque_fragment>', `vec3 N_=inverseTransformDirection(normal,viewMatrix),L_=roomLight(vP,N_)*${(o.gain ?? 1).toFixed(2)};float lum=dot(L_,vec3(.33));outgoingLight=diffuseColor.rgb*(1.-metalnessFactor*.6)*L_+mix(vec3(dot(reflectedLight.indirectSpecular,vec3(.33))),reflectedLight.indirectSpecular,.25)*vec3(1.,.98,.95)*min(1.4,lum*${(o.sheen ?? 1.1).toFixed(2)})*wet+totalEmissiveRadiance;
${o.lamps ? shine(o.lamps) : ''}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'indoor' + code + (o.bump || '') + (o.lamps ? JSON.stringify(o.lamps) : '') + (o.sheen ?? '') + (o.gain ?? ''); return m;
}
// Rows of ceiling lights seen again in a waxed floor: height, first lamp, steps, how many, half sizes, strength.
const shine = l => l.map(([y, x0, z0, dx, dz, nx, nz, hx, hz, k]) => `{vec3 r=reflect(normalize(vP-cameraPosition),N_);if(r.y>.02){float t=(${y.toFixed(2)}-vP.y)/r.y;vec2 h=vP.xz+r.xz*t,c=vec2(${x0.toFixed(2)},${z0.toFixed(2)}),d=vec2(${dx.toFixed(2)},${dz.toFixed(2)});vec2 i=clamp(floor((h-c)/d+.5),vec2(0.),vec2(${nx - 1}.,${nz - 1}.)),e=abs(h-c-i*d)-vec2(${hx.toFixed(2)},${hz.toFixed(2)});float b=.05+.045*t,f=1.-r.y;outgoingLight+=uLamp*${k.toFixed(2)}*wet*(.06+.94*f*f*f)*(1.-smoothstep(-b,b,e.x))*(1.-smoothstep(-b,b,e.y));}}`).join('');

const std = (o, code, p) => indoor(new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide, ...o }), code, p), glow = (s, o, day) => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, name: 'nocollide', ...o }); m.userData.s = s; m.userData.day = day; glows.push(m); return m; }, F = v => v.toFixed(4);
// fades to its middle colour before its pattern gets finer than a dot of the screen
const seen = n => `clamp(1.-px*${n.toFixed(1)},0.,1.)`;
// the kinds of painted surface; the colour comes with the corners
export const kinds = () => ({
  flat: std({ vertexColors: true, roughness: .82 }, `col*=1.+${seen(90)}*.07*(vn(w*230.)-.5)+.05*(fbm(w*.9)-.47);`, { sheen: .7 }),
  gloss: std({ vertexColors: true, roughness: .42, metalness: .25 }, `col*=1.+.06*(fbm(w*5.)-.47);`),
  steel: std({ vertexColors: true, roughness: .33, metalness: .85 }, `float s_=vn(vec2(w.x*3.,w.y*420.))-.5;col*=1.+${seen(60)}*.18*s_;rough+=.08*s_;`, { sheen: .75 }),
  vinyl: std({ vertexColors: true, roughness: .46 }, `float g_=vn(w*380.)*${seen(150)};col*=.9+.2*g_;rough+=.12*g_;`, { sheen: 1.2 }),
  wood: std({ vertexColors: true, roughness: .5 }, `float a_=fbm(vec2(w.x*34.,w.y*1.7+fbm(w*2.)*1.2)),b_=vn(vec2(w.x*260.,w.y*9.))*${seen(110)};col*=.72+.42*a_+.12*b_;`),
  glow: glow(3.1), add: glow(1.6, { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide }), milk: glow(1.5, { side: THREE.FrontSide }, true),
  shade: new THREE.MeshBasicMaterial({ vertexColors: true, name: 'nocollide', transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
  glass: std({ vertexColors: true, roughness: .05, metalness: .1, transparent: true, opacity: .1, depthWrite: false }, '', { sheen: 2.2 }),
});

// Floors and other large surfaces.
const tiles = (s, gap) => `vec2 q_=t_/${F(s)},f_=abs(fract(q_)-.5)*${F(s)};float e_=max(f_.x,f_.y),j_=smoothstep(${F(s / 2 - gap)}-px,${F(s / 2 - gap)}+px*.5,e_)*min(1.,${F(gap * 3)}/px),id_=mix(.5,h21(floor(q_)),${seen(4)});`;
export const surfaces = () => ({
  // beige tiles, laid straight along the ways and at an angle in the fields between them, some fields lighter
  tile: std({ color: 0xffffff, roughness: .5 }, `vec2 t_=vP.xz-vec2(645.1,-386.6);float in_=0.,pale=0.;{vec2 a=abs(vP.xz-vec2(648.6,-363.5))-vec2(2.5,9.8);if(max(a.x,a.y)<0.)in_=1.;a=abs(vP.xz-vec2(655.4,-380.4))-vec2(9.2,2.9);if(max(a.x,a.y)<0.)in_=1.;vec2 c[4]=vec2[4](vec2(649.2,-380.4),vec2(659.6,-380.4),vec2(648.6,-367.6),vec2(648.6,-358.4));for(int i=0;i<4;i++){vec2 d=abs(vP.xz-c[i]);if(d.x+d.y<2.45)pale=1.;}}if(in_>.5)t_=mat2(.7071,.7071,-.7071,.7071)*t_;${tiles(.318, .0035)}
col=mix(vec3(.37,.295,.225),vec3(.49,.41,.32),pale)*(.9+.17*id_)*(.86+.28*fbm(w*3.1+id_*30.));col*=1.+.1*(vn(w*90.)-.5)*${seen(30)};col=mix(col,vec3(.12,.10,.085),j_*.8);rough=.42+.3*fbm(w*2.)+.4*j_;`, { sheen: .8 }),
  // multi-coloured slate-like tiles of the back corridor and changing rooms
  slate: std({ color: 0xffffff, roughness: .42 }, `vec2 t_=vP.xz;${tiles(.152, .002)}float s_=fbm(w*7.+floor(q_)*3.1),h_=h21(floor(q_)+7.);vec3 a_=mix(vec3(.115,.11,.108),vec3(.19,.135,.10),step(.55,h_));a_=mix(a_,vec3(.10,.125,.145),step(.78,h_));col=mix(vec3(.13,.118,.11),a_,${seen(5)})*(.6+.85*s_);col=mix(col,vec3(.2,.19,.175),j_*.7);rough=.34+.3*s_+.3*j_;`, { sheen: 1, lamps: [[8.95, 656.6, -355.93, 3.05, 1, 6, 1, .3, .6, 1.1]] }),
  // black rubber with flecks and grey wear where people walk; joints between the mats
  rubber: std({ color: 0xffffff, roughness: .8 }, `vec2 t_=vP.xz-vec2(645.6,-406.);${tiles(1.22, .002)}float f1=step(.972,h21(floor(w*170.)))*${seen(130)},wear=fbm(w*.55)*fbm(w*2.3+9.);col=vec3(.027,.028,.031)*(1.+.9*wear)+vec3(.13,.14,.16)*f1+vec3(.035,.034,.032)*smoothstep(.16,.42,wear);col*=1.-.5*j_;rough=.72+.2*wear;`, { sheen: .9 }),
  // studded rubber upstairs, waxed
  stud: std({ color: 0xffffff, roughness: .4 }, `float w_=fbm(w*1.1);col=vec3(.022,.024,.031)*(.85+.45*w_);{vec2 d=abs(fract(w/.029)-.5);col*=1.+.35*(1.-smoothstep(.22,.3,length(d)))*${seen(45)};}rough=.3+.32*w_;wet=.75+.4*fbm(w*3.);`, { sheen: .6, bump: 'vec2 d=(fract(vP.xz/.029)-.5);float r_=length(d);slope=d/max(r_,.01)*smoothstep(.16,.26,r_)*(1.-smoothstep(.3,.4,r_))*.18*clamp(1.-length(fwidth(vP))*45.,0.,1.);', lamps: [[13.28, 670.8, -372.6, 1, 2.44, 1, 7, .3, .6, .9], [13.28, 665.8, -385.3, 2.44, 2.74, 3, 5, .6, .3, .9]] }),
  mats: std({ color: 0xffffff, roughness: .86 }, `vec2 t_=vP.xz-vec2(666.8,-383.6);${tiles(.61, .003)}float f1=step(.965,h21(floor(w*150.)))*${seen(120)};col=vec3(.042,.043,.046)*(.9+.25*id_)*(.8+.5*fbm(w*1.6))+vec3(.09)*f1;col*=1.-.45*j_;`, { sheen: .7 }),
  // maple boards of the courts
  maple: std({ color: 0xffffff, roughness: .3 }, `vec2 q=vec2(vP.z/.057,vP.x/1.5);q.y+=h21(vec2(floor(q.x),4.));vec2 f=fract(q);float k=${seen(12)},id=mix(.5,h21(floor(q)),k);col=mix(vec3(.60,.41,.23),vec3(.74,.55,.35),id)*(.86+.24*fbm(vec2(vP.x*3.,vP.z*60.+id*30.)));col*=1.-.4*k*max(step(.955,f.x),step(.997,f.y));rough=.24+.12*id;`, { sheen: 1.1 }),
  // the darker plank floor of the locker room
  plank: std({ color: 0xffffff, roughness: .5 }, `vec2 q=vec2(vP.x/.15,vP.z/1.2);q.y+=h21(vec2(floor(q.x),4.));vec2 f=fract(q);float k=${seen(5)},id=mix(.5,h21(floor(q)),k);col=mix(vec3(.13,.07,.045),vec3(.24,.14,.09),id)*(.6+.8*fbm(vec2(vP.x*40.+id*20.,vP.z*2.4)));col*=1.-.5*k*max(step(.975,f.x),step(.996,f.y));`, { lamps: [[8.68, 663.5, -372, 3, 3.4, 3, 4, .6, .3, .8]] }),
  vct: std({ color: 0xffffff, roughness: .4 }, `vec2 t_=vP.xz;${tiles(.305, .0008)}col=vec3(.50,.47,.42)*(.93+.1*id_)*(.8+.4*fbm(w*2.))*(1.-.12*step(.7,vn(w*60.)));col*=1.-.4*j_;`),
  track: std({ color: 0xffffff, roughness: .7 }, `col=vec3(.022,.032,.066)*(.85+.4*fbm(w*1.3))*(1.+.35*(h21(floor(w*220.))-.5)*${seen(160)});`, { sheen: .9 }),
  mat: std({ color: 0xffffff, roughness: 1 }, 'col=vec3(.02,.021,.024)*(.6+.8*vn(w*260.));', { sheen: .3 }),
  // the white ribbed steel deck of the roofs, its ribs running north and south
  deck: std({ color: 0xffffff, roughness: .6 }, `float u=fract(vP.x/.305),k=${seen(5)};float web=smoothstep(.0,.07,u)*(1.-smoothstep(.40,.47,u));float s_=mix(.46,web,k);col=mix(vec3(.30,.295,.285),vec3(.80,.79,.765),s_);col*=1.-.35*k*(smoothstep(.36,.46,u)*(1.-smoothstep(.46,.56,u)))-.12*k*smoothstep(.93,1.,u);`, { sheen: .4, gain: 1.5 }),
  // hung ceiling of fissured tiles in a white grid
  ceil: std({ color: 0xffffff, roughness: .95 }, `vec2 t_=vP.xz-vec2(664.,-386.9);${tiles(.61, .011)}float n_=smoothstep(.58,.76,vn(w*vec2(150.,80.)+3.*vn(w*31.)))*${seen(70)};col=vec3(.70,.685,.655)*(.97+.05*id_)*(1.-.22*n_);col=mix(col,vec3(.84),j_);`, { sheen: .3 }),
  // large beige wall tiles with a blue row, in the back corridor
  band: std({ color: 0xffffff, roughness: .4 }, `float h=vP.y-6.;vec2 q_=vec2(w.x/.31,h<.93?h/.31:3.+(h-.93)/.29),f_=abs(fract(q_)-.5);float j_=smoothstep(.49-px*3.,.49,max(f_.x,f_.y))*min(1.,.01/px),id_=h21(floor(q_));bool bl=q_.y>2.&&q_.y<3.;vec3 a_=bl?vec3(.018,.045,.15):vec3(.62,.53,.42);col=a_*(.92+.14*id_)*(.85+.3*fbm(w*4.+id_*9.));col=mix(col,vec3(.42,.38,.33),j_*.7);`),
  walltile: std({ color: 0xffffff, roughness: .4 }, `vec2 t_=w;${tiles(.4, .002)}col=vec3(.60,.52,.41)*(.93+.12*id_)*(.84+.3*fbm(w*3.+id_*9.));col=mix(col,vec3(.4,.36,.3),j_*.6);`),
  block: std({ color: 0xffffff, roughness: .75 }, `vec2 q=vec2(w.x/.406,(w.y-6.)/.203);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5)*vec2(.406,.203);float j=max(smoothstep(.198-px,.2,f.x),smoothstep(.096-px,.098,f.y))*min(1.,.012/px);col=vec3(.66,.64,.58)*(.94+.08*vn(w*70.)*${seen(30)})*(1.-.22*j);`),
  // blue canvas of the curtains, in soft folds
  cloth: std({ color: 0xffffff, roughness: .95 }, 'col=vec3(.022,.17,.5)*(.72+.5*(.5+.5*sin(vP.z*21.+2.*sin(vP.z*5.))))*(.9+.2*fbm(w*2.));', { sheen: .3 }),
});
