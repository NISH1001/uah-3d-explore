// The start screen when you have been here before: go on where you were, or start fresh. And while you play, where you are and what time of day it is goes into the record (src/core/store.js).
// Continue: you, the time of day and your friends' memories come back. The world itself, cars and passers-by, begins its day as always.
import { store } from './store.js';
import { toYou } from '../people/toyou.js';
const $ = id => document.getElementById(id), and = L => L.length < 2 ? L[0] || '' : `${L.slice(0, -1).join(', ')} and ${L.at(-1)}`, ago = ms => { const m = ms / 6e4, n = (k, w) => `${k} ${w}${k > 1 ? 's' : ''} ago`; return m < 2 ? 'just now' : m < 60 ? n(Math.round(m), 'minute') : m < 1440 ? n(Math.round(m / 60), 'hour') : n(Math.round(m / 1440), 'day'); };
export class LastVisit {
  // o: player, terrain, brains, chat, landing(x, z), where(): name of the place, clock: { get, set }, begin(), busy(): in a car, on a chair, in the lift
  constructor(o) {
    Object.assign(this, o, { picked: false, at: null }); store.before(() => this.keep()); document.querySelector('#at select').addEventListener('change', () => this.picked = true); $('seekat')?.addEventListener('input', () => this.picked = true); $('go').onclick = () => this.fresh(); $('again').onclick = () => this.go_on(); const L = store.last; if (!L) return;
    $('again').hidden = false; $('go').textContent = 'Start fresh'; $('go').className = 'second'; const owes = Array.isArray(L.owes) ? L.owes : [], n = Object.values(L.lines || {}).filter(l => l?.length).length, P = owes.slice(0, 2).filter(o => o?.who && o.words).map(o => `${o.who} promised to ${toYou(String(o.words).replace(/\byour\b/g, 'their')).slice(0, 90)}.`);
    $('lasttime').textContent = [`Last time, ${ago(Date.now() - (L.at || Date.now()))}: ${L.you.name || 'on campus'}.`, n ? `${n === 1 ? 'One person remembers' : `${n} people remember`} talking with you.` : '', ...P].filter(Boolean).join(' '); $('lasttime').hidden = false; $('again').focus({ preventScroll: true });
  }
  keep() {
    if (this.quiet?.()) return;      // while a private room is open, nothing is noted
    const P = this.player, q = P.pos, s = this.busy(); if (s !== 'lift' && !P.swim) { const y = Math.abs(q.y - this.terrain.floorAt(q.x, q.z)) > .25; if (!s || !this.at) this.at = { x: +q.x.toFixed(2), z: +q.z.toFixed(2), ...!s && y ? { y: +q.y.toFixed(2) } : {}, h: +P.yaw.toFixed(3), name: this.where() }; else this.at = { x: +q.x.toFixed(2), z: +q.z.toFixed(2), h: +P.yaw.toFixed(3), name: this.where(), beside: true }; }
    if (this.at) store.set('you', this.at); store.set('clock', this.clock.get());
  }
  go_on() {
    const L = store.last, Y = L?.you; if (Y && !this.picked && Number.isFinite(Y.x) && Number.isFinite(Y.z) && this.terrain.inside(Y.x, Y.z, 5)) { const b = Y.beside ? this.landing(Y.x, Y.z) : [Y.x, Y.z]; if (b) { this.player.place(b[0], b[1], +Y.h || 0); if (Number.isFinite(Y.y) && !Y.beside) this.player.level(Y.y); } }
    if (L?.clock) this.clock.set(L.clock); this.brains.resume(L?.owes); this.begin(true);
  }
  // Gone is gone, so with something to lose it takes a second press.
  fresh() { if (store.last && !this.sure) { this.sure = true; $('go').textContent = 'Really forget everything?'; clearTimeout(this.t); this.t = setTimeout(() => { this.sure = false; $('go').textContent = 'Start fresh'; }, 5000); return; } if (store.last) this.chat.fresh(); clearTimeout(this.t); this.begin(false); }
}
