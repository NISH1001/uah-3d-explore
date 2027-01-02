import { nick } from './nick.js';
import * as THREE from 'three';

// Speech over people's heads while you talk with them: their words in one bubble, yours in another, one at a time.
const V = new THREE.Vector3();
export class Bubble {
  constructor(el) { this.el = el; [this.who, this.text] = el.children; this.key = null; this.busy = document.getElementById('busy'); }
  // Small moving dots over whoever is busy: them while they think of an answer, you while you type.
  dots(talk, player, camera, main) {
    const el = this.busy, them = !!(talk?.q && talk.live), me = !!talk?.typing && player.third; if (el.hidden === (them || me)) el.hidden = !(them || me); if (!them && !me) return; const cls = them ? '' : 'mine'; if (el.className !== cls || !el.firstChild.textContent !== !them) { el.className = cls; el.firstChild.textContent = them ? 'thinking' : ''; }
    const p = them ? talk.p.pos : player.pos; V.set(p.x, p.y + (me ? 1.86 : (talk.p.name ? 2.02 : talk.p.top || 1.9) - (talk.p.errand?.low || (talk.p.inn?.s || 0) * .42)), p.z).project(camera); if (V.z >= 1) { el.hidden = true; return; }
    const w = el.offsetWidth, h = el.offsetHeight, x = Math.max(8, Math.min(innerWidth - w - 8, (V.x + 1) / 2 * innerWidth - w / 2)); let y = Math.max(8, (1 - V.y) / 2 * innerHeight - h - 12);
    if (main && x < main[0] + main[2] + 6 && x + w > main[0] - 6 && y < main[1] + main[3] + 10 && y + h > main[1] - 6) y = main[1] - h - 8 > 8 ? main[1] - h - 8 : main[1] + main[3] + 14; el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;      // never on top of the words
  }
  update(talk, player, camera) {
    if (!talk) this.dots(null); if (!talk) { if (this.key) { this.el.hidden = true; this.key = null; } return; }
    const mine = !!talk.q, line = mine ? talk.q[0] : talk.line, key = mine + line; if (key !== this.key) { this.key = key; this.el.hidden = false; this.el.className = mine ? 'mine' : ''; this.who.textContent = mine ? '' : talk.p.nameless ? talk.p.talkAs.is : `${nick(talk.p)}, ${talk.p.talkAs.is}`; this.text.textContent = line; if (mine || !talk.live || !this.live) { this.el.style.animation = 'none'; this.el.offsetWidth; this.el.style.animation = ''; } this.live = talk.live; }
    const W = innerWidth, H = innerHeight, w = this.el.offsetWidth, h = this.el.offsetHeight; let x = W / 2, y = H * .8, tail = !mine || player.third;
    if (tail) { const p = mine ? player.pos : talk.p.pos; V.set(p.x, p.y + (mine ? 1.86 : (talk.p.name ? 2.02 : talk.p.top || 1.9) - (talk.p.errand?.low || (talk.p.inn?.s || 0) * .42)), p.z).project(camera); if (V.z < 1) { x = (V.x + 1) / 2 * W; y = (1 - V.y) / 2 * H; } else tail = false; }
    const X = Math.max(w / 2 + 10, Math.min(W - w / 2 - 10, x)), Y = Math.max(h + 12, Math.min(H * .86, y - 12)); this.el.style.transform = `translate(${(X - w / 2).toFixed(1)}px,${(Y - h).toFixed(1)}px)`; this.el.style.setProperty('--x', `${Math.max(20, Math.min(w - 20, x - X + w / 2)).toFixed(1)}px`); this.el.classList.toggle('flat', !tail); this.dots(talk, player, camera, [X - w / 2, Y - h, w, h]);
  }
}
