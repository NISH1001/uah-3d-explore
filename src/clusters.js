// The graphics chip is not what takes longest outdoors: it is going through the thousands of things of the campus in every picture, to ask each one where it is and whether it is in sight. So the pieces of
// large groups in which nothing moves are put together by place, some dozen metres across, and a whole cluster is asked at once. What is drawn is the same to the last piece: only what three would have
// left out one by one is left out together. `matrixWorld` of such a group is not worked out again either.
// Should something in there move all the same, it is noticed within about half a second, and it is then asked in every picture as before. A gate or a door in such a group is told apart with `userData.moves = true`, so that it does not begin half a second late.
// Whoever adds or takes away pieces needs to do nothing: the group then counts as new.
import * as THREE from 'three';

const SIZE = 45, MANY = 10, CHECKS = 500, QUIET = 6, m4 = new THREE.Matrix4(), ball = new THREE.Sphere();
let sight = null, camera = null;      // whose view is being asked for just now; null: the whole truth, for everybody else who looks at `children`
const alone = o => o.userData.moves || o.isLight || o.isSprite || o.isSkinnedMesh || o.isBone || o.isCamera || !o.matrixAutoUpdate || o.isInstancedMesh && o.instanceMatrix.usage !== THREE.StaticDrawUsage;
// The ball round one thing, as three asks for it; null: it is not to be left out, or has none.
function around(o) { const g = o.geometry; let s; if (o.boundingSphere !== undefined) { if (!o.boundingSphere) o.computeBoundingSphere(); s = o.boundingSphere; } else { if (!g.boundingSphere) g.computeBoundingSphere(); s = g.boundingSphere; } return s && s.radius >= 0 && Number.isFinite(s.radius) ? s : null; }
export class Clusters {
  constructor(renderer, scene) {
    Object.assign(this, { off: false, groups: [], parts: [], loose: new WeakSet(), at: 0, moved: [], t: 0 }); const me = this, S = renderer.shadowMap, cast = S.render, was = scene.onBeforeRender, F = new THREE.Frustum();
    scene.onBeforeRender = function (r, s, c, t) { was.call(this, r, s, c, t); sight = null; if (me.off || c.isArrayCamera) return; F.setFromProjectionMatrix(m4.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem, c.reversedDepth); sight = F; camera = c; };
    // three goes through the scene right after that, and through it again for the shadows, with the sun's view
    S.render = function (lights, s, c) {
      sight = camera = null; const l = lights[0];
      if (!me.off && s === scene && lights.length === 1 && l.isDirectionalLight && l.shadow.map && l.shadow.getViewportCount() === 1 && (S.autoUpdate || S.needsUpdate)) { l.shadow.updateMatrices(l); sight = l.shadow.getFrustum(); }
      try { return cast.call(this, lights, s, c); } finally { sight = null; }
    };
  }
  add(...groups) { for (const g of groups) if (g) this.groups.push({ g, quiet: 0, parts: [], known: new Set(), open: [] }); }
  // ---- putting together
  // Is nothing in here to be asked by itself? Gives the ball round all of it.
  still(o, all, lods) {
    if (alone(o) || this.loose.has(o)) return null; let r = null; const join = s => { r = r ? r.union(s) : s.clone(); };
    if (o.isMesh || o.isLine || o.isPoints) { if (!o.frustumCulled) return null; const s = around(o); if (!s) return null; join(ball.copy(s).applyMatrix4(o.matrixWorld)); all.push([o, s, s.radius]); } else all.push([o, null, 0]);
    if (o.isLOD) lods.push(o); for (const c of o.children) { const s = this.still(c, all, lods); if (!s) return null; if (s.radius >= 0) join(s); } return r || new THREE.Sphere();
  }
  split(G, o) {
    if (o.children.length === 0) return; const list = o.children; G.open.push([o, list.length, o.matrixWorld.clone()]); const own = [], rest = []; let n = 0;
    for (const c of list) { const all = [], lods = [], s = c.matrixWorldNeedsUpdate ? null : this.still(c, all, lods); if (s) { own.push({ c, s, all, lods }); n += all.length; } else rest.push(c); }
    for (const e of own) if (e.all.length > MANY * 3 && e.s.radius > SIZE) { this.split(G, e.c); }      // a long one is divided in itself
    for (const c of rest) this.split(G, c); if (own.length < MANY) return;
    const cells = new Map(); for (const e of own) { const k = e.s.radius > SIZE ? e.c.uuid : Math.floor(e.s.center.x / SIZE) + ',' + Math.floor(e.s.center.z / SIZE), q = cells.get(k); if (!q) cells.set(k, { s: e.s.clone(), list: [e.c], lods: [...e.lods] }); else { q.s.union(e.s); q.list.push(e.c); q.lods.push(...e.lods); } }
    const p = { o, list, n: list.length, rest, cells: [...cells.values()], out: [], things: own.flatMap(e => e.all).filter(e => !G.known.has(e[0]) && G.known.add(e[0])), k: 0 }; for (const q of p.cells) q.s.radius += .01;
    let kids = list; p.end = () => { for (const q of p.cells) for (const c of q.list) c.quiet_ = false; Object.defineProperty(o, 'children', { value: kids, writable: true, configurable: true, enumerable: true }); };
    Object.defineProperty(o, 'children', { configurable: true, enumerable: true, set(v) { kids = v; }, get: () => sight === null || kids !== p.list || kids.length !== p.n ? kids : this.pick(p) }); for (const q of p.cells) for (const c of q.list) c.quiet_ = true;
    p.places = new Float64Array(p.things.length * 10); p.things.forEach(([{ position: x, quaternion: q, scale: z }], i) => p.places.set([x.x, x.y, x.z, q._x, q._y, q._z, q._w, z.x, z.y, z.z], i * 10)); G.parts.push(p); this.parts.push(p);
  }
  pick(p) {
    const out = p.out; out.length = 0; for (const c of p.rest) out.push(c);
    for (const q of p.cells) if (sight.intersectsSphere(q.s)) for (const c of q.list) out.push(c); else if (camera) for (const l of q.lods) if (l.autoUpdate && l.visible) l.update(camera);      // which of its forms it shows is asked by the shadows too
    return out;
  }
  // ---- every picture, before it is drawn
  step(dt) {
    if (this.off) { if (this.parts.length) for (const G of this.groups) this.undo(G); return; }
    for (const G of this.groups) { if (G.parts.length || G.done) continue; if ((G.quiet += dt) > QUIET) { G.g.updateMatrixWorld(); this.split(G, G.g); G.done = !G.parts.length; if (G.parts.length) break; } }      // one in a picture
    { const G = this.groups[this.g = ((this.g || 0) + 1) % this.groups.length]; if (G && (G.parts.length || G.done) && G.open.some(([o, n, m]) => o.children.length !== n || !m.equals(o.matrixWorld))) this.undo(G); }      // something has come or gone beside the clusters, too (the Rocket Center), or what holds them has moved
    for (let left = CHECKS; left > 0 && this.parts.length;) { const p = this.parts[this.at % this.parts.length], to = Math.min(p.things.length, p.k + left), bad = p.o.children.length !== p.n || this.check(p, p.k, to); left -= to - p.k + 1; if (bad) { const G = this.groups.find(G => G.parts.includes(p)); this.undo(G); break; } if (to >= p.things.length) { p.k = 0; this.at++; if (this.at >= this.parts.length) { this.at = 0; break; } } else p.k = to; }
  }
  check(p, a, b) {
    for (let i = a; i < b; i++) { const [o, s, r] = p.things[i], w = p.places, k = i * 10, x = o.position, q = o.quaternion, z = o.scale; if (w[k] === x.x && w[k + 1] === x.y && w[k + 2] === x.z && w[k + 3] === q._x && w[k + 4] === q._y && w[k + 5] === q._z && w[k + 6] === q._w && w[k + 7] === z.x && w[k + 8] === z.y && w[k + 9] === z.z && (!s || around(o) === s && s.radius === r && o.frustumCulled)) continue; this.loose.add(o); this.moved.push(o); return true; }
    return false;
  }
  undo(G) { for (const p of G.parts) { p.end(); this.parts.splice(this.parts.indexOf(p), 1); } G.parts = []; G.open = []; G.known.clear(); G.quiet = 0; G.done = false; this.at = 0; }
}
