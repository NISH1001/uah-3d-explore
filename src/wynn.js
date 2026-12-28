import * as THREE from 'three';

// The crossing of Old Madison Pike and Wynn Drive, traced on aerial pictures: islands, paint, signals and the two right-turn lanes that give way. Measured to about half a metre.
// B, N, E: dots on three crops of the picture (the crossing, Wynn Drive north of it, the pike east of it) as metres here.
const at = (x0, z0, k) => (...l) => { const o = []; for (let i = 0; i < l.length; i += 2) o.push([x0 + 1 + l[i] / k, z0 + 1 + l[i + 1] / k]); return o; };
const B = at(-780, 948, 21.35), N = at(-780, 890.13, 23.1), E = at(-717.66, 947.27, 23.1);

// Where the lines come from here and not from the streets of the map.
export const atWynn = (x, z) => z > 900 && z < 1012 && x < -667 && x > (z < 960 ? -800 : -779);
export const WYNN_ISLANDS = [
  [...N(12, 10, 30, 12, 100, 160, 165, 290, 220, 400, 280, 520, 340, 640, 390, 770, 440, 900, 490, 1040, 550, 1190, 600, 1310, 635, 1410), ...B(650, 240, 700, 380, 718, 430, 712, 455, 700, 463, 688, 455, 675, 430, 645, 340, 600, 220), ...N(585, 1410, 540, 1290, 480, 1130, 420, 970, 370, 860, 310, 720, 250, 570, 190, 450, 130, 330, 60, 190, 10, 75)],
  B(508, 512, 520, 509, 530, 516, 580, 650, 574, 662, 545, 674, 455, 712, 446, 706, 488, 625, 496, 565)];
export const WYNN_PATHS = [B(480, 610, 572, 580)];
// Lines across the two lanes, which way one drives there, the signs, and where the others come from.
export const WYNN_YIELDS = [{ a: B(910, 200)[0], b: B(856, 296)[0], h: [-.86, -.51], sign: B(950, 186)[0], box: [-775, 966, -738, 994], dir: [-.4, -.92] }, { a: B(322, 658)[0], b: B(440, 706)[0], h: [-.38, .93], sign: B(292, 640)[0], box: [-775, 966, -722, 994], dir: [-.92, .38] }];

