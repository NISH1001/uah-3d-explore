// The kitchen on the third floor: the long counter with the coffee machine and the grinder, cabinets up to the ceiling, a snack machine and a refrigerator. The one on the first floor has the same two machines side by side. Modelled by eye; the notes are written anew.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { UP3 } from './floor3.js';
const PI = Math.PI, IMPACT = 'Impact, "Arial Narrow Bold", sans-serif', HAND = '"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive';
export const KITCHEN = { wall: 304.1, mid: 823.85, long: 3.42, vend: [253.5, .95], fridge: [262.7, .76], north: 804.45, first: { vend: [248.9, .95], fridge: [258.1, .76], north: 804, F: 2.47 } };
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const lines = (q, s, x, y, step) => s.split('\n').forEach((l, i, a) => q.fillText(l, x, y + (i - (a.length - 1) / 2) * step));

function etiquette(q, w, h) {
  q.fillStyle = '#fbfbf8'; q.fillRect(0, 0, w, h); q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 5; q.strokeStyle = '#1b1c1e';
  const path = (...p) => { q.beginPath(); p.forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); q.stroke(); }, tip = (x, y, d) => { q.fillStyle = '#1b1c1e'; q.beginPath(); q.moveTo(x, y); q.lineTo(x - d * 18, y - 11); q.lineTo(x - d * 18, y + 11); q.fill(); };
  path([190, 70], [190, 880]); path([190, 268], [890, 268]); path([565, 268], [565, 482], [330, 482]); tip(322, 482, -1); path([850, 268], [850, 482], [560, 482]); path([965, 300], [965, 890], [330, 890]); tip(322, 890, -1); path([890, 268], [965, 300]); path([190, 610], [460, 610]); tip(470, 610, 1);
  const box = (x, y, W, H, s, grey, z = 30) => { q.fillStyle = grey ? '#a9a9a9' : '#2b2b2e'; q.fillRect(x - W / 2, y - H / 2, W, H); q.strokeRect(x - W / 2, y - H / 2, W, H); q.fillStyle = grey ? '#141416' : '#fff'; q.font = `${z}px ${IMPACT}`; lines(q, s, x, y, z * 1.15); };
  const gem = (x, y, yes) => { q.fillStyle = yes ? '#2f9a5c' : '#f0562a'; q.beginPath(); q.moveTo(x, y - 50); q.lineTo(x + 50, y); q.lineTo(x, y + 50); q.lineTo(x - 50, y); q.closePath(); q.fill(); q.stroke(); q.fillStyle = '#16301f'; q.font = `28px ${IMPACT}`; q.fillText(yes ? 'Yes' : 'No', x, y); };
  q.fillStyle = '#151517'; q.font = `94px ${IMPACT}`; q.fillText('Coffee Etiquette', 665, 92, 610);
  box(190, 62, 180, 68, 'Start', 0, 40); box(190, 160, 165, 66, 'Pour Coffee', 1); box(190, 268, 240, 84, 'Is the pot empty?', 0, 32); gem(380, 268); box(565, 268, 220, 104, 'Is there less\nthan 1 cup left?', 0, 32); gem(745, 268); box(890, 268, 180, 70, 'Is it old?', 0, 34); gem(190, 376, 1); gem(565, 388, 1); gem(850, 372, 1); gem(965, 372);
  box(190, 482, 258, 70, 'Make more coffee.', 1, 34); box(190, 610, 190, 120, 'Did you make\nmore coffee?', 0, 34); gem(350, 610); gem(190, 740, 1); box(190, 882, 258, 132, 'Go about your\nbusiness and have\na nice day!', 1, 32);
  // one helps the other to remember
  q.fillStyle = q.strokeStyle = '#1b1c1e'; q.lineCap = 'round'; q.lineJoin = 'round'; const limb = (W, ...p) => { q.lineWidth = W; path(...p); }, head = (x, y) => { q.beginPath(); q.arc(x, y, 30, 0, 7); q.fill(); };
  head(545, 575); limb(8, [505, 560], [515, 528], [545, 512], [585, 508]); limb(46, [562, 640], [585, 700]); limb(24, [550, 632], [510, 640], [520, 684]); limb(28, [590, 710], [640, 678], [690, 692]); limb(28, [585, 716], [600, 775], [568, 845]); limb(5, [500, 862], [675, 862], [675, 890]);
  head(862, 640); limb(44, [822, 694], [788, 742]); limb(24, [812, 684], [768, 628]); limb(24, [828, 696], [915, 680]); limb(28, [782, 750], [738, 728], [705, 758]); limb(28, [790, 756], [762, 800], [758, 862]); q.fillRect(716, 566, 30, 34); limb(5, [748, 572], [758, 582], [748, 594]); limb(9, [712, 552], [724, 540], [716, 526]);
}
function panel(q, w, h) {
  q.fillStyle = '#141619'; q.fillRect(0, 0, w, h); q.strokeStyle = '#33363b'; q.lineWidth = 5; q.strokeRect(6, 6, 116, h - 12); q.strokeRect(134, 6, w - 140, h - 12); q.textAlign = 'center'; q.textBaseline = 'middle';
  q.fillStyle = '#f08a24'; q.fillRect(26, 22, 78, 24); q.fillStyle = '#111'; q.font = '800 16px Arial'; q.fillText('WARNING', 65, 35); q.fillStyle = '#eee'; q.font = '700 15px Arial'; q.fillText('HOT WATER', 65, 62);
  q.fillStyle = '#2432c8'; q.fillRect(262, 36, 210, 66); q.fillStyle = '#a9b8ff'; q.font = '700 23px "Courier New", monospace'; q.fillText('NOW BREWING', 367, 58); q.fillText('3:59', 367, 84);
  for (const [x, y, s, on] of [[310, 200, 'I/O', 1], [425, 200, 'BREW'], [550, 125, 'REAR'], [550, 200, 'FRONT', 1]]) { q.fillStyle = '#20242a'; q.strokeStyle = '#b9bec4'; q.lineWidth = 3; q.beginPath(); q.arc(x, y, 29, 0, 7); q.fill(); q.stroke(); q.fillStyle = '#e8eaec'; q.font = '700 14px Arial'; q.fillText(s, x, y + 1); if (on) { q.fillStyle = '#4b6bff'; q.beginPath(); q.arc(x + 28, y - 28, 8, 0, 7); q.fill(); } }
  q.fillStyle = '#9aa0a6'; q.font = '600 12px Arial'; q.fillText('WARMER', 310, 243); q.fillText('WARMERS', 550, 243);
}
function snacks(q, w, h) {
  let n = 5; const r = () => (n = n * 16807 % 2147483647) / 2147483647, C = ['#d8342b', '#f2b61d', '#2f7fd0', '#3fa14a', '#8d4bb0', '#ef7d22', '#7a1f24', '#b5482f'];
  q.fillStyle = '#bdbcb6'; q.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 2) { q.fillStyle = r() < .5 ? '#ffffff18' : '#00000010'; q.fillRect(x, 0, 1, h); } q.textAlign = 'center'; q.textBaseline = 'middle';
  q.fillStyle = '#17181b'; q.fillRect(10, 24, 378, 826); const G = q.createLinearGradient(0, 40, 0, 840); G.addColorStop(0, '#4a5058'); G.addColorStop(1, '#23262b'); q.fillStyle = G; q.fillRect(24, 40, 350, 796);
  for (let k = 0; k < 6; k++) { const y = 150 + k * 128; for (let i = 0; i < 6; i++) { const x = 28 + i * 58; q.fillStyle = C[Math.floor(r() * 8)]; if (k > 3) { q.fillRect(x + 13, y - 78, 28, 76); q.fillRect(x + 20, y - 92, 14, 16); q.fillStyle = '#ffffffc0'; q.fillRect(x + 13, y - 52, 28, 22); } else { q.fillRect(x + 4, y - 84, 48, 82); q.fillStyle = '#ffffffb0'; q.fillRect(x + 9, y - 62, 38, 15); q.fillStyle = '#00000030'; q.fillRect(x + 4, y - 84, 48, 6); q.strokeStyle = '#15161a'; q.lineWidth = 3; for (const e of [18, 38]) { q.beginPath(); q.arc(x + e, y - 20, 15, 0, 7); q.stroke(); } } }
    q.fillStyle = '#0d0e10'; q.fillRect(24, y, 350, 24); q.fillStyle = '#e8e8e4'; q.font = '700 12px Arial'; for (let i = 0; i < 6; i++) q.fillText(`$1.${i % 2 ? 25 : 50} ${'ABCDEF'[k]}${i + 1}`, 56 + i * 58, y + 13, 52); }
  q.fillStyle = '#1c1e21'; q.fillRect(400, 250, 100, 420); q.fillStyle = '#1a2fae'; q.fillRect(410, 266, 80, 28); q.fillStyle = '#7fd0ff'; q.font = '700 18px "Courier New", monospace'; q.fillText('READY', 450, 281); q.fillStyle = '#e6e6e2'; q.font = '700 12px Arial'; lines(q, 'INSERT\nCOINS OR\nDOLLAR BILLS\n\u25bc\nMAKE YOUR\nSELECTION', 450, 356, 17);
  q.font = '700 15px Arial'; for (let i = 0; i < 21; i++) { const x = 413 + i % 3 * 26, y = 424 + Math.floor(i / 3) * 27; q.fillStyle = '#55595e'; q.fillRect(x, y, 22, 22); q.fillStyle = '#fff'; q.fillText('ABCDEFGHJ123456789*0#'[i], x + 11, y + 12); }
  q.fillStyle = '#0a0b0d'; q.fillRect(415, 636, 70, 8); q.fillRect(420, 720, 60, 44); q.fillStyle = '#08090b'; q.fillRect(30, 880, 330, 96); q.strokeStyle = '#6b727a'; q.lineWidth = 6; q.strokeRect(30, 880, 330, 96); q.fillStyle = '#8b929a'; q.font = '700 24px Arial'; q.fillText('PUSH', 195, 929);
}
function stolen(q, w, h) {
  q.fillStyle = '#ff6b5c'; q.fillRect(0, 0, w, h); q.fillStyle = '#ffffff55'; q.fillRect(0, 60, 34, 150); q.fillStyle = '#2b2430'; q.font = `500 42px ${HAND}`; q.textAlign = 'center'; q.textBaseline = 'middle'; lines(q, 'This\nmachine\nsteals\nmoney!', w / 2 + 8, 98, 44); q.font = `500 24px ${HAND}`; q.fillText('5/3', w / 2, 220);
}

