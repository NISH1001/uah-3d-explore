import * as THREE from 'three';
import { letgo, later } from '../../render/letgo.js';
import * as standing from '../../world/standing.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import noise from '../../render/noise.glsl.js';
import { buildTrees, woods } from '../../world/trees.js';
import { skin } from '../campus/jones.js';

// The map grows north to z -520 and east to x 590. Points of the first map keep their place and height; data/outer.json adds
// rows before the first one and columns after the last one (tools/build_outer.py).
const within = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], b = p[i], ax = a[0], az = a[1], bx = b[0], bz = b[1]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };
export const OLD = { x: 370, z: -400 };

export function openOuter(world, old, photo, laser, o) {
  for (const r of world.roads) if (/^Sparkman/.test(r.name)) r.w = 7.4;      // two lanes of 3.6 m each way: the lidar shows black top about 4 m either side of the dashed line
  const g = world.grid, nx = g.nx + o.east, nz = g.nz + o.north, h = new Float32Array(nx * nz), raw = atob(o.h), d = new DataView(new ArrayBuffer(raw.length)); for (let i = 0; i < raw.length; i++) d.setUint8(i, raw.charCodeAt(i));
  let at = 0, cm = 0; const next = () => { cm += d.getInt16(at, true); at += 2; return cm / 100; };
  for (let k = 0; k < o.north * nx; k++) h[k] = next(); for (let j = 0; j < g.nz; j++) for (let i = g.nx; i < nx; i++) h[(j + o.north) * nx + i] = next();
  for (let j = 0; j < g.nz; j++) h.set(old.subarray(j * g.nx, (j + 1) * g.nx), (j + o.north) * nx);
  const w0 = (g.nx - 1) * g.cell, d0 = (g.nz - 1) * g.cell; Object.assign(g, { nx, nz, z0: g.z0 - o.north * g.cell });
  // the scan could not see the ground under the box over SSB's back doors
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = g.x0 + i * g.cell, z = g.z0 + j * g.cell; if (x >= 322 && x <= 342 && z >= -162 && z <= -140) h[j * nx + i] = Math.min(h[j * nx + i], .82); }
  world.buildings.push(...o.buildings); world.roads.push(...o.roads); world.parking.push(...o.parking); world.trees.push(...o.trees);
  // the pictures behind grass colour, paving and the map: the old ones keep their place, the rest is drawn from the outlines
  const W = (nx - 1) * g.cell, D = (nz - 1) * g.cell, top = o.north * g.cell, grow = (im, px) => { const c = document.createElement('canvas'); c.width = Math.round(px * W / w0); c.height = Math.round(px * D / d0); const q = c.getContext('2d', { willReadFrequently: true }); return [c, q, () => q.drawImage(im, 0, c.height * top / D, c.width * w0 / W, c.height * d0 / D)]; };
  const [air, q, lay] = grow(photo, 1800); q.fillStyle = '#5d6b45'; q.fillRect(0, 0, air.width, air.height); let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { q.fillStyle = r() < .5 ? '#7a80551c' : '#3f55301c'; q.beginPath(); q.ellipse(r() * air.width, r() * air.height, 10 + r() * 50, 8 + r() * 30, r() * 3, 0, 6.3); q.fill(); }
  q.save(); q.scale(air.width / W, air.height / D); q.translate(-g.x0, -g.z0); q.lineCap = q.lineJoin = 'round'; const path = p => { q.beginPath(); p.forEach(([x, z], i) => q[i ? 'lineTo' : 'moveTo'](x, z)); };
  for (const p of o.parking) { path(p.pts); q.fillStyle = '#6d6f70'; q.fill(); } for (const e of world.roads) { path(e.pts); const foot = ['footway', 'cycleway', 'steps'].includes(e.kind); q.strokeStyle = foot ? '#c9c2b2' : '#707274'; q.lineWidth = e.w; q.stroke(); }
  for (const [x, z, , R] of o.trees) { q.fillStyle = '#33472a'; q.beginPath(); q.arc(x, z, R, 0, 6.3); q.fill(); } for (const b of o.buildings) { path(b.pts); q.fillStyle = '#c4c4be'; q.fill(); } q.restore(); lay();
  const [surf, q2, lay2] = grow(laser, 2048); q2.fillStyle = '#000'; q2.fillRect(0, 0, surf.width, surf.height); lay2();
  return [h, air, surf];
}

