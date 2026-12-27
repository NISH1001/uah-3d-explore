import * as THREE from 'three';
import { ask } from './hands.js';
import { POSTS } from './junction.js';
import RAPIER from '@dimforge/rapier3d-compat';

// Push-button crossings: of Holmes Avenue by Charger Union (hawk.js), and of Sparkman Drive: at Knowledge Drive, and at Technology Drive, where a second one leads across that street to the lake.
// The signals themselves live in turns.js (press, ped).
const SITES = [{ name: 'know', reach: 6, posts: [], masts: [[-26.7, -80, [[[1, 0], [0, -1]]]], [5, -82.8, [[[-1, 0], [0, -1]]]]], zones: [[-26, -91, 10, -77]] },      // posts: x, z, facing across the road
  { name: 'tech', posts: [[-33.2, 384.3, Math.PI / 2], [-5, 384.9, -Math.PI / 2], [-.7, 374, Math.PI], [-4.6, 357.6, 0]], zones: [[-34, 379, -4, 386], [-6, 357, 1.5, 374.5]], pads: [[-31.9, 381.7, 0], [-6.4, 382.4, 0], [-2.6, 372.2, 1], [-2.2, 358.8, 1]] },
  { name: 'holmes', reach: 6, posts: [], masts: [[407.3, -516.9, [[[0, 1], [1, 0]]]], [415.5, -487.6, [[[0, -1], [-1, 0]]]]], zones: [[407, -515, 417.5, -488]], pads: [[411.9, -513.6, 1], [411.9, -503.2, 1], [411.9, -501.3, 1]] }, POSTS];
