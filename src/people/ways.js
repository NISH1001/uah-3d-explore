// Looking for a way on foot can take a fifth of a second, far too long for one picture. So the people here take turns: one search at a time, a few milliseconds of it in every frame, however many of them want to go somewhere.
const SPENT = { touch: 2.5, desk: 4 }, AGAIN = 6;
// The whole search at once: for the visitor, who gets the way when asking for it.
export const drain = g => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
export class Ways {
  constructor(guide, touch) { this.guide = guide; this.ms = touch ? SPENT.touch : SPENT.desk; this.list = []; }
  // job: search(): the search as a generator; wanted(): false once nobody waits for it any more; busy(): true while they are talked to; found(way or null)
  ask(job) { job.it = null; job.n = 0; this.list.push(job); return job; }
  step() {
    if (!this.list.length) return; const G = this.guide, end = performance.now() + this.ms;
    this.list = this.list.filter(j => j.wanted()); while (performance.now() < end) {
      for (const j of this.list) if (j.it && j.busy()) j.it = null; const j = this.list.find(j => !j.busy()); if (!j) return;      // whoever is talked to makes room, and looks anew afterwards
      const world = G.world(); if (!j.it || j.world !== world && j.n < AGAIN) { j.it = j.search(); j.world = world; j.n++; }      // a car has parked or a building was put up: what was found so far may be wrong
      let r; try { do r = j.it.next(); while (!r.done && performance.now() < end); } catch { r = { done: true, value: null }; }
      if (!r.done) return; this.list.splice(this.list.indexOf(j), 1); j.found(r.value || null); this.list = this.list.filter(j => j.wanted());
    }
  }
}
