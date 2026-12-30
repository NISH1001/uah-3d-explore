// The rocket in the hall for phones: without the finest engines, and the large pieces with fewer triangles (no corner moves by more than about 6 mm). From models/ to public/models/phone. Run after npm run models: node tools/pack_phone.mjs
import fs from 'node:fs'; import path from 'node:path'; import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'; import { reorder, weld, simplifyPrimitive, prune } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
const root = path.join(import.meta.dirname, '..'), TO = path.join(root, 'public/models/phone'), GRID = { POSITION: 2 ** 11, NORMAL: 2 ** 7, TEXCOORD: 2 ** 12, COLOR: 2 ** 7 }, MM = .006;
await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }); fs.mkdirSync(TO, { recursive: true }); let all = 0;
const count = d => d.getRoot().listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((t, p) => t + p.getIndices().getCount() / 3, 0), 0);
for (const f of fs.readdirSync(path.join(root, 'models')).filter(f => /^saturn_.*\.glb$/.test(f)).sort()) {
  const doc = await io.read(path.join(root, 'models', f)); for (const n of doc.getRoot().listNodes()) if (/^(engine|j2_)0$/.test(n.getName())) { n.getMesh().dispose(); n.dispose(); }
  await doc.transform(prune({ keepAttributes: true })); const was = count(doc), seen = new Set();
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) for (const s of p.listSemantics()) { const at = p.getAttribute(s), v = at.getArray(), q = GRID[s.replace(/_\d+$/, '')]; if (seen.has(at) || !q || !(v instanceof Float32Array)) continue; seen.add(at); for (let i = 0; i < v.length; i++) v[i] = Math.round(v[i] * q) / q; at.setArray(v); }
  await doc.transform(weld());
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const P = p.getAttribute('POSITION'), a = P.getMin([]), b = P.getMax([]), size = Math.max(...a.map((q, i) => b[i] - q)); simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: 0, error: MM / size, lockBorder: false }); }
  await doc.transform(prune({ keepAttributes: true }), reorder({ encoder: MeshoptEncoder, target: 'size' })); doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const g = await io.writeBinary(doc); fs.writeFileSync(path.join(TO, f), g); all += g.length; console.log(f.padEnd(22), was, '->', count(doc), 'triangles', (g.length / 1e6).toFixed(2), 'MB');
}
console.log('all', (all / 1e6).toFixed(2), 'MB');
