import * as THREE from 'three';
import { Signal } from './turns.js';
import { WAY_TOWN } from '../places/highway/wynnway.js';
import { PARK_TOWN } from '../places/highway/parkway.js';

// The traffic lights on the west side of town. Each junction runs its own round on the clock all lights share; `area` ends at the stop lines, and the car that drives itself waits outside it on red.
// off: seconds ahead of that clock, so that not all turn green at once; main: the street that runs north and south.
export const TOWN = {
  pike: { off: 20, area: [[-379, 952], [-368.2, 959.1], [-361.4, 956.8], [-346, 957], [-342, 968.2], [-342.3, 987.2], [-348.7, 989.3], [-374, 976]] },
  base: { off: 6, area: [[-324.6, 1100.4], [-314.6, 1096.8], [-288, 1104], [-288, 1122], [-294.2, 1128.1], [-299.4, 1129.9], [-320.6, 1130], [-324.6, 1118.5]] },
  wynn: { off: 44, area: [[-753.7, 972.2], [-747.4, 969.9], [-741, 967], [-734, 970], [-729.7, 971.6], [-727.1, 977.7], [-724, 988], [-750.2, 998.8], [-754, 988.9]] },
  robinhood: { off: 30, area: [[-1332.5, 1100.8], [-1307, 1100.8], [-1307, 1125.4], [-1332.6, 1125.4]] },
  lakes: { off: 12, area: [[-870, 490.9], [-861.2, 489.6], [-863.5, 474.8], [-847.5, 473.9], [-845.5, 482.3], [-842.7, 493], [-841, 513.6], [-853.3, 515.8], [-870, 512]] },
  middle: { off: 50, area: [[-1080.5, 1079.7], [-1051.3, 1079.7], [-1048, 1090], [-1046, 1104], [-1080, 1116], [-1083.1, 1111.2], [-1086.3, 1100]] },
  west: { off: 3, area: [[-1537, 1097], [-1509, 1097], [-1509, 1125], [-1537, 1125]] },
  ...WAY_TOWN, ...PARK_TOWN,
};
const lamps = new Map(); let town = null; const hang = ({ name, way, m }) => town.lamps.push({ at: town[name + 'Light'], way, m }), COLOR = { red: [0x300505, 0xff2010], yellow: [0x302305, 0xffb010], green: [0x052a10, 0x00e060] };
// The three lenses for a head at junction `name` that looks towards (a, b): green, yellow, red, from below.
export function lenses(name, [a, b]) {
  const way = Math.abs(b) > .7 ? 'main' : 'side', key = name + way; if (!lamps.has(key)) lamps.set(key, { name, way, m: Object.fromEntries(Object.entries(COLOR).map(([k, [color, emissive]]) => [k, new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: .03, roughness: .5, name: 'nocollide' })])) }), town && hang(lamps.get(key));      // the lights may be built after the traffic (src/core/areas.js)
  const { m } = lamps.get(key); return [m.green, m.yellow, m.red];
}
export function runTownLights(traffic) { for (const k in TOWN) traffic[k + 'Light'] = new Signal(traffic, TOWN[k].off); town = traffic; for (const l of lamps.values()) hang(l); }
export const townStops = T => Object.entries(TOWN).filter(([k]) => T[k + 'Light']).map(([k, { area }]) => { const s = T[k + 'Light'], xs = area.map(p => p[0]), zs = area.map(p => p[1]); return { name: k, area, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], main: () => s.main, side: () => s.side, ped: () => false, wait: () => {} }; });
export const inArea = (l, x, z) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > z) !== (l[j][1] > z) && x < (l[j][0] - l[i][0]) * (z - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
