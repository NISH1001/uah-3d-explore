import { at, FLOOR } from './davidson.js';
// Luna, who offers a tour of the Saturn V hall, stands beside its door. She is a part of the hall that is fetched (src/places/rocket-center/luna.js) only when somebody is close, and goes with it.
export const HOME = at(143.4, 22.3), LOOK = at(139.8, 26);
export class LunaGate {
  constructor(hub) {
    this.hub = hub; const far = p => Math.hypot(HOME[0] - p.x, HOME[1] - p.z, p.y - FLOOR);
    hub.regions.add({ name: 'Luna', within: 'Saturn hall', at: { load: [42, 30], unload: [90, 70] }, in: () => false, gap: p => Math.min(far(p), this.luna ? this.luna.pos.distanceTo(p) : Infinity), size: () => hub.touch ? 20 : 42, busy: () => !!this.luna?.tour.on,
      load: async job => { const { Luna } = await job.wait(import('./luna.js')); this.half = new Luna(hub, HOME, LOOK); await this.half.load(job); this.luna = this.half; }, unload: () => { this.half?.free(); this.half = this.luna = null; } });
    hub.acts.add(p => this.luna?.offer(p) || null);
  }
  step(dt, time) { this.luna?.step(dt, time); }
}
