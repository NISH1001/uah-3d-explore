// Answers for the cat what src/places/campus/inside.js answers in the big building, for any small set of rooms made of boxes: where the floor is free, which way leads round the furniture, how far the camera may go.
import RAPIER from '@dimforge/rapier3d-compat';
const CELL = .07, BODY = .11, F = RAPIER.QueryFilterFlags;
export class Rooms {
  // at: the corner everything is measured from, turn: the way in, area: [from, to, near, far] in meters
  constructor(world, at, turn, [u0, u1, d0, d1]) {
    Object.assign(this, { world_: world, at, c: Math.cos(turn), s: Math.sin(turn), u0, d0, W: Math.ceil((u1 - u0) / CELL), H: Math.ceil((d1 - d0) / CELL), D: { base: at[1] }, visitors: [] }); this.ok = new Uint8Array(this.W * this.H); this.floor = [0, 0, 0, 0, 0, 2.4]; this.ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
  }
  // Looks where the floor is free; the walls have to be in the physics world for a step already.
  scan() {
    const { world_: world, at } = this, box = new RAPIER.Cuboid(BODY, .14, BODY), down = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
    for (let j = 0; j < this.H; j++) for (let i = 0; i < this.W; i++) { const [x, z] = this.world(...this.mid(i, j)), hit = world.intersectionWithShape({ x, y: at[1] + .2, z }, { x: 0, y: 0, z: 0, w: 1 }, box, F.EXCLUDE_DYNAMIC | F.EXCLUDE_KINEMATIC | F.EXCLUDE_SENSORS); Object.assign(down.origin, { x, y: at[1] + .3, z }); this.ok[j * this.W + i] = !this.bar?.(x, z) && !hit && world.castRay(down, .5, true, F.ONLY_FIXED) ? 1 : 0; }
    const s = this.id(...this.spot(0, 1.2) || [0, 1.2]), q = [s], got = new Uint8Array(this.ok.length); if (s >= 0) got[s] = 1; for (let h = 0; h < q.length; h++) { const k = q[h], x = k % this.W; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = k + v * this.W + u; if (x + u >= 0 && x + u < this.W && this.ok[n] && !got[n]) { got[n] = 1; q.push(n); } } } this.ok = got;      // only what can be reached from the door
  }
  mid(i, j) { return [this.u0 + (i + .5) * CELL, this.d0 + (j + .5) * CELL]; }
  id(u, d) { const i = Math.floor((u - this.u0) / CELL), j = Math.floor((d - this.d0) / CELL); return i < 0 || j < 0 || i >= this.W || j >= this.H ? -1 : j * this.W + i; }
  world(u, d) { return [this.at[0] + u * this.c - d * this.s, this.at[2] - u * this.s - d * this.c]; }
  toPlan(x, z) { const a = x - this.at[0], b = z - this.at[2]; return [a * this.c - b * this.s, -a * this.s - b * this.c]; }
  room(x, z) { return this.id(...this.toPlan(x, z)) < 0 ? null : this.floor; }
  free(u, d) { return this.ok[this.id(u, d)] === 1; }
  open_(a, b) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .04) || 1; for (let i = 0; i <= n; i++) if (!this.free(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; }
  spot(u, d) { let b = null, m = 1.44; for (let k = 0; k < this.ok.length; k++) { if (!this.ok[k]) continue; const p = this.mid(k % this.W, Math.floor(k / this.W)), e = (p[0] - u) ** 2 + (p[1] - d) ** 2; if (e < m) { m = e; b = p; } } return b; }
  way(from, to) {
    const a = this.spot(...this.toPlan(...from)), b = this.spot(...this.toPlan(...to)); if (!a || !b) return null; const { W, ok } = this, s = this.id(...a), e = this.id(...b), par = new Int32Array(ok.length).fill(-1), q = [s]; par[s] = s;
    for (let h = 0; h < q.length && par[e] < 0; h++) { const k = q[h], x = k % W; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = k + v * W + u; if (x + u < 0 || x + u >= W || n < 0 || n >= ok.length || !ok[n] || par[n] >= 0) continue; par[n] = k; q.push(n); } }
    if (par[e] < 0) return null; const L = []; for (let k = e; ; k = par[k]) { L.push(this.mid(k % W, Math.floor(k / W))); if (k === s) break; } L.reverse(); const out = [L[0]]; for (let i = 0; i < L.length - 1;) { let j = L.length - 1; while (j > i + 1 && !this.open_(L[i], L[j])) j--; out.push(L[j]); i = j; } return out.map(p => this.world(...p));
  }
  boom(eye, back, side, d) { Object.assign(this.ray.origin, { x: eye.x, y: eye.y, z: eye.z }); Object.assign(this.ray.dir, { x: back.x, y: back.y, z: back.z }); const h = this.world_.castRay(this.ray, d + .15, true, F.ONLY_FIXED | F.EXCLUDE_SENSORS); return h ? Math.max(.05, h.timeOfImpact - .15) : d; }
}
