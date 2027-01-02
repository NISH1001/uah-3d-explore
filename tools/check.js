// Measures the game while it runs. Only for the dev server, where window.game exists. In the browser's console:
//   const c = await import('/tools/check.js'); await c.all()
// Do it on main first, then on your branch, from the same place, and compare.
const wait = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(requestAnimationFrame), MB = n => Math.round(n / 104857.6) / 10;

// Walks straight from one spot to another and says how many metres were left. Under .5: it got there. Do it both ways, and against what should stop you.
export async function walk(x, z, X, Z, ms = 8000) {
  const P = game.player; P.keys.clear(); P.place(x, z, Math.atan2(x - X, z - Z)); await wait(500); P.keys.add('KeyW'); let d; const t = performance.now();
  do { P.yaw = Math.atan2(P.pos.x - X, P.pos.z - Z); await frame(); d = Math.hypot(P.pos.x - X, P.pos.z - Z); } while (d > .5 && performance.now() - t < ms);
  P.keys.clear(); return +d.toFixed(2);
}

// Frames a second, the longest frame, and how many frames took over 50 ms, which one feels as a hitch.
export async function speed(ms = 5000) {
  const t = performance.now(); let last = t, n = 0, longest = 0, hitches = 0, triangles = 0, calls = 0;
  while (last - t < ms) { await frame(); const now = performance.now(), d = now - last, r = game.renderer.info.render; longest = Math.max(longest, d); if (d > 50) hitches++; triangles = Math.max(triangles, r.triangles); calls = Math.max(calls, r.calls); last = now; n++; }
  return { fps: Math.round(n / (last - t) * 1000), longestMs: Math.round(longest), hitches, triangles, calls };
}

// What is held now. heapMB is only there in Chrome. A page cannot see what its process and the graphics process hold: tools/footprint.mjs can, and tools/benchmark.mjs prints it.
export function memory() { const i = game.renderer.info; return { heapMB: performance.memory ? MB(performance.memory.usedJSHeapSize) : null, geometries: i.memory.geometries, textures: i.memory.textures, shaders: i.programs.length, solids: game.physics.world.colliders.len(), footprint: 'not visible from inside the page: node tools/footprint.mjs, or tools/benchmark.mjs' }; }

// Goes to a place and away again a few times. What is let go must not add up: after the second round the numbers should stay about the same.
// Regions go a minute after one has left (src/core/regions.js), so it takes a while.
export async function leak(x, z, away = [-92, -116], rounds = 3, stay = 8000, gone = 75000) {
  const P = game.player, out = []; for (let i = 0; i < rounds; i++) { P.place(x, z, 0); await wait(stay); const there = memory(); P.place(...away, 0); await wait(gone); out.push({ there, away: memory() }); } return out;
}

// Which regions are there and why. console.table(c.regions())
export function regions() { return game.regions.table(); }

export async function all() { return { ...await speed(), ...memory() }; }
