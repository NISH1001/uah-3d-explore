// node tools/squeeze_test.mjs: which pictures are turned into the chip's own formats (src/render/squeeze.js), when, and what happens if something comes between. With a chip that is only pretended.
globalThis.matchMedia = () => ({ matches: false }); globalThis.location = { search: '' };
import * as THREE from 'three';
const { Squeeze, sheets, five, fives, step192, near192 } = await import('../src/render/squeeze.js'), { RULES } = await import('../src/core/regionrules.js');
let n = 0, good = 0; const ok = (a, what) => { n++; if (a) good++; else console.log('WRONG', what); };

// how ASTC writes its numbers
const F = fives(); ok(F.every((T, i) => T >= 0 && five(T).reduceRight((a, t) => a * 3 + t, 0) === i), 'every five of threes can be written and read again'); ok([0, 1, 2].every(t => F[t] < 4), 'what is left out at the end is nothing');
const S = near192(); ok(S.every((v, c) => Math.abs(step192(v) - c) <= 1) && step192(S[0]) === 0 && step192(S[255]) === 255, 'a colour of 192 steps is never further off than one');
// every block of every size once, in sheets that are never too high
for (const [w, h] of [[2048, 1024], [3280, 3252], [4, 4], [300, 1500], [4096, 344], [1020, 480]]) { const L = Math.floor(Math.log2(Math.max(w, h))) + 1, seen = new Set(); let twice = 0, high = 0; for (const s of sheets(w, h, L, 256, 64)) { let rows = 0; for (const p of s) { if (p.row !== rows || p.w > 256) twice++; rows += p.h; for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) { const k = p.level + ' ' + x + ' ' + y; if (seen.has(k)) twice++; seen.add(k); } } high = Math.max(high, rows); } let all = 0; for (let l = 0; l < L; l++) all += Math.ceil(Math.max(1, w >> l) / 4) * Math.ceil(Math.max(1, h >> l) / 4); ok(!twice && seen.size === all && high <= 64, `sheets of ${w} by ${h}`); }

const at = new Map(), log = []; let now = 0, hurry = false, bad = 0, held = null;
const press = { can: true, by4: true, most: 4096, handle: t => at.get(t), ready: () => true, ok: () => true, idle: () => true, fresh: q => ({ of: q }), turn: (x, s) => { s.blocks = s.reduce((a, p) => a + p.w * p.h * 16, 0); return () => true; }, fetch: s => { const b = new Uint8Array(s.blocks * 1.25); b.fill(bad, s.blocks); return b; }, lay() {}, drop: y => log.push(['drop', y.of.t]), take(q, y, blocks) { q.x.instead = y; log.push(['take', q.t, blocks]); } };
const list = new Set(), picture = (w, h, o = {}) => { const t = Object.assign(new THREE.CanvasTexture({ width: 1, height: 1 }), { colorSpace: THREE.SRGBColorSpace }, o); t.userData[o.late ? 'later' : 'dots'] = [w, h]; at.set(t, {}); list.add(t); return t; };
const ground = new Set(), Q = new Squeeze({ press, list, now: () => now, hurry: () => hurry, ours: t => !ground.has(t), hold: t => t === held }), run = async k => { for (let i = 0; i < k; i++) { now += 16; Q.step(); if (!(i % 5)) await new Promise(r => setTimeout(r, 1)); } }, done = t => log.some(l => l[0] === 'take' && l[1] === t);
const small = picture(128, 128), low = picture(1024, 1024, { minFilter: THREE.LinearFilter }), one = picture(1024, 1024, { format: THREE.RedFormat }), pre = picture(1024, 1024, { premultiplyAlpha: true }), odd = picture(1022, 1024), floor = picture(2048, 2048), mid = picture(512, 512, { late: true }), big = picture(1024, 512), wait = picture(1024, 1024); ground.add(floor); held = wait;
await run(100); ok(!log.length, 'not at once'); hurry = true; await run(300); ok(!log.length, 'not while somebody waits to arrive'); hurry = false; await run(600);
ok(done(mid) && done(big) && log.findIndex(l => l[1] === big) < log.findIndex(l => l[1] === mid), 'the largest first'); ok(![small, low, one, pre, odd, floor].some(done), 'others stay as they are'); ok(!done(wait), 'not while somebody else is busy with it'); held = null; await run(600); ok(done(wait), 'but later');
ok(log.find(l => l[1] === big)[2]?.length > 0 && !log.find(l => l[1] === mid)[2], 'blocks are kept only of what nobody could paint again');
bad = 255; const rough = picture(1024, 1024); await run(600); ok(!done(rough) && Q.stat.kept === 1 && log.at(-1)[0] === 'drop', 'what blocks cannot hold stays, and nothing is left behind'); list.add(rough); await run(400); ok(Q.stat.kept === 1, 'and is not tried again'); bad = 0;
const gone = picture(2048, 2048); await run(200); ok(Q.on(gone), 'under way'); at.delete(gone); await run(30); ok(!Q.job && log.at(-1)[0] === 'drop' && log.at(-1)[1] === gone, 'given up on the way');
const anew = picture(2048, 2048); await run(200); ok(Q.on(anew), 'under way too'); anew.needsUpdate = true; await run(30); ok(!done(anew) && log.at(-1)[0] === 'drop', 'painted anew on the way'); await run(900); ok(done(anew), 'and turned as it is now');
press.can = false; picture(1024, 1024); await run(3); ok(!list.size && !Q.job, 'a chip without such formats');
console.log(good + ' of ' + n); if (good !== n) process.exit(1);
