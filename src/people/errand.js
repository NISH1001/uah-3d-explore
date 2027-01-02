// Doing what was agreed in a conversation: follow the player, walk somewhere together or alone, wait. Works for everybody, whatever their usual routine, and hands them back to it afterwards.
import { nick, nicked } from './nick.js';
import { hand, tapping } from './hands.js';
import { storey, nearest } from '../places/campus/storey.js';
import { drain } from './ways.js';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { seated } from '../activities/picnic.js';
import { calm, along, upright, DROP } from './calm.js';
import { heard, deskPlace, place } from './say.js';
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), ease = (r, dt) => 1 - Math.exp(-r * dt), face = (x, z, a, b) => Math.atan2(x - a, z - b), pick = a => a[Math.floor(Math.random() * a.length)];
const STEP = .5, FAR = 9, SMALL = new Set('the a an to of at in on and uah our front near by over there'.split(' ')), key = s => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w && !SMALL.has(w));

// How much of a will of their own somebody has, 0 to 1. Friends have a lot, .65 to 1, drawn anew each time the game starts; strangers get a random share and keep it.
// Under TALKS they only know their written lines; under ACTS they talk freely but do no more than wave or wait a moment.
// What somebody does for a living shifts the chance: a project lead takes more on than somebody out for a run.
const LEAN = [[/lead|manager|principal/i, .42], [/senior|scientist|engineer|administrator|associate|assistant/i, .38], [/student/i, .36], [/visitor/i, .34], [/walker/i, .3], [/runner/i, .15]];      // strangers mostly say no, now and then one says yes
export const TALKS = .25, ACTS = .6, agency = p => p.agency ??= p.name ? .65 + Math.random() * .35 : Math.max(/runner/i.test(p.talkAs?.is || '') ? 0 : TALKS, Math.min(1, (LEAN.find(([r]) => r.test(p.talkAs?.is || ''))?.[1] ?? .35) + (Math.random() - .5) * .8));
export const may = (p, k) => agency(p) >= (['follow', 'go', 'talk', 'remember', 'bring', 'do'].includes(k) ? ACTS : TALKS);
export const DECLINE = ['Sorry, I’ve got somewhere to be.', 'I’d better not, I’m in the middle of something.', 'Maybe another time!'];

