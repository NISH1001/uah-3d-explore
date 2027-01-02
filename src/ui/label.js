import RAPIER from '@dimforge/rapier3d-compat';
import { Vector3 } from 'three';

// Names and speech over people's heads are pictures in the world, so a door frame or a corner used to cut them in half. Now each one is whole or not there:
// when the head can be seen, it is drawn over everything. Speech close to you is always whole, also through glass. Everything else stays behind walls as before.
const NEAR = 7, FAR = 22, SIDE = [0, .4, -.4], V = new Vector3(), K = new Vector3();
export class Labels {
  constructor(world, camera) { Object.assign(this, { world, camera, i: 0, seen: new WeakMap() }); this.ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }); this.solid = c => { const b = c.parent(); return !c.isSensor() && (!b || b.isFixed() || b.userData === 'door'); }; }
  // Is there a clear line from the eye to the head, or just beside it?
  clear(p) {
    const e = this.camera.position, y = p.y + 1.75, dx = p.x - e.x, dz = p.z - e.z, f = Math.hypot(dx, dz) || 1;
    return SIDE.some(s => { const d = { x: dx - dz / f * s, y: y - e.y, z: dz + dx / f * s }, L = Math.hypot(d.x, d.y, d.z); if (L < .6) return true; Object.assign(this.ray.origin, { x: e.x, y: e.y, z: e.z }); Object.assign(this.ray.dir, { x: d.x / L, y: d.y / L, z: d.z / L }); return !this.world.castRay(this.ray, L - .35, true, undefined, undefined, undefined, undefined, this.solid); });
  }
  update(lists, me) {
    const n = this.i = (this.i + 1) % 6, all = []; let k = 0;
    for (const l of lists) for (const p of l || []) {
      const b = p.bubble?.visible && p.bubble, t = p.tag?.visible && p.tag; if (!b && !t) continue; const d = Math.hypot(p.pos.x - me.x, p.pos.z - me.z); if (d > FAR) continue;
      if (!this.seen.has(p) || k++ % 6 === n) this.seen.set(p, this.clear(p.pos)); const c = this.seen.get(p); if (b) this.top(b, c || d < NEAR && Math.abs(p.pos.y - me.y) < 2, 21); if (t) this.top(t, c, 20); for (const s of [t, b]) if (s && !s.material.depthTest) all.push([d + (s === b ? .01 : 0), s]);
    }
    this.stack(all);
  }
  // People standing close together: names and speech are stacked instead of covering each other. The nearest stay where they are, the others move up.
  stack(all) {
    const P = this.camera.projectionMatrix.elements, put = []; all.sort((a, b) => a[0] - b[0]); for (const [, s] of all.slice(0, 14)) {
      s.getWorldPosition(V).applyMatrix4(this.camera.matrixWorldInverse); const z = -V.z; if (z < .3) continue; s.getWorldScale(K); const w = K.x * P[0] / z / 2, h = K.y * P[5] / z, x = V.x * P[0] / z, y0 = V.y * P[5] / z; let y = y0;
      for (let i = 0; i < 10; i++) { const o = put.find(o => Math.abs(o.x - x) < o.w + w && y < o.y + o.h && o.y < y + h); if (!o) break; y = o.y + o.h + .008; } put.push({ x, y, w, h }); const up = Math.min(4, (y - y0) / h), was = s.rise ?? up; s.rise = was + (up - was) * .25; s.center.y = -s.rise;
    }
  }
  top(s, on, order) { if (s.material.depthTest === !on) return; s.material.depthTest = !on; s.renderOrder = on ? order : 0; }
}
