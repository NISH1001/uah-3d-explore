// Everybody as an agent: a goal, the things they can do, and a loop of deciding, doing and looking at what came of it, until the goal is reached.
// The deciding is done by the chat service, or by a written plan when there is none. The doing is the same for both.
import { agency, may, command, TALKS, ACTS, DECLINE } from './errand.js';
import * as tone from './tone.js';
const STEPS = 8, OWN = 150, pick = a => a[Math.floor(Math.random() * a.length)], rest = ms => new Promise(r => setTimeout(r, ms)), call = p => p.name || `the ${p.talkAs.is.toLowerCase()}`;
const TOOLS = {
  go_to: ['walk to a place, or to a person by name', { place: 'a place from the list, or a name', hurry: 'true to run (optional)' }], bring: ['go to one or more people, ask them to come, and walk back to the visitor with those who agree', { people: 'names separated by commas, or "everyone here"', why: 'what you tell them (optional)' }],
  talk_to: ['go to somebody, say something to them and hear their answer. They decide for themselves whether to do what you ask', { person: 'a name, or a kind of person such as "student"', message: 'the exact words you say to them' }], look_around: ['see where you are, who is here and what they are doing', {}],
  return_to_visitor: ['walk back to the visitor', {}], follow_visitor: ['walk along with the visitor from now on', {}], wait: ['stay here for a while', { seconds: '5 to 120' }], sit: ['sit down on the nearest free chair', {}], gesture: ['wave, jump, spin or dance', { kind: 'wave, jump, spin or dance' }], say: ['say something out loud where you are', { text: 'the words' }],
  discuss_with: ['get two to four people together and talk something over with all of them', { people: 'names separated by commas, or "people here"', topic: 'what to talk about' }],
  phone: ['call somebody who is somewhere else, say something and hear their answer. Everybody has a phone and picks up, except in a meeting room. Quicker than walking there', { person: 'a name', message: 'the exact words you say to them' }],
  finish: ['the goal is reached, or cannot be reached', { say: 'one or two short spoken sentences for the visitor: what happened, and what you found out', tell_visitor: 'true to walk back and tell the visitor, false to stay' }],
};
export class Agents {
  constructor(o) { Object.assign(this, o); this.tasks = new Map(); this.idle = 40; this.dot = 0; this.errands.agents = this; }
  busy(p) { return this.tasks.has(p); }
  stop(p) { const T = this.tasks.get(p); if (T) { T.stop.abort(); this.tasks.delete(p); p.thinks = false; } }
  // The goal in the visitor's words. With a plan it is carried out as it is, without asking the service.
  async run(p, goal, { plan = null, own = false, depth = 0, from = null } = {}) {
    this.stop(p); if (!own && depth < 1) p.then = null; const T = { p, goal, log: [], stop: new AbortController(), own, depth, from, remote: !own && depth < 1 && p.remote, done: false }; this.tasks.set(p, T); const E = this.errands.take(p); E.queue = []; E.mate = null; E.wait(600);
    try {
      if (plan) await this.follow(T, plan); else if (this.live(p, own)) { try { await this.think(T); } catch (e) { if (T.stop.signal.aborted) return; this.chat.error = e.message; if (!T.done) await this.rescue(T); } } else await this.follow(T, planFor(goal)?.steps || []);
    } catch { /* told to stop */ } finally { p.thinks = false; if (this.tasks.get(p) === T) { this.tasks.delete(p); if (depth < 1) this.after(p, T.own ? T.log.length ? T.log.map(l => l.text).join(' ').slice(-400) : '' : `what the visitor asked of you: ${goal}`, null, T.stay || 0); if (p.errand && p.errand.kind === 'wait' && p.errand.left > 200) T.own ? p.errand.home() : p.errand.wait(T.stay || 45); } }
  }
  // Life goes on: when something is over, they decide for themselves what comes next, from what was said and done. After a few things in a row it is back to their own routine.
  after(p, what, said = null, wait = 0) { if (!what || agency(p) < ACTS || p.errand?.kind === 'follow') return; const n = (p.then?.n || 0) + 1; p.then = n > 4 || Math.random() > agency(p) ? null : { n, what, said, at: this.now_ + wait + 5 + Math.random() * 7 }; if (p.then && p.errand && ['wait', 'home'].includes(p.errand.kind)) p.errand.wait(wait + 25); }
  live(p, own) { const c = this.chat; return c.on && !c.spent && agency(p) >= TALKS && (!own || c.used.pair + 4 <= c.share); }
  // The service broke down in the middle: finish with a written plan, or come back and say so.
  async rescue(T) { const w = !T.log.length && planFor(T.goal); if (w) return this.follow(T, w.steps); await this.do(T, 'finish', { say: this.sum(T) || 'Sorry, I lost track of what I was doing.', tell_visitor: !T.own }); }
  async follow(T, steps) { let bad = ''; for (const [tool, args] of steps) { if (T.stop.signal.aborted) return; if (bad && tool !== 'finish') continue; const r = await this.do(T, tool, args); if (!r.ok) bad = r.text; } if (bad && !T.done && !T.own) await this.do(T, 'finish', { say: this.sum(T), tell_visitor: true }); }
  sum(T) { const L = T.log.filter(x => x.tell || !x.ok).slice(-3); return L.map(x => x.tell || x.text).join(' '); }

