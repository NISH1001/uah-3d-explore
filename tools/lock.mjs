// Locks a room file so that only a passphrase opens it (src/core/sealed.js). Run it yourself, in a Terminal window of your own:
//   node tools/lock.mjs new room.local.json      makes ten random words, shows them once, and locks the room with them
//   node tools/lock.mjs again room.local.json    locks a changed room with the words you already have
//   node tools/lock.mjs test [room.local.json]   the made-up room of tools/testroom.json, or your own file, with words that everybody knows: for local test versions only, never published
// The words are never written to a file. A new salt and nonce are drawn every time.
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { HEAD, VERSION, keyFrom, tidy, unseal } from '../src/core/sealed.js';
const LIST = readFileSync(new URL('./words.txt', import.meta.url), 'utf8').trim().split('\n'), COUNT = 10, STEP = 4 * 1024 * 1024;      // the word list of the EFF, 7776 words: ten of them are 129 bits
const TEST = 'test test test test test test test test test test', PLACE = n => new URL(`../public/data/${n}`, import.meta.url), die = m => { console.error(m); process.exit(1); };
export async function seal(text, words) {
  const body = new TextEncoder().encode(text), all = new Uint8Array(Math.ceil((body.length + 4) / STEP) * STEP); new DataView(all.buffer).setUint32(0, body.length); all.set(body, 4);      // filled up with zeros to a whole step, so the size says little
  const head = new Uint8Array(HEAD); crypto.getRandomValues(head); head[0] = VERSION; const key = await keyFrom(words, head.slice(1, 17), 'encrypt'), locked = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: head.slice(17), additionalData: head }, key, all)), file = new Uint8Array(HEAD + locked.length); file.set(head); file.set(locked, HEAD); return file;
}
// Reads a line without showing it.
const ask = q => new Promise(done => { const I = process.stdin; let s = ''; I.setRawMode(true); I.resume(); process.stdout.write(q); I.setEncoding('utf8'); const on = d => { for (const c of d) { if (c === '\u0003') { I.setRawMode(false); process.exit(1); } if (c === '\r' || c === '\n') { I.setRawMode(false); I.pause(); I.off('data', on); process.stdout.write('\n'); return done(s); } if (c === '\u007f') s = s.slice(0, -1); else if (c >= ' ') s += c; } }; I.on('data', on); });
async function main([how, from]) {
  if (!['new', 'again', 'test'].includes(how) || how !== 'test' && !from) die('Use: node tools/lock.mjs new|again room.local.json, or: node tools/lock.mjs test');
  const test = how === 'test', name = test ? 'locked.local.bin' : 'locked.bin', OUT = PLACE(name); if (from && !/\.local\.[^/]+$/.test(from)) die('Name the room file something.local.json, so that git leaves it alone.'); if (!test && !(process.stdin.isTTY && process.stdout.isTTY)) die('Run this in a Terminal window of your own, so that nobody else sees the words.');
  const text = JSON.stringify(JSON.parse(readFileSync(from || new URL('./testroom.json', import.meta.url), 'utf8'))); let words = TEST;
  if (how === 'new') {
    words = Array.from({ length: COUNT }, () => LIST[randomInt(LIST.length)]).join(' '); console.log(`\nYour passphrase. Save it in your password manager now; it cannot be shown again:\n\n  ${words}\n`);
    while (tidy(await ask('Paste it back from the password manager (it stays hidden): ')) !== words) console.log('That is not the same. Try again, or Ctrl+C to stop.'); process.stdout.write('\x1b[3J\x1b[2J\x1b[H');
  } else if (how === 'again') { words = tidy(await ask('Your passphrase (it stays hidden): ')); const L = words.split(' '); if (L.length < COUNT || new Set(L).size < COUNT - 2 || L.some(w => !LIST.includes(w))) die('That is not a passphrase made by this script. Nothing was changed.'); if (tidy(await ask('Once more: ')) !== words) die('The two are not the same. Nothing was changed.'); }
  const file = await seal(text, words); if (JSON.stringify(await unseal(file, words)) !== text) die('The locked file did not open again. Nothing was changed.');
  const tmp = PLACE('locked.new'); writeFileSync(tmp, file); renameSync(tmp, OUT); console.log(`Locked and checked: public/data/${name}, ${file.length / 1048576 | 0} MB.${test ? ' For local tests only.' : ''}`);
}
if (process.argv[1]?.endsWith('lock.mjs')) await main(process.argv.slice(2));
