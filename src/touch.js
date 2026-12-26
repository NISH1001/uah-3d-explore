// Phones and tablets, with one thumb or two. Left thumb: a stick that appears where you touch, or the steering wheel in a car. Drag anywhere else to look; a tap on the ground walks there.
// The view turns after you by itself while you walk, so that one thumb is enough, and leaves you alone while you look around.
import * as THREE from 'three';
const R = 54, DEAD = .14, RUN = 1.1, LOCK = 2, TAP = 11, turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), SEEN = 'touch-seen';
export class Touch {
  // o: driving() in a car, tap(x, y) a tap on the scene, busy() somebody else moves the view
  constructor(canvas, player, active, o) {
    const $ = id => document.getElementById(id); Object.assign(this, o, { player }); this.base = $('stick'); this.knob = this.base.firstElementChild; this.show = $('lookhere'); this.look = this.move = null; this.rest = 9; this.locked = false; player.stick = { f: 0, s: 0, fast: 0 }; try { this.seen = !!localStorage.getItem(SEEN); } catch { this.seen = true; }
    canvas.addEventListener('pointerdown', e => {
      if (!active()) return; canvas.setPointerCapture?.(e.pointerId); const p = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() };
      if (!this.move && e.clientX < innerWidth * .5 && e.clientY > innerHeight * .34) { p.stop = this.locked; this.free(); this.move = p; const m = R + 8; p.x = Math.max(m, p.x); p.y = Math.min(innerHeight - m, p.y); this.base.style.cssText = `left:${p.x}px;top:${p.y}px;bottom:auto`; this.base.classList.add('on'); if (Math.hypot(p.x - e.clientX, p.y - e.clientY) > R * DEAD) { p.x0 = e.clientX; } } else if (!this.look) this.look = p;
    });
    canvas.addEventListener('pointermove', e => {
      if (!active()) return; const L = this.look, M = this.move;
      if (L?.id === e.pointerId) { if (!L.on && Math.hypot(e.clientX - L.x0, e.clientY - L.y0) < TAP) return; if (!L.on) { L.on = true; L.x = e.clientX; L.y = e.clientY; this.learned(); } const q = 2.9 / Math.max(500, Math.min(900, Math.max(innerWidth, innerHeight))); player.yaw -= (e.clientX - L.x) * q; player.pitch = Math.min(1.2, Math.max(-1.2, player.pitch - (e.clientY - L.y) * q * .8)); L.x = e.clientX; L.y = e.clientY; this.rest = 0; }
      if (M?.id === e.pointerId) {
        if (!M.on && Math.hypot(e.clientX - M.x0, e.clientY - M.y0) < 5) return; M.on = true; const car = this.driving(); let x = (e.clientX - M.x) / R, y = car ? 0 : (e.clientY - M.y) / R; const d = Math.hypot(x, y), k = d > 1 ? 1 / d : 1; x *= k; y *= k; this.knob.style.transform = `translate(${x * R}px,${y * R}px)`;
        const cut = v => Math.abs(v) < DEAD ? 0 : v; if (car) { player.stick.s = cut(x); return; } const fast = d > RUN || player.stick.fast && d > .92; Object.assign(player.stick, { f: cut(-y), s: cut(x), fast: fast ? 1 : 0 }); this.base.classList.toggle('run', !!fast); M.lock = d > LOCK && -y > .8; this.base.classList.toggle('lock', M.lock);
      }
    });
    const up = e => {
      const p = [this.look, this.move].find(q => q?.id === e.pointerId); if (!p) return; const tap = e.type === 'pointerup' && !p.on && !p.stop && performance.now() - p.t < 350; if (p === this.look) this.look = null;
      else if (p.lock && e.type === 'pointerup') { this.move = null; this.locked = true; Object.assign(player.stick, { f: 1, s: 0, fast: 1 }); this.knob.style.transform = `translate(0,${-R}px)`; } else this.release(); if (tap && active() && !this.driving()) this.tap(e.clientX, e.clientY);
    };
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, up);
    const hold = (b, on, off) => { b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); b.classList.add('down'); on(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { b.classList.remove('down'); off(); }); };
    hold($('jump'), () => player.keys.add('Space'), () => player.keys.delete('Space')); const pedal = () => { player.stick.f = (this.gas ? 1 : 0) - (this.brake ? 1 : 0); if (this.brake) player.stick.f = -1; }; for (const n of ['gas', 'brake']) hold($(n), () => { this[n] = true; pedal(); }, () => { if (this[n]) { this[n] = false; pedal(); } });
    for (const n of ['gesturestart', 'contextmenu']) document.addEventListener(n, e => e.preventDefault());
  }
  // Letting go of a locked run.
  free() { if (this.locked) this.release(); }
  release() { this.move = null; this.locked = false; Object.assign(this.player.stick, { f: this.gas || this.brake ? this.player.stick.f : 0, s: 0, fast: 0 }); this.base.classList.remove('on', 'run', 'lock'); this.base.style.cssText = ''; this.knob.style.transform = ''; }
  reset() { this.look = null; this.gas = this.brake = false; this.release(); }
  learned() { if (this.seen) return; this.seen = true; this.show.hidden = true; try { localStorage.setItem(SEEN, 1); } catch { /* shown again next time */ } }
  update(dt) {
    const P = this.player, S = P.stick, car = this.driving(); if (car !== this.car) { this.car = car; this.reset(); } if (!this.seen) { this.show.hidden = car; if ((this.age = (this.age || 0) + dt) > 14) this.learned(); } if (this.look?.on) this.rest = 0; else this.rest += dt; if (this.locked && P.frozen) this.release();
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
