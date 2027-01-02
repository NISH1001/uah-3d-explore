// One head for each person. What they sense comes from src/people/senses.js, whom they know from src/people/graph.js, what they remember from src/people/chat.js; what they have promised is here.
// Promises are read from what somebody is really doing for you, so every kind of errand is one, and it is over when the errand is over. They outlast the visit (src/core/store.js).
import { store } from '../core/store.js';
import { planFor } from './agent.js';
import { due, give } from './say.js';
import { toYou } from './toyou.js';
const HOUR = 36e5, pick = a => a[Math.floor(Math.random() * a.length)], flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clean = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 200);
export class Brains {
  // o: errands, agents, chat, ties, graph, own, player, people, landing(x, z)
  constructor(o) { Object.assign(this, o, { owed: new Map(), t: 0, soon: [] }); store.before(() => store.set('owes', this.open())); const old = this.people.onTalk; this.people.onTalk = T => { old?.(T); this.remind(T); }; this.chat.brains = this; }
  who(n) { return this.errands.everyone.find(q => q.name === n); }
  // A plan holds people, places and things. On paper they are names.
  pack(v) {
    if (v === undefined || v === null || ['string', 'number', 'boolean'].includes(typeof v)) return v; if (v === this.player) return { $you: 1 }; if (Array.isArray(v)) return v.map(x => this.pack(x)); if (typeof v !== 'object') throw Error('not on paper'); if (this.errands.everyone.includes(v)) { if (!v.name) throw Error('a stranger'); return { $who: v.name }; }
    if (v.words && v.name && this.own?.all.includes(v)) return { $thing: v.name, of: v.owner?.name || (v.owner === this.player ? 'you' : '') }; if (v.who) return this.pack(v.who); if (v.name && Number.isFinite(v.x) && Number.isFinite(v.z)) return { $at: v.name, x: v.x, z: v.z }; if (Object.getPrototypeOf(v) !== Object.prototype) throw Error('not on paper'); return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, this.pack(x)]));
  }
  unpack(v, p) {
    if (!v || typeof v !== 'object') return v; if (Array.isArray(v)) return v.map(x => this.unpack(x, p)); if (v.$you) return this.player; const gone = () => { throw Error('gone'); }; if (v.$who) return this.who(v.$who) || gone(); if (v.$thing) return this.own?.all.find(t => t.name === v.$thing && (t.owner === this.player ? 'you' : t.owner?.name || '') === v.of) || gone();
    if (v.$at) { const t = this.errands.find(v.$at, p); return t && !t.who && flat(t, v) < 40 ? t : { name: v.$at, x: v.x, z: v.z, indoor: false, landing: this.landing }; } return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, this.unpack(x, p)]));
  }
  paper(plan) { try { return plan ? this.pack(plan) : null; } catch { return null; } }
  // Everything somebody with a name is doing or will do because you asked.
  open() {
    const out = [], P = this.player, add = (p, o) => p?.name && out.push({ who: p.name, ...o });
    for (const [p, T] of this.agents.tasks) if (!T.own && !T.done) add(p, { words: clean(T.goal), plan: this.paper(T.plan), at: T.at });
    for (const p of this.errands.everyone) { const E = p.errand; if (!E || this.agents.tasks.has(p) || p.meeting) continue; const at = E.asked_ ||= Date.now(); if (E.kind === 'follow' || E.kind === 'go' && E.joins && E.to?.who === P) add(p, { words: 'walk along with the visitor', order: { k: 'follow' }, at }); else if (E.kind === 'go' && E.to?.who === P) add(p, { words: 'come to the visitor', order: { k: 'go', to: 'the visitor', alone: true }, at }); else if (E.kind === 'go' && !E.alone && E.to?.name && !E.talkTo) add(p, { words: `take the visitor to ${E.to.name}`, order: { k: 'go', to: E.to.name }, at }); }
    for (const d of due) add(d.p, { words: clean(d.name), plan: this.paper(d.steps), left: Math.round(d.left), at: d.at ||= Date.now() });
    for (const [n, o] of this.owed) if (!out.some(x => x.who === n)) out.push(o); for (const s of this.soon) if (!out.some(x => x.who === s.o.who)) out.push(s.o); return out.slice(0, 40);
  }
  // For the language model and for "What they remember".
  promised(p) { const o = this.owed.get(p.name), L = due.filter(d => d.p === p).map(d => `You have agreed to do this later, in about ${Math.max(1, Math.round(d.left / 60))} min: ${d.name}.`); if (o) L.push(`Some time ago you promised the visitor to do this, and never got to it: ${o.words}. If they still want it, do it now.`); return L; }
  // The last visit goes on. What was promised less than an hour ago they get on with; anything older they bring up when you talk.
  resume(owes = store.get('owes')) { let n = 6; for (const o of Array.isArray(owes) ? owes : []) { if (!o?.who || !this.who(o.who) || typeof o.words !== 'string') continue; if (Date.now() - (o.at || 0) > HOUR) this.owed.set(o.who, o); else { this.soon.push({ o, t: n, till: 240 }); n += 4; } } }
  update(dt) {
    for (let i = this.soon.length; i--;) { const s = this.soon[i]; if ((s.t -= dt) > 0) continue; const p = this.who(s.o.who); if (!p || (s.till -= 2) < 0) { this.soon.splice(i, 1); this.owed.set(s.o.who, s.o); continue; } s.t = 2; if (!p.on || p.hidden && !p.inn || p.talking || p.calling || this.agents.tasks.has(p) && !this.agents.tasks.get(p).own) continue; this.soon.splice(i, 1); if (!this.go(p, s.o)) this.owed.set(p.name, s.o); }
    if ((this.t += dt) > 5) { this.t = 0; store.flush(); }
  }
  // They really do it.
  go(p, o) {
    let plan = null; try { plan = o.plan && this.unpack(o.plan, p); } catch { /* somebody or something in it is gone */ } const on = () => { const T = this.agents.tasks.get(p); if (T) T.at = o.at; else if (p.errand) p.errand.asked_ = o.at; return true; };
    if (o.left !== undefined && plan) { due.push({ p, left: Math.max(5, o.left), plus: 0, name: o.words, steps: plan, at: o.at }); return true; } const say = () => { if (flat(p.pos, this.player.pos) > 25) this.agents.inbox?.(p, pick(['I haven’t forgotten. On it now.', 'Still on it. Give me a moment.', 'Hey, about what you asked: I’m on it.'])); };
    if (o.order) { if (!give(p, { ...o.order, agreed: true })) return false; say(); return on(); } plan ||= planFor(o.words)?.steps; if (!plan && !this.agents.live(p)) return false; this.agents.run(p, o.words, { plan }); say(); return on();
  }
  remind(T) {
    const p = T.p, o = this.owed.get(p.name); if (!o) return; this.owed.delete(p.name); const w = toYou(o.words).replace(/[.!?]+$/, ''); T.line = pick([`Hey, I never got to it, sorry: you asked me to ${w}. Still want that?`, `Oh, before I forget again. You wanted me to ${w}. Shall I?`]); this.chat.note(p, 'assistant', T.line);
    const no = () => { this.people.stop(pick(['Okay, forgotten then.', 'Alright. One less thing.'])); }, yes = () => { const ok = this.go(p, { ...o, left: undefined, at: Date.now() }); this.people.stop(ok ? pick(['Okay, on it.', 'Alright, better late than never.']) : 'Hm, I don’t think I can do that any more. Ask me again?'); if (!ok) this.chat.note(p, 'assistant', 'I could not do it any more.'); };
    setTimeout(() => { if (this.people.talk === T) this.acts.open({ title: 'Your answer', said: true, at: { x: p.pos.x, y: p.pos.y + 1.2, z: p.pos.z }, r: .45, actions: [{ label: 'Yes, please', run: yes }, { label: 'No, never mind', run: no }] }); }, 60);
  }
  clear() { this.owed.clear(); this.soon.length = 0; }
}
