import RAPIER from '@dimforge/rapier3d-compat';
import { hour } from '../campus/fitlight.js';
import * as THREE from 'three';
import { hole } from '../campus/outlook.js';
import * as F from './museum.js';
import { RAISE, GATES, PORCH, SOUTH, park, askew, DINER_GLASS, SIMS_GLASS, CORNER_GLASS, LOBBY_GLASS } from './museumrooms.js';
import { inLower, inUpper, onTerrace, YARDDOOR, EAST_, DOWN, SUIT, stairY, WIN, EASTDOOR, C, RD, WA, WB, P0, P1, LOW, arc } from './lobbyplan.js';
import { SuitPhoto } from './suitphoto.js';
import { TimeDoors } from './timedoors.js';
import { MuseumDoors, DAVIDSON } from './museumdoors.js';
import { lead, low, COURT, PUBLIC } from './centerways.js';
import { inFence } from './courtyard.js';
import { parkWords } from './parkwords.js';
import { BendMirror } from './bendmirror.js';
import { at, back, davidsonY, inDavidson, inHall, inLobby, BAYS, NORTH, PASS, FLOOR, LEN, TURN, T0, T1, U, N } from './davidson.js';
import { drop } from '../../core/regions.js';
import { UNITS, needs } from './museumstate.js';
import { MB, lit, make } from './museumhall.js';
import { LunaGate } from './lunagate.js';

