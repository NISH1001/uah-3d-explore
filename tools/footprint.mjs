// What a browser really keeps in memory: the footprint of its processes, as the system itself counts it (Activity Monitor shows the same number).
// `ps` does not: it counts the browser's own program code, which all pages share, and leaves out most of what the graphics process holds. It also jumps by a gigabyte whenever the system packs memory away.
//   node tools/footprint.mjs 1234 5678        the ids of the page and the graphics process, from Chrome's task manager (Window menu)
import { execFileSync } from 'node:child_process';
import { platform } from 'node:os';
import { pathToFileURL } from 'node:url';
export const NONE = 'not on this system', known = platform() === 'darwin';
const run = (c, a) => execFileSync(c, a, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }), UNIT = { K: 1 / 1024, M: 1, G: 1024 };
// in MB, now and at its highest; only macOS can be asked for it so far
export function footprint(id) {
  if (!known) return { now: NONE, peak: NONE };
  try { const t = run('vmmap', ['--summary', String(id)]), of = k => { const m = new RegExp(`^Physical footprint${k}:\\s+([\\d.]+)([KMG])`, 'm').exec(t); return m ? Math.round(m[1] * UNIT[m[2]]) : 'not known'; }; return { now: of(''), peak: of(' \\(peak\\)') }; } catch { return { now: 'not known', peak: 'not known' }; }
}
// The page and the graphics process of the browser that was started with this folder for its data. More than one page process: the largest, the others are empty spares.
export function browser(dir) {
  if (!known) return { page: footprint(), graphics: footprint() };
  const l = run('ps', ['-Ao', 'pid,command']).split('\n').filter(x => x.includes(dir)), most = k => l.filter(x => x.includes(k)).map(x => footprint(parseInt(x))).sort((a, b) => (+b.now || 0) - (+a.now || 0))[0] || { now: 'not known', peak: 'not known' };
  return { page: most('--type=renderer'), graphics: most('--type=gpu-process') };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) for (const id of process.argv.slice(2)) { const f = footprint(id); console.log(`${id}: ${f.now} MB now, ${f.peak} MB at most`); }
