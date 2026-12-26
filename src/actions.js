// What you can do with the thing in front of you. One sensible choice: O does it at once. Several: O opens a small list beside it, for keys, mouse and touch.
// A thing joins in with acts.add(p => ({ title, at: { x, y, z }, actions: [{ label, run, when }] })), or null when it is out of reach of p, the player's position. `when` may hide a choice; `r` is how far away its middle still counts, `top` where its middle is drawn.
import * as THREE from 'three';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }, v = new THREE.Vector3();
export class Actions {
  constructor(o) {
    Object.assign(this, o); this.list = []; this.best = null; this.at = -1e4; this.pick = 0; this.t = 0; this.el = document.getElementById('choose'); this.rows = this.el.querySelector('div');
    addEventListener('keydown', e => {
      if (!this.on || e.metaKey || e.ctrlKey || this.idle?.()) return; const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1], step = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 1, ArrowLeft: -1 }[e.code];
      if (n) { if (!e.repeat) this.choose(n - 1); } else if (step) this.mark(this.pick + step); else if (e.code === 'Enter' || e.code === 'KeyO') { if (!e.repeat) this.choose(this.pick); } else if (e.code === 'Escape') this.close(); else return; e.preventDefault(); e.stopImmediatePropagation();
    }, true);
    this.el.querySelector('.shut').onclick = () => this.close();
  }
  get on() { return !this.el.hidden; }
  add(f) { this.list.push(f); }
  // Which way you would have to turn to look at it, 0 to pi.
  off(o) { o = o.pos || o; const P = this.player, a = Math.atan2(P.pos.x - o.x, P.pos.z - o.z) - P.yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); }
  find() {
    let b = null, m = 1e9; if (this.idle?.()) return this.best = null; const P = this.player.pos;
    for (const f of this.list) { const o = f(P); if (!o) continue; const L = o.actions.filter(a => !a.when || a.when()); if (!L.length) continue; const d = Math.hypot(o.at.x - P.x, o.at.z - P.z), off = d < .8 ? 0 : this.off(o.at); if (off > 1.5) continue; if (d + off < m) { m = d + off; b = { ...o, actions: L }; } } return this.best = b;
  }
  // With somebody or a door within reach as well: the thing comes first only if you clearly look at it and not at them.
  leads(...others) { const b = this.best; if (!b || !others.some(Boolean)) return false; const o = this.off(b.at); return others.every(q => !q || o < .7 && o + .3 < this.off(q)); }
  get hint() { const b = this.best; if (!b || this.on) return ''; return 'O  ' + (b.actions.length > 1 ? b.hint || b.title.toLowerCase() : b.actions[0].label.toLowerCase()); }
  use() { const b = this.find(); if (!b) return false; if (b.actions.length > 1) this.open(b); else b.actions[0].run(); return true; }
  open(b) {
    this.now = b; this.from = this.player.pos.clone(); this.at = performance.now(); this.el.querySelector('h2').textContent = b.title;
    this.rows.replaceChildren(...b.actions.slice(0, 5).map((a, i) => { const e = el('button'); e.type = 'button'; e.append(el('b', 'mouse', i + 1), a.label); e.onclick = () => this.choose(i); e.onpointerenter = () => this.mark(i); return e; }));
    this.el.hidden = false; document.body.classList.add('choosing'); this.mark(0); this.spot = null; this.place(); this.unlock?.();
  }
  mark(i) { const L = [...this.rows.children]; this.pick = (i + L.length) % L.length; L.forEach((e, k) => e.classList.toggle('on', k === this.pick)); }
  choose(i) { const a = this.now?.actions[i]; if (!a || i > 4) return; this.close(); a.run(); }
  close() { if (!this.on) return; this.at = performance.now(); this.el.hidden = true; this.now = null; document.body.classList.remove('choosing'); this.find(); this.back?.(); }
  // Beside the thing, on the side with more room; on a narrow screen along the bottom edge.
  place() {
    if (innerWidth < 640) { this.el.style.transform = ''; return; } const c = this.camera, p = this.now.top || this.now.at, W = this.el.offsetWidth, H = this.el.offsetHeight; v.set(p.x, p.y, p.z).project(c); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight, d = Math.max(1.5, c.position.distanceTo(p)), half = Math.min(innerWidth * .3, (this.now.r || .5) * innerHeight * .8 / d) + 20;
    const side = this.spot ||= x + half + W < innerWidth - 20 ? 1 : x - half - W > 20 ? -1 : 2, X = side === 2 ? (x > innerWidth / 2 ? 24 : innerWidth - W - 24) : side > 0 ? x + half : x - half - W; this.el.style.transform = `translate(${Math.round(Math.max(20, Math.min(innerWidth - W - 20, X)))}px,${Math.round(Math.max(70, Math.min(innerHeight - H - 130, y - H / 2)))}px)`;
  }
  update(dt) {
    if ((this.t -= dt) < 0) { this.t = .14; if (!this.on) this.find(); }
    if (!this.on) return; const P = this.player.pos; if (Math.hypot(P.x - this.from.x, P.z - this.from.z) > 1.3 || this.idle?.()) return this.close(); this.place();
  }
}
