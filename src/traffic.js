import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import RAPIER from '@dimforge/rapier3d-compat';

// ---- vehicles, modelled in tools/build_cars.py; nose at -z
let SPEC, GEO;
const REST = { Dark: 0x141517, Trim: 0x232427, Plate: 0xe4e4df, Chrome: 0xb4b8bc, Livery: 0x0a3f86 }, LAMPS = ['Paint', 'Glass', 'Head', 'Tail', 'Red', 'Blue', 'Amber'];
const mono = [0xeeeeec, 0xeeeeec, 0x101215, 0x101215, 0xa3a8ad, 0x565b61], PAINT = { model3: [...mono, 0x24406e, 0x8a1620], modely: [...mono, 0x24406e], accord: [...mono, 0x1d2f4f], accord07: [0x43474b], camry: [...mono, 0x7a1a1f, 0x9fa9b3], cx5: [0x7d0d15, 0x7d0d15, 0x7d0d15, ...mono, 0x1e3350], rav4: [...mono, 0x49657d, 0x5a6650], f150: [...mono, 0x1f3f77, 0x7c1b1e], sierra: [...mono, 0x5b1518], explorer: mono, police: [0xf4f4f2], parking: [0xf4f4f2] };
const COMMON = ['model3', 'model3', 'modely', 'modely', 'accord', 'accord', 'accord', 'camry', 'camry', 'camry', 'cx5', 'cx5', 'rav4', 'rav4', 'f150', 'f150', 'sierra', 'explorer'];
export async function loadCars() {
  const [spec, { scene }] = await Promise.all([fetch('models/cars.json').then(r => r.json()), new GLTFLoader().loadAsync('models/cars.glb')]); SPEC = spec; GEO = {};
  scene.updateMatrixWorld(true); const bins = {}; scene.traverse(o => { if (!o.isMesh) return; const i = o.name.lastIndexOf('_'), k = o.name.slice(0, i), m = o.name.slice(i + 1); if (!spec[k]) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld); for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
    const part = m in REST ? 'Rest' : m; if (part === 'Rest') { const c = new THREE.Color(REST[m]), a = new Float32Array(g.attributes.position.count * 3); for (let j = 0; j < a.length; j += 3) c.toArray(a, j); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); } ((bins[k] ??= {})[part] ??= []).push(g); });
  for (const k in bins) { GEO[k] = {}; for (const p in bins[k]) GEO[k][p] = mergeGeometries(bins[k][p]); }
}
function wheelGeo() {
  const t = new THREE.TorusGeometry(.83, .19, 10, 30); t.scale(1, 1, 1.75); t.rotateY(Math.PI / 2); const hub = new THREE.CylinderGeometry(.68, .68, .5, 24); hub.rotateZ(Math.PI / 2);
  const spokes = [0, 1, 2, 3, 4].flatMap(i => [-.1, .1].map(o => { const g = new THREE.BoxGeometry(.60, .66, .085); g.translate(0, .36, o); g.rotateX(i * Math.PI * .4); return g; })), rim = new THREE.TorusGeometry(.68, .045, 6, 28); rim.scale(1, 1, 7); rim.rotateY(Math.PI / 2); return { tyre: t, hub, spokes: mergeGeometries([...spokes, rim]) };
}

