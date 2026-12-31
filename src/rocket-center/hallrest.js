// The two halls of the Rocket Center are let go when everybody has been away from them for a minute: shapes, pictures, lettering, what one bumps into. They are fetched and made again on the way back, as on the first visit.
// They come at 110 m at most (rockethall.js) and go only beyond 260, on phones 70 and 220, so nothing comes and goes at the border.
// The programs of the graphics chip stay: they are small, and making them is what takes long on a first visit.
const FAR = [260, 220], WAIT = 60, none = new Float32Array(0);
export class HallRest {
  constructor(o) { Object.assign(this, o, { freed: 0, t: 0 }); }      // rocketHall, camera, player, people, nessa, physics, guide, fsd, warm, afar, visitors, touch
  // Is somebody in there, near, or on the way? Then it stays.
  needed(r) {
    const far = FAR[+!!this.touch], { guide: G, fsd: D } = this, near = p => !!p && Number.isFinite(p.x) && r.gap(p) < far, to = D.on && D.to;
    return r.hall.all.visible || !r.fed || near(this.camera.position) || near(this.player.pos) || near(G.grounds?.goal) || near(G.to) || !!to && near({ x: to.x0 ?? to.x, z: to.z })
      || this.people.all.some(p => p.pos && r.inside(p.pos)) || r.inside(this.nessa.pos) || this.physics.items.some(i => r.inside(i.mesh.position));
  }
  step(dt) {
    // of the museum single rooms go (museumhall.js)
    const m = this.rocketHall.rooms[1]; if (m.fed) { const e = [this.guide.grounds?.goal, this.camera.position].find(p => p && m.gap(p) < 260), u = e && m.hall.tend(dt, ...m.back(e.x, e.z)); if (u) this.drop(u.all, [u]); }
    if ((this.t += dt) < .25) return; const gone = this.t; this.t = 0;
    for (const r of this.rocketHall.rooms) { if (r.state !== 2 || this.needed(r)) r.away = 0; else if ((r.away = (r.away || 0) + gone) > WAIT) { this.free(r); return; } }      // one in a picture
  }
  free(r) {
    const { all, units } = r.hall, life = this.visitors.life, first = r === this.rocketHall.rooms[0];
    if (life) { for (const a of life.areas) if (a.name !== 'park' && (a.name === 'hall') === first) life.letgo(a); life.list(); }
    r.hall.gone = true; this.drop(all, Object.values(units || {})); const H = r.hide, i = H ? H.indexOf(all) : -1; if (i >= 0) H.splice(i, 1);
    for (const c of r.cols) this.physics.world.removeCollider(c, false); r.cols = null;
    r.hall = null; r.fed = false; r.state = 0; r.away = 0; this.guide.cells = null; this.freed++;
  }
  // A group and what it is made of, off the chip and out of every list.
  drop(all, units) {
    const B = this.rocketHall.bend?.u; this.warm.forget(all); this.afar.forget(all); all.removeFromParent(); for (const u of units) u.free();
    // Lists emptied first: else they would be read back from the chip (spare.js).
    all.traverse(o => { const g = o.geometry; if (!g) return; for (const a of [...Object.values(g.attributes), g.index]) if (a) a.array = none; g.dispose(); for (const u of Object.values(o.material.uniforms || {})) if (u.value?.isTexture) { if (B && B.uProbe.value === u.value) B.uProbe.value = null; u.value.dispose(); } });
  }
}
