// What each building on University Drive looks like, by its number in tools/build_roadside.py, after street photos of 2026. One file for each stretch of the road:
import { EAST, TALL_EAST } from './roadsideeast.js';
import { MIDDLE, TALL_MIDDLE } from './roadsidemiddle.js';
import { WEST, TALL_WEST } from './roadsidewest.js';
import { FAR, TALL_FAR } from './roadsidefar.js';

// go: name on the map (left out: not listed). wall / side: [stuff, colour] of the walls with and without openings. base, h, top: height of the floor (else the ground at the front), least height and height
// (else by the scan). roof: flat (none), hip, canopy; roofOf, roofHex, slope, rise, over. rim, cap: parapet. foot, footOf, footH: a band low on the wall. skirt: [colour, how high, how far out, stuff]
// a sloping roof round a flat one. on: what is in the walls that look N, E, S, W or to the road: shop, win, hotel, motel, garage with their options (see Wall in roadside.js). towers: [side, from, to
// (0..1 along the wall), higher by, stuff, colour, how far out, from which height, cap]. signs: [side, picture, where along the wall 0..1, height (from the top when negative), how far out].
// pts: a better outline than that of the scan. green: outlines of beds and lawns that the scan took for black top. split: [x, z, nx, nz] cuts the outline there; the other part is called id + 'b'.
// hide: nothing is drawn but what `more` draws; the outline still keeps trees, lamps and lawn away.
// more(k): anything else, drawn with k (see `kit` in roadside.js).
export const LOOKS = { ...EAST, ...MIDDLE, ...WEST, ...FAR };
// [house, board, how high its top is, more]: near = metres from the white line, s = steps of 3 m along the road
export const TALL = [...TALL_EAST, ...TALL_MIDDLE, ...TALL_WEST, ...TALL_FAR];
export const BOARDS = [[-545, -1450, 'bHOME', 9.5], [-1178, -1672, 'bCOFFEE', 9.5], [-1752, -1880, 'bMOON', 9], [470, -1340, 'bMOON', 9.5]];
