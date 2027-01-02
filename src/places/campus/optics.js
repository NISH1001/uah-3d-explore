// The Optics Building and the Materials Science Building beside the all-way stop on John Wright Drive. Outlines from OpenStreetMap, heights from the 2024 lidar, looks after a photo taken from the street:
// bands of blue glass between pale ledges over a storey and a half of small panes, a plain wing of cast panels, and blue stacks on the roof. The sides one does not see from there are inferred.
import * as THREE from 'three';
import noise from '../../render/noise.glsl.js';
export const OPTICS = 666672592, MATERIALS = -8300;
const MAIN = [[469.66, 30.43], [469.66, 27.87], [473.17, 27.92], [512.54, 30.15], [524.36, 30.04], [530.54, 30.07], [540.46, 39.67], [531.3, 48.94], [540.64, 57.73], [530.87, 67.72], [524.85, 67.73], [512.87, 67.94], [481.81, 68.03], [469.82, 68.14]], WEST = [[461.39, 30.43], [469.7, 30.43], [469.85, 68.13], [461.67, 68.13]];
const LINK = [[516.48, 67.8], [524.84, 67.7], [524.85, 77.2], [516.9, 78.5]], ROUND = [[504.83, 106], [502.9, 107.08], [502.8, 104.15], [500.5, 99.92], [495.86, 98.21], [491.23, 99.71], [488.8, 104.15], [488.8, 112.52], [490.52, 116.46], [494.2, 118.51], [505, 118.4]];
const WING = [[516.88, 78.31], [524.85, 76.99], [533.53, 78.33], [542.12, 82.45], [549.11, 88.34], [554.2, 95.95], [542.71, 102.55], [541.05, 99.99], [530.61, 106.09], [530.57, 126], [517.06, 126], [517.08, 122.12], [514.44, 122.09], [513.25, 120.95], [513.25, 118.39], [504.83, 118.4], [504.64, 87.75], [516.89, 87.7]];
const LAB = [[517.07, 125.5], [561, 125.5], [561.03, 140.58], [563.14, 140.58], [564.7, 142.17], [564.64, 154.31], [563.19, 155.62], [561.31, 155.66], [561.19, 160.6], [522.62, 160.95], [521.53, 159.96], [521.31, 150.85], [517.02, 150.82]], UPPER = [[517.2, 129.4], [551.8, 129.4], [551.8, 154.4], [521.4, 154.4], [521.4, 150.8], [517.2, 150.8]];
const box = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]], TOWERS = [[box(469.6, 483, 60, 72.5), 25.4], [box(473.2, 477.7, 25.9, 31), 24.4], [box(516.1, 520.8, 25.6, 36), 24.4], [box(516.5, 524.8, 66, 72.1), 24.4]];

