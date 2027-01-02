// Luna J., who stands beside the door of the Saturn V hall and offers a tour. Whoever does not speak to her has the hall as it was: she only looks up and waves.
// Her model is made by tools/build_luna.py. She is fetched and let go by src/places/rocket-center/lunagate.js; the course of the tour is src/places/rocket-center/lunatour.js, her words src/places/rocket-center/lunalines.js.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { loadModel } from '../../core/models.js';
import { Rig } from '../../people/character.js';
import { card } from '../../people/people.js';
import { contact } from './moonrocket.js';
import { at, back, FLOOR, LEN, T0, T1 } from './davidson.js';
import { NETS } from './visitornets.js';
import { patchPicture } from './lunapatches.js';
import { Tour, pages } from './lunatour.js';
import { TOUR, SAY, ASK } from './lunalines.js';

const HEARD = 14, CLOSE = .8, BESIDE = .6;      // metres: who is silent while she speaks; how near she comes to the one she leads. Radians: how far beside one's own figure she is seen
const TALL = 1.5, SIZE = TALL / 1.75, PACE = 1.4, turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), ease = (r, dt) => 1 - Math.exp(-r * dt), lim = (x, a, b) => Math.max(a, Math.min(b, x)), face = (x, z, a, b) => Math.atan2(x - a, z - b), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rnd = (a, b) => a + Math.random() * (b - a);
const inHall = p => { const [s, t] = back(p.x, p.z); return s > .3 && s < LEN - .2 && t > T0 && t < T1 && Math.abs(p.y - FLOOR) < 1.8; };

// ---- the ways of the hall: the nodes and corners the visitors use as well, `w`: metres free on both sides
const N = NETS.hall, LINKS = {}; for (const [a, b, L] of N.links) { const P = [[...N.nodes[a], .6], ...L]; (LINKS[a] ||= []).push([b, P.slice(1)]); (LINKS[b] ||= []).push([a, P.slice(0, -1).reverse()]); }
function way(a, b) {
  const D = { [a]: 0 }, from = {}, open = [a], done = new Set(); while (open.length) { open.sort((p, q) => D[q] - D[p]); const n = open.pop(); if (done.has(n)) continue; done.add(n); if (n === b) break; for (const [m, P] of LINKS[n]) { let [x, z] = N.nodes[n], d = D[n]; for (const p of P) { d += Math.hypot(p[0] - x, p[1] - z); [x, z] = p; } if (d < (D[m] ?? 1e9)) { D[m] = d; from[m] = [n, P]; open.push(m); } } }
  const out = []; for (let n = b; n !== a; n = from[n][0]) out.unshift(...from[n][1]); return out.map(([x, z, w = .6]) => ({ x, z, w }));
}
const spot = n => ({ x: N.nodes[n][0], z: N.nodes[n][1], w: .6 });

