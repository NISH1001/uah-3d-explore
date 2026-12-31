// Holds the place of climbing at High Point in the game until somebody comes near: then climbhall.js is fetched with everything that belongs to it, and let go again when they have left.
import * as THREE from 'three';

const NEAR = matchMedia('(pointer: coarse)').matches ? 45 : 68, GONE = NEAR + 35, v = new THREE.Vector3();
export class Climbing {
  // o: what climbplay.js needs, and room (roomhigh.js), people, renderer, scene
  // the hall itself is made later than this (midcity.js)
  place(room) { this.o.room = room; this.back = room.matrixWorld.clone().invert(); this.box = room.userData.climb; }
  constructor(o) { this.o = o; if (o.room) this.place(o.room); this.game = this.hall = this.kit = null; this.busy = this.want = false; }
  get on() { return !!this.game?.on; }
  far(p) { v.set(p.x, p.y, p.z).applyMatrix4(this.back); return Math.hypot(Math.max(0, -v.x, v.x - 37.9), Math.max(0, v.z, -37.9 - v.z)); }
  async fetch() {
    this.busy = true; try { const kit = this.kit ||= await import('./climbhall.js'), H = this.want ? await kit.open({ ...this.o, dropped: () => !this.want }) : null; if (H) { this.game ||= kit.play(this.o); this.game.open(H.G, this.o.room.rotation.y); this.hall = H; } } catch (e) { console.warn('climbing', e); this.wait = 20; } this.busy = false;
  }
  update(dt) {
    if (!this.back) return;
    const d = this.far(this.o.player.pos); this.want = d < (this.want ? GONE : NEAR); if ((this.wait = Math.max(0, (this.wait || 0) - dt)) === 0 && this.want && !this.hall && !this.busy) this.fetch(); if (!this.want && this.hall) { this.kit.close(this.hall); this.hall = null; } if (!this.hall) return; this.game.update(dt); if (d < 24) this.kit.step(this.hall, Math.min(dt, .05));
  }
  pose() { this.game?.pose(); }
  view(dt, camera) { this.game?.view(dt, camera); }
}
