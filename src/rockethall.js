import RAPIER from '@dimforge/rapier3d-compat';
import { hour } from './fitlight.js';
import * as THREE from 'three';
import { hole } from './outlook.js';
import { at, back, inDavidson, inHall, inLobby, BAYS, NORTH, PASS, FLOOR, LEN, TURN, T0, T1 } from './davidson.js';

// The tour of the Rocket Center: stops with a short plaque each, and the inside of the Davidson Center, which src/saturnhall.js brings when one comes near.
// The words are our own; the facts are from NASA's histories, the museum and the National Air and Space Museum. What no source shows is not claimed.
const H = (name, s, t, ls, lt, y, text) => ({ name, p: at(s, t), to: at(ls, lt), y, text }), O = (name, x, z, tx, tz, y, text) => ({ name, p: [x, z], to: [tx, tz], y, text });
export const STOPS = [
  O('Saturn V, standing', -1072, 1330, -1091, 1342, 7, ['A full-size model, 363 feet tall, put up in 1999. It can be seen from far across the city.', 'The real one, never flown, lies in the hall next to it.']),
  H('Under the F-1 engines', 142.6, 17.6, 132, 15.7, 11.2, ['Five F-1 engines lifted the Moon rocket. Each is almost 19 feet long and pushed with about 1.5 million pounds.', 'Together they burned some 13 tons of kerosene and liquid oxygen a second, for about two and a half minutes. No single-chamber liquid engine that flew has been stronger.']),
  H('First stage, S-IC', 116.4, 8, 116.4, 15.7, 10.4, ['138 feet long and 33 feet across. The front tank held liquid oxygen, the rear one kerosene.', 'This rocket is SA-500D. It never flew: in 1966 and 1967 it was shaken in a test stand here in Huntsville to learn how a Saturn V would bend and swing in flight. It is a National Historic Landmark.']),
  H('Second stage, S-II', 79.4, 8, 79.4, 15.7, 10.4, ['Five J-2 engines burning liquid hydrogen and liquid oxygen, for about six minutes.', 'Its two tanks share one insulated wall between them, which saved tons of weight: on one side of it hydrogen at 423 degrees below zero Fahrenheit, on the other oxygen, much warmer.']),
  H('Third stage, S-IVB', 60.6, 22.2, 57, 15.7, 10.4, ['One J-2, which could be started twice: first to reach orbit, then to leave it for the Moon.', 'The silver balls round the engine held helium under pressure. The Skylab space station was made from a stage like this one.']),
  H('Instrument unit', 41.2, 8.6, 40.5, 15.7, 10.4, ['The brain of the rocket: a ring 3 feet high and almost 22 feet across, with the computer and the gyroscopes that steered all three stages. It was built in Huntsville.', 'The computer was made of three equal parts that voted, so that one could fail.']),
  H('Apollo spacecraft and escape tower', 21.6, 8.6, 19, 15.7, 10.4, ['The capsule at the tip is a test article, BP-23. It flew twice, in 1964 and 1965, to try out the escape rocket in front of it.', 'Had a launch gone wrong, that rocket would have pulled the crew away in seconds.']),
  H('Swing arm and white room', 30, 7.2, 30, 4.3, 10.4, ['A bridge like this led from the launch tower to the rocket high above the ground, and swung away for the launch.', 'The small white room at the end kept dust out while the crew climbed in.']),
  H('Mobile Quarantine Facility', 66.4, 22.5, 68, 25.6, 10.4, ['After the first landings nobody could be sure that the Moon held no germs. So the crews came home in a sealed trailer like this.', 'This one carried the crew of Apollo 12 in November 1969.']),
  H('Lunar module and rover', 50.6, 20.6, 52, 25.4, 10.4, ['The lander was made to fly only where there is no air, so it needed no smooth shape. Its lower half stayed on the Moon.', 'The rover was developed under the Marshall Space Flight Center in Huntsville and driven on Apollo 15, 16 and 17.']),
  H('Apollo 16 command module', 9.6, 16.8, 8.2, 22.2, 10.4, ['Casper: the real capsule that took John Young, Ken Mattingly and Charles Duke to the Moon and back in April 1972.', 'Its brown skin was scorched on the way down through the air, at some 25,000 miles an hour. One of the parachutes hangs above.']),
  O('Saturn I', -962, 1388.5, -951, 1378, 9, ['The first big Saturn. Its lower stage is a bundle: eight tubes as wide as a Redstone round one as wide as a Jupiter.', 'Ten were launched from 1961 to 1965, and all ten flew well.']),
  O('Redstone and her daughters', -943.5, 1413, -950, 1419.5, 9, ['The Army’s Redstone was built up here in the 1950s. From it came the Jupiter-C, which in January 1958 put up Explorer 1, the first American satellite, and the Mercury-Redstone, which in May 1961 carried Alan Shepard, the first American in space.', 'The Jupiter and the Juno II are the fatter two. A Juno II sent Pioneer 4 past the Moon in 1959.']),
  O('Space Launch System', -940.5, 1455.5, -931.8, 1462.2, 9, ['A piece of a test version of the core stage of NASA’s present Moon rocket, set on its edge: here sit the four engines.', 'The Space Launch System first flew in November 2022.']),
  O('Shuttle Pathfinder', -836, 1398, -808, 1378, 9, ['Pathfinder was built in 1977 of steel and wood, as heavy and as large as an orbiter, to practise lifting and moving one.', 'It rests on a tank and two boosters. The whole stack was restored by 2024.']),
];
export const HALL_PLACES = STOPS.map(s => [`Rocket Center tour: ${s.name}`, ...s.p, ...s.to]);
export const hallSpot = (x, z) => STOPS.some(s => s.p[0] === x && s.p[1] === z) && (inHall(x, z) || inLobby(x, z));

