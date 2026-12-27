// The pine grove on the east bank of the Duck Pond: tall loblolly pines, bare below and airy above, on a carpet of their own red-brown needles.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import noise from './noise.glsl.js';
import { trunkRadius } from './trees.js';
import { touch } from './lite.js';

const MORE = [[120.05, 25.15, 20.8], [102.2, 29.4, 19.6], [101.4, 37.6, 21.2], [111.4, 40.6, 20.4], [119.6, 43.4, 21.6], [120.4, 29.9, 19.2], [110.4, 17.4, 20.6], [101.8, 46.6, 19.4], [118.2, 49.4, 20.2], [126.8, 27.2, 21.4], [98.9, 43.2, 20.1], [127.2, 45.4, 19.8]];   // x, z, height: between the ones the laser scan saw
const BOX = [-70, -272, 194, 364], H = 20, inBox = t => t[0] > 97 && t[0] < 131 && t[1] > 15 && t[1] < 53 && t[2] > 15, bed = (list, x, z) => { let d = 1e9; for (const t of list) d = Math.min(d, Math.hypot(t[0] - x, t[1] - z)); return Math.max(0, Math.min(1, 1.15 - d / 9)); };      // 1 at a trunk, .5 about six metres off
export const pines = world => world.trees.filter(t => t.pine);
// Before the ground is made and the trunks become solid.
export function newGrove(world) { for (const t of world.trees) if (inBox(t)) t.pine = true; for (const [x, z, h] of MORE) world.trees.push(Object.assign([x, z, h, 6], { pine: true })); }

