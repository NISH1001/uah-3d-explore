// The sitting corner in the pine grove on the east bank of the Duck Pond: three round concrete tables with curved benches, two long ones, and four plain concrete benches. Anybody can sit there, the player too.
import { nick } from '../people/nick.js';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import noise from '../render/noise.glsl.js';
import { newGrove } from '../places/campus/grove.js';
import { touch } from '../player/lite.js';

const TABLES = [[108.25, 24, .35], [106.46, 33.14, .95], [114.86, 37.81, .1]], BENCHES = [[99.6, 27.2, 1.5], [98.4, 33.9, 1.62], [104.2, 40.2, 1.95], [115.9, 28.9, 0.5], [118.6, 94.6, 1.95]], LONG = [[122.1, 37.9, 0.6], [114.6, 44.2, 1.25], [133.4, 95.4, .6]], BINS = [[123.9, 29.6], [104.6, 27.4], [132, 92.6]];      // x, z and which way it faces. The round tables stand where the paved patches already were, the rest straight on the pine needles
export { BINS };
const PAD = 1.95, RIM = .62, SEAT = 1, IN = .83, OUT = 1.16, HALF = .52, HIP = .03, BACK = .43, BL = 1.85, BT = .5, TL = 1.85, SIDE = .78;
const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), pick = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ring = (x, z, r, n = 24) => { const p = Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, z + Math.sin(i / n * 6.2832) * r]); return { pts: p }; };
// A point beside a bench: a to the right, b behind it.
const beside = ([x, z, h], a, b) => [x + Math.cos(h) * a + Math.sin(h) * b, z - Math.sin(h) * a + Math.cos(h) * b];

// A seat at a table with a bench in front of it: sit down with your back to the table, then turn round on the bench, legs lifted over it, and put them under the table. So nobody walks through the bench.
// at: the seat, h: the way you look in the end. sit(q) says how far you sit, 0 to 1, and how far the legs are lifted.
const LAP = { arm: .27, fore: .86, in: .28, lean: 0 }, TOP = { arm: .72, fore: .74, in: .12, lean: -.13 };
export function over(P, at, h) {
  const f = [Math.sin(h), Math.cos(h)], out = d => [at[0] + f[0] * d, at[1] + f[1] * d], side = (P.x - at[0]) * Math.cos(h) - (P.z - at[1]) * Math.sin(h) > .05 ? -1 : 1, part = q => [Math.min(1, q / .45), sm((q - .45) / .55)];
  return { over: true, by: out(.97), in: [out(BACK)], at, h, hands: TOP, along(q, o) { const [a, b] = part(q), d = BACK * (1 - Math.sin(1.5 * a) / Math.sin(1.5)); [o.x, o.z] = out(d); o.h = h + side * Math.PI * (1 - b); return o; },
    pose(q) { const [a, b] = part(q), k = sm(b * 2.2), o = { s: a, kick: Math.sin(Math.PI * b) }; for (const n in TOP) o[n] = LAP[n] + (TOP[n] - LAP[n]) * k; return o; } };
}
// How somebody on a seat sits, q from 0 to 1: how far down, and what sit() has to know.
export const seated = (S, q) => S.pose ? S.pose(q) : { s: q, ...S.hands };

// Before the ground is made: the old asphalt patches become lawn again, with a pad in the middle. No grass grows on the pads.
export function newPicnic(world) {
  newGrove(world); world.cleared = [...(world.cleared || []), ...[...TABLES, [98.75, 21.25], [106.16, 13.61]].map(([x, z]) => ring(x, z, 3.2))];
  world.paved = [...(world.paved || []), ...TABLES.map(([x, z]) => ring(x, z, PAD))];
}

