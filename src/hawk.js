// The crossing of Holmes Avenue between Charger Union and the library: a raised crosswalk with a HAWK beacon, which stays dark until somebody pushes the button.
// Then it flashes yellow, turns yellow, turns red (people walk), and at the end the two reds flash in turn: stop, and go once nobody is crossing.
// Bars, stop line, pole and arm on the library's side are from the 2024 lidar; the other side is the same, turned round. And the cars that use the avenue.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { lanePast, PAST_X } from './holmes.js';

const TOP = [408, 416], ROWS = [-512, -490], HIGH = .13, WAYS = [1494782670, 1494782671, 7822370], ENDS = [[412, -514], [411.85, -488.76]];
const FLASH = 4, YELLOW = 7.5, WALK = 9, COUNT = 16, CLEAR = 30, END = 31;
const BARS = [-512.3, -510.8, -509.1, -507.5, -506, -500.3, -498.7, -497.1, -495.5, -493.9, -492.3, -490.7];

// Before the ground is made: the low table in the road, with slopes of two metres, and the paths over it only as a crossing with a signal.
export function newHawk(world, ground) {
  const { x0, z0, cell, nx } = world.grid; for (let x = TOP[0]; x <= TOP[1]; x += cell) for (let z = ROWS[0]; z <= ROWS[1]; z += cell) { const i = Math.round((x - x0) / cell), j = Math.round((z - z0) / cell); if (i >= 0 && j >= 0 && i < nx) ground[j * nx + i] += HIGH; }
  for (const r of world.roads) if (r.id === 7822370 || r.id === 1494782727) for (const p of r.pts) if (Math.abs(p[1] + 490.7) < .15) p.splice(0, 2, ...ENDS[1]);      // the walk ends at the kerb, not in the road, where the other paths meet
  for (const r of world.roads) if (WAYS.includes(r.id)) r.signal = 'holmes'; world.crossings = [...(world.crossings || []), { a: ENDS[0], b: ENDS[1], sig: 'holmes' }];
}

export class Hawk {
  constructor(traffic) { Object.assign(this, { traffic, from: -99, call: false, clear: true }); }
  get u() { return this.traffic.clock - this.from; }
  get main() { const u = this.u; return u < 0 || u >= END ? 'green' : u < FLASH ? 'green' : u < YELLOW ? 'yellow' : u < COUNT + 1 || !this.clear ? 'red' : 'green'; }
  // the time left of the yellow, in the way the cars ask for it
  get t() { return this.u - YELLOW + 33.5; }
  get ped() { const u = this.u, on = u >= 0 && u < END; return { walk: on && u >= WALK && u < COUNT, left: on && u >= COUNT && u < CLEAR ? Math.ceil(CLEAR - u) : 0, flash: u % 1 < .55, called: this.call || u < WALK }; }
  get walk() { const u = this.u; return u >= WALK && u < WALK + 5.5; }
  press() { const p = this.ped; if (p.called || p.walk) return false; return this.call = true; }
  want() {}
  step(P) {
    const u = this.u, T = this.traffic; if (this.call && u > END + 8) { this.call = false; this.from = T.clock + 1; }
    if (u > COUNT && u < END) { const on = p => p.x > 407 && p.x < 417.5 && p.z > -513.2 && p.z < -490, L = T.people; this.clear = !on(P) && !(T.crossing || []).some(q => on(q.pos)) && !(L?.others || []).some(q => q.on && !q.hidden && on(q.pos)); }
  }
}