// The tour of the Rocket Center: stops with a short plaque each, and the insides of the Davidson Center and of the front of the main building, which src/places/rocket-center/saturnhall.js and src/places/rocket-center/museumhall.js bring when one comes near.
// The words are our own; the facts are from NASA's histories, the museum and the National Air and Space Museum. What no source shows is not claimed.
const H = (name, s, t, ls, lt, y, text) => ({ name, p: at(s, t), to: at(ls, lt), y, text }), O = (name, x, z, tx, tz, y, text) => ({ name, p: [x, z], to: [tx, tz], y, text });
const E = (name, a, b, la, lb, y, text) => ({ name, p: F.at(a, b), to: F.at(la, lb), y, text });
export const STOPS = [
  E('Main entrance', 21.8, 14.6, 6, 14.6, 11, ['The museum opened here in 1970. Walk through the shop and up the wide steps to the tickets. The way on is at the left of the counter: through the blue tunnel to the media zone, then Mars, the weather and the large hall in the middle.', 'From there the walkway beside it leads past the simulators to the glass doors of the Rocket Park, and to the Saturn V.']),
  E('Media zone, Space Craze', -41.4, 45, -46, 42.6, 10.4, ['Long before anyone flew there, space was in toys, books, comics and films. This room shows how people played with the idea at home.']),
  E('InSight', -46.85, 62.6, -50.75, 62.4, 10.4, ['A lander, not a rover: it stood still and listened. It set down in November 2018 and lowered the white dome to the ground, an instrument that felt more than 1,300 marsquakes.', 'Dust on its round solar wings ended the mission in December 2022. The machines in this gallery are full-size models.']),
  E('Ingenuity', -46.85, 60.0, -52.05, 59.9, 11.4, ['On 19 April 2021 this small helicopter made the first powered flight on another planet. It weighed 4 pounds; its rotors are 4 feet across, for the air there is only about one hundredth as dense as ours.', 'Five flights were planned. It made 72, the last in January 2024.']),
  E('Curiosity', -46.85, 57.4, -50.85, 57.7, 10.6, ['As big as a small car, about 2,000 pounds. It landed in Gale crater in August 2012, let down on cables from a hovering rocket stage.', 'The drum at the back makes electricity from the heat of plutonium, so it needs no sun. It found that a lake there once had what simple life needs.']),
  E('Spirit and Opportunity', -46.85, 54.0, -50.25, 53.9, 10.4, ['Twins that landed on opposite sides of Mars in January 2004, each meant to last 90 days.', 'Spirit worked until 2010. Opportunity went on until 2018 and drove more than 28 miles, farther than anything on wheels away from Earth.']),
  E('Sojourner', -46.85, 50.8, -50.25, 50.6, 10.4, ['The first wheels on Mars. It rolled down from the Pathfinder lander in July 1997 and weighed 23 pounds.', 'Meant to work for a week, it worked for almost twelve, and never went far from its lander.']),
  E('How We Know the Weather', -40.6, 70, -44.6, 70.6, 10.8, ['A radar sends out short pulses and listens for what rain, hail and snow throw back. From the change in tone it also reads how fast the drops move, and so sees a storm begin to turn.']),
  E('Dare to Explore, the middle hall', -25.6, 52.6, -24.6, 57.3, 10, ['The large hall in the middle shows what flies now and what comes next. The tall orange and white model is the Space Launch System at one tenth of its size: the real one stands 322 feet high.', 'The other rooms open all round. The steps lead up to them.']),
  E('Cupola', -24.9, 42.5, -24.9, 39.4, 10.6, ['The bay window of the International Space Station: six windows round a seventh, almost 32 inches across. A shuttle crew brought the real one up in February 2010.', 'From there the crew watches the Earth and guides the robot arm.']),
  E('Able and Baker, Primate Pioneers', -24.4, 72.8, -27, 74.7, 10.4, ['On 28 May 1959 a Jupiter missile carried two monkeys, Able and Baker, some 300 miles up, and both came back alive. The missile was developed here in Huntsville.', 'Miss Baker later lived at this museum until 1984. Her grave is by the main entrance.']),
  E('Simulators', 8, 85, ...askew(-5.2, -.9), 10.8, ['Machines to climb into. The cabin turns its riders over; the three rings, one within another, turn about three axes at once, much like a trainer the Mercury astronauts used in 1960.', 'Under the banner straight on lies the exit hall: on its right the glass doors to the Rocket Park, on its left the diving tank with its round windows. The gate left of the banner leads to the mission center.']),
  E('Science on Orbit', ...askew(7.2, 9), ...askew(14, 9), 11.05, ['Modelled on the control room at the Marshall Space Flight Center, a few miles from here. Since 2001 its teams have worked day and night with the crews on the science aboard the space station.']),
  E('Underwater Astronaut Trainer', ...askew(9.4, 14.6), ...askew(8.4, 20), 11.2, ['A tank 24 feet deep and 30 feet across: the water stands far above your head, and one looks in through round windows. A diver who neither sinks nor rises feels almost weightless, which is how astronauts practise their work outside.']),
  E('Inside the station', ...askew(15.9, 13.9), ...askew(23, 14), 10.9, ['Up the ramp and through the striped arch into the first cabin, on into the room under the cupola, and there to the right through a laboratory with its walls full of drawers and racks. Behind it, on the left, the walkway leads on.', 'In orbit there is no floor. The signs say which way to float.']),
  E('Space station modules', ...askew(45, 26.2), ...askew(46, 13), 11.2, ['Mock-ups in full size, on which the crews of Space Camp train; visitors look on from the walkway. Zarya was the first piece of the station, launched in November 1998.', 'Kibo is the laboratory of Japan, the largest of the station’s single modules. It came up in 2008 and 2009.']),
  O('Saturn V, standing', -1072, 1330, -1091, 1342, 7, ['A full-size model, 363 feet tall, put up in 1999. It can be seen from far across the city.', 'The real one, never flown, lies in the hall next to it.']),
  H('Under the F-1 engines', 142.6, 17.6, 132, 15.7, 11.2, ['Five F-1 engines lifted the Moon rocket. Each is almost 19 feet long and pushed with about 1.5 million pounds.', 'Together they burned some 13 tons of kerosene and liquid oxygen a second, for about two and a half minutes. No single-chamber liquid engine that flew has been stronger.']),
  H('First stage, S-IC', 116.4, 13.4, 116.4, 15.7, 10.4, ['138 feet long and 33 feet across. The front tank held liquid oxygen, the rear one kerosene.', 'This rocket is SA-500D. It never flew: in 1966 and 1967 it was shaken in a test stand here in Huntsville to learn how a Saturn V would bend and swing in flight. It is a National Historic Landmark.']),
  H('Second stage, S-II', 82.6, 13, 80, 15.7, 10.4, ['Five J-2 engines burning liquid hydrogen and liquid oxygen, for about six minutes.', 'Its two tanks share one insulated wall between them, which saved tons of weight: on one side of it hydrogen at 423 degrees below zero Fahrenheit, on the other oxygen, much warmer.']),
  H('Third stage, S-IVB', 60.6, 22.2, 57, 15.7, 10.4, ['One J-2, which could be started twice: first to reach orbit, then to leave it for the Moon.', 'The silver balls round the engine held helium under pressure. The Skylab space station was made from a stage like this one.']),
  H('Instrument unit', 74.4, 9.6, 71, 7.2, 10.4, ['The brain of the rocket: a ring 3 feet high and almost 22 feet across, with the computer and the gyroscopes that steered all three stages. It was built in Huntsville.', 'The computer was made of three equal parts that voted, so that one could fail.']),
  H('Swing arm and white room', 34, 7.2, 34, 4.3, 10.4, ['A bridge like this led from the launch tower to the rocket high above the ground, and swung away for the launch.', 'The small white room at the end kept dust out while the crew climbed in.']),
  H('Apollo spacecraft and escape tower', 21.6, 8.6, 19, 15.7, 10.4, ['The capsule at the tip is a test article, BP-23. It flew twice, in 1964 and 1965, to try out the escape rocket in front of it.', 'Had a launch gone wrong, that rocket would have pulled the crew away in seconds.']),
  H('Lunar module and rover', 10.5, 11, 5.8, 7.6, 10.4, ['The lander was made to fly only where there is no air, so it needed no smooth shape. Its lower half stayed on the Moon.', 'The rover was developed under the Marshall Space Flight Center in Huntsville and driven on Apollo 15, 16 and 17.']),
  H('Apollo 16 command module', 9.6, 16.8, 8.2, 22.2, 10.4, ['Casper: the real capsule that took John Young, Ken Mattingly and Charles Duke to the Moon and back in April 1972.', 'Its brown skin was scorched on the way down through the air, at some 25,000 miles an hour. One of the parachutes hangs above.']),
  H('Mobile Quarantine Facility', 40.9, 21.1, 42.6, 24.7, 10.4, ['After the first landings nobody could be sure that the Moon held no germs. So the crews came home in a sealed trailer like this.', 'This one carried the crew of Apollo 12 in November 1969.']),
  O('Saturn I', -962, 1388.5, -951, 1378, 9, ['The first big Saturn. Its lower stage is a bundle: eight tubes as wide as a Redstone round one as wide as a Jupiter.', 'Ten were launched from 1961 to 1965, and all ten flew well.']),
  O('Redstone and her daughters', -943.5, 1413, -950, 1419.5, 9, ['The Army’s Redstone was built up here in the 1950s. From it came the Jupiter-C, which in January 1958 put up Explorer 1, the first American satellite, and the Mercury-Redstone, which in May 1961 carried Alan Shepard, the first American in space.', 'The Jupiter and the Juno II are the fatter two. A Juno II sent Pioneer 4 past the Moon in 1959.']),
  O('Space Launch System', -940.5, 1455.5, -931.8, 1462.2, 9, ['A piece of a test version of the core stage of NASA’s present Moon rocket, set on its edge: here sit the four engines.', 'The Space Launch System first flew in November 2022.']),
  O('Shuttle Pathfinder', -836, 1398, -808, 1378, 9, ['Pathfinder was built in 1977 of steel and wood, as heavy and as large as an orbiter, to practise lifting and moving one.', 'It rests on a tank and two boosters. The whole stack was restored by 2024.']),
];
export const HALL_PLACES = STOPS.map(s => [`Rocket Center tour: ${s.name}`, ...s.p, ...s.to]);
export const PLACES_IN = [['Rocket Center tickets', ...F.at(-24, 10.6), ...F.at(-30, 10.6)], ['Rocket Center shop', ...F.at(17, 14.6), ...F.at(6, 11)], ...[['Mars gallery', -46.4, 60.4, -50.6, 57.4], ['middle hall, Dare to Explore', -6, 50, -20, 52], ['walkway beside the hall', 1.5, 40, 1.5, 60], ['media zone (Space Craze)', -40, 45, -47, 42], ['spacesuits', -34.6, 50.8, -36.7, 50.8], ['kids’ play area', 4.7, 40, 7.4, 37], ['weather exhibit', -38.2, 69, -45.5, 71.2], ['Spark!Lab', 5.4, 55.8, 10, 55.8], ['HyperShip', 2.4, 71, 6, 73], ['simulators', 2.4, 79.4, 9, 86], ['mission center', 24.4, 92, ...askew(14, 9.6)], ['dining room (Galaxy Grill)', ...askew(-5.4, 38), ...askew(-10, 50)], ['Planetarium lobby', 26.4, 44, 34, 46], ['Planetarium dome', 38.2, 46.6, 49, 46.6], ['Discovery Theater', -24.6, 33.6, -15.4, 28.6], ['south doors of the middle hall', -21.25, 72.6, -21.25, 82]].map(([n, a, b, c, d]) => [`Rocket Center ${n}`, ...F.at(a, b), ...F.at(c, d)])];
PLACES_IN.push(['Davidson Center lobby', -1088, 1371.4, -1098, 1372.6], ['Davidson Center spacesuit', SUIT.at[0] - 1.9, SUIT.at[1] + .25, ...SUIT.at], ['Davidson Center terrace', -1130, 1360.4, -1091, 1342]);
HALL_PLACES.push(...PLACES_IN);
export const centerY = (x, z) => davidsonY(x, z) ?? F.museumY(x, z), inCenter = p => inDavidson(p) || F.inside(p);
export const hallSpot = (x, z) => HALL_PLACES.some(p => p[1] === x && p[2] === z) && (inHall(x, z) || inLobby(x, z) || onTerrace(x, z) || F.inMuseum(x, z));

