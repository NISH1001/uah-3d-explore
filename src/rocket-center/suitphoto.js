import * as THREE from 'three';
import { SUIT, LOW, YARDDOOR } from './lobbyplan.js';

// A picture in the spacesuit: your own figure looks out of the open helmet, the camera stands before it. P keeps the picture as a file on your own device; it goes nowhere else. O leaves.
const LIMBS = ['thighL', 'thighR', 'armL', 'armR'], FACE = LOW + 1.76;
export class SuitPhoto {
  constructor(o) {      // renderer, camera, player, guide, touch
    Object.assign(this, o); this.on = false; const e = this.el = document.createElement('div'); e.hidden = true; e.style.cssText = 'position:fixed;inset:0;z-index:30;pointer-events:none;font:600 15px system-ui,sans-serif;color:#fff';
    const frame = document.createElement('div'); frame.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);height:86vh;aspect-ratio:3/4;max-width:92vw;border:10px solid #f4f2ea;box-shadow:0 0 0 200vmax rgba(8,10,16,.55);border-radius:4px'; const row = document.createElement('div'); row.style.cssText = 'position:absolute;left:0;right:0;bottom:2.2vh;display:flex;justify-content:center;gap:12px;pointer-events:auto';
    const key = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.style.cssText = 'font:inherit;color:#111;background:#f4f2ea;border:0;border-radius:8px;padding:10px 16px;cursor:pointer'; b.onclick = f; row.append(b); return b; }; this.save = key('P  Save picture', () => this.take()); key('O  Leave', () => this.leave()); e.append(frame, row); document.body.append(e);
    addEventListener('keydown', q => { if (!this.on) return; if (q.code === 'KeyP') this.take(); else if (q.code === 'KeyO' || q.code === 'Escape') this.leave(); else if (!q.metaKey && !q.ctrlKey) { q.preventDefault(); q.stopImmediatePropagation(); return; } else return; q.preventDefault(); q.stopImmediatePropagation(); }, true);
  }
  // for the list of things in reach
  offer(p) { const P = this.player; if (this.on || P.frozen || P.seat || P.mode !== 'walk' || p.y > 7.8 || Math.hypot(p.x - SUIT.at[0], p.z - SUIT.at[1]) > 2.3) return null; return { title: 'Spacesuit', hint: 'put your face in the spacesuit', at: { x: SUIT.at[0], y: LOW + 1.3, z: SUIT.at[1] }, r: .7, actions: [{ label: 'Put your face in the spacesuit', run: () => this.enter() }] }; }
  enter() {
    const P = this.player; this.guide.stop?.(); this.was = { x: P.cur.x, y: P.cur.y, z: P.cur.z, yaw: P.yaw, pitch: P.pitch, third: P.third, fov: this.camera.fov, frozen: P.frozen, sat: P.sat }; P.keys.clear(); P.vel.set(0, 0, 0); P.speed = 0; P.frozen = true; P.third = true; this.on = true; this.el.hidden = false; this.save.textContent = 'P  Save picture'; const B = P.rig?.bones || {}; this.size = LIMBS.filter(n => B[n]).map(n => [B[n].o, B[n].o.scale.clone()]); for (const [o] of this.size) o.scale.setScalar(.01);
    const yaw = Math.atan2(-SUIT.to[0], -SUIT.to[1]); P.yaw = P.heading = yaw; P.sat = (dt, R) => { P.person.rotation.set(0, 0, 0); P.person.position.set(0, 0, 0); P.body.rotation.x = P.body.rotation.z = 0; P.cycle.visible = P.board.visible = false; const t = performance.now() / 1000; R.pose('hips', 0); R.pose('spine', 0); R.pose('head', Math.sin(t * .5) * .03, Math.sin(t * .37) * .03, Math.sin(t * .29) * .06); };
  }
  leave() { if (!this.on) return; const P = this.player, w = this.was; this.on = false; this.el.hidden = true; for (const [o, s] of this.size) o.scale.copy(s); P.sat = w.sat; P.frozen = w.frozen; P.third = w.third; P.yaw = P.heading = w.yaw; P.pitch = w.pitch; P.body.position.copy(P.pos); this.camera.fov = w.fov; this.camera.updateProjectionMatrix(); P.keys.clear(); }
  // after the figure and the camera have been set for this picture: the head goes into the helmet, the eye in front of it
  before() {
    if (!this.on) return; const P = this.player, B = P.rig?.bones, C = this.camera, [x, z] = SUIT.at, l = Math.hypot(...SUIT.to), f = [SUIT.to[0] / l, SUIT.to[1] / l], v = this.v ||= new THREE.Vector3(); P.body.visible = true; P.body.position.set(x, LOW, z); P.body.rotation.y = P.heading; P.body.updateMatrixWorld(true);
    const h = B?.head?.o; if (h) { h.getWorldPosition(v); P.body.position.x += x + f[0] * .0 - v.x; P.body.position.z += z + f[1] * .0 - v.z; P.body.position.y += FACE - .1 - v.y; P.body.updateMatrixWorld(true); }
    const narrow = C.aspect < 1, d = narrow ? 3.3 : 2.9; C.position.set(x + f[0] * d + f[1] * .35, LOW + 1.42, z + f[1] * d - f[0] * .35); C.up.set(0, 1, 0); C.lookAt(x, LOW + 1.12, z); if (Math.abs(C.fov - 46) > .01) { C.fov = 46; C.updateProjectionMatrix(); } C.updateMatrixWorld(true);
    if (this.want) { this.want = false; queueMicrotask(() => this.keep()); }      // straight after this picture is drawn, while the canvas still holds it
  }
  take() { this.want = true; }
  keep() {
    const c = this.renderer.domElement, H = c.height, h = Math.round(H * .86), w = Math.min(c.width, Math.round(h * .75)), o = document.createElement('canvas'), b = Math.round(h * .025); o.width = w + 2 * b; o.height = h + 5 * b; const q = o.getContext('2d'); q.fillStyle = '#f4f2ea'; q.fillRect(0, 0, o.width, o.height); q.drawImage(c, (c.width - w) / 2, (H - h) / 2, w, h, b, b, w, h); q.fillStyle = '#2a2c30'; q.textAlign = 'center'; q.font = `600 ${Math.round(b * 1.5)}px system-ui, sans-serif`; q.fillText('U.S. Space & Rocket Center, Huntsville', o.width / 2, h + 3.6 * b);
    o.toBlob(k => { if (!k) return; const a = document.createElement('a'), u = URL.createObjectURL(k); a.href = u; a.download = 'spacesuit.png'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); this.save.textContent = 'Saved on this device'; this.last = k.size; }, 'image/png');
  }
}
