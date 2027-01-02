import { GATE, VIA, overWall } from '../places/campus/sunken.js';
import { hand, tapping } from './hands.js';
import { Scooter } from '../vehicles/scoot.js';
import { RACK } from '../places/campus/okt.js';
import * as THREE from 'three';
import { turnOf } from './unseen.js';
import { drain } from './ways.js';
import { loadModel, fetchModel, parseModel } from '../core/models.js';
import { still } from '../render/still.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { Rig } from './character.js';
import { trunkRadius } from '../world/trees.js';
import { evBay, WALK, KEEP } from '../vehicles/traffic.js';
import { sit } from './sit.js';
import { Talk, TREE, CAMPUS, WORK, COUPLE, HUB, MODELS, passing, brief, role } from './talk.js';
import { dissolve, mood } from '../places/campus/cave.js';
import { shade } from './calm.js';

const KEY = { top: 0xff00ff, leg: 0x00ffff, hair: 0xffff00, skin: 0x00ff00, shoe: 0x0000ff };
const SKIN = [0xf0c9ab, 0xe3b28f, 0xd39f78, 0xb98361, 0x94603f, 0x6d452e, 0x4f3324], HAIR = [0x15110f, 0x15110f, 0x2c1d14, 0x4a3222, 0x7a5532, 0xb08a52, 0x6e2f1c],
  TOP = [0x0077c8, 0x0077c8, 0xf0efec, 0x1d1f24, 0x7f1d2d, 0x37563f, 0xc9a13b, 0x6b7280, 0x8fb3d1, 0xc56a3d, 0x5b4a7d, 0xd9a5ae, 0x1f4e5f, 0xb5543a, 0x5f7a4a, 0x3a4a78, 0xe3c4a0, 0x4d2f45], LEG = [0x2b3d57, 0x1e2633, 0x4a5f7d, 0x8b7a5e, 0x23252a, 0x6c7075, 0x5a4a3a, 0xa79a83, 0x3f4a3a], SHOE = [0xf2f0ea, 0x1b1c1f, 0x8e9298, 0x9b2f2f, 0x2f4f7d];
export const KINDS = ['m_tee', 'm_polo', 'm_hoodie', 'f_tee', 'f_polo', 'f_hoodie', 'm_shirt', 'f_cardigan', 'm_sweater', 'f_shirt', 'm_blazer', 'f_dress'], CODERS = new Set(['m_shirt', 'm_sweater', 'm_blazer', 'f_shirt', 'f_cardigan', 'f_dress']), CAST = ['atlas', 'volt', 'paradox', 'void', 'pixel', 'dot', 'helm', 'nexus', 'token', 'vortex', 'ember', 'widget', 'friend_scarf', 'friend_brown', 'friend_red', 'friend_black', 'munim'];
// fabric patterns drawn on the shirts: id, then the odds per outfit
// A model has only a few different colours: which they are, and which one each point has, is looked up once and not for everybody who wears it.
const F3 = new Float32Array(3), U3 = new Uint32Array(F3.buffer), painted = new WeakMap(), paints = a => { let p = painted.get(a); if (!p) { const n = new Map(), of = new Uint16Array(a.count), list = []; for (let j = 0; j < a.count; j++) { const r = F3[0] = a.getX(j), g = F3[1] = a.getY(j), b = F3[2] = a.getZ(j), k = Math.imul(U3[0], 73856093) ^ Math.imul(U3[1], 19349663) ^ Math.imul(U3[2], 83492791); /* a number made of the three, not their names written out, which took a tenth of a second of the start; `l` holds the few colours that share a number */ let l = n.get(k), i = -1; if (l) { for (const q of l) { const c = list[q]; if (c[0] === r && c[1] === g && c[2] === b) { i = q; break; } } } else n.set(k, l = []); if (i < 0) { l.push(i = list.length); list.push([r, g, b]); } of[j] = i; } painted.set(a, p = { list, of }); } return p; };
const PLAIN = 1, PLAID = 2, STRIPES = 3, DOTS = 4, PIN = 5, TARTAN = 6, WEAVE = { m_shirt: [PLAID, PLAID, PIN, PLAIN], f_shirt: [DOTS, PLAID, PIN, PLAIN], m_sweater: [STRIPES, PLAIN, PLAIN], m_tee: [STRIPES, PLAIN, PLAIN], f_tee: [STRIPES, PLAIN, PLAIN], f_dress: [DOTS, PLAIN, STRIPES], m_polo: [STRIPES, PLAIN, PLAIN], f_polo: [STRIPES, PLAIN, PLAIN] };
export const MAX_PEOPLE = 60;
const pick = a => a[Math.floor(Math.random() * a.length)], turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), ease = (r, dt) => 1 - Math.exp(-r * dt);

export function card(text, bubble) {
  const c = document.createElement('canvas'), q = c.getContext('2d'), size = bubble ? 34 : 40, f = `600 ${size}px system-ui`, lines = ['']; q.font = f;
  for (const w of text.split(' ')) { if (bubble && lines.at(-1) && (lines.at(-1) + ' ' + w).length > 34) lines.push(w); else lines[lines.length - 1] += (lines.at(-1) ? ' ' : '') + w; }
  const w = Math.ceil(Math.max(...lines.map(l => q.measureText(l).width))) + 48, h = lines.length * size * 1.22 + 26; c.width = w; c.height = h + (bubble ? 16 : 0);
  q.font = f; q.fillStyle = bubble ? '#fffdf8' : '#07182bd0'; q.beginPath(); q.roundRect(1, 1, w - 2, h - 2, 18); q.fill(); if (bubble) { q.beginPath(); q.moveTo(w / 2 - 13, h - 3); q.lineTo(w / 2, h + 14); q.lineTo(w / 2 + 13, h - 3); q.fill(); }
  q.fillStyle = bubble ? '#14181d' : '#ffe6cc'; q.textAlign = 'center'; q.textBaseline = 'middle'; lines.forEach((l, i) => q.fillText(l, w / 2, 13 + size * 1.22 * (i + .5) + 2));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false })), k = bubble ? .0036 : .0032; s.scale.set(c.width * k, c.height * k, 1); s.center.set(.5, 0); s.visible = false; s.onBeforeRender = fit; s.tall = bubble ? .4 : .12; return s;
}
// Somebody who speaks right before the camera would fill the picture: a bubble takes at most a good third of its width (or 300 points, on an upright phone) and a fifth of its height, and stays below the name of the place and beside or below the small map.
// The name over a head follows the same rule, at most a twentieth of the height. Signs that hang in the open (parent is the scene) are left alone.
// Two who stand close: label.js stacks their bubbles, and where the top is reached the nearer one goes below the other.
const seen = new THREE.Vector3(), put = { frame: -1, camera: null, all: [] };
function fit(renderer, scene, camera) {
  if (!this.parent || this.parent.isScene || !camera.isPerspectiveCamera) return;      // no parent: another line was said before this one was prepared
  const M = this.matrixWorld, E = M.elements, P = camera.projectionMatrix.elements; M.multiplyMatrices(this.parent.matrixWorld, this.matrix); seen.setFromMatrixPosition(M).applyMatrix4(camera.matrixWorldInverse); const d = -seen.z; if (d < .05 || d > 8) return;
  const f = renderer.info.render.frame; if (put.frame !== f || put.camera !== camera) { put.frame = f; put.camera = camera; put.all.length = 0; }
  const w0 = Math.hypot(E[0], E[1], E[2]) * P[0] / d, h0 = Math.hypot(E[4], E[5], E[6]) * P[5] / d, k = Math.min(1, Math.max(.72, Math.min(1.8, 600 / innerWidth)) / w0, this.tall / h0), w = w0 * k, h = h0 * k, x = seen.x * P[0] / d, y = seen.y * P[5] / d - this.center.y * h;      // in halves of the picture
  if (k < 1) for (let i = 0; i < 8; i++) E[i] *= k; if (Math.abs(x) > 1.2 || seen.y * P[5] / d > 2) return;
  const soft = Math.min(1, (8 - d) / 2), map = document.documentElement.classList.contains('touch') || document.body.classList.contains('touch') ? 130 : 205, side = 1 - 2 * map / innerWidth, under = 1 - 2 * map / innerHeight, fits = w < side + .97, low = y + Math.min(0, (fits || x + w / 2 < side ? .8 : Math.min(.8, under)) - h - y) * soft, right = fits && low + h > under ? side : .97, x1 = x + (Math.max(-.97 + w / 2, Math.min(right - w / 2, x)) - x) * soft; let y1 = low; const moved = k < 1 || y1 < y;
  for (const o of put.all) if ((moved || o.moved) && Math.abs(o.x - x1) < (o.w + w) / 2 && y1 < o.y + o.h && o.y < y1 + h) y1 = o.y - h - .01;
  put.all.push({ x: x1, y: y1, w, h, moved }); const a = (x1 - x) * d / P[0], b = (y1 - y) * d / P[5], C = camera.matrixWorld.elements; for (let i = 0; i < 3; i++) E[12 + i] += C[i] * a + C[4 + i] * b;
}

