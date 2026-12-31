import { GUARD } from './guard.js';
import * as THREE from 'three';
import { Shape, Sheet, materials, MATT, PAINT, METAL, DULL, RIB, PRINT, GROUND, GLOW, CLEAR, VEIL } from './hallmesh.js';
import { fetchTail, saturnTail, floorMaps } from './saturntail.js';
import { roof, walls } from './hallroof.js';
import { moonWay } from './hallmoon.js';
import { rocket, cradles } from './hallrocket.js';
import { back, BAYS, NORTH, PASS, PORTAL, FLOOR, LEN } from './davidson.js';
import { lobbyRooms, blaze } from './lobbyrooms.js';
import { windowSide, pillar } from './hallmore.js';
import { backSide } from './hallback.js';
import { capsuleCorner } from './casper.js';
import { westEnd } from './hallwest.js';
import { HallLight } from './halllight.js';

// Everything inside the Davidson Center. This file is fetched when one comes near the hall, and the shapes are made then, a piece per picture, so that nothing stands still.
// What stands where: the museum's plan, visitors' and Commons photographs up to September 2025. Places along the walls are true within some five metres.
const TAU = Math.PI * 2, BLACK = 0x121316, WALL = 0x1b1c1f, W = 0xe9e8e3, SILVER = 0xc9cccd, BLUE = 0x4d9adb, NAVY = 0x1c2a4a, RED = 0xb52a24, GOLD = 0xd9a23a, TN = 2, TS = 29.4;

