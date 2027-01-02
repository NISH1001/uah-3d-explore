// What stands on the shelves of a food shop: boxes, bags, jars, tins, bottles, tubs, fruit and flowers in their real shapes, thousands of them in a few draw calls. The labels are 64 painted designs on one picture; none is a real label.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lots } from './town.js';
import { atlas } from '../render/letgo.js';
import { touch } from '../player/lite.js';
import { roomShader, inRoom, atOnce } from './roomlight.js';
const NAMES = ['ORGANIC PENNE', 'Jasmine Rice', 'Couscous', 'Mac & Cheese', 'TOMATO BASIL', 'Olive Oil', 'CRISPS', 'Trail Mix', 'Dark Chocolate', 'OAT CEREAL', 'Granola', 'Green Tea', 'COFFEE', 'Almonds', 'Cashews', 'Pretzels', 'Corn Chips', 'SALSA', 'Black Beans', 'Chickpeas', 'Coconut Milk', 'Peanut Butter', 'Honey', 'Fig Spread', 'Flour', 'Cane Sugar', 'Sea Salt', 'Ginger Cookies', 'Maple Syrup', 'PANCAKE MIX', 'Popcorn', 'Dried Mango',
  'BABY SPINACH', 'Spring Mix', 'Shredded Kale', 'ARUGULA', 'Romaine', 'Broccoli', 'Herb Salad', 'Green Beans', 'CHEDDAR', 'Brie', 'Greek Yogurt', 'BUTTER', 'Hummus', 'Whole Milk', 'Oat Drink', 'Eggs', 'Orange Chicken', 'DUMPLINGS', 'Pizza', 'Naan', 'Fried Rice', 'Gnocchi', 'Fish Sticks', 'Samosas', 'RED BLEND', 'Pinot Noir', 'Chardonnay', 'PALE ALE', 'Sparkling Water', 'Lemonade', 'Sourdough', 'Bagels'];
