import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import noise from '../../render/noise.glsl.js';

// Raymond B. Jones Engineering Building. Outline from aerial photos taken while it was going up, facade from a photo of it finished.
// It stands where the old Engineering Building's car park was; the old building behind it is gone.
const ID = 1341400967, OLD = 413730435, FLOOR = -.6, TOP = 13.4;
const NORTH = [[283.5, -14], [268, -27]], SOUTH = [[227.2, 50], [231.5, 78.5], [254, 78]], BEND = []; {   // the rounded corner towards the pond
  const a = [237, 12.5], b = [224.2, 33], c = [227.2, 50], q = (p, r, s, t) => p * (1 - t) ** 2 + 2 * r * t * (1 - t) + s * t * t; for (let i = 0; i <= 14; i++) BEND.push([q(a[0], 222.2, c[0], i / 14), q(a[1], b[1] - 2.5, c[1], i / 14)]); }
const OUT = [...NORTH, ...BEND, ...SOUTH.slice(1), [251, 38], [251, 33], [253, 28.5]];
const LOW = [[234.5, 77], [252.8, 77], [252.8, 96.5], [237.5, 97.5]];
const PATHS = [[[193, -40], [212, -33.5], [240, -30], [258, -36], [272, -39.5], [283, -44]], [[187, -24], [204, -12], [210, 8], [212, 33], [214, 70], [222, 108]], [[178, 33], [195, 33], [212, 33], [221.6, 33]], [[283, -44], [289, -22], [262, 24], [258.5, 60], [258.5, 104], [264, 147]], [[289, -22], [317, -7]], [[262, 24], [313, 10]], [[-160.02, -176.45], [-204.08, -173.1]]];   // the last one crosses the lot west of NSSTC, between the two footpaths
const within = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], b = p[i], ax = a[0], az = a[1], bx = b[0], bz = b[1]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };

// The map data is older than the building: swap the buildings, and clear the car park, road and trees that made way for it.
export function newCampus(world) {
  const site = world.sites.find(s => s.id === ID).pts, old = world.buildings.find(b => b.id === OLD).pts, gone = (x, z) => z < 104 && (within(site, x, z) || within(old, x, z)), ring = [...OUT, OUT[0]];
  world.cleared = [{ pts: site }, { pts: old }]; world.buildings = world.buildings.filter(b => b.id !== OLD); world.buildings.push({ id: ID, name: 'Jones Engineering Building', pts: ring, h: TOP - FLOOR, base: FLOOR, top: TOP + 3.6 });
  const drop = new Set([1454043854, 7810763, 1341400963, 1494743586, 1494743587, 1494743588, 1494743589, 1494743597, 1494743598, 1494743599, 1494743600, 743276750]);
  world.roads = world.roads.filter(r => !drop.has(r.id)); for (const id of [1454043851, 1454043852, 1454045199]) { const r = world.roads.find(r => r.id === id); if (r) r.pts = r.pts.filter(p => p[1] > 104); }
  PATHS.forEach((pts, i) => world.roads.push({ id: -100 - i, kind: 'footway', w: 2.4, pts })); world.trees = world.trees.filter(([x, z]) => !gone(x, z) && !(Math.abs(x + 109.5) < 1 && Math.abs(z + 231.5) < 1) && !(Math.abs(x + 65) < 1 && Math.abs(z + 235.5) < 1));   // and the ones where the west stairs and the east footpath are
  for (const [x, z, h] of [[205, 52, 5.2], [203, 18, 5.6], [218, 60, 5], [219, 12, 4.8], [232, -4, 5.4], [246, -21, 5], [217, 88, 5.6], [276, 20, 6], [300, 40, 7], [330, 52, 7.5], [318, 80, 7]]) world.trees.push([x, z, h, h * .3]);
}

