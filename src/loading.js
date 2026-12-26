// How far along loading is, from what has really arrived and which steps are done. Imported first, so that it sees every file.
const $ = id => document.getElementById(id), TOTAL = 61.94e6, STAGES = 9, real = window.fetch.bind(window); let got = 0, done = 0, shown = 0, what = 'Getting the campus map', over = false;
const draw = () => { if (over) return; const p = Math.min(99, Math.floor(75 * Math.min(1, got / TOTAL) + 25 * Math.min(1, done / STAGES))); shown = Math.max(shown, p); const e = $('load'); e.style.setProperty('--p', shown / 100); e.setAttribute('aria-valuenow', shown); $('loadwhat').textContent = `${what}…`; $('loadpart').textContent = `${shown}%`; };
window.fetch = async (u, o) => {
  const r = await real(u, o), s = typeof u === 'string' ? u : u.url || ''; if (over || !r.ok || !r.body || !/(^|\/)(models|data)\//.test(s) || /^blob:/.test(s)) return r;
  const rd = r.body.getReader(), body = new ReadableStream({ async pull(c) { const { done: end, value } = await rd.read(); if (end) return c.close(); got += value.length; draw(); c.enqueue(value); }, cancel(e) { return rd.cancel(e); } }); return new Response(body, { status: r.status, statusText: r.statusText, headers: r.headers });
};
export const bytes = n => { got += n; draw(); };
// The next step: named, and given a moment to show before the work starts.
export const stage = name => { done++; what = name; draw(); return new Promise(r => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r); }); }); };
export const ready = () => { over = true; window.fetch = real; window.loaded = { got, done }; const e = $('load'); e.style.setProperty('--p', 1); e.setAttribute('aria-valuenow', 100); $('loading').hidden = true; $('go').hidden = false; $('go').disabled = false; $('go').focus({ preventScroll: true }); };
// The switch already works while loading; connecting waits until the game is there.
export const MODE = ['Off: people follow their routines and understand simple requests, like “bring Cipher here” or “follow me”.', 'People think for themselves: say anything, and they talk, plan and act on it. Connect a chat service to start.'];
$('mode').onchange = () => { const v = $('mode').checked; $('ai').hidden = !v; $('modeis').textContent = MODE[+v]; }; $('ai').onsubmit = e => { e.preventDefault(); $('ai').dataset.wait = 1; $('aistate').textContent = 'Connecting as soon as the campus is ready…'; };
draw();
