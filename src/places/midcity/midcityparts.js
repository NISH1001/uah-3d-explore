// The parts of the MidCity District that have files of their own. Each gives drop (trees to leave out), paint (its ground), build, MIDDLE and SIGHT (how far off it is still drawn).
import * as mccorner from './mccorner.js';
import * as mcstrip from './mcstrip.js';
import * as mcwest from './mcwest.js';
import * as mcsouth from './mcsouth.js';
import * as mceast from './mceast.js';
import * as mcbrook from './mcbrook.js';

export const PARTS = [mccorner, mcstrip, mcwest, mcsouth, mceast, mcbrook];
export const partTree = t => PARTS.some(p => p.drop(t));
export const paintParts = q => { for (const p of PARTS) { q.save(); p.paint(q); q.restore(); } };
