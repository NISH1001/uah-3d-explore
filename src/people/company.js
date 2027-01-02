// Sitting under the tree together: Paradox offers it, you decide, he leads the way, and you sit down beside him. Sitting on a bench or at a table (src/activities/picnic.js) works the same way, without him. Any movement key gets you up again.
import { seated } from '../activities/picnic.js';
import { along, calm, upright, lie, DROP, still } from './calm.js';
import { TREE } from './talk.js';
import { sit } from './sit.js';
import RAPIER from '@dimforge/rapier3d-compat';
let last = ''; const pick = a => { let l; do l = a[Math.floor(Math.random() * a.length)]; while (l === last); return last = l; }, turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'], DOWN = 3.6, UP = 2.6;
export const JOIN = /\b(can|may|could|shall|should) (i|we) (please )?(join you|sit with you|sit (down )?(here|together|beside you|next to you)|meditate)\b|\b(meditate|sit) (down )?with (me|you|us)\b|\b(let ?us|lets) (all )?(go )?(and )?(meditate|sit under)\b|\bmeditate together\b|\bi(d| would| want| ?ll| will)? ?(like |love )?(to )?join you\b/i, asks = t => !/\b(bench|table|chair)/i.test(t) && JOIN.test(t.replace(/[’']/g, ''));
const YES = /^\W*(yes|yeah|yep|yup|sure|ok|okay|alright|gladly|please|why not|of course|absolutely|i would|id love|id like|lets|count me in|im in|join)\b/i, NO = /^\W*(no|nope|nah|not now|not today|maybe later|later|another time|sorry|i cant|cant)\b/i;

export class Company {
  constructor(o) {
    Object.assign(this, o); this.at = -1e4; this.state = null; this.c = 0; const E = this.el = document.createElement('div'); E.id = 'offer'; E.hidden = true; E.setAttribute('role', 'group'); E.setAttribute('aria-label', 'Join Paradox?');
    for (const [key, text, yes] of [['O', 'Join him', true], ['N', 'Not now', false]]) { const b = document.createElement('button'), k = document.createElement('b'); b.type = 'button'; k.textContent = key; b.append(k, ' ' + text); b.onclick = () => this.answer(yes); E.append(b); } document.getElementById('hud').append(E);
    addEventListener('keydown', e => { if (!this.offered || this.busy() || e.repeat || e.metaKey || e.ctrlKey) return; const k = { KeyO: true, KeyY: true, KeyN: false }[e.code]; if (k === undefined) return; e.preventDefault(); e.stopImmediatePropagation(); if (performance.now() - this.shown > 700) this.answer(k); }, true);      // a moment to read it, so that nobody says yes by accident
  }
  get offered() { return !!this.people.talk?.offer; }
  // A conversation starts. He always offers while he sits there or is on his way, and now and then otherwise.
  greet(T) {
    const { p } = T, E = p.errand; if (!p.para || this.state || E?.still && E.spot?.bench) return; const here = E?.still, there = here || p.goal?.k === 'calm' || E?.kind === 'go' && E.to?.tree; if (here) T.line = pick(TREE.hi); if (!there && (E || Math.random() > .35)) return;
    T.line = here ? `${T.line} ${pick(TREE.here)}` : pick(TREE.offer); T.offer = true;
  }
  invite(T) { if (T && !this.state) T.offer = true; }
  // Yes or no in words, while the question is open. Null: they said something else.
  heard(text) { const t = text.replace(/[’']/g, ''); return asks(t) || YES.test(t) ? true : NO.test(t) ? false : null; }
  answer(yes) {
    const T = this.people.talk; if (!T?.offer) return; T.offer = false; const { p } = T; this.show(false); if (yes) { this.begin(p, true); return; }
    T.live = T.typing = false; T.q = null; T.line = pick(TREE.no); T.idle = 0; this.people.speak(); this.note?.(p, '(The visitor would rather not sit with you now.)', T.line);
  }
  show(on) { if (this.el.hidden !== on) return; this.el.hidden = !on; if (on) { this.shown = performance.now(); if (document.pointerLockElement) { this.at = this.shown; document.exitPointerLock(); this.free = true; } } else if (this.free) { this.free = false; this.lock(); } }
  // Agreed. He gets up if he has to and leads the way; if he is sitting there already, there is only the sitting down.
  async begin(p) {
    const { people, errands, player, guide } = this; if (this.state) return; const S = people.tree.spots[0], E0 = p.errand, there = E0?.still && E0.spot === S; const line = pick(there ? TREE.yesHere : TREE.yes); this.note?.(p, '(The visitor says yes and comes to sit with you under the tree.)', line); if (people.talk) people.stop(line); guide.stop(); this.host = p; this.said = 25 + Math.random() * 20; this.gone = false;
    if (there) { E0.left = Math.max(E0.left, 200); return this.sit(); }
    errands.agents.stop(p); p.then = null; const me = this.state = 'lead', E = errands.take(p); E.queue = []; const to = { name: 'the tree', x: S.by[0], z: S.by[1], landing: (x, z) => [x, z] }; if (!E.goTo(to, false)) { this.state = null; p.say('Hm. I can’t find the way to my own tree. Another time.', 4); return; }
    const ctl = this.ctl = new AbortController(); let r; try { r = await E.report(ctl.signal); } catch { return; } if (this.state !== me || this.ctl !== ctl) return; if (!r.ok || p.errand !== E) { this.state = null; return; }
    E.calm(S, 260); p.say(pick(TREE.start), 4); this.state = 'wait'; this.left = 120;      // he sits down; you do when you are close
  }
  seat() { const S = this.people.tree.spots[0], H = this.errands.terrain, f = [-Math.sin(S.h), -Math.cos(S.h)], P = this.player.cur, at = s => ({ x: S.x + f[0] * .1 - f[1] * 1.3 * s, z: S.z + f[1] * .1 + f[0] * 1.3 * s, h: S.h, side: s }), taken = q => this.errands.everyone.some(o => o !== this.host && o.on && Math.hypot(o.pos.x - q.x, o.pos.z - q.z) < .8), L = [at(1), at(-1)].sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)); return lie(L.find(q => !taken(q)) || L[0], H); }
  sit() { const { player } = this; if (player.mode !== 'walk') player.setMode('walk'); this.spot = this.seat(); this.state = 'walk'; this.t = 0; }
  // A seat on a bench or at a table: walk round to it, sit down, and later the same way back.
  take(s) {
    const { player } = this, P = player.cur; if (this.state || player.seat) return; if (player.mode !== 'walk') player.setMode('walk'); this.guide.stop(); this.host = null; this.bench = this.spot = s; this.let = false; this.state = 'walk'; this.c = 0; player.vel.set(0, 0, 0);
    this.pts = [...(s.indoor ? [] : this.people.picnic.round(P, s)), s.by, ...s.in]; if (Math.hypot(s.by[0] - P.x, s.by[1] - P.z) > Math.hypot(s.in[0][0] - P.x, s.in[0][1] - P.z)) this.pts = this.pts.filter(q => q !== s.by); player.seat = this.hold();
  }
  hold() { return { c: 0, fixed: !!this.bench, stand: () => this.stand(), leave: () => this.leave() }; }
  // Along the points, at a stroll. True once there.
  go(dt) {
    const { player } = this, P = player.cur, n = this.pts[0], y = this.bench?.indoor ? this.bench.y : this.people.ground(n ? P.x : this.spot.x, n ? P.z : this.spot.z); P.y += (y - P.y) * (1 - Math.exp(-14 * dt)); if (!n) { player.speed = 0; player.prev.copy(P); return true; }
    const x = n[0] - P.x, z = n[1] - P.z, r = Math.hypot(x, z), v = 1.5 * dt; if (r <= v) { P.x = n[0]; P.z = n[1]; this.pts.shift(); } else { P.x += x / r * v; P.z += z / r * v; player.heading += turn(player.heading, Math.atan2(-x, -z)) * (1 - Math.exp(-10 * dt)); } player.speed = 1.4; player.prev.copy(P); return false;
  }
  // By yourself, wherever you are, facing the way you face. Indoors and on steps the floor is taken as level. With a wall close behind you, you end up a little further forward.
  alone() {
    const { player } = this, P = player.cur, H = this.errands.terrain, h = player.heading, b = [Math.sin(h), Math.cos(h)], W = player.physics.world; if (this.state || player.frozen || this.guide.on) return false;
    const wall = W.castRay(new RAPIER.Ray({ x: P.x, y: P.y + .5, z: P.z }, { x: b[0], y: 0, z: b[1] }), .75, true, RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC | RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC), k = wall ? 0 : .26, s = this.spot = lie({ x: P.x + b[0] * k, z: P.z + b[1] * k, h, side: 1 }, H); if (Math.abs(H(P.x, P.z) - P.y) > .3 || s.fall.some(f => Math.abs(f) > .5)) s.fall = [0, 0];
    if (player.mode !== 'walk') player.setMode('walk'); this.host = null; this.gone = true; this.said = 1e9; this.state = 'walk'; this.t = 0; return true;
  }
  // Up again, slowly; `now` when the player is already somewhere else.
  stand() { if (this.bench && this.state === 'walk') { this.state = 'out'; this.pts = [this.spot.by]; } else if (this.state === 'sit') { this.state = 'up'; const p = this.host, E = p?.errand; if (E?.still && !p.talking && !this.gone) { E.left = Math.min(E.left, 60 + Math.random() * 60); E.over = pick(TREE.end); if (!(p.talk > 0)) p.say(pick(TREE.left), 4); } } else if (this.state === 'walk') { this.state = null; this.player.auto = null; } }
  leave() { const { player } = this; if (this.state === 'lead') return; if (this.state === 'walk') player.auto = null; if (player.seat) { player.seat = null; if (this.bench) { player.rig.root.position.y = 0; player.speed = 0; player.vel.set(0, 0, 0); } else upright(player.rig); if (this.was !== undefined) { player.third = this.was; if (this.cat()) this.cat().third = this.was; } player.held = true; } this.bench = null; this.was = undefined; this.c = 0; this.state = null; }
  update(dt) {
    const { player, people, host: p } = this, T = people.talk, P = player.cur; this.show(!!T?.offer && !T.q && !T.live); if (!this.state) return; const S = people.tree.spots[0], calm_ = p?.errand?.still && p.errand.spot === S;
    if (this.state === 'lead') { if (!p.on || p.errand?.kind !== 'go' && p.errand?.kind !== 'wait') { this.ctl.abort(); this.state = null; } return; }
    if (this.state === 'wait') { if (!calm_ || (this.left -= dt) < 0) this.state = null; else if (Math.hypot(P.x - S.x, P.z - S.z) < 6 && !player.frozen && !T) this.sit(); return; }
    let wants = !player.frozen && (MOVE.some(k => player.keys.has(k)) || Math.hypot(player.stick?.f || 0, player.stick?.s || 0) > .2);
    const B = this.bench; if (B) { this.let ||= !wants; wants &&= this.let; }      // a key still held from walking up to it does not count
    if (this.state === 'out') { if (this.go(dt)) this.leave(); return; }
    if (this.state === 'walk' && B) { if (wants || this.guide.on || this.cat()) { this.stand(); return; } if (!this.go(dt)) return; player.heading += turn(player.heading, B.along(0, V).h) * (1 - Math.exp(-9 * dt)); if (Math.abs(turn(player.heading, V.h)) > .12) return; this.start(); }
    else if (this.state === 'walk') {
      if (wants || this.guide.on || this.cat()) { this.stand(); return; } along(0, this.spot, V); const x = V.x - P.x, z = V.z - P.z, r = Math.hypot(x, z); this.t += dt; if (r > 9) { this.stand(); return; } if (r > .3 && this.t < 6) { player.auto = { x: x / r, z: z / r }; return; }
      player.auto = null; const k = 1 - Math.exp(-5 * dt); P.x += x * k; P.z += z * k; player.heading += turn(player.heading, this.spot.h) * k; if (r > .03 || Math.abs(turn(player.heading, this.spot.h)) > .06) return;
      this.start(); if (calm_) p.errand.over = pick(TREE.first);
    }
    if (this.state === 'sit') { this.c = Math.min(1, this.c + dt / (B ? B.over ? 2.6 : B.stool ? 2.3 : 1.5 : DOWN)); if (wants || this.guide.on || this.cat()) this.stand(); } else if ((this.c -= dt / (B ? B.over ? 2.2 : B.stool ? 1.9 : 1.2 : UP)) <= 0) { if (B) { this.c = player.seat.c = 0; player.rig.root.position.y = 0; this.state = 'out'; this.pts = [...[...B.in].reverse(), B.by]; } else this.leave(); return; }
    player.seat.c = this.c; if (B) { B.along(soft(this.c), P); player.heading = P.h; } else { along(this.c, this.spot, P); player.heading = this.spot.h; } player.prev.x = P.x; player.prev.z = P.z; player.speed = 0;
    // the view: from behind, a little to the side, so that he is in it as well. The first move of the mouse and it is yours.
    if (this.view > 0 && this.state === 'sit') { if (this.yaw !== undefined && Math.abs(turn(this.yaw, player.yaw)) > .004 || T) this.view = 0; else { this.view -= dt; const k = still.matches ? 1 : 1 - Math.exp(-2.2 * dt); player.yaw += turn(player.yaw, this.spot.h + this.spot.side * .5) * k; player.pitch += (-.1 - player.pitch) * k; this.yaw = player.yaw; } } else this.yaw = undefined;
    if (T) this.said = Math.max(this.said, 18); if (this.state === 'sit' && this.c === 1) { if (!calm_) this.gone = true; else if ( !T && (this.said -= dt) < 0) { this.said = 40 + Math.random() * 35; p.say(pick(TREE.quiet), 6); } }
  }
  start() { const { player } = this; this.was = player.third; this.state = 'sit'; this.c = 0; player.third = true; player.vel.set(0, 0, 0); this.view = 2.2; player.seat = this.hold(); }
  // Laid over the player's own standing pose.
  pose(t, talking) { const { player } = this; if (!player.seat || !this.state) return; if (this.bench) { if (this.c > 0) { const o = seated(this.bench, soft(this.c)); sit(player.rig, o.s, t, { lookX: player.lookX * .8, lookY: player.lookY, ...o }); } return; } calm(player.rig, this.c, t + 1.3, { lookY: 0, awake: talking ? 1 : 0, fall: this.spot.fall }); }
  hint(touch) { return this.state === 'sit' ? touch ? 'Use the left stick to stand up.' : 'Move to stand up.' : this.state === 'lead' ? 'Walk with Paradox to his tree' : this.state === 'wait' ? 'Come closer to sit down beside Paradox' : ''; }
}
const V = { x: 0, z: 0 }, soft = c => c * c * (3 - 2 * c);
