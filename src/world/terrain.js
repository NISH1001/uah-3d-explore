import * as THREE from 'three';
import { letgo, small } from '../render/letgo.js';
import { ROWS, BAY, ISLANDS, LOT, WALK, STAIR_WALK, BANK, MUD } from '../vehicles/traffic.js';
import { Deck, Q, T } from '../places/campus/bridge.js';
import noise from '../render/noise.glsl.js';
import { garage } from '../places/campus/garage.js';

// Of a picture that only says what lies where, two bits a dot are kept: 1 is black top (red), 2 a path (green), 3 both. `least`: how strong the colour has to be.
export class Marks {
  constructor(d, least = 120) { const n = d.length / 4, b = this.b = new Uint8Array(Math.ceil(n / 4)); for (let i = 0, k = 0; i < n; i++, k += 4) b[i >> 2] |= ((d[k] > least ? 1 : 0) | (d[k + 1] > least ? 2 : 0)) << (i & 3) * 2; }
  at(i) { return this.b[i >> 2] >> (i & 3) * 2 & 3; }
}
// What lies where on a piece of ground, to be asked again and again: of 1024 x 1024 dots only the answers are kept, one bit for each, 0.4 MB instead of 2. `k`: row * 1024 + column.
export class Surface {
  constructor(d) { const n = d.length / 4, A = this.tar_ = new Uint8Array(n / 8), P = this.paved_ = new Uint8Array(n / 8), H = this.hard_ = new Uint8Array(n / 8); for (let k = 0, i = 0; k < n; k++, i += 4) { const r = d[i], g = d[i + 1]; if (r < 91 && g < 91) continue; const m = r > g ? r : g, j = k >> 3, b = 1 << (k & 7); if (r > 120) A[j] |= b; if (m > 120) P[j] |= b; if (m > 90) H[j] |= b; } }
  tar(k) { return (this.tar_[k >> 3] >> (k & 7) & 1) === 1; }
  paved(k) { return (this.paved_[k >> 3] >> (k & 7) & 1) === 1; }
  hard(k) { return (this.hard_[k >> 3] >> (k & 7) & 1) === 1; }      // also what is only half covered
}
// Which way the ground leans at each point: to the last digit what geo.computeVertexNormals() works out, straight from the lists and many times faster.
export function leans(P, ix) {
  const N = new Float32Array(P.length); for (let t = 0; t < ix.length; t += 3) {
    const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, bx = P[b], by = P[b + 1], bz = P[b + 2], ux = P[c] - bx, uy = P[c + 1] - by, uz = P[c + 2] - bz, vx = P[a] - bx, vy = P[a + 1] - by, vz = P[a + 2] - bz, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    N[a] += x; N[a + 1] += y; N[a + 2] += z; N[b] += x; N[b + 1] += y; N[b + 2] += z; N[c] += x; N[c + 1] += y; N[c + 2] += z;
  }
  for (let i = 0; i < N.length; i += 3) { const x = N[i], y = N[i + 1], z = N[i + 2], k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); N[i] = x * k; N[i + 1] = y * k; N[i + 2] = z * k; } return N;
}
export class Terrain {
  constructor(world, heights, aerial, surface) {
    this.g = world.grid; this.h = heights; this.deck = new Deck(world.bridge);
    const { nx, nz, cell, x0, z0 } = this.g;
    this.w = (nx - 1) * cell; this.d = (nz - 1) * cell;
    const pos = new Float32Array(nx * nz * 3), idx = new (nx * nz > 65535 ? Uint32Array : Uint16Array)((nx - 1) * (nz - 1) * 6); let n = 0;
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
      pos[k * 3] = x0 + i * cell; pos[k * 3 + 1] = heights[k]; pos[k * 3 + 2] = z0 + j * cell;
      if (i < nx - 1 && j < nz - 1) { idx[n++] = k; idx[n++] = k + nx; idx[n++] = k + 1; idx[n++] = k + 1; idx[n++] = k + nx; idx[n++] = k + nx + 1; }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.setAttribute('normal', new THREE.BufferAttribute(leans(pos, idx), 3));
    const mask = paintMask(world, this, surface);
    this.mask = mask.image; this.drawn = mask; aerial.userData.soft = 2.5;      // as it is read below; for src/render/farground.js
    const sc = document.createElement('canvas'); sc.width = sc.height = 1024; const sq = sc.getContext('2d', { willReadFrequently: true }); sq.drawImage(mask.image, 0, 0, 1024, 1024); this.surf = new Surface(sq.getImageData(0, 0, 1024, 1024).data); sc.width = sc.height = 0;      // 4 MB a ground, given back now and not when the browser next cleans up
    const mat = new THREE.MeshStandardMaterial({ roughness: 1 }); mat.plain_ = 0x5c6054;      // between lawn and road: its real colours are all made in the program below
    mat.onBeforeCompile = s => {
      s.uniforms.uMask = { value: mask }; s.uniforms.uAerial = { value: aerial };
      s.uniforms.uRect = { value: new THREE.Vector4(x0, z0, this.w, this.d) };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW;uniform sampler2D uMask,uAerial;uniform vec4 uRect;${noise}`)
        .replace('#include <color_fragment>', `
vec2 g=(vW.xz-uRect.xy)/uRect.zw;vec3 m=texture2D(uMask,g).rgb;
vec3 air=texture2D(uAerial,g,2.5).rgb;
float far=smoothstep(30.,160.,distance(vW,cameraPosition));
float n1=fbm(vW.xz*.35),n2=vn(vW.xz*9.),n3=mix(vn(vW.xz*41.),.5,far);
vec3 grass=mix(vec3(.075,.125,.028),vec3(.17,.19,.06),n1)*(.62+.45*n2+.35*n3);
float lum=dot(air,vec3(.3,.6,.1));grass=mix(grass,air*vec3(.62,.72,.42),.38)*(.75+lum)*vec3(1.05,.93,.6);
vec3 asphalt=vec3(.105,.107,.11)*(.72+.3*n3+.45*fbm(vW.xz*.6));
vec3 conc=vec3(.43,.41,.37)*(.8+.16*n3+.22*fbm(vW.xz*1.3));
vec2 slab=abs(fract(vW.xz/1.6)-.5);conc*=1.-.25*(1.-far)*smoothstep(.485,.497,max(slab.x,slab.y));
vec3 c=mix(grass,asphalt,smoothstep(.35,.65,m.r));c=mix(c,conc,smoothstep(.35,.65,m.g));
c=mix(c,vec3(.72),smoothstep(.4,.6,m.b)*smoothstep(.3,.6,max(m.r,m.g))*(.75+.25*n2));c=mix(c,vec3(.17,.115,.07)*(.75+.5*n2),smoothstep(.12,.75,m.b*(1.-max(m.r,m.g))+.25*(n2-.5))*step(.02,m.b)*(1.-smoothstep(.2,.5,max(m.r,m.g)))*.85);diffuseColor.rgb=c;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(1.,.86,smoothstep(.35,.65,m.r));');
    };
    if (world.look) { const plain = mat.onBeforeCompile; mat.onBeforeCompile = s => { plain(s); world.look(s); }; mat.customProgramCacheKey = () => 'worn'; }
    this.mesh = new THREE.Mesh(geo, mat); this.mesh.receiveShadow = true;
  }
  // More ground beside this one, each part with a picture and a grid of its own (ufcmap.js): this one, and every place on it, stays as it is.
  join(parts) {
    this.more = parts; const G = this.g, x1 = Math.max(G.x0 + this.w, ...parts.map(p => p.g.x0 + p.w)), z1 = Math.max(G.z0 + this.d, ...parts.map(p => p.g.z0 + p.d)), x0 = Math.min(G.x0, ...parts.map(p => p.g.x0)), z0 = Math.min(G.z0, ...parts.map(p => p.g.z0)); this.all = { x0, z0, w: x1 - x0, d: z1 - z0 };
    for (const p of parts) this.mesh.add(p.mesh);
    // which parts reach into each square of 64 m, in their order: `part` is asked for every height off the old ground, and looking through forty parts each time took a tenth of a second of the start
    const C = 64, nx = Math.floor((x1 - x0) / C) + 1, nz = Math.floor((z1 - z0) / C) + 1, cells = new Array(nx * nz).fill(null); for (const p of parts) { const i0 = Math.floor((p.g.x0 - x0) / C), i1 = Math.floor((p.g.x0 + p.w - x0) / C), j0 = Math.floor((p.g.z0 - z0) / C), j1 = Math.floor((p.g.z0 + p.d - z0) / C); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) (cells[j * nx + i] ||= []).push(p); } this.cells = { C, nx, nz, x0, z0, l: cells };
  }
  on(x, z, m = 0) { const g = this.g; return x >= g.x0 + m && z >= g.z0 + m && x <= g.x0 + this.w - m && z <= g.z0 + this.d - m; }
  // Is this on any of the ground, at least m from where all of it ends?
  inside(x, z, m = 0) { if (this.on(x, z, m)) return true; if (!this.more) return false; const l = this.near(x, z); if (l) for (let k = 0; k < l.length; k++) if (l[k].on(x, z, m)) return true; const any = (a, b) => this.on(a, b) || this.part(a, b) !== this; return any(x, z) && (!m || any(x - m, z) && any(x + m, z) && any(x, z - m) && any(x, z + m) && any(x - m, z - m) && any(x + m, z - m) && any(x - m, z + m) && any(x + m, z + m)); }
  // The part a spot is on.
  part(x, z) { if (!this.more || this.on(x, z)) return this; const l = this.near(x, z); if (l) for (let k = 0; k < l.length; k++) if (l[k].on(x, z)) return l[k]; return this; }
  // The parts that reach into the square of a spot, or nothing.
  near(x, z) { const c = this.cells, i = Math.floor((x - c.x0) / c.C), j = Math.floor((z - c.z0) / c.C); return i >= 0 && j >= 0 && i < c.nx && j < c.nz ? c.l[j * c.nx + i] : null; }
  // Black top, not a footpath and not grass.
  tar(x, z) { const p = this.part(x, z), i = Math.floor((x - p.g.x0) / p.w * 1024), j = Math.floor((z - p.g.z0) / p.d * 1024); return i >= 0 && j >= 0 && i < 1024 && j < 1024 && p.surf.tar(j * 1024 + i); }
  paved(x, z) { const q = this.part(x, z); if (q !== this) return q.paved(x, z); const i = Math.floor((x - this.g.x0) / this.w * 1024), j = Math.floor((z - this.g.z0) / this.d * 1024), k = j * 1024 + i; return i >= 0 && j >= 0 && i < 1024 && j < 1024 && this.surf.paved(k); }
  // the ground, or the pad or bank that lies on it
  landAt(x, z) { return this.padAt?.(x, z) ?? this.heightAt(x, z); }
  // the bridge deck when standing on it (or arriving from above), otherwise the ground
  floorAt(x, z, y = 1e9) { if (y < 1e3) { const f = garage.at(x, z, y); if (f !== undefined) return f; const g = this.storeys?.(x, z, y); if (g !== undefined) return g; } const d = this.deck.heightAt(x, z); return d !== undefined && y > d - 1.2 ? d : this.padAt?.(x, z) ?? this.heightAt(x, z); }
  heightAt(x, z) {
    if (this.more) { const p = this.part(x, z); if (p !== this) return p.heightAt(x, z); }
    const { x0, z0, cell, nx, nz } = this.g;
    const u = Math.min(Math.max((x - x0) / cell, 0), nx - 1.001), v = Math.min(Math.max((z - z0) / cell, 0), nz - 1.001);
    const i = u | 0, j = v | 0, a = u - i, b = v - j, h = this.h, k = j * nx + i;
    // same diagonal as the mesh, so feet and wheels never float
    return a + b <= 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + nx] - h[k]) * b
      : h[k + nx + 1] + (h[k + nx] - h[k + nx + 1]) * (1 - a) + (h[k + 1] - h[k + nx + 1]) * (1 - b);
  }
}

