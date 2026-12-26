import * as THREE from 'three';
import { ROWS, BAY, ISLANDS, LOT, WALK, STAIR_WALK, BANK, MUD } from './traffic.js';
import { Deck, Q, T } from './bridge.js';
import noise from './noise.glsl.js';

export class Terrain {
  constructor(world, heights, aerial, surface) {
    this.g = world.grid; this.h = heights; this.deck = new Deck(world.bridge);
    const { nx, nz, cell, x0, z0 } = this.g;
    this.w = (nx - 1) * cell; this.d = (nz - 1) * cell;
    const pos = new Float32Array(nx * nz * 3), idx = [];
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
      pos[k * 3] = x0 + i * cell; pos[k * 3 + 1] = heights[k]; pos[k * 3 + 2] = z0 + j * cell;
      if (i < nx - 1 && j < nz - 1) idx.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    const mask = paintMask(world, this, surface);
    this.mask = mask.image;
    const sc = document.createElement('canvas'); sc.width = sc.height = 1024; const sq = sc.getContext('2d', { willReadFrequently: true }); sq.drawImage(mask.image, 0, 0, 1024, 1024); this.surf = sq.getImageData(0, 0, 1024, 1024).data;
    const mat = new THREE.MeshStandardMaterial({ roughness: 1 });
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
float lum=dot(air,vec3(.3,.6,.1));grass=mix(grass,air*vec3(.62,.72,.42),.38)*(.75+lum);
vec3 asphalt=vec3(.105,.107,.11)*(.72+.3*n3+.45*fbm(vW.xz*.6));
vec3 conc=vec3(.43,.41,.37)*(.8+.16*n3+.22*fbm(vW.xz*1.3));
vec2 slab=abs(fract(vW.xz/1.6)-.5);conc*=1.-.25*(1.-far)*smoothstep(.485,.497,max(slab.x,slab.y));
vec3 c=mix(grass,asphalt,smoothstep(.35,.65,m.r));c=mix(c,conc,smoothstep(.35,.65,m.g));
c=mix(c,vec3(.72),smoothstep(.4,.6,m.b)*smoothstep(.3,.6,max(m.r,m.g))*(.75+.25*n2));c=mix(c,vec3(.17,.115,.07)*(.75+.5*n2),smoothstep(.12,.75,m.b*(1.-max(m.r,m.g))+.25*(n2-.5))*step(.02,m.b)*(1.-smoothstep(.2,.5,max(m.r,m.g)))*.85);diffuseColor.rgb=c;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(1.,.86,smoothstep(.35,.65,m.r));');
    };
    this.mesh = new THREE.Mesh(geo, mat); this.mesh.receiveShadow = true;
  }
  paved(x, z) { const i = Math.floor((x - this.g.x0) / this.w * 1024), j = Math.floor((z - this.g.z0) / this.d * 1024), k = (j * 1024 + i) * 4; return i >= 0 && j >= 0 && i < 1024 && j < 1024 && Math.max(this.surf[k], this.surf[k + 1]) > 120; }
  // the bridge deck when standing on it (or arriving from above), otherwise the ground
  floorAt(x, z, y = 1e9) { const d = this.deck.heightAt(x, z); return d !== undefined && y > d - 1.2 ? d : this.heightAt(x, z); }
  heightAt(x, z) {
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
  const N = 4096, c = document.createElement('canvas'); c.width = c.height = N;
  const q = c.getContext('2d', { willReadFrequently: true });
  if (surface) q.drawImage(surface, 0, 0, N, N); else { q.fillStyle = '#000'; q.fillRect(0, 0, N, N); }
  q.scale(N / t.w, N / t.d); q.translate(-t.g.x0, -t.g.z0); q.lineCap = q.lineJoin = 'round';
  const path = p => { q.beginPath(); p.forEach(([x, z], i) => i ? q.lineTo(x, z) : q.moveTo(x, z)); };
  const fills = (list, col) => { q.fillStyle = col; for (const p of list) { path(p.pts); q.fill(); } };
  const isPath = r => ['footway', 'cycleway', 'steps'].includes(r.kind), cars = world.roads.filter(r => !isPath(r) && !r.bridge);
  fills(world.cleared || [], '#000'); fills(world.parking, '#f00'); fills([LOT], '#f00'); fills(ISLANDS, '#000');
  const strokes = (list, col, w) => { q.strokeStyle = col; for (const r of list) { q.lineWidth = w(r); path(r.pts); q.stroke(); } };
  strokes(cars.filter(r => r.kind !== 'service'), '#0f0', r => r.w + .5);
  strokes(world.roads.filter(isPath), '#0f0', r => r.w);
  strokes(cars, '#f00', r => r.w);
  q.setLineDash([3, 6]); strokes(cars.filter(r => ['secondary', 'tertiary', 'trunk'].includes(r.kind)), '#f0f', () => .22); q.setLineDash([]);
  q.strokeStyle = '#f0f'; q.lineCap = 'butt'; q.lineWidth = .62; for (let x = -17.4; x < .4; x += 1.25) { q.beginPath(); q.moveTo(x, -85.5); q.lineTo(x, -82.5); q.stroke(); }   // crossing at Knowledge Drive
  // under the Holmes Avenue bridge: concrete slopes, then the campus road and its path
  q.save(); const D = t.deck; path([[Q[0], T[0] - .4], [Q[1], T[0] - .4], [Q[1], T[1] + .4], [Q[0], T[1] + .4]].map(a => D.xz(...a))); q.clip(); fills([{ pts: [[Q[0], T[0] - 1], [Q[1], T[0] - 1], [Q[1], T[1] + 1], [Q[0], T[1] + 1]].map(a => D.xz(...a)) }], '#0f0'); strokes(world.roads.filter(r => r.id === 7822547), '#f00', () => 11); strokes(world.roads.filter(r => r.id === 67056166), '#0f0', () => 2.2); q.restore();
  q.strokeStyle = '#f0f'; q.lineWidth = .13; q.lineCap = 'butt';
  q.strokeStyle = '#f00'; q.lineWidth = 5.4; for (const r of ROWS) if (r.fill) { q.beginPath(); q.moveTo(r.x - r.dx * 1.5, r.z - r.dz * 1.5); q.lineTo(r.x + r.dx * (BAY * r.n - 1.2), r.z + r.dz * (BAY * r.n - 1.2)); q.stroke(); } q.strokeStyle = '#f0f'; q.lineWidth = .13;
  for (const r of ROWS) for (let i = 0; i <= r.n; i++) { const x = r.x + r.dx * BAY * (i - .5), z = r.z + r.dz * BAY * (i - .5); q.beginPath(); q.moveTo(x - r.dz * 2.6, z + r.dx * 2.6); q.lineTo(x + r.dz * 2.6, z - r.dx * 2.6); q.stroke(); }
  fills([BANK], '#000'); q.save(); path(BANK.pts); q.clip(); for (const [x, z, r] of MUD) for (let i = 0; i < 9; i++) { const a = i * 2.4 + x, d = r * .3 * Math.sqrt(i), X = x + Math.cos(a) * d * .8, Z = z + Math.sin(a) * d * 1.5, R = r * (.75 - i * .045), G = q.createRadialGradient(X, Z, 0, X, Z, R); G.addColorStop(0, '#0000ff66'); G.addColorStop(1, '#0000ff00'); q.fillStyle = G; q.fillRect(X - R, Z - R, R * 2, R * 2); } q.restore();
  fills([world.buildings.find(b => b.id === 87457193), { pts: [[-85, -187.7], [-82.3, -187.7], [-82.3, -184.6], [-85, -184.6]] }], '#0f0');   // no grass under the rooms you can walk into
  strokes([{ pts: [...WALK.slice(0, 3), [-64.6, -256.8]] }], '#0f0', () => 1.35); strokes([{ pts: STAIR_WALK }], '#0f0', () => 2.3);
  fills(world.paved || [], '#0f0');
  const tex = new THREE.CanvasTexture(c); tex.flipY = false; tex.anisotropy = 8; return tex;
}
