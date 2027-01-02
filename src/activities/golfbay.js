// The bays of Topgolf: what stands in each of them, made once and set out in every bay. After public photos of Topgolf bays: a turf mat in a rubber frame, a tee of rubber, a box beside it that lets the balls out, a tall touch
// screen on a post, a large screen hung from the ceiling at the edge, a rack of clubs, long heaters and lamps under the ceiling, a sofa and a low table with drinks behind, a net that reaches out below the edge.
// Guessed: the exact places of all this in the bays of Huntsville, the colours of sofas and walls, the numbers of the bays (101 to 320, from left to right on each floor).
// In a bay x runs to the right as one looks at the field, y up from the floor, z back from the edge.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Mould, LAMPS, stuff } from '../render/realstuff.js';
import { CLUBS } from './golfflight.js';
import { netting } from './golffield.js';

const { hypot, atan2, sin, cos, PI, min, max, abs } = Math;
export const DECK = { levels: [], top: 30, depth: 6.2, zAt: null, hall: null };      // filled in by topgolf() in midcitybuildings.js
export const TEE = { x: .25, z: 1.55, y: .046 };
// every bay: which floor and which one from the left, where the middle of its edge is and how it is turned
export function bays() { const L = []; DECK.levels.forEach((y, l) => { for (let i = 0; i < 20; i++) { const x = -2318 + i * 4, a = DECK.zAt(x - 2), b = DECK.zAt(x + 2), t = -atan2(b - a, 4), hall = l === 0 && x > DECK.hall[0] && x < DECK.hall[1]; L.push({ l, i, n: (l + 1) * 100 + i + 1, x, y, z: (a + b) / 2, t, c: cos(t), s: sin(t), hall, aisle: hall && abs(x - (DECK.hall[0] + DECK.hall[1]) / 2) < 5 }); } }); return L; }
export const toWorld = (b, x, z, out) => { out.x = b.x + x * b.c + z * b.s; out.z = b.z - x * b.s + z * b.c; return out; };
export const toBay = (b, x, z, out) => { const X = x - b.x, Z = z - b.z; out.x = X * b.c - Z * b.s; out.z = X * b.s + Z * b.c; return out; };

// A club: the end of its grip at the origin, the shaft down along -y, the face towards -x, the toe towards -z.
export function clubInto(M, c) {
  const L = c.long; M.geo('coat', 0x121314, new THREE.CylinderGeometry(.0135, .0105, .27, 10), 0, -.135, 0); M.can('gloss', 0xc7332b, 0, -.004, 0, .0137, .005, { n: 10 }); M.geo(c.kind === 'wood' ? 'gloss' : 'steel', c.kind === 'wood' ? 0x1b1d21 : 0xd4d8db, new THREE.CylinderGeometry(.0068, .0046, L - .3, 8, 1, true), 0, -.27 - (L - .3) / 2, 0);
  const old = M.move, lie = c.kind === 'wood' ? .82 : .5, m = new THREE.Matrix4().makeRotationX(lie).setPosition(0, -L + .02, 0); M.move = old ? old.clone().multiply(m) : m;
  if (c.kind === 'wood') { const k = c.big, g = new THREE.SphereGeometry(1, 20, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (x < -.72) x = -.72 - (abs(x) - .72) * .15; if (y < -.35) y = -.35 - (-y - .35) * .12; p.setXYZ(i, x * .058 * k, y * .042, z * .06 * k); } g.computeVertexNormals(); M.geo('gloss', 0x15181d, g, .012, .008, -.04 * k); M.box('steel', 0xaab0b6, -.0415 * k + .008, -.036 * k + .012, -.012, .03, -.04 * k - .034 * k, -.04 * k + .034 * k); M.box('gloss', 0xc7332b, -.02, .03, .0482, .049, -.04 * k - .003, -.04 * k + .003); }
  else { const s = new THREE.Shape(); s.moveTo(.004, -.004); s.lineTo(-.066, -.006); s.quadraticCurveTo(-.082, .012, -.074, .05); s.quadraticCurveTo(-.062, .058, -.05, .05); s.lineTo(-.002, .026); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .0015, bevelThickness: .003, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -.006).rotateY(-PI / 2).rotateZ(-c.loft * PI / 180); g.computeVertexNormals(); M.geo('steel', 0xc9cdd0, g, 0, 0, 0); for (let i = 0; i < 5; i++) M.box('coat', 0x55595d, -.0098 - i * .0056 * Math.tan(c.loft * PI / 180) * -1 - .0002, -.0092 + i * .0056 * Math.tan(c.loft * PI / 180), .008 + i * .0056, .0088 + i * .0056, -.05, -.014); M.can('steel', 0xc9cdd0, 0, 0, 0, .0085, .055, { n: 10 }); }
  M.move = old;
}
const made = {}; export function clubMesh(k) { if (!made[k]) { const M = new Mould(); clubInto(M, CLUBS[k]); made[k] = M.build(); made[k].traverse(o => { if (o.isMesh) o.castShadow = true; }); } return made[k].clone(); }

