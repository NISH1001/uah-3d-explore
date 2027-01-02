import { RAISE } from './museumrooms.js';
import { theater, THEATER } from './theaterroom.js';
import { out, OUT } from './southroom.js';
import { walk, WALK } from './walkroom.js';
import { unit } from './museumkit.js';
import { dare, DARE } from './museumdare.js';
import { suits, SUITS } from './suitsroom.js';

// The middle hall, "Dare to Explore" (src/places/rocket-center/museumdare.js), with the raised way round it, the walkway beside it (walkroom.js), the four suits (suitsroom.js), the small theatre (theaterroom.js), and the way out to the Rocket Park (southroom.js).
export const build = unit(async (K, rest) => {
  K.plain(['great', 'walk', 'out', 'theater']); await rest(); K.lit(DARE, M => dare(M, K), -RAISE); await rest(); K.lit(WALK, M => walk(M, K), -RAISE); await rest(); K.lit(THEATER, M => theater(M, K), -RAISE); await rest(); K.lit(OUT, M => out(M, K)); await rest(); K.lit(SUITS, M => suits(M, K), -RAISE);
}, [2048, 1.6]);
