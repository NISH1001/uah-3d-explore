import { MATT, PAINT, METAL, GLOW, SCREEN } from './hallmesh.js';
import { INK } from './litroom.js';
import { linings } from './doorways.js';
import { unit } from './museumkit.js';
import { side, floor, TURN } from './flagroom.js';
import { askew, T0, RAISE, DINER as P, DINER_GLASS as PANES } from './museumrooms.js';

// The public dining room at the end of the passage with the flags: a high entrance with screens to order at, the counter on the left, a low middle part on columns, and behind a beam with the sign a part with windows on three sides.
// From two public pictures (the museum's own page, and Wikimedia Commons, Main Building 2025l): tables with red edges, black chairs, screens before a rail, counter, beam and sign, dark speckled floor, the folded curtains. From the map: the room, the restrooms.
// Guessed: every exact place, how many tables there are, which walls are glass, what stands behind the counter. The sign is plain lettering, not the real drawing.
const DECK = [26, 60, 0, 0], STONE = [25, 215, 0, 7], ALU = 0xd2d5d6, DARK = 0x15161a, SLATE = 0x39424f, WALL = 0xcfccc4, RED = 0xb23346, WARM = [1, .95, .87], up = (p, y, q) => { const [a, b] = askew(p, q); return [a, y + RAISE, b]; };
export const HIGH_ = 5.6, LOW_ = 3.1, FAR = 4.4, MIDDLE = 36, BEAM = 46;
export const TABLES = [...[38, 41.3, 44.4].flatMap(q => [[-10.6, q], [-7.3, q]]), ...[41.3, 44.4].flatMap(q => [[-17.8, q], [-14.5, q]]), ...[47.7, 50.9].flatMap(q => [-17.8, -14.5, -11.2, -7.9, -4.6, -1.3].map(p => [p, q])), ...[54.1, 57.1].flatMap(q => [-7, -3.7, -.4].map(p => [p, q]))];
const PANELS = [...[37.8, 40.8, 43.8].flatMap(q => [-9.8, -5.2].map(p => [p, q, LOW_])), ...[41.6, 44.4].map(q => [-16.4, q, LOW_]), ...[48, 51.2].flatMap(q => [-17, -12.4, -7.8, -3.2].map(p => [p, q, FAR])), ...[55, 57.6].flatMap(q => [-6.4, -1.8].map(p => [p, q, FAR]))];
export const DINING = { name: 'dining', box: [[17.4, RAISE, 107.6], [46.4, RAISE + HIGH_, 146.2]], mid: up(-8, 1.6, 47.5), bright: 1.8, wall: 1, air: 0,
  lamps: () => [...[[-10, 34.2], [-5.4, 34.2], [-.2, 31], [.4, 27.8], [2.6, 26]].map(([p, q]) => [up(p, HIGH_ - .5, q), up(p, 0, q), 330, 74, .2, WARM]), ...PANELS.map(([p, q, h]) => [up(p, h - .06, q), up(p, 0, q), 210, 120, .4, WARM])],
  glow: [{ at: up(-.5, 2.7, 37.5), size: [3, 12], to: up(-.5, 0, 37.5), watts: 170, color: [1, .95, .86] }, { at: up(-9, .3, 50), size: [14, 8], to: up(-9, 4, 50), watts: 80, color: [1, .95, .88] }, { at: up(-8, .3, 40), size: [8, 8], to: up(-8, 3, 40), watts: 55, color: [1, .95, .88] }, { at: up(-6.5, .3, 34.3), size: [8, 2.4], to: up(-6.5, 5, 34.3), watts: 50, color: [1, .94, .85] }],
  day: { sky: 4.4, color: [.78, .89, 1], ground: .24 } };
