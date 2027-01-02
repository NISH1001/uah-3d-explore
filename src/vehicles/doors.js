// Car doors that open. The car models are one closed skin: for a car somebody uses, the four doors are cut out of it along the gaps drawn on it, and hung on hinges at their front edge.
import * as THREE from 'three';
// Front edge, the post in the middle, rear edge (z, metres behind the middle of the car), lower and upper edge, width. From the table in tools/build_cars.py.
const EDGE = { model3: [-.98, .06, 1.23, .3, 1.38, 1.85], modely: [-1.06, .08, 1.5, .34, 1.54, 1.92], accord: [-.74, .02, 1.38, .3, 1.39, 1.86], accord07: [-.86, .06, 1.12, .29, 1.395, 1.82], camry: [-.8, .05, 1.16, .3, 1.39, 1.84], cx5: [-.84, .09, 1.58, .36, 1.59, 1.84], rav4: [-.84, .09, 1.62, .37, 1.61, 1.855], f150: [-1.16, -.3, .7, .48, 1.86, 2.03], sierra: [-1.18, -.3, .74, .6, 1.99, 2.07], porsche: [-.74, .68, .68, .24, 1.22, 1.85], corvette: [-.8, .59, .59, .26, 1.15, 1.93], huracan: [-.665, .718, .718, .205, 1.1, 1.924], ferrari: [-.774, .564, .564, .227, 1.135, 1.952], mclaren: [-.776, .596, .596, .227, 1.12, 1.93], explorer: [-.96, .07, 1.84, .38, 1.69, 2], police: [-.96, .07, 1.84, .38, 1.69, 2], parking: [-.84, .09, 1.62, .37, 1.61, 1.855] };
// The two-door sports cars (tools/build_sports.mjs): the door as an outline seen from the side (z, y), window and all, along the gap drawn on the skin; `in`: how far inside the skin its lining hangs.
const SHAPE = {
  porsche: { in: .1, L: [[-.66, .95], [-.691, .88], [-.708, .825], [-.727, .735], [-.736, .656], [-.739, .544], [-.733, .46], [-.717, .36], [-.699, .307], [-.671, .275], [-.638, .257], [-.582, .245], [-.371, .24], [.111, .24], [.333, .245], [.417, .257], [.476, .281], [.544, .331], [.588, .379], [.632, .451], [.658, .515], [.677, .605], [.682, .68], [.673, .78], [.659, .846], [.631, .914], [.6, .935], [.535, 1.217], [.42, 1.224], [.2, 1.221], [0, 1.189], [-.18, 1.134], [-.36, 1.054], [-.54, .955]] },
  corvette: { in: .15, L: [[-.76, .85], [-.783, .78], [-.792, .725], [-.798, .635], [-.793, .547], [-.777, .413], [-.755, .343], [-.715, .302], [-.667, .28], [-.583, .267], [-.367, .262], [.097, .262], [.311, .27], [.389, .292], [.446, .326], [.514, .394], [.553, .449], [.587, .521], [.589, .587], [.561, .683], [.517, .764], [.433, .876], [.4, .915], [.3, .91], [.225, 1.152], [.1, 1.16], [-.1, 1.138], [-.3, 1.082], [-.5, 1], [-.68, .9]] },
  huracan: { in: .13, L: [[-.64, .85], [-.646, .817], [-.66, .733], [-.665, .612], [-.665, .388], [-.66, .282], [-.646, .238], [-.622, .217], [-.578, .208], [-.362, .209], [.142, .221], [.366, .235], [.434, .26], [.491, .316], [.569, .434], [.62, .524], [.67, .636], [.695, .7], [.71, .75], [.717, .845], [.41, .885], [.33, 1.1], [.02, 1.1], [-.25, 1.062], [-.55, .977], [-.64, .94]] },
  ferrari: { in: .16, L: [[-.74, .84], [-.747, .814], [-.763, .746], [-.771, .672], [-.774, .548], [-.772, .452], [-.763, .328], [-.747, .27], [-.713, .245], [-.669, .233], [-.591, .227], [-.415, .227], [-.045, .233], [.144, .243], [.256, .262], [.331, .292], [.409, .348], [.46, .403], [.51, .487], [.538, .551], [.557, .629], [.564, .686], [.561, .754], [.547, .806], [.5, .885], [.43, .898], [.34, 1.124], [.2, 1.135], [-.05, 1.114], [-.3, 1.045], [-.55, .947], [-.7, .876]] },
  mclaren: { in: .18, L: [[-.7, .83], [-.713, .806], [-.747, .744], [-.764, .672], [-.776, .548], [-.771, .456], [-.749, .344], [-.722, .287], [-.678, .253], [-.625, .237], [-.535, .228], [-.346, .227], [.046, .233], [.235, .247], [.325, .278], [.382, .319], [.438, .391], [.478, .464], [.522, .576], [.553, .66], [.587, .76], [.596, .822], [.57, .87], [.41, .877], [.3, 1.114], [.2, 1.12], [-.05, 1.11], [-.32, 1.052], [-.58, .957], [-.7, .888]] } };
