import { RAISE } from './museumrooms.js';
import { unit } from './museumkit.js';
import { sims, SIMS } from './simsroom.js';
import { train, ORBIT, TANK_ROOM, ISS, CAMP } from './trainroom.js';

// The rooms in the south-east, towards the Rocket Park: simulators, the laboratory, the diving tank, the space station and the camp.
export const build = unit(async (K, rest) => { K.plain(['sims', 'orbit', 'tank', 'iss', 'camp']); await rest(); K.lit(SIMS, M => sims(M, K), -RAISE); await rest(); for (const [n, about] of [['orbit', ORBIT], ['tank', TANK_ROOM], ['iss', ISS], ['camp', CAMP]]) { K.lit(about, M => train(n, M, K), -RAISE); await rest(); } }, [2048, 1]);
