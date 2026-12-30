// The first picture needs well over a hundred programs on the graphics chip. Drawn straight away, the page stands still while it waits for one after the other. So they are all
// asked for at once, the chip works on them side by side, and the first picture is drawn when they are there and each has been asked for its inputs, a few in a frame, since even that takes a millisecond or more. The start button already works meanwhile.
import * as THREE from 'three';

// The lakes' mirrors need programs of their own (`dot`: a picture like theirs), and they are drawn in the first picture too.
export function firstLook(renderer, scene, camera, warm, most = 4000) {
  const dot = warm?.dot, near = [], big = new Set(), at = new THREE.Vector3();
  scene.updateMatrixWorld(); camera.updateMatrixWorld(); const view = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), seen = new Set(), list = [];
  scene.traverseVisible(o => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || ![o.material].flat().every(m => m?.isMaterial) || !o.layers.test(camera.layers) || o.frustumCulled && !o.isSprite && !view.intersectsObject(o)) return;
    const b = o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere, r = b ? b.radius * o.matrixWorld.getMaxScaleOnAxis() : 0, d = b ? at.copy(b.center).applyMatrix4(o.matrixWorld).distanceTo(camera.position) - r : 0; if (!b || d < 25 || r > .02 * d) for (const m of [o.material].flat()) big.add(m);      // only what is large in the picture gets its pictures now: most signs and posters are behind a wall anyway
    if (!o.isSkinnedMesh && !Object.hasOwn(o, 'onAfterRender') && b && d < 150 && r > .02 * d) near.push(o);
    const k = [[o.material].flat().map(m => m.uuid), o.isInstancedMesh, !!o.instanceColor, o.isSkinnedMesh, o.receiveShadow, ...Object.keys(o.geometry.attributes)].join(); if (seen.has(k)) return; seen.add(k); list.push(o);
  });
  renderer.compile({ traverse: f => list.forEach(f), traverseVisible() {} }, camera, scene);
  const mats = [...new Set(list.flatMap(o => o.material))], now = () => mats.map(m => renderer.properties.get(m).currentProgram).filter(Boolean), wait = now(), tone = renderer.toneMapping;
  if (dot) { renderer.setRenderTarget(dot); renderer.toneMapping = THREE.NoToneMapping; renderer.compile({ traverse: f => list.forEach(f), traverseVisible() {} }, camera, scene); wait.push(...now()); renderer.setRenderTarget(null); renderer.toneMapping = tone; } const t0 = performance.now(); let done = false;
  // Then its pictures go over to the chip, for as long as `ms` in one go.
  const maps = [...new Set([...big].flatMap(m => [...Object.values(m), ...Object.values(renderer.properties.get(m).uniforms || {}).flatMap(u => u?.value)].filter(t => t?.isTexture && !t.isRenderTargetTexture && t !== scene.environment)))].filter(t => t.version > 0 && !renderer.properties.get(t).__webglTexture);
  return ms => { if (done) return true; if (performance.now() - t0 > most) return done = true; while (wait.length && wait.at(-1).isReady()) wait.pop(); if (wait.length) return false; const t = performance.now(); while (maps.length) { if (performance.now() - t > ms) return false; renderer.initTexture(maps.pop()); }
    // And the shapes nearby: each is drawn once, a few at a time, into the corner dot of a picture that nobody sees.
    if (warm && near.length) { const cut = renderer.getScissorTest(), box = renderer.getScissor(new THREE.Vector4()); warm.lamps = []; scene.traverseVisible(o => { if (o.isLight) warm.lamps.push(o); }); renderer.setScissor(0, 0, 1, 1); renderer.setScissorTest(true); while (near.length && performance.now() - t < ms) warm.alone(near.splice(-8), false, c => renderer.render(scene, c)); renderer.setScissor(box); renderer.setScissorTest(cut); if (near.length) return false; }
    return done = true; };
}
