// The pictures inside NSSTC (posters, screens, signs, floors, the light on the walls) are by far the heaviest part of its rooms. Whoever is far away needs none of them on the graphics chip.
// Only the pictures go: walls, doors, floors and the people in there stay as they are. Each of these pictures is kept in ordinary memory or can be painted anew, so whatever is drawn before its turn has come is simply sent again by the renderer.
const HOME = [-90, -185], SEEN = 110;      // where the rooms are, and from how close they are drawn (step in src/inside.js)
const pictures = root => { const L = new Set(); root.traverse(o => { for (const m of [o.material].flat()) if (m) for (const v of [...Object.values(m), ...Object.values(m.uniforms || {}).map(u => u?.value)].flat()) if (v?.isTexture && !v.isRenderTargetTexture && !v.isVideoTexture && again(v)) L.add(v); }); return L; };
// Can it be sent again? Signs painted on demand (`later` in src/letgo.js) paint themselves anew; asking those for their image would already do it, so it is not asked. Not: what was emptied after it was sent, and what lives on the chip alone. That is the sheet with all the monitors, which src/screens.js throws away and paints again itself.
const again = t => !!t.userData.later || t.source.dataReady !== false && (t.image?.width || 0) > 1 && (!t.isDataTexture || !!t.image.data);
const weight = t => { const [w, h] = t.userData.later || [t.image.width, t.image.height]; return w * h * (t.format === 1028 /* one colour */ ? 1 : 4) * (t.generateMipmaps ? 4 / 3 : 1) / 1e6; };

export function nsstcPictures({ indoors, renderer, scene, screens }) {
  let away = [], mb = 0; const sent = t => !!renderer.properties.get(t).__webglTexture;
  return { name: 'inside NSSTC', gap: p => Math.max(0, Math.hypot(p.x - HOME[0], p.z - HOME[1]) - SEEN), in: () => false /* nobody has to wait for them */, at: { load: [80, 60], unload: [230, 180] }, size: () => mb,
    load: async job => { while (away.length) await job.draw(() => { const t = away.pop(); if (!sent(t)) renderer.initTexture(t); }); mb = [...pictures(indoors.group)].filter(sent).reduce((s, t) => s + weight(t), 0); },
    unload: () => {
      const mine = pictures(indoors.group); scene.traverse(o => { if (o === indoors.group) return; let q = o; while (q && q !== indoors.group) q = q.parent; if (!q) for (const m of [o.material].flat()) if (m) for (const v of [...Object.values(m), ...Object.values(m.uniforms || {}).map(u => u?.value)].flat()) mine.delete(v); });      // what others show as well stays
      const there = new Set(away); for (const t of mine) if (sent(t)) { there.add(t); t.dispose(); } away = [...there]; mb = 0; screens.forget();
    } };
}
