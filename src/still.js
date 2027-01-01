// Most of the campus never moves, yet three works out where every single piece is, again and again, every time a picture is drawn. This does it only for what has
// moved since the last time, or whose parent has. The outcome is the same to the last digit.
import { Object3D } from 'three';

// One long list with 13 numbers for each piece, in the order they are visited, which is quicker to go through than 20 000 small ones. `was_` is where a piece begins:
// 0-9 the position, turn and size that `matrix` was made from; 10 how often this one has moved; 11 how often its parent had when this one was last worked out, so a
// piece that was taken out and put back is caught too; 12 whether `matrix` is new since then, because others may ask for one in between
let W = new Float64Array(13 * 32768), end = 0; const free = [], gone = new FinalizationRegistry(k => free.push(k));
function room(o) {
  let k = free.pop(); if (k === undefined) { k = end; end += 13; if (end > W.length) { const w = new Float64Array(W.length * 2); w.set(W); W = w; } }
  W.fill(0, k, k + 13); W[k] = NaN; W[k + 11] = -1; o.under_ = null; gone.register(o, k); return o.was_ = k;
}
const compose = Object3D.prototype.updateMatrix;
Object3D.prototype.updateMatrix = function () {
  compose.call(this); const k = this.was_; if (k === undefined) return; const p = this.position, q = this.quaternion, s = this.scale;
  if (W[k] === p.x && W[k + 1] === p.y && W[k + 2] === p.z && W[k + 3] === q._x && W[k + 4] === q._y && W[k + 5] === q._z && W[k + 6] === q._w && W[k + 7] === s.x && W[k + 8] === s.y && W[k + 9] === s.z) return;      // three asks for this whenever somebody wants to know where a thing is, also of the scene itself: then all of it counted as moved
  W[k] = p.x; W[k + 1] = p.y; W[k + 2] = p.z; W[k + 3] = q._x; W[k + 4] = q._y; W[k + 5] = q._z; W[k + 6] = q._w; W[k + 7] = s.x; W[k + 8] = s.y; W[k + 9] = s.z; W[k + 12] = 1;
};
Object3D.prototype.updateMatrixWorld = function (force) {
  const up = this.parent; let k = this.was_; if (k === undefined) k = room(this);
  if (this.matrixAutoUpdate) {
    const p = this.position, q = this.quaternion, s = this.scale;
    if (W[k] !== p.x || W[k + 1] !== p.y || W[k + 2] !== p.z || W[k + 3] !== q._x || W[k + 4] !== q._y || W[k + 5] !== q._z || W[k + 6] !== q._w || W[k + 7] !== s.x || W[k + 8] !== s.y || W[k + 9] !== s.z || this.pivot !== null) this.updateMatrix();
  } else { W[k] = NaN; W[k + 12] = 1; }      // set by hand: always taken over
  if (force || W[k + 12] === 1 || this.matrixWorldNeedsUpdate || this.under_ !== up || up !== null && up.was_ !== undefined && W[k + 11] !== W[up.was_ + 10]) {
    if (this.matrixWorldAutoUpdate === true) { if (up === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(up.matrixWorld, this.matrix); }
    this.matrixWorldNeedsUpdate = false; force = true; this.under_ = up; W[k + 12] = 0; W[k + 10]++; if (up !== null && up.was_ !== undefined) W[k + 11] = W[up.was_ + 10];
  }
  const c = this.children, only = this.only_ || 0, mine = W[k + 10];
  for (let i = 0, l = c.length; i < l; i++) {
    const o = c[i]; if (only && !(o.layers.mask & only)) continue;      // a scene of which just some layers are looked at
    const j = o.was_; if (j !== undefined) {
      if (o.still_ === true && !o.visible) continue;
      // most pieces are single shapes that have not moved: seen right here, without going into each of them. Anything else, and every kind that does more when asked (cameras, bones), goes the long way.
      if (!force && o.children.length === 0 && o.updateMatrixWorld === world && o.matrixAutoUpdate && o.pivot === null && o.matrixWorldNeedsUpdate === false && o.under_ === this && W[j + 12] === 0 && W[j + 11] === mine) {
        const p = o.position, q = o.quaternion, s = o.scale; if (W[j] === p.x && W[j + 1] === p.y && W[j + 2] === p.z && W[j + 3] === q._x && W[j + 4] === q._y && W[j + 5] === q._z && W[j + 6] === q._w && W[j + 7] === s.x && W[j + 8] === s.y && W[j + 9] === s.z) continue;
      }
    }
    o.updateMatrixWorld(force);
  }
};
const world = Object3D.prototype.updateMatrixWorld;
// Of these groups, what is hidden is left alone until it is shown again; it then sees by itself that it or something above it has moved.
export function still(...groups) { for (const g of groups) { g.updateMatrixWorld(true); g.traverse(o => { o.still_ = true; }); } }