// R asphalt, G concrete, B road paint
function paintMask(world, t, surface) {
  const N = world.dots || 4096, c = document.createElement('canvas'); c.width = c.height = N;
  const q = c.getContext('2d', { willReadFrequently: true });
  if (surface) q.drawImage(surface, 0, 0, N, N); else { q.fillStyle = '#000'; q.fillRect(0, 0, N, N); }
  q.scale(N / t.w, N / t.d); q.translate(-t.g.x0, -t.g.z0); q.lineCap = q.lineJoin = 'round';
  const path = p => { q.beginPath(); p.forEach(([x, z], i) => i ? q.lineTo(x, z) : q.moveTo(x, z)); };
  const fills = (list, col) => { q.fillStyle = col; for (const p of list) { path(p.pts); q.fill(); } };
  const isPath = r => ['footway', 'cycleway', 'steps'].includes(r.kind), cars = world.roads.filter(r => !isPath(r) && !r.bridge);
  fills(world.cleared || [], '#000'); fills(world.parking, '#f00'); fills([LOT], '#f00'); fills(ISLANDS, '#000');
  const strokes = (list, col, w) => { q.strokeStyle = col; for (const r of list) { q.lineWidth = w(r); path(r.pts); q.stroke(); } };
  // the pale edge of a street, but not in the middle of wider black top, where it would look like a painted line
  if (cars.some(r => r.kind !== 'service')) { const M = 2048, k = document.createElement('canvas'); k.width = k.height = M; const s = k.getContext('2d', { willReadFrequently: true }); if (surface) s.drawImage(surface, 0, 0, M, M); s.scale(M / t.w, M / t.d); s.translate(-t.g.x0, -t.g.z0); s.fillStyle = '#f00'; for (const p of [...world.parking, ...world.tarmac || []]) { s.beginPath(); p.pts.forEach(([x, z], i) => i ? s.lineTo(x, z) : s.moveTo(x, z)); s.fill(); }
    const D = s.getImageData(0, 0, M, M).data, black = (x, z) => { const i = Math.floor((x - t.g.x0) / t.w * M), j = Math.floor((z - t.g.z0) / t.d * M); if (i < 0 || j < 0 || i >= M || j >= M) return false; const o = (j * M + i) * 4; return D[o] > 128 && D[o + 1] < 100; };
    q.strokeStyle = '#0f0'; q.lineWidth = .5; q.beginPath(); for (const r of cars) if (r.kind !== 'service') for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l, n = Math.max(1, Math.round(l / 1.5)); if (l < .01) continue; for (const e of [-1, 1]) for (let c = 0; c < n; c++) { const m = (c + .5) / n * l, w = r.w / 2, f = w + 1; if (black(a[0] + u * m - v * e * f, a[1] + v * m + u * e * f)) continue; const g = d => [a[0] + u * d - v * e * w, a[1] + v * d + u * e * w]; q.moveTo(...g(c / n * l)); q.lineTo(...g((c + 1) / n * l)); } } q.stroke(); }
  strokes(world.roads.filter(r => isPath(r) && !r.bare), '#0f0', r => r.w);
  strokes(cars, '#f00', r => r.w); strokes(cars.filter(r => world.plain?.includes(r.id)), '#f00', r => r.w + 2.3); fills(world.tarmac || [], '#f00'); fills(world.islands || [], '#000');
  q.strokeStyle = '#f0f'; q.lineCap = 'butt'; 
  // under the Holmes Avenue bridge: concrete slopes, then the campus road and its path
  q.save(); const D = t.deck; path([[Q[0], T[0] - .4], [Q[1], T[0] - .4], [Q[1], T[1] + .4], [Q[0], T[1] + .4]].map(a => D.xz(...a))); q.clip(); fills([{ pts: [[Q[0], T[0] - 1], [Q[1], T[0] - 1], [Q[1], T[1] + 1], [Q[0], T[1] + 1]].map(a => D.xz(...a)) }], '#0f0'); strokes(world.roads.filter(r => r.id === 7822547), '#f00', () => 11); strokes(world.roads.filter(r => r.id === 67056166), '#0f0', () => 2.2); q.restore();
  q.strokeStyle = '#f0f'; q.lineWidth = .13; q.lineCap = 'butt';
  q.strokeStyle = '#f00'; q.lineWidth = 5.4; for (const r of ROWS) if (r.fill) { q.beginPath(); q.moveTo(r.x - r.dx * 1.5, r.z - r.dz * 1.5); q.lineTo(r.x + r.dx * (BAY * r.n - 1.2), r.z + r.dz * (BAY * r.n - 1.2)); q.stroke(); } q.strokeStyle = '#f0f'; q.lineWidth = .13;
  fills([BANK], '#000'); q.save(); path(BANK.pts); q.clip(); for (const [x, z, r] of MUD) for (let i = 0; i < 9; i++) { const a = i * 2.4 + x, d = r * .3 * Math.sqrt(i), X = x + Math.cos(a) * d * .8, Z = z + Math.sin(a) * d * 1.5, R = r * (.75 - i * .045), G = q.createRadialGradient(X, Z, 0, X, Z, R); G.addColorStop(0, '#0000ff66'); G.addColorStop(1, '#0000ff00'); q.fillStyle = G; q.fillRect(X - R, Z - R, R * 2, R * 2); } q.restore();
  fills([world.buildings.find(b => b.id === 87457193), { pts: [[-85, -187.7], [-82.3, -187.7], [-82.3, -184.6], [-85, -184.6]] }], '#0f0');   // no grass under the rooms you can walk into
  strokes([{ pts: [...WALK.slice(0, 3), [-64.6, -256.8]] }], '#0f0', () => 1.35); strokes([{ pts: STAIR_WALK }], '#0f0', () => 2.3);
  fills(world.lawn || [], '#000'); fills(world.paved || [], '#0f0'); fills(world.litter || [], '#00f');      // bare, brown ground
  const tex = small(letgo(new THREE.CanvasTexture(c))); tex.flipY = false; tex.anisotropy = 8; return tex;
}