// ---- the cars on the avenue: from one edge of the map over Sparkman Drive, over the bridge and past the crossing to the other edge, on the inner lanes
const EAST = [[-404, -320], [-333, -320], [-275, -320], [-233, -319.2], [-167, -318.2], [-125, -317.6], [-70, -317], [-25, -316.4], [0, -315.4], [24, -314.4], [35.3, -314.4], [47.3, -315.7], [59.5, -318.6], [72.4, -322], [94, -328.9], [107.7, -332.3], [136.8, -346.3]];
const WEST = [[135.2, -349.7], [106, -336], [88, -331.4], [76.3, -328.6], [63.4, -327.2], [51, -325.7], [40, -324.7], [24, -324.5], [0, -324.4], [-26, -324.2], [-58, -324.6], [-94, -325], [-125, -325.3], [-167, -324.6], [-233, -325.2], [-275, -326], [-404, -326.2]];
export function streets(world, terrain, traffic) {
  const road = id => world.roads.find(r => r.id === id).pts, D = terrain.deck;
  // a row of road points, moved to the right of the way it goes
  const row = (pts, o) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / L * o, p[1] + (b[0] - a[0]) / L * o]; });
  const bridge = [-1, 1].map(k => [3, 18, 34].map(q => D.xz(q, 2.38 + k * 2))).sort((a, b) => b[1][1] - a[1][1]), up = L => [...L].sort((a, b) => a[0] - b[0]), on = p => terrain.inside(p[0], p[1], 3), past = L => L.filter(p => p[0] < PAST_X - 8);
  const e = [...EAST, ...up(bridge[0]), ...past(row([...road(184049917).slice(2), ...road(54149355).slice(1), ...road(406366694).slice(1), ...road(610302555).slice(1, -1)], -1.8)), ...lanePast(1)];
  const w = [...lanePast(-1), ...past(row([...road(7824718).slice(1), ...road(610302554).slice(1, -1), ...road(7824402).slice(0, -1)], -1.8)), ...up(bridge[1]).reverse(), ...WEST];
  const side = { get main() { return traffic.brad.side; }, get t() { return traffic.brad.t - traffic.brad.sideEnd + 33.5; } };
  return [[e, 1, -25.4, 403.5, 539.4], [w, -1, 22.4, 421, 567.6]].map(([base, dir, brad, hawk, wright]) => {
    const P = []; for (const p of base) if (!P.length || Math.hypot(P.at(-1).x - p[0], P.at(-1).z - p[1]) > 4) P.push(new THREE.Vector3(p[0], 0, p[1])); const c = new THREE.CatmullRomCurve3(P, false, 'centripetal'), pts = c.getSpacedPoints(Math.round(c.getLength())).map(p => [p.x, p.z]).filter(on);
    return { pts, len: pts.length - 1, high: true, sig: [[brad, side], [hawk, traffic.holmes], [wright, traffic.wright], [dir > 0 ? 779.4 : 784.6, traffic.zebras[1]]].map(([x, at]) => ({ s: pts.findIndex(p => (p[0] - x) * dir >= 0), at })).sort((a, b) => a.s - b.s), cars: [] };
  });
}

