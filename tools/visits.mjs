// Goes to a place, away from it and back again, three times, and says what is still held each time one has left. What a place needed has to be gone then: after the third visit no more than 20 MB over the first.
//   npm install --no-save playwright-core        once; it uses the Chrome that is installed
//   npm run build && npx vite preview --port 4173        in another terminal
//   node tools/visits.mjs http://localhost:4173/ "Saturn V rocket"        a name from the list on the start page; add --phone for a phone's screen and touch
// Takes about six minutes. One browser at a time. The people walk about as always, so a few MB of difference mean nothing.
import { chromium } from 'playwright-core';
import { mkdtempSync, rmSync } from 'node:fs';
import { platform, tmpdir } from 'node:os';
import { join } from 'node:path';
import { browser } from './footprint.mjs';
const phone = process.argv.includes('--phone'), [url = 'http://localhost:4173/', place = 'Rocket Center middle hall, Dare to Explore'] = process.argv.slice(2).filter(a => !a.startsWith('--')), HOME = 'NSSTC front entrance', STAY = 25000, AWAY = 85000, MOST = 20, wait = ms => new Promise(r => setTimeout(r, ms));
// counts what is given to the graphics chip and taken back
const count = () => {
  const G = WebGL2RenderingContext.prototype, pics = new Map(), shapes = new Map(), sum = M => Math.round([...M.values()].reduce((a, b) => a + b, 0) / 1e6); window.held = () => ({ 'pictures MB': sum(pics), 'shapes MB': sum(shapes) });
  const of = f => ({ 0x8229: 1, 0x8D62: 2, 0x822B: 2, 0x822D: 2, 0x81A5: 2, 0x8C41: 3, 0x8051: 3, 0x881A: 8, 0x8230: 8, 0x8814: 16, 0x8D70: 16 })[f] || 4, now = { 0x0DE1: 0x8069, 0x8513: 0x8514, 0x8C1A: 0x8C1D, 0x806F: 0x806A }, on = (n, f) => { const old = G[n]; G[n] = function (...a) { f(this, ...a); return old.apply(this, a); }; };
  for (const [n, deep] of [['texStorage2D', 0], ['texStorage3D', 1]]) on(n, (gl, t, l, f, w, h, d) => { let s = 0; for (let k = 0; k < l; k++) s += Math.max(1, w >> k) * Math.max(1, h >> k) * of(f); pics.set(gl.getParameter(now[t]), s * (deep ? d : t === 0x8513 ? 6 : 1)); });
  on('deleteTexture', (gl, t) => pics.delete(t)); on('bufferData', (gl, t, d) => { const b = gl.getParameter({ 0x8892: 0x8894, 0x8893: 0x8895, 0x8A11: 0x8A28 }[t] || 0x8894); if (b) shapes.set(b, typeof d === 'number' ? d : d?.byteLength || 0); }); on('deleteBuffer', (gl, b) => shapes.delete(b));
};
const dir = mkdtempSync(join(tmpdir(), 'visits-')), c = await chromium.launchPersistentContext(dir, { channel: 'chrome', headless: true, ...phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2, viewport: { width: 844, height: 390 } } : { viewport: { width: 1280, height: 720 } }, args: ['--enable-gpu', '--ignore-gpu-blocklist', ...platform() === 'darwin' ? ['--use-angle=metal'] : []] });
try {
  const p = c.pages()[0] || await c.newPage(), s = await c.newCDPSession(p), out = {}; let errors = 0; p.on('pageerror', () => errors++); await p.addInitScript(count); await p.goto(url); await p.waitForFunction(() => !document.querySelector('#go').disabled, null, { timeout: 60000 }); await p.evaluate(() => document.querySelector('#go').click());
  const go = async n => { await p.keyboard.press('F9'); await p.evaluate(n => { const b = [...document.querySelectorAll('#travel .places button')].find(b => b.textContent === n); if (!b) throw new Error('No such place: ' + n); b.click(); }, n); };      // a key now and then: nobody at the controls for five minutes, and the game pauses
  const note = async n => { await s.send('HeapProfiler.collectGarbage'); const { usedSize } = await s.send('Runtime.getHeapUsage'), { page, graphics } = browser(dir); out[n] = { ...await p.evaluate(() => held()), 'script MB': Math.round(usedSize / 1e6), 'page MB': page.now, 'graphics MB': graphics.now }; console.log(n, JSON.stringify(out[n])); };
  await wait(12000); await go(HOME); await wait(15000); await note('before'); for (let i = 1; i < 4; i++) { await go(place); await wait(STAY); await note('there ' + i); await go(HOME); await wait(AWAY); await note('away ' + i); }
  console.log(`${place}${phone ? ', phone size' : ''}`); console.table(out); const own = o => o['pictures MB'] + o['shapes MB'] + o['script MB'], left = own(out['away 1']) - own(out.before), more = own(out['away 3']) - own(out['away 1']);
  console.log(`Pictures, shapes and script: the first visit leaves ${left} MB behind, the next two add ${more} MB. ${more <= MOST ? 'Good.' : `Too much: ${MOST} MB is the limit.`} Page errors: ${errors}.`); process.exitCode = more <= MOST && !errors ? 0 : 1;
} finally { await c.close(); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); }
