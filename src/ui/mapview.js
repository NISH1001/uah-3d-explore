// The big map (M): it opens close up around you; drag to move it, scroll or pinch to come nearer or see all of it. Its sheet is 1080 units wide; x, y is the middle of what you see.
const MOST = 5, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const mapView = {
  x: 540, y: 540, z: 1, moved: false, held: new Map(),
  keep() { this.z = clamp(this.z, 1, MOST); const h = (540 - 260 * (1 - 1 / this.z)) / this.z; this.x = clamp(this.x, h, 1080 - h); this.y = clamp(this.y, h, 1080 - h); },
  open(p) { [this.x, this.y] = this.toMap(p.x, p.z); this.z = 2.2; this.moved = false; this.held.clear(); this.keep(); },
  // The point of the sheet under the pointer.
  at(e, r = this.el.getBoundingClientRect()) { return [this.x + ((e.clientX - r.left) / r.width * 1080 - 540) / this.z, this.y + ((e.clientY - r.top) / r.height * 1080 - 540) / this.z]; },
  zoom(k, e) { const [a, b] = this.at(e); this.z = clamp(this.z * k, 1, MOST); const [c, d] = this.at(e); this.x += a - c; this.y += b - d; this.keep(); this.draw(); },
  bind(el, toMap, draw) {
    Object.assign(this, { el, toMap, draw }); const big = () => el.classList.contains('big'), H = this.held; el.style.touchAction = 'none';
    el.addEventListener('wheel', e => { if (!big()) return; e.preventDefault(); this.zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 18 : 1), -120, 120) * (e.ctrlKey ? .012 : .0035)), e); }, { passive: false });
    el.addEventListener('pointerdown', e => { if (!big()) { this.moved = false; return; } if (!H.size) { this.moved = false; this.way = 0; } H.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY }); try { el.setPointerCapture(e.pointerId); } catch {} });
    el.addEventListener('pointermove', e => {
      const p = H.get(e.pointerId); if (!p || !big()) return; const r = el.getBoundingClientRect(), dx = e.clientX - p.clientX, dy = e.clientY - p.clientY, two = H.size === 2 && [...H.values()], gap = () => Math.hypot(two[0].clientX - two[1].clientX, two[0].clientY - two[1].clientY), was = two && gap();
      p.clientX = e.clientX; p.clientY = e.clientY; if ((this.way += Math.hypot(dx, dy)) > 6 || two) this.moved = true; if (!this.moved) return; el.style.cursor = 'grabbing'; const k = 1080 / r.width / this.z / H.size; this.x -= dx * k; this.y -= dy * k; this.keep(); if (two && was > 5) this.zoom(gap() / was, { clientX: (two[0].clientX + two[1].clientX) / 2, clientY: (two[0].clientY + two[1].clientY) / 2 }); else this.draw();
    });
    for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, e => { H.delete(e.pointerId); if (!H.size) el.style.cursor = ''; });
  },
};