export const SETS = { pasta: [0, 1, 2, 3, 18, 24], jars: [4, 17, 21, 22, 23, 28], snack: [6, 7, 15, 16, 30, 31, 27], sweet: [8, 27, 9, 10, 29], hot: [11, 12, 25, 26, 9], nuts: [13, 14, 7, 31], tins: [18, 19, 20], salad: [32, 33, 34, 35, 36, 37, 38, 39], dairy: [40, 41, 42, 43, 44, 45, 46, 47], frozen: [48, 49, 50, 51, 52, 53, 54, 55], wine: [56, 57, 58], beer: [59, 60, 61], bread: [62, 63, 51] };
// what is pictured on each: 0 golden, 1 red, 2 green, 3 brown, 4 cream, 5 orange, 6 plum
const FILL = '0440120330323340013043054443003522222222054440445010003064200400';
const HUES = [[36, 78, 46], [8, 74, 44], [205, 62, 38], [48, 88, 56], [150, 45, 32], [330, 60, 42], [265, 38, 42], [22, 82, 50], [185, 60, 36], [40, 40, 88], [215, 60, 24], [95, 45, 38]];
export const TINT = [];      // the main colour of each design
const MAKER = ['RIVER & OAK', 'BLUEBIRD', 'OLD MILL', 'NORTH ALABAMA', 'HARVEST CO.', 'SUNNY SIDE', 'FINE FOODS'];
function* sheet(joe) {
  const N = 8, S = 256, c = document.createElement('canvas'); c.width = c.height = N * S; const q = c.getContext('2d'), r = lots(515), hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`, FOOD = [['#e8b45a', '#c98a34'], ['#c8372a', '#8f1f1a'], ['#6f9a3a', '#42691f'], ['#8a5a34', '#5e3a20'], ['#f0dca8', '#d2b06a'], ['#e07a2c', '#b4541a'], ['#6a2f58', '#46203a']];
  for (let i = 0; i < 64; i++) {
    yield 'goods sheet';
    const x = i % N * S, y = (i / N | 0) * S; let [h, s, l] = HUES[(i * 5 + (i >> 3)) % HUES.length]; if (i >= 32 && i < 40) [h, s, l] = [[150, 45, 34], [190, 75, 36], [320, 55, 42], [110, 50, 34], [340, 70, 40], [130, 40, 30], [215, 60, 40], [85, 50, 36]][i - 32]; if (i >= 56 && i < 59) [h, s, l] = [[40, 30, 88], [30, 25, 84], [48, 40, 90]][i - 56]; if (i > 44 && i < 48 || i === 42) l = 90; const lite = l > 70, ink = lite ? hsl(h + 180, 45, 20) : '#fbf5e4', style = i * 7 % 5;
    q.save(); q.beginPath(); q.rect(x, y, S, S); q.clip(); q.translate(x, y); const g = q.createLinearGradient(0, 0, S * .3, S); g.addColorStop(0, hsl(h, s, l + 5)); g.addColorStop(1, hsl(h, s, l - 6)); q.fillStyle = g; q.fillRect(0, 0, S, S); TINT[i] = new THREE.Color().setHSL(h / 360, s / 100, l / 100, THREE.SRGBColorSpace).getHex();
    if (style === 0) { q.strokeStyle = hsl(h, s, lite ? l - 14 : l + 14, .7); q.lineWidth = 5; for (let k = -S; k < S; k += 22) { q.beginPath(); q.moveTo(k, 0); q.lineTo(k + S, S); q.stroke(); } } if (style === 1) for (let a = 0; a < 26; a++) for (let b = 0; b < 26; b++) { q.fillStyle = hsl(h + 25, s, lite ? l - 18 : l + 18, .45); q.fillRect(a * 10 + (b % 2) * 5, b * 10, 3, 3); } if (style === 2) { q.strokeStyle = hsl(h + 30, 60, 66, .8); q.lineWidth = 2; for (const e of [9, 14, 22]) q.strokeRect(e, e, S - 2 * e, S - 2 * e); }
    // the food itself, a heap of it with light and shadow, on a plate or in a clear window
    const F = FOOD[+FILL[i]], cy = style === 3 ? 92 : 178, R = 58; q.save(); q.beginPath(); style % 2 ? q.ellipse(S / 2, cy, 96, R, 0, 0, 7) : q.rect(26, cy - R, S - 52, R * 2); q.clip(); q.fillStyle = style === 4 ? '#f6f1e6' : F[1]; q.fillRect(0, cy - R, S, R * 2); for (let k = 0; k < 130; k++) { const a = r() * S, b = cy + (r() - .4) * R * 1.8, w = 7 + r() * 13, G = q.createRadialGradient(a - w * .3, b - w * .4, 0, a, b, w); G.addColorStop(0, '#fff6d8'); G.addColorStop(.25, F[0]); G.addColorStop(1, F[1]); q.fillStyle = G; q.beginPath(); q.ellipse(a, b, w, w * (.45 + r() * .5), r() * 3, 0, 7); q.fill(); } q.restore();
    const ty = style === 3 ? 172 : 60; q.textAlign = 'center'; if (style === 1 || style === 3) { q.fillStyle = hsl(h, s, lite ? 98 : l - 16); q.fillRect(10, ty - 32, S - 20, 62); } q.fillStyle = ink; const T = NAMES[i], font = [`700 {}px Georgia`, `italic 700 {}px Georgia`, `800 {}px "Avenir Next Condensed","Arial Narrow",Arial`][i % 3]; let z = 40; do q.font = font.replace('{}', z--); while (q.measureText(T).width > S - 34); q.fillText(T, S / 2, ty + 12); q.font = '700 13px Georgia'; q.fillText(joe ? "TRADER JOE'S" : MAKER[i * 3 % 7], S / 2, ty - 18); q.font = '10px Arial'; q.fillText('NET WT ' + (6 + i % 11) + ' OZ', S / 2, S - 12);
    q.fillStyle = i >= 56 && i < 60 ? ['#14201a', '#1c0a10', '#5a6030', '#3a1c0a'][i - 56] : hsl(h, s, l - 4); q.fillRect(0, S - 9, S, 9); q.restore();
  }
  return atlas(c, c.height, touch ? .5 : .75);      // from a metre away a label is some 130 dots wide
}
const maps = {};      // two sheets: Trader Joe's own goods, and those of invented makers for all other shops
const side = (g, keep) => { const n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < u.count; i++) if (!keep(n.getX(i), n.getY(i), n.getZ(i))) u.setXY(i, .1 + u.getX(i) * .8, .012); return g; };
const lathe = (P, n = 14) => { const g = new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), n, Math.PI, Math.PI * 2), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)); u.setXY(i, .5 + a / Math.PI * .95, .0); } return [g, u, p]; };
// every shape fills a box one wide, one high and one deep, standing on 0 and looking to +z
const SHAPE = {
  box: () => side(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), (x, y, z) => z > .5),
  flat: () => side(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), (x, y) => y > .5),
  bag() { const n = 7, L = [1, -1].map(s => { const g = new THREE.PlaneGeometry(1, 1, n, n), p = g.attributes.position; if (s < 0) g.rotateY(Math.PI); for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 2, y = p.getY(i) * 2, f = (1 - x ** 4) * (1 - Math.max(-1, y * 1.06) ** 6), w = Math.sin(x * 9 + y * 4) * .05 + Math.sin(y * 13 - x * 3) * .04; p.setXYZ(i, p.getX(i) * (1 - .1 * (1 - y * y) * 0 - .05 * Math.max(0, y)), p.getY(i) + .5, s * Math.max(0, f) * (.42 + w)); } g.computeVertexNormals(); return g; }); return mergeGeometries(L); },
  jar() { const [g, u, p] = lathe([[0, 0], [.46, 0], [.5, .04], [.5, .1], [.5, .72], [.47, .8], [.4, .84], [.42, .85], [.42, .99], [0, 1]]); for (let i = 0; i < u.count; i++) { const y = p.getY(i); u.setY(i, y > .1 && y < .73 ? (y - .1) / .62 : .012); } return g; },
  can() { const [g, u, p] = lathe([[0, .01], [.48, 0], [.5, .02], [.5, .98], [.48, 1], [.46, .97], [0, .97]]); for (let i = 0; i < u.count; i++) { const y = p.getY(i), R = Math.hypot(p.getX(i), p.getZ(i)); u.setY(i, R > .49 ? .04 + y * .92 : .012); } return g; },
  bottle() { const [g, u, p] = lathe([[0, 0], [.48, 0], [.5, .02], [.5, .119], [.503, .121], [.503, .499], [.5, .501], [.5, .58], [.42, .68], [.19, .78], [.17, .92], [.2, .93], [.2, 1], [0, 1]]); for (let i = 0; i < u.count; i++) { const y = p.getY(i); u.setY(i, y > .12 && y < .5 ? (y - .12) / .4 : .012); } return g; },
  ball: () => { const g = new THREE.SphereGeometry(.5, 10, 7).translate(0, .5, 0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, .5, .012); return g; },
  bloom() { const L = []; for (let k = 0; k < 13; k++) { const a = k * 2.4, t = .25 + (k / 13) * 1.05, g = new THREE.CircleGeometry(.24, 5); g.scale(1, 1.25, 1).translate(0, .22, 0).rotateX(t - 1.57 + .25).rotateY(a).translate(0, .3, 0); L.push(g); } const g = mergeGeometries(L), u = g.attributes.uv; g.computeVertexNormals(); for (let i = 0; i < u.count; i++) u.setXY(i, .5, .012); return g; } };
const PLAINLY = new Set(['ball', 'bloom']), O = new THREE.Object3D(); O.rotation.order = 'YXZ';
export class Goods {
  constructor(M, maker = 'any') { this.M = M; this.maker = maker; this.kinds = new Map(); this.boxes = []; this.r = lots(99); }
  // kind, design (or a colour for fruit and flowers), place of its foot, size, turn; lean: tipped back
  put(kind, what, x, y, z, w, h, d, turn = 0, lean = 0) {
    O.position.set(x, y, z); O.rotation.set(lean, turn, 0); O.scale.set(w, h, d); O.updateMatrix(); const m = this.M.move ? this.M.move.clone().multiply(O.matrix) : O.matrix.clone(); if (!this.kinds.has(kind)) this.kinds.set(kind, []); this.kinds.get(kind).push([m, what]);
    const e = m.elements, B = []; for (let i = 0; i < 3; i++) { const c = e[12 + i] + e[4 + i] * .5, s = (Math.abs(e[i]) + Math.abs(e[4 + i]) + Math.abs(e[8 + i])) * .42; B.push(c - s, c + s); } B.push(PLAINLY.has(kind) ? what : { at: what }); this.boxes.push(B);
  }
  build(g) { atOnce(this.steps(g)); }
  *steps(g) {
    if (!maps[this.maker]) { const t = yield* sheet(this.maker === 'joe'); maps[this.maker] ||= t; yield 'goods'; } const map = maps[this.maker]; for (const b of this.boxes) if (b[6].at !== undefined) b[6] = TINT[b[6].at]; const C = new THREE.Color();
    for (const [kind, L] of this.kinds) { const G = SHAPE[kind](), plain = PLAINLY.has(kind), a = new Float32Array(L.length * 2), m = new THREE.MeshStandardMaterial({ map: plain ? null : map, roughness: { bag: .3, jar: .16, can: .28, bottle: .1, ball: .38, bloom: .75 }[kind] ?? .48, metalness: kind === 'can' ? .15 : 0, envMapIntensity: .15, side: kind === 'bloom' ? THREE.DoubleSide : THREE.FrontSide, name: 'nocollide' });
      m.onBeforeCompile = s => { if (!plain) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCell;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=(vec2(clamp(uv.x,.01,.99),clamp(uv.y,.01,.99))+aCell)/8.;'); roomShader(s, true); }; m.customProgramCacheKey = () => 'goods' + plain; const I = new THREE.InstancedMesh(G, m, L.length), at = I.instanceMatrix.array; I.setColorAt(0, C); const hue = I.instanceColor.array; for (const [i, [M_, w]] of L.entries()) { at.set(M_.elements, i * 16); if (plain) C.set(w); else { a[i * 2] = w % 8; a[i * 2 + 1] = 7 - (w >> 3); C.setScalar(.88 + this.r() * .16); } hue[i * 3] = C.r; hue[i * 3 + 1] = C.g; hue[i * 3 + 2] = C.b; if (i % 1500 === 1499) yield 'goods'; } if (!plain) G.setAttribute('aCell', new THREE.InstancedBufferAttribute(a, 2)); I.computeBoundingSphere(); I.receiveShadow = true; I.userData.indoors = 'day'; inRoom(I, g); g.add(I); yield 'goods'; }
  }
}