// The way in and out for whoever is led there: by the glass doors at the north side or by the red ones at the east end. Undefined if neither end is in the hall.
const GATES = [[at(82.1, 4), at(82.1, -1.2)], [at(LEN - 2, 12.6), at(LEN + 4, 12.6)]];
export function hallPlan(guide, P, b) {
  const B = { x: b[0], z: b[1], tight: true }, ia = inDavidson(P), ib = inHall(...b) || inLobby(...b); if (!ia && !ib) return undefined; if (ia && ib) return guide.round(P, B, 30000);
  const near = ia ? B : P, ways = GATES.slice().sort((p, q) => Math.hypot(p[1][0] - near.x, p[1][1] - near.z) - Math.hypot(q[1][0] - near.x, q[1][1] - near.z)); for (const [i, o] of ways) { const I = { x: i[0], z: i[1], tight: true }, Q = { x: o[0], z: o[1], tight: true }, r = guide.round(ia ? P : I, ia ? I : B, 30000), w = r && (ia ? guide.outdoors(o, b) : guide.outdoors([P.x, P.z], o)); if (w) return ia ? [...r, Q, ...w] : [...w, Q, I, ...r]; } return null;
}

// For src/outlook.js: the openings of the hall. Its two western windows are behind black curtains; from inside, the campus is drawn only where one of these shows it.
export function hallHouse(room) {
  const V = (s, h, t) => { const [x, z] = at(s, t); return new THREE.Vector3(x, FLOOR + h, z); }, n = (a, b, y0, y1) => hole([V(a - .2, y0, T0), V(b + .2, y0, T0), V(b + .2, y1, T0), V(a - .2, y1, T0)]), e = (a, b, y0, y1) => hole([V(LEN, y0, a - .2), V(LEN, y0, b + .2), V(LEN, y1, b + .2), V(LEN, y1, a - .2)]);
  return { holes: [...BAYS.slice(2).map(([a, b]) => n(a, b, 2.7, 15.4)), n(NORTH.s - NORTH.w / 2, NORTH.s + NORTH.w / 2, -.2, NORTH.h + .2), e(7.3, 25.1, -.2, 15.4), e(PASS.t - PASS.w / 2, PASS.t + PASS.w / 2, -.2, PASS.h + .2)], own: [],
    inside: p => { if (room.state !== 2 || !room.hall.all.visible || p.y < FLOOR || p.y > FLOOR + 18.5) return false; const [s, t] = back(p.x, p.z); return s > .6 && s < LEN - .6 && t > T0 + .8 && t < T1 - .8; },
    home: s => { const [x, z] = back(s.center.x, s.center.z), a = Math.max(-1 - x, 0, x - LEN - 1), b = Math.max(T0 - 1 - z, 0, z - T1 - 1), c = Math.max(FLOOR - 1 - s.center.y, 0, s.center.y - FLOOR - 21); return a * a + b * b + c * c <= s.radius * s.radius; } };
}

