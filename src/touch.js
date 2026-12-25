// Left thumb: a stick that appears where you touch. Anywhere else: drag to look. Works with both at once.
const R = 52, DEAD = .16;
export class Touch {
  constructor(canvas, player, active) {
    const $ = id => document.getElementById(id); this.player = player; this.base = $('stick'); this.knob = this.base.firstElementChild; this.look = null; this.move = null; player.stick = { f: 0, s: 0, fast: 0 };
    canvas.addEventListener('pointerdown', e => {
      if (!active()) return; canvas.setPointerCapture?.(e.pointerId); const p = { id: e.pointerId, x: e.clientX, y: e.clientY };
      if (!this.move && e.clientX < innerWidth * .45 && e.clientY > innerHeight * .3) { this.move = p; this.base.style.cssText = `left:${p.x}px;top:${p.y}px;bottom:auto`; this.base.classList.add('on'); } else if (!this.look) this.look = p;
    });
    canvas.addEventListener('pointermove', e => {
      if (!active()) return;
      if (this.look?.id === e.pointerId) { const q = 2.9 / Math.max(500, Math.min(900, Math.max(innerWidth, innerHeight))); player.yaw -= (e.clientX - this.look.x) * q; player.pitch = Math.min(1.2, Math.max(-1.2, player.pitch - (e.clientY - this.look.y) * q * .8)); this.look.x = e.clientX; this.look.y = e.clientY; }
      if (this.move?.id === e.pointerId) {
        let x = (e.clientX - this.move.x) / R, y = (e.clientY - this.move.y) / R; const d = Math.hypot(x, y), k = d > 1 ? 1 / d : 1; x *= k; y *= k; this.knob.style.transform = `translate(${x * R}px,${y * R}px)`;
        const cut = v => Math.abs(v) < DEAD ? 0 : v, fast = d > 1.15 || player.stick.fast && d > .95; Object.assign(player.stick, { f: cut(-y), s: cut(x), fast: fast ? d > 1.8 ? 2 : 1 : 0 }); this.base.classList.toggle('run', fast);
      }
    });
    const up = e => { if (this.look?.id === e.pointerId) this.look = null; if (this.move?.id === e.pointerId) this.release(); };
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, up);
    const jump = $('jump'); jump.addEventListener('pointerdown', e => { e.preventDefault(); player.keys.add('Space'); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) jump.addEventListener(n, () => player.keys.delete('Space'));
    for (const n of ['gesturestart', 'contextmenu']) document.addEventListener(n, e => e.preventDefault());
  }
  release() { this.move = null; Object.assign(this.player.stick, { f: 0, s: 0, fast: 0 }); this.base.classList.remove('on', 'run'); this.base.style.cssText = ''; this.knob.style.transform = ''; }
  reset() { this.look = null; this.release(); }
  // Splits a keyboard hint such as "Reception. O  take a badge" into a message and the label for the action button.
  static hint(t) { const m = t.match(/^(.*?)\s*(?:\bO  |Press G or click to )(.*)$/); return m ? [m[1], m[2][0].toUpperCase() + m[2].slice(1)] : [t, '']; }
}
