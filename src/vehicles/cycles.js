// Bicycles in the racks that anybody may take: stand beside one, O, and ride it. It stays where you get off.
import { bicycle } from '../people/passers.js';
export const stands = [];      // { x, y, z, h, color }: filled by src/places/campus/okt.js and src/places/campus/northside.js
export class Cycles {
  constructor(scene, player, terrain, say) {
    Object.assign(this, { player, terrain, say, on: null, n: 0 }); this.list = stands.map(s => { const { g } = bicycle(s.color); g.position.set(s.x, s.y, s.z); g.rotation.set(0, s.h, .07); scene.add(g); return { g, color: s.color }; });
    player.cycle.traverse(o => { if (o.material?.color?.getHex() === 0x0077c8) this.paint = o.material; });
  }
  menu() {
    const P = this.player, p = P.pos; if (P.mode !== 'walk' || P.seat || P.frozen) return null; let b = null, m = 1.7; for (const c of this.list) { const q = c.g.position, d = Math.hypot(q.x - p.x, q.z - p.z); if (d < m && Math.abs(q.y - p.y) < 1.5) { m = d; b = c; } } if (!b) return null; const q = b.g.position;
    return { title: 'Bicycle', hint: 'ride the bicycle', first: .2, r: .35, at: { x: q.x, y: q.y + .7, z: q.z }, actions: [{ label: 'Ride it', run: () => this.ride(b) }] };
  }
  ride(b) { const P = this.player; P.yaw = b.g.rotation.y; P.setMode('bike'); if (P.mode !== 'bike') return; this.on = b; b.g.visible = false; this.paint?.color.set(b.color); this.say(document.body.classList.contains('touch') ? 'Get off with the walk button. The bicycle stays there.' : 'Get off with 1. The bicycle stays there.'); }
  update() {
    const P = this.player, b = this.on; if (b && P.mode !== 'bike') { this.on = null; this.paint?.color.set(0x0077c8); const h = P.heading, x = P.cur.x + Math.cos(h) * .55, z = P.cur.z - Math.sin(h) * .55; b.g.position.set(x, this.terrain.floorAt(x, z, P.cur.y + .5), z); b.g.rotation.set(0, h, .13); }
    if (++this.n % 10) return; for (const c of this.list) c.g.visible = c !== this.on && Math.hypot(c.g.position.x - P.pos.x, c.g.position.z - P.pos.z) < 110;
  }
}
