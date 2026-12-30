// How big the built game is. Run `npm run build` first, then: node tools/size.mjs
// On main:        node tools/size.mjs > /tmp/before.json
// On your branch: node tools/size.mjs /tmp/before.json      prints the difference as well
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
if (!existsSync('dist/index.html')) { console.error('There is no dist/. Build first: npm run build'); process.exit(1); }
const files = readdirSync('dist', { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => statSync(`dist/${f}`).isFile()), size = f => statSync(`dist/${f}`).size, sum = l => l.reduce((s, f) => s + size(f), 0), MB = n => Math.round(n / 1e4) / 100;
const page = readFileSync('dist/index.html', 'utf8'), first = files.filter(f => /\.(js|css)$/.test(f) && page.includes(f)), code = files.filter(f => f.endsWith('.js'));
const now = { files: files.length, totalMB: MB(sum(files)), codeMB: MB(sum(code)), startCodeGzipMB: MB(first.reduce((s, f) => s + gzipSync(readFileSync(`dist/${f}`)).length, 0)) };
if (!process.argv[2]) console.log(JSON.stringify(now, null, 2));
else { const was = JSON.parse(readFileSync(process.argv[2], 'utf8')); for (const k in now) console.log(k.padEnd(16), String(was[k]).padStart(8), '->', String(now[k]).padStart(8), ' ', (now[k] - was[k] >= 0 ? '+' : '') + Math.round((now[k] - was[k]) * 100) / 100); }
console.error('Biggest:', files.map(f => [f, size(f)]).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([f, n]) => `${f} ${MB(n)}`).join(', '));
