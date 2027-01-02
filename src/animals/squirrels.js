// Grey squirrels under the trees of the apartments: they nibble, hop about, freeze when you come near, and then run for their tree and up the far side of its trunk.
// There are only ever a few, and they live where you are: one that is left far behind turns up at another tree further on.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { touch } from '../player/lite.js';

const HOMES = [[-1405, 985, 150], [1045, -1080, 200], [832, -330, 90]], MANY = touch ? 6 : 10, FAR = 75, SIZE = 1.12;      // Huntsville Landing, Summer Crossing, Nexus on Holmes
const rnd = (a, b) => a + Math.random() * (b - a), turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), ease = (k, dt) => 1 - Math.exp(-k * dt), UP = new THREE.Vector3(0, 1, 0);
const GREY = new THREE.Color(0x5a5047), RUST = new THREE.Color(0x67462d), PALE = new THREE.Color(0xb5ab9c), DARK = new THREE.Color(0x120f0c), FROST = new THREE.Color(0x857d72);
// a soft lump: middle, half sizes, color above, color below, tilt
function lump(x, y, z, a, b, c, top, low = top, tilt = 0, n = 12) {
  const g = new THREE.SphereGeometry(1, n, Math.round(n * .7)), P = g.attributes.position, C = new Float32Array(P.count * 3), k = new THREE.Color(); for (let i = 0; i < P.count; i++) { k.copy(low).lerp(top, THREE.MathUtils.smoothstep(P.getY(i), -.65, -.1)); k.toArray(C, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.deleteAttribute('uv'); return g.scale(a, b, c).rotateX(tilt).translate(x, y, z);
}
// All of it looks along -z. The body turns about the hips, so that it can sit up; head and tail are apart.
const body = () => mergeGeometries([lump(0, .062, 0, .043, .047, .07, GREY, PALE), lump(0, .064, -.07, .036, .041, .062, GREY, PALE), lump(0, .072, -.105, .026, .028, .036, GREY, PALE), ...[-1, 1].flatMap(s => [lump(s * .034, .045, .015, .021, .036, .043, RUST, GREY, .3), lump(s * .036, .01, -.012, .011, .009, .034, GREY), lump(s * .024, .034, -.1, .01, .032, .012, GREY, RUST, .25), lump(s * .024, .008, -.112, .009, .007, .018, RUST)])]);
const head = () => mergeGeometries([lump(0, .012, -.012, .027, .027, .034, GREY, PALE), lump(0, .003, -.043, .015, .014, .02, RUST, PALE), lump(0, .006, -.0625, .0045, .004, .004, DARK, DARK, 0, 6), ...[-1, 1].flatMap(s => [lump(s * .0165, .041, .004, .007, .015, .005, RUST, GREY, 0, 8), lump(s * .0235, .017, -.024, .0045, .006, .006, DARK, DARK, 0, 8)])]);
const tail = () => { const C = new THREE.CatmullRomCurve3([[0, -.004, -.004], [0, .008, .034], [0, .045, .062], [0, .1, .064], [0, .15, .052], [0, .19, .056], [0, .213, .078]].map(p => new THREE.Vector3(...p))), G = []; for (let i = 0; i < 15; i++) { const k = i / 14, p = C.getPoint(k), r = .012 + .03 * Math.sin(Math.PI * Math.min(1, k * .84 + .1)) ** .8, c = GREY.clone().lerp(FROST, .25 + .6 * k); G.push(lump(p.x, p.y, p.z, r * .92, r * 1.05, r, c, c, 0, 9)); } return mergeGeometries(G); };

export class Squirrels {
  // o: scene, terrain, physics (trunks are its soft posts), open(x, z): may one stand there, player
  constructor(o) {
    Object.assign(this, o); this.trees = HOMES.map(() => []); this.list = []; this.here = -1; const M = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }); this.parts = [body(), head(), tail()].map(g => { const m = new THREE.InstancedMesh(g, M, MANY); m.castShadow = true; m.frustumCulled = false; m.visible = false; m.count = 0; m.name = 'Squirrels'; o.scene.add(m); return m; });
    o.physics.world.forEachCollider(c => { if (!o.physics.soft.has(c.handle)) return; const s = c.shape, p = c.translation(), h = (s.halfHeight || 0) * 2; if (!(h > 3.2) || !(s.radius > .12) || s.radius > .7) return; HOMES.forEach(([x, z, r], i) => { if (Math.hypot(p.x - x, p.z - z) < r) this.trees[i].push({ x: p.x, z: p.z, r: s.radius, h, y: o.terrain.heightAt(p.x, p.z) }); }); });
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.one = new THREE.Vector3(SIZE, SIZE, SIZE); this.root = new THREE.Matrix4(); this.part = new THREE.Matrix4(); this.hip = new THREE.Matrix4();
  }
  spot(t, a = 1.2, b = 5.5) { for (let i = 0; i < 9; i++) { const w = rnd(0, 6.283), d = t.r + rnd(a, b), x = t.x + Math.cos(w) * d, z = t.z + Math.sin(w) * d; if (this.open(x, z) && this.open((x + t.x) / 2 + Math.cos(w) * t.r, (z + t.z) / 2 + Math.sin(w) * t.r) && !this.terrain.paved(x, z)) return { x, z }; } return null; }
  // Puts one under a tree some way off, never right before your eyes.
  settle(s, near) {
    const P = this.player.pos, L = this.trees[this.here], cam = this.camera; for (let i = 0; i < 14; i++) { const t = L[Math.floor(Math.random() * L.length)], d = Math.hypot(t.x - P.x, t.z - P.z); if (d < (near ? 13 : 28) || d > FAR - 12 || this.list.some(q => q !== s && q.t === t)) continue; if (!near) { const f = this.v.set(0, 0, -1).applyQuaternion(cam.quaternion); if ((t.x - P.x) * f.x + (t.z - P.z) * f.z > d * .55 && d < 45) continue; } const p = this.spot(t); if (!p) continue;
      Object.assign(s, { t, x: p.x, z: p.z, h: rnd(0, 6.283), state: 'eat', left: rnd(1, 6), up: 1, hop: rnd(0, 6), v: 0, climb: 0, on: true, side: 0, look: 0, flick: 0, n: 0 }); return; } s.on = false; s.left = rnd(1, 3);
  }
  to(s, state, left = 0) { s.state = state; s.left = left; }
  // One step towards a place on the ground; true when it is there
  go(s, x, z, v, dt) { const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz), h = Math.atan2(-dx, -dz); s.h += turn(s.h, h) * ease(12, dt); s.v = v; const k = Math.min(d, v * dt); if (d > 1e-4) { s.x += dx / d * k; s.z += dz / d * k; } s.hop += dt * (v > 3 ? 17 : 11); return d < .06 + v * dt; }
  think(s, dt) {
    const P = this.player, t = s.t, d = Math.hypot(P.pos.x - s.x, P.pos.z - s.z), scare = P.wheel ? 13 : P.speed > 4 ? 7.5 : 4.6, S = s.state; s.left -= dt; s.v = 0; if (d > FAR) return this.settle(s);
    const ground = S !== 'climb' && S !== 'cling' && S !== 'down'; if (ground && S !== 'run' && d < scare) { this.to(s, 'run'); return; }
    if (S === 'eat') { if (d < scare + 4) return this.to(s, 'watch', rnd(1, 2.5)); if (s.left < 0) { const p = Math.random() < .12 ? null : this.spot(t); if (p) { s.goal = p; this.to(s, 'hop', 6); } else this.to(s, 'run'); } }
    else if (S === 'watch') { s.h += turn(s.h, Math.atan2(s.x - P.pos.x, s.z - P.pos.z) + .5) * ease(5, dt); if (s.left < 0) this.to(s, d < scare + 4 ? 'watch' : 'eat', rnd(1.5, 5)); }
    else if (S === 'hop') { if (s.pause > 0) { s.pause -= dt; return; } if (Math.random() < dt * .7) s.pause = rnd(.2, .8); if (this.go(s, s.goal.x, s.goal.z, 1.5, dt) || s.left < 0) this.to(s, 'eat', rnd(2, 8)); }
    else if (S === 'run') { const a = Math.atan2(s.z - t.z, s.x - t.x), r = t.r + .05; if (this.go(s, t.x + Math.cos(a) * r, t.z + Math.sin(a) * r, 5.4, dt)) { s.side = a; s.climb = 0; s.top = Math.min(t.h * .55, rnd(2.6, 5.2)); this.to(s, 'climb'); } }
    else if (S === 'climb') { s.climb += dt * 2.6; s.v = 2.6; s.hop += dt * 15; this.hide(s, dt, 2.2); if (s.climb >= s.top) { s.climb = s.top; this.to(s, 'cling', rnd(4, 10)); } }
    else if (S === 'cling') { this.hide(s, dt, 1.6); if (s.left < 0) { if (d > 10) this.to(s, 'down'); else s.left = rnd(1, 3); } }
    else if (S === 'down') { s.climb -= dt * 1.3; s.v = 1.3; s.hop += dt * 11; if (d < 6) this.to(s, 'climb'); else if (s.climb <= .02) { s.climb = 0; const p = this.spot(t); s.x = t.x + Math.cos(s.side) * (t.r + .12); s.z = t.z + Math.sin(s.side) * (t.r + .12); s.h = Math.atan2(-Math.cos(s.side), -Math.sin(s.side)); if (p) { s.goal = p; this.to(s, 'hop', 6); } else this.to(s, 'eat', 3); } }
  }
  // Round the trunk, away from you
  hide(s, dt, k) { const P = this.player.pos, a = Math.atan2(s.t.z - P.z, s.t.x - P.x) + .55, d = turn(s.side, a), m = Math.max(-k * dt / s.t.r * .5, Math.min(k * dt / s.t.r * .5, d)); s.side += m; s.spin = m / Math.max(dt, 1e-3); }
  update(dt) {
    const P = this.player.pos; let here = -1; HOMES.forEach(([x, z, r], i) => { if (this.trees[i].length && Math.hypot(P.x - x, P.z - z) < r + FAR) here = i; });
    if (here !== this.here) { this.here = here; this.list = here < 0 ? [] : Array.from({ length: Math.min(MANY, Math.ceil(this.trees[here].length / 3)) }, () => ({ on: false })); for (const s of this.list) this.settle(s, true); } for (const m of this.parts) { m.visible = here >= 0; } if (here < 0) return;
    const time = this.time = (this.time || 0) + dt; let n = 0;
    for (const s of this.list) { if (!s.on) { if ((s.left -= dt) < 0) this.settle(s); continue; } this.think(s, dt); if (s.on) this.draw(s, n++, dt, time); }
    for (const m of this.parts) { m.count = n; m.instanceMatrix.needsUpdate = true; }
  }
  draw(s, i, dt, time) {
    const { m, q, v, root, hip, part } = this, wall = s.state === 'climb' || s.state === 'cling' || s.state === 'down', moving = s.v > .2, sit = !wall && !moving && (s.state === 'eat' || s.state === 'watch'), leap = moving ? Math.abs(Math.sin(s.hop * .5)) : 0;
    s.up += ((sit ? 1 : 0) - s.up) * ease(9, dt); if ((s.flick -= dt) < -2.5) s.flick = rnd(.3, .8) * (Math.random() < .5 ? 1 : 0);
    if (wall) { const c = Math.cos(s.side), z = Math.sin(s.side), r = s.t.r * (1 - .25 * s.climb / s.t.h) + .03, f = s.state === 'down' ? -1 : 1, F = new THREE.Vector3(0, f, 0), U = new THREE.Vector3(c, 0, z), R = new THREE.Vector3().crossVectors(U, F).negate(); root.makeBasis(R, U, F.clone().negate()); q.setFromRotationMatrix(root); s.x = s.t.x + c * r; s.z = s.t.z + z * r; v.set(s.x + c * leap * .02, s.t.y + s.climb + .08, s.z + z * leap * .02); }
    else { q.setFromAxisAngle(UP, s.h); v.set(s.x, this.terrain.heightAt(s.x, s.z) + leap * (s.v > 3 ? .11 : .055), s.z); }
    root.compose(v, q, this.one); const tip = s.up * .95 + (moving ? Math.cos(s.hop * .5) * Math.sign(Math.sin(s.hop * .5)) * .28 : 0), nib = s.state === 'eat' ? Math.sin(time * 21 + i) * .05 * s.up : 0;
    hip.makeRotationX(tip).setPosition(0, .012 * s.up, .02 * s.up); m.multiplyMatrices(root, hip); this.parts[0].setMatrixAt(i, m);
    part.makeRotationX(-tip * .85 + nib - .1 * s.up).setPosition(0, .083, -.125); m.multiply(part); this.parts[1].setMatrixAt(i, m);
    const lie = (wall ? 1.15 : 1.25) * (1 - s.up) - (s.flick > 0 ? Math.abs(Math.sin(time * 16)) * .35 : 0) + .05 * Math.sin(time * 1.7 + i) + (moving ? .16 * Math.sin(s.hop * .5) : 0); m.multiplyMatrices(root, part.makeRotationX(lie).setPosition(0, .055 - .02 * s.up, .055 + .015 * s.up)); this.parts[2].setMatrixAt(i, m);
  }
}
