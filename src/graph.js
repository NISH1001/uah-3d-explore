// Who and what belongs together: people, you, the groups they are in, and the things they own. One graph, and everything that asks "do they know each other?" asks it.
// A line goes from one to another and says what the other is to them, how close (0 to 1) and why. People of the same group know each other by name without a line of their own.
// It holds what would still be true tomorrow. Where somebody is right now is for the senses (src/aware.js, src/senses.js).
import { life } from './lives.js';
const SAVE = 'uah-graph', OLD = 'uah-who-is-who', HALL = 'Technology Hall', LAB = 'NSSTC';
// How close somebody is who is called that, to begin with.
const CLOSE = { partner: 1, 'best friend': 1, brother: .95, sister: .95, cousin: .85, friend: .8, buddy: .8, roommate: .8, flatmate: .8, mentor: .7, teammate: .65, 'team member': .6, 'office mate': .6, 'team lead': .55, lead: .55, advisor: .55, student: .55, boss: .5, manager: .5, employee: .5, neighbor: .45, neighbour: .45, colleague: .4, coworker: .4, rival: .2 };
// The public version: where somebody works when it is not the NSSTC, who sticks together, and who keeps more to himself. friends.local.json says more in your own copy: groups, ties, close.
const ELSEWHERE = { munim: [HALL] }, PAIRS = [['dot', 'helm'], ['paradox', 'void']], RESERVED = { token: .25 }, SAME = .4, YOU = .8, KNOWN = .12, GOOD = .6;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export class Graph {
  // people(): everybody; player: you
  constructor(people, player) { Object.assign(this, { people, player, lines: new Map() }); this.read(); }
  id(p) { return p === this.player ? 'you' : p?.name || p; }
  groups(p) { return p === this.player || !p?.name ? [] : p.groups_ ||= life(p.kind)?.groups || ELSEWHERE[p.kind] || [LAB]; }
  // What they have in common, if anything.
  shared(a, b) { const B = this.groups(b); return this.groups(a).find(g => B.includes(g)) || ''; }
  // The line two people start out with, if they have one. It is not saved, only what has changed since.
  first(a, b) {
    if (!a?.name) return null; if (b === this.player) return { what: '', close: life(a.kind)?.close?.you ?? (RESERVED[a.kind] ? .65 : YOU), why: 'always', n: 0 }; if (!b?.name) return null; const L = life(a.kind), r = L?.ties?.[b.kind] || (PAIRS.some(t => t.includes(a.kind) && t.includes(b.kind)) ? 'friend' : ''), c = L?.close?.[b.kind];
    return r || c !== undefined ? { what: r, close: c ?? CLOSE[r] ?? .6, why: 'always', n: 0 } : null;
  }
  of(a) { const k = this.id(a); if (!this.lines.has(k)) this.lines.set(k, new Map()); return this.lines.get(k); }
  line(a, b) { const m = this.of(a), k = this.id(b); if (!m.has(k)) { const l = this.first(a, b); if (l) m.set(k, l); } return m.get(k); }
  // What b is to a, in a word: only when somebody said so.
  what(a, b) { return this.line(a, b)?.what || ''; }
  close(a, b) { const l = this.line(a, b); if (l && !l.sight) return l.close; return this.shared(a, b) ? Math.min(RESERVED[a.kind] ?? SAME, RESERVED[b.kind] ?? SAME) : 0; }
  // Do they know each other by name? Both do or neither does.
  knows(a, b) { if (a === b) return true; if (a === this.player || b === this.player) { const p = a === this.player ? b : a; return !!p.name || !!this.line(p, this.player); } const l = this.line(a, b), m = this.line(b, a); return !!(l && !l.sight || m && !m.sight || this.shared(a, b)); }
  // Seen before, but no more than that.
  sight(a, b) { return !!this.line(a, b)?.sight; }
  // For the notes and for "What they remember".
  tell(a, b) { const w = this.what(a, b), c = this.close(a, b), g = this.shared(a, b), l = this.line(a, b); if (!this.knows(a, b)) return this.sight(a, b) ? 'you have only seen them around' : 'you do not know them'; const how = c >= .85 ? 'very close' : c >= GOOD ? 'you know each other well' : c >= .33 ? 'you know each other a little' : 'you know the name and say hello, not more'; return `${w ? `your ${w}` : c >= GOOD ? 'a friend' : g ? `a colleague at ${g}` : 'somebody you have met'}, ${how}${l?.why && !['always', 'talking'].includes(l.why) ? ` (${l.why})` : ''}`; }
  // ---- it changes
  put(a, b, o) { const old = this.line(a, b), m = this.of(a), k = this.id(b); m.set(k, { what: '', close: this.close(a, b), why: '', n: 0, ...old, ...o, since: old?.since || Date.now(), kept: true }); if (!o.sight) delete m.get(k).sight; this.write(); }
  // Somebody said what they are to each other.
  set(a, b, what, why = 'the visitor said so') { this.put(a, b, { what, close: CLOSE[what] ?? .6, why }); }
  // They have been introduced, or talked to each other.
  meet(a, b, why = 'talking') { for (const [p, q] of [[a, b], [b, a]]) if (p !== this.player && (!this.knows(p, q) || this.sight(p, q) || !this.line(p, q) && why !== 'talking')) this.put(p, q, { close: Math.max(KNOWN + .08, this.close(p, q)), why }); }
  seen(a, b) { for (const [p, q] of [[a, b], [b, a]]) if (p !== this.player && !this.line(p, q) && !this.knows(p, q)) { this.of(p).set(this.id(q), { what: '', close: .05, why: '', n: 0, sight: true }); } }
  // A good talk brings people a little closer, taking something without asking does the opposite. Talking alone does not make best friends.
  grow(a, b, d, top = .75) { const c = this.close(a, b); if (!this.knows(a, b) || d > 0 && c >= top) return c; const v = clamp(d > 0 ? Math.min(top, c + d) : c + d, .02); this.put(a, b, { close: +v.toFixed(3) }); return v; }
  // ---- through a reload: only what changed, and only between people with names
  write() { clearTimeout(this.later); this.later = setTimeout(() => this.flush(), 400); }
  flush() { clearTimeout(this.later); const out = {}; for (const [a, m] of this.lines) if (typeof a === 'string') for (const [b, l] of m) if (typeof b === 'string' && l.kept) (out[a] ||= {})[b] = { what: l.what, close: l.close, why: l.why, since: l.since, n: l.n }; try { Object.keys(out).length ? localStorage.setItem(SAVE, JSON.stringify(out)) : localStorage.removeItem(SAVE); } catch { /* not kept */ } }
  read() {
    const get = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, num = v => Number.isFinite(v) ? clamp(v) : .4; for (const [a, m] of Object.entries(get(SAVE))) if (m && typeof m === 'object') this.lines.set(a, new Map(Object.entries(m).filter(([, l]) => l && typeof l === 'object').map(([b, l]) => [b, { what: String(l.what || ''), close: num(l.close), why: String(l.why || ''), since: l.since, n: l.n || 0, kept: true }])));
    for (const [k, r] of Object.entries(get(OLD))) { const [a, b] = k.split('>'); if (!a || !b || typeof r !== 'string') continue; if (!this.lines.has(a)) this.lines.set(a, new Map()); if (!this.lines.get(a).has(b)) this.lines.get(a).set(b, { what: r, close: CLOSE[r] ?? .6, why: 'the visitor said so', n: 0, kept: true }); }      // from before there was a graph
  }
  clear() { clearTimeout(this.later); this.lines.clear(); try { localStorage.removeItem(SAVE); localStorage.removeItem(OLD); } catch { /* nothing kept */ } }
}
