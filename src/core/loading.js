// How far along loading is, from what has really arrived and which steps are done. Imported first, so that it sees every file.
const $ = id => document.getElementById(id), TOTAL = 18e6, WORK = [0, .3, .5, .53, .68, .73, .74, .87, .88, .93],   // how much of the building is behind us when each step begins, timed on a slow processor
   real = window.fetch.bind(window); let got = 0, done = 0, shown = 0, what = 'Getting the campus map', over = false, broke = false;
const draw = () => { if (over || broke) return; const p = Math.min(99, Math.floor(35 * Math.min(1, got / TOTAL) + 65 * (WORK[done] ?? 1))); shown = Math.max(shown, p); const e = $('load'); e.style.setProperty('--p', shown / 100); e.setAttribute('aria-valuenow', shown); $('loadwhat').textContent = `${what}…`; $('loadpart').textContent = `${shown}%`; };
// A file that does not arrive is asked for twice more before the loading gives up.
const patient = async (u, o) => { for (let i = 0; ; i++) { let r = null, bad = null; try { r = await real(u, o); } catch (e) { bad = e; } if (r && (r.ok || r.status < 500 && ![404, 408, 429].includes(r.status)) || i > 1) { if (bad) throw bad; return r; } await new Promise(k => setTimeout(k, 500 + i * 1200)); } };
window.fetch = async (u, o) => {
  const s = typeof u === 'string' ? u : u.url || '', ours = !over && /(^|\/)(models|data)\//.test(s) && !/^blob:/.test(s), r = await (ours ? patient(u, o) : real(u, o)); if (over || !r.ok || !r.body || !/(^|\/)(models|data)\//.test(s) || /^blob:/.test(s)) return r;
  const rd = r.body.getReader(), body = new ReadableStream({ async pull(c) { const { done: end, value } = await rd.read(); if (end) return c.close(); got += value.length; draw(); c.enqueue(value); }, cancel(e) { return rd.cancel(e); } }); return new Response(body, { status: r.status, statusText: r.statusText, headers: r.headers });
};
export const bytes = n => { got += n; draw(); };
// The next step: named, and given a moment to show before the work starts.
export const stage = name => { done++; what = name; draw(); return new Promise(r => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r); }); }); };
// Something is missing for good: say so instead of standing still for ever.
const stuck = () => { if (over || broke) return; broke = true; $('loadwhat').textContent = 'Part of the campus did not load.'; const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Try again'; b.style.whiteSpace = 'nowrap'; b.onclick = () => location.reload(); $('loadpart').replaceChildren(b); };
addEventListener('error', stuck); addEventListener('unhandledrejection', stuck);
export const ready = () => { over = true; removeEventListener('error', stuck); removeEventListener('unhandledrejection', stuck); window.fetch = real; window.loaded = { got, done }; const e = $('load'); e.style.setProperty('--p', 1); e.setAttribute('aria-valuenow', 100); $('loading').hidden = true; $('go').hidden = false; $('go').disabled = false; $('go').focus({ preventScroll: true }); };
// Something still goes on after that: `text` and how far it is, 0 to 1; without a text the line goes away.
export const goesOn = (text, k = 0) => { const l = $('loading'); if (l.hidden !== !text) l.hidden = !text; if (!text) return; const n = Math.floor(100 * k); $('load').style.setProperty('--p', k); $('load').setAttribute('aria-valuenow', n); $('loadwhat').textContent = text; $('loadpart').textContent = `${n}%`; };
// The switch already works while loading; connecting waits until the game is there.
export const MODE = ['Off: people follow their routines and understand simple requests, like “bring Cipher here” or “follow me”.', 'People think for themselves: say anything, and they talk, plan and act on it. Connect a chat service to start.'];
$('mode').onchange = () => { const v = $('mode').checked; $('ai').hidden = !v; $('modeis').textContent = MODE[+v]; }; $('ai').onsubmit = e => { e.preventDefault(); $('ai').dataset.wait = 1; $('aistate').textContent = 'Connecting as soon as the campus is ready…'; };
draw();
