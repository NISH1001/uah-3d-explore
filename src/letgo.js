import * as THREE from 'three';
// Pictures painted once, such as the ground: as soon as the graphics chip has its copy, the canvas here is emptied, since a large one takes up to 64 MB.
// Only for pictures that nobody paints on or reads again. A canvas that several pictures share waits for the last of them, and none goes before the town is built,
// because the map and some neighbours are painted from the ground.
const left = new Map(); let ready = [], open = false;
export const gone = { pictures: 0, mb: 0 };
const empty = c => { gone.pictures++; gone.mb += c.width * c.height * 4 / 1e6; c.width = c.height = 1; };
export function letgo(t, least = 200000) {      // least: how many dots make it worth it; signs and plaques, of which there are hundreds, give theirs from the first
  const c = t.image; if (!c?.getContext || c.width * c.height < least) return t;
  left.set(c, (left.get(c) || 0) + 1); t.onUpdate = () => { t.onUpdate = null; const n = left.get(c) - 1; if (n) { left.set(c, n); return; } left.delete(c); if (open) empty(c); else ready.push(c); };
  return t;
}
// Everything is built.
export function built() { open = true; ready.forEach(empty); ready = []; }

// A sign, a plaque, a slide: painted when it is first seen, not before, and let go again at once. Most of them nobody ever walks up to.
export function later(w, h, draw) {
  let c = null; const t = new THREE.CanvasTexture(null); Object.defineProperty(t.source, 'data', { configurable: true, set() {}, get() { if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), c.width, c.height); } return c; } });
  t.onUpdate = () => { if (!c) return; gone.pictures++; gone.mb += w * h * 4 / 1e6; c.width = c.height = 1; c = null; }; return t;
}
// Which way the chip keeps a picture. Ground maps only say road, pavement or bare: five bits each do, half the room.
export const small = (t, kind = 'RGB565') => { t.internalFormat = kind; t.format = kind === 'R8' ? THREE.RedFormat : THREE.RGBFormat; return t; };