export class Fleet {
  constructor(scene, cars, matte) {
    this.cars = cars; const S = (c, r, m = 0, e = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...e }); this.head = S(0xfff6e0, .15, .1, { emissive: 0xfff0d0, emissiveIntensity: .5 }); this.tail = S(0x7a0a0a, .25, 0, { emissive: 0xff1a10, emissiveIntensity: .25 }); this.beacon = { Red: S(0x5a0808, .3, 0, { emissive: 0xff1810 }), Blue: S(0x08165a, .3, 0, { emissive: 0x1840ff }), Amber: S(0x6a3a05, .3, 0, { emissive: 0xff9a10 }) };
    const M = { Paint: matte ? S(0xffffff, .78, .1) : new THREE.MeshPhysicalMaterial({ roughness: .4, metalness: .3, clearcoat: 1, clearcoatRoughness: .05 }), Glass: S(0x0b0f13, .04, .5), Rest: S(0xffffff, .55, .25, { vertexColors: true }), Head: this.head, Tail: this.tail, ...this.beacon }; this.sets = {}; const c = new THREE.Color();
    for (const k of Object.keys(SPEC)) { const list = cars.filter(o => o.kind === k); if (!list.length) continue; list.forEach((o, i) => o.i = i);
      this.sets[k] = Object.entries(GEO[k]).map(([n, geo]) => { const m = new THREE.InstancedMesh(geo, M[n], list.length); if (n === 'Paint') list.forEach((o, i) => m.setColorAt(i, c.set(o.color))); m.castShadow = ['Paint', 'Glass', 'Rest'].includes(n); m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; }); }
    const w = wheelGeo(); this.wheels = [[w.tyre, S(0x141414, .95)], [w.hub, S(0x17181a, .7, .3)], [w.spokes, S(0xa9adb2, .3, .8)]].map(([g, mt]) => { const m = new THREE.InstancedMesh(g, mt, cars.length * 4); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; }); cars.forEach((o, i) => o.n = i);
    this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ'; this.q = new THREE.Object3D(); this.o.add(this.q);
  }
  place(c, x, y, z, heading, pitch, spin = 0) {
    const { o, q } = this, { wb, W, r, wx } = SPEC[c.kind]; o.position.set(x, y, z); o.rotation.set(pitch, heading, 0); o.updateMatrix(); for (const m of this.sets[c.kind]) m.setMatrixAt(c.i, o.matrix);
    let k = c.n * 4; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { q.position.set(sx * (W / 2 - .15), r, sz * wb / 2 - wx); q.rotation.x = -spin / r; q.scale.set(.34, r, r); q.updateMatrix(); q.matrixWorld.multiplyMatrices(o.matrix, q.matrix); for (const m of this.wheels) m.setMatrixAt(k, q.matrixWorld); k++; }
  }
  flush() { for (const l of Object.values(this.sets)) for (const m of l) m.instanceMatrix.needsUpdate = true; for (const m of this.wheels) m.instanceMatrix.needsUpdate = true; }
}

