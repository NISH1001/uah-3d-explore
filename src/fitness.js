import * as THREE from 'three';
import { Kit, looks, sign } from './outer.js';
import { skin } from './jones.js';
import { buildInside } from './fitin.js';

// The University Fitness Center. Outline from OpenStreetMap, heights from the 2024 lidar, materials from photos of its north side.
// The west front follows a drawing of that entrance; the east and south sides are not in any photo found, so they repeat the same panels.
export let within;      // what is inside, drawn only for somebody near
export const UFC = 413730441, UFC_DOOR = [627.5, -380.2, 637, -380.2];
// the gym's roof, from west to east, and the roof over the weight room, which rises to the east
const ARCH = [[671.5, 17.84], [676, 18.7], [680, 19.35], [684, 19.88], [688, 20.31], [692, 20.64], [696, 20.91], [700, 21.1], [706, 21.16], [712, 21.02], [716, 20.81], [720, 20.52], [724, 20.16], [728, 19.69], [732, 19.16], [736, 18.5], [738.95, 17.88]];
const SHED = [[643.6, 12.75], [646, 13.6], [648, 14.3], [650, 14.9], [652, 15.6], [654, 16.2], [656, 16.8], [658, 17.4], [660, 18], [662, 18.5], [663.8, 18.97]];
const at = (l, x) => { let i = 1; while (i < l.length - 1 && l[i][0] < x) i++; const [a, b] = [l[i - 1], l[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
const PANES = (w, y0, h, truss, clear) => `vec2 q=vec2(vW.x/${w.toFixed(2)},(vW.y-${y0.toFixed(2)})/${h.toFixed(2)}),e=fwidth(vW),f=abs(fract(q+.5)-.5)*vec2(${w.toFixed(2)},${h.toFixed(2)});vec3 c=diffuseColor.rgb*(.72+.5*h21(floor(q)))*(.8+.4*fbm(vW*.16));
${truss ? `vec2 t=vec2(fract(vW.x/${(w * 3).toFixed(2)}),fract((vW.y-${y0.toFixed(2)})/${(h * 4).toFixed(2)}));float k=min(abs(t.x-t.y),abs(t.x-1.+t.y))*${(w * 1.75).toFixed(2)},v=min(t.x,1.-t.x)*${(w * 3).toFixed(2)},a=max(e.x,.02);c=mix(c,vec3(.1,.27,.17),.8*max(1.-smoothstep(.13,.13+a,k),1.-smoothstep(.2,.2+a,v)));c=mix(c,vec3(.09,.22,.15),.7*(1.-smoothstep(.22,.22+a,abs(vW.y-9.75))));` : ''}
vec2 m=1.-smoothstep(vec2(.045),vec2(.045)+max(e,.004),f);float s=max(m.x*min(1.,.09/max(e.x,.001)),m.y*min(1.,.09/max(e.y,.001)));diffuseColor.rgb=mix(c,vec3(.74,.77,.74),s);${clear ? 'vec3 C=cameraPosition;bool here=C.y<21.&&C.x>637.&&C.x<738.3&&C.z>(C.x>672.3?-399.7:-406.)&&C.z<(C.x>675.?-357.:-321.7);diffuseColor.a=mix(here?.16:.66,1.,s);' : ''}`;

const SEE = { transparent: true, depthWrite: false };
export function buildFitness() {
  const M = { ...looks(),
    panel: skin(0xcbc2ac, 'vec2 q=vec2(vW.x/2.45,(vW.y-6.1)/1.7),f=abs(fract(q+.5)-.5)*vec2(2.45,1.7);float a=max(fwidth(vW.y),.004),j=1.-smoothstep(.018,.018+a,min(f.x,f.y));diffuseColor.rgb*=(.94+.07*h21(floor(q)))*(.93+.12*fbm(vW*.7))*(1.-.4*j*min(1.,.04/a));'),
    pull: new THREE.MeshStandardMaterial({ color: 0x9aa0a3, metalness: .7, roughness: .3, name: 'nocollide' }), base: skin(0x8f897b, 'diffuseColor.rgb*=.88+.2*fbm(vW*1.4);'),
    gym: skin(0x0f4636, PANES(2.6, 6.95, 1.33, false, true), { ...SEE, roughness: .16, metalness: .3 }), pane: skin(0x0f4636, PANES(1.55, 6.95, 1.7, false, true), { ...SEE, roughness: .14, metalness: .35 }), clear: skin(0x0f4636, PANES(20, 6.95, 1.75, false, true), { ...SEE, roughness: .14, metalness: .35 }), strip: skin(0x0c2f27, PANES(20, 6.95, 1.75), { roughness: .14, metalness: .35 }),
    metalroof: skin(0xaeb1ae, 'float f=abs(fract(vW.x/.61)-.5),k=clamp(1.-fwidth(vW.x)*2.,0.,1.);diffuseColor.rgb*=(1.-.22*k*smoothstep(.45,.5,f))*(.93+.12*fbm(vW*.12));', { roughness: .5, metalness: .3 }),
    fascia: skin(0xa7a49b, 'float a=max(fwidth(vW.x),.004);diffuseColor.rgb*=1.-.3*(1.-smoothstep(.02,.02+a,abs(fract(vW.x/3.)-.5)*3.))*min(1.,.05/a);', { roughness: .55, metalness: .25 }), under: skin(0x777871, 'diffuseColor.rgb*=.9+.1*step(.5,fract(vW.x/.3));') };
  const K = new Kit(M), B = 5.4;
  // a wall whose top follows a curve; seen from the north (`dir` -1) or the south
  const curved = (m, l, z, y0, drop, x0 = l[0][0], x1 = l[l.length - 1][0]) => { const xs = [x0, ...l.map(p => p[0]).filter(x => x > x0 && x < x1), x1]; for (let i = 1; i < xs.length; i++) { const [a, b] = [xs[i - 1], xs[i]]; K.quad(m, [[a, y0, z], [b, y0, z], [b, at(l, b) - drop, z], [a, at(l, a) - drop, z]], [[a, y0], [b, y0], [b, at(l, b) - drop], [a, at(l, a) - drop]]); } };
  const roof = (l, z0, z1, thick) => { let s = 0; for (let i = 1; i < l.length; i++) { const [a, ya] = l[i - 1], [b, yb] = l[i], d = Math.hypot(b - a, yb - ya); K.quad(M.metalroof, [[a, ya, z1], [b, yb, z1], [b, yb, z0], [a, ya, z0]], [[z1, s], [z1, s + d], [z0, s + d], [z0, s]]); K.quad(M.under, [[a, ya - thick, z0], [b, yb - thick, z0], [b, yb - thick, z1], [a, ya - thick, z1]], [[a, 0], [b, 0], [b, 9], [a, 9]]); for (const z of [z0, z1]) K.quad(M.fascia, [[a, ya - thick, z], [b, yb - thick, z], [b, yb, z], [a, ya, z]], [[a, 0], [b, 0], [b, thick], [a, thick]]); s += d; }
    for (const [x, y] of [l[0], l[l.length - 1]]) K.quad(M.fascia, [[x, y - thick, z0], [x, y - thick, z1], [x, y, z1], [x, y, z0]], [[z0, 0], [z1, 0], [z1, thick], [z0, thick]]); };
  const wall = (m, a, b, y0, y1) => K.side(a, b).face(m, 0, Math.hypot(b[0] - a[0], b[1] - a[1]), y0, y1);
  const slab = (m, x0, x1, z0, z1, y0, y1, lid = m) => K.prism(m, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, lid);

  // the gym: glass the whole width of its north side, behind an eave that leans out
  const N = -399.7, S_ = -357.1; roof(ARCH, -401.1, -356.7, .62);
  curved(M.base, [[674.7, 6.95], [737, 6.95]], N - .04, B, 0); curved(M.gym, ARCH, N, 6.95, .6, 674.7, 738.2); curved(M.panel, ARCH, S_, B, .6, 672.2, 738.2);
  slab(M.panel, 672.35, 674.75, -401.6, N + .3, B, 17.55, M.white); slab(M.panel, 736.9, 739.8, -400.45, N + .6, B, 15.75, M.white); K.tube(M.white, 738, 15.7, N + .1, .22, .22, 2.1, 12);      // the piers at either end
  slab(M.panel, 738.3, 739.85, -399.4, -357, B, 15.72, M.white); wall(M.clear, [738.32, -357.2], [738.32, -399.6], 15.7, 17.75); for (let z = -398; z < -357; z += 4.05) K.box(M.white, 738.36, 15.7, z, .12, 1.7, .16);      // east: panels, and daylight over them
  wall(M.panel, [672.2, -401.5], [672.2, -357.1], 15.6, 17.6);
  // a wall with openings: from s0 to s1 along it, from y0 to y1; two may lie over each other
  const pierced = (a, b, y0, y1, holes) => { const s = K.side(a, b), us = [...new Set([0, s.L, ...holes.flatMap(h => [h[0], h[1]])])].sort((p, q) => p - q); for (let i = 1; i < us.length; i++) { let y = y0; for (const h of holes.filter(h => h[0] < us[i] - .001 && h[1] > us[i - 1] + .001).sort((p, q) => p[2] - q[2])) { if (h[2] > y + .01) s.face(M.panel, us[i - 1], us[i], y, h[2]); y = h[3]; } s.face(M.panel, us[i - 1], us[i], y, y1); } return s; };
  // between the gym and the weight room
  const LINK = [[663.85, -406.95], [668.86, -406.9], [668.85, -406], [671.37, -405.96], [671.38, -406.79], [672.37, -406.77], [672.3, -357.7], [674.95, -357.74], [674.8, -344.24], [663.6, -344.3]]; K.slab(M.roof, LINK, 15.75); LINK.forEach((a, i) => pierced(a, LINK[(i + 1) % LINK.length], B, 15.95, i === 5 ? [[16.4, 42.4, 10, 14.4], [22.8, 32.6, B, 9]] : i === 9 ? [[29.4, 40, B, 9.2]] : []));
  for (let i = 0; i < LINK.length; i++) { const a = LINK[i], b = LINK[(i + 1) % LINK.length]; K.bar(M.white, [a[0], 15.97, a[1]], [b[0], 15.97, b[1]], .16); }
  { const n = K.side([671.37, -405.96], [668.85, -406]); n.face(M.strip, .1, n.L - .1, 8.6, 15.3, .05); n.box(M.dark, n.L / 2, 6.1, .04, 1.9, 2.3, .08); n.box(M.white, n.L / 2, 15.3, .2, n.L, .4, .7); }
  { const e = K.side([672.37, -401.6], [672.37, -406.77]); e.face(M.strip, .15, 2.6, 8.6, 17, .05); e.box(M.panel, 1.3, 16.9, .1, 2.7, .55, .5); e.box(M.white, 1.35, 6.15, .04, 1.05, 2.25, .1); e.box(M.dark, 1.35, 8.62, .15, .5, .16, .25); }
  { const y = 12.95, z = -406.99; K.box(M.dark, 666.2, y - 1.55, z - .06, 3.1, 2.6, .2); K.box(M.white, 666.2, y + 1.05, z - .06, 3.1, .75, .2); }
  // the weight room under its sloping roof: glass to the north, windows over the low wing to the west
  roof(SHED, -406.35, -321.4, .5); curved(M.base, [[645, 6.95], [663.9, 6.95]], -406.02, B, 0); curved(M.gym, SHED, -405.98, 6.95, .5, 645, 663.85); curved(M.panel, SHED, -321.75, B, .5, 643.25, 663.6);
  { const s = K.side([647, -321.75], [661, -321.75]); for (const [a, b, t] of [[1.2, 3.4, 12.3], [5.2, 7.4, 13.8], [9.2, 11.4, 15.2]]) s.face(M.strip, a, b, 7, t, .05); }
  wall(M.pane, [645, -406], [643.9, -352.5], 11.2, 12.7); wall(M.panel, [643.85, -352.4], [643.3, -321.7], B, 12.6); wall(M.panel, [663.6, -321.7], [663.85, -406], 11, 18.5); wall(M.pane, [663.82, -345], [663.92, -405.7], 16.1, 18.4);
  { const w = K.side([643.85, -352.4], [643.3, -321.7]); for (let s = 3; s < 29; s += 5.15) { w.face(M.strip, s, s + 1.7, 7, 12.1, .05); w.box(M.panel, s - .3, B, .15, .5, 7.1, .5); w.box(M.panel, s + 2, B, .15, .5, 7.1, .5); } }
  // the low wing with the entrance
  const LOW = [[645.1, -407.3], [641.46, -407.38], [641.44, -406.47], [638.8, -406.53], [638.82, -407.46], [638.12, -407.48], [637.62, -384.03], [637.41, -376.02], [636.96, -352.54], [643.85, -352.4]]; K.slab(M.roof, LOW, 11.33); LOW.forEach((a, i) => i < LOW.length - 2 && pierced(a, LOW[i + 1], B, 11.55, i === 5 ? [6.5, 13.5].map(s => [s, s + 1.9, 6.95, 10.6]) : i === 6 ? [[.1, 7.95, B, 9.5]] : i === 7 ? [7, 14].map(s => [s, s + 1.9, 6.95, 10.6]) : [])); pierced(LOW[8], LOW[9], B, 11.55, []); for (let i = 0; i < LOW.length - 1; i++) K.bar(M.white, [LOW[i][0], 11.57, LOW[i][1]], [LOW[i + 1][0], 11.57, LOW[i + 1][1]], .14);
  { const w = K.side([638.12, -407.48], [636.96, -352.54]), d0 = 23.5, d1 = 31.4; w.face(M.base, 0, d0, B, 6.95, .04); w.face(M.base, d1, w.L, B, 6.95, .04);
    for (const s of [6.5, 13.5, 38.43, 45.43]) { w.face(M.clear, s, s + 1.9, 6.95, 10.6, .02); for (const q of [s - .35, s + 2.25]) w.box(M.panel, q, B, .12, .6, 6.15, .45); w.box(M.white, s + .95, 10.6, .15, 1.9, .25, .3); }
    { const n = 8, u = (d1 - d0 - .2) / n, X = i => d0 + .1 + u * i; w.face(M.clear, X(0), X(n), 8.2, 9.5, .02); w.face(M.clear, X(0), X(3), 6, 8.2, .02); w.face(M.clear, X(5), X(n), 6, 8.2, .02); for (let i = 0; i <= n; i++) w.box(M.white, X(i), i === 4 ? 8.2 : 5.9, .03, .08, i === 4 ? 1.3 : 3.6, .1); for (const y of [8.2, 9.43]) w.box(M.white, (d0 + d1) / 2, y, .03, d1 - d0 - .2, .08, .1); for (const [a, b] of [[0, 3], [5, 8]]) w.box(M.white, (X(a) + X(b)) / 2, 5.9, .03, X(b) - X(a), .16, .1);
      // the two middle doors stand open, folded back into the hall
      for (const [i, e] of [[3, 1], [5, -1]]) { const x = X(i) + e * .06, L = u - .08; for (const [o, k] of [[-.06, .07], [-L, .07]]) w.box(M.white, x, 6.02, o, .05, 2.16, k); for (const y of [6.02, 8.08]) w.box(M.white, x, y, -L / 2, .05, .1, L); w.box(M.pull, x + e * .05, 6.8, -L + .12, .04, .6, .04); } for (const i of [1, 2, 6, 7]) w.box(M.grey, X(i) + (i % 2 ? .5 : -.5) * .3, 6.75, .11, .04, .5, .04); } w.box(M.lamp, (d0 + d1) / 2, 9.75, .2, 5, .06, .2); }
  slab(M.white, 633.3, 637.7, -384.3, -375.9, 11.75, 12.17); slab(M.soffit, 633.5, 637.6, -384.1, -376.1, 11.7, 11.76); for (const z of [-383.4, -376.8]) K.tube(M.white, 634.2, 5.6, z, .2, .2, 6.15, 14); for (const z of [-387, -373]) { slab(M.panel, 631.3, 637.6, z - .35, z + .35, 5.5, 7.22, M.white); }
  // the low part at the south-east with its yard
  const SE = [[663.6, -344.3], [671.37, -344.3], [671.24, -336.78], [670.62, -336.79], [670.49, -329.58], [671.13, -329.57], [670.82, -312.99], [661.56, -313.16], [661.72, -321.33], [663.5, -321.4]]; K.prism(M.panel, SE, B, 11.55, null); K.slab(M.roof, SE, 11.22); for (let i = 1; i < 8; i++) K.bar(M.white, [SE[i][0], 11.57, SE[i][1]], [SE[i + 1][0], 11.57, SE[i + 1][1]], .14); slab(M.metal, 664, 667.5, -342.5, -337, 11.2, 14.03, M.grey);
  { const e = K.side([671.13, -313.2], [671.13, -329.5]); e.box(M.grey, 9, 6.1, .05, 3, 3, .1); e.box(M.dark, 4, 6.1, .05, 1.1, 2.2, .1); }
  for (const [a, b] of [[[661.6, -313], [661.6, -300.3]], [[661.6, -300.3], [671, -300.3]], [[671, -300.3], [671, -304]], [[671, -309], [671, -313]]]) K.prism(M.panel, Math.abs(a[0] - b[0]) < .1 ? [[a[0] - .1, a[1]], [a[0] + .1, a[1]], [b[0] + .1, b[1]], [b[0] - .1, b[1]]] : [[a[0], a[1] - .1], [b[0], b[1] - .1], [b[0], b[1] + .1], [a[0], a[1] + .1]], B, 8.7);
  slab(M.metal, 664, 668.5, -310, -305.5, 6, 7.9, M.grey);
  const g = K.build([M.glass, M.lamp, M.gym, M.pane, M.clear]); within = buildInside(M, ARCH, SHED, at); g.add(within.g); ['University', 'Fitness', 'Center'].forEach((t, i) => g.add(sign(t, 2.7, .78, [666.2, 13.55 - i * .78, -407.2], [666.2, 13.55 - i * .78, -420])));
  return g;
}
