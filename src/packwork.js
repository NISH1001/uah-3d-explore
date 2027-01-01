// The helper of src/pack.js
import { flow } from './pack.js';
onmessage = async ({ data: [id, press, parts] }) => { try { const b = await flow(press ? CompressionStream : DecompressionStream, parts); postMessage([id, b], [b.buffer]); } catch (e) { postMessage([id, null, String(e)]); } };
