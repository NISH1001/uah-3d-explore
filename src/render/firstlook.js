// The first picture needs well over a hundred programs on the graphics chip. Drawn straight away, the page stands still while it waits for one after the other. So they are all
// asked for at once, the chip works on them side by side, and the first picture is drawn when they are there and each has been asked for its inputs, a few in a frame, since even that takes a millisecond or more. The start button already works meanwhile.
import * as THREE from 'three';

// `cut`: divides large shapes into tiles; that has to come before the chip gets them, or they are fetched back from there.
// `also`: [thing, picture it is drawn into], needed from the start but not part of the view; drawn into one without the lamps of the scene.
// `own`: the figure one plays, which is there from the first picture on.
// Where that takes long (a first visit), the picture starts with the plain dress of `gate`, and the real one follows piece by piece.
// `lane`: where only one program may be made at a time (src/render/onebyone.js), the plain dress is made that way, and everything else follows while one looks at it.
export function firstLook(renderer, scene, camera, cut, gate, also = [], own = [], lane = null) {
  scene.updateMatrixWorld(); camera.updateMatrixWorld(); const view = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), seen = new Set(), list = [];
  scene.traverseVisible(o => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || ![o.material].flat().every(m => m?.isMaterial) || !o.layers.test(camera.layers) || o.frustumCulled && !o.isSprite && !view.intersectsObject(o)) return;
    const k = [[o.material].flat().map(m => m.uuid), o.isInstancedMesh, !!o.instanceColor, o.isSkinnedMesh, o.receiveShadow, ...Object.keys(o.geometry.attributes)].join(); if (seen.has(k)) return; seen.add(k); list.push(o);
  });
  { const some = new Map(); for (const o of list) for (const m of [o.material].flat()) { const q = gate.plain(m, o, o.geometry), l = q && !o.isSkinnedMesh && gate.last_(m, q), k = l && 'last' + o.isInstancedMesh + !!o.instanceColor; if (l && !some.has(k)) some.set(k, [o, l]); }      // first what even the plain dress falls back on
    for (const o of list) for (const m of [o.material].flat()) { const q = gate.plain(m, o, o.geometry), k = q && [!!q.map, q.alphaTest, q.vertexColors, o.isInstancedMesh, !!o.instanceColor, o.isSkinnedMesh].join(); if (q && !some.has(k)) some.set(k, [o, q]); }
    if (gate.single) { const work = lane.work([...[...some.values()].map(([o, q]) => [o, null, q]), ...own.map(o => [o]), ...also]); return () => { if (!work()) return false; if (!gate.on) { gate.slow = gate.on = true; cut?.(); } return true; }; }
    for (const [o, q] of some.values()) { const m = o.material; o.material = q; try { renderer.compile({ traverse: f => f(o), traverseVisible() {} }, camera, scene); } finally { o.material = m; } } }
  // The cheap ones first (the sky, signs, the figure's outline) and one of the dear ones: how long that takes tells whether the computer knows our programs. If it does, the others are asked for quickly, else a few at a time while one walks.
  const make = l => l.length && renderer.compile({ traverse: f => l.forEach(f), traverseVisible() {} }, camera, scene), cheap = o => ![o.material].flat().some(m => m.isMeshStandardMaterial), of = l => [...new Set(l.flatMap(o => o.material))].map(m => renderer.properties.get(m).currentProgram).filter(Boolean);
  list.sort((a, b) => cheap(b) - cheap(a)); const dear = list.findIndex(o => !cheap(o)), first = dear >= 0 ? list.slice(0, dear + 1) : list; make(own); make(first);
  for (const [o, t] of also) { const old = renderer.getRenderTarget(); renderer.setRenderTarget(t); if (t) renderer.compile(o, camera); else make([o]); renderer.setRenderTarget(old); }
  // Then each kind of thing is drawn once into a single dot, a few in a frame, which hands over its shape and its pictures.
  const lamps = [], none = []; scene.traverseVisible(o => { if (o.isLight) lamps.push(o); });
  const ahead = part => {
    const S = renderer.shadowMap, kids = scene.children, was = part.map(o => [o.children, o.count]), old = [S.autoUpdate, S.needsUpdate, scene.matrixWorldAutoUpdate, scene.background], was_ = renderer.getScissorTest(), box = renderer.getScissor(new THREE.Vector4());
    scene.children = [...lamps, ...part]; for (const o of part) { if (o.isMesh && !o.isSkinnedMesh && !o.geometry.boundingBox) o.geometry.computeBoundingBox(); /* asked for later, when only the chip still has the shape */ o.children = none; if (o.isInstancedMesh) o.count = Math.min(1, o.count); } S.autoUpdate = S.needsUpdate = scene.matrixWorldAutoUpdate = false; scene.background = null; renderer.setScissor(0, 0, 1, 1); renderer.setScissorTest(true);
    try { renderer.render(scene, camera); } finally { scene.children = kids; part.forEach((o, i) => { o.children = was[i][0]; if (o.isInstancedMesh) o.count = was[i][1]; }); [S.autoUpdate, S.needsUpdate, scene.matrixWorldAutoUpdate, scene.background] = old; renderer.setScissor(box); renderer.setScissorTest(was_); }
  };
  const must = of([...own, ...first]), t0 = performance.now(); let wait = null, n = 0, next = 0, all = false, asked = t0, done = false;
  return () => {
    if (done) return true; const t = performance.now(); n++;
    if (next < list.length || !wait) {      // first sixteen more as a test, then the rest
      if (!(wait ??= must).every(p => p.isReady())) return false; if (t - asked > (next ? 250 : 400) && n > 3) { ahead([...own]); for (const p of of(own)) p.there |= 1; gate.slow = gate.on = true; cut?.(); return done = true; }
      if (next < list.length) { const l = next ? list.slice(next) : list.slice(0, 16); next = next ? list.length : 16; make(l); wait = of(l); asked = performance.now(); n = 0; return false; }
    }
    if (!wait.every(p => p.isReady())) return false; if (!all) { all = true; wait = of(list); }
    while (wait.length && performance.now() < t + 24) wait.pop().getUniforms(); if (wait.length) return false; if (cut) { cut(); cut = null; return false; }
    while (list.length && performance.now() < t + 24) ahead(list.splice(0, 4)); if (list.length) return false; gate.quick(); return gate.on = done = true;
  };
}
