// Two pieces of the old campus as areas (src/core/areas.js), built right after the start: neither has more than a few dots in the picture from the place where one begins.
// `far`: beyond that the haze has swallowed them, so nobody sees them come or go (of the lone tree at 62, 380 a trace is left, a few dots high). The ground, the paths and the kerbs of both are part of the map and always there.
import { buildPlaza } from './ssbplaza.js';
import { buildWoven } from './woven.js';
import { buildTrack } from './track.js';
const HAZE = 1400;

// trees: those that stood when the plaza was laid out; the map gets more later. solid: called when their walls are there for the first time
export function campusAreas({ scene, terrain, U, touch, trees, solid }) {
  const on = { add: g => scene.add(g), take: () => {} }, of = (name, title, spots, make) => ({ name, title, on, solid, spots: spots.map(([x, z, far = HAZE]) => [x, z, far]), make });
  return [
    of('ssb plaza', 'the SSB plaza', [[386, -148], [281, -164], [400, -400]], function* () { const woven = yield* buildWoven(terrain); return [[woven, 281, -164, HAZE], [yield* buildPlaza(terrain, touch, trees), 386, -148, HAZE]]; }),
    of('track', 'the Track and Field Complex', [[470, 285], [62, 380, 1180]], function* () { return [[yield* buildTrack(terrain, U, touch), 470, 285, HAZE]]; }),
  ];
}
