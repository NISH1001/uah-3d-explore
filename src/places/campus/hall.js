// The long hallway that leads to the Cave, after a photo taken there: warm beige walls with a tan foot, a pale speckled floor that shines, brown double doors with tall strips of glass and black kick plates,
// square lights in a grid ceiling, grey panels on one wall, black bins. Plan units as in inside.js.
import * as THREE from 'three';
const RECTS = [[498.5, 124, 522, 429], [282, 100.5, 522, 124]], W = 498.5, E = 522;
export const inHall = (x, y) => RECTS.some(r => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]);
const OWN = { wall: 'wall2', base: 'base2', tile: 'tile2', ceiling: 'ceiling2' };
// Which material a wall, floor or ceiling gets that is looked at from plan point (x, y).
export const look = (m, x, y) => OWN[m] && inHall(x, y) ? OWN[m] : m;

export function hallMats(tex, speck, plain, map) {
  const c = map(tex(256, 256, (q, w, h) => { q.fillStyle = '#d2c9b6'; q.fillRect(0, 0, w, h); speck(q, w, h, 3600, .2); q.strokeStyle = '#e2dccd'; q.lineWidth = 9; q.strokeRect(0, 0, w, h); q.strokeStyle = '#a9a598'; q.lineWidth = 2; q.strokeRect(0, 0, w, h); }), .95); c.map.wrapS = c.map.wrapT = THREE.RepeatWrapping; c.map.repeat.set(1 / .61, 1 / .61);
  const f = map(tex(512, 512, (q, w, h) => { const n = 4, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const l = 184 + (i * 7 + j * 5) % 4 * 2; q.fillStyle = `rgb(${l},${l - 10},${l - 38})`; q.fillRect(i * s, j * s, s, s); } for (let i = 0; i < 5200; i++) { const a = Math.random() * 3.14, l = 2 + Math.random() * 5, x = Math.random() * w, y = Math.random() * h; q.strokeStyle = ['#a99d8455', '#ffffff66', '#c3b69a66', '#8f866f44'][i % 4]; q.lineWidth = 1 + Math.random() * 1.6; q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); q.stroke(); } q.strokeStyle = '#b5ab9466'; q.lineWidth = 1.2; for (let i = 0; i <= n; i++) { q.strokeRect(i * s, -5, 0, 600); q.strokeRect(-5, i * s, 600, 0); } }, 1.22), .3); f.envMapIntensity = .35;
  const wood = map(tex(128, 512, (q, w, h) => { q.fillStyle = '#6b4526'; q.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { q.fillStyle = `rgba(${i % 2 ? '38,20,8' : '158,108,62'},.13)`; q.fillRect(Math.random() * w, 0, 1 + Math.random() * 2.5, h); } }, 1), .5);
  const cloth = map(tex(128, 128, (q, w, h) => { q.fillStyle = '#8d9296'; q.fillRect(0, 0, w, h); speck(q, w, h, 5000, .12); }, .4), 1);
  const glow = tex(128, 128, (q, w, h) => { const G = q.createRadialGradient(64, 64, 2, 64, 64, 62); G.addColorStop(0, '#fffdf4b0'); G.addColorStop(.35, '#fffdf43c'); G.addColorStop(1, '#fffdf400'); q.fillStyle = G; q.fillRect(0, 0, w, h); });
  return { wall2: map(tex(256, 256, (q, w, h) => { q.fillStyle = '#b6a78c'; q.fillRect(0, 0, w, h); speck(q, w, h, 5000, .02); }, 2), .8), base2: plain(0x6b563a, .6), ceiling2: c, tile2: f, wood2: wood, jamb: plain(0x94836a, .5), kick: plain(0x17181a, .45), strip: plain(0xc9d0cf, .12, { metalness: .2 }), cloth, liner: plain(0xdadcd8, .5), brass: plain(0x8a7431, .5, { metalness: .4 }), gleam: new THREE.MeshBasicMaterial({ map: glow, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) };
}