const soft = s => s * s * (3 - 2 * s);
export class Errands {
  constructor(people, office, indoors, guide, player) { this.agency = agency; Object.assign(this, { people, office, indoors, guide, player }); people.errands = this; for (const s of [people.traffic?.know, people.traffic?.tech, people.traffic?.holmes, people.traffic?.wright]) if (s) s.player = player; this.terrain = (x, z) => people.ground(x, z); this.trail = []; this.n = 0; this.list = new Set(); }
  // The player's own footsteps, so whoever follows takes the same doors, stairs and crossings.
  update(dt) {
    const P = this.player.pos, l = this.trail.at(-1); if (!l || Math.hypot(P.x - l.x, P.z - l.z) > STEP || Math.abs(P.y - l.y) > .8) { this.trail.push({ x: P.x, y: P.y, z: P.z, n: this.n++, wet: !!this.player.physics.lakeAt(P.x, P.z) && P.y < 1 }); if (this.trail.length > 900) this.trail.splice(0, 300); }
  }
  get everyone() { return [...this.people.list, ...this.office.list]; }
  places() { return [...this.guide.places, ...this.guide.offices, ...this.guide.rooms, ...this.guide.offices2, ...this.guide.rooms2, ...this.guide.rooms3, ...this.guide.rooms4]; }
  floor(p) { return this.indoors.within(p.x, p.z, p.y) ? storey(p.y - this.indoors.D.base) : 0; }
  // A place or a person by whatever they were called.
  find(name, me) {
    name = String(name || '').replace(/\bokt\b/i, 'Technology Hall front entrance').replace(/\b(?:student services building|ssb)$/i, 'SSB back plaza').replace(/\bcramer(?: research)?(?: hall)?\b/i, 'NSSTC front entrance');
    if (me && /^(my|your)( own)? (desk|office|room|place|seat)$/i.test((name || '').trim())) { const d = deskPlace(me); if (d) return d; }
    const w = key(name || ''); if (/^(the )?(visitor|player|me|you|here|back here)$/i.test((name || '').trim())) { const P = this.player.pos; return { name: 'you', who: this.player, x: P.x, z: P.z, tx: P.x, tz: P.z, indoor: this.indoors.within(P.x, P.z, P.y), f: this.floor(P) }; } if (!w.length) return null; const exact = this.places().find(t => key(t.name).join() === w.join()); if (exact) return exact; const who = this.everyone.find(p => p !== me && p.on && p.name && w.includes(p.name.toLowerCase()) && (!p.hidden || p.inn) && !p.car); if (who) return { name: who.name, who, x: who.pos.x, z: who.pos.z, tx: who.pos.x, tz: who.pos.z, indoor: !!who.inn || !!who.indoor, f: this.floor(who.pos) };
    let b = null, m = 0; for (const t of this.places()) { const q = key(t.name), hit = w.filter(v => q.includes(v) || (v.length > 3 && q.some(u => u.startsWith(v) || (u.length > 3 && v.startsWith(u))))).length, s = hit / w.length + hit / q.length * .5; if (hit && s > m) { m = s; b = t; } } return m >= .6 ? b : place(String(name).toLowerCase().replace(/[’']/g, ''), me)?.to || null;
  }
  // Somebody to talk to: by name, or the nearest one of that kind ("the student"). "Dot about turtles" also gives the subject.
  whom(text, me) {
    const [, who, , topic] = (text || '').match(/^(.*?)(?:,?\s+(about|to|that|if|whether|why|what|how|:)\s+(.*))?$/i) || [], w = key(who || ''); if (!w.length) return null; const free = p => p !== me && p.on && !p.car && !p.jog && (!p.hidden || p.inn) && p.errand?.kind !== 'meet', d = p => Math.hypot(p.pos.x - me.pos.x, p.pos.z - me.pos.z);
    const p = this.everyone.find(p => free(p) && p.name && w.includes(p.name.toLowerCase())) || nicked(this.everyone.filter(free), who, me.pos) || this.everyone.filter(p => free(p) && !p.name && d(p) < 60 && w.some(v => v.length > 3 && (/^(somebody|someone|anybody|anyone|person|stranger)$/.test(v) || p.talkAs?.is.toLowerCase().includes(v)))).sort((a, b) => d(a) - d(b))[0]; return p ? { who: p, topic: topic || '' } : null;
  }
  // One thing to do, or several in a row.
  take(p) { return p.errand || new Errand(this, p); }
  give(p, orders) {
    const L = [].concat(orders).filter(o => o.k === 'home' || may(p, o.k)); if (!L.length) return false; this.agents?.stop(p); p.then = null; if (L.length === 1 && L[0].k === 'go' && L[0].alone && this.rides?.far(p, this.find(L[0].to, p))) L[0] = { k: 'do', goal: `go to ${L[0].to}`, to: L[0].to, plan: [['go_to', { place: L[0].to }]] }; const job = L.find(o => o.k === 'do' || o.k === 'bring'); if (job) { this.agents.run(p, job.goal || job.to, { plan: job.plan || (L.length === 1 && job.k === 'bring' ? [['bring', { people: job.to }]] : null) }); return true; } if (L[0].k === 'home') { if (p.errand) { p.errand.queue = []; p.errand.home(); } return true; }
    const E = p.errand || new Errand(this, p); E.queue = []; if (!E.start(L[0])) { if (!E.kind) E.free(); return false; } E.queue = L.slice(1); return true;
  }
  // Two people talk: both stop and face each other until it is over.
  async meet(a, b, topic) {
    const A = a.errand; A.wait(120); for (let i = 0; i < 45 && (b.errand?.kind === 'meet' || b.talking); i++) { if (!i) a.say('I’ll wait until they’re done.', 3); await new Promise(r => setTimeout(r, 1000)); } if (a.errand !== A || A.kind !== 'wait') return; if (b.errand?.kind === 'meet' || b.talking || Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z) > 5) { a.say('They’re busy. Another time.', 3); return A.done(); } await this.meet_(a, b, topic);
  }
  // Two to five people talk with each other: they come together, face whoever speaks, and take turns. Somebody near may join; whoever is called away leaves, and the rest go on.
  // o.own: their own idea. o.keep: the one whose agent started it and goes on afterwards. Gives what was said.
  async discuss(list, topic, o = {}) {
    list = [...list]; const a = list[0], all = [...list], E = new Map(), was = new Map(), ctl = new AbortController(), flat = (p, q) => Math.hypot(p.pos.x - q.pos.x, p.pos.z - q.pos.z);
    const add = p => { was.set(p, p.errand?.kind); if (p !== o.keep) this.agents?.stop(p); const e = this.take(p); E.set(p, e); e.queue = []; e.told = null; e.wait(90); return e; }, face_ = p => { const e = E.get(p); e.told = null; e.meet(p === a ? list[1] : a); e.left = 300; };
    const come = async p => { const e = E.get(p); if (flat(p, a) > 2.4 || Math.abs(p.pos.y - a.pos.y) > 1) if (await e.goSoon({ name: a.name || 'them', who: a, x: a.pos.x, z: a.pos.z, indoor: true, f: this.floor(a.pos) }, true)) await Promise.race([e.report(ctl.signal).catch(() => {}), new Promise(r => setTimeout(r, 25000))]); return p.errand === e && flat(p, a) < 5; };
    list.forEach(add); const there = await Promise.all(list.map(p => p === a || come(p))); for (let k = list.length - 1; k > 0; k--) if (!there[k]) { const [p] = list.splice(k, 1); if (p.errand === E.get(p)) p.errand.wait(5); } if (list.length < 2) return { said: [], list }; list.forEach(face_);
    const on = () => { if (o.signal?.aborted) return false; for (let k = list.length - 1; k >= 0; k--) { const p = list[k], e = E.get(p); if (p.errand === e && e.kind === 'meet' && !p.talking) continue; list.splice(k, 1); if (p.errand === e && e.kind === 'meet') { e.mate = null; e.wait(15); } } return list.length > 1; };
    let coming = 0; const join = () => { if (list.length + coming >= 5 || Math.random() > .45) return; const q = this.everyone.filter(q => !E.has(q) && q.on && !q.car && !q.jog && !q.talking && !q.crossing && !q.errand && !q.group && (!q.hidden || q.inn) && q.act?.k !== 'host' && agency(q) >= ACTS && Math.abs(q.pos.y - a.pos.y) < 1 && flat(q, a) < 6).sort((x, y) => flat(x, a) - flat(y, a))[0]; if (!q) return; coming++; add(q); come(q).then(ok => { coming--; if (ok && !over && list.includes(a)) { list.push(q); all.push(q); face_(q); } else if (q.errand === E.get(q)) q.errand.home(); }); };
    let over = false, res = null; const look = (sp, to) => { for (const p of list) E.get(p).mate = p === sp ? to : sp || (p === a ? list[1] : a); };
    try { res = await this.converse?.(list, topic, on, look, { own: o.own, join }); } catch { /* they just part */ } over = true;
    for (const [p, e] of E) { if (p.errand !== e || e.kind !== 'meet') continue; e.mate = null; if (p === o.keep) { e.wait(600); continue; } const next = res?.acts.get(p) || []; if (next.length && next[0].k !== 'home' && may(p, next[0].k) && e.start(next[0], true)) { e.queue = next.slice(1); continue; } if (was.get(p) === 'follow') { e.follow(); continue; } e.wait(12); if ((res?.said.length || 0) > 1) this.agents?.after(p, `talking with ${all.filter(q => q !== p).map(nick).join(' and ')}${topic ? ` about ${topic}` : ''}`, res?.said.slice(-6)); }
    return { said: res?.said || [], list: all };
  }
  async meet_(a, b, topic) {
    const A = a.errand, B = b.errand || new Errand(this, b), was = B.kind, held = B.hold(), seat = !was && B.s; Object.assign(A, { kind: 'meet', mate: b, pts: [], left: 150 }); Object.assign(B, { kind: 'meet', mate: a, pts: [], left: 150 }); B.queue ||= []; let more = null;
    try { const R = await this.converse?.([a, b], topic, () => a.errand === A && b.errand === B && A.kind === 'meet' && B.kind === 'meet' && !a.talking && !b.talking, null, { sent: true }); more = R?.acts; if (R) for (const p of [a, b]) this.agents?.after(p, `talking with ${(p === a ? b : a).name || 'somebody'}${topic ? ` about ${topic}` : ''}`, R.said.slice(-6)); } catch { /* they just part */ }
    for (const [p, E] of [[a, A], [b, B]]) { if (p.errand !== E || E.kind !== 'meet') continue; E.mate = null; const next = more?.get(p) || []; if (next.length && next[0].k !== 'home' && may(p, next[0].k) && E.start(next[0], true)) { E.queue = next.slice(1); continue; } if (p === b && E.resume(held)) continue; if (p === b && seat) E.free(); else E.done(); }
  }
  // What somebody knows about the others: whoever they have ties with, what was last said, and who is in sight. With what the visitor just said, also who could help with a name they do not know.
  knows(p, text = '') {
    const T = this.ties, G = T.graph, call = q => q.name && G.knows(p, q) ? q.name : `${nick(q)}, a ${q.talkAs.is.toLowerCase()}`, far = q => Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) + Math.abs(q.pos.y - p.pos.y) * 4, busy = q => this.doing(q).replace(/\byour\b/g, 'their').replace(/\byou\b/g, 'them'), t = text.toLowerCase(), said = q => !!q.name && new RegExp(`\\b${q.name.toLowerCase()}\\b`).test(t);
    const W = this.aware, here = q => W.sees(p, q), place = q => W.where(p, q) + (here(q) ? `, ${busy(q)}` : ''), L = T.known(p).sort((a, b) => said(b) - said(a) || here(b) - here(a) || far(a) - far(b)).slice(0, 26), gone = T.away(p).sort((a, b) => said(b) - said(a) || G.close(p, b) - G.close(p, a)); let words = 0;
    const line = q => { const k = T.get(p, q), last = k.last.length && (said(q) || words++ < 4) ? ` The last things said between you: ${k.last.map(([w, l]) => `${w === nick(p) ? 'you' : w}: "${l}"`).join(' ')}` : k.hi ? ' You said hello in passing.' : ''; return `- ${call(q)}${q.name ? `, ${q.talkAs.is.toLowerCase()}` : ''}; ${q.name ? G.tell(p, q) : 'you have met'}; ${place(q)}.${last}`; };
    const near = L.filter(here), far_ = L.filter(q => !here(q)), top = new Set(far_.filter(q => said(q) || !q.name || G.close(p, q) >= .5 || T.get(p, q).last.length).slice(0, 9)), rest = far_.filter(q => top.has(q)), also = far_.filter(q => !top.has(q)), others = this.everyone.filter(q => q !== p && (q.on && !q.car || said(q)) && !(q.name ? G.knows(p, q) : T.get(p, q))), strange = others.filter(here).sort((a, b) => far(a) - far(b)).slice(0, 8), ask = others.filter(q => q.name && said(q) && !here(q)).map(q => { const m = T.through(p, q); return `You do not know anybody called ${q.name}${m ? `, but ${m.name}, whom you know, does` : '; it must be somebody the visitor knows'}.`; });
    return `\n${near.length ? `Here with you now, people you know:\n${near.map(line).join('\n')}` : 'Nobody you know is here right now.'}${strange.length ? `\nAlso here, not met yet: ${strange.map(q => `a ${q.talkAs.is.toLowerCase()}${G.sight(p, q) ? ' whom you have seen around' : ''} (${place(q)})`).join('; ')}.` : ''}${rest.length ? `\nOther people you know:\n${rest.map(line).join('\n')}` : ''}${also.length ? `\nYou also know these from around: ${also.map(q => `${q.name}, ${q.talkAs.is.toLowerCase()} (${G.shared(p, q) ? `a colleague at ${G.shared(p, q)}` : 'you have met'}${G.close(p, q) < .33 ? ', hardly more than the name' : ''})`).join('; ')}.` : ''}${gone.length ? `\nPeople you know who are not around right now: ${gone.map(q => `${q.name}, ${q.talkAs.is.toLowerCase()}, ${G.tell(p, q)}`).join('; ')}.` : ''}${ask.length ? `\n${ask.join(' ')}` : ''}\nTalk about somebody the way you know them: warmly about close friends, briefly about those you hardly know. When somebody comes up in conversation, use this and what you have been told. If they are here, you can see them: say so. Do not invent facts about them; if you do not know somebody, say so.`;
  }
  // In their own car, on the way to work or home (src/vehicles/commute.js): out of sight, but not on foot.
  driving(p) { const c = p.car; return !c || !p.hidden || p.errand || p.inn || p.aboard ? '' : c.state === 'parked' ? 'sitting in your own parked car, about to drive home' : c.state === 'away' ? 'at home, away from the campus' : c.dir === 'in' ? 'driving your own car to work, not there yet' : 'driving your own car home from work'; }
  doing(p) { const w = this.driving(p); if (w) return w; if (p.aboard && !p.calling) return this.rides.tell(p); const M_ = this.picnic; if (p.up) return 'on the way from or to the fourth floor'; if (p.scoot?.on && !p.calling) return `riding your electric scooter to ${p.errand?.kind === 'home' ? 'your usual place at Technology Hall' : p.errand?.to?.who ? 'the person who asked for you' : p.errand?.to?.name || 'somewhere'}`; if (p.errand?.still && p.errand.kind !== 'rise' && !p.calling) return `meditating, sitting cross-legged ${p.errand.spot?.tree ? 'under your old tree above the north parking lot of the NSSTC' : p.errand.spot?.bench ? 'on the bench of the old blue-green picnic table behind the NSSTC' : 'on the ground'}${p.talking ? '; you have opened your eyes to talk and stay seated' : ' with your eyes closed'}`; const E = p.errand, J = this.agents?.tasks.get(p); if (J && !J.own && E?.kind !== 'meet') return `busy with what the visitor asked: ${J.goal}`; if (E?.bench && E.s > .5 && !p.calling) return M_.tell(p); if (E) return p.calling ? `on the phone with ${p.calling.name || 'somebody'}` : this.day?.tell(p) ? this.day.tell(p) : E.kind === 'sit' ? 'sitting on a chair' : E.kind === 'follow' ? 'walking along with the visitor' : E.kind === 'go' ? `walking to ${E.talkTo ? E.talkTo.name || 'somebody' : E.to.name}${E.alone ? '' : ' together with the visitor'}` : E.kind === 'meet' ? `talking with ${E.mate?.name || 'somebody'}` : E.kind === 'wait' ? 'waiting here because the visitor asked you to' : 'on your way back to what you were doing'; if (p.seat || p.inn?.seat) return `working at your desk${this.screens?.about(p) || ''}`; const k = p.act?.k || p.goal?.k; return { host: 'showing casts of ancient skulls at your table', skulls: 'looking at the skull table', lap: 'taking a walk around the building', phone: 'looking at your phone', look: 'looking at the view', inside: 'inside the building between two things' }[k] || (p.jog ? 'out for a run' : 'walking across campus'); }
}

class Errand {
  constructor(M, p) {
    this.M = M; this.p = p; this.pts = []; this.v = 0; this.s = 0; this.jam = 0; this.from = p.haunt ? { x: p.haunt[0].x, y: M.people.ground(p.haunt[0].x, p.haunt[0].z), z: p.haunt[0].z, h: p.h } : { x: p.pos.x, y: p.pos.y, z: p.pos.z, h: p.h }; const N = p.inn, C = M.people;
    if (p.indoor) { this.desk = { seat: p.seat, path: p.path, at: p.at }; if (p.seat && !p.seat.stand) this.s = 1; if (p.mate) p.mate.mate = p.mate = null; p.seat = p.path = null; }
    else { if (N) { this.s = N.s || 0; if (N.seat) N.seat.who = null; p.inn = { s: 0, path: [], y: p.pos.y }; } if (p.group) { p.group.who = p.group.who.filter(q => q !== p); p.group = null; } Object.assign(p, { act: null, goal: null, route: [], out: [], from: null, visit: null, crossing: false, jam: 0, scroll: false }); }
    p.errand = this; M.list.add(this);
  }
  // Meditating, or still on the ground: others leave them in peace.
  get still() { return this.kind === 'calm' || this.c > 0; }
  calm(spot, t) { this.settle(false, 'You sat down to meditate.'); Object.assign(this, { chair: null, kind: 'calm', spot, left: t, rest_: 0, over: '', pts: [], queue: this.queue || [] }); if (!this.c) this.c = 0; }
  get inside() { const p = this.p.pos; return this.M.indoors.room(p.x, p.z, p.y + .3); }
  // soon: of their own accord, so the way may take its turn; if there is none, the next thing on the list follows.
  start(o, soon) {
    const go = (to, alone, then) => { if (!soon) { if (!this.goTo(to, alone)) return false; then?.(); return true; } if (!this.kind || this.kind === 'meet') this.wait(30); this.goSoon(to, alone).then(ok => { if (!ok) this.done(); }); if (then && this.job) { const j = this.job, f = j.found; j.found = w => { f(w); if (w) then(); }; } return true; };
    this.talkTo = null; if (o.k === 'follow') { this.follow(); this.reach(this.M.player); } /* from far off they take the paths first */ if (o.k === 'wait') this.wait(agency(this.p) < ACTS ? 30 : 120); if (o.k === 'home') this.home(); if (o.k === 'go') { const to = this.M.find(o.to, this.p); return to ? go(to, o.alone) : !!o.come && this.start({ k: 'follow' }); }
    if (o.k === 'talk') { const w = this.M.whom(o.to, this.p); if (!w) return false; const q = w.who; return go({ name: q.name || 'somebody', who: q, x: q.pos.x, z: q.pos.z, indoor: true, f: this.M.floor(q.pos) }, true, () => { this.talkTo = q; this.topic = w.topic; }); } return true;
  }
  // Finished with this: on to the next thing that was asked, or back to the usual life.
  // For a plan: how the present step ended, once it does.
  report(signal) { return new Promise((res, rej) => { this.told = res; signal.addEventListener('abort', () => { this.told = null; rej(Error('stopped')); }, { once: true }); }); }
  settle(ok, text) { const f = this.told; this.told = null; f?.({ ok, text }); return !!f; }
  meet(q) { Object.assign(this, { kind: 'meet', mate: q, pts: [], left: 150 }); }
  // Somebody talks to them, or phones, in the middle of something: remember it, and go on with it afterwards. False when there is nothing to go on with.
  hold() { if (this.job?.held) return { ...this.job.held, told: this.told }; const { kind, to, alone, left, told, joins, talkTo, topic } = this; return { kind, to, alone, left, told, joins, talkTo, topic }; }
  resume(h) {
    if (h?.kind === 'follow') this.follow(); else if (h?.kind === 'wait') { this.wait(Math.max(20, h.left)); this.told = h.told; } else if (h?.kind === 'go') { const { joins, talkTo, topic } = h; this.wait(60); this.told = h.told || this.told; this.goSoon(h.to, h.alone).then(ok => { if (!ok) this.done(); }); const j = this.job; if (j) { j.held = { ...j.held, joins, talkTo, topic }; const f = j.found; j.found = w => { f(w); if (w) Object.assign(this, { joins, talkTo, topic }); }; } } else return false; this.mate = null; return true;
  }
  sit(s, t = 120) { if (this.p.satchel?.unload(s)) t = Math.max(t, this.p.satchel.long); Object.assign(this, { kind: 'sit', chair: s, left: t }); if (s.bench) Object.assign(this, { bench: s, in_: [...s.in], out_: null, bored: Math.random() < .7, queue: this.queue || [] }); else this.land({ x: s.at[0], y: s.y, z: s.at[1] }); }
  // On a bench outside. Talking, waiting: they stay where they sit.
  get seated() { return !!this.bench && this.s > .5; }
  done() { if (this.seated && this.kind === 'meet' && this.stay_ > 0 && !this.queue?.length) return this.sit_(this.stay_); if (this.rest_ > 0 && this.c > 0 && !this.queue?.length) { this.kind = 'calm'; this.left = Math.max(20, this.rest_); return; } while (this.queue?.length) if (this.start(this.queue.shift(), true)) return; this.home(); }
  // Too far away to walk in your footsteps, or on another floor: they find their own way to you, and walk with you from there.
  reach(P) { const q = this.p.pos; if (Math.hypot(P.pos.x - q.x, P.pos.z - q.z) < 22 && Math.abs(P.pos.y - q.y) < 2.5) return false; const to = this.M.find('visitor', this.p), e = to && this.end(to); if (!e) return false; this.seek(e, to, w => { if (w) { this.go(to, true, e, w); this.joins = true; } }); return true; }
  // Nobody may stand there and wait for footsteps that will never come.
  astray(dt, P) { const q = this.p.pos, d = Math.hypot(P.pos.x - q.x, P.pos.z - q.z) + Math.abs(P.pos.y - q.y) * 4; if (d < 22 || this.p.talking || this.p.calling) { this.gone_ = null; return false; } const g = this.gone_ ||= { d, t: 0 }; if ((g.t += dt) < 5) return false; this.gone_ = null; return d > g.d - 3 && this.reach(P); }
  follow() { this.gone_ = null; this.chair = null; this.kind = 'follow'; this.n = this.M.n - 1; this.lost = 0; this.pts = []; }
  sit_(t) { Object.assign(this, { kind: 'sit', chair: this.bench, left: t, pts: [] }); }
  wait(t) { if (this.seated && ['sit', 'meet'].includes(this.kind)) return this.sit_(Math.max(20, Math.min(t, 150), this.stay_ || 0)); this.kind = 'wait'; this.left = t; this.pts = []; }
  // At once, for what the visitor asks for. False if there is no way.
  goTo(to, alone) { const e = this.end(to), w = e && drain(this.route(e, to)); if (!w) return false; this.go(to, alone, e, w); return true; }
  go(to, alone, e, w) { Object.assign(this, { chair: null, kind: 'go', joins: false, to, alone, stop: e, pts: w, left: 90, tries: 0 }); }
  // The same in turn with everybody else, while they go on with what they are doing: a promise of whether there is a way. Any other order in the meantime takes its place, as it would once they walk.
  goSoon(to, alone, signal) {
    return new Promise((res, rej) => {
      const e = this.end(to); if (!e) return res(false); const j = this.seek(e, to, w => { if (w) this.go(to, alone, e, w); res(!!w); }, { gone: () => res(true), held: { kind: 'go', to, alone, left: 90, joins: false, talkTo: null, topic: '' } });
      signal?.addEventListener('abort', () => { if (this.job === j) { this.job = null; if (this.kind === 'wait') this.left = Math.min(this.left, 20); } rej(Error('stopped')); }, { once: true });
    });
  }
  seek(e, to, then, { home, plain, ...o } = {}) { const { p } = this, j = { search: () => this.route(e, to, { home, plain }), wanted: () => { const on = this.job === j && p.errand === this && !p.aboard; if (!on && this.job === j) this.drop(); return on; }, busy: () => !!p.talking, found: w => { this.job = null; then(w); }, ...o }; this.drop(); return this.M.guide.ways.ask(this.job = j); }
  drop() { const j = this.job; if (j) { this.job = null; j.gone?.(); } }
  // Whatever they are told to do next, a search under way is for something else.
  get kind() { return this.kind_; }
  set kind(k) { this.kind_ = k; this.drop(); }
  end(to) { return to.who ? [to.who.pos.x, to.who.pos.z] : to.indoor ? [to.x, to.z] : to.landing(to.x, to.z); }
  *route(e, to, { home, plain } = {}) {
    const [bx, bz] = this.bench?.by || [], p = this.bench ? { x: bx, y: this.p.pos.y, z: bz } : this.p.pos, S = this.p.scoot; this.prev = null; this.M.guide.world(); let w = null;
    try { w = yield* this.straight(yield* this.M.guide.plan_({ x: p.x, y: p.y, z: p.z }, e, to)); } catch { /* no way */ } if (home) w ||= []; return w && S && !plain ? yield* S.via(this, w, home, home ? this.to : to) : w;
  }
  // Footpaths can lead a long way round to a place a few steps off. Nobody walks that: cut across where the ground is open.
  *straight(L) {
    if (!L || L.length < 4) return L; const { M } = this, C = M.people, P = C.physics, T = C.terrain, up = this.p.pos.y, sum = [0]; for (let i = 1; i < L.length; i++) sum.push(sum[i - 1] + Math.hypot(L[i].x - L[i - 1].x, L[i].z - L[i - 1].z)); const out = n => !n.cross && !n.lift && !n.wet && n.h === undefined && !M.indoors.within(n.x, n.z, up);
    const open = (a, b, d) => { let y = C.ground(a.x, a.z); for (let s = .5; s <= d; s += .5) { const x = a.x + (b.x - a.x) * s / d, z = a.z + (b.z - a.z) * s / d, h = C.ground(x, z); if (Math.abs(h - y) > .38 || P.lakeAt?.(x, z) || T.carWay?.(x, z)) return false; y = h; } for (const e of [.45, 1.2]) { const y0 = C.ground(a.x, a.z) + e, y1 = C.ground(b.x, b.z) + e, r = new RAPIER.Ray({ x: a.x, y: y0, z: a.z }, { x: (b.x - a.x) / d, y: (y1 - y0) / d, z: (b.z - a.z) / d }); if (P.world.castRay(r, d, true, RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC | RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS)) return false; } return true; };
    for (let i = 0; i < L.length - 2; i++) { if (!out(L[i])) continue; for (let j = L.length - 1; j > i + 1; j--) { const way = sum[j] - sum[i]; if (way < 30) break; const d = Math.hypot(L[j].x - L[i].x, L[j].z - L[i].z); if (d > 24 || d < .1 || way < d * 4 || !out(L[j])) continue; yield; let cross = false; for (let k = i; k <= j; k++) if (L[k].cross || L[k].lift) cross = true; if (cross || !open(L[i], L[j], d)) continue; L = [...L.slice(0, i + 1), ...L.slice(j)]; sum.splice(i + 1, j - i - 1); for (let k = i + 1; k < sum.length; k++) sum[k] -= way - d; break; } }
    return L;
  }
  // Back to the usual life. Desk workers and drivers walk back to where they came from; everybody else carries on from here.
  home() {
    this.settle(false, 'You were called away.'); if (this.M.rides?.back(this)) return; if (this.p.satchel?.pack(this)) return; if (this.c > 0 || this.bench) { this.kind = 'rise'; this.chair = null; this.pts = []; this.rest_ = 0; return; } this.chair = null; const { p } = this; if (!p.indoor && !p.car && !this.away || Math.hypot(this.from.x - p.pos.x, this.from.z - p.pos.z) < .5 && Math.abs(this.from.y - p.pos.y) < .5) return this.free(); this.kind = 'home'; this.tries = 0; this.back = { f: this.M.floor(this.from) }; this.pts = []; this.seek([this.from.x, this.from.z], this.back, w => { this.pts = w || []; if (!this.pts.length) this.land(this.from); }, { home: true });
  }
  // Munim belongs in front of Technology Hall, wherever he was sent.
  get away() { const { p } = this; return !!p.haunt && Math.hypot(this.from.x - p.pos.x, this.from.z - p.pos.z) > 25; }
  land(q) { const { p } = this; p.pos.set(q.x, q.y, q.z); this.pts = []; }
  free() { if (this.bench) { if (this.kind === 'meet' && this.stay_ > 0) this.sit_(this.stay_); else this.home(); return; } this.drop(); this.p.calling = null; this.p.ear = 0; if (this.p.cell) this.p.cell.visible = false;
    this.settle(false, 'You were called away.'); this.chair = null;
    const { p, M } = this, I = M.indoors, V = I.visitors, i = V.indexOf(p); p.errand = null; M.list.delete(this); p.crossing = false;
    if (p.indoor) { if (i >= 0) V.splice(i, 1); p.inn = null; Object.assign(p, this.desk); p.pos.set(this.from.x, this.from.y, this.from.z); p.h = this.from.h; p.v = 0; return; }
    p.rest = 12; p.cool = 12; if (this.inside) { p.inn = { seat: null, s: 0, path: [], to: null, y: p.pos.y }; p.hidden = true; p.act = { k: 'inside', left: 12 + Math.random() * 20 }; if (i < 0) V.push(p); } else { if (i >= 0) V.splice(i, 1); p.inn = null; p.hidden = false; p.act = null; if (this.spot?.by && Math.hypot(this.spot.x - p.pos.x, this.spot.z - p.pos.z) < 1) p.out = [this.spot.by]; const L = this.left_; if (L && Math.hypot(L.by[0] - p.pos.x, L.by[1] - p.pos.z) < 1) p.out = M.picnic.off(p, L); p.decide(); }
  }
  arrived(there) {
    const { p, to } = this; if (this.kind === 'home') return this.free(); const off = to.who && Math.hypot(to.who.pos.x - p.pos.x, to.who.pos.z - p.pos.z); if (!there && to.who && off > 3 && this.tries++ < 4) { this.seek(this.end(to), to, w => { if (w) this.pts = w; else this.arrived(true); }, { plain: true }); return; }
    if (this.told) { this.wait(600); this.settle(!(off > 4), `${to.who === this.M.player ? 'The visitor' : to.name} moved away before you got there.`); return; }
    if (to.seat && !this.queue?.length) return this.sit(to.seat, 300);
    if (this.talkTo) { const q = this.talkTo; this.talkTo = null; if (q.errand?.kind === 'meet' || Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) > 4) { p.say('They’re busy. Never mind.', 3); return this.done(); } this.M.meet(p, q, this.topic); return; }
    if (this.joins) { this.joins = false; p.say(pick(['Made it! Lead the way.', 'There you are. That was a walk.']), 4); return this.follow(); }
    if (to.who === this.M.player) { p.say(pick(['You wanted to see me?', 'Hey, here I am.', 'I heard you were looking for me.']), 4); return this.wait(60); }
    p.say(to.who ? pick([`Hey ${to.who.name}!`, `${to.who.name}, got a minute?`]) : this.alone ? pick(['Right, this is the place.', 'Made it.']) : pick([`Here we are, ${to.name}.`, 'And we’re here.', 'This is it.']), 4); if (to.who?.say && !to.who.talking) setTimeout(() => !to.who.talking && to.who.say(pick(['Hey! What’s up?', 'Oh, hi!', 'Hello, you.']), 3), 1800); this.wait(this.queue?.length ? 4 : this.alone ? 25 : 60);
  }
  // At an elevator and in it: call it, let others out, step in, press the floor, face the door, step out. Null while there is no elevator to think of.
  elevator(dt, player, here) { const k = this.lift_(dt, player, here), l = k && (this.pts[0]?.lift || player.car); if (l) k.y = l.floors[nearest(l, this.p.pos.y - this.M.indoors.D.base)]; return k; }
  lift_(dt, player, here) {
    const { p, M } = this, I = M.indoors, q = p.pos, n = this.pts[0], P = player.pos, F = this.kind === 'follow', l = F ? here || player.car : (this.kind === 'go' || this.kind === 'home') && n?.lift; if (!l) return this.board_ = null;
    const f = here ? l.floor : nearest(l, q.y - I.D.base), c = l.call[f]; const s = l.btn.hall[f], out = [s.n[0], s.n[1]], side = s.at(V2), w = [side.x - c[0], side.z - c[1]], aw = w[0] * -out[1] + w[1] * out[0] > 0 ? 1 : -1, al = [-out[1] * aw, out[0] * aw], put = (a, o) => [c[0] + al[0] * a + out[0] * o, c[1] + al[1] * a + out[1] * o];      // al: along the wall, towards the button
    const to = ([x, z], slow) => { const r = Math.hypot(x - q.x, z - q.z); return r < .08 ? { want: p.h, go: 0, r } : { want: face(q.x, q.z, x, z), go: slow ? Math.min(1.3, .25 + r * 2) : 1.4, r }; }, open = l.floor === f && !l.trip && l.open > .85, facing = Math.atan2(-out[0], -out[1]);
    // a free place in the car, clear of the player and the others
    const slot = () => { const deep = .5 + l.land[f].d + (l.big ? .8 : .6), S = [[.45, -deep], [-.45, -deep], [.45, -deep - .6], [-.45, -deep - .6]], had = [...M.list].filter(e => e !== this && e.board_?.l === l).map(e => e.board_.i), who = [P, ...M.everyone.filter(o => o !== p && I.lifts.of(o.pos) === l).map(o => o.pos)]; if (this.board_?.l !== l) this.board_ = { l, t: 0, i: (F ? [3, 2, 1, 0] : [0, 1, 3, 2]).find(i => { const [x, z] = put(...S[i]); return !had.includes(i) && who.every(o => Math.hypot(o.x - x, o.z - z) > .42); }) }; return S[this.board_.i ?? 3]; };
    if (F) {
      if (here && player.car !== l) { if (!open) { if (!l.trip && l.floor === f && Math.abs(P.y - q.y) < 1.3) { l.want = 1; l.wait = Math.max(l.wait, 2); } return { want: facing, go: 0 }; } this.board_ = null; return to(put(.1, .55)); }      // out after the player
      if (here) { const k = to(put(...slot()), true); return k.go ? k : { want: facing, go: 0 }; }
      if (!open && l.open < .4 || Math.hypot(P.x - q.x, P.z - q.z) > 6 || Math.abs(P.y - q.y) > 1.3) return null; slot(); if ((this.board_.t += dt) < 6) { l.want = 1; l.wait = Math.max(l.wait, 1.2); } const o = (q.x - c[0]) * out[0] + (q.z - c[1]) * out[1], a = (q.x - c[0]) * al[0] + (q.z - c[1]) * al[1]; return to(o > -.2 && Math.abs(a) > .3 ? put(0, .1) : o > -.8 ? put(0, -1.1) : put(...slot()));
    }
    if (!n.ride) { if (here) { this.prev = this.pts.shift(); return this.lift_(dt, player, here); } const [x, z] = put(.55, .25), r = Math.hypot(q.x - x, q.z - z); if (r > 2.2 || !l) return null; if (r > .5 && !this.board_) return to([x, z]); this.board_ ||= { t: 0 };
      if (l.floor === n.f && !l.trip && l.open > .9 && M.everyone.some(o => o !== p && o.errand && !o.errand.pts?.[0]?.lift && (I.lifts.of(o.pos) === l || Math.abs(o.pos.y - q.y) < 1 && Math.hypot(o.pos.x - c[0] + out[0] * .4, o.pos.z - c[1] + out[1] * .4) < .6))) return { want: facing + Math.PI, go: 0 }; if (M.guide.board(n, p)) { this.board_ = null; this.prev = this.pts.shift(); } return { want: facing + Math.PI, go: 0 }; }
    if (!here) { if (!open) { const o = (q.x - c[0]) * out[0] + (q.z - c[1]) * out[1]; if (o > -.35) { this.board_ = null; this.pts.unshift({ x: c[0], z: c[1], tight: true, lift: l, f }); return { want: p.h, go: 0 }; } l.want = 1; l.wait = Math.max(l.wait, 1.5); } else l.wait = Math.max(l.wait, 1.5); const o = (q.x - c[0]) * out[0] + (q.z - c[1]) * out[1], a = (q.x - c[0]) * al[0] + (q.z - c[1]) * al[1]; return to(o > -.2 && Math.abs(a) > .3 ? put(0, .1) : o > -.8 ? put(0, -1.1) : put(...slot())); }
    const k = to(put(...slot()), true); if (k.r > .3 && !(l.floor === n.f && !l.trip)) return k; if (M.guide.board(n, p)) { this.board_ = null; this.prev = this.pts.shift(); return null; } if (p.pushing) return { want: p.h, go: 0 }; return k.go ? k : { want: facing, go: 0 };
  }
  // Is the player further along the way we are going? Then there is nobody to wait for.
  ahead(P) { for (let i = 0; i < this.pts.length; i++) { const a = this.pts[i], b = this.pts[i + 1] || a, x = b.x - a.x, z = b.z - a.z, t = Math.max(0, Math.min(1, ((P.x - a.x) * x + (P.z - a.z) * z) / (x * x + z * z || 1))); if (Math.hypot(a.x + x * t - P.x, a.z + z * t - P.z) < 5) return true; } return false; }
  step(dt, player, time) {
    if (this.p.aboard) return this.M.rides.sit(this, dt, player, time);      // in a car: src/vehicles/owner.js
    const { p, M } = this, C = M.people, I = M.indoors, P = player.pos, q = p.pos, d = Math.hypot(P.x - q.x, P.z - q.z), to = face(q.x, q.z, P.x, P.z); let go = 0, want = p.h, tight = true, high = null; if (this.kind === 'home' && this.away && d > 90) { this.land(this.from); p.scoot?.back(); return this.free(); } /* out of sight: he is back already */ p.talk -= dt; p.wave -= dt; p.rest = 5; p.cool = 5; p.chat = 0;
    const L_ = I.lifts.of(q), K = p.talking || this.s > 0 || this.c > 0 ? null : tapping(p, dt) || this.elevator(dt, player, L_), lifting = !!(L_ || p.pushing || K); { const l = p.pushing?.b.l; if (l && K) K.y = l.floors[nearest(l, q.y - I.D.base)]; } if (L_ && this.kind === 'follow') this.n = M.n - 1;
    const B = this.bench; if (B) { if (this.kind === 'sit') this.stay_ = this.left; else if (this.kind !== 'meet' && p.group) { p.group.who = p.group.who.filter(o => o !== p); p.group = null; } if (p.group && this.kind === 'sit') this.left = Math.max(this.left, 3); }
    if (B && (this.kind === 'sit' || this.kind === 'meet' && this.s > 0)) { if (this.s > 0 || !this.in_.length && Math.abs(turn(p.h, B.along(0, AT).h)) < .2) this.s = Math.min(1, this.s + dt * (B.over ? .4 : .75)); } else if (this.kind === 'sit') { if (!p.satchel?.way) this.s = Math.min(1, this.s + dt * 1.2); } else if (this.s > 0 && !p.talking && this.kind !== 'meet') this.s = Math.max(0, this.s - dt * (B?.over ? .45 : 1.1));
    this.awake = (this.awake || 0) + ((p.talking || this.kind !== 'calm' ? 1 : 0) - (this.awake || 0)) * ease(3, dt); if (this.kind === 'calm') this.rest_ = this.left; else if (this.kind !== 'meet') this.rest_ = 0;
    const E_ = B && (this.kind === 'sit' ? this.in_ : this.s > 0 || this.kind === 'meet' || p.talking ? null : this.out_ ||= [...[...B.in].reverse(), B.by]);
    if (E_?.length) { const [x, z] = E_[0], r = Math.hypot(x - q.x, z - q.z); want = face(q.x, q.z, x, z); go = Math.min(1.2, .3 + r * 2); if (r < .09) { E_.shift(); if (!E_.length && E_ === this.out_) { this.left_ = B; this.bench = this.out_ = null; if (this.kind === 'rise') p.pos.y = C.ground(q.x, q.z); } } }
    else if (this.kind === 'sit') { want = B ? B.along(soft(this.s), AT).h : this.chair.h; if ((this.left -= dt) < 0 && !p.talking) return this.done(); }
    else if (this.kind === 'calm' && !(this.s > 0)) {      // the last steps to the spot, turn round, sit down, stay
      const S = this.spot; if (this.c > 0) { want = p.h; this.c = Math.min(1, this.c + dt / 3.8); if (this.c === 1 && !p.talking && (this.left -= dt) < 0) { this.rest_ = 0; if (d < 14) p.say(this.over || 'Right. Back to it.', 4); return this.done(); } }
      else if (p.talking) want = to; else { along(0, S, AT); const x = AT.x - q.x, z = AT.z - q.z, r = Math.hypot(x, z); if (r > .1 && this.close !== S) { want = face(q.x, q.z, AT.x, AT.z); go = Math.min(1.1, .25 + r * 1.4); } else { this.close = S; want = S.h; q.x += x * ease(5, dt); q.z += z * ease(5, dt); if (Math.abs(turn(p.h, S.h)) < .05 && r < .03) { this.close = null; this.c = 1e-4; this.up = S; p.v = 0; } } }
    }
    else if (this.c > 0) { want = p.h; if (this.kind !== 'meet' && !p.talking && (this.c = Math.max(0, this.c - dt / 2.8)) === 0) { upright(p.rig); this.low = 0; if (this.up?.by && this.pts.length) this.pts.unshift({ x: this.up.by[0], z: this.up.by[1] }); } }
    else if (p.talking) want = to;
    else if (K) { want = K.want; go = K.go; }
    else if (this.kind === 'meet') { const o = this.mate?.pos; if (o && !this.s) want = face(q.x, q.z, o.x, o.z); if ((this.left -= dt) < 0) return this.done(); }
    else if (this.s > 0) want = p.h;
    else if (this.job) { if (this.kind === 'wait' && d < 6) want = to; }      // thinking of the way
    else if (this.kind === 'go' && this.joins && player.wheel && Math.hypot(P.x - q.x, P.z - q.z) < 7 && Math.abs(P.y - q.y) < 2.5) { this.joins = false; this.follow(); }      // you sit in a car: beside it is as close as one can get, and src/vehicles/owner.js shows them to a door
    else if (this.kind === 'follow' && !lifting && this.astray(dt, player)) { /* a route of their own from the next step on */ }
    else if (this.kind === 'follow') {
      const T = M.trail, first = T[0]?.n ?? 0, gap = 1.7 + [...M.list].filter(e => e.kind === 'follow').indexOf(this) * .75, level = Math.abs(P.y - q.y) < 1.3; if (this.n < first) this.n = first;
      let k = this.n - first; while (k < T.length - 1 && Math.hypot(T[k].x - q.x, T[k].z - q.z) < .45 && Math.abs(T[k].y - q.y) < 1.2) k++; for (let j = Math.min(T.length - 1, k + 8); j > k; j--) if (Math.hypot(T[j].x - q.x, T[j].z - q.z) < .4 && Math.abs(T[j].y - q.y) < .6) { k = j; break; } this.n = first + k;
      const t = T[k], rest = (T.length - 1 - k) * STEP + (t ? Math.hypot(t.x - q.x, t.z - q.z) : 0), jump = t && Math.abs(t.y - q.y) > 1.2;
      if (level && d < gap) want = to;
      else if (t && (jump || t.wet)) { want = to; if ((this.lost += dt) > 3 && !T.at(-1).wet) { const b = T[Math.max(0, T.length - 1 - Math.ceil(gap / STEP))]; if (!b.wet && Math.abs(b.y - P.y) < 1 && (!level || d > 12)) { this.land(b); this.n = b.n; this.lost = 0; } } }      // an elevator or the lake in between: join again on the other side
      else if (t) { this.lost = 0; want = face(q.x, q.z, t.x, t.z); go = Math.min(6.6, Math.max(1.1, (Math.min(rest, 40) - gap + 1) * 1.15)); high = t.y; }
    } else if (this.pts.length) {
      if (this.inside && !this.pts[0].round) { const e = this.pts[0], s = Math.hypot(e.x - q.x, e.z - q.z), o = s > .05 && I.past(q, e, s); if (o) this.pts.unshift({ x: o[0], z: o[1], h: e.h, tight: true, round: true }); }      // round an open door, not through it
      const n = this.pts[0], last = this.pts.length === 1, r = Math.hypot(n.x - q.x, n.z - q.z), L = this.kind === 'go' && !this.alone, past = L && this.ahead(P); tight = !!n.tight; if (n.h !== undefined && this.prev?.h !== undefined) { const s = Math.hypot(n.x - this.prev.x, n.z - this.prev.z) || 1; high = I.D.base + this.prev.h + (n.h - this.prev.h) * Math.max(0, Math.min(1, 1 - r / s)); } want = face(q.x, q.z, n.x, n.z); { const k = this.inside || p.crossing ? null : C.skirt(p, q, n.x, n.z); if (k) { want = face(q.x, q.z, k.x, k.z); if (k.on && !last && r < 5) { this.prev = n; this.pts.shift(); } } }
      if (L && d > FAR && !past && !p.crossing) { want = to; if ((this.left -= dt) < 0) { p.say('Lost you there. Another time.', 4); this.home(); } }
      else { this.left = Math.max(this.left ?? 0, 60); if (n.cross && !p.crossing) { if (L && d > 5 && !past) want = to; else if (n.cross.walk) p.crossing = true; else if (!p.pushing) n.cross.ask(p); } if (!n.cross && p.crossing && r < .7) p.crossing = false; if (!n.cross || p.crossing) go = p.crossing ? 2.25 : L ? Math.max(past && d > 4 ? 3.2 : 1.5, Math.min(9, player.speed * 1.02)) : p.haunt && d > 100 ? 5.5 : this.fast || 1.6; if (last) go = Math.min(go, .3 + r * 1.6); }
      if (r < (last ? (this.to?.who && this.kind === 'go' ? 1.6 : .3) : n.tight ? .4 : .8) && (last || !n.tight || r < .12 || M.guide.clearTo(q, this.pts[1]))) { if (n.cross && !this.pts[1]?.cross) p.crossing = false; this.prev = n; this.pts.shift(); if (last) return this.arrived(); }
    } else if (this.kind === 'wait') { if (d < 6) want = to; if ((this.left -= dt) < 0) return this.done(); } else return this.kind === 'home' ? this.free() : this.home();
    if (go && !p.crossing && !this.inside && C.blocked(p, player)) go = 0; if (p.scoot) go = p.scoot.speed(this, go, d, dt, this.kind === 'go' && !this.alone);
    p.h += turn(p.h, want) * ease(go ? 8 : 4, dt); if (go && Math.abs(turn(p.h, want)) > 1) go *= .25; p.v += (go - p.v) * ease(6, dt); let mx = -Math.sin(p.h) * p.v * dt, mz = -Math.cos(p.h) * p.v * dt; const wx = mx, wz = mz;
    if (!this.c && !this.close && !B && !lifting) for (const o of M.everyone) if (o !== p && o.on && o.g.visible && !o.seat && !(o.inn?.s > 0) && Math.abs(o.pos.y - q.y) < 1) { const x = q.x - o.pos.x, z = q.z - o.pos.z, r = Math.hypot(x, z); if (r < .6 && r > .001) { const k = (.6 - r) * 4 * dt / r; mx += x * k - z * k * .5; mz += z * k + x * k * .5; } }
    if (!B && !lifting && this.kind !== 'sit' && !this.s && !this.c && !this.close && d < 1.15 && d > .01 && Math.abs(P.y - q.y) < 1) { const k = (1.15 - d) * 2.5 * dt / d; mx += (q.x - P.x) * k; mz += (q.z - P.z) * k; }      // not on the player's toes
    // Making room never pushes anybody into a wall or the furniture; whoever ended up in it steps out.
    if (this.inside && !lifting && this.kind !== 'sit' && !this.s && high === null) { const f = M.floor(q), ok = (x, z) => I.free(...I.toPlan(x, z), f); if (this.kind === 'go' || this.kind === 'home' || this.kind === 'follow') { if (!ok(q.x + mx, q.z + mz) && ok(q.x + wx, q.z + wz)) { mx = wx; mz = wz; } } else if (!ok(q.x, q.z)) { const b = this.from && Math.hypot(this.from.x - q.x, this.from.z - q.z) < .4 ? null : I.spot(...I.toPlan(q.x, q.z), f); /* their own desk is fine */ if (b) { const [x, z] = I.world(...b), r = Math.hypot(x - q.x, z - q.z) || 1, k = Math.min(r, dt * 1.3) / r; mx = (x - q.x) * k; mz = (z - q.z) * k; } } else if (!ok(q.x + mx, q.z + mz)) { if (ok(q.x + mx, q.z)) mz = 0; else if (ok(q.x, q.z + mz)) mx = 0; else mx = mz = 0; } }
    if (!this.inside && !tight && mx * mx + mz * mz > 1e-9) { const m = C.slide(q, mx, mz); mx = m.x; mz = m.z; }
    if (B && this.s > 0) { B.along(soft(this.s), AT); if (B.over) p.h = AT.h; q.x = AT.x; q.z = AT.z; mx = mz = 0; } if (this.c > 0 || this.close) mx = mz = 0; if (this.c > 0) along(this.c, this.up, q); this.low = (this.c || 0) * (DROP - (this.up?.lift || 0)); q.x += mx; q.z += mz; this.jam = go > .5 && Math.hypot(mx, mz) < go * dt * .2 ? this.jam + dt : Math.max(0, this.jam - dt);
    if (B) this.jam = 0; if (this.jam > 2 && this.kind === 'calm') { this.jam = 0; this.close = this.spot; } else if (this.jam > 2 && this.kind !== 'follow') { this.jam = 0; if (++this.tries > 3) { if (this.kind === 'home') this.land(this.from); else if (this.told) { this.wait(600); this.settle(false, `The way to ${this.to.name} is blocked.`); } else { p.say('I can’t find a way through.', 4); this.home(); } } else { const k = this.kind === 'home', e = k ? [this.from.x, this.from.z] : this.end(this.to); this.pts = []; if (e) this.seek(e, k ? this.back : this.to, w => { this.pts = w || []; }, { plain: true }); } }
    const f = this.inside, y = K?.y !== undefined && !L_ ? I.D.base + K.y : high !== null && Math.abs(high - q.y) < 1.2 ? high : f ? f[4] + I.D.base : Math.abs(C.ground(q.x, q.z) - q.y) < 1.5 ? C.ground(q.x, q.z) : q.y; q.y += (y - q.y) * ease(12, dt); { const l = I.lifts.of(q); if (l) q.y = I.D.base + (l.ry ?? l.y); }      // an elevator takes them along at once
    const door = f || I.doors.some(D => Math.hypot(D.x - q.x, D.z - q.z) < 2.6 && Math.abs(D.y - q.y) < 1.5), V = I.visitors, i = V.indexOf(p); if (door && !p.inn) p.inn = { s: 0, path: [], y: q.y }; if (door && i < 0) V.push(p); if (!door && (p.inn || i >= 0)) { p.inn = null; if (i >= 0) V.splice(i, 1); } p.hidden = p.indoor ? false : !!f; if (p.inn) p.inn.s = this.s;
    // what it looks like
    p.phase += p.v * dt * (p.v > 2.2 ? 2.75 : 3.5); const rel = turn(p.h, to), see = this.kind !== 'meet' && d < (B ? 3.4 : 7) && Math.abs(rel) < 1.9, e = ease(5, dt), G = B && (p.group?.who || this.mate && [p, this.mate]), sp = G && !p.talking && (G.find(o => o !== p && o.talk > 0) || G.find(o => o !== p)), aim = sp ? turn(p.h, face(q.x, q.z, sp.pos.x, sp.pos.z)) : see || p.talking ? rel : B ? .35 * Math.sin(time * .3 + p.seed) : 0, onPhone = !!B && this.bored && this.s === 1 && !G && !see && !p.talking && !p.calling; p.lookY += (Math.max(-1.05, Math.min(1.05, onPhone ? 0 : aim)) - p.lookY) * e; p.lookX += ((onPhone ? -.42 : 0) - p.lookX) * e; p.ph = (p.ph || 0) + ((onPhone ? 1 : 0) - (p.ph || 0)) * e; p.g.position.copy(q); if (this.c > 0 && this.up.lift) { const k = Math.min(1, this.c * 1.6); p.g.position.y += this.up.lift * k * k * (3 - 2 * k); } p.g.rotation.y = p.h; if (p.move && !this.c) { const m = p.move; m.t += dt; if (m.k === 'jump') { p.g.position.y += Math.max(0, Math.sin(m.t * 5)) * .35; if (m.t > 1.25) p.move = null; } else if (m.k === 'spin') { p.g.rotation.y += m.t * 4.2; if (m.t > 1.5) p.move = null; } else { p.g.position.y += Math.abs(Math.sin(m.t * 6.5)) * .11; p.g.rotation.y += Math.sin(m.t * 3.2) * .7; p.wave = .5; if (m.t > 5) p.move = null; } } p.g.visible = p.on && d < (f ? 60 : 250); if (p.body) { p.body.setEnabled(p.on); p.body.setTranslation(q, false); }
    const up = p.indoor ? 1.95 : p.name ? 2.12 : 1.95; if (p.bubble) { p.bubble.visible = p.talk > 0 && d < 22 && !p.quiet; p.bubble.position.y = up - this.s * .42 - this.low; } if (p.tag) { p.tag.visible = d < 22; p.tag.position.y = 1.93 - this.s * .42 - this.low; } if (p.phone) p.phone.visible = false; if (p.held) p.held.visible = false; p.hd = 0; if (!B) p.ph = 0; if (!p.g.visible) return;
    if (this.s > 0) { const o = B ? seated(B, soft(this.s)) : { s: soft(this.s) }; M.sit(p.rig, o.s, time + p.seed, { lookX: p.lookX, lookY: p.lookY, talk: p.talk, ...o }); if (this.chair?.lift) { this.high_ = this.chair.lift; } if (this.high_) p.rig.root.position.y += this.high_ * soft(this.s); } else if (!(this.c > .1)) p.indoor ? p.walk(time + p.seed) : p.pose(time);
    if (B && p.phone && p.ph > .02) { const k = p.ph * this.s, R = p.rig, h = B.hands; R.pose('armR', h.arm + (.36 - h.arm) * k, .05 - .17 * k); R.pose('foreR', h.fore + (1.62 - h.fore) * k, -.22 * (1 - k) - .25 * k); p.phone.visible = k > .5; p.grip?.(time); }
    if (this.c > 0) { calm(p.rig, this.c, time + p.seed, { lookY: this.awake > .3 ? p.lookY : 0, awake: this.awake, talk: p.talking ? p.talk : 0, fall: this.up.fall }); } if (p.para) M.motes?.set(p.g, d < 45 ? Math.max(0, this.c * 2 - 1) * (this.kind === 'calm' ? 1 : .6) : 0, time);
    p.scoot?.pose(dt, time, d); ring(p, dt, M.people); hand(p, dt);
  }
}