const line = t => { const e = document.createElement('p'); e.textContent = t; return e; };
export class RocketHall {
  constructor(o) {      // scene, renderer, camera, player, physics, pane, touch, acts, guide
    Object.assign(this, o); const far = this.pane.mat, near = far.clone(); Object.assign(near, { transparent: true, opacity: .5, depthWrite: false }); this.glass = [far, near]; this.state = 0;
    this.acts.add(p => this.plaque(p));
  }
  // how far the nearest wall of the hall is
  gap(p) { const [s, t] = back(p.x, p.z); return Math.hypot(Math.max(0, -s, s - LEN - 45), Math.max(0, T0 - t, t - T1)); }
  async fetch() {
    this.state = 1; try {
      const { build } = await import('./saturnhall.js'), rest = () => new Promise(r => { const c = new MessageChannel(); requestAnimationFrame(() => { c.port1.onmessage = r; c.port2.postMessage(0); }); }); const hall = this.hall = await build(rest, this.touch);
      const R = RAPIER, w = this.physics.world, half = TURN / 2, q = a => ({ x: 0, y: Math.sin(half + a / 2), z: 0, w: Math.cos(half + a / 2) }); for (const b of hall.solid) { const [x, z] = at(b.x, b.z), y = FLOOR + (b.y || 0) + b.h / 2; w.createCollider((b.r ? R.ColliderDesc.cylinder(b.h / 2, b.r) : R.ColliderDesc.cuboid(b.w / 2, b.h / 2, b.d / 2).setRotation(q(b.turn))).setTranslation(x, y, z).setFriction(.8)); }
      w.updateSceneQueries?.(); this.guide.cells = null; hall.all.visible = false; hall.all.still_ = true; hall.all.traverse(o => { o.indoor_ = true; }); this.scene.add(hall.all); this.state = 2;
    } catch (e) { console.warn('The hall did not load', e); this.state = 0; this.wait = 20; }
  }
  before(dt, time) {
    const e = this.camera.position, d = this.gap(e), high = e.y > 60; if (this.wait > 0) this.wait -= dt; if (!this.state && d < (this.touch ? 70 : 110) && !high && !(this.wait > 0)) this.fetch(); if (this.state < 2) return;
    const { all, glare } = this.hall, on = !high && d < (all.visible ? 1.06 : 1) * (this.touch ? 40 : 62), inside = on && inDavidson(e); if (all.visible !== on) { all.visible = on; for (const m of this.pane.mesh) m.material = this.glass[on ? 1 : 0]; } if (!on) return;
    for (const m of this.pane.mesh) m.visible = !inside; glare.visible = inside; { const [s, t] = back(e.x, e.z); this.hall.eye.set(s, e.y - FLOOR, t); } hour(time, this.renderer.toneMappingExposure);
  }
  // Reading a plaque, and going on to the next.
  plaque(P) {
    let i = -1, m = 3.4; STOPS.forEach((s, k) => { const d = Math.hypot(s.p[0] - P.x, s.p[1] - P.z); if (d < m) { m = d; i = k; } }); if (i < 0) return null; const s = STOPS[i], go = k => ({ label: `${k === i + 1 ? 'On to' : 'Walk to'}: ${STOPS[k].name}`, run: () => this.lead(k) }), dx = s.to[0] - P.x, dz = s.to[1] - P.z, l = Math.hypot(dx, dz) || 1, k = Math.min(l, 1.8);
    return { title: s.name, hint: `read about: ${s.name}`, at: { x: P.x + dx / l * k, y: P.y + 1.1, z: P.z + dz / l * k }, r: .4, info: () => s.text.map(line), actions: [...(i + 1 < STOPS.length ? [go(i + 1)] : []), { label: 'All stops of the tour', more: () => ({ title: 'Rocket Center tour', info: null, actions: STOPS.map((_, k) => ({ label: `${k + 1}. ${STOPS[k].name}`, run: () => this.lead(k) })) }) }, { label: 'Look around on my own', run: () => {} }] };
  }
  lead(k) { const s = STOPS[k], t = this.guide.places.find(p => p.x === s.p[0] && p.z === s.p[1]); if (t && !this.guide.walk(t)) this.guide.jump(t); }
}
