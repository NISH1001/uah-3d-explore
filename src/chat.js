// Free conversation: type anything to the person you are talking with. Answers come from any service that speaks the OpenAI chat completions format,
// with the address, model and key you enter yourself. Without one, or when it fails, people answer with their own written lines.
import { nick } from './nick.js';
import { agency, may, TALKS, ACTS } from './errand.js';
import { planFor } from './agent.js';
import { comes, counter, swap, effortLine, deskLine, hear, heard, tidy as names_, agree, nudge, choose as chosen, small, lost, give, NOT, WELL } from './say.js';
import { MODE } from './loading.js';
import { asks } from './company.js';
const KEEP = 24, WAIT = 20000, SLOW = 60000, LINES = 'uah-chat-lines', SETUP = 'uah-chat-setup', NOTES = 'uah-chat-notes', USED = 'uah-chat-used', PAIR = 6, SHARE = .3, LINE = 25000;      // two people alone: so many lines at most, and only this share of the limit
// Kept in this tab only: survives a reload, gone when the tab closes. Not a cookie, because browsers send cookies along to the website.
const read = k => { try { return JSON.parse(sessionStorage.getItem(k)) || null; } catch { return null; } }, write = (k, v) => { try { v ? sessionStorage.setItem(k, JSON.stringify(v)) : sessionStorage.removeItem(k); } catch { /* storage switched off: just forget it */ } };
const PLAIN = new Set('the a an is are was were do does did you your i me my it its to of in on and or so what how who why that this we they be can could would really for with about at'.split(' '));
const words = s => s.toLowerCase().replace(/[’']/g, '').match(/[a-z0-9]+/g)?.filter(w => !PLAIN.has(w)).map(w => w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w) || [];
const pick_ = a => a[Math.floor(Math.random() * a.length)], LOST = ['Hm, I’m not sure about that one. Ask me something else?', 'Good question. I don’t have a good answer.', 'You’ve lost me there. Try me on something else.'];

const HERE = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname); let relay = false;
// Straight to the service. If it refuses web pages and the game runs on this computer, through the dev server instead (vite.config.js).
// Services that take web pages but whose rules miss the usual key header (some browsers then block it): the same key goes under a name they do allow. Their list of models is closed to pages, so one is named here.
const OPEN = { 'zenmux.ai': { head: 'x-api-key', model: 'mistralai/mistral-5-flash' } }, open_ = url => { try { return !HERE && OPEN[new URL(url).hostname.replace(/^www\./, '')]; } catch { return null; } };
async function call(url, o) {
  const way = open_(url); if (way && o.headers?.Authorization) { const { Authorization: a, ...h } = o.headers; o = { ...o, headers: { ...h, [way.head]: a.replace(/^Bearer /, '') } }; }
  const through = async () => { const r = await fetch('/chat-relay', { ...o, headers: { ...o.headers, 'X-To': url } }); if (!r.headers.get('x-relay')) throw Error('This service blocks requests from web pages. Your local game can get round that: stop your dev server, start it again, and press Connect'); relay = url; return r; };
  if (relay && new URL(relay).origin === new URL(url).origin) return through(); try { return await fetch(url, { ...o, referrerPolicy: 'no-referrer', credentials: 'omit' }); } catch (e) {
    if (!(e instanceof TypeError)) throw e; let there = false; try { await fetch(url, { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(6000) }); there = true; } catch { /* nobody answers */ }
    if (!there) throw Error('Nothing answers at that address. Check the spelling and your internet connection'); if (HERE) return through(); throw Error('The service is there, but it blocks requests from web pages (CORS). Use another service, a relay of your own (tools/relay-worker.js), or run the game on your own computer');
  }
}
const why = async r => { let m = ''; try { const j = JSON.parse(await r.text()); m = j.error?.message || j.message || j.detail || (typeof j.error === 'string' ? j.error : ''); } catch { /* no reason given */ } m = typeof m === 'string' ? m.replace(/\s+/g, ' ').slice(0, 160).replace(/[.\s]+$/, '') : ''; const w = { 401: 'The key was not accepted', 403: 'The key is not allowed to do this', 404: 'Address or model not found', 429: 'Too many requests, or no credit left' }[r.status] || `The service answered with error ${r.status}`; return m ? `${w} (it says: ${m})` : w; };

export class Chat {
  constructor() { this.setup = read(SETUP); this.logs = new Map(Object.entries(read(LINES) || {})); this.loose = new WeakMap(); this.used = read(USED) || { all: 0, pair: 0 }; this.facts = new Map(Object.entries(read(NOTES) || {})); this.error = ''; }
  get on() { return !!(!this.setup?.off && this.setup?.url && this.setup?.model); }
  get limit() { return +(this.setup?.limit ?? 200) || Infinity; }
  // What people may use up among themselves, unasked: part of the limit, and never without end.
  get share() { return Math.min(150, this.limit * SHARE); }
  get spent() { return this.used.all >= this.limit; }
  count(pair) { if (this.spent) throw Error(`You have used all ${this.limit} requests you allowed for this visit`); this.used.all++; if (pair) this.used.pair++; write(USED, this.used); }
  // The key is only ever sent to the address you entered.
  // Tokens, as the service counts them; where it says nothing, about four letters each. Kept per model, because prices differ.
  tally(model, sent, text) {
    let u = null, out = ''; const take = j => { if (j?.usage) u = j.usage; const c = j?.choices?.[0]; out += plain(c?.delta?.content ?? c?.message?.content); }; if (/^\s*\{/.test(text)) try { take(JSON.parse(text)); } catch { /* not an answer */ } else for (const l of text.split('\n')) if (/^data:\s*\{/.test(l)) try { take(JSON.parse(l.slice(5))); } catch { /* cut off */ }
    const B = this.used.by ||= {}, m = B[model] ||= { n: 0, in: 0, out: 0, cost: 0, guess: 0 }, i = u?.prompt_tokens ?? u?.input_tokens, o = u?.completion_tokens ?? u?.output_tokens; m.n++; m.in += i ?? Math.round(sent / 4); m.out += o ?? Math.round(out.length / 4); if (typeof u?.cost === 'number') m.cost += u.cost; if (i == null || o == null) m.guess++; write(USED, this.used); this.onuse?.();
  }
  // Everything used so far in this tab. money: null while no price is known for one of the models.
  get bill() { const P = this.setup?.prices || {}, L = Object.entries(this.used.by || {}).map(([model, m]) => { const p = P[model]; return { model, ...m, money: m.cost || (p ? (m.in * p[0] + m.out * p[1]) / 1e6 : null) }; }); return { list: L, in: L.reduce((n, m) => n + m.in, 0), out: L.reduce((n, m) => n + m.out, 0), guess: L.some(m => m.guess), money: L.length && L.every(m => m.money != null) ? L.reduce((n, m) => n + m.money, 0) : null }; }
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
    return `You are ${nick(p)}, ${p.name ? '' : 'a '}${T.is.toLowerCase()}, a person in a walking game set on a university campus in Huntsville, Alabama. ${other ? `${other} ${scene}` : `You are standing face to face with somebody who came up to talk. ${scene}`} ${other ? '' : met ? 'You have talked before; do not greet them again.' : p.name ? 'You know each other a little.' : 'You have never met.'}

What people here call places, which you know by heart: OKT is Olin B. King Technology Hall, NSSTC is Cramer Hall with the space science people, SSB is the Student Services Building, SWIRLL is the severe weather lab beside NSSTC, the Duck Pond is the lake along Sparkman Drive, Jones is the engineering building, the Cave is the student office in NSSTC.${!other && wanted(p) ? ` The visitor asked you to come: "${p.wanted.text}". ${/face to face/.test(scene) || !/phone/i.test(scene) ? 'That is why you are here with them now.' : ''}` : ''}

How to talk: like a real person in a hallway. Answer exactly what they just said, first thing. One short sentence is usually right, two at most, under 30 words. Use contractions. Have opinions, moods and a dry sense of humor, and be specific rather than polite. Do not recite your background, explain yourself, list things, repeat what they said, offer help like an assistant, or end every answer with a question.

This is how you sound and what is true about you. Learn the voice from it; bring up the facts only when they fit, in new words:
${facts.map(f => '- ' + f).join('\n')}${deskLine(p) ? `\n\n${deskLine(p)}` : ''}${this.rides ? `\n\n${this.rides.brief(p).replace(' with give_ride', '')}${this.rides.of(p) ? ' You drive it all the time, and you can go and pick people up with it. If you ever said that you cannot drive, that was wrong.' : ''}` : ''}${this.own?.facts(p).length ? `\n\nWhat is yours, and who people are to you:\n${this.own.facts(p).map(f => '- ' + f).join('\n')}` : ''}${T.story?.length ? `\n\nYour real work and team, which you know well. Do not make up details about it that are not here:\n${T.story.map(f => '- ' + f).join('\n')}` : ''}${L.length ? `\n\nThis visitor has changed or told you the following. It counts more than anything above, so let it show in how you talk:\n${L.map(f => '- ' + f).join('\n')}` : ''}

Your agency, how much you act on your own will and take on new things, is ${agency(p).toFixed(2)} on a scale from 0 to 1. ${p.para ? 'You like to sit under the old leaning tree above the north parking lot of the NSSTC and meditate, mostly in the morning and the evening, and sometimes on the bench of the old picnic table behind the NSSTC. If somebody talks to you there you open your eyes and answer calmly, in a few words, and stay seated. ' : ''}${agency(p) < ACTS ? 'You are friendly but busy with your own day: chat, but politely turn down going anywhere with the visitor, following them, or becoming somebody else.' : 'You are open to ideas: go along with what the visitor suggests when it suits you, and suggest things yourself.'}
You can really do things in the game. You carry a phone, like everybody here, and it works everywhere, also indoors. People pick up unless they are in a meeting room. When you decide to, end your answer with a tag; it is not shown to the visitor:
${agency(p) < ACTS ? '' : `[[follow]] walk along with the visitor wherever they go
[[go: PLACE]] lead the visitor there, walking together
[[go alone: PLACE]] walk there by yourself; PLACE can be "the visitor" to come to them
[[bring: NAMES]] go and get one or more people, and bring those who agree back to the visitor; "everyone" means all in this room
[[call: NAME and ask or tell them WHAT]] phone somebody who is somewhere else; you tell the visitor afterwards what they said
[[do: TASK]] anything else, above all what takes several steps or an answer to bring back: ask somebody something and report, check who is in a place, sit down, meditate on the ground, dance. Write the task in plain words; you carry it out step by step afterwards and report back
[[talk: NAME about SUBJECT]] walk over to somebody and talk with them, or pass on a message: [[talk: NAME to say WHAT]]. NAME is a person here: ${people.join(', ')}; or a kind of person nearby, such as "student"
`}${this.rides?.of(p) ? `[[do: pick the visitor up with your car and drive them to PLACE]] get your car, come to where they are and take them there; leave out "and drive them to PLACE" when they have not said where
[[do: lend the visitor your car]] when they want to drive it themselves
` : ''}[[wait]] stay where you are for a while
${p.para ? `[[invite]] ask the visitor to come and sit with you under your old tree by the north parking lot and meditate together; they get a choice of yes or no, so ask them, do not assume. Also use it when they ask to join you or to meditate with you
` : ''}[[home]] stop that and return to your own routine
[[wave]] wave
${agency(p) < ACTS ? '' : `[[remember: FACT]] keep something for good, written as a short fact about you or the visitor, such as a new role or personality they give you, a name, a promise
`}You can add several tags, and do them in that order. Say it and add the tag together: without the tag nothing happens. When you agree to something, always add its tag. If something cannot be done in this world, such as ${this.rides?.of(p) ? 'carrying heavy things' : 'driving somebody else’s car'}, say so instead of promising it. Decide for yourself, in character, whether you want to do it. What you are doing at the moment counts: when it matters to you, say no or "in a bit", with your real reason, and add no tag. You are not a servant, and a no is fine. But let yourself be talked round: a good reason, something urgent, a joke that lands or a nice second try can change your mind, and then you say so and add the tag.${p.sought && p.sought.n > 1 ? ` The visitor has now asked you ${p.sought.n} times to come ("${p.sought.text}").` : ''}${agency(p) < ACTS ? '' : ` If the visitor gives you a new role, play along and remember it. PLACE must be one of these, or the name of somebody: ${places.join('; ')}.`}
Always: only spoken words, no stage directions and no emoji. If you do not know something, say so. Never claim facts about real private people, never give out personal details, and turn down hateful or sexual requests politely in character. If somebody sincerely asks whether you are a real person, say you are a character in a game.`;
  }
  async post(messages, stream, signal, pair, more) {
    messages = orderly(messages); const { url, model, key } = this.setup, base = url.trim().replace(/\/+$/, ''), to = /\/chat\/completions$/.test(base) ? base : base + '/chat/completions', head = { 'Content-Type': 'application/json' }; if (key) head.Authorization = `Bearer ${key}`;
    // Services differ in which extras they take: leave out what this one refuses, and remember that.
    const think = this.setup.think || 'none', room = { none: 400, low: 1500, medium: 3000, high: 6000 }[think], no = this.refused ||= new Set(); let r;
    for (let i = 0; i < 5; i++) {
      const extra = { [no.has('max_tokens') ? 'max_completion_tokens' : 'max_tokens']: no.has('small') ? Math.max(room, 4000) : room }; if (!no.has('temperature')) extra.temperature = .8; if (!no.has('think' + think)) extra.reasoning_effort = think; if (stream && !no.has('usage')) extra.stream_options = { include_usage: true };
      this.count(pair); r = await call(to, { method: 'POST', headers: head, signal, body: JSON.stringify({ model, messages, stream, ...extra, ...more }) }); if ((r.status === 429 || r.status >= 500) && i < 2) { await new Promise(w => setTimeout(w, Math.min(5000, (+r.headers.get('retry-after') || 1.5) * 1000))); signal?.throwIfAborted(); continue; } if (r.status !== 400 && r.status !== 422) break;
      const t = await r.clone().text(); if (more?.tools && /tool|function/i.test(t)) { no.add('tools'); throw Error('no tools'); } if (extra.stream_options && /stream_options|include_usage/.test(t)) no.add('usage'); else if (/max_completion_tokens/.test(t) && !no.has('max_tokens')) no.add('max_tokens'); else if (/reason|think|effort/i.test(t) && !no.has('think' + think)) no.add('think' + think); else if (/temperature/i.test(t) && !no.has('temperature')) no.add('temperature'); else if (extra.stream_options) no.add('usage'); else if (!no.has('think' + think)) no.add('think' + think); else if (!no.has('temperature')) no.add('temperature'); else break;
    }
    if (!r.ok) throw Error(await why(r)); { const sent = JSON.stringify(messages).length; let t = ''; const rd = r.clone().body?.getReader(), dec = new TextDecoder(); if (rd) (async () => { try { for (;;) { const { done, value } = await rd.read(); if (done) break; t += dec.decode(value, { stream: true }); } } catch { /* stopped halfway: count what came */ } this.tally(model, sent, t); })(); } return r;
  }
  // The models the service offers, when it says.
  async models({ url, key }) { if (open_(url)) return []; const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { const r = await call(url.trim().replace(/\/+$/, '').replace(/\/chat\/completions$/, '') + '/models', { headers: key ? { Authorization: `Bearer ${key}` } : {}, signal: c.signal }); if (!r.ok) throw Error(await why(r)); return ((await r.json()).data || []).map(m => m.id).filter(m => typeof m === 'string'); } catch (e) { throw e.name === 'AbortError' ? Error('The service took too long') : e instanceof SyntaxError ? Error('That address does not answer in the expected format') : e; } finally { clearTimeout(t); } }
  // Sends one line to a person. Calls show(text) while the answer comes in; resolves to the whole answer, or throws.
  // One decision of somebody who is carrying something out: which tool, and with what. Services without tools are asked to write it down instead.
  async decide(messages, tools, signal, pair) {
    const no = this.refused ||= new Set(), late = () => AbortSignal.any([signal, AbortSignal.timeout((this.setup.think || 'none') === 'none' ? WAIT : SLOW)]);
    if (!no.has('tools')) try {
      const list = Object.entries(tools).map(([name, [description, args]]) => ({ type: 'function', function: { name, description, parameters: { type: 'object', properties: Object.fromEntries(Object.entries(args).map(([k, d]) => [k, { type: 'string', description: d }])) } } })), r = await this.post(messages, false, late(), pair, { tools: list, tool_choice: 'auto' }), m = (await r.json()).choices?.[0]?.message || {}, f = m.tool_calls?.[0]?.function;
      if (f?.name) { let a = f.arguments; try { a = typeof a === 'string' ? JSON.parse(a || '{}') : a || {}; } catch { a = {}; } return { tool: f.name, args: a }; } return written_(plain(m.content), tools);
    } catch (e) { if (signal.aborted || this.spent || no.toolsWork) throw e; if (e.message !== 'no tools' && !/error (4|5)\d\d/.test(e.message)) throw e; no.add('tools'); }
    const text = Object.entries(tools).map(([n, [d, a]]) => `${n}(${Object.entries(a).map(([k, v]) => `${k}: ${v}`).join('; ')}) - ${d}`).join('\n'), [sys, ...rest] = messages, r = await this.post([{ role: 'system', content: `${sys.content}\n\nYour tools:\n${text}\n\nAnswer with nothing but one line of JSON: {"tool": "name", "args": {...}}` }, ...rest], false, late(), pair); return written_(plain((await r.json()).choices?.[0]?.message?.content), tools);
  }
  // Somebody else in the game came over and said something. Gives the answer, and whether they agree to what was asked.
  async reply(q, p, message, scene, signal, phone) {
    const who = nick(p), sys = this.about(q, scene.replace(' A visitor to the campus is talking with you.', ''), [], [], `You are talking with ${who}, ${p.talkAs.is.toLowerCase()}, ${phone ? 'who is calling you on the phone. You are not in the same place' : 'who just came over to you; the visitor sent them'}.`), raw = await this.ask([{ role: 'system', content: `${sys}\n\nThis time use only these tags: if you are asked to come along or to do something and you agree, end with [[yes]]; if you turn it down, end with [[no]].` }, { role: 'user', content: message }], signal), line = tidy(raw), T = tags(raw); return { line, yes: /\[\[?\s*yes/i.test(raw) || !/\[\[?\s*no\b/i.test(raw) && (T.some(t => ['follow', 'go', 'do', 'bring'].includes(t.k)) || agency(q) >= ACTS && !NO.test(line.replace(/[’']/g, ''))) };
  }
  // A whole answer at once. Some models think aloud first and run out of room before they speak: then again, with more room.
  async ask(messages, signal, pair) {
    for (let i = 0; ; i++) { const r = await this.post(messages, false, AbortSignal.any([signal, AbortSignal.timeout((this.setup.think || 'none') === 'none' && !this.refused?.has('small') ? WAIT : SLOW)]), pair), t = plain((await r.json()).choices?.[0]?.message?.content); if (tidy(t) || tags(t).length) return t; if (i || this.refused.has('small')) throw Error('The service sent an empty answer'); this.refused.add('small'); }
  }
  async say(p, text, scene, places, people, show, stop) {
    let said; const say = [{ role: 'system', content: this.about(p, scene, places, people) }, ...this.log(p), { role: 'user', content: said = `${(p.heard || []).length ? `(You also heard: ${p.heard.join(' ')})\n` : ''}${text}` }], late = new AbortController(), wait = (this.setup.think || 'none') === 'none' ? WAIT : SLOW; let timer = setTimeout(() => late.abort(), wait); stop.addEventListener('abort', () => late.abort());
    try {
      const r = await this.post(say, true, late.signal); let out = '';
      if (!/event-stream/.test(r.headers.get('content-type') || '')) out = plain((await r.json()).choices?.[0]?.message?.content);
      else { const rd = r.body.getReader(), dec = new TextDecoder(); let buf = ''; for (;;) { const { done, value } = await rd.read(); buf += done ? '\n' : dec.decode(value, { stream: true }); const L = buf.split('\n'); buf = L.pop(); for (const l of L) { if (!l.startsWith('data:')) continue; const d = l.slice(5).trim(); if (!d || d === '[DONE]') continue; let j; try { j = JSON.parse(d); } catch { continue; } if (j.error) throw Error('The service stopped with an error'); const D = j.choices?.[0]?.delta || {}, c = plain(D.content); if (c || D.reasoning_content || D.reasoning || D.content) { clearTimeout(timer); timer = setTimeout(() => late.abort(), wait); } if (c) { out += c; const v = tidy(out); if (v) show(v); } } if (done) break; } }
      const raw = out, acts = tags(raw); out = tidy(raw) || (acts.length ? 'Okay.' : ''); if (!out) { if (!this.refused.has('small')) { this.refused.add('small'); return this.say(p, text, scene, places, people, show, stop); } throw Error('The service sent an empty answer'); } p.heard = null; this.note(p, 'user', said); this.note(p, 'assistant', out + acts.map(a => ` ${a.tag}`).join('')); this.error = ''; return { line: out, acts };
    } catch (e) { this.error = stop.aborted ? '' : e.name === 'AbortError' ? 'The service took too long' : e instanceof TypeError ? 'Could not reach the service from the browser' : e.message; throw e; } finally { clearTimeout(timer); }
  }
  // People talking with each other, two or more, each from their own head: their own role, memory and view of the conversation. sent: the first one was sent over to the others.
  // Gives what they decided to do afterwards.
  async circle(list, topic, o) { const T = this.ties?.begin(list); try { return await this.circle_(list, topic, o); } finally { if (T) this.ties.end(T); } }
  async circle_(list, topic, { scene, places, people, on, look, sent, own, join }) {
    const said = [], acts = new Map(list.map(p => [p, []])), call = nick, names = L => L.map(q => `${call(q)}, ${q.talkAs.is.toLowerCase()}`).join('; '), rest = ms => new Promise(r => setTimeout(r, ms)), T = p => p.talkAs.topics, lines = () => list.length > 2 ? Math.min(12, 2 + list.length * 2) : PAIR, about = (topic || '').replace(/^(say|to)\s+/, ''); let bye = false, failed = 0; look?.(null, list[0]);
    const script = (() => { const max = 12; if (!about && !sent && list.length > 2) return pick_(ROUND); const x = a => typeof a === 'string' ? a : a.say, L = []; if (about) L.push(sent ? `Hey ${list[1].name || 'there'}, I was asked to talk to you about ${about}.` : `So, ${about}. What do you think?`, pick_(['Oh? I haven’t thought about it much.', 'Good question, actually.', 'I have opinions. Not good ones.'])); for (let i = L.length; i < max; i += 2) { const q = pick_(T(list[(i + 1) % list.length])); L.push(q[0], x(q[1])); } return L; })();
    for (let i = 0; i < lines() && !bye; i++) {
      if (i > 1) join?.(); if (!on()) break; const max = lines(), last = said.at(-1), since = q => { const k = said.findLastIndex(l => l[0] === q); return k < 0 ? -9 + list.indexOf(q) : k; };
      // whoever was just called by name answers; otherwise the one who has been quiet longest
      const p = !last ? list[0] : list.find(q => q !== last[0] && q.name && new RegExp(`\\b${q.name}\\b`).test(last[1])) || list.filter(q => q !== last[0]).sort((a, b) => since(a) - since(b))[0], O = list.filter(q => q !== p); let line = ''; if (!acts.has(p)) acts.set(p, []); const live = this.on && !this.spent && agency(p) >= TALKS && failed < 2 && (!own || this.used.pair < this.share);
      if (live) { p.thinks = true; try {
        const why = own ? `Nobody asked you to: you are simply talking.${last && since(p) < -1 ? ' You just joined them.' : ''}` : sent ? p === list[0] ? `The visitor sent you over${topic ? `, to talk ${/^(say|ask|tell|come|go)\b/.test(topic) ? 'to them: ' : 'about '}${topic}` : ' for a chat'}. Get to that right away.` : `${call(list[0])} just came over to you.` : `The visitor asked you to talk with each other${about ? ` about: ${about}` : ''}, and stands by to listen.`;
        const who = `You are talking with ${names(O)}, not with the visitor. ${why} Speak to them, not to the visitor. Respond to what was just said, stay on the subject, and add something of your own: an opinion, a doubt, an example, a question, or a plan to do something together.${i > max - 3 ? ' Bring the conversation to an end now.' : ''}`, msgs = [{ role: 'system', content: this.about(p, scene(p, about), places, people, who) }];
        msgs.push({ role: 'user', content: said.length ? '' : `(You start. Say your first line to ${call(O[0])}.)` }); for (const [q, t] of said) msgs.push({ role: q === p ? 'assistant' : 'user', content: q === p ? t : list.length > 2 ? `${call(q)}: ${t}` : t }); if (msgs.at(-1).role === 'assistant') msgs.push({ role: 'user', content: '(Go on.)' });
        const c = new AbortController(), t0 = performance.now(), t = setInterval(() => { if (!on() || performance.now() - t0 > LINE) c.abort(); }, 500); let raw; try { raw = await this.ask(msgs, c.signal, own); } finally { clearInterval(t); }
        line = tidy(raw).replace(new RegExp(`^${call(p)}\\s*:\\s*`, 'i'), ''); for (const x of tags(raw)) { if (x.k === 'remember' && x.to && may(p, x.k)) this.learn(p, x.to); else if (x.k === 'wave') p.wave = 1.6; else if (!['remember', 'talk', 'do', 'bring', 'wait'].includes(x.k)) acts.get(p).push(x); }
      } catch (e) { if (on()) { failed++; this.oops(e); } } p.thinks = false; }
      if (!on()) break; line ||= script[i];      // no answer from the service: they go on with what is written
      if (!line) break;
      look?.(p, said.length ? said.at(-1)[0] === p ? O[0] : said.at(-1)[0] : O[0]); said.push([p, line]); const ms = 1500 + line.length * 55; for (const o of O) if (o.bubble) o.talk = Math.min(o.talk, .3); p.say(line, ms / 1000 + .4); this.ties?.heard(p, O, line); await rest(ms); if (live && i > 2 && list.length < 3 && /\b(bye|see you|see ya|take care|catch you|later)\b/i.test(line)) bye = true;
    }
    if (said.length > 1 && about) for (const p of list) this.learn(p, `You talked with ${list.filter(q => q !== p).map(call).join(' and ')} about ${about}${own ? '' : ', as the visitor asked'}.`); return { acts, said };
  }
  // What came of a talk, in the words of one who was there.
  async sumup(p, sys, text, signal) { return tidy(await this.ask([{ role: 'system', content: sys }, { role: 'user', content: `You just had this conversation:\n${text}\n\nNow you are back with the visitor who asked for it. Tell them in one or two spoken sentences what came of it. Only what was really said.` }], signal)); }
  // Said one thing, but it turned out differently.
  amend(p, line) { const l = this.log(p).at(-1); if (l?.role === 'assistant') l.content = line; }
  // What went wrong with the service, for the log and for whoever is playing.
  oops(e) { if (this.error = e.name === 'AbortError' || e.name === 'TimeoutError' ? 'The service took too long' : e instanceof TypeError ? 'Could not reach the service from the browser' : e.message) this.tell?.(this.error); }
  // Without a service: the written answer that fits best.
  written(p, text, sure) {
    const w = words(text), T = p.talkAs; let best = null, m = 0; if (/^\s*(hi|hey|hello|yo|good (morning|evening|afternoon))\b/i.test(text) && w.length < 3) return T.hi[Math.floor(Math.random() * T.hi.length)];
    const dig = L => { for (const [q, a] of L) { const say = typeof a === 'string' ? a : a.say, Q = words(q), A = words(say), s = w.reduce((n, v) => n + (Q.includes(v) ? 1 : A.includes(v) ? .6 : 0), 0) / Math.sqrt(w.length || 1); if (s > m) { m = s; best = say; } if (a.ask) dig(a.ask); } }; dig(T.topics);
    if (sure && m < .55) return null; const out = m >= .55 ? best : LOST[Math.floor(Math.random() * LOST.length)]; this.note(p, 'user', text); this.note(p, 'assistant', out); return out;
  }
  async test() { const c = new AbortController(), t = setTimeout(() => c.abort(), SLOW); try { const r = await this.post([{ role: 'user', content: 'Say hello in three words.' }], false, c.signal), j = await r.json(); if (!j.choices?.length) throw Error('That address does not answer in the expected format'); return ''; } catch (e) { return e.name === 'AbortError' ? 'The service took too long' : e instanceof TypeError ? 'Could not reach the service' : e instanceof SyntaxError ? 'That address does not answer in the expected format' : e.message; } finally { clearTimeout(t); } }
}
// Some services send an answer in pieces, thoughts and words apart: only the words count.
const plain = c => typeof c === 'string' ? c : Array.isArray(c) ? c.filter(x => x.type === 'text' || x.type === 'output_text').map(x => x.text || '').join('') : '';
// Small talk for three and more, when nobody writes it live.
const ROUND = [
  ['Is anybody else hungry?', 'I am always hungry.', 'I had lunch an hour ago. So, yes.', 'Kitchen, then?', 'Give me five minutes.'],
  ['Did the build pass?', 'Which one?', 'That is not a comforting answer.', 'It passed on my machine.', 'Then we ship your machine.'],
  ['Who moved the good chair?', 'Define good.', 'The one that does not squeak.', 'They all squeak.', 'Mine squeaks in tune.'],
  ['Are we meeting now, or is this the meeting?', 'I think this is the meeting.', 'Then who is taking notes?', 'Not me.', 'Good meeting, everybody.'],
  ['Has anyone been outside today?', 'I saw it through a window.', 'The turtles were out.', 'The turtles have a better schedule than we do.', 'We could walk to the pond later.'],
  ['What is everyone working on?', 'A plot. Still.', 'I am waiting for a job to finish.', 'So, nothing.', 'Waiting is a skill.'],
];
// Many models insist on turns: one from each side at a time, starting with the other side.
const orderly = L => { const out = []; for (const m of L) { const l = out.at(-1); if (m.role !== 'system' && !m.content) continue; if (l && l.role === m.role && m.role !== 'system') l.content += `\n${m.content}`; else if (m.role === 'assistant' && (!l || l.role === 'system')) out.push({ role: 'user', content: '(Earlier, you said this.)' }, { ...m }); else out.push({ ...m }); } return out; };
const NO = /\b(no|not|nope|nah|cant|wont|dont|sorry|later|busy|rather|another time|pass)\b/i;
const written_ = (raw, tools) => { const t = raw.replace(/<think>[\s\S]*?(<\/think>|$)/g, ''), a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a >= 0 && b > a) try { const j = JSON.parse(t.slice(a, b + 1)), n = j.tool || j.name; if (tools[n]) return { tool: n, args: j.args || j.arguments || {} }; } catch { /* just words */ } return { text: tidy(t) }; };
const tags = s => [...s.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').matchAll(/\[\[?\s*(follow|go alone|go|bring|do|call|phone|talk|wait|home|wave|remember|invite)\s*(?::\s*([^\]]*))?\]\]?/gi)].map(m => { const k = m[1].toLowerCase(), v = (m[2] || '').trim(); if (k === 'call' || k === 'phone') { const to = `call ${v}`, w = planFor(to); return { tag: `[[${k}: ${v}]]`, k: 'do', to, goal: to, plan: w?.steps }; } return { tag: `[[${k}${v ? ': ' + v : ''}]]`, k: k === 'go alone' ? 'go' : k, alone: k === 'go alone', to: v }; });
const tidy = s => { let t = s.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').replace(/\[[^\]]*(\]\]?|$)/g, '').replace(/(^|[.!?]\s+)\*[^*]+\*/g, '$1').replace(/[*_#`]+/g, '').replace(/\s+/g, ' ').trim(); if (t.length > 420) t = t.slice(0, 420).replace(/[^.!?]*$/, '') || t.slice(0, 417) + '…'; return t; };

// The line you type in, and the settings in the pause menu.
// Who is being spoken to: those called by name, everybody, or just the one you are facing.
const ALL = /\b(everyone|everybody|all of you|you all|y.?all|both of you|you both|you two|you three|you guys|guys|folks)\b/i;
const named = (text, name) => { for (const m of text.matchAll(new RegExp(`\\b${name}\\b`, 'gi'))) { const before = text.slice(0, m.index); if (/(^|[.!?,;:\n]\s*|\b(and|hey|hi|hello|ok|okay|then|while|but|so)\s+)$/i.test(before) && !/\b(to|with|about|tell|ask|find|from|for)\s+[^,.!?;]*$/i.test(before)) return m.index; } return -1; };
export const asked = (text, facing, group) => { const L = group.filter(q => q.name && named(text, q.name) >= 0).sort((a, b) => named(text, a.name) - named(text, b.name)), two = /\b(you two|both of you|you both)\b/i.test(text) ? 2 : /\byou three\b/i.test(text) ? 3 : 5, near = q => Math.hypot(q.pos.x - facing.pos.x, q.pos.z - facing.pos.z); return ALL.test(text) && !ABOUT.test(text) ? [facing, ...group.filter(q => q !== facing).sort((a, b) => near(a) - near(b))].slice(0, two) : L.length ? L.slice(0, 5) : [facing]; };
// "Bring everybody here" is said about them, not to them.
const ABOUT = /\b(bring|get|fetch|grab|gather|call|tell|ask|invite|find|to|with|does|did|is|has|about|for) (me )?(everyone|everybody|all of (you|them)|the guys|folks)\b/i;
// The part of it meant for this one: from their name up to the next name. "Pixel and Dot, follow me" is for both.
export const part = (text, p, group) => { if (!p.name || named(text, p.name) < 0) return text; const at = group.filter(q => q.name && named(text, q.name) >= 0).map(q => ({ q, i: named(text, q.name) })).sort((a, b) => a.i - b.i); let k = at.findIndex(x => x.q === p); const cut = j => text.slice(at[j].i + at[j].q.name.length, at[j + 1]?.i).replace(/^[\s,:]+|[\s,]+$/g, ''); while (k < at.length - 1 && /^(and|,|&)?$/i.test(cut(k).trim())) k++; return cut(k).replace(/[\s,]+(and|while|but|then)$/i, '') || text; };

// A plain request: the simple ones as they are, everything else as a plan.
const wish = (t, p) => p?.para && asks(t) ? [{ k: 'invite' }, 'Sure. There’s room. There’s always room.'] : heard(t, p);

// "Atlas, talk to Helm about fossils", "you two, discuss lunch": who is to talk with each other, and about what. Null when it is not that.
const BACK = /[\s,.;]*\b(and |then |and then )*(please )?(get back to me|report back( to me)?|come (back|find me)( to me| and find me)?|let me know|tell me|update me)\b.*$/i;
export const together = (text_, facing, group, wide = []) => {
  const report = BACK.test(text_) && !/^\s*(get back|report|come|let me|tell me)/i.test(text_), text = report ? text_.replace(BACK, '') : text_, far = wide.filter(q => q !== facing && q.name && new RegExp(`\\b${q.name}\\b`, 'i').test(text)); if (far.length > 1) group = [...new Set([...group, ...far])];
  if (/^\s*(did|have|has|had|do|does|were|was|are|is|what|why|when|who|how)\b/i.test(text) || !/\b(talk|speak|chat|discuss|debate|argue|converse|conversation|discussion)\b/i.test(text)) return null;
  const [, head, topic = ''] = text.match(/^(.*?)(?:\b(?:about|regarding|discuss|debate|on the topic of)\s+(.+))?$/is) || [], in_ = group.filter(q => q.name && new RegExp(`\\b${q.name}\\b`, 'i').test(head || text)), ask = asked(text, facing, group), all = ALL.test(text) || /\b(each other|one another|among(st)? yourselves|together)\b/i.test(text), names = in_.length ? in_ : all ? ask : [];
  if (/\b(talk|speak|chat) (to|with) (me|us)\b/i.test(text)) return null; let L = in_.length > 1 && !in_.includes(facing) && /\b(talk|speak|chat|discuss\b.*|debate\b.*) (to|with) (?!each|one )/i.test(text) ? [facing, ...in_] : all && !in_.length ? ask : in_.length > 1 ? in_ : in_.length ? [facing, ...in_] : names; L = [...new Set(L)]; if (all && L.length < 2) L = [facing, ...group.filter(q => q !== facing)].slice(0, 5); return L.length > 1 ? { report, list: L.slice(0, 5), topic: L.reduce((t, q) => q.name ? t.replace(new RegExp(`\\s+(with|and) ${q.name}\\b`, 'gi'), '') : t, topic).replace(/\b(with each other|to each other|together|please)\b/gi, '').replace(/[\s.?!]+$/, '').trim() } : null;
};

// Asked to come to wherever you are; stays in mind on the way.
const SEEK = /\b(?:come|walk|ride|run|drive|get|head) (?:over |back |up |down )?(?:to me|here|over|where i am|and (?:see|meet|find|get) me)\b|\b(?:meet|join|find|see) me\b|\bcan(?:.?t| ?not) (?:see|find) you\b|\bcome (?:see|meet|find) me\b/i;
export const wanted = (p, s = 600) => p.wanted && performance.now() - p.wanted.t < s * 1000 ? p.wanted : null;
// A no with a reason is a no, not a misunderstanding about what is possible here.
const REASON = /\b(?:busy|meeting|middle of|right now|just now|at the moment|later|class|deadline|meditat\w*|finish\w*|working|rather|don.?t (?:want|feel)|not (?:now|yet|today)|another time|talking (?:to|with)|minutes?|hour|far|car|scooter|ride|walk|instead|come (?:to me|here|over)|tired|lunch|charging)\b/i;
const COME = /\bcome (?:over )?(?:to me|here|over here|and (?:meet|see|find) me|(?:meet|see|find) me)\b|\b(?:can|could|will|would) you come\b(?! with)|\bmeet me (?:here|at)\b/i;
const MAIN = ['invite', 'follow', 'go', 'talk', 'bring', 'do', 'wait', 'home'], CANT = /\b(can.?t|cannot|unable|not able|impossible|no way to|(don.?t|do not) have (a|my|any) (phone|number|way|signal)|no (phone|signal|reception))\b/i;
export function chatUI(chat, people, player, errands, scene, unlock, back, company, acts) {
  const $ = id => document.getElementById(id), box = $('say'), line = $('sayline'), form = $('ai'), f = n => form.elements[n]; let stop = null, at = -1e4;      // at: when the box last opened or closed, because the mouse is let go a moment later
  const shut = () => { at = performance.now(); box.hidden = true; line.blur(); player.frozen = false; back(); };
  const open = () => { const T = people.talk; if (!T || T.q || !box.hidden) return false; at = performance.now(); player.keys.clear(); player.frozen = true; box.hidden = false; line.value = ''; line.placeholder = `Say something to ${T.p.name || 'them'}`; T.typing = true; unlock(); line.focus(); return true; };
  const send = async said => {
    const text = names_(said), T = people.talk; if (!T) return; if (acts?.now?.said) acts.close(true); T.typing = false; stop?.abort(); const me = stop = new AbortController(), here = () => people.talk === T && !me.signal.aborted;
    const G = group(T), who = asked(text, T.p, G), plans = []; T.group = new Set([...T.group || [], ...who]);
    chat.ties?.keep(null, [T.p], text, T); if (T.offer) { const y = company?.heard(text); if (y !== null && y !== undefined) { chat.note(T.p, 'user', text); return company.answer(y); } }
    const J = together(text, T.p, G, errands.everyone.filter(q => q.on && !q.car && Math.abs(q.pos.y - player.pos.y) < 1.3 && Math.hypot(q.pos.x - player.pos.x, q.pos.z - player.pos.z) < 22)); if (J) { const L = J.list.filter(q => may(q, 'talk')); if (L.length > 1) { for (const q of J.list) { chat.note(q, 'user', text); chat.note(q, 'assistant', 'Sure.'); } people.stop(pick_(J.report ? ['Sure, I’ll get back to you.', 'Okay. I’ll come and find you.'] : ['Sure.', 'Okay, let’s hear it.', 'Alright.'])); setTimeout(() => J.report ? errands.agents.run(L[0], text, { plan: [['discuss_with', { list: L.slice(1), topic: J.topic }], ['finish', { tell_visitor: true }]] }) : errands.discuss(L, J.topic), 900); return; } }
    const meet = p => { chat.ties?.heard(p, G.filter(q => q !== p), T.line, true); chat.ties?.keep(p, G.filter(q => q !== p), T.line, T); };
    for (const p of who) { if (!here()) return; if (p !== T.p) { if (plans.length) await new Promise(r => setTimeout(r, 700 + T.line.length * 28)); if (!here()) return; T.p = p; p.talking = true; p.asked ??= new Set(); } const todo = await turn(T, p, text, G, who, me, here); if (!here()) return; plans.push([p, todo || []]); meet(p); for (const q of G) if (q !== p) (q.heard = (q.heard || []).slice(-3)).push(`${q === who[0] || who.includes(q) ? '' : `the visitor said to ${p.name || 'somebody'}: "${text}".`} ${p.name || `the ${p.talkAs.is.toLowerCase()}`} said: "${T.line}"`.trim()); }
    // first the answers, long enough to read, then off they go
    // sitting under the tree together: if the visitor asked for it that was their yes, otherwise they get the choice
    const inv = plans.find(x => x[1].some(a => a.k === 'invite')); if (inv && company) { inv[1].splice(0); T.p = inv[0]; if (asks(text)) { const t0 = T.line; setTimeout(() => { if (people.talk === T && !T.typing) company.begin(inv[0]); }, 700 + t0.length * 14); return; } company.invite(T); }
    const go = plans.filter(x => x[1].length), l = T.line; if (go.length) setTimeout(() => { if (me.signal.aborted && people.talk === T || people.talk && people.talk !== T && go.some(x => x[0] === people.talk.p)) return; if (people.talk === T) { if (T.typing) return; people.stop(l); } for (const [p, todo] of go) if (!give(p, todo)) p.say(todo[0].k === 'talk' ? 'Hm, I don’t see them around.' : 'Hm, I can’t get there from here.', 4); }, 1100 + l.length * 14);
  };
  // Everybody close enough to be part of it.
  const group = T => errands.everyone.filter(q => q === T.p || q.on && q.g.visible && !q.car && (!q.hidden || q.inn) && !q.crossing && q.errand?.kind !== 'meet' && agency(q) >= TALKS && Math.abs(q.pos.y - player.pos.y) < 1.3 && Math.hypot(q.pos.x - player.pos.x, q.pos.z - player.pos.z) < 5);
  // One person's answer. Gives what they decided to do.
  // What somebody answers, in person or on the phone: from the service, or written.
  // By themselves: src/say.js understands it, asks back, or knows the answer; then what was written for them; and if all of that fails they say so and offer something.
  const local = (p, text, phone) => {
    if (p.para && asks(text)) return { line: 'Sure. There’s room. There’s always room.', acts: [{ k: 'invite' }] }; const L = p.picks && performance.now() - p.picks.at < 12e4 ? p.picks : null, c = L && chosen(L, text); p.picks = null; if (c?.[1] === 'never mind') return { line: pick_(['Okay.', 'Alright.', 'No problem.']), acts: [] };
    const old = nudge(p, text), G = old || hear(c ? c[1] : text, p, { phone }), H = !G?.steps && !G?.answer && COME.test(text) && !/\b(?:don.?t|do not|never)\b/i.test(text) ? { steps: [['come', {}]], yes: pick_(['Okay, on my way to you.', 'Sure, stay there. I’m coming.']), sig: 'come', order: { k: 'do', goal: 'come to the visitor', to: 'the visitor', plan: [['come', {}]] } } : G, ask = (line, L) => { if (L?.length) { p.picks = L; L.at = performance.now(); } return { line, acts: [], pick: L }; };
    if (swap(p, c ? c[1] : text)) { p.offer = p.want = null; return { line: pick_(['Great, I’ll wait here.', 'Perfect. I’m not going anywhere.', 'Thanks! See you in a bit.']), acts: [{ k: 'do', goal: 'wait for the visitor', to: 'wait', plan: [['stay', { secs: 420 }]], agreed: true }] }; }
    if (H?.steps) { const had = p.want?.sig === H.sig && p.want.n >= 0; if (!agree(p, H, c ? c[1] : text)) { if (comes(H)) { const r = counter(p); return ask(r.line, r.pick); } } else return { line: (had ? pick_(WELL) : '') + (H.yes || 'Okay.'), acts: [{ ...H.order, agreed: true }] }; return { line: pick_(NOT), acts: [] }; }
    if (H?.ask) return ask(H.ask, H.pick); if (H?.answer) return ask(H.answer, H.pick); const s = small(text); if (s) return { line: s, acts: [] }; const w = chat.written(p, text, true); if (w) return { line: w, acts: [], noted: true }; const l = lost(p); return ask(l.line, l.pick);
  };
  // The choices that come with a question of theirs. Typing an answer works as well.
  const offer = (T, p, L) => { if (!acts || !L?.length || people.talk !== T) return; acts.open({ title: 'Your answer', said: true, at: { x: p.pos.x, y: p.pos.y + 1.2, z: p.pos.z }, r: .45, actions: [...L.map(c => ({ label: c[0], run: () => { if (people.talk === T) { T.typing = false; send(c[1] === 'never mind' ? 'never mind' : c[1]); p.picks = c[1] === 'never mind' ? p.picks : null; } } })), { label: document.body.classList.contains('touch') ? 'Say something else' : 'Say something else (Enter)', run: () => open() }] }); };
  const mind = async (p, text, mine, sees, flow, signal, here, phone) => { text = names_(text); mine = names_(mine); if (SEEK.test(mine)) { const o = p.sought && performance.now() - p.sought.t < 3e5 ? p.sought.n : 0; p.sought = { t: performance.now(), text: mine.slice(0, 160), n: o + 1 }; } else if (/\b(?:go (?:to|back|home)|never ?mind|forget it|no need|stay there|do not come|don.?t come)\b/i.test(mine)) p.wanted = p.sought = null;
    const plain = () => { const o = local(p, mine, phone); o.local = true; if (!o.noted) { chat.note(p, 'user', text); chat.note(p, 'assistant', o.line); } return o; };
    const w_ = wish(mine, p), able = w_ && w_[0].k !== 'home' && may(p, w_[0].k) ? w_ : null; const seats = hear(mine, p, { phone, dry: true })?.car; let A; if (seats || !chat.on || chat.spent || agency(p) < TALKS) { await new Promise(r => setTimeout(r, 700)); if (!here()) return; A = plain(); } else try { A = await chat.say(p, text, sees + (SEEK.test(mine) || p.sought && performance.now() - p.sought.t < 24e4 ? effortLine(p) : '') + (able ? ` What the visitor asks now ("${mine.slice(0, 160)}") is something you can really do here, whatever you said before. If you are willing, say so and add the tag for it. If not, say you do not feel like it, never that you are unable to.` : ''), errands.places().map(t => t.name), errands.everyone.filter(q => q !== p && q.name && q.on && !q.car).map(q => q.name), flow, signal); if (able && !A.acts.some(a => MAIN.includes(a.k)) && CANT.test(A.line) && !REASON.test(A.line)) { A.line = able[1]; A.acts = [able[0]]; chat.amend(p, A.line); } } catch (e) { if (!here()) return; if (!chat.spent) chat.oops(e); else chat.tell?.(`All ${chat.limit} requests of this visit are used`); A = plain(); }
    return here() ? A : null;
  };
  // What they are going to do about it.
  const plans_ = (p, A, mine, l) => {
    let todo = A.acts.filter(a => ['follow', 'go', 'talk', 'bring', 'do', 'wait', 'home', ...(p.para ? ['invite'] : [])].includes(a.k) && (a.agreed || a.k === 'home' || may(p, a.k))); // agreed, but the model forgot to say what to do
    if (!todo.length && chat.on && !A.local) { const c = wish(mine, p); if (c && (c[0].k === 'home' || may(p, c[0].k)) && !NO.test(l.replace(/[’']/g, ''))) todo = [c[0]]; } for (const a of todo) { a.goal ||= mine; if (a.k === 'do' && a.to && !a.plan && planFor(mine) === null) a.goal = `${mine}" (you said you would: ${a.to}) "`; }
    // they said they would come to you, by way of a place: you are who they look for, not its front door
    if (todo.length && p.sought && performance.now() - p.sought.t < 24e4) { p.wanted = { t: performance.now(), text: p.sought.text }; p.sought = null; }      // only once they have said yes
    if (wanted(p, 240)) todo = todo.map(a => { const w = a.k === 'go' ? a.to : a.k === 'do' && !a.plan?.some(([k]) => !['go_to', 'meet'].includes(k)) && !/\b(?:bring|get|ask|call|then|with)\b/i.test(a.to || '') ? (a.to || '').match(/^(?:go|walk|head|ride|come|run|hurry|meet)\b.*?\b(?:to|at|near|by)\s+(?:the\s+)?(.+)$/i)?.[1] : null, t = w && errands.find(w, p), P = player.pos; return t && (t.who === player || Math.hypot(t.x - P.x, t.z - P.z) < 90) && Math.hypot(p.pos.x - P.x, p.pos.z - P.z) > 5 ? { ...a, k: 'do', to: 'come to the visitor', goal: 'come to the visitor', plan: [['come', {}]] } : a; });
    return todo;
  };
  const turn = async (T, p, text, G, who, me, here) => {
    T.q = [text]; T.wait = Infinity; T.live = true; const mine = part(text, p, G), others = G.filter(q => q !== p).map(q => q.name || `a ${q.talkAs.is.toLowerCase()}`);
    const put = (s, done) => { if (!here()) return; T.q = null; T.idle = 0; T.line = s; T.live = !done; people.speak(); };
    // Words come out at the pace of somebody talking, however fast or unevenly they arrive.
    let full = '', n = 0, run = null, end = null; const flow = (s, last) => { full = s; if (last && matchMedia('(prefers-reduced-motion:reduce)').matches) n = 1e9; run ||= setInterval(() => { if (!here()) { clearInterval(run); end?.(); return; } if (n < full.length) { n = Math.min(full.length, n + 1.25 + Math.max(0, full.length - n - 60) * .03); put(full.slice(0, Math.ceil(n))); } else if (end) { clearInterval(run); end(); } }, 28); return last ? new Promise(r => end = r) : null; };
    const A = await mind(p, text, mine, scene(p, text) + (others.length ? ` Also standing here and listening: ${others.join(', ')}. ${who.length > 1 ? 'The visitor is speaking to several of you: answer only for yourself, and do only what was asked of you.' : ''}` : ''), s => flow(s), me.signal, here);
    if (!here()) return; await flow(A.line, true); if (!here()) return; put(A.line, true); const l = T.line; T.menu(); T.line = l; if (A.pick && who.length < 2) offer(T, p, A.pick); for (const a of A.acts) { if (a.k === 'wave') p.wave = 1.6; if (a.k === 'remember' && a.to && may(p, a.k)) chat.learn(p, a.to); }
    // first the answer, long enough to read, then off they go
    return plans_(p, A, mine, l);
  };
  for (const e of ['keydown', 'keyup', 'keypress']) { box.addEventListener(e, v => v.stopPropagation()); form.addEventListener(e, v => { if (v.key !== 'Escape') v.stopPropagation(); }); }
  line.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); if (people.talk) people.talk.typing = false; shut(); } });
  box.addEventListener('submit', e => { e.preventDefault(); const t = line.value.trim().slice(0, 300); if (people.talk) people.talk.typing = false; shut(); if (t) send(t); });
  // What it has cost so far: requests, tokens, and money once a price is given.
  const big = n => n.toLocaleString('en-US'), cash = n => n && n < .01 ? 'under $0.01' : `$${n.toFixed(2)}`;
  const used = () => { const B = chat.bill, e = $('aiused'); if (!chat.on && !chat.used.all) { e.replaceChildren(); return; } const rows = [`Requests: ${chat.used.all}${chat.limit < Infinity ? ` of ${chat.limit}` : ''}`, `Tokens: ${B.guess ? 'about ' : ''}${big(B.in + B.out)} (${big(B.in)} sent, ${big(B.out)} answered)`, `Cost: ${B.money != null ? `${B.guess ? 'about ' : ''}${cash(B.money)}` : 'enter the price under More settings'}`, ...(B.list.length > 1 ? B.list.map(m => `${m.model}: ${big(m.in + m.out)} tokens${m.money != null ? `, ${cash(m.money)}` : ''}`) : [])]; e.replaceChildren(...rows.map(t => { const d = document.createElement('span'); d.textContent = t; return d; })); };
  chat.onuse = used; const price = () => { const p = chat.setup?.prices?.[f('model').value.trim()]; f('pin').value = p ? p[0] : ''; f('pout').value = p ? p[1] : ''; }, setPrice = () => { if (!chat.setup) return; const m = f('model').value.trim() || chat.setup.model, a = f('pin').value, b = f('pout').value, P = { ...chat.setup.prices }; if (a === '' && b === '') delete P[m]; else P[m] = [Math.max(0, +a || 0), Math.max(0, +b || 0)]; const no = chat.refused; chat.save({ ...chat.setup, prices: P }); chat.refused = no; used(); }; f('pin').onchange = f('pout').onchange = setPrice;
  const show = (m, how = '') => { $('aistate').className = how; used(); $('aistate').textContent = m ?? (chat.error ? `Last answer failed: ${chat.error}. Using written lines.` : chat.on ? `On, using ${chat.setup.model}` : 'Not connected yet. Until then people use their written lines.'); };
  const LEVELS = ['none', 'low', 'medium', 'high'], level = () => { const t = ['None, quickest', 'Low', 'Medium', 'High, slowest'][+f('think').value]; $('thinkis').textContent = t; f('think').setAttribute('aria-valuetext', t); }; f('think').oninput = level;
  // The switch: off keeps what you entered, so that turning it on again is one click.
  const mode = on => { $('mode').checked = on; form.hidden = !on; $('modeis').textContent = MODE[+on]; };
  $('mode').onchange = () => { const on = $('mode').checked; if (chat.setup) chat.save({ ...chat.setup, off: !on }); mode(on); show(); };
  const fill = () => { const s = chat.setup || {}; f('url').value = s.url || ''; f('model').value = s.model || ''; f('key').value = s.key || ''; f('think').value = Math.max(0, LEVELS.indexOf(s.think)); level(); f('limit').value = s.limit ?? 200; price(); show(); }; if (chat.setup) fill(); else { level(); show(); } mode(chat.setup ? !chat.setup.off : $('mode').checked); f('limit').onchange = () => { if (chat.on) { chat.save({ ...chat.setup, limit: f('limit').value }); show(); } }; f('think').onchange = () => { if (chat.on) chat.save({ ...chat.setup, think: LEVELS[+f('think').value] }); };
  // Without a model name: a small, quick chat model from the service's own list.
  const choose = L => { const t = L.filter(m => !/embed|whisper|tts|audio|image|dall|moderation|realtime|transcri|rerank|guard|vision|video|search|codex|instruct/i.test(m)); return t.find(m => /mini|flash|haiku|small|lite|nano|8b|instant/i.test(m)) || t[0] || L[0]; };
  // Every model of the service to pick from; picking one while connected uses it at once.
  let turn_ = null; const pick = $('aipick'), list = L => { pick.replaceChildren(new Option('Choose from the list…', ''), ...L.slice(0, 300).map(m => new Option(m, m))); pick.hidden = !L.length; pick.value = L.includes(f('model').value) ? f('model').value : ''; };
  pick.onchange = () => { if (!pick.value) return; f('model').value = pick.value; price(); form.requestSubmit(); }; f('model').onchange = () => { if (chat.on && f('model').value.trim() && f('model').value.trim() !== chat.setup.model) form.requestSubmit(); };
  const lists = () => { if (chat.on && pick.options.length < 2) chat.models(chat.setup).then(list, () => {}); };
  form.addEventListener('submit', async e => {
    e.preventDefault(); const u = f('url').value.trim(), s = { url: u, model: f('model').value.trim(), key: f('key').value.trim(), think: LEVELS[+f('think').value], limit: f('limit').value, prices: { ...chat.setup?.prices } }; if (s.model && f('pin').value !== '' && !s.prices[s.model]) s.prices[s.model] = [+f('pin').value || 0, +f('pout').value || 0]; let ok = false; try { const q = new URL(u); ok = q.protocol === 'https:' || q.protocol === 'http:' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(q.hostname); } catch { /* not an address */ } if (!ok) return show('Not connected: enter a full https address, or http://localhost for one on this computer', 'bad');
    // Changing it while playing: everybody keeps their memory, and when the new one does not answer, the one that worked stays.
    const old = chat.on ? { ...chat.setup } : null, me = turn_ = {}, back = () => { if (!old) return ''; chat.save(old); f('model').value = old.model; f('url').value = old.url; f('key').value = old.key || ''; return ` Still using ${old.model}.`; };
    show(old && old.model !== s.model && s.model ? `Trying ${s.model}…` : 'Connecting…'); let L = null, bad = ''; try { L = await chat.models(s); if (me === turn_) list(L); } catch (x) { bad = x.message; } if (me !== turn_) return;
    if (!s.model) { s.model = L && choose(L) || open_(s.url)?.model || ''; if (!s.model) return show(`Not connected: ${bad || 'the service lists no models, so type a model name'}.${back()}`, 'bad'); f('model').value = s.model; }
    const trial = new Chat(); trial.setup = s; trial.used = chat.used; bad = await trial.test(); if (me !== turn_) return; if (!bad) { chat.save(s); chat.refused = trial.refused; price(); return show(`Connected, using ${s.model}. ${document.body.classList.contains('touch') ? 'Stand by somebody and tap the talk button.' : 'Stand by somebody and press O to chat.'}${s.think !== 'none' && chat.refused?.has('think' + s.think) ? ' This model does not take the thinking setting, so it answers its usual way.' : ''}`, 'good'); }
    const near = L?.length && !L.includes(s.model) ? ` The service has no model called ${s.model}; it offers ${L.slice(0, 6).join(', ')}${L.length > 6 ? ' and more' : ''}.` : ''; const kept = back(); show(`${kept ? `${s.model} did not work` : 'Not connected'}: ${bad}.${near}${kept || ' People use their written lines until this works.'}`, 'bad');
  });
  form.onsubmit = null; if (form.dataset.wait) { delete form.dataset.wait; setTimeout(() => form.requestSubmit()); }
  $('aioff').onclick = () => { chat.clear(); fill(); show('Forgotten: the key, the address and all conversations.'); }; $('paiset').onclick = () => { fill(); $('pause').append($('agents')); $('paiset').hidden = true; lists(); };
  const answer = async (p, text, { show, signal, here }) => { const A = await mind(p, text, text, scene(p, text).replace(' A visitor to the campus is talking with you.', ' The visitor is calling you on the phone. You are not in the same place, so you cannot see each other.'), show, signal, here, true); if (!A) return null; for (const a of A.acts) if (a.k === 'remember' && a.to && may(p, a.k)) chat.learn(p, a.to); return { line: A.line, pick: A.pick, todo: plans_(p, A, text, A.line).map(a => a.k === 'invite' ? { k: 'do', goal: 'meditate', to: 'meditate', plan: [['meditate', {}]] } : a) }; };
  return { answer, open, settings() { $('paiset').hidden || $('paiset').click(); fill(); if (chat.on) mode(true); lists(); pick.value = pick.querySelector(`option[value="${CSS.escape(f('model').value)}"]`) ? f('model').value : ''; $('agents').scrollIntoView({ block: 'nearest' }); }, get at() { return at; }, close() { stop?.abort(); if (acts?.now?.said) acts.close(); if (!box.hidden) shut(); }, get typing() { return !box.hidden; } };
}
