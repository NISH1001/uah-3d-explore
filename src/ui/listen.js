// Reading along: what people near you are saying to each other. Bubbles show the latest line; this panel shows the whole conversation, while you stand close enough to hear it.
// The mouse is busy looking around, so the arrow keys and the wheel work the panel: left and right choose the conversation, up, down and the wheel scroll.
import { nick } from '../people/nick.js';
const HEAR = 9, LEAVE = 14, FRESH = 120000, call = nick;
export class Listen {
  constructor(ties, player) {
    Object.assign(this, { ties, player, t: 0, on: null }); const $ = q => this.el.querySelector(q); this.el = document.getElementById('listen'); this.tabs = $('.tabs'); this.list = $('ol'); this.tip = $('p.mouse'); this.foot = this.tip.innerHTML; $('.shut').onclick = () => this.shut();
  }
  dist(T) { if (T.ride) return T === this.ride?.() ? 0 : 99; const P = this.player.pos; return Math.min(...T.who.map(q => Math.abs(q.pos.y - P.y) < 2 ? Math.hypot(q.pos.x - P.x, q.pos.z - P.z) : 99)); }
  // How well it fits what you look at: people straight ahead first, then the nearest.
  rank(T) { const P = this.player.pos, h = this.player.yaw; return Math.min(...T.who.map(q => { const x = q.pos.x - P.x, z = q.pos.z - P.z, d = Math.hypot(x, z) || 1; return d * (1.6 - (-Math.sin(h) * x - Math.cos(h) * z) / d); })) + (T.who.some(q => q.thinks || q.errand?.kind === 'meet') ? -6 : 0); }
  near(d = HEAR) { const now = performance.now(), r = this.ride?.(), t = this.ties.talks; return (r ? [...t, r] : t).filter(T => (T.live || T.n > 0 && now - T.at < FRESH) && this.dist(T) < d).sort((a, b) => b.at - a.at).slice(0, 5); }
  get hint() { return !this.on && this.here ? 'L  listen in' : ''; }
  toggle() { if (this.on) return this.shut(); const L = this.near(); if (!L.length) return; this.on = L.reduce((a, b) => this.rank(b) < this.rank(a) ? b : a); this.key = this.top = null; this.el.hidden = false; this.draw(); }
  // The conversation somebody is in, if it can be heard from here.
  of(p) { return this.near().find(T => T.who.includes(p)); }
  open(T) { if (this.on !== T) { this.on = T; this.key = this.top = null; this.el.hidden = false; this.draw(); } }
  shut() { this.on = null; this.el.hidden = true; }
  key_(code) { if (!this.on || this.ride?.()) return false;      // in a car the arrow keys drive
    if (code === 'ArrowLeft' || code === 'ArrowRight') { const L = this.shown, i = L.indexOf(this.on); this.pick(L[(i + (code === 'ArrowRight' ? 1 : L.length - 1)) % L.length]); return true; } if (code === 'ArrowUp' || code === 'ArrowDown') { this.list.scrollTop += code === 'ArrowDown' ? 60 : -60; return true; } return false; }
  wheel(d) { if (this.on) this.list.scrollTop += d; }
  pick(T) { if (T) { this.on = T; this.key = null; this.draw(); this.list.scrollTop = 1e6; } }
  update(dt) { if ((this.t -= dt) > 0) return; this.t = .25; this.here = this.near().length > 0; if (this.on) this.draw(); }
  draw() {
    const L = this.near(LEAVE); if (!L.length) return this.shut(); if (!L.includes(this.on)) { if (this.dist(this.on) < LEAVE) L.push(this.on); else this.on = L[0]; } L.sort((a, b) => this.ties.talks.indexOf(a) - this.ties.talks.indexOf(b)); this.shown = L;
    const T = this.on, busy = T.who.find(q => q.thinks), key = L.map(t => this.ties.talks.indexOf(t) + ':' + t.who.length).join() + '|' + this.ties.talks.indexOf(T) + '|' + T.n + (busy ? '?' : '') + (T.live ? '+' : ''); if (key === this.key) return; const end = this.key === null || this.list.scrollHeight - this.list.scrollTop - this.list.clientHeight < 30; this.key = key; const make = (t, x) => { const e = document.createElement(t); if (x) e.textContent = x; return e; };
    this.tabs.replaceChildren(...L.map(t => { const n = t.ride ? ['In the car'] : [t.room && 'You', ...t.who.map(call)].filter(Boolean), b = make('button', n.length > 3 ? `${n.slice(0, 2).join(', ')} +${n.length - 2}` : n.join(', ')); b.type = 'button'; b.setAttribute('aria-pressed', t === T); b.onclick = () => this.pick(t); return b; })); this.el.classList.toggle('one', L.length < 2); this.tip.innerHTML = this.ride?.() ? '<b>Wheel</b> scroll <b>L</b> close' : this.foot;
    this.list.replaceChildren(...T.lines.map(([w, l]) => { const li = make('li'); li.append(make('b', w + ' '), l); return li; })); if (!busy && !T.n) { const li = make('li', T.ride ? 'Nobody has said anything yet.' : 'They are getting together…'); li.className = 'busy'; this.list.append(li); } if (busy) { const li = make('li', `${call(busy)} is thinking…`); li.className = 'busy'; this.list.append(li); } if (end) this.list.scrollTop = 1e6;
  }
}
