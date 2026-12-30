import * as THREE from 'three';
// What one sees only from close by, outside: made when somebody comes near, a few milliseconds in each picture, and let go again when they have been away for a while.
// Until it stands, and from further off, the plain shape stays. One thing is made at a time, the nearest first.
const all = [], AWAY = 30, ROOM = 60; let busy = false, then = 0, warm = null;
export const useWarm = w => { warm = w; };

// `await rest()` between two pieces of work: goes on at once while there is time left in this picture, else in the next one.
export function rests(ms = 4) { let t = performance.now(); return () => performance.now() - t < ms ? null : new Promise(r => requestAnimationFrame(() => { t = performance.now(); r(); })); }

// plain: the shape seen from afar (or null); x, z: its place; r: from how many metres on the detail shows; make(rest): gives a group, or a promise of one, whose shapes nobody else uses. Materials may be shared.
// Gives the empty group that goes where the plain shape goes. Nothing in it is solid: that is the plain shape's work.
export function detail(plain, x, z, r, make) { const g = new THREE.Group(); g.visible = false; g.name = 'detail'; all.push({ plain, x, z, r, make, g, state: 0, away: 0 }); return g; }

async function fetch(d) {
  busy = true; d.state = 1; const rest = rests();
  try {
    const o = await d.make(rest), parts = [...o.children]; d.g.position.copy(o.position); d.g.quaternion.copy(o.quaternion); d.g.scale.copy(o.scale);
    d.g.visible = true; for (const p of parts) { d.g.add(p); p.updateMatrixWorld(true); p.traverse(q => { q.still_ = true; }); await new Promise(requestAnimationFrame); }      // the chip gets one shape in a picture
    d.state = 2;
  } catch (e) { console.warn('A detail did not load', e); d.state = 3; clear(d); } finally { busy = false; }
}
// The shape goes from the chip and from here. Emptied first: else it would be read back from the chip (spare.js).
function clear(d) {
  warm?.forget(d.g); d.g.traverse(o => { const g = o.geometry; if (!g) return; const L = [...Object.values(g.attributes), g.index].filter(a => a && !a.isInterleavedBufferAttribute); for (const a of L) a.array = new Float32Array(0); g.dispose(); if (o.isInstancedMesh) o.dispose(); }); d.g.clear(); d.g.visible = false; if (d.plain) d.plain.visible = true;
}
// v: where one is. Called several times a second.
export function look(v) {
  const t = performance.now() / 1000, dt = Math.min(1, t - then); then = t; let next = null, near = 1e9;
  for (const d of all) {
    const n = Math.hypot(v.x - d.x, v.z - d.z); if (d.state === 0) { if (n < d.r + 20 && n < near) { near = n; next = d; } continue; } if (d.state !== 2) continue;
    const on = n < d.r * (d.g.visible ? 1.06 : 1); d.g.visible = on; if (d.plain) d.plain.visible = !on;
    if (n < d.r + ROOM) d.away = 0; else if ((d.away += dt) > AWAY && !busy) { clear(d); d.state = 0; d.away = 0; }
  }
  if (next && !busy) fetch(next);
}
