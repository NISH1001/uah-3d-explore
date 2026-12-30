// The numbers for the README and for pull requests: what is fetched, how long it takes to be ready, frames a second, and the memory of the browser for this page. Every run starts with an empty cache, in a Chrome of its own.
//   npm install --no-save playwright-core        once; it uses the Chrome that is installed
//   npm run build && npx vite preview --port 4173        in another terminal
//   node tools/benchmark.mjs http://localhost:4173/        or the address of the live game
// One browser at a time, with nothing else busy on the computer. Compare only numbers from the same computer. "Phone" is the size and touch of a phone, not its slower chip.
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { cpus, platform, tmpdir, totalmem } from 'node:os';
import { join } from 'node:path';
const url = process.argv[2] || 'http://localhost:4173/', wait = ms => new Promise(r => setTimeout(r, ms));
const RUNS = [['campus', {}, 'NSSTC front entrance'], ['Rocket Center', {}, 'Rocket Center main entrance'], ['campus, phone size', { hasTouch: true, isMobile: true, deviceScaleFactor: 2, viewport: { width: 844, height: 390 } }, 'NSSTC front entrance']];
// the processes of this browser alone, known by its folder; not on Windows
const memory = dir => { if (platform() === 'win32') return {}; const l = execFileSync('ps', ['-Ao', 'rss,command'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\n').filter(x => x.includes(dir)), sum = k => Math.round(l.filter(x => x.includes(k)).reduce((a, x) => a + parseInt(x) / 1024, 0)); return { 'page MB': sum('--type=renderer'), 'graphics MB': sum('--type=gpu-process') }; };
async function run(name, view, place) {
  const dir = mkdtempSync(join(tmpdir(), 'benchmark-')), c = await chromium.launchPersistentContext(dir, { channel: 'chrome', headless: true, viewport: { width: 1280, height: 720 }, ...view, args: ['--enable-gpu', '--ignore-gpu-blocklist', ...platform() === 'darwin' ? ['--use-angle=metal'] : []] });
  try {
    const p = c.pages()[0] || await c.newPage(), s = await c.newCDPSession(p); let got = 0, errors = 0; p.on('pageerror', () => errors++); await s.send('Network.enable'); s.on('Network.loadingFinished', e => { got += e.encodedDataLength; });
    const t = Date.now(); await p.goto(url); await p.waitForFunction(() => !document.querySelector('#go').disabled, null, { timeout: 60000 }); const ready = Date.now() - t, first = got;
    await p.evaluate(n => { const l = document.querySelector('#at select'), o = l && [...l.options].find(o => o.label === n); if (o) { l.value = o.value; l.dispatchEvent(new Event('change', { bubbles: true })); } document.querySelector('#go').click(); }, place); await wait(12000);
    const f = await p.evaluate(() => new Promise(done => { const t = performance.now(); let n = 0, last = t, longest = 0; const step = () => { const now = performance.now(); longest = Math.max(longest, now - last); last = now; n++; if (now - t < 5000) requestAnimationFrame(step); else done([Math.round(n / (now - t) * 1000), Math.round(longest)]); }; requestAnimationFrame(step); }));
    await s.send('HeapProfiler.collectGarbage'); await s.send('Performance.enable'); const heap = (await s.send('Performance.getMetrics')).metrics.find(m => m.name === 'JSHeapUsedSize').value;
    return { 'ready s': +(ready / 1000).toFixed(1), 'fetched at start MB': +(first / 1e6).toFixed(1), 'fetched after 17 s MB': +(got / 1e6).toFixed(1), fps: f[0], 'longest frame ms': f[1], 'script heap MB': Math.round(heap / 1048576), ...memory(dir), errors };
  } finally { await c.close(); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); }
}
console.log(`${url}  ${cpus()[0].model}, ${Math.round(totalmem() / 2 ** 30)} GB`); const out = {}; for (const [n, v, at] of RUNS) out[n] = await run(n, v, at).catch(e => ({ failed: e.message.split('\n')[0] })); console.table(out);
