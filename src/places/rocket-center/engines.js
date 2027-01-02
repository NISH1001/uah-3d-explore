import * as THREE from 'three';
import { PAINT, METAL } from './hallmesh.js';

// The two engines in the middle hall, seen from the west, where one reads about them: the BE-3U with its large smooth bell, and the darker BE-4 under a tangle of pipes and orange cables. Shapes after public pictures of 2025.
const TAU = Math.PI * 2, D90 = Math.PI / 2, SILVER = 0xc9cdcf, STEEL = 0x9a9ea1, DARK = 0x24262a, BLACK = 0x15161a, WIRE = 0xb8481c, FOIL = [4, 0, 0, 0];
const bend = (L, n) => { const c = new THREE.CatmullRomCurve3(L.map(p => new THREE.Vector3(...p))); return Array.from({ length: n + 1 }, (_, i) => c.getPoint(i / n).toArray()); };
// measures: s to the right of somebody who stands west of it, v up from the collar, d towards him
const kit = (M, x, y, z) => { const p = ([s, v, d]) => [x - d, y + v, z + s];
  const duct = (L, r, col = SILVER, k = METAL, n = 16) => { const l = bend(L.map(p), n); M.pipe(l, r, col, k, 14); for (const i of [0, n - 1]) { const a = l[i], b = l[i + 1], e = r * .5 / Math.hypot(...a.map((v, j) => b[j] - v)); M.tube(a.map((v, j) => v - (b[j] - v) * e), a.map((v, j) => v + (b[j] - v) * e), r * 1.32, STEEL, METAL, 14); } };
  const can = (s, v0, v1, d, L, k = METAL) => M.lathe(L.map(([f, r, c = SILVER, m]) => m ? [y + v0 + (v1 - v0) * f, r, c, m] : [y + v0 + (v1 - v0) * f, r, c]), { seg: 24, k, x: x - d, z: z + s });
  return { p, duct, can, thin: (L, r, col = SILVER, k = METAL, n = 7) => M.pipe(bend(L.map(p), n), r, col, k, 5), box: (w, h, e, s, v, d, col, k = METAL, turn = 0) => M.box(e, h, w, x - d, y + v, z + s, col, k, turn) }; };
// welds as flat ridges on the bell; f goes from the rim (0) to the collar (1)
const bell = (M, x, y, z, h, prof, seams, col, seg = 48) => { const L = [[y, prof(0) - .03, STEEL], [y, prof(0) + .012, STEEL], [y + .035, prof(0) + .012, STEEL], [y + .036, prof(0), col]]; const F = [...Array.from({ length: 11 }, (_, i) => [.04 + i * .096, 0]), ...seams.flatMap(f => [[f - .001, 0], [f, .012], [f + .008, .012], [f + .009, 0]])].sort((a, b) => a[0] - b[0]); for (const [f, o] of F) L.push([y + h * f, prof(f) + o, o ? 0xd3d6d8 : col]); M.lathe(L, { seg, k: METAL, x, z, smooth: true });
  M.lathe([[y + h * .5, prof(.5) - .02], [y + .01, prof(0) - .03]].map(([v, r]) => [v, r, 0x3c3f42]), { seg, k: METAL, x, z }); };

