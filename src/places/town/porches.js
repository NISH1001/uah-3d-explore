// Things people keep on their balconies at the apartments, made up by chance for every one of them. What really stands on a balcony is private: it lives in porches.local.json, which stays on this computer and takes the place of the made-up things there.
// { "<id of the apartment>": [{ kind, s, o, y, turn, size, color }] }: `s` metres to the right of the middle of the door as seen from in front, `o` out from the wall, `turn` in radians, 0 faces out. With `back` it stands on the balcony behind the house, `s` from its middle.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const LIST = import.meta.env?.DEV ? Object.values(import.meta.glob('../../../porches.local.json', { eager: true, import: 'default' }))[0] || {} : {};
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
  // a wooden bench on turned legs with a cushion
  bench(t, add) { const m = mat('#b07a45', { roughness: .7 }), [w, h, d] = t.size || [1, .45, .4], g = new THREE.BoxGeometry(w, .06, d); g.translate(0, h - .03, 0); add(m, g); for (const x of [-1, 1]) for (const z of [-1, 1]) { const p = [[.018, 0], [.03, .05], [.02, .1], [.034, .2], [.026, .3], [.036, h - .06]].map(q => new THREE.Vector2(...q)), l = new THREE.LatheGeometry(p, 8); l.translate(x * (w / 2 - .06), 0, z * (d / 2 - .06)); add(m, l); } const c = new THREE.SphereGeometry(.5, 14, 8); c.scale(w * .98, .13, d * .98); c.translate(0, h + .045, 0); add(mat(t.color || '#a08a70', { roughness: 1 }), c); },
  pot(t, add) { const g = new THREE.CylinderGeometry(.15, .1, .18, 14, 1, true), e = new THREE.CircleGeometry(.14, 14); g.translate(0, .09, 0); e.rotateX(-Math.PI / 2); e.translate(0, .16, 0); add(mat('#8a4a35'), g); add(mat('#2e2219', { roughness: 1 }), e); for (let i = 0; i < 9; i++) { const l = new THREE.PlaneGeometry(.035, .22); l.translate(0, .11, 0); l.rotateX(.5 + (i % 3) * .2); l.rotateY(i * 2.4); l.translate(0, .15, 0); add(mat('#3d5a2f'), l); } },
  wreath(t, add) { const g = new THREE.TorusGeometry(.17, .045, 7, 26), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = 1 + .09 * Math.sin(i * 12.9898) ; a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * (1 + .5 * Math.sin(i * 7.7))); } g.computeVertexNormals(); add(mat('#1d2a1c', { roughness: 1 }), g); },
  // tinsel wound along a railing, `size` its length
  tinsel(t, add) { const L = t.size || 2, M = ['#cfd6d2', '#b9a77c', '#6fa58f', '#e8e6de'].map(c => mat(c, { roughness: .3, metalness: .5 })); for (let i = 0, n = Math.round(L * 60); i < n; i++) { const r = k => { const v = Math.sin(i * 91.7 + k * 37.3) * 43758.5; return v - Math.floor(v); }, g = new THREE.PlaneGeometry(.05, .016); g.rotateX(r(1) * 6); g.rotateY(r(2) * 6); g.translate((i / n - .5) * L, (r(3) - .5) * .08 - .018 * Math.sin(i / n * L * 5), (r(4) - .5) * .07); add(M[i % 4], g); } }
};
// A mix of its own for every home, the same at every visit. The outer side of the front door and the inner part of the balcony behind the house are free to stand on.
const PAINT = ['#e9e9e4', '#7fa3cf', '#5d7a5a', '#b5533c', '#3f4a55', '#d8b04a', '#8a6a4a'], CUSHION = ['#a08a70', '#6f86a6', '#a65a4a', '#6d7f6a'];
function chance(flat) {
  let h = 2166136261; for (const c of flat.id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const r = () => { h = Math.imul(h ^ h >>> 15, h | 1); h ^= h + Math.imul(h ^ h >>> 7, h | 61); return ((h ^ h >>> 14) >>> 0) / 4294967296; }, any = L => L[Math.floor(r() * L.length)], g = flat.side === 'left' ? -1 : 1, out = [], wob = k => (r() - .5) * k;
  const chair = (s, o, turn, back) => ({ kind: 'chair', s, o, turn: turn + wob(.6), color: any(PAINT), back }), pot = (s, o, back) => ({ kind: 'pot', s, o, back }), box = (s, o, back) => ({ kind: 'carton', s, o, size: [.4 + r() * .2, .28 + r() * .2, .3 + r() * .12], turn: wob(1), shut: r() < .7, back }), bench = (s, o) => ({ kind: 'bench', s, o, color: any(CUSHION), back: true });
  const k = r(); if (k < .5) out.push(chair(g * .93, .45, -g * 1.4)); else if (k < .68) out.push(box(g * .95, .5)); if (r() < .5) out.push(r() < .7 ? pot(g * 1.05, 1.25) : box(g * .95, 1.18)); if (r() < .3) out.push({ kind: 'wreath', s: 0, o: .1, y: 1.5 });
  const b = r(); if (b < .4) out.push(chair(g * .45, .6, 0, true), ...(r() < .6 ? [chair(-g * .4, .6, 0, true)] : [])); else if (b < .75) out.push(bench(g * .2, .32)); if (r() < .6) out.push(pot(g * 1.4, .3, true)); if (r() < .45) out.push(box(g * 1.35, .95, true)); return out;
}
const FIRM = { chair: [.7, .85, .75], carton: 0, bench: [1, .45, .4] };

const HOMES = new Map(), sizes = t => FIRM[t.kind] || t.size || [.5, .4, .4];
// one piece in its place: `put` takes its parts, and back comes the box that makes it solid
function place(flat, t, put) {
  const f = t.back ? flat.balcony : flat.front, [nx, nz] = f.out, x = f.at[0] + nz * t.s + nx * t.o, z = f.at[1] - nx * t.s + nz * t.o, y = f.y + (t.y || 0), a = Math.atan2(nx, nz) + (t.turn || 0);
  make[t.kind](t, (m, g) => { if (t.tilt) g.rotateZ(t.tilt); g.rotateY(a); g.translate(x, y, z); put(m, g); }); if (!(t.kind in FIRM)) return null; const [w, h, d] = sizes(t); return { x, y, z, a, w, h: t.lie ? d : h, d: t.lie ? h : d };
}
export function* dressPorches({ K, flats }) {
  for (const flat of flats) {
    yield;
    const H = { flat, parts: [], firm: [], cols: HOMES.get(flat.id)?.cols || [] };      // drawn anew it is as solid as it was
    HOMES.set(flat.id, H);
    for (const t of LIST[flat.id] || chance(flat)) { if (!make[t.kind]) continue; const b = place(flat, t, (m, g) => { const L = K.parts.get(m) || [], from = L.reduce((n, q) => n + q.attributes.position.count, 0); K.put(m, g); H.parts.push([m, from, K.parts.get(m).at(-1).attributes.position.count]); }); if (b) H.firm.push(b); }
  }
}
const firm = (world, R, L) => L.map(b => world.createCollider(R.ColliderDesc.cuboid(b.w / 2, b.h / 2, b.d / 2).setTranslation(b.x, b.y + b.h / 2, b.z).setRotation({ x: 0, y: Math.sin(b.a / 2), z: 0, w: Math.cos(b.a / 2) }).setFriction(.8)));
// What a balcony of a home is part of: swapPorch() below takes pieces out of these by their number, so they have to stay as they were made.
export const porchParts = () => new Set([...HOMES.values()].flatMap(H => H.parts.map(p => p[0])));
export function firmPorches(world, R) { for (const H of HOMES.values()) H.cols = firm(world, R, H.firm); }
// While a home is open, other things (`list`, from the locked room) stand on its balcony instead of the made-up ones. Gives back what undoes it.
export function swapPorch(id, list, scene, world, R) {
  const H = HOMES.get(id), n = (v, a, b, or) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : or; if (!H || !Array.isArray(list)) return () => {};
  const L = list.slice(0, 24).filter(t => t && Object.hasOwn(make, t.kind)).map(t => ({ kind: t.kind, back: !!t.back, lie: !!t.lie, shut: !!t.shut, s: n(t.s, -4, 4, 0), o: n(t.o, 0, 3, .5), y: n(t.y, 0, 3, 0), turn: n(t.turn, -7, 7, 0), tilt: n(t.tilt, -7, 7, 0), color: /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : undefined, size: Array.isArray(t.size) ? t.size.slice(0, 3).map(v => n(v, .02, 3, .4)) : t.kind === 'tinsel' ? n(t.size, .1, 6, 2) : undefined }));
  const own = new Map(), solid = [], back = []; for (const t of L) { const b = place(H.flat, t, (m, g) => { if (g.index) g = g.toNonIndexed(); own.set(m, [...own.get(m) || [], g]); }); if (b) solid.push(b); }
  const g = new THREE.Group(); for (const [m, G] of own) { const o = new THREE.Mesh(mergeGeometries(G), m); o.castShadow = o.receiveShadow = true; g.add(o); for (const q of G) q.dispose(); } scene.add(g); const cols = firm(world, R, solid);
  const meshes = new Map(), used = new Set(H.parts.map(p => p[0])); scene.traverse(o => { if (o.isMesh && used.has(o.material) && o.parent !== g) meshes.set(o.material, o); });
  for (const [m, from, count] of H.parts) { const a = meshes.get(m)?.geometry.attributes.position; if (!a || a.count < from + count) continue; back.push([a, from * 3, a.array.slice(from * 3, (from + count) * 3)]); a.array.fill(0, from * 3, (from + count) * 3); a.needsUpdate = true; }
  for (const c of H.cols) c.setEnabled(false);
  return () => { scene.remove(g); for (const o of g.children) o.geometry.dispose(); for (const c of cols) world.removeCollider(c, false); for (const c of H.cols) c.setEnabled(true); for (const [a, at, old] of back) { a.array.set(old, at); a.needsUpdate = true; } };
}