  // ---- deciding, one step at a time
  async think(T) {
    const { p } = T, c = this.chat, S = T.stop.signal, msgs = [{ role: 'user', content: T.own ? `${T.from ? `You have just finished ${T.from.what}.${T.from.said?.length ? `\nThe last words were:\n${T.from.said.map(([q, l]) => `${q === p ? 'You' : call(q)}: ${l}`).join('\n')}` : ''}\nDecide yourself what to do now. If you agreed on something or promised something, do that. Otherwise do whatever follows naturally from it, or whatever you feel like: see somebody, get people together, go somewhere, tell the visitor something worth telling, or take a rest.` : 'You have a free moment. Do something you feel like doing, in character.'} Then finish; tell_visitor is true only if the visitor should really hear about it.` : `The visitor asked: "${T.goal}". You agreed. Do it now, one step at a time.${T.remote ? ' They asked on the phone and are somewhere else: do not walk to them unless they want you there. What you say in finish reaches them as a text message.' : ''}` }]; let odd = 0;
    for (let i = 0; i < (T.own ? 4 : STEPS) && !T.done; i++) {
      p.thinks = true; let m; try { m = await c.decide([{ role: 'system', content: this.brief(T, STEPS - i) }, ...msgs], TOOLS, S, T.own); } finally { p.thinks = false; } S.throwIfAborted();
      if (!m.tool) { if (m.text && (T.log.length || odd++)) { await this.do(T, 'finish', { say: m.text, tell_visitor: !T.own }); return; } msgs.push({ role: 'assistant', content: m.text || '(nothing)' }, { role: 'user', content: 'Choose one of your tools.' }); continue; }
      const r = await this.do(T, m.tool, m.args); msgs.push({ role: 'assistant', content: `I used ${m.tool} ${JSON.stringify(m.args)}` }, { role: 'user', content: `Result: ${r.text}${r.ok ? '' : ' Try another way, or finish and say honestly why it did not work.'}` });
    }
    if (!T.done && !T.own) await this.do(T, 'finish', { say: this.sum(T) || 'That took longer than I thought. I’ll leave it there.', tell_visitor: true });
  }
  brief(T, left) {
    const { p } = T, L = this.chat.learned(p); return `You are ${p.name ? p.name + ', ' : 'a '}${p.talkAs.is.toLowerCase()}, a person in a walking game on a university campus. You act by yourself in the game world, using tools.
${this.scene(p, T.goal)}${L.length ? `\nWhat you remember:\n${L.map(f => '- ' + f).join('\n')}` : ''}

Places you can walk to: ${this.errands.places().map(t => t.name).join('; ')}.
Work toward the goal with as few steps as possible, one tool at a time, and read each result before you choose the next. ${left} steps left. You can only do what the tools can do: if the goal needs something else, such as carrying things or driving, do the part you can, and say honestly what you cannot do. When it is done or cannot be done, use finish. Only tell what the results really said. Words you speak are short, natural and in character, without emoji or stage directions. Never give out personal details about real people.`;
  }

