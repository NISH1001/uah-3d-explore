// node tools/readback_test.mjs: pictures whose canvas is empty go to sleep and come back (src/asleep.js with src/readback.js), with a chip that is only pretended.
import * as THREE from 'three';
import { Asleep } from '../src/asleep.js';
import { Readback, readable } from '../src/readback.js';
let n = 0, good = 0; const ok = (a, what) => { n++; if (a) good++; else console.log('WRONG', what); };
const props = new Map(), renderer = { properties: { get: t => props.get(t) || {} }, initTexture() { throw new Error('an empty canvas was sent'); } }; let id = 1;
const chip = { can: true, reads: 0, at: q => props.get(q.t)?.__webglTexture, *read() { this.reads++; yield 'wait'; return new Uint8Array(1000); }, cut(q, k) { props.get(q.t).__webglTexture = q.x = { id: ++id }; q.k = k; }, *full(q) { yield 'sent'; if (this.broken) throw new Error('on purpose'); props.get(q.t).__webglTexture = q.x = { id: ++id }; q.k = 0; } };
const sheet = (x = { id: ++id }) => { const t = new THREE.CanvasTexture({ width: 1, height: 1 }); t.userData.dots = [2048, 1024]; props.set(t, { __webglTexture: x }); return t; };
const scene = new THREE.Scene(), at = new THREE.Vector3(), put = t => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ map: t })); m.visible = false; scene.add(m); m.updateMatrixWorld(true); return m; };
const readback = new Readback(renderer, { chip, now: () => 0 }), theirs = sheet(), A = new Asleep({ scene, renderer, readback, others: t => t === theirs, eyes: () => [at], pack: async b => b, now: (() => { let t = 0; return () => t += .01; })() });
const wait = async s => { for (let i = 0; i < s * 4; i++) { A.step(.25); await 0; } }, q = t => A.things.get(t);
const a = sheet(), m = put(a); put(theirs); const both = { id: ++id }, b = sheet(both), c = sheet(both); put(b); put(c); const low = sheet(); low.minFilter = THREE.LinearFilter; put(low); ok(readable(a) && !readable(low), 'which can be read back');
await wait(30); ok(!q(a).asleep, 'not before its time'); at.x = 900; await wait(40); ok(!q(a).asleep, 'still waiting'); await wait(60); ok(q(a).asleep && q(a).small && readback.tiny(a), 'asleep');
ok(!q(b).asleep && !q(c).asleep, 'two pictures in one place stay'); ok(!q(low).asleep, 'other kinds stay'); ok(!q(theirs).asleep && !q(theirs).never, 'pictures of others are left alone'); ok(Math.abs(A.stat.chip - q(a).mb) < 1, 'counted once');
scene.remove(m); await wait(10); ok(!q(a), 'gone from the world'); scene.add(m); await wait(10); ok(q(a).asleep && q(a).small, 'back in the world it is still known to be small');
at.x = 0; await wait(10); ok(!q(a).asleep && !readback.tiny(a), 'awake again'); const r = chip.reads; at.x = 900; await wait(90); ok(q(a).asleep && chip.reads === r, 'the second time nothing is read');
ok(!A.ready(at.clone().setX(0)), 'whoever jumps there waits'); await wait(1); ok(A.ready(at.clone().setX(0)), 'and arrives when it is whole');
await wait(90); at.x = 900; await wait(90); const warn = console.warn; console.warn = () => {}; chip.broken = true; at.x = 0; await wait(3); ok(q(a).asleep, 'not given back: still small'); chip.broken = false; await wait(5); ok(!q(a).asleep, 'the next try works'); console.warn = warn;
console.log(good + ' of ' + n); if (good !== n) process.exit(1);