export class Crosswalk {
  constructor(scene, terrain, physics, traffic) { this.sites = SITES.map(s => new Site(scene, terrain, physics, traffic[s.name], s)); }
  push(p) { return this.sites.some(s => s.push(p)); }
  update(p) { return this.sites.map(s => s.update(p)).find(Boolean) || ''; }      // every display is kept up to date; at most one has something to say
}
class Site {
  constructor(scene, terrain, physics, signal, { posts, masts = [], zones, pads = [], reach = 2.4 }) {
    Object.assign(this, { signal, zones, reach, shown: '' }); const c = this.canvas = document.createElement('canvas'); c.width = 256; c.height = 128; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace;
    const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o }), steel = M(0x8d9296, { metalness: .7 }), shell = M(0x141618), face = new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false }); this.led = M(0x300505, { emissive: 0xff2a10, emissiveIntensity: .05 });
    const plate = document.createElement('canvas'); plate.width = 192; plate.height = 256; const q = plate.getContext('2d'); q.fillStyle = '#f4f4f0'; q.fillRect(0, 0, 192, 256); q.strokeStyle = q.fillStyle = '#111'; q.lineWidth = 5; q.strokeRect(6, 6, 180, 244); q.textAlign = 'center'; q.font = '700 27px Arial'; ['PUSH BUTTON', 'TO CROSS'].forEach((t, i) => q.fillText(t, 96, 172 + i * 32, 168)); this.man(q, 96, 78, .86, '#111'); const pt = new THREE.CanvasTexture(plate); pt.colorSpace = THREE.SRGBColorSpace;
    for (const [x, z, turn] of pads) { const m = new THREE.Mesh(new THREE.BoxGeometry(turn ? 2 : .65, .1, turn ? .65 : 2), M(0xb8962f, { roughness: .9 })); m.position.set(x, terrain.heightAt(x, z) - .025, z); m.receiveShadow = true; scene.add(m); }      // the yellow plates at the kerb ramps
    this.posts = posts.map(([x, z, ry]) => {
      const y = terrain.heightAt(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); const add = (geo, m, a, b, e) => { const o = new THREE.Mesh(geo, m); o.position.set(a, b, e); o.castShadow = true; g.add(o); return o; };
      add(new THREE.CylinderGeometry(.055, .055, 3.0, 14), steel, 0, 1.5, 0); add(new THREE.CylinderGeometry(.13, .15, .12, 14), steel, 0, .06, 0); add(new THREE.BoxGeometry(.86, .46, .2), shell, 0, 2.72, .15); add(new THREE.PlaneGeometry(.78, .39), face, 0, 2.72, .252); add(new THREE.BoxGeometry(.88, .03, .3), shell, 0, 2.96, .22);
      for (const s of [1, -1]) { const o = add(new THREE.PlaneGeometry(.23, .307), new THREE.MeshStandardMaterial({ map: pt, roughness: .6 }), 0, 1.42, s * .064); if (s < 0) o.rotation.y = Math.PI; add(new THREE.BoxGeometry(.24, .32, .01), steel, 0, 1.42, s * .056); add(new THREE.BoxGeometry(.13, .16, .06), shell, 0, 1.13, s * .075); const b = add(new THREE.CylinderGeometry(.034, .034, .03, 18), steel, 0, 1.115, s * .115); b.rotation.x = Math.PI / 2; add(new THREE.SphereGeometry(.011, 10, 8), this.led, 0, 1.185, s * .107); }
      physics.world.createCollider(RAPIER.ColliderDesc.cylinder(1.5, .08).setTranslation(x, y + 1.5, z)); const S = Math.sin(ry), C = Math.cos(ry), at = s => o => o.set(x + S * s * .13, y + 1.115, z + C * s * .13); return { x, z, faces: [1, -1].map(s => ({ n: [S * s, C * s], at: at(s) })) };
    });
    // On the pole of a traffic light: for each way [along the crossing, where the button looks] a display towards the other side, and a button under a sign with an arrow.
    const arrow = right => { const c = document.createElement('canvas'); c.width = 192; c.height = 288; const q = c.getContext('2d'); q.drawImage(plate, 0, 0); q.fillStyle = '#f4f4f0'; q.fillRect(0, 206, 192, 82); q.strokeStyle = q.fillStyle = '#111'; q.lineWidth = 5; q.strokeRect(6, 6, 180, 276); q.save(); q.translate(96, 246); if (!right) q.scale(-1, 1); q.lineWidth = 13; q.beginPath(); q.moveTo(-58, 0); q.lineTo(30, 0); q.stroke(); q.beginPath(); q.moveTo(24, -26); q.lineTo(62, 0); q.lineTo(24, 26); q.fill(); q.restore(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: .6 }); }, signs = masts.length ? [arrow(false), arrow(true)] : [];
    for (const [x, z, ways] of masts) {
      const y = terrain.heightAt(x, z), faces = ways.map(([c, n], i) => {
        const part = ([a, b]) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = Math.atan2(a, b); scene.add(g); return (geo, m, u, v, w) => { const o = new THREE.Mesh(geo, m); o.position.set(u, v, w); o.castShadow = true; g.add(o); return o; }; }, h = 2.75 + i * .02, A = part(c), B = part(n);
        for (const e of [-.13, .13]) A(new THREE.CylinderGeometry(.018, .018, .3, 8).rotateX(Math.PI / 2), steel, 0, h + e, .25); A(new THREE.BoxGeometry(.74, .42, .18), shell, 0, h, .46); A(new THREE.PlaneGeometry(.68, .34), face, 0, h, .552); A(new THREE.BoxGeometry(.76, .03, .26), shell, 0, h + .22, .51);
        const right = -n[0] * c[1] + n[1] * c[0] > 0; B(new THREE.BoxGeometry(.24, .36, .012), steel, 0, 1.46, .182); B(new THREE.PlaneGeometry(.23, .345), signs[+right], 0, 1.46, .19); B(new THREE.BoxGeometry(.13, .17, .08), shell, 0, 1.13, .19); B(new THREE.CylinderGeometry(.034, .034, .03, 18), steel, 0, 1.115, .238).rotation.x = Math.PI / 2; B(new THREE.SphereGeometry(.011, 10, 8), this.led, 0, 1.19, .232);
        return { n, at: o => o.set(x + n[0] * .253, y + 1.115, z + n[1] * .253) };
      }); this.posts.push({ x, z, faces });
    }
    signal.ask = who => this.ask(who);
  }
  man(q, x, y, k, color) { q.save(); q.translate(x, y); q.scale(k, k); q.strokeStyle = q.fillStyle = color; q.lineCap = q.lineJoin = 'round'; q.beginPath(); q.arc(6, -42, 10, 0, 7); q.fill(); const l = (w, ...p) => { q.lineWidth = w; q.beginPath(); p.forEach(([a, b], i) => i ? q.lineTo(a, b) : q.moveTo(a, b)); q.stroke(); }; l(17, [3, -20], [0, 6]); l(9, [1, 8], [-9, 26], [-21, 46]); l(9, [1, 8], [15, 24], [17, 46]); l(8, [3, -23], [-15, -8], [-19, 7]); l(8, [4, -23], [18, -7], [28, -1]); q.restore(); }
  hand(q, x, y, color) { q.save(); q.translate(x, y); q.strokeStyle = q.fillStyle = color; q.lineCap = 'round'; q.beginPath(); q.roundRect(-20, -8, 42, 48, 14); q.fill(); for (const [a, t] of [[-14, -36], [-3, -46], [8, -43], [18, -32]]) { q.lineWidth = 9; q.beginPath(); q.moveTo(a, 0); q.lineTo(a, t); q.stroke(); } q.lineWidth = 11; q.beginPath(); q.moveTo(-14, 26); q.lineTo(-34, 2); q.stroke(); q.restore(); }
  near(p) { return this.posts.some(b => Math.hypot(b.x - p.x, b.z - p.z) < this.reach); }
  // The side of the post that is nearest to somebody.
  face(p, far) { let b = null, m = far; for (const q of this.posts) for (const f of q.faces) { const d = Math.hypot(q.x + f.n[0] * .55 - p.x, q.z + f.n[1] * .55 - p.z); if (d < m) { m = d; b = f; } } return b; }
  // Whoever wants to cross walks up to the button and pushes it; one of them is enough. Far from any post it is taken as pushed.
  ask(who) { const s = this.signal; if (s.ped.called || s.ped.walk) return false; const b = this.face(who.cur || who.pos, 6.5); if (!b) return s.press(); if (this.posts.some(q => q.faces.some(f => f.by?.pushing?.b === f))) return false; return ask(who, b, () => s.press()); }
  push(p) { return this.near(p) && !this.signal.ped.walk && !this.signal.ped.called && (this.signal.player ? this.ask(this.signal.player) : this.signal.press()); }
  // Redraw the displays when they change; returns the hint for the player, if any.
  update(p) {
    const s = this.signal.ped, key = s.walk ? 'walk' : s.left ? `${s.left}${s.flash}` : 'stop';
    if (key !== this.shown) { this.shown = key; const q = this.canvas.getContext('2d'); q.fillStyle = '#050505'; q.fillRect(0, 0, 256, 128); if (s.walk) this.man(q, 64, 64, 1.1, '#fff'); else if (!s.left || s.flash) this.hand(q, 64, 68, '#ff7a1a'); if (s.left) { q.fillStyle = '#ff7a1a'; q.font = '700 104px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(s.left, 188, 70); } this.tex.needsUpdate = true; }
    this.led.emissiveIntensity = s.called ? 5 : .05; const on = this.zones.some(z => p.x > z[0] && p.z > z[1] && p.x < z[2] && p.z < z[3]);
    if (s.walk && on) return 'Walk: cross now'; if (s.left && on) return this.near(p) ? `Don’t start crossing: ${s.left}` : `${s.left} seconds left to cross`; if (!this.near(p)) return ''; return s.called ? 'Button pushed. Wait for the walking figure.' : 'Press G or click to push the walk button';
  }
}
