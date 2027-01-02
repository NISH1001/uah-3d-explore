// The big conference room on the fourth floor: where its desks, projectors and microphones are, and the light switches beside its two doors, one for each quarter of the room.
import * as THREE from 'three';
import { ask } from '../../people/hands.js';
import { tick } from '../../audio/tone.js';
import { mood } from './cave.js';
const F4 = 14.3, K = .0985, PI = Math.PI;
// In plan units. Rows of desks from the boards to the back wall, four side by side in each, two chairs at every desk; everybody looks south.
export const MEET = { r: [248, 674.5, 377.5, 802], bay: [356, 731], mid: [303, 738] }, ROWS = [780, 763, 746, 729, 712, 695], ACROSS = [285, 302.8, 320.6, 338.4], DESK = [1.72, .5], SIT = 5.6;
// Hanging from the ceiling: one projector for each board, and three microphones that hear the whole room.
export const PROJECTORS = [[290.2, 755, 0], [321, 755, 0], [325, 701.6, 1], [325, 720.4, 1]], MICS = [[303, 703], [303, 737], [303, 771]];
// How bright each quarter is. Left and right are those of somebody who looks at the south boards.
export const quarters = { value: new THREE.Vector4(1, 1, 1, 1) };
const NAMES = ['Front left', 'Front right', 'Back left', 'Back right'], KEYS = ['x', 'y', 'z', 'w'], PLATES = [[248, 730.4, 1], [377.5, 787.4, -1]];

export class RoomLights {
  constructor(o) {
    Object.assign(this, o); const I = this.indoors, g = I.group, std = (color, roughness) => mood(new THREE.MeshStandardMaterial({ color, roughness })), plate = std(0xeeeeea, .45), key = std(0xffffff, .35); this.keys = [];
    this.at = PLATES.map(([x, y, n]) => { const G = new THREE.Group(), [a, b] = I.world(x, y), p = g.worldToLocal(new THREE.Vector3(a, I.D.base + F4 + 1.2, b)); G.position.copy(p); G.rotation.y = n * PI / 2; const m = new THREE.Mesh(new THREE.BoxGeometry(.21, .12, .012), plate); m.position.z = .008; G.add(m); this.keys.push(NAMES.map((_, i) => { const k = new THREE.Mesh(new THREE.BoxGeometry(.034, .07, .012), key); k.position.set((i - 1.5) * .046, 0, .015); G.add(k); return k; })); g.add(G); return { x: a, y: p.y + g.position.y, z: b, n, X: x, Y: y }; });
    this.show(); this.acts.add(p => this.near(p));
  }
  on(i) { return quarters.value[KEYS[i]] > .5; }
  set(L, v) { for (const i of L) quarters.value[KEYS[i]] = v ? 1 : 0; this.show(); tick(v, 1); }
  show() { for (const L of this.keys) L.forEach((k, i) => { k.rotation.x = this.on(i) ? -.16 : .16; }); }
  near(p) {
    if (Math.abs(p.y - this.at[0].y + 1.2) > 1.6) return null; const I = this.indoors, [X, Y] = I.toPlan(p.x, p.z), s = this.at.find(s => (X - s.X) * s.n > 0 && (X - s.X) * s.n < 14 && Math.abs(Y - s.Y) < 11); if (!s) return null;
    const c = new THREE.Vector3(-s.n, 0, 0).transformDirection(I.group.matrixWorld), press = (L, v) => ask(this.player, { n: [c.x, c.z], at: o => o.set(s.x, s.y, s.z) }, () => this.set(L, v)), all = [0, 1, 2, 3], any = all.some(i => this.on(i));
    return { title: 'Light switches', at: { x: s.x, y: s.y, z: s.z }, hint: 'switch the lights', actions: [{ label: any ? 'All lights off' : 'All lights on', run: () => press(all, !any) }, ...all.map(i => ({ label: `${NAMES[i]}: turn ${this.on(i) ? 'off' : 'on'}`, run: () => press([i], !this.on(i)) }))] };
  }
}