const within = (L, x, y) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const [a, b] = L[i], [p, q] = L[j]; if (b > y !== q > y && x < (p - a) * (y - b) / (q - b) + a) c = !c; } return c; };
export const WIDE = 1.12;      // how far a door swings, in radians
const soft = t => t * t * (3 - 2 * t);

// One polygon cut at a plane across axis k: what lies above it and what lies below.
function split(P, k, at) {
  const hi = [], lo = [];
  P.forEach((a, i) => { const b = P[(i + 1) % P.length], u = a[k] - at, v = b[k] - at; if (u >= 0) hi.push(a); if (u <= 0) lo.push(a); if (u * v < 0) { const t = u / (u - v), m = a.map((x, j) => x + (b[j] - x) * t); hi.push(m); lo.push(m); } });
  return [hi.length > 2 ? hi : null, lo.length > 2 ? lo : null];
}
const level = ([a, b, c]) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0]; return Math.abs(y) > .75 * Math.hypot(x, y, z); };
const empty = () => ({ p: [], n: [], c: [] });
function put(to, P, colored) { for (let i = 1; i < P.length - 1; i++) for (const v of [P[0], P[i], P[i + 1]]) { to.p.push(v[0], v[1], v[2]); to.n.push(v[3], v[4], v[5]); if (colored) to.c.push(v[6], v[7], v[8]); } }
function geometry(b, dx = 0, dz = 0) { const g = new THREE.BufferGeometry(), p = new Float32Array(b.p); for (let i = 0; i < p.length; i += 3) { p[i] -= dx; p[i + 2] -= dz; } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); if (b.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); return g; }
// the inside of a door with an outline, up to the belt
function lining(L, z0, belt) { const P = L.filter(p => p[1] < belt), z = P.reduce((s, p) => s + p[0], 0) / P.length, y = P.reduce((s, p) => s + p[1], 0) / P.length, g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(z + (p[0] - z) * .975 - z0, y + (p[1] - y) * .975))), { depth: .05, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(.025, 0, 0); return g; }
const cuts = new Map();
// The skin is closed off below the windows as well, across the whole cabin, which hides whoever sits inside from the chest down: that lid is left out.
function cut(kind, geos, belt, front) {
  if (cuts.has(kind)) return cuts.get(kind); const [z0, z1, z2, y0, y1, W] = EDGE[kind], own = SHAPE[kind], out = geos.map(geo => {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color?.array, body = empty(), doors = [empty(), empty(), empty(), empty()];
    for (let i = 0; i < p.length; i += 9) {
      const T = [0, 3, 6].map(j => [p[i + j], p[i + j + 1], p[i + j + 2], n[i + j], n[i + j + 1], n[i + j + 2], ...(c ? [c[i + j], c[i + j + 1], c[i + j + 2]] : [])]), x = (T[0][0] + T[1][0] + T[2][0]) / 3, nx = (T[0][3] + T[1][3] + T[2][3]) / 3, y = (T[0][1] + T[1][1] + T[2][1]) / 3;
      if (own) { const z = (T[0][2] + T[1][2] + T[2][2]) / 3, X = Math.abs(x), door = X > .45 && (within(own.L, z, y) || X > W / 2 - .17 && y > belt - .02 && z > z0 && z < .1); put(door ? doors[x > 0 ? 1 : 0] : body, T, c); continue; }      // the skin is cut along the outline already; the mirror goes with the door
      if (y > belt - .22 && y < belt + .17 && level(T)) { let P = T, o; const H = W / 2 - .13; for (const [k, at, up] of [[0, -H, 1], [0, H, 0], [2, front + .1, 1], [2, z2 + .12, 0]]) { const [hi, lo] = split(P, k, at); o = up ? lo : hi; P = up ? hi : lo; if (o) put(body, o, c); if (!P) break; } continue; }
      if (Math.abs(x) < W * .27 || nx * x < 0 || Math.abs(nx) < .4) { put(body, T, c); continue; }
      let P = T; const keep = q => q && put(body, q, c); let a, b; [P, b] = split(P, 1, y0); keep(b); if (!P) continue; [a, P] = split(P, 1, y1); keep(a); if (!P) continue; [P, b] = split(P, 2, z0); keep(b); if (!P) continue; [a, P] = split(P, 2, z2); keep(a); if (!P) continue; [a, b] = split(P, 2, z1); const s = x > 0 ? 1 : 0; if (b) put(doors[s], b, c); if (a) put(doors[2 + s], a, c);
    }
    return { body: geometry(body), doors };
  }); cuts.set(kind, out); return out;
}

