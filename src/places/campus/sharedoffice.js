// The shared office on the fourth floor: two desks under the long window, looking out, a high meeting table with bar chairs, two dark boards you can write on, and a small rack with a kettle.
// The walls and the plain furniture are in src/places/campus/floor4.js; here is everything in it that does something.
import * as THREE from 'three';
import { ask } from '../../people/hands.js';
import { Steam } from '../../activities/pour.js';
import { motor } from '../../audio/tone.js';
import { art } from './boardart.js';
import { touch } from '../../player/lite.js';
const F4 = 14.3, K = .0985, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
// In plan units: the room, the desks (middle, width in metres, whose, where you step in beside the chair), the table, the boards on the wall with the door, the small rack.
export const ROOM = [-42, 807, 37, 837.5], DESKS = [[-31.6, 1.98, 'token', 1], [-10.8, 1.25, 'nexus', -1]], DESK_Y = 811.4, TABLE = [19.6, 820, 1.9, .85], HIGH = 1.04, PERCH = .76, LIFT = .27, BOARDS = [[-25.7, 2.2], [20.5, 2.6]], RACK = [-11.5, 835.3], CAN = [-11.5, 831.6];
const SEAT = 7.2, TALL = 1.15, LOW = .95, KEEP = 'uah-boards', GONE = 'uah-boards-wiped', FINE = touch ? 1024 : 2048, INK = ['#f7f7f2', '#ffd84a', '#ff7ab8', '#6fe3ff', '#8df58a'], NAMES = ['White', 'Yellow', 'Pink', 'Blue', 'Green'];
// The chairs of the table: three on each side and one at the end away from the screen. [x, y, which way it looks, side step]
export const CHAIRS = (() => { const [x, y, w, d] = TABLE, o = (d / 2 + .32) / K, L = []; for (const e of [-1, 1]) for (const i of [-1, 0, 1]) L.push([x + i * w / 3 / K, y + e * o, e > 0 ? PI : 0, i || 1]); L.push([x - (w / 2 + .32) / K, y, PI / 2, 1]); return L; })();

// What is written on the boards: strokes in shares of the board's width, kept in this browser.
export const board = { on: false, at: -1e4 };
class Board {
  constructor(i, wide, marks, art) { this.i = i; this.art = art; this.wide = wide; this.marks = marks; const c = this.c = document.createElement('canvas'); c.width = FINE; c.height = Math.round(FINE * TALL / wide); this.map = new THREE.CanvasTexture(c); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 4; this.draw(); }
  draw() { const q = this.c.getContext('2d'); q.fillStyle = '#14171a'; q.fillRect(0, 0, this.c.width, this.c.height); if (this.art) art(q, this.c.width, this.i); for (const m of this.marks) this.line(q, m); this.map.needsUpdate = true; }
  wipe() { this.marks = []; this.art = false; this.draw(); }
  line(q, m, from = 0) { const W = this.c.width, p = m.p; q.strokeStyle = m.c < 0 ? '#14171a' : INK[m.c]; q.lineWidth = (m.c < 0 ? 46 : 6) * W / 1024; q.lineCap = q.lineJoin = 'round'; q.beginPath(); const a = Math.max(0, from - 2); q.moveTo(p[a] * W, p[a + 1] * W); for (let i = a; i < p.length; i += 2) q.lineTo(p[i] * W, p[i + 1] * W + (p.length === 2 ? .1 : 0)); q.stroke(); this.map.needsUpdate = true; }
}

