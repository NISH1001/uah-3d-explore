import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { sign } from '../town/outer.js';
import { courtOpen } from './courtyard.js';
import { at, back, NORTH, T0, FLOOR, U, N } from './davidson.js';

// Two ways past the ticket hall: the glass doors of the Saturn V hall on the car park's side, and a gate where the walk along the hall meets the terrace. They stand open when the gate of the courtyard does (one clock).
// Whoever comes from inside can always leave: then they open by themselves, and shut again behind. That they follow the clock and where the gate stands is a guess.
const n0 = NORTH.s - NORTH.w / 2 + .05, n1 = NORTH.s + NORTH.w / 2 - .05, OUT = [-N[0], -N[1]], WEST = [-U[0], -U[1]];
export const DOORS = [{ a: at(n0, T0 + .12), b: at(n1, T0 + .12), out: OUT, base: FLOOR + .02, h: NORTH.h - .1, glass: true }, { a: at(139, T0 - .1), b: at(139, -2.95), out: WEST, base: FLOOR, h: 2, glass: false }];
const NEAR = 4.6, ease = v => v * v * (3 - 2 * v);
export class TimeDoors {
  constructor({ scene, physics, player }) {
    this.player = player; const S = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o }), M = { red: S(0xb3242b), iron: S(0x3a3e43, { metalness: .4 }), pane: S(0x9fb4bf, { transparent: true, opacity: .28, roughness: .08, metalness: .2, depthWrite: false }) }, box = new THREE.BoxGeometry(1, 1, 1);
    this.doors = DOORS.map(d => {
      const g = new THREE.Group(), w = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]) / 2, mid = [(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2], turn = Math.atan2(-d.out[1], d.out[0]);
      const leaves = [[d.a, d.b], [d.b, d.a]].map(([h, e]) => { const o = new THREE.Group(), put = (m, x, y, sx, sy, sz) => { const q = new THREE.Mesh(box, m); q.position.set(x, y, 0); q.scale.set(sx, sy, sz); q.castShadow = m !== M.pane; o.add(q); }, f = d.glass ? M.red : M.iron, l = w - .02, t0 = Math.atan2(-(e[1] - h[1]), e[0] - h[0]), D = (((turn - t0 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) * (d.glass ? 1.9 : 1);      // the glass doors fold back to the wall
        for (const x of [.04, l - .04]) put(f, x, d.h / 2, .08, d.h, .06); for (const y of [.06, d.h - .05]) put(f, l / 2, y, l, .1, .06); if (d.glass) { put(M.pane, l / 2, d.h / 2, l - .12, d.h - .16, .02); put(M.iron, l / 2, 1, l - .2, .05, .12); } else for (let i = 1; i < 14; i++) put(f, l * i / 14, d.h / 2, .025, d.h - .1, .025);
        o.position.set(h[0], d.base, h[1]); g.add(o); const body = physics.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(h[0], d.base, h[1])); physics.world.createCollider(RAPIER.ColliderDesc.cuboid(l / 2, d.h / 2 + .3, .05).setTranslation(l / 2, d.h / 2 + .3, 0), body); return { o, body, h, l, t0, D }; });
      for (const [t, y, H] of [['Way in: museum entrance', 0, .15], ['Open here at times', -.2, .11]]) { const at_ = d.glass ? [mid[0] + d.out[0] * .3, d.base + 3.22 + y, mid[1] + d.out[1] * .3] : [d.b[0] - N[0] * .95 + d.out[0] * .3, d.base + 1.3 + y, d.b[1] - N[1] * .95 + d.out[1] * .3]; const s = sign(t, 1.5, H, at_, [at_[0] + d.out[0] * 9, at_[1], at_[2] + d.out[1] * 9], '#f0f2f2'), b = new THREE.Mesh(box, M.iron); b.scale.set(1.6, H + .08, .03); b.position.set(at_[0] - d.out[0] * .03, at_[1], at_[2] - d.out[1] * .03); b.lookAt(at_[0] + d.out[0] * 9, at_[1], at_[2] + d.out[1] * 9); g.add(b, s); if (!d.glass && !y) { const q = new THREE.Mesh(box, M.iron); q.scale.set(.07, 2.6, .07); q.position.set(b.position.x, d.base + .1, b.position.z); g.add(q); } }
      scene.add(g); g.traverse(q => { if (q.isMesh) q.receiveShadow = false; }); const r = { ...d, g, w, mid, leaves, open: 0, held: false }; this.set(r, 0); return r; });
  }
  set(d, v) { d.open = v; for (const l of d.leaves) { const a = l.t0 + l.D * .97 * ease(v); l.o.rotation.y = a; l.body.setNextKinematicRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }); } }
  gap(l, v, x, z) { const a = l.t0 + l.D * .97 * ease(v), c = Math.cos(a), s = -Math.sin(a), t = Math.min(l.l, Math.max(0, (x - l.h[0]) * c + (z - l.h[1]) * s)); return Math.hypot(l.h[0] + c * t - x, l.h[1] + s * t - z); }
  // ready: the hall is drawn. Until then its glass doors stay shut for whoever comes from outside
  step(dt, ready = true) {
    const P = this.player.cur; for (const d of this.doors) {
      const x = P.x - d.mid[0], z = P.z - d.mid[1], r = Math.hypot(x, z); d.g.visible = r < 220; const near = r < NEAR && Math.abs(P.y - d.base) < 2, within = x * d.out[0] + z * d.out[1] < 0; d.held = near && (d.held || within);      // from inside it opens, and it stays open until whoever opened it has gone
      const want = courtOpen() && (ready || !d.glass) || d.held ? 1 : 0; if (want === d.open) continue; const v = r > 120 ? want : d.open + Math.max(-dt * .8, Math.min(dt * 1.2, want - d.open)); if (r < 120 && (!want && r < d.w + .8 || d.leaves.some(l => { const q = this.gap(l, v, P.x, P.z); return q < .6 && q < this.gap(l, d.open, P.x, P.z); }))) continue; this.set(d, v);
    }
  }
}
