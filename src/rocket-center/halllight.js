import * as THREE from 'three';
import { bitmap } from './picture.js';

// The light of the Saturn V hall and of its lobby, worked out once in Blender (tools/bake_hall.mjs). Nothing in it belongs to one exhibit: it is known for places, not for surfaces.
//   <room>_air    how much light comes from each of six sides, in blocks of about 75 cm, low ones thinner. What stands there reads it where it stands, whatever its shape, also the engines and what is moved later.
//   hall_floor    the light on the hall's floor, seen from above
//   hall_round    the room all round, from eight places, for what shines
// There are two lights: the sky's through the glass, by the hour, and that of the lamps, screens and cases. Until the pictures are there, and if they do not come, the hall keeps the light of hallmesh.js.
// Places are in the hall's own measure (davidson.js): along it, over its floor, across it.
export const TOP = { day: 1.2, lamp: 5, floorDay: 1, floorLamp: 2.5, roundDay: 1.3, roundLamp: 6 };      // the brightest that fits into a picture
// lo, hi: the room; n: blocks along, up and across; pow: how much thinner the low blocks are
export const AIR = {
  hall: { lo: [.4, .04, 2.2], hi: [144.85, 18.7, 29.2], n: [194, 22, 38], small: [130, 16, 28], pow: 1.45 },
  lobby: { lo: [144.6, -4.15, 14], hi: [184, 5, 45], n: [80, 22, 64], small: [54, 16, 42], pow: 1 },
};
export const FLOOR_ = { lo: [0, 2], hi: [145.2, 29.4], n: [1742, 330] };
export const ROUND = { hall: [8, 32, 56, 80, 104, 132], t: 12, h: 2.5, lobby: [[152.4, 1.7, 30], [161, -2.6, 34]], w: 256, tall: 128 };
// the lamps of the hall: white round cans on short stems below the girders
export const CANS = { from: 5.2, step: 7.4, n: 19, t: [5.2, 9.7, 13.3, 18, 21.7, 26.6], h: 16 };

const load = (name, touch) => bitmap(name + (touch ? '_small' : ''));
const read = b => { const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(b, 0, 0); b.close(); return q.getImageData(0, 0, c.width, c.height); };
// sixteen grey pictures, four beside each other and four below each other, each with its layers below one another: four blocks of colour
async function air(room, touch, rest) {
  const { data: d, width: W } = read(await load(room + '_air', touch)), [nx, ny, nz] = AIR[room][touch ? 'small' : 'n'], made = [];
  for (let k = 0; k < 4; k++) { await rest(); const o = new Uint8Array(nx * ny * nz * 4); for (let c = 0; c < 4; c++) { const x0 = c * nx, y0 = k * ny * nz; for (let j = 0, i = c; j < ny * nz; j++) for (let x = 0, p = ((y0 + j) * W + x0) * 4; x < nx; x++, p += 4, i += 4) o[i] = d[p]; }
    const t = new THREE.Data3DTexture(o, nx, nz, ny); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; made.push(t); }
  return made;
}
async function round() { const { w, tall } = ROUND, p = read(await load('hall_round')), across = p.width / w, n = across * p.height / tall, o = new Uint8Array(w * tall * 4 * n), src = new Uint32Array(p.data.buffer), to = new Uint32Array(o.buffer); for (let i = 0; i < n; i++) for (let y = 0; y < tall; y++) { const a = ((i / across | 0) * tall + y) * p.width + i % across * w; to.set(src.subarray(a, a + w), (i * tall + y) * w); }
  const t = new THREE.DataArrayTexture(o, w, tall, n); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t; }
async function floor(touch) { const b = await load('hall_floor', touch), t = new THREE.Texture(b); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; t.addEventListener('dispose', () => b.close()); return t; }
// what stands on the floor, seen from above: colour, and in alpha its height in 5 m; for the mirror of the floor. Phones do without
async function stand() { const t = await new THREE.TextureLoader().loadAsync('models/hall_mirror.webp'); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t; }
const none = (() => { let t; return () => t ||= (() => { const q = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); q.needsUpdate = true; return q; })(); })(), flat = (() => { let t; return () => t ||= (() => { const q = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1); q.needsUpdate = true; return q; })(); })();
export const lightUniforms = () => ({ uBaked: { value: 0 }, uAir: { value: [none(), none(), none(), none()] }, uAirL: { value: [none(), none(), none(), none()] }, uFloorL: { value: null }, uRound: { value: flat() } });
// Fetches the pictures one after the other and lets the new light come up within a second. step() is called for every picture of the game.
export class HallLight {
  constructor(u, touch) { Object.assign(this, { u, touch, state: 0, on: 0, got: [], gone: false }); }
  // lets its pictures go; those still on their way are dropped when they arrive
  free() { this.gone = true; for (const t of this.got) t.dispose(); this.got.length = 0; }
  async fetch(renderer) {
    this.state = 1; const rest = () => new Promise(requestAnimationFrame), give = async t => { for (const q of [].concat(t)) { await rest(); if (this.gone) { [].concat(t).forEach(q => q.dispose()); throw new Error('let go'); } renderer.initTexture(q); this.got.push(q); } return t; }; try { const u = this.u, t = this.touch, got = { uFloorL: await give(await floor(t)), uAir: await give(await air('hall', t, rest)), uAirL: await give(await air('lobby', t, rest)), uRound: await give(await round()), ...t ? {} : { uStand: await give(await stand()) } }; for (const k in got) u[k].value = got[k]; if (!t) u.uMaps.value.y = 1; if (!this.drawn) u.uBaked.value = this.on = 1; /* nobody sees it come up: then it is there in full for whoever arrives */ this.state = 2; }
    catch (e) { if (this.gone) return; console.warn('The light of the long hall did not load', e); this.state = 3; }
  }
  step(renderer, drawn = true) { this.drawn ||= drawn; if (!this.state) this.fetch(renderer); if (this.state === 2 && this.on < 1) { this.on = Math.min(1, this.on + .03); this.u.uBaked.value = this.on; } }
}

