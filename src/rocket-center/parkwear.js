import * as THREE from 'three';

// The ground of the Rocket Park as it is after many summers: warm grey roads with a few long cracks, old black top round the crater with pale, broken lanes north of it, rust and dust, beige concrete.
// The kinds of wear and where they are after a public walk filmed in April 2026; the pattern is made up. One small sheet of made noise is read a few times at sizes that never meet again,
// instead of working the noise out for every dot: it costs less than the plain ground did.
const BOX = [-1108, 1334, -892, 1482], N = 512;

// red: clouds, green: grain, blue: cracks (1 in the middle, fading over a hand's width), alpha: blotches. It repeats without a seam.
let sheet; function wearSheet() {
  if (sheet) return sheet; let s = 71; const r = () => (s = s * 16807 % 2147483647) / 2147483647, lattice = n => Float32Array.from({ length: n * n }, r), d = new Uint8Array(N * N * 4);
  const layer = (n, seed = lattice(n)) => { const f = new Float32Array(N * N), k = n / N; for (let j = 0, i = 0; j < N; j++) { const v = j * k, b = v | 0, q = v - b, w = q * q * (3 - 2 * q), A = b * n, B = (b + 1) % n * n; for (let e = 0; e < N; e++, i++) { const u = e * k, a = u | 0, p = u - a, t = p * p * (3 - 2 * p), c = (a + 1) % n, m = seed[A + a] + (seed[A + c] - seed[A + a]) * t, o = seed[B + a] + (seed[B + c] - seed[B + a]) * t; f[i] = m + (o - m) * w; } } return f; };
  const a = layer(5), b = layer(11), c = layer(27), e = layer(61), f = layer(149), g = layer(7), h = layer(17), n = 7, X = lattice(n), Z = lattice(n), G = lattice(n), at = (l, i, j) => l[(j + n) % n * n + (i + n) % n];
  for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i++) {
    // cracks run between cells whose borders wander; some borders never broke
    const u = k / N * n + (b[i] - .5) * .22 + (c[i] - .5) * .14 + (e[i] - .5) * .09, v = j / N * n + (h[i] - .5) * .2 + (c[(i + 9973) % (N * N)] - .5) * .14 + (f[i] - .5) * .04, U = Math.floor(u), V = Math.floor(v); let d1 = 9, d2 = 9, c1 = 0, c2 = 0;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const x = U + p + .1 + .8 * at(X, U + p, V + q) - u, z = V + q + .1 + .8 * at(Z, U + p, V + q) - v, l = x * x + z * z; if (l < d1) { d2 = d1; c2 = c1; d1 = l; c1 = at(G, U + p, V + q); } else if (l < d2) { d2 = l; c2 = at(G, U + p, V + q); } }
    const open = Math.abs(c1 - c2) > .22 ? 1 : 0, w = (Math.sqrt(d2) - Math.sqrt(d1)) * 19; const y = i * 4;
    d[y] = 255 * (a[i] * .42 + b[i] * .28 + c[i] * .18 + e[i] * .12); d[y + 1] = 255 * (f[i] * .45 + r() * .55); d[y + 2] = 255 * open * Math.max(0, 1 - w) ** 1.5; d[y + 3] = 255 * (g[i] * .5 + h[i] * .3 + e[i] * .2);
  }
  sheet = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); sheet.wrapS = sheet.wrapT = THREE.RepeatWrapping; sheet.magFilter = THREE.LinearFilter; sheet.minFilter = THREE.LinearMipmapLinearFilter; sheet.generateMipmaps = true; sheet.anisotropy = 4; sheet.needsUpdate = true; return sheet;
}

