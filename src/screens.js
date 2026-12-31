// The screens on the desks. All of them share one picture (an atlas) and one draw call: whoever sits there gets a small piece of it, redrawn now and then while you are near and looking. See shows.js for what they show.
import { wallpaper, terminals } from './mydesk.js';
import * as THREE from 'three';
import { touch } from './lite.js';
import { W, H, SHOWS, pickShow, lock, dark, busy } from './shows.js';
const TW = touch ? 336 : W, TH = touch ? 200 : H, COLS = touch ? 3 : 4, ROWS = touch ? 5 : 4, SIZE = touch ? 1024 : 2048, TALL = ROWS * TH /* pieces for the nearest: 14 on a phone, 15 on a computer; nowhere are there more than 16 within reach */, SIGHT = 20 /* with no monitor nearer than this one is not in a room with any; the start is 26 m from the first, behind walls */, REACH = touch ? 9 : 15, RATE = touch ? 3 : 9, WIDE = .56, HIGH = .33, rnd = (a, b) => a + Math.random() * (b - a);
export class Screens {
  constructor(o) {
    Object.assign(this, o); const I = this.indoors, G = I.group, n = I.faces.length, pos = new Float32Array(n * 12), idx = []; this.uv = new THREE.BufferAttribute(new Float32Array(n * 8), 2); G.updateMatrixWorld(true);
    this.list = I.faces.map((p, i) => { const { x, y, z, u, seat, side, lean = 0, tall } = p, w = (p.w || WIDE) / 2, h = (p.h || HIGH) / 2, co = Math.cos(lean), si = Math.sin(lean); [[-w, h], [w, h], [-w, -h], [w, -h]].forEach(([a, b], k) => pos.set([x + u[0] * a + u[1] * b * si, y + b * co, z + u[1] * a - u[0] * b * si], i * 12 + k * 3)); const o = i * 4; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); (seat.panes ||= [])[side] = i; return { i, seat, side, tall, at: new THREE.Vector3(x, y, z).applyMatrix4(G.matrixWorld), out: new THREE.Vector3(-u[1], 0, u[0]).transformDirection(G.matrixWorld), slot: 0, due: 0, s: { n: Math.floor(rnd(0, 60)), typed: Math.floor(rnd(60, 300)) }, was: '' }; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', this.uv); g.setIndex(idx);
    const t = this.atlas = new THREE.DataTexture(null, SIZE, TALL); t.source.dataReady = false; t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = touch ? 2 : 8; t.needsUpdate = true;
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, color: 0xe6e6e6, toneMapped: false, fog: false })); this.mesh.name = 'screens'; this.mesh.visible = false /* until somebody is near: only then is there a picture on the chip at all */; G.add(this.mesh);
    const c = document.createElement('canvas'); c.width = TW; c.height = TH; this.q = c.getContext('2d'); this.src = new THREE.CanvasTexture(c); this.where = new THREE.Vector2(); this.dir = new THREE.Vector3(); this.v = new THREE.Vector3(); this.free = Array.from({ length: COLS * ROWS - 1 }, (_, i) => i + 1); this.tokens = 0; this.think = 0; this.count = 0; this.fresh = true; for (const p of this.list) this.point(p, 0);
  }
  point(p, slot) { p.slot = slot; const x = slot % COLS * TW, y = Math.floor(slot / COLS) * TH, a = (x + 1) / SIZE, b = (x + TW - 1) / SIZE, c = (y + 1) / TALL, d = (y + TH - 1) / TALL; this.uv.array.set(p.tall ? [a, d, a, c, b, d, b, c] : [a, c, b, c, a, d, b, d], p.i * 8); this.uv.needsUpdate = true; }
  // Who really sits (or stands, at a raised desk) there now.
  sitter(seat) { const ok = p => p?.pos && Math.hypot(p.pos.x - seat.at[0], p.pos.z - seat.at[1]) < .55 && Math.abs(p.pos.y - seat.y) < 1 && (p.seat === seat || p.inn?.seat === seat && p.inn.s > .7 || p.errand && (p.errand.s > .7 || seat.stand)); if (ok(seat.who)) return seat.who; if (ok(seat.now?.last)) return seat.now.last; const o = seat.own && this.errands?.everyone.find(q => q.kind === seat.own && q.errand?.chair === seat); return ok(o) ? o : null; }
  // Who is there, who left, and what they have open.
  life(dt) {
    for (const seat of this.indoors.seats) {
      if (!seat.panes) continue; const N = seat.now ||= { on: false, left: 0, last: null, show: [], next: [] }, p = this.sitter(seat);
      if (p) { if (!N.on || N.last !== p) { if (N.last?.showing === N) N.last.showing = null; N.on = true; N.last = p; N.woke = 1.4; } p.showing = N; N.woke -= dt; if (p.online) { if (N.show[0] !== 'call') { N.show[0] = 'call'; this.glance(p, seat, 0); } N.next[0] = 5; } else if (N.show[0] === 'call') N.next[0] = 0; for (let i = 0; i < seat.panes.length; i++) if (!N.show[i] || (N.next[i] -= dt) < 0) { N.show[i] = pickShow(p, i, N.show[i], N.show[1 - i]); N.next[i] = SHOWS[N.show[i]].fun ? rnd(14, 26) : rnd(45, 110); this.glance(p, seat, i); } if (Math.random() < dt * .25 && this.types(p)) this.glance(p, seat, Math.floor(Math.random() * seat.panes.length)); }
      else if (N.on) { N.on = false; N.left = 25; if (N.last?.showing === N) N.last.showing = null; } else N.left -= dt;
    }
  }
  types(p) { return !p.online && !p.talking && !p.mate && (p.inn ? p.inn.typing : p.typing ?? !!p.errand?.chair); }
  glance(p, seat, i) { const a = seat.look ? seat.look[i] : seat.panes.length > 2 ? [0, .5, -.5][i] : seat.panes.length > 1 ? i ? -.36 : .36 : 0; if (p.inn) { p.inn.glance = a; p.inn.next = Math.max(p.inn.next || 0, 2.5); } else { p.glance = a; p.next = Math.max(p.next || 0, 2.5); } }
  // In words, for what people know about themselves and each other.
  about(p) { const N = p.showing, [a, b] = (N?.show || []).map(k => SHOWS[k].is); return a ? `. On your screen right now: ${a}${b ? `; on the screen next to it: ${b}` : ''}` : ''; }
  say(p) { const N = p.showing; return N?.show[0] ? SHOWS[N.show[0]].say : ''; }
  // Which picture belongs on a screen, and how soon the next one is due.
  want(p) { const N = p.seat.now, own = this.mine?.(p.seat, p.side); if (own) return own; if (p.seat.own === 'paradox' && p.side === 1) return ['web', .6]; if (!N) return p.seat.own === 'paradox' ? ['lock', 20] : ['dark', 0]; if (N.on) { if (N.woke > 0) return [p.side ? 'dark' : 'lock', 0]; const k = N.show[p.side]; return [k, SHOWS[k].every]; } const P = this.player.pos, by = Math.hypot(P.x - p.at.x, P.z - p.at.z) < 3 && Math.abs(P.y - p.seat.y) < 1; return p.seat.own === 'paradox' || !p.side && (N.left > 0 || by) ? ['lock', 20] : ['dark', 0]; }
  update(dt, camera, renderer) {
    if (!this.indoors.group.visible) { if (this.mesh.visible) this.forget(); return; } if ((this.think -= dt) < 0) { this.think = .5; this.life(.5); this.share(camera); if (!this.mesh.visible && renderer.properties.get(this.atlas).__webglTexture) this.atlas.dispose(); /* made while everything was got ready for the start */ } if (!this.mesh.visible) return; if (this.fresh) { this.fresh = false; this.q.setTransform(TW / W, 0, 0, TH / H, 0, 0); busy(this.q); this.upload(renderer, 0); }
    this.tokens = Math.min(2, this.tokens + dt * RATE); if (this.tokens < 1) return; camera.getWorldDirection(this.dir); let best = null, worst = 0;
    for (const p of this.near || []) { p.due -= dt * 1; const d = this.v.copy(p.at).sub(camera.position).length(); if (this.v.dot(this.dir) < d * .35 || this.v.dot(p.out) > 0) continue; const [k, every] = this.want(p), N = p.seat.now; if (k !== p.was) { best = p; break; } if (!every || p.due > 0 || SHOWS[k]?.every <= .5 && !this.types(N.last)) continue; const late = (1 - p.due) / (1 + d / 4); if (late > worst) { worst = late; best = p; } }
    if (!best) return; this.tokens--; const p = best, [k, every] = this.want(p), { q } = this, N = p.seat.now, d = p.at.distanceTo(camera.position); if (k === p.was) { p.s.n++; p.s.typed += 2 + Math.floor(Math.random() * 6); } if (k === 'web') { this.watch = 1.5; p.s.live = this.live; } p.was = k; p.due = every * (1 + d / 7) * (touch ? 1.6 : 1); q.setTransform(TW / W, 0, 0, TH / H, 0, 0); q.globalAlpha = 1; q.textBaseline = 'alphabetic'; if (p.tall) q.setTransform(0, -TH / H, TW / W, 0, 0, TH);
    if (p.tall) k === 'lock' ? wallpaper(q, H, W) : k === 'dark' ? (q.fillStyle = '#050608', q.fillRect(0, 0, H, W)) : terminals(q, p.s); else if (this.paint?.(q, p.seat, p.side, k)) { /* the player's own */ } else if (k === 'dark') dark(q); else if (k === 'lock' && p.seat.own === 'paradox') wallpaper(q, W, H); else if (k === 'lock') { const own = p.seat.own, name = N?.last?.name || (own && own !== 'nobody' && own !== 'spare' ? own[0].toUpperCase() + own.slice(1) : ''); lock(q, own, name, this.clock(), p.seat.note); } else SHOWS[k].draw(q, p.s); this.upload(renderer, p.slot);
  }
  // The browser on Paradox's desk shows this game, live: a small copy of the picture just drawn, taken only while that screen is being looked at.
  film(canvas, dt) { if (!((this.watch = (this.watch || 0) - dt) > 0) || (this.shot = (this.shot || 0) - dt) > 0) return; this.shot = .28; const c = this.live ||= Object.assign(document.createElement('canvas'), { width: 480, height: 238 }), a = canvas.width / canvas.height, b = c.width / c.height, w = a > b ? canvas.height * b : canvas.width, h = w / b; c.getContext('2d').drawImage(canvas, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h, 0, 0, c.width, c.height); }
  upload(renderer, slot) { this.count++; this.where.set(slot % COLS * TW, Math.floor(slot / COLS) * TH); renderer.copyTextureToTexture(this.src, this.atlas, null, this.where); }
  // Nobody is anywhere near: the picture leaves the chip. The chip makes an empty one again when it is next asked for, and every screen is then painted anew, as when one first walks up to it.
  forget() { this.atlas.dispose(); this.mesh.visible = false; this.fresh = true; for (const p of this.list) { if (p.slot) { this.free.push(p.slot); this.point(p, 0); } p.was = ''; p.due = 0; } this.near = []; }
  // The nearest screens get a piece of the picture each; the rest show the same bright something.
  share(camera) {
    const on = this.list.some(p => p.at.distanceTo(camera.position) < SIGHT + (this.mesh.visible ? 5 : 0)); if (!on) { if (this.mesh.visible) this.forget(); return; } this.mesh.visible = true;
    const L = this.list.filter(p => Math.abs(p.at.y - camera.position.y) < 3.2 && (p.d = p.at.distanceTo(camera.position)) < REACH + (p.slot ? 2 : 0)).sort((a, b) => a.d - b.d).slice(0, COLS * ROWS - 1), set = new Set(L); for (const p of this.list) if (p.slot && !set.has(p)) { this.free.push(p.slot); this.point(p, 0); }
    for (const p of L) if (!p.slot) { this.point(p, this.free.pop()); p.was = ''; p.due = 0; } this.near = L;
  }
}
