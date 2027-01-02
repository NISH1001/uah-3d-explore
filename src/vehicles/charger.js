// The charging posts at the student building: read how far a car is, take the plug out, or plug in an electric car that is parked backwards in the bay.
import { carName, electric } from './drive.js';
const FULL = 60, RATE = 11 / 3600, MILES = 4;      // a battery in kWh, 11 kW, miles for each kWh
export class Charger {
  constructor(posts, traffic, say) { Object.assign(this, { posts, traffic, say }); for (const p of posts) { p.car = p.plug.visible ? this.at(p) : null; if (p.car) Object.assign(p, { since: performance.now(), from: 34 + Math.random() * 30 }); else this.show(p); } }
  // The electric car in the bay, tail towards the post.
  at(p) { const b = p.bay; return this.traffic.parked.find(c => electric(c) && c.col.isEnabled() && Math.hypot(c.x - b.x, c.z - b.z) < .85 && Math.cos(c.h - b.h) < -.96) || null; }
  other(p) { const b = p.bay; return this.traffic.parked.find(c => c.col.isEnabled() && Math.hypot(c.x - b.x, c.z - b.z) < 2.4); }
  show(p) { p.plug.visible = !!p.car; p.hook.visible = !p.car; }
  kwh(p) { return Math.min(FULL * .9, p.from + (performance.now() - p.since) / 1000 * RATE); }
  pull(p) { p.car.kwh = this.kwh(p); p.car = null; this.show(p); }
  plug(c) { const p = this.posts.find(p => !p.car && this.at(p) === c); if (p) { Object.assign(p, { car: c, since: performance.now(), from: Math.max(20, (c.kwh ?? 40) - 1) }); this.show(p); } }      // back in its bay
  leave(c) { for (const p of this.posts) if (p.car === c) this.pull(p); }      // driving off takes the plug out first
  read(p) { const k = this.kwh(p), left = FULL * .9 - k, n = carName(p.car); this.say(`${n[0].toUpperCase() + n.slice(1)}: ${Math.floor(k / FULL * 100)}%, about ${Math.round(k * MILES)} miles. ${left > .05 ? `${Math.ceil(left / 11 * 60)} minutes to 90%.` : 'Charged to 90%.'}`); }
  actions(P) {
    const p = this.posts.find(p => Math.hypot(p.x - P.x, p.z - P.z) < 1.5 && Math.abs(p.y - P.y) < 1.5); if (!p) return null; const o = { title: 'Charging post', at: { x: p.x, y: P.y + 1.1, z: p.z }, r: .5, first: .6 }, c = !p.car && this.at(p);
    if (p.car) return { ...o, actions: [{ label: 'Read the display', run: () => this.read(p) }, { label: 'Unplug the car', run: () => { this.pull(p); this.say('Unplugged.'); } }] };
    if (c) return { ...o, actions: [{ label: 'Plug in the car', run: () => { Object.assign(p, { car: c, since: performance.now(), from: c.kwh ??= 18 + Math.random() * 26 }); this.show(p); this.read(p); } }] };
    const q = this.other(p); return { ...o, actions: [{ label: 'Read the display', run: () => this.say(!q ? 'Ready. Back an electric car into this bay to charge it.' : electric(q) ? 'The cable does not reach. Park with the tail to the post.' : 'Electric vehicles only.') }] };
  }
}
