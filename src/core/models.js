// The one place that opens model files. They are packed small by tools/pack_models.mjs; the unpacker comes with Three.js.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), coming = {}, had = new Set(), get = (name, o) => had.add(name) && fetch(`models/${name}.glb`, o).then(r => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); });
// Normals of people come as short whole numbers. Whoever reads or copies shapes here expects plain numbers, so that is what they become.
const plain = scene => { const done = new Map(); scene.traverse(o => { const n = o.geometry?.attributes.normal; if (!n?.normalized) return; let f = done.get(n); if (!f) { f = new THREE.BufferAttribute(new Float32Array(n.count * 3), 3); for (let i = 0; i < n.count; i++) f.setXYZ(i, n.getX(i), n.getY(i), n.getZ(i)); done.set(n, f); } o.geometry.setAttribute('normal', f); }); return scene; };
// Files that will be wanted later while loading: they arrive while the campus is being built. If one fails, whoever wants it hears of it.
export const early = names => Promise.all(names.map(n => (coming[n] = get(n, { priority: 'low' })).catch(() => {})));
// The same for what the start does not wait for: six at a time, in this order, but not what somebody has asked for meanwhile.
export const ahead = names => { const L = [...names], one = async () => { while (L.length) { const n = L.shift(); if (!had.has(n)) await early([n]); } }; return Promise.all(Array.from({ length: 6 }, one)); };
export const fetchModel = name => { const file = coming[name] || get(name, { priority: 'low' }); delete coming[name]; return file; }, parseModel = async file => plain((await loader.parseAsync(file, 'models/')).scene);
export const loadModel = async name => { const file = coming[name] || get(name); delete coming[name]; return parseModel(await file); };
