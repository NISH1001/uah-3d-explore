// Phones and tablets, with one thumb or two. Left thumb: a stick that appears where you touch, or the steering wheel in a car. Right thumb: a stick that turns the view for as long as you hold it. Dragging anywhere else looks around too; a tap on the ground walks there.
// The view turns after you by itself while you walk, so that one thumb is enough, and leaves you alone while you look around.
import * as THREE from 'three';
const R = 54, DEAD = .13, RUN = 1.1, LOCK = 2, TAP = 11, AIM = 42, SPIN = 2.5, NOD = 1.3, turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), SEEN = 'touch-seen', LOOKS = 'look-stick';
// How far a stick is pushed, 0 to 1, with a round dead zone that does not make it jump: just past the zone is still next to nothing.
const push = (d, dead) => Math.max(0, Math.min(1, d) - dead) / (1 - dead);
export class Touch {
  // o: driving() in a car, tap(x, y) a tap on the scene, busy() somebody else moves the view
  constructor(canvas, player, active, o) {
    const $ = id => document.getElementById(id); Object.assign(this, o, { player }); this.base = $('stick'); this.knob = this.base.firstElementChild; this.eye = $('aim'); this.dot = this.eye.firstElementChild; this.vx = this.vy = 0; this.aim = null; try { this.sticks = localStorage.getItem(LOOKS) !== '0'; } catch { this.sticks = true; } this.both(this.sticks); this.show = $('lookhere'); this.look = this.move = null; this.rest = 9; this.locked = false; player.stick = { f: 0, s: 0, fast: 0 }; try { this.seen = !!localStorage.getItem(SEEN); } catch { this.seen = true; }
    canvas.addEventListener('pointerdown', e => {
      if (!active()) return; canvas.setPointerCapture?.(e.pointerId); const p = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() };
      if (!this.move && e.clientX < innerWidth * .5 && e.clientY > innerHeight * .34) { p.stop = this.locked; this.free(); this.move = p; const m = R + 8; p.l = Math.min(R, Math.max(22, p.x - 4)); p.b = Math.min(R, Math.max(22, innerHeight - p.y - 4)); this.base.style.cssText = `left:${Math.max(m, p.x)}px;top:${Math.min(innerHeight - m, p.y)}px;bottom:auto`; this.base.classList.add('on'); } else if (!this.look) this.look = p;
    });
    canvas.addEventListener('pointermove', e => {
      if (!active()) return; const L = this.look, M = this.move;
      if (L?.id === e.pointerId) { if (!L.on && Math.hypot(e.clientX - L.x0, e.clientY - L.y0) < TAP) return; if (!L.on) { L.on = true; L.x = e.clientX; L.y = e.clientY; this.learned(); } const q = (innerWidth < innerHeight ? 3.9 : 2.9) / Math.max(500, Math.min(900, Math.max(innerWidth, innerHeight))); player.yaw -= (e.clientX - L.x) * q; player.pitch = Math.min(1.2, Math.max(-1.2, player.pitch - (e.clientY - L.y) * q * .8)); L.x = e.clientX; L.y = e.clientY; this.rest = 0; }
      if (M?.id === e.pointerId) {
        if (!M.on && Math.hypot(e.clientX - M.x0, e.clientY - M.y0) < 5) return; M.on = true; const car = this.driving(); let x = e.clientX - M.x, y = car ? 0 : e.clientY - M.y; x /= x < 0 ? M.l : R; y /= y > 0 ? M.b : R; const d = Math.hypot(x, y), k = d > 1 ? 1 / d : 1; x *= k; y *= k; this.knob.style.transform = `translate(${x * R}px,${y * R}px)`;
        const g = push(d, DEAD) / (Math.min(1, d) || 1); if (car) { player.stick.s = x * g; return; } const fast = d > RUN || player.stick.fast && d > .92; Object.assign(player.stick, { f: -y * g, s: x * g, fast: fast ? 1 : 0 }); this.base.classList.toggle('run', !!fast); M.lock = d > LOCK && -y > .8; this.base.classList.toggle('lock', M.lock);
      }
    });
    const up = e => {
      const p = [this.look, this.move].find(q => q?.id === e.pointerId); if (!p) return; const tap = e.type === 'pointerup' && !p.on && !p.stop && performance.now() - p.t < 350; if (p === this.look) this.look = null;
      else if (p.lock && e.type === 'pointerup') { this.move = null; this.locked = true; Object.assign(player.stick, { f: 1, s: 0, fast: 1 }); this.knob.style.transform = `translate(0,${-R}px)`; } else this.release(); if (tap && active() && !this.driving()) this.tap(e.clientX, e.clientY);
    };
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, up);
    // The right stick: where it stands, so that holding its edge keeps turning. How fast is worked out in update().
    const E = this.eye, aim = e => { const b = E.getBoundingClientRect(), x = e.clientX - b.x - b.width / 2, y = e.clientY - b.y - b.height / 2, d = Math.hypot(x, y) || 1, k = push(d / AIM, .18) ** 1.5 / d, m = Math.min(1, AIM / d); this.aim.x = x * k; this.aim.y = y * k; this.dot.style.transform = `translate(${x * m}px,${y * m}px)`; };
    E.addEventListener('pointerdown', e => { if (!active() || this.aim) return; E.setPointerCapture?.(e.pointerId); this.aim = { id: e.pointerId }; E.classList.add('on'); aim(e); }); E.addEventListener('pointermove', e => { if (this.aim?.id === e.pointerId) aim(e); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) E.addEventListener(n, e => { if (this.aim?.id === e.pointerId) this.rested(); });
    // Browsers send a click only for the first finger. So that a button also works while the other thumb is on a stick, it is clicked here.
    let second = null; const under = e => e.target.closest?.('#hud button,#map:not(.big)'); document.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !e.isPrimary) second = { id: e.pointerId, b: under(e) }; }, true); document.addEventListener('click', () => second = null, true);
    document.addEventListener('pointerup', e => { const s = second; if (s?.id !== e.pointerId) return; const at = document.elementFromPoint(e.clientX, e.clientY); setTimeout(() => { if (second !== s) return; second = null; if (s.b && s.b.contains(at)) s.b.click(); }, 30); }, true);
    // Nothing for the browser in the scene: no swipe back from the edge, no zoom, no selection. While you type, a touch still puts the keyboard away.
    canvas.addEventListener('touchstart', e => { if (e.cancelable && !document.activeElement?.matches('input,textarea,select')) e.preventDefault(); }, { passive: false }); let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; this.reset(); } }); addEventListener('blur', () => this.reset());
    const hold = (b, on, off) => { b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); b.classList.add('down'); on(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { b.classList.remove('down'); off(); }); };
    hold($('jump'), () => player.keys.add('Space'), () => player.keys.delete('Space')); const pedal = () => { player.stick.f = (this.gas ? 1 : 0) - (this.brake ? 1 : 0); if (this.brake) player.stick.f = -1; }; for (const n of ['gas', 'brake']) hold($(n), () => { this[n] = true; pedal(); }, () => { if (this[n]) { this[n] = false; pedal(); } });
    for (const n of ['gesturestart', 'contextmenu']) document.addEventListener(n, e => e.preventDefault());
  }
  // Letting go of a locked run.
  free() { if (this.locked) this.release(); }
  release() { this.move = null; this.locked = false; Object.assign(this.player.stick, { f: this.gas || this.brake ? this.player.stick.f : 0, s: 0, fast: 0 }); this.base.classList.remove('on', 'run', 'lock'); this.base.style.cssText = ''; this.knob.style.transform = ''; }
  rested() { this.aim = null; this.eye.classList.remove('on'); this.dot.style.transform = ''; }
  // With the right stick or without it; kept for the next visit.
  both(on, keep) { this.sticks = on; document.body.classList.toggle('onestick', !on); if (keep) try { localStorage.setItem(LOOKS, on ? 1 : 0); } catch { /* asked again next time */ } }
  reset() { this.look = null; this.rested(); this.vx = this.vy = 0; this.gas = this.brake = false; this.release(); }
  learned() { if (this.seen) return; this.seen = true; this.show.hidden = true; try { localStorage.setItem(SEEN, 1); } catch { /* shown again next time */ } }
  update(dt) {
    const P = this.player, S = P.stick, car = this.driving(); if (car !== this.car) { this.car = car; this.reset(); } if (!this.seen) { this.show.hidden = car; if ((this.age = (this.age || 0) + dt) > 14) this.learned(); } { const A = this.aim, e = 1 - Math.exp(-(A ? 14 : 24) * dt); this.vx += ((A?.x || 0) - this.vx) * e; this.vy += ((A?.y || 0) - this.vy) * e; if (Math.abs(this.vx) + Math.abs(this.vy) > .002) { P.yaw -= this.vx * SPIN * dt; P.pitch = Math.min(1.2, Math.max(-1.2, P.pitch - this.vy * NOD * dt)); } }
    if (this.look?.on || this.aim) this.rest = 0; else this.rest += dt; if (this.locked && P.frozen) this.release();
    if (car || this.rest < .9 || P.frozen || P.seat || this.busy()) return; const n = Math.hypot(S.f, S.s), k = Math.min(1, (this.rest - .9) / .6);
    if (P.mode !== 'walk') { if (Math.abs(P.speed) > .8) P.yaw += turn(P.yaw, P.heading) * (1 - Math.exp(-2.2 * k * dt)); } else if (n > .2) P.yaw -= S.s / n * Math.min(1, n) * (S.f < -.5 * n ? .8 : 1.35) * k * dt; else return;
    P.pitch += (-.1 - P.pitch) * (1 - Math.exp(-.8 * k * dt));
  }
  // Splits a keyboard hint such as "Reception. O  take a badge" into a message and the label for the action button.
  static hint(t) { const m = t.match(/^(.*?)\s*(?:\bO  |Press G or click to )(.*)$/); return m ? [m[1], m[2][0].toUpperCase() + m[2].slice(1)] : [t, '']; }
}
// Where a tap meets the world: a point to stand on, or null. Up against a wall it is the floor in front of it.
const RAY = new THREE.Raycaster(), NDC = new THREE.Vector2();
export function ground(x, y, camera, physics, R3) {
  RAY.setFromCamera(NDC.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera); const { origin: o, direction: d } = RAY.ray, F = R3.QueryFilterFlags, hit = physics.world.castRayAndGetNormal(new R3.Ray(o, d), 70, true, F.EXCLUDE_DYNAMIC | F.EXCLUDE_KINEMATIC | F.EXCLUDE_SENSORS); if (!hit) return null;
  const p = o.clone().addScaledVector(d, hit.timeOfImpact), n = hit.normal; if (n.y > .6) return p; const l = Math.hypot(n.x, n.z); if (l < .3) return null; p.x += n.x / l * .6; p.z += n.z / l * .6; const down = physics.world.castRay(new R3.Ray(p, { x: 0, y: -1, z: 0 }), 5, true, F.EXCLUDE_DYNAMIC | F.EXCLUDE_KINEMATIC); if (!down) return null; p.y -= down.timeOfImpact; return p;
}
// A ring on the ground where you are going.
export class Spot {
  constructor(scene) { this.m = new THREE.Mesh(new THREE.RingGeometry(.24, .33, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe6cc, transparent: true, depthWrite: false, toneMapped: false })); this.m.visible = false; this.m.renderOrder = 2; scene.add(this.m); }
  at(p) { this.m.position.set(p.x, p.y + .04, p.z); this.m.visible = true; this.t = 0; }
  update(dt, going) { const m = this.m; if (!m.visible) return; this.t += dt; if (!going && this.t > .5) m.visible = false; const k = Math.max(0, 1 - this.t / .35); m.scale.setScalar(1 + k * 1.4); m.material.opacity = .85 - k * .5; }
}
