// Ways over a street without lights: cars give way to whoever is on them or steps up to the kerb there, and nobody stops while they are empty.
// For the cars of the town one of these looks like a signal on their lane that turns yellow (Traffic.step): they stop if they still can.
const WAIT = 1.7, PATIENCE = 15;
export class Zebra {
  constructor(traffic, { name, a, b, half }) {
    Object.assign(this, { traffic, name, a, b, half, tick: -1, since: 0 }); this.L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.u = [(b[0] - a[0]) / this.L, (b[1] - a[1]) / this.L]; const along = Math.abs(this.u[0]) > .7, x = along ? 0 : half + .5, z = along ? half + .5 : 0; this.box = [Math.min(a[0], b[0]) - x, Math.min(a[1], b[1]) - z, Math.max(a[0], b[0]) + x, Math.max(a[1], b[1]) + z];
  }
  // 2 on the street part, 1 at the kerb and about to step out
  at(p, edge) { const x = p.x - this.a[0], z = p.z - this.a[1], s = x * this.u[0] + z * this.u[1], o = Math.abs(x * this.u[1] - z * this.u[0]); return o < this.half + .4 && s > -edge && s < this.L + edge ? s > 0 && s < this.L ? 2 : 1 : 0; }
  get used() {
    const T = this.traffic; if (this.tick === T.clock) return this.was; this.tick = T.clock; const me = T.walker?.(), k = me ? this.at(me, WAIT) : 0; if (k !== 1) this.since = T.clock;      // who only stands at the kerb is not waited for for ever
    return this.was = k === 2 || k === 1 && T.clock - this.since < PATIENCE || (T.people?.all || []).some(q => q.on && !q.hidden && !q.inn && !q.aboard && this.at(q.pos, .6)) || (T.crossing || []).some(q => this.at(q.pos, .6));
  }
  get main() { return this.used ? 'yellow' : 'green'; }
  get t() { return -1e9; }      // never too late to stop but for the braking distance
}
