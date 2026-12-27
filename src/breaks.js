// Nobody sits at a desk all day. Whoever has one gets up now and then, wherever you are: for a coffee, a meeting, some air, or to see a colleague, and goes back to work afterwards.
// Orders, calls and talks come first, and most of the desks stay taken: only a few people are away at the same time.
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], OUT = 3;
const COFFEE = ['Coffee. Finally.', 'Is this pot from today?', 'Just a small one. Okay, not small.'], AIR = ['I needed some air.', 'My eyes were going square.', 'Five minutes without a screen.'], MEET = ['Is this everybody?', 'This could have been an email.', 'Okay, let’s keep it short.'];
export class Breaks {
  constructor(o) { Object.assign(this, o, { due: new Map(), t: 4, log: { coffee: 0, meeting: 0, air: 0, visit: 0 } }); }
  free(p) { return p.on && p.indoor && p.name && p.seat && !p.errand && !p.talking && !p.calling && !this.agents.tasks.has(p); }
  away() { return this.errands.everyone.filter(p => p.indoor && p.name && p.errand).length; }
  start(p, kind, plan) { this.log[kind]++; this.due.set(p, this.now + rnd(240, 540)); this.agents.run(p, 'something of your own', { own: true, plan }); }
  update(dt) {
    this.now = (this.now || 0) + dt; if ((this.t -= dt) > 0) return; this.t = 5; const all = this.errands.everyone.filter(p => p.indoor && p.name && p.seat); for (const p of all) if (!this.due.has(p)) this.due.set(p, this.now + rnd(40, 420));
    if (this.away() >= OUT) return; const p = all.find(p => this.due.get(p) < this.now && this.free(p)); if (p) this.go(p);
  }
  go(p, kind = pick(['coffee', 'coffee', 'air', 'meeting', 'visit'])) {
    if (kind === 'meeting') {
      const L = this.errands.everyone.filter(q => q !== p && this.free(q)).sort((a, b) => Math.hypot(a.pos.x - p.pos.x, a.pos.z - p.pos.z) - Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z)).slice(0, 2); if (!L.length || !this.errands.find('Conference room', p)) kind = 'coffee';
      else { const left = rnd(70, 120); [p, ...L].forEach((q, i) => this.start(q, 'meeting', [['go_to', { place: 'Conference room' }], ...(i ? [] : [['say', { text: pick(MEET) }]]), ['wait', { seconds: Math.round(left) }]])); return kind; }
    }
    if (kind === 'visit') { const L = this.errands.everyone.filter(q => q !== p && this.free(q)); if (L.length) { const q = pick(L); this.start(p, 'visit', [['talk_to', { person: q.name, message: pick(q.talkAs.topics.map(t => t[0])) }]]); return kind; } kind = 'coffee'; }
    if (kind === 'air') this.start(p, 'air', [['go_to', { place: pick(['Duck Pond', 'NSSTC front entrance']) }], ['say', { text: pick(AIR) }], ['wait', { seconds: Math.round(rnd(25, 50)) }]]); else if (this.runs?.crew(p)) { this.log.coffee++; this.due.set(p, this.now + rnd(240, 540)); this.runs.go(p); } else this.start(p, 'coffee', [['go_to', { place: 'Kitchen' }], ['say', { text: pick(COFFEE) }], ['wait', { seconds: Math.round(rnd(20, 45)) }]]); return kind;
  }
}
