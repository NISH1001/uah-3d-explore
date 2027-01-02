// A picture from public/data, unpacked for the graphics chip. A download that breaks off or comes damaged is tried again twice, after a short pause and past the browser's store;
// if it still fails, the error says which picture it was and why. `gone` tells whether anybody still wants it.
const PAUSE = [700, 2500], HOW = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' };
export async function bitmap(name, gone = () => false) {
  for (let i = 0; ; i++) {
    let why = '', never = false;
    try { const r = await fetch(`data/${name}.webp`, i ? { cache: 'reload' } : {}); if (!r.ok) { never = r.status === 404; why = 'status ' + r.status; } else { const b = await r.blob(); if (/html/.test(b.type)) { never = true; why = 'there is no such file'; } else return await createImageBitmap(b, HOW); } }
    catch (e) { why = e.message; }
    if (never || i >= PAUSE.length || gone()) throw new Error(`${name}: ${why}`); await new Promise(f => setTimeout(f, PAUSE[i])); if (gone()) throw new Error(name + ': no longer wanted');
  }
}
