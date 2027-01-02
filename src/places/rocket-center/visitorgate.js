// The people in the Rocket Center are not there until somebody comes near: then src/places/rocket-center/visitors.js is fetched. Until that moment this is all there is of them.
const X = [-1270, -735], Z = [1245, 1480], NEAR = 250;
export class VisitorGate {
  constructor(o) {      // people, scene, physics, player, touch, rocketHall, grounds
    this.o = o; const { people } = o, old = people.passing, me = this; this.wait = 0; people.passing = { setCount(n) { old.setCount(n); me.life?.setCount(n); }, get on() { return [...old.on || [], ...me.life?.on || []]; }, update(...a) { old.update(...a); me.step(...a); } };
  }
  step(dt, player, ...a) {
    if (this.life) { const { x, z } = player.pos; if (!this.far(x, z, NEAR + 60) || this.life.areas.some(q => q.who.length || q.plan)) this.life.update(dt, player, ...a); return; } if (this.wait > 0) { this.wait -= dt; return; } if (this.asked || !this.o.people.count || this.far(player.pos.x, player.pos.z, NEAR)) return;
    this.asked = true; import('./visitors.js').then(({ Visitors }) => { this.life = new Visitors(this.o); this.life.setCount(this.o.people.count); }).catch(e => { console.warn('The visitors did not load', e); this.asked = false; this.wait = 20; });
  }
  far(x, z, d) { return Math.hypot(Math.max(X[0] - x, 0, x - X[1]), Math.max(Z[0] - z, 0, z - Z[1])) > d; }
}