  // ---- doing. Every action gives what came of it, in words.
  async do(T, tool, args = {}) {
    const f = this['_' + tool], a = args && typeof args === 'object' ? args : {}; let r; if (!TOOLS[tool] || !f) r = { ok: false, text: `There is no tool called ${tool}.` }; else r = await f.call(this, T, a); T.stop.signal.throwIfAborted(); T.log.push({ tool, ...r }); return r;
  }
  async walk(T, to, hurry) {
    const { p } = T, E = this.errands.take(p); if (T.stop.signal.aborted) throw Error('stopped'); if (to.who && this.near(p, to.who) || !to.who && Math.hypot(to.x - p.pos.x, to.z - p.pos.z) < 1 && this.errands.floor(p.pos) === (to.f || 0)) return { ok: true };
    if (!E.goTo(to, true)) return { ok: false, text: `There is no way to walk to ${to.name}.` }; E.fast = hurry === true || hurry === 'true' ? 3.8 : T.own ? 0 : E.pts.reduce((n, q, i, L) => n + (i ? Math.hypot(q.x - L[i - 1].x, q.z - L[i - 1].z) : 0), 0) > 30 ? 3.6 : 2.5; const r = await E.report(T.stop.signal); E.fast = 0; return r;
  }
  near(p, q, d = 2.2) { return Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) < d && Math.abs(q.pos.y - p.pos.y) < 1; }
  async _go_to(T, { place, hurry }) { const to = this.errands.find(String(place || ''), T.p); if (!to) return { ok: false, text: `You do not know a place or person called ${place}.`, tell: `I don’t know where ${place} is.` }; const r = await this.walk(T, to, hurry); return r.ok ? { ok: true, text: `You are now ${this.aware.space(T.p.pos).name}${to.who ? `, next to ${to.name}` : ''}.` } : r; }
  async _return_to_visitor(T, { hurry }) { const r = await this.walk(T, this.errands.find('visitor', T.p), hurry); return r.ok ? { ok: true, text: 'You are with the visitor again.' } : r; }
  async _follow_visitor(T) { this.errands.take(T.p).follow(); T.done = true; return { ok: true, text: 'You are walking with the visitor.' }; }
  async _wait(T, { seconds }) { const s = Math.max(2, Math.min(120, +seconds || 20)); this.errands.take(T.p).wait(600); await this.sleep(T, s * 1000); return { ok: true, text: `You waited ${s} seconds.` }; }
  sleep(T, ms) { return new Promise((res, rej) => { const t = setTimeout(res, ms); T.stop.signal.addEventListener('abort', () => { clearTimeout(t); rej(Error('stopped')); }, { once: true }); }); }
  async _look_around(T) {
    const { p } = T, W = this.aware; W.t = 0; W.update(0); const L = this.errands.everyone.filter(q => q !== p && q.on && !q.car && W.sees(p, q)).slice(0, 12), n = L.map(q => `${call(q)}, ${this.errands.doing(q).replace(/\byour\b/g, 'their')}`), at = W.space(p.pos).name; await this.sleep(T, 1200);
    return { ok: true, text: `${W.scene(p)} ${n.length ? `Here: ${n.join('; ')}.` : 'Nobody else is here.'}`, tell: L.length ? `${L.slice(0, 4).map(call).join(', ').replace(/, ([^,]*)$/, ' and $1')} ${L.length > 1 ? 'are' : 'is'} ${at}${L.length > 4 ? `, and ${L.length - 4} more` : ''}.` : `Nobody is ${at} right now.` };
  }
  async _gesture(T, { kind }) { const { p } = T, k = String(kind || '').toLowerCase(); if (/wave/.test(k)) p.wave = 2; else p.move = { k: /spin|turn/.test(k) ? 'spin' : /danc/.test(k) ? 'dance' : 'jump', t: 0 }; await this.sleep(T, /danc/.test(k) ? 5200 : 1700); return { ok: true, text: 'Done.' }; }
  async _say(T, { text }) { const s = String(text || '').slice(0, 240); if (!s) return { ok: false, text: 'You said nothing.' }; T.p.say(s, 2 + s.length * .05); this.ties.heard(T.p, this.errands.everyone.filter(q => q !== T.p && q.on && !q.car && this.near(T.p, q, 5)), s); await this.sleep(T, 1200 + s.length * 45); return { ok: true, text: 'You said it.' }; }
  async _sit(T) {
    const { p } = T, I = this.indoors, f = this.errands.floor(p.pos), used = new Set(this.errands.everyone.map(q => q.errand?.chair).filter(Boolean)), L = [...I.seats, ...I.seats2, ...I.chairs].filter(s => !s.who && !s.stand && !s.own && !used.has(s) && Math.abs(s.y - p.pos.y) < 2.5 && !this.errands.everyone.some(q => q !== p && q.on && Math.hypot(q.pos.x - s.at[0], q.pos.z - s.at[1]) < .7)).sort((a, b) => Math.hypot(a.at[0] - p.pos.x, a.at[1] - p.pos.z) - Math.hypot(b.at[0] - p.pos.x, b.at[1] - p.pos.z)), s = this.aware.space(p.pos).in && L[0];
    if (!s) return { ok: false, text: 'There is no free chair around here.', tell: 'I couldn’t find a free chair.' }; const r = await this.walk(T, { name: 'the chair', x: s.at[0], z: s.at[1], indoor: true, f }); if (!r.ok) return r; this.errands.take(p).sit(s); T.stay = 120; await this.sleep(T, 1500); return { ok: true, text: 'You are sitting down.' };
  }
  // Two people face each other, one says something, the other answers for themselves.
  async exchange(T, q, message, asks) {
    const { p } = T, M = this.errands; for (let t = 0; t < 45 && (q.errand?.kind === 'meet' || q.talking); t++) await this.sleep(T, 1000); if (q.errand?.kind === 'meet' || q.talking) return { busy: true };
    if (!this.near(p, q, 3)) { const r = await this.walk(T, { name: call(q), who: q, x: q.pos.x, z: q.pos.z, indoor: true, f: M.floor(q.pos) }); if (!r.ok) return { busy: true }; }
    const A = M.take(p), had = q.errand, was = had?.kind, B = M.take(q), sat = B.s; let done = false; A.meet(q); B.meet(p);
    try {
      p.say(message, 3 + message.length * .05); this.ties.heard(p, [q], message); await this.sleep(T, 1300 + message.length * 45); q.thinks = true; let r; try { r = await this.answer(q, p, message, asks, T.stop.signal); } finally { q.thinks = false; } T.stop.signal.throwIfAborted();
      if (p.bubble) p.talk = Math.min(p.talk, .3); q.say(r.line, 3 + r.line.length * .05); this.ties.heard(q, [p], r.line); await this.sleep(T, 1300 + r.line.length * 45); done = true; return r;
    } finally { q.thinks = false; if (q.errand === B && B.kind === 'meet') { B.mate = null; if (was === 'follow') B.follow(); else if (sat || !was) B.free(); else B.done(); } if (p.errand === A && A.kind === 'meet') { A.mate = null; A.wait(600); } }
  }
  async answer(q, p, message, asks, signal, phone) {
    if (this.live(q)) try {
      const m = await this.chat.reply(q, p, message, this.scene(q, message), signal, phone); if (m.line) return m; } catch (e) { if (signal.aborted) throw e; this.chat.error = e.message; }
    await this.sleep({ stop: { signal } }, 900); const yes = Math.random() < agency(q); return { yes, line: asks ? yes ? pick(['Sure, I’m coming.', 'Okay, let’s go.', 'Oh, now? Alright.', 'Yeah, give me a second.']) : pick(DECLINE) : planFor(message) ? yes ? pick(['Sure, I can do that.', 'Okay, on it.']) : pick(DECLINE) : /\?$/.test(message) ? this.chat.written(q, message) : pick(['Okay, thanks for telling me.', 'Good to know.', 'Huh. Thanks.']) };
  }
  async _phone(T, { person, message, then }) {
    const { p } = T, M = this.errands, w = M.whom(String(person || ''), p), s = String(message || '').slice(0, 260); if (!w) return { ok: false, text: `You have no number for ${person}.`, tell: `I don’t have a number for ${person}.` }; if (!s) return { ok: false, text: 'You have to say something to them.' }; const q = w.who; if (this.near(p, q, 5)) return this._talk_to(T, { person, message });
    const A = M.take(p), far = () => Math.abs(p.pos.y - M.player.pos.y) > 2 ? 99 : Math.hypot(p.pos.x - M.player.pos.x, p.pos.z - M.player.pos.z), away = /conference|meeting|huddle/i.test(this.aware.space(q.pos).name || ''), speaker = (t, d) => p.say(`${call(q)} on the phone: ${t}`, d); A.wait(600); p.calling = q; p.dial = true; let B = null, was, sat, quiet = null; const free = () => q.errand?.kind === 'meet' || q.talking || q.calling;
    try {
      await this.sleep(T, 700); for (let i = 0; i < 7; i++) { p.tap = 1; tone.key(far()); await this.sleep(T, 170 + Math.random() * 90); } await this.sleep(T, 250); p.dial = false; for (let i = 0; i < (away ? 3 : 2) || i < 12 && free() && !away; i++) { p.say(`Calling ${call(q)}…`, 3.4); quiet = tone.ringing(far()); if (i === 1 && !free() && !away) { await this.sleep(T, 900); quiet?.(); } else await this.sleep(T, 3000); } if (away) { quiet?.(); p.say('No answer.', 2.5); await this.sleep(T, 1600); return { ok: false, text: `${call(q)} did not pick up: they are in a meeting room.`, tell: `${call(q)} didn’t pick up. Probably in a meeting.` }; } if (free()) return { ok: false, text: `The line of ${call(q)} is busy.`, tell: `${call(q)} was on another call.` };
      was = q.errand?.kind; const job = this.tasks.has(q); B = M.take(q); sat = B.s; const old = job && { kind: B.kind, left: B.left, pts: B.pts }; q.calling = p; if (!job) { B.queue ||= []; B.meet(null); } tone.click(far()); q.say('Hello?', 1.6); speaker('Hello?', 1.6); await this.sleep(T, 1500);
      p.say(s, 3 + s.length * .05); this.ties.heard(p, [q], s); await this.sleep(T, 1300 + s.length * 45); q.thinks = true; let r, w_ = setInterval(() => speaker('…', 1.2), 1000); try { r = await this.answer(q, p, s, !!then, T.stop.signal, true); } finally { clearInterval(w_); q.thinks = false; } T.stop.signal.throwIfAborted(); q.say(r.line, 3 + r.line.length * .05); speaker(r.line, 2 + r.line.length * .055); this.ties.heard(q, [p], r.line); await this.sleep(T, 1700 + r.line.length * 50);
      const bye = pick(['Okay, thanks. Bye!', 'Great. Talk to you later.', 'All right, bye.']); p.say(bye, 2.2); this.ties.heard(p, [q], bye); await this.sleep(T, 1500); tone.hangup(far()); const does = then || r.does || s, plan = r.yes && !old && T.depth < 1 && planFor(does); if (plan) setTimeout(() => this.run(q, does, { plan: plan.steps, depth: 1 }), 900); else if (!job) this.after(q, `a phone call with ${call(p)}`, [[p, s], [q, r.line]]);
      return { ok: true, text: `On the phone, ${call(q)} answered: "${r.line}"${plan ? ' and is doing it now.' : ''}`, tell: `${call(q)} said on the phone: “${r.line}”` };
    } finally { quiet?.(); p.calling = null; p.dial = false; if (B) { q.calling = null; q.thinks = false; if (q.errand === B && B.kind === 'meet') { if (was === 'follow') B.follow(); else if (sat || !was) B.free(); else B.done(); } } }
  }
  async _talk_to(T, { person, message }) {
    const w = this.errands.whom(String(person || ''), T.p), s = String(message || '').slice(0, 260); if (!w) return { ok: false, text: `You cannot find ${person}.`, tell: `I couldn’t find ${person}.` }; if (!s) return { ok: false, text: 'You have to say something to them.' }; const q = w.who, r = await this.walk(T, { name: call(q), who: q, x: q.pos.x, z: q.pos.z, indoor: true, f: this.errands.floor(q.pos) }); if (!r.ok) return { ...r, tell: `I couldn’t get to ${call(q)}.` };
    const a = await this.exchange(T, q, s); if (a.busy) return { ok: false, text: `${call(q)} is busy talking.`, tell: `${call(q)} was busy.` }; const job = a.yes && T.depth < 1 && planFor(a.does || s); if (job) this.run(q, a.does || s, { plan: job.steps, depth: 1 }); return { ok: true, text: `${call(q)} answered: "${a.line}"${job ? ' and is doing it now.' : ''}`, tell: `${call(q)} said: “${a.line}”` };
  }
  async _discuss_with(T, { people, topic, list }) {
    const { p } = T, W = this.aware, t = String(people || ''), free = q => q !== p && q.on && !q.car && !q.talking && q.errand?.kind !== 'meet', all = /\b(every(one|body)|all|people|here)\b/i.test(t); topic = String(topic || '').slice(0, 160);
    const L = (list || (all ? this.errands.everyone.filter(q => W.sees(p, q) && agency(q) >= TALKS).sort((a, b) => W.far(p, a) - W.far(p, b)) : [...new Set(t.split(/,|\band\b|&/i).map(s => s.trim()).filter(Boolean).map(s => this.errands.whom(s, p)?.who).filter(Boolean))])).filter(free).slice(0, all ? 3 : 4); if (!L.length) return { ok: false, text: 'None of them is free right now.', tell: 'Nobody was free to talk.' };
    const near = L.find(q => this.near(p, q, 14)); if (!near) { const r = await this.walk(T, { name: call(L[0]), who: L[0], x: L[0].pos.x, z: L[0].pos.z, indoor: true, f: this.errands.floor(L[0].pos) }); if (!r.ok) return { ...r, tell: `I couldn’t get to ${call(L[0])}.` }; }
    const R = await this.errands.discuss([p, ...L], topic, { own: T.own, keep: p, signal: T.stop.signal }); T.stop.signal.throwIfAborted(); if (R.said.length < 2) return { ok: false, text: 'The conversation did not happen.', tell: 'We didn’t get around to it.' };
    const who = R.list.filter(q => q !== p).map(call).join(' and '), other = R.said.findLast(l => l[0] !== p); let tell = `I talked with ${who}${topic ? ` about ${topic}` : ''}. ${call(other[0])} said: “${other[1]}”`;
    if (!T.own && this.live(p)) { p.thinks = true; try { tell = await this.chat.sumup(p, this.brief(T, 1), R.said.map(([q, l]) => `${q === p ? 'You' : call(q)}: ${l}`).join('\n'), T.stop.signal) || tell; } catch { /* the plain words do */ } finally { p.thinks = false; } }
    return { ok: true, text: `You talked with ${who}${topic ? ` about ${topic}` : ''}:\n${R.said.map(([q, l]) => `${q === p ? 'You' : call(q)}: ${l}`).join('\n').slice(-1200)}`, tell };
  }
  async _bring(T, { people, why }) {
    const { p } = T, W = this.aware, t = String(people || ''), all = /\b(every(one|body)|all|them|people)\b/i.test(t), L = all ? this.errands.everyone.filter(q => q !== p && q.on && !q.car && W.sees(p, q) && q.errand?.kind !== 'follow').sort((a, b) => W.far(p, a) - W.far(p, b)).slice(0, 5) : [...new Set(t.split(/,|\band\b|&/i).map(s => s.trim()).filter(Boolean).map(s => this.errands.whom(s, p)?.who || s))].slice(0, 5), yes = [], no = [];
    if (!L.length) return { ok: false, text: 'There is nobody to bring.', tell: 'There’s nobody around to bring.' };
    for (const q of L) {
      if (typeof q === 'string') { no.push(`I couldn’t find ${q}.`); continue; } const r = await this.walk(T, { name: call(q), who: q, x: q.pos.x, z: q.pos.z, indoor: true, f: this.errands.floor(q.pos) }); if (!r.ok) { no.push(`I couldn’t get to ${call(q)}.`); continue; }
      const a = await this.exchange(T, q, String(why || '').slice(0, 200) || `Hey${q.name ? ' ' + q.name : ''}, ${pick(['somebody wants to see you. Can you come with me?', 'can you come over for a quick meeting?'])}`, true); if (a.busy) no.push(`${call(q)} was busy.`); else if (a.yes) { yes.push(q); this.run(q, 'join the visitor', { plan: [['return_to_visitor', {}], ['wait', { seconds: 90 }]], depth: 1 }); } else no.push(`${call(q)} said: “${a.line}”`);
    }
    await this.walk(T, this.errands.find('visitor', p)); const names = yes.map(call).join(', ').replace(/, ([^,]*)$/, ' and $1'), tell = [yes.length ? pick([`Here ${yes.length > 1 ? 'they are' : 'we are'}: ${names}.`, `Brought you ${names}.`]) : '', ...no].filter(Boolean).join(' '); return { ok: !!yes.length, text: `${yes.length ? `${names} came with you. You are with the visitor.` : 'Nobody came. You are with the visitor.'} ${no.join(' ')}`, tell };
  }
  async _finish(T, { say, tell_visitor }) {
    const { p } = T, s = String(say ?? this.sum(T) ?? '').replace(/\[[^\]]*\]/g, '').trim().slice(0, 320); if (tell_visitor !== false && tell_visitor !== 'false' && (!T.own || tell_visitor === true || tell_visitor === 'true') && T.depth < 1) { if (T.remote && !T.log.some(l => ['bring', 'return_to_visitor', 'follow_visitor'].includes(l.tool))) { if (s) this.inbox?.(p, s); } else await this.walk(T, this.errands.find('visitor', p)); } T.done = true; if (s) { p.say(s, 4 + s.length * .06); this.ties.heard(p, this.errands.everyone.filter(q => q !== p && q.on && !q.car && this.near(p, q, 5)), s, true); if (!T.own) this.chat.note(p, 'assistant', s); } return { ok: true, text: 'Finished.' };
  }

  // ---- all the time: dots over whoever is thinking, and people with a will of their own finding something to do
  update(dt, player, quiet) {
    if ((this.dot -= dt) < 0) { this.dot = .45; this.n = ((this.n || 0) + 1) % 3; for (const p of this.errands.everyone) if (p.thinks && !p.talking) { p.dots = true; p.say('thinking' + '.'.repeat(this.n + 1), 1.2); } else if (p.dots) { p.dots = false; if (!p.thinks && p.talk <= 1.2) p.talk = Math.min(p.talk, 0); } }
    for (const q of this.errands.everyone) { const N = q.then; if (!N || this.now_ < N.at) continue; if (q.talking || this.tasks.has(q) || q.errand && !['wait', 'sit', 'home'].includes(q.errand.kind)) { N.at = this.now_ + 6; if (q.errand?.kind === 'follow') q.then = null; continue; } if (!q.on || q.car || Math.hypot(q.pos.x - player.pos.x, q.pos.z - player.pos.z) > 60) { q.then = null; continue; } N.at = Infinity; this.next_(q, N); break; }
    if (quiet || (this.idle -= dt) > 0) return; this.idle = 25 + Math.random() * 25; const P = player.pos, near = this.errands.everyone.filter(q => q.on && !q.car && !q.jog && !q.errand && !q.group && !q.mate && !q.talking && !q.crossing && (!q.hidden || q.inn) && q.act?.k !== 'host' && agency(q) >= ACTS && Math.hypot(q.pos.x - P.x, q.pos.z - P.z) < 35 && Math.abs(q.pos.y - P.y) < 3), p = near.length && pick(near); if (!p || Math.random() > agency(p) * .7) return;
    p.then = null; this.next_(p); }
  next_(p, from = null) {
    if (this.live(p, true) && (from || this.now_ > (this.next || 0))) { if (!from) this.next = this.now_ + OWN; this.run(p, 'something of your own', { own: true, from }); return; } const F = this.ties.known(p).filter(q => q.name && this.aware.sees(p, q) && !q.errand && !q.talking), q = F.length && pick(F), inside = this.aware.space(p.pos).in;
    const near_ = this.errands.everyone.filter(q => q !== p && q.on && !q.car && !q.jog && !q.errand && !q.group && !q.talking && (!q.hidden || q.inn) && q.act?.k !== 'host' && agency(q) >= TALKS && this.near(p, q, 12)), word = (from?.said || []).map(l => l[1]).join(' '), plan_ = /kitchen|coffee|hungry|lunch/i.test(word) ? 'Kitchen' : /pond|turtle|outside/i.test(word) ? 'Duck Pond' : null, group = near_.length > 1 && [['discuss_with', { list: near_.sort(() => Math.random() - .5).slice(0, 2 + (Math.random() < .5)), topic: '' }]];
    if (plan_ && Math.random() < .6) { this.run(p, 'something of your own', { own: true, from, plan: [['go_to', { place: plan_ }], ['look_around', {}], ['wait', { seconds: 15 }]] }); return; }
    const afar = pick(this.ties.known(p).filter(q => q.name && q.on && !q.car && !this.near(p, q, 15) && !q.talking && !q.errand)); const ideas = [group, group, afar && [['phone', { person: afar.name, message: pick(afar.talkAs.topics.map(t => t[0])) }]], q && [['talk_to', { person: q.name, message: pick(q.talkAs.topics.map(t => t[0])) }]], this.now_ > (this.came || 0) && [['go_to', { place: 'visitor' }], ['say', { text: pick(['Hey, how’s it going?', 'Oh, hi. Exploring?', 'You look like you know where you’re going.']) }]], inside && [['go_to', { place: 'Kitchen' }], ['say', { text: pick(['Coffee. Finally.', 'Who finished the coffee?']) }], ['wait', { seconds: 12 }]], [['gesture', { kind: 'wave' }]]].filter(Boolean); const plan = pick(ideas); if (plan[0][1].place === 'visitor') this.came = this.now_ + 90; this.run(p, 'something of your own', { own: true, from, plan });
  }
  get now_() { return performance.now() / 1000; }
}

