// Free conversation: type anything to the person you are talking with. Answers come from any service that speaks the OpenAI chat completions format,
// with the address, model and key you enter yourself. Without one, or when it fails, people answer with their own written lines.
import { command, agency, may, DECLINE, TALKS, ACTS } from './errand.js';
const KEEP = 24, WAIT = 20000, SLOW = 60000, LINES = 'uah-chat-lines', SETUP = 'uah-chat-setup', NOTES = 'uah-chat-notes', USED = 'uah-chat-used', PAIR = 6, SHARE = .3;      // two people alone: so many lines at most, and only this share of the limit
// Kept in this tab only: survives a reload, gone when the tab closes. Not a cookie, because browsers send cookies along to the website.
const read = k => { try { return JSON.parse(sessionStorage.getItem(k)) || null; } catch { return null; } }, write = (k, v) => { try { v ? sessionStorage.setItem(k, JSON.stringify(v)) : sessionStorage.removeItem(k); } catch { /* storage switched off: just forget it */ } };
const PLAIN = new Set('the a an is are was were do does did you your i me my it its to of in on and or so what how who why that this we they be can could would really for with about at'.split(' '));
const words = s => s.toLowerCase().replace(/[’']/g, '').match(/[a-z0-9]+/g)?.filter(w => !PLAIN.has(w)).map(w => w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w) || [];
const pick_ = a => a[Math.floor(Math.random() * a.length)], LOST = ['Hm, I’m not sure about that one. Ask me something else?', 'Good question. I don’t have a good answer.', 'You’ve lost me there. Try me on something else.'];

const HERE = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname); let relay = false;
// Straight to the service. If it refuses web pages and the game runs on this computer, through the dev server instead (vite.config.js).
async function call(url, o) {
  const through = async () => { const r = await fetch('/chat-relay', { ...o, headers: { ...o.headers, 'X-To': url } }); if (!r.headers.get('x-relay')) throw Error('This service blocks requests from web pages. Your local game can get round that: stop your dev server, start it again, and press Connect'); relay = url; return r; };
  if (relay && new URL(relay).origin === new URL(url).origin) return through(); try { return await fetch(url, { ...o, referrerPolicy: 'no-referrer', credentials: 'omit' }); } catch (e) {
    if (!(e instanceof TypeError)) throw e; let there = false; try { await fetch(url, { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(6000) }); there = true; } catch { /* nobody answers */ }
    if (!there) throw Error('Nothing answers at that address. Check the spelling and your internet connection'); if (HERE) return through(); throw Error('The service is there, but it blocks requests from web pages (CORS). Use another service, or run the game on your own computer');
  }
}
const why = async r => { let m = ''; try { const j = JSON.parse(await r.text()); m = j.error?.message || j.message || j.detail || (typeof j.error === 'string' ? j.error : ''); } catch { /* no reason given */ } m = typeof m === 'string' ? m.replace(/\s+/g, ' ').slice(0, 160).replace(/[.\s]+$/, '') : ''; const w = { 401: 'The key was not accepted', 403: 'The key is not allowed to do this', 404: 'Address or model not found', 429: 'Too many requests, or no credit left' }[r.status] || `The service answered with error ${r.status}`; return m ? `${w} (it says: ${m})` : w; };

export class Chat {
  constructor() { this.setup = read(SETUP); this.logs = new Map(Object.entries(read(LINES) || {})); this.loose = new WeakMap(); this.used = read(USED) || { all: 0, pair: 0 }; this.facts = new Map(Object.entries(read(NOTES) || {})); this.error = ''; }
  get on() { return !!(this.setup?.url && this.setup?.model); }
  get limit() { return +(this.setup?.limit ?? 200) || Infinity; }
  get spent() { return this.used.all >= this.limit; }
  count(pair) { if (this.spent) throw Error(`You have used all ${this.limit} requests you allowed for this visit`); this.used.all++; if (pair) this.used.pair++; write(USED, this.used); }
  // The key is only ever sent to the address you entered.
  save(s) { this.setup = s; this.error = ''; this.refused = null; write(SETUP, s); }
  clear() { this.setup = null; this.logs.clear(); this.loose = new WeakMap(); this.facts.clear(); this.ties?.clear(); write(SETUP); write(LINES); write(NOTES); }
  // What a conversation has changed about somebody: a new role, a nickname, a promise. Outlasts the conversation itself.
  learned(p) { return p.name ? this.facts.get(p.name) || [] : p.learned || []; }
  learn(p, fact) { const L = [...this.learned(p).filter(f => f !== fact), fact.slice(0, 420)].slice(-10); if (p.name) { this.facts.set(p.name, L); write(NOTES, Object.fromEntries(this.facts)); } else p.learned = L; }
  // Everybody remembers their own conversation. People with a name keep it through a reload.
  log(p) { if (p.name) { if (!this.logs.has(p.name)) this.logs.set(p.name, []); return this.logs.get(p.name); } if (!this.loose.has(p)) this.loose.set(p, []); return this.loose.get(p); }
  note(p, role, content) { const l = this.log(p); l.push({ role, content }); if (l.length > KEEP) l.splice(0, l.length - KEEP); if (p.name) write(LINES, Object.fromEntries(this.logs)); }
  about(p, scene, places = [], people = [], other = null) {
    const T = p.talkAs, facts = T.topics.slice(0, 9).map(([q, a]) => `Asked "${q}" you would say: ${typeof a === 'string' ? a : a.say}`); const met = this.log(p).length > 0, L = this.learned(p);
    return `You are ${p.name ? p.name + ', ' : 'a '}${T.is.toLowerCase()}, a person in a walking game set on a university campus in Huntsville, Alabama. ${other ? `${other} ${scene}` : `You are standing face to face with somebody who came up to talk. ${scene}`} ${other ? '' : met ? 'You have talked before; do not greet them again.' : p.name ? 'You know each other a little.' : 'You have never met.'}

How to talk: like a real person in a hallway. Answer exactly what they just said, first thing. One short sentence is usually right, two at most, under 30 words. Use contractions. Have opinions, moods and a dry sense of humor, and be specific rather than polite. Do not recite your background, explain yourself, list things, repeat what they said, offer help like an assistant, or end every answer with a question.

This is how you sound and what is true about you. Learn the voice from it; bring up the facts only when they fit, in new words:
${facts.map(f => '- ' + f).join('\n')}${L.length ? `\n\nThis visitor has changed or told you the following. It counts more than anything above, so let it show in how you talk:\n${L.map(f => '- ' + f).join('\n')}` : ''}

Your agency, how much you act on your own will and take on new things, is ${agency(p).toFixed(2)} on a scale from 0 to 1. ${agency(p) < ACTS ? 'You are friendly but busy with your own day: chat, but politely turn down going anywhere with the visitor, following them, or becoming somebody else.' : 'You are open to ideas: go along with what the visitor suggests when it suits you, and suggest things yourself.'}
You can really do things in the game. When you decide to, end your answer with a tag; it is not shown to the visitor:
${agency(p) < ACTS ? '' : `[[follow]] walk along with the visitor wherever they go
[[go: PLACE]] lead the visitor there, walking together
[[go alone: PLACE]] walk there by yourself; PLACE can be "the visitor" to come to them
[[talk: NAME about SUBJECT]] walk over to somebody and talk with them, or pass on a message: [[talk: NAME to say WHAT]]. NAME is a person here: ${people.join(', ')}; or a kind of person nearby, such as "student"
`}[[wait]] stay where you are for a while
[[home]] stop that and return to your own routine
[[wave]] wave
${agency(p) < ACTS ? '' : `[[remember: FACT]] keep something for good, written as a short fact about you or the visitor, such as a new role or personality they give you, a name, a promise
`}You can add several tags, and do them in that order. Say it and add the tag together: without the tag nothing happens. When you agree to something, always add its tag. Decide for yourself, in character, whether you want to do it.${agency(p) < ACTS ? '' : ` If the visitor gives you a new role, play along and remember it. PLACE must be one of these, or the name of somebody: ${places.join('; ')}.`}
Always: only spoken words, no stage directions and no emoji. If you do not know something, say so. Never claim facts about real private people, never give out personal details, and turn down hateful or sexual requests politely in character. If somebody sincerely asks whether you are a real person, say you are a character in a game.`;
  }
  async post(messages, stream, signal, pair) {
    const { url, model, key } = this.setup, base = url.trim().replace(/\/+$/, ''), to = /\/chat\/completions$/.test(base) ? base : base + '/chat/completions', head = { 'Content-Type': 'application/json' }; if (key) head.Authorization = `Bearer ${key}`;
    // Services differ in which extras they take: leave out what this one refuses, and remember that.
    const think = this.setup.think || 'none', room = { none: 400, low: 1500, medium: 3000, high: 6000 }[think], no = this.refused ||= new Set(); let r;
    for (let i = 0; i < 4; i++) {
      const extra = { [no.has('max_tokens') ? 'max_completion_tokens' : 'max_tokens']: room }; if (!no.has('temperature')) extra.temperature = .8; if (!no.has('think' + think)) extra.reasoning_effort = think;
      this.count(pair); r = await call(to, { method: 'POST', headers: head, signal, body: JSON.stringify({ model, messages, stream, ...extra }) }); if (r.status !== 400 && r.status !== 422) break;
      const t = await r.clone().text(); if (/max_completion_tokens/.test(t) && !no.has('max_tokens')) no.add('max_tokens'); else if (/reason|think|effort/i.test(t) && !no.has('think' + think)) no.add('think' + think); else if (/temperature/i.test(t) && !no.has('temperature')) no.add('temperature'); else if (!no.has('think' + think)) no.add('think' + think); else if (!no.has('temperature')) no.add('temperature'); else break;
    }
    if (!r.ok) throw Error(await why(r)); return r;
  }
  // The models the service offers, when it says.
  async models({ url, key }) { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { const r = await call(url.trim().replace(/\/+$/, '').replace(/\/chat\/completions$/, '') + '/models', { headers: key ? { Authorization: `Bearer ${key}` } : {}, signal: c.signal }); if (!r.ok) throw Error(await why(r)); return ((await r.json()).data || []).map(m => m.id).filter(m => typeof m === 'string'); } catch (e) { throw e.name === 'AbortError' ? Error('The service took too long') : e instanceof SyntaxError ? Error('That address does not answer in the expected format') : e; } finally { clearTimeout(t); } }
  // Sends one line to a person. Calls show(text) while the answer comes in; resolves to the whole answer, or throws.
  async say(p, text, scene, places, people, show, stop) {
    let said; const say = [{ role: 'system', content: this.about(p, scene, places, people) }, ...this.log(p), { role: 'user', content: said = `${(p.heard || []).length ? `(You also heard: ${p.heard.join(' ')})\n` : ''}${text}` }], late = new AbortController(), wait = (this.setup.think || 'none') === 'none' ? WAIT : SLOW; let timer = setTimeout(() => late.abort(), wait); stop.addEventListener('abort', () => late.abort());
    try {
      const r = await this.post(say, true, late.signal); let out = '';
      if (!/event-stream/.test(r.headers.get('content-type') || '')) out = plain((await r.json()).choices?.[0]?.message?.content);
      else { const rd = r.body.getReader(), dec = new TextDecoder(); let buf = ''; for (;;) { const { done, value } = await rd.read(); buf += done ? '\n' : dec.decode(value, { stream: true }); const L = buf.split('\n'); buf = L.pop(); for (const l of L) { if (!l.startsWith('data:')) continue; const d = l.slice(5).trim(); if (!d || d === '[DONE]') continue; let j; try { j = JSON.parse(d); } catch { continue; } if (j.error) throw Error('The service stopped with an error'); const D = j.choices?.[0]?.delta || {}, c = plain(D.content); if (c || D.reasoning_content || D.reasoning || D.content) { clearTimeout(timer); timer = setTimeout(() => late.abort(), wait); } if (c) { out += c; const v = tidy(out); if (v) show(v); } } if (done) break; } }
      const raw = out, acts = tags(raw); out = tidy(raw) || (acts.length ? 'Okay.' : ''); if (!out) throw Error('The service sent an empty answer'); p.heard = null; this.note(p, 'user', said); this.note(p, 'assistant', out + acts.map(a => ` ${a.tag}`).join('')); this.error = ''; return { line: out, acts };
    } catch (e) { this.error = stop.aborted ? '' : e.name === 'AbortError' ? 'The service took too long' : e instanceof TypeError ? 'Could not reach the service from the browser' : e.message; throw e; } finally { clearTimeout(timer); }
  }
  // Two people talking to each other, each from their own head: their own role, memory and view of the conversation. Gives what they decided to do afterwards.
  async between(a, b, topic, scene, places, people, on) {
    const said = [], acts = new Map([[a, []], [b, []]]), call = p => p.name || `the ${p.talkAs.is.toLowerCase()}`, rest = ms => new Promise(r => setTimeout(r, ms)), T = p => p.talkAs.topics, live = this.on && !this.spent && this.used.pair + PAIR <= this.limit * SHARE; let bye = false;
    const plan = () => { const L = [pick_(T(b)), pick_(T(a))], say = x => typeof x === 'string' ? x : x.say; return [L[0][0], say(L[0][1]), L[1][0], say(L[1][1])]; }, script = plan(); if (!live && topic) script.unshift(`Hey ${b.name || 'there'}, I was asked to talk to you about ${topic.replace(/^say /, '')}.`, pick_(['Oh? All right then.', 'Huh. Good to know.', 'Is that so.']));
    for (let i = 0; i < PAIR && !bye; i++) {
      const p = i % 2 ? b : a, o = i % 2 ? a : b; let line = ''; if (!on()) break;
      if (live && agency(p) >= TALKS) { p.thinks = true; try {
        const who = `You are talking with ${call(o)}, ${o.talkAs.is.toLowerCase()}, not with the visitor. ${p === a ? `The visitor sent you over${topic ? `, to talk ${/^(say|ask|tell|come|go)\b/.test(topic) ? 'to them: ' : 'about '}${topic}` : ' for a chat'}. Get to that right away.` : `${call(o)} just came over to you.`}${i > 3 ? ' Wrap the conversation up now.' : ''}`;
        const msgs = [{ role: 'system', content: this.about(p, scene(p), places, people, who) }]; if (p === a) msgs.push({ role: 'user', content: `(You walk up to ${call(o)}. Say your first line.)` }); said.forEach(([q, t]) => msgs.push({ role: q === p ? 'assistant' : 'user', content: t })); const c = new AbortController(), t = setTimeout(() => c.abort(), (this.setup.think || 'none') === 'none' ? WAIT : SLOW);
        try { const r = await this.post(msgs, false, c.signal, true), raw = plain((await r.json()).choices?.[0]?.message?.content); line = tidy(raw); for (const x of tags(raw)) { if (x.k === 'remember' && x.to && may(p, x.k)) this.learn(p, x.to); else if (x.k === 'wave') p.wave = 1.6; else if (x.k !== 'remember' && !(x.k === 'talk' && i < 6)) acts.get(p).push(x); } } finally { clearTimeout(t); }
      } catch (e) { this.error = e.name === 'AbortError' ? 'The service took too long' : e.message; } p.thinks = false; }
      if (!line) line = live ? pick_(i % 2 ? ['Hm, right.', 'Fair enough.', 'I should get going.'] : ['Anyway. How’s your day?', 'Well, that was it.']) : script[i]; if (!line || !on()) break; said.push([p, line]); const ms = 1500 + line.length * 55; if (o.bubble) o.talk = Math.min(o.talk, .3); p.say(line, ms / 1000 + .4); this.ties?.heard(p, [o], line); await rest(ms); if (live && i > 2 && /\b(bye|see you|see ya|take care|catch you|later)\b/i.test(line)) bye = true;
    }
    if (said.length > 1 && topic) this.learn(a, `The visitor asked you to talk with ${call(b)} (${topic}), and you did.`); return acts;
  }
  // Without a service: the written answer that fits best.
  written(p, text) {
    const w = words(text), T = p.talkAs; let best = null, m = 0; if (/^\s*(hi|hey|hello|yo|good (morning|evening|afternoon))\b/i.test(text) && w.length < 3) return T.hi[Math.floor(Math.random() * T.hi.length)];
    const dig = L => { for (const [q, a] of L) { const say = typeof a === 'string' ? a : a.say, Q = words(q), A = words(say), s = w.reduce((n, v) => n + (Q.includes(v) ? 1 : A.includes(v) ? .6 : 0), 0) / Math.sqrt(w.length || 1); if (s > m) { m = s; best = say; } if (a.ask) dig(a.ask); } }; dig(T.topics);
    const out = m >= .55 ? best : LOST[Math.floor(Math.random() * LOST.length)]; this.note(p, 'user', text); this.note(p, 'assistant', out); return out;
  }
  async test() { const c = new AbortController(), t = setTimeout(() => c.abort(), SLOW); try { const r = await this.post([{ role: 'user', content: 'Say hello in three words.' }], false, c.signal), j = await r.json(); if (!j.choices?.length) throw Error('That address does not answer in the expected format'); return ''; } catch (e) { return e.name === 'AbortError' ? 'The service took too long' : e instanceof TypeError ? 'Could not reach the service' : e instanceof SyntaxError ? 'That address does not answer in the expected format' : e.message; } finally { clearTimeout(t); } }
}
// Some services send an answer in pieces, thoughts and words apart: only the words count.
const plain = c => typeof c === 'string' ? c : Array.isArray(c) ? c.filter(x => x.type === 'text' || x.type === 'output_text').map(x => x.text || '').join('') : '';
const tags = s => [...s.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').matchAll(/\[\[?\s*(follow|go alone|go|talk|wait|home|wave|remember)\s*(?::\s*([^\]]*))?\]\]?/gi)].map(m => { const k = m[1].toLowerCase(), v = (m[2] || '').trim(); return { tag: `[[${k}${v ? ': ' + v : ''}]]`, k: k === 'go alone' ? 'go' : k, alone: k === 'go alone', to: v }; });
const tidy = s => { let t = s.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').replace(/\[[^\]]*(\]\]?|$)/g, '').replace(/(^|[.!?]\s+)\*[^*]+\*/g, '$1').replace(/[*_#`]+/g, '').replace(/\s+/g, ' ').trim(); if (t.length > 420) t = t.slice(0, 420).replace(/[^.!?]*$/, '') || t.slice(0, 417) + '…'; return t; };

// The line you type in, and the settings in the pause menu.
// Who is being spoken to: those called by name, everybody, or just the one you are facing.
const ALL = /\b(everyone|everybody|all of you|you all|y.?all|both of you|you both|you two|you three|you guys|guys|folks)\b/i;
const named = (text, name) => { for (const m of text.matchAll(new RegExp(`\\b${name}\\b`, 'gi'))) { const before = text.slice(0, m.index); if (/(^|[.!?,;:\n]\s*|\b(and|hey|hi|hello|ok|okay|then|while|but|so)\s+)$/i.test(before) && !/\b(to|with|about|tell|ask|find|from|for)\s+[^,.!?;]*$/i.test(before)) return m.index; } return -1; };
export const asked = (text, facing, group) => { const L = group.filter(q => q.name && named(text, q.name) >= 0).sort((a, b) => named(text, a.name) - named(text, b.name)); return ALL.test(text) ? [facing, ...group.filter(q => q !== facing)].slice(0, 4) : L.length ? L.slice(0, 4) : [facing]; };
// The part of it meant for this one: from their name up to the next name. "Pixel and Dot, follow me" is for both.
export const part = (text, p, group) => { if (!p.name || named(text, p.name) < 0) return text; const at = group.filter(q => q.name && named(text, q.name) >= 0).map(q => ({ q, i: named(text, q.name) })).sort((a, b) => a.i - b.i); let k = at.findIndex(x => x.q === p); const cut = j => text.slice(at[j].i + at[j].q.name.length, at[j + 1]?.i).replace(/^[\s,:]+|[\s,]+$/g, ''); while (k < at.length - 1 && /^(and|,|&)?$/i.test(cut(k).trim())) k++; return cut(k).replace(/[\s,]+(and|while|but|then)$/i, '') || text; };

export function chatUI(chat, people, player, errands, scene, unlock, back) {
  const $ = id => document.getElementById(id), box = $('say'), line = $('sayline'), form = $('ai'), f = n => form.elements[n]; let stop = null, at = -1e4;      // at: when the box last opened or closed, because the mouse is let go a moment later
  const shut = () => { at = performance.now(); box.hidden = true; line.blur(); player.frozen = false; back(); };
  const open = () => { const T = people.talk; if (!T || T.q || !box.hidden) return false; at = performance.now(); player.keys.clear(); player.frozen = true; box.hidden = false; line.value = ''; line.placeholder = `Say something to ${T.p.name || 'them'}`; T.typing = true; unlock(); line.focus(); return true; };
  const send = async text => {
    const T = people.talk; if (!T) return; T.typing = false; stop?.abort(); const me = stop = new AbortController(), here = () => people.talk === T && !me.signal.aborted;
    const G = group(T), who = asked(text, T.p, G), plans = []; T.group = new Set([...T.group || [], ...who]);
    const meet = p => chat.ties?.heard(p, G.filter(q => q !== p), T.line);
    for (const p of who) { if (!here()) return; if (p !== T.p) { if (plans.length) await new Promise(r => setTimeout(r, 700 + T.line.length * 28)); if (!here()) return; T.p = p; p.talking = true; p.asked ??= new Set(); } const todo = await turn(T, p, text, G, who, me, here); if (!here()) return; plans.push([p, todo || []]); meet(p); for (const q of G) if (q !== p) (q.heard = (q.heard || []).slice(-3)).push(`${q === who[0] || who.includes(q) ? '' : `the visitor said to ${p.name || 'somebody'}: "${text}".`} ${p.name || `the ${p.talkAs.is.toLowerCase()}`} said: "${T.line}"`.trim()); }
    // first the answers, long enough to read, then off they go
    const go = plans.filter(x => x[1].length), l = T.line; if (go.length) setTimeout(() => { if (me.signal.aborted && people.talk === T || people.talk && people.talk !== T && go.some(x => x[0] === people.talk.p)) return; if (people.talk === T) { if (T.typing) return; people.stop(l); } for (const [p, todo] of go) if (!errands.give(p, todo)) p.say(todo[0].k === 'talk' ? 'Hm, I don’t see them around.' : 'Hm, I can’t get there from here.', 4); }, 1100 + l.length * 14);
  };
  // Everybody close enough to be part of it.
  const group = T => errands.everyone.filter(q => q === T.p || q.on && q.g.visible && !q.car && (!q.hidden || q.inn) && !q.crossing && q.errand?.kind !== 'meet' && agency(q) >= TALKS && Math.abs(q.pos.y - player.pos.y) < 1.3 && Math.hypot(q.pos.x - player.pos.x, q.pos.z - player.pos.z) < 5);
  // One person's answer. Gives what they decided to do.
  const turn = async (T, p, text, G, who, me, here) => {
    T.q = [text]; T.wait = Infinity; T.live = true; const mine = part(text, p, G), others = G.filter(q => q !== p).map(q => q.name || `a ${q.talkAs.is.toLowerCase()}`);
    const put = (s, done) => { if (!here()) return; T.q = null; T.idle = 0; T.line = s; T.live = !done; people.speak(); };
    // Words come out at the pace of somebody talking, however fast or unevenly they arrive.
    let full = '', n = 0, run = null, end = null; const flow = (s, last) => { full = s; if (last && matchMedia('(prefers-reduced-motion:reduce)').matches) n = 1e9; run ||= setInterval(() => { if (!here()) { clearInterval(run); end?.(); return; } if (n < full.length) { n = Math.min(full.length, n + 1.25 + Math.max(0, full.length - n - 60) * .03); put(full.slice(0, Math.ceil(n))); } else if (end) { clearInterval(run); end(); } }, 28); return last ? new Promise(r => end = r) : null; };
    const plain = () => { const c = command(mine); if (!c) return { line: chat.written(p, mine), acts: [] }; const can = c[0].k === 'home' || may(p, c[0].k), ok = can && (c[0].k !== 'talk' || errands.whom(c[0].to, p)) && (c[0].k !== 'go' || errands.find(c[0].to, p)), line = ok ? c[1] : can ? c[0].k === 'talk' ? 'I don’t see them around.' : 'I don’t know the way there.' : DECLINE[Math.floor(Math.random() * DECLINE.length)]; chat.note(p, 'user', text); chat.note(p, 'assistant', line); return { line, acts: ok ? [c[0]] : [] }; };
    let A; if (!chat.on || chat.spent || agency(p) < TALKS) { await new Promise(r => setTimeout(r, 700)); if (!here()) return; A = plain(); } else try { A = await chat.say(p, text, scene(p, text) + (others.length ? ` Also standing here and listening: ${others.join(', ')}. ${who.length > 1 ? 'The visitor is speaking to several of you: answer only for yourself, and do only what was asked of you.' : ''}` : ''), errands.places().map(t => t.name), errands.everyone.filter(q => q !== p && q.name && q.on && !q.car).map(q => q.name), s => flow(s), me.signal); } catch { if (!here()) return; A = plain(); }
    if (!here()) return; await flow(A.line, true); if (!here()) return; put(A.line, true); const l = T.line; T.menu(); T.line = l; for (const a of A.acts) { if (a.k === 'wave') p.wave = 1.6; if (a.k === 'remember' && a.to && may(p, a.k)) chat.learn(p, a.to); }
    // first the answer, long enough to read, then off they go
    let todo = A.acts.filter(a => ['follow', 'go', 'talk', 'wait', 'home'].includes(a.k) && (a.k === 'home' || may(p, a.k))); // agreed, but the model forgot to say what to do
    if (!todo.length && chat.on) { const c = command(mine); if (c && (c[0].k === 'home' || may(p, c[0].k)) && !/\b(no|not|nope|nah|cant|wont|dont|sorry|later|busy|rather|another time|pass)\b/i.test(l.replace(/[’']/g, ''))) todo = [c[0]]; }
    return todo;
  };
  for (const e of ['keydown', 'keyup', 'keypress']) { box.addEventListener(e, v => v.stopPropagation()); form.addEventListener(e, v => { if (v.key !== 'Escape') v.stopPropagation(); }); }
  line.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); if (people.talk) people.talk.typing = false; shut(); } });
  box.addEventListener('submit', e => { e.preventDefault(); const t = line.value.trim().slice(0, 300); if (people.talk) people.talk.typing = false; shut(); if (t) send(t); });
  const show = (m, how = '') => { $('aistate').className = how; $('aiused').textContent = chat.on || chat.used.all ? `${chat.used.all}${chat.limit < Infinity ? ` of ${chat.limit}` : ''} requests used this visit` : ''; $('aistate').textContent = m ?? (chat.error ? `Last answer failed: ${chat.error}. Using written lines.` : chat.on ? `On, using ${chat.setup.model}` : 'Off. People answer with their written lines.'); };
  const LEVELS = ['none', 'low', 'medium', 'high'], level = () => { const t = ['None, quickest', 'Low', 'Medium', 'High, slowest'][+f('think').value]; $('thinkis').textContent = t; f('think').setAttribute('aria-valuetext', t); }; f('think').oninput = level;
  const fill = () => { const s = chat.setup || {}; f('url').value = s.url || ''; f('model').value = s.model || ''; f('key').value = s.key || ''; f('think').value = Math.max(0, LEVELS.indexOf(s.think)); level(); f('limit').value = s.limit ?? 200; show(); }; fill(); f('limit').onchange = () => { if (chat.on) { chat.save({ ...chat.setup, limit: f('limit').value }); show(); } }; f('think').onchange = () => { if (chat.on) chat.save({ ...chat.setup, think: LEVELS[+f('think').value] }); };
  // Without a model name: a small, quick chat model from the service's own list.
  const choose = L => { const t = L.filter(m => !/embed|whisper|tts|audio|image|dall|moderation|realtime|transcri|rerank|guard|vision|video|search|codex|instruct/i.test(m)); return t.find(m => /mini|flash|haiku|small|lite|nano|8b|instant/i.test(m)) || t[0] || L[0]; };
  form.addEventListener('submit', async e => {
    e.preventDefault(); const u = f('url').value.trim(), s = { url: u, model: f('model').value.trim(), key: f('key').value.trim(), think: LEVELS[+f('think').value], limit: f('limit').value }; let ok = false; try { const q = new URL(u); ok = q.protocol === 'https:' || q.protocol === 'http:' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(q.hostname); } catch { /* not an address */ } if (!ok) return show('Not connected: enter a full https address, or http://localhost for one on this computer', 'bad');
    show('Connecting…'); let L = null, bad = ''; try { L = await chat.models(s); $('aimodels').replaceChildren(...L.slice(0, 200).map(m => new Option(m, m))); } catch (x) { bad = x.message; }
    if (!s.model) { s.model = L && choose(L) || ''; if (!s.model) return show(`Not connected: ${bad || 'the service lists no models, so type a model name'}.`, 'bad'); f('model').value = s.model; }
    chat.save(s); bad = await chat.test(); if (!bad) return show(`Connected, using ${s.model}. Stand by somebody and press O to chat.${s.think !== 'none' && chat.refused?.has('think' + s.think) ? ' This model does not take the thinking setting, so it answers its usual way.' : ''}`, 'good');
    const near = L?.length && !L.includes(s.model) ? ` The service has no model called ${s.model}; it offers ${L.slice(0, 6).join(', ')}${L.length > 6 ? ' and more' : ''}.` : ''; show(`Not connected: ${bad}.${near} People use their written lines until this works.`, 'bad');
  });
  $('aioff').onclick = () => { chat.clear(); fill(); }; $('paiset').onclick = () => { fill(); $('pause').append($('aiopen')); $('aiopen').open = true; $('paiset').hidden = true; };
  return { open, get at() { return at; }, close() { stop?.abort(); if (!box.hidden) shut(); }, get typing() { return !box.hidden; } };
}
