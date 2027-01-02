// node tools/still_test.mjs : what src/render/still.js works out is what three works out, to the last digit, whatever moves
import * as THREE from 'three';
const plain = THREE.Object3D.prototype.updateMatrixWorld; const { still } = await import('../src/render/still.js'); const stillWorld = THREE.Object3D.prototype.updateMatrixWorld;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = l => l[Math.floor(rnd() * l.length)];
const make = () => { const root = new THREE.Scene(), all = [root]; for (let i = 0; i < 600; i++) { const o = rnd() < .08 ? new THREE.PerspectiveCamera() : rnd() < .5 ? new THREE.Group() : new THREE.Mesh(); o.position.set(rnd() * 9, rnd() * 9, rnd() * 9); o.rotation.set(rnd(), rnd(), rnd()); o.scale.setScalar(.5 + rnd()); pick(all).add(o); all.push(o); } return [root, all]; };
seed = 7; const [A, a] = make(); seed = 7; const [B, b] = make(); still(...A.children.filter((_, i) => i % 2));
let bad = 0, checks = 0;
for (let step = 0; step < 400; step++) {
  const acts = []; for (let n = 0; n < 1 + Math.floor(rnd() * 4); n++) acts.push([Math.floor(rnd() * a.length), Math.floor(rnd() * 8), rnd(), Math.floor(rnd() * a.length)]);
  for (const [T, list] of [[A, a], [B, b]]) for (const [i, what, v, j] of acts) { const o = list[i], to = list[j];
    if (what === 0) o.position.x += v; else if (what === 1) o.rotation.y += v; else if (what === 2) o.scale.z = .5 + v; else if (what === 3 && i) o.visible = v < .5;
    else if (what === 4 && i && o !== to) { let up = to, loop = false; while (up) { if (up === o) loop = true; up = up.parent; } if (!loop) to.add(o); }
    else if (what === 5 && i) { o.matrixAutoUpdate = v < .5; if (!o.matrixAutoUpdate) { o.matrix.makeTranslation(v, 1, 2); } } else if (what === 6) o.matrixWorldNeedsUpdate = true; else if (what === 7 && i) { const p = o.parent; p.remove(o); p.add(o); } }
  A.updateMatrixWorld(); THREE.Object3D.prototype.updateMatrixWorld = plain; B.updateMatrixWorld(); THREE.Object3D.prototype.updateMatrixWorld = stillWorld;
  // hidden still pieces are left alone until shown: compare only what is shown all the way up
  for (let i = 0; i < a.length; i++) { let shown = true; for (let o = a[i]; o; o = o.parent) if (!o.visible && o.still_) shown = false; if (!shown) continue; checks++; const x = a[i].matrixWorld.elements, y = b[i].matrixWorld.elements; for (let k = 0; k < 16; k++) if (x[k] !== y[k]) { bad++; break; } }
}
console.log(bad ? `WRONG ${bad} of ${checks}` : `${checks} of ${checks} the same`); process.exit(bad ? 1 : 0);