export class Luna {
  constructor(hub, home, look) {
    Object.assign(this, { hub, on: true, hidden: true, v: 0, phase: 0, lookY: 0, lookX: 0, wave: 0, talk: 0, smile: .2, blink: 0, wink: 2, seed: rnd(0, 9), waved: false, met: false, path: [], k: 0, side: 0, pts: [], ride: 0 });
    this.home = { x: home[0], z: home[1], w: .5 }; this.pos = new THREE.Vector3(home[0], FLOOR, home[1]); this.h = this.rest = face(...home, ...look); this.g = new THREE.Group(); this.g.visible = false;
    this.tour = new Tour(TOUR, SAY, { say: (t, s) => this.say(t, s), go: i => this.goTo(i), lead: i => this.take(i), loose: () => this.loose(), home: () => this.goHome(), turn: i => { this.show = { i, left: 2.6, yaw: null }; } }); this.touched = e => { const s = this.finger; if (e.type === 'pointerdown') this.finger = { x: e.clientX, y: e.clientY, t: e.timeStamp }; else if (s && this.led && this.hub.touch && e.timeStamp - s.t < 350 && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 12) this.tour.took(); }; /* a tap on the ground, not looking round */
  }
  // ---- coming and going
  async load(job) {
    const { hub } = this, R = hub.renderer, less = !!hub.touch, root = await job.wait(loadModel('people/luna')); this.root = root; this.tex = []; const pic = async (n, data) => { const b = await job.wait(fetch(`models/people/luna_${n}.webp`).then(r => { if (!r.ok) throw new Error(`luna_${n}: ${r.status}`); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }))), t = new THREE.Texture(b); this.tex.push(t); t.flipY = false; if (!data) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; await job.draw(() => R.initTexture(t)); return t; };
    const skin = await pic(less ? 'skin_s' : 'skin'), hair = await pic(less ? 'hair_s' : 'hair'), suit = await pic('suit_s'), fold = await pic('fold_s', true), patch = new THREE.CanvasTexture(patchPicture(less ? .5 : 1)); patch.flipY = false; patch.colorSpace = THREE.SRGBColorSpace; patch.anisotropy = 4; this.tex.push(patch); await job.draw(() => R.initTexture(patch));
    const M = (o, n) => Object.assign(new THREE.MeshStandardMaterial(o), { name: 'Luna ' + n }), mats = { Skin: M({ map: skin, roughness: .56 }, 'skin'), Eyes: M({ map: skin, roughness: .12 }, 'eyes'), Hair: M({ map: hair, vertexColors: true, roughness: .58, alphaTest: .32, side: THREE.DoubleSide }, 'hair'), Lash: M({ map: hair, roughness: .9, alphaTest: .25, side: THREE.DoubleSide }, 'lashes'), Suit: M({ map: suit, normalMap: fold, normalScale: new THREE.Vector2(1, -1), roughness: .86 }, 'suit'), Kit: M({ vertexColors: true, roughness: .42 }, 'kit'), Patches: M({ map: patch, alphaTest: .5, roughness: .8 }, 'patches') }; this.mats = mats;
    mats.Hair.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= vColor.g; reflectedLight.indirectSpecular *= vColor.g;'); }; mats.Hair.customProgramCacheKey = () => 'luna hair';      // no shine deep in the hair
   
