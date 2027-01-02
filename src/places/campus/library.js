import * as THREE from 'three';
import { Kit, looks, sign } from '../town/outer.js';
import { skin } from './jones.js';

// The M. Louis Salmon Library: three buildings in a row, of 1969 (north, white frame), 1976 (brick towers round a glass core) and 2001 (south, the entrance).
// Places and heights from the 2024 lidar, materials from photos of the south front and the two long sides. The north side was only seen from far away.
export const LIBRARY = 87450644, LIBRARY_DOOR = [362.4, -646.5, 362.5, -658];
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export function buildLibrary() {
  const M = { ...looks(),
    red: skin(0x84402f, 'vec2 q=vec2(vW.x/.215+.5*mod(floor(vW.y/.075),2.),vW.y/.075),f=fract(q);float fd=clamp(1.-fwidth(q.y)*2.,0.,1.);diffuseColor.rgb*=(.84+.36*mix(.45,h21(floor(q)),fd))*(.92+.16*fbm(vW*.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.2,.13),max(step(.95,f.x),step(.86,f.y))*fd*.55);'),
    ribbed: skin(0x5d2f22, 'float w=fwidth(vW.x),f=abs(fract(vW.x/.3)-.5);diffuseColor.rgb*=(.86+.2*fbm(vW*.8))*(1.-.4*smoothstep(.3,.36,f)*clamp(1.-w*3.,0.,1.));'),
    cream: skin(0xd0bd94, 'vec2 q=vec2(vW.x/1.55,(vW.y-9.7)/3.05),f=abs(fract(q+.5)-.5)*vec2(1.55,3.05);float a=max(fwidth(vW.y),.004);diffuseColor.rgb*=(.93+.13*fbm(vW*.8))*(1.-.35*(1.-smoothstep(.015,.015+a,min(f.x,f.y)))*min(1.,.04/a));'),
    concrete: skin(0xdcdad2, 'diffuseColor.rgb*=.9+.12*fbm(vW*vec2(1.6,.5));'), stained: skin(0xc9c8c0, 'diffuseColor.rgb*=.84+.2*fbm(vec2(vW.x*2.4,vW.y*.3));'),
    curtain: skin(0x10161a, 'float v=fract((23.2-vW.y)/3.77),a=max(fwidth(vW.x),.004),n=smoothstep(.29,.3,v);vec2 p=vec2(floor(vW.x/1.5),floor((23.2-vW.y)/3.77));vec3 c=mix(vec3(.014,.016,.018),diffuseColor.rgb*(1.6+1.6*h21(p)),n);c=mix(c,vec3(.3,.24,.15),step(.955,v)*.8);float m=1.-smoothstep(.03,.03+a,abs(fract(vW.x/1.5+.5)-.5)*1.5);diffuseColor.rgb=mix(c,vec3(.03,.028,.026),max(m,1.-smoothstep(.008,.012,abs(v-.3)))*min(1.,.06/a));', { roughness: .16, metalness: .3 }),
    rust: skin(0x6b3423, 'diffuseColor.rgb*=.7+.6*fbm(vW*5.);'), marble: skin(0xe6e2d8, 'diffuseColor.rgb*=.82+.25*fbm(vW*4.);') };
  const K = new Kit(M), B = 8.6, box = (m, x0, x1, z0, z1, y0, y1, lid = m) => K.prism(m, rect(x0, x1, z0, z1), y0, y1, lid), cap = (x0, x1, z0, z1, y, w = .24, m = M.concrete) => { for (const [a, b] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]]) K.bar(m, [a[0], y, a[1]], [b[0], y, b[1]], w); };

  // 1969: a white frame on a terrace, brick between its columns, and a top that slopes back
  box(M.concrete, 350.5, 385, -790.8, -746.6, B, 11.6, M.stone); const NX0 = 353.4, NX1 = 382.3, NZ0 = -790.3, NZ1 = -747.8; box(M.ribbed, NX0 + .35, NX1 - .35, NZ0 + .35, NZ1 - .35, 11.5, 22.2, null);
  const sides = [[[NX1, NZ0], [NX0, NZ0], 4], [[NX0, NZ0], [NX0, NZ1], 6], [[NX0, NZ1], [NX1, NZ1], 4], [[NX1, NZ1], [NX1, NZ0], 6]];
  for (const [a, b, n] of sides) { const s = K.side(a, b); for (let i = 0; i <= n; i++) s.box(M.concrete, i ? i < n ? s.L * i / n : s.L - .6 : .6, 11.4, -.12, i % n ? .75 : 1.2, 10.6, .5); s.box(M.concrete, s.L / 2, 11.5, -.15, s.L, .55, .42); }
  box(M.concrete, NX0 - .1, NX1 + .1, NZ0 - .1, NZ1 + .1, 21.7, 23.35, null); { const lo = rect(NX0 - .1, NX1 + .1, NZ0 - .1, NZ1 + .1), hi = rect(NX0 + .75, NX1 - .75, NZ0 + .75, NZ1 - .75), inn = rect(NX0 + 1.1, NX1 - 1.1, NZ0 + 1.1, NZ1 - 1.1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, q = (p, y) => [p[0], y, p[1]]; K.quad(M.concrete, [q(lo[i], 23.35), q(lo[j], 23.35), q(hi[j], 25.45), q(hi[i], 25.45)]); K.quad(M.concrete, [q(hi[i], 25.45), q(hi[j], 25.45), q(inn[j], 25.45), q(inn[i], 25.45)]); K.quad(M.concrete, [q(inn[i], 23.4), q(inn[j], 23.4), q(inn[j], 25.45), q(inn[i], 25.45)]); } }
  K.slab(M.roof, rect(NX0 + 1, NX1 - 1, NZ0 + 1, NZ1 - 1), 23.49); K.prism(M.concrete, [[360.5, -788.2], [369, -788.2], [369, -783], [379.2, -783], [379.2, -774.6], [360.5, -774.6]], 23.4, 27.8, M.roof); box(M.grey, 367.5, 372, -771.3, -769, 23.4, 27); for (const [x, z] of [[357, -765], [357, -757], [376, -764], [364, -756]]) box(M.grey, x - 1, x + 1, z - 1, z + 1, 23.4, 24.6);
  { const w = K.side([NX0, NZ0], [NX0, NZ1]), c = w.L * 4.5 / 6; w.box(M.concrete, c, 14.6, .15, 6.2, .9, .9); w.face(M.dark, c - 2.9, c + 2.9, 11.6, 14.6, -.28); w.glaze(c - 2.6, c + 2.6, 11.65, 14.5, 4, [13.9], -.24, M.grey, .07); }      // the first front door
  { const n = K.side([NX1, NZ0], [NX0, NZ0]); n.box(M.grey, n.L * .62, 10.6, .52, 3.4, 3.4, .1); n.box(M.dark, n.L * .62 + 4, 11.6, .1, 1.1, 2.2, .3); }
  box(M.red, 383.6, 389.7, -761.2, -754.9, B, 24.85, null); K.slab(M.roof, rect(383.6, 389.7, -761.2, -754.9), 24.64); cap(383.75, 389.55, -761.05, -755.05, 24.85, .3, M.red); box(M.curtain, 382, 383.8, -760, -756.5, 11, 23.14, M.roof);
  for (let i = 0; i < 6; i++) box(M.dark, 384.9 + i * .3, 385.2 + i * .3, -754, -752.4, 11.35 - i * .27, 11.42 - i * .27); for (const z of [-754, -752.4]) { K.bar(M.dark, [384.6, 12.55, z], [386.8, 10.9, z], .05); K.bar(M.dark, [386.8, 9.8, z], [386.8, 10.9, z], .05); }      // steps down from the terrace
  box(M.curtain, 360.6, 367, -748, -732, B, 23.5, M.roof);

  // 1976: pairs of brick towers on the four sides of a glass core
  K.prism(M.curtain, [[356.4, -733], [371.6, -733], [376.8, -727.2], [376.8, -711.6], [371.2, -705.6], [355.6, -705.6], [350.8, -711.6], [350.8, -727.2]], B, 23.55, M.roof);
  const TOWERS = [[356.5, 362, -739.3, -732.2], [365.4, 371.7, -739.4, -732.2], [343.65, 351.4, -727.5, -721], [343.4, 351.4, -718.35, -711.9], [376.3, 383.7, -726.85, -720.5], [376.3, 383.6, -717.75, -711.3], [355.5, 361.95, -706.7, -699.4], [364.7, 371.15, -706.45, -699.3]];
  for (const t of TOWERS) { box(M.red, ...t, B, 25.22, null); K.slab(M.roof, rect(...t), 23.6); cap(t[0] + .13, t[1] - .13, t[2] + .13, t[3] - .13, 25.2, .28, M.red); K.prism(M.red, rect(t[0] + .3, t[1] - .3, t[2] + .3, t[3] - .3), 23.6, 25.2, null); }
  box(M.curtain, 376, 382.5, -720.6, -717.6, B, 23.5, M.roof); box(M.curtain, 344.7, 351.4, -721.1, -718.2, B, 23.5, M.roof); box(M.curtain, 361.8, 364.8, -706, -699.8, B, 23.5, M.roof);
  for (const [a, b, z] of [[[382.52, -717.7], [382.52, -720.5], 0], [[344.68, -721], [344.68, -718.3], 1]]) { const s = K.side(a, b); s.glaze(.35, s.L - .35, 9.9 + z * .2, 12.4, 2, [], .04, M.warm, .07); }
  // the brick walls that hide the doors there
  for (const [x0, x1, z0, z1] of [[383.7, 388.4, -723.2, -722.9], [388.1, 388.4, -723.2, -718.8], [339.1, 343.7, -724.1, -723.8], [339.1, 339.4, -724.1, -717.2]]) { box(M.red, x0, x1, z0, z1, B, 12.95); }

  // 2001: the south building
  box(M.red, 350.7, 376.7, -712, -694.5, B, 19.65, M.roof); box(M.curtain, 376.62, 376.8, -705.5, -704.2, 9.9, 19.3); box(M.curtain, 350.6, 350.8, -705.5, -704.2, 9.9, 19.3); for (const [a, b, d] of [[348.7, 352, 1], [374.7, 378, -1]]) { box(M.concrete, a - .2, b + .2, -700.2, -695.6, 14.55, 15.71); box(M.dark, d > 0 ? 350.6 : 376.6, d > 0 ? 350.8 : 376.8, -699.4, -697.2, 10, 12.4); }
  const WING = [[340.3, -695.7], [387, -695.4], [387, -679], [383, -679], [383, -675.4], [374, -675.4], [374, -665.8], [351.8, -665.8], [351.8, -675.4], [343, -675.4], [343, -679], [340.3, -679]]; K.prism(M.red, WING, B, 19.5, M.roof);
  for (const [a, b] of [[[340.27, -695.7], [340.27, -678.97]], [[387.03, -678.97], [387.03, -695.4]]]) { const s = K.side(a, b); s.face(M.cream, 0, s.L, B, 21.3, .02); s.box(M.concrete, s.L / 2, 21.2, -.1, s.L + .1, .16, .4); } for (const [x0, x1, z0, z1] of [[340.3, 340.65, -695.7, -679], [386.65, 387, -695.4, -679]]) box(M.cream, x0, x1, z0, z1, 19.4, 21.25);
  for (const [a, b] of [[[340.25, -678.97], [343, -678.97]], [[383, -678.97], [387.05, -678.97]]]) { const s = K.side(a, b); s.face(M.cream, 0, s.L, B, 19.55, .02); s.box(M.concrete, s.L / 2, 19.5, -.05, s.L, .14, .3); }
  for (const [a, b] of [[343, 352], [374, 383]]) { box(M.red, a, b, -680.5, -675.4, 19.3, 20.9, M.roof); cap(a + .1, b - .1, -680.4, -675.5, 20.95, .22, M.concrete); } for (const [a, b] of [[348, 351.9], [374, 377.7]]) { box(M.cream, a, b, -675.5, -667, B, 15.65, M.roof); cap(a + .1, b - .1, -675.4, -667.1, 15.72, .2, M.concrete); }
  for (const s of [-1, 1]) { const m = x => 362.9 + s * x, r = (a, b) => [Math.min(m(a), m(b)), Math.max(m(a), m(b))]; box(M.red, ...r(6.7, 10.9), -672, -665.5, B, 21.3, M.roof); cap(...r(6.85, 10.75), -671.9, -665.6, 21.3, .24, M.concrete); box(M.cream, ...r(5, 6.75), -672, -665.7, 15, 21.15, M.roof); cap(...r(5.1, 6.65), -671.9, -665.8, 21.17, .2, M.concrete);
    box(M.red, ...r(5.35, 6.3), -659.9, -658.9, B, 14.5); box(M.red, ...r(5.35, 6.3), -664.3, -663.3, 15.5, 16.75); K.box(M.dark, m(5.83), 16.75, -663.8, 1.1, .1, 1.1); box(M.red, ...r(7.6, 10.4), -665.6, -662.6, B, 14.6); }
  box(M.cream, 357.7, 368, -667.5, -666.2, 15.5, 18.2, null); { const s = K.side([357.8, -666.2], [368, -666.2]); for (const c of [1.7, 5.1, 8.5]) { s.face(M.glass, c - 1.45, c + 1.45, 15.95, 17.6, .04); for (const o of [-1.45, -.5, .5, 1.45]) s.box(M.dark, c + o, 15.95, .06, .08, 1.65, .08); for (const y of [15.9, 17.05, 17.56]) s.box(M.dark, c, y, .06, 2.9, .07, .08); } }
  box(M.stained, 355.8, 369.6, -666.6, -663, 18.02, 19.62); box(M.stained, 352.3, 373, -665.6, -657.8, 14.42, 15.8); for (const [x0, x1, z0, z1, y] of [[355.7, 369.7, -666.6, -662.9, 19.62], [352.2, 373.1, -665.6, -657.7, 15.8]]) { cap(x0 + .1, x1 - .1, z0, z1 - .1, y, .2, M.concrete); }
  { const s = K.side([355.6, -662.4], [370.2, -662.4]), n = 12; s.glaze(0, s.L, 10.8, 14.42, n, [13.1], 0, M.dark, .09); for (const c of [3.65, 6.1, 8.5, 10.95]) { s.box(M.dark, c, 10.8, .05, .14, 2.35, .12); s.box(M.grey, c - .25, 11.6, .12, .05, .55, .06); s.box(M.grey, c + .25, 11.6, .12, .05, .55, .06); } K.slab(M.soffit, rect(352.4, 372.9, -665.5, -657.9), 14.41); for (const x of [358, 362.6, 367.2]) K.box(M.lamp, x, 14.36, -660, .5, .04, .5); }

  // the ring of steel and white stones in front, on its round base
  { const c = [362, -623.9], y = 10.12, X = new THREE.Matrix4().makeRotationX(-.6).scale(new THREE.Vector3(.68, .68, .68)).setPosition(c[0], y + 1.28, c[1]), put = (m, g) => { g.applyMatrix4(X); K.put(m, g); }; K.tube(M.stained, c[0], 9.6, c[1], 1.5, 1.5, y - 9.6, 40);
    for (const z of [-.42, .42]) put(M.rust, new THREE.RingGeometry(1.72, 2.1, 48).translate(0, 0, z)); put(M.rust, new THREE.CylinderGeometry(2.02, 2.02, .84, 48, 1, true).rotateX(Math.PI / 2)); put(M.rust, new THREE.CylinderGeometry(1.76, 1.76, .84, 48, 1, true).rotateX(Math.PI / 2));
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; put(M.marble, new THREE.DodecahedronGeometry(.3, 0).scale(.95, .75, .85).rotateZ(a + i).translate(Math.cos(a) * 1.18, Math.sin(a) * 1.18, .05)); put(M.rust, new THREE.BoxGeometry(1.2, .05, .3).translate(1.15, 0, 0).rotateZ(a + .22)); } }
  const g = K.build([M.glass, M.lamp, M.curtain]); const brown = '#4a2b20', white = '#f4f5f5'; g.add(sign('SALMON LIBRARY', 5.8, .82, [362.7, 15.12, -657.68], [362.7, 15.12, -640], brown));
  for (const [t, y] of [['SALMON', 19.75], ['LIBRARY', 19.05]]) { g.add(sign(t, 2.7, .72, [383.63, y, -715.3], [400, y, -715.3], white), sign(t, 2.7, .72, [343.62, y, -722.9], [320, y, -722.9], white)); }
  return g;
}
