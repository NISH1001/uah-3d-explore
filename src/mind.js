// What somebody has in mind: what they are doing, what was said with you and with others, what they keep, whom they know, and what the chat service is told about them.
// Nothing is stored here: it reads src/chat.js, src/ties.js, src/aware.js and src/errand.js.
import { nick } from './nick.js';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }, call = nick, big = s => s[0].toUpperCase() + s.slice(1), and = L => L.length < 2 ? L[0] || '' : `${L.slice(0, -1).join(', ')} and ${L.at(-1)}`;
// Written for the person themselves ("on your way back"): turned round for you, who read it.
const about = s => s.replace(/\bthe visitor asked you\b/g, '@ asked them').replace(/\byour\b/g, 'their').replace(/\byou\b/g, 'they').replace(/\bthe visitor\b/g, 'you').replace('@', 'you'), plain = s => s.replace(/\s*\[\[[^\]]*\]\]/g, '').trim(), ago = ms => { const m = Math.round(ms / 60000); return m < 1 ? 'just now' : m === 1 ? 'a minute ago' : `${m} minutes ago`; };
export { about, plain, call, and };
export class Mind {
  // o: errands, aware, ties, chat, player, scene(p), unlock, back
  constructor(o) {
    Object.assign(this, o); this.at = -1e4; this.t = 0; this.el = document.getElementById('mind'); this.body = this.el.querySelector('div'); this.pick = this.el.querySelector('select'); this.pick.onchange = () => { this.p = this.list[+this.pick.value]; this.draw(true); this.body.focus(); }; this.el.querySelector('.shut').onclick = () => this.close();
    addEventListener('keydown', e => { if (!this.on) return; if (e.code === 'Escape') { e.preventDefault(); this.close(); } e.stopImmediatePropagation(); }, true); addEventListener('pointerdown', e => { if (this.on && !this.el.contains(e.target)) { e.stopPropagation(); e.preventDefault(); this.close(); } }, true);
  }
  get on() { return !this.el.hidden; }
  open(p = null) {
    if (this.on) return; const named = this.errands.everyone.filter(q => q.name && q.on).sort((a, b) => a.name.localeCompare(b.name)); this.list = p && !named.includes(p) ? [p, ...named] : named; this.p = p || named[0]; if (!this.p) return; this.pick.replaceChildren(...this.list.map((q, i) => new Option(big(call(q)), i))); this.pick.value = this.list.indexOf(this.p);
    this.at = performance.now(); this.player.keys.clear(); this.player.frozen = true; this.el.hidden = false; this.unlock(); this.draw(true); this.body.focus({ preventScroll: true });
  }
  close() { if (!this.on) return; this.at = performance.now(); this.el.hidden = true; document.activeElement?.blur?.(); this.player.frozen = false; this.back(); }
  update(dt) { if (this.on && (this.t -= dt) < 0) this.draw(); }
  now(p) { const w = this.aware.of(p).name.replace(/the (?=\S+’s )/, ''), T = this.errands.agents.tasks.get(p), d = p.car && p.hidden ? 'driving' : about(this.errands.doing(p)); return `${big(d)}, ${w}.${T?.log.length ? ` So far: ${about(T.log.map(l => l.text).join(' ')).slice(0, 300)}` : ''}${p.thinks ? ' Thinking right now.' : ''}`; }
  draw(fresh) {
    this.t = 1.5; const { p, chat, ties } = this, who = big(call(p)), out = [], sec = (title, ...rows) => { const s = el('section'); s.append(el('h3', '', title), ...rows); out.push(s); }, none = t => el('p', 'none', t), line = (w, t) => { const e = el('p', 'line'); e.append(el('b', '', w + ' '), t); return e; };
    sec('Right now', el('p', '', this.now(p)));
    const mine = chat.log(p).map(m => { const t = plain(m.content.replace(/^\(You also heard:[\s\S]*?\)\n/, '')); return /^\([\s\S]*\)$/.test(t) ? none(about(t.slice(1, -1).replace(/\bThe visitor\b/g, 'You'))) : t && line(m.role === 'user' ? 'You' : who, t); }).filter(Boolean), asked = [...p.asked || []]; sec('With you', ...(mine.length ? mine : asked.length ? asked.map(t => line('You', t)) : [none('You have not talked yet.')]));
    const talks = ties.talks.filter(T => !T.room && T.n && T.who.includes(p)).slice(-8).reverse(), had = new Set(talks.flatMap(T => T.who)), old = ties.known(p).filter(q => !had.has(q)).map(q => [q, ties.get(p, q)]).filter(([, t]) => t?.last.length);
    sec('With others', ...(talks.length || old.length ? [...talks.map(T => { const d = el('details'); d.open = T === talks[0]; d.append(el('summary', '', `${big(and(T.who.filter(q => q !== p).map(call)))}, ${ago(performance.now() - T.at)}`), ...T.lines.map(([w, l]) => line(big(w), l))); return d; }), ...old.map(([q, t]) => { const d = el('details'); d.append(el('summary', '', `${big(call(q))}, earlier`), ...t.last.map(([w, l]) => line(big(w), l))); return d; })] : [none('No conversations with others so far.')]));
    if (p.talkAs.story?.length) sec('Their work', none('Written for the person: “you” is themselves.'), ...p.talkAs.story.map(f => el('p', '', f)));
    const own = chat.own?.facts(p) || []; if (own.length) sec('Theirs, and their people', none('“You” is themselves.'), ...own.map(f => el('p', '', f)));
    const facts = chat.learned(p); sec('What they remember', ...(facts.length ? [none('Their own notes: “you” is themselves.'), ...facts.map(f => el('p', '', f))] : [none('Nothing special yet. In agent mode they keep what matters to them.')]));
    const know = ties.known(p), seen = this.aware.seen.get(p), strangers = know.filter(q => !q.name).length, far = know.filter(q => q.name && !seen?.has(q)).map(q => q.name); sec('Who they know', ...(know.length ? [...know.filter(q => q.name && seen?.has(q)).map(q => { const m = seen.get(q); return line(q.name, `last seen ${m.name}, ${ago((this.aware.now - m.t) * 1000)}`); }), ...(far.length ? [line(seen?.size ? 'Also' : '', `${and(far)}, not seen today`)] : [])] : [none('Nobody by name.')]), ...(strangers ? [none(`And ${strangers} ${strangers > 1 ? 'people' : 'person'} without a name.`)] : []));
    if (chat.on) { const d = el('details'); d.append(el('summary', '', 'Everything the model is told before it answers'), el('pre', '', chat.about(p, this.scene(p), this.errands.places().map(t => t.name), this.errands.everyone.filter(q => q !== p && q.name && q.on && !q.car).map(q => q.name)) + (p.heard?.length ? `\n\nAlso heard: ${p.heard.join(' ')}` : ''))); sec('Agent mode', none('This, and then your conversation above.'), d); }
    const key = out.map(s => s.textContent).join('\n'); if (!fresh && key === this.key) return; const open = fresh ? [] : [...this.body.querySelectorAll('details')].map(d => d.open), top = fresh ? 0 : this.body.scrollTop; this.key = key; this.body.replaceChildren(el('p', 'is', p.name ? p.talkAs.is : `${nick(p)}, ${p.talkAs.is.toLowerCase()}`), ...out); const D = [...this.body.querySelectorAll('details')]; if (open.length === D.length) D.forEach((d, i) => d.open = open[i]); this.body.scrollTop = top;
  }
}
