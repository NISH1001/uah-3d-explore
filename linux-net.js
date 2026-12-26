// The internet for the Linux machine on the desk, only while you run the game on your own computer. A web page cannot open plain network connections, so this small part of the dev server opens them for it
// (the Wisp protocol, version 1: github.com/MercuryWorkshop/wisp-protocol). It answers only the game's own page on this computer, reaches only public addresses on the web's two ports, and has limits. Not part of the published site.
import net from 'node:net';
import os from 'node:os';
import dns from 'node:dns/promises';
import { createHash } from 'node:crypto';
export const LIMITS = { sockets: 3, lines: 16, perMinute: 90, line: 80e6, all: 400e6 /* an hour */, idle: 30e3, life: 300e3, connect: 10e3 };
const PORTS = new Set([80, 443]), ROOM = 64, MAX = 1 << 18, HERE = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/, PATH = '/linux-net/', never4 = new net.BlockList(), never6 = new net.BlockList(), global6 = new net.BlockList(); global6.addSubnet('2000::', 3, 'ipv6');
for (const c of '0.0.0.0/8 10.0.0.0/8 100.64.0.0/10 127.0.0.0/8 169.254.0.0/16 172.16.0.0/12 192.0.0.0/24 192.0.2.0/24 192.88.99.0/24 192.168.0.0/16 198.18.0.0/15 198.51.100.0/24 203.0.113.0/24 224.0.0.0/4 240.0.0.0/4'.split(' ')) never4.addSubnet(c.split('/')[0], +c.split('/')[1], 'ipv4');
for (const c of '2001::/23 2001:db8::/32 2002::/16 3fff::/20'.split(' ')) never6.addSubnet(c.split('/')[0], +c.split('/')[1], 'ipv6');
// This computer and its neighbours may have public addresses too: those are not for Linux either.
const near = () => { const b = { 4: new net.BlockList(), 6: new net.BlockList() }; for (const a of Object.values(os.networkInterfaces()).flat()) try { const v = net.isIP(a.address), n = +a.cidr.split('/')[1]; if (v === 6 && a.address === '::1') continue; b[v].addSubnet(a.address, v === 6 ? Math.min(64, n) : n, 'ipv' + v); } catch { /* no usable address */ } return b; };      // one list for each kind: a wide IPv6 range would also cover IPv4 addresses
export const open = (a, own = near()) => { const v = net.isIP(a), f = 'ipv' + v; return v === 4 ? !never4.check(a, f) && !own[4].check(a, f) : v === 6 ? global6.check(a, f) && !never6.check(a, f) && !own[6].check(a, f) : false; };
// Every address a name stands for must be public. The connection then goes to the address that was checked, never to the name again.
export async function find(host, lookup = dns.lookup) { if (net.isIP(host)) return open(host) ? host : null; if (!/^(?=.{4,253}$)[a-z0-9_-]+(\.[a-z0-9_-]+)*\.[a-z][a-z0-9-]+$/.test(host) || /\.(local|localhost|internal|lan|home|arpa)$/.test(host)) return null; const L = await lookup(host, { all: true }), own = near(); return L.length && L.every(a => open(a.address, own)) ? (L.find(a => a.family === 4) || L[0]).address : null; }
// A page of this very server, opened on this computer. The network address of this computer, and other pages, are turned away.
export const allowed = q => /^(127\.\d+\.\d+\.\d+|::1|::ffff:127\.\d+\.\d+\.\d+)$/.test(q.socket.remoteAddress || '') && HERE.test(q.headers.host || '') && (q.headers.origin === undefined || q.headers.origin === `http://${q.headers.host}`) && ['same-origin', undefined].includes(q.headers['sec-fetch-site']);
const used = { sockets: 0, lines: 0, bytes: 0, hour: 0, starts: [] };
export function serve(sock, head) {
  const lines = new Map(); let buf = head?.length ? Buffer.from(head) : Buffer.alloc(0), parts = [], over = false; used.sockets++;
  const frame = (op, d) => { if (over || sock.destroyed) return true; const n = d.length, h = n < 126 ? Buffer.from([128 | op, n]) : n < 65536 ? Buffer.from([128 | op, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([128 | op, 127, 0, 0, 0, 0]), Buffer.from([n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255])]); sock.write(h); return sock.write(d); };
  const packet = (type, id, d) => { const h = Buffer.alloc(5); h[0] = type; h.writeUInt32LE(id, 1); return frame(2, Buffer.concat([h, d])); }, more = id => { const b = Buffer.alloc(4); b.writeUInt32LE(ROOM); packet(3, id, b); }, refuse = (id, why) => packet(4, id, Buffer.from([why]));
  const drop = (id, why) => { const L = lines.get(id); if (!L) return; lines.delete(id); used.lines--; clearTimeout(L.end); L.s?.destroy(); if (why) refuse(id, why); }, end = () => { if (over) return; over = true; used.sockets--; for (const id of [...lines.keys()]) drop(id); sock.destroy(); };
  const count = (id, L, n) => { L.bytes += n; used.bytes += n; if (L.bytes > LIMITS.line || used.bytes > LIMITS.all) { drop(id, 0x49); return false; } return true; };
  const connect = async (id, d) => {
    if (lines.has(id)) return; if (d.length < 4) return refuse(id, 0x41); const type = d[0], port = d.readUInt16LE(1), host = d.subarray(3).toString('latin1').toLowerCase().replace(/\.$/, ''), now = Date.now(); if (type !== 1 || !PORTS.has(port)) return refuse(id, 0x48);
    if (now - used.hour > 3600e3) { used.hour = now; used.bytes = 0; } used.starts = used.starts.filter(t => now - t < 60e3); if (used.lines >= LIMITS.lines || used.starts.length >= LIMITS.perMinute || used.bytes > LIMITS.all) return refuse(id, 0x49); used.starts.push(now); used.lines++; const L = { wait: [], bytes: 0, got: 0, s: null }; lines.set(id, L); L.end = setTimeout(() => drop(id, 0x47), LIMITS.life);
    let to; try { to = await find(host); } catch { return drop(id, 0x42); } if (over || lines.get(id) !== L) return; if (!to) return drop(id, 0x48);
    const s = L.s = net.connect({ host: to, port }); s.setNoDelay(true); s.setTimeout(LIMITS.connect); s.on('connect', () => { s.setTimeout(LIMITS.idle); if (!open(s.remoteAddress)) return drop(id, 0x48); for (const b of L.wait) s.write(b); L.wait = []; });
    s.on('data', b => { if (!count(id, L, b.length)) return; if (!packet(2, id, b)) { s.pause(); sock.once('drain', () => s.resume()); } }); s.on('timeout', () => drop(id, s.connecting ? 0x43 : 0x47)); s.on('error', e => drop(id, e.code === 'ECONNREFUSED' ? 0x44 : 0x42)); s.on('close', () => drop(id, 2));
  };
  const take = d => { if (d.length < 5) return; const type = d[0], id = d.readUInt32LE(1), b = d.subarray(5); if (type === 1) return void connect(id, b); const L = lines.get(id); if (!L) return; if (type === 4) return drop(id); if (type !== 2 || !count(id, L, b.length)) return; if (L.s && !L.s.connecting) L.s.write(b); else if (L.wait.push(b) > ROOM) return drop(id, 0x49); if (++L.got % (ROOM / 2) === 0) { const go = () => lines.get(id) === L && more(id); L.s?.writableNeedDrain ? L.s.once('drain', go) : go(); } };
  const read = () => {
    while (!over && buf.length > 1) { const fin = buf[0] & 128, op = buf[0] & 15; let n = buf[1] & 127, at = 2; if (!(buf[1] & 128) || buf[0] & 112) return end(); if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); at = 4; } else if (n === 127) { if (buf.length < 10) return; if (buf.readUInt32BE(2)) return end(); n = buf.readUInt32BE(6); at = 10; } if (n > MAX) return end(); if (buf.length < at + 4 + n) return;
      const k = buf.subarray(at, at + 4), d = Buffer.from(buf.subarray(at + 4, at + 4 + n)); for (let i = 0; i < n; i++) d[i] ^= k[i & 3]; buf = buf.subarray(at + 4 + n); if (op === 8) { frame(8, d.subarray(0, 2)); return end(); } if (op === 9) { frame(10, d); continue; } if (op > 2) continue; parts.push(d); if (parts.length > 64 || parts.reduce((s, p) => s + p.length, 0) > MAX) return end(); if (fin) { const all = parts.length > 1 ? Buffer.concat(parts) : parts[0]; parts = []; take(all); } }
  };
  sock.setNoDelay(true); sock.setTimeout(0); sock.on('data', d => { if (over) return; buf = buf.length ? Buffer.concat([buf, d]) : d; read(); }); for (const k of ['end', 'close', 'error']) sock.on(k, end); more(0); read();
}
export const linuxNet = { name: 'linux-net', apply: 'serve', configureServer(s) {
  s.middlewares.use('/linux-net', (q, r) => { const ok = allowed(q); r.writeHead(ok ? 200 : 403, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Linux-Net': '1' }); r.end(JSON.stringify({ ok })); });      // the game asks whether this is here
  s.httpServer?.on('upgrade', (q, sock, head) => {
    if ((q.url || '').split('?')[0] !== PATH) return; const key = q.headers['sec-websocket-key'], no = code => sock.end(`HTTP/1.1 ${code}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); if (!allowed(q) || !q.headers.origin || !key) return no('403 Forbidden'); if (used.sockets >= LIMITS.sockets) return no('429 Too Many Requests');
    sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`); serve(sock, head);
  });
} };
