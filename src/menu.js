// What O offers: for people, doors, elevators and the walk button, and for yourself when there is nothing near. Cars, computers, chargers, seats and Nessa bring their own choices. The list itself is src/actions.js.
import { agency, TALKS } from './errand.js';
import { planFor } from './agent.js';
import { about, plain, call } from './mind.js';
import { agree, give, due as dates, NOT } from './say.js';
const pick = a => a[Math.floor(Math.random() * a.length)];
export class Menu {
  // o: acts, people, player, errands, indoors, crosswalk, desk, listen, chat, spoken, mind, say, times, ...what the choices need
  constructor(o) {
    Object.assign(this, o); const { acts, desk } = this; acts.add(() => this.person()); acts.add(() => this.sitter() ? null : desk.thing()); acts.add(p => this.lift(p)); acts.add(p => this.door(p)); acts.add(p => this.button(p));
  }
  // The one at the screen you look at: talking to them and their computer go in one list.
  sitter() { const p = this.people.nearby(this.player), s = p && !this.desk.still && this.desk.first(); return !!s && this.desk.screens.sitter(s) === p; }
  person() {
    const p = this.people.nearby(this.player); if (!p) return null; const who = call(p), T = this.listen.of(p), extra = this.sitter() ? (this.desk.actions() || []).slice(1) : [];
    return { title: p.name || p.talkAs.is, hint: `talk to ${who}${T?.live && !this.listen.on ? ', L listen in' : ''}`, who: true, at: { x: p.pos.x, y: p.pos.y + 1.2, z: p.pos.z }, r: .45, actions: [
      { label: 'Talk', run: () => this.talk(p) }, { label: 'Type to them', when: () => !(this.chat.on && agency(p) >= TALKS), run: () => { this.talk(p); this.spoken.open(); } }, { label: 'Listen in', when: () => !!T, run: () => this.listen.open(T) }, { label: 'Ask them to…', more: () => this.ask(p) }, { label: 'What they remember', run: () => this.mind.open(p) }, ...extra] };
  }
  talk(p) { const C = this.people, n = C.nearby; C.nearby = () => p; try { C.start(this.player); } finally { C.nearby = n; } }
  ask(p) {
    const E = p.errand, people = f => this.errands.everyone.filter(q => q !== p && q.name && q.on && !q.car).sort((a, b) => a.name.localeCompare(b.name)).map(q => ({ label: q.name, run: () => f(q) })), P = this.player.pos, places = f => { const had = new Set(); return this.errands.places().filter(t => !had.has(t.name) && had.add(t.name)).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)).map(t => ({ label: t.name, run: () => f(t) })); };
    return { title: `Ask ${call(p)} to…`, actions: [
      { label: 'Come along with me', when: () => E?.kind !== 'follow', run: () => this.order(p, 'Come along with me.', { k: 'follow' }, ['Sure, lead the way.', 'Okay, right behind you.']) }, { label: 'Go back to what they were doing', when: () => !!E, run: () => this.order(p, 'Thanks, that is all.', { k: 'home' }, ['Okay. See you around!', 'Sure, back to it then.']) }, { label: 'Wait here', run: () => this.order(p, 'Wait here, please.', { k: 'wait' }, ['Okay, I’ll wait here.', 'Sure. I’ll be right here.']) },
      { label: 'Take me to…', more: () => ({ title: 'Take me to', actions: places(t => this.order(p, `Take me to ${t.name}.`, { k: 'go', to: t.name }, ['Sure, this way.', 'Okay, let’s go.'])) }) }, { label: 'Go to…', more: () => ({ title: 'Go to', actions: places(t => this.order(p, `Go to ${t.name}, please.`, { k: 'go', to: t.name, alone: true }, ['Okay, I’ll head over there.', 'Sure, on my way.'])) }) },
      ...this.rides?.asks(p, this, people) || [], { label: 'Go and talk to…', more: () => ({ title: 'Go and talk to', actions: people(q => this.order(p, `Go and talk to ${q.name}.`, { k: 'talk', to: q.name }, ['Okay, I’ll go have a word.', 'Sure, let me find them.'])) }) }, { label: 'Call somebody…', more: () => ({ title: 'Call', actions: people(q => { const t = `call ${q.name} and ask what is new`; this.order(p, `Please ${t}.`, { k: 'do', goal: t, to: t, plan: planFor(t)?.steps }, ['Sure, let me call.', 'Okay, one moment.']); }) }) }] };
  }
  // Asked from the list: they answer right away, remember it, and go, or turn it down if that is how they are.
  order(p, text, o, yes) {
    const can = agree(p, { order: o, goal: text, sig: text }, text), l = !can ? pick(NOT) : give(p, { ...o, agreed: true }) ? pick(yes) : o.k === 'talk' ? 'Hm, I don’t see them around.' : 'Hm, I can’t get there from here.'; this.chat.note(p, 'user', text); this.chat.note(p, 'assistant', l); p.say(l, 3);
  }
  lift(p) {
    const I = this.indoors; if (Math.hypot(p.x + 107.2, p.z + 230.6) < 1.8 && p.y > 4) return this.note('Badge only: staff entrance', { x: -107.2, y: p.y + 1.4, z: -230.6 }); if (I.atDesk(p)) return { title: 'Reception', hint: I.taken ? 'hand the visitor badge back' : 'take a visitor badge from the slot', lead: true, at: { x: p.x, y: p.y + 1, z: p.z }, actions: [{ label: I.taken ? 'Hand the badge back' : 'Take a visitor badge', run: () => I.use(p) }] };
    const d = I.near(p); if (d && !I.lifts.first(p, d)) return null; const h = I.lifts.hint(p); if (!h) return null; const n = !I.lifts.of(p) && I.lifts.near(p), at = n ? { x: n[0].call[n[1]][0], y: p.y + 1.2, z: n[0].call[n[1]][1] } : { x: p.x, y: p.y + 1.2, z: p.z }, m = /^O  (.*)/.exec(h); return { title: 'Elevator', lead: true, at, note: m ? '' : h, hint: m?.[1], actions: [{ label: m ? m[1] : h, run: () => I.lifts.use(p) }] };
  }
  note(text, at) { return { title: '', at, note: text, actions: [{ label: text, run: () => this.say(text) }] }; }
  // Doors open by themselves (src/inside.js). O closes one, opens it again, or says why it stays shut.
  door(p) {
    const I = this.indoors, d = I.near(p, 1.9), at = d && { x: d.x, y: d.y + 1.2, z: d.z }; if (d && !I.lifts.first(p, d) && this.acts.off(at) < .7) { if (I.locked(d, p)) return this.note('Exit only: this door opens from the inside', at); if (d.want && this.player.speed > .3) return null; const l = d.want ? 'Close the door' : d.card ? 'Tap badge and open' : 'Open the door'; return { title: 'Door', at, first: -.6, actions: [{ label: l, run: () => I.use(p) }] }; }
    const s = this.player.speed < .3 && I.shutDoor(p); return s && this.acts.off(s) < .5 ? { title: 'Door', at: s, first: -1, actions: [{ label: 'Try the door', run: () => this.say('Locked.') }] } : null;
  }
  button(p) { const s = this.crosswalk.sites.find(s => s.near(p) && !s.signal.ped.walk && !s.signal.ped.called), b = s?.posts.reduce((a, b) => Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a); return b ? { title: 'Walk button', first: .4, at: { x: b.x, y: p.y + 1.1, z: b.z }, actions: [{ label: 'Push the walk button', run: () => this.crosswalk.push(p) }] } : null; }
  // You: O with nothing near, or C at any time. What goes on around you, and below it what you can do by yourself.
  self() {
    const P = this.player, { x, y, z } = P.pos, foot = !P.wheel && !P.frozen && !P.seat; this.acts.open({ title: 'Self', self: true, info: () => this.info(), at: { x, y: y + 1, z }, r: .9, actions: [
      { label: 'Phone', run: this.phone }, ...this.rides?.self_() || [], { label: 'Stand up', when: () => !!P.seat, run: () => P.seat?.stand() }, { label: 'Meditate here', when: () => foot && P.grounded && P.sub < .15, run: this.meditate }, { label: 'Skip a stone', when: () => foot && this.ashore(), run: this.stone }, { label: 'Walk', when: () => foot && P.mode !== 'walk', run: () => P.setMode('walk') }, { label: 'Bicycle', when: () => foot && P.mode !== 'bike', run: () => P.setMode('bike') }, { label: 'Skateboard', when: () => foot && P.mode !== 'skate', run: () => P.setMode('skate') },
      { label: 'Map and travel', run: this.map }, { label: `Time: ${this.time()}`, run: () => { this.nextTime(); this.self(); this.acts.mark(this.acts.now.actions.findIndex(a => a.label.startsWith('Time'))); } }, { label: `View: ${P.third ? 'from behind' : 'own eyes'}`, run: () => { P.third = !P.third; } }, { label: 'What people remember', run: () => this.mind.open() }, { label: 'Agent mode', run: this.agent }, { label: this.keysName, run: this.keys }] }); return true;
  }
  info() {
    const { player: P, aware, errands: M, ties, chat, mind } = this, A = M.agents, all = M.everyone.filter(q => q.on), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }, big = s => s[0].toUpperCase() + s.slice(1), cut = (s, n = 90) => s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s, far = q => Math.hypot(q.pos.x - P.pos.x, q.pos.z - P.pos.z), out = [];
    const row = (who, text, run) => { const e = el(run ? 'button' : 'p'); if (run) { e.type = 'button'; e.onclick = () => { this.acts.close(true); run(); }; } e.append(el('b', '', who + ' '), text); return e; }, sec = (t, L) => { if (L.length) out.push(el('h3', '', t), ...L); };
    out.push(el('p', 'where', `${big(this.doing())}, ${aware.space(P.pos).name.replace(/the (?=\S+’s )/, '')}.`));
    const here = all.filter(q => (!q.hidden || q.inn) && q.act?.k !== 'inside' && !q.car && Math.abs(q.pos.y - P.pos.y) < 2 && far(q) < 14).sort((a, b) => far(a) - far(b)); sec('Near you', here.slice(0, 4).map(q => row(big(call(q)), cut(about(M.doing(q))), () => mind.open(q)))); if (here.length > 4) out.push(el('p', 'none', `And ${here.length - 4} more.`));
    const due = []; for (const q of all) { const E = q.errand, J = A.tasks.get(q); if (E?.kind === 'follow') due.push(row(big(call(q)), 'is coming along with you', () => mind.open(q))); else if (E?.kind === 'go' && E.to?.who === P) due.push(row(big(call(q)), `is on the way to you, ${Math.round(far(q))} m off`, () => mind.open(q))); else if (J?.meet) due.push(row(big(call(q)), J.there ? `is waiting for you ${J.meet}, ${Math.round(far(q))} m off` : `is on the way ${J.meet === 'you' ? 'to you' : `to meet you ${J.meet}`}, ${Math.round(far(q))} m off`, () => mind.open(q))); else if (J && !J.own) due.push(row(big(call(q)), cut(`is busy for you: ${J.goal}`), () => mind.open(q))); else if (E?.kind === 'wait' && !J) due.push(row(big(call(q)), 'is waiting', () => mind.open(q))); } for (const d of dates) due.push(row(big(call(d.p)), `${d.meets ? 'meets you' : 'has a plan:'} ${d.name}, in ${Math.max(1, Math.round((d.left + d.plus) / 60))} min`, () => mind.open(d.p))); for (const q of this.calls.unread) due.push(row(q.name, 'left you a message', () => this.calls.open(q))); sec('Coming or waiting', due.slice(0, 4));
    const know = all.filter(q => q.name).flatMap(q => chat.learned(q).filter(f => /\bvisitor/i.test(f)).slice(-1).map(f => row(`${q.name} remembers:`, `“${cut(f)}”`, () => mind.open(q)))); sec('What people know about you', know.slice(-3));
    const said = all.filter(q => chat.log(q).length || q.asked?.size).sort((a, b) => last(ties, b) - last(ties, a)).slice(0, 3).map(q => { const m = chat.log(q).findLast(m => !/^\([^]*\)$/.test(m.content)); return row(big(call(q)), cut(m ? `${m.role === 'user' ? 'You: ' : ''}${plain(m.content)}` : `about “${[...q.asked].at(-1)}”`), () => mind.open(q)); }), rung = [...this.calls.threads].filter(([, L]) => L.length).slice(-2).map(([q, L]) => row(`Phone, ${q.name}`, cut(L.at(-1).text || '…'), () => this.calls.open(q))); sec('Your last talks and calls', [...said, ...rung]); return out;
  }
}
const last = (ties, q) => ties.talks.findLast(T => T.room && T.who.includes(q))?.at || 0;
