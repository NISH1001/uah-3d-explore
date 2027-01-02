import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { at, inMuseum, FLOOR, SHOP, REC, EAST, EAST2, NORTH } from './museum.js';
import { inHall, at as hall, LEN, PORTAL, FLOOR as UP } from './davidson.js';
import { inLower, inUpper, WIN, YARD, EASTDOOR, P0, P1, LOW } from './lobbyplan.js';
import { park, GATES, PORCH, RAISE, SOUTH } from './museumrooms.js';

// Glass leaves in every way into the main building. Its rooms are fetched when one comes near; until they are drawn the leaves stay shut, so that nobody walks into a building without a floor. Then they slide apart.
// The bodies move by themselves (kinematic): the guide, who looks for fixed walls only, finds its way through them.
const line = (p, q, y, h) => ({ p, q, y, h }), eastern = e => line(at(REC.a - .02, e.b - e.w / 2), at(REC.a - .02, e.b + e.w / 2), SHOP, e.h);
const WAYS = [eastern(EAST), eastern(EAST2), line(at(NORTH.a - NORTH.w / 2, .06), at(NORTH.a + NORTH.w / 2, .06), SHOP, NORTH.h), ...GATES.map(([a, b]) => line(at(...park(a, PORCH.t + .1)), at(...park(b, PORCH.t + .1)), FLOOR + RAISE, 2.2)), line(at(SOUTH.a0, 76), at(SOUTH.a1, 76), FLOOR, SOUTH.h)];
// The same for the Davidson Center: from the courtyard into the lower lobby, its east door, from the terrace into the upper lobby and into the hall. (The glass doors on the car park's side: src/places/rocket-center/timedoors.js.)
const middle = (a, b, w, y, h) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = e => [0, 1].map(i => (a[i] + b[i]) / 2 + (b[i] - a[i]) / l * e * w / 2); return line(f(-1), f(1), y, h); };
export const DAVIDSON = { name: 'Davidson Center doors', within: (x, z, y) => inHall(x, z) || inLower(x, z, y) || inUpper(x, z, y), ways: [middle(WIN[YARD.i], WIN[YARD.i + 1], YARD.w, LOW, YARD.h), middle(EASTDOOR.a, EASTDOOR.b, EASTDOOR.w, LOW, EASTDOOR.h), middle(P1, P0, 2.4, UP, 2.6), line(hall(LEN + .06, PORTAL.t - PORTAL.w / 2), hall(LEN + .06, PORTAL.t + PORTAL.w / 2), UP, PORTAL.h)] };
export class MuseumDoors {
  constructor({ scene, physics, front, camera, player, guide }, { ways = WAYS, within = (x, z) => inMuseum(x, z), name = 'museum doors' } = {}) {
    Object.assign(this, { camera, player, guide, within, mid: ways[Math.min(2, ways.length - 1)].p, held: false });
    const steel = new THREE.MeshStandardMaterial({ color: 0x3a3e43, roughness: .5, metalness: .4, name: 'nocollide' }); this.open = 0; this.g = new THREE.Group(); this.g.name = name; scene.add(this.g);
    this.leaves = ways.flatMap(({ p, q, y, h }) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], turn = Math.atan2(-u[1], u[0]), w = l / 2; return [-1, 1].map(e => {
      const o = new THREE.Group(), bar = (x, v, sx, sy, sz) => new THREE.BoxGeometry(sx, sy, sz).translate(x, v, 0); o.add(new THREE.Mesh(bar(0, 0, w - .06, h - .1, .03), front.mat), new THREE.Mesh(mergeGeometries([...[-1, 1].flatMap(s => [bar(s * (w / 2 - .035), 0, .07, h, .06), bar(0, s * (h / 2 - .04), w, .08, .06)]), bar(-e * (w / 2 - .14), -.1, .04, .5, .12)]), steel));
      o.rotation.y = turn; this.g.add(o); const c = [(p[0] + q[0]) / 2 + u[0] * e * w / 2, y + h / 2, (p[1] + q[1]) / 2 + u[1] * e * w / 2], body = physics.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(...c).setRotation({ x: 0, y: Math.sin(turn / 2), z: 0, w: Math.cos(turn / 2) })), shape = physics.world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2 + .3, .06), body); return { o, c, u, e, w, body, shape }; }); });
    this.put();
  }
  put() { const f = this.open, k = f * f * (3 - 2 * f); for (const { o, c, u, e, w } of this.leaves) o.position.set(c[0] + u[0] * e * w * k, c[1], c[2] + u[1] * e * w * k); }
  // ready: the rooms are drawn. Whoever is inside all the same (led there, or the rooms do not load) can always leave: then the leaves open too, until that one is well outside
  step(dt, ready) {
    const P = this.player.pos, near = Math.min(...this.leaves.map(l => Math.hypot(l.c[0] - P.x, l.c[2] - P.z))); this.held = this.within(P.x, P.z, P.y) ? this.held || near > 1.6 : this.held && near < 3; const to = ready || this.held ? 1 : 0, e = this.camera.position; this.g.visible = this.open < 1 && !!this.guide.grounds?.ready && Math.hypot(e.x - this.mid[0], e.z - this.mid[1]) < 260; if (to === this.open) return; if (!to) this.open = 0; else this.open = Math.min(1, this.open + dt * 1.8);
    for (const l of this.leaves) l.shape.setEnabled(this.open < .75); this.put();
  }
}