// Trees outside the first map, in blocks: one out of sight costs nothing, one far away has fewer and larger leaves and no limbs.
export function treeBlocks(trees, terrain, U, touch, size = touch ? [115, 120] : [70, 80], kit = woods(U)) {
  standing.trees(trees, (x, z) => terrain.heightAt(x, z)); const g = new THREE.Group(), sets = new Map(); for (const t of trees) { const k = `${Math.floor(t[0] / size[0])},${Math.floor(t[1] / size[1])}`; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(t); }
  let n = 0; for (const s of sets.values()) {
    const x = s.reduce((a, t) => a + t[0], 0) / s.length, z = s.reduce((a, t) => a + t[1], 0) / s.length, L = new THREE.LOD(), first = n++ % 4, V = touch ? 1 : Math.min(2, s.length), add = (o, d, shade) => { const b = buildTrees(s, terrain, U, true, { V, first, kit, ...o }); b.position.set(-x, 0, -z); b.traverse(m => { if (m.isMesh) m.castShadow = shade; }); L.addLevel(b, d); };
    L.position.set(x, 0, z); add(touch ? { cards: 260, size: 1.55 } : {}, 0, true); if (!touch) add({ cards: 190, size: 1.8, bare: true }, 130, true); add({ cards: 90, size: 2.5, bare: true, V: 1 }, touch ? 95 : 230, false); g.add(L);
  }
  return g;
}
export const inOld = t => t[0] <= OLD.x && t[1] >= OLD.z && t[1] <= 410;

// Paving: the terrain's own triangles cut to a convex outline, so it lies exactly on the ground. `coord` gives each corner what the shader needs.
export function drape(terrain, poly, coord, out) {
  const { x0, z0, cell, nx } = terrain.g, h = terrain.h; let area = 0; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; area += a[0] * b[1] - b[0] * a[1]; }); if (area < 0) poly = [...poly].reverse();
  const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]), i0 = Math.floor((Math.min(...xs) - x0) / cell), i1 = Math.floor((Math.max(...xs) - x0) / cell), j0 = Math.floor((Math.min(...zs) - z0) / cell), j1 = Math.floor((Math.max(...zs) - z0) / cell);
  const P = (i, j) => [x0 + i * cell, z0 + j * cell, h[j * nx + i]];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let t of [[P(i, j), P(i, j + 1), P(i + 1, j)], [P(i + 1, j), P(i, j + 1), P(i + 1, j + 1)]]) {
    const [A, B, C] = t, ux = B[0] - A[0], uz = B[1] - A[1], uy = B[2] - A[2], vx = C[0] - A[0], vz = C[1] - A[1], vy = C[2] - A[2]; let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const L = Math.hypot(...n); n = n.map(v => v / L);
    for (let e = 0; e < poly.length && t.length; e++) { const a = poly[e], b = poly[(e + 1) % poly.length], f = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), r = []; for (let k = 0; k < t.length; k++) { const p = t[k], q = t[(k + 1) % t.length], c = f(p), d = f(q); if (c >= 0) r.push(p); if (c >= 0 !== d >= 0) { const m = c / (c - d); r.push([0, 1, 2].map(v => p[v] + (q[v] - p[v]) * m)); } } t = r; }
    for (let k = 2; k < t.length; k++) for (const p of [t[0], t[k - 1], t[k]]) { out.pos.push(p[0], p[2] + .006, p[1]); out.nor.push(...n); out.cor.push(...coord(p[0], p[1])); }
  }
}
export function draped(out, mat, order) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out.nor, 3)); if (out.cor.length) g.setAttribute('pv', new THREE.Float32BufferAttribute(out.cor, 4));
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = order; return m;
}
export const sheet = () => ({ pos: [], nor: [], cor: [] });

