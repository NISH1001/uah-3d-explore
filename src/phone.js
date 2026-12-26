// Your own phone: everybody you know by name, wherever they are. It rings, they pick up, and you talk as if they stood in front of you. What they find out for you comes back as a message.
import { real } from './lives.js';
import * as tone from './tone.js';
import { give, place, clean } from './say.js';
const $ = q => document.querySelector(q), rest = ms => new Promise(r => setTimeout(r, ms)), make = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
// Token comes and goes by car: always in the list, and hands-free while driving.
const pick = a => a[Math.floor(Math.random() * a.length)], flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const road = p => !!p.car && p.hidden, titled = p => { const r = real(p.name); return r ? `${p.name} (${r})` : p.name; };
export class Phone {
  constructor(o) {
    Object.assign(this, o); this.threads = new Map(); this.unread = new Set(); this.with = null; this.live = false; this.at = -1e4; this.calling = null; this.el = $('#phone'); this.body = $('#phone .list'); this.form = $('#phone form'); this.line = $('#phone form input'); this.head = $('#phone h2'); this.sub = $('#phone .sub'); this.find = $('#phone .find');
    this.form.onsubmit = e => { e.preventDefault(); const t = this.line.value.trim().slice(0, 300); this.line.value = ''; if (t) this.send(t); }; $('#phone .shut').onclick = () => this.close(); $('#phone .back').onclick = () => { this.hang(); this.with = null; this.draw(); }; $('#phone .hang').onclick = () => this.live || this.ringing ? this.hang() : this.call(this.with); this.find.oninput = () => this.draw();
    for (const k of ['keydown', 'keyup', 'keypress']) this.el.addEventListener(k, e => { e.stopPropagation(); if (k === 'keydown' && e.key === 'Escape') { e.preventDefault(); this.close(); } }); this.errands.agents.inbox = (p, s) => this.receive(p, s); $('#note').onclick = () => this.open(this.last);
  }
  get on() { return !this.el.hidden; }
  open(p = null) { if (this.on) return; if (this.people.talk) this.people.stop('See you.'); this.at = performance.now(); this.player.keys.clear(); this.still = !!this.player.frozen; this.player.frozen = true; this.el.hidden = false; $('#note').hidden = true; this.find.value = ''; this.with = p; this.unlock(); this.draw(); (p ? this.line : this.find).focus({ preventScroll: true }); }
  close() { if (!this.on) return; this.hang(); this.at = performance.now(); this.el.hidden = true; document.activeElement?.blur?.(); this.player.frozen = this.still; this.back(); }
  thread(p) { if (!this.threads.has(p)) this.threads.set(p, []); return this.threads.get(p); }
  add(p, who, text) { const L = this.thread(p), m = { who, text }; L.push(m); if (L.length > 80) L.shift(); if (this.with === p) this.draw(); return m; }
  contacts() { return this.errands.everyone.filter(q => q.name && q.on).sort((a, b) => this.unread.has(b) - this.unread.has(a) || a.name.localeCompare(b.name)); }
  draw() {
    const p = this.with; this.el.classList.toggle('chatting', !!p); if (p) this.unread.delete(p);
    if (!p) {
      this.head.textContent = 'Phone'; this.sub.textContent = 'Everybody picks up, unless they are in a meeting room.'; const f = this.find.value.trim().toLowerCase();
      this.body.replaceChildren(...this.contacts().filter(q => !f || `${q.name} ${real(q.name)} ${q.talkAs.is}`.toLowerCase().includes(f)).map(q => { const b = make('button', 'who' + (this.unread.has(q) ? ' new' : '')); b.type = 'button'; b.append(make('b', '', titled(q)), make('span', '', `${q.talkAs.is}, ${road(q) ? 'on the road' : this.aware.space(q.pos).name}`)); b.onclick = () => { this.with = q; this.draw(); if (!this.thread(q).at(-1)?.fresh) this.call(q); }; return b; })); this.body.scrollTop = 0; return;
    }
    this.head.textContent = titled(p); this.sub.textContent = this.live ? 'On the line' : this.ringing ? 'Calling…' : p.talkAs.is; $('#phone .hang').textContent = this.live || this.ringing ? 'Hang up' : 'Call'; $('#phone .hang').classList.toggle('red', !!(this.live || this.ringing)); this.line.disabled = !this.live; this.line.placeholder = this.live ? `Say something to ${p.name}` : this.ringing ? 'Ringing…' : 'Call to talk';
    this.body.replaceChildren(...this.thread(p).map(m => make('p', m.who, m.text || '…'))); { const L = this.thread(p).at(-1)?.pick; if (L && this.live) { const d = make('div', 'picks'); d.append(...L.map(c => { const b = make('button', '', c[0]); b.type = 'button'; b.onclick = () => this.send(c[1]); return b; })); this.body.append(d); } } this.body.scrollTop = 1e6;
  }
  async call(p) {
    if (!p || this.live || this.ringing) return; const me = this.ringing = {}, on = () => this.ringing === me, A = this.errands.agents, away = /conference|meeting|huddle/i.test(this.aware.space(p.pos).name || ''), busy = () => p.calling || p.talking; this.calling = p; this.dial = true; this.draw();
    for (let i = 0; i < 5; i++) { tone.key(0); await rest(130); if (!on()) return; } this.dial = false; let quiet = null; for (let i = 0; i < (away ? 3 : 1) || i < 4 && busy(); i++) { quiet = tone.ringing(0); this.stopTone = quiet; await rest(away || busy() ? 2800 : 1900); if (!on()) return; } quiet?.();
    if (away || busy()) { this.ringing = null; this.calling = null; tone.hangup(0); this.add(p, 'sys', away ? `No answer. ${p.name} is probably in a meeting.` : 'The line is busy. Try again in a moment.'); this.draw(); return; }
    if (A.tasks.get(p)?.own) A.stop(p); p.then = null; const job = !!p.car || A.busy(p), had = p.errand, was = had?.kind, E = p.car ? { hold() {} } : this.errands.take(p), old = was && E.hold(), sat = E.s; E.queue ||= []; if (!job) { E.mate = null; E.told = null; E.wait(900); } this.held = { p, E, was, old, sat, job }; p.calling = { name: 'the visitor' }; this.ringing = null; this.live = true; tone.click(0); const hi = this.thread(p).some(m => m.who === 'me') ? ['Hey, you again.', 'Hi! What’s up?', 'Yes?'] : ['Hello?', `${p.name} here.`, 'Hey, what’s up?'], h = hi[Math.floor(Math.random() * hi.length)]; p.say(h, 2); this.add(p, 'them', h); this.line.focus({ preventScroll: true });
  }
  // The call goes into the same memory as talking face to face, marked as a call, so that they can come back to it when you meet.
  // On the phone they cannot see you. Who agrees to come asks where you are first, and goes where you say.
  asks(p, text, todo) {
    const a = todo[0]; if (todo.length !== 1 || p.car || !(a.k === 'follow' || a.k === 'do' && ['come', 'follow_visitor'].includes(a.plan?.[0]?.[0]))) return false; const m = /\b(?:i.?m|i am|we are|we.?re) (?:sitting |standing |parked |waiting |over |right |still |just )*(at|in|by|near|outside|beside|next to|behind|in front of) (.+)$/i.exec(text.replace(/[.!?]+$/, ''));
    if (m && !/\b(?:my|the) car$/i.test(m[2])) { const r = place(clean(m[2].replace(/[,.;!?].*$|\s+(?:and|so|can|could|will|would|please|come|do|want|wanna)\b.*$/i, '')), p); if (r?.to && !r.to.who) return { to: r.to }; } return {};
  }
  spots() { const P = this.player.pos, E = this.errands, had = new Set(), f = E.floor(P), inn = !!E.indoors.within(P.x, P.z, P.y); return E.places().filter(t => !t.who && !/stairs|\bmen|women|restroom|toilet|staff|storage|elevator|janitor|closet|hallway/i.test(t.name) && (inn ? !t.landing && !(t.f || 0) === !f : !!t.landing)).sort((a, b) => flat(a, P) - flat(b, P)).filter(t => !had.has(t.name) && had.add(t.name)).slice(0, 2).map(t => [t.name, `I’m at ${t.name}`]).concat([['Share my location', 'I just shared my location with you.']]); }
  // Where you said you are: near enough, they come to you, and get in if you sit in a car. Elsewhere they wait there and wonder.
  sent(p, to, todo) {
    const P = this.player, near = !to || flat(to, P.pos) < 90 && !(to.f || 0) === !this.errands.floor(P.pos); p.hopon = performance.now(); if (near) return give(p, P.wheel ? [{ k: 'follow', agreed: true }] : todo.map(a => ({ ...a, agreed: true })));
    const at = `at ${to.name}`, goal = `meet the visitor ${at}`; return give(p, [{ k: 'do', goal, to: goal, plan: [['meet', { to, name: at, secs: 240 }]], agreed: true }]);
  }
  told(p, text) {
    const { todo, n } = this.where, note = (w, s) => this.errands.agents.chat.note(p, w, s), say = (s, L) => { const m = this.add(p, 'them', s); if (L) m.pick = L; this.draw(); p.say(s, 2 + s.length * .05); note('assistant', s); this.said = [text, s]; }, t = clean(text).replace(/[.!?]+$/, '').trim(); this.add(p, 'me', text); note('user', text);
    if (/\b(?:never ?mind|forget it|no need|do not come|dont come)\b/.test(t)) { this.where = null; return say('Okay, no problem.'); }
    { const f = this.errands.rides?.full(t, p); if (f) { this.where = null; f.run(); if (this.held) this.held.gave = true; return say(f.answer); } }
    let to, ok = /shared? my location|sent (?:you )?my location|sharing my location/.test(t); if (!ok) { const s = t.replace(/^(?:(?:hey|well|so|umm?|uh|oh|ok|okay|yeah|just|right) )*/, '').replace(/^(?:i am|im|we are|it is|its|come to|come)\b ?/, '').replace(/^(?:(?:sitting|standing|parked|waiting|over|right|still|just|here) )*/, '').replace(/^in my car /, ''), r = s && place(s, p); if (r?.to && !r.to.who) { ok = true; to = r.to; } else if (r?.ask) return say('Which one?', r.ask.map(q => [q.name, `I’m at ${q.name}`])); }
    if (!ok) { if (n > 1) { this.where = null; return say('I still don’t know where that is. Call me when you’ve figured it out!'); } this.where.n = n + 1; return say(pick(/\b(?:here|car)\b/.test(t) ? ['Here where? I can’t see you, we’re on the phone.', 'That narrows it down to all of Huntsville. What’s near you?'] : ['Hm, where’s that? What are you next to?', 'I don’t know that place. What’s near you?']), this.spots()); }
    this.where = null; say(pick(to ? [`Got it, ${to.name}. On my way!`, `${to.name}, okay. Give me a few minutes.`, `Okay, ${to.name}. Don’t move!`] : ['Got the pin. On my way!', 'Ah, I see you on the map. Coming!'])); if (this.sent(p, to, todo)) { if (this.held) this.held.gave = true; } else say('Hm, I can’t get there from here.');
  }
  async send(text) {
    const p = this.with; if (!p || !this.live) return; if (this.where?.p === p) return this.told(p, text); if (this.held && !this.held.noted) { this.held.noted = true; this.errands.agents.chat.note(p, 'user', '(The visitor phones you. From here on you are talking on the phone.)'); } this.stop?.abort(); const ctl = this.stop = new AbortController(), here = () => this.live && this.with === p && !ctl.signal.aborted; this.add(p, 'me', text); const m = this.add(p, 'them', ''); p.thinks = true; let R; const show = s => { if (here()) { m.text = s; this.body.lastChild.textContent = s || '…'; this.body.scrollTop = 1e6; } };
    try { R = await this.answer(p, text, { show, signal: ctl.signal, here }); } finally { p.thinks = false; } if (!R || !here()) { if (!m.text) { const L = this.thread(p); L.splice(L.indexOf(m), 1); this.draw(); } return; } if (p.car && R.todo.length) { R.todo = []; R.pick = null; R.line = road(p) ? 'I’m driving, so I can talk but I can’t do that now. Catch me when I’ve parked.' : 'I have to drive on in a minute, so not right now. Come find me out front.'; }
    const q = R.todo.length && this.asks(p, text, R.todo); if (q) { if (q.to) { if (this.sent(p, q.to, R.todo)) { if (this.held) this.held.gave = true; } else this.add(p, 'them', 'Hm, I can’t get there from here.'); return; } this.where = { p, todo: R.todo, n: 0 }; const s = `${pick(['Sure!', 'Yeah, okay!', 'Sounds good.', 'I’m in.'])} ${pick(['Where are you?', 'Where are you right now?', 'Where should I come?'])}`; m.text = s; m.pick = this.spots(); p.say(s, 3); this.said = [text, s]; this.errands.agents.chat.note(p, 'assistant', s); this.draw(); return; }
    show(R.line); m.text = R.line; if (R.pick?.length) { m.pick = R.pick; this.draw(); } p.say(R.line, 2 + R.line.length * .05); this.said = [text, R.line];
    if (R.todo.length) { for (const a of R.todo) if (a.k === 'go') a.alone = true; const come = R.todo.some(a => a.k === 'bring' || a.k === 'follow'); p.remote = !come; const ok = give(p, R.todo); p.remote = false; if (ok) { if (this.held) this.held.gave = true; } else this.add(p, 'them', 'Hm, I can’t get there from here.'); }
  }
  hang() {
    if (this.where) { const { p } = this.where; this.where = null; if (this.live) setTimeout(() => this.receive(p, 'You hung up before telling me where you are! Call me back?'), 1500); }
    this.stop?.abort(); this.stopTone?.(); this.ringing = null; this.dial = false; this.calling = null; const H = this.held; this.held = null; if (this.live) { this.live = false; tone.hangup(0); } if (H) { const { p, E, was, old, sat, job, gave } = H; if (H.noted) this.errands.agents.chat.note(p, 'user', '(The phone call ended. If the visitor talks to you after this, you remember the call and what was said.)'); p.calling = null; p.thinks = false; if (!job && !gave && p.errand === E && E.kind === 'wait') { const on = E.resume(old); if (!on) { if (sat || !was) E.free(); else E.done(); } if (this.said && !on) this.errands.agents.after(p, 'a phone call with the visitor', null); } } this.said = null; if (this.with) this.draw();
  }
  // Something they were asked to find out comes back as a message.
  receive(p, text) { this.add(p, 'them', text).fresh = true; tone.beep2(); if (this.on && this.with === p) return; this.unread.add(p); this.last = p; const n = $('#note'); n.replaceChildren(make('b', '', p.name + ' '), text); n.hidden = false; clearTimeout(this.gone); this.gone = setTimeout(() => n.hidden = true, 9000); if (this.on && !this.with) this.draw(); }
}