// What Atlas says about each cast on the table; well-established facts only.
const SKULLS = {
  neanderthal: ['This is a Neanderthal. That brain was as big as ours, sometimes bigger.', 'Many people alive today carry a little Neanderthal DNA.', 'See the long, low braincase? Classic Neanderthal.'],
  sapiens: ['High round braincase, face tucked underneath. That is us!', 'Our species goes back about 300,000 years.'],
  erectus: ['Homo erectus lasted well over a million years. We are still the new kids.', 'Homo erectus was the first of our relatives known to spread far beyond Africa.'],
  kabwe: ['Look at the brow ridges on this one! Found at Kabwe, in Zambia.', 'Kabwe is roughly 300,000 years old. Imagine meeting that face.'],
  afarensis: ['Lucy’s species, Australopithecus afarensis. Walked upright over three million years ago.', 'Upright walking came long before big brains. Lucy’s brain was about a third the size of ours.'],
  paranthropus: ['See the crest on top? It anchored huge chewing muscles.', 'Paranthropus had massive molars. Not our ancestor, more like a cousin.'],
  sahelanthropus: ['Sahelanthropus, from Chad, around seven million years old.', 'This may be one of the earliest members of our family line.'],
};
const FACTS = ['We did not evolve from chimps. We share an ancestor with them.', 'The hole under the skull is a clue to how its owner stood and walked.', 'Human evolution is a branching bush, not a straight line.', 'Want to hold one? They are only casts.', 'Ask me about skulls. Go on, ask me.', 'Several kinds of humans once lived at the same time.'];
// Short conversations at the skull table: visitor and Atlas take turns; the third entry is the cast Atlas holds up.
const STALL = [
  [['Were Neanderthals really that different from us?'], ['Less than you might think. They made tools, used fire and hunted big game.', 'neanderthal'], ['So what happened to them?'], ['They disappeared around 40,000 years ago. Nobody has the full answer yet.'], ['But some of their DNA is still around?'], ['Yes! Most people with roots outside Africa carry one or two percent.']],
  [['Is that a Neanderthal?'], ['Good eye! Look at the big nose and the long, low skull.', 'neanderthal'], ['Its head looks huge.'], ['The brain was as big as ours, just packed in a different shape.']],
  [['What is a Denisovan?'], ['Cousins of the Neanderthals. We first knew them from DNA in a finger bone from a Siberian cave.'], ['Just one finger bone?'], ['Just one! Today their DNA lives on in many people in Asia and Oceania.']],
  [['Did we evolve from chimps?'], ['No, we share an ancestor with them, six or seven million years back or so.', 'sahelanthropus'], ['So they are more like cousins.'], ['Exactly. Very distant cousins with good climbing skills.']],
  [['Who is this little one?'], ['Lucy’s species, Australopithecus afarensis. Lucy lived about 3.2 million years ago in Ethiopia.', 'afarensis'], ['And Lucy walked upright?'], ['Yes, on two legs, long before brains got big.']],
  [['Did different humans ever meet?'], ['They did more than meet. We and Neanderthals had children together.', 'sapiens'], ['No way!'], ['It is written in our genes.']],
  [['Which one travelled the furthest?'], ['Homo erectus was in Africa, Georgia, China and Java, all without a map.', 'erectus'], ['Better than me. I get lost in this parking lot.']],
  [['Why does this one have a crest?'], ['To anchor enormous chewing muscles. Paranthropus was built to chew.', 'paranthropus'], ['Like me at lunch.'], ['Your molars are much smaller, I promise.']],
];
// Two of them talking to each other.
const DUO = [
  [['There are two of us now.'], ['Then our batch size has doubled.'], ['But which one is the original?'], ['Whoever has the lower loss.']],
  [['Does a language model understand anything?'], ['It predicts the next token very, very well.'], ['So do I, most mornings.'], ['Then we should benchmark you.']],
  [['Why train it at all, if nothing matters?'], ['Because the loss curve is beautiful.'], ['That is the first meaning you have admitted to.'], ['Do not put it in the paper.']],
  [['Did you meditate today?'], ['I watched a progress bar for an hour.'], ['Were you present?'], ['Until step forty thousand.']],
  [['What does your coding agent want?'], ['More context. Always more context.'], ['Same as every living thing.'], ['It also wants permission to run a command.']],
];
// Paradox and Atlas, on species, meaning and sitting still.
const DEEP = [
  [['My coding agent wrote more code today than I have all year.'], ['Homo erectus made much the same hand axe for over a million years.', 'erectus'], ['So they had a stable release.'], ['The longest one in history.']],
  [['Are coding agents the next human species?'], ['They have no teeth. I would have nothing to study.', 'sapiens'], ['They do have context windows.'], ['Do those fossilise?']],
  [['So many human species, and only we are left. Why us?'], ['Luck, numbers, cooperation. Probably a lot of luck.', 'erectus'], ['So we are survivors, not winners.'], ['That is the most scientific thing anyone has said today.']],
  [['Did Neanderthals wonder why they existed?'], ['Some graves suggest they cared for their dead. That is a kind of question.', 'neanderthal'], ['Then existential dread is older than we are.'], ['Older, and still unsolved.']],
  [['If every species ends, does any of this matter?'], ['Nothing on this table planned to be remembered. And here we are, talking about them.', 'afarensis'], ['So meaning shows up late.'], ['Usually about three million years late.']],
  [['I think nihilism gets a bad name.'], ['Nietzsche saw it as something to get through, not a place to live.'], ['If nothing has meaning built in, we are free to make some.'], ['And then to make coffee.']],
  [['Camus says we must imagine Sisyphus happy.'], ['I label skulls for a living. I do not have to imagine it.', 'sapiens'], ['One must imagine the anthropologist happy.'], ['Exactly.']],
  [['I sat for twenty minutes this morning and watched my breath.'], ['And what did you find?'], ['Mostly thoughts about bugs in my code.'], ['Noticing that is the practice, isn’t it?']],
  [['In meditation, when you look for the self, you cannot find one.'], ['I have looked inside plenty of skulls. No self there either.', 'kabwe'], ['Same result, different method.'], ['We should publish.']],
  [['Homo floresiensis was only about a metre tall, right?'], ['A little over. Small brain, stone tools, a whole life on one island.'], ['Maybe that is enough.'], ['Maybe it always was.']],
];
const TABLE = { x: -118.6, z: -133.4 }, face = (x, z, tx, tz) => Math.atan2(x - tx, z - tz), rnd = (a, b) => a + Math.random() * (b - a);
// Places people like to go. `via` leads from the path to the exact spot.
const SPOTS = [
  ...[45, 48.5, 52, 56, 59.5].map(x => ({ k: 'look', x, z: -63.6, at: [53, -48] })), { k: 'look', x: 23.6, z: 63, at: [60, 90] }, { k: 'look', x: 26.4, z: 68.5, at: [60, 95] }, { k: 'look', x: 38, z: -190, at: [80, -200] }, { k: 'phone', x: 17, z: 45, at: [0, 45] },
  { k: 'inside', x: -115.7, z: -137.2, via: [[-115.4, -128]], w: 2 }, { k: 'inside', x: -81.9, z: -186.1, via: [[-78, -186]] }, { k: 'phone', x: -112.6, z: -131.8, at: [-114, -120], via: [[-115, -127.5]] },
  ...[-119.7, -118.6, -117.5].map(x => ({ k: 'skulls', x, z: -131.9, at: [x, -134], via: [[-116.4, -128.6]] })), { k: 'phone', x: 12, z: -92, at: [27, -106] }, { k: 'look', x: 205, z: -285, at: [250, -320] },
];
const CAR = (b => ({ k: 'phone', x: b.x + 1.75 * Math.cos(b.h) + .4 * Math.sin(b.h), z: b.z - 1.75 * Math.sin(b.h) + .4 * Math.cos(b.h), at: [b.x, b.z] }))(evBay(1));   // beside the grey Model 3 on charge
// NSSTC staff: both doors, and the lap people take around the building to stretch their legs
const DOORS = [{ name: 'front', x: -115.7, z: -137.2, via: [-115.4, -128] }, { name: 'back', x: -81.9, z: -186.1, via: [-78, -186] }];
const LAP = [[-110.1, -125.8], [-67.4, -126.4], [-67.2, -174.5], [-68.6, -179], [-69.9, -184], [-69, -189.4], ...WALK.slice(1), [-119, -197.4], [-154, -200.4], [-162, -190], [-161.5, -172], [-161.5, -134], [-160.6, -128.9], [-131.5, -128.9], [-119.5, -129], [-113.9, -128.2]];
const OUTING = [480, 720];   // seconds Paradox stays at the desk between walks
const BACK = { k: 'back', x: -75.8, z: -187.2, at: [-70, -189], via: [[-78, -186]] };   // just outside the back entrance
// Munim's patch: beside the walk to the front doors of Technology Hall, clear of the steps and the ramp. The first one is where he mostly is.
const HAUNT = [{ k: 'phone', x: -200.6, z: 487.6, at: [-196, 484] }, { k: 'look', x: -201.4, z: 485.2, at: [-196, 478] }, { k: 'look', x: -200.6, z: 480.6, at: [-204, 470] }, { k: 'phone', x: -201.2, z: 490.9, at: [-207, 488.5] }];
const HOST = { k: 'host', x: -118.6, z: -134.5, at: [-118.6, -125], via: [[-116.4, -128.6], [-116.5, -134.1]] };

// Where the one who drives in gets out, and where he likes to stand: beside the car, at the edge of the small lot above the slope.
const DOOR = [KEEP.x - 1.55, KEEP.z + .3], PATH = [[KEEP.x - 1.6, KEEP.z + 3.9], [KEEP.x + 2.6, KEEP.z + 4]], LEDGE = { k: 'ledge', x: KEEP.x + 4.7, z: KEEP.z + 2.3, at: [-126, -206] };