export function be3(M, x, y, z) {
  const h = 2.9, Y = y + h, K = kit(M, x, Y, z), { duct, can, thin, box } = K; bell(M, x, y, z, h, f => 1.25 - .28 * f - .27 * f * f, [.36], 0xc3c6c9);
  // black band, the thick bright ring under the machinery, the throat
  M.lathe([[Y, .7, BLACK], [Y + .1, .7, BLACK], [Y + .11, .73, STEEL], [Y + .15, .73, STEEL], [Y + .16, .6]].map(q => q.length === 2 ? [...q, STEEL] : q), { seg: 40, k: METAL, x, z }); M.move(x, 0, z, 0, () => M.hoop(.6, .14, Y + .27, SILVER, METAL, { seg: 40, n: 12 })); M.lathe([[Y + .2, .58], [Y + .42, .42], [Y + .6, .26], [Y + .95, .24], [Y + 1, .34], [Y + 1.05, .34], [Y + 1.06, .22], [Y + 1.6, .2], [Y + 1.62, .001]].map(q => [...q, STEEL]), { seg: 24, k: METAL, x, z });
  // two wide ducts in long bends, one above the other; the bright loop that sticks out at the right
  duct([[.02, .28, .48], [0, .6, .56], [-.2, .84, .62], [-.55, .86, .6], [-.88, .72, .5], [-.95, .42, .4]], .145); duct([[.3, .66, .45], [.44, .86, .5], [.42, 1.16, .5], [.12, 1.3, .52], [-.45, 1.42, .5], [-.88, 1.47, .4], [-1.03, 1.3, .3], [-.98, .95, .26]], .088);
  duct([[.36, .42, .4], [.7, .4, .5], [1.02, .37, .4], [1.06, .36, .2], [.8, .36, .05], [.4, .38, .1]], .06, SILVER, METAL, 18); duct([[-.3, .5, -.5], [-.1, .95, -.68], [.4, 1.05, -.62], [.62, .7, -.4], [.6, .3, -.3]], .1, SILVER);
  // a pump wrapped in foil that hangs beside the ring, a can on a stalk, a second pump behind
  can(-.98, -.62, .42, .25, [[0, .001], [0, .1, STEEL, METAL], [.12, .12, STEEL, METAL], [.14, .17], [.34, .19], [.42, .14], [.5, .2], [.7, .2], [.78, .15], [.9, .19], [1, .16], [1, .001]], FOIL); can(-.66, .08, .68, .55, [[0, .001], [0, .13, STEEL], [.07, .13, STEEL], [.08, .1], [.8, .1], [.82, .13, STEEL], [.9, .13, STEEL], [1, .04], [1, .001]]);
  can(.5, .5, 1.3, -.2, [[0, .001], [0, .12], [.2, .16], [.24, .2, STEEL], [.34, .2, STEEL], [.36, .15], [.8, .14], [.9, .08], [1, .001]]);
  // valves and black boxes in the middle; the stalk that rises above everything
  for (let i = 0; i < 26; i++) { const a = i * 2.399, r = .26 + i % 5 * .07, v = .72 + i * 7 % 13 * .075; can(Math.sin(a) * r, v, v + .14 + i % 3 * .05, Math.cos(a) * r, [[0, .001], [0, .045, STEEL], [.3, .045, STEEL], [.32, .03], [.75, .03], [.78, .05, DARK], [1, .05, DARK], [1, .001, DARK]]); if (i % 3 === 0) box(.13, .1, .09, Math.sin(a) * r * 1.15, v + .06, Math.cos(a) * r * 1.15, i % 2 ? BLACK : DARK, PAINT, a); }
  can(.05, 1.55, 2.25, .1, [[0, .001], [0, .1], [.1, .1], [.12, .055], [.45, .055], [.47, .085, STEEL], [.53, .085, STEEL], [.55, .045], [.9, .045], [.92, .07, STEEL], [1, .07, STEEL], [1, .001]]); for (let i = 0; i < 5; i++) thin([[-.15 + i * .09, 1.1, .35], [-.2 + i * .1, 1.6, .3 - i * .08], [0, 1.95 - i * .05, .18], [.05, 2.08 - i * .06, .12]], .012);
  for (let i = 0; i < 34; i++) { const a = i * 2.13, r = .34 + i * 5 % 7 * .035, v = .45 + i * 11 % 19 * .055, q = (e, o, w) => [Math.sin(a + e) * (r + o), v + w, Math.cos(a + e) * (r + o)]; thin([q(0, 0, 0), q(.2, .12, .1), q(.45, .1, .28), q(.7, 0, .34)], .009 + i % 3 * .006); }
  // a loom of orange wire behind the right side, a few black ones
  for (let i = 0; i < 9; i++) thin([[.2, 1.15 - i * .02, .35], [.5, 1 - i * .015, .3], [.78, .95 - i * .04, .22 - i * .03], [.72, .68 - i * .03, .1], [.4, .6 - i * .02, .15]], .012, i % 4 === 3 ? BLACK : WIRE, PAINT);
  return { r: 1.3, h: h + 2.1 };
}
export function be4(M, x, y, z) {
  const h = 1.85, Y = y + h, K = kit(M, x, Y, z), { duct, can, thin, box } = K; bell(M, x, y, z, h, f => .95 - .2 * f - .16 * f * f, [.52, .86], 0x8d9092);
  // three flanges and the ring main
  M.lathe([[Y, .6], [Y + .02, .7, STEEL], [Y + .07, .7, STEEL], [Y + .08, .62], [Y + .17, .62], [Y + .18, .69, STEEL], [Y + .23, .69, STEEL], [Y + .25, .5], [Y + .5, .3], [Y + .7, .26], [Y + .72, .33, STEEL], [Y + .78, .33, STEEL], [Y + .8, .24], [Y + 1.9, .22], [Y + 1.92, .001]].map(q => q.length === 2 ? [...q, 0xa9adaf] : q), { seg: 40, k: METAL, x, z }); M.move(x, 0, z, 0, () => M.hoop(.56, .085, Y + .33, 0xa9adaf, METAL, { seg: 36, n: 10 }));
  for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; M.box(.03, .04, .03, x + Math.cos(a) * .665, Y + .07, z + Math.sin(a) * .665, STEEL, METAL); }
  // the tall pump in front with its bands and a row of dark slots, its neck, the elbow under it
  can(.3, .95, 1.95, .42, [[0, .001], [0, .13], [.12, .15], [.14, .22, STEEL], [.2, .22, STEEL], [.22, .19], [.4, .21], [.42, .235, STEEL], [.47, .235, STEEL], [.49, .22], [.72, .22], [.74, .245, STEEL], [.79, .245, STEEL], [.81, .2], [.94, .17], [1, .1], [1, .001]]); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; box(.02, .15, .035, .3 + Math.sin(a) * .222, 1.51, .42 + Math.cos(a) * .222, BLACK, PAINT, a); }
  duct([[.3, 1, .42], [.28, .75, .46], [.16, .55, .5], [.06, .32, .5]], .115, 0xb4b8ba); duct([[.42, .5, .4], [.7, .47, .5], [1, .45, .42], [1.08, .5, .2], [.95, .6, 0]], .1);
  // large bright tubes that climb the right side, one down the left
  duct([[.52, .72, .3], [.86, .82, .36], [1.02, 1.1, .34], [.9, 1.36, .3], [1.05, 1.62, .26], [1.1, 1.9, .16], [.86, 2.06, .02], [.55, 1.95, -.1]], .085, SILVER, METAL, 22); duct([[.45, 1.25, .1], [.74, 1.42, .2], [.8, 1.75, .12], [.56, 1.98, .08]], .065);
  duct([[-.5, 1.75, .1], [-.68, 1.5, .24], [-.7, 1.05, .3], [-.6, .7, .34], [-.4, .42, .4]], .075); duct([[-.3, .4, -.5], [-.6, .9, -.6], [-.4, 1.5, -.66], [.2, 1.7, -.6], [.5, 1.2, -.55], [.45, .5, -.45]], .13); duct([[-.75, .5, -.1], [-.88, 1, -.15], [-.72, 1.6, -.2], [-.2, 1.9, -.15]], .07);
  // the frame at the top and dark boxes of valves
  for (const [a, b] of [[[-.75, 1.95, .35], [-.1, 2.05, .4]], [[-.1, 2.05, .4], [.62, 2.02, .4]], [[-.75, 1.95, .35], [-.7, 1.9, -.5]], [[.62, 2.02, .4], [.6, 1.95, -.5]], [[-.7, 1.9, -.5], [.6, 1.95, -.5]]]) M.bar(K.p(a), K.p(b), .05, .05, DARK, PAINT);
  for (let i = 0; i < 30; i++) { const a = i * 2.399, r = .36 + i % 5 * .075, v = .55 + i * 7 % 15 * .09, s = Math.sin(a) * r, d = Math.cos(a) * r; if (d > .25 && s > .05 && s < .6) continue; if (i % 3) can(s, v, v + .18 + i % 3 * .05, d, [[0, .001], [0, .05, STEEL], [.25, .05, STEEL], [.27, .034], [.75, .034], [.77, .055, DARK], [1, .055, DARK], [1, .001, DARK]]); else box(.16, .12 + i % 4 * .02, .1, s * 1.1, v, d * 1.1, [DARK, BLACK, STEEL][i % 3 + (i % 2)], i % 2 ? PAINT : METAL, a); }
  for (let i = 0; i < 40; i++) { const a = i * 2.13, r = .42 + i * 5 % 7 * .04, v = .4 + i * 11 % 23 * .065, q = (e, o, w) => [Math.sin(a + e) * (r + o), v + w, Math.cos(a + e) * (r + o)]; thin([q(0, 0, 0), q(.18, .13, .12), q(.4, .1, .3), q(.62, 0, .36)], .009 + i % 3 * .006); }
  // cables: thick orange trunks from the frame down the left front, fraying towards the ring main; a few on the right
  for (let i = 0; i < 26; i++) { const f = (i * 7 % 13 - 6) / 6, g = (i * 5 % 11 - 5) / 5; thin([[-.72 + i % 4 * .05, 1.86 - i % 5 * .05, .3], [-.42 + f * .07, 1.62 + g * .05, .56], [-.3 + f * .07, 1.15, .58 + g * .05], [-.32 + f * .1, .7, .56 + g * .05], [-.3 + f * .42, .3 + Math.abs(g) * .14, .6 - Math.abs(f) * .12]], .015, i % 7 === 6 ? BLACK : WIRE, PAINT, 9); }
  for (let i = 0; i < 9; i++) thin([[.5 + i * .03, 1.95, .2], [.62, 1.7 - i * .04, .32], [.6 + i * .02, 1.3, .36], [.72, .95 - i * .03, .3], [.55 + i * .05, .42, .4]], .013, WIRE, PAINT, 8); for (let i = 0; i < 4; i++) box(.09, .2, .01, -.45 + i * .3, .98 - i % 2 * .3, .66, 0xb0181c, PAINT, i * .1);
  return { r: 1.02, h: h + 2.1 };
}
