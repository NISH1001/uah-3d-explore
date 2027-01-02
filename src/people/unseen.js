// People go on living where nobody looks: they keep their way, errands and plans. Only what is for the eye rests meanwhile: arms, legs and faces, and working out where every bone is.
// Whoever is out of sight also takes three steps in one, never longer than a step the game takes anyway when it is slow.
import * as THREE from 'three';

const F = new THREE.Frustum(), M = new THREE.Matrix4(), S = new THREE.Sphere(), D = new THREE.Vector3(), LONG = .051;
export class Unseen {
  // o: camera, lakes, sun (towards it), hidden (hidden.js), all(): lists of people
  constructor(o) { Object.assign(this, o); this.away = 0; this.off = false; }
  sees(x, y, z, r) { S.center.set(x, y, z); S.radius = r; return F.intersectsSphere(S); }
  // Can he be seen, or his shadow, or his image in a lake? With room for a quick turn of the head.
  seen(p, e) {
    const { x, y, z } = p.pos, d = Math.hypot(x - e.x, y - e.y, z - e.z); if (d < 14) return true; const r = 2 + d * .1; if (this.sees(x, y + 1, z, r)) return true;
    if (d < 75 && this.sun.y > 0) { const L = Math.min(14, 1 / Math.max(.05, this.sun.y)); if (this.sees(x - this.sun.x * L, y + 1 - this.sun.y * L, z - this.sun.z * L, r + L)) return true; }
    for (const l of this.lakes) if (this.sees(x, 2 * l.level - y - 1, z, r)) return true; return false;
  }
  // Before anybody moves. all: something else looks too, such as a mirror; none: nobody can be seen at all
  before(all, none) {
    const c = this.camera; c.updateMatrixWorld(); F.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); const e = D.setFromMatrixPosition(c.matrixWorld); let n = 0;
    for (const L of this.all()) for (const p of L) { if (!p.rig || p === this.me) continue; const was = p.away, a = p.away = !this.off && !all && (none || !this.seen(p, e)); if (a) n++; if (a !== was) { const R = p.rig.root; R.still_ = true; R.visible = !a; p.rig.rests = a; } } this.away = n;
  }
}
// How long a step this one takes now; 0: none yet, it is added to the next.
export function turnOf(p, dt) { const t = (p.due || 0) + dt; if (p.away && !p.talking && !p.aboard && !p.crossing && !p.pushing && t + dt < LONG + .001) { p.due = t; return 0; } p.due = 0; return t; }
