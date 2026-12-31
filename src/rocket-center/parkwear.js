import * as THREE from 'three';

// The ground of the Rocket Park as it is after many summers: warm grey roads with a few long cracks, old black top round the crater with pale, broken lanes north of it, rust and dust, beige concrete.
// The kinds of wear and where they are after a public walk filmed in April 2026; the pattern is made up. One small sheet of made noise is read a few times at sizes that never meet again,
// instead of working the noise out for every dot: it costs less than the plain ground did.
const BOX = [-1108, 1280, -892, 1482], N = 512;

// red: clouds, green: grain, blue: cracks (1 in the middle, fading over a hand's width), alpha: blotches. It repeats without a seam.
let sheet; function wearSheet() {
  if (sheet) return sheet; let s = 71; const r = () => (s = s * 16807 % 2147483647) / 2147483647, lattice = n => Float32Array.from({ length: n * n }, r), d = new Uint8Array(N * N * 4);
  const layer = (n, seed = lattice(n)) => { const f = new Float32Array(N * N), k = n / N; for (let j = 0, i = 0; j < N; j++) { const v = j * k, b = v | 0, q = v - b, w = q * q * (3 - 2 * q), A = b * n, B = (b + 1) % n * n; for (let e = 0; e < N; e++, i++) { const u = e * k, a = u | 0, p = u - a, t = p * p * (3 - 2 * p), c = (a + 1) % n, m = seed[A + a] + (seed[A + c] - seed[A + a]) * t, o = seed[B + a] + (seed[B + c] - seed[B + a]) * t; f[i] = m + (o - m) * w; } } return f; };
  const a = layer(5), b = layer(11), c = layer(27), e = layer(61), f = layer(149), g = layer(7), h = layer(17), n = 7, X = lattice(n), Z = lattice(n), G = lattice(n), at = (l, i, j) => l[(j + n) % n * n + (i + n) % n];
  for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i++) {
    // cracks run between cells whose borders wander; some borders never broke, others only in part
    const u = k / N * n + (b[i] - .5) * .22 + (c[i] - .5) * .14 + (e[i] - .5) * .09, v = j / N * n + (h[i] - .5) * .2 + (c[(i + 9973) % (N * N)] - .5) * .14 + (f[i] - .5) * .04, U = Math.floor(u), V = Math.floor(v); let d1 = 9, d2 = 9, c1 = 0, c2 = 0;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const x = U + p + .1 + .8 * at(X, U + p, V + q) - u, z = V + q + .1 + .8 * at(Z, U + p, V + q) - v, l = x * x + z * z; if (l < d1) { d2 = d1; c2 = c1; d1 = l; c1 = at(G, U + p, V + q); } else if (l < d2) { d2 = l; c2 = at(G, U + p, V + q); } }
    const open = Math.abs(c1 - c2) > .22 ? 1 : 0, gate = Math.min(1, Math.max(0, (h[i] * .5 + c[i] * .5 - .41) * 9)), w = (Math.sqrt(d2) - Math.sqrt(d1)) * (30 + 26 * e[i]); const y = i * 4;
    d[y] = 255 * (a[i] * .42 + b[i] * .28 + c[i] * .18 + e[i] * .12); d[y + 1] = 255 * (f[i] * .45 + r() * .55); d[y + 2] = 255 * open * gate * (.55 + .7 * c[i]) * Math.max(0, 1 - w); d[y + 3] = 255 * (g[i] * .5 + h[i] * .3 + e[i] * .2);
  }
  sheet = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); sheet.wrapS = sheet.wrapT = THREE.RepeatWrapping; sheet.magFilter = THREE.LinearFilter; sheet.minFilter = THREE.LinearMipmapLinearFilter; sheet.generateMipmaps = true; sheet.anisotropy = 4; sheet.needsUpdate = true; return sheet;
}

