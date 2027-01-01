// The sound of Perseus: a quiet trio plays while you are in the bar, softer through the open doors and on the terrace, and falls silent further off. Nothing is loaded or made before you first come near (jazzband.js).
// The record player at the near end of the bar stops it, starts it again and puts on the next tune.
const BOX = [-2133.9, -2117, -1552.2, -1538.2], REACH = 24, AT = { x: -2118.9, y: 17.5, z: -1547.4 };
export class Jazz {
  constructor({ player, driving }) {
    Object.assign(this, { player, driving, on: true, band: null, ctx: null, touched: false }); // browsers allow sound only after a key or a tap
    for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { this.touched = true; if (this.near && this.ctx?.state === 'suspended') this.ctx.resume(); }, { passive: true, capture: true });      // some parts of the game keep a key to themselves; `update` asks the browser too
  }
  get far() { const p = this.player.pos; return Math.abs(p.y - 17) > 6 ? 99 : Math.hypot(Math.max(BOX[0] - p.x, 0, p.x - BOX[1]), Math.max(BOX[2] - p.z, 0, p.z - BOX[3])); }
  update() {
    this.touched ||= !!navigator.userActivation?.hasBeenActive; const d = this.far; this.near = this.on && d < REACH; if (!this.near && !this.band) return; if (this.near && !this.asked && this.touched) this.load();
    const b = this.band; if (!b) return; const k = !this.near ? 0 : d === 0 ? 1 : .42 * (1 - d / REACH) ** 1.6; b.tick(this.driving?.() ? k * .5 : k, d === 0 ? 9000 : 2600 - 1700 * Math.min(1, d / REACH));
  }
  async load() { this.asked = true; try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); const { Band } = await import('./jazzband.js'), b = new Band(this.ctx); await b.tune(); this.band = b; } catch (e) { console.warn('no music at Perseus', e); setTimeout(() => { this.asked = false; }, 15000); this.ctx?.close?.(); this.ctx = null; } }
  actions(p) {
    if (Math.abs(p.y - 16.5) > 2 || Math.hypot(p.x - AT.x, p.z - AT.z) > 2.9) return null; const name = this.band?.name;
    return { title: name && this.on ? `Record player: ${name}` : 'Record player', hint: 'record player', at: AT, r: .5, first: .4, actions: [{ label: this.on ? 'Stop the music' : 'Play some jazz', run: () => { this.on = !this.on; this.touched = true; } }, { label: 'Next tune', when: () => this.on && !!this.band, run: () => this.band.next() }] };
  }
}