// The ways for whoever is led there: from house to house and through the fence. The hall has its glass doors in the north, open at times, and the lobby below with two doors to the courtyard; the main building its doors
// in front, and those to the Rocket Park. (The gate on the terrace is left out: the corner before it is too narrow for the grid of the way-finding.) Between the long hall and the lower lobby lie the curved stairs. Whoever stands in the lower lobby has a house of their own.
const PASS_ = at(LEN - 2.4, PASS.t), below = (x, z) => inLower(x, z) && stairY(x, z) === undefined, upstairs = p => p.y > 7.8 || stairY(p.x, p.z) !== undefined;
const HOUSES = [{ has: (x, z) => inHall(x, z) || (onTerrace(x, z) || inLobby(x, z)) && !below(x, z), in: p => inDavidson(p) && (inHall(p.x, p.z) || upstairs(p)) || p.y > 7.8 && onTerrace(p.x, p.z) },
  { has: below, in: p => inDavidson(p) && !inHall(p.x, p.z) && !upstairs(p) }, { has: F.inMuseum, in: F.inside }];
let LINKS; const land = q => inFence(...q) ? COURT : PUBLIC, door = (from, a, b, o) => ({ from, to: land(b), a, b, ...o });
const links = () => LINKS ||= [{ from: 0, to: 1, a: PASS_, b: DOWN.at(-1), via: DOWN.slice(0, -1) }, door(0, at(82.1, 4), at(82.1, -1.2), { timed: true }), door(1, YARDDOOR.in, YARDDOOR.out), door(1, EAST_.in, EAST_.out),
  door(2, F.at(23, F.EAST.b), F.at(31.6, F.EAST.b)), door(2, F.at(F.NORTH.a, 1.8), F.at(F.NORTH.a, -5.6)), door(2, F.at(-6.5, 74.7), F.at(-16.9, 107), { via: [F.at(-15.6, 74.7), F.at(-15.6, 81.4)] }), door(2, F.at(-21.25, 73.6), F.at(-21.25, 97)), ...GATES.map(([s, e]) => door(2, ...[-5, -.2].map(t => F.at(...park((s + e) / 2, t))))), { from: COURT, to: PUBLIC, a: [-1125.4, 1338], b: [-1127.6, 1333.8], timed: true, both: true }];
