import { WING, LINK, TICKETS, HALL, NORTH, FLOOR, TURN, at, back, inMuseum } from './museum.js';
import { roomAt, SOUTH, WELL, PORCH, park, askew } from './museumrooms.js';

// Which rooms of the main building are there, and when. A unit is one room or a few that belong together, each with a file of its own; it comes when one is a room away from it and goes when one is several away.
// has: its rooms in museumrooms.js. Ways on foot are measured from doorway to doorway, not through the walls.
export const UNITS = {
  shop: { load: () => import('./shoproom.js') }, tickets: { load: () => import('./ticketsroom.js'), has: ['planets'] }, way: { load: () => import('./wayroom.js') }, tunnel: { load: () => import('./tunnelroom.js'), has: ['west', 'bend'] },
  craze: { load: () => import('./crazeroom.js'), has: ['craze'] }, great: { load: () => import('./greathall.js'), has: ['great', 'walk', 'out', 'theater'] }, mars: { load: () => import('./marsroom.js'), has: ['mars'] }, weather: { load: () => import('./weatherroom.js'), has: ['weather'] },
  lab: { load: () => import('./labroom.js'), has: ['spark', 'lab', 'hyper'] }, station: { load: () => import('./stationroom.js'), has: ['sims', 'orbit'] }, exit: { load: () => import('./exitroom.js'), has: ['exit'] }, flags: { load: () => import('./flagroom.js'), has: ['flags'] }, dining: { load: () => import('./diningroom.js'), has: ['dining'] }, planetarium: { load: () => import('./planetariumroom.js'), has: ['lobby', 'dome'] },
};
// doorways: two units and the place between them; with one unit it leads outside
const DOORS = [['shop', 'tickets', LINK[0], 10.4], ['tickets', 'tunnel', -30.7, 23.75], ['tickets', 'way', -12.3, 24.1], ['way', 'great', -12.35, 34.7], ['way', 'planetarium', 22.15, 32.3], ['tunnel', 'craze', -37.3, 36.6], ['craze', 'great', -37.3, 44.5], ['great', 'mars', -37.3, 57.4], ['great', 'weather', -35.1, 65.8], ['great', 'lab', 3.7, 40.4], ['great', 'lab', 3.7, 50], ['great', 'lab', 3.7, 60.2], ['great', 'lab', 3.7, 72], ['great', 'station', 1.6, 77.1],
  ['shop', null, 25.5, 12.8], ['shop', null, NORTH.a, 0], ['great', null, WELL.end, 74.7], ['great', null, (SOUTH.a0 + SOUTH.a1) / 2, 76], ['station', 'exit', ...askew(1.6, 7.1)], ['station', 'exit', ...askew(6.2, 16.2)], ['exit', 'flags', ...askew(14.2, 30.5)], ['station', 'flags', ...askew(63, 27.8)], ['exit', 'dining', ...askew(-1.5, 33.2)], ['exit', null, ...park(10.2, PORCH.t)]];
// what one sees through two doorways in a row, from anywhere in a unit or only from some of its places [a0, a1, b0, b1]
const SEEN = { shop: ['tunnel'], tickets: ['great', 'station'], way: ['weather'], tunnel: ['great'], craze: ['lab', 'station'], great: ['tickets'], mars: ['lab'], weather: ['lab', 'way'], lab: ['way', 'craze', 'mars', 'weather', 'station'], station: ['mars', 'way', 'lab'], planetarium: [], exit: ['great'], flags: ['dining'], dining: ['station', 'flags'] };
const LINES = [['shop', -20, -8, 24, 56], ['tickets', 22, 33, 28, 36], ['great', 22, 33, 28, 36]];
const on = ([a0, a1, b0, b1], a, b) => a >= a0 && a <= a1 && b >= b0 && b <= b1, OF = Object.fromEntries(Object.entries(UNITS).flatMap(([n, u]) => (u.has || []).map(r => [r, n])));
const one = (a, b) => { const r = roomAt(a, b); return r ? OF[r.id] : on(WING, a, b) || on(LINK, a, b) ? 'shop' : on(TICKETS, a, b) ? 'tickets' : on(HALL, a, b) ? 'way' : null; };
export function unitAt(a, b) { const u = one(a, b); if (u) return u; for (const r of [.4, .8, 1.3]) for (let i = 0; i < 8; i++) { const v = one(a + Math.cos(i * .7854) * r, b + Math.sin(i * .7854) * r); if (v) return v; } return null; }
// how far on foot from (a, b), standing in unit u, to every unit
const far = (u, a, b) => { const D = Object.fromEntries(Object.keys(UNITS).map(n => [n, Infinity])), d = DOORS.map(q => (u ? q[0] === u || q[1] === u : !q[1]) ? Math.hypot(q[2] - a, q[3] - b) : Infinity), done = DOORS.map(() => false); if (u) D[u] = 0;
  for (;;) { let i = -1; for (let k = 0; k < d.length; k++) if (!done[k] && d[k] < Infinity && (i < 0 || d[k] < d[i])) i = k; if (i < 0) return D; done[i] = true; const [p, q, x, z] = DOORS[i]; for (const n of [p, q]) if (n) { D[n] = Math.min(D[n], d[i]); DOORS.forEach((w, k) => { if (!done[k] && (w[0] === n || w[1] === n)) d[k] = Math.min(d[k], d[i] + Math.hypot(w[2] - x, w[3] - z)); }); } } };