// The hall and the lobby each have a light of their own. What stands beyond the hall's east wall becomes a second mesh with the lobby's, on the same corners.
const sides = (m, lobby) => {
  const g = m.geometry, P = g.attributes.position, I = g.index.array, L = [[], []], s = i => back(P.getX(i), P.getZ(i))[0]; for (let i = 0; i < I.length; i += 3) L[(s(I[i]) + s(I[i + 1]) + s(I[i + 2])) / 3 > LEN + .2 ? 1 : 0].push(I[i], I[i + 1], I[i + 2]);
  if (!L[1].length) return [m]; if (!L[0].length) { m.material = lobby; return [m]; } const o = m.clone(), h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(new THREE.BufferAttribute(new I.constructor(L[1]), 1)); g.setIndex(new THREE.BufferAttribute(new I.constructor(L[0]), 1));
  for (const q of [g, h]) { q.boundingBox = new THREE.Box3(); const v = new THREE.Vector3(); for (const i of q.index.array) q.boundingBox.expandByPoint(v.fromBufferAttribute(P, i)); q.boundingSphere = q.boundingBox.getBoundingSphere(new THREE.Sphere()); } o.geometry = h; o.material = lobby; return [m, o];
};
export async function build(rest, touch) {
  const model = await fetchTail(touch);
  const S = new Sheet(touch ? 1024 : 2048, touch ? 3 : 2), solid = [], parts = [], fire = S.less(.8, 760, 420, blaze), block = (w, h, d, x, y, z, turn = 0, tread = false) => solid.push({ w, h, d, x, y, z, turn, tread }), add = (name, f, M = new Shape()) => { f(M); parts.push([name, M]); };
  const T = (t, h, c, f, w) => S.text(t, h, c, f, w), put = (M, slot, x, y, z, h, fx, fz, col, k) => M.board(x, y, z, h * slot.ratio, h, fx, fz, slot, col, k);
  // a picture for a panel: a coloured ground, a heading, grey lines for the small print, and a plain drawing
  const poster = (w, h, bg, head, draw, ink = '#f2f0ea') => S.put(w, h, (q, a, b) => { q.fillStyle = bg; q.fillRect(0, 0, a, b); draw?.(q, a, b); q.fillStyle = ink; let s = 34; q.font = `700 ${s}px Arial`; while (q.measureText(head).width > a - 24 && s > 9) q.font = `700 ${--s}px Arial`; q.textBaseline = 'top'; q.fillText(head, 12, 12); q.globalAlpha = .55; for (let i = 0; i < 5; i++) q.fillRect(12, b - 58 + i * 10, (a - 24) * (.9 - (i * 37 % 5) * .09), 3); q.globalAlpha = 1; });
  const moon = (q, a, b, r = .3) => { const g = q.createRadialGradient(a * .56, b * .5, 2, a * .6, b * .55, a * r); g.addColorStop(0, '#dcd9d0'); g.addColorStop(1, '#6d6b66'); q.fillStyle = g; q.beginPath(); q.arc(a * .6, b * .55, a * r, 0, TAU); q.fill(); q.fillStyle = 'rgba(80,78,74,.5)'; for (const [x, y, k] of [[.5, .5, .07], [.66, .6, .05], [.6, .42, .04], [.72, .48, .03], [.55, .66, .05]]) { q.beginPath(); q.arc(a * x, b * y, a * k, 0, TAU); q.fill(); } }, tall = (q, a, b) => { q.fillStyle = 'rgba(255,255,255,.75)'; for (const [x, h, w] of [[.2, .3, .03], [.36, .4, .04], [.52, .5, .05], [.72, .62, .08]]) { q.fillRect(a * x, b * (.82 - h), a * w, b * h); q.beginPath(); q.moveTo(a * x, b * (.82 - h)); q.lineTo(a * (x + w / 2), b * (.76 - h)); q.lineTo(a * (x + w), b * (.82 - h)); q.fill(); } };

  // ---- the shell
  let thin;
  add('floor', M => M.quad([.2, 0, TN], [LEN, 0, TN], [LEN, 0, TS], [.2, 0, TS], 0x808080, GROUND));
  add('shell', M => {
    const hole = (L, s0, s1, y1, f) => { const X = [...new Set([s0, s1, ...L.flatMap(c => [c[0], c[1]])])].sort((a, b) => a - b), Y = [...new Set([0, y1, ...L.flatMap(c => [c[2], c[3]])])].sort((a, b) => a - b); for (let i = 1; i < X.length; i++) for (let j = 1; j < Y.length; j++) { const s = (X[i] + X[i - 1]) / 2, y = (Y[j] + Y[j - 1]) / 2; if (!L.some(c => s > c[0] && s < c[1] && y > c[2] && y < c[3])) f(X[i - 1], X[i], Y[j - 1], Y[j]); } }, g0 = 2.9, g1 = 15.1, n0 = NORTH.s - NORTH.w / 2, n1 = NORTH.s + NORTH.w / 2;
    hole([...BAYS.map(([a, b]) => [a, b, g0, g1]), [n0, n1, 0, NORTH.h]], .2, LEN, 19.6, (a, b, y0, y1) => M.quad([b, y1, TN], [a, y1, TN], [a, y0, TN], [b, y0, TN], 0x3b3e43, RIB(150), [1 - b / LEN, 0, 1 - a / LEN, 1])); for (const [a, b] of BAYS) for (const s of [a, b]) M.box(.5, 16, .5, s, 0, TN + .1, 0x2a2c30);
    // the westernmost window: below it a dark ribbed wall, before it black curtains in folds, some of them thin enough to let half the light through
    { const [a] = BAYS[0], z = TN + .3, folds = (x0, x1, m, col, k) => { const n = Math.round((x1 - x0) * 3.4), G = [15.6, 3].map(y => Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y, z + (i & 1 ? .13 : 0)])); m.sheet(G, col, k); }; M.quad([33, 3.1, z], [a - .3, 3.1, z], [a - .3, 0, z], [33, 0, z], 0x23262e, RIB(24)); M.box(33.3 - a, .1, .34, (a + 32.7) / 2, 3.08, z - .12, 0x1a1c21, PAINT); for (const [x0, x1] of [[a - .3, 14.6], [21, 22.2], [31.6, 34]]) folds(x0, x1, M, 0x1d1f23, MATT); thin = p => { folds(14.6, 21, p, 0x111318, [8, 255, 0, 1]); folds(22.2, 26, p, 0x111318, [8, 255, 0, 1]); }; }
    walls(M, LEN, TN, TS);
    const o = [[PORTAL.t - PORTAL.w / 2, PORTAL.t + PORTAL.w / 2, 0, PORTAL.h], [7.3, 25.1, 0, 15.1], [PASS.t - PASS.w / 2, PASS.t + PASS.w / 2, 0, PASS.h]]; hole(o, TN, TS, 19.6, (a, b, y0, y1) => M.quad([LEN - .15, y1, b], [LEN - .15, y1, a], [LEN - .15, y0, a], [LEN - .15, y0, b], WALL, MATT));
  }); await rest(); add('roof', M => roof(M, LEN, TN, TS, touch)); await rest();
  for (const f of [rocket, cradles]) { add('rocket', M => f === rocket ? rocket(M, S, model) : cradles(M, solid, model)); await rest(); }

  // ---- things used often
  // nobody gets over a rail: what stops one stands higher than the rail that is seen, and `ends` leads it on, unseen, to the wall or the exhibit
  const stop = L => { for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]]; block(Math.hypot(b[0] - a[0], b[1] - a[1]), GUARD, .08, (a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0])); } };
  const rail = (M, L, h = 1, ends = []) => { stop(L); for (const e of ends) stop(e); for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6)); for (const y of [h, h * .55]) M.tube([a[0], y, a[1]], [b[0], y, b[1]], .025, SILVER, METAL, 6); for (let k = 0; k <= n; k++) { const f = k / n; M.tube([a[0] + (b[0] - a[0]) * f, 0, a[1] + (b[1] - a[1]) * f], [a[0] + (b[0] - a[0]) * f, h, a[1] + (b[1] - a[1]) * f], .025, SILVER, METAL, 6); } } };
  const label = (M, x, z, fx, fz, slot) => { const l = Math.hypot(fx, fz), a = fx / l, b = fz / l; M.tube([x, 0, z], [x, .85, z], .035, 0x3a3d41, PAINT, 8); const p = (u, v, y) => [x + b * u + a * v, y, z - a * u + b * v]; M.quad(p(-.42, -.22, 1.14), p(.42, -.22, 1.14), p(.42, .22, .82), p(-.42, .22, .82), 0x20242b, PRINT, slot); block(.84, 1.15, .4, x, 0, z, Math.atan2(a, b)); };
  const slab = (M, w, h, d, x, y, z, col, k, turn) => { M.box(w, h, d, x, y, z, col, k, turn); block(w, h, d, x, y, z, turn); };
  const note = poster(256, 150, '#1f3d63', 'Rocket Center'), panes = new Shape(), corner = new Shape(); thin(panes); capsuleCorner(corner, { S, solid, block, panes, T, put, touch }); await rest();      // early: its pictures are large, and the sheet fills up

  // ---- along the windows
  add('north', M => {
    // V-2, upright beside the tail
    // as it stands there: above the middle it is black towards the hall and the wall, with white strips between; below it is white. How its foot is painted, behind the signs, is not known
    { const x = 142.7, z = 6.1, W = 0xa9aeb1, Q = f => Math.abs(f % .5 - .25) < .16 ? BLACK : W; M.move(x, .35, z, 0, () => { M.lathe([[0, .5], [.9, .62, BLACK], [3.6, .83, W], [7.25, .83, W], [7.26, .83, Q], [8.6, .79, Q], [9.8, .7, Q], [11, .54, Q], [12.2, .34, Q], [13.2, .16, Q], [14, .01, Q]], { seg: 48, k: PAINT, smooth: true }); for (let i = 0; i < 4; i++) M.move(0, 0, 0, i * Math.PI / 2 + .785, () => { for (const o of [.05, -.05]) M.quad([.6, 4, o], [1.45, 1.5, o], [1.78, .1, o], [.5, .1, o], i > 1 ? BLACK : W, PAINT); }); }); M.lathe([[0, 1.7], [.35, 1.6, 0x33363a], [.36, .001, 0x33363a]], { seg: 32, k: PAINT, x, z }); solid.push({ r: 1.5, h: 5, x, z }); }
    // everything else along the windows: src/rocket-center/hallmore.js
    windowSide(M, { S, solid, block, slab, rail, label, panes, poster, tall, moon, T, put, touch });
    // from the red bridge to the west: src/rocket-center/hallwest.js
    westEnd(M, { S, solid, block, label, panes, poster, tall, T, put, touch });
  }); await rest();

  // ---- along the dark wall
  let moon_; add('south', M => {
    // the blue front of the theatre with its yellow-green slots
    { const c = BLUE, P = [[144.6, 28], [138.4, 26.6], [127, 25.4], [114, 25.4], [112.6, 29.3]], H = [8.6, 10.6, 12.2, 11, 9]; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [p, q] = P[i]; M.quad([a, H[i - 1], b], [p, H[i], q], [p, 0, q], [a, 0, b], c, MATT); const l = Math.hypot(p - a, q - b); block(l, 9, .3, (a + p) / 2, 0, (b + q) / 2 + .12, -Math.atan2(q - b, p - a)); } for (const [x, y, w, h] of [[136, 6.4, 3.4, .8], [131, 4.4, 4, .8], [124, 7.2, 4.4, .8], [118.6, 5, 3.6, .8]]) { const z = 25.4 + Math.max(0, x - 127) * .105 - .07; M.box(w, h, .1, x, y, z, 0xb9c45e, MATT, .1 * (x > 127 ? -1 : 0)); M.box(w, .1, .5, x, y + h, z - .2, 0x1a5fa6, MATT); } for (const x of [123, 119]) { M.box(2.2, 2.5, .1, x, 0, 25.32, 0x3a3d42, METAL); M.box(.04, 2.5, .13, x, 0, 25.3, BLACK); } put(M, T('Theater', 70, '#f4f2ea'), 121, 2.95, 25.3, .85, 0, -1, c); slab(M, 5.4, 1.05, .9, 133, 0, 23.8, 0x2c2f34, PAINT); M.box(5.6, .06, 1.05, 133, 1.05, 23.8, 0xc9c6bd, PAINT); }
    // the play corner about Mars
    { const p = S.less(.75, 700, 260, (q, a, b) => { const g = q.createLinearGradient(0, 0, 0, b); g.addColorStop(0, '#2a1838'); g.addColorStop(.55, '#a5512c'); g.addColorStop(1, '#7c3017'); q.fillStyle = g; q.fillRect(0, 0, a, b); q.fillStyle = '#8f3d1d'; q.beginPath(); q.moveTo(0, 190); for (let i = 0; i <= 14; i++) q.lineTo(i * 50, 165 + (i * 47 % 40)); q.lineTo(a, b); q.lineTo(0, b); q.fill(); q.fillStyle = '#f6efe0'; q.font = '700 74px Arial'; q.textAlign = 'center'; q.fillText('KidSpace', a / 2, 92); }); slab(M, 11, 3.8, .3, 104.4, 0, 28.8, 0x2a1838, PAINT); M.board(104.4, .2, 28.62, 10.6, 3.5, 0, -1, p); for (const [x, c] of [[100.4, 0xc4642e], [104.4, 0x3a7f8c], [108.4, 0xc99b36]]) { M.lathe([[0, 1.1], [.5, 1.1, c], [.5, .001, c]], { seg: 24, k: PAINT, x, z: 26.6 }); solid.push({ r: 1.1, h: .5, x, z: 26.6 }); } M.lathe([[.5, .7], [1.4, .6, W], [2.1, .001, W]], { seg: 20, k: PAINT, x: 104.4, z: 26.6 }); rail(M, [[98.8, 24.4], [102.8, 24.4]], .8); rail(M, [[106, 24.4], [110, 24.4]], .8); }
    // the lander, the car, the trailer, Skylab and the board of the voyage: src/rocket-center/hallmoon.js
    moon_ = moonWay(M, S, { solid, block, stop, T, panes, touch });
    backSide(M, { S, solid, block, slab, rail, label, panes, poster, tall, moon, T, put, touch, pillar_: pillar });
  }); await rest(); for (const f of moon_) { f(); await rest(); }

  // ---- the floor picture under the tip of the rocket (two public pictures of 2025): the Moon, on the rocket's axis, round it the words of the first step. Nothing stands on it
  add('moon', M => {
    const t = 'THAT’S ONE SMALL STEP FOR A MAN   ONE GIANT LEAP FOR MANKIND   ', p = S.put(560, 560, (q, a) => { let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, m = a / 2, R = a / 2, disc = (x, y, g, c) => { const e = q.createRadialGradient(x, y, 0, x, y, g); c.forEach((v, i) => e.addColorStop(i / (c.length - 1), v)); q.fillStyle = e; q.beginPath(); q.arc(x, y, g, 0, TAU); q.fill(); };
      q.fillStyle = '#241c18'; q.beginPath(); q.arc(m, m, R, 0, TAU); q.fill(); q.save(); q.beginPath(); q.arc(m, m, R * .775, 0, TAU); q.clip(); q.fillStyle = '#a39789'; q.fillRect(0, 0, a, a); for (const [x, y, g] of [[-.3, -.32, .3], [.06, -.36, .2], [.26, -.2, .2], [.36, .0, .16], [.52, -.24, .1], [-.46, .0, .3], [-.16, .26, .2], [-.4, .28, .13], [.2, .1, .13], [-.05, -.08, .14]]) for (let i = 0; i < 5; i++) disc(m + (x + (r() - .5) * .16) * R, m + (y + (r() - .5) * .16) * R, g * R * (.6 + r() * .5), ['rgba(66,56,50,.42)', 'rgba(66,56,50,.34)', 'rgba(66,56,50,0)']);
      for (let i = 0; i < 420; i++) { const w = r() * TAU, d = Math.sqrt(r()) * .77 * R, g = 1 + r() ** 5 * 13, x = m + Math.cos(w) * d, y = m + Math.sin(w) * d; disc(x, y, g, ['rgba(74,64,56,.55)', 'rgba(110,100,90,.3)', 'rgba(222,212,196,.5)', 'rgba(222,212,196,0)']); } for (const [x, y] of [[-.06, .56], [-.3, -.02], [-.52, -.16]]) { disc(m + x * R, m + y * R, 34, ['rgba(236,226,208,.75)', 'rgba(236,226,208,.2)', 'rgba(236,226,208,0)']); for (let i = 0; i < 16; i++) { const w = r() * TAU, l = (.1 + r() * .3) * R; q.strokeStyle = 'rgba(232,222,204,.16)'; q.lineWidth = 1 + r() * 2.5; q.beginPath(); q.moveTo(m + x * R, m + y * R); q.lineTo(m + x * R + Math.cos(w) * l, m + y * R + Math.sin(w) * l); q.stroke(); } }
      disc(m, m, R * .775, ['rgba(40,28,20,0)', 'rgba(40,28,20,0)', 'rgba(40,28,20,.5)']); q.restore(); q.strokeStyle = '#a87f4e'; q.lineWidth = 3; for (const g of [.775, .985]) { q.beginPath(); q.arc(m, m, R * g, 0, TAU); q.stroke(); }
      q.fillStyle = '#c09a66'; q.font = '700 41px Georgia, serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; const L = [...t].map(c => q.measureText(c).width + 2), all = L.reduce((u, v) => u + v, 0), at = L.map((w, i) => L.slice(0, i).reduce((u, v) => u + v, 0) + w / 2), mid = at[t.indexOf('GIANT') + 2]; [...t].forEach((c, i) => { q.save(); q.translate(m, m); q.rotate((at[i] - mid) / all * TAU - Math.PI / 4); q.fillText(c, 0, -R * .88); q.restore(); }); });
    const x = 24.3, z = 15.7, g = 3, n = touch ? 32 : 64, y = .015, b = M.n, dot = (u, v) => M.dot(x + u * g, y, z + v * g, 0, 1, 0, 0xffffff, [3, 190, 0, 0], p[0] + (p[2] - p[0]) * (u + 1) / 2, p[1] + (p[3] - p[1]) * (v + 1) / 2); dot(0, 0); for (let i = 0; i <= n; i++) dot(Math.cos(i / n * TAU), Math.sin(i / n * TAU)); for (let i = 1; i <= n; i++) M.I.push(b, b + i + 1, b + i);
  }); await rest();

  // ---- Apollo 16 at the west end: the capsule in its eight-sided case and all that stands round it (casper.js)
  add('west', M => {
    for (const [a, b, c, d] of [[.8, 16.2, .8, 26], [.8, 28.8, 12.6, 28.8]]) { const l = Math.hypot(c - a, d - b); M.move((a + c) / 2, 0, (b + d) / 2, -Math.atan2(d - b, c - a), () => { M.box(l, 5, .4, 0, 0, 0, a === c ? 0x15161a : NAVY, PAINT); M.box(l + .1, 1.1, .7, 0, 3.4, 0, a === c ? 0x1b1c21 : 0x1f2a3d, PAINT); }); block(l, 5, .7, (a + c) / 2, 0, (b + d) / 2, -Math.atan2(d - b, c - a)); }
    for (const [x, z, a, b, n] of [[142.6, 19.6, -1, 0, 'F-1 engines'], [116.4, 12.6, 0, 1, 'First stage'], [82.6, 12, 0, 1, 'Second stage'], [60.6, 21.4, 0, -1, 'Third stage'], [74.6, 11.6, 0, 1, 'Instrument unit'], [21.6, 9.4, 0, 1, 'Spacecraft']]) label(M, x, z, -a, -b, poster(256, 150, '#1c2f55', n, tall));
  }, corner); await rest();

  // ---- the lobby in front, on two floors: src/rocket-center/lobbyrooms.js
  lobbyRooms({ add, T, put, S, solid, block, touch, fire }); await rest();
  // the glare of the day in the windows, seen from inside
  const veil = new Shape(), v = (a, b, c, d) => veil.quad(a, b, c, d, 0xffffff, VEIL), z = TN - .2; for (const [i, [a, b]] of BAYS.entries()) { const e = i ? b : 33; v([e, 15.1, z], [a, 15.1, z], [a, i ? 2.9 : 3.1, z], [e, i ? 2.9 : 3.1, z]); } { const x = LEN - .1, p = PORTAL, a = p.t - p.w / 2, b = p.t + p.w / 2; v([x, 15.1, 7.3], [x, 15.1, a], [x, 0, a], [x, 0, 7.3]); v([x, 15.1, a], [x, 15.1, b], [x, p.h, b], [x, p.h, a]); v([x, 15.1, b], [x, 15.1, 23.4], [x, 0, 23.4], [x, 0, b]); v([x, 15.1, 23.4], [x, 15.1, 25.1], [x, PASS.h, 25.1], [x, PASS.h, 23.4]); }
  const M = materials(S.texture(), undefined, 0, touch), all = new THREE.Group(); let dots = 0; for (const [name, s] of parts) { dots += s.n; for (const m of name === 'floor' ? [s.mesh(M.of('floor'))] : sides(s.mesh(M.of('hall')), M.of('lobby'))) { m.name = 'hall ' + name; all.add(m); } s.P = s.N = s.C = s.K = s.U = s.I = null; await rest(); } floorMaps(M.uniforms, touch); const glass = panes.mesh(M.of('glass')), glare = veil.mesh(M.of('glass')); if (model) { M.uniforms.uNear.value = model[1]; M.uniforms.uTail.value = 1; all.add(await saturnTail(model, M.of('rocket'), touch, rest)); } glass.renderOrder = 4; glare.renderOrder = 3; all.add(glass, glare);
  const lit = new HallLight(M.uniforms, touch); return { all, glare, solid, eye: M.eye, sun: M.sun, sunC: M.sunC, dots, step: r => lit.step(r), baked: () => lit.on };
}
