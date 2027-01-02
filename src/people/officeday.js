// The working day in the shared office on the fourth floor. Token stays at the desk for most of it, in and out of video meetings that you can see on the screen, with a coffee trip now and then.
// Nexus goes from meeting to meeting: on the ground floor, and up here, where three colleagues come to the high table. A question, a call or an order goes first; whoever is fetched away is simply missing.
import { deskPlace, spotOf } from './say.js';
import { note } from './lately.js';
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], mix = L => [...L].sort(() => Math.random() - .5);
const TEAM = ['helm', 'tensor', 'orbit'];
const CALL = ['You’re on mute.', 'Can everybody see my screen?', 'Yes, I can hear you. Go ahead.', 'Let’s take that one offline.', 'Sorry, I was on mute. I agreed with everything.', 'I’ll write that down so nobody has to remember it.', 'Could you scroll up a little?', 'I have a hard stop in five minutes.'];
const BYE = ['Okay, thanks everybody. Bye. Bye.', 'Good. That’s ten minutes back.', 'Bye all! Where’s the leave button?'], HELLO = ['Morning. Are we waiting for anybody?', 'Hi all. I can see four of you and one ceiling.'];
const HOST = ['Thanks for coming up. Ten minutes, I promise.', 'So, where are we stuck?', 'You two are solving the same problem. Compare notes.', 'What do you need from me?', 'Who writes that down?', 'Good. Then let’s try the small version first.'];
const REST = { helm: ['The server is fine. The certificate isn’t.', 'I can have a test copy up this afternoon.', 'Please don’t click on it yet.'], tensor: ['Three of those files are the same file.', 'I’ll fix the labels first, then we talk.', 'The units are written down now. All of them.'], orbit: ['I can put that in the proposal.', 'The satellite passes over again on Thursday.', 'Is that a deadline, or a wish?'], any: ['Makes sense to me.', 'I can take that one.', 'Can we see it on a map?', 'Didn’t we decide that last week?'] };
const DONE = ['Good meeting. Short is good.', 'That’s it. Go and do the fun part.', 'Same time next week? Shorter, though.'];

class Meeting {
  constructor(day, host, guests, room, seats, f) {
    Object.assign(this, { day, host, room, t: 0, on: false, next: 2, said: 0 }); this.who = []; [host, ...guests].forEach((p, i) => { const s = seats[i], to = { ...spotOf({ x: s.at[0], y: s.y + .1, z: s.at[1] }, room), indoor: true, f, seat: s }, E = day.errands.take(p); E.queue = []; E.mate = null; E.told = null; if (E.goTo(to, true)) this.who.push({ p, E, to }); else if (E.kind !== 'sit') E.home(); });
    if (!this.has(host) || this.who.length < 2) this.end(); else for (const { p } of this.who) p.meeting = this;
  }
  has(p) { return this.who.some(m => m.p === p); }
  sits(m) { return m.E.kind === 'sit' && m.E.chair === m.to.seat; }
  end() { for (const m of this.who) { m.p.meeting = null; if (m.p !== this.host && this.here?.(m)) m.E.left = rnd(1, 5); } if (this.on) for (const { p } of this.who) note(p, `you were in a meeting in ${this.room} with ${this.names(p)}`); this.over = true; this.who = this.on ? this.who : []; }
  here(m) { return m.p.errand === m.E && (this.sits(m) || m.E.kind === 'go' && m.E.to === m.to); }
  names(p) { return this.who.filter(m => m.p !== p).map(m => m.p.name || 'a colleague').join(' and '); }
  update(dt) {
    this.t += dt; for (const m of [...this.who]) if (!m.p.on || !this.here(m) && !m.p.talking && !m.p.calling && m.E.kind !== 'meet') { m.p.meeting = null; this.who.splice(this.who.indexOf(m), 1); } const L = this.who.filter(m => this.sits(m) && m.E.s > .7);
    if (!this.has(this.host) || this.who.length < 2 || !this.on && this.t > 240) return this.end(); for (const m of L) m.E.left = Math.max(m.E.left, 20);
    if (!this.on) { if (L.length > 1 && L.some(m => m.p === this.host) && (L.length === this.who.length || this.t > 110)) { this.on = true; this.left = rnd(200, 320); } return; }
    if ((this.left -= dt) < 0) { this.host.say(pick(DONE), 3.5); return this.end(); } if ((this.next -= dt) > 0 || L.length < 2 || L.some(m => m.p.talking)) return; this.next = rnd(7, 14);
    const g = this.said % 2 ? pick(L.filter(m => m.p !== this.host)) : L.find(m => m.p === this.host); if (g) g.p.say(g.p === this.host ? HOST[this.said / 2 % HOST.length] : pick(REST[g.p.kind] || REST.any), 4); this.said++;
  }
}