const stuff = (color, code, o) => { const m = new THREE.MeshStandardMaterial({ color, ...o }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec2 vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vH=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;varying vec2 vH;${noise}`).replace('#include <color_fragment>', code); }; m.customProgramCacheKey = () => 'picnic' + code; return m; };
const looks = () => ({
  // cast concrete: blotches, fine sand, small air holes, rain streaks down the sides, darker and a little green near the ground. vH.y is the height above the pad.
  stone: stuff(0x9d978a, 'vec2 q=vP.xz+vP.y*vec2(.7,-.7);float n=fbm(q*2.3),f=clamp(1.-fwidth(q.x)*40.,0.,1.),low=smoothstep(.34,0.,vH.y),run=vn(vec2(vH.x*16.,vP.y*1.3));diffuseColor.rgb*=.74+.36*n+.12*(vn(q*70.)-.5)*f-.1*run*step(vH.x,90.);diffuseColor.rgb*=1.-.28*f*smoothstep(.84,.95,vn(q*74.+9.));diffuseColor.rgb*=1.-.3*low;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.19,.09),.22*low*smoothstep(.4,.7,fbm(q*3.1+5.)));', { roughness: .93 }),
  // painted steel
  iron: new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: .5, metalness: .4 }) });

export class Picnic {
  constructor(terrain, scene) {
    this.terrain = terrain; this.group = new THREE.Group(); this.places = []; this.seats = []; this.t = 0; const parts = { stone: [], iron: [] }, add = (k, g) => parts[k].push(g), M = looks(), N = touch ? 28 : 44;
    // A pad is level: as high as the lawn at its highest edge, and sunk in everywhere else.
    const level = pts => Math.max(...pts.map(([x, z]) => terrain.heightAt(x, z))) + .025;
    // Heights above the pad go into uv.y, and the way round into uv.x for the rain streaks; flat tops have none.
    const cast = (g, x, y, z) => { g = toCreasedNormals(g.index ? g.toNonIndexed() : g, .6); const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i); u[i * 2] = Math.abs(n.getY(i)) > .7 ? 99 : Math.abs(n.getX(i)) > Math.abs(n.getZ(i)) ? Z : X; u[i * 2 + 1] = p.getY(i); } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); add('stone', g.translate(x, y, z)); };
    TABLES.forEach(([x, z, a], i) => {
      const y = level([[x, z], ...ring(x, z, PAD).pts]), lathe = p => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), N), P = { kind: 'table', x, z, y, r: OUT, seats: [], cool: 4 }; this.places.push(P);
      cast(lathe([[0, -.4], [PAD, -.4], [PAD, -.018], [PAD - .018, 0], [0, 0]]), x, y, z);
      cast(lathe([[.35, 0], [.35, .05], [.3, .085], [.17, .17], [.145, .32], [.15, .5], [.23, .64], [.36, .69], [RIM - .045, .7], [RIM, .72], [RIM, .765], [RIM - .018, .78], [0, .78]]), x, y, z);
      for (let k = 0; k < 4; k++) {
        const m = a + k * Math.PI / 2, s = new THREE.Shape(); s.absarc(0, 0, OUT - .015, -HALF, HALF, false); s.absarc(0, 0, IN + .015, HALF, -HALF, true);
        const arc = new THREE.ExtrudeGeometry(s, { depth: .07, bevelThickness: .015, bevelSize: .015, bevelSegments: 2, curveSegments: touch ? 7 : 12 }); arc.rotateX(-Math.PI / 2); arc.translate(0, .375, 0); arc.rotateY(-m); cast(arc, x, y, z);
        for (const e of [-.33, .33]) { const leg = new THREE.CylinderGeometry(.125, .15, .37, 4, 1).rotateY(Math.PI / 4); leg.scale(1.25, 1, .62); leg.translate((IN + OUT) / 2, .18, 0); leg.rotateY(-(m + e)); cast(leg, x, y, z); }
        this.seat(P, k, m);
      }
    });
    // Straight on the needles: benches of one thick slab on two legs, and long tables with a slab to sit on along either side.
    const flatCast = (w, h, d, x, y, z, P, legs) => { const g = new THREE.BoxGeometry(w, h, d); if (legs) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setZ(i, p.getZ(i) * legs); g.computeVertexNormals(); } cast(g.translate(x, y, z).rotateY(P.h), P.x, P.y, P.z); };
    BENCHES.forEach(b => {
      const [x, z, h] = b, y = Math.max(...[-.7, .7].map(u => terrain.heightAt(...beside(b, u, 0)))), P = { kind: 'bench', x, z, y, h, b, r: 1.05, seats: [], cool: 4 }; this.places.push(P);
      flatCast(BL, .115, BT, 0, .4025, 0, P); for (const e of [-.62, .62]) { flatCast(.17, .55, .34, e, .075, 0, P, 1.18); flatCast(.24, .06, .42, e, .325, 0, P); }
      for (const k of [-1, 1]) this.seat(P, k);
    });
    LONG.forEach(b => {
      const [x, z, h] = b, y = Math.max(...[-.7, .7].map(u => terrain.heightAt(...beside(b, u, 0)))), P = { kind: 'table', long: true, x, z, y, h, b, r: 1.3, seats: [], cool: 4 }; this.places.push(P);
      flatCast(TL, .1, .76, 0, .73, 0, P); for (const s of [-1, 1]) flatCast(TL, .1, .34, 0, .41, s * SIDE, P);
      for (const e of [-.62, .62]) { flatCast(.16, .9, .3, e, .24, 0, P, 1.5); flatCast(.15, .11, SIDE * 2 + .22, e, .305, 0, P); for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(.15, .1, .74); g.rotateX(s * -.72).translate(e, .52, s * .28); cast(g.rotateY(h), x, y, z); } }
      for (let k = 0; k < 4; k++) this.seat(P, k);
    });
    // litter bins: flat black bars round a can, flaring at the top
    BINS.forEach(([x, z]) => { const y = terrain.heightAt(x, z), g = []; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.2832, up = new THREE.BoxGeometry(.045, .74, .012).translate(0, .45, .29), out = new THREE.BoxGeometry(.045, .17, .012).rotateX(.55).translate(0, .885, .333); g.push(up.rotateY(a), out.rotateY(a)); }
      for (const [r, yy, t] of [[.29, .1, .02], [.285, .5, .012], [.29, .8, .014], [.378, .955, .016]]) g.push(new THREE.TorusGeometry(r, t, 5, touch ? 14 : 24).rotateX(Math.PI / 2).translate(0, yy, 0)); g.push(new THREE.CylinderGeometry(.262, .25, .74, touch ? 12 : 20, 1, true).translate(0, .45, 0), new THREE.CylinderGeometry(.262, .262, .01, 16).translate(0, .8, 0), new THREE.CylinderGeometry(.09, .13, .14, 10).translate(0, .03, 0)); for (const q of g) add('iron', q.translate(x, y, z).toNonIndexed()); });
    for (const k in parts) { const L = parts[k].map(g => { for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); return g; }), m = new THREE.Mesh(mergeGeometries(L), M[k]); m.name = 'Picnic ' + k; m.castShadow = m.receiveShadow = true; this.group.add(m); }
    scene.add(this.group); terrain.padAt = (x, z) => this.pad(x, z); terrain.block = (x, z) => this.hit(x, z);
  }
  // One place to sit. `by` is where to walk to, `in` the way from there to the seat, along(c) where somebody is between standing, 0, and sitting, 1. At a table see over().
  seat(P, k, m) {
    let S; if (P.long) {      // in from the open end, along the slab
      const u = k % 2 ? -.44 : .44, v = k < 2 ? SIDE : -SIDE; S = over(P, beside(P.b, u, v), k < 2 ? P.h : P.h + Math.PI);
    } else if (P.kind === 'table') {
      S = over(P, [P.x + Math.cos(m) * SEAT, P.z + Math.sin(m) * SEAT], Math.atan2(Math.cos(m), Math.sin(m)));
    } else {
      const u = k * .42, stand = beside(P.b, u, HIP - BACK), at = beside(P.b, u, HIP), h = P.h; S = { by: beside(P.b, u, -1.25), in: [stand], at, h, hands: { arm: .27, fore: .86, in: .28 }, along(c, o) { const t = Math.sin(1.5 * c) / Math.sin(1.5); o.x = stand[0] + (at[0] - stand[0]) * t; o.z = stand[1] + (at[1] - stand[1]) * t; o.h = h; return o; } };      // the feet stay where they are and the hips go back
    }
    Object.assign(S, { bench: P, k, y: P.y, x: S.at[0], z: S.at[1], side: P.kind === 'table' ? 1 : k }); P.seats.push(S); this.seats.push(S);
  }
  // How high the pad is here, or undefined beside the pads.
  pad(x, z) { if (x < 80 || x > 122 || z < 18 || z > 56) return; for (const P of this.places) if (P.kind === 'table' && !P.long) { const a = x - P.x, b = z - P.z; if (a * a + b * b < PAD * PAD) return P.y; } }
  // Too close to the furniture to stand here.
  hit(x, z) { if (x < 80 || x > 130 || z < 12 || z > 56) return false; return BINS.some(b => Math.hypot(b[0] - x, b[1] - z) < .7) || this.places.some(P => { const a = x - P.x, b = z - P.z; if (P.kind === 'table' && !P.long) return a * a + b * b < 1.52 ** 2; const c = Math.cos(P.h), s = Math.sin(P.h); return Math.abs(a * c - b * s) < (P.long ? 1.2 : 1.28) && Math.abs(a * s + b * c) < (P.long ? 1.3 : .6); }); }
  solid(physics) {
    const W = physics.world, C = RAPIER.ColliderDesc, box = (x, y, z, w, h, d, r) => W.createCollider(C.cuboid(w / 2, h / 2, d / 2).setTranslation(x, y, z).setRotation({ x: 0, y: Math.sin(r / 2), z: 0, w: Math.cos(r / 2) }).setFriction(.8));
    for (const [x, z] of BINS) W.createCollider(C.cylinder(.48, .34).setTranslation(x, this.terrain.heightAt(x, z) + .48, z));
    for (const P of this.places) if (P.long) { box(P.x, P.y + .29, P.z, TL, .98, .76, P.h); for (const s of [-1, 1]) { const q = beside(P.b, 0, s * SIDE); box(q[0], P.y + .13, q[1], TL, .66, .34, P.h); } } else if (P.kind === 'table') { W.createCollider(C.cylinder(.2, PAD).setTranslation(P.x, P.y - .2, P.z)); W.createCollider(C.cylinder(.39, RIM).setTranslation(P.x, P.y + .39, P.z)); TABLES.filter(t => t[0] === P.x).forEach(t => { for (let k = 0; k < 4; k++) for (const e of [-.26, .26]) { const a = t[2] + k * Math.PI / 2 + e, r = (IN + OUT) / 2; box(P.x + Math.cos(a) * r, P.y + .25, P.z + Math.sin(a) * r, OUT - IN, .5, .56, -a); } }); }
    else box(P.x, P.y + .13, P.z, BL, .66, BT, P.h);
  }

  // ---- who sits where
  // Somebody still on the way does not keep the player from sitting down; they take another seat.
  taken(s, me) { return this.guests?.has(s) || this.company?.bench === s && me !== this.company || this.errands?.everyone.some(q => q !== me && q.on && (q.errand?.bench === s || q.errand?.chair === s || me && (q.goal?.seat === s || q.visit?.seat === s))); }
  free(P, me) { return P.seats.filter(s => !this.taken(s, me)); }
  // For the player: the free seat you look at.
  actions(p) {
    if (p.x < 78 || p.x > 132 || p.z < 10 || p.z > 58) return null; let b = null, m = 2.3; for (const s of this.seats) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d > 2.1) continue; const e = d + this.look(s) * .45; if (e < m && !this.taken(s)) { m = e; b = s; } }
    return b && { title: b.bench.kind === 'table' ? 'Table' : 'Bench', at: { x: b.x, y: b.y + .5, z: b.z }, r: .5, actions: [{ label: 'Sit down', run: () => this.company.take(b) }] };
  }
  look(s) { const P = this.company.player; return Math.abs(turn(P.yaw, Math.atan2(P.pos.x - s.x, P.pos.z - s.z))); }
  // The way to `by` for somebody who comes from there: round the furniture, not through it.
  round(from, s) {
    const [x, z] = s.by, P = s.bench, a0 = Math.atan2(from.z - P.z, from.x - P.x), a1 = Math.atan2(z - P.z, x - P.x), d = turn(a0, a1), R = P.near ?? (P.kind === 'table' ? 2.1 : 1.9), out = [], n = Math.floor(Math.abs(d) / .7); if (Math.hypot(from.x - P.x, from.z - P.z) < R) return out; for (let i = 1; i <= n; i++) { const a = a0 + d * i / (n + 1); out.push([P.x + Math.cos(a) * R, P.z + Math.sin(a) * R]); } return out;
  }
  // And away again, towards the paths.
  off(p, s) { const J = p.crowd.join(...s.by); return this.round(J, s).reverse(); }
  // A seat for somebody else: with the player if the player sits, otherwise near whoever asked. `kind` may ask for a bench or a table.
  find(me, kind, at, far = 1e9) {
    const c = this.company?.bench; if (c && (!kind || c.bench.kind === kind) && flat(c, at) < far) { const L = this.free(c.bench, me); if (L.length) return c.bench.kind === 'table' ? L.find(s => Math.abs(s.k - c.k) === 2) || L[0] : L[0]; }
    const L = this.places.filter(P => (!kind || P.kind === kind) && flat(P, at) < far).map(P => ({ P, f: this.free(P, me) })).filter(e => e.f.length).sort((a, b) => flat(a.P, at) - flat(b.P, at) + (b.f.length > 1) * 40 - (a.f.length > 1) * 40); return L.length ? L[0].f.sort((a, b) => flat(a, me.pos) - flat(b, me.pos))[0] : null;
  }

  // ---- people on their own. Now and then somebody out walking comes here to sit, alone with a phone or with somebody else.
  goal(p, s) { const J = p.crowd.join(...s.by); return { k: 'bench', seat: s, x: s.by[0], z: s.by[1], via: [[J.x, J.z], ...this.round(J, s)] }; }
  visit(p) {
    const C = p.crowd, able = q => q.on && !q.errand && !q.hidden && !q.jog && !q.haunt && !q.para && !q.atlas && !q.owner && !q.car && !q.group && !q.crossing && !q.talking; if (!able(p) || p.pos.x < -40) return null;
    const here = C.list.filter(q => q.on && (q.errand?.bench || q.goal?.k === 'bench')).length, near = flat(this.company?.player.pos || p.pos, this.places[1]) < 130; if (here > 5 || Math.random() > (near ? .3 : .13)) return null;
    const P = pick(this.places), L = this.free(P, p); if (!L.length) return null; const s = pick(L), rest = L.filter(q => q !== s);
    if (Math.random() < .6) for (const q of C.list.filter(q => q !== p && able(q) && !q.act && q.goal?.k !== 'bench' && q.goal?.k !== 'inside' && flat(q.pos, p.pos) < 90 && !q.route[0]?.cross && C.safe(q.pos, C.join(q.pos.x, q.pos.z))).slice(0, P.kind === 'table' && Math.random() < .35 ? 2 : 1)) { const t = rest.pop(); if (!t) break; q.visit = this.goal(q, t); q.from = null; q.route = []; q.out = []; q.decide(); }
    return this.goal(p, s);
  }
  arrive(p, s) { if (this.taken(s, p)) s = this.free(s.bench, p)[0]; if (!s) return p.decide(); this.errands.take(p).sit(s, rnd(80, 220)); }
  // Somebody is here from the start, so that the corner is not empty when you first come by.
  seed() {
    const C = this.errands.people, put = (p, s, t) => { if (!p || this.taken(s, p)) return; const E = this.errands.take(p); E.sit(s, t); E.in_ = []; E.s = 1; p.h = s.h; p.pos.set(s.x, s.y, s.z); }, ok = p => p && !p.errand && !p.hidden && !p.jog && !p.staff; const F = C.list.filter(p => /^friend_(red|black)$/.test(p.kind) && ok(p)), w = C.list.slice(C.cast.length).find(ok);
    put(F[0], this.places[0].seats[0], rnd(150, 260)); put(F[1], this.places[0].seats[2], rnd(150, 260)); put(w, this.places[4].seats[1], rnd(160, 300));
  }
  // Those who sit together talk, with the same short conversations as people who meet on a path.
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = .5; const C = this.errands.people; for (const P of this.places) {
      const L = this.errands.everyone.filter(q => q.on && q.errand?.bench?.bench === P && q.errand.kind === 'sit' && q.errand.s === 1); if (L.length < 2 || L.some(q => q.group || q.talking || q.calling || q.thinks)) { if (L.some(q => q.group)) P.cool = rnd(5, 14); continue; } if ((P.cool -= .5) > 0) continue;
      const g = { who: L.slice(0, 4), x: P.x, z: P.z, r: 0, a: 0, t: 0, end: 30, say: 1, sat: true }; for (const q of g.who) q.group = g; C.groups.push(g); C.chats = (C.chats || 0) + 1; P.cool = rnd(5, 14);
    }
  }
  // For doing(): where somebody sits and with whom.
  tell(p) { const E = p.errand, P = E.bench.bench, c = this.company?.bench?.bench === P, L = this.errands.everyone.filter(q => q !== p && q.errand?.bench?.bench === P && q.errand.s > .5).map(nick); if (c) L.unshift('the visitor'); return `sitting ${P.kind === 'table' ? 'at a concrete table under the pines' : 'on a concrete bench'} by the Duck Pond${L.length ? `, together with ${L.join(' and ')}` : p.ph > .5 ? ', looking at your phone' : ', looking at the water'}`; }
}
