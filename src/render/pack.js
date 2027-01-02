// What sleeps is kept pressed. The browser can do that by itself, but it does it in the same thread as the game: a picture of the ground with 4096 by 4096 dots stopped it for four tenths of a second.
// So a helper beside the game does it (src/render/packwork.js). Where there is none, it is done here as before.
export const flow = (Kind, b) => new Response(new Blob([].concat(b)).stream().pipeThrough(new Kind('deflate-raw'))).arrayBuffer().then(b => new Uint8Array(b));
export const can = typeof CompressionStream !== 'undefined';
const here = (press, parts) => flow(press ? CompressionStream : DecompressionStream, parts);
let helper, n = 0; const asked = new Map();
function start() {
  if (helper !== undefined) return helper; helper = null; if (typeof Worker === 'undefined' || typeof window === 'undefined') return null;
  try {
    helper = new Worker(new URL('./packwork.js', import.meta.url), { type: 'module' }); helper.onmessage = ({ data: [id, b, bad] }) => { const q = asked.get(id); asked.delete(id); if (bad) q.no(new Error(bad)); else q.yes(b); };
    helper.onerror = () => { helper = null; for (const q of asked.values()) q.no(new Error('the helper that packs is gone')); asked.clear(); };
  } catch { helper = null; } return helper;
}
// Lists of numbers press far better when the first bytes of all numbers stand together, then the second ones, and so on.
export const sort = a => { const n = a.BYTES_PER_ELEMENT, b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), c = new Uint8Array(b.length), l = a.length; for (let k = 0; k < n; k++) for (let i = 0, j = k, o = k * l; i < l; i++, j += n) c[o + i] = b[j]; return c; };
const ask = (press, parts, give, sorted) => { const w = start(); return w ? new Promise((yes, no) => { asked.set(++n, { yes, no }); w.postMessage([n, press, parts, sorted], give); }) : here(press, sorted ? parts.map(sort) : parts); };
// Packs the parts, one behind the other. They are given away: nobody may use them after that.
export const pack = parts => { const l = [].concat(parts); return ask(true, l, [...new Set(l.map(p => p.buffer))]); };
export const unpack = b => ask(false, [b], []);
// A list of numbers, sorted (see `sort`) and packed. The list stays as it is: a copy goes to the helper, which also does the sorting, some milliseconds for a large shape.
export const packList = a => { const c = a.slice(); return ask(true, [c], [c.buffer], true); };