// `trace(points, half width, colour)`, `shape(outline, colour)`
export function paintWynn(trace, shape, Y) {
  const each = (f, w, l, c) => { for (const q of l) trace(f(...q), w, c); };
  // Old Madison Pike
  each(B, .06, [[0, 1060, 270, 965, 540, 870], [1108, 612, 1600, 385], [1108, 612, 1098, 624, 1097, 645, 1110, 662, 1135, 664, 1331, 594]], Y); each(E, .06, [[291, 432, 340, 405, 525, 310, 715, 212, 900, 115, 1130, 0], [0, 660, 60, 628, 245, 540, 430, 440, 610, 352, 795, 252, 985, 155, 1170, 52, 1275, 0]], Y);
  each(B, .14, [[1118, 612, 1210, 650], [1308, 530, 1385, 570]], Y); each(E, .14, [[150, 497, 245, 540], [340, 405, 430, 440], [525, 310, 610, 352], [715, 212, 795, 252], [900, 115, 985, 155], [1085, 22, 1170, 52]], Y);
  each(B, .06, [[0, 1145, 555, 930], [845, 572, 1050, 485, 1237, 402, 1600, 217], [405, 752, 605, 668], [975, 385, 1080, 402, 1200, 405, 1237, 400], [110, 1185, 175, 1160], [355, 1092, 415, 1066], [205, 912, 268, 886], [462, 812, 522, 786], [1200, 497, 1255, 468]]);
  each(E, .06, [[292, 249, 800, 0], [870, 45, 935, 8], [620, 172, 683, 138], [358, 305, 420, 273], [108, 430, 172, 398], [120, 704, 183, 670], [370, 571, 433, 537], [620, 438, 683, 404], [870, 305, 935, 270], [1125, 172, 1190, 138], [1378, 38, 1440, 5]]);
  // Wynn Drive: a lane to the right and two to the left, coming down; two going up
  each(N, .06, [[150, 760, 235, 990, 395, 1410], [230, 740, 340, 1020, 490, 1410], [220, 85, 243, 145], [318, 340, 343, 400], [423, 602, 448, 663], [525, 868, 548, 928], [618, 1130, 645, 1195], [715, 1395, 738, 1455]]); each(B, .06, [[365, 68, 500, 400], [453, 68, 605, 460], [500, 400, 497, 500], [500, 400, 540, 492]]);
  for (const [x, z] of [...N(60, 535, 90, 612, 120, 692, 28, 455, 85, 375, 110, 445, 135, 515, 160, 570, 180, 625, 200, 672, 218, 718, 100, 10, 113, 40, 130, 80, 145, 115, 160, 155, 175, 195, 188, 240, 204, 285, 218, 325, 232, 368, 243, 408, 255, 440, 268, 470)]) trace([[x - .12, z - .3], [x + .12, z + .3]], .06);
  // stop lines; the way round for whoever turns left; the wedge beside the island
  each(B, .28, [[533, 852, 615, 1062], [1052, 483, 1108, 612], [540, 495, 675, 447]]); for (const p of [[657, 570], [678, 605], [702, 635], [728, 663], [760, 692], [790, 715], [820, 735], [857, 750], [893, 767], [933, 775], [970, 778], [1010, 778], [1050, 775]].map((p, i, l) => [p, l[i + 1] || [1090, 768]])) { const [a, b] = B(...p[0], ...p[1]); trace([a, [a[0] + (b[0] - a[0]) * .4, a[1] + (b[1] - a[1]) * .4]], .05); }
  each(B, .06, [[712, 190, 845, 570], [712, 190, 830, 305]]); each(B, .16, [[740, 265, 830, 305], [762, 328, 828, 360], [783, 390, 835, 418], [820, 485, 890, 523], [840, 545, 880, 560]]);
  // crosswalks: bars, and a line along both sides
  for (const q of [[537, 697, 673, 1037], [578, 575, 865, 434], [357, 573, 482, 598], [1015, 258, 962, 368]]) { const [a, b] = B(...q), L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / L, z = (b[1] - a[1]) / L; for (let s = .35; s < L; s += 1.15) { const X = a[0] + x * s, Z = a[1] + z * s; trace([[X - z * 1.05, Z + x * 1.05], [X + z * 1.05, Z - x * 1.05]], .27); } for (const e of [-1.05, 1.05]) trace([[a[0] - z * e, a[1] + x * e], [b[0] - z * e, b[1] + x * e]], .06); }
  // arrows and words, to be read by those who drive along `d`
  const frame = ([x, z], [a, b]) => (r, f) => [x - b * r + a * f, z + a * r + b * f], down = [.37, .93], arrow = (p, d, s) => { const F = frame(p, d); trace([F(0, -1.1), F(0, -.1), F(s * .15, .4), F(s * .5, .65)], .1); shape([F(s * .5, .05), F(s * 1.15, .65), F(s * .5, 1.25)]); };
  const only = (p, d) => { const F = frame(p, d); [[[0, 0, 1, 0, 1, 1, 0, 1, 0, 0]], [[0, 0, 0, 1, 1, 0, 1, 1]], [[0, 1, 0, 0, 1, 0]], [[.5, 0, .5, .5, 0, 1], [.5, .5, 1, 1]]].forEach((g, i) => { for (const l of g) { const o = []; for (let k = 0; k < l.length; k += 2) o.push(F(-1.05 + i * .56 + l[k] * .4, -1.1 + l[k + 1] * 2.2)); trace(o, .055); } }); };
  arrow(N(230, 1070)[0], down, 1); arrow(N(292, 1045)[0], down, -1); arrow(N(366, 1016)[0], down, -1); only(N(125, 815)[0], down); only(N(203, 787)[0], down); only(N(277, 752)[0], down); arrow(B(375, 965)[0], [.93, -.37], -1); only(B(125, 1058)[0], [.93, -.37]); arrow(E(575, 68)[0], [-.89, .46], 1);
  for (const { a, b, h } of WYNN_YIELDS) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / .72); for (let i = 0; i < n; i++) { const t = (i + .5) / n, F = frame([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], h); shape([F(-.22, .35), F(.22, .35), F(0, -.35)]); } }
}

