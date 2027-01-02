// What is let go (drop() in src/core/regions.js) has empty lists: whoever still holds such a shape must not reckon with it. node tools/gone_test.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { drop } from '../src/core/regions.js';
import { Hidden } from '../src/render/hidden.js';
const said = [], error = console.error; console.error = (...a) => said.push(String(a[0])); THREE.setConsoleFunction?.((type, ...a) => { if (type === 'error') said.push(String(a[0])); });
const box = () => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()), scene = new THREE.Scene(), gone = box(), stays = box(); scene.add(gone, stays);
// the queue of shapes whose box is worked out in spare time, with the first of them let go before its turn
const H = Object.assign(Object.create(Hidden.prototype), { gl: {}, wait: [], spare: [], list: [], scene, camera: new THREE.PerspectiveCamera(), eye: new THREE.Vector3(), way: new THREE.Quaternion(), spin: 0, n: 0, pace: 0, cost: 0, mark: {}, known: [gone.geometry, stays.geometry] });
drop(gone); assert.equal(gone.geometry.attributes.position.array.length, 0); assert.ok(gone.geometry.attributes.position.count > 0);
for (let i = 0; i < 5; i++) H.before(true); console.error = error;
assert.equal(H.known.length, 0); assert.ok(stays.geometry.boundingBox); assert.deepEqual(said, []); assert.equal(gone.geometry.boundingBox, null); console.log('ok');
