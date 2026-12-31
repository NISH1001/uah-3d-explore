import { courtOpen, TABLES, DRUMS } from './courtyard.js';

// How one is led in the Rocket Center. There are areas: the public ground, the ground inside the fence, and the houses; and links between them, each with a point on either side and sometimes points between.
// The shortest chain of links is taken; a link that proves blocked is left out and the search begins again.
// too low to be felt by the way-finding, at chest height: the round base of the standing Saturn V, the stools round the tables
export const low = (x, z) => x > -1112 && x < -1066 && z > 1314 && z < 1369 && (Math.hypot(x + 1091, z - 1342) < 11.5 || [...TABLES, ...DRUMS].some(q => Math.hypot(x - q[0], z - q[1]) < 1.5));
export const PUBLIC = 'public', COURT = 'court', d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function chain(links, from, to, a, b, shut) {
  const N = links.flatMap((l, i) => shut.has(i) ? [] : [{ i, l, way: 1 }, { i, l, way: 0 }].filter(n => !l.timed || courtOpen() || n.way && !l.both).map(n => ({ ...n, src: n.way ? l.from : l.to, dst: n.way ? l.to : l.from, p: n.way ? l.a : l.b, q: n.way ? l.b : l.a, len: [n.l.a, ...(l.via || []), l.b].reduce((s, v, k, A) => k ? s + d(A[k - 1], v) : 0, 0) })));
  const best = new Map(), open = N.filter(n => n.src === from).map(n => ({ n, L: d(a, n.p) + n.len, was: null })); let end = from === to ? { L: d(a, b), was: null } : null;
  while (open.length) { open.sort((u, v) => u.L - v.L); const e = open.shift(); if (end && e.L >= end.L) break; const k = N.indexOf(e.n); if (best.has(k)) continue; best.set(k, e); if (e.n.dst === to) { const L = e.L + d(e.n.q, b); if (!end || L < end.L) end = { L, was: e }; } for (const m of N) if (m.src === e.n.dst && m.i !== e.n.i && !best.has(N.indexOf(m))) open.push({ n: m, L: e.L + d(e.n.q, m.p) + m.len, was: e }); }
  if (!end) return null; const out = []; for (let e = end.was; e; e = e.was) out.unshift(e.n); return out;
}
// *leg(area, a, b): the points from a to b within one area, or null
export function* lead(links, from, to, a, b, leg) {
  const shut = new Set(), done = new Map(); for (let k = 0; k < 7; k++) {
    const C = chain(links, from, to, a, b, shut); if (!C) return null; const out = []; let at = a, area = from, bad = false, last = -1;
    for (const n of [...C, null]) { const goal = n ? n.p : b, key = [area, ...at, ...goal].join(), w = done.has(key) ? done.get(key) : yield* leg(area, at, goal); done.set(key, w); if (!w) { shut.add(n ? n.i : last); bad = true; break; } out.push(...w); if (n) { const v = n.way ? n.l.via || [] : [...(n.l.via || [])].reverse(); for (const [x, z] of [...v, n.q]) out.push({ x, z, tight: true }); at = n.q; area = n.dst; last = n.i; } }
    if (!bad) return out; if (shut.has(-1)) return null;
  } return null;
}
