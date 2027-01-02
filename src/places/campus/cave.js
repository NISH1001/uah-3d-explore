// The Cave: the big shared room in the back wing. High ceiling, low light, and one oversized lamp that does most of the work.
import * as THREE from 'three';
import { MEET, quarters } from './meetroom.js';

export const CAVE = { r: [333, 128, 423.5, 287.5], f: 1.15, h: 5.75, lamp: [339, 251.5], table: [377, 205, .85, 2.9] };
let glsl = '', lamps = ''; export const booth = { value: 0 };   // how bright the light in the phone booth is
// Everything seen inside the room is dimmed, and warmed again near the lamp. Works on any material, whatever else has been done to it.
export function mood(m, lamp) {
  if (m.userData.mood) return m; m.userData.mood = true; const before = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => { before?.call(m, s, r); s.uniforms.uBooth = booth; s.uniforms.uRoom = quarters;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCave;').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvCave=(modelMatrix*q).xyz;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCave;uniform float uBooth;uniform vec4 uRoom;').replace('#include <opaque_fragment>', `#include <opaque_fragment>\n${lamp ? lamps : glsl}`); };
  const k = key ? key() : ''; m.customProgramCacheKey = () => k + (lamp ? 'lamps' : 'cave'); m.needsUpdate = true; return m;
}
// Whatever comes very close to the camera dissolves, so nobody's head ever fills the screen.
export function dissolve(m, lo, hi) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => { before?.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vNear;').replace('#include <project_vertex>', '#include <project_vertex>\nvNear=length(mvPosition.xyz);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNear;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>smoothstep(${lo.toFixed(2)},${hi.toFixed(2)},vNear))discard;`); };
  const k = key ? key() : ''; m.customProgramCacheKey = () => k + 'near' + lo + hi; m.needsUpdate = true; return m;
}
export function setCave(D) {
  const [ox, oz, th] = D.origin, n = v => v.toFixed(4), X = x => (x - D.px[0]) * D.k, Z = y => (y - D.px[1]) * D.k, [a, b, c, d] = CAVE.r, y = D.base + CAVE.f;
  glsl = `{vec2 q=vCave.xz-vec2(${n(ox)},${n(oz)});q=vec2(q.x*${n(Math.cos(th))}+q.y*${n(Math.sin(th))},q.y*${n(Math.cos(th))}-q.x*${n(Math.sin(th))});
    if(q.x>${n(X(a) - .06)}&&q.x<${n(X(c) + .06)}&&q.y>${n(Z(b) - .06)}&&q.y<${n(Z(d) + .06)}&&vCave.y>${n(y - .3)}&&vCave.y<${n(y + 4.8)}){
      vec3 e=vec3(q.x,vCave.y,q.y)-vec3(${n(X(CAVE.lamp[0]))},${n(y + 1.75)},${n(Z(CAVE.lamp[1]))});float r=length(e)/2.6;
      float w=uBooth*step(abs(q.x-(${n(X(341.2))})),.66)*step(abs(q.y-(${n(Z(136.2))})),.68)*step(vCave.y,${n(y + 2.33)});
      gl_FragColor.rgb*=vec3(.105,.10,.108)+vec3(1.0,.60,.29)/(1.+r*r*1.25)+w*vec3(1.05,1.,.9);}}`;
  // the conference room on the fourth floor, a quarter at a time: the light of each reaches a little into the next, only the lamps themselves are on or off
  const [e, f, g, h] = MEET.r, [i, j] = MEET.bay, [k, l] = MEET.mid, o = D.base + 14.3, part = (far, dark) => `{vec2 q=vCave.xz-vec2(${n(ox)},${n(oz)});q=vec2(q.x*${n(Math.cos(th))}+q.y*${n(Math.sin(th))},q.y*${n(Math.cos(th))}-q.x*${n(Math.sin(th))});
    if(vCave.y>${n(o - .03)}&&vCave.y<${n(o + 2.78)}&&q.x>${n(X(e) - .12)}&&q.x<${n(X(g) + .12)}&&q.y>${n(Z(f) - .04)}&&q.y<${n(Z(h) + .04)}&&(q.x<${n(X(i) + .04)}||q.y>${n(Z(j) - .04)})){
      vec2 t=smoothstep(vec2(${n(X(k) - far)},${n(Z(l) - far)}),vec2(${n(X(k) + far)},${n(Z(l) + far)}),q);float a=mix(mix(uRoom.w,uRoom.z,t.x),mix(uRoom.y,uRoom.x,t.x),t.y);gl_FragColor.rgb*=mix(${dark},vec3(1.),a);}}`; glsl += part(2.6, 'vec3(.1,.11,.14)'); lamps = part(.01, 'vec3(.07,.075,.085)');
}

