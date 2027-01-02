// Points and normals that sit on a grid are stored as whole numbers with one shared power of two instead of as plain numbers: about half the size. The unpacker that comes with Three.js turns
// them back into exactly the same plain numbers, so nothing changes for the game. The normals of people and animals (SOFT) go further: a direction needs two numbers, not three, and ten bits each
// are right to about a tenth of a degree; src/core/models.js makes plain numbers of them. By itself: node tools/tighter.mjs FILE.glb … rewrites files that are packed already; a second time changes nothing.
import fs from 'node:fs'; import { MeshoptEncoder as E, MeshoptDecoder as D } from 'meshoptimizer';
await E.ready; await D.ready;
const X = 'EXT_meshopt_compression', pad = n => (n + 3) & ~3;
export const SOFT = f => /(^|\/)(people\/[^/]+|figure|nessa|skulls)\.glb$/.test(f);
export function tighter(glb, soft) {
  const b = Buffer.from(glb), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl).toString()), bin = b.subarray(28 + jl), kinds = new Map(); if (!j.extensionsUsed?.includes(X)) return glb;
  for (const a of j.accessors || []) if (a.bufferView !== undefined) (kinds.get(a.bufferView) || kinds.set(a.bufferView, new Set()).get(a.bufferView)).add(a.componentType);
  const turned = new Map(); if (soft) for (const m of j.meshes) for (const p of m.primitives) { const a = j.accessors[p.attributes.NORMAL]; if (a?.componentType === 5126 && !a.byteOffset) turned.set(a.bufferView, a); }
  const out = []; let at = 0; const own = v => v.extensions?.[X] || v;
  j.bufferViews.forEach((v, i) => {
    const c = own(v), o = c.byteOffset || 0; if ((j.buffers[c.buffer].uri) || c.buffer !== 0) throw Error('a buffer outside the file'); let d = bin.subarray(o, o + c.byteLength);
    if (c !== v && c.mode === 'ATTRIBUTES' && (c.filter || 'NONE') === 'NONE' && kinds.get(i)?.size === 1 && kinds.get(i).has(5126)) {
      const raw = new Uint8Array(c.count * c.byteStride); D.decodeGltfBuffer(raw, c.count, c.byteStride, d, 'ATTRIBUTES', 'NONE'); const f = new Float32Array(raw.buffer);
      const a = turned.get(i); if (a && c.byteStride === 12 && a.count === c.count) {
        const w = new Float32Array(c.count * 4); for (let t = 0; t < c.count; t++) { const r = Math.hypot(f[t * 3], f[t * 3 + 1], f[t * 3 + 2]) || 1; for (let q = 0; q < 3; q++) w[t * 4 + q] = f[t * 3 + q] / r; }
        d = E.encodeGltfBuffer(E.encodeFilterOct(w, c.count, 8, 10), c.count, 8, 'ATTRIBUTES'); c.filter = 'OCTAHEDRAL'; c.byteStride = v.byteStride = 8; v.byteLength = c.count * 8; a.componentType = 5122; a.normalized = true; delete a.min; delete a.max; const K = 'KHR_mesh_quantization'; for (const l of ['extensionsUsed', 'extensionsRequired']) if (!(j[l] ||= []).includes(K)) j[l].push(K);
        c.byteOffset = at; c.byteLength = d.length; out.push(d, Buffer.alloc(pad(d.length) - d.length)); at += pad(d.length); return;
      }
      const n = new Int32Array(f.length); let k = 0; const fits = q => f.every(x => Number.isInteger(x * q) && Math.abs(x * q) < 2 ** 23); while (k <= 24 && !fits(2 ** k)) k++;
      if (k <= 24) {
        for (let t = 0; t < f.length; t++) n[t] = (-k << 24) | (Math.round(f[t] * 2 ** k) & 0xffffff); const e = E.encodeGltfBuffer(new Uint8Array(n.buffer), c.count, c.byteStride, 'ATTRIBUTES'), back = new Uint8Array(raw.length); D.decodeGltfBuffer(back, c.count, c.byteStride, e, 'ATTRIBUTES', 'EXPONENTIAL');
        const g = new Float32Array(back.buffer); if (!f.every((x, t) => x === g[t])) throw Error('not the same numbers'); if (e.length < d.length) { d = e; c.filter = 'EXPONENTIAL'; }
      }
    }
    c.byteOffset = at; c.byteLength = d.length; out.push(d, Buffer.alloc(pad(d.length) - d.length)); at += pad(d.length);
  });
  j.buffers[0].byteLength = at; let s = Buffer.from(JSON.stringify(j)); s = Buffer.concat([s, Buffer.alloc(pad(s.length) - s.length, 32)]); const h = Buffer.alloc(20), t = Buffer.alloc(8); h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + s.length + at, 8); h.writeUInt32LE(s.length, 12); h.write('JSON', 16); t.writeUInt32LE(at); t.write('BIN\0', 4); return Buffer.concat([h, s, t, ...out]);
}
if (process.argv[1] === import.meta.filename) for (const f of process.argv.slice(2)) { const a = fs.readFileSync(f), b = tighter(a, SOFT(f)); if (b.length < a.length) fs.writeFileSync(f, b); console.log(f, a.length, '->', Math.min(a.length, b.length)); }
