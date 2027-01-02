// The light of the tunnel (src/places/rocket-center/tunnelshape.js), worked out once: writes its shape with many corners to a folder, then lets Blender follow the light (tools/bake_tunnel.py).
// It keeps to four threads and steps back for other work.
// node tools/bake_tunnel.mjs [path of Blender] [rays for each dot, 0: mix anew] [file .npy to keep the three lights in]      gives public/data/tunnel_light.webp, _small, and tunnel_seen.webp
import { spawnSync } from 'child_process'; import { mkdtempSync, writeFileSync, rmSync } from 'fs'; import { tmpdir } from 'os'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
import * as T from '../src/places/rocket-center/tunnelshape.js';
const here = dirname(fileURLToPath(import.meta.url)), blender = process.argv[2] || '/Applications/Blender.app/Contents/MacOS/Blender', rays = process.argv[3] || '1500', keep = process.argv[4] || '', dir = mkdtempSync(join(tmpdir(), 'tunnel-')), s = T.tunnelShape({ fine: true });
for (const [k, A] of [['P', Float32Array], ['N', Float32Array], ['L', Float32Array], ['C', Uint8Array], ['K', Uint8Array], ['I', Uint32Array]]) writeFileSync(join(dir, k + '.bin'), Buffer.from(A.from(k === 'I' ? s.I.slice(0, s.solid) : s[k]).buffer));
writeFileSync(join(dir, 'about.json'), JSON.stringify({ size: T.SIZE, chart: T.CHART, arcs: T.ARCS, holes: T.HOLES.map(h => h.slice(0, 3)), x0: T.X0, r: T.R, up: T.UP, z0: T.Z0, z1: T.Z1, a0: T.A0, a1: T.A1, len: T.LEN, blen: T.BLEN, rise: T.RISE, bup: T.BUP }));
const r = spawnSync('nice', ['-n', '19', blender, '-b', '--factory-startup', '--python-exit-code', '1', '--python', join(here, 'bake_tunnel.py'), '--', dir, join(here, '../public/data'), rays, keep], { stdio: 'inherit' }); rmSync(dir, { recursive: true }); process.exit(r.status ?? 1);
