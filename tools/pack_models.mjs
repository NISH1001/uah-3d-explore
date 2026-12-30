// Makes the small models the game loads (public/models) from the originals (models/), which stay as they are. Run after a tools/build_*.py: npm run models
// Points are rounded to 1/8192 m, about a tenth of a millimetre, and stay in metres as plain numbers, so code that reads the shapes needs no change. Every triangle, name, colour and joint is kept.
import fs from 'node:fs'; import path from 'node:path'; import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'; import { reorder } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'; import { tighter, SOFT } from './tighter.mjs';
const root = path.join(import.meta.dirname, '..'), FROM = path.join(root, 'models'), TO = path.join(root, 'public/models'), GRID = { POSITION: 2 ** 13, NORMAL: 2 ** 10, TEXCOORD: 2 ** 16, COLOR: 2 ** 12 }, only = process.argv.slice(2);
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }); let a = 0, b = 0;
for (const f of fs.readdirSync(FROM, { recursive: true }).filter(f => f.endsWith('.glb') && (!only.length || only.includes(path.basename(f, '.glb')))).sort()) {
  const doc = await io.read(path.join(FROM, f)), seen = new Set();
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) for (const s of p.listSemantics()) {
    const at = p.getAttribute(s), v = at.getArray(), q = GRID[s.replace(/_\d+$/, '')]; if (seen.has(at) || !q || !(v instanceof Float32Array)) continue; seen.add(at);
    for (let i = 0; i < v.length; i++) v[i] = Math.round(v[i] * q) / q; at.setArray(v);
  }
  await doc.transform(reorder({ encoder: MeshoptEncoder, target: 'size' })); doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const out = path.join(TO, f), g = tighter(await io.writeBinary(doc), SOFT(f)); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, g); const was = fs.statSync(path.join(FROM, f)).size; a += was; b += g.length; console.log(f.padEnd(26), (was / 1e6).toFixed(2), '->', (g.length / 1e6).toFixed(2), 'MB');
}
console.log('all', (a / 1e6).toFixed(1), '->', (b / 1e6).toFixed(1), 'MB');
