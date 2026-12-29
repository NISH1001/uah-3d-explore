// The one place that opens model files. They are packed small by tools/pack_models.mjs; the unpacker comes with Three.js.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), coming = {}, get = (name, o) => fetch(`models/${name}.glb`, o).then(r => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); });
// Files that will be wanted later while loading: they arrive while the campus is being built. If one fails, whoever wants it hears of it.
export const early = names => { for (const n of names) (coming[n] = get(n, { priority: 'low' })).catch(() => {}); };
export const loadModel = async name => { const file = coming[name] || get(name); delete coming[name]; return (await loader.parseAsync(await file, 'models/')).scene; };