export class SharedOffice {
  // o: indoors, player, acts, company, people, unlock, back
  constructor(o) {
    Object.assign(this, o); const I = this.indoors, g = this.g = new THREE.Group(); g.name = 'Shared office'; I.group.add(g); I.group.updateWorldMatrix(true, true); this.inv = I.group.matrixWorld.clone().invert(); this.y = I.D.base + F4;
    const std = (color, r, m = 0) => { const x = new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m }); x.emissive.copy(x.color); I.glow.push(x); return x; }, add = (geo, m, p, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(p.x + x, p.y + y, p.z + z); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
    let kept = []; try { kept = JSON.parse(localStorage.getItem(KEEP)) || []; } catch { /* a clean board */ } let gone = []; try { gone = JSON.parse(localStorage.getItem(GONE)) || []; } catch { /* nothing wiped yet */ } const ok = L => Array.isArray(L) ? L.filter(m => m && Array.isArray(m.p) && m.p.length > 1 && m.p.every(Number.isFinite) && m.c >= -1 && m.c < INK.length) : [];
    const rim = std(0x3b3f44, .4, .4), tray = std(0x8f9498, .35, .5); this.boards = BOARDS.map(([x, w], i) => { const b = new Board(i, w, ok(kept[i]), !gone[i]), p = this.local(x, ROOM[3]), m = new THREE.MeshStandardMaterial({ map: b.map, roughness: .28, emissive: 0xffffff, emissiveMap: b.map, emissiveIntensity: .55 }), y = LOW + TALL / 2; add(new THREE.BoxGeometry(w + .06, TALL + .06, .02), rim, p, 0, y, -.012); const f = add(new THREE.PlaneGeometry(w, TALL).rotateY(PI), m, p, 0, y, -.026); f.castShadow = false; add(new THREE.BoxGeometry(w * .5, .018, .06), tray, p, 0, LOW - .05, -.04); NAMES.forEach((n, k) => add(new THREE.CylinderGeometry(.008, .008, .12, 8).rotateZ(PI / 2), std(INK[k], .5), p, (k - 2) * .16, LOW - .033, -.045)); b.x = x; return b; });
    // the kettle: black, on its round base, with a spout, a handle and a small light
    { const p = this.kettle = this.local(...RACK); p.y += .83; const black = std(0x0d0e10, .28), soft = std(0x1b1d20, .6); add(new THREE.CylinderGeometry(.082, .088, .022, 24), soft, p, 0, .011); add(new THREE.LatheGeometry([[0, .026], [.075, .026], [.078, .06], [.066, .17], [.058, .2], [0, .205]].map(v => new THREE.Vector2(...v)), 28), black, p); add(new THREE.CylinderGeometry(.012, .016, .018, 12), soft, p, 0, .213); const s = add(new THREE.ConeGeometry(.026, .07, 12), black, p, -.066, .17); s.rotation.z = 1.05; const h = add(new THREE.TorusGeometry(.055, .0105, 8, 18, PI), black, p, .062, .115); h.rotation.z = -PI / 2; h.scale.y = .9;
      this.lamp = add(new THREE.SphereGeometry(.006, 8, 6), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0x35a7ff, emissiveIntensity: 0 }), p, 0, .045, -.079); this.steam = new Steam(.12, .24); this.steam.position.set(p.x - .09, p.y + .19, p.z); g.add(this.steam); this.boil = 0; this.hot = 0; }
    this.table(add, std); this.sits(); this.sheet(); this.acts.add(p => this.near(p)); this.acts.add(p => this.sit(p));
  }
  // On the high table: marker pens, and two cables that hang down from the television and end there.
  table(add, std) {
    const [x, y, w, d] = TABLE, p = this.local(x, y), top = HIGH + .001, white = std(0xf1f1ee, .5); [[-.12, .1, .3], [.02, .16, -.5], [.2, .05, 1.2], [-.3, -.14, 2.2], [.1, -.17, .1], [.24, .13, -.15]].forEach(([a, b, r], i) => { const c = std([0xf7f7f2, 0x1d1f22, 0xc4312f, 0x2b62b8, 0x2e8b57, 0xe0a92e][i], .5), n = new THREE.Group(); for (const [m, l, o, q] of [[i ? white : c, .09, 0, .0075], [c, .042, .062, .0083], [c, .008, -.048, .0078]]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(q, q, l, 12).rotateZ(PI / 2), m); e.position.x = o; e.castShadow = true; n.add(e); } n.position.set(p.x + a, p.y + top + .0083, p.z + b); n.rotation.y = r; this.g.add(n); });
    const cable = std(0x141517, .6), plug = std(0x2a2c30, .5), tip = std(0xb9bcc0, .3, .8), tv = this.local(ROOM[2], y), X = tv.x - .06, E = p.x + w / 2; for (const [o, e, r] of [[-.07, .34, .12], [.06, .5, -.18]]) { const Z = p.z + o, C = new THREE.CatmullRomCurve3([V(X, 1.06, Z), V(X - .01, .8, Z), V(X - .1, .34, Z + o * .4), V((X + E) / 2, .13, Z + o), V(E + .07, .5, Z + o * .5), V(E + .035, HIGH - .05, Z), V(E - .02, top + .02, Z), V(E - .12, top + .006, Z + r * .2), V(E - e + .1, top + .005, Z + r * .8), V(E - e, top + .006, Z + r)].map(v => v.setY(v.y + p.y)), false, 'centripetal'); add(new THREE.TubeGeometry(C, 70, .0042, 7), cable, V());
      const q = C.getPoint(1), t = C.getTangent(1), h = new THREE.Group(); for (const [m, l, a, b, c] of [[plug, .036, .011, .02, .012], [tip, .012, .005, .013, .036]]) { const k = new THREE.Mesh(new THREE.BoxGeometry(l, a, b), m); k.position.x = c; k.castShadow = true; h.add(k); } h.position.copy(q); h.position.y = p.y + top + .006; h.rotation.y = Math.atan2(-t.z, t.x); this.g.add(h); }
  }
  local(x, y) { const [X, Z] = this.indoors.world(x, y); return V(X, this.y, Z).applyMatrix4(this.inv); }
  here(p) { const [x, y] = this.indoors.toPlan(p.x, p.z), [a, b, c, d] = ROOM; return Math.abs(p.y - this.y) < 1 && x > a && x < c && y > b && y < d && !this.player.pushing && !this.player.seat; }
  // Stand beside the chair, sit down on it sideways and turn to the table.
  sits() {
    const I = this.indoors, spin = I.D.origin[2], P = this.place = { kind: 'bench', seats: [], y: this.y }, add = (x, y, r, k, d, name, lift = 0) => {
      const side = [Math.cos(r), -Math.sin(r)], s1 = I.world(x, y), s0 = I.world(x + side[0] * k * d, y + side[1] * k * d), h = r + PI - spin, h0 = Math.atan2(s1[0] - s0[0], s1[1] - s0[1]), turn = Math.atan2(Math.sin(h - h0), Math.cos(h - h0)), on = q => Math.min(1, q / .55), round = q => smooth((q - .5) / .5), Y = this.y;
      P.seats.push({ indoor: true, stool: true, name, bench: P, k: P.seats.length, side: 1, by: s0, in: [s0], at: s1, x: s1[0], y: Y, z: s1[1], h, hands: { arm: .5, fore: 1, in: .16, lean: 0 }, pose: q => { const t = round(q); return { s: on(q), arm: .3 + .2 * t, fore: .45 + .55 * t, in: .16 * t, lean: 0 }; }, along(c, o) { const t = Math.sin(1.5 * on(c)) / Math.sin(1.5); o.x = s0[0] + (s1[0] - s0[0]) * t; o.z = s0[1] + (s1[1] - s0[1]) * t; if (o.y !== undefined) o.y = Y + lift * t; o.h = h0 + turn * round(c); return o; } }); };
    for (const [x, y, r, e] of CHAIRS) { const c = Math.cos(r) || 1; add(x, y, r, e * (Math.abs(c) > .5 ? Math.sign(c) : 1), Math.abs(c) > .5 && x === TABLE[0] ? 3.2 : 4.7, 'Bar chair', LIFT); } for (const [x, , own, e] of DESKS) add(x, DESK_Y + SEAT, PI, -e, 4.9, `${own[0].toUpperCase()}${own.slice(1)}’s chair`);
  }
  near(p) {
    if (!this.here(p)) return null; const I = this.indoors, P = this.player, k = I.group.localToWorld(this.kettle.clone()), d = Math.hypot(k.x - p.x, k.z - p.z), out = V(0, 0, -1).transformDirection(I.group.matrixWorld), off = b => { const w = b.wide / 2 / K - 1, [x, y] = I.toPlan(p.x, p.z), a = clamp(x, b.x - w, b.x + w); return { b, x: a, d: Math.hypot(a - x, ROOM[3] - y) * K }; };
    if (d < 1 && !this.boil) return { title: 'Kettle', at: { x: k.x, y: k.y + .1, z: k.z }, first: .4, actions: [{ label: this.hot > 0 ? 'Boil the water again' : 'Switch the kettle on', run: () => ask(P, { n: [out.x, out.z], lean: .1, at: o => o.set(k.x, k.y + .22, k.z) }, () => { this.boil = 9; motor('brew', 9, .9); }) }] };
    const n = this.boards.map(off).sort((a, b) => a.d - b.d)[0]; if (n.d > 1.75) return null; const [X, Z] = I.world(n.x, ROOM[3]); return { title: 'Dark board', at: { x: X, y: this.y + 1.5, z: Z }, hint: 'write on the board', actions: [{ label: 'Write on it', run: () => this.open(n.b) }, { label: 'Wipe it clean', when: () => n.b.marks.length > 0 || n.b.art, run: () => { n.b.wipe(); this.keep(); motor('paper', .5); } }] };
  }
  // The free chair you are closest to.
  sit(p) {
    if (!this.here(p)) return null; let b = null, m = 1.5; for (const s of this.place.seats) { const e = Math.min(Math.hypot(s.x - p.x, s.z - p.z), Math.hypot(s.in[0][0] - p.x, s.in[0][1] - p.z)); if (e < m && !this.people.picnic.taken(s) && !this.used(s)) { m = e; b = s; } }
    return b && { title: b.name, at: { x: b.x, y: b.y + .6, z: b.z }, actions: [{ label: 'Sit down', run: () => this.company.take(b) }] };
  }
  used(s) { return this.people.errands.everyone.some(q => q.on && Math.abs(q.pos.y - s.y) < 1 && Math.hypot(q.pos.x - s.x, q.pos.z - s.z) < .5); }
  keep() { try { localStorage.setItem(KEEP, JSON.stringify(this.boards.map(b => b.marks))); localStorage.setItem(GONE, JSON.stringify(this.boards.map(b => !b.art))); } catch { /* it stays until the page is closed */ } }
  // ---- the board from close up: draw with the mouse or a finger
  sheet() {
    const css = document.createElement('style'); css.textContent = '#board{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#0a0c0fcc}#board[hidden]{display:none}#board canvas{background:#14171a;border:6px solid #3b3f44;border-radius:6px;touch-action:none;cursor:crosshair;width:min(94vw,calc(72vh*var(--r)));height:auto}#board div{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}#board button{min-width:44px;height:44px;padding:0 16px;border-radius:10px;border:2px solid #ffffff40;background:#1d2a36;color:#fff;font:600 16px system-ui,sans-serif;cursor:pointer}#board button.ink{padding:0;border-radius:50%}#board button.now{border-color:#fff;box-shadow:0 0 0 3px #ffffff55}'; document.head.append(css);
    const E = this.el = document.createElement('div'); E.id = 'board'; E.hidden = true; E.setAttribute('role', 'dialog'); E.setAttribute('aria-label', 'Board'); const row = document.createElement('div'), btn = (text, run, ink) => { const b = document.createElement('button'); b.type = 'button'; if (ink) { b.className = 'ink'; b.style.background = ink; b.setAttribute('aria-label', text); } else b.textContent = text; b.onclick = () => { run(); }; row.append(b); return b; }, pens = [...INK.map((c, i) => btn(NAMES[i], () => pen(i), c)), btn('Eraser', () => pen(-1))], pen = i => { this.ink = i; pens.forEach((b, k) => b.classList.toggle('now', k === (i < 0 ? INK.length : i))); };
    btn('Undo', () => { const b = this.now; b.marks.pop(); b.draw(); }); btn('Wipe', () => this.now.wipe()); btn('Done', () => this.shut()); pen(0); this.slot = document.createElement('div'); E.append(this.slot, row); document.body.append(E);
    let m = null; const at = e => { const c = this.now.c, r = c.getBoundingClientRect(), s = r.width - 12; return [(e.clientX - r.left - 6) / s, (e.clientY - r.top - 6) / s].map(v => +v.toFixed(4)); };
    E.addEventListener('pointerdown', e => { if (e.target !== this.now?.c || m) return; e.preventDefault(); e.target.setPointerCapture?.(e.pointerId); m = { c: this.ink, p: at(e) }; this.now.marks.push(m); if (this.now.marks.length > 600) this.now.marks.shift(); this.now.line(this.now.c.getContext('2d'), m); });
    E.addEventListener('pointermove', e => { if (!m) return; const [x, y] = at(e), n = m.p.length; if (Math.hypot(x - m.p[n - 2], y - m.p[n - 1]) < .003 || n > 4000) return; m.p.push(x, y); this.now.line(this.now.c.getContext('2d'), m, n); }); for (const k of ['pointerup', 'pointercancel']) E.addEventListener(k, () => { m = null; });
    addEventListener('keydown', e => { if (!board.on) return; e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); this.shut(); } }, true);
  }
  open(b) { this.now = b; this.slot.replaceChildren(b.c); b.c.style.setProperty('--r', b.wide / TALL); board.on = true; this.player.keys?.clear(); this.el.hidden = false; this.unlock(); }
  shut() { if (!board.on) return; this.keep(); this.el.hidden = true; this.slot.replaceChildren(); board.on = false; board.at = performance.now(); this.back(); }
  update(dt) {
    if (this.boil > 0) { this.boil -= dt; if (this.boil <= 0) { this.boil = 0; this.hot = 40; const k = this.indoors.group.localToWorld(this.kettle.clone()); if (Math.hypot(k.x - this.player.pos.x, k.z - this.player.pos.z) < 8) motor('done', 0); } } else if (this.hot > 0) this.hot -= dt;
    const U = this.steam.material.uniforms, to = this.boil > 0 ? smooth((9 - this.boil) / 7) : clamp(this.hot / 40, 0, 1) * .5; U.k.value += (to - U.k.value) * Math.min(1, dt * 2); U.t.value += dt; this.steam.visible = U.k.value > .01; this.lamp.material.emissiveIntensity = this.boil > 0 ? 4 : 0;
  }
}
