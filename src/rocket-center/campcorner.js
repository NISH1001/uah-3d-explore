import { MATT, PAINT, METAL, GLOW } from './hallmesh.js';
import { INK } from './litroom.js';
import { side, floor, frame } from './roomparts.js';
import { CORNER_GLASS } from './museumrooms.js';

// Where the ramp out of the training hall ends and the corridor with the flags begins, after a walk filmed in April 2026: a bright corner, open to the dining hall of the camp. That hall lies a little higher behind a low black wall with boards on it; beside the wall dark steps lead up, closed to visitors by a rail.
// Certain are order and sides, the black wall, the boards, the steps, the yellow pipes and the windows to the east; sizes and what lies farther back are estimated, the words are our own.
// Measure as in flagroom.js: x along the training hall, z across it, y from the corridor's floor.
export const END = 66.9, OPEN = 56.4, NEAR = 27.62, GLASS = [37, 57.4], SILL = .75, TOP = 4.95, EAST = 3.9;
const STEPS = [62.95, 65.35, 5, .3], WALL = 1.15, BACK = [38.9, 44.9], WEST = [36.4, 49.6];
const POLISHED = [25, 205, 0, 0], DECK = [26, 60, 0, 0], SKY = [6, 0, 54, 18], ALU = 0xd2d5d6, DARK = 0x15161a, BLACK = 0x1b1c1f, TAN = 0xa89878, BLUE = 0x1f4fae, RED = 0xc32a2f, YELLOW = 0xd9a81e, PALE = 0xe4e1d6;
// a rail of blue tube through some points, with posts at each of them
const rail = (M, l, h = 1, bars = [.5, 1]) => { for (const [x, y, z] of l) M.tube([x, y, z], [x, y + h, z], .024, BLUE, PAINT, 8); for (let i = 1; i < l.length; i++) for (const b of bars) M.tube([l[i - 1][0], l[i - 1][1] + b * h, l[i - 1][2]], [l[i][0], l[i][1] + b * h, l[i][2]], .024, BLUE, PAINT, 8); };
export function campCorner(M, { S, T }, H, Q1) {
  // the windows to the east, in the corner and beside the steps; the glass is that of the building's front
  const holes = CORNER_GLASS.map(([p, q, y0, y1]) => [p[1] - NEAR, q[1] - NEAR, y0, y1]); side(M, [END, NEAR], [END, BACK[1]], H, PALE, MATT, holes);
  frame(M, [END - .04, 28.2], [END - .04, 32.7], [0, 1.1, 1.65, 2.25, 2.85, 3.4, 4.5], [.1, 2.35, EAST]); frame(M, [END - .04, 33.45], [END - .04, 35.6], [0, 1.08, 2.15], [1.05, 2.35, EAST]);
  for (const [a, b, y0] of [[28.2, 32.7, .1], [33.45, 35.6, 1.05]]) { for (const y of [y0 - .04, EAST]) M.box(.5, .04, b - a, END + .25, y, (a + b) / 2, PALE, PAINT); for (const z of [a - .02, b + .02]) M.box(.5, EAST - y0, .04, END + .25, y0, z, PALE, PAINT); }
  // the dining hall: floor, black ceiling, walls, bright windows far back
  const [w0, w1] = WEST, [z1, z2] = BACK, foot = Q1 + .1, head = foot + STEPS[2] * STEPS[3]; for (const [a, b, c, d] of [[w0, STEPS[0], Q1 + .25, z1], [STEPS[0], END, head, z1], [w1, END, z1, z2]]) floor(M, a, b, c, d, SILL, 0x8b7d63, POLISHED); floor(M, w0, END, Q1, z1, H, BLACK, DECK, -1); floor(M, w1, END, z1, z2, H, BLACK, DECK, -1);
  side(M, [END, z2], [w1, z2], H, TAN, MATT); side(M, [w1, z2], [w1, z1], H, 0x6f7478, MATT); side(M, [w1, z1], [w0, z1], H, TAN, MATT); side(M, [w0, z1], [w0, Q1], H, 0x6f7478, MATT);
  for (let p = w1 + 1.2; p < END - 2; p += 3.3) { M.box(2.7, 2.1, .05, p + 1.35, SILL + .9, z2 - .05, 0xcfe9e2, SKY); for (const u of [0, .9, 1.8, 2.7]) M.box(.06, 2.1, .06, p + u, SILL + .9, z2 - .09, ALU, PAINT); } for (let p = w0 + 1.6; p < w1 - 3; p += 4.2) M.box(3, 1.9, .05, p + 1.5, SILL + .9, z1 - .05, 0xcfe9fd, SKY); for (let z = 37; z < z2 - 2; z += 2.6) M.box(.05, 2.1, 2.1, END - .05, SILL + .9, z + 1, 0xcfe9e2, SKY);
  // the low black wall, on it a blue rail with four boards, one red with words
  const a = GLASS[1], b = STEPS[0]; M.box(b - a, WALL, .25, (a + b) / 2, 0, Q1 + .125, BLACK, PAINT); M.box(b - a + .04, .05, .33, (a + b) / 2, WALL, Q1 + .125, DARK, PAINT); M.box(.15, WALL, head - Q1 - .25, b - .075, 0, (Q1 + .25 + head) / 2, BLACK, PAINT);
  { const mark = f => S.put(180, 180, (q, w, h) => { q.fillStyle = '#1f4fae'; q.fillRect(0, 0, w, h); q.strokeStyle = q.fillStyle = '#f4f6f8'; q.lineWidth = 5; q.translate(w / 2, h / 2); f(q); }), cards = [
      [1.15, mark(q => { q.beginPath(); q.moveTo(-46, -54); q.lineTo(46, -54); q.lineTo(46, 8); q.quadraticCurveTo(40, 46, 0, 62); q.quadraticCurveTo(-40, 46, -46, 8); q.closePath(); q.stroke(); for (const r of [12, 26]) { q.beginPath(); q.arc(0, 0, r, 0, 7); q.stroke(); } })],
      [1.05, mark(q => { q.beginPath(); q.arc(0, 0, 56, 0, 7); q.stroke(); q.beginPath(); q.arc(0, -14, 16, 0, 7); q.fill(); q.fillRect(-22, 6, 44, 34); })],
      [1.9, S.put(400, 200, (q, w, h) => { q.fillStyle = '#c32a2f'; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = '700 38px Arial'; q.fillText('Crew Galley', w / 2, 56); q.font = '400 18px Arial'; ['The young crews of the camp eat here,', 'and their meals come from many countries.', 'Guests of the museum are welcome', 'in the dining room farther on.'].forEach((t, i) => q.fillText(t, w / 2, 94 + i * 25)); })],
      [1.05, mark(q => { q.beginPath(); q.moveTo(0, -58); q.lineTo(60, 44); q.lineTo(-60, 44); q.closePath(); q.stroke(); q.beginPath(); q.moveTo(0, -30); q.lineTo(9, 4); q.lineTo(32, 24); q.lineTo(-32, 24); q.lineTo(-9, 4); q.closePath(); q.fill(); })]];
    // the first stands beside the steps
    const z = Q1 + .1, y0 = 1.33, y1 = 2.22; let x = b - .12; const post = u => M.tube([u, WALL + .04, z], [u, y1 + .03, z], .024, BLUE, PAINT, 8); post(x); for (const [w, s] of cards) { M.box(w - .06, y1 - y0, .03, x - w / 2, y0, z, s === cards[2][1] ? RED : BLUE, PAINT); const v = s === cards[2][1] ? w - .06 : y1 - y0; M.board(x - w / 2, y0, z - .02, v, y1 - y0, 0, -1, s, BLUE); x -= w; post(x); } for (const y of [y0 - .03, y1 + .03]) M.tube([b - .12, y, z], [x, y, z], .024, BLUE, PAINT, 8); }
  // the steps, their rails, and one across their foot; beside them a dark ledge under the window
  for (let i = 0; i < STEPS[2]; i++) { const h = SILL * (i + 1) / STEPS[2]; M.box(STEPS[1] - STEPS[0], h, STEPS[3], (STEPS[0] + STEPS[1]) / 2, 0, foot + (i + .5) * STEPS[3], 0x26272b, PAINT); } M.box(END - STEPS[1], SILL, head - Q1, (END + STEPS[1]) / 2, 0, (Q1 + head) / 2, BLACK, PAINT);
  for (const x of [STEPS[0] + .06, STEPS[1] - .06]) rail(M, [[x, 0, foot - .02], [x, SILL, head], [x, SILL, head + 1]]); rail(M, [[STEPS[0] + .06, 0, foot - .04], [STEPS[1] - .06, 0, foot - .04]]); rail(M, [[STEPS[1] + .1, SILL, Q1 + .06], [END - .1, SILL, Q1 + .06]], .9);
  // a pale post where the windows begin, a black column, a sign that hangs over the steps
  M.box(.16, H, .24, a - .02, 0, Q1 + .06, ALU, PAINT); M.box(.34, H - SILL, .34, 61.4, SILL, 36.6, DARK, PAINT); { const s = T('CREW GALLEY', 60, '#1f3f7c'), w = 1.5; M.box(w, .7, .05, 64.2, 3.1, 35.4, 0xf0efe9, PAINT); M.board(64.2, 3.1 + .35 - w * .84 / s.ratio / 2, 35.36, w * .84, w * .84 / s.ratio, 0, -1, s, 0xf0efe9, INK); for (const e of [-.6, .6]) M.tube([64.2 + e, 3.8, 35.4], [64.2 + e, H, 35.4], .008, ALU, METAL, 4); }
  // big yellow pipes under the ceiling with arms to round outlets and square boxes, and lamps between them
  const Y = H - .95, pipe = (l, r) => M.pipe(l, r, YELLOW, PAINT, 12), outlet = (x, y, z) => M.lathe([[y - .05, .2], [y - .05, .34, YELLOW], [y + .02, .34, YELLOW], [y + .16, .17, YELLOW]], { seg: 18, k: PAINT, x, z }); pipe([[w0, Y, 36.1], [END - 1.2, Y, 36.1]], .27); pipe([[w1, Y, 41.6], [END - .8, Y, 41.6]], .27); pipe([[60.2, Y, 36.1], [60.2, Y, 41.6]], .24);
  for (const [x, z, u, v] of [[63.2, 36.1, 1.3, -1.9], [58.6, 36.1, -1.4, -1.9], [52.8, 36.1, -1.2, -1.8], [46.6, 36.1, -1.2, -1.8], [40.4, 36.1, -1.2, -1.8], [63.4, 41.6, 1.2, 1.6], [55.8, 41.6, -1.3, 1.6]]) { pipe([[x, Y, z], [x + u * .5, Y + .25, z + v * .5], [x + u, Y + .25, z + v]], .14); outlet(x + u, Y + .05, z + v); } for (const [x, z] of [[62, 36.1], [55.4, 36.1], [49, 36.1], [58, 41.6]]) M.box(.9, .7, .8, x, Y - .35, z, YELLOW, PAINT);
  for (const [x, z] of LIGHTS) M.quad([x - .6, H - .02, z + .2], [x + .6, H - .02, z + .2], [x + .6, H - .02, z - .2], [x - .6, H - .02, z - .2], 0xfff0d6, GLOW);
  // long tables with their stools
  const table = (p, z) => M.move(p, SILL, z, 0, () => { M.box(2.8, .05, .8, 0, .72, 0, 0x24262b, PAINT); for (const e of [-.9, .9]) M.box(.1, .72, .5, e, 0, 0, ALU, METAL); for (const e of [-1, 1]) for (const u of [-1, 0, 1]) { M.lathe([[.4, .16], [.44, .16, DARK], [.44, .001, DARK]], { seg: 8, k: PAINT, x: u, z: e * .66 }); M.box(.04, .4, .04, u, 0, e * .66, ALU, METAL); } });
  for (let p = w0 + 2.4; p < 60.6; p += 3.4) for (const z of [34.9, 37.6]) table(p, z); for (let p = w1 + 2.4; p < END - 1.6; p += 3.6) for (const z of [40.4, 43.2]) table(p, z);
}
export const LIGHTS = [[41, 34.6], [47, 37.6], [53, 34.6], [59, 34.4], [64.6, 37.8], [53, 40], [58.4, 43], [64, 43]];
