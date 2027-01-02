// Computers you can go up to: your own desk and free ones to use, friends' screens to look at, and locked ones to leave alone.
import * as THREE from 'three';
import { sit } from '../people/sit.js';
import { touch } from '../player/lite.js';
import { Pond } from './pond.js';
import { TRIES } from './shows.js';
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), pick = a => a[Math.floor(Math.random() * a.length)], big = s => s[0].toUpperCase() + s.slice(1), MINE = 'paradox', V = new THREE.Vector3(), AIM = new THREE.Vector3(), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), NONE = { x: 0, y: 0, z: 0 };
// What can be done at the computer in reach: [{ label, run }], or null when there is none.
export const computerActions = desk => desk.actions();
export class Desk {
  constructor(o) {
    Object.assign(this, o); this.k = 0; this.to = 0; this.at = -1e4; const where = q => this.aware.space(q.pos).name;
    this.pond = new Pond({ clock: this.clock, commands: { ...Object.fromEntries(['firefox', 'browser', 'open', 'xdg-open', 'chromium', 'google'].map(n => [n, c => { const t = c.args.filter(a => !a.startsWith('-')).join(' ').slice(0, 2000); setTimeout(() => this.pond.browse(t && (n === 'google' ? 'find:' + t : t)), 60); return `${t ? 'Opening ' + t.replace(/[^\x20-\x7e]/g, '?').slice(0, 80) : 'Here it is'}, in the Browser tab.\n`; }])), leave: () => { setTimeout(() => this.pond.close(), 60); return 'See you.\n'; }, friends: () => this.errands.everyone.filter(q => q.name && q.on && !q.car).map(q => `${q.name.padEnd(9)} ${where(q)}`).sort().join('\n') + '\n', turtles: () => `${this.turtles.list.filter(t => t.dry).length} turtles in the sun, ${this.turtles.list.filter(t => !t.dry).length} in the water. One may be a rock.\n` }, onClose: () => { this.at = performance.now(); this.get_up(); this.back(); } });
    this.screens.mine = (seat, side) => seat === this.seat && this.k > .5 || this.used === seat && this.left > 0 ? side === 2 ? ['terms', 1.4] : side && seat.panes.length > 2 ? ['web', .3] : [side ? 'pond2' : 'pond', side ? 20 : this.pond.on ? .5 : 4] : null; this.screens.paint = (q, seat, side, k) => k.startsWith('pond') ? (this.pond.paint(q, side), true) : false;
    const el = this.el = document.createElement('div'); el.id = 'deskpick'; el.hidden = true; document.getElementById('hud').append(el); el.addEventListener('keydown', e => { e.stopPropagation(); const L = [...el.querySelectorAll('button')], i = L.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); L[(i + d + L.length) % L.length].focus(); } else if (e.key === 'Escape') { e.preventDefault(); this.shut(true); } else if (L[+e.key - 1]) { e.preventDefault(); L[+e.key - 1].click(); } });
    // Sitting without the panel open, or leaning in to a screen: moving gets you up again.
    addEventListener('keydown', e => { if (!this.seat && !this.lean || this.pond.on || this.picking || !document.getElementById('pause').hidden || document.getElementById('phone').contains(e.target) || e.metaKey || e.ctrlKey || e.code === 'Escape' || e.code === 'KeyT') return; e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat) return; if (this.lean) return this.stop(); if (e.code === 'KeyO' || e.code === 'Enter') this.use(); else if (/^(Key[WASD]|Arrow|Space)/.test(e.code)) this.get_up(); }, true);
  }
  get picking() { return !this.el.hidden; }
  // Something of this has the keyboard.
  get on() { return this.pond.on || this.picking; }
  get still() { return !!this.seat || !!this.lean; }
  // The desk you stand at, on the side of the chair, and turned to it.
  near() {
    const P = this.player, p = P.pos; if (P.bike || P.skate || P.intro || !(this.indoors.group.visible)) return null; let best = null, m = 1.5;
    for (const s of this.indoors.seats) { if (!s.panes || Math.abs(p.y - s.y) > .8) continue; const [x, z] = s.desk, a = Math.hypot(p.x - s.at[0], p.z - s.at[1]), fx = s.at[0] - x, fz = s.at[1] - z, L = Math.hypot(fx, fz), side = ((p.x - x) * fx + (p.z - z) * fz) / L, off = Math.abs(turn(P.yaw, Math.atan2(p.x - x, p.z - z))); if (a > 1.35 || side < .15 || off > 1.25) continue; const v = a + off * .5; if (v < m) { m = v; best = s; } } return best;
  }
  // whose it is, and who sits there
  state(s) { const who = this.screens.sitter(s), own = s.own && s.own !== 'nobody' ? s.own : ''; return { who, own, free: !who && (own === MINE || !own && !s.who?.pos), name: own ? big(own) : who?.name || '' }; }
  actions() {
    if (this.seat) return [{ label: 'Use the computer', run: () => this.open() }, { label: 'Get up', run: () => this.get_up() }]; const s = this.near(); if (!s) return null; const { who, own, free, name } = this.state(s), look = { label: 'Look at the screen', run: () => this.peek(s) };
    if (free) return [{ label: 'Open the Linux computer', run: () => { this.sit(s); this.open('linux'); } }, { label: 'Open the web browser', run: () => { this.sit(s); this.open('web'); } }, { label: 'Just sit down', run: () => this.sit(s) }]; if (who) return [{ label: `Ask ${who.name || 'about this'}${who.name ? ' about this' : ''}`, run: () => this.ask(who) }, look, ...(own === MINE ? [{ label: 'Ask for your chair', run: () => this.shoo(who) }] : [])];
    return [{ label: 'Guess the password', run: () => { s.note = pick([...(TRIES[own] || []), ...TRIES.any]); s.tried = 9; s.panes.forEach(i => { this.screens.list[i].was = ''; }); this.peek(s); } }, look];
  }
  // Somebody at work is always right in front of their screen: there the list comes first, with talking on it.
  get leads() { const s = !this.on && !this.still && this.first(); return !!s && !!this.screens.sitter(s); }
  // The same for src/player/actions.js: acts.add(() => desk.thing()).
  thing() { if (this.on || this.still) return null; const s = this.first(), actions = s && this.actions(); if (!actions) return null; const { own, name } = this.state(s), a = this.screens.list[s.panes[0]].at; return { title: own === MINE ? 'Your computer' : name ? name + '’s computer' : 'Computer', at: { x: a.x, y: a.y, z: a.z }, actions }; }
  // Whoever is right in front of you comes first, unless you look at a computer nobody sits at.
  first() { const s = this.near(); if (!s) return null; const p = this.people.nearby(this.player), P = this.player; if (p) { const off = (x, z) => Math.abs(turn(P.yaw, Math.atan2(P.pos.x - x, P.pos.z - z))), who = this.screens.sitter(s); if (p !== who && off(p.pos.x, p.pos.z) + .15 < off(...s.desk)) return null; } return s; }
  hint() { if (this.lean) return touch ? 'O  Step back' : 'Any key to step back'; if (this.seat) return `O  use the computer${touch ? '' : ', any move key to get up'}`; const s = this.first(); if (!s) return ''; const { who, own, free, name } = this.state(s); return free ? `${own === MINE ? 'Your desk' : 'A free computer'}. O  use it` : who ? `O  talk to ${who.name || 'them'}, or look at the screen` : `${name ? name + '’s computer' : 'Somebody’s computer'}, locked. O  look`; }
  use() { if (this.lean) { this.stop(); return true; } if (!this.seat && !this.first()) return false; const L = this.actions(); if (!L) return false; this.ask_(L); return true; }
  // A plain list to choose from, until src/player/actions.js takes over.
  ask_(L) { this.at = performance.now(); this.player.keys.clear(); this.held = this.player.frozen; this.player.frozen = true; this.el.replaceChildren(...L.map((a, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = `${touch ? '' : i + 1 + '  '}${a.label}`; b.onclick = () => { this.shut(); a.run(); if (!this.on && !this.people.talk) this.back(); }; return b; }), ...(() => { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Never mind'; b.onclick = () => this.shut(true); return [b]; })()); this.el.hidden = false; this.unlock(); this.el.querySelector('button').focus({ preventScroll: true }); }
  shut(back) { if (!this.picking) return; this.at = performance.now(); this.el.hidden = true; this.player.frozen = this.still; if (back) this.back(); }
  ask(who) { const n = this.people.nearby; this.people.nearby = () => who; try { this.people.start(this.player); } finally { this.people.nearby = n; } }
  shoo(who) { who.say('Your chair. Your bugs, too.', 3); const C = this.people; if (who.inn?.seat) { for (const k of Object.keys(C.door || {})) C.door[k] = 0; who.act.left = .8; } }
  open(view) { if (!this.seat) return; if (this.people.talk) this.people.stop('See you.'); this.at = performance.now(); this.unlock(); this.pond.open(view); }
  sit(s) {
    const P = this.player; if (this.seat) return; if (this.people.talk) this.people.stop('See you.'); this.guide.stop(); P.setMode('walk'); P.keys.clear(); const w = s.who; if (w?.inn && w.inn.seat === s) { w.inn.seat = null; w.inn.path = []; w.act.left = 2; } s.who = 'you'; this.seat = this.used = s; this.left = 25; this.from = P.cur.clone(); this.yaw = P.yaw; this.h = P.heading; this.goal = new THREE.Vector3(s.at[0], s.y, s.at[1]); this.to = 1; P.frozen = true; P.vel.set(0, 0, 0); P.speed = 0; P.sat = (dt, R) => this.pose(dt, R);
  }
  get_up() { if (this.seat) { this.to = 0; this.pond.close(); } }
  drop() { const P = this.player, s = this.seat; if (!s) return; if (s.who === 'you') s.who = null; this.seat = null; this.k = this.to = 0; P.sat = null; P.frozen = false; P.keys.clear(); if (P.rig) P.rig.root.position.y = 0; }
  peek(s) { this.lean = s; this.player.frozen = true; this.player.keys.clear(); this.lk = 0; }
  stop() { this.lean = null; if (this.gone) { this.gone.visible = true; this.gone = null; } this.player.body.visible = true; this.player.frozen = this.still; }
  pose(dt, R) {
    const P = this.player, s = this.seat, k = this.k * this.k * (3 - 2 * this.k), t = performance.now() / 1000, type = this.pond.on; P.person.rotation.set(0, 0, 0); P.person.position.set(0, 0, 0); P.body.rotation.x = P.body.rotation.z = 0; P.cycle.visible = P.board.visible = false; if (!s) return;
    if (!s.stand) return sit(R, k, t, { typing: type, lookX: type ? -.05 : 0, lookY: 0 }); R.root.position.y = 0; R.pose('hips', 0, Math.sin(t * .4) * .015); R.pose('spine', .03 + Math.sin(t * 1.5) * .008); R.pose('head', 0); for (const [i, e] of ['L', 'R'].entries()) { const d = i ? 1 : -1; R.pose('thigh' + e, .02, d * .03); R.pose('shin' + e, -.03); R.pose('arm' + e, .3 * k, -d * .04); R.pose('fore' + e, 1.2 * k + (type ? Math.sin(t * 13 + i * 2) * .03 : 0), -d * .2 * k); }
  }
  update(dt) {
    this.pond.update(dt); const P = this.player, s = this.seat; if (this.lean && Math.hypot(P.cur.x - this.lean.at[0], P.cur.z - this.lean.at[1]) > 4) this.stop();      // carried off while leaning in
    for (const q of this.indoors.seats) if (q.tried > 0 && (q.tried -= dt) <= 0) { q.note = ''; q.panes?.forEach(i => { this.screens.list[i].was = ''; }); } if (!s && this.used) this.left -= dt;
    if (touch && this.still && !this.on && P.stick && Math.hypot(P.stick.f, P.stick.s) > .3) this.lean ? this.stop() : this.get_up(); if (!s) return; if (P.cur.distanceTo(this.goal) > 9) { this.pond.close(); return this.drop(); }      // carried off to somewhere else
    this.k = Math.max(0, Math.min(1, this.k + (this.to - this.k > 0 ? 1 : -1) * dt / .55 * (this.k === this.to ? 0 : 1))); const e = this.k * this.k * (3 - 2 * this.k); P.cur.lerpVectors(this.from, this.goal, e); P.prev.copy(P.cur); P.pos.copy(P.cur); P.heading = this.h + turn(this.h, s.h) * e; P.body.position.copy(P.pos); P.body.rotation.y = P.heading; if (this.to === 1) P.yaw += turn(P.yaw, s.h) * (1 - Math.exp(-5 * dt)); if (!this.to && this.k <= 0) this.drop();
  }
  // Over your shoulder while you sit, close to the glass when you lean in. Eased, so that nothing jumps.
  view(dt, camera) {
    const s = this.lean || this.seat; if (this.gone) { this.gone.visible = true; this.gone = null; } if (!s) { this.lk = 0; return; } const S = this.screens.list, a = S[s.panes[0]], b = S[camera.aspect > 1 ? s.panes.at(-1) : s.panes[0]], mid = AIM.copy(a.at).add(b.at).multiplyScalar(.5), out = a.out, two = a !== b, many = s.panes.length > 2 && two; if (many) { mid.copy(a.at); mid.y += .17; }
    if (this.lean) { this.lk = Math.min(1, (this.lk || 0) + dt / .5); const w = many ? 1.5 : two ? 1.16 : .56, half = Math.tan(camera.fov * Math.PI / 360), d = Math.max(.42, (w / 2 + .03) / (half * Math.min(camera.aspect, two ? 3 : 2)), many ? .82 : 0); V.copy(mid).addScaledVector(out, Math.min(d, 1.05)); V.y += .03; const who = this.screens.sitter(s); if (who?.g?.visible && this.lk > .35) { this.gone = who.g; who.g.visible = false; } this.player.body.visible = this.lk < .35; }      // through their eyes: no head in the way
    else { const wide = innerWidth > 1000, rx = -out.z, rz = out.x, head = new THREE.Vector3(this.goal.x, s.y + (s.stand ? 1.6 : 1.42), this.goal.z), dir = new THREE.Vector3(out.x * .9 - rx * .62, .22, out.z * .9 - rz * .62).normalize(); const far = Math.min(this.indoors.boom(head, dir, NONE, 1.5), this.player.physics.roam(head, dir, 1.5, .12)); V.copy(head).addScaledVector(dir, Math.max(.25, far)); if (wide && this.pond.on) { mid.x -= rx * .75; mid.z -= rz * .75; } this.player.body.visible = far > .5; }
    const e = this.lean ? this.lk : this.k, k = e * e * (3 - 2 * e); M4.lookAt(V, mid, camera.up); Q.setFromRotationMatrix(M4); camera.position.lerp(V, k); camera.quaternion.slerp(Q, k);
  }
}
