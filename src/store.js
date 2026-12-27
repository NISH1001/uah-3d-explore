// What is kept between visits, all in one record in this browser: where you were, and what the people here remember, know and have promised.
// Nothing of it is sent anywhere. Nothing is written before a visit has begun, so the start screen can still offer the last one.
const KEY = 'uah-save', V = 1, OLD = { lines: 'uah-chat-lines', notes: 'uah-chat-notes', last: 'uah-chat-ties' };      // the older places, forgotten when the tab closed
const parse = s => { try { const v = JSON.parse(s); return v && typeof v === 'object' ? v : null; } catch { return null; } };
// A damaged or foreign record must not stop the game: each part has to look right, or it is left out.
const is = v => !!v && typeof v === 'object' && !Array.isArray(v), only = (o, ok) => is(o) ? Object.fromEntries(Object.entries(o).filter(([, v]) => ok(v))) : {}, sane = d => ({ v: V, at: Number.isFinite(d.at) ? d.at : Date.now(), you: is(d.you) && Number.isFinite(d.you.x) && Number.isFinite(d.you.z) ? d.you : undefined, clock: Array.isArray(d.clock) ? d.clock : undefined, lines: only(d.lines, l => Array.isArray(l) && l.every(m => is(m) && typeof m.content === 'string')), notes: only(d.notes, l => Array.isArray(l) && l.every(f => typeof f === 'string')), last: only(d.last, Array.isArray), graph: only(d.graph, is), owes: Array.isArray(d.owes) ? d.owes.filter(o => is(o) && typeof o.who === 'string' && typeof o.words === 'string') : [] });
let data = {}, live = false, later = 0, before = [];
try { const d = parse(localStorage.getItem(KEY)); if (d?.v === V) data = sane(d); for (const [k, o] of Object.entries(OLD)) { const v = parse(sessionStorage.getItem(o)); if (v && !Object.keys(data[k] || {}).length) data[k] = v; } data = { ...data, ...sane(data) }; } catch { /* storage switched off: nothing is kept */ }
export const store = {
  get: k => data[k], set(k, v) { data[k] = v; if (live && !later) later = setTimeout(() => store.flush(), 1500); },
  // The last visit, if there was one.
  get last() { return data.you ? data : null; },
  begin() { live = true; for (const o of Object.values(OLD)) try { sessionStorage.removeItem(o); } catch { /* fine */ } }, get live() { return live; },
  // f: called before each writing, to put in what changes all the time.
  before(f) { before.push(f); },
  flush() { clearTimeout(later); later = 0; if (!live) return false; for (const f of before) f(); try { localStorage.setItem(KEY, JSON.stringify({ ...data, v: V, at: Date.now() })); return true; } catch { return false; } },
  clear() { data = {}; clearTimeout(later); later = 0; try { localStorage.removeItem(KEY); for (const o of Object.values(OLD)) sessionStorage.removeItem(o); } catch { /* nothing kept */ } },
};
addEventListener('pagehide', () => store.flush()); document.addEventListener('visibilitychange', () => document.hidden && store.flush());