// windows from the floor almost to the ceiling: [from, to] along each glass wall
export function dining(M, { block, moved, T, S }) {
  const NAME = T('GALAXY GRILL', 120, '#58b4f0'); linings(M, 'dining', RAISE);
  moved(M, T0[0], T0[1], TURN, () => {
    // floors: pale with red lines at the entrance, dark and speckled under the tables
    floor(M, -1.8, 5, 24.6, 27.6, .003, 0xb4a892, STONE); floor(M, -1.8, 1.5, 27.6, 32.6, .003, 0xb4a892, STONE); floor(M, -12.4, 1.5, 32.6, MIDDLE, .003, 0xb4a892, STONE); floor(M, -12.4, 1.5, MIDDLE, BEAM, .003, 0x5b5d61, STONE); floor(M, -20.2, -12.4, 39.7, BEAM, .003, 0x5b5d61, STONE); floor(M, -20.2, -9.5, BEAM, 53.1, .003, 0x5b5d61, STONE); floor(M, -9.5, 1.5, BEAM, 59.1, .003, 0x5b5d61, STONE);
    for (let i = 0; i < 4; i++) for (const e of [-1, 1]) { const x = -11 + i * 2.4 + (e < 0 ? 2.4 : 0), z = 33.3; M.quad([x, .005, z], [x + .09, .005, z], [x + .09 + e * 2.4, .005, z + 2.4], [x + e * 2.4, .005, z + 2.4], 0x9c3a34, STONE); }
    // ceilings, and the walls between their heights
    const DK = 0xb3a68c, TILE = 0xd8d6cf; floor(M, -1.8, 5, 24.6, 27.6, HIGH_, DK, DECK, -1); floor(M, -1.8, 1.5, 27.6, 32.6, HIGH_, DK, DECK, -1); floor(M, -12.4, 1.5, 32.6, MIDDLE, HIGH_, DK, DECK, -1); floor(M, -12.4, 1.5, MIDDLE, BEAM, LOW_, TILE, MATT, -1); floor(M, -20.2, -12.4, 39.7, BEAM, LOW_, TILE, MATT, -1); floor(M, -20.2, -9.5, BEAM, 53.1, FAR, TILE, MATT, -1); floor(M, -9.5, 1.5, BEAM, 59.1, FAR, TILE, MATT, -1);
    M.quad([1.5, HIGH_, MIDDLE], [-12.4, HIGH_, MIDDLE], [-12.4, LOW_, MIDDLE], [1.5, LOW_, MIDDLE], 0x101426, MATT); M.quad([-20.2, FAR, BEAM], [1.5, FAR, BEAM], [1.5, LOW_, BEAM], [-20.2, LOW_, BEAM], SLATE, MATT);
    for (let q = 25.4; q < MIDDLE; q += 1.6) { const [x0, x1] = q < 27.6 ? [-1.8, 5] : q < 32.6 ? [-1.8, 1.5] : [-12.4, 1.5]; M.box(x1 - x0, .22, .07, (x0 + x1) / 2, HIGH_ - .24, q, 0x9d9078, PAINT); }
    // the outer walls; the glass itself is that of the building's front, here are its frames
    const hole = (a, b) => PANES.filter(([p, q]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = c => [((c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1])) / l, Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / l], u = f(p), v = f(q); return u[1] < .1 && v[1] < .1 && Math.min(u[0], v[0]) > 0 && Math.max(u[0], v[0]) < l; }).map(([p, q, y0, y1]) => { const d = c => Math.hypot(c[0] - a[0], c[1] - a[1]); return [Math.min(d(p), d(q)), Math.max(d(p), d(q)), y0, y1]; }).sort((x, y) => x[0] - y[0]);
    P.forEach((a, i) => { const b = P[(i + 1) % P.length], h = Math.max(a[1], b[1]) > 39.8 && i !== 9 ? FAR : HIGH_; side(M, a, b, i === 3 ? HIGH_ : h, WALL, MATT, i ? hole(a, b) : [[.5, 6.3, 0, 2.9]]); });
    for (const [a, b, y0, y1] of PANES) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 1.5), at = (s, y) => [a[0] + (b[0] - a[0]) * s, y, a[1] + (b[1] - a[1]) * s]; for (let i = 0; i <= n; i++) M.bar(at(i / n, y0), at(i / n, y1), .06, .1, ALU); for (const y of [y0, 1.05, 2.5, y1]) M.bar(at(0, y), at(1, y), .1, .05, ALU); }
    // strips over the corners that stand out into the room: the walls lie a finger's width before the outline and do not meet there
    for (const [p, q, h] of [[1.5, 27.6, HIGH_], [-1.8, 32.6, HIGH_], [-12.4, 39.7, LOW_], [-9.5, 53.1, FAR]]) M.box(.05, h, .05, p, 0, q, WALL, MATT);
    // the restrooms between the passage and this room, doors shut; one walks past them on the right. Skirting along the way past them and along their front
    { const sign = T('Restrooms', 56, '#f4f3ee'), w = .24 * sign.ratio, leaf = (x, z, t) => M.move(x, 0, z, t, () => { M.box(1.06, 2.16, .08, 0, 0, .04, SLATE, PAINT); M.box(.92, 2.06, .05, 0, .02, .08, 0x8d6a46, PAINT); M.box(.12, .3, .02, .34, .95, .115, ALU, METAL); }), SK = 0x39424f;
      M.box(10.62, .14, .03, -7.1, 0, 32.62, SK, PAINT); M.box(.03, .14, 5, 1.48, 0, 30.1, SK, PAINT); M.box(.03, .14, 8, -1.78, 0, 28.6, SK, PAINT); M.box(3.5, .14, .03, 3.25, 0, 27.58, SK, PAINT); M.box(.03, .14, 3, 4.98, 0, 26.1, SK, PAINT);
      for (const p of [-9, -4.6]) leaf(p, 32.62, 0); leaf(-1.79, 30, Math.PI / 2); M.box(w + .16, .34, .03, -6.8, 2.3, 32.635, 0x1d2f49, PAINT); M.board(-6.8, 2.35, 32.655, w, .24, 0, 1, sign, 0x1d2f49, INK); M.box(.03, .34, w + .16, -1.775, 2.3, 30, 0x1d2f49, PAINT); M.board(-1.755, 2.35, 30, w, .24, 1, 0, sign, 0x1d2f49, INK); }
    // the counter, open towards the room, with what a kitchen has behind it
    { const X = -2.6, a = 35.4, b = 45.6; side(M, [1.5, a], [X, a], HIGH_, WALL, MATT, [], -.012); block(4.1, 5.6, .16, -.55, 0, a); block(.7, 1, b - a, X + .3, 0, (a + b) / 2); M.box(.6, .96, b - a - .1, X + .32, 0, (a + b) / 2, 0x1c2238, PAINT); M.box(.76, .05, b - a - .06, X + .3, .96, (a + b) / 2, 0xd9dadb, [0, 170, 0, 0]);
      for (const [q0, q1, y1] of [[a, MIDDLE, HIGH_], [MIDDLE, b, LOW_]]) { M.quad([X - .012, y1, q0], [X - .012, y1, q1], [X - .012, 2.45, q1], [X - .012, 2.45, q0], SLATE, MATT); } side(M, [X, b], [1.5, b], LOW_, WALL, MATT, [], -.012); block(4.1, 3.1, .16, -.55, 0, b);
      M.quad([X, 2.45, a], [X, 2.45, b], [X + .2, 2.45, b], [X + .2, 2.45, a], SLATE, MATT); floor(M, X + .2, 1.5, a, MIDDLE, 2.75, TILE, MATT, -1); for (const q of [38, 41, 44]) M.quad([-1.1, 2.7, q + .6], [-.5, 2.7, q + .6], [-.5, 2.7, q - .6], [-1.1, 2.7, q - .6], 0xfff6e8, GLOW);
      for (const [q, w, h, c] of [[37.2, 2, .95, 0x9ea3a6], [39.6, 1.6, 1.9, 0xc6cacc], [41.8, 1.8, .95, 0x9ea3a6], [44, 1.4, 1.9, 0xb9bdbf]]) M.box(.75, h, w, 1.05, 0, q, c, METAL); for (const [q, w] of [[37.2, 1.9], [41.8, 1.7]]) M.box(.35, .04, w, 1.25, 1.55, q, 0xc6cacc, METAL);
      M.box(.3, .42, 2.2, X + .3, 1.01, 39, 0xc9e2ea, [0, 200, 0, 0]); for (const q of [36.6, 43]) { M.box(.05, .3, .42, X + .4, 1.16, q, DARK, PAINT); M.box(.14, .15, .14, X + .4, 1.01, q, DARK, PAINT); }
      for (const [t, q] of [['Order Here', 36.6], ['Pickup Order', 41]]) { const s = T(t, 60, '#f4f3ee'); M.board(X - .03, 2.62, q, .3 * s.ratio, .3, -1, 0, s, SLATE, INK); } }
    // screens to order at, and the rail behind them
    { const s = S.put(120, 200, (q, a, b) => { q.fillStyle = '#1488c8'; q.fillRect(0, 0, a, b); q.fillStyle = '#f4f8fb'; q.textAlign = 'center'; q.font = '700 22px Arial'; q.fillText('ORDER', a / 2, b * .36); q.fillText('NOW', a / 2, b * .5); }); for (const p of [-11, -9.2, -7.4, -5.6]) { block(.5, 1.7, .4, p, 0, 35.1); M.box(.5, .03, .42, p, 0, 35.1, 0xe9e8e3, PAINT); M.box(.34, 1, .18, p, .03, 35.1, 0xe9e8e3, PAINT); M.box(.5, .74, .07, p, 1.02, 35.06, DARK, PAINT); M.quad([p + .22, 1.73, 35.02], [p - .22, 1.73, 35.02], [p - .22, 1.05, 35.02], [p + .22, 1.05, 35.02], DARK, SCREEN, s); } }
    { const L = [-11.9, -4.9], n = 5; block(7, 1.1, .1, -8.4, 0, 35.65); for (const y of [.42, 1.02]) M.bar([L[0], y, 35.65], [L[1], y, 35.65], .05, .05, 0xe9e8e3); for (let i = 0; i <= n; i++) M.box(.05, 1.02, .05, L[0] + 7 * i / n, 0, 35.65, 0xe9e8e3, PAINT); }
    // columns; the beam's ends with folded curtains
    for (const [p, q] of [[-12.2, 36.2], [-5.1, 36.2], [-12.85, BEAM], [-6, BEAM]]) { block(.42, LOW_, .42, p, 0, q); M.box(.42, LOW_, .42, p, 0, q, SLATE, PAINT); } for (const [p0, p1] of [[-20.1, -19.3], [.6, 1.4]]) { for (let i = 0; i < 6; i++) M.box(.1, LOW_ - .06, .22 - i % 2 * .1, p0 + .06 + (p1 - p0 - .1) * i / 5, 0, BEAM, 0x8d9094, [0, 6, 0, 0]); block(.8, 3, .22, (p0 + p1) / 2, 0, BEAM); }
    // the sign over both sides of the low part
    { const s = NAME; for (const [z, f, y, h] of [[MIDDLE - .05, -1, 3.75, 1.05], [BEAM + .05, 1, 3.42, .62]]) { const w = h * s.ratio, x = f < 0 ? -7 : -8.5; M.box(w + .7, h + .36, .05, x, y - .18, z, 0x4a1d58, PAINT); M.board(x, y, z + f * .032, w, h, 0, f, s, 0x4a1d58, INK); } }
    for (const [p, q, h] of PANELS) M.quad([p - .6, h - .012, q + .3], [p + .6, h - .012, q + .3], [p + .6, h - .012, q - .3], [p - .6, h - .012, q - .3], 0xfff6e8, GLOW); for (const [p, q] of [[-10, 34.2], [-5.4, 34.2], [-.2, 31], [.4, 27.8], [2.6, 26]]) { M.box(.34, .12, 1.2, p, HIGH_ - .46, q, 0xe9e8e3, PAINT); M.quad([p - .14, HIGH_ - .465, q + .56], [p + .14, HIGH_ - .465, q + .56], [p + .14, HIGH_ - .465, q - .56], [p - .14, HIGH_ - .465, q - .56], 0xfff0d6, GLOW); }
    // tables: a grey top with a red edge on two posts, a red box for napkins; four black chairs on bent steel, pushed in
    const chair = (x, z, t) => M.move(x, 0, z, t, () => { M.box(.42, .03, .4, 0, .44, 0, DARK, PAINT); M.box(.44, .24, .03, 0, .64, .21, DARK, PAINT); for (const e of [-.2, .2]) M.pipe([[e, .82, .22], [e, .44, .19], [e, .01, .24], [e, .01, -.2], [e, .44, -.17]], .011, ALU, METAL, 4); });
    for (const [p, q] of TABLES) { block(1.5, .76, 1.5, p, 0, q); M.box(.8, .035, 1.5, p, .705, q, RED, PAINT); M.quad([p - .37, .742, q - .72], [p + .37, .742, q - .72], [p + .37, .742, q + .72], [p - .37, .742, q + .72], 0xa9aaa8, [0, 90, 0, 0]); for (const e of [-.45, .45]) { M.tube([p, .03, q + e], [p, .705, q + e], .035, ALU, METAL, 6); M.box(.6, .03, .06, p, 0, q + e, ALU, METAL); } M.box(.12, .13, .18, p, .742, q, 0xc42a30, PAINT); for (const e of [-.36, .36]) { chair(p + .48, q + e, Math.PI / 2); chair(p - .48, q + e, -Math.PI / 2); } }
  });
}
export const build = unit(async K => { K.plain(['dining']); K.lit(DINING, M => dining(M, K), -RAISE); }, [1024, .5]);