// Undefined if nothing of this lies between the two.
export function* hallPlan(guide, P, b) {
  const a = [P.x, P.z], ia = HOUSES.findIndex(h => h.in(P)), ib = HOUSES.findIndex(h => h.has(...b)), from = ia < 0 ? land(a) : ia, to = ib < 0 ? land(b) : ib; if (from === PUBLIC && to === PUBLIC) return undefined;
  return yield* lead(links(), from, to, a, b, function* (area, u, v) { return typeof area === 'number' ? yield* guide.round_({ x: u[0], z: u[1] }, { x: v[0], z: v[1], tight: true }, 30000) : area === COURT || Math.hypot(u[0] - v[0], u[1] - v[1]) < 90 ? (yield* guide.round_({ x: u[0], z: u[1] }, { x: v[0], z: v[1] }, 90000)) || (yield* guide.outdoors_(u, v)) : yield* guide.outdoors_(u, v); });      // the paths of the campus know nothing of the fence
}

// For src/places/campus/outlook.js: the openings of the hall. From inside, the campus is drawn only where one of these shows it.
function hallHouse(room) {
  const V = (s, h, t) => { const [x, z] = at(s, t); return new THREE.Vector3(x, FLOOR + h, z); }, n = (a, b, y0, y1) => hole([V(a - .2, y0, T0), V(b + .2, y0, T0), V(b + .2, y1, T0), V(a - .2, y1, T0)]), e = (a, b, y0, y1) => hole([V(LEN, y0, a - .2), V(LEN, y0, b + .2), V(LEN, y1, b + .2), V(LEN, y1, a - .2)]);
  return { holes: [...BAYS.map(([a, b]) => n(a, b, 2.7, 15.4)), n(NORTH.s - NORTH.w / 2, NORTH.s + NORTH.w / 2, -.2, NORTH.h + .2), e(7.3, 25.1, -.2, 15.4), e(PASS.t - PASS.w / 2, PASS.t + PASS.w / 2, -.2, PASS.h + .2)], own: [],
    inside: p => { if (room.state !== 2 || !room.hall.all.visible || p.y < FLOOR || p.y > FLOOR + 18.5) return false; const [s, t] = back(p.x, p.z); return s > .6 && s < LEN - .6 && t > T0 + .8 && t < T1 - .8; },
    home: s => { const [x, z] = back(s.center.x, s.center.z), a = Math.max(-1 - x, 0, x - LEN - 1), b = Math.max(T0 - 1 - z, 0, z - T1 - 1), c = Math.max(FLOOR - 1 - s.center.y, 0, s.center.y - FLOOR - 21); return a * a + b * b + c * c <= s.radius * s.radius; } };
}

