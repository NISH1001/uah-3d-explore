// What people last said to each other, and whole conversations for reading along. Who knows whom is in src/graph.js; talking makes lines there.
import { nick } from './nick.js';
const SAVE = 'uah-chat-ties', KEEP = 4;
export class Ties {
  constructor(people, graph) { this.people = people; this.graph = graph; this.web = new Map(); this.talks = []; try { this.old = JSON.parse(sessionStorage.getItem(SAVE)) || {}; } catch { this.old = {}; } }
  of(p) { if (!this.web.has(p)) this.web.set(p, new Map()); return this.web.get(p); }
  // What there was between two people, the same from both sides; nothing for those who never met. With make, it begins.
  get(a, b, make) {
    let t = this.of(a).get(b); if (!t && (make || this.graph.knows(a, b))) t = { n: 0, last: a.name && b.name && this.old[this.key(a, b)] || [] }; if (t) { this.of(a).set(b, t); this.of(b).set(a, t); } return t;
  }
  // Whole conversations, for reading along.
  // room: the talk with the visitor it belongs to, if any. Without who, the visitor speaks.
  keep(who, others, line, room = null) {
    if (!others.length) return; const now = performance.now(), all = who ? [who, ...others] : others; let T = this.talks.findLast(T => room ? T.room === room : !T.room && (T.live || now - T.at < 45000) && all.filter(q => T.who.includes(q)).length > 1 && new Set([...T.who, ...all]).size < 6 && (all.every(q => T.who.includes(q)) || T.who.every(q => all.includes(q)))); if (!T) { T = { who: room ? [] : all, lines: [], n: 0, room }; this.talks.push(T); if (this.talks.length > 40) this.talks.shift(); }
    for (const q of room ? who ? [who] : others : all) if (!T.who.includes(q)) T.who.push(q); T.lines.push([who ? nick(who) : 'You', line]); if (T.lines.length > 60) T.lines.shift(); T.n++; T.at = now;
  }
  // A conversation that is just starting can be listened to before the first word is said.
  begin(who) { const T = { who: [...who], lines: [], n: 0, room: null, live: true, at: performance.now() }; this.talks.push(T); if (this.talks.length > 40) this.talks.shift(); return T; }
  end(T) { T.live = false; if (!T.n) this.talks = this.talks.filter(t => t !== T); }
  key(a, b) { return [a.name, b.name].sort().join('+'); }
  // Something said within earshot of others. This is how people get to know each other.
  heard(who, others, line, aside) {
    if (!aside) this.keep(who, others.filter(o => o !== who), line);
    for (const o of others) { if (o === who) continue; const t = this.get(who, o, true); t.n++; if (!aside && others.length < 5) { this.graph.meet(who, o); this.graph.grow(who, o, .008); this.graph.grow(o, who, .008); } t.last.push([nick(who), line.slice(0, 140)]); if (t.last.length > KEEP) t.last.shift(); if (who.name && o.name) { this.old[this.key(who, o)] = t.last; try { sessionStorage.setItem(SAVE, JSON.stringify(this.old)); } catch { /* not kept through a reload */ } } }
  }
  // A hello in passing is enough to know each other by sight.
  pass(a, b) { const t = this.get(a, b, true); t.n++; t.hi = true; this.graph.seen(a, b); }
  clear() { this.web.clear(); this.talks = []; this.old = {}; try { sessionStorage.removeItem(SAVE); } catch { /* nothing kept */ } }
  known(p) { return this.people().filter(q => q !== p && q.on && !q.car && this.get(p, q)); }
  // The friends and colleagues who are not on the campus now, or out of sight in a car. They are known all the same.
  away(p) { return this.people().filter(q => q !== p && q.name && !(q.on && !q.car) && this.graph.knows(p, q)); }
  // Somebody this one does not know, but a friend does.
  through(p, q) { return this.known(p).find(m => m.name && m !== q && this.graph.knows(p, m) && this.graph.knows(m, q)); }
}