    this.meshes = []; const ball = new THREE.Sphere(new THREE.Vector3(0, TALL / 2, 0), 1.1); root.traverse(o => { if (!o.isMesh) return; const m = mats[o.name.split(/[._]/)[0]]; if (!m) return; o.material = m; o.castShadow = o.receiveShadow = false; o.boundingSphere = ball.clone(); o.geometry.boundingSphere = ball.clone(); o.userData.whole = true; this.meshes.push(o); }); await job.rest(); if (less) this.thin(this.meshes.find(o => o.name === 'Hair')); await job.rest();
    this.faces = this.meshes.filter(o => o.morphTargetDictionary); this.rig = new Rig(root); this.g.add(root); this.tag = card('Luna J.'); this.tag.position.y = TALL + .14; this.shade = contact([[0, 0, .42, .38, 0, .34], [0, -.03, .22, .23, 0, .42]], .012); this.g.add(this.tag, this.shade); this.put(); hub.scene.add(this.g); this.pose(0, 0);
    await job.draw(() => R.initTexture(this.tag.material.map)); await hub.settle(job, this.meshes); await job.each([...this.meshes, this.tag], o => hub.dot(o));
    const P = hub.physics, w = P.world; this.body = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(this.pos.x, this.pos.y, this.pos.z)); this.col = w.createCollider(RAPIER.ColliderDesc.capsule(.52 * SIZE, .22).setTranslation(0, .85 * SIZE, 0), this.body).handle; P.folk.set(this.col, this); this.guard = () => this.slow(); hub.guide.pause = this.guard; hub.guide.touring = this.touring = () => this.tour.state === 'lead' || this.tour.state === 'tell' && !this.tour.off; /* hands off, but there: src/core/idle.js */ for (const k of ['pointerdown', 'pointerup']) R.domElement.addEventListener(k, this.touched, true); (hub.people.guests ||= new Set()).add(this); this.ready = true;
  }
  // phones: three strips of hair in five
  thin(o) {
    const g = o.geometry, I = g.index.array, to = new Uint32Array(g.attributes.position.count).map((_, i) => i), top = i => { while (to[i] !== i) i = to[i] = to[to[i]]; return i; }; for (let t = 0; t < I.length; t += 3) { const a = top(I[t]); to[top(I[t + 1])] = a; to[top(I[t + 2])] = a; }
    const L = []; for (let t = 0; t < I.length; t += 3) if ((top(I[t]) * 2654435761 >>> 0) % 5 < 3) L.push(I[t], I[t + 1], I[t + 2]); g.setIndex(L);
  }
  free() {
    const { hub } = this; this.ready = false; this.calm(false); if (this.led) { const G = hub.guide, t = this.led; this.led = null; if (G.to === t) G.stop(); } if (hub.guide.pause === this.guard) hub.guide.pause = hub.guide.touring = null; for (const k of ['pointerdown', 'pointerup']) hub.renderer.domElement.removeEventListener(k, this.touched, true); hub.people.guests?.delete(this); if (hub.acts.on && hub.acts.now?.luna) hub.acts.close();
    if (this.body) { hub.physics.folk.delete(this.col); hub.physics.world.removeRigidBody(this.body); this.body = null; } this.hush(); if (this.tag) { this.g.remove(this.tag); this.tag.material.map.dispose(); this.tag.material.dispose(); } /* all name tags of the game share one shape: it stays */ hub.drop(this.g); if (this.root && !this.g.children.length) hub.drop(this.root); for (const o of this.meshes || []) o.skeleton?.dispose(); for (const m of Object.values(this.mats || {})) m.dispose(); for (const t of this.tex || []) { t.dispose(); t.version = 0; /* src/render/asleep.js may still know it: it is not to be sent again */ t.image?.close?.(); }
  }
  // ---- words
  // a tour goes on, and she is the one to ask, not the plaques
  get leads() { return this.tour.on && dist(this.hub.player.pos, this.pos) < 9; }
  hush() { const b = this.bubble; if (!b) return; this.g.remove(b); b.material.map.dispose(); b.material.dispose(); this.bubble = null; }
  say(text, s) { this.hush(); this.bubble = card(text, true); this.bubble.position.y = TALL + .32; this.g.add(this.bubble); this.talk = Math.max(.8, s - .7); this.left = s; }
  tell(list) { this.own = pages(list); this.t = 0; }
  // While she speaks, and on the way between two stops, nobody near her talks over her (`still_`: src/people/people.js).
  calm(on) { const near = new Set(on ? this.others().filter(p => dist(p.pos, this.pos) < HEARD) : []); for (const p of this.silent || []) if (!near.has(p)) p.still_ = false; for (const p of near) p.still_ = true; this.silent = near; }
  // What O offers close to her. Nothing of it opens by itself.
  offer(p) {
    if (!this.ready || this.hidden || Math.abs(p.y - this.pos.y) > 1.5 || this.hub.player.mode !== 'walk') return null; const d = dist(p, this.pos); if (d > (this.tour.state === 'paused' ? 5.5 : 2.7) || this.hub.acts.off(this.pos) > (this.tour.on ? 2.2 : 1.15) || this.tour.state === 'lead' && this.led) return null;
    return { who: true, luna: true, title: 'Luna J.', hint: 'talk to Luna J.', at: { x: this.pos.x, y: this.pos.y + 1.15, z: this.pos.z }, r: .35, actions: [{ label: 'Talk to Luna J.', run: () => this.greet() }] };
  }
  greet() {
    const T = this.tour, A = this.hub.acts, ask = { label: 'Ask something', more: () => ({ title: 'Ask Luna', actions: ASK.map(([q, a]) => ({ label: q, run: () => this.tell(a) })) }) }, menu = actions => A.open({ luna: true, who: true, title: 'Luna J.', at: { x: this.pos.x, y: this.pos.y + 1.15, z: this.pos.z }, r: .35, actions });
    if (T.on) { const here = T.told || T.state === 'tell', last = here && T.i + 1 >= TOUR.length; return menu([{ label: here ? last ? 'That was the last stop' : `Go on to ${TOUR[T.i + 1].name}` : `Go on with ${TOUR[T.i].name}`, run: () => T.next() }, ask, { label: 'End the tour', run: () => T.end() }]); }
    if (this.hub.player.third) this.show = { i: -1, left: 2, yaw: null }; /* else one's own figure stands before her */ this.wave = 0; this.say(this.met ? SAY.again[0] : SAY.hello[0], 5); this.met = true; menu([{ label: 'Take the tour', run: () => { this.own = null; T.start(); } }, ask, { label: 'Just looking around', run: () => this.tell(SAY.free) }]);
  }
  // ---- where to
  // A way from where she stands: straight to the furthest corner nothing stands before, and on from there.
  route(to, end) {
    const L = way(this.node(), to); L.unshift(spot(this.node())); let i = Math.min(L.length - 1, 3); while (i > 0 && !this.straight(this.pos, L[i])) i--; this.path = this.round([...L.slice(i), ...(end ? [end] : [])]); this.goal = to; this.k = 0; this.side = 0; this.stood = 0; this.there = false;
  }
  // Whoever she leads stands right on the way she takes from a stop: she goes round them, where there is room.
  round(L) {
    const P = this.hub.player.pos, off = (a, b) => { const x = b.x - a.x, z = b.z - a.z, k = lim(((P.x - a.x) * x + (P.z - a.z) * z) / (x * x + z * z || 1), 0, 1); return Math.hypot(a.x + x * k - P.x, a.z + z * k - P.z); }; if (dist(P, this.pos) > 4 || L.length < 2) return L;
    const from = { x: this.pos.x, z: this.pos.z }, j = dist(L[0], P) < 1 ? 1 : 0, to = L[j]; if (this.straight(from, to, .27) && off(from, to) > .8) return L.slice(j); let best = null, m = 1e9;
    for (const r of [1, 1.3, 1.7]) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, q = { x: P.x + Math.cos(a) * r, z: P.z + Math.sin(a) * r, w: .35 }, d = dist(from, q) + dist(q, to); if (d >= m || off(from, q) < Math.min(.8, dist(from, P) - .02) || off(q, to) < .8 || !this.straight(from, q, .27) || !this.straight(q, to, .27)) continue; m = d; best = q; } return best ? [best, ...L.slice(j)] : L;
  }
  node() { let b = 'pass', m = 1e9; for (const n in N.nodes) { const p = spot(n), d = dist(p, this.pos); if (d < m && inHall({ ...p, y: FLOOR })) { m = d; b = n; } } return b; }
  // nothing solid on the straight line, half a metre free on both sides
  straight(a, b, r = .32) { const d = Math.hypot(b.x - a.x, b.z - a.z); if (d < .05) return true; const w = this.hub.physics.world, hit = w.castShape({ x: a.x, y: FLOOR + 1.2, z: a.z }, { x: 0, y: 0, z: 0, w: 1 }, { x: (b.x - a.x) / d, y: 0, z: (b.z - a.z) / d }, (this.probes ||= {})[r] ||= new RAPIER.Capsule(.36, r), 0, d, true, RAPIER.QueryFilterFlags.ONLY_FIXED | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS); return !hit; }
  // At a stop she stands beside the one she leads, nearer to what it is about, where nobody is.
  beside(i) {
    const s = TOUR[i], p = spot(s.node), a = Math.atan2(s.look[1] - p.z, s.look[0] - p.x), who = this.others(); let best = null, m = 1e9;
    for (const r of [1.7, 1.45, 2]) for (const k of [.55, -.55, .9, -.9, 1.3, -1.3, .2, 1.8, -1.8]) { const q = { x: p.x + Math.cos(a + k) * r, z: p.z + Math.sin(a + k) * r, w: .3 }; if (!this.straight(p, q, .27)) continue; const c = Math.abs(Math.abs(k) - .7) + Math.abs(r - 1.7) * 2 + (who.some(o => dist(o.pos, q) < .8) ? 4 : 0) + (who.some(o => dist(o.pos, { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 }) < .6) ? 3 : 0); if (c < m) { m = c; best = q; } } return best || { x: p.x + .5, z: p.z, w: .3 };
  }
  others() { return [...(this.hub.visitors?.life?.on || []), ...(this.hub.people?.list || [])].filter(p => p.on && !p.hidden); }
  goTo(i) { this.own = null; this.route(TOUR[i].node, this.beside(i)); }
  goHome() { this.route('pass', this.home); }
  // The player comes along with the guide that leads to any place (src/player/guide.js), on her way.
  take(i) {
    const G = this.hub.guide, P = this.hub.player, s = spot(TOUR[i].node), t = { name: TOUR[i].name, x: s.x, z: s.z, tx: TOUR[i].look[0], tz: TOUR[i].look[1], landing: () => [s.x, s.z] }; G.stop(); const L = this.path.slice(0, -1).map(({ x, z }) => ({ x, z, tight: true })); if (!L.length) L.push({ x: s.x, z: s.z, tight: true });
    if (dist(P.cur, s) < 1.2) { this.led = null; this.seek = t; return; } P.setMode('walk'); let i0 = Math.min(L.length - 1, 3); while (i0 > 0 && !this.straight(P.cur, L[i0])) i0--; Object.assign(G, { goal: t, end: [t.x, t.z], why: '' }); G.path = this.straight(P.cur, L[i0]) ? L.slice(i0) : G.plan(); if (!G.path) { G.goal = null; this.led = null; return; } G.to = t; G.tries = 0; G.fresh(); this.led = this.seek = t;
  }
  loose() { const G = this.hub.guide, t = this.led; this.led = this.seek = null; this.path = []; if (t && G.to === t) G.stop(); }
  // asked by the guide in each step: does the one who is led stand still for a moment? While a list is open, and when right behind her.
  slow() { if (!this.led || this.hub.guide.to !== this.led) return false; if (this.hub.acts.on) return true; const d = dist(this.hub.player.cur, this.pos), G = this.hub.guide; if (this.there) return false; const gap = this.behind ? 1.9 : 2.5; this.behind = d > gap; return d < gap && !(G.path && G.i >= G.path.length - 1 && dist(this.hub.player.cur, G.path.at(-1)) < 1.5); }
  // ---- every picture
  step(dt, time) {
    const { hub } = this; if (!this.ready) return; const P = hub.player, seen = !!hub.hall?.all.visible && (hub.people?.count ?? 1) > 0; this.hidden = !seen; this.g.visible = seen; if (!seen && !this.tour.on && this.tour.state === 'home') { this.waved = false; return; } dt = Math.min(dt, .1);
    const d = dist(P.pos, this.pos), A = hub.acts, held = !!A.idle?.() && P.mode === 'walk' && !P.seat || A.on, here = inHall(P.pos) && P.mode === 'walk' && !P.seat; if (!here && d > 30) this.waved = false;
    if (this.led && hub.guide.to !== this.led) { const was = this.led; this.led = null; if (dist(P.cur, was) > 1.8) this.tour.took(); } else if (this.tour.state === 'tell' && !this.tour.off && hub.guide.steered && !A.on) this.tour.took();
    if (!(held && A.idle?.())) { this.walk(dt); if (this.left > 0 && (this.left -= dt) <= 0) this.hush(); if (this.talk > 0) this.talk -= dt; if (this.own && (this.t -= dt) <= 0) { const q = this.own.shift(); if (q) { this.t = q.s; this.say(q.t, q.s); } else this.own = null; } } else this.v *= 1 - ease(8, dt);
    this.tour.step(dt, { near: d, here, she: this.there || !this.path.length, they: !this.led && !!this.seek, held }); if (!this.body) return;
    this.calm(!!this.bubble || this.tour.state === 'lead' || this.tour.state === 'tell'); if (here && (this.tour.on || this.path.length)) this.apart(dt); this.face_(dt);
    // at the door: a look, and once in a visit a small wave
    if (this.tour.state === 'home' && here && !this.waved && d < 7.5 && Math.abs(turn(this.h, face(this.pos.x, this.pos.z, P.pos.x, P.pos.z))) < 1.3) { this.waved = true; this.wave = 2; }
    this.put(); if (seen && hub.camera.position.distanceToSquared(this.pos) < 4900) this.pose(dt, time);
  }
  // Whoever she has led to a stop is turned towards it, and her, until they look round by themselves.
  face_(dt) {
    const f = this.show; if (this.up != null && this.tour.state !== 'tell') { const P = this.hub.player; if (Math.abs(P.pitch - this.up) > .002 || Math.abs(P.pitch + .06) < .004) this.up = null; else this.up = P.pitch += (-.06 - P.pitch) * (1 - Math.exp(-2 * dt)); } /* eyes down again on the way */ if (!f) return; const P = this.hub.player, l = f.i < 0 ? [this.pos.x, this.pos.z] : TOUR[f.i].look, a = face(P.pos.x, P.pos.z, this.pos.x, this.pos.z), b = face(P.pos.x, P.pos.z, l[0], l[1]), to = lim(turn(a, b), -BESIDE, BESIDE), side = f.side ||= Math.abs(to) > .05 ? Math.sign(to) : Math.sign(turn(a, P.yaw)) || 1, d = turn(P.yaw, a + (P.third ? side * BESIDE : to)); if ((f.left -= dt) < 0 || f.i >= 0 && (this.tour.state !== 'tell' || this.tour.off) || f.yaw !== null && Math.abs(turn(P.yaw, f.yaw)) > .002 || f.i < 0 && Math.abs(d) < .02) { this.show = null; return; } P.yaw += d * (1 - Math.exp(-3 * dt)); f.yaw = P.yaw; if (f.i >= 0) { const up = lim(Math.atan2(l[2] - 1.6, Math.hypot(l[0] - P.pos.x, l[1] - P.pos.z)) - .28, -.06, .3); P.pitch += (up - P.pitch) * (1 - Math.exp(-2.5 * dt)); this.up = P.pitch; }
  }
  // She never walks through the one she leads: too near, and she gives way, backwards or to the side where there is room.
  apart(dt) {
    const P = this.hub.player.pos, x = this.pos.x - P.x, z = this.pos.z - P.z, d = Math.hypot(x, z); if (d >= CLOSE) { this.tightly = 0; return; } this.tightly = (this.tightly || 0) + dt; if (d > (this.tightly > 5 ? .45 : this.tightly > 2 ? .58 : CLOSE)) return; /* no room here: then closer, rather than not at all */ const a = d > .01 ? Math.atan2(z, x) : this.h, m = Math.min(CLOSE - d, 2.2 * dt);
    for (const k of [0, .7, -.7, 1.3, -1.3]) { const q = { x: this.pos.x + Math.cos(a + k) * m, z: this.pos.z + Math.sin(a + k) * m }; if (!this.straight(this.pos, { x: this.pos.x + Math.cos(a + k) * .3, z: this.pos.z + Math.sin(a + k) * .3 }, .22)) continue; this.pos.x = q.x; this.pos.z = q.z; return; }
  }
  // the floor under her: the capsule stands on a low deck
  ground() { const h = this.hub.physics.world.castRay(new RAPIER.Ray({ x: this.pos.x, y: this.pos.y + .9, z: this.pos.z }, { x: 0, y: -1, z: 0 }), 1.6, true, RAPIER.QueryFilterFlags.ONLY_FIXED | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS); return h ? lim(this.pos.y + .9 - h.timeOfImpact, FLOOR, FLOOR + .8) : FLOOR; }
  put() { this.g.position.copy(this.pos); this.g.rotation.y = this.h; this.body?.setNextKinematicTranslation({ x: this.pos.x, y: this.pos.y, z: this.pos.z }); const close = this.v > .2 && dist(this.hub.player.pos, this.pos) < 1; this.on = !this.hidden && !close; }
  walk(dt) {
    const P = this.hub.player, L = this.path; let want = this.rest, go = 0, ux = 0, uz = 0, n = L[this.k];
    while (n && Math.hypot(n.x - this.pos.x, n.z - this.pos.z) < (this.k === L.length - 1 ? .12 : .45)) n = L[++this.k];
    if (!n) { if (!this.there) { this.there = true; } this.pts = []; const s = this.tour.state, near = dist(P.pos, this.pos) < 9; if (s !== 'home') want = near ? face(this.pos.x, this.pos.z, P.pos.x, P.pos.z) : this.h; else if (this.hub.acts.now?.luna || this.talk > 0 && near) want = face(this.pos.x, this.pos.z, P.pos.x, P.pos.z); }
    else {
      const x = n.x - this.pos.x, z = n.z - this.pos.z, r = Math.hypot(x, z); ux = x / r; uz = z / r; this.pts = L; const last = this.k === L.length - 1, life = this.hub.visitors?.life, A = life && !last ? (this.k_ = this.k, life.avoid(this, ux, uz, dt)) : { side: 0, max: 9 }, room = Math.max(0, n.w - .35); this.k = Math.min(this.k, L.length - 1); this.side += (lim(A.side, -room, room) - this.side) * ease(2.5, dt); go = Math.min(PACE, A.max, last ? .3 + r * 1.6 : 9);
      // not too far ahead of whoever she leads
      if (this.tour.state === 'lead') { const d = dist(P.pos, this.pos), ahead = (P.pos.x - this.pos.x) * ux + (P.pos.z - this.pos.z) * uz < 0; if (ahead && this.led) go *= lim((7 - d) / 2.5, 0, 1); }
      const s = lim(this.side * .9, -.8, .8), vx = ux - uz * s, vz = uz + ux * s, l = Math.hypot(vx, vz); ux = vx / l; uz = vz / l; want = face(0, 0, ux, uz); if (go < .1 && dist(P.pos, this.pos) < 9) want = face(this.pos.x, this.pos.z, P.pos.x, P.pos.z);
      if (this.v < .15) { if ((this.stood += dt) > 6 && !(this.tour.state === 'lead' && this.led && dist(P.pos, this.pos) > 4.5)) { this.stood = 0; if (this.k < L.length - 1) this.k++; } } else this.stood = 0;
    }
    const off = Math.abs(turn(this.h, want)); this.h += turn(this.h, want) * ease(go > .1 ? 7 : 4, dt); if (off > 1.2) go *= .25; this.v += (go - this.v) * ease(go > this.v ? 4 : 8, dt); if (n && this.v > .01) { const m = Math.min(this.v * dt, Math.hypot(n.x - this.pos.x, n.z - this.pos.z)); this.pos.x += ux * m; this.pos.z += uz * m; } this.phase += this.v * dt * 3.4 / SIZE; if (this.v > .01 || this.rise > 0) { const y = this.ground(); this.rise = Math.abs(y - this.pos.y) > .004 ? 1 : 0; this.pos.y += (y - this.pos.y) * ease(12, dt); }
  }
  // ---- how she stands, walks, waves, speaks, looks and blinks
  pose(dt, time) {
    const R = this.rig, P = this.hub.player, p = this.phase, A = Math.min(1, this.v / 1.3) * .42, t = time + this.seed, still = 1 - Math.min(1, this.v / .5), sway = Math.sin(t * .6) * still, d = dist(P.pos, this.pos), rel = turn(this.h, face(this.pos.x, this.pos.z, P.pos.x, P.pos.z)), look = !this.hidden && d < 9 && Math.abs(rel) < 1.9, s = this.tour.state === 'tell' && TOUR[this.tour.i].look, glance = s && Math.sin(t * .9) > .55;
    let ty = look ? lim(rel, -1.05, 1.05) : Math.sin(t * .23) * .25, tx = look ? lim(Math.atan2(P.pos.y + (P.third ? 1.55 : 1.62) - this.pos.y - TALL * .93, Math.max(.7, d)), -.3, .32) : 0; if (glance) { ty = lim(turn(this.h, face(this.pos.x, this.pos.z, s[0], s[1])), -1, 1); tx = lim(Math.atan2(s[2] - 1.4, Math.hypot(s[0] - this.pos.x, s[1] - this.pos.z)), -.2, .4); }
    this.lookY += (ty - this.lookY) * ease(4, dt); this.lookX += (tx - this.lookX) * ease(4, dt); if (this.wave > 0) this.wave -= dt; const speaks = this.talk > 0 && !!this.bubble;
    R.root.position.y = (Math.abs(Math.cos(p)) - 1) * .035 * A / .42; R.pose('hips', 0, Math.sin(p) * .03 * A + sway * .020); R.pose('spine', Math.sin(t * 1.6) * .007, -Math.sin(p) * .05 * A - sway * .022, -Math.sin(p) * .10 * A + this.lookY * .18); R.pose('head', this.lookX * .8 + Math.sin(t * .8) * .012 + (speaks ? .028 * Math.sin(t * 3.1) : 0), Math.sin(t * .47) * .025 + (speaks ? .03 * Math.sin(t * 1.3) : 0), this.lookY * .66 + Math.sin(t * .37) * .02);
    const w = lim(Math.min(this.wave, 2 - this.wave) * 4, 0, 1), g = this.ges = (this.ges || 0) + ((speaks ? still * (.5 + .5 * Math.sin(t * .9)) : 0) - (this.ges || 0)) * ease(4, dt);
    for (const [i, q] of ['L', 'R'].entries()) { const a = p + i * Math.PI, c = i ? 1 : -1, hi = i ? w : 0, m = (x, y) => x + (y - x) * hi; R.pose('thigh' + q, Math.sin(a) * A * 1.05 + .01, -sway * .020 + c * .005); R.pose('shin' + q, -Math.max(0, Math.cos(a)) * A * 1.35 - .02); R.pose('arm' + q, m(-Math.sin(a) * A * .8 + g * .20, .35), m(-c * .02, c * 1.95)); R.pose('fore' + q, m(.06 + A * .35 + g * (.85 + .22 * Math.sin(t * 2.1 + i * 2)), .2), m(0, .34 * Math.sin(time * 9))); }
    // the eyes go ahead of the head, with small jumps
    if ((this.jump = (this.jump || 0) - dt) < 0) { this.jump = rnd(.5, 2.2); this.ex = rnd(-.035, .035); this.ey = rnd(-.02, .02); } const yaw = lim(ty - this.lookY * .84, -.42, .42) + this.ex, up = lim(tx - this.lookX * .8, -.2, .2) + this.ey; for (const e of ['eyeL', 'eyeR']) R.pose(e, up, 0, yaw);
    if ((this.wink -= dt) < 0) { this.wink = Math.random() < .12 ? .28 : rnd(2, 5.5); this.blink = 1; } if (this.blink > 0) this.blink = Math.max(0, this.blink - dt / .17); const shut = Math.sin(Math.PI * this.blink);
    const warm = speaks || this.wave > 0 ? .55 : look && d < 4 ? .30 : .1; this.smile += (warm - this.smile) * ease(2.5, dt); const say = speaks ? Math.max(0, Math.sin(t * 11) * .6 + Math.sin(t * 6.7) * .5) * (1 - shut) : 0; this.mouth = (this.mouth || 0) + (say - (this.mouth || 0)) * ease(18, dt);
    for (const o of this.faces) { const I = o.morphTargetInfluences, D = o.morphTargetDictionary; I[D.blink] = shut; I[D.smile] = this.smile; I[D.talk] = this.mouth; I[D.brows] = speaks ? .25 + .2 * Math.sin(t * .8) : .1; }
    this.tag.visible = d < 14 && !this.bubble; if (this.bubble) this.bubble.visible = d < 18;
  }
}
