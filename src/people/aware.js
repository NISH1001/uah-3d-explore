// What people notice around them: the room, hall or outdoor spot they are in, who shares it, and where they last saw everybody else.
import { storey } from '../places/campus/storey.js';
const NEAR = 6, SIGHT = 35, EVERY = 1.5, tidy = s => s.replace(/^\d{3,4}[A-Z]?(, \d+)*\s+/, '').replace(/, floor \d.*$/, '');
export class Aware {
  constructor(errands, indoors, guide, player, lakes) { Object.assign(this, { errands, indoors, guide, player, lakes }); this.seen = new Map(); this.at = new Map(); this.names = new Map(); this.desk = new Map(); this.t = 0; this.now = 0; }
  // The space somebody is in. Two people share it when the ids match.
  space(P) {
    const I = this.indoors, r = I.within(P.x, P.z, P.y) && I.room(P.x, P.z, P.y); if (r) { const id = 'in ' + r.slice(0, 5).join(); return { id, in: true, up: this.errands.floor(P), name: this.name(id, r) }; }
    let b = null, d = 45; for (const t of this.guide.places) { const e = Math.hypot(t.x - P.x, t.z - P.z); if (e < d) { d = e; b = t; } } return { id: 'out ' + (b?.name || ''), in: false, up: 0, name: b ? `outdoors by the ${b.name}` : 'outdoors on campus' };
  }
  name(id, r) {
    let n = this.names.get(id); if (n) return n; const I = this.indoors, up = storey(r[4]), t = [...this.guide.rooms, ...this.guide.rooms2, ...this.guide.rooms3, ...this.guide.rooms4].find(t => { if ((t.f || 0) !== up) return false; const [x, y] = I.toPlan(t.x, t.z); return x >= r[0] && x < r[2] && y >= r[1] && y < r[3]; }), w = r[2] - r[0], h = r[3] - r[1];
    n = t ? /stair/i.test(t.name) ? 'on the stairs' : `in the ${tidy(t.name).replace(/^The /, '')}` : r[6] === 'tile' || Math.max(w, h) > 5 * Math.min(w, h) ? 'in a hallway' : 'in an office area'; this.names.set(id, n); return n;
  }
  update(dt) {
    this.now += dt; if ((this.t -= dt) > 0) return; this.t = EVERY; const L = this.errands.everyone.filter(q => q.on && !q.car); this.at.clear(); for (const q of L) this.at.set(q, this.space(q.pos)); if (!this.desk.size) for (const q of this.errands.office.list) if (q.seat) this.desk.set(q, this.space(q.pos).name); for (const q of this.errands.people.cast) if (q.haunt) this.desk.set(q, 'in Technology Hall');
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (this.sees(L[i], L[j])) { this.saw(L[i], L[j]); this.saw(L[j], L[i]); }
  }
  saw(a, b) { let m = this.seen.get(a); if (!m) this.seen.set(a, m = new Map()); m.set(b, { name: this.at.get(b).name, t: this.now }); }
  of(q) { let s = this.at.get(q); if (!s) this.at.set(q, s = this.space(q.pos)); return s; }
  far(a, b) { return Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z); }
  // Together in one room or hall, or close by; outdoors as far as one would recognize somebody.
  sees(a, b) { if (a.hidden && !a.inn || b.hidden && !b.inn) return false; const d = this.far(a, b); if (d > 60 || Math.abs(a.pos.y - b.pos.y) > 2.5) return false; const A = this.of(a), B = this.of(b); if (A.in !== B.in) return d < 4; return A.in ? A.id === B.id || d < NEAR && A.name === B.name : d < SIGHT; }
  // In words, for one person about another.
  where(p, q) {
    const s = this.of(q), d = this.far(p, q); if (this.sees(p, q)) return `${this.of(p).in ? s.id === this.of(p).id && !/hallway|stairs/.test(s.name) ? 'here in the same room as you' : /hallway/.test(s.name) ? 'here in the same hall as you' : 'close to you' : d < NEAR ? 'right here next to you' : 'outside here, in sight'}, ${d < 2.5 ? 'beside you' : `about ${Math.round(d)} steps away`}`;
    const m = this.seen.get(p)?.get(q), desk = q.name && p.name && this.desk.get(q), work = desk ? `; they usually work ${desk}` : ''; if (!m) return `not here right now${work || '; you have not seen them today'}`; const t = this.now - m.t; return `not here now${work}; you last saw them ${m.name} ${t < 90 ? 'just a moment ago' : t < 600 ? 'a few minutes ago' : 'a while ago'}`;
  }
  // The surroundings themselves.
  scene(p) {
    const s = this.of(p), out = [s.in ? `You are ${s.name}, on the ${['first', 'second', 'third', 'fourth'][s.up]} floor of NSSTC, the space science building.` : `You are ${s.name}.`]; if (!s.in) { const l = this.lakes.map(l => ({ n: l.name, d: Math.min(...l.pts.map(([x, z]) => Math.hypot(x - p.pos.x, z - p.pos.z))) })).sort((a, b) => a.d - b.d)[0]; if (l && l.d < 60) out.push(l.d < 12 ? 'You are at the edge of a campus lake with turtles in it.' : 'A campus lake is in view.'); }
    const c = this.cat; if (c && Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z) < (s.in ? 8 : 15) && Math.abs(c.pos.y - p.pos.y) < 2) out.push('Nessa, the gray campus cat, is right here.'); return out.join(' ');
  }
}