export function kitchen3(I, X, Z) {
  const std = (color, roughness, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more }), glass = std(0xdfe8ea, .05, .1, { transparent: true, opacity: .26, depthWrite: false, side: THREE.DoubleSide });
  const mats = { pink: std(0xd8a689, .55), teal: std(0x1d5a62, .6), cream: std(0xe9e5d8, .4), steel: std(0x8d9091, .32, .5), chrome: std(0x6f777d, .22, .6), black: std(0x15171a, .3), white: std(0xeef0f0, .35), red: std(0xc51a20, .3), coffee: std(0x2a1409, .25), beans: std(0x2f190d, .85), body: std(0x22262c, .45), glass }, bin = {}, group = new THREE.Group(); group.name = 'Kitchens';
  for (const m of Object.values(mats)) if (m !== glass) { m.emissive.copy(m.color); I.glow.push(m); }
  // Each piece stands in a frame of its own: u to the right as you face it, v up from the floor, w out from the wall.
  const frame = (x, y, yaw, floor = UP3) => {
    const F = new THREE.Matrix4().makeRotationY(yaw).setPosition(X(x), floor, Z(y)), add = (m, g, u, v, w, rx = 0, ry = 0, rz = 0) => { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(u, v, w)).applyMatrix4(F); (bin[m] ||= []).push(g); };
    return { F, add, box: (m, u0, u1, v0, v1, w0, w1) => add(m, new THREE.BoxGeometry(u1 - u0, v1 - v0, w1 - w0), (u0 + u1) / 2, (v0 + v1) / 2, (w0 + w1) / 2), tube: (m, r0, r1, h, u, v, w, n = 24) => add(m, new THREE.CylinderGeometry(r1, r0, h, n), u, v + h / 2, w),
      turn: (m, pts, u, v, w) => add(m, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 24), u, v, w),
      show: (t, W, H, u, v, w, lit = 0, tilt = 0, lean = 0) => { const m = std(0xffffff, .6, 0, { map: t, emissive: 0xffffff, emissiveMap: t }); if (lit) m.emissiveIntensity = lit; else I.glow.push(m); const o = new THREE.Mesh(new THREE.PlaneGeometry(W, H), m); o.applyMatrix4(F.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(lean, 0, tilt)).setPosition(u, v, w))); o.receiveShadow = true; group.add(o); } };
  };
  const { wall, mid, long, vend, fridge, north } = KITCHEN, L = long / 2, n = 6, d = long / n;
  { // ---- the counter along the east wall, and the cabinets over it up to the ceiling
    const { F, box, tube, turn, add, show } = frame(wall, mid, -PI / 2), T = .92; I.kitchen = { mats, counter: F, vends: [] };      // the parts that move are in src/coffee.js
    box('teal', -L, L, 0, .88, .02, .54); box('cream', -L, L, .88, T, 0, .62); box('cream', -L, L, T, T + .1, 0, .02); box('teal', -L, L, 1.44, 2.3, 0, .32); box('pink', -L, L, 2.3, 2.745, 0, .345);
    for (let i = 0; i < n; i++) { const a = -L + i * d + .012, b = a + d - .024, h = i % 2 ? a + .05 : b - .05; box('pink', a, b, .1, .85, .54, .56); box('pink', a, b, 1.49, 2.28, .32, .345); for (const [lo, w] of [[1.56, .345], [.64, .56]]) { box('chrome', h - .006, h + .006, lo, lo + .14, w + .024, w + .036); for (const e of [.006, .134]) box('chrome', h - .006, h + .006, lo + e - .006, lo + e + .006, w, w + .03); } }
    // the sink with its tap, and a microwave
    box('steel', -.62, -.02, T, T + .006, .1, .54); box('body', -.57, -.07, T + .006, T + .008, .16, .49); tube('chrome', .014, .012, .26, -.32, T, .09, 12); add('chrome', new THREE.CylinderGeometry(.01, .01, .2, 10), -.32, T + .255, .18, PI / 2); tube('chrome', .01, .01, .03, -.32, T + .225, .275, 10); for (const e of [-.09, .09]) tube('chrome', .016, .012, .05, -.32 + e, T, .09, 10);
    box('black', -1.58, -1.08, T + .01, T + .29, .08, .46); box('body', -1.55, -1.21, T + .04, T + .26, .46, .463); box('chrome', -1.195, -1.185, T + .05, T + .25, .475, .487); tube('white', .036, .042, .22, -.86, T, .2, 18); tube('white', .036, .042, .16, -.76, T, .22, 18);
    // the grinder: a hopper full of beans over a dark front with a switch, and a tray for the filter
    { const a = .64, b = .87, c = (a + b) / 2; box('steel', a, b, T + .02, T + .27, .08, .4); box('black', a + .008, b - .008, T + .1, T + .265, .4, .405); box('body', c + .035, c + .07, T + .14, T + .2, .405, .418); box('beans', a + .008, b - .008, T + .27, T + .37, .1, .38); box('glass', a, b, T + .27, T + .47, .09, .39); box('steel', a - .008, b + .008, T + .47, T + .485, .08, .4); box('steel', a - .015, b + .015, T, T + .022, .08, .55); box('body', a + .02, b - .02, T + .022, T + .024, .41, .53);
      show(paint(512, 256, (q, w, h) => { const G = q.createLinearGradient(0, 0, 0, h); G.addColorStop(0, '#6cc7ea'); G.addColorStop(1, '#1d74b4'); q.fillStyle = G; q.fillRect(0, 0, w, h); q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 12; q.lineJoin = 'round'; q.strokeStyle = '#173a5c'; q.font = `900 72px ${IMPACT}`; [['JAMAICA', '#f6a11d'], ['BLUE', '#ffe14d'], ['MOUNTAIN', '#ffe14d']].forEach(([s, c_], i) => { q.strokeText(s, w / 2, 48 + i * 78, w - 30); q.fillStyle = c_; q.fillText(s, w / 2, 48 + i * 78, w - 30); }); }), .17, .085, c, T + .405, .392);
      show(paint(256, 128, (q, w, h) => { q.fillStyle = '#15171a'; q.fillRect(0, 0, w, h); q.fillStyle = '#dfe2e5'; q.font = '700 24px Arial'; q.fillText('OFF / STOP', 60, 42); q.fillText('START', 60, 96); }), .1, .05, c - .035, T + .17, .4065); }
    // the coffee machine: hot water on the left, the basket under its head, one pot below it and one kept warm beside it
    { const m = 1.17, p = 1.47, w = .36, B = T + .055; box('steel', .99, 1.63, T, B, .06, .53); box('steel', 1.03, 1.31, B, 1.275, .06, .22); box('steel', 1.33, 1.62, B, B + .09, .06, .24); box('steel', 1.0, 1.34, 1.275, 1.43, .06, .49); box('black', 1.0, 1.34, 1.278, 1.422, .49, .5);
      show(paint(640, 272, panel), .336, .142, m, 1.35, .501, .75);
      const pot = (u, full, side) => { tube('black', .083, .083, .012, u, B, w); const v = B + .012; turn('glass', [[.0, .002], [.066, .002], [.082, .02], [.086, .045], [.078, .078], [.056, .108], [.044, .118]], u, v, w); if (full) turn('coffee', [[0, .004], [.064, .004], [.077, .018], [.0, .022]], u, v, w); turn('black', [[.05, .105], [.052, .125], [.036, .132], [.05, .152], [.046, .152], [.03, .13]], u, v, w); const s = Math.sin(side), c = Math.cos(side); add('black', new THREE.BoxGeometry(.024, .014, .05), u + s * .07, v + .118, w + c * .07, 0, side); add('black', new THREE.BoxGeometry(.024, .1, .016), u + s * .098, v + .072, w + c * .098, 0, side); }; pot(m, 0, -.5); pot(p, .3, .9);
      tube('chrome', .013, .009, .05, 1.028, 1.262, .535, 14); add('chrome', new THREE.CylinderGeometry(.009, .009, .05, 10), 1.028, 1.325, .515, PI / 2); add('red', new THREE.BoxGeometry(.044, .07, .012), 1.028, 1.335, .553, -.2);
      show(paint(128, 64, (q, W, H) => { q.fillStyle = '#c51a20'; q.fillRect(0, 0, W, H); q.fillStyle = '#fff'; q.font = '800 38px Arial'; q.textAlign = 'center'; q.fillText('PUSH', W / 2, 46); }), .038, .019, 1.028, 1.347, .558, 0, 0, -.2);
      show(paint(512, 384, (q, W, H) => { q.fillStyle = '#ffc21a'; q.fillRect(0, 0, W, H); q.fillStyle = '#20203a'; q.font = `600 50px ${HAND}`; q.textAlign = 'center'; lines(q, 'Please do not use\nHot Water to fill\nlarge containers.', W / 2, 160, 78); }), .19, .142, 1.12, 1.503, .47, 0, .03, -.06); }
    show(paint(1000, 960, etiquette), .4, .384, .885, 1.93, .347, 0, -.012);
  }
  const front = paint(512, 1000, snacks); for (const at of [{ vend, fridge, north, F: UP3 }, KITCHEN.first]) {
  { const [x, W] = at.vend, { F, box, show } = frame(x, at.north, 0, at.F), h = W / 2; I.kitchen.vends.push(F); box('body', -h, h, .06, 1.83, .03, .8); for (const e of [-1, 1]) box('black', e * h * .82 - .05, e * h * .82 + .05, 0, .06, .1, .75); show(front, W - .04, 1.73, 0, .945, .802, .62); for (const e of [-1, 1]) box('black', e < 0 ? -h : h - .02, e < 0 ? -h + .02 : h, .06, 1.83, .8, .815); box('black', -h, h, 1.81, 1.83, .8, .815); if (at === KITCHEN.first) show(paint(256, 256, stolen), .125, .125, .1, 1.24, .808, 0, -.015); }
  { const [x, W] = at.fridge, { box } = frame(x, at.north, 0, at.F), h = W / 2; box('body', -h + .02, h - .02, 0, .08, .06, .62); box('white', -h, h, .08, 1.75, .03, .64); box('white', -h, h, 1.245, 1.745, .65, .71); box('white', -h, h, .1, 1.23, .65, .71); box('body', -h + .01, h - .01, .1, 1.74, .64, .65); for (const [a, b] of [[1.29, 1.6], [.72, 1.19]]) box('chrome', h - .075, h - .05, a, b, .73, .75), box('chrome', h - .075, h - .05, a, a + .03, .71, .75), box('chrome', h - .075, h - .05, b - .03, b, .71, .75); }
  }
  for (const [k, L_] of Object.entries(bin)) { const o = new THREE.Mesh(mergeGeometries(L_), mats[k]); o.name = `Kitchen ${k}`; o.receiveShadow = true; o.castShadow = k !== 'glass'; if (k === 'glass') o.renderOrder = 2; group.add(o); }
  I.group.add(group);
}
