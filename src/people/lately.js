// What has just happened to somebody, in their own words, so that they can speak of it and act on it.
const now = () => performance.now(), KEEP = 6, LONG = 12e5;
const ago = t => { const m = Math.round((now() - t) / 6e4); return m < 1 ? 'just now' : m === 1 ? 'a minute ago' : `${m} minutes ago`; };

export const note = (p, text) => {
  if (!p || !text) return;
  const L = p.lately ||= [], last = L.at(-1);
  if (last?.text === text) { last.t = now(); return; }
  L.push({ t: now(), text: text.slice(0, 170) });
  if (L.length > KEEP) L.shift();
};

export const lately = p => {
  const L = (p.lately || []).filter(e => now() - e.t < LONG);
  return L.length ? ` What happened to you lately: ${L.map(e => `${ago(e.t)}, ${e.text}`).join('; ')}. You remember this and know it is true.` : '';
};
