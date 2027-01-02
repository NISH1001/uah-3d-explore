// Pieces of ground that src/render/farground.js has never heard of, at random places: do their pictures get smaller when one is far away, never so small that one could tell, and are they whole again in time? Without a browser: node tools/farground_test.mjs
import * as THREE from 'three';
import { FarGround, differ, same } from '../src/render/farground.js';
import { RULES } from '../src/core/regionrules.js';

let good = 0, all = 0; const ok = (what, yes) => { all++; if (yes) good++; else console.log('WRONG:', what); };
const X = Math.random() * 4000 - 2000, Z = Math.random() * 4000 - 2000, W = 400, DOTS = 750, uniforms = new WeakMap(), eye = { x: X + 200, z: Z + 200 };
const picture = (w, h, more = {}) => { const t = Object.assign(new THREE.Texture({ width: 1, height: 1 }), { version: 1 }, more); t.userData.dots = [w, h]; t.sent = {}; return t; };
const piece = (x, z, ...l) => { const T = { g: { x0: x, z0: z }, w: W, d: W, mesh: { material: {} }, l }; uniforms.set(T.mesh.material, { uniforms: Object.fromEntries(l.map((t, i) => ['u' + i, { value: t }])) }); return T; };
// The chip: what it is told is written down. A picture takes some steps to come back, as the real one does.
const chip = { can: true, reads: 0, cuts: 0, fulls: 0, fail: 0, at: q => q.t.sent, *read() { this.reads++; yield 'wait'; yield; return new Uint8Array(9); }, cut(q, k) { this.cuts++; if (!q.kept) throw new Error('cut before it was read'); q.t.sent = q.x = {}; q.k = k; }, *full(q) { for (let i = 0; i < 5; i++) yield 'sent'; if (this.fail-- > 0) throw new Error('for the test'); this.fulls++; q.t.sent = q.x = {}; q.k = 0; } };
const land = picture(2048, 2048), air = picture(600, 600), shared = picture(2048, 2048), tiny = picture(64, 64), pattern = picture(1024, 1024, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }), close = picture(2048, 2048), late = picture(1024, 1024); air.userData.soft = 2.5; close.userData.wide = 50; late.sent = undefined;
const terrain = piece(X, Z, land, air, shared, tiny, pattern, close); terrain.more = [piece(X + 3000, Z, shared, late)];
let clock = 0, hurry = false; const F = new FarGround({ terrain, renderer: { properties: { get: m => uniforms.get(m) || {} } }, eyes: () => [eye], dots: () => DOTS, clock: () => clock, hurry: () => hurry, chip }), q = t => F.list.get(t), run = s => { for (let i = 0; i < s * 20; i++) { clock += .05; F.step(); } };
const seen = (t, wide) => { const d = Math.max(0, X - eye.x, eye.x - X - W), dot = wide / q(t).w; return Math.log2(Math.max(1e-9, d) / DOTS / dot) + (t.userData.soft || 0); };      // from which copy on the chip reads it at the nearest spot

run(RULES.away + 10); ok('on it nothing gets smaller', !chip.cuts); ok('small pictures and patterns are left alone', !q(tiny) && !q(pattern)); ok('a picture the chip has not got yet is left alone', q(late) && q(late).k === 0);
eye.x = X - 2000; run(RULES.away - 15); ok('not before its time', !chip.cuts);
run(40); ok('far away it is smaller', q(land).k > 0 && q(air).k > 0 && q(close).k > 0); ok('what reaches less far has finer dots, and more of them can go', q(close).k > q(land).k);
for (const [t, w] of [[land, W], [air, W], [close, 50]]) ok('nothing one could tell is missing', q(t).k <= Math.max(0, seen(t, w))); ok('a picture of two pieces goes by the nearer one', q(shared).k === q(land).k); ok('each was read once', chip.reads === 4);
{ const was = q(land).k; for (let x = -2000; x < 200; x += 2) { eye.x = X + x; run(.1); if (q(land).k > Math.max(0, seen(land, W))) { ok('walking there, it is fine enough all the time', false); break; } } ok('whole again', was > 0 && q(land).k === 0 && q(air).k === 0 && q(close).k === 0); }
eye.x = X - 2000; run(RULES.away + 20); ok('and away again, without reading it anew', q(land).k > 0 && chip.reads === 4);
chip.fail = 2; hurry = true; { const P = { x: X + 10, z: Z + 10 }; ok('a jump has to wait', !F.ready(P)); eye.x = P.x; eye.z = P.z; const warn = console.warn; console.warn = () => {}; let n = 0; while (!F.ready(P) && n++ < 300) { clock += .016; F.step(); } console.warn = warn; ok('until the ground is whole there', n < 300 && q(land).k === 0 && q(shared).k === 0); ok('what did not work is tried again', chip.fail <= 0); } hurry = false;
land.version++; eye.x = X - 2000; run(RULES.away + 20); ok('painted anew, it is read anew', chip.reads === 5);
terrain.more = []; eye.x = X; run(20); ok('a piece that is gone is forgotten', !q(late) && !!q(shared));
{ const a = Uint8Array.from({ length: 12 * 7 * 4 }, () => Math.random() * 256), b = same(differ(a.slice(), 4, 12), 4, 12); ok('pressed and back', b.every((v, i) => v === a[i])); }
{ const src = await (await import('node:fs/promises')).readFile(new URL('../src/render/farground.js', import.meta.url), 'utf8'); ok('no place by name', !/mid ?city|campus|NSSTC|Rocket|Sparkman|\bwest\b|\beast\b/i.test(src)); }
console.log(good, 'of', all); process.exit(good === all ? 0 : 1);
