// The lettering inside the two halls of the Rocket Center lies on one large sheet each, 34 MB on the graphics chip, and is seen only from close by. Whoever has been away for a minute does
// not need it: the chip lets it go, and gets it again from the canvas on the way back, before the hall shows. The shapes stay: they are kept nowhere but on the chip (spare.js).
const AWAY = 260, BACK = 150, WAIT = 60;
export class SheetRest {
  constructor(rocketHall, renderer, camera) { Object.assign(this, { rocketHall, renderer, camera, freed: 0, t: 0 }); this.of = new Map(); }
  step(dt) {
    if ((this.t += dt) < .25) return; const gone = this.t; this.t = 0;
    for (const r of this.rocketHall.rooms) {
      if (r.state !== 2) { this.of.delete(r); continue; } let q = this.of.get(r); if (!q) { let sheet = null; r.hall.all.traverse(o => { sheet ||= o.material?.uniforms?.uSheet?.value; }); this.of.set(r, q = { sheet, away: 0, off: false }); } if (!q.sheet) continue;
      const d = r.gap(this.camera.position);
      if (q.off) { if (d < BACK || r.hall.all.visible) { q.off = false; this.renderer.initTexture(q.sheet); return; } }      // one at a time
      else if (d > AWAY && !r.hall.all.visible) { if ((q.away += gone) > WAIT) { q.off = true; q.away = 0; q.sheet.dispose(); this.freed++; } } else q.away = 0;
    }
  }
}
