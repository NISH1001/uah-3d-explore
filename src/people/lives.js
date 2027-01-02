// Who your friends really are at work. The facts live in friends.local.json, which stays on this computer like the room numbers:
// the public site is built without them, and everybody there is only who src/people/talk.js says.
const LIVES = import.meta.env.DEV ? Object.values(import.meta.glob('../../friends.local.json', { eager: true, import: 'default' }))[0] || {} : {};
// Real names, from friends.local.csv: only in your own copy as well. The public site knows nothing but the names in the game.
const NAMES = import.meta.env.DEV ? Object.values(import.meta.glob('../../friends.local.csv', { eager: true, query: '?raw', import: 'default' }))[0] || '' : '', PAIRS = NAMES.split(/\r?\n/).slice(1).map(l => l.split(',').slice(0, 2).map(s => s.replace(/"/g, '').trim())).filter(([a, b]) => a && b);
const REAL = new Map(PAIRS.map(([a, b]) => [b, a.replace(/\s*\(.*?\)/g, '')])), ALIAS = new Map();
for (const [a, b] of PAIRS) if (!/\((me|cat)\)/.test(a)) for (const w of a.toLowerCase().replace(/[()]/g, '').split(/\s+/).filter((w, i) => i === 0 || w.length > 9)) if (!ALIAS.has(w)) ALIAS.set(w, b);
export const real = name => REAL.get(name) || '', alias = w => ALIAS.get(w);
const had = new Map();
export const life = kind => LIVES[kind];
export function lives(kind, T) { const l = LIVES[kind]; if (!l) return T; if (!had.has(kind)) had.set(kind, { ...T, story: l.story || [], topics: [...l.talk || [], ...T.topics] }); return had.get(kind); }
