// The blocks on the later half of Karen Davie Drive: not town houses but four apartments to a bay, two up and two down. The bay is open to the front over both storeys, with one steel
// stair in its middle that splits at a landing to a balcony on either side; white brick stands between the bays. Bays and roofs are measured (lidar), the look of the front is from a photo of one bay.
// Inferred, not seen: everything at the back, where each apartment has a balcony (a patio below) made like the front, and the windows there.
import { flight } from '../../world/flights.js';
const DEEP = 1.75, EAVE = .32, DOOR = [.92, 2.05];
// The bays of a block's stretch: middle, half width, how far the roof steps forward, and the ends of the two apartments beside it, half way over to the next bay.
export function bays(p) {
  const L = Math.hypot(p.x1 - p.x0, p.z1 - p.z0), all = p.plan.reduce((a, r) => a + r[0], 0), out = []; let s = 0; for (const [len, o] of p.plan) { const l = len / all * L; if (o) out.push({ s0: s, s1: s + l, c: s + l / 2, h: l / 2, out: o }); s += l; }
  out.forEach((b, i) => { b.from = i ? (out[i - 1].s1 + b.s0) / 2 : 0; b.to = i < out.length - 1 ? (b.s1 + out[i + 1].s0) / 2 : L; }); return out;
}
// Floor below, floor above and the ceiling there: as high as the measured roof allows.
export function levels(p) { const F = Math.max(p.front, p.back) + .1, most = Math.max(...p.plan.map(r => r[1])), top = p.eave - most * (p.ridge - p.eave) / (p.depth / 2) - .16, up = Math.min(2.68, Math.max(2.35, top - F - 2.25)); return { F, up, top }; }
// The balcony at the back: half its width, how deep it is set into the house, and where in its end wall the door stands.
const HB = 1.8, IN = 1.55, DIN = .82;
const doorAt = q => q.h - 1.45, backAt = () => ({ mid: HB + .07 });      // the two of a bay lie side by side, with one wall between them and their doors at the far ends

// Every apartment for itself, so that rooms can be built into any one of them later: block, bay, storey, side (as seen from in front), floor and ceiling, its outline, and its two doors:
// middle of the opening at floor height, width, height, and the way out. The numbers of blocks and bays are ours.
export const flats = (blocks, frame) => blocks.filter(b => b.kind === 'four').flatMap(b => { let n = 0; return b.parts.flatMap(p => { const T = frame(p), { F, up, top } = levels(p); return bays(p).flatMap(q => { const bay = ++n; return [0, 1].flatMap(level => ['left', 'right'].map(side => {
  const g = side === 'left' ? -1 : 1, y = F + level * up, wall = DEEP + .12 - q.out, a = g < 0 ? q.from + .12 : q.c, c = g < 0 ? q.c : q.to - .12, at = (s, t) => T.at(s, t).map(v => +v.toFixed(2)), door = (s, t, k) => ({ at: at(s, t), y: +y.toFixed(2), width: DOOR[0], height: DOOR[1], out: [+(T.nx * k).toFixed(4), +(T.nz * k).toFixed(4)] });
  return { id: `${b.no}-${bay}-${level ? 'up' : 'down'}-${side}`, block: b.no, bay, level: level ? 'up' : 'down', side, floor: +y.toFixed(2), ceiling: +(level ? top : F + up - .2).toFixed(2), outline: [at(a, wall), at(c, wall), at(c, p.depth - EAVE), at(a, p.depth - EAVE)], front: door(q.c + g * doorAt(q), wall, 1), back: { ...door(q.c + g * (backAt(q).mid + HB), p.depth - EAVE - DIN, 1), out: [-g * T.ux, -g * T.uz].map(v => +v.toFixed(4)) },
    balcony: { at: at(q.c + g * backAt(q).mid, p.depth - EAVE - IN), y: +y.toFixed(2), width: HB * 2, depth: IN, out: [-T.nx, -T.nz].map(v => +v.toFixed(4)) } };
})); }); }); });