// `code` sets `vec4 c` (colour and cover) from vW (world) and vP (the numbers from `coord`).
export function paving(code, level, attr = true) {
  const m = new THREE.MeshStandardMaterial({ roughness: .93, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -level, polygonOffsetUnits: -level * 2, name: 'nocollide' });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;${attr ? 'attribute vec4 pv;varying vec4 vP;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvW=position;${attr ? 'vP=pv;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;${attr ? 'varying vec4 vP;' : ''}${noise}
vec3 conc(vec2 p,float n){return vec3(.58,.495,.37)*(.84+.14*n+.2*fbm(p*.9))*(.93+.12*fbm(p*.17));}
vec3 tan_(vec2 p,float n,float px){vec2 q=vec2(p.x/.2+.5*mod(floor(p.y/.1),2.),p.y/.1),f=fract(q);float fd=clamp(1.-px*9.,0.,1.);vec3 c=vec3(.47,.31,.18)*(.86+.3*mix(.5,h21(floor(q)),fd))*(.9+.2*fbm(p*.4));return c*(1.-.35*fd*max(step(.93,f.x),step(.88,f.y)));}
vec3 mulch(vec2 p,float n){return vec3(.15,.085,.052)*(.55+.55*n+.5*vn(p*7.))*(.8+.4*fbm(p*.6));}
vec3 dark_(vec2 p,float n){return vec3(.075,.062,.055)*(.8+.35*n+.2*vn(p*5.));}
float ln(float d,float w,float px){float e=max(px,.004);return clamp((w-abs(d))/e+.5,0.,1.)*min(1.,2.*w/e);}`)
      .replace('#include <color_fragment>', `vec2 W=vW.xz;float px=max(length(fwidth(W))*.7,1e-4),n=mix(vn(W*41.),.5,clamp(px*14.,0.,1.));vec4 c=vec4(0.);${code}\nif(c.a<.004)discard;diffuseColor=vec4(c.rgb,c.a);`);
  };
  m.customProgramCacheKey = () => 'pave' + code; return m;
}

// Solid things, gathered by material and drawn in one go each.
export class Kit {
  constructor(mats) { this.M = mats; this.parts = new Map(); }
  put(m, geo) { if (geo.index) geo = geo.toNonIndexed(); if (!this.parts.has(m)) this.parts.set(m, []); this.parts.get(m).push(geo); }
  quad(m, q, uv) { const [a, b, c, d] = q, o = new THREE.BufferGeometry(), L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, u = uv || [[0, a[1]], [L, b[1]], [L, c[1]], [0, d[1]]]; o.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d].flat(), 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute([u[0], u[1], u[2], u[0], u[2], u[3]].flat(), 2)); o.computeVertexNormals(); this.put(m, o); }
  slab(m, p, y, holes = []) { const f = typeof y === 'function' ? y : () => y, w = l => l.map(([x, z]) => new THREE.Vector2(x, -z)), s = new THREE.Shape(w(p)); s.holes = holes.map(h => new THREE.Path(w(h))); const o = new THREE.ShapeGeometry(s); o.rotateX(-Math.PI / 2); const a = o.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, f(a.getX(i), a.getZ(i))); o.computeVertexNormals(); this.put(m, o); }
  box(m, x, y, z, w, h, d, turn = 0) { const o = new THREE.BoxGeometry(w, h, d); if (turn) o.rotateY(turn); o.translate(x, y + h / 2, z); this.put(m, o); }
  tube(m, x, y, z, r0, r1, h, n = 10) { const o = new THREE.CylinderGeometry(r1, r0, h, n); o.translate(x, y + h / 2, z); this.put(m, o); }
  bar(m, a, b, w) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), o = new THREE.BoxGeometry(w, w, L); o.lookAt(B.clone().sub(A)); o.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); this.put(m, o); }
  // closed outline standing on the ground: walls and a lid
  prism(m, p, y0, y1, lid = m) { const f = v => typeof v === 'function' ? v : () => v, a = f(y0), b = f(y1), area = p.reduce((s, u, i) => { const v = p[(i + 1) % p.length]; return s + u[0] * v[1] - v[0] * u[1]; }, 0); if (area > 0) p = [...p].reverse(); let run = 0; p.forEach((u, i) => { const v = p[(i + 1) % p.length], L = Math.hypot(v[0] - u[0], v[1] - u[1]), q = [[v[0], a(...v), v[1]], [u[0], a(...u), u[1]], [u[0], b(...u), u[1]], [v[0], b(...v), v[1]]]; this.quad(m, q, [[run + L, q[0][1]], [run, q[1][1]], [run, q[2][1]], [run + L, q[3][1]]]); run += L; }); if (lid) this.slab(lid, p, b); }
  // A stretch of wall seen from outside, left to right; `o` sticks out.
  side(a, b) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz, nz = ux, at = (s, y, o) => [a[0] + ux * s + nx * o, y, a[1] + uz * s + nz * o], turn = -Math.atan2(uz, ux), K = this;
    const face = (m, s0, s1, y0, y1, o = 0) => K.quad(m, [at(s0, y0, o), at(s1, y0, o), at(s1, y1, o), at(s0, y1, o)], [[s0, y0], [s1, y0], [s1, y1], [s0, y1]]), box = (m, s, y, o, w, h, d) => { const [x, , z] = at(s, 0, o); K.box(m, x, y, z, w, h, d, turn); };
    const glaze = (s0, s1, y0, y1, n, bars = [], o = .03, f = K.M.white, t = .07) => { face(K.M.glass, s0, s1, y0, y1, o); for (let i = 0; i <= n; i++) box(f, s0 + (s1 - s0) * i / n, y0, o + .03, t, y1 - y0, .1); for (const y of [y0, ...bars, y1 - .07]) box(f, (s0 + s1) / 2, y, o + .03, s1 - s0, t, .08); };
    return { L, at, face, box, glaze, turn, dir: [ux, uz] };
  }
  build(noShadow = []) { const w = this.pieces(noShadow); let r = w.next(); while (!r.done) r = w.next(); return r.value; }
  // The same bit by bit (src/core/areas.js): a few hundred shapes at a time.
  * pieces(noShadow = []) {
    const g = new THREE.Group(); for (const [m, list] of this.parts) {
      let L = list; for (const q of L) for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k);
      while (L.length > 400) { const l = []; for (let i = 0; i < L.length; i += 200) { l.push(mergeGeometries(L.slice(i, i + 200))); yield; } L = l; }
      const o = new THREE.Mesh(mergeGeometries(L), m); o.castShadow = !noShadow.includes(m); o.receiveShadow = true; g.add(o); yield;
    } return g;
  }
}

const S = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .8, side: THREE.DoubleSide, ...o });
export const looks = () => ({
  brick: skin(0x96492f, 'vec2 q=vec2(vW.x/.215+.5*mod(floor(vW.y/.075),2.),vW.y/.075),f=fract(q);float fd=clamp(1.-fwidth(q.y)*1.1,0.,1.);diffuseColor.rgb*=(.8+.45*mix(.45,h21(floor(q)),fd))*(.9+.2*fbm(vW*.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.3,.25),max(step(.95,f.x),step(.86,f.y))*fd*.7);'),
  precast: skin(0xd3cfc5, 'float j=max(step(.985,fract(vW.x/2.2)),step(.98,fract(vW.y/1.8)));diffuseColor.rgb*=(.93+.1*fbm(vW*.8))*(1.-.3*j*clamp(1.-fwidth(vW.y)*5.,0.,1.));'),
  copper: skin(0x7f4a2d, 'float f=abs(fract(vW.x/.4)-.5),k=clamp(1.-fwidth(vW.x)*3.,0.,1.);diffuseColor.rgb*=(1.-.28*k*smoothstep(.4,.5,f))*(.94+.1*fbm(vec2(vW.x*.5,vW.y*.2)));', { roughness: .48, metalness: .35 }),
  metal: skin(0xb4bac0, 'float f=abs(fract(vW.x/.4)-.5),k=clamp(1.-fwidth(vW.x)*3.,0.,1.);diffuseColor.rgb*=(1.-.2*k*smoothstep(.4,.5,f));', { roughness: .5, metalness: .4 }),
  seam: skin(0xb9c3c4, 'float f=abs(fract(vW.x/.6)-.5),k=clamp(1.-fwidth(vW.x)*2.,0.,1.);diffuseColor.rgb*=(1.-.25*k*smoothstep(.44,.5,f));', { roughness: .5, metalness: .35 }),
  glass: S(0x2b3133, { roughness: .07, metalness: .55, envMapIntensity: 1.1 }), white: S(0xe9eae7, { roughness: .55 }), grey: S(0xa9aeb2, { roughness: .5, metalness: .3 }), dark: S(0x1b1e22, { roughness: .5 }), roof: S(0xc3c4c0, { roughness: .95 }), stone: S(0xcdc7b9, { roughness: .9 }), soffit: S(0x8d9092), warm: S(0x9b6a49), lamp: S(0xfff2d8, { emissive: 0xfff0d0, emissiveIntensity: 1.2 }) });

export function sign(text, w, h, at, to, color = '#f4f5f5') {
  const map = later(1024, Math.round(1024 * h / w), (q, W, H) => { q.fillStyle = color; q.font = `700 ${H * .8}px Arial`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(text, 512, H * .54, 1010); }); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: .5, name: 'nocollide' })); m.position.set(...at); m.lookAt(...to); return m;
}
export { within };