const LINKED = Object.fromEntries(Object.keys(UNITS).map(n => [n, new Set(DOORS.filter(d => d[1] && (d[0] === n || d[1] === n)).map(d => d[0] === n ? d[1] : d[0]))]));
// 0 may go, 1 stays if there, 2 is fetched, 3 is fetched and drawn; `less`: phones
export function states(a, b, less = false) {
  const u = unitAt(a, b), D = far(u, a, b), by = u ? DOORS.filter(d => d[1] && Math.hypot(d[2] - a, d[3] - b) < 3.5).flatMap(d => [d[0], d[1]]) : [], seen = new Set([u, ...by].flatMap(n => n ? [n, ...LINKED[n], ...SEEN[n]] : [])), k = less ? .7 : 1, out = {}; if (!u) { const g = Math.hypot(Math.max(0, WING[0] - a, a - WING[1]), Math.max(0, WING[2] - b, b - WING[3])); D.shop = Math.min(D.shop, g); D.tickets = Math.min(D.tickets, g + 14); if (a > 21.5 && b < 44) { const w = Math.hypot(a - 27, b - 32); for (const n of ['way', 'planetarium']) D[n] = Math.min(D[n], w); } }
  for (const n of Object.keys(UNITS)) { const d = D[n]; out[n] = LINES.some(l => l[0] === n && on(l.slice(1), a, b)) ? 3 : u ? seen.has(n) || d < 14 ? 3 : d < 30 * k ? 2 : d < 48 * k ? 1 : 0 : d < 42 * k ? 3 : d < 60 * k ? 2 : d < 80 * k ? 1 : 0; } return out;
}
// Which units have to be there (2), may stay (1) or go (0) for somebody at (a, b): what is drawn or near by states(), and what will be seen from the units that one can have reached in a moment. AHEAD: so many metres on foot, about what one runs while a unit is made; it stays until twice as far.
export const AHEAD = 12;
const asked = [];
export function needs(a, b, less = false) {
  const old = asked.find(q => q.less === less && Math.abs(q.a - a) + Math.abs(q.b - b) < .3); if (old) return old.out;
  const u = unitAt(a, b), S = states(a, b, less), D = far(u, a, b), k = less ? .7 : 1, sees = m => new Set(Object.keys(UNITS).filter(n => D[n] < m).flatMap(n => [n, ...LINKED[n], ...SEEN[n]]).concat(LINES.filter(([, a0, a1, b0, b1]) => on([a0 - m, a1 + m, b0 - m, b1 + m], a, b)).map(l => l[0]))), soon = sees(AHEAD), late = sees(AHEAD * 2), out = {};
  for (const n of Object.keys(UNITS)) { const d = u ? Infinity : S[n] ? 0 : D[n]; out[n] = { need: S[n] > 1 || soon.has(n) || d < 56 * k ? 2 : S[n] || late.has(n) || d < 85 * k ? 1 : 0, seen: S[n] === 3, far: D[n] }; }
  asked.unshift({ a, b, less, out }); asked.length = Math.min(asked.length, 4); return out;
}
let last = [NaN, NaN, 0], now = null;      // the same answer for all units in one picture
const state = (n, less) => p => { const [a, b] = back(p.x, p.z); if (Math.abs(a - last[0]) + Math.abs(b - last[1]) > .05 || last[2] !== less) { last = [a, b, less]; now = states(a, b, less); } return now[n]; };
// for src/places/rocket-center/halls.js: one entry for each unit
export const museumUnits = touch => Object.entries(UNITS).map(([name, { load }]) => ({ name, house: 'museum', load, at, back, floor: FLOOR, turn: TURN, zones: name === 'tunnel' ? [] : ['museum'], state: state(name, !!touch), inside: p => { const [a, b] = back(p.x, p.z); return inMuseum(p.x, p.z) && unitAt(a, b) === name; } }));
