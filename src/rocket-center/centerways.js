import { courtOpen } from './courtyard.js';
import { within } from './lobbyplan.js';

// How one is led in the Rocket Center. There are areas: the public ground, the ground inside the fence, and the houses; and links between them, each with a point on either side and sometimes points between.
// The shortest chain of links is taken; a link that proves blocked is left out and the search begins again.
const CLOSED = [[-1138, 1347.8], [-1138.9, 1342], [-1138.3, 1340], [-1136, 1338.2], [-1132, 1339], [-1128.6, 1337.2], [-1124.1, 1334.9], [-1120.3, 1332.9], [-1117, 1338.8], [-1115.9, 1338], [-1112.6, 1329], [-1104.6, 1319.6], [-1100, 1316.8], [-1095, 1315.4], [-1084, 1315.8], [-1075, 1321.6], [-1070, 1317.6], [-1065.6, 1314.7], [-1058.7, 1317.4], [-1053, 1318.6], [-1041, 1314.8], [-1030, 1309], [-1016, 1303.6], [-1004.6, 1299.8], [-859.4, 1328], [-847.5, 1338.5], [-843.2, 1334.2], [-827.5, 1340], [-803.9, 1336.4], [-776, 1324.7], [-758.1, 1314.3], [-730.8, 1302.8], [-714, 1297.5], [-657.5, 1374.4], [-716.9, 1395.2], [-702.9, 1427.1], [-759, 1446.4], [-776, 1472], [-789.4, 1477], [-1112.4, 1477], [-1110.8, 1430], [-1112, 1402], [-1123, 1377], [-1137, 1351]];
export const inFence = (x, z) => x > -1139 && x < -657 && z > 1297 && z < 1477.1 && within(CLOSED, x, z);
export const PUBLIC = 'public', COURT = 'court', d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function chain(links, from, to, a, b, shut) {
  const N = links.flatMap((l, i) => shut.has(i) ? [] : [{ i, l, way: 1 }, { i, l, way: 0 }].filter(n => !l.timed || courtOpen() || n.way && !l.both).map(n => ({ ...n, src: n.way ? l.from : l.to, dst: n.way ? l.to : l.from, p: n.way ? l.a : l.b, q: n.way ? l.b : l.a, len: [n.l.a, ...(l.via || []), l.b].reduce((s, v, k, A) => k ? s + d(A[k - 1], v) : 0, 0) })));
  const best = new Map(), open = N.filter(n => n.src === from).map(n => ({ n, L: d(a, n.p) + n.len, was: null })); let end = from === to ? { L: d(a, b), was: null } : null;
  while (open.length) { open.sort((u, v) => u.L - v.L); const e = open.shift(); if (end && e.L >= end.L) break; const k = N.indexOf(e.n); if (best.has(k)) continue; best.set(k, e); if (e.n.dst === to) { const L = e.L + d(e.n.q, b); if (!end || L < end.L) end = { L, was: e }; } for (const m of N) if (m.src === e.n.dst && m.i !== e.n.i && !best.has(N.indexOf(m))) open.push({ n: m, L: e.L + d(e.n.q, m.p) + m.len, was: e }); }
  if (!end) return null; const out = []; for (let e = end.was; e; e = e.was) out.unshift(e.n); return out;
}
// leg(area, a, b): the points from a to b within one area, or null
export function lead(links, from, to, a, b, leg) {
  const shut = new Set(), done = new Map(); for (let k = 0; k < 7; k++) {
    const C = chain(links, from, to, a, b, shut); if (!C) return null; const out = []; let at = a, area = from, bad = false, last = -1;
    for (const n of [...C, null]) { const goal = n ? n.p : b, key = [area, ...at, ...goal].join(), w = done.has(key) ? done.get(key) : leg(area, at, goal); done.set(key, w); if (!w) { shut.add(n ? n.i : last); bad = true; break; } out.push(...w); if (n) { const v = n.way ? n.l.via || [] : [...(n.l.via || [])].reverse(); for (const [x, z] of [...v, n.q]) out.push({ x, z, tight: true }); at = n.q; area = n.dst; last = n.i; } }
    if (!bad) return out; if (shut.has(-1)) return null;
  } return null;
}
