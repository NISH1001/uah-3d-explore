import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import noise from './noise.glsl.js';

// Lawn: one patch of blades that wraps around the walker, rooted on the terrain in the vertex shader.
export function buildGrass(terrain, U, count = 70000, size = 34) {
  const g = new THREE.InstancedBufferGeometry(), p = [], S = 3;
  for (let i = 0; i < S; i++) { const a = i / S, b = (i + 1) / S; p.push(-1 + a, a, 0, 1 - a, a, 0, 1 - b, b, 0, -1 + a, a, 0, 1 - b, b, 0, -1 + b, b, 0); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const r = new Float32Array(count * 4); for (let i = 0; i < r.length; i++) r[i] = Math.random();
  g.setAttribute('r', new THREE.InstancedBufferAttribute(r, 4)); g.instanceCount = count;
  const { x0, z0, nx, nz, cell } = terrain.g, h = new THREE.DataTexture(terrain.h, nx, nz, THREE.RedFormat, THREE.FloatType); h.minFilter = h.magFilter = THREE.LinearFilter; h.needsUpdate = true;
  const mask = new THREE.CanvasTexture(terrain.mask); mask.flipY = false; mask.generateMipmaps = false; mask.minFilter = THREE.LinearFilter;
  const none = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat); none.needsUpdate = true; const rooms = { t: { value: none }, x: { value: new THREE.Vector3() }, y: { value: new THREE.Vector3() } }, c = { value: new THREE.Vector3() }, m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: U.uTime, uC: c, tH: { value: h }, tM: { value: mask }, uG: { value: new THREE.Vector4(x0, z0, cell, 0) }, uN: { value: new THREE.Vector2(nx, nz) }, uLv: U.wet, tR: rooms.t, uRx: rooms.x, uRy: rooms.y });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 r;uniform float uTime;uniform vec3 uC;uniform sampler2D tH,tM,tR;uniform vec3 uRx,uRy;uniform vec4 uG;uniform vec2 uN;varying vec3 vG;${noise}