// A wall with the doors left out of it.
export const holed = (f, m, s0, s1, y0, y1, holes, o) => { const X = [...new Set([s0, s1, ...holes.flatMap(h => [h[0], h[1]])])].filter(v => v >= s0 && v <= s1).sort((a, b) => a - b); for (let i = 1; i < X.length; i++) { const [a, b] = [X[i - 1], X[i]]; if (b - a < .001) continue; let y = y0; for (const h of holes.filter(h => h[0] <= a + .001 && h[1] >= b - .001).sort((p, q) => p[2] - q[2])) { if (h[2] > y) f.face(m, a, b, y, h[2], o); y = h[3]; } if (y < y1) f.face(m, a, b, y, y1, o); } };

export function buildFour({ S, K, M, ground, bushes, parts, p, T, panes }) {
  const { F, up } = levels(p), L = T.L, D = p.depth, foot = Math.min(p.front, p.back) - 1.6, yB = F + up, at = (s, y, o) => { const q = T.at(s, -o); return [q[0], y, q[1]]; }, f = S.side(T.at(0, 0), T.at(L, 0)), g = K.side(T.at(0, 0), T.at(L, 0)), back = S.side(T.at(L, D - EAVE), T.at(0, D - EAVE)), rear = K.side(T.at(L, D - EAVE), T.at(0, D - EAVE));
  const stop = (a, c, h) => S.quad(M.wall, [a, c, [c[0], c[1] + h, c[2]], [a[0], a[1] + h, a[2]]]);
  // a railing of thin upright bars between two points, level or climbing
  const rail = (a, c, h = .98) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(1, Math.round(l / .13)), ux = (c[0] - a[0]) / l * .009, uz = (c[2] - a[2]) / l * .009; for (const y of [h, .1]) K.bar(M.iron, [a[0], a[1] + y, a[2]], [c[0], c[1] + y, c[2]], y > .5 ? .042 : .028); for (let i = 0; i <= n; i++) { const [x, y, z] = [0, 1, 2].map(k => a[k] + (c[k] - a[k]) * i / n), e = i % n ? 1 : 2.4; for (const [u, v] of [[ux, uz], [-uz, ux]]) K.quad(M.iron, [[x - u * e, y + .1, z - v * e], [x + u * e, y + .1, z + v * e], [x + u * e, y + h, z + v * e], [x - u * e, y + h, z - v * e]]); } stop(a, c, 1.1); };
  const { win, lamp, box: hose } = parts, door = parts.door, holes = [], pane = (r, m, y, w, h) => { win(r, m - w / 2, m + w / 2, y, y + h, 0); holes.push([m - w / 2, m + w / 2, y, y + h]); stop(back.at(m - w / 2, y, 0), back.at(m + w / 2, y, 0), h); };
  const pitch = (p.ridge - p.eave) / (D / 2), inner = [], blue = [], w2 = DOOR[0] / 2;
  for (const q of bays(p)) {
    const { s0, s1, c, h, out } = q, of = out - .12, ob = of - DEEP, roof = p.eave - out * pitch, ds = doorAt(q), lh = .82, run = Math.min(2.25, h - lh - 2.3), yL = F + up / 2, fr = of - .06;
    // the recess: blue siding behind, grey siding at the ends, a white ceiling with vents, a concrete floor
    holed(f, M.deep, s0, s1, foot, roof + .1, [-1, 1].flatMap(e => [0, up].map(y => [c + e * ds - w2, c + e * ds + w2, F + y, F + y + DOOR[1]])), ob);
    for (const [s, e] of [[s0, 1], [s1, -1]]) { for (const [x, o0] of [[s + e * .14, ob], [s, -EAVE]]) { const u = at(x, foot, o0), v = at(x, foot, of), l = of - o0, hi = a => [a[0], roof - .1, a[2]], Q = [u, v, hi(v), hi(u)], U = [[0, foot], [l, foot], [l, roof - .1], [0, roof - .1]]; S.quad(M.ash, Q, U); S.quad(M.ash, [Q[1], Q[0], Q[3], Q[2]], [U[1], U[0], U[3], U[2]]); } g.box(M.gutter, s + e * .07, F - .15, of + .01, .17, roof - F + .02, .09); g.box(M.gutter, s + e * .16, F - .2, of + .09, .09, roof - F, .08); }
    S.quad(M.ceil, [at(s0, roof - .16, ob), at(s1, roof - .16, ob), at(s1, roof - .16, out), at(s0, roof - .16, out)]); for (const e of [-2.1, .4]) for (const k of [0, .24, .48]) g.box(M.black, c + e + k, roof - .175, ob + .75, .19, .02, .3); f.box(M.pad, c, foot, (ob + of + .2) / 2, s1 - s0 - .3, F - foot, DEEP + .2);
    { const low = Math.min(...[s0 + .8, s1 - .8].map(s => ground(...T.at(s, -of - .6)))); for (let y = F - .17, o = of + .36, i = 0; y > low + .08 && i < 6; y -= .17, o += .32, i++) for (const e of [-1, 1]) f.box(M.pad, c + e * (h - .8), foot, o, 1.3, y - foot, .32); }
    // the landing, one flight down from it to the path, and two up to the balconies
    f.box(M.steel, c, yL - .09, (ob + of) / 2, lh * 2, .09, DEEP); for (const e of [-1, 1]) for (const o of [ob + .15, of - .08]) g.box(M.iron, c + e * (lh - .06), F, o, .08, yL - F, .08);
    let ny = 8, yg = F; for (let i = 0; i < 3; i++) { yg = ground(...T.at(c, -(of + ny * .28))); ny = Math.max(4, Math.round((yL - yg) / .172)); } const far = of + ny * .28, rise = (yL - yg) / ny, sw = .74; flight(T.at(c, -of), T.at(c, -far), yL, yg, ny, sw); for (let i = 1; i < ny; i++) { g.box(M.tread, c, yL - rise * i - .05, of + (i - .5) * .28, sw * 2, .05, .27); g.box(M.iron, c, yL - rise * i - .1, of + i * .28 - .02, sw * 2, .1, .02); }
    for (const e of [-1, 1]) { K.bar(M.iron, at(c + e * sw, yL - .12, of), at(c + e * sw, yg + .04, far), .2); const a = at(c + e * (sw + .04), yL, of - .04); rail(at(c + e * (sw + .04), yg + rise * .8, far - .2), a); }
    S.quad(M.wall, [at(c - lh, yg - .12, far + .22), at(c + lh, yg - .12, far + .22), at(c + lh, yL, of), at(c - lh, yL, of)]);
    for (const e of [-1, 1]) {
      const a = c + e * lh, z = c + e * (lh + run), end = e < 0 ? s0 + .14 : s1 - .14, m = Math.max(5, Math.round((yB - yL) / .172)), oi = ob + .03; flight(T.at(a, -(oi + fr) / 2), T.at(z, -(oi + fr) / 2), yL, yB, m, (fr - oi) / 2); for (let i = 1; i <= m; i++) { const s = a + e * run * (i - .5) / m, y = yL + (yB - yL) * i / m - (i === m ? .002 : 0); g.box(M.tread, s, y - .05, (oi + fr) / 2, run / m + .02, .05, fr - oi); }
      for (const o of [oi, fr]) K.bar(M.iron, at(a, yL - .1, o), at(z, yB - .14, o), .2); S.quad(M.wall, [at(a, yL, ob), at(a, yL, of), at(z, yB, of), at(z, yB, ob)]); rail(at(a, yL, fr), at(z, yB, fr));
      f.box(M.slab, (z + end) / 2, yB - .2, (ob + of) / 2, Math.abs(end - z), .2, DEEP); rail(at(z, yB, fr), at(end, yB, fr)); g.box(M.iron, z + e * .06, F, fr, .1, yB - F - .18, .1); g.box(M.iron, z + e * .06, F, oi, .08, yB - F - .18, .08);
      for (const y of [F, yB]) { door(g, c + e * ds, y, ob, e < 0 && y > F ? M.dusk : M.beige); lamp(g, c + e * (ds + .85), y + 1.72, ob); stop(at(c + e * ds - w2, y, ob), at(c + e * ds + w2, y, ob), DOOR[1]); }
      if (panes) for (const y of [F, yB]) { const m = c + e * (ds - 1.35); win(g, m - .38, m + .38, y + .85, y + 2, ob + .02, { n: 1, pale: true, seed: m + y }); }
      for (const k of [.36, .72]) bushes.push([...T.at(c + e * (.75 + (h - .75) * k), -of - 1.15), .9, 1.7]);
      // behind: a balcony over a patio for each apartment, set into the house under the roof, after photos: blue at the back with a window, grey at the ends, the door in the outer end, a dark downpipe beside it
      const B = backAt(q), r = L - (c + e * B.mid), so = r - e * HB, si = r + e * HB, low = p.back, q3 = (s, y, o) => back.at(s, y, o), xz = (s, o) => { const v = back.at(s, 0, o); return [v[0], v[2]]; }, end_ = (s, d) => d > 0 ? [xz(s, 0), xz(s, -IN)] : [xz(s, -IN), xz(s, 0)], top = p.eave - .06; blue.push([r - HB, r + HB]);
      const wo = S.side(...end_(so, e)), wi = S.side(...end_(si, -e)), go = K.side(...end_(so, e)), dm = e > 0 ? DIN : IN - DIN; holed(wo, M.panel, 0, IN, foot, top, [F, yB].map(y => [dm - w2, dm + w2, y, y + DOOR[1]]), 0); wi.face(M.panel, 0, IN, foot, top);
      for (const y of [F, yB]) { door(go, dm, y, 0, M.beige); stop(go.at(dm - w2, y, 0), go.at(dm + w2, y, 0), DOOR[1]); win(rear, r - .75, r + .75, y + .78, y + .78 + 1.12, -IN, { n: 2, pale: true, seed: s0 + y }); stop(q3(r - .75, y + .7, -IN), q3(r + .75, y + .7, -IN), 1.3); lamp(rear, r - e * 1.25, y + 1.72, -IN); if (y > F) rail(q3(so, y, .03), q3(si, y, .03)); inner.push([r - .75, r + .75, y + .78, y + 1.9]); }
      back.box(M.slab, r, yB - .2, (.1 - IN) / 2, HB * 2, .2, IN + .1); back.box(M.pad, r, low - .9, (.12 - IN) / 2, HB * 2, F - low + .9, IN + .12); S.quad(M.ceil, [q3(r - HB, top, -IN), q3(r + HB, top, -IN), q3(r + HB, top, .02), q3(r - HB, top, .02)]); for (const u of [-.9, .7]) for (const k of [0, .22, .44]) rear.box(M.trim, r + u + k, top - .02, -.45, .18, .02, .32);
      for (const s of [so, si]) rear.box(M.gutter, s, low - .2, .02, .13, top - low + .2, .1); { const s = so - e * .2; K.bar(M.gutter, q3(so + e * .25, top - .02, .24), q3(so + e * .25, top - .22, .2), .09); K.bar(M.gutter, q3(so + e * .25, top - .22, .2), q3(s, top - .3, .07), .09); K.bar(M.gutter, q3(s, top - .27, .07), q3(s, low + .05, .07), .09); }
      for (const [u, wide] of [[4.6, 1.5], [6.4, .9]]) if (c + e * u > q.from + .9 && c + e * u < q.to - .9) for (const y of [F, yB]) pane(rear, L - (c + e * u), y + .9, wide, 1.1);
    }
    hose(g, c, yL + .62, ob);
  }
  // the brick between the bays, and the wall at the back
  let s = 0; for (const q of [...bays(p), { s0: L - .12 }]) { const a = Math.max(s, .12); if (q.s0 > a) f.face(M.white_, a, q.s0, foot, p.eave + .1, -EAVE); s = q.s1; }
  const cuts = [.12, ...blue.sort((a, b) => a[0] - b[0]).flat(), L - .12]; for (let i = 1; i < cuts.length; i++) holed(back, i % 2 ? M.white_ : M.deep, cuts[i - 1], cuts[i], foot, p.eave + .1, (i % 2 ? holes : inner).filter(h => h[1] > cuts[i - 1] && h[0] < cuts[i]), i % 2 ? 0 : -IN);
}
