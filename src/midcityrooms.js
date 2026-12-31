// The insides of the shops of MidCity that are made with roomkit.js, one file each. F: the heights of their floors.
import * as THREE from 'three';
import { nextFrame } from './roomkit.js';
import { buildKamado } from './roomkamado.js';
import { buildREI } from './roomrei.js';
import { buildBlueOak } from './roomblueoak.js';
import { buildCmm } from './roomcmm.js';
import { buildKungfu } from './roomkungfu.js';
import { buildBao } from './roombao.js';
import { buildSalt } from './roomsalt.js';
import { buildDave } from './roomdave.js';
import { buildHigh } from './roomhigh.js';
import { buildTupelo } from './roomtupelo.js';
import { buildFranklin } from './roomfranklin.js';
import { buildBarre } from './roombarre.js';
import { buildMaison } from './roommaison.js';
import { buildPerseus } from './roomperseus.js';
import { buildSqueeze } from './roomsqueeze.js';
import { buildGfiber } from './roomgfiber.js';
import { buildIndie } from './roomindie.js';
import { buildJeff } from './roomjeff.js';

export function* buildRooms(K, F, terrain) {
  const out = new THREE.Group(), L = []; for (const f of [buildKamado, buildREI, buildBlueOak, buildCmm, buildKungfu, buildBao, buildSalt, buildDave, buildHigh, buildTupelo, buildFranklin, buildBarre, buildMaison, buildPerseus, buildSqueeze, buildGfiber, buildIndie, buildJeff]) { const t = performance.now(), g = [f(K, F, terrain)].flat().filter(Boolean); if (!g.length) continue; L.push(...g); if (import.meta.env.DEV) (globalThis.roomTimes ||= []).push([g[0].name, Math.round(performance.now() - t)]); yield 'room after ' + g[0].name; } out.userData.list = L;
  out.userData.houses = L.map(g => g.userData.house).filter(Boolean);
  out.userData.show = (P, e, high) => { nextFrame(); for (const g of L) g.userData.show(P, e, high); }; out.userData.people = p => { for (const g of L) g.userData.people(p); }; return out;
}
