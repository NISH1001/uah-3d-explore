// What you can do with whatever is in front of you. One sensible choice: O does it at once. Several: O opens a small list beside it, with the usual one marked, so O again takes it.
// A thing joins in with acts.add(p => ({ title, at: { x, y, z }, actions: [{ label, run, when }] })), or null when it is out of reach of p, the player's position. `when` may hide a choice; `r` is how far away its middle still counts, `top` where its middle is drawn, `first` lets a small thing win from a big one next to it.
// `hint` is what the line on screen says after O, `note` a message instead of it. `who`: a person. `lead`: comes before people unless you clearly look at them. `info` gives lines to read above the list. An action with `more` gives { title, actions } of a further list.
import { touch } from './lite.js';
import * as THREE from 'three';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }, v = new THREE.Vector3();
export class Actions {
  constructor(o) {
    Object.assign(this, o); this.list = []; this.best = null; this.at = -1e4; this.pick = 0; this.t = 0; this.trail = []; this.el = document.getElementById('choose'); this.top = this.el.querySelector('.info'); this.rows = this.el.querySelector('.rows');
    addEventListener('keydown', e => {
      if (!this.on || e.metaKey || e.ctrlKey || (this.now.self ? this.busy?.() : this.idle?.())) return; const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1], step = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 1, ArrowLeft: -1 }[e.code];
      if (n) { if (!e.repeat) this.choose(n - 1); } else if ((e.code === 'ArrowLeft' || e.code === 'Backspace') && this.trail.length) this.up(); else if (step) { this.mark(this.pick + step); this.moved = true; } else if (e.code === 'Enter' || e.code === 'KeyO') { if (!e.repeat) this.choose(e.code === 'Enter' && this.now.said && !this.moved ? this.now.actions.length - 1 : this.pick); } else if (e.code === 'Escape') this.close(); else return; e.preventDefault(); e.stopImmediatePropagation();
    }, true);
    this.el.querySelector('.shut').onclick = () => this.close(); this.el.querySelector('.back').onclick = () => this.up();
  }
  get on() { return !this.el.hidden; }
  add(f) { this.list.push(f); }
  // Which way you would have to turn to look at it, 0 to pi.
  off(o) { o = o.pos || o; const P = this.player, a = Math.atan2(P.pos.x - o.x, P.pos.z - o.z) - P.yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); }
  find() {
    let b = null, q = null, m = 1e9; if (this.idle?.()) return this.best = null; const P = this.player.pos;
    for (const f of this.list) { const o = f(P); if (!o || this.player.seat && !o.who && !o.seated) continue; const L = o.actions.filter(a => !a.when || a.when()); if (!L.length) continue; if (o.who) { q = { ...o, actions: L }; continue; } const d = Math.hypot(o.at.x - P.x, o.at.z - P.z), off = d < .8 ? 0 : this.off(o.at); if (off > 1.5) continue; const n = d + off * 1.5 - (o.first || 0); if (n < m) { m = n; b = { ...o, actions: L }; } }
    // With a person within reach as well: a thing comes first only if you clearly look at it and not at them.
    if (q && b) { const o = this.off(b.at), w = this.off(q.at); if (b.lead ? !(w < .7 && w + .3 < o) : o < .7 && o + .3 < w) q = null; } return this.best = q || b;
  }
  get hint() { const b = this.best; if (!b || this.on || b.seated && !touch) return ''; return b.note || 'O  ' + (b.hint || b.actions.length > 1 ? b.hint || b.title.toLowerCase() : b.actions[0].label.replace(/^./, c => c.toLowerCase())); }
  use() { const b = this.find(); if (!b) return false; if (b.actions.length > 1) this.open(b); else b.actions[0].run(); return true; }
  open(b, trail = []) {
    this.moved = false;      // with a question of theirs, Enter is for typing until a row has been picked with the arrows
    b.actions = b.actions.filter(a => !a.when || a.when()); this.trail = trail; this.el.querySelector('.back').hidden = !trail.length; this.now = b; this.from = this.player.pos.clone(); this.at = performance.now(); this.el.querySelector('h2').textContent = b.title; this.el.classList.toggle('me', !!b.info); this.top.hidden = !b.info; this.top.replaceChildren(...b.info?.() || []); this.tick = 1.5;
    this.rows.replaceChildren(...b.actions.map((a, i) => { const e = el('button'); e.type = 'button'; e.append(el('b', 'mouse', i < 9 ? i + 1 : ''), a.label); e.onclick = () => this.choose(i); e.onpointermove = e => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY) && this.pick !== i) this.mark(i, true); }; return e; }));
    this.el.hidden = false; document.body.classList.add('choosing'); this.mark(0); this.rows.scrollTop = 0; if (!trail.length) this.spot = null; this.place(); this.unlock?.();
  }
  up() { const b = this.trail.at(-1); if (b) this.open(b, this.trail.slice(0, -1)); }
  mark(i, still) { const L = [...this.rows.children]; this.pick = (i + L.length) % L.length; L.forEach((e, k) => e.classList.toggle('on', k === this.pick)); if (!still) L[this.pick]?.scrollIntoView({ block: 'nearest' }); }
  choose(i) { const b = this.now, a = b?.actions[i]; if (!a) return; if (a.more) return this.open({ ...b, ...a.more() }, [...this.trail, b]); this.close(true); a.run(); if (!this.on) this.back?.(); }
  close(still) { if (!this.on) return; this.at = performance.now(); this.el.hidden = true; this.now = null; document.body.classList.remove('choosing'); this.find(); if (!still) this.back?.(); }
  // Beside the thing, on the side with more room; on a narrow screen along the bottom edge.
  place() {
    if (innerWidth < 640) { this.el.style.transform = ''; return; } const c = this.camera, p = this.now.top || this.now.at, W = this.el.offsetWidth, H = this.el.offsetHeight; v.set(p.x, p.y, p.z).project(c); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight, d = Math.max(1.5, c.position.distanceTo(p)), half = Math.min(innerWidth * .3, (this.now.r || .5) * innerHeight * .8 / d) + 20;
    const side = this.spot ||= x + half + W < innerWidth - 20 ? 1 : x - half - W > 20 ? -1 : 2, X = side === 2 ? (x > innerWidth / 2 ? 24 : innerWidth - W - 24) : side > 0 ? x + half : x - half - W; this.el.style.transform = `translate(${Math.round(Math.max(20, Math.min(innerWidth - W - 20, X)))}px,${Math.round(innerHeight < 480 ? Math.max(8, Math.min(innerHeight - H - 8, y - H / 2)) : Math.max(70, Math.min(innerHeight - H - 130, y - H / 2)))}px)`;
  }
  update(dt) {
    if ((this.t -= dt) < 0) { this.t = .14; if (!this.on) this.find(); }
    if (!this.on) return; const P = this.player.pos; const i = this.player.input(); if (this.now.self ? (i.f || i.s) && !this.player.wheel || !this.player.wheel && Math.hypot(P.x - this.from.x, P.z - this.from.z) > 12 : Math.hypot(P.x - this.from.x, P.z - this.from.z) > 1.3) return this.close(); if (this.now.self || this.now.said ? this.busy?.() : this.idle?.()) return this.close(); if (this.now.info && (this.tick -= dt) < 0) { this.tick = 1.5; const L = this.now.info(), t = L.map(e => e.textContent).join(); if (t !== [...this.top.children].map(e => e.textContent).join()) this.top.replaceChildren(...L); } this.place();
  }
}