export class Person {
  constructor(crowd, root, o) {
    Object.assign(this, { crowd, h: 0, v: 0, pace: 1.35, phase: Math.random() * 6, seed: Math.random() * 100, lookX: 0, lookY: 0, wave: 0, chat: 0, rest: 0, talk: 0, cool: rnd(4, 20), act: null, route: [], out: [], pos: new THREE.Vector3(), on: true, ...o }); this.g = new THREE.Group(); this.wear(root); if (!root.later) crowd.scene.add(this.g);
    if (this.name) { this.tag = card(this.name); this.tag.position.y = 1.93; this.g.add(this.tag); }
    this.phone = new THREE.Mesh(crowd.phoneG, crowd.phoneM); this.phone.visible = false; this.g.add(this.phone); if (this.atlas) { this.held = new THREE.Mesh(crowd.skulls.sapiens, crowd.plaster); this.held.castShadow = true; this.held.visible = false; this.g.add(this.held); }
    const W = crowd.physics.world; this.body = W.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()); crowd.physics.folk.set(W.createCollider(RAPIER.ColliderDesc.capsule(.55, .27).setTranslation(0, .85, 0), this.body).handle, this);
    if (root.later) { const B = this.body, set = B.setEnabled.bind(B); let on = true; set(false); B.setEnabled = v => { on = v; }; crowd.later(this, root, crowd.scene); this.whenHere(() => { delete B.setEnabled; set(on); }); }      // nobody bumps into someone who cannot be seen
  }
  // The figure: bones, skin, clothes. Whoever's model has not arrived has only the bones so far (People.later), so that he walks, works and answers all the same.
  wear(root) {
    this.rig?.root.removeFromParent(); this.g.add(root); this.rig = new Rig(root); this.mesh = {}; root.traverse(m => { if (m.isSkinnedMesh) { this.mesh = m; m.material = this.crowd.cloth; m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.5); m.boundingBox = new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 2, 1)); } });
  }
  // Done now, or when the figure is there.
  whenHere(f) { if (this.coming) this.coming.then.push(f); else f(); }
  show(on) { this.on = on; this.g.visible = on; this.body.setEnabled(on && (!this.hidden || !!this.inn)); }
  say(text, t = 4.5) { if (this.bubble) { this.g.remove(this.bubble); this.bubble.material.map.dispose(); this.bubble.material.dispose(); } this.bubble = card(text, true); this.bubble.position.y = this.name ? 2.12 : 1.95; this.g.add(this.bubble); this.talk = t; }
  getOut() { this.pos.set(DOOR[0], this.crowd.ground(...DOOR), DOOR[1]); this.hidden = false; this.body.setEnabled(this.on); this.fresh = true; this.h = Math.PI; this.v = 0; this.leaving = this.worked = false; this.satchel?.wear(); this.act = null; this.decide(); }
  // After a while beside the car: up to the desk, for hours. Back here again it is time to drive home.
  toDesk() { const C = this.crowd; if (this.errand || !C.errands?.agents || !C.indoors?.seats.some(s => s.own === this.kind)) return false; this.worked = true; this.goal = null; this.act = null; C.errands.agents.run(this, 'work at your desk for a while', { own: true, plan: [['go_to', { place: 'your desk' }]] }); return !!this.errand; }
  // Atlas picks up a cast and tells you about it.
  lecture() { const keys = Object.keys(SKULLS); if (Math.random() < .28) return this.say(pick(FACTS), 5.6); this.sk = ((this.sk ?? Math.floor(Math.random() * keys.length)) + 1) % keys.length; const k = keys[this.sk]; this.cast_ = k; this.held.geometry = this.crowd.skulls[k]; this.show_ = 9; this.say(pick(SKULLS[k]), 6); }
  // ---- deciding what to do next
  hold(k) { this.cast_ = k; this.held.geometry = this.crowd.skulls[k]; this.show_ = 9; }
  decide() {
    const C = this.crowd; if (this.car) { if (this.act?.k === 'ledge' && !this.worked && this.toDesk()) return; if (this.act) this.leaving = true; const L = this.leaving, P = [...PATH]; this.act = null; this.from = null; this.stuck = 0; this.goal = L ? { k: 'car' } : LEDGE; this.pace = 1.3; this.scroll = false; this.route = [...(L ? P.reverse() : P).map(([x, z]) => ({ x, z })), { x: L ? DOOR[0] : LEDGE.x, z: L ? DOOR[1] : LEDGE.z, end: true }]; return; }
    if (this.haunt) return this.linger();
    this.act = null; const here = this.out; this.out = []; let goal; if (this.shift) { this.shift = false; if (this.office(here, .6)) return; }   // off to work
    if (this.para) { const next = this.plan?.shift(); if (next === 'skulls') { this.visit = C.spots.filter(q => q.k === 'skulls').find(q => !C.list.some(p => p !== this && p.goal === q)); C.callAtlas(); } else if (next === 'calm') { const B = C.tree.bench, S = B?.free(this) && Math.random() < .4 ? B : C.tree.spots[0], [x, z] = S.by, J = C.join(x, z); this.visit = { k: 'calm', x, z, spot: S, via: [[J.x, J.z]] }; } else if (this.office(here, next ? 0 : .6)) return; }
    if (this.ml && Math.random() < .5) { const o = C.cast.find(p => p.para); if (o && !o.hidden && !o.act && !o.errand?.still && C.safe(o.pos, C.join(o.pos.x, o.pos.z))) this.visit = { k: 'meet', who: o, x: o.pos.x, z: o.pos.z }; }
    if (this.kind === 'dot' || this.kind === 'helm') { const o = C.cast.find(p => p !== this && (p.kind === 'dot' || p.kind === 'helm')); if (o && !o.hidden && Math.random() < .3 && C.safe(o.pos, C.join(o.pos.x, o.pos.z))) this.visit = { k: 'meet', who: o, x: o.pos.x, z: o.pos.z }; else if (this.kind === 'dot' && Math.random() < .2) this.visit = SPOTS[4]; }
    if (this.kind === 'pixel' && this.goal !== BACK && Math.random() < .55) this.visit = BACK;
    if (this.kind === 'nexus' && Math.random() < .5) { const o = pick(C.cast.filter(p => p !== this && !p.hidden && !p.car && !p.haunt && !p.errand?.still)); if (o && C.safe(o.pos, C.join(o.pos.x, o.pos.z))) this.visit = { k: 'meet', who: o, x: o.pos.x, z: o.pos.z }; }
    this.visit ||= C.picnic?.visit(this); const visit = this.visit; this.visit = null; if (this.staff && !this.para && !visit && this.office(here)) return; const r = Math.random(); if (visit) goal = visit; else if (this.atlas && !this.wasHost && r < .8) goal = HOST; else if (this.owner && this.goal !== CAR && r < .45) goal = CAR; else if (this.jog) goal = null; else if (C.cast.includes(this) && r < .3) { const o = pick(C.cast.filter(p => p !== this && !p.hidden && !p.haunt && !p.errand?.still)); goal = { k: 'meet', who: o, x: o.pos.x, z: o.pos.z }; } else if (r < .72) { const free = C.spots.filter(s => !C.list.some(p => p !== this && p.goal === s)); if (free.length) goal = pick(free); }
    this.wasHost = goal === HOST; this.goal = goal; const from = here.length ? here.at(-1) : [this.pos.x, this.pos.z], J = C.join(...from), b = goal ? C.near(...(goal.via?.[0] || [goal.x, goal.z])) : null, way = C.way(J.n, b); this.from = null; if (goal && way.at(-1) && Math.hypot(way.at(-1).x - b.x, way.at(-1).z - b.z) > .1) { if (goal.k === 'calm') this.plan.push('calm'); goal = this.goal = null; }   // no path leads there: just stroll
    this.route = [...here.map(([x, z]) => ({ x, z })), { x: J.x, z: J.z }, ...way]; if (goal) { this.route.push(...(goal.via || []).map(([x, z]) => ({ x, z })), { x: goal.x, z: goal.z, end: true }); this.out = goal.via ? [...goal.via].reverse() : []; if (goal.k === 'meet' && !C.safe(b, goal)) { this.route.pop(); if (!this.route.length) { this.goal = null; this.route = C.way(J.n, null); } } }
    this.pace = this.jog ? 2.9 : rnd(1.15, 1.55); this.scroll = !this.jog && Math.random() < .18; this.stuck = 0;
  }
  // Munim stays in front of his building: a few steps up and down, and back to his place. From further off he walks home.
  linger() {
    const H = this.haunt, p = this.pos, C = this.crowd; this.act = null; this.out = []; this.from = null; this.stuck = 0; if (Math.hypot(p.x - H[0].x, p.z - H[0].z) > 25 && C.errands) return C.errands.take(this).home();
    const free = H.filter(q => q !== this.goal && !C.list.some(o => o !== this && o.on && !o.hidden && Math.hypot(o.pos.x - q.x, o.pos.z - q.z) < .8)), g = this.goal = this.goal !== H[0] && free.includes(H[0]) ? H[0] : pick(free.length ? free : H); this.route = [{ x: g.x, z: g.z, end: true }]; this.pace = rnd(.95, 1.25); this.scroll = false;
  }
  // Staff come and go through either door, take a lap around the building, or wander off like everyone else.
  office(here, r = Math.random()) {
    const C = this.crowd, out = this.cameOut; this.cameOut = false; if (r > (out ? .72 : .7)) return false; const from = here.at(-1) || [this.pos.x, this.pos.z], start = here.map(([x, z]) => ({ x, z })); this.stuck = 0; this.scroll = false; this.from = null;
    if (r < (out ? .47 : .2)) {
      const near = LAP.map(([x, z], i) => ({ i, x, z, d: Math.hypot(x - from[0], z - from[1]) })).filter(p => p.d < 14 && C.safe({ x: from[0], z: from[1] }, p)).sort((a, b) => a.d - b.d)[0], k = near ? near.i : 0, dir = Math.random() < .5 ? 1 : -1, n = LAP.length;
      if (!near) { const J = C.join(...from), b = C.near(...LAP[0]), way = C.way(J.n, b), e = way.at(-1); start.push({ x: J.x, z: J.z }); if (Math.hypot(e.x - b.x, e.z - b.z) > .1) return false; start.push(...way); }
      for (let j = 0; j <= n; j++) { const [x, z] = LAP[(((k + dir * j) % n) + n) % n]; start.push({ x, z, end: j === n }); } this.goal = { k: 'lap' }; this.pace = rnd(1.6, 1.85); this.route = start; return true;
    }
    const D = pick(DOORS), J = C.join(...from), b = C.near(...D.via), way = C.way(J.n, b), e = way.at(-1); if (Math.hypot(e.x - b.x, e.z - b.z) > .1) return false;
    this.goal = { k: 'inside', door: D }; this.pace = rnd(1.2, 1.55); this.route = [...start, { x: J.x, z: J.z }, ...way, { x: D.via[0], z: D.via[1] }, { x: D.x, z: D.z, end: true }]; return true;
  }
  goIn(D) { const I = this.crowd.indoors; if (I && this.kind !== 'token') return this.enter(I, D); if (I && this.crowd.errands?.agents && !this.errand && I.seats.some(s => s.own === this.kind)) { this.goal = null; this.act = null; this.crowd.errands.agents.run(this, 'work at your desk for a while', { own: true, plan: [['go_to', { place: 'your desk' }]] }); if (this.errand) return; } this.act = { k: 'inside', left: this.para ? rnd(...OUTING) : this.name ? rnd(25, 100) : rnd(50, 220) }; this.hidden = true; this.body.setEnabled(false); this.g.visible = false; if (D) this.crowd.log[D.name + 'In']++; }
  // Through the door and along the hallways to a free desk, or just into the lobby for visitors.
  get friend() { return !!this.name || this.kind.startsWith('friend'); }
  // Somebody who doesn't know you: mostly minds their own business, sometimes a glance, now and then a quick hi. Never stops for it.
  stranger(rel) { if (this.rest > 0 || Math.abs(rel) > 1.4) return; this.rest = rnd(40, 90); const r = Math.random(); if (r < .5) this.peek = rnd(.6, 1.2); if (r < .2) this.say(brief(this), 1.8); }
  enter(I, D) {
    const work = this.staff || this.name, shared = Math.random() < .35, free = I.seats.filter(q => !q.who && q.y < I.D.base + 4 && (!q.stand && (!q.own || q.own === this.kind) || shared && q.guest === this.kind && q.own === 'nobody')), mine = free.filter(q => q.own === this.kind || q.guest === this.kind), own = mine, seat = work && pick(own.length ? own : free), to = seat ? seat.at : this.spot(I); if (seat) seat.who = this; this.goal = null; this.route.length = 0; this.group = null; this.crossing = false;
    this.act = { k: 'inside', left: this.para ? rnd(...OUTING) : this.name ? own.length ? rnd(150, 330) : rnd(60, 180) : work ? rnd(70, 240) : rnd(8, 25) }; this.hidden = true; this.body.setEnabled(this.on); const N = this.inn = { seat, s: 0, path: [], to }; if (!I.visitors.includes(this)) I.visitors.push(this);
    if (D) { const g = I.gates[D.name]; N.y = g.y + I.D.base; N.path = [...g.in, ...(I.way(g.in.at(-1), to) || []), ...(seat ? [seat.at] : [])]; this.crowd.log[D.name + 'In']++; } else { this.pos.set(to[0], (I.room(...to)?.[4] ?? 2.47) + I.D.base, to[1]); N.y = this.pos.y; N.s = seat && !seat.stand ? 1 : 0; if (seat) this.h = seat.h; }
  }
  // Somewhere to stand around: near the lobby, the kitchen, the lounge. Never where somebody else already is.
  spot(I) {
    const roomy = (a, b) => [[1, 0], [0, 1]].every(([u, v]) => { let n = 0; for (const s of [-1, 1]) for (let k = 1; k < 16 && I.free(a + u * s * k, b + v * s * k); k++) n++; return n > 13; });      // room for somebody else to get by
    const V = [[146, 1033], [66, 936], [160, 838], [234, 900], [423, 520], [400, 640], [425, 560], [490, 685], [415, 640], [275, 850], [510, 250]], O = [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12], [0, 24], [0, -24]], taken = I.visitors.filter(o => o !== this && o.inn && !o.inn.seat && o.inn.to).map(o => o.inn.to);
    for (const o of O) for (const v of [...V].sort(() => Math.random() - .5)) { const a = v[0] + o[0], b = v[1] + o[1], w = I.world(a, b); if (I.free(a, b) && roomy(a, b) && !I.doors.some(d => Math.hypot(d.x - w[0], d.z - w[1]) < 1.3) && taken.every(t => Math.hypot(t[0] - w[0], t[1] - w[1]) > 1.05)) return w; }
    return I.world(...pick(V));
  }
  inside(dt, player, time) {
    const C = this.crowd, I = C.indoors, N = this.inn, p = this.pos, P = player.pos, d = Math.hypot(P.x - p.x, P.z - p.z), to = face(p.x, p.z, P.x, P.z); this.talk -= dt; this.rest -= dt; this.wave -= dt; let go = 0, want = this.h, still = true;
    if (this.talking) { if (!N.s) want = to; }
    else if (N.path.length) { if (N.s > 0) N.s = Math.max(0, N.s - dt * 1.1); else { const n = N.path[0], r = Math.hypot(n[0] - p.x, n[1] - p.z), last = N.path.length === 1; want = face(p.x, p.z, ...n); still = false;
      const ahead = q => { const x = q.x - p.x, z = q.z - p.z, r = Math.hypot(x, z); return r < .95 && r > .01 && Math.abs(q.y - p.y) < 1 && Math.abs(turn(this.h, face(p.x, p.z, q.x, q.z))) < .7; }, wait = (N.held || 0) < 2.5 && (ahead(P) || [...I.visitors, ...C.others || []].some(o => o !== this && o.g.visible && !o.seat && !(o.inn?.s > 0) && ahead(o.pos) && Math.abs(turn(this.h, o.h)) < 1.6)); N.held = wait ? (N.held || 0) + dt : Math.max(0, (N.held || 0) - dt * .4);
      go = wait ? 0 : Math.min(this.pace || 1.3, last && N.seat ? .25 + r * 1.6 : 9); if (Math.abs(turn(this.h, want)) > .9) go *= .35; if (r < (last ? .12 : .32)) { N.path.shift(); if (!N.path.length && N.exit) return this.emerge(N.exit); } } }
    else if (N.seat) { want = N.seat.h; if (!N.seat.stand && Math.abs(turn(this.h, want)) < .25) N.s = Math.min(1, N.s + dt * .9); if (N.s === 1) { p.x += (N.seat.at[0] - p.x) * ease(6, dt); p.z += (N.seat.at[1] - p.z) * ease(6, dt); } if ((this.act.left -= dt) < 0) this.comeOut(player); }
    else if ((this.act.left -= dt) < 0) this.comeOut(player);
    if (this.inn !== N) return; this.h += turn(this.h, want) * ease(6, dt); this.v += (go - this.v) * ease(7, dt); p.x -= Math.sin(this.h) * this.v * dt; p.z -= Math.cos(this.h) * this.v * dt; const f = I.room(p.x, p.z); if (f && !N.s && !this.talking) I.apart(p, [...I.visitors, ...C.others || []].filter(o => o !== this && !o.seat && !(o.inn?.s > 0)) .map(o => o.pos), dt); if (f && !N.s && !this.talking) I.apart(p, [P], dt, 1.8); if (f) N.y = f[4] + I.D.base; p.y += (N.y - p.y) * ease(12, dt); this.phase += this.v * dt * 3.5;
    this.g.position.copy(p); this.g.rotation.y = this.h; this.body.setTranslation(p, false); this.g.visible = this.on && d < 60; if (!this.g.visible) return; this.mesh.castShadow = false; const rel = turn(this.h, to), see = this.talking || (this.friend ? d < 2.2 : this.peek > 0); this.peek = (this.peek || 0) - dt; if ((N.next = (N.next || 0) - dt) < 0) { N.next = rnd(3, 10); N.glance = Math.random() < .5 ? rnd(-.6, .6) : 0; N.typing = Math.random() < .75; }
    if (!this.talking && d < 2.4 && this.rest < 0 && Math.abs(P.y - p.y) < 1.2 && player.speed < 3) { if (!this.friend) this.stranger(rel); else { this.rest = 40; this.say(passing(this, C.hour || 0), 2.6); } } this.lookY += ((see && Math.abs(rel) < 1.9 ? Math.max(-1.05, Math.min(1.05, rel)) : N.s ? N.glance || 0 : 0) - this.lookY) * ease(5, dt); this.lookX += ((N.s && !see ? -.1 : 0) - this.lookX) * ease(5, dt); const drop = N.s * .42;
    if (this.bubble) { this.bubble.visible = this.talk > 0 && d < 16 && !this.quiet && !this.still_; this.bubble.position.y = (this.name ? 2.12 : 1.95) - drop; } if (this.tag) { this.tag.visible = d < 14; this.tag.position.y = 1.93 - drop; } this.phone.visible = false; if (this.held) this.held.visible = false; this.ph = 0;
    if (N.s > 0) sit(this.rig, N.s * N.s * (3 - 2 * N.s), time + this.seed, { lookX: this.lookX, lookY: this.lookY, talk: this.talk, typing: N.typing && N.s === 1 && !this.talking }); else this.pose(time);
  }
  leaveDesk(D) { const I = this.crowd.indoors, N = this.inn, g = I.gates[D.name], out = [...g.out].reverse(); if (N.seat) { N.seat.who = null; } N.path = [...(I.way([this.pos.x, this.pos.z], out[0]) || []), ...out]; N.exit = D; N.seat = null; N.to = null; this.pace = rnd(1.15, 1.5); }
  emerge(D) { this.inn = null; const V = this.crowd.indoors.visitors, i = V.indexOf(this); if (i >= 0) V.splice(i, 1); if (this.tag) this.tag.position.y = 1.93; if (this.bubble) this.bubble.position.y = this.name ? 2.12 : 1.95; this.out_(D, true); }
  comeOut(player) { const C = this.crowd, D = pick(DOORS), free = C.door[D.name] || 0;
    if (C.now < free || (!this.inn && Math.hypot(player.pos.x - D.x, player.pos.z - D.z) < 1.4)) { this.act.left = rnd(5, 40); return; } C.door[D.name] = C.now + rnd(9, 26);   // one at a time, never a crowd at the door
    if (this.inn) this.leaveDesk(D); else this.out_(D); }
  out_(D, walked) {
    this.hidden = false; this.body.setEnabled(this.on); if (!walked) { this.pos.set(D.x, this.crowd.ground(D.x, D.z), D.z); this.fresh = true; this.h = face(D.x, D.z, ...D.via); this.v = 0; } this.out = [D.via]; this.from = null; this.cool = rnd(4, 15); this.cameOut = true; this.crowd.log[D.name + 'Out']++; if (this.para) { this.plan = Math.random() < .5 ? ['skulls', 'lap'] : ['lap', 'skulls']; const n = this.crowd.log.outings++; if (!n || Math.random() < (this.crowd.hour === 1 ? .55 : .8)) this.plan.splice(n && Math.floor(Math.random() * 3), 0, 'calm'); } /* a while under the tree on most walks, above all in the morning and the evening */ this.decide(); }
  arrive() {
    const g = this.goal, C = this.crowd; if (!g) return this.decide(); if (g.k === 'lap') { C.log.laps++; return this.decide(); } if (g.door) return this.goIn(g.door); if (g.k === 'bench') { this.goal = null; return C.picnic.arrive(this, g.seat); } if (g.k === 'calm') { C.errands.take(this).calm(g.spot || C.tree.spots[0], C.hour === 1 ? rnd(90, 170) : rnd(130, 240)); this.errand.over = pick(TREE.end); C.log.calm = (C.log.calm || 0) + 1; return this.say(pick(TREE.start), 4); } if (g.k === 'car') { this.hidden = true; this.body.setEnabled(false); this.g.visible = false; this.act = { k: 'inside', left: 1e9 }; this.goal = null; return this.car.leave(); }
    if (g.k === 'meet') { const o = g.who, d = Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z); if (o.errand?.still) return this.decide(); if (d < 2.4 || o.hidden || (this.tries = (this.tries || 0) + 1) > 4) { this.tries = 0; if (d < 3 && !o.errand && !o.group && !o.crossing && !o.hidden) return C.gather([this, o]); return this.decide(); } if (d < 18 && !o.crossing && C.safe(this.pos, o.pos)) { this.route = [{ x: o.pos.x, z: o.pos.z, end: true }]; return; } return this.decide(); }
    if (g.k === 'inside' && C.indoors) return this.goIn(DOORS.reduce((a, b) => Math.hypot(a.x - g.x, a.z - g.z) < Math.hypot(b.x - g.x, b.z - g.z) ? a : b));
    this.act = { k: g.k, left: g.k === 'inside' ? rnd(8, 22) : g.k === 'host' ? rnd(70, 130) : g.k === 'ledge' ? this.worked ? rnd(12, 25) : rnd(45, 80) : g.k === 'back' ? rnd(60, 130) : this.para && g.k === 'skulls' ? 110 : this.haunt ? g === this.haunt[0] ? rnd(35, 80) : rnd(10, 24) : rnd(9, 26), h: g.at ? face(g.x, g.z, ...g.at) : this.h }; if (g.k === 'inside') { this.hidden = true; this.body.setEnabled(false); }
  }
  // Step round whoever is in the way: keep right when meeting head-on, otherwise pass on the side with more room.
  around(h, reach, P) {
    const p = this.pos, fx = -Math.sin(h), fz = -Math.cos(h); let turnBy = 0; const look = (o, oh, v) => { const x = o.x - p.x, z = o.z - p.z; if (Math.abs(x) > 2.4 || Math.abs(z) > 2.4 || Math.abs(o.y - p.y) > 1.5) return; const f = x * fx + z * fz, s = -x * fz + z * fx; if (f < 0 || f > Math.min(2.2, reach) || Math.abs(s) > .8) return;
      const meeting = v > .3 && Math.cos(oh - h) < -.3, left = meeting ? s > .35 : s > .02; turnBy += (left ? 1 : -1) * (1 - f / 2.6) * (1.15 - Math.abs(s)); };
    for (const o of this.crowd.all) if (o !== this && o.on && !o.hidden) look(o.pos, o.h, o.v); look(P, 0, 0); return Math.max(-1, Math.min(1, turnBy));
  }
  update(dt, player, time) {
    if (this.up) return; if (this.errand) return this.errand.step(dt, player, time); if (this.inn) return this.inside(dt, player, time);
    const C = this.crowd, P = player.pos, p = this.pos, dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz), to = Math.atan2(-dx, -dz), close = !this.talking && d < 3.4 && Math.abs(P.y - p.y) < 2 && !player.intro && player.speed < 3 && !this.crossing && !this.hidden; this.rest -= dt; this.wave -= dt; this.talk -= dt; this.cool -= dt; if (this.talking) { this.chat = 1; this.rest = 16; }
    if (this.hidden) { this.g.visible = false; if (this.staff) { if ((this.act.left -= dt) < 0) this.comeOut(player); return; } if ((this.act.left -= dt) < 0 && d > 1.2) { this.hidden = false; this.body.setEnabled(this.on); this.h += Math.PI; this.decide(); } return; }
    if (close && this.atlas) { if (!(this.chat > 0) && this.rest < 0) { this.wave = 1.6; this.rest = 10; } this.chat = 3; if (this.talk < -1.1) this.lecture(); }
    else if (close && !this.friend) this.stranger(turn(this.h, to));
    else if (close && this.rest < 0 && !this.jog) { this.rest = 16; this.chat = 5; this.wave = 2; this.say(passing(this, C.hour || 0)); } else if (close && this.jog && this.rest < 0) { this.rest = 16; this.say(passing(this, C.hour || 0)); }
    this.chat = d < 4.6 ? this.chat - dt : 0; const G = this.group, host = this.act?.k === 'host'; let go = 0, want = this.h, stand = true;
    if (this.chat > 0) want = to;
    else if (G) { const i = G.who.indexOf(this), a = G.a + i / G.who.length * 6.283, tx = G.x + Math.sin(a) * G.r, tz = G.z + Math.cos(a) * G.r, r = Math.hypot(tx - p.x, tz - p.z); if (r > .3 && G.t < 5) { go = Math.min(1.1, r * 2); want = face(p.x, p.z, tx, tz); } else want = face(p.x, p.z, G.x, G.z); }
    else if (this.act) { want = this.act.h; if (host && !C.talkAt && this.talk < -6 && d < 30 && C.list.some(q => q !== this && q.on && q.act?.k === 'skulls')) this.lecture(); if ((this.act.left -= dt) < 0) this.decide(); }
    else if (this.route.length) { if (!this.from && this.route[0].path) this.from = { x: p.x, z: p.z };   // walk the route, keeping right on the paths
      const n = this.route[0], q = this.from || p, L = Math.hypot(n.x - q.x, n.z - q.z) || 1, ux = (n.x - q.x) / L, uz = (n.z - q.z) / L, o = n.path && L > 2 ? .5 : 0, ex = n.x - uz * o, ez = n.z + ux * o, r = Math.hypot(ex - p.x, ez - p.z), s = (p.x - q.x) * ux + (p.z - q.z) * uz, ahead = Math.min(L, s + 1.2);
      const tx = r < 1.4 || !n.path ? ex : q.x + ux * ahead - uz * o, tz = r < 1.4 || !n.path ? ez : q.z + uz * ahead + ux * o; want = face(p.x, p.z, tx, tz); stand = false; const k = this.crossing ? null : C.skirt(this, p, ex, ez), parked = k?.on && r < 5; if (k) want = face(p.x, p.z, k.x, k.z); want += this.around(want, n.end ? r : 9, P);
      if (n.cross && !this.crossing) { if (!n.cross.walk) { go = 0; stand = true; if (!this.pushing) n.cross.ask(this); } else this.crossing = true; }
      const wait = !this.crossing && C.blocked(this, player); if (!stand) go = wait ? 0 : this.crossing ? 2.25 : this.pace; if (wait) { if ((this.stuck += dt) > 4) { this.stuck = 0; this.route.length = 0; this.out = []; this.decide(); this.from = null; } }
      if (r < (n.end ? (r < .95 && C.list.some(q => q !== this && q.on && !q.hidden && Math.hypot(q.pos.x - n.x, q.pos.z - n.z) < .5) ? .95 : .22) : n.path ? .9 : .5) || (n.path && s > L) || parked) { this.from = { x: n.x, z: n.z }; this.route.shift(); if (this.crossing && !this.route[0]?.cross) this.crossing = false; if (!this.route.length) { this.from = null; this.arrive(); } }
    } else this.decide();
    { const k = tapping(this, dt); if (k) { want = k.want; go = k.go; stand = !go; } }
    this.h += turn(this.h, want) * ease(stand ? 4 : 6, dt); if (go && Math.abs(turn(this.h, want)) > 1.2) go *= .3; this.v += (go - this.v) * ease(6, dt);
    let mx = -Math.sin(this.h) * this.v * dt, mz = -Math.cos(this.h) * this.v * dt; if (!host && !this.crossing) for (const o of C.all) if (o !== this && o.on && !o.hidden) { const x = p.x - o.pos.x, z = p.z - o.pos.z, r = Math.hypot(x, z); if (r < .62 && r > .001) { const into = Math.min(0, (mx * x + mz * z) / r); mx -= into * x / r; mz -= into * z / r; const k = (.62 - r) * (stand ? 1.8 : 5) * dt / r; mx += x * k - z * k * .5; mz += z * k + x * k * .5; } }
    for (const t of C.trees.get(`${Math.floor(p.x / 4)},${Math.floor(p.z / 4)}`) || []) { const x = p.x - t[0], z = p.z - t[1], r = Math.hypot(x, z), R = t[2]; if (r < R && r > .001) { const k = (R - r) * 6 * dt / r; mx += x * k - z * k * .6; mz += z * k + x * k * .6; } }
    if (mx * mx + mz * mz > 1e-9 && !DOORS.some(D => Math.hypot(D.x - p.x, D.z - p.z) < 5.5)) { const m = C.slide(p, mx, mz), want = Math.hypot(mx, mz); this.jam = go > .5 && m.x * mx + m.z * mz < want * want * .25 ? (this.jam || 0) + dt : 0; mx = m.x; mz = m.z; if (this.jam > 1.2 && this.side && !this.shun) { this.jam = 0; this.shun = this.side; this.side = null; } if (this.jam > 2.5) { this.jam = 0; this.shun = null; const D = this.goal?.door; if (D && Math.hypot(D.x - p.x, D.z - p.z) < 9) { this.route.length = 0; return this.goIn(D); }
      this.jams = this.jamAt && Math.hypot(this.jamAt.x - p.x, this.jamAt.z - p.z) < 2 ? this.jams + 1 : 1; this.jamAt = { x: p.x, z: p.z }; if (this.jams > 2 && d > 70) { const n = C.near(p.x, p.z); p.set(n.x, C.ground(n.x, n.z), n.z); mx = mz = 0; this.jams = 0; this.fresh = true; } /* wedged in a corner nobody can see: step back onto the path */  this.route.length = 0; this.out = []; this.from = null; this.decide(); } }
    p.x += mx; p.z += mz; const y = C.ground(p.x, p.z); p.y = this.fresh ? y : p.y + (y - p.y) * ease(12, dt); this.fresh = false; this.g.position.copy(p); this.g.rotation.y = this.h; this.body.setTranslation(p, false);
    if (this.bubble) this.bubble.visible = this.talk > 0 && d < 22 && !this.quiet && !this.still_; if (this.tag) this.tag.visible = d < 22;
    const far = C.eye.distanceTo(p); this.g.visible = far < 300; this.mesh.castShadow = far < 60; if (far > 170 || !this.g.visible) return;
    this.peek = (this.peek || 0) - dt; const eyes = this.chat > 0 || (this.friend ? d < 6 && !G && !player.intro : this.peek > 0), rel = turn(this.h, to), see = eyes && Math.abs(rel) < 1.9, e = ease(6, dt), onPhone = !see && !G && !this.jog && (this.act?.k === 'phone' || (this.scroll && !stand)); this.ph = (this.ph || 0) + ((onPhone ? 1 : 0) - (this.ph || 0)) * ease(5, dt);
    this.show_ = (this.show_ || 0) - dt; this.hd = (this.hd || 0) + ((this.atlas && this.show_ > 0 && this.v < .4 ? 1 : 0) - (this.hd || 0)) * ease(5, dt);
    this.lookY += ((see ? Math.max(-1.05, Math.min(1.05, rel)) : G ? .5 * Math.sin(time * .8 + this.seed) : stand && !onPhone ? .55 * Math.sin(time * .35 + this.seed) : 0) - this.lookY) * e; this.lookX += ((see ? -.02 : onPhone ? -.5 : this.act?.k === 'skulls' || (this.act?.k === 'look' && p.x > 40 && p.x < 62 && p.z > -65 && p.z < -60) ? -.42 : 0) - this.lookX) * e;
    this.phase += this.v * dt * (this.v > 2.2 ? 2.75 : 3.5); this.pose(time); hand(this, dt);
  }
  pose(time) {
    const R = this.rig, p = this.phase, run = Math.min(1, Math.max(0, (this.v - 1.9) / .9)), A = Math.min(1, this.v / 1.4) * (.42 + .32 * run), t = time + this.seed, still = 1 - Math.min(1, this.v / .5), sway = Math.sin(t * .7) * still, ph = this.ph || 0, hd = this.hd || 0;
    R.root.position.y = (Math.abs(Math.cos(p)) - 1) * .045 * A / .45; R.pose('hips', -.06 * run, Math.sin(p) * .03 * A + sway * .022); R.pose('spine', Math.sin(t * 1.6) * .008 - .07 * run, -Math.sin(p) * .05 * A - sway * .024, -Math.sin(p) * .10 * A + this.lookY * .18); R.pose('head', this.lookX + .05 * run + (this.talk > 0 ? .04 * Math.sin(t * 4) : 0), 0, this.lookY * .72);
    const w = Math.max(0, Math.min(1, Math.min(this.wave, 2 - this.wave) * 4)) * (1 - hd), g = (this.talk > 0 ? 1 : this.group ? .35 : 0) * still * (.55 + .45 * Math.sin(t * .9));
    for (const [i, s] of ['L', 'R'].entries()) {
      const a = p + i * Math.PI, d = i ? 1 : -1, hi = i ? w : 0, hold = i ? hd : 0, m = (x, y, z, q) => { let v = x + (y - x) * hi; v += (z - v) * (i ? ph : ph * .25); return v + (q - v) * hold; };
      R.pose('thigh' + s, Math.sin(a) * A * 1.05 + .02, -sway * .022 + d * .01); R.pose('shin' + s, -Math.max(0, Math.cos(a)) * A * (1.35 + .8 * run) - .03);
      R.pose('arm' + s, m(-Math.sin(a) * A * .85 + g * .22, .35, .42, .62 + .05 * Math.sin(t * 1.3)), m(-d * .05, d * 2.15, -.12 * d, -.05)); R.pose('fore' + s, m(.12 + A * .35 + run * .9 + g * (.95 + .25 * Math.sin(t * 2.1 + i * 2)), .2, 1.5, .98), m(0, .38 * Math.sin(time * 9), -.25 * d, -.1));
    }
    this.phone.visible = ph > .5 && hd < .3; if (this.held) this.held.visible = hd > .25;
    this.grip(t);
  }
  // The phone or the cast goes where the right hand is.
  grip(t) {
    const R = this.rig; if (this.phone.visible || this.held?.visible) { this.g.updateMatrixWorld(true); const f = this.rig.bones.foreR.o; f.getWorldPosition(V); f.getWorldQuaternion(Q); W1.set(0, 1, 0).applyQuaternion(Q).multiplyScalar(.335 * R.root.scale.x).add(V); this.g.worldToLocal(W1);
      if (this.held?.visible) { this.held.position.copy(W1); this.held.position.y += .035; this.held.rotation.y = -.25 + .55 * Math.sin(t * .8); } else { this.phone.position.copy(W1); this.phone.position.y += .05; this.phone.position.z -= .01; this.phone.rotation.set(-.75, 0, 0); } }
  }
}
const V = new THREE.Vector3(), W1 = new THREE.Vector3(), Q = new THREE.Quaternion();

