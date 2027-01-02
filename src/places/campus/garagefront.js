// The drives in front of the parking garage, as the 2024 lidar shows them: in from John Wright Drive by the north one, south along the garage, out by the south one.
// Its bright paint shows the stop lines and three long bays beside the street trees; the kerbs show the waves in the edge of the patterned walk.
// From the user: 20 minutes in those bays, "Enter" over the way in, "Exit" and "Do not enter" at the way out. Guessed: arrows, looks and exact places of the signs.
import { bump } from '../../world/bumps.js';
import { later } from '../../render/letgo.js';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { Kit } from '../town/outer.js';

export const LANE = 529.3, BAY_X = 534.7, LONG = 7.3, BAY0 = -345.3, SPOTS = [0, 1, 2].map(i => ({ x: BAY_X, z: BAY0 + LONG * (i + .5), h: Math.PI, no: i })), BAR = -298.6, STOP_X = 540.2;
const SIDE = 533, KERB = 536.4;
const PLAZA = [[518.8, -364.3], [526, -364.4], [527.1, -363.4], [527.2, -362], [526.9, -360], [526.3, -357.5], [525.7, -355], [525.2, -351], [525.2, -347], [526.1, -345.3], [527, -343.6], [527.1, -341], [526.6, -338], [525.8, -335], [525.2, -331], [525, -327.5], [525.3, -325.5], [526.6, -323.7], [527.2, -321.5], [526.8, -319], [526.2, -316.5], [525.4, -312.5], [524.9, -308], [524.7, -300], [524.8, -296.2], [524, -295.2], [518.8, -294.9]];
const LAWN = [[545.5, -360.8], [541, -360.9], [537.8, -360.4], [536.7, -359.4], [KERB, -358], [KERB, -300.4], [537, -299.1], [538.4, -298.4], [541, -298.3], [545.5, -298.3]];

// Before the ground is painted: which way these drives go, and how wide they are.
export function newFront(world) {
  const road = (id, w, pts) => { const r = world.roads.find(q => q.id === id); if (r) Object.assign(r, { one: true, w, pts }); };
  road(406371877, 6.4, [[554.4, -366], [545.2, -366], [LANE, -366], [518.7, -367.4]]); road(406371879, 7.4, [[LANE, -366], [LANE, -293]]); road(406371878, 6.4, [[517.1, -292.4], [LANE, -293]]); road(883080677, 8, [[LANE, -293], [545, -293], [554.1, -293]]);
  const tar = [[[518.7, -371], [547.9, -371], [547.9, -360.8], ...LAWN.slice(1, 5), [524, -358], [524, -364.4], [518.7, -364.4]], [[524, -366], [KERB, -366], [KERB, -296], [524, -296]], [[518.7, -298], [537, -298.6], [547.9, -298.3], [547.9, -287.9], [518.7, -287.9]]];
  world.tarmac = [...(world.tarmac || []), ...tar.map(pts => ({ pts }))]; world.paved = [...(world.paved || []), { pts: PLAZA }];
}