// The lobby on its two floors: the panes and doors of the lower one, the round glass above, the glass to the terrace, the skylight, and the way into the hall. Through that way one sees the hall, and through the hall's own openings what lies behind it; the same the other way round.
export function centerHouses(room, front) {
  const hall = hallHouse(room), V = ([x, z], y) => new THREE.Vector3(x, y, z), q = (a, b, y0, y1, w = .2) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l * w, v = (b[1] - a[1]) / l * w, p = [a[0] - u, a[1] - v], r = [b[0] + u, b[1] + v]; return hole([V(p, y0), V(r, y0), V(r, y1), V(p, y1)]); }, row = (l, y0, y1) => l.slice(1).map((b, i) => q(l[i], b, y0, y1));
  const way = q(at(LEN, PASS.t - PASS.w / 2), at(LEN, PASS.t + PASS.w / 2), FLOOR - .2, FLOOR + PASS.h + .2), sky = hole([[-3.4, -3.4], [3.4, -3.4], [3.4, 3.4], [-3.4, 3.4]].map(([x, z]) => new THREE.Vector3(C[0] + x, 14.3, C[1] + z))), near = [[0, 0], [.12, 0], [-.12, 0], [0, .12], [0, -.12]];
  const lobby = { own: [], holes: [...row(WIN, LOW - .2, 7.9), q(EASTDOOR.a, EASTDOOR.b, LOW - .2, 8), ...row(arc(WA, WB, RD, 16), FLOOR - .1, 13.9), q(P0, P1, FLOOR - .2, 13.6), sky, way],
    inside: p => room.state === 2 && room.hall.all.visible && near.every(([x, z]) => inLower(p.x + x, p.z + z, p.y) || inUpper(p.x + x, p.z + z, p.y)),
    home: s => { const { x, y, z } = s.center, a = Math.max(-1137 - x, 0, x + 1081), b = Math.max(1356 - z, 0, z - 1404), c = Math.max(4 - y, 0, y - 18); return a * a + b * b + c * c <= s.radius * s.radius; } }, out = hall.holes.at(-1);
  out.next = lobby; out.same = way; way.next = hall; way.same = out; return [hall, lobby, frontHouse(front)];
}

// and the front of the main building: all the glass of the wing, the doors, and the foot of the stair to the restrooms
function frontHouse(room) {
  const V = (a, h, b) => { const [x, z] = F.at(a, b); return new THREE.Vector3(x, F.FLOOR + h, z); }, q = (a0, b0, a1, b1, h0, h1) => hole([V(a0, h0, b0), V(a1, h0, b1), V(a1, h1, b1), V(a0, h1, b0)]), { NORTH: n } = F;
  return { own: [], spare: room.touch ? 2 : 1, holes: [q(-.2, 0, 13.4, 0, .7, 5.9), q(13.4, 0, 27.1, 0, .7, 5.9), q(26.9, -.2, 26.9, 8.2, .5, 5.9), q(26.9, 17.4, 26.9, 25.6, .5, 5.9), q(24.3, 8.2, 26.9, 8.2, -.7, 4.8), q(24.3, 17.4, 26.9, 17.4, -.7, 4.8), q(24.3, 8.2, 24.3, 17.4, -.7, 4.8), q(0, -.2, 0, 6.9, .7, 5.9), q(n.a - n.w / 2 - .2, 0, n.a + n.w / 2 + .2, 0, -.7, n.h), q(-9, 72.9, -9, 76.5, -3.1, -.2), ...SOUTH.glass.map(([a, c, b, h0, h1], i) => q(a, b + .1, c, b + .1, i ? h0 : -.3, h1)), q(...park(3.8, PORCH.t), ...park(16.6, PORCH.t), .2, 4.4), q(-.9, 86.4, 5.6, 98, .6, 4.3), q(5.6, 98, 10, 95.7, .6, 4.3), ...SIMS_GLASS.map(([u, v, y0, y1]) => q(...v, ...u, RAISE + y0, RAISE + y1)), ...[...DINER_GLASS, ...CORNER_GLASS].map(([u, v, y0, y1]) => q(...askew(...u), ...askew(...v), RAISE + y0, RAISE + y1)), ...[[22.2, 26.4], [22.2, 29.48], [24.04, 29.48], [31.55, 35.4], [31.55, 39.3]].flatMap((c, i, l) => i ? [q(...l[i - 1], ...c, LOBBY_GLASS.foot - .1, LOBBY_GLASS.head + .2)] : [])],
    inside: p => { if (room.state !== 2 || !room.hall.all.visible || p.y > F.FLOOR + 11 || room.hall.whole?.() === false) return false;      /* a room that is not there yet hides nothing: without this the sky and the ground would be black */ const [a, b] = F.back(p.x, p.z); if (p.y < F.FLOOR - (F.onStair(a, b) ? 3.2 : .7)) return false; return F.inMuseum(p.x, p.z) && a < (b < 25 ? 26 : 92) && b > .9 && b < 78.6 + (a > -9 ? 75 : 0) && (b > 24 || p.y < F.FLOOR + 4.4); },
    home: s => { const [a, b] = F.back(s.center.x, s.center.z), i = Math.max(-54.6 - a, 0, a - 90), j = Math.max(-1 - b, 0, b - 150), k = Math.max(F.FLOOR - 2 - s.center.y, 0, s.center.y - F.FLOOR - 13); return i * i + j * j + k * k <= s.radius * s.radius; } };
}

