// Friends' cars are locked. Ask when they stand beside it, type the PIN, or phone the owner, who opens it from the app when the car can do that (Teslas). Once open it stays open for you until it is back in its place.
import * as tone from '../audio/tone.js';
import { touch } from '../player/lite.js';
import { electric } from './drive.js';

const PIN = '1234', pick = a => a[Math.floor(Math.random() * a.length)], wait = s => new Promise(r => setTimeout(r, s * 1000));
export class CarLock {
  // o: drive, player, phone, rides, unlock (the mouse), back
  constructor(o) {
    Object.assign(this, o); this.at = -1e4; this.wrong = 0; const el = this.el = document.createElement('form'), hud = document.getElementById('hud'); el.id = 'carpin'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-labelledby', 'carpin-t');
    el.innerHTML = '<style>#carpin{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;padding:18px 20px;border-radius:14px;background:#0f1b2df2;color:#fff;font:600 16px/1.35 system-ui,sans-serif;text-align:center;width:min(280px,84vw);pointer-events:auto}#carpin[hidden]{display:none}#carpin input{display:block;width:100%;box-sizing:border-box;margin:12px 0 8px;padding:10px 0 10px .5em;border:2px solid #6f86a6;border-radius:10px;background:#07101c;color:#fff;font:700 30px/1 ui-monospace,Menlo,monospace;letter-spacing:.5em;text-align:center}#carpin input:focus{outline:none;border-color:#ffd9a0}#carpin p{margin:0 0 12px;min-height:1.35em;font-weight:400;font-size:14px;color:#cfdaea}#carpin button{font:600 15px system-ui,sans-serif;min-height:44px;padding:0 18px;border:0;border-radius:10px;margin:0 4px;background:#2c3e5c;color:#fff;cursor:pointer}#carpin button[type=submit]{background:#ffd9a0;color:#1a1408}</style><div id="carpin-t"></div><input inputmode="numeric" autocomplete="off" maxlength="4" pattern="[0-9]*" aria-label="4-digit PIN"><p role="status"></p><button type="submit">Unlock</button><button type="button">Never mind</button>';
    hud.append(el); this.head = el.querySelector('div'); this.box = el.querySelector('input'); this.msg = el.querySelector('p');
    for (const k of ['keydown', 'keyup', 'keypress']) el.addEventListener(k, e => { e.stopPropagation(); if (k === 'keydown' && e.key === 'Escape') { e.preventDefault(); this.shut(); } });
    this.box.addEventListener('input', () => { this.box.value = this.box.value.replace(/\D/g, ''); if (this.box.value.length) { tone.key(0); this.msg.textContent = ''; } if (this.box.value.length === 4) this.try_(); }); el.addEventListener('submit', e => { e.preventDefault(); this.try_(); }); el.querySelector('button[type=button]').onclick = () => this.shut();
  }
  get on() { return !this.el.hidden; }
  who(c) { return c === this.drive.commuter ? c.person : this.rides.owners.find(o => o.c === c)?.p; }
  open(c) { const D = this.drive, o = this.rides.owners.find(o => o.c === c); return !this.who(c) || (c === D.commuter ? D.lent : o.lent || o.opened); }
  give(c) { if (c === this.drive.commuter) this.drive.lent = true; else this.rides.owners.find(o => o.c === c).opened = true; tone.beep2(); }
  // What O offers at a locked car; q stands close enough to be asked.
  actions(c, near, ask) {
    const q = this.who(c); return [...(near ? [{ label: `Ask ${q.name} for the keys`, run: ask }] : []), { label: 'Type the PIN', run: () => this.show(c) }, { label: `Call ${q.name} to unlock it`, when: () => !this.calling && electric(c), run: () => this.call(c, q) }, { label: 'Try the door', run: () => { tone.thud(.25); this.drive.say(`Locked. This is ${q.name}’s car. You need the PIN${electric(c) ? `, or call ${q.name} to unlock it` : ''}.`); } }];
  }
  show(c) { this.c = c; this.wrong = 0; this.head.textContent = `${this.who(c).name}’s Tesla: enter the PIN`; this.box.value = ''; this.msg.textContent = 'Four digits'; this.player.keys.clear(); this.held = this.player.frozen; this.player.frozen = true; this.at = performance.now(); this.el.hidden = false; this.unlock(); setTimeout(() => this.box.focus({ preventScroll: true }), 30); }
  shut() { if (!this.on) return; this.at = performance.now(); this.box.blur(); this.el.hidden = true; this.player.frozen = this.held; this.back(); }
  try_() {
    if (this.box.value === PIN) { const c = this.c; this.shut(); this.give(c); this.drive.say(`Unlocked. ${touch ? 'Tap' : 'O'}  get in`, 5); return; }
    tone.thud(.15); this.box.value = ''; this.wrong++; this.msg.textContent = this.wrong > 2 ? `Wrong again. ${this.who(this.c).name} is not very imaginative: think 1, 2, 3…` : 'Wrong PIN'; this.box.focus();
  }
  async call(c, q) {
    if (this.calling) return; this.calling = true; try {
      this.drive.say(`Calling ${q.name}…`, 5); for (let i = 0; i < 2; i++) { const quiet = tone.ringing(0); await wait(i ? 1.1 : 2.4); quiet?.(); } tone.click?.(0); await wait(.5); const o = this.rides.owners.find(o => o.c === c); if (o?.lent || this.open(c)) return;
      if (this.drive.car === c || c === this.drive.commuter && c.state !== 'parked' || o?.p.aboard) { this.phone.receive(q, 'I’m sitting in it. Knock on the window.'); return; }
      this.give(c); this.phone.receive(q, pick(['Unlocked it from the app. Bring it back in one piece.', 'There, it’s open. The magic of the app. PIN is 1234, don’t tell anybody.', 'Remote unlock, done. Living in the future. Be nice to her.'])); this.drive.say(`${q.name} unlocked it from the app. ${touch ? 'Tap' : 'O'}  get in`, 6);
    } finally { this.calling = false; }
  }
}