// ---- parked cars: bays read off the aerial photo around NSSTC
export const ROWS = [
  { x: -104.5, z: -122.6, dx: 1, dz: 0, n: 14, h: 0, fill: 1 }, { x: -63.2, z: -171.5, dx: 0, dz: 1, n: 14, h: Math.PI / 2 }, { x: -51.2, z: -163, dx: 0, dz: 1, n: 19, h: -Math.PI / 2, keep: [4, 5] },
  { x: 236.53, z: -176.85, dx: .7658, dz: -.6431, n: 15, h: -2.443, ev: 3 }, { x: 241.0, z: -162.8, dx: .7658, dz: -.6431, n: 14, h: .698 },   // Student Services Building lot, both sides of its two medians
  { x: 241.0, z: -141.4, dx: .7496, dz: .6619, n: 14, h: 2.418 }, { x: 235.1, z: -128.3, dx: .7496, dz: .6619, n: 16, h: -.723, ev: 3 },
  // the larger lot south of it, down to the new engineering building
  { x: 233.5, z: -111.5, dx: .7496, dz: .6619, n: 12, h: 2.418, fill: 1 }, { x: 230.1, z: -107.6, dx: .7496, dz: .6619, n: 12, h: -0.723, fill: 1 }, { x: 275.5, z: -75.5, dx: .7496, dz: .6619, n: 7, h: 2.418, fill: 1 }, { x: 272.1, z: -71.6, dx: .7496, dz: .6619, n: 7, h: -0.723, fill: 1 }, { x: 299.5, z: -54.3, dx: .7496, dz: .6619, n: 4, h: 2.418, fill: 1 }, { x: 296.1, z: -50.4, dx: .7496, dz: .6619, n: 4, h: -0.723, fill: 1 }, { x: 285, z: -85, dx: .7496, dz: .6619, n: 7, h: -0.723, fill: 1 }, { x: 309.5, z: -63.4, dx: .7496, dz: .6619, n: 4, h: -0.723, fill: 1 }, { x: 212.5, z: -105, dx: .7496, dz: .6619, n: 15, h: 2.418, fill: 1 }, { x: 264, z: -59.6, dx: .7496, dz: .6619, n: 6, h: 2.418, fill: 1 }, { x: 287, z: -36.4, dx: .7496, dz: .6619, n: 8, h: 2.418, fill: 1 },
  // behind the building, both sides of the lane; `mine` is the gray 2007 Accord
  { x: -61.4, z: -260.5, dx: 0, dz: 1, n: 11, h: Math.PI / 2, fill: 1 }, { x: -61.4, z: -230.25, dx: 0, dz: 1, n: 9, h: Math.PI / 2, fill: 1, mine: 8 }, { x: -49.8, z: -264, dx: 0, dz: 1, n: 10, h: -Math.PI / 2, fill: 1 }, { x: -49.8, z: -218, dx: 0, dz: 1, n: 18, h: -Math.PI / 2, fill: 1 },
  // the big north-west lot
  { x: -160.4, z: -272, dx: 0, dz: 1, n: 16, h: Math.PI / 2, fill: 1 }, { x: -147.6, z: -261.5, dx: 0, dz: 1, n: 14, h: -Math.PI / 2, fill: 1 }, { x: -142.4, z: -261.5, dx: 0, dz: 1, n: 14, h: Math.PI / 2, fill: 1 }, { x: -130, z: -261.5, dx: 0, dz: 1, n: 15, h: -Math.PI / 2, fill: 1 }, { x: -124.8, z: -261.5, dx: 0, dz: 1, n: 15, h: Math.PI / 2, fill: 1 },
  { x: -152.5, z: -278.5, dx: 1, dz: 0, n: 12, h: 0, fill: 1 }, { x: -143, z: -207.6, dx: 1, dz: 0, n: 8, h: Math.PI, fill: 1 }, { x: -111.5, z: -262, dx: 0, dz: 1, n: 6, h: -Math.PI / 2, fill: 1 }, { x: -176.5, z: -211.5, dx: 0, dz: 1, n: 6, h: Math.PI / 2, fill: 1 },
  // the long lot between the west wing and SWIRLL, on both sides of its grass strip, and the two rows at its south end
  { x: -200, z: -189.5, dx: 0, dz: 1, n: 19, h: Math.PI / 2, fill: 1, keep: [5, 6] }, { x: -200, z: -128.6, dx: 0, dz: 1, n: 8, h: Math.PI / 2, fill: 1 }, { x: -188.6, z: -228, dx: 0, dz: 1, n: 45, h: -Math.PI / 2, fill: 1, keep: [19, 20] }, { x: -176.9, z: -194.6, dx: 0, dz: 1, n: 32, h: Math.PI / 2, fill: 1, keep: [7] }, { x: -165.2, z: -173.2, dx: 0, dz: 1, n: 15, h: -Math.PI / 2, fill: 1 }, { x: -161.6, z: -113.6, dx: 1, dz: 0, n: 8, h: Math.PI * 2, fill: 1 }, { x: -161.6, z: -104.9, dx: 1, dz: 0, n: 8, h: Math.PI, fill: 1 },
  // nose to the building, on both sides of the west stairs
  { x: -113.7, z: -238.6, dx: 0, dz: 1, n: 2, h: -Math.PI / 2, fill: 1 }, { x: -113.7, z: -226.3, dx: 0, dz: 1, n: 4, h: -Math.PI / 2, fill: 1 },
  // north of the building, between the lanes, and nose to the trees along the edge
  { x: -101.2, z: -262.5, dx: 0, dz: 1, n: 5, h: Math.PI / 2, fill: 1 }, { x: -88.8, z: -262.5, dx: 0, dz: 1, n: 5, h: -Math.PI / 2, fill: 1 }, { x: -83.4, z: -262.5, dx: 0, dz: 1, n: 5, h: Math.PI / 2, fill: 1 }, { x: -70.6, z: -262.5, dx: 0, dz: 1, n: 5, h: -Math.PI / 2, fill: 1 }, { x: -92.6, z: -278.2, dx: 1, dz: 0, n: 10, h: 0, fill: 1 },
  // across the lane from the front entrance: a double row in the middle, and one along the Knowledge Drive hedge
  { x: -86, z: -110.2, dx: 1, dz: 0, n: 10, h: Math.PI, fill: 1 }, { x: -82, z: -104.6, dx: 1, dz: 0, n: 6, h: 0, fill: 1 }, { x: -88, z: -92, dx: 1, dz: 0, n: 11, h: Math.PI, fill: 1 },
  // the small lot between the two wings, nose to the slope (a full turn, so the first bay is used too)
  { x: -155.2, z: -189.6, dx: 1, dz: 0, n: 5, h: Math.PI * 2, fill: 1, keep: [3, 4] },
  // above the front stairs
  { x: -157.5, z: -125.6, dx: 1, dz: 0, n: 9, h: 0, fill: 1 }, { x: -128.3, z: -120, dx: 0, dz: 1, n: 6, h: -Math.PI / 2, fill: 1 }];