// A closed door in this hallway. B(material, along, y, out, width, height, depth) as in inside.js.
export function hallDoor(B, W, f) {
  const two = W > 1.4, n = two ? 2 : 1; B('jamb', 0, f, .025, W + .14, 2.24, .06);
  for (let i = 0; i < n; i++) { const lw = W / n - .02, o = two ? (i - .5) * W / 2 : 0, e = two ? (i ? -1 : 1) : 1; B('wood2', o, f + .01, .055, lw, 2.13, .03); B('kick', o, f + .02, .073, lw - .02, .3, .008); B('kick', o + e * (lw / 2 - .17), f + .82, .073, .13, 1.08, .008); B('strip', o + e * (lw / 2 - .17), f + .85, .079, .085, 1.02, .006); B('kick', o + e * (lw / 2 - .065), f + .93, .08, .045, .2, .02); B('kick', o + e * (lw / 2 - .1), f + 1.02, .11, .13, .025, .025); }
}

// Lights, panels, bins and the small things. X, Z turn plan units into metres; F is the floor, H the ceiling.
export function dressHall(M, X, Z, F, H, K) {
  const mid = (W + E) / 2, flat = (m, x, z, y, w, d, up) => M.quad(m, [[x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2]], [0, up, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], false), lamp = (x, y) => { const a = (Math.floor(X(x) / .61) + .5) * .61, b = (Math.floor(Z(y) / .61) + .5) * .61; flat('lamp', a, b, H - .012, .56, .56, -1); flat('gleam', a, b, F + .004, 1.5, 2.6, 1); return [a, b]; };
  for (let y = 140; y < 425; y += 31) { const [a, b] = lamp(mid, y); if ((y - 140) % 62 === 0) { M.box('white', a, H - .025, b + .61, .52, .025, .3); for (let k = -2; k <= 2; k++) M.box('kick', a, H - .028, b + .61 + k * .055, .46, .004, .018); } M.box('metal', a, H - .06, b + 1.5, .03, .06, .03); M.box('metal', a, H - .066, b + 1.5, .09, .008, .09); }
  for (let x = 300; x < 500; x += 31) { const [a, b] = lamp(x, 112); M.box('metal', a + 1.5, H - .06, b, .03, .06, .03); }
  // grey cloth panels on the east wall
  for (const y of [198, 252, 297]) M.box('cloth', X(E) - .03, F + 1.0, Z(y), .06, 1.25, .95);
  // a boxed-in pipe that stands out from the west wall
  for (const y of [205, 285]) { M.box('wall2', X(W) + .17, F, Z(y), .34, H - F, .5, true); M.box('base2', X(W) + .175, F, Z(y), .36, .1, .52); }
  const bin = (x, y, r, h, square) => { const a = X(x), b = Z(y); M.box('kick', a, F, b, r * 2, h, square ? r * 1.6 : r * 2, true); M.box('liner', a, F + h - .05, b, r * 2 + .025, .055, (square ? r * 1.6 : r * 2) + .025); M.box('kick', a, F + h - .02, b, r * 2 - .05, .03, (square ? r * 1.6 : r * 2) - .05); };
  bin(W + 3.2, 212, .17, .42); bin(E - 2.4, 160, .2, .78, true); bin(E - 2.2, 165.5, .16, .42); bin(E - 2.4, 129, .2, .78, true);
  // outlets, card readers, a small round light and the alarm
  for (const y of [264, 205 + 9, 345]) M.box('strip', X(W) + .006, F + .4, Z(y), .012, .115, .07); for (const y of [180.5, 233]) { M.box('kick', X(W) + .015, F + 1.13, Z(y - 15), .03, .13, .075); M.box('kick', X(W) + .012, F + 1.45, Z(y + 15.5), .024, .2, .15); }
  M.box('white', X(508), H - .42, Z(100.5) + .03, .17, .17, .06); M.box('kick', X(508), F + 1.7, Z(100.5) + .02, .1, .14, .04);
}
