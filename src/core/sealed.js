// A locked file: anybody may download it, only the passphrase opens it. The browser's own encryption does the work: PBKDF2 makes the key slowly from the words, AES-256-GCM locks the file and notices any change to it.
// Layout: one byte version, 16 bytes salt, 12 bytes nonce, then the locked bytes. The same code runs in tools/lock.mjs.
export const VERSION = 1, HEAD = 29, ROUNDS = 4e6;
// Capitals and extra spaces do not matter.
export const tidy = s => s.normalize('NFKC').toLowerCase().trim().split(/\s+/).join(' ');
export async function keyFrom(words, salt, use) {
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(tidy(words)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, raw, { name: 'AES-GCM', length: 256 }, false, [use]);
}
// Gives back what was locked, or throws: wrong words and a changed file look the same.
export async function unseal(file, words) {
  if (file.length < HEAD + 16 || file[0] !== VERSION) throw Error('locked'); const head = file.slice(0, HEAD), key = await keyFrom(words, head.slice(1, 17), 'decrypt');
  const all = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: head.slice(17), additionalData: head }, key, file.slice(HEAD))), n = new DataView(all.buffer).getUint32(0);
  if (n > all.length - 4) throw Error('locked'); return JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + n)));
}
