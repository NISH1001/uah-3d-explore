// The buttons in an elevator, on the screen while you stand in it: press 1 to 4, or click or tap a floor.
export class FloorPanel {
  constructor(lifts, player) {
    Object.assign(this, { lifts, player }); const css = document.createElement('style'); css.textContent = '#floors{position:absolute;right:20px;bottom:18px;display:flex;flex-direction:column-reverse;gap:8px;padding:12px;border-radius:12px;background:#07182bd0;pointer-events:auto}#floors[hidden]{display:none}#floors button{width:46px;height:46px;border-radius:50%;border:2px solid #aeb6bd;background:#d5d9dc;color:#14171a;font:700 19px system-ui;padding:0;cursor:pointer}#floors button:hover{border-color:#fff}#floors button.here{outline:3px solid #7cc4ff}#floors button.lit{background:#ffb04d;border-color:#ffe0b3}body.inlift #modes,body.choosing #floors{visibility:hidden}.touch #floors{flex-direction:row;right:auto;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom))}.touch #floors button{width:48px;height:48px}@media(max-width:600px){.touch #floors{bottom:calc(170px + env(safe-area-inset-bottom))}}';
    document.head.append(css); this.el = document.createElement('div'); this.el.id = 'floors'; this.el.hidden = true; this.el.setAttribute('role', 'group'); this.el.setAttribute('aria-label', 'Elevator floors');
    this.buttons = [0, 1, 2, 3].map(f => { const b = document.createElement('button'); b.type = 'button'; b.textContent = f + 1; b.setAttribute('aria-label', `Floor ${f + 1}`); b.onclick = e => { e.stopPropagation(); this.press(f); b.blur(); }; for (const k of ['pointerdown', 'touchstart']) b.addEventListener(k, e => e.stopPropagation(), { passive: true }); this.el.append(b); return b; });
    document.getElementById('modes').parentElement.append(this.el); this.was = '';
  }
  get lift() { return this.player.wheel ? null : this.player.car; }
  press(f) { return !!this.lift && this.lifts.press(this.lift, f); }
  // A number key; true when it was meant for the elevator.
  key(code) { const m = /^(?:Digit|Numpad)([1-4])$/.exec(code); if (!m || !this.lift) return false; this.press(m[1] - 1); return true; }
  update() {
    const l = this.lift, s = l ? l.btn.car.map(b => +b.lit).join('') + l.floors.reduce((b, f, i) => Math.abs(l.y - f) < Math.abs(l.y - l.floors[b]) ? i : b, 0) : ''; if (s === this.was) return; this.was = s; this.el.hidden = !l; document.body.classList.toggle('inlift', !!l);
    if (l) this.buttons.forEach((b, f) => { b.classList.toggle('lit', s[f] === '1'); b.classList.toggle('here', +s[4] === f); });
  }
}
