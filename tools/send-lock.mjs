// Puts a newly locked file online: only data/locked.bin on gh-pages changes. Run it after `node tools/lock.mjs again room.local.json`:
//   node tools/send-lock.mjs room.local.json
// It never needs the passphrase. If the site is being published at the same moment, both changes stay.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { LOCK, PAGES, blob, fitLock, git, onTop, run, stop, tree } from './site.mjs';

const room = process.argv[2] && resolve(process.argv[2]);
await run(async () => {
  const file = `public/${LOCK}`, test = 'public/data/locked.local.bin'; if (!room) stop('name the room file: node tools/send-lock.mjs room.local.json');
  if (!existsSync(room)) stop(`${room} is not there.`); if (!existsSync(file)) stop(`${file} is not there. Lock the room first.`); if (statSync(file).mtimeMs <= statSync(room).mtimeMs) stop('the locked file is older than the room. Lock the room again first.');
  const bytes = readFileSync(file); if (existsSync(test) && readFileSync(test).equals(bytes)) stop('that is the file for local tests.'); await fitLock(new Uint8Array(bytes)); const id = git('hash-object', '-w', '--no-filters', file);
  const r = await onTop(old => {
    if (blob(old, LOCK) !== id && git('rev-list', PAGES, '--', LOCK).split('\n').some(c => c && blob(c, LOCK) === id)) stop('this locked file was online before and has been replaced since. Lock the room again first.');
    return tree(() => { git('read-tree', old); git('update-index', '--add', '--cacheinfo', `100644,${id},${LOCK}`); });
  }, 'New locked file');
  console.log(r.changed ? 'The new locked file is on gh-pages. The live site has it in a minute or two.' : 'This locked file is online already.');
});
