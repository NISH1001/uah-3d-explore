import * as THREE from 'three';
import { loadModel } from '../../core/models.js';
import { A, U, N, FLOOR } from './davidson.js';
import { AXIS } from './hallmesh.js';

// The lying Saturn V as models (tools/build_saturn_tail.py, build_saturn_first.py, build_saturn_second.py, build_saturn_third.py): the engine end: five times the same engine, each in three finenesses by distance, and the heat shield, covers, skirt and stand round them.
// Resolves to null if the files do not arrive; then the simple shapes of hallrocket.js stand there.
const RING = 4.623 / Math.SQRT2, HALL = new THREE.Matrix4().set(U[0], 0, N[0], A[0], 0, 1, 0, FLOOR, U[1], 0, N[1], A[1], 0, 0, 0, 1);
const picture = async () => { const t = await new THREE.TextureLoader().loadAsync('models/saturn_floor.webp'); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; return t; };
// two small maps of the hall's floor (tools/bake_hall_feet.py): the soft shadow under all that stands there, and for its mirror the colour and height of it. Phones do without the second.
// They are of the places of before; until they are read anew the floor goes without, so that no shadow or mirror image lies where nothing stands.
const MAPS_FIT = false;
export const floorMaps = (u, touch) => { if (!MAPS_FIT) return; const get = (n, mips) => new THREE.TextureLoader().loadAsync(`models/${n}.webp`).then(t => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = false; t.generateMipmaps = mips; if (mips) t.anisotropy = 8; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; return t; }), late = e => console.warn('A map of the floor did not load', e); get('hall_feet').then(t => { u.uFeet.value = t; u.uMaps.value.x = 1; }).catch(late); if (!touch) get('hall_mirror', true).then(t => { u.uStand.value = t; u.uMaps.value.y = 1; }).catch(late); };
// phones get lighter files without the finest engines (tools/pack_phone.mjs)
export const fetchTail = touch => Promise.all(['saturn_tail', '', 'saturn_first', 'saturn_second', 'saturn_third'].map(n => n ? loadModel((touch ? 'phone/' : '') + n) : picture())).catch(e => { console.warn('The engines did not load', e); return null; });

// one shape out of a model's pieces, in the form the hall's shader reads; the name of a material says what it is
async function shape(o, rest) {
  const L = []; o.traverse(q => { if (q.isMesh) L.push(q); }); const n = L.reduce((s, m) => s + m.geometry.attributes.position.count, 0), P = new Float32Array(n * 3), D = new Int8Array(n * 4), C = new Uint8Array(n * 4), K = new Uint8Array(n * 4), T = new Uint16Array(n * 2), I = new Uint32Array(L.reduce((s, m) => s + m.geometry.index.count, 0)); let b = 0, k = 0, t0 = performance.now();
  for (const m of L) {
    if (performance.now() - t0 > 8) { await rest(); t0 = performance.now(); }      // the large ones take more than one picture
    const { position: p, normal: d, color: c, uv } = m.geometry.attributes, make = m.material.name.replace(/\.\d{3}$/, '').split(',').map(Number), ix = m.geometry.index;
    for (let i = 0, j = b; i < p.count; i++, j++) { P[j * 3] = p.getX(i); P[j * 3 + 1] = p.getY(i); P[j * 3 + 2] = p.getZ(i); D[j * 4] = d.getX(i) * 127; D[j * 4 + 1] = d.getY(i) * 127; D[j * 4 + 2] = d.getZ(i) * 127; C[j * 4] = c.getX(i) * 255; C[j * 4 + 1] = c.getY(i) * 255; C[j * 4 + 2] = c.getZ(i) * 255; C[j * 4 + 3] = c.getW(i) * 255; K.set(make, j * 4); if (uv) { T[j * 2] = Math.min(1, Math.max(0, uv.getX(i))) * 65535; T[j * 2 + 1] = Math.min(1, Math.max(0, 1 - uv.getY(i))) * 65535; } }
    for (let i = 0; i < ix.count; i++) I[k++] = ix.getX(i) + b; b += p.count; m.geometry.dispose(); m.material.dispose();
  }
  const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(n > 65535 ? I : new Uint16Array(I), 1)); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('side', new THREE.BufferAttribute(D, 4, true)); g.setAttribute('tint', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('make', new THREE.BufferAttribute(K, 4)); g.setAttribute('spot', new THREE.BufferAttribute(T, 2, true)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
// in the hall a gap lies between the command module and the service module: all that is before it moves on; the two faces it shows are drawn in saturnhall.js
export const GAP = [24.08, .75];
const apart = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) < GAP[0]) p.setX(i, p.getX(i) - GAP[1]); g.computeBoundingSphere(); g.computeBoundingBox(); };
export async function saturnTail([scene, , first, second, third], mat, touch, rest) {
  const all = new THREE.Group(), G = []; for (let i = touch ? 1 : 0; i < 3; i++) { G.push(await shape(scene.getObjectByName('engine' + i), rest)); await rest(); } const T = []; for (const [s, n] of [[scene, 'tail'], [first, 'first'], [first, 'support1'], [second, 'second'], [second, 'support2'], [second, 'support3'], [third, 'third'], [third, 'brain'], [third, 'craft']]) { const g = await shape(s.getObjectByName(n), rest); if (n === 'craft') apart(g); T.push(g); await rest(); }
  const still = (o, M) => { o.matrixAutoUpdate = false; o.matrix.copy(M); return o; }, mesh = (g, n) => { const m = new THREE.Mesh(g, mat); m.name = n; m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; return m; };
  for (const g of T) all.add(still(mesh(g, 'hall rocket'), HALL));
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, y = i < 4 ? Math.SQRT2 * RING * Math.cos(a) : 0, z = i < 4 ? Math.SQRT2 * RING * Math.sin(a) : 0, l = new THREE.LOD(); l.name = 'hall engine';
    G.forEach((g, k) => l.addLevel(mesh(g, 'hall engine'), (touch ? [0, 22] : [0, 15, 42])[k], .06)); still(l, HALL.clone().multiply(new THREE.Matrix4().makeRotationX(i < 4 ? a + Math.PI * .75 : 1.05).setPosition(132.92, AXIS[0] + y, AXIS[1] + z))); all.add(l);
  }
  // the second stage's five J-2, and the one of the third
  const J = []; for (let i = touch ? 1 : 0; i < 3; i++) { J.push(await shape(second.getObjectByName('j2_' + i), rest)); await rest(); }
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, r = i < 4 ? 2.67 : 0, l = new THREE.LOD(); l.name = 'hall engine'; J.forEach((g, k) => l.addLevel(mesh(g, 'hall engine'), (touch ? [0, 16] : [0, 11, 32])[k], .06));
    still(l, HALL.clone().multiply(new THREE.Matrix4().makeRotationX(i < 4 ? a + Math.PI * .75 : 1.05).setPosition(i < 5 ? 87.1 : 58.75, AXIS[0] + r * Math.cos(a), AXIS[1] + r * Math.sin(a)))); all.add(l);
  }
  all.updateMatrixWorld(true); return all;
}