// A board with words on it.
const board = (w, h, bg, draw) => { const t = later(Math.round(256 * Math.sqrt(w / h)), Math.round(256 / Math.sqrt(w / h)), (q, W, H) => { q.fillStyle = bg; q.fillRect(0, 0, W, H); q.textAlign = 'center'; q.textBaseline = 'middle'; draw(q, W, H); }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { w, h, m: new THREE.MeshStandardMaterial({ map: t, roughness: .5, alphaTest: .5, name: 'nocollide' }) }; };
const words = (s, bg, w, h) => board(w, h, bg, (q, W, H) => { q.strokeStyle = q.fillStyle = '#fff'; q.lineWidth = H * .04; q.strokeRect(H * .07, H * .07, W - H * .14, H * .86); q.font = `700 ${H * .62}px Arial, sans-serif`; q.fillText(s, W / 2, H * .54, W * .88); });

export function buildFront(terrain, physics) {
  const g = new THREE.Group(), W = physics.world, G = (x, z) => terrain.heightAt(x, z), pos = [], col = [], idx = [], white = [.68, .68, .64]; g.name = 'the drives at the garage';
  const strip = (x0, z0, x1, z1, w, a0 = w) => { const L = Math.hypot(x1 - x0, z1 - z0), a = (x1 - x0) / L, b = (z1 - z0) / L, m = Math.ceil(L / .9); for (let i = 0; i <= m; i++) { const X = x0 + (x1 - x0) * i / m, Z = z0 + (z1 - z0) * i / m, n = pos.length / 3, k = w + (a0 - w) * i / m; for (const s of [1, -1]) { const u = X + b * k * s, v = Z - a * k * s; pos.push(u, G(u, v) + .02, v); col.push(...white); } if (i) idx.push(n - 2, n, n - 1, n - 1, n, n + 1); } };
  strip(SIDE, BAY0, SIDE, BAY0 + LONG * 3, .055); for (let i = 0; i < 4; i++) strip(SIDE, BAY0 + LONG * i, KERB - .1, BAY0 + LONG * i, .055);
  strip(525, BAR, KERB, BAR, .16); strip(STOP_X, -297.6, STOP_X, -288.6, .18);
  const arrow = (x, z, dx, dz) => { strip(x - dx * 1.5, z - dz * 1.5, x + dx * .3, z + dz * .3, .08); strip(x + dx * .3, z + dz * .3, x + dx * 1.5, z + dz * 1.5, .36, .01); }; arrow(541.5, -366, -1, 0); arrow(523, -367.4, -1, 0); arrow(LANE, -353, 0, 1); arrow(LANE, -313, 0, 1); arrow(523, -292.6, 1, 0); arrow(535.6, -293, 1, 0);
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.setIndex(idx); o.computeVertexNormals();
  const paint = new THREE.Mesh(o, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); paint.receiveShadow = true; g.add(paint);

  const M = { kerb: new THREE.MeshStandardMaterial({ color: 0xb9b4a6, roughness: .95 }), steel: new THREE.MeshStandardMaterial({ color: 0x8d9296, roughness: .45, metalness: .7 }), dark: new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: .5, metalness: .4 }) }, K = new Kit(M);
  for (const l of [PLAZA, LAWN]) for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], n = (bump(a, b, 0, .08, .105), Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)), at = f => { const x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f; return [x, G(x, z) + .025, z]; }; for (let k = 0; k < n; k++) K.bar(M.kerb, at(k / n), at((k + 1) / n), .16); }

  const face = (b, x, y, z, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.h), b.m); m.position.set(x, y, z); m.rotation.y = h; g.add(m); };
  // a post with a board: h is where its face looks (0 south, a quarter turn east)
  const post = (x, z, ...boards) => { const y = G(x, z), top = Math.max(...boards.map(([b, , u]) => u + b.h / 2)); K.box(M.steel, x, y - .2, z, .055, top + .25, .055); W.createCollider(RAPIER.ColliderDesc.cylinder(top / 2, .06).setTranslation(x, y + top / 2, z)); for (const [b, h, u] of boards) { const s = Math.sin(h), c = Math.cos(h); K.box(M.steel, x + s * .034, y + u - b.h / 2 + .02, z + c * .034, b.w - .04, b.h - .04, .01, h); face(b, x + s * .044, y + u, z + c * .044, h); } };
  const E = Math.PI / 2;
  const no = board(.76, .76, '#f4f4f0', (q, w, h) => { q.fillStyle = '#c0141c'; q.beginPath(); q.arc(w / 2, h / 2, w * .47, 0, 7); q.fill(); q.fillStyle = '#fff'; q.fillRect(w * .14, h * .435, w * .72, h * .13); q.font = `700 ${h * .15}px Arial, sans-serif`; q.fillText('DO NOT', w / 2, h * .3, w * .7); q.fillText('ENTER', w / 2, h * .72, w * .7); });
  const stop = board(.76, .76, 'rgba(0,0,0,0)', (q, w, h) => { const oct = r => { q.beginPath(); for (let i = 0; i < 8; i++) q.lineTo(w / 2 + r * w * Math.cos((i + .5) * Math.PI / 4), h / 2 + r * h * Math.sin((i + .5) * Math.PI / 4)); q.closePath(); q.fill(); }; q.fillStyle = '#fff'; oct(.53); q.fillStyle = '#b5121b'; oct(.49); q.fillStyle = '#fff'; q.font = `700 ${h * .33}px "Arial Narrow", Arial, sans-serif`; q.fillText('STOP', w / 2, h * .52, w * .8); });
  const enter = board(.76, .5, '#1b6b3a', (q, w, h) => { q.strokeStyle = q.fillStyle = '#fff'; q.lineWidth = h * .03; q.strokeRect(h * .05, h * .05, w - h * .1, h * .9); q.font = `700 ${h * .36}px Arial, sans-serif`; q.fillText('ENTER', w / 2, h * .32, w * .86); q.fillRect(w * .22, h * .68, w * .42, h * .1); q.beginPath(); q.moveTo(w * .6, h * .56); q.lineTo(w * .8, h * .73); q.lineTo(w * .6, h * .9); q.fill(); });
  const short = board(.46, .69, '#f6f6f2', (q, w, h) => { q.strokeStyle = q.fillStyle = '#14663a'; q.lineWidth = w * .025; q.beginPath(); q.roundRect(w * .05, w * .05, w * .9, h - w * .1, w * .08); q.stroke(); const t = (s, y, p) => { q.font = `700 ${h * p}px "Arial Narrow", Arial, sans-serif`; q.fillText(s, w / 2, h * y, w * .82); }; t('20', .22, .3); t('MINUTE', .47, .15); t('PARKING', .63, .15); q.fillRect(w * .26, h * .815, w * .48, h * .035); for (const s of [-1, 1]) { q.beginPath(); q.moveTo(w * (.5 + s * .2), h * .77); q.lineTo(w * (.5 + s * .36), h * .8325); q.lineTo(w * (.5 + s * .2), h * .895); q.fill(); } });
  post(542.3, -359.9, [enter, E, 2.1]); post(542.3, -299.5, [no, E, 2.35]); post(540.9, -287.2, [no, E, 2.35], [stop, -E, 2.35]); post(524.1, -299.2, [stop, Math.PI, 2.35]); for (const s of SPOTS) post(536.95, s.z, [short, -2.36, 2.05]);
  // boards that hang under the beams over the two openings, one text for the street and one for the garage
  for (const [z, out, inn] of [[-367.9, words('ENTER', '#1b6b3a', 3.4, .62), words('NO EXIT', '#b5121b', 3.4, .62)], [-291.2, words('EXIT ONLY', '#b5121b', 3.4, .62), words('EXIT', '#1b6b3a', 3.4, .62)]]) { const x = 518.72, y = 8.56; K.box(M.dark, x, y - .33, z, .07, .67, 3.46); for (const e of [-1, 1]) K.box(M.dark, x, y + .28, z + e, .04, .1, .04); face(out, x + .04, y, z, E); face(inn, x - .04, y, z, -E); }
  const k = K.build([M.kerb]); g.add(k); return g;
}
