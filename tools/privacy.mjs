// Looks for private things in what would become public: the files in git, the commit messages since main, and the built dist/. Run it before every first push of a branch and before every release:
//   npm run build && node tools/privacy.mjs [branch to compare with, origin/main if left out]
// Your own words to look for (names, addresses, room numbers) go into private.local.txt, one on each line, upper or lower case alike. That file stays out of git, and the words are never printed here.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 }).trim(), base = process.argv[2] || 'origin/main', found = [];
const words = existsSync('private.local.txt') ? readFileSync('private.local.txt', 'utf8').split('\n').map(w => w.trim()).filter(w => w && !w.startsWith('#')) : [];
const RULES = [['a home folder', /(\/Users\/[A-Za-z][\w.-]*|\/home\/(?!runner\/|web_user\/)[A-Za-z][\w.-]*\/|C:\\\\?Users\\\\?[A-Za-z])/], ['an e-mail address', /\b[\w.+-]+@(?!users\.noreply\.github\.com|example\.|anthropic\.com)[a-z][\w-]*\.(edu|com|org|net|gov|io)\b/i], ['a key', /\b(sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|AKIA[A-Z0-9]{16})\b|-----BEGIN [A-Z ]*PRIVATE KEY/],
  ...words.map((w, i) => [`line ${i + 1} of your own words`, new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu')])];
const look = (where, text) => { for (const [what, r] of RULES) { const m = r.exec(text); if (m) found.push(`${where}:${text.slice(0, m.index).split('\n').length}  ${what}`); } };
// a photo can carry the place where it was taken
const photo = (where, b) => { if (/\.(jpe?g|webp|png|heic)$/i.test(where) && (b.includes('Exif\0\0') || b.subarray(0, 64).includes('EXIF') || b.includes('eXIf'))) found.push(`${where}  a picture with camera data, which may hold the place; save it again without`); };
const file = f => { if (!existsSync(f) || !statSync(f).isFile()) return; const b = readFileSync(f); photo(f, b); if (!b.subarray(0, 4096).includes(0)) look(f, b.toString('utf8')); };
const files = git('ls-files').split('\n'); for (const f of files) { if (/\.local(\.|$)/.test(f)) found.push(`${f}  a local file is in git`); file(f); }
let log = ''; try { log = git('log', '--format=%h %B', `${base}..HEAD`); } catch { console.log(`There is no ${base} here, so the commit messages were not read. Run: git fetch origin`); found.push('commit messages not read'); } look('commit messages', log);
const built = existsSync('dist') ? readdirSync('dist', { recursive: true }).map(f => `dist/${f}`) : []; if (!built.length) found.push('dist/ is missing; build first: npm run build'); for (const f of built) { if (/\.local(\.|$)/.test(f)) found.push(`${f}  a local file is in the build`); file(f); }
console.log(`${files.length} files in git, ${built.length} in dist, ${log ? log.split('\n').length : 0} lines of commit messages, ${words.length} words of your own.`); if (!words.length) console.log('No private.local.txt: names, addresses and room numbers were NOT looked for.');
if (found.length) { console.log(found.join('\n')); process.exit(1); } console.log('Nothing private found.');
