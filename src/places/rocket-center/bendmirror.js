import * as THREE from 'three';
import { asMirror } from '../../render/ready.js';
import { at, back, FLOOR, U } from './museum.js';
import { RAISE } from './museumrooms.js';

// The three bending mirrors of the play area (playroom.js), alive: while somebody stands near and looks at them, the room before them is drawn once more, as seen from behind the glass, into one picture for all three. The bending is only where each point of a glass looks in that picture:
// the first makes tall and thin, the second waves, the third makes short and wide. From farther away their worked-out shine is enough.
// The picture ends at the glass, so nothing between it and the eye behind can stand in the way; of the museum only the play area and the walkway are drawn, for the hall beyond stands its round picture, which its floor mirrors anyway.
const A = 4.5, OFF = .078, MID = 43.72, Y0 = FLOOR + RAISE, B = [41.85, 45.35], H = 2.7, PANES = [42.6, 43.72, 44.84], NEAR = 7, W = .47, LOW = .28, HIGH = 2.2, ROOMS = ['museum play', 'museum walk'];
const vert = 'attribute vec4 spot;varying vec4 vS;void main(){vS=spot;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
const frag = `uniform sampler2D tR;uniform float uK,uSide;uniform vec3 uEye,uFrom,uMin,uMax,uMid,uLamp;uniform sampler2D uProbe;varying vec4 vS;
void main(){float u=vS.x,y=vS.y,i=vS.z,d=y-1.24,b;vec2 q;
  if(i<.5)q=vec2(u*1.5,1.24+d*.72);
  else if(i<1.5)q=vec2(u*(1.+.22*sin(y*5.7+1.))+.13*sin(y*8.5),y+.045*sin(y*9.));
  else q=vec2(u*.62,1.24+d*(d>0.?1.5:1.2));
  b=vS.w+q.x*${W};float s=(b-${B[0].toFixed(2)})/${(B[1] - B[0]).toFixed(2)};vec4 t=texture2D(tR,vec2(uSide<0.?1.-s:s,q.y/${H.toFixed(2)}));
  // beyond the walkway the hall, from its round picture: followed to its walls, as in litroom.js
  vec3 o=vec3(uFrom.x,q.y+uFrom.y,b),D=normalize(vec3(uSide*uEye.x,q.y-uEye.y,b-uEye.z)),k=1./(abs(D)+1e-4)*sign(D+1e-6),m=max((uMin-o)*k,(uMax-o)*k),w=normalize(o+D*max(0.,min(m.x,min(m.y,m.z)))-uMid),hall=textureLod(uProbe,vec2(atan(w.x,w.z)*.1591549+.5,acos(clamp(w.y,-1.,1.))*.3183099),0.).rgb;hall=toneMapping(hall*hall*16.*uLamp);hall=sRGBTransferOETF(vec4(hall,1.)).rgb;
  float e=max(abs(u),abs((y-1.24)/.96));gl_FragColor=vec4(mix(hall,t.rgb/max(t.a,.01),t.a)*vec3(.93,.96,.96)*(1.-.35*smoothstep(.94,1.,e)),uK);}`;
