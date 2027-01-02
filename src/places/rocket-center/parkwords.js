// A few words about each thing in the Rocket Park, offered to whoever walks up to it. The tour stays as short as it is: its stops, with their longer way of being led, are in src/places/rocket-center/rockethall.js.
// The words are our own; the facts are from NASA's histories, the Smithsonian, the Air Force museum and the Rocket Center. What a source does not name (some vehicles of the army row) is not named here either.
// name, the line it stands or lies on [x, z, x, z], how near its line one has to be, what is said
const at = (x, z) => [x, z, x, z];
export const PARK_WORDS = [
  ['Saturn I', at(-951.7, 1378.7), 15],
  ['Space Launch System', at(-932.9, 1461.2), 12],
  ['Mercury-Redstone', at(-957.5, 1403.6), 9, ['83 feet tall with its capsule and the red escape tower. On 5 May 1961 one like it carried Alan Shepard, the first American in space, on a flight of 15 minutes. Gus Grissom followed in July.', 'It is an Army Redstone with longer tanks. The first try, in November 1960, rose four inches, settled back on its pad and fired only its escape tower.']],
  ['Jupiter-C, Juno I', at(-950, 1419.5), 8, ['On 31 January 1958 a rocket like this put up Explorer 1, the first American satellite. Its instruments led to the discovery of the radiation belts round the Earth.', 'The letters UE are a code: the letters of HUNTSVILEX stand for the figures 1 to 9 and 0. So U is 2, E is 9, and this was rocket number 29.']],
  ['Juno II', at(-936.1, 1407.6), 8, ['A Jupiter missile below, small solid rockets under the white cover on top. In March 1959 a Juno II sent Pioneer 4 past the Moon.', 'It was the first American craft to leave the Earth for good, and it still goes round the Sun.']],
  ['Jupiter missile', at(-932, 1430.5), 8, ['60 feet tall and almost 9 across, made to reach about 1,700 miles. It was developed in Huntsville and flew first in 1957.', 'In the early 1960s Jupiters stood ready in Italy and Turkey. They were taken away after the Cuban missile crisis.']],
  ['Redstone missile', at(-947.9, 1439.7), 8, ['The first large ballistic missile of the United States, built up here in Huntsville under Wernher von Braun and named after the arsenal. It flew first in August 1953 and reached about 200 miles.', 'The Jupiter-C and the Mercury-Redstone in this park were made from it.']],
  ['Atlas', [-1055.4, 1467.5, -1032, 1467.5], 6, ['The first long-range missile of the United States that could cross an ocean. Its steel skin is about as thin as a coin: empty and without pressure inside, it would fold up under its own weight.', 'On 20 February 1962 an Atlas took John Glenn into orbit, the first American to circle the Earth.']],
  ['Skylab trainer', [-1096, 1468.9, -1064, 1468.9], 8, ['A copy of the first American space station, made to be put under water. In a deep tank at the Marshall Space Flight Center, crews in spacesuits practised on it for their work outside.', 'That saved the mission: Skylab was damaged at its launch in May 1973, and the repair was tried out in the tank first.']],
  ['Chinook helicopter', [-1027, 1465.9, -1008, 1465.9], 6, ['Its two rotors turn in opposite directions, so it needs no small one at the tail, and all its power goes into lifting. The Army has flown Chinooks since the 1960s.', 'The ramp at the back is down: walk in and look at the cabin.']],
  ['Huey helicopter', at(-1052.2, 1438.1), 9, ['The UH-1, called Huey, was the first helicopter with a turbine engine that the Army bought in large numbers. In Vietnam it carried soldiers and above all the wounded.', 'The deep beat of its two wide blades can be heard from miles away.']],
  ['Lunar module on the crater', at(-1022.3, 1430.2), 19, ['A mock-up on ground made to look like the Moon. The real lander was 23 feet high, and its walls were in places hardly thicker than a few sheets of foil.', 'Neil Armstrong and Buzz Aldrin landed with theirs on 20 July 1969.']],
  ['F-1 engine by the tables', at(-1044.5, 1399), 5, ['Five of these lifted the Saturn V. The pump on top is driven by a turbine of 55,000 horsepower and moved almost three tons of fuel and oxygen a second.']],
  ['F-1 engine in the courtyard', at(-1095.2, 1320.2), 5, ['Almost 19 feet high, with a push of about 1.5 million pounds. The thick pipe round the bell led the gas from the turbine along the inside of the wall, as a cooler curtain before the flame.']],
  ['Moon Shot', at(-1068.8, 1419.3), 13, ['Pressed air shoots the seats up 140 feet in two and a half seconds, with four times one’s own weight. At the top there are two or three seconds without any.']],
  ['G-Force Accelerator', at(-1001.1, 1382.7), 11, ['A round room that turns 24 times a minute and presses its riders to the wall with three times their weight, about what the crew of a shuttle felt on the way up.']],
  ['Shuttle Training Aircraft', [-757.9, 1397.9, -734.2, 1394.3], 8, ['A Gulfstream II business jet, NASA 945, changed so that it came down as steeply as a space shuttle: wheels out and engines in reverse, while still in the air.', 'Every shuttle commander and pilot flew about a thousand such approaches before a launch.']],
  ['T-38 Talon', [-803.4, 1413.6, -790, 1410.3], 7, ['The first supersonic training jet in the world, in service since 1961. Astronauts fly T-38s to stay quick at the controls.', 'This one came to NASA in 1965, in the years of Gemini and Apollo.']],
];
const line = t => { const e = document.createElement('p'); e.textContent = t; return e; };
// The nearest thing in view of the player, within its reach; `known` gives the words of a tour stop by its name.
export function parkWords(player, known, more) {
  const P = player.pos; if (P.x < -1112 || P.x > -725 || P.z < 1312 || P.z > 1480 || P.y > 14) return null; let best = null, m = 1e9;
  for (const [name, [a, b, c, d], reach, text] of PARK_WORDS) {
    const u = c - a, w = d - b, t = u || w ? Math.min(1, Math.max(0, ((P.x - a) * u + (P.z - b) * w) / (u * u + w * w))) : 0, dx = a + u * t - P.x, dz = b + w * t - P.z, l = Math.hypot(dx, dz); if (l > reach) continue;
    const q = Math.atan2(-dx, -dz) - player.yaw, off = l < .8 ? 0 : Math.abs(Math.atan2(Math.sin(q), Math.cos(q))), n = l + off * 6; if (off < 1.1 && n < m) { m = n; best = { name, text: text || known(name), dx, dz, l: l || 1 }; }
  }
  if (!best) return null; const { name, text, dx, dz, l } = best, k = Math.min(l, 1.8) / l;
  return { title: name, hint: `read about: ${name}`, at: { x: P.x + dx * k, y: P.y + 1.1, z: P.z + dz * k }, r: .4, first: -1, info: () => text.map(line), actions: [{ label: 'Look around on my own', run: () => {} }, ...more] };
}
