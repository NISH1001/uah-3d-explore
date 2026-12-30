import { MATT, PAINT, GLOW } from './hallmesh.js';
import { DOME } from './museumrooms.js';
import { unit } from './museumkit.js';

// The planetarium: the room before it, and the round theatre under its dome.
const TAU = Math.PI * 2, D90 = Math.PI / 2;
const things = (M, { S, T, put, block, slab, wall, post }) => {
    // before the round theatre: a counter with food, a wall to be photographed at, benches
    slab(M, 5.6, 1.05, .8, 26.5, 0, 55.4, 0x2b5f9e, PAINT); put(M, T('GRILL', 90, '#f4f3ee'), 26.5, 2.7, 57.84, .6, 0, -1, 0x2a2f52); for (const [x, z] of [[24, 50.6], [27.6, 51.6]]) { post(M, x, z, .5, .75, 0, 0xd9d6cd); } M.board(21.68, .4, 45, 4.6, 3, 1, 0, S.put(260, 170, (q, a, b) => { q.fillStyle = '#141a3a'; q.fillRect(0, 0, a, b); q.fillStyle = '#e9ecff'; for (let i = 0; i < 90; i++) q.fillRect(i * 71 % a, i * 43 % b, 1 + i % 3, 1 + i % 3); }), 0x141a3a); slab(M, .5, .45, 3, 30.6, 0, 46, 0x5a4634, PAINT);
    // under the dome
    const { a, b, r } = DOME, R = []; for (let i = 0; i <= 14; i++) { const f = i / 14 * D90; R.push([2.6 + Math.sin(f) * 5.3, Math.max(.001, Math.cos(f) * 11.1), 0x2a3560]); } M.lathe([[2.6, r], ...R.map((q, i) => i ? q : [2.6, 11.1, 0x14161f])], { seg: 40, x: a, z: b, smooth: false }); for (let i = 0; i < 150; i++) { const f = .12 + (i * .7549) % 1 * 1.35, t = i * 2.39996, c = Math.cos(f) * 11; M.ball(.035 + i % 4 * .012, a + Math.cos(t) * c, 2.55 + Math.sin(f) * 5.25, b + Math.sin(t) * c, 0xf4f3ff, GLOW, 5); }
    post(M, a, b, .7, 1.2, 0, 0x26282c); for (const q of [4.6, 6.4, 8.2, 10]) for (let i = 0; i < 26; i++) { const t = Math.PI + .3 + i / 25 * (TAU - .6), x = a + Math.cos(t) * q, z = b + Math.sin(t) * q; M.box(.5, .42, q * .2, x, 0, z, 0x3a4a86, MATT, -t); if (i % 3 === 1) block(.5, .45, q * .62, x, 0, z, -t); }
};
export const build = unit(async (K, rest) => { K.plain(['lobby', 'dome']); await rest(); K.add('stars', M => things(M, K)); }, [1024, .5]);