export const BAY = 2.75, ISLANDS = [{ pts: [[-185.7, -232], [-184, -234], [-181, -234], [-179.7, -232], [-179.7, -103.5], [-181, -102.2], [-190.5, -102.2], [-191.8, -103.4], [-185.7, -104.6]] }, { pts: [[-164.6, -110.9], [-139.5, -110.9], [-139.5, -107.6], [-164.6, -107.6]] }, { pts: [[224.5, -108], [230, -116.5], [235, -115.5], [231, -105.5], [226.5, -104.5]] }, { pts: [[254.5, -83], [259, -91], [264.5, -89], [263, -82], [256.5, -78.5]] }, { pts: [[265.5, -72], [269, -79.5], [275, -79], [274, -72.5], [268, -68.8]] }, { pts: [[285, -54.5], [294, -62.5], [299, -58.5], [292, -48.5]] }, { pts: [[302.8, -38.5], [310.5, -47.5], [313, -45], [305.5, -36]] }, { pts: [[-91.6, -269.6], [-80.4, -269.6], [-80.4, -264.4], [-91.6, -264.4]] }, { pts: [[-74, -269.6], [-65, -269.6], [-65, -264.4], [-74, -264.4]] }, { pts: [[-104, -249.4], [-66, -249.4], [-66, -243.8], [-104, -243.8]] }, { pts: [[233.91, -161.94], [274.99, -196.2], [271.08, -200.7], [236.01, -171.25]] }, { pts: [[233.84, -142.71], [273.35, -107.82], [269.22, -103.37], [234.72, -133.94]] }, { pts: [[-157, -270], [-121.5, -270], [-121.5, -264], [-157, -264]] }, { pts: [[-156, -210.5], [-145.6, -210.5], [-145.6, -205], [-156, -205]] }, { pts: [[-115.6, -243], [-104, -243], [-104, -208.5], [-115.6, -208.5]] }, { pts: [[-115.6, -240], [-99, -240], [-99, -246.6], [-115.6, -246.6]] }];
// the grass bank between the west row and the back lot, and along the back wall (aerial photo): no way down for cars, just grass with worn, muddy spots
export const BANK = { pts: [[-108.7, -268.6], [-104.1, -268.6], [-104.1, -249.6], [-66, -249.6], [-66, -238.5], [-114.2, -238.5], [-114.2, -246], [-108.7, -246.4]] }, MUD = [[-106.4, -262, 1.5], [-106.6, -257, 1.9], [-106.2, -252.6, 1.8], [-107, -248, 2.2], [-103.6, -246.4, 2], [-98, -246.6, 1.7], [-94.6, -247.8, 1.9], [-88.5, -245.6, 1.5], [-77.2, -247.6, 1.9], [-72, -245.4, 1.4], [-110.6, -243.4, 1.7]];
export const KEEP = { x: -155.2 + BAY * 4, z: -189.6, h: 0 };   // kept free, with the bay beside it, for someone who drives in
export const STAIR_WALK = [[-115.6, -230.6], [-113.6, -230.6]];   // to the stairs up to the west badge door
// the cement walkway between the parked cars and the building, from the back entrance round to the north-west lot
export const WALK = [[-70, -187.2], [-67.6, -189.6], [-64.6, -193], [-64.6, -242.4], [-105, -242.4], [-117.8, -242.4], [-118.3, -200]];
export const LOT = { pts: [[-163, -274.5], [-118.5, -274.5], [-118.5, -250.8], [-110.9, -250.8], [-110.9, -214], [-118.5, -201], [-163, -212]] };   // right up to the building on the west side
const EV = ROWS[3], EV2 = ROWS[6]; export const evBay2 = i => { const k = EV2.n - EV2.ev + i; return { x: EV2.x + EV2.dx * BAY * k, z: EV2.z + EV2.dz * BAY * k, h: EV2.h }; }, evBay = i => { const k = EV.n - EV.ev + i; return { x: EV.x + EV.dx * BAY * k, z: EV.z + EV.dz * BAY * k, h: EV.h }; };   // the three charging bays, nearest the building
const pick = a => a[Math.floor(Math.random() * a.length)], make = (kind = pick(COMMON)) => ({ kind, color: pick(PAINT[kind]) });

