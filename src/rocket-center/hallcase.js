import { PAINT, METAL, PRINT, GLOW, CLEAR } from './hallmesh.js';

// Lit cases let into the walls of the dark side, after a walk of spring 2026: a wall of pictures behind, a slanting tray with small things before it, a pane in front. Every picture is drawn here.
const TAU = Math.PI * 2, rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;

// twelve picture tiles with a title across two of them
export function collage(S, title, look, seed) {
  return S.put(250, 150, (q, a, b) => {
    const r = rnd(seed), w = a / 4, h = b / 3; q.fillStyle = '#0d1118'; q.fillRect(0, 0, a, b);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const x = i * w, y = j * h, c = look[r() * look.length | 0]; q.save(); q.beginPath(); q.rect(x + .7, y + .7, w - 1.4, h - 1.4); q.clip(); const g = q.createLinearGradient(x, y, x + w * r(), y + h); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); q.fillStyle = g; q.fillRect(x, y, w, h); const k = r() * 4 | 0, m = x + w * (.35 + r() * .3), n = y + h * .5;
      if (k === 0) { q.fillStyle = '#d9d8d0'; q.beginPath(); q.arc(m, n, 13, 0, TAU); q.fill(); q.fillRect(m - 17, n + 11, 34, 20); q.fillStyle = '#4a3c26'; q.beginPath(); q.ellipse(m, n, 9, 8, 0, 0, TAU); q.fill(); }
      else if (k === 1) { q.fillStyle = 'rgba(20,24,30,.55)'; for (let e = 0; e < 14; e++) q.fillRect(x + 4 + e % 5 * 12, y + 5 + (e / 5 | 0) * 14, 8, 8); }
      else if (k === 2) { q.fillStyle = 'rgba(235,230,214,.7)'; q.beginPath(); q.moveTo(m - 22, n + 16); q.lineTo(m - 8, n - 14); q.lineTo(m + 10, n - 14); q.lineTo(m + 24, n + 16); q.fill(); q.fillStyle = '#23272c'; q.fillRect(m - 6, n - 4, 13, 10); }
      else { q.fillStyle = 'rgba(16,22,34,.5)'; q.beginPath(); q.ellipse(m, n + 12, 30, 8, .1, 0, TAU); q.fill(); q.fillStyle = 'rgba(255,255,255,.35)'; q.beginPath(); q.arc(m + 8, n - 8, 9, 0, TAU); q.fill(); }
      q.restore(); }
    q.fillStyle = '#1a2230'; q.fillRect(w * .9, h * .62, w * 2.2, h * .86); q.fillStyle = '#eef0ee'; q.font = '700 19px Arial'; q.textAlign = 'center'; const t = title.split('|'); t.forEach((e, i) => q.fillText(e, a / 2, h * 1.05 + 10 + (i - (t.length - 1) / 2) * 20)); });
}

const LOOKS = { sea: [['#6f9fb8', '#2c5872'], ['#d8c79c', '#8a7a55'], ['#c9782f', '#5a3a20']], cabin: [['#c9bd9c', '#6b6148'], ['#8d9298', '#3c4148'], ['#b9a98c', '#5a4d3a']], grey: [['#8b9094', '#383c42'], ['#a8a596', '#55544c'], ['#64727c', '#22303a']] };
const THINGS = [0xd98f2a, 0xd9d6ca, 0x3c4148, 0xc9a24a, 0x8a8f94, 0xe6e2d4, 0x6b5a3c, 0xb8bcbe];

// front of the wall at z 0, looking towards -z; x the middle, y0 to y1 the opening
export function showcase(M, H, x, y0, y1, w, title, look, seed, deep = .55) {
  const { S, panes, touch } = H, r = rnd(seed), h = y1 - y0, K = 0x141a24, back = collage(S, title, LOOKS[look], seed), low = y0 + .06, high = y0 + .5, slope = (high - low) / (deep - .1), tray = z => low + (z - .04) * slope;
  for (const e of [-1, 1]) M.box(.04, h, deep, x + e * (w / 2 - .02), y0, deep / 2, K, PAINT); M.box(w, .04, deep, x, y1 - .04, deep / 2, K, PAINT); M.box(w, .04, deep, x, y0, deep / 2, K, PAINT); M.box(w, h, .05, x, y0, deep + .025, K, PAINT);
  M.board(x, high, deep - .006, w - .08, y1 - high - .06, 0, -1, back, 0x20262e);
  M.quad([x + w / 2 - .04, high, deep - .02], [x - w / 2 + .04, high, deep - .02], [x - w / 2 + .04, low, .04], [x + w / 2 - .04, low, .04], 0x2a4f7c, PAINT); M.quad([x + w / 2 - .04, low, .04], [x - w / 2 + .04, low, .04], [x - w / 2 + .04, y0 + .03, .04], [x + w / 2 - .04, y0 + .03, .04], 0x2a4f7c, PAINT);
  const n = touch ? 6 : 13; for (let i = 0; i < n; i++) { const u = x - w / 2 + .2 + (w - .4) * (i + .5) / n, z = .1 + (i * 7 % 5) / 5 * (deep - .24), c = THINGS[r() * THINGS.length | 0], a = .07 + r() * .12, b = .04 + r() * .12; if (i % 4 === 1) M.lathe([[tray(z) - .03, .05], [tray(z) + b, .05, c], [tray(z) + b, .001, c]], { seg: touch ? 6 : 10, k: METAL, x: u, z }); else M.box(a, b + .03, .08, u, tray(z) - .03, z, c, PAINT, r() - .5); if (i % 3 === 0) M.box(.12, .012, .06, u + .07, tray(Math.max(.07, z - .07)) + .004, Math.max(.07, z - .07), 0xeceae2, PAINT); }
  M.box(w - .1, .03, .05, x, y1 - .075, .07, 0xf4f0e2, GLOW); for (const [a, b, c, d] of [[w + .06, .05, 0, y1 - .02], [w + .06, .05, 0, y0 - .03], [.05, h, w / 2, y0], [.05, h, -w / 2, y0]]) M.box(a, b, .05, x + c, d, -.01, 0x0e1118, METAL);
  panes.quad([x + w / 2, y1, -.012], [x - w / 2, y1, -.012], [x - w / 2, y0, -.012], [x + w / 2, y0, -.012], 0xffffff, CLEAR);
}

// a wall of blue-grey sheets with such cases in it: l long, h high, from x -l/2; the parts round the openings are bodies of their own
export function caseWall(M, H, l, h, col, holes, y0, y1) {
  const L = [...holes].sort((a, b) => a.x - b.x); let from = -l / 2; const part = (a, b, y, t) => b - a > .02 && M.box(b - a, t, .3, (a + b) / 2, y, .15, col, PAINT);
  for (const o of L) { part(from, o.x - o.w / 2, 0, h); part(o.x - o.w / 2, o.x + o.w / 2, 0, y0); part(o.x - o.w / 2, o.x + o.w / 2, y1, h - y1); showcase(M, H, o.x, y0, y1, o.w, o.title, o.look, o.seed); from = o.x + o.w / 2; } part(from, l / 2, 0, h);
  for (const y of [1.9, 3.1]) for (const [a, b] of L.reduce((A, o) => { const e = A.pop(); return [...A, [e[0], o.x - o.w / 2], [o.x + o.w / 2, e[1]]]; }, [[-l / 2, l / 2]])) if (y > y1 || b - a > .1) M.box(b - a, .012, .006, (a + b) / 2, y, -.003, 0x141b28, PAINT);
}