const EDGE = `vec2 wp=vW.xz-vec2(-1000.,1400.);vec2 wb=smoothstep(vec2(${BOX[0]}.,${BOX[1]}.),vec2(${BOX[0] + 6}.,${BOX[1] + 30}.),vW.xz)*(1.-smoothstep(vec2(${BOX[2] - 8}.,${BOX[3] - 6}.),vec2(${BOX[2]}.,${BOX[3]}.),vW.xz));float park=wb.x*wb.y;
vec4 w0=texture2D(uWear,wp/83.),w1=texture2D(uWear,wp/14.3),w3=texture2D(uWear,wp/1.9);
#ifdef FINE
vec4 w2=texture2D(uWear,mat2(.79,.613,-.613,.79)*wp/23.7);float net=texture2D(uWear,mat2(.53,.848,-.848,.53)*wp/5.3).b;
#else
vec4 w2=w0.gbra;w2.b=0.;float net=0.;
#endif
float n1=mix(.47,w1.r,.9),n2=w3.r,n3=mix(w3.g,.5,far);`;
const ROAD = `/*lawn*/vec3 asphalt=vec3(.105,.107,.11)*(.72+.3*n3+.45*w1.r);if(park>.001){float cd=length(vW.xz-vec2(-1016.8,1427.8)),warm=smoothstep(-1009.,-998.,vW.x+8.*(w1.r-.5))*smoothstep(23.,27.,cd),hall=smoothstep(-1041.,-1047.,vW.x)*smoothstep(1383.,1377.,vW.z),
pale=smoothstep(26.,28.5,cd+5.*(w1.a-.5))*(1.-smoothstep(34.,42.,cd+9.*(w0.r-.5)))*smoothstep(1412.,1402.,vW.z)*smoothstep(-1052.,-1040.,vW.x)*(1.-smoothstep(-1001.,-994.,vW.x+5.*(w1.a-.5)));warm=max(warm,hall);pale=max(pale,.75*hall);      // the walk to the Saturn V hall is pale concrete
vec3 a=mix(vec3(.093,.086,.077),vec3(.235,.205,.172),warm);a=mix(a,vec3(.36,.335,.295),pale*(.55+.45*smoothstep(.36,.52,w2.a)));
a*=.56+.72*mix(w1.r,w2.r,.5)+.16*w3.r+.55*(n3-.5);
float rag=.10*(w3.a-.5)+.09*(n2-.5),blot=w1.a*.5+w0.a*.3+w2.r*.2+rag,old=1.-.75*warm;a=mix(a,vec3(.29,.24,.17)*(.55+.9*n2*w3.g+.25*n2),old*.6*smoothstep(.55,.66,blot));a=mix(a,vec3(.20,.115,.065)*(.7+.6*n2),old*.42*smoothstep(.59,.69,w2.a*.55+w0.r*.45+rag));
float cr=max(w1.b,w2.b),on=mix(1.,.0,warm*smoothstep(.52,.44,w0.r));vec3 fillc=mix(vec3(.23,.19,.135),vec3(.05,.045,.04),max(warm,pale));a=mix(a,a*1.35,old*(1.-pale)*on*cr*.7);a=mix(a,fillc,on*(1.-far)*(.55+.75*w1.a)*smoothstep(.25,.7,cr+.2*(n2-.5))*mix(.6,.8,warm));a=mix(a,mix(fillc,a*.55,.45),(1.-far)*old*.5*smoothstep(.42,.54,w2.r*.6+w1.a*.4)*smoothstep(.3,.7,net));a*=1.-(.5*old+.25*pale)*smoothstep(.35,.8,w3.b)*smoothstep(.5,.6,w2.r*.5+w0.a*.5);
#ifdef FINE
vec2 pc=mat2(.98,.199,-.199,.98)*wp/vec2(6.1,3.9),pi=floor(pc),pf=fract(pc);float ph=h21(pi+3.);if(ph>.88&&warm<.5){vec2 lo=vec2(.1)+.2*vec2(h21(pi+9.),h21(pi+21.)),hi=vec2(.6)+.3*vec2(h21(pi+31.),h21(pi+43.)),q=min(pf-lo,hi-pf)*vec2(6.1,3.9);float d=min(q.x,q.y)+.05*(n2-.5);a=mix(a,a*(ph>.94?1.3:.72),smoothstep(-.02,.03,d));a*=1.-.3*smoothstep(.05,.015,abs(d));}
float kerb=texture2D(uMask,g,3.2).r;a=mix(a,vec3(.20,.135,.08)*(.6+.8*n2),.6*smoothstep(.93,.62,kerb+.3*(w1.a-.5)));
#endif
float slab=1.-smoothstep(.75,1.05,length((vW.xz-vec2(-996.,1401.4))/vec2(8.,3.6))+.35*(w1.a-.5)),yard=1.-smoothstep(5.,9.,length(vW.xz-vec2(-1071.,1457.))),fine=max(net,max(w2.b,w1.b));      // the crazed pale piece before the garden's stairs, and the old black top above the missile yard

#ifdef FINE
float dw=2.4*max(fwidth(wp.x),fwidth(wp.y));if(slab+yard>.01){vec2 q=wp*2.4+.45*sin(wp.yx*2.3)+.2*sin(wp.yx*6.7+1.)+.09*sin(wp.yx*17.+wp),c=floor(q);float d1=9.,d2=9.,k1=0.,k2=0.;for(int v=-1;v<2;v++)for(int u=-1;u<2;u++){vec2 o=c+vec2(u,v);float d=length(o+.1+.8*vec2(h21(o+5.),h21(o+17.))-q),k=h21(o+29.);if(d<d1){d2=d1;k2=k1;d1=d;k1=k;}else if(d<d2){d2=d;k2=k;}}
fine=max(fine,(1.-smoothstep(.0,.035+1.2*dw,d2-d1))*step(.2,abs(k1-k2))*smoothstep(.40-.12*slab,.56-.12*slab,w1.g*.2+w0.r*.3+w3.r*.5)*min(1.,.075/max(dw,.01)));}
#endif
a=mix(a,vec3(.45,.43,.39)*(.78+.4*n2),.8*slab);a=mix(a,vec3(.075,.062,.05),.7*slab*(1.-far)*smoothstep(.1,.8,fine));a=mix(a,vec3(.27,.25,.21),.42*yard*(1.-far)*smoothstep(.15,.5,fine));
float clay=smoothstep(1.1,.5,length((vW.xz-vec2(-1083.,1452.))/vec2(10.,8.))+.6*(w1.a-.5)+.25*(n2-.5));a=mix(a,vec3(.27,.125,.07)*(.62+.6*n2),.78*clay);      // red clay washed over the front of the missile yard
asphalt=mix(asphalt,a,park);}`;
const STONE = `vec3 conc=vec3(.43,.41,.37)*(.8+.16*n3+.22*w1.a);if(park>.001){vec3 k=vec3(.43,.36,.275)*(.62+.5*w1.r+.3*w0.r)*(.9+.2*n3);k*=1.-.28*smoothstep(.52,.70,w1.a*.6+w2.a*.4);k=mix(k,vec3(.25,.16,.09),.28*smoothstep(.56,.7,w0.a*.5+w2.r*.5));k*=1.-.4*smoothstep(.7,.92,w1.b)*step(.5,w0.r);conc=mix(conc,k,park);conc=mix(conc,asphalt,1.-smoothstep(4.6,5.2,length(vW.xz-vec2(-1075.5,1455.6))));}`;