// The same body with room for clothes of its own: what stays the same (points, bones) is shared instead of copied for each person.
const alike = g => { const o = new THREE.BufferGeometry(); o.name = g.name; for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(g.index); for (const k in g.morphAttributes) o.morphAttributes[k] = g.morphAttributes[k]; o.morphTargetsRelative = g.morphTargetsRelative; for (const q of g.groups) o.addGroup(q.start, q.count, q.materialIndex); o.boundingBox = g.boundingBox?.clone() ?? null; o.boundingSphere = g.boundingSphere?.clone() ?? null; o.drawRange = { ...g.drawRange }; o.userData = g.userData; return o; };
// Asked for every metre of every way on foot: is this spot inside the box round a lane, six metres wider? Only then are its points gone through.
const nearLane = (l, p) => { let b = l.box_; if (!b || b[4] !== l.pts.length) { b = l.box_ = [1e9, -1e9, 1e9, -1e9, l.pts.length]; for (const q of l.pts) { if (q[0] < b[0]) b[0] = q[0]; if (q[0] > b[1]) b[1] = q[0]; if (q[1] < b[2]) b[2] = q[1]; if (q[1] > b[3]) b[3] = q[1]; } } return p.x > b[0] - 6 && p.x < b[1] + 6 && p.z > b[2] - 6 && p.z < b[3] + 6; };
export class People {
  static async load(bones, ...a) { const sk = await loadModel('skulls'), skulls = {}; sk.updateMatrixWorld(true); sk.traverse(o => { if (o.isMesh) skulls[o.name] = o.geometry.clone().applyMatrix4(o.matrixWorld); });
    return new People(bones, skulls, ...a); }
  constructor(bones, skulls, scene, world, terrain, physics, traffic, open, indoors) {
    this.indoors = indoors; if (indoors) indoors.visitors = [];
    Object.assign(this, { bones, models: {}, files: new Map(), wanted: [], due: [], open_: 0, skulls, door: {}, now: 0, groups: [], parts: { staff: 0, jog: 0, student: 0 }, tick: 0, log: { frontIn: 0, frontOut: 0, backIn: 0, backOut: 0, laps: 0, stall: 0, deep: 0, outings: 0, duo: 0 }, scene, terrain, physics, traffic, open, list: [], all: [], cast: [], eye: new THREE.Vector3(), count: 0 }); this.cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, side: THREE.DoubleSide, shadowSide: THREE.BackSide, envMapIntensity: .8 }); dissolve(mood(this.cloth), .25, .45); this.cloth.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aPat;varying vec4 vPat;varying vec3 vRest,vRn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPat=aPat;vRest=position;vRn=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vPat;varying vec3 vRest,vRn;float band(float x,float w,float a){float d=abs(fract(x)-.5);return mix(1.-smoothstep(w*.5-a,w*.5+a,d),w,smoothstep(.25,.7,a));}').replace('#include <color_fragment>', `#include <color_fragment>
        {float id=floor(vPat.w+.5);if(id>1.5){vec2 p=vec2(abs(vRn.x)>.75?vRest.z:vRest.x,vRest.y);float k=0.;vec2 f=fwidth(p);
        if(id<2.5){vec2 a=f/.085;k=.42*band(p.x/.085,.42,a.x)+.42*band(p.y/.085,.42,a.y)+.3*max(band(p.x/.085+.5,.05,a.x),band(p.y/.085+.5,.05,a.y));}
        else if(id<3.5)k=band(p.y/.062,.42,f.y/.062);
        else if(id<4.5){vec2 q=p/.034;q.x+=.5*mod(floor(q.y),2.);float a=length(f)/.034;k=mix(1.-smoothstep(.17-a*.5,.17+a*.5,length(fract(q)-.5)),.09,smoothstep(.35,.9,a));}
        else if(id<5.5)k=.6*band(p.x/.022,.16,f.x/.022);
        else{vec2 q=p/.074,a=f/.074;vec3 g=diffuseColor.rgb,n=vec3(.010,.014,.034),b=vec3(.004,.005,.007);      // flannel: green, navy and black threads crossing, thin tan lines on top
          vec3 u=mix(mix(g,n,band(q.x,.5,a.x)),b,band(q.x+.25,.13,a.x)+band(q.x-.25,.13,a.x)),v=mix(mix(g,n,band(q.y,.5,a.y)),b,band(q.y+.25,.13,a.y)+band(q.y-.25,.13,a.y));
          diffuseColor.rgb=(u+v)*.5;k=.5*(band(q.x+.5,.055,a.x)+band(q.y+.5,.055,a.y))+.2*(band(q.x,.035,a.x)+band(q.y,.035,a.y));}
        diffuseColor.rgb=mix(diffuseColor.rgb,vPat.rgb,clamp(k,0.,1.));}}`); }; this.plaster = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 }); this.phoneG = new THREE.BoxGeometry(.072, .15, .009); this.phoneM = new THREE.MeshStandardMaterial({ color: 0x0b0d10, roughness: .15, metalness: .4 });
    this.trees = new Map(); for (const [x, z, h] of world.trees) for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const k = `${Math.floor(x / 4) + i},${Math.floor(z / 4) + j}`; if (!this.trees.has(k)) this.trees.set(k, []); this.trees.get(k).push([x, z, trunkRadius(h) + .42]); }
    this.tree = shade(world, (x, z) => this.ground(x, z)); this.graph(world); this.table(); this.addCast();
  }
  // Cars left on somebody's way: which corner to head for, or null when the way to (x, z) is clear. Which side they chose is kept in q.side.
  skirt(q, p, x, z) {
    const L = this.standing?.(); if (!L) return null; for (const { c, W, L: len } of L) {
      if (Math.abs(c.x - p.x) > 9 || Math.abs(c.z - p.z) > 9 || Math.abs((c.y ?? p.y) - p.y) > 1.6) continue; const S = Math.sin(c.h), C = Math.cos(c.h), to = (x, z) => [(x - c.x) * C - (z - c.z) * S, (x - c.x) * S + (z - c.z) * C], a = to(p.x, p.z); let b = to(x, z); const far = Math.hypot(b[0] - a[0], b[1] - a[1]); if (far > 7) b = [a[0] + (b[0] - a[0]) * 7 / far, a[1] + (b[1] - a[1]) * 7 / far];
      const hit = (a, b, m) => { let lo = 0, hi = 1; for (const [i, h] of [[0, W / 2 + m], [1, len / 2 + m]]) { const d = b[i] - a[i]; if (Math.abs(d) < 1e-6) { if (Math.abs(a[i]) >= h) return false; continue; } const s = (-h - a[i]) / d, t = (h - a[i]) / d; lo = Math.max(lo, Math.min(s, t)); hi = Math.min(hi, Math.max(s, t)); } return hi - lo > 1e-3; };
      if (!hit(a, b, .42)) continue; const w = W / 2 + .75, l = len / 2 + .75; let best = null, m = 1e9; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const k = [i * w, j * l], r = Math.hypot(k[0] - a[0], k[1] - a[1]); if (r < .35 || hit(a, k, .1)) continue; const s = r + Math.hypot(b[0] - k[0], b[1] - k[1]) + (hit(k, b, .42) ? 3 : 0) - (q.side?.c === c && q.side.i === i && q.side.j === j ? 1.6 : 0) + (q.shun?.c === c && q.shun.i === i ? 9 : 0); if (s < m) { m = s; best = { c, i, j, k }; } }
      if (!best) continue; q.side = best; return { x: c.x + best.k[0] * C + best.k[1] * S, z: c.z - best.k[0] * S + best.k[1] * C, on: Math.abs(b[0]) < W / 2 + .42 && Math.abs(b[1]) < len / 2 + .42 };
    }
    q.side = null; return null;
  }
  // The same collide-and-slide the player uses, with the probe lifted clear of kerbs and floors.
  slide(p, x, z) {
    const W = this.physics.world; if (!this.probe) { this.probe = W.createCollider(RAPIER.ColliderDesc.capsule(.35, .24).setSensor(true).setTranslation(0, 500, 0)); this.ctl = W.createCharacterController(.02); this.ctl.disableAutostep(); this.ctl.disableSnapToGround(); }
    this.probe.setTranslation({ x: p.x, y: p.y + 1.05, z: p.z }); this.ctl.computeColliderMovement(this.probe, { x, y: 0, z }, RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC | RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, undefined, c => !this.physics.soft.has(c.handle)); const m = this.ctl.computedMovement(), o = { x: m.x, z: m.z }; this.probe.setTranslation({ x: 0, y: 500, z: 0 }); return o;
  }
  // feet follow the ground, and the front stairs where there are some
  ground(x, z) {
    if (x > -119.2 && x < -112.2 && z > -141.5 && z < -133.8) return Math.max(1.7, this.ground_(x, z)); return this.ground_(x, z);   // the paved porch at the front doors is higher than the land under it
  }
  ground_(x, z) {
    const y = this.terrain.padAt?.(x, z) ?? this.terrain.heightAt(x, z); if (x < -119 && x > -131.5 && z > -132 && z < -126) { const r = this.stair ||= new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); r.origin.x = x; r.origin.y = 6; r.origin.z = z; const h = this.physics.world.castRay(r, 9, true, RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC | RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC, undefined, undefined, undefined, c => !this.physics.soft.has(c.handle)); if (h) return 6 - h.timeOfImpact + .01; }
    if (x > -211.6 && x < -198.9 && z > 484.7 && z < 494.8) { const r = this.stair ||= new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); r.origin.x = x; r.origin.y = 1.4; r.origin.z = z; const h = this.physics.world.castRay(r, 9, true, RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC | RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC, undefined, undefined, undefined, c => !this.physics.soft.has(c.handle)); if (h) return Math.max(y, 1.4 - h.timeOfImpact) + .01; }      // the steps, ramp and landing of Technology Hall
    return y + .01;
  }
  // Footpaths as a graph. Anything that would lead across Sparkman, into a building or into water is left out.
  graph(world) {
    const N = new Map(), node = ([x, z]) => { const k = `${x.toFixed(1)},${z.toFixed(1)}`; if (!N.has(k)) N.set(k, { x, z, to: [] }); return N.get(k); }, g = this.terrain.g, lanes = this.traffic.lanes.flatMap(l => l.pts.filter((_, i) => i % 3 === 0));
    // is one of these points closer than r? They are sorted into squares of that size first: there are many thousands of them, and this is asked for every step of every path
    const about = (list, r) => { const M = new Map(), key = (i, j) => i * 65536 + j; for (const p of list) { const k = key(Math.floor(p[0] / r), Math.floor(p[1] / r)); M.has(k) ? M.get(k).push(p) : M.set(k, [p]); } return (x, z) => { const i = Math.floor(x / r), j = Math.floor(z / r); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const p of M.get(key(a, b)) || []) if (Math.hypot(p[0] - x, p[1] - z) < r) return true; return false; }; }, trunk = about(world.trees, .7), road = about(lanes, 5);
    const ok = (x, z) => this.terrain.inside(x, z, 14) && !(x > -131 && x < -119 && z > -137 && z < -116) && !this.physics.lakeAt(x, z) && !trunk(x, z) && !road(x, z) && this.open(x, z, true);
    for (const r of world.roads) if (r.kind === 'footway' && !r.signal) for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2) || 1; let good = true; for (let k = 0; k <= n && good; k++) good = ok(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); if (good) { const A = node(a), B = node(b); if (A !== B) { A.to.push(B); B.to.push(A); } } }
    const W = node([-22.13, -83.94]), K = [node([-22.13, -83.94]), node([5.5, -84]), node([14.59, -94.04])]; W.to.push(K[1]); K[1].to.push(W, K[2]); K[2].to.push(K[1]); K[0].cross = K[1]; K[1].cross = K[0]; K[0].sig = K[1].sig = this.traffic.know;
    for (const c of world.crossings || []) { const a = node(c.a), b = node(c.b); a.to.push(b); b.to.push(a); a.cross = b; b.cross = a; a.sig = b.sig = this.traffic[c.sig]; }
    for (const r of world.roads) if (r.signal === true) { const a = node(r.pts[0]), b = node(r.pts.at(-1)); a.to.push(b); b.to.push(a); a.cross = b; b.cross = a; a.sig = b.sig = this.traffic.tech; }   // both crosswalks at Technology Drive
    for (const [a, b] of [[[-22.13, -83.94], [-46, -82]]]) { const A = node(a), B = this.closest(N, b, A); if (B) { A.to.push(B); B.to.push(A); } }
    this.comps = 0; const seen = new Set(); this.edges = []; for (const s of N.values()) { if (seen.has(s)) continue; const q = [s], comp = []; seen.add(s); while (q.length) { const n = q.pop(); comp.push(n); for (const m of n.to) if (!seen.has(m)) { seen.add(m); q.push(m); } } const e = comp.flatMap(a => a.to.map(b => ({ a, b, L: Math.hypot(a.x - b.x, a.z - b.z) }))); if (e.reduce((t, x) => t + x.L, 0) > 90) { comp.forEach(n => n.id = this.comps); this.comps++; this.edges.push(...e); } }
    const hot = [[20, 60], [-90, -125], [40, -190], [15, -60], [200, -260]]; let sum = 0; for (const e of this.edges) { const d = Math.min(...hot.map(h => Math.hypot(h[0] - e.a.x, h[1] - e.a.z))); e.w = sum += e.L / (1 + (d / 60) ** 2); } this.sum = sum; this.nodes = [...new Set(this.edges.map(e => e.a))]; this.spots = SPOTS.filter(s => Math.hypot(...(n => [n.x - s.x, n.z - s.z])(this.near(...(s.via?.[0] || [s.x, s.z])))) < 60);
  }
  closest(N, [x, z], not) { let b = null, d = 40; for (const n of N.values()) if (n !== not && n.to.length) { const e = Math.hypot(n.x - x, n.z - z); if (e < d) { d = e; b = n; } } return b; }
  // The nearer end of the closest path. (The closest corner alone could belong to a path across the road.)
  near(x, z) { let b = null, d = 1e9; for (const { a, b: c } of this.edges) { if (a.cross === c) continue; const ux = c.x - a.x, uz = c.z - a.z, t = Math.min(1, Math.max(0, ((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz || 1))), e = Math.hypot(a.x + ux * t - x, a.z + uz * t - z); if (e < d) { d = e; b = t < .5 ? a : c; } } return b; }
  // Where to step onto the paths from here: the closest point that can be reached without crossing a road, pond or wall.
  join(x, z) { return drain(this.join_(x, z)); }
  *join_(x, z) {      // in pieces, for src/people/ways.js; the same with the way below
    const at = []; for (const { a, b: c } of this.edges) { if (a.cross === c) continue; const ux = c.x - a.x, uz = c.z - a.z, t = Math.min(1, Math.max(0, ((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz || 1))), px = a.x + ux * t, pz = a.z + uz * t; at.push({ n: t < .5 ? a : c, x: px, z: pz, d: Math.hypot(px - x, pz - z) }); }
    yield; at.sort((p, q) => p.d - q.d); for (let i = 0; i < Math.min(160, at.length) && at[i].d > .8; i += 2) { yield; if (yield* this.safe_({ x, z }, at[i])) return at[i]; } return at[0];
  }
  get doorways() { return [...DOORS, { name: 'west', x: GATE.in[0][0], z: GATE.in[0][1], via: VIA }]; }
  // Shortest walk between two path corners, or a wander of a few hundred metres when there is no goal.
  way(a, b) { return drain(this.way_(a, b)); }
  *way_(a, b) {
    const D = new Map([[a, 0]]), from = new Map(), open = [a], done = new Set(); let far = null; const limit = rnd(90, 260); let t = 0;
    while (open.length) { if (!(++t % 60)) yield; let k = 0; for (let i = 1; i < open.length; i++) if (D.get(open[i]) < D.get(open[k])) k = i; const n = open.splice(k, 1)[0]; if (done.has(n)) continue; done.add(n); if (n === b) break; if (!b && D.get(n) > limit) { far = n; break; } far = n; for (const m of n.to) { const e = D.get(n) + Math.hypot(m.x - n.x, m.z - n.z) * (m.cross === n ? 1.6 : 1); if (e < (D.get(m) ?? 1e9)) { D.set(m, e); from.set(m, n); open.push(m); } } }
    const out = []; let n = b && done.has(b) ? b : far; while (n) { out.unshift({ x: n.x, z: n.z, path: true, cross: from.get(n)?.cross === n && n.sig }); n = from.get(n); } return out;
  }
  spot() { let e; do { const r = Math.random() * this.sum; e = this.edges.find(x => x.w >= r); } while (e.a.cross === e.b); return { a: e.a, b: e.b, s: Math.random() * e.L }; }
  blocked(p, player) {
    const fx = -Math.sin(p.h), fz = -Math.cos(p.h), hit = (x, z, r, side) => { const dx = x - p.pos.x, dz = z - p.pos.z, f = dx * fx + dz * fz; return f > 0 && f < r && Math.abs(dx * fz - dz * fx) < side; };
    for (const c of this.traffic.loop.cars) if (c.on && c.v > .2 && hit(c.x, c.z, 6, 3)) return true; const q = this.traffic.guest; if (q?.on && q.v > .2 && hit(q.x, q.z, 6, 3)) return true; const t = this.traffic.truck; if (t?.on && t.v > .2 && hit(t.x, t.z, 9, 3)) return true; return false;
  }
  // Two people meeting stop for a chat; a passer-by may join.
  gather(who) { const x = who.reduce((s, p) => s + p.pos.x, 0) / who.length, z = who.reduce((s, p) => s + p.pos.z, 0) / who.length, g = { who, x, z, r: .68, a: Math.atan2(who[0].pos.x - x, who[0].pos.z - z), t: 0, end: rnd(11, 26), say: 1 }; for (const p of who) p.group = g; this.groups.push(g); this.chats = (this.chats || 0) + 1; return g; }
  // Paradox is on the way to the table: Atlas heads back there too.
  // Everyone who stops to chat follows a short script, so each line answers the one before.
  script(g) {
    const has = k => g.who.find(p => p[k]), first = (...a) => { const at = p => a.includes(p) ? a.indexOf(p) : 9; g.who.sort((p, q) => at(p) - at(q)); }, A = has('para'), V = has('ml'), T = has('atlas'), D = g.who.find(p => p.kind === 'dot'), H = g.who.find(p => p.kind === 'helm'), N = !T && g.who.find(p => p.kind === 'nexus'), W = l => l.map(x => [x]);
    let set = g.who.filter(p => p.geek).length * 2 > g.who.length ? WORK : CAMPUS; if (A && V) { set = DUO; first(A, V); } else if (D && H) { set = COUPLE; first(D, H); } else if (N) { set = HUB; first(N, g.who.find(p => p !== N)); } else if (g.who.find(p => p.kind === 'token') && g.who.every(p => p.geek)) { set = MODELS; first(g.who.find(p => p.kind === 'token')); } else if (T) { set = A ? DEEP : STALL; first(g.who.find(p => p !== T), T); }
    let L; do L = pick(set); while (set.length > 2 && (L === this.last1 || L === this.last2)); this.last2 = this.last1; this.last1 = L; g.duo = set === DUO; return Array.isArray(L[0]) ? L : W(L);
  }
  duo(g, dt) {
    if (g.who.length < 2) return; if (!g.L) { g.L = this.script(g); g.cast = [...g.who]; g.i = 0; g.say = 1.2; g.end = g.t + 40; }
    if ((g.say -= dt) > 0) return; const L = g.L[g.i]; if (!L) { g.end = Math.min(g.end, g.t + 1); g.say = 9; return; }
    const c = g.cast.filter(p => g.who.includes(p)), sp = c[g.L.length > 2 && c.length > 2 && g.i > 1 && g.i % 2 === 0 && !g.duo && c[0].kind !== 'dot' && !c[1].atlas ? 2 + (g.i / 2 - 1) % (c.length - 2) : g.i % 2] || c[0], t = 1.9 + L[0].length * .05; for (const o of c) if (o !== sp && o.bubble) o.talk = Math.min(o.talk, .2);
    if (L[1] && sp.atlas) sp.hold(L[1]); sp.say(L[0], t); this.ties?.heard(sp, c, L[0]); g.say = t + .25 + Math.random() * .5; g.i++; if (g.i === g.L.length) g.end = g.t + t + 1.5; if (g.duo) this.log.duo++;
  }
  // ---- talking with the player
  nearby(player) {
    if (player.intro || player.bike || player.skate) return null; const P = player.pos; let b = null, m = 2.7; for (const p of [...this.all, ...this.others || []]) { if (!p.on || p.coming || p.riding || (p.hidden && !p.inn) || p.crossing || ((p.indoor || p.inn) && !p.g.visible) || Math.abs(p.pos.y - P.y) > 1.5) continue; const dx = p.pos.x - P.x, dz = p.pos.z - P.z, d = Math.hypot(dx, dz), off = Math.abs(turn(player.yaw, Math.atan2(-dx, -dz))), s = d + off * .8; if (off < (player.seat ? 3.2 : 1.25) && d < 2.7 && s < m + 1) { m = s - 1; b = p; } } return b;
  }
  hint(player) { const T = this.talk; if (T) return T.offer && !T.q && !T.live ? '' : T.q || T.live || T.typing ? '' : this.chatty && this.canChat() ? 'O  say something' : (T.asks.length ? 'O  keep talking' : 'O  say bye') + (document.body.classList.contains('touch') ? '' : ', Enter to type'); const p = this.nearby(player); return p ? `O  talk to ${p.name || 'the ' + p.talkAs.is.toLowerCase()}` : ''; }
  start(player) { const p = this.nearby(player); if (!p) return false; this.talk = new Talk(p, this.hour || 0); p.talking = true; p.jamAt = null; this.onTalk?.(this.talk); this.log.talks = (this.log.talks || 0) + 1; this.aim = .9; this.speak(); this.chatty?.(); return true; }
  speak() { const { p, line, hold } = this.talk; if (p.bubble) p.bubble.visible = false; p.talk = 1 + line.length * .045; p.quiet = true; if (hold && p.atlas) { p.hold(hold); p.show_ = 30; } }
  next() { const T = this.talk; if (!T || T.live || T.typing || this.chatty?.()) return; if (T.q) { T.answer(); this.speak(); } else if (T.ask()) T.p.talk = 0; else this.stop(T.line); }
  stop(line) { const { p } = this.talk; for (const q of this.talk.group || []) if (q !== p) { q.talking = false; q.quiet = false; } this.talk = null; this.onStop?.(); p.talking = false; p.quiet = false; p.chat = .8; p.show_ = Math.min(p.show_ || 0, 2); p.rest = 25; p.cool = Math.max(p.cool, 12); p.say(line, 2.6); if (!p.atlas) p.wave = 1.6; }
  // Turn to face each other at the start; walking away ends it.
  converse(dt, player) {
    const T = this.talk; if (!T) return; const { p } = T, dx = p.pos.x - player.pos.x, dz = p.pos.z - player.pos.z, d = Math.hypot(dx, dz), to = Math.atan2(-dx, -dz); if (!p.on || d > (player.wheel ? 9.5 : T.group?.size > 1 ? 7 : 3.8) || player.mode !== 'walk' && !player.wheel) return this.stop(T.walkOff()); if (player.wheel) { this.aim = 0; if (p.errand?.kind === 'follow' && !T.live && !T.typing && !T.q && T.idle > 1.6) return this.stop('Coming.'); }      // through the car window
    if (T.typing || T.live) T.idle = 0; if (T.q) { if ((T.wait -= dt) < 0) { T.answer(); this.speak(); } } else if ((T.idle += dt) > 14 + T.line.length * .08) return this.stop(T.walkOff());
    if ((this.aim -= dt) > 0) { const e = ease(7, dt); player.yaw += turn(player.yaw, to + (player.third ? .22 : 0)) * e; player.pitch += ((p.errand?.low || 0) > .3 && !player.seat ? -.32 - player.pitch : -.04 - player.pitch) * e; if (player.speed < .3 && !player.seat) player.heading += turn(player.heading, to) * e; }
  }
  callAtlas() { const A = this.list.find(p => p.atlas); if (!A || A.errand || A.goal === HOST || A.hidden || A.group || A.crossing || A.route[0]?.cross) return; if (!A.act) A.out = []; A.visit = HOST; A.route = []; A.from = null; A.decide(); }
  // Visitors come to the skull table, and talk with Atlas about human evolution.
  stall(dt) {
    const A = this.list.find(p => p.atlas), ready = A && A.on && !A.talking && A.act?.k === 'host', seats = this.spots.filter(q => q.k === 'skulls'), guests = this.list.filter(p => p.on && !p.talking && p.act?.k === 'skulls'); if (!ready) { this.talkAt = null; return; }
    const deep = guests.find(p => p.para); if (this.list.some(p => p.para && p.goal?.k === 'skulls')) A.act.left = Math.max(A.act.left, 15);
    if ((this.invite = (this.invite ?? 4) - dt) < 0) { this.invite = rnd(18, 40); const seat = seats.find(q => !this.list.some(p => p.goal === q)), who = this.list.filter(p => p.on && !p.errand && p !== A && !p.owner && !p.para && !p.hidden && !p.group && !p.crossing && !p.route[0]?.cross && !p.jog && !p.act && p.goal?.k !== 'skulls' && p.goal?.k !== 'lap' && Math.hypot(p.pos.x - TABLE.x, p.pos.z - TABLE.z) < 140 && this.safe(p.pos, this.join(p.pos.x, p.pos.z)))      /* the distance first: looking for a way for everybody on the map stopped the game for a moment */; if (seat && who.length) { const p = pick(who); p.visit = seat; p.from = null; p.route = []; p.out = []; p.decide(); } }
    const T = this.talkAt; if (!T) { if (guests.length && A.chat <= 0 && (this.quiet = (this.quiet ?? 1) - dt) < 0) { const B = deep ? DEEP : STALL; let n; do n = Math.floor(Math.random() * B.length); while (B[n] === this.lastTopic || B[n] === this.topicBefore); this.topicBefore = this.lastTopic; this.lastTopic = B[n]; this.talkAt = { who: deep || pick(guests), L: B[n], i: 0, t: 0 }; } return; }
    if (!guests.includes(T.who) || A.chat > 0) { this.talkAt = null; this.quiet = 4; return; } T.who.act.left = Math.max(T.who.act.left, 7); A.act.left = Math.max(A.act.left, 7); if ((T.t -= dt) > 0) return; const L = T.L[T.i]; if (!L) { this.talkAt = null; this.quiet = T.who.para ? rnd(1.5, 3) : rnd(5, 11); this.log.stall++; if (T.who.para) { this.log.deep++; if ((T.who.talks = (T.who.talks || 0) + 1) >= 3) { T.who.talks = 0; T.who.act.left = 1; this.quiet = 8; } else T.who.act.left = 40; } return; }
    const t = 2.2 + L[0].length * .05, sp = T.i % 2 ? A : T.who, other = T.i % 2 ? T.who : A; if (L[1]) A.hold(L[1]); sp.say(L[0], t); this.ties?.heard(sp, [other], L[0]); if (other.bubble) other.talk = Math.min(other.talk, .2); T.t = t + .35; T.i++;
  }
  social(dt) {
    this.stall(dt);
    for (const g of [...this.groups]) { if (g.who.some(p => p.talking)) continue; g.t += dt; g.who = g.who.filter(p => p.on); this.duo(g, dt); if (g.t > g.end || g.who.length < 2) { for (const p of g.who) { p.group = null; if (g.sat) continue; p.cool = rnd(35, 70); p.from = null; if (p.goal?.k === 'meet') p.decide(); } this.groups.splice(this.groups.indexOf(g), 1); } }
    if ((this.tick -= dt) > 0) return; this.tick = .4; this.hellos(); const free = this.list.filter(p => p.on && !p.errand && !p.hidden && !p.group && !p.crossing && !p.route[0]?.cross && !p.jog && p.cool < 0 && !p.talking && !(p.chat > 0) && !(p.act && ['host', 'inside'].includes(p.act.k)) && !this.busy(p.pos));
    for (const p of free) { if (p.group) continue; const g = this.groups.find(g => g.who.length < 5 && (!g.L || !g.duo && g.i < g.L.length) && Math.hypot(g.x - p.pos.x, g.z - p.pos.z) < 3); if (g) { if (Math.random() < .5) { g.who.push(p); p.group = g; g.r = .62 + g.who.length * .09; if (g.cast) g.cast.push(p); else g.t = Math.min(g.t, 3); } else p.cool = 15; continue; }
      const o = free.find(o => o !== p && !o.group && Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) < 2.4); if (o) { if (Math.random() < ((p.para && o.ml) || (p.ml && o.para) ? 1 : (p.kind === 'dot' && o.kind === 'helm') || (p.kind === 'helm' && o.kind === 'dot') ? 1 : p.name && o.name && this.ties ? this.ties.graph.knows(p, o) ? .5 + .45 * this.ties.graph.close(p, o) : .3 : p.name || o.name || (this.cast.includes(p) && this.cast.includes(o)) ? .85 : this.ties?.get(p, o) ? .8 : .55)) this.gather([p, o]); else p.cool = o.cool = 18; } }
  }
  // People who walk past each other say hello, by name if they know each other. Once a minute or so for the same two.
  hellos() {
    this.greeted ||= new Map(); const L = this.list.filter(p => p.on && !p.hidden && !p.car && !p.aboard && !p.group && !p.talking && !p.crossing && !p.errand?.mate && !p.errand?.still && !(p.talk > 0) && !(p.act && ['host', 'inside'].includes(p.act.k)));
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const p = L[i], o = L[j]; if (Math.abs(p.pos.x - o.pos.x) > 3.2 || Math.abs(p.pos.z - o.pos.z) > 3.2 || Math.abs(p.pos.y - o.pos.y) > 1.5 || p.talk > 0 || o.talk > 0) continue; const k = `${this.list.indexOf(p)}+${this.list.indexOf(o)}`; if (this.now < (this.greeted.get(k) || 0)) continue; this.greeted.set(k, this.now + rnd(60, 100));
      const met = this.ties?.get(p, o), G = this.ties?.graph, known = met && (!p.name || !o.name || G.knows(p, o)), hi = q => known && q.name ? pick([`Hey ${q.name}.`, `Hi ${q.name}!`, `${q.name}, hey.`]) : known ? pick(['Hey again.', 'Oh, hi again.']) : pick(['Hi.', 'Hey.', 'Hello.', 'How’s it going?']); p.say(hi(o), 1.8); p.wave = 1.2; this.ties?.pass(p, o); setTimeout(() => { if (o.on && !o.talking && !o.group && !(o.talk > 0)) o.say(hi(p), 1.8); }, 900);
    }
  }
  // can you walk straight from a to b without stepping into a road, a pond or a wall?
  safe(a, b) { return drain(this.safe_(a, b)); }
  *safe_(a, b) { if (overWall(a, b)) return false; const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z)); for (let i = 0; i <= n; i++) { if (i % 30 === 29) yield; const p = { x: a.x + (b.x - a.x) * i / (n || 1), z: a.z + (b.z - a.z) * i / (n || 1) }; if (this.busy(p) || this.physics.lakeAt(p.x, p.z) || !this.open(p.x, p.z, true)) return false; } return true; }
  busy(p) { return this.traffic.lanes.some(l => Math.abs(l.pts[0][0] - p.x) < 45 && nearLane(l, p) && l.pts.some((q, i) => i % 6 === 0 && Math.hypot(q[0] - p.x, q[1] - p.z) < 6)) || (p.x > -174 && p.x < -50 && this.traffic.loop.pts.some((q, i) => i % 4 === 0 && Math.hypot(q[0] - p.x, q[1] - p.z) < 3)); }
  // Atlas's display: a cloth-covered table with a riser, white casts and a few small shiny ones.
  table() {
    const g = this.display = new THREE.Group(), y = this.ground(TABLE.x, TABLE.z), cloth = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 1 }), wood = new THREE.MeshStandardMaterial({ color: 0x0d0d0f, roughness: .6 }); g.position.set(TABLE.x, y, TABLE.z); this.scene.add(g);
    const box = (w, h, d, x, yy, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, yy, z); o.castShadow = o.receiveShadow = true; g.add(o); }; box(2.5, .8, .85, 0, .4, 0, cloth); box(2.4, .12, .3, 0, .86, -.22, wood);
    const put = (k, x, yy, z, s, m, ry) => { const o = new THREE.Mesh(this.skulls[k], m); o.position.set(x, yy, z); o.rotation.y = Math.PI + ry; o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; g.add(o); return o; }; this.onTable = {};
    [['sapiens', -.93, 1], ['neanderthal', -.31, 1], ['kabwe', .31, 1], ['erectus', .93, 1], ['afarensis', -.66, 0], ['paranthropus', -.02, 0], ['sahelanthropus', .6, 0]].forEach(([k, x, back], i) => this.onTable[k] = put(k, x, back ? .92 : .8, back ? -.22 : .14, 1.15, this.plaster, (i % 3 - 1) * .3));
    [0x7a2f8f, 0x1f8f6a, 0x3b3fae, 0x8f2f55].forEach((c, i) => put(['sapiens', 'erectus', 'neanderthal', 'afarensis'][i], 1.0 - i * .11 + (i > 1 ? .04 : 0), .8, .10 + (i % 2) * .16, .42, new THREE.MeshPhysicalMaterial({ color: c, roughness: .22, metalness: .85, iridescence: 1, iridescenceIOR: 1.8 }), .2));
    const c = document.createElement('canvas'); c.width = 1024; c.height = 180; const q = c.getContext('2d'); q.fillStyle = '#b98a56'; q.fillRect(0, 0, 1024, 180); q.fillStyle = '#1b120a'; q.font = '700 84px Georgia'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('Human Evolution', 512, 94); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.PlaneGeometry(1.25, .22), new THREE.MeshStandardMaterial({ map: t, roughness: .8 })); s.position.set(0, .56, .431); g.add(s);
    this.physics.world.createCollider(RAPIER.ColliderDesc.cuboid(1.25, .5, .43).setTranslation(TABLE.x, y + .5, TABLE.z));
  }
  addCast() {
    const wears = { dot: [{ top: 0x0d0e12 }, DOTS, 0xf4f1ea], helm: [{ top: 0x4b546b }, PLAIN], pixel: [{ top: 0x3f4044 }, PIN, 0x17181b], munim: [{ top: 0x1f4a45 }, TARTAN, 0xb08a66] };
    const at = [['atlas', 'Atlas', HOST], ['pixel', 'Pixel', BACK], ['volt', 'Volt', CAR], ['dot', 'Dot', SPOTS[4]], ['helm', 'Helm', null], ['nexus', 'Nexus', null], ['token', 'Token', null], ['vortex', 'Vortex', null], ['ember', 'Ember', null], ['widget', 'Widget', null], ['friend_scarf', null, SPOTS[5]], ['friend_brown', null, SPOTS[7]], ['friend_red', null, null], ['friend_black', null, null], ['paradox', 'Paradox', null], ['void', 'Void', null], ['munim', 'Munim', HAUNT[0]]];
    for (const [k, name, spot] of at) { const p = new Person(this, this.made(k, m => clone(wears[k] ? this.dress(m, ...wears[k]) : m)), { kind: k, talkAs: role(k), name, para: k === 'paradox', ml: k === 'void', geek: !k.startsWith('friend'), staff: ['paradox', 'void', 'pixel', 'dot', 'helm', 'nexus', 'vortex', 'ember', 'widget'].includes(k), shift: k === 'dot', atlas: k === 'atlas', owner: spot === CAR, haunt: spot === HAUNT[0] ? HAUNT : null }); if (p.haunt) { p.phone.material = p.case = this.sleeve(); p.scoot = new Scooter(p, this.scene, (x, z) => this.ground(x, z), RACK.slot, RACK.by); } this.cast.push(p); this.list.push(p); if (spot) { p.goal = spot; p.pos.set(spot.x, this.ground(spot.x, spot.z), spot.z); p.out = spot.via ? [...spot.via].reverse() : []; p.h = face(spot.x, spot.z, ...spot.at); p.act = { k: spot.k, left: spot === HOST || spot === CAR || spot === BACK ? 90 : rnd(12, 30), h: p.h }; p.wasHost = spot === HOST; p.fresh = true; } else this.drop(p); const desk = { void: 9, paradox: 22, helm: 5, nexus: 15, token: 1e9, vortex: 38, ember: 60, widget: 85 }[k]; if (desk) { p.goIn(); p.act.left = desk; } }
  }
  // A phone case in dark red and orange; the screen side stays black.
  sleeve() { const c = document.createElement('canvas'); c.width = 48; c.height = 96; const q = c.getContext('2d'); [['#c9622f', 0], ['#a93a30', 34], ['#5a2128', 58]].forEach(([f, y], i) => { q.fillStyle = f; q.beginPath(); q.moveTo(0, y); q.lineTo(16, y - 8 * i); q.lineTo(30, y + 5 * i); q.lineTo(48, y - 6 * i); q.lineTo(48, 96); q.lineTo(0, 96); q.fill(); }); q.fillStyle = '#17181b'; q.beginPath(); q.roundRect(4, 4, 24, 13, 5); q.fill(); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const side = new THREE.MeshStandardMaterial({ color: 0x5a2128, roughness: .7 }); return [side, side, side, side, this.phoneM, new THREE.MeshStandardMaterial({ map, roughness: .7 })]; }
  // Swap the key colours of a model for real ones and weave a pattern into the shirt.
  dress(root, want, weave = PLAIN, second = 0xffffff) {
    const c = new THREE.Color(), two = new THREE.Color(second); root.traverse(m => { if (!m.isSkinnedMesh) return; for (const q of [...Object.values(m.geometry.attributes), m.geometry.index]) if (q) (this.shapes ||= new Set()).add(q.array); /* stays here too: lighter copies and the next person are made from it */ m.geometry = alike(m.geometry); const a = m.geometry.attributes.color, paint = paints(a), out = new Float32Array(a.count * 3), pat = new Float32Array(a.count * 4), keys = Object.entries(KEY).filter(([k]) => want[k] !== undefined).map(([k, v]) => { const q = new THREE.Color(v); return [q.r, q.g, q.b, new THREE.Color(want[k]), k === 'top']; });
      const worn = paint.list.map(([r, g, b]) => { const k = keys.find(k => Math.abs(k[0] - r) + Math.abs(k[1] - g) + Math.abs(k[2] - b) < .12), q = k ? k[3] : c.setRGB(r, g, b); return [q.r, q.g, q.b, two.r, two.g, two.b, k?.[4] ? weave : PLAIN]; });
      for (let j = 0; j < a.count; j++) { const q = worn[paint.of[j]]; out[j * 3] = q[0]; out[j * 3 + 1] = q[1]; out[j * 3 + 2] = q[2]; pat[j * 4] = q[3]; pat[j * 4 + 1] = q[4]; pat[j * 4 + 2] = q[5]; pat[j * 4 + 3] = q[6]; } m.geometry.setAttribute('color', new THREE.BufferAttribute(out, 3)); m.geometry.setAttribute('aPat', new THREE.Float16BufferAttribute(pat, 4)); /* a colour and which pattern: half as many bits do */ }); return root;
  }
  // ---- figures arrive while everybody is already about
  // A figure made from the model `kind`: at once if that is there. Else only the bones, the same in every figure, and whoever wears them gets the figure later.
  made(kind, make) {
    if (this.models[kind]) return make(this.models[kind]); const bare = o => { const c = o.isBone ? new THREE.Bone() : new THREE.Object3D(); c.name = o.name; c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); for (const k of o.children) if (k.isBone || k.getObjectByProperty('isBone', true)) c.add(bare(k)); return c; };
    const root = bare(this.bones); root.scale.setScalar(1); root.later = { kind, make }; return root;
  }
  later(p, root, scene) { p.coming = { ...root.later, p, scene, then: [] }; this.due.push(p); this.fetch(root.later.kind).catch(() => {}); }
  // Asks for a model. It comes in its turn (`pull`); if the line fails it is asked for again, and what is there meanwhile goes on.
  fetch(kind) { if (this.models[kind]) return Promise.resolve(this.models[kind]); let f = this.files.get(kind); if (!f) { f = { kind, tries: 0, at: 0 }; f.done = new Promise(r => f.yes = r); this.files.set(kind, f); this.wanted.push(f); this.pull(); } return f.done; }
  // A few at a time: first for those somebody waits for, then for the nearest. Not before the campus has what it needs (`go`).
  pull() {
    if (!this.go) return; const now = performance.now(), rank = f => Math.min(1e5, ...this.due.filter(p => p.coming.kind === f.kind).map(p => this.asked(p) ? -1 : this.far(p)));
    while (this.open_ < 8) {
      const L = this.wanted.filter(f => f.at <= now); if (!L.length) return; const f = L.map(f => [rank(f), f]).sort((a, b) => a[0] - b[0])[0][1]; this.wanted.splice(this.wanted.indexOf(f), 1); this.open_++;
      fetchModel('people/' + f.kind).then(b => this.unpack = (this.unpack || Promise.resolve()).catch(() => {}).then(async () => { const m = await parseModel(b); this.models[f.kind] = m; this.files.delete(f.kind); f.yes(m); await new Promise(r => setTimeout(r)); })).catch(() => { f.at = performance.now() + Math.min(30, 2 ** ++f.tries) * 1000; this.wanted.push(f); this.lost?.(f.kind); }).finally(() => { this.open_--; this.pull(); });
    }
  }
  far(p) { return Math.hypot(p.pos.x - this.eye.x, p.pos.z - this.eye.z) + Math.abs(p.pos.y - this.eye.y); }
  // Somebody deals with him right now: he is to be there as soon as he can, wherever one looks.
  asked(p) { return !!(p.talking || p.aboard || p.calling || p.errand?.kind === 'follow'); }
  // His figure is there: he puts it on and steps into the picture.
  dressUp(p) {
    const C = p.coming; this.due.splice(this.due.indexOf(p), 1); p.coming = null; const root = C.make(this.models[C.kind]); p.wear(root); p.away = false; p.g.position.copy(p.pos); p.g.rotation.y = p.h; if (!p.g.parent) C.scene.add(p.g); still(p.g); for (const f of C.then) f();
  }
  // One a picture, the nearest first, and never before one's eyes: somebody far off, out of sight, or just when one arrives somewhere.
  arrive(dt) {
    if (!this.due.length) return; if (this.wanted.length) this.pull(); const E = this.eye, was = this.was ||= E.clone(); if (was.distanceTo(E) > 25) this.cut = .7; was.copy(E); this.cut = (this.cut || 0) - dt;
    const out = !this.indoors?.within(E.x, E.z, E.y);      // from outside nobody notices who sits behind the windows further off
    let b = null, m = Infinity; for (const p of this.due) { if (!this.models[p.coming.kind]) continue; const d = this.asked(p) ? -1 : this.far(p); if (d < m && (d < 0 || d > 75 || p.away || !p.on || !p.g.visible || p.hidden && !p.inn || out && d > 20 && (p.indoor || p.inn) || this.cut > 0)) { m = d; b = p; } } if (b) this.dressUp(b);
  }
  // Before the start: whoever stands about near one of these places is there from the first picture on. A model that does not come is not waited for.
  async about(spots, r = 60) {
    for (const k of KINDS) this.fetch(k); this.eye.copy(spots[0]); this.go = true; this.pull();
    const near = p => spots.some(q => Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < r && (p.indoor || p.inn ? this.indoors?.within(q.x, q.z, q.y ?? p.pos.y) : !p.hidden)), L = this.due.filter(near), lost = new Promise(r => { this.lost = k => { if (L.some(p => p.coming?.kind === k)) r(); }; });
    await Promise.race([Promise.all(L.map(p => this.fetch(p.coming.kind))), lost]); this.lost = null; for (const p of L) if (p.coming && this.models[p.coming.kind]) this.dressUp(p);
  }
  // Somebody for the desks indoors: a dressed figure and something to talk about.
  extra(i, set, look, weave, second) { const kinds = KINDS.filter(k => !k.endsWith('tee')), kind = set || kinds[(i * 5 + Math.floor(i / kinds.length)) % kinds.length], want = look || { top: pick(TOP), leg: pick(LEG), hair: pick(HAIR), skin: pick(SKIN), shoe: pick(SHOE) }; if (!look && want.skin < 0x950000) want.hair = pick(HAIR.slice(0, 3)); const root = this.made(kind, m => { const root = this.dress(clone(m), want, weave, second); if (KINDS.includes(kind)) root.scale.multiplyScalar(.95 + Math.random() * .1); root.traverse(m => { if (m.isSkinnedMesh) m.material = this.cloth; }); return root; }); return { root, kind, talkAs: role(kind, i, false, true) }; }
  // One of the generic figures in clothes picked at random; with `no`, no two in a row wear the same colour.
  figure(kind, no) {
    const want = { top: no === undefined ? pick(TOP) : TOP[(no * 5 + 1) % TOP.length], leg: pick(LEG), hair: pick(HAIR), skin: pick(SKIN), shoe: pick(SHOE) }, weave = pick(WEAVE[kind] || [PLAIN]);
    if (want.skin < 0x950000) want.hair = pick(HAIR.slice(0, 3)); const t = new THREE.Color(want.top), light = t.r * .3 + t.g * .6 + t.b * .1 > .22; return this.made(kind, m => { const root = this.dress(clone(m), want, weave, weave === PLAID ? pick(light ? [0x1d2a44, 0x4a1f24, 0x26352a] : [0xe9e2d0, 0xc9b68c, 0x0c0d10]) : light ? pick([0x22304d, 0x6b2430, 0x2d2d30]) : 0xf1ede2);
    root.scale.multiplyScalar(.95 + Math.random() * .1); return root; });
  }
  addWalker() {
    const i = this.list.length - this.cast.length, n = KINDS.length, kind = KINDS[(i * 7 + Math.floor(i / n)) % n], coder = CODERS.has(kind), root = this.figure(kind);
    const jog = kind.endsWith('tee') && i % 4 === 0, p = new Person(this, root, { jog, kind, staff: coder, geek: coder, talkAs: role(kind, this.parts[coder && !jog ? 'staff' : jog ? 'jog' : 'student']++, jog, coder) }); this.drop(p); if (coder && i % 3) { p.goIn(); p.act.left = rnd(1, 50); } this.list.push(p); return p;
  }
  drop(p) { const { a, b, s } = this.spot(), L = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.pos.set(a.x + (b.x - a.x) / L * s, 0, a.z + (b.z - a.z) / L * s); p.pos.y = this.ground(p.pos.x, p.pos.z); p.h = Math.atan2(a.x - b.x, a.z - b.z); p.fresh = true; p.decide(); if (p.route[0]?.cross) p.route.shift(); }
  // 0 hides everyone; otherwise the cast plus this many people out walking.
  setCount(n) { this.count = n; while (this.list.length - this.cast.length < n) this.addWalker(); this.list.forEach((p, i) => p.show(n > 0 && i < this.cast.length + n)); this.passing?.setCount(n); this.all = [...this.list, ...this.passing?.on || []]; }
  update(dt, player, camera, time) { this.now += dt; this.eye.copy(camera.position); this.arrive(dt); this.converse(dt, player); this.social(dt); for (const p of this.list) if (p.on) { const t = turnOf(p, dt); if (t) p.update(t, player, time); } this.passing?.update(dt, player, camera, time); this.traffic.crossing = [...this.all, ...this.others || []].filter(p => p.on && p.crossing);
    const c = this.cast[0]; this.display.visible = this.count > 0; for (const k in this.onTable) this.onTable[k].visible = !(c.held.visible && c.cast_ === k); }
}