export class BendMirror {
  constructor({ scene, renderer, camera, player, touch }) {
    Object.assign(this, { scene, renderer, camera, player, n: 0, k: 0 }); const w = touch ? 256 : 768, h = touch ? 256 : 640; this.rt = asMirror(new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: touch ? 0 : 4 })); this.cam = new THREE.PerspectiveCamera(); this.cam.userData.mirror = true; this.cam.matrixAutoUpdate = false;
    this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4(); const [x, z] = at(A, MID); this.ball = new THREE.Sphere(new THREE.Vector3(x, Y0 + 1.2, z), 1.95); this.c0 = new THREE.Color();
    this.u = { tR: { value: this.rt.texture }, uK: { value: 0 }, uSide: { value: -1 }, uEye: { value: new THREE.Vector3() }, uFrom: { value: new THREE.Vector3() }, uMin: { value: new THREE.Vector3(-37, 0, 35) }, uMax: { value: new THREE.Vector3(-1, 11, 76) }, uMid: { value: new THREE.Vector3(-20, 2, 55) }, uLamp: { value: new THREE.Color(1, 1, 1) }, uProbe: { value: null } }; const mat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: vert, fragmentShader: frag, transparent: true, side: THREE.DoubleSide, name: 'nocollide' });
    this.mesh = [-1, 1].map(s => { const P = [], Q = [], I = []; PANES.forEach((b, i) => { for (const [u, y] of [[-1, LOW], [1, LOW], [1, HIGH], [-1, HIGH]]) { const [x, z] = at(A + s * OFF, b + u * W); P.push(x, Y0 + y, z); Q.push(u, y, i, b); } I.push(...[0, 1, 2, 0, 2, 3].map(k => i * 4 + k)); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('spot', new THREE.Float32BufferAttribute(Q, 4)); g.setIndex(I); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.name = 'mirror'; m.indoor_ = m.whole_ = true; m.visible = false; scene.add(m); return m; });
  }
  // Just before the picture is drawn. `hall`: the inside of the main building.
  before(hall, dt) {
    const e = this.camera.position, [a, b] = back(e.x, e.z), s = a < A ? -1 : 1, far = Math.abs(a - A), [pa, pb] = back(this.player.pos.x, this.player.pos.z), lab = hall.units.lab?.all;
    const want = lab?.visible && far > OFF + .06 && Math.abs(e.y - Y0) < 3.6 && Math.hypot(pa - A, Math.max(0, Math.abs(pb - MID) - 1.2)) < NEAR && this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse)).intersectsSphere(this.ball);
    if (s !== this.side) { this.side = s; this.k = 0; this.had = false; } if (!want) this.had = false; else if (!this.had || this.n++ % 2) { this.draw(hall, a, b, e.y - Y0, s, far); this.had = true; }
    this.k = Math.min(1, Math.max(0, this.k + (want ? dt : -dt) * 4)); this.u.uK.value = this.k; this.mesh.forEach((m, i) => { m.visible = this.k > 0 && (i ? 1 : -1) === s && !!lab?.visible; });
  }
  draw(hall, a, b, y, s, far) {
    const { scene, renderer, cam, player } = this, near = far - OFF, up = cam.matrixWorld.elements, d = near + .012, k = d / near, [x, z] = at(2 * A - a + s * 2 * OFF, b), right = v => s < 0 ? b - v : v - b, l = right(s < 0 ? B[1] : B[0]) * k, r = right(s < 0 ? B[0] : B[1]) * k;
    // right, up and back of the camera behind the glass: it looks along the building's own a, towards the side one stands on
    const ax = [s * U[0], s * U[1]], rx = [-ax[1], ax[0]]; up.splice(0, 16, rx[0], 0, rx[1], 0, 0, 1, 0, 0, -ax[0], 0, -ax[1], 0, x, Y0 + y, z, 1); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.matrixWorldAutoUpdate = false; cam.near = d; cam.far = d + 14; cam.projectionMatrix.makePerspective(l, r, (H - y) * k, -y * k, d, cam.far, cam.coordinateSystem); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); this.u.uSide.value = s; this.u.uEye.value.set(near, y, b); this.u.uFrom.value.set(A + s * OFF, RAISE, 0); { const o = hall.units.great?.all.children.find(o => o.name === 'museum dare')?.material.uniforms; if (o) for (const n of ['uMin', 'uMax', 'uMid', 'uLamp', 'uProbe']) this.u[n].value = o[n].value; }
    const off = [], hide = o => { if (o.visible) { o.visible = false; off.push(o); } }, body = player.body, on = !body.visible, eyes = [hall.units.lab.eye, hall.units.great?.eye].filter(Boolean), was = eyes.map(v => v.clone());
    for (const o of scene.children) if (o !== hall.all && o !== body && !o.isLight) { const p = o.position, q = o.isGroup && Math.abs(p.y - Y0) < 1.2 ? back(p.x, p.z) : null; if (!q || Math.abs(q[0] - A) > 8 || Math.abs(q[1] - MID) > 8) hide(o); } for (const v of hall.all.children) { if (v !== hall.units.lab.all && v !== hall.units.great?.all) hide(v); else for (const o of v.children) if (!ROOMS.includes(o.name)) hide(o); }
    if (on) body.visible = true; for (const v of eyes) v.set(2 * A - a, v.y, b); const S = renderer.shadowMap, sh = [S.autoUpdate, S.needsUpdate], T = renderer.getRenderTarget(), alpha = renderer.getClearAlpha(), sky = scene.background; renderer.getClearColor(this.c0); S.autoUpdate = S.needsUpdate = false; scene.background = null; renderer.setClearColor(0, 0);
    renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(T); renderer.setClearColor(this.c0, alpha); scene.background = sky; [S.autoUpdate, S.needsUpdate] = sh; eyes.forEach((v, i) => v.copy(was[i])); if (on) body.visible = false; for (const o of off) o.visible = true; this.taken = (this.taken || 0) + 1;
  }
}