const f = x => { const s = (+x).toFixed(4); return x < 0 ? `(${s})` : s; }, v3 = a => `vec3(${a.map(f)})`;
const block = (name, tex, A) => `vec3 ${name}(vec3 p,vec3 n){vec3 q=clamp((p-${v3(A.lo)})/${v3(A.hi.map((h, i) => h - A.lo[i]))},0.,1.);q.y=pow(q.y,${f(1 / A.pow)});vec3 z=vec3(textureSize(${tex}[0],0)).xzy;q=((z-1.)*q+.5)/z;vec4 a=textureLod(${tex}[0],q.xzy,0.),b=textureLod(${tex}[1],q.xzy,0.),c=textureLod(${tex}[2],q.xzy,0.),d=textureLod(${tex}[3],q.xzy,0.);vec3 w=n*n,s=step(0.,n),e=mix(b.rgb,a.rgb,s),l=mix(d.rgb,c.rgb,s);return uDay*(DAYK*${f(TOP.day)}*dot(e*e,w))+uLamp*(LAMPK*${f(TOP.lamp)}*dot(l*l,w))*vec3(a.a,b.a,c.a);}`;
// for hallmesh.js: air() for the hall, airL() for the lobby, ground() for the hall's floor, all_() what is seen all round
export const LIGHT = `uniform float uBaked;
const float DAYK=4.2;
// in the evening the lamps are all there is, and the eye gets used to them
#define LAMPK (.95*mix(1.75,1.,smoothstep(.15,.6,uDay.g/max(uLamp.g,.001))))
#if HALL
uniform sampler3D uAir[4];uniform sampler2D uFloorL;
${block('air', 'uAir', AIR.hall)}
vec3 ground(vec3 p){vec2 q=(p.xz-vec2(${FLOOR_.lo.map(f)}))/vec2(${FLOOR_.hi.map((h, i) => f(h - FLOOR_.lo[i]))});q=clamp(q,.0006,.9994);vec3 l=textureLod(uFloorL,vec2(q.x,min(q.y,.998)*.5),0.).rgb,d=textureLod(uFloorL,vec2(q.x,.5+max(q.y,.002)*.5),0.).rgb;return uDay*d*d*(DAYK*${f(TOP.floorDay)})+uLamp*l*l*(LAMPK*${f(TOP.floorLamp)});}
#endif
#if LOB_
uniform sampler3D uAirL[4];
${block('airL', 'uAirL', AIR.lobby)}
#endif
#if HALL||LOB_||H8
uniform sampler2DArray uRound;
vec3 one(vec3 o,vec3 d,vec3 m,float i,vec3 lo,vec3 hi,float lod){vec3 k=1./(abs(d)+1e-4)*sign(d+1e-6),e=max((lo-o)*k,(hi-o)*k),q=normalize(o+d*max(0.,min(e.x,min(e.y,e.z)))-m);vec2 h=vec2(atan(q.x,q.z)*.1591549+.5,acos(clamp(q.y,-1.,1.))*.3183099);vec3 a=textureLod(uRound,vec3(h,i*2.),lod).rgb,b=textureLod(uRound,vec3(h,i*2.+1.),lod).rgb;return uLamp*a*a*(LAMPK*${f(TOP.roundLamp)})+uDay*b*b*(DAYK*${f(TOP.roundDay)});}
#endif
#if HALL||H8
vec3 all_(vec3 o,vec3 d,float lod){float x=o.x,i=0.,a=0.;${ROUND.hall.slice(1).map((s, i) => `if(x>${f(ROUND.hall[i])}){i=${f(i)};a=clamp((x-${f(ROUND.hall[i])})/${f(s - ROUND.hall[i])},0.,1.);}`).join('')}vec3 lo=vec3(.1,0.,2.),hi=vec3(145.1,18.8,29.4);
  float p=${ROUND.hall.slice(0, -1).map((s, i) => `i<${i}.5?${f(s)}:`).join('')}${f(ROUND.hall.at(-1))},q=${ROUND.hall.slice(1).map((s, i) => `i<${i}.5?${f(s)}:`).join('')}${f(ROUND.hall.at(-1))};
  vec3 c=vec3(0.);if(a<.99)c+=(1.-a)*one(o,d,vec3(p,${f(ROUND.h)},${f(ROUND.t)}),i,lo,hi,lod);if(a>.01)c+=a*one(o,d,vec3(q,${f(ROUND.h)},${f(ROUND.t)}),i+1.,lo,hi,lod);return c;}
#endif
#if LOB_
vec3 all_(vec3 o,vec3 d,float lod){return o.y<-.6?one(o,d,${v3(ROUND.lobby[1])},${f(ROUND.hall.length + 1)},vec3(145.,-4.2,0.),vec3(200.,-.4,44.),lod):one(o,d,${v3(ROUND.lobby[0])},${f(ROUND.hall.length)},vec3(145.,0.,22.),vec3(163.,5.05,46.),lod);}
#endif
`;
