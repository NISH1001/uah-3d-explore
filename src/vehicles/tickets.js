// Left in the driving lane instead of a parking space: after a while parking enforcement or the campus police come round and write a ticket.
import { note } from '../people/lately.js';
import * as THREE from 'three';
import { specOf } from './traffic.js';
import { garage } from '../places/campus/garage.js';
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), pick = a => a[Math.floor(Math.random() * a.length)], FINE = 40;
export class Tickets {
  constructor(o) { Object.assign(this, o); this.rides.tickets = this; this.list = new Map(); this.tick = 0; this.paper = new THREE.PlaneGeometry(.16, .27); this.mat = null; }      // drive, fsd, rides, traffic, scene, player
  // In a marked space, or where it always stands?
  fine(c) { const o = this.rides.owners.find(o => o.c === c); return o && far(o.home, c) < 1.6 || Math.hypot(c.x - (c.x0 ?? c.x), c.z - (c.z0 ?? c.z)) < .3 && !o || this.fsd.net().bays.some(b => far(b, c) < 1.6) || garage.inside(c.x, c.z); }
  used(c) { return this.drive.car === c || this.rides.owners.some(o => o.d?.car === c); }
  update(dt) {
    for (const [c, T] of this.list) { if (this.used(c) || T.x !== undefined && far(T, c) > .5) { this.drop(c, T); continue; } T.t += dt; if (T.by) this.write(c, T, dt); }
    if ((this.tick -= dt) > 0) return; this.tick = 1; for (const c of this.drive.left) { if (this.list.has(c) || this.used(c) || this.fine(c)) continue; this.list.set(c, { x: c.x, z: c.z, t: 0, at: 40 + Math.random() * 30 }); }
    for (const [c, T] of this.list) if (!T.by && !T.done && T.t > T.at) this.send(c, T);
  }
  send(c, T) {
    const L = this.traffic.loop; let s = 0, d = 1e9; L.pts.forEach(([x, z], i) => { const e = Math.hypot(x - c.x, z - c.z); if (e < d) { d = e; s = i; } });
    if (d > 16) { if (T.t > T.at + 60 && far(c, this.player.pos) > 70) this.leave(c, T, 'parking'); return; }      // off their round: they were there while you were away
    if (L.cars.some(q => q.call !== undefined)) return; const q = Math.random() < .3 ? L.cars.find(q => q.kind === 'police') : L.cars.find(q => q.kind === 'parking'); T.by = q; T.slow = 0; q.call = s; q.was ??= q.v0; q.v0 = 8;
  }
  write(c, T, dt) {
    const q = T.by, n = this.traffic.loop.len; if (T.pen === undefined) { if (!q.on) return; const gap = ((q.call - q.s) % n + n) % n; T.slow = q.v < .2 && gap < 30 ? T.slow + dt : 0; if (gap > 7 && gap < n - 4 && T.slow < 2) return; T.pen = 11; if (far(c, this.player.pos) < 60) this.drive.say(`${q.kind === 'police' ? 'Campus police' : 'Parking enforcement'} stopped by ${this.name(c)}`, 5); }
    q.wait = Math.max(q.wait, 1); if ((T.pen -= dt) > 4 || T.done) { if (T.pen < 0) this.free(T); return; } this.leave(c, T, q.kind);
  }
  // How high the car is there, seen from above: to its right, and back from its middle.
  top(c, x, z) {
    const S = Math.sin(c.h), C = Math.cos(c.h), X = c.x + x * C + z * S, Z = c.z - x * S + z * C, y = c.y ?? this.traffic.pose(c.x, c.z, c.h, c.kind).y, R = new THREE.Raycaster(new THREE.Vector3(X, y + 3, Z), new THREE.Vector3(0, -1, 0), 0, 2.9), M = this.traffic.lots.filter(l => l.cars.includes(c)).flatMap(l => l.sets[c.kind]).map(m => { const o = new THREE.Mesh(m.geometry, m.material); o.matrixWorld.fromArray(m.all, c.i * 16); return o; });
    return R.intersectObjects(M, false)[0]?.point.y ?? y + 1.1;
  }
  name(c) { const o = this.rides.owners.find(o => o.c === c); return o ? `${o.p.name}’s car` : 'your car'; }
  leave(c, T, kind) {
    T.done = true; const s = specOf(c.kind), m = T.mesh = new THREE.Mesh(this.paper, this.mat ||= this.print()), G = new THREE.Object3D(); G.position.set(c.x, c.y ?? this.traffic.pose(c.x, c.z, c.h, c.kind).y, c.z); G.rotation.y = c.h; { const y = z => this.top(c, .38, z) - G.position.y, z = -s.L * .165, u = y(z - .1), v = y(z + .1); m.position.set(.38, (u + v) / 2 + .02, z); m.rotation.set(-Math.PI / 2 + Math.atan2(v - u, .2), 0, .12); } G.add(m); T.group = G; this.scene.add(G);
    const o = this.rides.owners.find(o => o.c === c), who = kind === 'police' ? 'campus police' : 'parking enforcement', near = far(c, this.player.pos) < 60; if (!o) { this.drive.say(`Parking ticket: $${FINE}. ${near ? '' : 'Your car is not in a marked space. '}Use a marked space next time.`, 7); return; }
    o.ticket = { t: performance.now(), who }; const p = o.p, l = pick([`Oh come on. $${FINE}! I was gone for two minutes.`, `A $${FINE} ticket?! I should’ve just parked it.`, `Great, ${who} got me. $${FINE}.`]); if (far(p.pos, this.player.pos) < 14) p.say(l, 5); else this.rides.text(p, `Ugh, ${who} gave me a $${FINE} ticket. That’s what I get for leaving the car in the lane.`); o.due = true; o.careless = false; note(p, `${who} gave you a $${FINE} ticket for leaving your car in the driving lane`);
  }
  free(T) { const q = T.by; if (!q) return; q.call = undefined; if (q.was) { q.v0 = q.was; q.was = undefined; } T.by = null; }
  drop(c, T) { this.free(T); if (T.group) this.scene.remove(T.group); this.list.delete(c); }
  print() {
    const k = document.createElement('canvas'), g = k.getContext('2d'); k.width = 96; k.height = 160; g.fillStyle = '#fffbe8'; g.fillRect(0, 0, 96, 160); g.fillStyle = '#d9480f'; g.fillRect(0, 0, 96, 30); g.fillStyle = '#fff'; g.font = '700 17px Arial'; g.textAlign = 'center'; g.fillText('PARKING', 48, 21); g.fillStyle = '#222'; g.font = '700 16px Arial'; g.fillText('TICKET', 48, 54); g.font = '700 26px Arial'; g.fillText(`$${FINE}`, 48, 88); g.fillStyle = '#999'; for (let y = 104; y < 150; y += 11) g.fillRect(12, y, 72 - (y % 3) * 9, 3);
    const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: .9, side: THREE.DoubleSide });
  }
}
