// The first picture needs well over a hundred programs on the graphics chip. Drawn straight away, the page stands still while it waits for one after the other. So they are all
// asked for at once, the chip works on them side by side, and the first picture is drawn when they are there. The start button already works meanwhile.
import * as THREE from 'three';

export function firstLook(renderer, scene, camera, most = 4000) {
  scene.updateMatrixWorld(); camera.updateMatrixWorld(); const view = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), seen = new Set(), list = [];
  scene.traverseVisible(o => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || ![o.material].flat().every(m => m?.isMaterial) || !o.layers.test(camera.layers) || o.frustumCulled && !o.isSprite && !view.intersectsObject(o)) return;
    const k = [[o.material].flat().map(m => m.uuid), o.isInstancedMesh, !!o.instanceColor, o.isSkinnedMesh, o.receiveShadow, ...Object.keys(o.geometry.attributes)].join(); if (seen.has(k)) return; seen.add(k); list.push(o);
  });
  renderer.compile({ traverse: f => list.forEach(f), traverseVisible() {} }, camera, scene);
  const wait = [...new Set(list.flatMap(o => o.material))].map(m => renderer.properties.get(m).currentProgram).filter(Boolean), t0 = performance.now(); let done = false;
  return () => done ||= performance.now() - t0 > most || wait.every(p => p.isReady());
}