export class Doors {
  // belt: the height of the windows' lower edge, floor: of the cabin's floor.
  constructor(scene, rig, kind, belt, floor, front) {
    const [z0, z1, z2, , , W] = EDGE[kind], sets = rig.sets[kind], C = cut(kind, sets.map(m => m.geometry), belt, front); this.root = new THREE.Group(); this.root.matrixAutoUpdate = false; scene.add(this.root); this.paints = []; this.list = [];
    const mats = sets.map(m => { if (!m.instanceColor) return m.material; const k = m.material.clone(); this.paints.push(k); return k; }), dark = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: .85 }), rest = new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: .85 });
    const own = SHAPE[kind]; for (let i = 0; i < (own ? 2 : 4); i++) {
      const s = i % 2 ? 1 : -1, a = i < 2 ? z0 : z1, b = i < 2 ? z1 : z2, hx = s * (W / 2 - .06), g = new THREE.Group(); g.position.set(hx, 0, a); this.root.add(g);
      C.forEach((c, j) => { if (!c.doors[i].p.length) return; const m = new THREE.Mesh(geometry(c.doors[i], hx, a), mats[j]); m.castShadow = sets[j].castShadow; m.receiveShadow = true; g.add(m); });
      const L = b - a - .03, panel = new THREE.Mesh(own ? lining(own.L, a, belt) : new THREE.BoxGeometry(.06, belt - floor + .04, L), dark), arm = new THREE.Mesh(new THREE.BoxGeometry(.08, .05, L * .62), rest); panel.position.set(-s * (own?.in || .05), own ? 0 : (belt + floor) / 2, own ? 0 : L / 2 + .015); arm.position.set(-s * ((own?.in || .05) + .05), belt - .16, L * .55); g.add(panel, arm);
      this.list.push({ g, s, back: i > 1, at: 0, to: 0 });
    }
    sets.forEach((m, j) => { m.geometry = C[j].body; }); this.mats = mats;
  }
  paint(h) { for (const m of this.paints) m.color.set(h); }
  show(on) { this.root.visible = on; }
  // side: -1 the driver's, 1 the other
  door(side, back) { return this.list.find(d => d.s === side && d.back === !!back); }
  swing(side, back, open) { this.door(side, back).to = open ? 1 : 0; }
  get still() { return this.list.every(d => d.at === d.to); }
  update(dt, matrix) { for (const d of this.list) { d.at = d.at < d.to ? Math.min(d.to, d.at + dt / .55) : Math.max(d.to, d.at - dt / .42); d.g.rotation.y = d.s * WIDE * soft(d.at); } if (matrix) { this.root.matrix.copy(matrix); this.root.matrixWorldNeedsUpdate = true; } }
  shut() { for (const d of this.list) { d.at = d.to = 0; d.g.rotation.y = 0; } }
}