const EDGE = `vec2 wp=vW.xz-vec2(-1000.,1400.);vec2 wb=smoothstep(vec2(${BOX[0]}.,${BOX[1]}.),vec2(${BOX[0] + 6}.,${BOX[1] + 8}.),vW.xz)*(1.-smoothstep(vec2(${BOX[2] - 8}.,${BOX[3] - 6}.),vec2(${BOX[2]}.,${BOX[3]}.),vW.xz));float park=wb.x*wb.y;
vec4 w0=texture2D(uWear,wp/83.),w1=texture2D(uWear,wp/14.3),w3=texture2D(uWear,wp/1.9);
#ifdef FINE
vec4 w2=texture2D(uWear,mat2(.79,.613,-.613,.79)*wp/23.7);
#else
vec4 w2=w0.gbra;w2.b=0.;
#endif
float n1=mix(.47,w1.r,.9),n2=w3.r,n3=mix(w3.g,.5,far);`;
const ROAD = `vec3 asphalt=vec3(.105,.107,.11)*(.72+.3*n3+.45*w1.r);if(park>.001){float cd=length(vW.xz-vec2(-1016.8,1427.8)),warm=smoothstep(-1009.,-998.,vW.x+8.*(w1.r-.5))*smoothstep(23.,27.,cd),
pale=smoothstep(26.,28.5,cd+5.*(w1.a-.5))*(1.-smoothstep(34.,42.,cd+9.*(w0.r-.5)))*smoothstep(1412.,1402.,vW.z)*smoothstep(-1052.,-1040.,vW.x)*(1.-smoothstep(-1001.,-994.,vW.x+5.*(w1.a-.5)));
vec3 a=mix(vec3(.096,.084,.069),vec3(.235,.205,.172),warm);a=mix(a,vec3(.36,.335,.295),pale*(.55+.45*smoothstep(.36,.52,w2.a)));
a*=.56+.72*mix(w1.r,w2.r,.5)+.16*w3.r+.55*(n3-.5);
float rag=.10*(w3.a-.5)+.09*(n2-.5),blot=w1.a*.5+w0.a*.3+w2.r*.2+rag,old=1.-.75*warm;a=mix(a,vec3(.29,.24,.17)*(.55+.9*n2*w3.g+.25*n2),old*.6*smoothstep(.55,.66,blot));a=mix(a,vec3(.20,.115,.065)*(.7+.6*n2),old*.42*smoothstep(.59,.69,w2.a*.55+w0.r*.45+rag));
float cr=max(w1.b,w2.b),on=mix(1.,.0,warm*smoothstep(.52,.44,w0.r));vec3 fillc=mix(vec3(.23,.19,.135),vec3(.05,.045,.04),max(warm,pale));a=mix(a,a*1.35,old*(1.-pale)*on*cr*.7);a=mix(a,fillc,on*(1.-.55*far)*smoothstep(.45,.85,cr+.25*(n2-.5))*mix(.5,.75,warm));a*=1.-(.5*old+.25*pale)*smoothstep(.35,.8,w3.b)*smoothstep(.5,.6,w2.r*.5+w0.a*.5);
#ifdef FINE
vec2 pc=mat2(.98,.199,-.199,.98)*wp/vec2(6.1,3.9),pi=floor(pc),pf=fract(pc);float ph=h21(pi+3.);if(ph>.88&&warm<.5){vec2 lo=vec2(.1)+.2*vec2(h21(pi+9.),h21(pi+21.)),hi=vec2(.6)+.3*vec2(h21(pi+31.),h21(pi+43.)),q=min(pf-lo,hi-pf)*vec2(6.1,3.9);float d=min(q.x,q.y)+.05*(n2-.5);a=mix(a,a*(ph>.94?1.3:.72),smoothstep(-.02,.03,d));a*=1.-.3*smoothstep(.05,.015,abs(d));}
float kerb=texture2D(uMask,g,3.2).r;a=mix(a,vec3(.20,.135,.08)*(.6+.8*n2),.6*smoothstep(.93,.62,kerb+.3*(w1.a-.5)));
#endif
asphalt=mix(asphalt,a,park);}`;
const STONE = `vec3 conc=vec3(.43,.41,.37)*(.8+.16*n3+.22*w1.a);if(park>.001){vec3 k=vec3(.43,.36,.275)*(.62+.5*w1.r+.3*w0.r)*(.9+.2*n3);k*=1.-.28*smoothstep(.52,.70,w1.a*.6+w2.a*.4);k=mix(k,vec3(.25,.16,.09),.28*smoothstep(.56,.7,w0.a*.5+w2.r*.5));k*=1.-.4*smoothstep(.7,.92,w1.b)*step(.5,w0.r);conc=mix(conc,k,park);}`;

export function wearPark(terrain, touch) {
  for (const T of terrain.more) { const g = T.g; if (g.x0 > BOX[2] || g.x0 + T.w < BOX[0] || g.z0 > BOX[3] || g.z0 + T.d < BOX[1]) continue; const m = T.mesh.material, old = m.onBeforeCompile;
    m.defines = { ...m.defines, ...touch ? {} : { FINE: '' } }; m.onBeforeCompile = (s, r) => { old(s, r); s.uniforms.uWear = { value: wearSheet() }; const put = (a, b) => { if (!s.fragmentShader.includes(a)) throw new Error('worn park: the ground shader has changed at ' + a.slice(0, 30)); s.fragmentShader = s.fragmentShader.replace(a, b); };
      put('uniform sampler2D uMask', 'uniform sampler2D uWear;uniform sampler2D uMask'); put('float n1=fbm(vW.xz*.35),n2=vn(vW.xz*9.),n3=mix(vn(vW.xz*41.),.5,far);', EDGE); put('vec3 asphalt=vec3(.105,.107,.11)*(.72+.3*n3+.45*fbm(vW.xz*.6));', ROAD); put('vec3 conc=vec3(.43,.41,.37)*(.8+.16*n3+.22*fbm(vW.xz*1.3));', STONE); };
    const key = m.customProgramCacheKey?.() ?? ''; m.customProgramCacheKey = () => 'worn park' + (key.length < 40 ? key : ''); m.needsUpdate = true; }
}