// On the phone: it comes out, goes to the right ear, and back into the pocket. Laid over whatever the body is doing, standing, sitting or walking.
const AT = { x: 0, z: 0 }, V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), KEEPS = ['armR', 'foreR', 'head'].map(k => [k, new THREE.Quaternion()]);
export function ring(p, dt, C) {
  p.ear = (p.ear || 0) + ((p.calling ? 1 : 0) - (p.ear || 0)) * Math.min(1, dt * 5); if (p.cell) p.cell.visible = p.ear > .35; if (p.ear < .02) { p.look_ = 1; return; } if (!p.cell) { p.cell = new THREE.Mesh(C.phoneG, p.case || C.phoneM); p.g.add(p.cell); }
  const R = p.rig, B = R.bones; for (const [k, q] of KEEPS) q.copy(B[k].o.quaternion); const k_ = p.look_ = (p.look_ || 0) + ((p.dial ? 1 : 0) - (p.look_ || 0)) * Math.min(1, dt * 7), mix = i => EAR[i] + (DIAL[i] - EAR[i]) * k_; p.tap = Math.max(0, (p.tap || 0) - dt * 7); R.pose('armR', mix(0), mix(1), mix(2)); R.pose('foreR', mix(3) + p.tap * .05, mix(4), mix(5)); R.pose('head', .04 - .46 * k_, -.1 * (1 - k_), p.lookY * .5 * (1 - k_)); for (const [k, q] of KEEPS) { Q1.copy(B[k].o.quaternion); B[k].o.quaternion.copy(q).slerp(Q1, p.ear); }
  p.g.updateMatrixWorld(true); const f = B.foreR.o; f.getWorldPosition(V1); f.getWorldQuaternion(Q1); V2.set(0, 1, 0).applyQuaternion(Q1).multiplyScalar(.33 * R.root.scale.x).add(V1); p.g.worldToLocal(V2); p.cell.position.copy(V2); p.cell.position.x -= .018 * R.root.scale.x * (1 - k_); p.cell.position.z += .015 - .025 * k_; p.cell.position.y += .01 + .04 * k_; p.cell.rotation.set(.5 - 1.25 * k_, Math.PI / 2 * (1 - k_) * (p.case ? -1 : 1), 0);
}
export const EAR = [1.6, .14, .08, 2.44, -.5, -.08], DIAL = [.42, -.12, 0, 1.5, -.25, 0];

// Plain requests understood without any service. Gives [what to do, what they say], or null.
export function command(text, p) { return heard(text, p); }