// Requests understood without any service, as steps. Gives { steps, yes }, or null.
export function planFor(text) {
  const parts = String(text || '').replace(/[’]/g, '\'').split(/\s*(?:,?\s*(?:and )?then\b|;|\.\s+(?=[a-z]))\s*/i).filter(s => s.trim()).slice(0, 4), steps = []; let yes = ''; for (const s of parts) { const r = one(s); if (!r) { if (parts.length === 1) return null; continue; } steps.push(...r.steps); yes ||= r.yes; } if (!steps.length) return null;
  if (steps.some(s => s[2])) steps.push(['finish', {}]); return { steps: steps.map(s => s.slice(0, 2)), yes };
}
function one(raw) {
  const s = raw.trim().replace(/^(?:hey|ok|okay|so|and|now|please|can you|could you|would you|will you|i want you to|i need you to|you should|just|go and|go)\s*,?\s+(?=(?:please|can|could|go|bring|fetch|get|grab|call|find|invite|gather|tell|ask|check|see|look|sit|dance|jump|spin|wave|phone|ring|give|discuss|make|dial)\b)/i, '').replace(/^(?:please|go and|go)\s+(?=(?:bring|fetch|get|grab|call|find|invite|gather|tell|ask|check|see|look)\b)/i, '').replace(/[?.!\s]+$/, ''), t = s.toLowerCase(); let m;
  if (/\b(phone|ring|call|dial)/i.test(s)) {
    const c = s.replace(/(?:[\s,]+(?:please|for me|now|right now|real quick|quickly|thanks|thank you|if you can))+$/i, '').replace(/^(?:make|place|do)\s+(?:a\s+)?(?:quick\s+)?(?:phone\s*)?call\s+to\s+/i, 'phone ').replace(/^get\s+(\S+)\s+on the (?:phone|line)/i, 'phone $1').replace(/^dial\s+/i, 'phone ').replace(/\s+for me\b/i, '').replace(/\b(and|to)\s+(?:see|find out|check|hear)\s+/i, '$1 ask them ').replace(/\bto ask\b/i, 'and ask'); if (c !== s) { const x = one(c); if (x) return x; }
  }
  // "call Dot and ask how it is going", "phone Helm to come here", "give Pixel a call about lunch"; "call Dot over here" stays fetching.
  if ((m = s.match(/^(?:phone|ring|call)\s+(?:up\s+)?(\S+?)(?:\s+up)?(?:\s+on the phone)?(?:\s*,?\s*(?:and\s+)?((?:tell|ask|say|to|about|that)\b.*))?$/i) || s.match(/^give\s+(\S+)\s+a\s+(?:call|ring)(?:\s*,?\s*(?:and\s+)?((?:tell|ask|say|to|about|that)\b.*))?$/i)) && !/^(me|us|it|a|the|everyone|everybody|all)$/i.test(m[1])) {
    const who = m[1], rest_ = (m[2] || '').replace(/^(tell|ask)\s+(?=(?:about|if|whether|how|what|when|where|why|who|that|to)\b)/i, `$1 ${who} `).replace(/^(tell|ask)\s+(him|her|them)\b/i, '$1 ' + who).replace(/^say\s+/i, `tell ${who} `).replace(/^(to|about|that)\b/i, (x, k) => `${/about/i.test(k) ? 'ask' : 'tell'} ${who} ${k}`), R = rest_ && one(rest_), S = R && R.steps[0], come = S && S[0] === 'bring';
    return { steps: [['phone', { person: who, message: come ? 'Hey, can you come over? The visitor would like to see you.' : S?.[1]?.message || pick(['Hey, just checking in. How is it going?', 'Hi, it’s me. What are you up to?']), ...(come && { then: 'come here' }) }, 1]], yes: pick(['Sure, let me call them.', 'Okay, one second. I’ll phone.']) };
  }
  if (m = s.match(/^(?:bring|fetch|get|grab|call|invite|gather|find)\s+(?:me\s+)?(.+?)(?:\s+(?:over\s+)?(?:here|over|to me|for me|with you|to us|back)\b.*|\s+(?:for|to)\s+(?:a |the |our )?(?:quick |short )?(?:meeting|chat|talk).*)$/i) || s.match(/^(?:bring|fetch|gather|invite|find)\s+(?:me\s+)?(.+)$/i)) return { steps: [['bring', { people: m[1] }, 1]], yes: pick(['Sure, I’ll get them.', 'Okay, give me a minute.']) };
  if (m = s.match(/^(?:tell|ask)\s+((?!me\b|us\b)\S+)\s+(?:to come|if (?:he|she|they) can come|to join|to meet)\b/i)) return { steps: [['bring', { people: m[1] }, 1]], yes: pick(['Sure, I’ll get them.', 'Okay, back in a minute.']) };
  if (m = s.match(/^(tell|ask)\s+((?!me\b|us\b|you\b)\S+)\s+(?:(that|to|if|whether|about)\s+)?(.+)$/i)) { const q = m[1].toLowerCase() === 'ask', l = (m[3] || '').toLowerCase(), w = m[4], msg = l === 'to' ? `Can you ${w}?` : l === 'about' ? `What can you tell me about ${w}?` : l === 'if' || l === 'whether' ? `I’m supposed to ask: ${w}?` : q && /^(how|what|why|when|where|who|which)\b/i.test(w) ? `Quick question from the visitor: ${w.replace(/^(how|what|where|when|why)\s+(?!is\b|are\b|was\b|were\b|do\b|does\b|did\b|can\b)(.+?)\s+(is|are|was|were)\b\s*(.*)$/i, (x, q_, who, v, r_) => `${q_} ${v} ${who} ${r_}`.trim())}?` : w[0].toUpperCase() + w.slice(1) + (q ? '?' : '.'); return { steps: [['talk_to', { person: m[2], message: msg }, 1]], yes: pick(['Sure, I’ll ask.', 'Okay, let me find them.']) }; }
  if (m = t.match(/^(?:check|look|see)\s+(?:who(?:'s| is)\s+|what(?:'s| is)(?: happening| going on)?\s+)?(?:on|in|at|inside|if anyone is in|if anybody is in)?\s*(?:the\s+)?(.+)$/)) return /^(that|this|it|me|you|him|her|them|if|what|how)\b/.test(m[1]) ? null : { steps: [...(/^(around|here|there)$/.test(m[1]) ? [] : [['go_to', { place: m[1] }, 1]]), ['look_around', {}, 1]], yes: pick(['I’ll have a look.', 'Sure, back in a bit.']) };
  if (/^sit\b|^(have|take) a seat/.test(t)) return { steps: [['sit', {}]], yes: 'Sure, let me find a chair.' }; if (m = t.match(/^(?:do a |do the )?(dance|jump|spin|wave)\b/)) return { steps: [['gesture', { kind: m[1] }]], yes: pick(['Like this?', 'Okay, watch.']) };
  if (/^(?:come|get|walk)\s+(?:back|here|over)\b|^return\b/.test(t)) return { steps: [['return_to_visitor', {}]], yes: 'Coming.' }; if (m = t.match(/^wait\s+(?:for\s+)?(\d+)\s*(s|sec|second|m|min|minute)/)) return { steps: [['wait', { seconds: m[1] * (m[2][0] === 'm' ? 60 : 1) }]], yes: 'Okay.' };
  if (m = t.match(/^(run|hurry|go|walk|head)\s+(?:over\s+)?to\s+(?:the\s+)?(.+)$/)) return { steps: [['go_to', { place: m[2], hurry: /run|hurry/.test(m[1]) }]], yes: pick(['Okay, I’ll head over there.', 'Sure, on my way.']) }; return null;
}
