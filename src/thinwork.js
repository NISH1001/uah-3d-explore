// Runs thin.js beside the game, so that loading does not wait for it.
import { thin } from './thin.js';
onmessage = ({ data: { id, P, N, part, ix, goals } }) => { const out = thin(P, N, part, ix, goals); postMessage({ id, out }, [...new Set(out.map(T => T.buffer))]); };