vec2 root(){vec2 w=r.xy*${size.toFixed(1)};return uC.xz+mod(w-uC.xz,${size.toFixed(1)})-${(size / 2).toFixed(1)};}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(sin(r.z*6.28)*.35,1.,cos(r.z*6.28)*.35));')
      .replace('#include <begin_vertex>', `vec2 w=root();vec2 gp=(w-uG.xy)/uG.z;float y=texture2D(tH,(gp+.5)/uN).r;vec2 mk=texture2D(tM,gp/(uN-1.)).rg;
float d=distance(w,uC.xz);float k=(1.-smoothstep(.12,.4,max(mk.r,mk.g)))*(1.-smoothstep(${(size * .3).toFixed(1)},${(size * .5).toFixed(1)},d));
vec3 w1=vec3(w,1.);k*=1.-step(.5,texture2D(tR,vec2(dot(uRx,w1),dot(uRy,w1))).r);
float ht=(k<.02?0.:1.)*(.055+.085*r.w)*(.65+.8*vn(w*.5))*k;float a=r.z*6.283;float lean=position.y*position.y*(.035+.03*sin(uTime*1.8+w.x*.6+w.y*.4));
vec3 transformed=vec3(w.x+cos(a)*position.x*.0055+sin(a)*lean,y+position.y*ht-.004,w.y+sin(a)*position.x*.0055+cos(a)*lean);
if(k<.02)transformed.y-=60.;
vG=mix(vec3(.045,.08,.018),mix(vec3(.13,.2,.05),vec3(.24,.24,.09),step(.86,r.w)),position.y);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <color_fragment>', 'diffuseColor.rgb=vG;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
  };
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true;
  mesh.userData.update = v => c.value.copy(v); mesh.userData.rooms = r => { for (const k in r) rooms[k].value = r[k]; }; return mesh;
}

export function buildShore(waters, terrain) {
  const spots = [];
  for (const w of waters) for (let i = 1; i < w.pts.length; i++) {
    const [ax, az] = w.pts[i - 1], [bx, bz] = w.pts[i], L = Math.hypot(bx - ax, bz - az);
    for (let d = 0; d < L; d += .38) for (let k = 0; k < 2; k++) { const t = d / L, o = (Math.random() - .5) * 1.5; spots.push([ax + (bx - ax) * t - (bz - az) / L * o, az + (bz - az) * t + (bx - ax) / L * o, w.level]); }
  }
  const g = new THREE.IcosahedronGeometry(1, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), n = 1 + .22 * Math.sin(x * 5 + y * 7) * Math.cos(z * 6 - y * 3); a.setXYZ(i, x * n, y * n, z * n); } g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .95, flatShading: true }), spots.length), o = new THREE.Object3D(), c = new THREE.Color();
  spots.forEach(([x, z, y], i) => { const s = .1 + Math.random() ** 2 * .22; o.position.set(x, Math.max(terrain.heightAt(x, z), y - .25) + s * .15, z); o.rotation.set(Math.random() * 3, Math.random() * 6, 0); o.scale.set(s * 1.3, s * .8, s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); const v = .3 + Math.random() * .22; m.setColorAt(i, c.setRGB(v, v * .95, v * .87)); });
  m.castShadow = m.receiveShadow = true; return m;
}

export class Ducks {
  constructor(lake, scene, n = 9) {
    this.lake = lake; const M = (c, r = .8) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), sp = new THREE.SphereGeometry(1, 16, 12);
    this.list = Array.from({ length: n }, (_, i) => {
      const g = new THREE.Group(), drake = i % 2, add = (m, x, y, z, a, b, c, rx = 0) => { const o = new THREE.Mesh(sp, m); o.position.set(x, y, z); o.scale.set(a, b, c); o.rotation.x = rx; o.castShadow = true; g.add(o); };
      const body = M(drake ? 0x8d8a84 : 0x7a5c3e), head = M(drake ? 0x0d4a35 : 0x6b4e33, .35), wing = M(drake ? 0x5b5148 : 0x553d29);
      add(body, 0, .06, 0, .115, .095, .21); add(M(drake ? 0x4a2a1c : 0x7a5c3e), 0, .09, -.13, .085, .085, .1); add(wing, .085, .1, .03, .04, .06, .16); add(wing, -.085, .1, .03, .04, .06, .16); add(M(drake ? 0x15171a : 0x553d29), 0, .11, .2, .045, .03, .08, -.4);
      add(head, 0, .18, -.18, .035, .085, .038, .25); add(head, 0, .265, -.2, .05, .048, .058); add(M(drake ? 0xc9a227 : 0xa86b2a, .5), 0, .252, -.27, .022, .011, .042); if (drake) add(M(0xeeeeea), 0, .155, -.17, .04, .012, .042);
      scene.add(g); let x, z; do { x = lake.x0 + Math.random() * lake.w; z = lake.z0 + Math.random() * lake.d; } while (lake.depthAt(x, z) < .7);
      return { g, x, z, a: Math.random() * 6.28, v: .25, t: 0, turn: 0, wake: 0 };
    });
  }
  update(dt, time, player) {
    this.list.forEach((d, i) => {
      if ((d.t -= dt) < 0) { d.t = 2 + Math.random() * 5; d.turn = (Math.random() - .5) * .7; d.want = Math.random() < .25 ? .04 : .2 + Math.random() * .3; }
      const near = Math.hypot(d.x - player.x, d.z - player.z) < 7; let want = near ? 1.1 : d.want, turn = d.turn;
      const probe = s => this.lake.depthAt(d.x - Math.sin(d.a + s) * 4, d.z - Math.cos(d.a + s) * 4);
      if (probe(0) < .55) turn = probe(.7) > probe(-.7) ? 1.6 : -1.6;
      else if (near) { const t = Math.atan2(player.x - d.x, player.z - d.z); turn = Math.sin(t - d.a) * 2; }
      d.v += (want - d.v) * Math.min(1, dt * 1.5); d.a += turn * dt; d.x -= Math.sin(d.a) * d.v * dt; d.z -= Math.cos(d.a) * d.v * dt;
      d.g.position.set(d.x, this.lake.level + .012 * Math.sin(time * 2.1 + i * 2), d.z); d.g.rotation.set(.03 * Math.sin(time * 1.7 + i), d.a, .04 * Math.sin(time * 1.9 + i * 3));
      if ((d.wake -= dt) < 0) { d.wake = .1; this.lake.drop(d.x, d.z, .42, -.035 * Math.min(1, d.v * 2)); }
    });
  }
}

// Planting beds beside the NSSTC doors: burgundy shrubs and feathery grasses, as in the visitor photo.
export function buildBeds(terrain) {
  const group = new THREE.Group(), o = new THREE.Object3D(), c = new THREE.Color();
  const tuft = (n, w, spread) => { const pos = [], nor = []; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, l = .7 + Math.random() * .3, s = Math.random() * spread, x = Math.cos(a), z = Math.sin(a), tx = -z * w, tz = x * w, m = [x * s * .35, l * .6, z * s * .35], e = [x * s, l * (1 - s * .25), z * s];
    pos.push(-tx, 0, -tz, tx, 0, tz, m[0] + tx, m[1], m[2] + tz, -tx, 0, -tz, m[0] + tx, m[1], m[2] + tz, m[0] - tx, m[1], m[2] - tz, m[0] - tx, m[1], m[2] - tz, m[0] + tx, m[1], m[2] + tz, ...e); for (let k = 0; k < 9; k++) nor.push(x * .6, .8, z * .6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; };
  const add = (geo, spots, h, r, hsl) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1 }), spots.length); spots.forEach(([x, z], i) => { const k = .8 + Math.random() * .4; o.position.set(x, terrain.heightAt(x, z) - .03, z); o.rotation.y = Math.random() * 6; o.scale.set(r * k, h * k, r * k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setHSL(hsl[0], hsl[1], hsl[2] * (.8 + Math.random() * .4))); }); m.castShadow = m.receiveShadow = true; group.add(m); };
  const area = (x0, x1, z0, z1, n) => Array.from({ length: n }, () => [x0 + Math.random() * (x1 - x0), z0 + Math.random() * (z1 - z0)]);
  add(tuft(520, .013, .8), area(-111.2, -108.5, -133.2, -129.2, 20), 1.3, 1.05, [.985, .3, .12]);
  // river-stone edging
  const edge = [[-111.9, -133.6], [-111.7, -128.6], [-108, -127.7], [-101.8, -128.2]], rocks = []; for (let i = 1; i < edge.length; i++) { const [a, b] = [edge[i - 1], edge[i]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 26); for (let k = 0; k < n; k++) { const t = Math.random(); rocks.push([a[0] + (b[0] - a[0]) * t + (Math.random() - .5) * .5, a[1] + (b[1] - a[1]) * t + (Math.random() - .5) * .5]); } }
  add(new THREE.IcosahedronGeometry(1, 1), rocks, .055, .085, [.09, .3, .5]);
  add(tuft(420, .007, .6), [...area(-105.8, -102, -132.4, -130, 11), ...area(-108.2, -106, -132.6, -131.3, 4)], 1.6, 1, [.11, .36, .48]); return group;
}

// Pond sliders: some bask on the slope under the railing and slip in if you get too close, others paddle about with their heads up.
export class Turtles {
  constructor(lake, scene, terrain, basking = 9, swimming = 7) {
    Object.assign(this, { lake, terrain, o: new THREE.Object3D() }); this.o.rotation.order = 'YXZ'; const c = new THREE.Color(), col = (g, f) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 3) { const h = f((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3); for (let k = 0; k < 3; k++) c.set(h).toArray(a, (i + k) * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const ball = (x, y, z, a, b, d, h, rx = 0, ry = 0, seg = 14) => { const g = new THREE.SphereGeometry(1, seg, 10); g.scale(a, b, d); g.rotateX(rx); g.rotateY(ry); g.translate(x, y, z); return col(g, typeof h === 'function' ? h : () => h); };
    const scute = (x, y, z) => { const e = Math.hypot(x / .115, z / .15); return e > .93 ? 0xa08a3a : Math.abs(x) < .008 || (Math.floor((z + .5) / .055) + Math.floor((x + .5) / .06)) % 2 ? 0x343a22 : 0x49502b; };
    const dome = new THREE.SphereGeometry(1, 28, 12, 0, 6.283, 0, 1.62); dome.scale(.115, .078, .15); dome.translate(0, .035, 0);
    const parts = [col(dome, scute), ball(0, .036, 0, .108, .018, .142, 0xb79b45), ball(0, .068, -.168, .021, .022, .05, 0x46502c, .55), ball(0, .092, -.212, .024, .021, .034, 0x4b5530), ball(.021, .094, -.205, .006, .007, .02, 0xb5321f, 0, 0, 8), ball(-.021, .094, -.205, .006, .007, .02, 0xb5321f, 0, 0, 8), ball(.017, .101, -.228, .005, .005, .005, 0x0a0a08, 0, 0, 6), ball(-.017, .101, -.228, .005, .005, .005, 0x0a0a08, 0, 0, 6), ball(0, .025, .165, .009, .008, .03, 0x46502c, 0, 0, 8)];
    for (const s of [-1, 1]) parts.push(ball(s * .112, .022, -.095, .026, .014, .05, 0x4d5831, 0, s * .9), ball(s * .105, .02, .105, .028, .013, .046, 0x4d5831, 0, -s * .8));
    const n = this.n = basking + swimming; this.mesh = new THREE.InstancedMesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42 }), n); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; scene.add(this.mesh);
    const dry = []; for (let x = 43.5; x < 62; x += .35) for (let z = -62; z < -56; z += .1) { const up = terrain.heightAt(x, z) - lake.level; if (up > .1 && up < .42 && lake.depthAt(x, z + 1.6) > .1) { dry.push([x, z]); break; } }
    this.list = Array.from({ length: n }, (_, i) => { const size = 1.05 + Math.random() * .55, t = { size, v: .1, t: 0, turn: 0, wake: 0, seed: Math.random() * 9 };
      if (i < basking && dry.length) { const s = dry[Math.floor((i + .2 + Math.random() * .6) / basking * dry.length)]; const k = Math.random() < .35 ? .25 : 0; return { ...t, home: [s[0], s[1] - k], x: s[0], z: s[1] - k, a: Math.random() * 1.6 - .8 + (Math.random() < .3 ? 0 : Math.PI), dry: true, away: 0 }; }
      let x, z; do { x = 44 + Math.random() * 17; z = -56 + Math.random() * 18; } while (lake.depthAt(x, z) < .35); return { ...t, x, z, a: Math.random() * 6.28 }; });
  }
  update(dt, time, player) {
    const { o, lake, terrain } = this;
    this.list.forEach((t, i) => {
      const near = Math.hypot(t.x - player.x, t.z - player.z); t.away = Math.max(0, (t.away || 0) - dt);
      if (t.dry && near < 2.1) { t.dry = false; t.away = 25 + Math.random() * 25; t.want = .5; }
      let d = lake.depthAt(t.x, t.z), wet = d > .12;
      if (!t.dry) {
        const back = t.home && t.away === 0 && Math.hypot(player.x - t.home[0], player.z - t.home[1]) > 3.4; let go = wet ? .22 : .16, turn;
        if ((t.t -= dt) < 0) { t.t = 2 + Math.random() * 5; t.turn = (Math.random() - .5) * .6; t.rest = Math.random() < .3; }
        const to = (x, z) => 2 * Math.sin(Math.atan2(t.x - x, t.z - z) - t.a);
        if (back) { turn = to(...t.home); if (Math.hypot(t.x - t.home[0], t.z - t.home[1]) < .12) { t.dry = true; } } else if (!wet || t.away > 20) { turn = to(t.x, t.z + 5); go = .45; }
        else { const p = s => lake.depthAt(t.x - Math.sin(t.a + s) * 1.6, t.z - Math.cos(t.a + s) * 1.6); turn = p(0) < .3 ? (p(.8) > p(-.8) ? 1.5 : -1.5) : Math.hypot(t.x - 53, t.z + 47) > 15 ? to(53, -47) : t.turn; if (t.rest) go = .03; }
        t.v += (go - t.v) * Math.min(1, dt * 2); t.a += turn * dt; t.x -= Math.sin(t.a) * t.v * dt; t.z -= Math.cos(t.a) * t.v * dt; if (wet && (t.wake -= dt) < 0) { t.wake = .16; lake.drop(t.x, t.z, .3, -.018 * Math.min(1, t.v * 4)); }
      }
      const s = t.size, g = terrain.heightAt(t.x, t.z) + .035, w = lake.level - .052 * s + .006 * Math.sin(time * 1.8 + t.seed), fz = -Math.cos(t.a), fx = -Math.sin(t.a), slope = Math.atan2(terrain.heightAt(t.x + fx * .15, t.z + fz * .15) - terrain.heightAt(t.x - fx * .15, t.z - fz * .15), .3), k = Math.max(0, Math.min(1, (w - g) / .06 + 1)); t.k = (t.k ?? k) + (k - (t.k ?? k)) * Math.min(1, dt * 6);
      o.position.set(t.x, Math.max(g, w), t.z); o.rotation.set(slope * (1 - t.k) + .10 * t.k, t.a, t.k * .05 * Math.sin(time * 2.4 + t.seed)); o.scale.setScalar(s); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix);
    }); this.mesh.instanceMatrix.needsUpdate = true;
  }
}