// ---- Sparkman Drive, from the OpenStreetMap carriageways
const ROUTES = [{ ids: [54974128, 1473267591, 639183141, 639183142, 384343741], stops: [[-302, 0], [-54, 15]] }, { ids: [7825009, 639183143, 587521334], stops: [[-344, 0], [-92, 15]] }];
// ---- the lane past all the NSSTC lots, for parking enforcement and campus police (service roads from OpenStreetMap)
const ROUND = [[-94.38, -116.34], [-58.35, -116.46], [-55.32, -207.49], [-55.7, -272.21], [-153.11, -272.58], [-155.29, -214.42], [-167.31, -214.26], [-169.7, -180.98], [-171.12, -119.89], [-171.66, -96.95], [-152.16, -96.76], [-153.1, -68.27], [-113.3, -69.33], [-113.39, -105.47], [-109.8, -112.32], [-104.52, -116.04]];
const CYCLE = 58, YELLOW = 30, RED = 34, phase = t => { t %= CYCLE; return t < YELLOW ? 'green' : t < RED ? 'yellow' : 'red'; };
const LIMIT = 20.1;   // 45 mph
export class Traffic {
  constructor(world, terrain, physics, scene, perLane = 8) {
    Object.assign(this, { terrain, physics, clock: 0, know: 15, call: false, serve: false }); this.lanes = [];
    for (const R of ROUTES) {
      const P = []; for (const id of R.ids) for (const p of world.roads.find(r => r.id === id).pts) if (!P.length || Math.hypot(P.at(-1).x - p[0], P.at(-1).z - p[1]) > 3) P.push(new THREE.Vector3(p[0], 0, p[1]));
      const c = new THREE.CatmullRomCurve3(P, false, 'centripetal'), all = c.getSpacedPoints(Math.round(c.getLength())).filter(p => p.z > terrain.g.z0 + 3 && p.z < terrain.g.z0 + terrain.d - 3);
      for (const off of [-1.75, 1.75]) { const pts = all.map((p, i) => { const a = all[Math.max(0, i - 2)], b = all[Math.min(all.length - 1, i + 2)], L = Math.hypot(b.x - a.x, b.z - a.z); return [p.x - (b.z - a.z) / L * off, p.z + (b.x - a.x) / L * off]; }), dir = Math.sign(pts.at(-1)[1] - pts[0][1]);
        this.lanes.push({ pts, len: pts.length - 1, sig: R.stops.map(([z, off]) => ({ s: pts.findIndex(p => (p[1] - z) * dir >= 0), off, know: off === 15 })), cars: [] }); this.lanes.at(-1).stop = this.lanes.at(-1).sig[0].s; }
    }
    const moving = []; for (const l of this.lanes) for (let i = 0; i < perLane; i++) { const c = { ...make(l === this.lanes[1] && i === 3 ? 'police' : undefined), s: l.len * (1 - (i + .25 + Math.random() * .5) / perLane), v: 16, v0: LIMIT * (.88 + Math.random() * .2), spin: 0, lane: l, stops: [] }; c.p = c.s; l.cars.push(c); moving.push(c); }
    const ring = []; ROUND.forEach((a, i) => { const b = ROUND[(i + 1) % ROUND.length], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let k = 0; k < n; k++) ring.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
    const n = ring.length, soft = ring.map((_, i) => { let x = 0, z = 0; for (let k = -5; k <= 5; k++) { const p = ring[(i + k + n) % n]; x += p[0]; z += p[1]; } return [x / 11, z / 11]; }), track = soft.map((p, i) => { const a = soft[(i + n - 1) % n], b = soft[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / L, p[1] + (b[0] - a[0]) / L]; });
    this.loop = { ring: true, pts: track, len: n, cars: [['parking', 0, 5.2], ['police', n * .55, 6.5]].map(([k, s, v0]) => ({ ...make(k), s, p: s, v: 0, v0, spin: 0, wait: 0, next: s + 25, on: false, duty: k === 'police' ? 40 : 0 })) }; for (const c of this.loop.cars) { c.lane = this.loop; moving.push(c); }
    const parked = []; for (const r of ROWS) for (let i = 0; i < r.n; i++) { const x = r.x + r.dx * BAY * i, z = r.z + r.dz * BAY * i; if (r.ev && i >= r.n - r.ev) { if (i === r.n - 2) parked.push({ kind: r === EV2 ? 'modely' : 'model3', color: r === EV2 ? 0xeeeeec : 0x3b4350, x, z, h: r.h + Math.PI }); continue; } if (i === r.mine) { parked.push({ kind: 'accord07', color: 0x43474b, x, z, h: r.h }); continue; } if (r.keep?.includes(i) || (r.h === 0 && i < 1) || Math.random() > .68 || world.trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 2.6)) continue; parked.push({ ...make(), x: x + (r.dz ? (Math.random() - .5) * .3 : 0), z: z + (r.dx ? (Math.random() - .5) * .3 : 0), h: r.h + (Math.random() - .5) * .03 }); }
    this.moving = moving; this.fleet = new Fleet(scene, moving); for (const c of parked) { const o = SPEC[c.kind].L / 2 - 2.48; if (o > 0) { c.x += Math.sin(c.h) * o; c.z += Math.cos(c.h) * o; } }   // long trucks stick out behind, not over the walkway
    this.parked = parked; this.lots = [c => c.x > 0, c => c.x < -105, c => c.x >= -105 && c.x <= 0].map(f => parked.filter(f)).filter(a => a.length).map(a => new Fleet(scene, a));   // one group per area, so lots out of view are not drawn
    const W = physics.world, R = RAPIER, q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), box = k => R.ColliderDesc.cuboid(SPEC[k].W / 2, .6, SPEC[k].L / 2);
    for (const lot of this.lots) for (const c of lot.cars) { const f = this.pose(c.x, c.z, c.h, c.kind); lot.place(c, c.x, f.y, c.z, c.h, f.pitch); q.setFromEuler(e.set(f.pitch, c.h, 0)); W.createCollider(box(c.kind).setTranslation(c.x, f.y + .85, c.z).setRotation(q)); } for (const lot of this.lots) { lot.flush(); for (const m of [...Object.values(lot.sets).flat(), ...lot.wheels]) { m.computeBoundingSphere(); m.frustumCulled = true; } }
    for (const c of moving) { c.body = W.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()); W.createCollider(box(c.kind).setTranslation(0, .85, 0).setRestitution(.3), c.body); this.drive(c, c.s, true); }
    this.signals(scene); this.q = q;
  }
  pose(x, z, h, kind) { const a = SPEC[kind].wb / 2, T = this.terrain, sx = -Math.sin(h) * a, sz = -Math.cos(h) * a, f = T.heightAt(x + sx, z + sz), b = T.heightAt(x - sx, z - sz); return { y: (f + b) / 2 + .01, pitch: Math.atan2(f - b, a * 2) }; }
  at(l, s) { if (l.ring) { const n = l.len, q = ((s % n) + n) % n, i = Math.floor(q), f = q - i, a = l.pts[i], b = l.pts[(i + 1) % n], u = l.pts[(i + n - 1) % n], w = l.pts[(i + 2) % n]; return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, h: Math.atan2(u[0] - w[0], u[1] - w[1]) }; } const i = Math.min(l.len - 1, Math.max(0, Math.floor(s))), f = s - i, a = l.pts[i], b = l.pts[i + 1], u = l.pts[Math.max(0, i - 2)], w = l.pts[Math.min(l.len, i + 3)]; return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, h: Math.atan2(u[0] - w[0], u[1] - w[1]) }; }
  drive(c, s, jump) { const g = this.at(c.lane, s), f = this.pose(g.x, g.z, g.h, c.kind), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(f.pitch, g.h, 0, 'YXZ')), t = { x: g.x, y: f.y, z: g.z }; Object.assign(c, { x: g.x, z: g.z, y: f.y, h: g.h }); if (jump) { c.body.setTranslation(t, true); c.body.setRotation(q, true); } else { c.body.setNextKinematicTranslation(t); c.body.setNextKinematicRotation(q); } }
  get light() { return phase(this.clock); }
  state(g) { return phase(this.clock + g.off); }
  // The crossing at Knowledge Drive: seconds into its cycle, and what the pedestrian display shows. Only a pushed button brings up the walk phase.
  get kt() { return (this.clock + this.know) % CYCLE; }
  get ped() { const u = this.kt - RED - 1.5, on = this.serve && u >= 0; return { walk: on && u < 7, left: on && u >= 7 && u < 21 ? Math.ceil(21 - u) : 0, flash: u % 1 < .55, called: this.call }; }
  get walk() { const u = this.kt - RED - 1.5; return this.serve && u >= 0 && u < 5.5; }
  press() { if (this.call) return false; return this.call = true; }
  crossSignal() {
    const t = this.kt; if (t < RED) this.serve = false; if (this.call && t > 14 && t < YELLOW - 3) this.shiftKnow(YELLOW - 3 - t);   // shorten a long green once somebody is waiting
    if (this.call && t >= RED && t < RED + 1) { this.serve = true; this.call = false; }
  }
  shiftKnow(d) { const was = this.know; this.know = (was + d) % CYCLE; for (const l of this.lanes) for (const g of l.sig) if (g.know) g.off = this.know; this.lamps[1].off = this.know; }
  step(h, player) {
    this.clock += h; this.crossSignal(); const P = player.cur; this.patrol(h, player);
    for (const l of this.lanes) {
      l.cars.sort((a, b) => b.s - a.s);
      l.cars.forEach((c, i) => {
        c.p = c.s; let gap = 1e3, dv = 0; const nose = c.nose = SPEC[c.kind].L / 2;
        if (i > 0) { const a = l.cars[i - 1]; gap = a.s - c.s - nose - SPEC[a.kind].L / 2; dv = c.v - a.v; }
        l.sig.forEach((g, k) => { const d = g.s - c.s - nose, L = phase(this.clock + g.off); if (L === 'green') c.stops[k] = undefined; else c.stops[k] ??= L === 'red' || c.v * c.v / 7 < d || d > c.v * (RED - .5 - (this.clock + g.off) % CYCLE);   // decide once per yellow, then stick to it
          if (L !== 'green' && d > 0 && (L === 'red' || c.stops[k]) && d < gap) { gap = Math.max(d, .1); dv = c.v; } });
        const fx = -Math.sin(c.h), fz = -Math.cos(c.h), rx = P.x - c.x, rz = P.z - c.z, ahead = rx * fx + rz * fz, side = Math.abs(rx * fz - rz * fx); let urgent = false;
        if (ahead > 0 && ahead < 70 && side < 1.75 && Math.abs(P.y - c.y) < 2.5) { const g = ahead - nose - 1.2; if (g < gap) { gap = Math.max(g, .05); dv = c.v; urgent = true; } }
        for (const q of this.crossing || []) { const x = q.pos.x - c.x, z = q.pos.z - c.z, f = x * fx + z * fz; if (f > 0 && f < 60 && Math.abs(x * fz - z * fx) < 2.6 && f - nose - 1.5 < gap) { gap = Math.max(f - nose - 1.5, .05); dv = c.v; urgent = true; } }
        const want = 2.6 + Math.max(0, c.v * 1.35 + c.v * dv / (2 * Math.sqrt(1.7 * 2.4))); let a = 1.7 * (1 - (c.v / c.v0) ** 4 - (want / Math.max(gap, .1)) ** 2); a = Math.max(urgent ? -9 : -6.5, a); c.a = a; c.v = Math.max(0, c.v + a * h); c.s += c.v * h; c.spin += c.v * h;
        // someone stepped out too late: shove them clear instead of driving through
        if (ahead > -nose && ahead < nose + .35 && side < SPEC[c.kind].W / 2 + .3 && c.v > 1 && P.y - c.y < 1.2) { const s = Math.sign(rx * -fz + rz * fx) || 1; player.vel.set(-fz * s * 4 + fx * c.v * .4, 2.6, fx * s * 4 + fz * c.v * .4); player.speed *= .3; player.grounded = false; P.x += -fz * s * .12; P.z += fx * s * .12; c.v *= .8; }
      });
      const first = l.cars[0], last = l.cars.at(-1); if (first.s > l.len - 1) { if (last === first || last.s > 14) { first.s = first.p = 0; first.stops = []; if (first.kind === 'police') { first.siren = Math.random() < .4; first.v0 = first.siren ? 24 : 18; } first.v = Math.min(first.v0, last.v + 2); this.drive(first, 0, true); } else { first.s = first.p = l.len - 1; first.v = 0; } }
      for (const c of l.cars) if (c.s !== c.p) this.drive(c, c.s);
    }
  }
  // Slow rounds of the lots. Enforcement is out all morning and only now and then later; police drop by at intervals.
  patrol(h, player) {
    const l = this.loop, P = player.cur, morning = this.time === 0;
    for (const c of l.cars) {
      c.p = c.s; c.duty -= h; const always = c.kind === 'parking' && morning, seen = Math.hypot(P.x - c.x, P.z - c.z) < 90;
      if (always ? !c.on : c.duty < 0 && !(c.on && seen)) { c.on = always || !c.on; c.duty = c.on ? 150 + Math.random() * 60 : 90 + Math.random() * 120; if (c.on) { for (let k = 0; k < 40; k++) { const g = this.at(l, c.s); if (Math.hypot(P.x - g.x, P.z - g.z) > 60 && l.cars.every(o => o === c || !o.on || Math.abs(o.s - c.s) > 30)) break; c.s = (c.s + 23) % l.len; } c.p = c.s; c.v = 0; c.next = c.s + 25; this.drive(c, c.s, true); } else { c.body.setTranslation({ x: 0, y: -60, z: 0 }, true); c.v = 0; } }
      if (!c.on) continue; const nose = SPEC[c.kind].L / 2, fx = -Math.sin(c.h), fz = -Math.cos(c.h), g = this.at(l, c.s + 6 + c.v), bend = Math.abs(Math.atan2(Math.sin(g.h - c.h), Math.cos(g.h - c.h))); let gap = 1e3, dv = 0;
      const see = (x, z, r) => { const rx = x - c.x, rz = z - c.z, f = rx * fx + rz * fz; if (f > 0 && f < 25 && Math.abs(rx * fz - rz * fx) < r && f - nose - 1.2 < gap) { gap = Math.max(f - nose - 1.2, .05); dv = c.v; } };
      if (Math.abs(P.y - c.y) < 2.5) see(P.x, P.z, 1.7); for (const q of this.people?.list || []) if (q.on) see(q.pos.x, q.pos.z, 1.6); for (const o of l.cars) if (o !== c && o.on) see(o.x, o.z, 2.2); if (this.guest?.on) see(this.guest.x, this.guest.z, 2.2); if (this.truck?.on) { const t = this.truck; for (const k of [-3, 0, 3]) see(t.x + Math.sin(t.h) * k, t.z + Math.cos(t.h) * k, 2.6); if (t.room) see(t.room.x, t.room.z, 2.6); }
      if (c.s > c.next) { c.next = c.s + 28 + Math.random() * 45; if (c.kind === 'parking' && this.parked.some(q => Math.hypot(q.x - c.x, q.z - c.z) < 9)) c.wait = 3 + Math.random() * 3; } c.wait -= h;   // pull up to check plates
      const v0 = Math.max(1.8, c.v0 / (1 + bend * 2.2)), want = 1.5 + c.v * 1.2 + Math.max(0, c.v * dv / 4); let a = c.wait > 0 ? -2.2 : 1.3 * (1 - (c.v / v0) ** 4 - (want / Math.max(gap, .1)) ** 2); a = Math.max(-7, a); c.a = a; c.v = Math.max(0, c.v + a * h); c.s += c.v * h; c.spin += c.v * h; if (c.s !== c.p) this.drive(c, c.s);
    }
  }
  render(alpha, dusk) {
    this.time = dusk; const T = this.clock, B = this.fleet.beacon, on = this.moving.some(c => c.siren), fl = (a, b) => (T * a % 1) < b; B.Red.emissiveIntensity = on ? (fl(2.2, .5) ? 9 : .1) : .15; B.Blue.emissiveIntensity = on ? (fl(2.2, .5) ? .1 : 11) : .15; B.Amber.emissiveIntensity = fl(1.3, .45) ? 6 : .2;
    for (const c of this.moving) { if (c.on === false) { this.fleet.place(c, 0, -60, 0, 0, 0); continue; } const g = this.at(c.lane, c.p + (c.s - c.p) * alpha), f = this.pose(g.x, g.z, g.h, c.kind); this.fleet.place(c, g.x, f.y, g.z, g.h, f.pitch + Math.max(-.02, Math.min(.02, (c.a || 0) * .004)), c.spin); } this.fleet.flush();
    this.fleet.head.emissiveIntensity = [.5, 3, 7][dusk]; this.fleet.tail.emissiveIntensity = [.25, 1.2, 2.5][dusk]; for (const s of this.lamps) { const L = phase(this.clock + s.off); for (const k in s.m) s.m[k].emissiveIntensity = k === L ? 4 : .03; }
  }
  signals(scene) {
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .5, ...o }), steel = M(0x8d9296, { metalness: .7 }), shell = M(0x16181a); this.lamps = [0, 15].map(off => ({ off, m: { red: M(0x300505, { emissive: 0xff2010 }), yellow: M(0x302305, { emissive: 0xffb010 }), green: M(0x052a10, { emissive: 0x10ff60 }) } }));
    for (const [x, z, dir, xs, at] of [[15.5, -335, 1, [5, 8.5], 0], [-19, -299, -1, [-10, -6.5], 0], [11.5, -94, 1, [-4, -.5], 1], [-24, -51, -1, [-16.6, -13.2], 1]]) {   // far-side masts at Bradford/Holmes and at Knowledge Drive
      const y = this.terrain.heightAt(x, z), g = new THREE.Group(); g.position.y = y; const add = (geo, m, a, b, c) => { const o = new THREE.Mesh(geo, m); o.position.set(a, b, c); o.castShadow = true; g.add(o); return o; }, end = dir > 0 ? xs[0] - .6 : xs[1] + .6;
      add(new THREE.CylinderGeometry(.11, .17, 7, 12), steel, x, 3.5, z); const arm = add(new THREE.CylinderGeometry(.06, .1, Math.abs(x - end), 10), steel, (x + end) / 2, 6.5, z); arm.rotation.z = Math.PI / 2;
      for (const X of xs) { add(new THREE.BoxGeometry(.42, 1.25, .28), shell, X, 6.35, z + dir * .18); ['red', 'yellow', 'green'].forEach((k, i) => { const l = add(new THREE.SphereGeometry(.14, 14, 10), this.lamps[at].m[k], X, 6.75 - i * .4, z + dir * .3); l.scale.z = .5; }); } scene.add(g);
      this.physics.world.createCollider(RAPIER.ColliderDesc.cylinder(3.5, .17).setTranslation(x, y + 3.5, z));
    }
  }
}
