// Your own phone: everybody you know by name, wherever they are. It rings, they pick up, and you talk as if they stood in front of you. What they find out for you comes back as a message.
import * as tone from './tone.js';
const $ = q => document.querySelector(q), rest = ms => new Promise(r => setTimeout(r, ms)), make = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
export class Phone {
  constructor(o) {
    Object.assign(this, o); this.threads = new Map(); this.unread = new Set(); this.with = null; this.live = false; this.at = -1e4; this.calling = null; this.el = $('#phone'); this.body = $('#phone .list'); this.form = $('#phone form'); this.line = $('#phone form input'); this.head = $('#phone h2'); this.sub = $('#phone .sub'); this.find = $('#phone .find');
    this.form.onsubmit = e => { e.preventDefault(); const t = this.line.value.trim().slice(0, 300); this.line.value = ''; if (t) this.send(t); }; $('#phone .shut').onclick = () => this.close(); $('#phone .back').onclick = () => { this.hang(); this.with = null; this.draw(); }; $('#phone .hang').onclick = () => this.live || this.ringing ? this.hang() : this.call(this.with); this.find.oninput = () => this.draw();
    for (const k of ['keydown', 'keyup', 'keypress']) this.el.addEventListener(k, e => { e.stopPropagation(); if (k === 'keydown' && e.key === 'Escape') { e.preventDefault(); this.close(); } }); this.errands.agents.inbox = (p, s) => this.receive(p, s); $('#note').onclick = () => this.open(this.last);
  }
  get on() { return !this.el.hidden; }
  open(p = null) { if (this.on) return; if (this.people.talk) this.people.stop('See you.'); this.at = performance.now(); this.player.keys.clear(); this.player.frozen = true; this.el.hidden = false; $('#note').hidden = true; this.find.value = ''; this.with = p; this.unlock(); this.draw(); (p ? this.line : this.find).focus({ preventScroll: true }); }
  close() { if (!this.on) return; this.hang(); this.at = performance.now(); this.el.hidden = true; document.activeElement?.blur?.(); this.player.frozen = false; this.back(); }
  thread(p) { if (!this.threads.has(p)) this.threads.set(p, []); return this.threads.get(p); }
  add(p, who, text) { const L = this.thread(p), m = { who, text }; L.push(m); if (L.length > 80) L.shift(); if (this.with === p) this.draw(); return m; }
  contacts() { return this.errands.everyone.filter(q => q.name && q.on && !q.car).sort((a, b) => this.unread.has(b) - this.unread.has(a) || a.name.localeCompare(b.name)); }
  draw() {
    const p = this.with; this.el.classList.toggle('chatting', !!p); if (p) this.unread.delete(p);
    if (!p) {
      this.head.textContent = 'Phone'; this.sub.textContent = 'Everybody picks up, unless they are in a meeting room.'; const f = this.find.value.trim().toLowerCase();
      this.body.replaceChildren(...this.contacts().filter(q => !f || `${q.name} ${q.talkAs.is}`.toLowerCase().includes(f)).map(q => { const b = make('button', 'who' + (this.unread.has(q) ? ' new' : '')); b.type = 'button'; b.append(make('b', '', q.name), make('span', '', `${q.talkAs.is}, ${this.aware.space(q.pos).name}`)); b.onclick = () => { this.with = q; this.draw(); if (!this.thread(q).at(-1)?.fresh) this.call(q); }; return b; })); this.body.scrollTop = 0; return;
    }
    this.head.textContent = p.name; this.sub.textContent = this.live ? 'On the line' : this.ringing ? 'Calling…' : p.talkAs.is; $('#phone .hang').textContent = this.live || this.ringing ? 'Hang up' : 'Call'; $('#phone .hang').classList.toggle('red', !!(this.live || this.ringing)); this.line.disabled = !this.live; this.line.placeholder = this.live ? `Say something to ${p.name}` : this.ringing ? 'Ringing…' : 'Call to talk';
    this.body.replaceChildren(...this.thread(p).map(m => make('p', m.who, m.text || '…'))); this.body.scrollTop = 1e6;
  }
  async call(p) {
    if (!p || this.live || this.ringing) return; const me = this.ringing = {}, on = () => this.ringing === me, A = this.errands.agents, away = /conference|meeting|huddle/i.test(this.aware.space(p.pos).name || ''), busy = () => p.calling || p.talking; this.calling = p; this.dial = true; this.draw();
    for (let i = 0; i < 5; i++) { tone.key(0); await rest(130); if (!on()) return; } this.dial = false; let quiet = null; for (let i = 0; i < (away ? 3 : 1) || i < 4 && busy(); i++) { quiet = tone.ringing(0); this.stopTone = quiet; await rest(away || busy() ? 2800 : 1900); if (!on()) return; } quiet?.();
    if (away || busy()) { this.ringing = null; this.calling = null; tone.hangup(0); this.add(p, 'sys', away ? `No answer. ${p.name} is probably in a meeting.` : 'The line is busy. Try again in a moment.'); this.draw(); return; }
    if (A.tasks.get(p)?.own) A.stop(p); p.then = null; const job = A.busy(p), had = p.errand, was = had?.kind, E = this.errands.take(p), sat = E.s; E.queue ||= []; if (!job) { E.mate = null; E.told = null; E.wait(900); } this.held = { p, E, was, sat, job }; p.calling = { name: 'the visitor' }; this.ringing = null; this.live = true; tone.click(0); const hi = this.thread(p).some(m => m.who === 'me') ? ['Hey, you again.', 'Hi! What’s up?', 'Yes?'] : ['Hello?', `${p.name} here.`, 'Hey, what’s up?'], h = hi[Math.floor(Math.random() * hi.length)]; p.say(h, 2); this.add(p, 'them', h); this.line.focus({ preventScroll: true });
  }
  // The call goes into the same memory as talking face to face, marked as a call, so that they can come back to it when you meet.
  async send(text) {
    const p = this.with; if (!p || !this.live) return; if (this.held && !this.held.noted) { this.held.noted = true; this.errands.agents.chat.note(p, 'user', '(The visitor phones you. From here on you are talking on the phone.)'); } this.stop?.abort(); const ctl = this.stop = new AbortController(), here = () => this.live && this.with === p && !ctl.signal.aborted; this.add(p, 'me', text); const m = this.add(p, 'them', ''); p.thinks = true; let R; const show = s => { if (here()) { m.text = s; this.body.lastChild.textContent = s || '…'; this.body.scrollTop = 1e6; } };
    try { R = await this.answer(p, text, { show, signal: ctl.signal, here }); } finally { p.thinks = false; } if (!R || !here()) { if (!m.text) { const L = this.thread(p); L.splice(L.indexOf(m), 1); this.draw(); } return; } show(R.line); m.text = R.line; p.say(R.line, 2 + R.line.length * .05); this.said = [text, R.line];
    if (R.todo.length) { for (const a of R.todo) if (a.k === 'go') a.alone = true; const come = R.todo.some(a => a.k === 'bring' || a.k === 'follow'); p.remote = !come; const ok = this.errands.give(p, R.todo); p.remote = false; if (ok) { if (this.held) this.held.gave = true; } else this.add(p, 'them', 'Hm, I can’t get there from here.'); }
  }
  hang() {
    this.stop?.abort(); this.stopTone?.(); this.ringing = null; this.dial = false; this.calling = null; const H = this.held; this.held = null; if (this.live) { this.live = false; tone.hangup(0); } if (H) { const { p, E, was, sat, job, gave } = H; if (H.noted) this.errands.agents.chat.note(p, 'user', '(The phone call ended. If the visitor talks to you after this, you remember the call and what was said.)'); p.calling = null; p.thinks = false; if (!job && !gave && p.errand === E && E.kind === 'wait') { if (was === 'follow') E.follow(); else if (sat || !was) E.free(); else E.done(); if (this.said) this.errands.agents.after(p, 'a phone call with the visitor', null); } } this.said = null; if (this.with) this.draw();
  }
  // Something they were asked to find out comes back as a message.
  receive(p, text) { this.add(p, 'them', text).fresh = true; tone.beep2(); if (this.on && this.with === p) return; this.unread.add(p); this.last = p; const n = $('#note'); n.replaceChildren(make('b', '', p.name + ' '), text); n.hidden = false; clearTimeout(this.gone); this.gone = setTimeout(() => n.hidden = true, 9000); if (this.on && !this.with) this.draw(); }
}