// Three long arms, each on the far side of those who look at it: the pole, the end of the arm, how far along the heads hang, and where they look.
const ARMS = [[...B(100, 865, 220, 1110), [.26, .5], [.93, -.37]], [...B(1243, 908, 1105, 620), [.45, .62, .95], [-.93, .37]], [...B(690, 1168, 990, 1040), [.39, .62, .85], [-.37, -.93]]];
export function arms(K, L, terrain, list) {
  L.dark ||= new THREE.MeshStandardMaterial({ color: 0x2a0f0b, roughness: .5, name: 'nocollide' });
  for (const [[x, z], [X, Z], heads, [a, b]] of list) {
    const y = terrain.heightAt(x, z), t = Math.atan2(a, b); K.tube(L.mast, x, y - .3, z, .32, .32, .4, 12); K.tube(L.mast, x, y, z, .17, .12, 7.4, 12); K.bar(L.mast, [x, y + 6.5, z], [X, y + 6.9, Z], .15);
    for (const s of heads) { const hx = x + (X - x) * s, hz = z + (Z - z) * s, hy = y + 5.35 + .4 * s; K.box(L.black, hx, hy, hz, .38, 1.15, .22, t); K.box(L.black, hx - a * .1, hy - .14, hz - b * .1, .8, 1.43, .03, t); for (let i = 0; i < 3; i++) K.put(i === 1 ? L.amber : L.dark, new THREE.CylinderGeometry(.14, .14, .04, 16).rotateX(Math.PI / 2).rotateY(t).translate(hx + a * .12, hy + .22 + i * .36, hz + b * .12)); }
  }
}
export function wynnSignals(K, L, terrain) {
  L.pale ||= new THREE.MeshStandardMaterial({ color: 0xc9ccca, roughness: .6, name: 'nocollide' });
  arms(K, L, terrain, ARMS);
  // short posts for those on foot, on both islands
  for (const [[x, z], [a, b]] of [[B(545, 600)[0], [.45, .9]], [B(955, 425)[0], [-.9, .43]]]) { const y = terrain.heightAt(x, z); K.tube(L.mast, x, y - .2, z, .06, .05, 3, 8); K.box(L.black, x + a * .14, y + 2.35, z + b * .14, .4, .42, .2, Math.atan2(a, b)); K.box(L.pale, x + a * .08, y + 1.05, z + b * .08, .12, .2, .06, Math.atan2(a, b)); }
  for (const { sign: [x, z], h: [a, b] } of WYNN_YIELDS) { const y = terrain.heightAt(x, z), t = Math.atan2(-a, -b); K.tube(L.mast, x, y - .2, z, .03, .03, 2.7, 8); const tri = (m, r, o) => { const s = new THREE.Shape([[-.46 * r, .3 * r], [.46 * r, .3 * r], [0, -.5 * r]].map(p => new THREE.Vector2(...p))); K.put(m, new THREE.ShapeGeometry(s).rotateY(t).translate(x - a * o, y + 2.3, z - b * o)); }; L.red ||= new THREE.MeshStandardMaterial({ color: 0xb01c24, roughness: .5, side: THREE.DoubleSide, name: 'nocollide' }); tri(L.red, 1, .05); tri(L.pale, .55, .06); }
}