// One outline becomes two buildings, each with its name, as on any map.
export function newOptics(world) {
  const b = world.buildings.find(b => b.id === OPTICS), ring = l => [...l, l[0]], both = { ...b }; delete both.bounds;
  Object.assign(b, { name: 'Optics Building', pts: ring([WEST[0], ...MAIN, WEST[3]]), h: 21.4 }); world.buildings.push({ ...both, id: MATERIALS, name: 'Materials Science Building', h: 16.3, pts: ring([LINK[0], LINK[1], ...WING.slice(1, 10), ...LAB.slice(1), WING[10], ...WING.slice(11, 16), ...ROUND.slice(0, -1).reverse(), ...WING.slice(16)]) });
}
function walls() {
  const m = new THREE.MeshStandardMaterial({ color: 0xbba88a, side: THREE.DoubleSide, name: 'wall' });
  // wall: metres along and above the ground, the height of the wall, and its sort: 0 cast panels, 1 bands of glass, 2 blue metal
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 wall;varying vec4 vWl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWl=wall;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vWl;${noise}`).replace('#include <color_fragment>', `
vec2 p=vWl.xy;float H=vWl.z,K=vWl.w,px=max(length(fwidth(p))*.7,.001),near=clamp(1.2-px*7.,0.,1.),gl=0.;vec3 c=diffuseColor.rgb*(.86+.16*fbm(p*.22)+.1*vn(p*vec2(1.6,.35))+.06*vn(p*38.)*near);c*=1.-.16*smoothstep(.45,.8,vn(vec2(p.x*1.1,3.)))*smoothstep(3.5,0.,H-p.y);
if(K>3.5){float lv=step(.45,p.y)*smoothstep(.35,.5,abs(fract(p.y/.11)-.5)*1.6);c=mix(vec3(.02,.019,.018),vec3(.09,.08,.07),lv*clamp(1.3-px*8.,.3,1.));}
else if(K>2.5){float f=(H-.9)/4.,y=p.y/f,k=fract(y)*f,b=f*.36,t=f*.36+1.45;float j=max(1.-smoothstep(.02,.02+px,abs(k-b+.12)),max(1.-smoothstep(.02,.02+px,abs(k-t-.12)),1.-smoothstep(.02,.02+px,abs(fract(p.x/6.1)-.5)*6.1)*step(b,k)));c=vec3(.52,.41,.29)*(.86+.16*fbm(p*.22)+.1*vn(p*vec2(1.6,.35)))*(1.-.38*j*clamp(1.5-px*4.,.3,1.));c*=1.-.14*smoothstep(.5,.85,vn(vec2(p.x*1.3,floor(y)*3.)))*smoothstep(1.3,0.,b-k)*step(k,b);
 if(y<4.&&k>b&&k<t){float bar=smoothstep(.74-px,.752,abs(fract(p.x/1.52)-.5)*1.52);vec3 g=mix(vec3(.1,.16,.23),vec3(.2,.28,.36),.4*h21(vec2(floor(p.x/1.52+.5),floor(y)))+.6*fbm(p*.12+4.));c=mix(g,vec3(.05,.06,.07),bar*.8);gl=1.-bar*.6;}}
else if(K>1.5){c=vec3(.052,.115,.21)*(.85+.3*fbm(p*.6));c*=1.-.25*near*step(.94,fract(p.y/1.2));}
else if(K<.5){vec2 q=abs(fract(p/vec2(6.1,1.62))-.5)*vec2(6.1,1.62);float j=max(smoothstep(3.05-.035-px,3.05-.012,q.x),smoothstep(.81-.035-px,.81-.012,q.y));c*=1.-.3*j*clamp(1.4-px*3.,.25,1.);c*=.97+.06*h21(floor(p/vec2(6.1,1.62)+.5));}
else{float base=min(6.2,H*.34),n=floor((H-1.5-base)/4.+.5),f=(H-1.5-base)/n,y=(p.y-base)/f,k=fract(y)*f;
 if(p.y>.45&&p.y<base-.35){vec2 q=abs(fract(p/vec2(1.22,1.14))-.5)*vec2(1.22,1.14);float bar=max(smoothstep(.61-.045-px,.61-.03,q.x),smoothstep(.57-.045-px,.57-.03,q.y));vec3 g=vec3(.022,.034,.045)*(.8+.5*h21(floor(p/vec2(1.22,1.14))));c=mix(g,vec3(.5,.5,.47),bar*clamp(1.3-px*3.,.3,1.));gl=1.-bar;}
 else if(p.y>base&&p.y<H-1.5&&k>.7){vec2 q=vec2(abs(fract(p.x/1.52)-.5)*1.52,abs(k-.7-(f-.7)*.5));float bar=smoothstep(.76-.03-px,.76-.018,q.x)*clamp(1.3-px*4.,.2,1.)+smoothstep(.03+px,.02,q.y)*.5*near;float r=h21(vec2(floor(p.x/1.52+.5),floor(y)));vec3 g=mix(vec3(.075,.115,.155),vec3(.15,.205,.255),.35*r+.65*fbm(p*.12+9.));c=mix(g,vec3(.03,.045,.06),min(bar,1.)*.75);gl=1.-min(bar,1.)*.6;}}
diffuseColor.rgb=c;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(K>1.5&&K<2.5?.45:.9,.07,gl);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=.25*gl;');
  }; m.customProgramCacheKey = () => 'optics'; return m;
}
export function buildOptics(terrain, world) {
  const base = world.buildings.find(b => b.id === OPTICS).base, group = new THREE.Group(), pos = [], wall = [], top = [], tri = (P, W) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...P[i]); wall.push(...W[i]); } };
  const body = (p, H, sort, from = -.9, pick) => {
    if (THREE.ShapeUtils.area(p.map(([x, z]) => new THREE.Vector2(x, z))) < 0) p = [...p].reverse(); let run = 0;
    p.forEach((a, i) => { const b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, kind = pick ? pick(a, b) : sort, at = (s, y, o = 0) => [a[0] + ux * s + uz * o, base + y, a[1] + uz * s - ux * o], W = (s, y, k = kind) => [run + s, y, H, k];
      tri([at(0, from), at(0, H), at(L, H), at(L, from)], [W(0, from), W(0, H), W(L, H), W(L, from)]);
      // near the ends of the plain sides a deep opening with louvres on every floor
      if (kind === 3 && L > 12) for (const s0 of [0, L - 4.4]) { const sheet = (s, t, y0, y1, o, k) => { const q = [[s, y0], [s, y1], [t, y1], [t, y0]]; tri(q.map(([a, b]) => at(a, b, o)), q.map(([a, b]) => [run + a, b - (k > 3.5 ? y0 : 0), H, k])); }; sheet(s0, s0 + 4.4, 0, H - .3, .03, 0); for (let i = 0; i < 4; i++) sheet(s0 + 1.3, s0 + 3.1, i * (H - .9) / 4 + .5, (i + 1) * (H - .9) / 4 - .25, .05, 4); }
      const ledge = (y0, y1, o) => { const e = o, q = [[at(-e, y0, o), at(-e, y1, o), at(L + e, y1, o), at(L + e, y0, o)], [at(-e, y1, o), at(0, y1), at(L, y1), at(L + e, y1, o)], [at(0, y0), at(-e, y0, o), at(L + e, y0, o), at(L, y0)]]; for (const P of q) tri(P, [W(0, 0, 0), W(0, y1 - y0, 0), W(L, y1 - y0, 0), W(L, 0, 0)]); };
      if (kind === 1) { const g = Math.min(6.2, H * .34), n = Math.floor((H - 1.5 - g) / 4 + .5), f = (H - 1.5 - g) / n; for (let k = 0; k < n; k++) { ledge(g + k * f - .05, g + k * f + .14, .18); ledge(g + k * f + .5, g + k * f + .7, .18); } ledge(H - 1.5, H - 1.15, .22); } if (kind < 2 && from < 0) ledge(H - .3, H + .05, .28); run += L; });
    const s = new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)))); s.rotateX(-Math.PI / 2); s.translate(0, base + H - (sort < 2 && from < 0 ? .5 : 0), 0); const g = s.toNonIndexed().getAttribute('position').array; for (const v of g) top.push(v);
  };
  body(MAIN, 21.6, 1); body(WEST, 11.2, 0); for (const [p, h] of TOWERS) body(p, h, 0); body(LINK, 11.2, 1); body(ROUND, 7.2, 0); body(WING, 11.4, 0); body(LAB, 16.3, 1, -.9, (a, b) => (a[1] + b[1]) / 2 > 141 ? 3 : 1); body(UPPER, 22, 0, 15.5);
  const tube = (x, z, r, y0, y1, n = 14) => body(Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, z + Math.sin(i / n * 6.2832) * r]), y1 - 0, 2, y0);
  tube(562.2, 142.3, 1.25, 16, 30.4); tube(562.2, 142.3, 2, 15.5, 24.4); for (const z of [127.8, 156.6]) { tube(543, z, 2.1, 15.5, 18.6); tube(543, z, 1.5, 18, 20.8); } for (const z of [140.9, 145.1]) body(box(551, 561.4, z - .8, z + .8), 20.8, 2, 18.9);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('wall', new THREE.Float32BufferAttribute(wall, 4)); g.computeVertexNormals(); const m = new THREE.Mesh(g, walls()); m.castShadow = m.receiveShadow = true;
  const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(top, 3)); t.computeVertexNormals(); const roof = new THREE.Mesh(t, new THREE.MeshStandardMaterial({ color: 0xa9a79f, roughness: .95, side: THREE.DoubleSide })); roof.castShadow = roof.receiveShadow = true; group.add(m, roof);
  // the entrance on the slanted front: a pale frame with two glass doors, a round column, a step; low posts with lamps along the drive
  { const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: .7 }), pale = M(0xcfcabd), dark = new THREE.MeshStandardMaterial({ color: 0x10181f, roughness: .1, metalness: .5 }), a = MAIN[5], b = MAIN[6], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, put = (mat, s, y, o, w, h, d) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); q.position.set(a[0] + ux * s + uz * o, base + y + h / 2, a[1] + uz * s - ux * o); q.rotation.y = -Math.atan2(uz, ux); q.castShadow = q.receiveShadow = true; group.add(q); }, c = L * .5, f = Math.max(terrain.heightAt(a[0] + ux * c + uz * 2, a[1] + uz * c - ux * 2) - base, 0);
    put(dark, c, f, .1, 4.4, 3.3, .16); for (const s of [-2.3, -.06, 2.3]) put(pale, c + s, f, .16, s === -.06 ? .16 : .34, 3.4, .26); for (const y of [2.25, 3.3]) put(pale, c, f + y, .16, 4.9, y > 3 ? .4 : .14, .28); put(pale, c, f + 4.6, 1.5, 8, .55, 3); put(M(0xa8a398), c, f - .5, 1.7, 7, .54, 3.4);
    for (const s of [-3.4, 3.4]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(.33, .33, 5.2, 16), pale); q.position.set(a[0] + ux * (c + s) + uz * 2.5, base + f + 2.1, a[1] + uz * (c + s) - ux * 2.5); q.castShadow = q.receiveShadow = true; group.add(q); }
    const P = []; for (let i = 0; i < 9; i++) P.push([537.2 + i * 1.62, 30.7 + i * 1.62]); const I = new THREE.InstancedMesh(new THREE.CylinderGeometry(.1, .1, 1.05, 10), pale, P.length), o = new THREE.Object3D(); P.forEach(([x, z], i) => { o.position.set(x, terrain.heightAt(x, z) + .5, z); o.updateMatrix(); I.setMatrixAt(i, o.matrix); }); I.castShadow = true; group.add(I); }
  group.name = 'Optics and Materials Science'; return group;
}
