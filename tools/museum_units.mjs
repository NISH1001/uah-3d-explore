// Builds the units of the Rocket Center's main building without a browser: for tools/bake_room.mjs and tools/museum_solids.mjs. A canvas that draws nothing is enough, only the letters are missing.
let font = 10; const q = new Proxy(() => q, { get: (t, k) => k === 'measureText' ? s => ({ width: String(s).length * font * .62 }) : k === Symbol.toPrimitive ? () => 0 : q, set: (t, k, v) => { if (k === 'font') font = +(/([\d.]+)px/.exec(v)?.[1] || 10); return true; } });
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => q }), querySelector: () => null, addEventListener() {} }; globalThis.window = globalThis;
const { UNITS } = await import('../src/places/rocket-center/museumstate.js');
export async function units(touch = false) { const l = []; for (const [name, u] of Object.entries(UNITS)) { const { build } = await u.load(), b = await build(async () => {}, touch); l.push({ name, ...b, rooms: b.made.rooms, bodies: b.made.solid }); } return l; }
