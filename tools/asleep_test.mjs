// A building that src/render/asleep.js has never heard of, at a random place: does its inside go when one is far away, and does it come back the same? Without a browser: node tools/asleep_test.mjs
import { deflateRawSync } from 'node:zlib';
import * as THREE from 'three';
import { Asleep, sort, unsort } from '../src/render/asleep.js';
import { RULES } from '../src/core/regionrules.js';

let good = 0, all = 0; const ok = (what, yes) => { all++; if (yes) good++; else console.log('WRONG:', what); };
const X = Math.random() * 4000 - 2000, Z = Math.random() * 4000 - 2000, eye = new THREE.Vector3(X, 2, Z), chip = new Set();
const renderer = { properties: { get: t => ({ __webglTexture: chip.has(t) || undefined }) }, initTexture: t => chip.add(t) };
const scene = new THREE.Scene(), house = new THREE.Group(), inside = new THREE.Group(); house.position.set(X, 0, Z); house.add(inside); scene.add(house);
const picture = () => { const t = new THREE.DataTexture(new Uint8Array(64 * 64 * 4).fill(7), 64, 64); chip.add(t); t.addEventListener('dispose', () => chip.delete(t)); return t; };
const thing = (to, x = 0, map = picture(), g = new THREE.SphereGeometry(2, 60, 40)) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map })); m.position.x = x; m.gone = 0; g.addEventListener('dispose', () => { m.gone++; }); to.add(m); return m; };
const wall = thing(house), sofa = thing(inside, 4), lamp = thing(inside, -4), both = picture(), poster = thing(inside, 6, both), sign = thing(house, 9, both);      // `both` hangs inside and outside
const people = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 60, 40), new THREE.MeshStandardMaterial(), 3); let crowd = 0; people.geometry.addEventListener('dispose', () => crowd++); inside.add(people);
const half = new THREE.BufferGeometry(); for (const k in wall.geometry.attributes) half.setAttribute(k, wall.geometry.attributes[k]); half.setIndex(wall.geometry.index); const copy = thing(inside, 0, picture(), half);      // shares its lists with the wall outside
scene.updateMatrixWorld(true);

for (const kind of [0, 1]) {
  const A = new Asleep({ scene, renderer, kind, eyes: () => [eye], pack: async b => new Uint8Array(deflateRawSync(b)) }), run = async s => { for (let i = 0; i < s * 20; i++) { inside.visible = eye.distanceTo(house.position) < 80; A.step(.05); if (!(i % 5)) await new Promise(r => setImmediate(r)); } };
  const was = sofa.geometry.attributes.position.array.slice(), ix = sofa.geometry.index.array.slice(), gone = [wall, sofa, lamp, copy].map(m => m.gone), c0 = crowd;
  await run(5); ok('beside it nothing sleeps', !A.stat.slept);
  eye.x = X + 100; await run(90); ok('hidden, but near: nothing sleeps', !A.stat.slept);
  eye.x = X + 900; await run(RULES.away - 15); ok('not before its time', !A.stat.slept);
  await run(40); ok('the sofa has gone', sofa.gone === gone[1] + 1); ok('the lamp has gone', lamp.gone === gone[2] + 1); ok('its picture has gone', !chip.has(sofa.material.map));
  ok('the wall outside stays', wall.gone === gone[0]); ok('what shares lists with the wall stays', copy.gone === gone[3]); ok('a picture that also hangs outside stays', chip.has(both)); ok('sets stay', crowd === c0); ok('it takes less room now', A.stat.here < A.stat.chip * .7);
  ok('who asks for a list gets it, unpacked', sofa.geometry.attributes.position.array.every((v, i) => v === was[i])); A.stat.late = 0;
  if (kind) { let n = 0; while (!A.ready({ x: X, z: Z }) && n++ < 200) A.step(.016); ok('a jump waits until all is awake', n > 0 && n < 200 && chip.has(sofa.material.map)); eye.x = X; await run(2); }
  else { eye.x = X + 150; await run(10); ok('awake before it is seen', !inside.visible && chip.has(sofa.material.map)); eye.x = X; await run(2); }
  ok('nothing was late', A.stat.late === 0); ok('the same shape as before', sofa.geometry.attributes.position.array.every((v, i) => v === was[i]) && sofa.geometry.index.array.every((v, i) => v === ix[i]) && sofa.geometry.index.array.constructor === ix.constructor);
}
for (const Kind of [Float32Array, Uint16Array, Uint8Array, Uint32Array]) { const a = Kind.from({ length: 999 }, () => Math.random() * 250); ok('sorted and back ' + Kind.name, unsort(sort(a), Kind, a.length).every((v, i) => v === a[i])); }
{ const src = await (await import('node:fs/promises')).readFile(new URL('../src/render/asleep.js', import.meta.url), 'utf8'); ok('no building by name or place', !/NSSTC|Cramer|Fitness|gym\b|caf[eé]\b|SWIRLL|Rocket/i.test(src)); }
console.log(good, 'of', all); process.exit(good === all ? 0 : 1);