// ---- what stands and lies there
function plate() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320; const q = c.getContext('2d'); q.fillStyle = '#f5f5f1'; q.fillRect(0, 0, 256, 320); q.strokeStyle = q.fillStyle = '#111'; q.lineWidth = 7; q.strokeRect(9, 9, 238, 302); q.textAlign = 'center'; q.font = '700 45px "Arial Narrow", Arial, sans-serif';
  q.fillText('CROSSWALK', 128, 62, 220); q.fillText('STOP', 128, 118); q.fillText('ON RED', 128, 166); q.fillStyle = '#d2181c'; q.beginPath(); q.arc(128, 240, 46, 0, 7); q.fill(); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return m;
}
export function buildHawk(terrain, physics, traffic, scene) {
  const g = new THREE.Group(), pos = [], ix = [], H = (x, z) => terrain.heightAt(x, z) + .018, M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...o });
  const quad = (x0, x1, z0, z1) => { const m = Math.ceil((x1 - x0) / .5); for (let i = 0; i <= m; i++) { const x = x0 + (x1 - x0) * i / m, n = pos.length / 3; pos.push(x, H(x, z0), z0, x, H(x, z1), z1); if (i) ix.push(n - 2, n - 1, n, n, n - 1, n + 1); } };
  for (const z of BARS) quad(TOP[0] + .2, TOP[1] + .3, z - .21, z + .21); quad(420.75, 421.35, -512.9, -505.8); quad(403.1, 403.7, -500.9, -490.6);
  // white teeth on the slopes, pointing at the crossing
  for (const [x, d, L] of [[418, -1, [-511.6, -510.2, -508.2, -506.8]], [406, 1, [-499.6, -497.8, -495.4, -493.4]]]) for (const z of L) { const n = pos.length / 3; pos.push(x, H(x, z - .4), z - .4, x, H(x, z + .4), z + .4, x + d * 1.75, H(x + d * 1.75, z), z); ix.push(...(d < 0 ? [n, n + 2, n + 1] : [n, n + 1, n + 2])); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(ix); geo.computeVertexNormals(); const paint = new THREE.Mesh(geo, M(0xe4e4de, { roughness: .8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); paint.receiveShadow = true; g.add(paint);
  const steel = M(0x8d9296, { metalness: .7 }), shell = M(0x141618), red = [0, 1].map(() => M(0x300505, { emissive: 0xff2010 })), yellow = M(0x302305, { emissive: 0xffb010 }), face = M(0xffffff, { map: plate() });
  // pole, arm over the lanes, two heads with two red lamps over a yellow one, and the sign between them
  for (const [px, pz, d, lanes, look] of [[407.3, -516.9, 1, [-511, -507.6], 1], [415.5, -487.6, -1, [-493.4, -498.4], -1]]) {
    const y = terrain.heightAt(px, pz), add = (geo, m, x, h, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y + h, z); o.castShadow = true; g.add(o); return o; }, end = lanes[1] + d * .9, len = Math.abs(end - pz);
    add(new THREE.CylinderGeometry(.1, .16, 6.9, 14), steel, px, 3.45, pz); add(new THREE.CylinderGeometry(.24, .26, .14, 14), steel, px, .07, pz); const arm = add(new THREE.CylinderGeometry(.055, .1, len, 12), steel, px, 6.5, (pz + end) / 2); arm.rotation.x = d * Math.PI / 2;
    for (const z of lanes) { add(new THREE.BoxGeometry(.24, .5, 1), shell, px + look * .16, 6.62, z); add(new THREE.BoxGeometry(.24, .5, .5), shell, px + look * .16, 6.14, z); for (const [m, o, h] of [[red[0], -.24, 6.62], [red[1], .24, 6.62], [yellow, 0, 6.14]]) { const l = add(new THREE.SphereGeometry(.16, 16, 10), m, px + look * .28, h, z + o); l.scale.x = .45; l.castShadow = false; } }
    const mid = (lanes[0] + lanes[1]) / 2, s = add(new THREE.PlaneGeometry(.75, .94), face, px + look * .1, 6.35, mid); s.rotation.y = look * Math.PI / 2; add(new THREE.BoxGeometry(.03, .96, .77), steel, px + look * .07, 6.35, mid);
    physics.world.createCollider(RAPIER.ColliderDesc.cylinder(3.45, .16).setTranslation(px, y + 3.45, pz));
  }
  let was = ''; g.userData.update = () => { const s = traffic.holmes, u = s.u, on = u >= 0 && u < END, f = traffic.clock % 1 < .5, y = on && (u < FLASH ? f : u < YELLOW), r = on && u >= YELLOW && (u < COUNT ? [1, 1] : [f, !f]) || [0, 0], k = [y, ...r].map(Number).join(''); if (k === was) return; was = k; yellow.emissiveIntensity = y ? 2.4 : .03; red.forEach((m, i) => { m.emissiveIntensity = r[i] ? 3 : .03; }); }; g.userData.update(); scene.add(g); return g;
}
