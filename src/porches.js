// Things people keep on their balconies at the apartments. Which balcony has what is private: it lives in porches.local.json, which stays on this computer. Without it the balconies are empty.
// { "<id of the apartment>": [{ kind, s, o, y, turn, size, color }] }: `s` metres to the right of the middle of the door as seen from in front, `o` out from the wall, `turn` in radians, 0 faces out.
import * as THREE from 'three';
const LIST = import.meta.env?.DEV ? Object.values(import.meta.glob('../porches.local.json', { eager: true, import: 'default' }))[0] || {} : {};
const mats = new Map(), mat = (color, o) => { const k = color + JSON.stringify(o || ''); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: .85, side: THREE.DoubleSide, name: 'nocollide', ...o })); return mats.get(k); };

// Each piece is made round its own middle on the floor, x to the right, z out, and then put in its place.
const make = {
  // a garden chair of slats with a round, fanned back and flat arms
  chair(t, add) {
    const m = mat(t.color || '#e9e9e4', { roughness: .55 }), slat = (w, h, d, x, y, z, rx = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateZ(rz); g.rotateX(rx); g.translate(x, y, z); add(m, g); };
    for (let i = 0; i < 6; i++) slat(.54, .018, .075, 0, .36 - i * .017, .24 - .0 - (5 - i) * .0 - i * .088, .19);
    for (let i = 0; i < 7; i++) { const k = i - 3, h = .74 - k * k * .024, a = -k * .045, g = new THREE.BoxGeometry(.074, h, .018); g.translate(0, h / 2, 0); g.rotateZ(a); g.rotateX(-.36); g.translate(k * .074, .26, -.2); add(m, g); }
    slat(.56, .06, .02, 0, .52, -.31, -.36); for (const e of [-1, 1]) { slat(.12, .022, .74, e * .335, .56, -.02); slat(.022, .56, .09, e * .29, .28, .24); slat(.022, .1, .84, e * .27, .24, -.06, -.19); slat(.03, .54, .06, e * .29, .29, -.3); }
  },
  // an empty carton with its flaps open; `lie` puts it on its side with the opening forward
  carton(t, add) {
    const [w, h, d] = t.size || [.5, .4, .4], m = mat(t.color || '#b08d5e', { roughness: .95 }), dark = mat('#7d6240', { roughness: 1 }), G = [], P = (a, b, x, y, z, rx, ry, mm = m) => { const g = new THREE.PlaneGeometry(a, b); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z); G.push([mm, g]); }, q = Math.PI / 2;
    P(w, d, 0, .004, 0, -q, 0); P(w, h, 0, h / 2, d / 2); P(w, h, 0, h / 2, -d / 2); P(d, h, w / 2, h / 2, 0, 0, q); P(d, h, -w / 2, h / 2, 0, 0, q); P(w - .01, d - .01, 0, .012, 0, -q, 0, dark); for (const e of [-1, 1]) P(.09, .03, e * (w / 2 + .002), h * .7, 0, 0, q, dark);
    for (const [L, x, z, ry, a] of t.shut ? [] : [[w, 0, d / 2, 0, .75], [w, 0, -d / 2, Math.PI, .5], [d, w / 2, 0, q, .9], [d, -w / 2, 0, -q, .35]]) { const f = Math.min(w, d) * .48, g = new THREE.PlaneGeometry(L, f); g.translate(0, f / 2, 0); g.rotateX(a); g.rotateY(ry); g.translate(x, h, z); G.push([m, g]); }
    if (t.shut) { P(w, d, 0, h, 0, -q, 0); P(w, .05, 0, h + .002, 0, -q, 0, mat('#c9b083', { roughness: .4 })); }
    for (const [mm, g] of G) { if (t.lie) { g.translate(0, -h / 2, 0); g.rotateX(q); g.translate(0, d / 2, 0); } add(mm, g); }
  },
  wreath(t, add) { const g = new THREE.TorusGeometry(.17, .045, 7, 26), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = 1 + .09 * Math.sin(i * 12.9898) ; a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * (1 + .5 * Math.sin(i * 7.7))); } g.computeVertexNormals(); add(mat('#1d2a1c', { roughness: 1 }), g); },
  // tinsel wound along a railing, `size` its length
  tinsel(t, add) { const L = t.size || 2, M = ['#cfd6d2', '#b9a77c', '#6fa58f', '#e8e6de'].map(c => mat(c, { roughness: .3, metalness: .5 })); for (let i = 0, n = Math.round(L * 60); i < n; i++) { const r = k => { const v = Math.sin(i * 91.7 + k * 37.3) * 43758.5; return v - Math.floor(v); }, g = new THREE.PlaneGeometry(.05, .016); g.rotateX(r(1) * 6); g.rotateY(r(2) * 6); g.translate((i / n - .5) * L, (r(3) - .5) * .08 - .018 * Math.sin(i / n * L * 5), (r(4) - .5) * .07); add(M[i % 4], g); } }
};
const FIRM = { chair: [.7, .85, .75], carton: 0 };

export function dressPorches({ S, K, M, flats }) {
  for (const [id, things] of Object.entries(LIST)) {
    const f = flats.find(f => f.id === id)?.front; if (!f) continue; const [nx, nz] = f.out, rx = nz, rz = -nx, turn = Math.atan2(nx, nz);
    for (const t of things) {
      if (!make[t.kind]) continue; const x = f.at[0] + rx * t.s + nx * t.o, z = f.at[1] + rz * t.s + nz * t.o, y = f.y + (t.y || 0), a = turn + (t.turn || 0);
      make[t.kind](t, (m, g) => { if (t.tilt) g.rotateZ(t.tilt); g.rotateY(a); g.translate(x, y, z); K.put(m, g); });
      if (t.kind in FIRM) { const [w, h, d] = FIRM[t.kind] || t.size || [.5, .4, .4]; S.box(M.wall, x, y, z, w, t.lie ? d : h, t.lie ? h : d, a); }
    }
  }
}
