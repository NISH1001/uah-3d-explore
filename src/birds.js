// Birds. Mallards and Canada geese live on both lakes: they paddle, come ashore, waddle about, graze and doze. Robins, cardinals, sparrows and crows live in the trees around NSSTC and by the pond:
// they sit in the tops, fly down, hop and peck. All of them keep away from whoever comes close, and nobody walks through them. Every kind is a few instanced meshes, so fifty birds cost about as much as two.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const C = new THREE.Color(), speck = (x, y, z) => { const s = Math.sin(x * 311 + y * 727 + z * 193) * 43758.5; return s - Math.floor(s); };
const paint = (g, f) => { const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const h = typeof f === 'function' ? f(p.getX(i), p.getY(i), p.getZ(i)) : f, [c, k] = Array.isArray(h) ? h : [h, 1]; C.set(c).multiplyScalar(k).toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
// A smooth skin over rings along a line: each ring is [z, y, half width, half height].
function loft(rings, f, n = 14) {
  const pos = [], idx = []; rings.forEach(([z, y, w, h], i) => { const a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tz = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L; for (let k = 0; k < n; k++) { const t = k / n * 6.28319, c = Math.cos(t) * w, s = Math.sin(t) * h; pos.push(c, y + s * tz, z - s * ty); } if (i) for (let k = 0; k < n; k++) { const p = (i - 1) * n + k, q = (i - 1) * n + (k + 1) % n; idx.push(p, q, p + n, q, q + n, p + n); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return paint(g, f).toNonIndexed();
}
const ball = (x, y, z, a, b, c, f, rx = 0) => { const g = new THREE.SphereGeometry(1, 12, 9); g.scale(a, b, c); g.rotateX(rx); g.translate(x, y, z); return paint(g, f).toNonIndexed(); };
const wing = (pts, f, side) => { const p = [], q = pts.map(([x, z]) => [x * side, .006 * (1 - x * 3), z]); for (let i = 1; i < q.length - 1; i++) p.push(...q[0], ...q[i], ...q[i + 1]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(p.length / 3 * 2).fill(0), 2)); return paint(g, f); };
const eyes = (x, y, z, r) => [-1, 1].map(s => ball(s * x, y, z, r, r, r, 0x080706));
const SPAN = [[0, -.07], [.15, -.095], [.3, -.03], [.38, .05], [.2, .075], [0, .085]], LEG = .085;

function fowl(kind) {
  const goose = kind === 'goose', drake = kind === 'drake', mott = (c, a = .35) => (x, y, z) => [c, 1 - a / 2 + a * speck(x, y, z)];
  const skin = drake ? (x, y, z) => z < -.105 ? [0x4a2417, 1] : z > .2 ? [y > .125 ? 0xdedbd2 : 0x14161a, 1] : z > .15 ? [0x14161a, 1] : y > .115 ? [0x6b5d50, .9 + .2 * speck(x, y, z)] : [0xa9a59c, .92 + .16 * speck(x, y, z)]
    : goose ? (x, y, z) => z > .21 ? [0x16130f, 1] : z > .11 && y < .09 ? [0xe6e2d8, 1] : z < -.12 ? [0xb3a48e, 1] : y < .03 ? [0xa89a86, 1] : [0x6d5b48, .85 + .3 * speck(x, y, z)] : (x, y, z) => mott(y < .04 ? 0x9a7c58 : 0x77583a, .5)(x, y, z);
  const fold = drake ? (x, y, z) => z > .06 && z < .11 ? 0x2a3f8f : [0x62564b, .9 + .2 * speck(x, y, z)] : goose ? mott(0x57473a) : (x, y, z) => z > .06 && z < .11 ? 0x2f4591 : mott(0x5d4329, .5)(x, y, z);
  const body = [loft([[-.2, .075, .006, .006], [-.186, .075, .045, .045], [-.14, .068, .082, .076], [-.06, .064, .107, .092], [.04, .065, .112, .092], [.12, .077, .092, .074], [.18, .097, .056, .042], [.24, .12, .03, .014], [.295, .132, .012, .004]], skin, 18), ...[-1, 1].map(s => ball(s * .078, .1, .045, .04, .056, .165, fold, -.1))];
  let head; if (goose) { const K = 0x15130f; head = [loft([[.03, -.05, .056, .06], [0, .02, .034, .037], [-.012, .1, .024, .026], [-.012, .19, .022, .024], [-.02, .235, .025, .028]], (x, y) => y < 0 ? 0x9c8c77 : K, 12), ball(0, .25, -.04, .029, .03, .045, K), ball(0, .238, -.028, .0305, .024, .02, 0xf0ede4, .5), loft([[-.07, .247, .016, .015], [-.095, .242, .013, .009], [-.115, .239, .006, .004]], 0x0c0b0a, 8), ...eyes(.0265, .26, -.055, .0045)]; }
  else { const G = drake ? (x, y) => [0x0f5a3c, .8 + y * 2] : (x, y, z) => mott(0x8a6a47, .4)(x, y, z), B = drake ? 0xc7a42a : 0xb0713a; head = [loft([[.03, -.045, .055, .058], [-.004, .01, .04, .043], [-.014, .06, .032, .034], [-.022, .1, .033, .036]], (x, y, z) => drake ? y < .005 ? 0x4a2417 : y < .03 ? 0xece9e0 : G(x, y) : G(x, y, z), 12), ball(0, .118, -.038, .036, .036, .049, G), loft([[-.075, .112, .017, .015], [-.1, .105, .018, .008], [-.13, .102, .017, .005], [-.14, .102, .008, .003]], B, 8), ...eyes(.032, .127, -.054, .0052)]; }
  const F = goose ? 0x1d1a17 : 0xd9691e, leg = [loft([[0, .02, .012, .012], [.004, -.03, .0075, .0075], [0, -LEG + .006, .006, .006]], F, 6), ball(0, -LEG + .004, -.022, .025, .005, .034, F)], top = goose ? mott(0x5a4a3b) : drake ? (x, y, z) => z > .03 && Math.abs(x) < .24 ? 0x2a3f8f : 0x6f6358 : mott(0x6a4e32, .5);
  return { body: mergeGeometries(body), head: mergeGeometries(head), leg: mergeGeometries(leg), wings: [-1, 1].map(s => wing(SPAN, top, s)), neck: [0, .1, -.145], hip: .045, shoulder: [.07, .12, -.06], size: goose ? 1.55 : 1.12, r: goose ? .34 : .24 };
}
const SMALL = { robin: [0x4b453f, 0xb5481c, 0xd9a520, 1.25, 0x26221f], cardinal: [0xb3161a, 0xc92022, 0xe06a2b, 1.2, 0xa81518], sparrow: [0x7d5f42, 0xb8a98f, 0x6b5a45, .9, 0x6e4a2e], crow: [0x111216, 0x0e0f12, 0x0a0a0c, 2.3, 0x101115] };
function song(kind) {
  const [back, breast, bill, size, cap] = SMALL[kind], f = (x, y, z) => y < .05 && z < .045 ? breast : [back, .85 + .3 * speck(x, y, z)], red = kind === 'cardinal', L = kind === 'crow' ? 0x0c0c0e : 0x5b4634;
  const parts = [loft([[-.062, .062, .004, .004], [-.055, .062, .024, .025], [-.022, .053, .037, .036], [.02, .05, .034, .031], [.058, .052, .016, .014], [.08, .053, .012, .005], [.15, .05, .015, .003], [.155, .05, .003, .001]], f, 12), ball(0, .092, -.058, .0265, .026, .029, red ? (x, y, z) => z < -.072 ? 0x18100f : cap : cap), loft([[-.08, .09, .008, .008], [-.1, .087, .004, .004], [-.108, .086, .001, .001]], bill, 6), ...eyes(.023, .097, -.07, .0035), ...[-1, 1].flatMap(s => [ball(s * .03, .058, .022, .012, .021, .052, [back, .8], -.05), loft([[0, .035, .003, .003], [.004, .012, .0022, .0022], [-.004, 0, .0022, .0022], [-.022, .001, .001, .001]], L, 5)])]; if (red) parts.push(loft([[-.062, .11, .014, .016], [-.05, .128, .008, .009], [-.036, .142, .001, .001]], cap, 7));
  return { body: mergeGeometries(parts), wings: [-1, 1].map(s => wing(SPAN.map(([x, z]) => [x * .42, z * .5]), back, s)), shoulder: [.02, .065, -.025], size, r: .06 * size };
}

const O = new THREE.Object3D(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), E = new THREE.Euler(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), N3 = new THREE.Vector3(), UP3 = new THREE.Vector3(0, 1, 0), Q3 = new THREE.Quaternion(), Q4 = new THREE.Quaternion(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), M3 = new THREE.Matrix4(); O.rotation.order = 'YXZ';
const part = (x, y, z, rx, ry, rz) => N.makeRotationFromEuler(E.set(rx, ry, rz)).setPosition(x, y, z).premultiply(M);

export class Birds {
  // open(x, z): dry, free ground. people(): who else walks about. haunts: where people like to look at the water.
  constructor({ sun, scene, terrain, lakes, trees, open, roof, people, touch, haunts, groves }) {
    Object.assign(this, { terrain, roof, people, list: [], sets: {}, open }); const few = touch ? .6 : 1;
    this.lakes = lakes.map((lake, li) => ({ lake, shore: this.banks(lake, haunts.filter(([x, z]) => x > lake.x0 - 9 && x < lake.x0 + lake.w + 9 && z > lake.z0 - 9 && z < lake.z0 + lake.d + 9)) })).filter(l => l.shore.length > 3); for (const L of this.lakes) L.near = L.shore.near;
    for (const L of this.lakes) { const big = L.lake === lakes.reduce((a, b) => a.d * a.w > b.d * b.w ? a : b), add = (kind, n, dry) => { for (let i = 0; i < Math.round(n * few); i++) this.water(kind, L, i < Math.round(n * few * dry)); }; add('drake', big ? 9 : 4, .3); add('hen', big ? 9 : 4, .4); add('goose', big ? 7 : 4, .7); }
    this.trees = trees.filter(t => t[2] > 4 && groves.some(([x, z, r]) => Math.hypot(t[0] - x, t[1] - z) < r));
    if (this.trees.length) for (const [kind, n] of [['robin', 12], ['sparrow', 12], ['cardinal', 6], ['crow', 5]]) for (let i = 0; i < Math.round(n * few); i++) { const b = { kind, song: true, seed: rnd(0, 9), a: rnd(0, 6.28), h: 0, t: rnd(1, 12), flap: 0, home: groves[i % groves.length] }, s = i % 5 < 3 ? this.ground(b) : this.top(b); Object.assign(b, { x: s[0], y: s[1], z: s[2], state: s[3] }); this.list.push(b); }
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 }), thin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide });
    // The shadow map is too coarse for something this small, so each bird has a soft patch of shade of its own, drawn out away from the sun.
    this.sun = sun; { const n = 32, D = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const r = Math.hypot(i % n - 15.5, Math.floor(i / n) - 15.5) / 15.5, k = Math.max(0, Math.min(1, (1 - r) / .55)); D[i * 4 + 3] = 255 * k * k * (3 - 2 * k); } const map = new THREE.DataTexture(D, n, n); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true; const k = this.shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, color: 0x05070a, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), this.list.length); k.frustumCulled = false; k.renderOrder = 2; k.name = 'bird shade'; scene.add(k); }
    for (const kind of new Set(this.list.map(b => b.kind))) { const g = SMALL[kind] ? song(kind) : fowl(kind), all = this.list.filter(b => b.kind === kind), mesh = (geo, n, m = mat, shade = true) => { const k = new THREE.InstancedMesh(geo, m, n); k.frustumCulled = false; k.castShadow = shade; k.receiveShadow = true; scene.add(k); return k; }; all.forEach((b, i) => { b.i = i; b.g = g; b.r = g.r; b.s = g.size * rnd(.93, 1.07); }); this.sets[kind] = { g, all, body: mesh(g.body, all.length), head: g.head && mesh(g.head, all.length), leg: g.leg && mesh(g.leg, all.length * 2, mat, false), wings: g.wings.map(w => mesh(w, all.length, thin)) }; }
  }
  // Dry places close to the water, each with the water next to it. Most of them where people come.
  banks(lake, haunts) {
    const out = [], near = [], T = this.terrain; for (let i = 0; i < 9000 && (out.length < 40 || near.length < 40 && haunts.length); i++) {
      const h = haunts.length && i % 2 ? haunts[near.length % haunts.length] : null, x = h ? h[0] + rnd(-22, 22) : lake.x0 + rnd(-6, lake.w + 6), z = h ? h[1] + rnd(-22, 22) : lake.z0 + rnd(-6, lake.d + 6); if ((h ? near : out).length >= 40 || lake.depthAt(x, z) > 0) continue;
      let wet = null; for (let k = 0; k < 8 && !wet; k++) for (const d of [2.5, 5]) { const X = x + Math.cos(k * .785) * d, Z = z + Math.sin(k * .785) * d; if (lake.depthAt(X, Z) > .35) { wet = [X, Z]; break; } } if (!wet || T.heightAt(x, z) - lake.level > 1.7 || T.paved(x, z) || !this.open(x, z)) continue; (h ? near : out).push({ x, z, wet });
    } return Object.assign([...near, ...out], { near: near.length });
  }
  water(kind, L, dry) { L.used ||= new Set(); const s = dry || Math.random() < .6 ? pick((Math.random() < .75 ? L.shore.slice(0, L.near || undefined) : L.shore).filter(q => !L.used.has(q) && ![...L.used].some(u => Math.hypot(u.x - q.x, u.z - q.z) < 1)).concat(L.shore.filter(q => !L.used.has(q)).slice(-1))) : null; if (s) L.used.add(s); let x, z; if (dry) ({ x, z } = s); else if (s) [x, z] = s.wet; else do { x = L.lake.x0 + Math.random() * L.lake.w; z = L.lake.z0 + Math.random() * L.lake.d; } while (L.lake.depthAt(x, z) < .5); this.list.push({ kind, L, x, z, y: 0, a: rnd(0, 6.28), v: 0, t: rnd(1, 9), turn: 0, seed: rnd(0, 9), state: dry ? 'stand' : 'swim', on: rnd(20, 90), dip: 0, sit: 0, flap: 0, wake: 0, step: 0 }); }
  // Near its own trees: a tree top, or free ground under a tree.
  own(b) { const [x, z, r] = b.home, T = this.trees.filter(t => Math.hypot(t[0] - x, t[1] - z) < r); return pick(T.length ? T : this.trees); }
  top(b) { const t = this.own(b), a = rnd(0, 6.28), k = rnd(0, .16) * t[3]; return [t[0] + Math.cos(a) * k, this.terrain.heightAt(t[0], t[1]) + t[2] * rnd(.93, .97), t[1] + Math.sin(a) * k, 'perch']; }
  ground(b) { for (let i = 0; i < 12; i++) { const t = this.own(b), a = rnd(0, 6.28), k = rnd(1.5, 3 + t[3]), x = t[0] + Math.cos(a) * k, z = t[1] + Math.sin(a) * k; if (this.open(x, z)) return [x, this.terrain.floorAt(x, z), z, 'hop']; } return this.top(b); }
  fly(b, [x, y, z, state], v) { const d = Math.hypot(x - b.x, z - b.z); let up = b.song ? .6 + d * .07 : .8 + d * .06; for (let k = 1; k < 8; k++) if (this.roof(b.x + (x - b.x) * k / 8, b.z + (z - b.z) * k / 8)) { up = Math.max(up, 17); break; } b.air = { x: b.x, y: b.y, z: b.z, X: x, Y: y, Z: z, k: 0, T: Math.max(.5, (d + up) / v), up, then: state }; b.state = 'fly'; }
  update(dt, time, player) {
    if (dt <= 0) return; this.beat = (this.beat || 0) - dt; if (this.beat < 0) { this.beat = .2; const c = this.people(); this.crowd = c.filter(p => p.on && !p.hidden && this.list.some(b => Math.abs(p.pos.x - b.x) < 5 && Math.abs(p.pos.z - b.z) < 5)); }
    for (const b of this.list) {
      let d = Math.hypot(b.x - player.x, b.z - player.z), T = player; if (Math.abs(b.y - player.y) > 4) d = 99; for (const p of this.crowd || []) { const e = Math.hypot(b.x - p.pos.x, b.z - p.pos.z) * 1.7; if (e < d) { d = e; T = p.pos; } } b.scare = d; b.from = T;
      if (b.state === 'fly') this.flying(b, dt); else if (b.song) this.songs(b, dt); else this.fowls(b, dt, time);
    }
    this.apart(player); for (const k in this.sets) this.draw(this.sets[k], time); this.shades();
  }
  // Nobody stands inside a bird, and birds do not stand in each other.
  apart(player) {
    const W = this.list.filter(b => !b.song && b.state !== 'fly'), push = (b, x, z, r) => { const dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz); if (d < r) { const k = d > .001 ? (r - d) / d : 0; b.x += k ? dx * k : r; b.z += dz * k; } };
    for (let i = 0; i < W.length; i++) { const a = W[i]; for (let j = 0; j < i; j++) { const b = W[j], r = a.r + b.r, dx = a.x - b.x, dz = a.z - b.z; if (Math.abs(dx) < r && Math.abs(dz) < r) { const d = Math.hypot(dx, dz) || .01; if (d < r) { const k = (r - d) / d * .25; a.x += dx * k; a.z += dz * k; b.x -= dx * k; b.z -= dz * k; } } } if (Math.abs(a.y - player.y) < 2) push(a, player.x, player.z, a.r + .34); for (const p of this.crowd || []) push(a, p.pos.x, p.pos.z, a.r + .3); }
  }
  flying(b, dt) {
    const f = b.air; f.k = Math.min(1, f.k + dt / f.T); const k = f.k, e = k * k * (3 - 2 * k) * .5 + k * .5; b.x = f.x + (f.X - f.x) * e; b.z = f.z + (f.Z - f.z) * e; const y = f.y + (f.Y - f.y) * sm(k) + f.up * Math.sin(Math.PI * k) ** .8; b.rise = (y - b.y) / Math.max(dt, .001); b.y = y; b.a += turn(b.a, Math.atan2(f.x - f.X, f.z - f.Z)) * (1 - Math.exp(-9 * dt)); b.flap += dt * (b.song ? b.kind === 'crow' ? 24 : 52 : b.kind === 'goose' ? 26 : 44);
    if (k >= 1) { b.state = f.then; b.air = null; b.t = b.song ? rnd(3, 14) : rnd(2, 6); b.v = b.song ? 0 : .9; if (!b.song && b.state === 'swim') b.L.lake.drop(b.x, b.z, .9, -.09); }
  }
  songs(b, dt) {
    const shy = b.kind === 'crow' ? 6.5 : 3.6; if (b.scare < shy) return this.fly(b, this.top(b), b.kind === 'crow' ? 8 : 9);
    if ((b.t -= dt) < 0) { if (Math.random() < (b.state === 'perch' ? 1 : .16)) return this.fly(b, Math.random() < .68 ? this.ground(b) : this.top(b), b.kind === 'crow' ? 7 : 8); b.t = rnd(.5, 2.4); if (Math.random() < .5) { b.pk = .9; } else { b.want = b.a + rnd(-1.4, 1.4); b.hops = 1 + Math.floor(Math.random() * 4); b.hop = 0; } }
    if (b.state === 'perch') { if (Math.random() < dt * .5) b.want = b.a + rnd(-1, 1); if (b.want !== undefined) b.a += turn(b.a, b.want) * Math.min(1, dt * 10); return; }
    b.pk = Math.max(0, (b.pk || 0) - dt); if (b.hops > 0) { b.a += turn(b.a, b.want) * Math.min(1, dt * 14); b.hop += dt * 5; const sp = .75 * b.s, x = b.x - Math.sin(b.a) * sp * dt, z = b.z - Math.cos(b.a) * sp * dt; if (this.roof(x, z)) b.want += 2; else { b.x = x; b.z = z; } if (b.hop >= 1) { b.hop = 0; b.hops--; } } else b.hop = 0; b.y = this.terrain.floorAt(b.x, b.z, b.y + 1) + Math.sin(Math.PI * (b.hop || 0)) * .045 * b.s;
  }
  fowls(b, dt, time) {
    const { lake, shore } = b.L, D = lake.depthAt(b.x, b.z), wet = D > .1, goose = b.kind === 'goose', away = Math.atan2(b.from.x - b.x, b.from.z - b.z); b.t -= dt; b.on -= dt; let go = 0, want = null, fear = b.scare < (wet ? 6 : goose ? 3.4 : 4.4);
    if (b.scare < 1.25 && !b.tired) { b.tired = 7; const s = shore.filter(q => Math.hypot(q.wet[0] - b.from.x, q.wet[1] - b.from.z) > 13 && Math.hypot(q.wet[0] - b.x, q.wet[1] - b.z) < 45); if (s.length) { const q = pick(s); return this.fly(b, [q.wet[0] + rnd(-1, 1), lake.level, q.wet[1] + rnd(-1, 1), 'swim'], goose ? 8 : 9.5); } } b.tired = Math.max(0, (b.tired || 0) - dt);
    if (wet) {
      if (b.state !== 'swim' && b.state !== 'ashore') { b.state = 'swim'; b.on = rnd(25, 90); }
      const p = s => lake.depthAt(b.x - Math.sin(b.a + s) * 3, b.z - Math.cos(b.a + s) * 3);
      if (fear) { go = 1.55; want = p(turn(b.a, away)) > .2 ? away : null; b.state = 'swim'; b.dip = 0; b.on = Math.max(b.on, 12); }
      else if (b.state === 'ashore') { go = .5; want = Math.atan2(b.x - b.to.x, b.z - b.to.z); if (Math.hypot(b.x - b.to.x, b.z - b.to.z) > 60) b.state = 'swim'; }
      else { if (b.t < 0) { b.t = rnd(2, 7); b.turn = rnd(-.4, .4); b.go = Math.random() < .3 ? .04 : rnd(.18, .42); b.dab = !goose && Math.random() < .2; if (b.on < 0) { const s = shore.filter(q => Math.hypot(q.x - b.x, q.z - b.z) < 28 && Math.hypot(q.x - b.from.x, q.z - b.from.z) > 6); if (s.length) { b.to = pick(s); b.state = 'ashore'; } b.on = rnd(20, 60); } } go = b.dab ? .02 : b.go || .2; want = b.a + b.turn; }
      if (b.state !== 'ashore' && p(0) < .3) { b.a += (p(.8) > p(-.8) ? 1.9 : -1.9) * dt; want = null; }
      b.v += (go - b.v) * Math.min(1, dt * 1.8); if ((b.wake -= dt) < 0) { b.wake = .1; lake.drop(b.x, b.z, goose ? .5 : .4, -.04 * Math.min(1, b.v * 2)); }
    } else {
      if (b.state === 'swim' || b.state === 'ashore') { b.state = 'walk'; b.t = 0; b.on = rnd(30, 110); }
      if (fear || b.on < 0) { if (!b.wet || b.state !== 'flee' || b.t < -8) { b.wet = shore.reduce((a, q) => { const e = Math.hypot(q.wet[0] - b.x, q.wet[1] - b.z) - .6 * Math.min(12, Math.hypot(q.wet[0] - b.from.x, q.wet[1] - b.from.z)) * (fear ? 1 : 0); return e < a[0] ? [e, q.wet] : a; }, [1e9, null])[1]; b.state = 'flee'; b.t = 0; } go = fear ? 1.75 : .32; b.fast = fear; want = Math.atan2(b.x - b.wet[0], b.z - b.wet[1]); if (fear && b.scare < 2.2) want += clamp(turn(want, away), -.9, .9); }
      else if (b.state === 'flee') { go = .5; want = Math.atan2(b.x - b.wet[0], b.z - b.wet[1]); }
      else { if (b.t < 0) { const r = Math.random(); b.t = rnd(3, 9); if (r < .45) { const s = shore.filter(q => Math.hypot(q.x - b.x, q.z - b.z) < 9); if (s.length) { b.to = pick(s); b.state = 'walk'; b.t = 25; } else b.state = 'graze'; } else if (r < .78) b.state = 'graze'; else if (r < .9) { b.state = 'rest'; b.t = rnd(15, 40); } else b.state = 'stand'; }
        if (b.state === 'walk' && b.to) { go = goose ? .36 : .3; want = Math.atan2(b.x - b.to.x, b.z - b.to.z); if (Math.hypot(b.x - b.to.x, b.z - b.to.z) < .3) b.t = 0; } else if (b.state === 'graze') { go = .06; want = b.a + Math.sin(time * .4 + b.seed) * .5; } }
      b.v += (go - b.v) * Math.min(1, dt * 5);
    }
    if (want !== null) b.a += clamp(turn(b.a, want), -1, 1) * Math.min(1, dt * (fear ? 5 : 2)); const x = b.x - Math.sin(b.a) * b.v * dt, z = b.z - Math.cos(b.a) * b.v * dt; if (this.roof(x, z)) b.a += 2 * dt; else { b.x = x; b.z = z; } b.step += b.v * dt * (goose ? 13 : 20);
    const g = this.terrain.landAt(b.x, b.z), low = b.state === 'rest' ? 1 : 0, ease = 1 - Math.exp(-5 * dt); b.sit += (low - b.sit) * ease; b.dip += (((b.state === 'graze' ? 1 : 0) || (wet && b.dab && !fear ? 1.15 : 0)) - b.dip) * ease * .7; b.land = (b.land ?? (wet ? 0 : 1)) + ((wet ? 0 : 1) - (b.land ?? 0)) * ease;
    b.y = Math.max(lake.level + .01 * Math.sin(time * 2.1 + b.seed), g + (LEG - .055 * b.sit) * b.s * b.land + .012); b.run = (b.run || 0) + ((fear && !wet && b.v > 1 ? 1 : 0) - (b.run || 0)) * ease; if (b.run > .05) b.flap += dt * 30;
  }
  // On the lawn it lies along the slope, on a lake flat on the water. Far above the ground it fades.
  shades() {
    const s = this.sun?.value, k = this.shade, up = s ? Math.max(.25, s.y) : 1, sx = s ? s.x / up : 0, sz = s ? s.z / up : 0, T = this.terrain, on = !s || s.y > .02; k.visible = on; if (!on) return; k.material.opacity = .55 * Math.min(1, s ? s.y * 4 : 1);
    this.list.forEach((b, i) => { const lake = b.L?.lake, L = lake?.level ?? -1e9, wet = lake && (b.land ?? 1) < .5 && b.state !== 'fly', g = wet ? L : T.landAt(b.x, b.z), h = Math.max(0, b.y - g), far = Math.max(0, 1 - h / 9); if (!far || b.state === 'perch') { k.setMatrixAt(i, ZERO); return; }
      const c = Math.min(h + b.r * .6, 9), x = b.x - sx * c, z = b.z - sz * c, y = (wet ? L + .03 : T.landAt(x, z) + .025), e = .3; N3.set(wet ? 0 : (T.landAt(x - e, z) - T.landAt(x + e, z)) / (2 * e), 1, wet ? 0 : (T.landAt(x, z - e) - T.landAt(x, z + e)) / (2 * e)).normalize(); const w = b.r * 2.5 * (1 + h * .25) * far, l = w * (1.25 + Math.min(1.2, Math.hypot(sx, sz) * .6)); Q3.setFromUnitVectors(UP3, N3); Q4.setFromAxisAngle(UP3, Math.hypot(sx, sz) > .05 ? Math.atan2(sx, sz) : b.a); M3.compose(P3.set(x, y, z), Q3.multiply(Q4), S3.set(w, 1, l)); k.setMatrixAt(i, M3); });
    k.instanceMatrix.needsUpdate = true;
  }
  draw(S, time) {
    const { g } = S; let open = false; S.all.forEach((b, i) => {
      const air = b.state === 'fly', w = b.land ?? 0, peck = b.pk ? Math.abs(Math.sin(b.pk * 10)) : 0, sway = b.song ? 0 : Math.sin(b.step) * .09 * w * Math.min(1, b.v * 3) + (1 - w) * .03 * Math.sin(time * 1.9 + b.seed * 3); O.position.set(b.x, b.y, b.z); O.rotation.set(air ? clamp((b.rise || 0) * .09, -.35, .5) : b.song ? .28 * (b.state === 'perch') - peck * .75 : (1 - w) * .02 * Math.sin(time * 1.7 + b.seed) - b.dip * (1 - w) * .25, b.a, air ? 0 : sway); O.scale.setScalar(b.s); O.updateMatrix(); M.copy(O.matrix); S.body.setMatrixAt(i, M);
      if (S.head) { const [nx, ny, nz] = g.neck, nod = w * Math.sin(b.step) * .012 * Math.min(1, b.v * 4), tuck = b.sit > .6 ? 1 : 0, goose = b.kind === 'goose', out = b.run * .5 + (air ? 1.15 : 0); S.head.setMatrixAt(i, part(nx, ny - .03 * b.dip, nz - nod, -(goose ? 2.15 : 1.75) * b.dip - out - peck, (b.sit > .6 ? 0 : .3 * Math.sin(time * .6 + b.seed * 5) * (1 - Math.min(1, b.dip + out))) + tuck * .5, 0)); }
      if (S.leg) for (const s of [0, 1]) S.leg.setMatrixAt(i * 2 + s, air || w < .15 || b.sit > .85 ? ZERO : part((s ? 1 : -1) * g.hip, .02, .02, Math.sin(b.step + s * Math.PI) * .55 * Math.min(1, b.v * 3.2), 0, -sway));
      const f = air || b.run > .25; open ||= f; const beat = Math.sin(b.flap) * (air ? .75 : .35) + (air ? .12 : .5), [sx, sy, sz] = g.shoulder; S.wings.forEach((m, k) => { const s = k ? 1 : -1; m.setMatrixAt(i, f ? part(s * sx, sy, sz, 0, 0, s * beat) : ZERO); });
    });
    for (const m of [S.body, S.head, S.leg]) if (m) m.instanceMatrix.needsUpdate = true; for (const m of S.wings) { m.visible = open; if (open) m.instanceMatrix.needsUpdate = true; }
  }
}
