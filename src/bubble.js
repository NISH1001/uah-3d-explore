import * as THREE from 'three';

// Speech over people's heads while you talk with them: their words in one bubble, yours in another, one at a time.
const V = new THREE.Vector3();
export class Bubble {
  constructor(el) { this.el = el; [this.who, this.text] = el.children; this.key = null; }
  update(talk, player, camera) {
    if (!talk) { if (this.key) { this.el.hidden = true; this.key = null; } return; }
    const mine = !!talk.q, line = mine ? talk.q[0] : talk.line, key = mine + line; if (key !== this.key) { this.key = key; this.el.hidden = false; this.el.className = mine ? 'mine' : ''; this.who.textContent = mine ? '' : [talk.p.name, talk.p.talkAs.is].filter(Boolean).join(', '); this.text.textContent = line; this.el.style.animation = 'none'; this.el.offsetWidth; this.el.style.animation = ''; }
    const W = innerWidth, H = innerHeight, w = this.el.offsetWidth, h = this.el.offsetHeight; let x = W / 2, y = H * .8, tail = !mine || player.third;
    if (tail) { const p = mine ? player.pos : talk.p.pos; V.set(p.x, p.y + (mine ? 1.86 : (talk.p.name ? 2.02 : talk.p.top || 1.9) - (talk.p.inn?.s || 0) * .42), p.z).project(camera); if (V.z < 1) { x = (V.x + 1) / 2 * W; y = (1 - V.y) / 2 * H; } else tail = false; }
    const X = Math.max(w / 2 + 10, Math.min(W - w / 2 - 10, x)), Y = Math.max(h + 12, Math.min(H * .86, y - 12)); this.el.style.transform = `translate(${(X - w / 2).toFixed(1)}px,${(Y - h).toFixed(1)}px)`; this.el.style.setProperty('--x', `${Math.max(20, Math.min(w - 20, x - X + w / 2)).toFixed(1)}px`); this.el.classList.toggle('flat', !tail);
  }
}
