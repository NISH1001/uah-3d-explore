// The one place that opens model files. They are packed small by tools/pack_models.mjs; the unpacker comes with Three.js.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export const loadModel = async name => (await loader.loadAsync(`models/${name}.glb`)).scene;
