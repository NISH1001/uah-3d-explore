// The first picture needs well over a hundred programs on the graphics chip. Drawn straight away, the page stands still while it waits for one after the other. So they are all
// asked for at once, the chip works on them side by side, and the first picture is drawn when they are there and each has been asked for its inputs, a few in a frame, since even that takes a millisecond or more. The start button already works meanwhile.
import * as THREE from 'three';

// `cut`: divides large shapes into tiles; that has to come before the chip gets them, or they are fetched back from there.
export function firstLook(renderer, scene, camera, cut, most = 4000) {
  scene.updateMatrixWorld(); camera.updateMatrixWorld(); const view = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), seen = new Set(), list = [];
  scene.traverseVisible(o => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || ![o.material].flat().every(m => m?.isMaterial) || !o.layers.test(camera.layers) || o.frustumCulled && !o.isSprite && !view.intersectsObject(o)) return;
    const k = [[o.material].flat().map(m => m.uuid), o.isInstancedMesh, !!o.instanceColor, o.isSkinnedMesh, o.receiveShadow, ...Object.keys(o.geometry.attributes)].join(); if (seen.has(k)) return; seen.add(k); list.push(o);
  });
  renderer.compile({ traverse: f => list.forEach(f), traverseVisible() {} }, camera, scene);
  // `ask`: browsers that can't say when a program is there (Firefox) draw the first picture at once; in pieces it comes later there.
  // Then each kind of thing is drawn once into a single dot, a few in a frame, which hands over its shape and its pictures.
  const lamps = [], none = []; scene.traverseVisible(o => { if (o.isLight) lamps.push(o); });
  const ahead = part => {
    const S = renderer.shadowMap, kids = scene.children, was = part.map(o => [o.children, o.count]), old = [S.autoUpdate, S.needsUpdate, scene.matrixWorldAutoUpdate, scene.background], was_ = renderer.getScissorTest(), box = renderer.getScissor(new THREE.Vector4());
    scene.children = [...lamps, ...part]; for (const o of part) { if (o.isMesh && !o.isSkinnedMesh && !o.geometry.boundingBox) o.geometry.computeBoundingBox(); /* asked for later, when only the chip still has the shape */ o.children = none; if (o.isInstancedMesh) o.count = Math.min(1, o.count); } S.autoUpdate = S.needsUpdate = scene.matrixWorldAutoUpdate = false; scene.background = null; renderer.setScissor(0, 0, 1, 1); renderer.setScissorTest(true);
    try { renderer.render(scene, camera); } finally { scene.children = kids; part.forEach((o, i) => { o.children = was[i][0]; if (o.isInstancedMesh) o.count = was[i][1]; }); [S.autoUpdate, S.needsUpdate, scene.matrixWorldAutoUpdate, scene.background] = old; renderer.setScissor(box); renderer.setScissorTest(was_); }
  };
  const ask = renderer.extensions.has('KHR_parallel_shader_compile'); const wait = [...new Set(list.flatMap(o => o.material))].map(m => renderer.properties.get(m).currentProgram).filter(Boolean), t0 = performance.now(); let done = false;
  return () => { if (done || performance.now() - t0 > most) return done = true; if (!wait.every(p => p.isReady())) return false; const t = performance.now(); while (ask && wait.length && performance.now() < t + 24) wait.pop().getUniforms(); if (!ask) return done = true; if (wait.length) return false; if (cut) { cut(); cut = null; return false; } while (list.length && performance.now() < t + 24) ahead(list.splice(0, 4)); return done = !list.length; };
}
