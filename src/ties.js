// Who knows whom, and what they last said to each other: a small web of people that grows as they meet. Friends start out knowing each other, strangers know nobody.
const SAVE = 'uah-chat-ties', KEEP = 4;
export class Ties {
  constructor(people) { this.people = people; this.web = new Map(); try { this.old = JSON.parse(sessionStorage.getItem(SAVE)) || {}; } catch { this.old = {}; } }
  of(p) { if (!this.web.has(p)) this.web.set(p, new Map()); return this.web.get(p); }
  // The tie between two people, the same one from both sides. With make, one is formed.
  get(a, b, make) {
    let t = this.of(a).get(b); if (!t && a.name && b.name) { t = { friends: true, n: 0, last: this.old[this.key(a, b)] || [] }; } else if (!t && make) t = { friends: false, n: 0, last: [] }; if (t) { this.of(a).set(b, t); this.of(b).set(a, t); } return t;
  }
  key(a, b) { return [a.name, b.name].sort().join('+'); }
  // Something said within earshot of others. This is how people get to know each other.
  heard(who, others, line) {
    for (const o of others) { if (o === who) continue; const t = this.get(who, o, true); t.n++; t.last.push([who.name || who.talkAs.is.toLowerCase(), line.slice(0, 140)]); if (t.last.length > KEEP) t.last.shift(); if (who.name && o.name) { this.old[this.key(who, o)] = t.last; try { sessionStorage.setItem(SAVE, JSON.stringify(this.old)); } catch { /* not kept through a reload */ } } }
  }
  // A hello in passing is enough to know each other by sight.
  pass(a, b) { const t = this.get(a, b, true); t.n++; t.hi = true; }
  clear() { this.web.clear(); this.old = {}; try { sessionStorage.removeItem(SAVE); } catch { /* nothing kept */ } }
  known(p) { return this.people().filter(q => q !== p && q.on && !q.car && this.get(p, q)); }
  // Somebody this one does not know, but a friend does.
  through(p, q) { return this.known(p).find(m => m.name && m !== q && this.get(m, q)); }
}
