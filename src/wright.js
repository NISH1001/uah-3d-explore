// John Wright Drive between the parking garage and the fitness center, as the 2024 lidar shows it: 13.4 metres from kerb to kerb, one wide lane each way,
// yellow lines in the middle, and two crosswalks: from the garage's footpath over to the fitness center, and by Charger Village, each with a sign and a stop line on either side.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { addTurnLane } from './turnlanes.js';
const ROAD = 1494754088, END = -220, WIDE = 13.4, OFF = 4.25, MID0 = 552.1, MID1 = 556.2, MIDS = [[-369, -299], [-290, -265.4], [-254.5, -226]], LEFT0 = 552.87, LEFT1 = 556.4, LEFT = [-474, -446], X0 = 547.75, X1 = 560.75, WALKS = [{ z0: -376, z1: -373.4, n: 11, w: .24, lines: true }, { z0: -261.3, z1: -258.6, n: 11, w: .33 }];
// Before the ground is painted: the street comes in two parts, the wide one and the rest, with a taper between them.
export function newWright(world) {
  const r = world.roads.find(q => q.id === ROAD); if (!r) return; const i = r.pts.findIndex(p => Math.abs(p[1] - END) < .6); if (i < 1) return;
  { const up = (x, a, b) => [[x, a], [x, b]], a = MIDS[0][0], b = MIDS.at(-1)[1]; addTurnLane(world, up(MID0, a, b), up(MID1, a, b)); addTurnLane(world, up(LEFT0, ...LEFT), up(LEFT1, ...LEFT), [0, -1]); }      // the middle lane, and the one for turning left at the lights
  const far = r.pts.slice(i).map(p => [...p]); r.pts = r.pts.slice(0, i + 1); world.roads.push({ ...r, id: -950, w: WIDE, off: OFF, pts: far }); const [x, z] = r.pts[i], h = WIDE / 2, k = r.w / 2;
  world.tarmac = [...(world.tarmac || []), { pts: [[x - h, z], [x + h, z], [x + k + .4, z + 25], [x - k + .4, z + 25]] }];
  world.paved = [...(world.paved || []), { pts: [[560.9, -261.6], [567.2, -261.6], [567.2, -258.3], [560.9, -258.3]] }, { pts: [[545.5, -261.6], [547.4, -261.6], [547.4, -258.3], [545.5, -258.3]] }];
}
function face() {
  const c = document.createElement('canvas'); c.width = 384; c.height = 576; const q = c.getContext('2d'), t = (s, y, px, color = '#111') => { q.fillStyle = color; q.font = `700 ${px}px "Arial Narrow", Arial, sans-serif`; q.fillText(s, 192, y, 340); }; q.textAlign = 'center';
  q.fillStyle = '#f5f5f1'; q.fillRect(0, 0, 384, 576); q.fillStyle = '#c9e02c'; q.fillRect(0, 0, 384, 104); q.strokeStyle = '#111'; q.lineWidth = 8; q.beginPath(); q.roundRect(10, 10, 364, 556, 20); q.stroke(); q.fillStyle = '#111'; q.fillRect(10, 100, 364, 6); t('STATE LAW', 78, 62);
  q.fillStyle = '#b5121b'; q.beginPath(); for (let i = 0; i < 8; i++) q.lineTo(192 + 84 * Math.cos((i + .5) * Math.PI / 4), 200 + 84 * Math.sin((i + .5) * Math.PI / 4)); q.closePath(); q.fill(); q.strokeStyle = '#fff'; q.lineWidth = 6; q.beginPath(); for (let i = 0; i < 8; i++) q.lineTo(192 + 75 * Math.cos((i + .5) * Math.PI / 4), 200 + 75 * Math.sin((i + .5) * Math.PI / 4)); q.closePath(); q.stroke(); t('STOP', 221, 58, '#fff'); t('HERE FOR', 338, 50);
  // somebody walking
  q.save(); q.translate(192, 424); q.scale(1.18, 1.18); q.strokeStyle = q.fillStyle = '#111'; q.lineCap = q.lineJoin = 'round'; q.beginPath(); q.arc(6, -46, 10, 0, 7); q.fill(); const l = (w, ...p) => { q.lineWidth = w; q.beginPath(); p.forEach(([a, b], i) => i ? q.lineTo(a, b) : q.moveTo(a, b)); q.stroke(); }; l(17, [3, -22], [0, 4]); l(9, [1, 6], [-9, 24], [-21, 42]); l(9, [1, 6], [15, 22], [17, 42]); l(8, [3, -25], [-15, -10], [-19, 5]); l(8, [4, -25], [18, -9], [28, -3]); q.restore();
  t('IN CROSSWALK', 536, 44); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return m;
}
// The paint and the signs.
export function buildWright(terrain, physics) {
  const g = new THREE.Group(), pos = [], col = [], idx = [], white = [.66, .66, .62], yellow = [.62, .42, .07]; g.name = 'John Wright Drive';
  const strip = (x0, z0, x1, z1, w, c = white) => { const l = Math.hypot(x1 - x0, z1 - z0), a = (x1 - x0) / l, b = (z1 - z0) / l, m = Math.ceil(l / .9); for (let i = 0; i <= m; i++) { const X = x0 + (x1 - x0) * i / m, Z = z0 + (z1 - z0) * i / m, n = pos.length / 3; for (const s of [1, -1]) { const u = X + b * w * s, v = Z - a * w * s; pos.push(u, terrain.heightAt(u, v) + .016, v); col.push(...c); } if (i) idx.push(n - 2, n, n - 1, n - 1, n, n + 1); } };
  // the middle: a double line towards Holmes Avenue; past the garage two lines with a strip between them
  for (const o of [0, .32]) strip(552.55 + o, -474, 552.55 + o, -381, .055, yellow); strip(LEFT1, LEFT[0], LEFT1, LEFT[1], .06); strip(561.4, -474, 561.4, -430, .06);
  for (const [a, b] of MIDS) for (const x of [MID0, MID1]) strip(x, a, x, b, .055, yellow);
  for (const { z0, z1, n, w, lines } of WALKS) { if (lines) for (const z of [z0, z1]) strip(X0, z, X1, z, .12); for (let i = 0; i < n; i++) { const x = X0 + (X1 - X0) * (i + .5) / n; strip(x, z0, x, z1, w); } strip(X0, z0 - 3.4, 551.9, z0 - 3.4, .22); strip(556.5, z1 + 3.4, X1, z1 + 3.4, .22); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.setIndex(idx); o.computeVertexNormals();
  const paint = new THREE.Mesh(o, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); paint.receiveShadow = true; g.add(paint);
  // a sign on the right of each lane, facing whoever comes
  const steel = new THREE.MeshStandardMaterial({ color: 0x8d9296, roughness: .45, metalness: .7 }), board = new THREE.MeshStandardMaterial({ map: face(), roughness: .5 });
  for (const [x, z, h] of WALKS.flatMap(c => [[546.75, c.z0 - 3.6, Math.PI], [561.85, c.z1 + 3.6, 0]])) { const s = new THREE.Group(), y = terrain.heightAt(x, z), add = (geo, m, a, b, c) => { const e = new THREE.Mesh(geo, m); e.position.set(a, b, c); e.castShadow = true; s.add(e); }; add(new THREE.BoxGeometry(.05, 3.05, .05), steel, 0, 1.5, 0); add(new THREE.BoxGeometry(.61, .915, .006), steel, 0, 2.55, .03); add(new THREE.PlaneGeometry(.61, .915), board, 0, 2.55, .0345); s.position.set(x, y, z); s.rotation.y = h; g.add(s); physics.world.createCollider(RAPIER.ColliderDesc.cylinder(1.5, .05).setTranslation(x, y + 1.5, z)); }
  return g;
}
