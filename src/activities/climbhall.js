// The walls of High Point, fetched when somebody comes near and let go when they have gone: painted panels, holds, cards, units with their straps, the four who climb whole routes, and the game of climbing itself (climbplay.js).
// Built a few milliseconds at a time and shown when the graphics chip has its programs. Floor, ropes, mats, desk and everybody else belong to the room (roomhigh.js) and are there from the start, and so is what one bumps into.
import * as THREE from 'three';
import { GYM, Straps, dress, stations } from './climbgym.js';
import { Other, gear } from './climbbody.js';
import { Climb } from './climbplay.js';
import { buildFolk } from '../people/bakeryfolk.js';
import { HAIR, SKIN } from '../world/roomkit.js';
import { Rig } from '../people/character.js';

// one for each route marked `other` in climbroutes.js: kind, look, colour of the belt. The second climbs on a rope, held by the one who stands at its foot.
const SEND = [['f_polo', { top: 0xe8488a, leg: 0x24262c, shoe: 0x1c1c1c, hair: HAIR[2], skin: SKIN[6] }, 0x2a5ac0], ['m_tee', { top: 0x2f6fc8, leg: 0x2a2c30, shoe: 0x1c1c1c, hair: HAIR[0], skin: SKIN[1] }, 0xc8322a], ['f_polo', { top: 0x4a4e58, leg: 0x24262c, shoe: 0xe0a028, hair: HAIR[5], skin: SKIN[3] }, 0x3a8a5a], ['m_tee', { top: 0x1c1d20, leg: 0x6a5a48, shoe: 0x2a2a2a, hair: HAIR[4], skin: SKIN[5] }, 0x2a5ac0]], LEAD = [9.2, 19.6, 23.1, 29.4, 33, 36.6];
let game = null; const frame = () => new Promise(r => requestAnimationFrame(r));
export const play = o => game ||= new Climb(o);
// Everything at once would hold up the picture: a little in every frame.
export async function open({ room, people, renderer, camera, scene, dropped }) {
  const G = new THREE.Group(), { more, loose, belay } = room.userData.climb; G.visible = false; room.add(G); G.updateMatrixWorld(true); GYM.g = G; GYM.room = room; for (const R of GYM.routes) if (R.name === 'Teal') R.belayed = true;
  function* work() { yield* dress(G, more, [0xee4f9a, 0x6a35b0, 0xf2c61e], loose); stations(G, LEAD); yield; }
  for (const w of [work()]) for (let t = performance.now(); !w.next().done;) if (performance.now() - t > 4) { await frame(); if (dropped()) return close({ G }); t = performance.now(); }
  const H = { G, sends: [], last: 0 }; await renderer.compileAsync(G, camera, scene).catch(() => {}); for (const t of GYM.pics) { renderer.initTexture(t); await frame(); } if (dropped()) return close(H); G.visible = true; await frame(); folk(H, room, people, belay); return H;
}
function folk(H, room, people, belay) {
  const { G } = H, go = GYM.routes.filter(R => R.other), back = room.matrixWorld.clone().invert(), c = H.folk = buildFolk(room, people, back, { folk: SEND.map(([kind, look], i) => ['wait', 10 + i, -30, 0, kind, look]), staff: 0, apron: false, mid: [0, 0], far: 1 }), ribbons = new Straps(G, go.length + 1); let n = 0;
  H.sends = go.map((R, i) => { const p = c.children[i], root = p.children[0]; p.children.at(-1).visible = false; p.position.set(0, 0, 0); p.rotation.y = 0; root.scale.setScalar(.9716); root.traverse(m => { if (m.isSkinnedMesh) m.geometry = m.geometry.clone(); }); p.updateMatrixWorld(true); const rig = new Rig(root), k = n, tall = R.wall === 'sweep'; gear(G, rig, p, tall, SEND[i][2]); n += R.belayed ? 2 : tall ? 1 : 0; if (tall) { ribbons.color(k, R.belayed ? 0xc8d03a : 0xf0c42c); if (R.belayed) ribbons.color(k + 1, 0xc8d03a); } return new Other(R, rig, p, ribbons, k, R.belayed ? [belay[0] - Math.sin(belay[2]) * .3, 1.12, belay[1] - Math.cos(belay[2]) * .3] : null); });
}
export function step(H, dt) { for (const o of H.sends) { o.step(dt); o.draw(); } }
export function close(H) {
  game?.shut_(); for (const r of [H.G, H.folk]) { if (!r) continue; r.removeFromParent(); r.traverse(m => { if (!m.isMesh) return; m.geometry.dispose(); m.dispose?.(); m.skeleton?.dispose(); for (const q of [m.material].flat()) { if (q.isMeshBasicMaterial) q.map?.dispose(); q.dispose(); } }); } for (const t of GYM.pics) t.dispose(); GYM.pics.length = 0; GYM.g = GYM.room = null; GYM.park = null; return null;
}
