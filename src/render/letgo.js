import * as THREE from 'three';
import { touch } from '../player/lite.js';
// Pictures painted once, such as the ground: as soon as the graphics chip has its copy, the canvas here is emptied, since a large one takes up to 64 MB.
// Only for pictures that nobody paints on or reads again. A canvas that several pictures share waits for the last of them, and none goes before the town is built,
// because the map and some neighbours are painted from the ground.
const left = new Map(), wait = new Set(); let ready = [], open = false;
export const gone = { pictures: 0, mb: 0 };
export const sent = new Set();      // on the chip just now, and nobody paints on them again: for src/render/squeeze.js
const four = n => Math.max(4, Math.ceil(n / 4) * 4);      // the chip's own formats come in blocks of 4 by 4 dots
const empty = c => { gone.pictures++; gone.mb += c.width * c.height * 4 / 1e6; c.width = c.height = 1; };
export function letgo(t, least = 200000) {      // least: how many dots make it worth it; signs and plaques, of which there are hundreds, give theirs from the first
  const c = t.image; if (c?.width) t.userData.dots = [c.width, c.height]; /* for src/render/farground.js */ if (!c?.getContext || c.width * c.height < least) return t;
  left.set(c, (left.get(c) || 0) + 1); wait.add(t); t.onUpdate = () => { t.onUpdate = null; sent.add(t); wait.delete(t); const c = t.image, n = left.get(c) - 1; if (n) { left.set(c, n); return; } left.delete(c); if (open) empty(c); else ready.push(c); };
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
// How many dots a picture needs: the share of the `px` across that it is worth painting when it is w by h metres. From two metres away a screen shows about 360 dots of a metre, and a phone is so small that half
// of them tell the same. Small things are read from close by and keep LEAST. Nobody sees more than that, but the chip would pay for it.
const MOST = touch ? 240 : 400, LEAST = touch ? 256 : 384, EVER = touch ? 1536 : 2560;
export const dots = (px, w, h = w) => { const long = px * Math.max(1, h / w); return Math.min(1, EVER / long, Math.max(LEAST, MOST * Math.max(w, h)) / long); };
// Painted smaller, with a pen that still believes in w by h dots. Shadows are the one thing a pen does not make smaller by itself.
const blur = (q, k) => { const P = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'shadowBlur'); Object.defineProperty(q, 'shadowBlur', { configurable: true, get() { return P.get.call(q) / k; }, set(v) { P.set.call(q, v * k); } }); };
const pen = (q, w, h) => { const { width: W, height: H } = q.canvas; if (W !== w || H !== h) { q.scale(W / w, H / h); blur(q, W / w); } return q; };
// k: the share of the dots, as from dots()
export function later(wide, high, draw, k = 1) {
  const w = four(wide * k), h = four(high * k); let c = null; const seed = 1 + Math.floor(Math.random() * 2147483645), t = new THREE.CanvasTexture(null); t.userData.later = [w, h]; t.source.wide = w * h; Object.defineProperty(t.source, 'data', { configurable: true, set() {}, get() { if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; same(seed, () => draw(pen(c.getContext('2d'), wide, high), wide, high)); } return c; } });
  t.onUpdate = () => { if (!c) return; sent.add(t); gone.pictures++; gone.mb += w * h * 4 / 1e6; c.width = c.height = 1; c = null; unseen.delete(t); }; return t;
}
// Many signs on one sheet, painted already. It goes to the chip without the empty rows at its foot (`high`: how far down there is something) and with `k` of its dots.
// Nobody who uses it has to know: the place of a sign on it stays what it was.
export const LESS = touch ? .7 : 1;
export function atlas(c, high = c.height, k = LESS) {
  const { width: W, height: H } = c; high = Math.min(H, four(high)); if (k < 1 || high < H) { const d = document.createElement('canvas'); d.width = four(W * k); d.height = four(high * k); const q = d.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, W, high, 0, 0, d.width, d.height); c.width = c.height = 1; c = d; }
  const t = letgo(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return foot(t, H, high);
}
export const foot = (t, H, high) => { t.repeat.y = H / high; t.offset.y = 1 - H / high; return t; };
// Shop signs are large and seen from afar, and around a corner there can be a dozen at once, which holds up the picture. So those are marked with this, and called in every frame, this gets one ready now and then, the largest first.
export const soon = t => { unseen.set(t, t.source.wide); return t; };
export function ahead(gate, every) { if (!unseen.size || ++turn % every || gate.full) return; let t, most = 0; for (const [q, n] of unseen) if (n > most) { t = q; most = n; } unseen.delete(t); gate.send(t); }
// Which way the chip keeps a picture. Ground maps only say road, pavement or bare: five bits each do, half the room.
export const small = (t, kind = 'RGB565') => { t.internalFormat = kind; t.format = kind === 'R8' ? THREE.RedFormat : THREE.RGBFormat; return t; };
