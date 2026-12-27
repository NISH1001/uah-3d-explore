// Keeps the inside of the University Fitness Center alive: which parts are drawn, plain machines further off and full ones close by, doors that open for whoever comes, light and mirrors.
import * as THREE from 'three';
import { Kit } from './outer.js';
import { paint, COLORS as P, bake } from './fitgear.js';
import { hour, loadAir, light } from './fitlight.js';
import { ClassRoom, DOOR, STORE, ROOM } from './fitclass.js';
import { F0, F1 } from './fitin.js';
import { FitGate } from './fitgate.js';

const BOX = { all: [637, 739, -407, -339], back: [651, 673, -376, -339], room: [ROOM.x0, ROOM.x1, ROOM.z0, ROOM.z1] }, off = (b, p) => Math.hypot(Math.max(b[0] - p.x, 0, p.x - b[1]), Math.max(b[2] - p.z, 0, p.z - b[3]));
// hinge, height of the floor, the way the shut leaf points, how far it turns, wood or painted
const LEAVES = [[DOOR[0], F0, -354.52, 0, -1.5, 1], [STORE[0], F0, -348.12, 0, 1.45, 0], [668.15, F0, -374.88, 0, -1.5, 1], [659.05, F0, -357.14, 0, 1.5, 1]];

export class FitRoom {
  constructor(o) {
    Object.assign(this, o); const { inner, scene, touch } = this; scene.add(inner.all); inner.all.visible = false; this.cls = new ClassRoom({ scene, renderer: this.renderer, player: this.player, acts: this.acts, hemi: this.hemi, sun: this.sun, touch }); loadAir().catch(() => {}); this.t = 0; this.gate = new FitGate({ group: inner.group.desk, mats: inner.mats, physics: this.physics, player: this.player, acts: this.acts, life: this.life, people: this.people, bake, Kit, P });
    this.leaves = LEAVES.map(([x, y, z, a, turn, wood]) => { const k = new Kit({}), m = wood ? P.oak : paint(0xd9d6cf); k.box(m, .45, .01, 0, .89, 2.12, .045); for (const e of [-1, 1]) { k.box(P.steel, .82, 1, e * .045, .05, .05, .05); k.box(P.steel, .76, 1.01, e * .07, .13, .025, .025); k.box(P.steel, .45, .03, e * .024, .86, .2, .003); if (wood) k.box(P.screen, .7, 1.15, e * .024, .12, .75, .003); } const g = bake(k, inner.mats); g.position.set(x, y, z); g.rotation.y = a; inner.all.add(g); return { g, x: x + .45, z, y, a, turn, k: 0 }; });
    // the large mirrors of the weight room: one picture for whichever is nearer
    const rt = touch ? null : new THREE.WebGLRenderTarget(1024, 640, { type: THREE.HalfFloatType, samples: 2 }); this.glass = inner.mirrors.map(({ f, x, z, w, y0, y1 }) => { const s = f === 'w' ? -1 : 1, m = { axis: 'x', s, p: x, cam: new THREE.PerspectiveCamera(), rt, u: { ...light, tR: { value: rt?.texture || null }, texM: { value: new THREE.Matrix4() }, uReal: { value: 0 } } }; m.cam.userData.mirror = true; const g = new THREE.PlaneGeometry(w, y1 - y0); g.rotateY(s * Math.PI / 2); g.translate(x, (y0 + y1) / 2, z);
      m.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: m.u, vertexShader: 'uniform mat4 texM;varying vec4 vR;varying vec3 vP,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normal;vR=texM*w;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `uniform sampler2D tR;uniform float uReal;uniform vec3 uDay;varying vec4 vR;varying vec3 vP,vN;void main(){vec3 c;if(uReal>.5)c=texture2DProj(tR,vR).rgb*vec3(.86,.9,.9);else{vec3 r=reflect(normalize(vP-cameraPosition),vN);float u=smoothstep(-.35,.5,r.y);c=mix(vec3(.05,.052,.055),mix(vec3(.30,.29,.27),vec3(.55,.55,.53),u),smoothstep(-.22,.02,r.y))*uDay;}gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); inner.group.weight.add(m.mesh); g.computeBoundingSphere(); m.sphere = g.boundingSphere; return m; });
    this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4();
  }
  light(k) { this.cls.want = k ? 0 : 1; this.cls.dim = this.cls.want; }
  before(dt, time) {
    const { inner, camera, cls, touch } = this, e = camera.position, G = inner.group, all = inner.all, d = off(BOX.all, e); this.far ||= camera.far; const reach = cls.inside(e, .1) ? 60 : this.far; if (camera.far !== reach) { camera.far = reach; camera.updateProjectionMatrix(); }      /* no windows in the class room: the campus behind its walls need not be drawn */ this.t += dt; this.gate.update(Math.min(dt, .1)); if (d > (touch ? 90 : 140)) { all.visible = cls.g.visible = false; cls.before(dt, camera, new Set()); return; }
    hour(time, this.renderer.toneMappingExposure); all.visible = true; const inside = d < .1 && e.y < 21, room = cls.inside(e, .1), low = e.y < F0 + 3.1, back = inside && low && off(BOX.back, e) < 14, near = d < (touch ? 22 : 45);
    this.open(dt); const shut = room && this.leaves[0].k < .01; for (const n of ['hall', 'gym', 'weight', 'deck']) G[n].visible = !shut; G.desk.visible = !shut && d < 40; G.back.visible = back && !(shut && this.leaves[1].k < .01); cls.g.visible = back && off(BOX.room, e) < 9; for (const l of this.leaves) l.g.visible = back; for (const [n, g] of Object.entries(inner.gear)) g.see(e, near && G[n].visible, touch);
    const keep = new Set(), close = []; for (const p of this.people.all || []) if (p.g?.visible && Math.abs(p.pos.y - e.y) < 6) close.push(p); const body = this.player.body; body.userData.unseen = true;
    if (cls.inside(e, .3)) { keep.add(body); for (const p of close) if (cls.inside(p.pos, .2)) keep.add(p.g); cls.before(dt, camera, keep); return; } cls.before(dt, camera, keep); if (touch || !inside || !G.weight.visible) return;
    // the weight room in its own mirrors
    this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); let best = null, far = 17; for (const m of this.glass) { m.u.uReal.value = 0; const q = Math.hypot(e.x - m.p, Math.max(0, Math.abs(e.z - m.sphere.center.z) - 5)); if ((e.x - m.p) * m.s > .05 && q < far && e.z < -386.5 && this.fr.intersectsSphere(m.sphere)) { best = m; far = q; } } if (!best) return;
    keep.add(all).add(this.sky).add(body); for (const p of close) if (p.pos.z < -384) keep.add(p.g); const { renderer, scene } = this, hid = [], on = !body.visible; for (const o of scene.children) if (!keep.has(o) && o.visible && !o.isLight) { o.visible = false; hid.push(o); } if (on) body.visible = true; const was = [G.gym.visible, G.desk.visible, G.back.visible]; G.gym.visible = G.desk.visible = G.back.visible = false;
    const S = renderer.shadowMap, sh = S.autoUpdate, nd = S.needsUpdate; S.autoUpdate = false; S.needsUpdate = false; cls.aim(best, camera); best.mesh.visible = false; renderer.setRenderTarget(best.rt); renderer.clear(); renderer.render(scene, best.cam); renderer.setRenderTarget(null); best.mesh.visible = true; best.u.uReal.value = 1; S.autoUpdate = sh; S.needsUpdate = nd; [G.gym.visible, G.desk.visible, G.back.visible] = was; if (on) body.visible = false; for (const o of hid) o.visible = true;
  }
  after() { this.cls.after(); }
  // Doors swing open for whoever stands close to them.
  open(dt) { const who = [this.player.pos, ...(this.life?.on || []).filter(p => !p.hidden).map(p => p.pos)]; for (const l of this.leaves) { const to = who.some(p => Math.abs(p.y - l.y) < 1.5 && Math.hypot(p.x - l.x, p.z - l.z) < 1.55) ? 1 : 0; if (l.k !== to) { l.k = THREE.MathUtils.clamp(l.k + Math.sign(to - l.k) * dt * 2.2, 0, 1); l.g.rotation.y = l.a + l.turn * l.k * l.k * (3 - 2 * l.k); } } }
}