const offset = (p, d) => p.map((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], n = (u, v) => { const L = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[1] - u[1]) / L, -(v[0] - u[0]) / L]; }, [x1, z1] = n(a, b), [x2, z2] = n(b, c), k = d / Math.max(.35, 1 + x1 * x2 + z1 * z2); return [b[0] - (x1 + x2) * k, b[1] - (z1 + z2) * k]; });   // + is outwards
export const skin = (color, code, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: .85, side: THREE.DoubleSide, ...o }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vW;${noise}`).replace('#include <color_fragment>', code); }; m.customProgramCacheKey = () => 'jones' + code; m.defines = { ...m.defines, USE_UV: '' }; return m; };

export function buildJones() {
  const g = new THREE.Group(), parts = new Map(), M = {
    brick: skin(0x8a4a30, 'vec2 q=vec2(vW.x/.215+.5*mod(floor(vW.y/.075),2.),vW.y/.075),f=fract(q);float fd=clamp(1.-fwidth(q.y)*1.1,0.,1.);diffuseColor.rgb*=(.8+.45*mix(.45,h21(floor(q)),fd))*(.9+.2*fbm(vW*.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.27,.23),max(step(.95,f.x),step(.86,f.y))*fd*.7);'),
    panel: skin(0xd4d8da, 'float j=max(step(.985,fract(vW.x/3.2)),step(.96,fract(vW.y/.86)));diffuseColor.rgb*=(.95+.08*h21(floor(vec2(vW.x/3.2,vW.y/.86))))*(1.-.35*j*clamp(1.-fwidth(vW.y)*6.,0.,1.));', { roughness: .42, metalness: .35 }),
    ribs: skin(0x3b4046, 'diffuseColor.rgb*=mix(1.,.55+.6*smoothstep(.1,.5,fract(vW.y/.3)),clamp(1.-fwidth(vW.y)*2.5,0.,1.));', { roughness: .5, metalness: .5 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x50626a, roughness: .05, metalness: .75, envMapIntensity: 1.6, side: THREE.DoubleSide }), dark: new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: .45, metalness: .5, side: THREE.DoubleSide }), roof: new THREE.MeshStandardMaterial({ color: 0xc3c4c0, roughness: .95, side: THREE.DoubleSide }), soffit: new THREE.MeshStandardMaterial({ color: 0xa9adaf, roughness: .8, side: THREE.DoubleSide }), stone: new THREE.MeshStandardMaterial({ color: 0xa8a59c, roughness: .95 }) };
  const put = (m, geo) => { if (geo.index) geo = geo.toNonIndexed(); if (!parts.has(m)) parts.set(m, []); parts.get(m).push(geo); };
  const lean = (p, y) => { const k = Math.max(0, (y - 3.9) / (TOP - 3.9)) * 4.4; return p.map(([x, z], i) => i < 2 ? [x + .617 * k * (i ? 1 : .35), z - .787 * k * (i ? 1 : .35)] : [x, z]); };      // the end towards the roundabout leans out to a point
  const wall = (m, p, y0, y1, only, slant) => { const pos = [], nor = [], uv = []; let run = 0; const Q = slant ? lean(p, y1) : p; if (slant) p = lean(p, y0); const N = p.map((a, i) => { const b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L, L]; });
    p.forEach((a, i) => { const j = (i + 1) % p.length, b = p[j], n = N[i], aa = Q[i], bb = Q[j], near = k => { const q = N[(k + p.length) % p.length]; return q[0] * n[0] + q[1] * n[1] > .93 ? [q[0] + n[0], q[1] + n[1]] : [n[0], n[1]]; }, A = near(i - 1), B = near(i + 1); if (!only || only(i)) for (const [q, y, v, u] of [[a, y0, A, 0], [b, y0, B, 1], [bb, y1, B, 1], [a, y0, A, 0], [bb, y1, B, 1], [aa, y1, A, 0]]) { const L = Math.hypot(...v); pos.push(q[0], y, q[1]); nor.push(v[0] / L, 0, v[1] / L); uv.push(run + u * n[2], y); } run += n[2]; });
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); put(m, o); };
  const slab = (m, p, y) => { const o = new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)))); o.rotateX(-Math.PI / 2); o.translate(0, y, 0); put(m, o); };
  const post = (m, x, z, a, w, d, y0, y1) => { const o = new THREE.BoxGeometry(w, y1 - y0, d); o.rotateY(a); o.translate(x, (y0 + y1) / 2, z); put(m, o); };
  const mull = (p, y0, y1, gap, only) => p.forEach((a, i) => { if (only && !only(i)) return; const b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / gap)); for (let k = 0; k < n; k++) post(M.dark, a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, -Math.atan2(b[1] - a[1], b[0] - a[0]), .07, .14, y0, y1); });
  // ground floor, set back under the floors above: brick, with a glass entrance round the bend
  const G = offset(OUT, -1.3), b0 = NORTH.length, bend = i => i >= b0 + 3 && i < b0 + 12, F = FLOOR, E = 3.7;
  wall(M.brick, G, F - 2.4, E, i => !bend(i)); wall(M.glass, G, F, E, bend); mull(G, F, E, 1.6, bend); wall(M.dark, offset(OUT, -1.26), F + 2.3, F + 2.42, bend); wall(M.dark, offset(OUT, -1.26), E - .2, E, bend); wall(M.stone, offset(OUT, -1.22), F - 2.4, F, bend);
  wall(M.glass, offset(OUT, -1.27), F + 2.1, F + 3.1, i => i === b0 - 1 || i === b0 + 14); { const a = G[b0 + 7], b = G[b0 + 8], t = -Math.atan2(b[1] - a[1], b[0] - a[0]); for (const k of [0, .5, 1]) post(M.dark, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, t, .14, .24, F, F + 2.4); }
  slab(M.soffit, OUT, E); wall(M.dark, offset(OUT, .03), E - .02, E + .22);
  // two bands of windows between white metal
  for (const [m, y0, y1, d] of [[M.panel, E + .2, 5.1, 0], [M.glass, 5.1, 7.5, -.22], [M.panel, 7.5, 9.3, 0], [M.glass, 9.3, 11.7, -.22], [M.panel, 11.7, TOP, 0]]) { wall(m, offset(OUT, d), y0, y1, null, true); if (d) { mull(lean(offset(OUT, d + .04), (y0 + y1) / 2), y0, y1, 1.55); wall(M.dark, offset(OUT, d + .05), y0, y0 + .1, null, true); wall(M.dark, offset(OUT, d + .05), y1 - .1, y1, null, true); } else for (const y of [y0, y1]) slab(M.panel, lean(OUT, y), y); }
  wall(M.dark, lean(offset(OUT, .14), TOP), TOP - .05, TOP + .3); slab(M.roof, lean(OUT, TOP), TOP + .02);
  // plant room on the roof, following the bend
  const back = [[277, -10.5], [266.5, -19.5], ...offset(OUT, -5.2).slice(b0, b0 + 15), [236, 73], [248.5, 73], [246, 40], [246.5, 31]]; wall(M.ribs, back, TOP, TOP + 3.4); slab(M.roof, back, TOP + 3.4); wall(M.dark, offset(back, .06), TOP + 3.3, TOP + 3.5);
  // the south end: white metal comes down to the ground past a slanted edge, and a dark fin leans across the glass corner
  const [A, B] = [SOUTH[0], SOUTH[1]], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, at = (s, y, o) => [B[0] - ux * s - uz * o, y, B[1] - uz * s + ux * o];
  const quad = (m, q) => { const o = new THREE.BufferGeometry(), [a, b, c, d] = q; o.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d].flat(), 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap(v => [v[2], v[1]]), 2)); o.computeVertexNormals(); put(m, o); };
  const beam = (s0, y0, s1, y1, w, o) => { quad(M.dark, [at(s0 + w, y0, o), at(s0, y0, o), at(s1, y1, o), at(s1 + w, y1, o)]); quad(M.dark, [at(s0, y0, o), at(s0, y0, 0), at(s1, y1, 0), at(s1, y1, o)]); quad(M.dark, [at(s0 + w, y0, 0), at(s0 + w, y0, o), at(s1 + w, y1, o), at(s1 + w, y1, 0)]); };
  quad(M.panel, [at(10, F - 1.5, .01), at(0, F - 1.5, .01), at(0, E + .25, .01), at(15, E + .25, .01)]); beam(10, F - 1.5, 15, E + .25, .35, .08); beam(.2, F - 1.5, 5.2, TOP + .3, .55, .32); quad(M.glass, [at(0, F, .06), at(0, F, .06), at(0, TOP, .06), at(5.2, TOP, .06)]);
  wall(M.glass, offset(OUT, .05), F, TOP - .3, i => i === OUT.length - 5); mull(offset(OUT, .08), F, TOP - .3, 2.2, i => i === OUT.length - 5); wall(M.dark, offset(OUT, .09), E, E + .5, i => i === OUT.length - 5); wall(M.dark, offset(OUT, .09), 8.1, 8.6, i => i === OUT.length - 5);
  // low service wing behind
  wall(M.brick, LOW, F - 2, 3.9); slab(M.roof, LOW, 3.6); wall(M.dark, offset(LOW, .06), 3.8, 4);
  for (const [m, list] of parts) { const o = new THREE.Mesh(mergeGeometries(list.map(q => { for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; })), m); o.castShadow = m !== M.glass; o.receiveShadow = true; g.add(o); }
  return g;
}
export const JONES = ID, FRONT = [200, 33, 224, 33];
export const jonesMap = { outline: OUT, low: LOW };