const line = t => { const e = document.createElement('p'); e.textContent = t; return e; };
// What is inside one building: a region (src/core/regions.js), drawn only from close by, its panes clear only then.
class Inside {
  constructor(o, spec) {
    Object.assign(this, o, spec); const far = this.pane.mat, near = far.clone(); Object.assign(near, { transparent: true, opacity: spec.clear, depthWrite: false }); this.glass = [far, near]; this.cols = []; this.zones = []; this.made = 0;
    this.region = o.regions.add({ name: spec.name, inside: true, at: spec.comes, gap: p => p.y > 60 ? Infinity : this.gap(p), in: this.inside, size: () => spec.MB[+!!this.touch], load: job => this.make(job), unload: () => this.takeAway(), ready: () => this.hall?.lit?.() !== false, busy: () => this.busy() });
  }
  get state() { return this.region.state; } get fed() { return this.region.state === 2; }
  // Made and let go when src/core/regions.js says so. Its shapes are given to the graphics chip one in each picture, not all in the one in which it appears.
  async make(job) {
    const { build } = await job.wait(this.load()), hall = await build(() => job.rest(), this.touch); job.check(); this.hall = hall;
    const R = RAPIER, w = this.physics.world, half = this.turn / 2, q = a => ({ x: 0, y: Math.sin(half + a / 2), z: 0, w: Math.cos(half + a / 2) }); for (const b of hall.solid) { const top = b.h + (Math.abs((b.y || 0) - RAISE) < .03 ? 0 : b.y || 0); if (!b.tread && top > .3 && top < .62) b.h += .62 - top;      // a bench: high enough for the way-finding, which feels at half a metre, to go round it; not so a tread one is meant to step on
      const [x, z] = this.at(b.x, b.z), y = this.floor + (b.y || 0) + b.h / 2; this.cols.push(w.createCollider((b.r ? R.ColliderDesc.cylinder(b.h / 2, b.r) : R.ColliderDesc.cuboid(b.w / 2, b.h / 2, b.d / 2).setRotation(q(b.turn))).setTranslation(x, y, z).setFriction(.8))); await job.rest(); }
    w.updateSceneQueries?.(); this.guide.cells = null; hall.all.visible = false; hall.all.still_ = true; hall.all.traverse(o => { o.indoor_ = o.whole_ = true; }); this.scene.add(hall.all); this.hide?.push(hall.all);
    await job.until(() => this.hub.warm && this.made === this.zones.length); const G = new Set(), l = []; hall.all.traverse(o => { if (o.isMesh && !G.has(o.geometry)) { G.add(o.geometry); l.push(o); } }); await this.hub.settle(job, l); await job.each(l, o => this.hub.dot(o)); if (hall.lit) hall.step(this.renderer, false);      // its light is fetched at once, also when nobody is there yet (a jump)
  }
  takeAway() {
    const { hall, hub } = this; for (const c of this.cols) this.physics.world.removeCollider(c, false); this.cols = []; this.guide.cells = null; if (!hall) return; this.hall = null;
    const life = hub.visitors?.life; if (life) { for (const a of life.areas) if (a.name !== 'park' && (a.name === 'hall') === (this === hub.rooms[0])) life.letgo(a); life.list(); }
    const i = this.hide ? this.hide.indexOf(hall.all) : -1; if (i >= 0) this.hide.splice(i, 1); hall.free?.(); hub.drop(hall.all);
  }
  // Drawn, or a friend, the cat or something thrown in it: then it stays. The visitors belong to it and go with it.
  busy() { const { hub } = this, here = p => !!p && this.inside(p); return !!this.hall?.all.visible || !!hub.people?.list.some(p => here(p.pos)) || here(hub.nessa?.pos) || this.physics.items.some(i => here(i.mesh.position)); }
  // Clear panes only when all rooms behind them are made.
  whole(e) { if (!this.hall.whole) return true; const [s, t] = this.back(e.x, e.z); this.hall.eye.set(s, e.y - this.floor, t); return this.hall.whole(); }
  before(dt, time) {
    if (!this.fed) return; const e = this.camera.position, d = this.gap(e), high = e.y > 60, see = this.see[+!!this.touch];
    const { all, glare } = this.hall, near = !high && (d < (all.visible ? 1.06 : 1) * see || this.inside(e)), on = near && (all.visible || this.inside(e) || this.whole(e)), inside = on && this.inside(e); if (all.visible !== on) { all.visible = on; for (const m of this.pane.mesh) m.material = this.glass[on ? 1 : 0]; } for (const m of this.pane.shut || []) m.visible = !on; if (!on) return;
    for (const m of this.pane.mesh) m.visible = !inside; if (glare) glare.visible = inside; { const [s, t] = this.back(e.x, e.z); this.hall.eye.set(s, e.y - this.floor, t); } hour(time, this.renderer.toneMappingExposure); this.hall.step?.(this.renderer);
  }
}
export class RocketHall {
  constructor(o) {      // scene, renderer, camera, player, physics, pane, front, touch, acts, guide
    Object.assign(this, o); this.rooms = [
      new Inside(o, { name: 'Saturn hall', MB: [86, 41], load: () => import('./saturnhall.js'), at, back, floor: FLOOR, turn: TURN, inside: inDavidson, clear: .5, see: [62, 40], gap: p => { const [s, t] = back(p.x, p.z); return Math.hypot(Math.max(0, -s, s - LEN - 45), Math.max(0, T0 - t, t - T1)); } }),
      new Inside({ ...o, pane: o.front }, { name: 'museum', MB: [1, 1], load: () => import('./museumhall.js'), at: F.at, back: F.back, floor: F.FLOOR, turn: F.TURN, inside: F.inside, clear: .42, see: [42, 30], gap: p => { const [a, b] = F.back(p.x, p.z); return Math.hypot(Math.max(0, -53 - a, a - (b < 30 ? 27 : 84)), Math.max(0, -b, b - 112)); } })]; for (const r of this.rooms) r.hub = this;
    // of the museum each unit comes and goes by itself
    { const M = this.rooms[1], less = !!o.touch, at_ = p => needs(...M.back(p.x, p.z), less); for (const n of Object.keys(UNITS)) { let hall = null; o.regions.add({ name: 'museum: ' + n, within: 'museum', wants: p => p.y > 60 ? { need: 0, seen: false, far: Infinity } : at_(p)[n], size: () => MB[n][+less], ready: () => lit(hall?.units[n]), busy: () => !!hall?.all.visible && !!hall.units[n]?.all.visible,
      load: job => make(hall = M.hall, n, job, m => this.dot(m), this.renderer, less, l => this.settle(job, l)), unload: () => { const u = hall?.units[n]; if (!u) return; delete hall.units[n]; u.free(); this.drop(u.all); hall = null; } }); } }
    this.acts.add(p => this.luna?.luna?.leads ? null : this.plaque(p)); this.acts.add(() => parkWords(this.player, n => STOPS.find(s => s.name === n).text, [this.tour()])); this.photo = new SuitPhoto(o); this.doors = new TimeDoors(o); this.museumDoors = new MuseumDoors(o); this.hallDoors = new MuseumDoors({ ...o, front: o.pane }, DAVIDSON); { const T = o.player.terrain, old = T.block; T.block = (x, z) => old?.(x, z) || low(x, z); } this.acts.add(p => this.rooms[0].state === 2 ? this.photo.offer(p) : null); this.sun = o.scene.children.find(q => q.isDirectionalLight);
  }
  // The halls' programs: nobody pays for them who does not come. Within 600 m, or with the guide on its way here, a speck is made in each material, one after the other: the browser makes the
  // program beside the picture, it is only asked whether it is there, and then the speck is drawn once, one dot large, since the first drawing takes longest. The specks stay, and with them the programs.
  // The lakes leave the insides out: their mirror would need every program a second time.
  early(warm) { this.warm = warm; this.steps = 0; for (const [i, r] of this.rooms.entries()) { r.hide = warm.hide; r.zones = i ? ['museum'] : ['floor', 'rocket', 'hall', 'lobby', 'glass']; r.made = 0; } }
  // Off the chip and out of every list.
  drop(all) { this.warm?.forget(all); this.afar?.forget(all); const B = this.bend?.u; drop(all, t => { if (B && B.uProbe.value === t) B.uProbe.value = null; }); }
  async mesh() { this.kit = 0; try { this.kit = await import('./hallmesh.js'); } catch (e) { console.warn('The halls are not prepared', e); for (const r of this.rooms) r.made = r.zones.length; } }
  prepare() {
    const W = this.warm, R = this.renderer, e = this.goal || this.camera.position, G = this.guide.to, near = r => r.made < r.zones.length && (r.state > 0 || r.gap(e) < 600 || G && Number.isFinite(G.x) && r.gap(G) < 200); this.steps++; if (W.busy && !this.now && !this.rooms.some(r => r.gap(e) < 90)) return;      // the first view of the campus goes before
    if (!this.now) { if (this.steps % 10 && !this.goal) return; const r = this.rooms.filter(near).sort((a, b) => a.gap(e) - b.gap(e))[0]; if (!r) return; if (!this.kit) { if (this.kit === undefined) this.mesh(); return; }
      const M = this.stuff ??= this.kit.materials(null, undefined, 0, this.touch), s = new this.kit.Shape(); s.quad([0, 0, 0], [.01, 0, 0], [.01, 0, .01], [0, 0, .01], 0x808080, [0, 0, 0, 0]); const o = s.mesh(M.of(r.zones[r.made])); o.whole_ = true; o.updateMatrixWorld(); (this.specks ??= []).push(o); W.lamps ??= []; W.alone([o], false, c => R.compile(this.scene, c)); this.now = { o, r, n: 0, p: R.properties.get(o.material).currentProgram }; return; }
    const q = this.now; q.n++; if (!q.drawn) { if (W.light && !W.gate.single ? q.n < 14 : !q.p.isReady() && q.n < 900) return; if (!q.asked) { const G = W.gate; if (G && q.n < 600 && [...G.fly].some(p => p !== q.p && !p.done)) { W.hold = performance.now() + 100; return; } /* the question waits behind every program that is still being made, a fifth of a second on a first visit: so none is begun, and those under way are waited for */ q.asked = true; q.p.getUniforms(); return; } q.drawn = true; this.dot(q.o); q.n = 0; return; }
    if (q.n > 3) { q.r.made++; this.now = null; this.steps = 9; }      // a few pictures of rest between two
  }
  // The programs of these things are asked for, and waited for beside the game, together with any others under way: the first use of one makes everything stand still until all of them are done.
  async settle(job, list) {
    const W = this.warm, R = this.renderer, G = W?.gate, first = new Map(), all = new Set(); if (!G) return; for (const o of list) for (const m of [o.material].flat()) { const k = m.uuid + !!o.isInstancedMesh; if (!first.has(k)) first.set(k, o); }
    await job.each([...new Set(first.values())], o => { W.alone([o], false, c => R.compile(this.scene, c)); for (const m of [o.material].flat()) { const p = R.properties.get(m).currentProgram; if (p) all.add(p); } });
    const t0 = performance.now(); await job.until(() => { const t = performance.now(), there = p => !p.program || (p.done ||= p.isReady()); if (t - t0 > 6000 || [...all].every(there) && [...G.fly].every(there)) return true; W.hold = t + 100; return false; });
  }
  // Draws one thing into a single dot of the picture.
  dot(o) { const W = this.warm, R = this.renderer, cut = R.getScissorTest(), box = R.getScissor(new THREE.Vector4()); R.setScissor(0, 0, 1, 1); R.setScissorTest(true); try { W.alone([o], false, c => R.render(this.scene, c)); } finally { R.setScissor(box); R.setScissorTest(cut); } }
  // of the long hall
  get state() { return this.rooms[0].state; } get hall() { return this.rooms[0].hall; }
  before(dt, time) { this.goal = this.guide.grounds?.goal || null; if (this.warm) this.prepare(); { const ready = !!this.rooms[0].hall?.all.visible; this.doors.step(dt, ready); this.hallDoors.step(dt, ready); } this.photo.before();
    (this.luna ||= this.people && new LunaGate(this))?.step(dt, time);
    this.greet(dt);
    for (const r of this.rooms) r.before(dt, time); this.museumDoors.step(dt, !!this.rooms[1].hall?.all.visible); { const m = this.rooms[1].hall; if (m) (this.bend ||= new BendMirror(this)).before(m, dt); } const h = this.rooms[0].hall; if (h?.all.visible && this.sun) { const v = h.sun.copy(this.sun.position).sub(this.sun.target.position).normalize(), x = v.x, z = v.z; v.set(x * U[0] + z * U[1], v.y, x * N[0] + z * N[1]); h.sunC.copy(this.sun.color).multiplyScalar(this.sun.intensity * .32 / this.renderer.toneMappingExposure); } }
  // Whom the guide has led to a stop is turned towards what stands there, until they look round or take a step by themselves: only then does its plaque offer itself.
  greet(dt) {
    const G = this.guide, P = this.player, near = s => Math.hypot(s.p[0] - P.pos.x, s.p[1] - P.pos.z) < .8; if (G.to) { this.going = G.to; this.facing = null; return; }
    if (this.going) { const t = this.going, s = STOPS.find(s => s.p[0] === t.x && s.p[1] === t.z); this.going = null; if (s && near(s)) this.facing = { s, left: 2.5, yaw: P.yaw }; } const f = this.facing; if (!f) return;
    const turn = a => Math.atan2(Math.sin(a), Math.cos(a)), d = turn(Math.atan2(P.pos.x - f.s.to[0], P.pos.z - f.s.to[1]) - P.yaw); if ((f.left -= dt) < 0 || Math.abs(d) < .03 || Math.abs(turn(P.yaw - f.yaw)) > .002 || this.guide.steered || !near(f.s)) { this.facing = null; return; } P.yaw += d * (1 - Math.exp(-3.5 * dt)); f.yaw = P.yaw;
  }
  // Reading a plaque, and going on to the next.
  plaque(P) {
    let i = -1, m = 2.6; STOPS.forEach((s, k) => { const d = Math.hypot(s.p[0] - P.x, s.p[1] - P.z); if (d < m) { m = d; i = k; } }); if (i < 0) return null; const s = STOPS[i], go = k => ({ label: `${k === i + 1 ? 'On to' : 'Walk to'}: ${STOPS[k].name}`, run: () => this.lead(k) }), dx = s.to[0] - P.x, dz = s.to[1] - P.z, l = Math.hypot(dx, dz) || 1, k = Math.min(l, 1.8);
    return { title: s.name, hint: `read about: ${s.name}`, at: { x: P.x + dx / l * k, y: P.y + 1.1, z: P.z + dz / l * k }, r: .4, info: () => s.text.map(line), actions: [...(i + 1 < STOPS.length ? [go(i + 1)] : []), this.tour(), { label: 'Look around on my own', run: () => {} }] };
  }
  tour() { return { label: 'All stops of the tour', more: () => ({ title: 'Rocket Center tour', info: null, actions: STOPS.map((_, k) => ({ label: `${k + 1}. ${STOPS[k].name}`, run: () => this.lead(k) })) }) }; }
  lead(k) { const s = STOPS[k], t = this.guide.places.find(p => p.x === s.p[0] && p.z === s.p[1]); if (t && !this.guide.walk(t)) this.guide.jump(t); }
}
