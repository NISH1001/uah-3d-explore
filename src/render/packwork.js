// The helper of src/render/pack.js
import { flow, sort } from './pack.js';
onmessage = async ({ data: [id, press, parts, sorted] }) => { try { if (sorted) parts = parts.map(sort); const b = await flow(press ? CompressionStream : DecompressionStream, parts); postMessage([id, b], [b.buffer]); } catch (e) { postMessage([id, null, String(e)]); } };
