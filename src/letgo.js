import * as THREE from 'three';
// Pictures painted once, such as the ground: as soon as the graphics chip has its copy, the canvas here is emptied, since a large one takes up to 64 MB.
// Only for pictures that nobody paints on or reads again. A canvas that several pictures share waits for the last of them, and none goes before the town is built,
// because the map and some neighbours are painted from the ground.
const left = new Map(), wait = new Set(); let ready = [], open = false;
export const gone = { pictures: 0, mb: 0 };
const empty = c => { gone.pictures++; gone.mb += c.width * c.height * 4 / 1e6; c.width = c.height = 1; };
export function letgo(t, least = 200000) {      // least: how many dots make it worth it; signs and plaques, of which there are hundreds, give theirs from the first
  const c = t.image; if (c?.width) t.userData.dots = [c.width, c.height]; /* for src/farground.js */ if (!c?.getContext || c.width * c.height < least) return t;
  left.set(c, (left.get(c) || 0) + 1); wait.add(t); t.onUpdate = () => { t.onUpdate = null; wait.delete(t); const c = t.image, n = left.get(c) - 1; if (n) { left.set(c, n); return; } left.delete(c); if (open) empty(c); else ready.push(c); };
  return t;
}
// Everything is built. `give`: hands a picture to the chip and says whether there was time for it, for browsers in which even that takes long.
let give = null;
export function built(f = null) { give = f; open = true; ready.forEach(empty); ready = []; near(); }
// A large canvas painted in the main memory takes the browser 50 ms and more to hand to the chip, all in the frame in which one first sees it. Copied to an ordinary canvas, which already
// lives on the chip, it takes none. So those not yet seen are copied, one after the other, while the start page is still up.
function near() {
  const t = [...wait].find(t => t.image.width * t.image.height > 1e6 && !t.image.near); if (!t) return; const c = t.image, d = document.createElement('canvas'); d.width = c.width; d.height = c.height; d.near = true; const q = d.getContext('2d'); if (!q) return; q.drawImage(c, 0, 0);
  for (const o of wait) if (o.image === c) o.image = d; left.set(d, left.get(c)); left.delete(c); if (ready.includes(c)) ready[ready.indexOf(c)] = d; c.width = c.height = 1;
  if (give) for (const o of [...wait]) if (o.image === d && !give(o)) break; setTimeout(near, 60);
}

// A sign, a plaque, a slide: painted when it is first seen, not before, and let go again at once. Most of them nobody ever walks up to.
// It may have to be painted again later, after somebody was far away: with the same dice, so that every star and every speck is where it was.
function same(seed, paint) { const r = Math.random; let k = seed; Math.random = () => (k = k * 16807 % 2147483647) / 2147483647; try { paint(); } finally { Math.random = r; } }
const unseen = new Map(); let turn = 0;
export function later(w, h, draw) {
  let c = null; const seed = 1 + Math.floor(Math.random() * 2147483645), t = new THREE.CanvasTexture(null); t.userData.later = [w, h]; t.source.wide = w * h; Object.defineProperty(t.source, 'data', { configurable: true, set() {}, get() { if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; same(seed, () => draw(c.getContext('2d'), c.width, c.height)); } return c; } });
  t.onUpdate = () => { if (!c) return; gone.pictures++; gone.mb += w * h * 4 / 1e6; c.width = c.height = 1; c = null; unseen.delete(t); }; return t;
}
// Shop signs are large and seen from afar, and around a corner there can be a dozen at once, which holds up the picture. So those are marked with this, and called in every frame, this gets one ready now and then, the largest first.
export const soon = t => { unseen.set(t, t.source.wide); return t; };
export function ahead(renderer, every) { if (!unseen.size || ++turn % every) return; let t, most = 0; for (const [q, n] of unseen) if (n > most) { t = q; most = n; } unseen.delete(t); renderer.initTexture(t); }
// Which way the chip keeps a picture. Ground maps only say road, pavement or bare: five bits each do, half the room.
export const small = (t, kind = 'RGB565') => { t.internalFormat = kind; t.format = kind === 'R8' ? THREE.RedFormat : THREE.RGBFormat; return t; };
