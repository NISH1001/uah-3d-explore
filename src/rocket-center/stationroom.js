import { RAISE } from './museumrooms.js';
import { unit } from './museumkit.js';
import { sims, SIMS } from './simsroom.js';
import { train, TRAINING } from './trainroom.js';

// The rooms in the south-east, towards the Rocket Park: the simulators, and the training hall with the control room, the diving tank and the space station.
export const build = unit(async (K, rest) => { K.plain(['sims', 'orbit']); await rest(); K.lit(SIMS, M => sims(M, K), -RAISE); await rest(); K.lit(TRAINING, M => train(M, K)); await rest(); }, [2048, 1.5]);