export class OfficeDay {
  // o: errands, agents, indoors, satchel
  constructor(o) { Object.assign(this, o, { list: [], left: rnd(2400, 3600), call: rnd(25, 60), cup: rnd(420, 700), log: { calls: 0, coffee: 0, meetings: 0 } }); this.satchel.day = this; this.errands.day = this; }
  get token() { return this.a ||= this.errands.everyone.find(p => p.kind === 'token'); }
  get nexus() { return this.b ||= this.errands.everyone.find(p => p.kind === 'nexus'); }
  at(p) { const E = p.errand; return E?.kind === 'sit' && E.chair?.own === p.kind && E.s > .7; }
  busy(p) { return p.talking || p.calling || this.agents.tasks.has(p); }
  // The bag is unpacked and it is not evening yet: back to the desk instead of home (asked by the bag, in src/people/satchel.js).
  stays(E) {
    if (this.left <= 0) return false; const p = E.p, s = this.satchel.seat, d = Math.hypot(p.pos.x - s.at[0], p.pos.z - s.at[1]); if (d < 1 && Math.abs(p.pos.y - s.y) < 1.2) { if (E.chair === s && E.s > 0) Object.assign(E, { kind: 'sit', left: 300, pts: [] }); else E.sit(s, 300); return true; } const to = deskPlace(p); return !!to && E.goTo(to, true);
  }
  // In words, for what they know about themselves.
  tell(p) {
    const m = p.meeting; if (m && p.errand?.kind === 'sit') return m.on ? `in a meeting in ${m.room} with ${m.names(p)}` : `waiting in ${m.room} for a meeting to begin`; if (m && p.errand?.kind === 'go') return `on your way to a meeting in ${m.room} with ${m.names(p)}`;
    if (!this.at(p)) return ''; return p.online ? 'in a video meeting at your desk, with your microphone off for the moment' : `working at your desk${this.screens?.about(p) || ''}`;
  }
  free(p) { return p && p.on && p.name && p.indoor && !p.errand && !p.haunt && !this.busy(p) && !p.car; }
  used(s) { return !!s.who || this.errands.everyone.some(p => p.errand?.chair === s || p.meeting?.who.some(m => m.to.seat === s)); }
  // Nexus with whoever has time. `up`: in the shared office, with the team; otherwise in a conference room on the ground floor.
  meet(up) {
    const I = this.indoors, n = this.nexus, all = this.errands.everyone, G = up ? TEAM.map(k => all.find(p => p.kind === k)).filter(p => this.free(p)) : mix(all.filter(p => this.free(p) && p.pos.y < I.D.base + 4 && p.kind !== 'token')).slice(0, 2 + (Math.random() < .4)); if (!G.length) return null;
    const inn = (s, a, b, c, d) => { const [x, y] = I.toPlan(...s.at); return x > a && x < c && y > b && y < d; }, S = (up ? I.chairs4.filter(s => inn(s, 0, 800, 36, 837)) : I.chairs.filter(s => inn(s, 435, 715, 490, 750))).filter(s => !this.used(s)); if (S.length < G.length + 1) return null;
    const m = new Meeting(this, n, G, up ? 'your office' : 'the conference room', up ? S : mix(S), up ? 3 : 0); if (m.over) return null; this.log.meetings++; this.list.push(m); return m;
  }
  update(dt) {
    for (const m of [...this.list]) { m.update(dt); if (m.over) { this.list.splice(this.list.indexOf(m), 1); this.after(m); } }
    const p = this.token, n = this.nexus; if (p) this.desk(p, dt); if (n?.on) this.office(n, dt);
  }
  // Token's day at the desk.
  desk(p, dt) {
    if (this.satchel.t <= 0) { p.online = null; if (this.left <= 0 && (p.car || !p.errand)) this.left = rnd(2400, 3600); return; } this.left -= dt; const at = this.at(p) && !this.satchel.way, C = p.online;
    if (C) { if (!at || this.busy(p) && (C.late = (C.late || 0) + dt) > 25) { p.online = null; this.call = rnd(60, 150); return; } if ((C.left -= dt) < 0) { p.online = null; this.call = rnd(60, 180); if (!this.busy(p)) p.say(pick(BYE), 3.5); note(p, 'you were in a video meeting at your desk'); return; } p.errand.left = Math.max(p.errand.left, 30); if ((C.next -= dt) < 0 && !this.busy(p)) { C.next = rnd(14, 34); p.say(pick(CALL), 3.5); } return; }
    if (!at || this.busy(p)) return; this.cup -= dt; if ((this.call -= dt) < 0) { p.online = { left: rnd(120, 300), next: rnd(12, 25) }; this.log.calls++; p.say(pick(HELLO), 3.5); return; }
    if (this.cup < 0 && this.left > 200) { this.cup = rnd(480, 840); this.call = Math.max(this.call, 40); this.log.coffee++; this.agents.run(p, 'get a coffee', { own: true, plan: Math.random() < .5 && this.runs ? [['coffee_run', { along: [] }]] : [['go_to', { place: 'Kitchen' }], ['say', { text: pick(['Coffee. The fourth meeting can wait.', 'A small one. The agent is still running anyway.']) }], ['wait', { seconds: Math.round(rnd(20, 40)) }]] }); }
  }
  // Nexus up here: a while at the desk, then the others come up, then the desk again and off to the ground floor.
  office(n, dt) {
    if (!this.at(n) || this.busy(n) || n.meeting) { if (!n.errand) { this.sat = 0; this.held = false; } return; } this.sat = (this.sat || 0) + dt; if (this.held || this.sat < 75) { if (!this.held) n.errand.left = Math.max(n.errand.left, 30); return; }
    this.held = true; if (this.meet(true)) n.say('They’re coming up. Let me move to the big table.', 4);
  }
  after(m) { const n = m.host; if (n.errand?.kind !== 'sit' || n.errand.chair !== m.seat && !m.on) return; const E = n.errand; if (m.room === 'your office') { const d = deskPlace(n); if (d && E.goTo(d, true)) return; } E.left = 2; }
}