export function furnishCave(I, M, X, Z, box, station, plant, chair) {
  const B = CAVE.f, [x0, y0, x1, y1] = CAVE.r, H = CAVE.h, up = { up: true }, down = { up: false }, N = Math.PI, W = -Math.PI / 2, E = Math.PI / 2;
  // from the hallway door, left wall: some open floor, an empty raised desk, a desk, the column, two more; right wall: the booth and four desks; straight ahead: the long table, then two desks with their backs to the far wall
  station(411.2, 162, W, B, { own: 'nobody', ...up }); station(411.2, 190, W, B, { own: 'paradox', ...down }); station(411.2, 229, W, B, { own: 'orbit', ...up }); station(411.2, 258, W, B, { own: 'helm', ...down });
  station(345.3, 165.5, E, B, { own: 'lambda', ...down }); station(345.3, 188, E, B, { own: 'cipher', ...up }); station(345.3, 210.5, E, B, { own: 'kernel', ...down }); station(345.3, 233, E, B, { own: 'raster', ...down });
  station(378, 272.6, N, B, { own: 'tensor', ...down }); station(348.6, 272.6, N, B, { own: 'spare', extra: true, ...down });      // the last one, in the far right corner, belongs to nobody and looks at the booth
  // chairs round the big oval meeting table in the middle (the table itself is in cavePieces)
  { const [tx, ty, a, b] = CAVE.table, K = .0985; for (const v of [-.72, -.36, 0, .36, .72]) for (const e of [-1, 1]) chair(tx + e * (a * Math.sqrt(1 - v * v) + .34) / K, ty + v * b / K, e > 0 ? -Math.PI / 2 : Math.PI / 2, B); for (const e of [-1, 1]) chair(tx, ty + e * (b + .34) / K, e > 0 ? Math.PI : 0, B); }
  // the quiet booth in the corner on the right: felt walls, a glass door, a shelf and a stool
  { const cx = 341.2, cy = 136.2, s = 1.42, T = 2.32, t = .09, o = s / 2 - t / 2, K = .0985, at = (m, x, y, z, w, h, d, solid) => box(m, cx - (z - cy), y, cy + (x - cx), d, h, w, solid);      // drawn facing east, then turned so its door faces into the room, away from the entrance wall
    at('felt', cx, B, cy - o / K, s, T, t, true); at('felt', cx, B, cy + o / K, s, T, t, true); at('felt', cx - o / K, B, cy, t, T, s, true); for (const e of [-1, 1]) at('felt', cx + o / K, B, cy + e * .57 / K, t, T, .28, true); at('felt', cx + o / K, B + 2.1, cy, t, T - 2.1, .9); at('dark', cx, B + T, cy, s + .06, .09, s + .06);
    // walking in, the shelf with the laptop is along the right-hand wall, side on to the door, with a chair at it; the light comes on with the door
    const r = (m, x, y, z, w, h, d, solid) => box(m, cx + x / K, y, cy + z / K, w, h, d, solid); r('table', .455, B + .74, -.1, .40, .03, 1.0); r('dark', .43, B + .77, -.1, .22, .015, .32); r('screen', .55, B + .785, -.1, .015, .2, .32); r('boothlamp', 0, B + T - .035, 0, .5, .03, .14);
    r('chair', .16, B + .44, -.34, .40, .07, .40); r('chair', -.04, B + .62, -.34, .05, .42, .38); r('dark', .16, B + .03, -.34, .06, .42, .06); r('dark', .16, B, -.34, .38, .03, .38); at('plate', cx + (s / 2 + .012) / K, B + 1.5, cy + .57 / K, .015, .16, .2); I.booth = [cx, cy + o / K]; }
  // overhead: a duct down the middle, cable trays, and a few lights turned low
  const top = B + H - CAVE.f; for (const x of [352, 404]) { box('metal', x, top - .62, (y0 + y1) / 2, .3, .03, (y1 - y0) * .0985 - .4); for (const e of [-1, 1]) box('metal', x + e * 1.5, top - .62, (y0 + y1) / 2, .02, .09, (y1 - y0) * .0985 - .4); }
  for (let y = 150; y < 282; y += 32) { box('dark', 378, top - .74, y, .05, .74, .05); for (const x of [362, 394]) { box('dark', x, top - .5, y + 10, .015, .5, .015); box('dark', x, top - .56, y + 10, 1.5, .07, .1); box('dimlamp', x, top - .575, y + 10, 1.44, .015, .07); } }
  // the built-in cabinet in the far left corner, as on the plan
  box('cabinet', 415.6, B, 283.4, 1.4, .88, .62, true); box('counter', 415.6, B + .88, 283.4, 1.46, .035, .66);
}
// The lamp itself, and the round duct: shapes that are not boxes.
export function cavePieces(I, M, X, Z) {
  const [lx, ly] = CAVE.lamp, x = X(lx), z = Z(ly), B = CAVE.f, add = (geo, m, X_, y, Z_) => { const o = new THREE.Mesh(geo, m); o.position.set(X_, y, Z_); o.receiveShadow = true; I.group.add(o); return o; }, dark = new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: .4, metalness: .5 });
  add(new THREE.CylinderGeometry(.27, .3, .05, 28), dark, x, B + .025, z); add(new THREE.CylinderGeometry(.022, .022, 1.55, 12), dark, x, B + .82, z); M.solid.push([x - .16, z - .16, x + .16, z + .16]); for (const [dx, dz] of [[.12, 0], [0, .12]]) { M.wall3([x - dx, z - dz], [x + dx, z + dz], B, B + 1.9); }
  const shade = new THREE.MeshBasicMaterial({ color: 0xffc987, side: THREE.DoubleSide }); shade.name = 'shade'; I.shade = shade; add(new THREE.CylinderGeometry(.36, .52, .56, 36, 1, true), shade, x, B + 1.78, z); for (const [r, y] of [[.36, 2.06], [.52, 1.5]]) { const q = add(new THREE.TorusGeometry(r, .009, 6, 40), dark, x, B + y, z); q.rotation.x = Math.PI / 2; } add(new THREE.SphereGeometry(.09, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff1d6 }), x, B + 1.68, z);
  const [tx, ty, a, b] = CAVE.table, cx = X(tx), cz = Z(ty), wood = new THREE.MeshStandardMaterial({ color: 0x7a5538, roughness: .45 }); for (const [g, y, sx, sz, m] of [[.045, .725, a, b, wood], [.03, .69, a - .05, b - .05, dark]]) { const o = add(new THREE.CylinderGeometry(1, 1, g, 72), m, cx, B + y, cz); o.scale.set(sx, 1, sz); }
  for (const e of [-1, 1]) { add(new THREE.CylinderGeometry(.13, .16, .66, 24), dark, cx, B + .35, cz + e * b * .5); add(new THREE.CylinderGeometry(.36, .4, .04, 32), dark, cx, B + .02, cz + e * b * .5); } I.glow.push(wood, dark); wood.emissive.copy(wood.color); dark.emissive.copy(dark.color);
  for (let i = 0; i < 16; i++) { const p = i / 16 * Math.PI * 2, q = (i + 1) / 16 * Math.PI * 2; M.wall3([cx + Math.cos(p) * a, cz + Math.sin(p) * b], [cx + Math.cos(q) * a, cz + Math.sin(q) * b], B, B + .75); } for (let i = 0; i < 8; i++) { const v = (i + .5) / 4 - 1, w = a * Math.sqrt(1 - Math.min(1, Math.max(0, Math.abs(v) - .125)) ** 2); M.solid.push([cx - w, cz + (v - .125) * b, cx + w, cz + (v + .125) * b]); M.things.push([cx, B, cz + v * b, w * 2, .75, b / 4, true]); }
  const len = (CAVE.r[3] - CAVE.r[1]) * .0985 - .1, d = add(new THREE.CylinderGeometry(.28, .28, len, 20, 1), new THREE.MeshStandardMaterial({ color: 0x8d9296, roughness: .45, metalness: .5 }), X(378), CAVE.h - .74, Z((CAVE.r[1] + CAVE.r[3]) / 2)); d.rotation.x = Math.PI / 2; I.glow.push(d.material); d.material.emissive.copy(d.material.color);
}
