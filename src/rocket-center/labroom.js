import { RAISE } from './museumrooms.js';
import { unit } from './museumkit.js';
import { SPARK, spark } from './sparkroom.js';
import { PLAY, play } from './playroom.js';
import { HYPER, hyper } from './hyperroom.js';

// The open rooms along the walkway beside the middle hall: the play area (playroom.js), Spark!Lab (sparkroom.js) and the ride HyperShip (hyperroom.js).
export const build = unit(async (K, rest) => { K.plain(['spark', 'lab', 'hyper']); await rest(); K.lit(PLAY, M => play(M, K), -RAISE); await rest(); K.lit(SPARK, M => spark(M, K), -RAISE); await rest(); K.lit(HYPER, M => hyper(M, K), -RAISE); }, [2048, .5]);
