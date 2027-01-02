// Runs thin.js and coarse.js beside the game, so that nothing waits for them.
import { thin, gather } from './thin.js';
import { coarse } from './coarse.js';
const sorts = { thin, coarse, gather: (P, N, ix, sizes) => sizes.map(s => Uint32Array.from(gather(P, N, ix, s))) };
onmessage = ({ data: { id, sort, args } }) => { const out = sorts[sort](...args); postMessage({ id, out }, [...new Set(out.filter(Boolean).map(T => T.buffer))]); };