// Straw-coloured, patchy grass, thin on the slopes; brown earth shows along the kerbs and on the bank by the crater. Greener under the trees by the road, where something creeping grows.
const DRY = `vec4 t0=texture2D(uWear,wp/83.),t1=texture2D(uWear,wp/14.3);vec2 fc=vec2(vW.x+1016.8,vW.z-1427.8);float cd=length(fc),bank=smoothstep(24.6,25.6,cd)*(1.-smoothstep(31.,36.,cd))*smoothstep(-6.,-14.,fc.y)*smoothstep(-17.,-13.,fc.x),isle=1.-smoothstep(.62,1.2,length((vW.xz-vec2(-992.,1388.))/vec2(15.,8.5))+.7*(t0.r-.5));
float straw=max(smoothstep(.32,.56,t1.r*.6+t0.a*.4),bank*.8)*(1.-isle);`;
const LAWN = `if(park>.001){${DRY}float g3=n2*.55+n3*.45;vec3 l=mix(vec3(.125,.142,.032),vec3(.335,.245,.070),straw*.9)*(.42+1.15*g3);l=mix(l,vec3(.092,.138,.034)*(.5+g3),isle);l=mix(l,vec3(.06,.10,.026)*(.5+g3),.4*(1.-bank)*smoothstep(.54,.74,t1.a+.16*(n2-.5)));
float bare=max(smoothstep(.62,.72,w2.r*.55+t0.r*.45+.10*(n2-.5)),bank*smoothstep(.40,.62,w2.a*.6+n2*.4)*.8);
#ifdef FINE
vec3 near=texture2D(uMask,g,3.4).rgb;bare=max(bare,smoothstep(.02,.35,max(near.r,near.g)+.25*(t1.a-.5)));
#endif
l=mix(l,vec3(.185,.105,.055)*(.55+.9*g3),.75*bare*(1.-isle));vec2 mb=vW.xz-vec2(-1045.,1355.);float mulchy=smoothstep(10.6,9.6,abs(dot(mb,vec2(.97,-.242))))*smoothstep(3.2,2.6,abs(dot(mb,vec2(.242,.97)))+.5*(n2-.5));l=mix(l,vec3(.15,.07,.042)*(.45+1.1*g3),mulchy);grass=mix(grass,l,park);}
`;
// the blades are straw-coloured there too
const dryBlades = blades => blades.userData.dry([2.3, 1.4, 1.6], BOX);
// the trees by the road and by the walk to the Saturn V hall stand close to the walker: with stems, limbs and gaps between the leaves (realtrees.js)
export const inPark = ([x, z]) => x > -1016 && x < -925 && z > 1352 && z < 1414 || x > -1096 && x < -1030 && z > 1326 && z < 1372;
export function wearPark(terrain, touch) {
  for (const T of terrain.more) { const g = T.g; if (g.x0 > BOX[2] || g.x0 + T.w < BOX[0] || g.z0 > BOX[3] || g.z0 + T.d < BOX[1]) continue; const m = T.mesh.material, old = m.onBeforeCompile; T.dry = dryBlades;
    m.defines = { ...m.defines, ...touch ? {} : { FINE: '' } }; m.onBeforeCompile = (s, r) => { old(s, r); s.uniforms.uWear = { value: wearSheet() }; const put = (a, b) => { if (!s.fragmentShader.includes(a)) throw new Error('worn park: the ground shader has changed at ' + a.slice(0, 30)); s.fragmentShader = s.fragmentShader.replace(a, b); };
      put('uniform sampler2D uMask', 'uniform sampler2D uWear;uniform sampler2D uMask'); put('float n1=fbm(vW.xz*.35),n2=vn(vW.xz*9.),n3=mix(vn(vW.xz*41.),.5,far);', EDGE); put('vec3 asphalt=vec3(.105,.107,.11)*(.72+.3*n3+.45*fbm(vW.xz*.6));', ROAD.replace('/*lawn*/', LAWN)); put('vec3 conc=vec3(.43,.41,.37)*(.8+.16*n3+.22*fbm(vW.xz*1.3));', STONE); };
    const key = m.customProgramCacheKey?.() ?? ''; m.customProgramCacheKey = () => 'worn park' + (key.length < 40 ? key : ''); m.needsUpdate = true; }
}