const DULL = '#include <lights_physical_fragment>\nmaterial.specularF90=0.;material.specularColor=vec3(.008);';      // needles and bark have no sheen, not even against the sun
const rng = s => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// A tube along points with a radius at each. uv: plates round it and metres along it. `lobes` gives the foot its roots.
export function tube(pts, rad, seg, lobes) {
  const pos = [], nor = [], uv = [], idx = [], u = V(), w = V(), t = V(), n = V(); let len = 0; const cells = Math.max(3, Math.round(rad[0] * 6.283 / .07)); u.set(1, 0, .01);
  pts.forEach((p, i) => { t.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize(); u.addScaledVector(t, -u.dot(t)).normalize(); w.crossVectors(t, u); if (i) len += p.distanceTo(pts[i - 1]);
    for (let k = 0; k <= seg; k++) { const a = k / seg * 6.2832, r = rad[i] * (lobes ? 1 + lobes(a, p.y) : 1); n.set(0, 0, 0).addScaledVector(u, Math.cos(a)).addScaledVector(w, Math.sin(a)); pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); nor.push(n.x, n.y, n.z); uv.push(k / seg * cells, len); } });
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); if (lobes) g.computeVertexNormals(); return g;
}
// One pine, H metres tall, and where its needles hang.
export function pine(seed, fork) {
  const r = rng(seed), wood = [], tufts = [], R = trunkRadius(H), ph = r() * 6, foot = (a, y) => Math.max(0, 1 - y / 1.1) ** 2 * (.2 + .3 * Math.max(0, Math.sin(a * 5 + ph)) ** 1.5 + .12 * Math.sin(a * 3 + ph * 2)) + .035 * Math.sin(a * 4 + y * 1.3 + ph) + .03 * Math.sin(a * 2 - y * 2.1);
  const bend = [r() * 6, .1 + r() * .16], line = y => V(Math.sin(y * .33 + bend[0]) * bend[1] - Math.sin(bend[0]) * bend[1], y, Math.cos(y * .27 + bend[0]) * bend[1] - Math.cos(bend[0]) * bend[1]);
  const seg = touch ? 8 : 14, stems = [], thick = y => R * (1 - .56 * (y / H) - .4 * Math.max(0, y / H - .55) ** 1.1 / .45 ** 1.1);
  const ys = [-.4, 0, .12, .3, .55, .9, 1.4, 2.2, 3.4, 4.8, 6.2]; const top = fork ? fork : H * .97; for (let y = 7.6; y < top; y += 1.5) ys.push(y); ys.push(top); const L = ys.filter(y => y <= top);
  wood.push(tube(L.map(line), L.map(y => Math.max(.035, thick(Math.max(0, y)))), seg, foot)); stems.push({ at: line, y0: 5.6, y1: top, r: thick });
  if (fork) { const a = r() * 6.283; for (const s of [0, 1]) { const A = a + s * 2.9, o = line(fork - .25), far = 1.1 + r() * 1.1, f = y => { const k = (y - fork + .25) / (H - fork), q = Math.sin(Math.min(1, k * 1.5) * 1.57) * far; return V(o.x + Math.cos(A) * q, y, o.z + Math.sin(A) * q); }, hi = H * (s ? .9 : .98), P = [], Q = [], rr = y => Math.max(.03, thick(fork) * (s ? .7 : .8) * (1 - .86 * (y - fork) / (H - fork))); for (let y = fork - .25; y < hi; y += 1.1) { P.push(f(y)); Q.push(rr(y)); } P.push(f(hi)); Q.push(.03); wood.push(tube(P, Q, touch ? 7 : 10)); stems.push({ at: f, y0: fork + .5, y1: hi, r: rr }); } }
  const limb = (o, a, len, rad, rise, deep, green) => {      // crooked: every piece turns a little, and the end lifts
    const n = deep ? 7 : 4, P = [o.clone()], Q = [rad], d = V(Math.cos(a), rise, Math.sin(a)).normalize(), c = o.clone(); let sag = -.1 - r() * .16;
    for (let i = 1; i <= n; i++) { d.x += (r() - .5) * .55; d.z += (r() - .5) * .55; d.y += (r() - .5) * .3 + (i > n * .55 ? .16 : sag * .5); d.normalize(); c.addScaledVector(d, len / n); P.push(c.clone()); Q.push(rad * (1 - .8 * i / n)); }
    wood.push(tube(P, Q, deep ? touch ? 5 : 7 : 4)); if (!green) return;
    if (deep) for (let i = 2; i <= n; i++) for (let k = 0; k < (i === n ? 2 : 1 + (r() < .6)); k++) limb(P[i], a + (r() < .5 ? -1 : 1) * (.5 + r() * .8), len * (.24 + r() * .2), rad * .3, .15 + r() * .5, false, true); else for (let i = 1; i <= n; i++) tufts.push([P[i], i === n ? 1 : .7]); if (deep) tufts.push([P[n], 1]);
  };
  const many = touch ? 9 : 14; let turn = r() * 6; for (let i = 0; i < many; i++) { const k = (i + r() * .7) / many, y = 7.2 + k * (H * .93 - 7.2), S = stems.filter(s => y > s.y0 && y < s.y1), s = S[Math.floor(r() * S.length)]; if (!s) continue; turn += 2.4 + r() * .7; limb(s.at(y), turn, (6.6 - 4.4 * k) * (.75 + r() * .45), Math.min(s.r(y) * .62, .15 - .08 * k), .12 + k * .55 + r() * .2, true, true); }
  for (const s of stems) if (s.y1 > 12) for (let i = 0; i < 4; i++) limb(s.at(s.y1 - .1 - i * .45), r() * 6.283, 1.1 + i * .3, .035, .9 - i * .15, false, true);
  for (let i = 0; i < 4; i++) { const y = 3.6 + r() * 5; limb(line(Math.min(y, top)), r() * 6.283, .35 + r() * 1.2, .03 + r() * .025, .1 + r() * .3, false, false); }      // dead stubs
  return { wood: mergeGeometries(wood), tufts, r };
}
export function needles({ tufts, r }, cards = touch ? 480 : 1900, size = 1) {
  const pos = [], nor = [], uv = [], idx = [], a = V(), b = V(), n = V(), c = V(), order = Array.from({ length: cards }, (_, i) => i);
  for (const i of order) { const [p, k] = tufts[Math.floor(r() * tufts.length)], s = size * (touch ? .62 : .53) * (.75 + r() * .5) * (.8 + .2 * k); c.copy(p).add(a.set(r() - .5, (r() - .35) * .8, r() - .5).multiplyScalar(.75)); n.set((r() - .5) * 1.6, .55 + r() * .6, (r() - .5) * 1.6).normalize(); a.set(r() - .5, r() - .5, r() - .5).cross(n).normalize(); b.crossVectors(n, a); const q = pos.length / 3, up = V(c.x - p.x, .5 + (c.y - p.y), c.z - p.z).normalize(), v = Math.floor(r() * 2) / 2;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(c.x + (a.x * x + b.x * y) * s, c.y + (a.y * x + b.y * y) * s, c.z + (a.z * x + b.z * y) * s); nor.push(up.x, up.y, up.z); uv.push(v + (x * .5 + .5) * .5, y * .5 + .5); } idx.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
// Thin twigs with a brush of fine needles at each tip, for pines seen against the sky.
function twigs(q, x, r) {
  for (let t = 0; t < 9; t++) { const m = t * .698 + r() * .5, d = 34 + r() * 40, ox = x + 128 + Math.cos(m) * d, oy = 128 + Math.sin(m) * d; q.strokeStyle = 'rgb(74,58,42)'; q.lineWidth = 2.2; q.beginPath(); q.moveTo(x + 128, 128); q.lineTo(ox, oy); q.stroke(); for (let i = 0; i < 46; i++) { const a = m + (r() - .5) * 3.6, l = 26 + r() * 24, g = .55 + r() * .8; q.strokeStyle = `rgb(${66 * g},${86 * g},${36 * g})`; q.lineWidth = 1 + r() * .7; q.beginPath(); q.moveTo(ox, oy); q.lineTo(ox + Math.cos(a) * l, oy + Math.sin(a) * l); q.stroke(); } }
}
// Two sprays of long needles, side by side.
function spray(fine) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const q = c.getContext('2d'), r = rng(31); q.lineCap = 'round';
  if (fine) { c.width = 1024; c.height = 512; q.scale(2, 2); q.lineCap = 'round'; }
  for (let k = 0; k < 2; k++) { q.save(); q.beginPath(); q.rect(k * 256, 0, 256, 256); q.clip(); if (fine) twigs(q, k * 256, r); else for (let t = 0; t < 5; t++) { const m = t ? r() * 6.283 : 0, d = t ? 30 + r() * 26 : 0, ox = 128 + k * 256 + Math.cos(m) * d, oy = 128 + Math.sin(m) * d; for (let i = 0; i < 26; i++) { const a = r() * 6.283, l = 48 + r() * 30, g = .55 + r() * .75, s = (r() - .5) * 14; q.strokeStyle = `rgb(${58 * g},${84 * g},${30 * g})`; q.lineWidth = 2.6 + r() * 1.6; q.beginPath(); q.moveTo(ox, oy); q.quadraticCurveTo(ox + Math.cos(a) * l * .5 + s, oy + Math.sin(a) * l * .5 - s, ox + Math.cos(a) * l, oy + Math.sin(a) * l); q.stroke(); } } q.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// Bark in long scaly plates, grey outside and red-brown where a flake came off, with dark furrows between them.
export function barkOf() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=vec3(uv,position.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vB;${noise}
// how far from the nearest furrow, and which plate
vec2 plate(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),c=i+o;vec2 q=o+vec2(h21(c),h21(c+37.3))*.8+.1-f;float d=dot(q,q);if(d<a){b=a;a=d;id=h21(c+11.7);}else b=min(b,d);}return vec2(sqrt(b)-sqrt(a),id);}`)
      .replace('#include <color_fragment>', `vec2 bq=vec2(vB.x,vB.y*3.1);bq+=vec2(vn(bq*vec2(1.2,.7))-.5,(vn(bq*1.1+7.)-.5)*1.3)*.9+vec2(vn(bq*vec2(4.,5.))-.5,vn(bq*vec2(4.,6.)+9.)-.5)*vec2(.36,.5);vec2 pl=plate(bq);float bf=clamp(1.-max(fwidth(bq.x),fwidth(bq.y))*.8,0.,1.),fur=smoothstep(.0,.42,pl.x)*(.75+.25*smoothstep(.3,.6,vn(bq*vec2(3.,9.)))),fine=vn(vec2(vB.x*9.,vB.y*26.));
vec3 bc=mix(vec3(.215,.172,.138),vec3(.285,.245,.205),pl.y);bc=mix(bc,vec3(.25,.155,.105),step(.86,fract(pl.y*7.3))*.5);bc*=.74+.42*fine;bc=mix(vec3(.105,.082,.064),bc,mix(.7,fur,bf));bc=mix(bc,vec3(.17,.19,.10),.35*smoothstep(.55,.75,fbm(vec2(vB.x*.4,vB.y*.8)))*smoothstep(3.5,0.,vB.z));bc*=mix(.72,1.,smoothstep(-.1,.7,vB.z));diffuseColor.rgb=bc*.82;
float bh=(fur*.022+fine*.006)*bf;`)
      .replace('#include <lights_physical_fragment>', DULL)
      .replace('#include <normal_fragment_maps>', `{vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition);vec3 r1=cross(Y,normal),r2=cross(normal,X);float D=dot(X,r1)*faceDirection;vec3 gr=sign(D)*(dFdx(bh)*r1+dFdy(bh)*r2);normal=normalize(abs(D)*normal-gr);}`);
  };
  return m;
}
export const pineTall = H;
export function needleMat(U, fine) {
  const leaf = new THREE.MeshStandardMaterial({ map: spray(fine), alphaTest: .33, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .32 }); leaf.onBeforeCompile = s => { s.uniforms.uTime = U.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 ip=instanceMatrix[3].xyz;transformed.x+=.0045*position.y*sin(uTime*1.1+ip.x*.3+position.z*.6);transformed.z+=.0035*position.y*sin(uTime*1.4+ip.z*.3+position.x*.7);');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_physical_fragment>', DULL).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*.06;'); }; return leaf;
}
export const leafOf = U => needleMat(U);      // for the pines along the roads (roadwoods.js)
export function buildGrove(world, terrain, U, grass) {
  const list = pines(world), group = new THREE.Group(); group.name = 'Pine grove'; const bark = barkOf(), o = new THREE.Object3D(), c = new THREE.Color();
  const leaf = needleMat(U);
  const kinds = touch ? [0, 8.5] : [0, 9.5, 0, 6.8], sets = kinds.map(() => []); list.forEach((t, i) => sets[i % kinds.length].push(t));
  sets.forEach((set, k) => { const T = pine(k * 131 + 17, kinds[k]), W = new THREE.InstancedMesh(T.wood, bark, set.length), L = new THREE.InstancedMesh(needles(T), leaf, set.length); set.forEach(([x, z, h], i) => { const q = Math.abs(Math.sin(x * 12.9 + z * 78.2)); o.position.set(x, terrain.heightAt(x, z), z); o.rotation.set(0, q * 6.283, 0); o.scale.setScalar(h / H); o.updateMatrix(); W.setMatrixAt(i, o.matrix); L.setMatrixAt(i, o.matrix); const v = .85 + q * .3; W.setColorAt(i, c.setRGB(v, v, v)); L.setColorAt(i, c.setRGB(v, v, v * .95)); });
    const all = L.geometry.index.count, thin = f => L.geometry.setDrawRange(0, Math.floor(all * f / 6) * 6); L.onBeforeShadow = () => thin(.6); L.onBeforeRender = (r, s, cam) => thin(cam.userData.mirror ? .4 : 1); for (const m of [W, L]) { m.castShadow = m.receiveShadow = true; group.add(m); } });
  // How thick the needles lie, as a small picture: for the carpet, and to keep the blades of grass out of it.
  const [x0, z0, x1, z1] = BOX, NX = (x1 - x0) / 1, NZ = (z1 - z0) / 1, px = new Uint8Array(NX * NZ); for (const t of list) for (let j = Math.max(0, Math.floor(t[1] - z0) - 11); j < Math.min(NZ, t[1] - z0 + 11); j++) for (let i = Math.max(0, Math.floor(t[0] - x0) - 11); i < Math.min(NX, t[0] - x0 + 11); i++) { const x = x0 + i + .5, z = z0 + j + .5; px[j * NX + i] = Math.max(px[j * NX + i], terrain.paved(x, z) ? 0 : 255 * Math.max(0, Math.min(1, 1.15 - Math.hypot(t[0] - x, t[1] - z) / 9))); } const lie = new THREE.DataTexture(px, NX, NZ, THREE.RedFormat); lie.minFilter = lie.magFilter = THREE.LinearFilter; lie.needsUpdate = true;
  const rect = new THREE.Vector4(x0, z0, x1 - x0, z1 - z0), lay = `uniform sampler2D tBed;uniform vec4 uBed;float litter(vec2 p){vec2 q=(p-uBed.xy)/uBed.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 0.;return smoothstep(.42,.6,texture2D(tBed,q).r+(vn(p*.55)-.5)*.3+(vn(p*2.7)-.5)*.13);}`, give = s => Object.assign(s.uniforms, { tBed: { value: lie }, uBed: { value: rect } });
  const { cell } = terrain.g, gx = terrain.g.x0, gz = terrain.g.z0, i0 = Math.ceil((x0 - gx) / cell), i1 = Math.floor((x1 - gx) / cell), j0 = Math.ceil((z0 - gz) / cell), j1 = Math.floor((z1 - gz) / cell), P = [], I = [], w = i1 - i0 + 1; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = gx + i * cell, z = gz + j * cell; P.push(x, terrain.heightAt(x, z) + .012, z); if (i < i1 && j < j1 && px[Math.min(NZ - 1, Math.floor(z - z0 + 1)) * NX + Math.min(NX - 1, Math.floor(x - x0 + 1))] > 60) { const a = (j - j0) * w + i - i0; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } }      // the same triangles as the ground
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.onBeforeCompile = s => { give(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;${noise}${lay}
float straw(vec2 p,float a){a+=(vn(p*1.7)-.5)*1.6;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p;return vn(q*vec2(6.,85.));}`).replace('#include <color_fragment>', `vec2 q=vP.xz;float lit=litter(q);if(lit<.01)discard;float f=clamp(1.-fwidth(q.x+q.y)*30.,0.,1.),a=mix(.5,straw(q,.3),f),b=mix(.5,straw(q+31.,1.5),f),d=mix(.5,straw(q+57.,2.5),f),big=fbm(q*.8),mid=vn(q*6.);float top=max(a,max(b,d));
vec3 k=mix(vec3(.085,.04,.022),vec3(.36,.185,.095),smoothstep(.45,.97,top));k=mix(k,vec3(.46,.31,.19),.6*smoothstep(.8,.98,b)*f);k*=.62+.5*big+.28*mid;k=mix(k,vec3(.10,.13,.04),.55*smoothstep(.66,.8,vn(q*1.1+40.))*smoothstep(.5,.8,vn(q*7.)));diffuseColor=vec4(k,lit*smoothstep(0.,.5,lit+(top-.5)*.5));`).replace('#include <lights_physical_fragment>', DULL); };
  const floor = new THREE.Mesh(g, m); floor.receiveShadow = true; floor.renderOrder = -1; floor.name = 'Pine needles'; group.add(floor);
  // twigs and cones that came down
  const r = rng(77), bits = [], at = () => { for (let i = 0; i < 40; i++) { const t = list[Math.floor(r() * list.length)], x = t[0] + (r() - .5) * 12, z = t[1] + (r() - .5) * 12; if (bed(list, x, z) > .6 && !list.some(t => Math.hypot(t[0] - x, t[1] - z) < .8) && !terrain.block?.(x, z) && terrain.padAt?.(x, z) === undefined) return V(x, terrain.heightAt(x, z) + .02, z); } };
  for (let i = 0; i < (touch ? 60 : 150); i++) { const p = at(); if (!p) continue; let a = r() * 6.283; const n = 3, l = .12 + r() ** 3 * 1.1, Q = [p]; for (let k = 1; k <= n; k++) { a += (r() - .5) * .8; const e = Q[k - 1], x = e.x + Math.cos(a) * l / n, z = e.z + Math.sin(a) * l / n; Q.push(V(x, terrain.heightAt(x, z) + .015 + r() * .025, z)); } const t = .006 + l * .011; bits.push(tube(Q, [t, t, t * .8, t * .5], 4)); if (l > .5) { const e = Q[1], b = a + .9; bits.push(tube([e, V(e.x + Math.cos(b) * l * .3, e.y + .02, e.z + Math.sin(b) * l * .3)], [t * .7, t * .3], 4)); } }
  for (let i = 0; i < (touch ? 25 : 60); i++) { const p = at(); if (!p) continue; const s = .032 + r() * .012, e = new THREE.SphereGeometry(s, 7, 5); e.scale(1, 1.55, 1); e.rotateX(1.57); e.rotateY(r() * 6); e.translate(p.x, p.y + s * .6, p.z); bits.push(e); }
  const twigs = new THREE.Mesh(mergeGeometries(bits), new THREE.MeshStandardMaterial({ color: 0x4a3b31, roughness: 1 })); twigs.receiveShadow = true; group.add(twigs);
  // No blades of grass on the needles.
  const gm = grass.material, old = gm.onBeforeCompile; gm.onBeforeCompile = (s, r) => { old(s, r); give(s); s.vertexShader = s.vertexShader.replace('vec2 root(){', lay + '\nvec2 root(){').replace('float ht=', 'k*=1.-smoothstep(.1,.5,litter(w));float ht='); }; gm.customProgramCacheKey = () => 'grass and needles'; gm.needsUpdate = true;
  return group;
}