// Everything in a bay sees the sky only from the front, and has lamps of its own over it.
const own = new Map();
function bayStuff(m0) {
  if (own.has(m0)) return own.get(m0); const m = m0.clone(); own.set(m0, m); if (m.isMeshBasicMaterial) { m.onBeforeCompile = m0.onBeforeCompile; m.customProgramCacheKey = m0.customProgramCacheKey; m.name = 'nocollide'; return m; }
  m.onBeforeCompile = s => { s.uniforms.uDark = LAMPS.dark; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vNl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=transformed;vNl=objectNormal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vNl;uniform float uDark;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
float deep=mix(1.,.46,smoothstep(-.4,5.2,vL.z))*mix(1.,.62,smoothstep(1.6,3.5,vL.y)*smoothstep(0.,2.,vL.z));reflectedLight.indirectDiffuse*=deep;reflectedLight.indirectSpecular*=deep*.8;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{vec3 nl=normalize(vNl);if(!gl_FrontFacing)nl=-nl;vec3 e=vec3(0.);for(int i=0;i<3;i++){vec3 d=vec3(clamp(vL.x,-1.,1.),3.35,i==0?.9:i==1?2.9:5.)-vL;float q=dot(d,d);e+=(i==1?vec3(1.,.72,.45)*.55:vec3(1.,.90,.74))*2.6/(1.2+q)*(.22+.78*max(0.,dot(nl,d/sqrt(q+.01))));}totalEmissiveRadiance+=diffuseColor.rgb*e*(.34+.46*uDark);}`); };
  m.customProgramCacheKey = () => 'golf bay' + (m.alphaTest ? 'a' : ''); m.name = 'nocollide'; return m;
}

const soft = (M, name, hex, w, h, d, r, x, y, z, rx = 0) => M.geo(name, hex, new RoundedBoxGeometry(w, h, d, 3, r), x, y, z, rx);
const GREEN = 0x3f8f47;
// what belongs to playing: floor, mat, dispenser, screens, clubs, lamps
function things(M) {
  M.quad('felt', 0x4d5257, [[-2.2, .012, 6.6], [2.2, .012, 6.6], [2, .012, 0], [-2, .012, 0]]); M.quad('paint', 0x23272b, [[-2, 3.585, 0], [2, 3.585, 0], [2.2, 3.585, 6.6], [-2.2, 3.585, 6.6]]); for (const z of [1.9, 3.9]) M.box('coat', 0x2c3136, -2, 2, 3.42, 3.585, z - .07, z + .07);
  M.box('steel', 0x8c9297, -2, 2, -.06, .03, -.05, .03); M.quad('paint', 0xc8352c, [[-2, .016, .42], [2, .016, .42], [2, .016, .34], [-2, .016, .34]]);
  // the mat: a rubber frame, the turf one stands on, the strip one hits from, with a ring for the tee
  M.box('tar', 0x3a3c3e, -1.3, .92, .012, .036, .66, 2.56); M.box('felt', GREEN, -1.24, -.14, .036, TEE.y - .004, .72, 2.5); M.box('felt', 0x4a9c50, -.09, .62, .036, TEE.y, .72, 2.5); M.box('tar', 0x2b2d2f, .66, .88, .036, .042, .72, 2.5); for (let i = 0; i < 5; i++) M.box('tar', 0x4a4d50, .69 + i * .038, .70 + i * .038, .042, .047, .74, 2.48);
  M.box('paint', 0xe9ebea, -.09, .62, TEE.y, TEE.y + .001, .84, .855); M.can('tar', 0x17191a, TEE.x, TEE.y - .003, TEE.z, .034, .005, { n: 20 });
  // the box that lets the balls out: dark shell, white front, a lit eye, and a chute
  soft(M, 'coat', 0x24282c, .4, .5, .74, .035, 1.18, .27, 1.62); soft(M, 'gloss', 0xe8ebec, .36, .16, .6, .02, 1.18, .53, 1.6); M.box('coat', 0x15181a, .97, .985, .1, .3, 1.42, 1.72); M.box('neon', 0x4ab8ff, .972, .978, .33, .345, 1.36, 1.78); M.can('neon', 0x7fe0a0, 1.18, .61, 1.42, .045, .006, { n: 20 }); M.can('coat', 0x0f1113, 1.18, .607, 1.42, .06, .006, { n: 20 });
  for (const s of [-1, 1]) M.rod('steel', 0xb8bdc1, [[.98, .115, TEE.z + s * .03], [.84, .062, TEE.z + s * .028], [.70, .052, TEE.z + s * .024]], .005, 5); M.quad('tar', 0x333638, [[.98, .10, TEE.z + .035], [.70, .044, TEE.z + .03], [.70, .044, TEE.z - .03], [.98, .10, TEE.z - .035]]);
  // the touch screen on its post
  M.can('coat', 0x1a1d20, 1.68, .012, 2.95, .2, .03, { n: 24 }); M.box('coat', 0x1f2327, 1.65, 1.71, .03, 1.02, 2.90, 2.93); M.at(1.68, 1.36, 2.95, -.62, () => { soft(M, 'coat', 0x0f1113, .5, .78, .05, .02, 0, 0, 0); M.box('steel', 0x9aa0a5, -.25, .25, -.385, -.372, .02, .028); });
  // the large screen under the ceiling
  M.at(1.12, 2.86, .8, 0, () => { soft(M, 'coat', 0x0b0c0e, 1.34, .79, .06, .012, 0, 0, 0, .12); for (const s of [-1, 1]) M.rod('coat', 0x1a1d20, [[s * .35, .3, -.05], [s * .35, .72, -.08]], .016, 6); });
  // clubs in their rack, heads up
  M.can('coat', 0x191c1f, 1.66, .012, 3.42, .17, .04, { n: 20 }); M.geo('coat', 0x22262a, new THREE.CylinderGeometry(.15, .13, .62, 20, 1, true), 1.66, .36, 3.42); M.tube('steel', 0xaab0b5, Array.from({ length: 10 }, (_, i) => [1.66 + cos(i * PI / 5) * .152, .67, 3.42 + sin(i * PI / 5) * .152]), .009, { round: true, n: 5, fine: 2 });
  CLUBS.forEach((c, i) => { const a = i / CLUBS.length * 2 * PI, x = 1.66 + cos(a) * .09, z = 3.42 + sin(a) * .09, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(PI + sin(a) * .06, a * 1.7, -cos(a) * .06)).setPosition(x, .06, z), old = M.move; M.move = old ? old.clone().multiply(m) : m; clubInto(M, c); M.move = old; });
  // under the ceiling: lamps, and a long heater whose rod glows
  for (const [z, w] of [[.95, 1.7], [4.95, 1.7]]) { M.box('coat', 0x17191c, -w / 2 - .4, w / 2 - .4, 3.5, 3.56, z - .06, z + .06); M.box('light', 0xfff0d6, -w / 2 - .37, w / 2 - .43, 3.492, 3.5, z - .04, z + .04); }
  for (const s of [-1, 1]) M.quad('chrome', 0xc9cdd0, [[-1, 3.42, 2.9], [1, 3.42, 2.9], [1, 3.27, 2.9 + s * .14], [-1, 3.27, 2.9 + s * .14]]); M.rod('neon', 0xff7a2e, [[-.95, 3.36, 2.9], [.95, 3.36, 2.9]], .016, 6); for (const x of [-.9, .9]) M.rod('coat', 0x202326, [[x, 3.4, 2.9], [x, 3.58, 2.9]], .008, 4);
  // sprinkler pipe and duct
  M.rod('gloss', 0xa62a22, [[-2, 3.5, 3.35], [2, 3.5, 3.35]], .022, 6); M.geo('steel', 0x9fa5a9, new THREE.CylinderGeometry(.13, .13, 4, 16, 1, true).rotateZ(PI / 2), 0, 3.4, 5.55);
}
// where guests wait: a sofa in a corner, a low table with drinks and something to eat
function lounge(M) {
  const old = M.move, back = new THREE.Matrix4().makeTranslation(0, 0, .4); M.move = old ? old.clone().multiply(back) : back;
  const S = 0x33424f, D = 0x2a3742; soft(M, 'leather', D, 2.7, .3, .82, .05, -.45, .2, 5.68); for (let i = 0; i < 3; i++) soft(M, 'leather', S, .86, .17, .66, .06, -1.33 + i * .88, .42, 5.6); for (let i = 0; i < 3; i++) soft(M, 'leather', S, .86, .46, .17, .07, -1.33 + i * .88, .66, 5.94, -.14); for (const s of [-1, 1]) soft(M, 'leather', D, .15, .5, .82, .05, -.45 + s * 1.4, .36, 5.68); for (const x of [-1.7, .8]) for (const z of [5.36, 5.98]) M.can('coat', 0x111214, x, .01, z, .02, .06, { n: 8 });
  M.quad('wood', 0xd8b48c, [[2.2, 0, 6.15], [-2.2, 0, 6.15], [-2.2, 1.15, 6.15], [2.2, 1.15, 6.15]]); M.quad('paint', 0x46586a, [[2.2, 1.15, 6.15], [-2.2, 1.15, 6.15], [-2.2, 3.58, 6.15], [2.2, 3.58, 6.15]]); M.box('coat', 0x1c2024, -2.2, 2.2, 1.13, 1.17, 6.11, 6.18);
  soft(M, 'oak', 0xb98a5a, 1.25, .04, .5, .015, -.45, .45, 4.68); for (const s of [-1, 1]) { M.box('coat', 0x16181a, -.45 + s * .5 - .02, -.45 + s * .5 + .02, .012, .43, 4.48, 4.88); }
  const beer = (x, z, h, k = .78) => { M.can('clear', 0xffffff, x, .47, z, .031, .15, { top: .042, n: 14, open: true }); M.can('gloss', h, x, .476, z, .029, .14 * k, { top: .029 + .011 * k, n: 14 }); M.can('paint', 0xf6efdf, x, .476 + .14 * k, z, .039, .014, { n: 14 }); }; beer(-.05, 4.6, 0xc9822a); beer(-.85, 4.76, 0xd89a34, .5); M.can('clear', 0xffffff, .08, .47, 4.8, .034, .13, { top: .038, n: 14, open: true }); M.can('gloss', 0x5a2016, .08, .476, 4.8, .032, .1, { n: 14 }); M.rod('gloss', 0xe33b30, [[.08, .5, 4.8], [.105, .68, 4.78]], .004, 5);
  M.geo('coat', 0x2a2c2f, new THREE.CylinderGeometry(.17, .13, .06, 20, 1, true), -.45, .5, 4.68); M.can('paint', 0xe9dfc8, -.45, .472, 4.68, .13, .02, { n: 18 }); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = .035 * Math.sqrt(i * .6), b = i * 1.3; M.geo('crust', i % 5 ? 0xf0c878 : 0xb5532a, new THREE.BoxGeometry(.09, .012, .012), -.45 + cos(a) * q, .505 + (i % 4) * .008, 4.68 + sin(a) * q, 0, b, .2 * sin(i)); }
  M.move = old;
}
// the same from afar
function plain(M) { M.box('felt', GREEN, -1.3, .92, .012, .04, .66, 2.56); M.box('coat', 0x24282c, .98, 1.38, .012, .55, 1.25, 1.99); M.box('coat', 0x0b0c0e, .45, 1.79, 2.47, 3.25, .78, .84); M.box('coat', 0x0f1113, 1.43, 1.93, .98, 1.75, 2.9, 3); M.box('light', 0xfff0d6, -1.2, .4, 3.49, 3.5, .91, .99); M.box('light', 0xfff0d6, -1.2, .4, 3.49, 3.5, 4.91, 4.99); }
function plainLounge(M) { M.box('leather', 0x2e3c48, -1.9, 1, .05, .5, 5.7, 6.5); M.box('leather', 0x33424f, -1.9, 1, .5, .88, 6.26, 6.5); M.box('oak', 0xb98a5a, -1.07, .17, .43, .47, 4.83, 5.33); M.quad('paint', 0x46586a, [[2.2, 0, 6.55], [-2.2, 0, 6.55], [-2.2, 3.58, 6.55], [2.2, 3.58, 6.55]]); }

// Pictures on the screens nobody plays on: four for the large ones, one for the touch screens; and the numbers of the bays.
const face = (q, w, s, t = 'Arial') => { q.font = `${w} ${s}px ${t}`; };
export function range(q, x, y, w, h, HOLES, track, ball) {      // the field as a screen shows it: seen from above and behind the tee
  q.save(); q.beginPath(); q.rect(x, y, w, h); q.clip(); const g = q.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#0b2230'); g.addColorStop(.18, '#12402f'); g.addColorStop(1, '#1f6b3a'); q.fillStyle = g; q.fillRect(x, y, w, h);
  const P = (X, Z, Y = 0) => { const d = -1646 - Z + 46, k = 1 / (1 + d * .011); return [x + w / 2 + (X + 2281) * k * w * .0158, y + h * (.10 + (k - .285) * 2.8) - Y * k * h * .0125, k]; }; q.lineWidth = 1; for (const Z of [-1669, -1692, -1737.5, -1783, -1829]) { const a = P(-2335, Z), b = P(-2227, Z); q.strokeStyle = '#ffffff22'; q.beginPath(); q.moveTo(a[0], a[1]); q.lineTo(b[0], b[1]); q.stroke(); }
  for (const H of [...HOLES].sort((a, b) => a.z - b.z)) { const [u, v, k] = P(H.x, H.z), R = max(4, H.r * k * w * .0158), hex = '#' + H.T.hex.toString(16).padStart(6, '0'); for (const [f, a] of [[1, .5], [.66, .7], [.33, 1]]) { q.globalAlpha = a; q.fillStyle = f === .66 ? '#0c1a16' : hex; q.beginPath(); q.ellipse(u, v, R * f, R * f * .5, 0, 0, 7); q.fill(); } q.globalAlpha = 1; q.strokeStyle = hex; q.lineWidth = 2; q.beginPath(); q.ellipse(u, v, R, R * .5, 0, 0, 7); q.stroke(); }
  if (track && track.n > 1) { q.strokeStyle = '#ffffff'; q.lineWidth = 3; q.lineJoin = 'round'; q.shadowColor = '#7fd0ff'; q.shadowBlur = 8; q.beginPath(); const s = max(1, track.n >> 6); for (let i = 0; i < track.n; i += s) { const p = P(track.p[i * 3], track.p[i * 3 + 2], track.p[i * 3 + 1] - 16); q[i ? 'lineTo' : 'moveTo'](p[0], p[1]); } if (ball) { const p = P(ball.x, ball.z, ball.y - 16); q.lineTo(p[0], p[1]); q.stroke(); q.fillStyle = '#fff'; q.beginPath(); q.arc(p[0], p[1], 5, 0, 7); q.fill(); } else q.stroke(); q.shadowBlur = 0; }
  q.restore();
}
function idle(HOLES) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const q = c.getContext('2d'), W = 512, H = 288, box = (i, bg) => { const x = i % 2 * W, y = (i >> 1) * H; q.fillStyle = bg; q.fillRect(x, y, W, H); return [x, y]; }; q.textBaseline = 'middle'; q.textAlign = 'left';
  { const [x, y] = box(0, '#0b1a33'); range(q, x + 172, y, 340, H, HOLES); q.fillStyle = '#0b1a33f0'; q.fillRect(x, y, 172, H); q.fillStyle = '#7fb8ff'; face(q, 700, 17); q.fillText('YOUR BAY IS READY', x + 14, y + 34, 146); q.fillStyle = '#fff'; face(q, 800, 40); q.fillText('Pick', x + 14, y + 104); q.fillText('a club', x + 14, y + 148); face(q, 500, 18); q.fillStyle = '#b8c8dc'; q.fillText('20 balls a game', x + 14, y + 208); q.fillText('All skill levels', x + 14, y + 234); }
  { const [x, y] = box(1, '#101318'); q.fillStyle = '#1d5ea8'; q.fillRect(x, y, W, 54); q.fillStyle = '#fff'; face(q, 800, 26); q.fillText('TONIGHT’S LEADERS', x + 22, y + 29); [['Maya', 212], ['Theo', 187], ['Birdie Crew', 171], ['Sam', 158], ['Lane 9', 140]].forEach(([n, s], i) => { const v = y + 84 + i * 42; q.fillStyle = i % 2 ? '#171c23' : '#1d232c'; q.fillRect(x + 14, v - 18, W - 28, 37); q.fillStyle = i ? '#9fb0c2' : '#f2c21c'; face(q, 800, 21); q.fillText(i + 1, x + 28, v); q.fillStyle = '#fff'; face(q, 600, 21); q.fillText(n, x + 66, v); q.textAlign = 'right'; q.fillText(s, x + W - 30, v); q.textAlign = 'left'; }); }
  { const [x, y] = box(2, '#2a5f38'); const g = q.createLinearGradient(x, y, x, y + H); g.addColorStop(0, '#79a9d6'); g.addColorStop(.42, '#d5e4ea'); g.addColorStop(.43, '#3f7a3c'); g.addColorStop(1, '#5fa04c'); q.fillStyle = g; q.fillRect(x, y, W, H); q.fillStyle = '#2f5d33'; for (let i = 0; i < 40; i++) { q.beginPath(); q.arc(x + i * 13.4, y + 118 - (i * 37 % 13), 14 + i * 53 % 9, 0, 7); q.fill(); } q.fillStyle = '#7cc065'; q.beginPath(); q.ellipse(x + 330, y + 178, 120, 22, 0, 0, 7); q.fill(); q.fillStyle = '#efe6cc'; q.beginPath(); q.ellipse(x + 180, y + 196, 46, 10, .1, 0, 7); q.fill(); q.fillStyle = '#eee'; q.fillRect(x + 340, y + 112, 3, 64); q.fillStyle = '#d8332a'; q.fillRect(x + 343, y + 112, 26, 16); q.fillStyle = '#0d1a2ee8'; q.fillRect(x + 18, y + 232, 300, 40); q.fillStyle = '#fff'; face(q, 700, 20); q.fillText('Hole 16  ·  Par 3  ·  –4', x + 32, y + 253); }
  { const [x, y] = box(3, '#14233a'); q.fillStyle = '#e8842a'; q.fillRect(x, y, 12, H); q.fillStyle = '#fff'; face(q, 800, 42); q.fillText('Hungry?', x + 40, y + 58); face(q, 500, 22); q.fillStyle = '#c5d3e4'; ['Order at your bay.', 'Wings, flatbreads, burgers,', 'and warm donut holes.'].forEach((t, i) => q.fillText(t, x + 40, y + 112 + i * 32)); for (let i = 0; i < 7; i++) { q.fillStyle = i % 2 ? '#c98a44' : '#b8752f'; q.beginPath(); q.arc(x + 350 + (i % 4) * 38, y + 226 - (i / 4 | 0) * 32, 21, 0, 7); q.fill(); q.fillStyle = '#ffffffb0'; q.beginPath(); q.arc(x + 345 + (i % 4) * 38, y + 218 - (i / 4 | 0) * 32, 10, 0, 7); q.fill(); } }
  { const y = 576; q.fillStyle = '#0b1a33'; q.fillRect(0, y, 256, 400); q.fillStyle = '#1d5ea8'; q.fillRect(0, y, 256, 62); q.fillStyle = '#fff'; q.textAlign = 'center'; face(q, 800, 26); q.fillText('PLAY', 128, y + 32); ['Classic game', 'Who is playing?', 'Club advice', 'Order food'].forEach((t, i) => { q.fillStyle = i ? '#17305a' : '#2f8f4a'; q.beginPath(); q.roundRect(18, y + 84 + i * 72, 220, 56, 10); q.fill(); q.fillStyle = '#fff'; face(q, 700, 21); q.fillText(t, 128, y + 113 + i * 72); }); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const pane = (pos, uv, at, w, h, turn, tilt, [u0, v0, u1, v1]) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, turn, 0, 'YXZ')).setPosition(...at), v = new THREE.Vector3(); for (const [a, b, u, k] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, -1, u0, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { v.set(a * w / 2, b * h / 2, 0).applyMatrix4(m); pos.push(v.x, v.y, v.z); uv.push(u, k); } };
const flat = (pos, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };
const LARGE = [[1.12, 2.86 + .004, .8 + .034], 1.28, .72, 0, .12], TOUCH = [[1.68 - .0162, 1.375, 2.95 + .0225], .455, .7, -.62, 0];
// a large and a small screen in front of the others, for the one who plays
export function screens(big, small) { const f = (P, t) => { const pos = [], uv = [], [at, w, h, a, b] = P; pane(pos, uv, [at[0] + sin(a) * .006, at[1], at[2] + cos(a) * .006], w, h, a, b, [0, 0, 1, 1]); return new THREE.Mesh(flat(pos, uv), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, color: 0xd8d8d8, name: 'nocollide' })); }; const g = new THREE.Group(); g.add(f(LARGE, big), f(TOUCH, small)); return g; }

export class Bays {
  constructor(HOLES) {
    this.g = new THREE.Group(); this.g.name = 'golf bays'; this.list = bays(); this.O = new THREE.Object3D(); const all = this.list, n = all.length;
    all.forEach(b => { this.O.position.set(b.x, b.y, b.z); this.O.rotation.set(0, b.t, 0); this.O.updateMatrix(); b.m = this.O.matrix.clone(); });
    this.near = 26; const sets = f => { const M = new Mould(); f(M); return M.build().children.map(m => { const q = new THREE.InstancedMesh(m.geometry, bayStuff(m.material), n); q.renderOrder = m.renderOrder; if (m.material.transparent) q.renderOrder = 3; q.receiveShadow = !m.material.isMeshBasicMaterial; q.castShadow = false; q.count = 0; q.frustumCulled = false; this.g.add(q); return q; }); };
    this.sets = [[sets(things), b => b.close], [sets(lounge), b => b.close && !b.aisle && !b.hall], [sets(plain), b => !b.close], [sets(plainLounge), b => !b.close && !b.hall]];
    // the screens nobody uses, and the numbers
    { const pos = [], uv = []; pane(pos, uv, ...LARGE, [0, 1 - 288 / 1024, .5, 1]); const k = pos.length / 3; pane(pos, uv, ...TOUCH, [0, (1024 - 976) / 1024, .25, (1024 - 576) / 1024]); const g = flat(pos, uv), kind = new Float32Array(pos.length / 3); kind.fill(1, 0, k); g.setAttribute('large', new THREE.BufferAttribute(kind, 1)); const which = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); all.forEach((b, i) => { const v = (b.i * 7 + b.l * 3) % 4; which.setXY(i, v % 2 * .5, -(v >> 1) * 288 / 1024); }); g.setAttribute('which', which);
      const m = new THREE.MeshBasicMaterial({ map: idle(HOLES), toneMapped: false, color: 0xc4c4c4, name: 'nocollide' }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float large;attribute vec2 which;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv+=which*large;'); }; m.customProgramCacheKey = () => 'golf idle'; this.tv = this.every(new THREE.InstancedMesh(g, m, n)); }
    { const c = document.createElement('canvas'); c.width = 1280; c.height = 384; const q = c.getContext('2d'); q.textAlign = 'center'; q.textBaseline = 'middle'; all.forEach((b, i) => { const x = i % 10 * 128, y = (i / 10 | 0) * 64; q.fillStyle = '#10161d'; q.fillRect(x, y, 128, 64); q.fillStyle = '#2f7fe0'; q.fillRect(x, y, 8, 64); q.fillStyle = '#fff'; face(q, 800, 48); q.fillText(b.n, x + 68, y + 35); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      const pos = [], uv = [], cell = [0, 1 - 1 / 6, .1, 1]; pane(pos, uv, [-1.2, 3.12, .84], .62, .31, 0, .1, cell); pane(pos, uv, [-1.45, 2.3, 6.52], .8, .4, PI, 0, cell); pane(pos, uv, [-1.2, 3.12, .82], .62, .31, PI, -.1, cell); const g = flat(pos, uv), which = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); all.forEach((b, i) => which.setXY(i, i % 10 / 10, -(i / 10 | 0) / 6)); g.setAttribute('which', which); const m = bayStuff(new THREE.MeshStandardMaterial({ map: t, roughness: .5 })), go = m.onBeforeCompile; m.onBeforeCompile = s => { go(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 which;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv+=which;'); }; m.customProgramCacheKey = () => 'golf number'; this.every(new THREE.InstancedMesh(g, m, n)); }
    // below each edge: a net on arms that catches whoever or whatever goes over
    { const M = new Mould(), Q = [], v = {}, p = (b, x, y, z) => { toWorld(b, x, z, v); return [v.x, b.y + y, v.z]; }; for (const b of all) { const out = b.l ? 2.9 : 2.3, dy = b.l ? -.55 : -.62; Q.push([p(b, -2, -.38, -.05), p(b, 2, -.38, -.05), p(b, 2, dy + .25, -out), p(b, -2, dy + .25, -out)]); M.rod('coat', 0x2a2e32, [p(b, -2, -.42, 0), p(b, -2, dy + .22, -out)], .03, 6); M.rod('coat', 0x2a2e32, [p(b, -2, dy + .25, -out), p(b, 2, dy + .25, -out)], .014, 5); } this.g.add(M.build(), netting(Q)); }
    this.show({ x: 0, y: 0, z: 0 });
  }
  every(q) { this.list.forEach((b, i) => q.setMatrixAt(i, b.m)); q.computeBoundingSphere(); this.g.add(q); return q; }
  // Which bays are drawn with all that is in them: those one can see into from here.
  show(P) {
    if (this.last && hypot(P.x - this.last.x, P.z - this.last.z) < 1.5 && abs(P.y - this.last.y) < 1) return; const L = this.last ||= { x: 0, y: 0, z: 0 }; L.x = P.x; L.y = P.y; L.z = P.z; const deep = P.z - DECK.zAt(min(-2241, max(-2319, P.x))) , inside = deep > -.5 && P.x > -2322 && P.x < -2238;
    for (const b of this.list) b.close = hypot(P.x - b.x, P.z - b.z) < (inside ? 34 : 30) && (inside ? abs(P.y - b.y) < 2 : deep < 0); for (const [S, f] of this.sets) { let k = 0; for (const b of this.list) if (f(b)) { for (const q of S) q.setMatrixAt(k, b.m); k++; } for (const q of S) { q.count = k; q.visible = k > 0; q.instanceMatrix.needsUpdate = true; } }
  }
}
// What one cannot walk through on the ground floor: the edge, and the things that stand about.
export function baySolid(push) {
  const v = {}, quad = (a, b, c, d) => push(a, b, c, a, c, d); for (const b of bays()) { if (b.l) continue; const p = (x, y, z) => { toWorld(b, x, z, v); return [v.x, b.y + y, v.z]; }, box = (x0, x1, y1, z0, z1) => { const C = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]; C.forEach((a, i) => { const e = C[(i + 1) % 4]; quad(p(a[0], 0, a[1]), p(e[0], 0, e[1]), p(e[0], y1, e[1]), p(a[0], y1, a[1])); }); quad(...C.map(a => p(a[0], y1, a[1]))); };
    quad(p(2, -.1, .1), p(-2, -.1, .1), p(-2, 1.3, .1), p(2, 1.3, .1)); box(.98, 1.38, .6, 1.25, 1.99); box(1.5, 1.86, 1.7, 2.82, 3.08); box(1.5, 1.82, .9, 3.26, 3.58); if (!b.hall) { quad(p(-2, 0, 6.52), p(2, 0, 6.52), p(2, 3.5, 6.52), p(-2, 3.5, 6.52)); box(-1.9, 1, .5, 5.67, 6.5); box(-1.07, .17, .47, 4.83, 5.33); } }
}
