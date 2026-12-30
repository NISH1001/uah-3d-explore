import { PAINT } from './hallmesh.js';
import { RAISE } from './museumrooms.js';
import { unit } from './museumkit.js';
import { dare } from './museumdare.js';
import { suits, SUITS } from './suitsroom.js';

// The middle hall, "Dare to Explore" (src/rocket-center/museumdare.js), with the raised way round it, the four suits (suitsroom.js), the small theatre, and the way out to the Rocket Park.
const marsDoor = (M, { T, put }) => {
    // the one door to Mars, framed in rust red
    { const x = -37.02, z = 57.4; for (const e of [-1, 1]) M.box(.24, 3.5, .45, x, 0, z + e * 1.62, 0x8c3a1c, PAINT); M.box(.24, .75, 3.7, x, 2.9, z, 0x8c3a1c, PAINT); put(M, T('DISCOVERING MARS', 90, '#f6ead8'), x + .125, 3.07, z, .36, 1, 0, 0x8c3a1c); }
};
const theatre = (M, { slab, lift }) => {
    // the small theatre: a screen in the north, rows of seats
lift(M, RAISE, () => { M.board(-15.2, .9, 29.2, 5.6, 2.7, -1, 0, [0, 0, 0, 0], 0x6f8fa8, PAINT); for (let i = 0; i < 5; i++) slab(M, .5, .45, 3.7, -26.4 + i * 1.6, 0, 30.4, 0x7a2f2a, PAINT); });
};
export const build = unit(async (K, rest) => {
  K.plain(['great', 'out', 'theater']); await rest(); K.add('dare', M => dare(M, K), -RAISE); await rest(); K.add('round', M => { marsDoor(M, K); }, -RAISE); K.add('theatre', M => theatre(M, K)); await rest(); K.lit(SUITS, M => suits(M, K), -RAISE);
}, [2048, 1.25]);
