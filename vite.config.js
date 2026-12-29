import { Readable } from 'node:stream';
import { readdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { linuxNet } from './linux-net.js';      // the internet for the Linux machine on the desk

// Some chat services refuse requests that come straight from a web page. While you run the game on your own computer, it can hand such a request to this
// dev server, which passes it on and streams the answer back. Only for pages on this computer, only chat addresses, and nothing is stored or logged.
// It is not part of the published site.
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/, relay = (req, res) => {
  const no = (code, message) => { res.writeHead(code, { 'Content-Type': 'application/json', 'X-Relay': '1' }); res.end(JSON.stringify({ error: { message } })); };
  let to; try { to = new URL(req.headers['x-to']); } catch { return no(400, 'No address given'); }
  const from = req.socket.remoteAddress || '', host = (req.headers.host || '').replace(/:\d+$/, ''); if (!/^(::1|127\.|::ffff:127\.)/.test(from) || !LOCAL.test(host) || (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')) return no(403, 'Only for the game on this computer');
  if (!(to.protocol === 'https:' || to.protocol === 'http:' && LOCAL.test(to.hostname)) || !/\/(chat\/completions|models)$/.test(to.pathname) || !['GET', 'POST'].includes(req.method)) return no(400, 'Not a chat address');
  const parts = []; let size = 0; req.on('data', d => { size += d.length; if (size < 1e6) parts.push(d); }); req.on('end', async () => {
    const stop = new AbortController(), headers = { Accept: '*/*' }; res.on('close', () => stop.abort()); if (req.headers.authorization) headers.Authorization = req.headers.authorization; if (req.method === 'POST') headers['Content-Type'] = 'application/json';
    try { const r = await fetch(to, { method: req.method, headers, body: req.method === 'POST' ? Buffer.concat(parts) : undefined, signal: stop.signal, redirect: 'error' }); res.writeHead(r.status, { 'Content-Type': r.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store', 'X-Relay': '1' }); if (r.body) Readable.fromWeb(r.body).on('error', () => res.end()).pipe(res); else res.end(); } catch { if (!res.headersSent) no(502, 'Could not reach that address'); else res.end(); }
  });
};
// What is private to this computer (*.local.*) never goes into a public build, also not from the public folder.
let out; const dropLocal = { name: 'drop-local', apply: (c, { command, mode }) => command === 'build' && mode === 'production', configResolved(c) { out = resolve(c.root, c.build.outDir); }, closeBundle() { for (const f of readdirSync(out, { recursive: true })) if (/\.local\./.test(f)) rmSync(resolve(out, f)); } };
export default { plugins: [dropLocal, { name: 'chat-relay', apply: 'serve', configureServer(s) { s.middlewares.use('/chat-relay', relay); } }, linuxNet] };
