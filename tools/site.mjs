// Puts the game online (.github/workflows/site.yml runs this). The branch gh-pages holds the finished site; main holds only the source.
//   node tools/site.mjs repo       is the source fit to be published?
//   node tools/site.mjs build      is dist/ fit to be published?
//   node tools/site.mjs publish    puts dist/ on gh-pages, waits until the live page has it, and tags the version
// Two things on gh-pages are not made here and stay as they are: dev/, and the encrypted data/locked.bin (tools/send-lock.mjs replaces that one).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { HEAD, VERSION, unseal } from '../src/core/sealed.js';

export const LOCK = 'data/locked.bin', PAGES = 'refs/remotes/origin/gh-pages', STEP = 4 * 1024 * 1024;      // tools/lock.mjs fills every file up to whole steps
const ENV = { ...process.env };
export const git = (...a) => execFileSync('git', a, { env: ENV, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const maybe = (...a) => { try { return git(...a); } catch { return ''; } };
export class Stop extends Error {}
export const stop = m => { throw new Stop(m); };
export const run = f => { process.chdir(fileURLToPath(new URL('..', import.meta.url))); return f().catch(e => { console.error(e instanceof Stop ? `${process.env.GITHUB_ACTIONS ? '::error::' : ''}Stopped: ${e.message}` : e.stderr || e); process.exit(1); }); };

export const local = f => /\.local\./.test(f) || /(^|\/)te?mp\//.test(f);      // what stays on one computer
export async function fitLock(bytes) {
  if (bytes.length < HEAD + STEP || bytes[0] !== VERSION) stop(`${LOCK} is broken or far too small (${bytes.length} bytes).`);
  if (await unseal(bytes, Array(10).fill('test').join(' ')).then(() => true, () => false)) stop(`${LOCK} opens with the public test words. Only a file with words of its own may go online.`);
}
export const blob = (tree, path) => maybe('rev-parse', '-q', '--verify', `${tree}:${path}`);
export const bytesOf = id => new Uint8Array(execFileSync('git', ['cat-file', 'blob', id], { maxBuffer: 1 << 28 }));

// Makes a commit out of the newest gh-pages and puts it on top, never by force. `make` gives the new tree; whoever comes second starts again from what the first one left.
export async function onTop(make, message, tries = 8) {
  for (let i = 1; ; i++) {
    git('fetch', '-q', 'origin', `+refs/heads/gh-pages:${PAGES}`); const old = git('rev-parse', PAGES), tree = await make(old); if (tree === git('rev-parse', `${old}^{tree}`)) return { old, tree, changed: false };
    const c = git('commit-tree', tree, '-p', old, '-m', message);
    try { git('-c', 'http.postBuffer=50000000', 'push', '-q', 'origin', `${c}:refs/heads/gh-pages`); return { old, tree, changed: true, commit: c }; } catch (e) { if (i === tries) throw e; console.log(`gh-pages could not be updated (${i}); trying again from its newest state.`); await pause(1000 * i * Number(process.env.SITE_PAUSE ?? 1)); }
  }
}
// Works on a list of files of its own, so that nothing in the working folder or its git status changes.
export function tree(f) { const was = ENV.GIT_INDEX_FILE; ENV.GIT_INDEX_FILE = join(mkdtempSync(join(tmpdir(), 'site-')), 'index'); try { f(); return git('write-tree'); } finally { if (was === undefined) delete ENV.GIT_INDEX_FILE; else ENV.GIT_INDEX_FILE = was; } }

const version = () => JSON.parse(readFileSync('package.json', 'utf8')).version, GAME = ['src', 'public', 'index.html'];
const newer = (a, b) => { const [x, y] = [a, b].map(v => v.split('.').map(Number)), i = x.findIndex((n, k) => n !== y[k]); return i >= 0 && x[i] > y[i]; };
function repo() {
  const files = git('ls-files').split('\n'), bad = files.filter(local); if (bad.length) stop(`these files must stay out of git: ${bad.join(', ')}`);
  if (files.some(f => /(^|\/)locked\.(bin|new)$/.test(f))) stop('locked.bin must stay out of the source; it belongs on gh-pages only.');
  const v = version(); if (!/^\d+\.\d+\.\d+$/.test(v)) stop(`package.json has the version "${v}"; it should look like 1.2.3.`); if (JSON.parse(readFileSync('package-lock.json', 'utf8')).version !== v) stop('package.json and package-lock.json have different versions.');
  const tags = git('tag', '-l', 'v*').split('\n').map(t => t.slice(1)).filter(t => /^\d+\.\d+\.\d+$/.test(t));
  if (tags.includes(v)) { if (git('diff', '--name-only', `v${v}`, 'HEAD', '--', ...GAME)) stop(`the game has changed since v${v}, but package.json still says ${v}. Raise the version.`); }
  else { const high = tags.reduce((a, t) => newer(t, a) ? t : a, v); if (high !== v) stop(`package.json says ${v}, but v${high} is out already. Raise the version.`); }
  console.log(`Source of ${v}: fine.`);
}
const page = html => html.match(/assets\/index-[\w-]+\.js/)?.[0];
function build() {
  if (!existsSync('dist/index.html')) stop('there is no dist/index.html. Build first: npm run build'); const files = readdirSync('dist', { recursive: true }).map(f => f.replaceAll('\\', '/')), bad = files.filter(f => local(f) || local(f + '/') || /locked\.new$/.test(f)); if (bad.length) stop(`these files must not be in the build: ${bad.join(', ')}`);
  const js = page(readFileSync('dist/index.html', 'utf8')); if (!js || !existsSync(`dist/${js}`)) stop('dist/index.html does not lead to a script that is there.'); console.log(`Build with ${files.length} files: fine.`);
}
async function live(js, site, ask) {
  const now = async () => { try { return page(await (await fetch(`${site}?t=${Date.now()}`, { cache: 'no-store' })).text()); } catch { return; } }; if (!ask && await now() === js) return console.log(`Live already: ${site}`);
  // GitHub starts no Pages build for a push made with a workflow's own token, so it is asked for one.
  const { GITHUB_REPOSITORY: R, GITHUB_TOKEN: T, GITHUB_API_URL: A = 'https://api.github.com' } = process.env;
  if (R && T) { const r = await fetch(`${A}/repos/${R}/pages/builds`, { method: 'POST', headers: { Authorization: `Bearer ${T}`, Accept: 'application/vnd.github+json' } }); if (!r.ok) stop(`GitHub did not accept the request to build the page (${r.status}). gh-pages is up to date; run this job again.`); }
  const end = Date.now() + 1000 * Number(process.env.SITE_WAIT ?? 600); while (Date.now() < end) { if (await now() === js) return console.log(`Live: ${site}`); await pause(5000 * Number(process.env.SITE_PAUSE ?? 1)); }
  stop(`gh-pages is up to date, but ${site} does not show ${js} yet. Look at the run "pages build and deployment", then run this job again.`);
}
async function publish() {
  repo(); build(); git('fetch', '-q', 'origin', '+refs/heads/main:refs/remotes/origin/main'); if (git('rev-parse', 'HEAD') !== git('rev-parse', 'refs/remotes/origin/main')) return console.log('main has moved on; the run for the newer state publishes.');
  const v = version(), dist = resolve('dist'), checked = new Set();
  const r = await onTop(async old => {
    const lock = blob(old, LOCK); if (!lock) stop(`${LOCK} is missing on gh-pages. Put it back with tools/send-lock.mjs first.`); if (!checked.has(lock)) { await fitLock(bytesOf(lock)); checked.add(lock); }
    const none = join(mkdtempSync(join(tmpdir(), 'site-')), 'none'); writeFileSync(none, ''); const empty = git('hash-object', '-w', none);
    return tree(() => {
      git(`--work-tree=${dist}`, '-c', 'core.autocrlf=false', 'add', '-A', '-f', dist); if (blob(old, 'dev')) { git('rm', '-r', '-q', '--cached', '--ignore-unmatch', 'dev'); git('read-tree', '--prefix=dev/', `${old}:dev`); }
      git('update-index', '--add', '--cacheinfo', `100644,${lock},${LOCK}`, '--cacheinfo', `100644,${empty},.nojekyll`);
    });
  }, `Publish v${v}`);
  console.log(r.changed ? `gh-pages has v${v} now.` : 'gh-pages has all of this already.'); if (process.env.SITE_URL) await live(page(readFileSync('dist/index.html', 'utf8')), process.env.SITE_URL, r.changed);
  if (!git('ls-remote', 'origin', `refs/tags/v${v}`)) { git('push', '-q', 'origin', `HEAD:refs/tags/v${v}`); console.log(`Tagged v${v}.`); }
}
const what = { repo, build, publish }[process.argv[2]];
if (process.argv[1]?.endsWith('site.mjs')) await run(async () => what ? what() : stop('use: node tools/site.mjs repo|build|publish'));
