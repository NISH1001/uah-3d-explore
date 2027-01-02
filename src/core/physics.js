import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { trunkRadius } from '../world/trees.js';
import { push } from '../people/movers.js';

export const STEP = 1 / 60;
const R = RAPIER, FEET = .8;   // capsule centre above the soles

export class Physics {
  static async create(...a) { await R.init(); return new Physics(...a); }
  constructor(terrain, solids, trees, lakes, scene) {
    Object.assign(this, { terrain, lakes, scene, items: [], soft: new Set(), folk: new Map() });
    const w = this.world = new R.World({ x: 0, y: -9.81, z: 0 }); w.timestep = STEP; w.mapNewSoftBodies = () => {};      // after every step the engine goes through thousands of walls and trees to look for pieces that torn cloth left behind; there is no cloth here
    // Next to each shape in the engine there is a copy of it here, points and triangles, for whoever asks what shape it is. That copy is made again when asked for, so it need not stay.
    const make = w.createCollider; w.createCollider = function (...a) { const c = make.apply(this, a); c.clearShapeCache(); return c; };
    for (const T of [terrain, ...terrain.more || []]) {
      const { cell } = T.g, m = T === terrain ? 0 : cell > 2 ? 1 : 2, nx = T.g.nx + 2 * m, nz = T.g.nz + 2 * m, hs = new Float32Array(nx * nz);      // more ground reaches two cells over its neighbours: nothing can slip through where they meet
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) hs[i * nz + j] = T.under && i >= m && j >= m && i < nx - m && j < nz - m ? T.h[(j - m) * T.g.nx + i - m] : m ? terrain.heightAt(T.g.x0 + (i - m) * cell, T.g.z0 + (j - m) * cell) : T.h[j * nx + i];
      w.createCollider(R.ColliderDesc.heightfield(nz - 1, nx - 1, hs, { x: (nx - 1) * cell, y: 1, z: (nz - 1) * cell }).setTranslation(T.g.x0 + T.w / 2, 0, T.g.z0 + T.d / 2).setFriction(.9));
    }
    for (const s of solids) { s.updateMatrixWorld(true); s.traverse(o => this.firm(o)); }
    for (const [x, z, h] of trees) { const c = w.createCollider(R.ColliderDesc.cylinder(h * .25, trunkRadius(h)).setTranslation(x, terrain.heightAt(x, z) + h * .25 - .2, z)); this.soft.add(c.handle); }
    this.cars = new Set(); this.pinch = this.edged = 0;      // parked cars (traffic.js), for `move`
    this.body = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()); this.capsule = w.createCollider(R.ColliderDesc.capsule(.5, .3).setCollisionGroups(0x0001ffff), this.body);
    const c = this.ctl = w.createCharacterController(.02); c.enableAutostep(.32, .2, false); this.high = .22; c.setMaxSlopeClimbAngle(.87); c.setMinSlopeSlideAngle(.96); this.ray = new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
    w.step();
  }
  // One thing that does not move: whatever one can bump into, as it stands in the world.
  firm(o) {
    if (!o.isMesh || o.material.name === 'nocollide') return; const w = this.world, terrain = this.terrain, v = new THREE.Vector3(), p = o.geometry.attributes.position, V = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray(V, i * 3);
    if (o.userData.hull) { w.createCollider(R.ColliderDesc.convexHull(V).setFriction(0)); return; }   // one body without seams: on the seam between two triangles of an upright wall one could stand, and climb it by jumping
    if (o.userData.hulls) { for (let i = 0; i < V.length; i += 24) w.createCollider(R.ColliderDesc.convexHull(V.slice(i, i + 24)).setFriction(0)); return; }   // the same, many in one: eight corners each
    if (o.name.startsWith('Steps')) {   // walk stairs as a ramp over the nosings, easing in from the ground
      if (o.userData.foot) { w.createCollider(R.ColliderDesc.convexHull(Float32Array.from([...V, ...o.userData.foot])).setFriction(.8)); return; }   // stairs that say themselves where they meet the ground
      const b = new THREE.Box3().setFromArray(V), x = b.max.x + .36, y = terrain.heightAt(x, (b.min.z + b.max.z) / 2) + .01;
      w.createCollider(R.ColliderDesc.convexHull(Float32Array.from([...V, x, y, b.min.z, x, y, b.max.z])).setFriction(.8)); return;
    }
    w.createCollider(R.ColliderDesc.trimesh(V, o.geometry.index ? new Uint32Array(o.geometry.index.array) : Uint32Array.from({ length: p.count }, (_, i) => i)).setFriction(.8));
  }
  lakeAt(x, z) { return this.lakes.find(l => l.depthAt(x, z) > 0); }
  // Move the walker's feet; returns the distance really covered after sliding along walls.
  // Between furniture one turns sideways: a narrower body of the same height, for small rooms, that steps over what lies about below the knee.
  slim(on, low) { this.thin = on; const r = on ? .17 : .3; this.capsule.setRadius(r); this.capsule.setHalfHeight(FEET - r); this.ctl.enableAutostep(on && !low ? .5 : .32, on ? .08 : .2, false); }
  move(feet, d, snap) {
    if (this.load > .01) { const k = 1 - .6 * this.load; d = { x: d.x * k, y: d.y, z: d.z * k }; }      // something heavy in front of you slows you down
    // On the way up a step (see below): first up, a little in each picture, then level ahead until the feet stand on it.
    let S = this.rise; if (S && (!snap || d.x * S.u + d.z * S.w < Math.max(.002, Math.hypot(d.x, d.z) * .5) || Math.hypot(feet.x - S.x, feet.y - S.y, feet.z - S.z) > .01)) S = this.rise = null;
    if (S?.up > 0) { const y = Math.min(.06, S.up); S.up -= y; feet.y += y; S.y = feet.y; return { m: { x: 0, y, z: 0 }, wall: false, grounded: true }; }
    if (S) d = { x: d.x, y: 0, z: d.z };
    this.body.setTranslation({ x: feet.x, y: feet.y + FEET, z: feet.z }, true); this.world.propagateModifiedBodyPositionsToColliders();
    if (snap && !S) this.ctl.enableSnapToGround(.35); else this.ctl.disableSnapToGround();
    // People are soft: you slide round them and get eased apart, so nobody can lock together.
    // In a narrow hall two of them can fill the whole width: after most of a second of getting nowhere, they let you squeeze past.
    const ask = Math.hypot(d.x, d.z); let met = false; if (this.squeeze > 0) this.squeeze--; else for (const q of this.folk.values()) { if (!q.on || q.coming || (q.hidden && !q.inn) || Math.abs(q.pos.y - feet.y) > 1.5) continue; let x = feet.x - q.pos.x, z = feet.z - q.pos.z, r = Math.hypot(x, z); if (r > .6) continue; met = true; if (r < .01) { x = .01; z = 0; r = .01; } x /= r; z /= r;
      const into = Math.min(0, d.x * x + d.z * z), side = d.x * -z + d.z * x < 0 ? -1 : 1, out = Math.min(.03, Math.max(0, .57 - r) * .15); d = { x: d.x + x * (out - into) + z * into * side * .45, y: d.y, z: d.z + z * (out - into) - x * into * side * .45 }; }
    this.ctl.computeColliderMovement(this.capsule, d, R.QueryFilterFlags.EXCLUDE_DYNAMIC, undefined, c => !this.folk.has(c.handle)); let m = this.ctl.computedMovement();
    // Pressed against a wall or a handrail, above all on a slope, the solver loses most of the way along it. Then ask again for just the part that runs along the wall.
    if (ask > .004) for (let i = 0, n = this.ctl.numComputedCollisions(); i < n; i++) {
      const q = this.ctl.computedCollision(i).normal1, l = Math.hypot(q.x, q.z); if (Math.abs(q.y) > .55 || l < .1) continue; let x = q.x / l, z = q.z / l, k = d.x * x + d.z * z; if (k > 0) { x = -x; z = -z; k = -k; }
      const tx = d.x - x * k, tz = d.z - z * k, t = Math.hypot(tx, tz); if (t < ask * .15 || (m.x * tx + m.z * tz) / t > t * .8) continue;
      const old = { x: m.x, y: m.y, z: m.z }, ask2 = up => { this.ctl.computeColliderMovement(this.capsule, { x: tx + x * .002, y: up, z: tz + z * .002 }, R.QueryFilterFlags.EXCLUDE_DYNAMIC, undefined, c => !this.folk.has(c.handle)); m = this.ctl.computedMovement(); }; ask2(d.y);
      // Floor and the corner of a wall together can lock the solver for good: a centimetre up, and it lets go. Without a gain it stays on the ground.
      if (snap && (m.x * tx + m.z * tz) / t < t * .2) { const low = { x: m.x, y: m.y, z: m.z }; ask2(.01); if ((m.x * tx + m.z * tz) / t < t * .5) m = low; }
      if (m.x * tx + m.z * tz < old.x * tx + old.z * tz) m = old; break;
    }
    // Caught on something that sticks out a little, a door frame or a corner: if there is room within a hand's width to one side, slip round it.
    if (snap && !met && ask > .003 && m.x * d.x + m.z * d.z < ask * ask * .25) {
      const at = this.body.translation(), go = (x, y, z, mx, my, mz) => { this.body.setTranslation({ x, y, z }, true); this.world.propagateModifiedBodyPositionsToColliders(); this.ctl.computeColliderMovement(this.capsule, { x: mx, y: my, z: mz }, R.QueryFilterFlags.EXCLUDE_DYNAMIC, undefined, c => !this.folk.has(c.handle)); const r = this.ctl.computedMovement(); return { x: r.x, y: r.y, z: r.z }; }, u = d.x / ask, w = d.z / ask, { x, y, z } = at;
      // At a low step the solver slips back off the edge in every picture, most of all when one walks slowly. If there is a flat top ahead, no higher than a real step, and room to stand on it, one goes up by hand.
      const a = go(x, y, z, 0, this.high, 0); if (a.y > .03) { const b = go(x, y + a.y, z, u * .3, 0, w * .3); if (b.x * u + b.z * w > .28 && Math.abs(b.y) < .01) { const c = go(x + b.x, y + a.y, z + b.z, 0, -a.y - .05, 0), rise = a.y + c.y; let flat = false; for (let i = 0; i < this.ctl.numComputedCollisions(); i++) if (Math.abs(this.ctl.computedCollision(i).normal1.y) > .98) flat = true; if (flat && rise > .02 && rise < this.high) { this.rise = { u, w, up: rise + .005, left: .32, x: feet.x, y: feet.y, z: feet.z }; return { m: { x: 0, y: 0, z: 0 }, wall: false, grounded: true }; } } }
      if (ask > .01) for (const s of this.slip < 0 ? [-1, 1] : [1, -1]) { const px = -w * s, pz = u * s, a = go(x, y, z, px * .14, 0, pz * .14); if (a.x * px + a.z * pz < .12) continue; const b = go(x + a.x, y + a.y, z + a.z, u * .2, 0, w * .2); if (b.x * u + b.z * w < .15) continue; this.slip = s; m = go(x, y, z, px * ask * .7, d.y, pz * ask * .7); break; }
    }
    // Pressed against a low edge the solver now and then puts one some way into the floor: never lower than what lies under the feet.
    if (snap && m.y < -.04) { const r = this.down ||= new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); r.origin.x = feet.x + m.x; r.origin.y = feet.y + .5; r.origin.z = feet.z + m.z; const h = this.world.castRay(r, .5 - m.y, false, R.QueryFilterFlags.ONLY_FIXED | R.QueryFilterFlags.EXCLUDE_SENSORS); if (h) m = { x: m.x, y: Math.max(m.y, Math.min(0, .5 - h.timeOfImpact)), z: m.z }; }
    // Between two parked cars there can be less room than one is broad. After a moment of getting nowhere against one of them, one turns sideways, and stays so until there is room again.
    if (this.cars.size) { let car = false; for (let i = 0, n = this.ctl.numComputedCollisions(); i < n; i++) if (this.cars.has(this.ctl.computedCollision(i).collider?.handle)) car = true;
      if (this.edged) { if (car) this.edged = 1; else if (++this.edged > 40 && !this.world.intersectionWithShape({ x: feet.x, y: feet.y + FEET + .15, z: feet.z }, { x: 0, y: 0, z: 0, w: 1 }, this.whole ||= new R.Capsule(.4, .3), undefined, undefined, undefined, undefined, c => this.cars.has(c.handle))) { this.edged = 0; const r = this.thin ? .17 : .3; this.capsule.setRadius(r); this.capsule.setHalfHeight(FEET - r); } }
      else if (car && ask > .004 && Math.hypot(m.x, m.z) < ask * .3) { if (++this.pinch > 8) { this.pinch = 0; this.edged = 1; this.capsule.setRadius(.15); this.capsule.setHalfHeight(FEET - .15); } } else if (ask > .004) this.pinch = 0; }
    feet.x += m.x; feet.y += m.y; feet.z += m.z; if (S && (S.left -= Math.hypot(m.x, m.z)) > 0) { S.x = feet.x; S.y = feet.y; S.z = feet.z; } else if (S) this.rise = null; if (!met || ask < .008 || !this.mark || Math.hypot(feet.x - this.mark.x, feet.z - this.mark.z) > .3) { this.jam = 0; this.mark = { x: feet.x, z: feet.z }; } else this.jam++; if (this.jam > 45) { this.jam = 0; this.squeeze = 50; } let wall = false; for (let i = 0; i < this.ctl.numComputedCollisions(); i++) if (Math.abs(this.ctl.computedCollision(i).normal1.y) < .55) wall = true;
    return { m, wall, grounded: !!S || this.ctl.computedGrounded() };
  }
  // The same for a ball of radius r: how far it can roll from here without touching a wall, a closed door or the ground.
  roam(from, dir, max, r) {
    const B = this.balls ||= new Map(), ball = B.get(r) || B.set(r, new R.Ball(r)).get(r), h = this.world.castShape(from, { x: 0, y: 0, z: 0, w: 1 }, dir, ball, 0, max, true, R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, this.capsule, undefined, c => !this.soft.has(c.handle) && !this.folk.has(c.handle) && !(c.parent()?.isKinematic() && c.parent().userData !== 'door'));
    return h ? Math.max(0, h.time_of_impact - .02) : max;
  }
  clear(from, dir, max) {   // camera boom: thin trunks do not count
    Object.assign(this.ray.origin, { x: from.x, y: from.y, z: from.z }); Object.assign(this.ray.dir, { x: dir.x, y: dir.y, z: dir.z });
    const h = this.world.castRay(this.ray, max + .25, true, R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_KINEMATIC, undefined, undefined, undefined, c => !this.soft.has(c.handle)); return h ? Math.max(.35, h.timeOfImpact - .25) : max;
  }
  add(mesh, r, { density, bounce, buoy, kick = false, life = Infinity, vel, damp = .25 }) {
    const p = mesh.position, b = this.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setCcdEnabled(true).setAngularDamping(kick ? 2.2 : .9).setLinearDamping(damp));
    this.world.createCollider(R.ColliderDesc.ball(r).setDensity(density).setRestitution(bounce).setFriction(.7), b); if (vel) b.setLinvel(vel, true);
    const it = { mesh, b, r, buoy, kick, life, wet: 0, cool: 0, a: p.clone(), c: p.clone(), qa: new THREE.Quaternion(), qc: new THREE.Quaternion() }; this.items.push(it); this.scene.add(mesh); return it;
  }
  step(player) {
    let load = 0;
    for (let i = this.items.length; i--;) {
      const it = this.items[i], b = it.b, p = b.translation(), v = b.linvel(); it.life -= STEP; it.cool -= STEP;
      if (it.life < 0 || p.y < -40) { this.world.removeRigidBody(b); this.scene.remove(it.mesh); this.items.splice(i, 1); continue; }
      if (it.mover) { const c = player.cur; load = Math.max(load, push(it, c.y, c.x, c.z, player.vel.x, player.vel.z, .3, 170, STEP)); const n = this.cat; if (n && n.v > .1) push(it, n.pos.y, n.pos.x - Math.sin(n.h) * .16, n.pos.z - Math.cos(n.h) * .16, -Math.sin(n.h) * n.v, -Math.cos(n.h) * n.v, .13, 16, STEP); if (p.y < it.floor - 1) { b.setTranslation(it.mover.home[0], true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); } continue; }
      const l = this.lakeAt(p.x, p.z), sub = l ? Math.min(1, Math.max(0, (l.level - p.y + it.r) / (2 * it.r))) : 0;
      if (sub > 0) {
        const flat = Math.hypot(v.x, v.z), hit = it.wet === 0 && v.y < -.4;
        if (hit) l.drop(p.x, p.z, it.r * 2 + .3, -Math.min(.5, .05 + Math.abs(v.y) * .07));
        if (hit && !it.kick && flat > 6 && -v.y / flat < .55) { b.setLinvel({ x: v.x * .78, y: -v.y * .5, z: v.z * .78 }, true); b.setTranslation({ x: p.x, y: l.level + it.r * 1.05, z: p.z }, true); continue; }   // a flat, fast stone skips
        const m = b.mass(), k = Math.min(.5, 3.2 * sub * STEP);
        b.applyImpulse({ x: -v.x * k * m * .5, y: (9.81 * it.buoy * sub * STEP - v.y * k) * m, z: -v.z * k * m * .5 }, true);
        if (it.kick && (it.ring = (it.ring || 0) - STEP) < 0 && flat > .15) { it.ring = .12; l.drop(p.x, p.z, .4, -.03); }
      }
      it.wet = sub;
      if (it.kick && it.cool < 0 && player.speed > .4) { const dx = p.x - player.cur.x, dz = p.z - player.cur.z, d = Math.hypot(dx, dz), vx = player.vel.x, vz = player.vel.z, s = Math.hypot(vx, vz);
        if (d < .62 && Math.abs(p.y - player.cur.y) < .9 && dx * vx + dz * vz > 0) { it.cool = .22; b.setLinvel({ x: vx * 1.35 + dx / d * s * .45, y: .5 + s * .42, z: vz * 1.35 + dz / d * s * .45 }, true); } }
    }
    this.load = load; this.world.step();
    for (const it of this.items) { it.a.copy(it.c); it.qa.copy(it.qc); it.c.copy(it.b.translation()); it.qc.copy(it.b.rotation()); }
  }
  render(alpha) { for (const it of this.items) { it.mesh.position.lerpVectors(it.a, it.c, alpha); it.mesh.quaternion.slerpQuaternions(it.qa, it.qc, alpha); if (it.shade) { const s = it.shade, h = it.mesh.position.y - it.floor - it.r; s.position.set(it.mesh.position.x, it.floor + .008, it.mesh.position.z); s.rotation.y = Math.atan2(2 * (it.mesh.quaternion.w * it.mesh.quaternion.y + it.mesh.quaternion.x * it.mesh.quaternion.z), 1 - 2 * (it.mesh.quaternion.y ** 2 + it.mesh.quaternion.x ** 2)); s.visible = h < .5; } } }
}

export function soccerBall() {
  const g = new THREE.IcosahedronGeometry(.13, 12), n = g.attributes.position, col = new Float32Array(n.count * 3), ico = new THREE.IcosahedronGeometry(1, 0).attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i).normalize(); let m = -1; for (let j = 0; j < ico.count; j++) m = Math.max(m, v.dot(c.fromBufferAttribute(ico, j).normalize())); col.fill(m > .935 ? .03 : .85, i * 3, i * 3 + 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45 })); m.castShadow = true; return m;
}
