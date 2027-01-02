// Coffee that really flows: the glass pot, the level inside it, the stream and the steam. src/activities/coffee.js says when.
import * as THREE from 'three';
const clamp = t => Math.max(0, Math.min(1, t)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); }, GR = 9.81, bump = (e, at, w) => Math.exp(-(((e - at) / w) ** 2));
export const LIP = new THREE.Vector3(0, .15, -.058), GRIP = new THREE.Vector3(0, .075, .1);
const lathe = (pts, mat, n = 32) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n), mat);

// The pot. Its handle points along +z and it pours over -z. What is inside is cut off at a height in the world, so it stays level however the pot is held.
export class Jug extends THREE.Group {
  constructor(mats, liquid) {
    super(); this.rotation.order = 'YXZ'; this.level = { value: -1e3 }; const glass = lathe([[0, .002], [.066, .002], [.082, .02], [.086, .045], [.078, .078], [.056, .108], [.044, .118]], mats.glass), rim = lathe([[.05, .105], [.052, .125], [.036, .132], [.05, .152], [.046, .152], [.03, .13]], mats.black), a = new THREE.Mesh(new THREE.BoxGeometry(.024, .014, .05), mats.black), b = new THREE.Mesh(new THREE.BoxGeometry(.024, .1, .016), mats.black), lip = new THREE.Mesh(new THREE.BoxGeometry(.03, .006, .022).rotateX(.35), mats.black);
    a.position.set(0, .118, .07); b.position.set(0, .072, .098); lip.position.set(0, .15, -.05); glass.renderOrder = 2; this.liquid = lathe([[0, .004], [.064, .004], [.079, .021], [.083, .045], [.075, .078], [.053, .106], [.041, .118], [.044, .15]], liquid); for (const m of [rim, a, b, lip]) m.castShadow = true; this.add(this.liquid, glass, rim, a, b, lip);
    liquid.side = THREE.DoubleSide; liquid.envMapIntensity = .25; liquid.roughness = .4; liquid.onBeforeCompile = s => { s.uniforms.uLevel = this.level; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <project_vertex>', '#include <project_vertex>\nvHigh = (modelMatrix * vec4(transformed, 1.)).y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHigh; uniform float uLevel;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vHigh > uLevel) discard;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (!gl_FrontFacing) normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);').replace('#include <opaque_fragment>', 'outgoingLight = totalDiffuse + totalEmissiveRadiance + totalSpecular * (gl_FrontFacing ? .5 : .06);\n#include <opaque_fragment>'); }; liquid.customProgramCacheKey = () => 'level';
  }
}

// A falling stream. Whatever left the spout a moment ago is a little further down now, so its shape travels with the coffee: thick and thin places, wobbles, single drops.
export class Flow extends THREE.Mesh {
  constructor(mat, rings = 44, sides = 8) {
    const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rings * sides * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(rings * sides * 3), 3).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i + 1 < rings; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; ix.push(a, b, a + sides, b, b + sides, a + sides); } g.setIndex(ix); super(g, mat); this.rings = rings; this.sides = sides; this.frustumCulled = false; this.visible = false;
  }
  // from: the spout. v: how fast it leaves, sideways and down. floor: where it lands. t: the time now. width(e): how thick it was when it left at e.
  run(from, v, floor, t, width) {
    const P = this.geometry.attributes.position, N = this.geometry.attributes.normal, { rings, sides } = this, drop = Math.max(.001, from.y - floor), end = (-v.y + Math.sqrt(v.y * v.y + 2 * GR * drop)) / GR; let any = false;
    for (let i = 0; i < rings; i++) { const s = end * Math.sqrt(i / (rings - 1)) , e = t - s, w = width(e), k = (1 + s * 26) ** -.32, r = w * k * (1 + .13 * Math.sin(e * 47) + .08 * Math.sin(e * 83 + 1)) * (1 + .5 * bump(s, end, end * .03)), o = s * .02 * Math.sin(e * 19) + s * .012 * Math.sin(e * 41 + 2), x = from.x + v.x * s + o, y = from.y - v.y * s - GR * s * s / 2, z = from.z + v.z * s + o * .6; any ||= r > 2e-4;
      for (let j = 0; j < sides; j++) { const a = j / sides * 2 * Math.PI, c = Math.cos(a), n = Math.sin(a), l = i * sides + j; P.setXYZ(l, x + c * r, Math.max(floor, y), z + n * r); N.setXYZ(l, c, 0, n); } }
    P.needsUpdate = N.needsUpdate = true; this.visible = any; const hit = width(t - end); return { hit, x: from.x + v.x * end, z: from.z + v.z * end };
  }
}
// How thick the coffee runs while it brews: first drops, then a thread that wavers, drops again at the end.
export const brewing = BREW => e => { let w = 0; for (const d of [.7, 1.5, 2.1, 2.55, 2.9, 3.15]) w = Math.max(w, .0034 * bump(e, d, .012)); for (let i = 0; i < 6; i++) w = Math.max(w, .0034 * bump(e, BREW - 2.3 + i * .36 + i * i * .012, .012)); return Math.max(w, .0021 * smooth((e - 3.2) / .5) * (1 - smooth((e - BREW + 2.9) / .4)) * (1 + .18 * Math.sin(e * 2.3) + .1 * Math.sin(e * 5.1))); };

// The pour, in seconds: take the handle, pot out, over the cup, tip, run, tip back, home.
export const GRAB = .45, FROM = 2.5, TILL = 6.1, HOME = 8.4;
export const pouring = e => Math.max(.0043 * smooth((e - FROM) / .3) * (1 - smooth((e - TILL) / .45)) * (1 + .07 * Math.sin(e * 7)), .003 * bump(e, TILL + .62, .011), .0027 * bump(e, TILL + .88, .011));
export const filled = t => { const k = clamp((t - FROM - .15) / (TILL + .2 - FROM - .15)); return k + .06 * Math.sin(k * Math.PI * 2) / -Math.PI; };
const E = new THREE.Euler(0, 0, 0, 'YXZ'), O = new THREE.Vector3(), lipAt = new THREE.Vector3();
// Puts the pot where it is at t. rest, cup: places on the counter; full: 0 to 1. Returns how far it is tipped, and fills `lip` with where the coffee leaves.
export function carryJug(jug, t, rest, cup, full, lip = lipAt) {
  const out = smooth((t - GRAB) / .65) * (1 - smooth((t - HOME + .65) / .65)), over = smooth((t - 1) / 1) * (1 - smooth((t - TILL - 1) / .85)), most = 1.06 + .42 * (1 - full), tip = most * (.86 * smooth((t - 1.85) / .95) + .14 * clamp((t - FROM) / (TILL - FROM))) * (1 - smooth((t - TILL + .05) / .85));
  E.set(-tip, -.5 + (Math.PI / 2 + .5) * over, 0); O.copy(LIP).applyEuler(E.set(-tip, Math.PI / 2, 0)); const x = cup.x + .013, y = cup.y + .14 + .11 * (1 - smooth(tip / 1.2)), z = cup.z; jug.position.set(rest.x, rest.y + .025 * out, rest.z + .2 * out).lerp(O.set(x - O.x, y - O.y, z - O.z), over); jug.position.y += .04 * Math.sin(Math.PI * over); jug.rotation.set(-tip, -.5 + (Math.PI / 2 + .5) * over, 0); lip.copy(LIP).applyEuler(jug.rotation).add(jug.position); return tip / most;
}

// Rings on the coffee where the stream goes in, and a breath of steam over it.
export class Rings extends THREE.Group {
  constructor() { super(); this.list = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9a6a42, transparent: true, opacity: 0, depthWrite: false })); m.userData.o = i / 3; this.add(m); return m; }); this.visible = false; }
  run(t, x, y, z, far, on) { this.visible = on > .01; this.position.set(x, y + .0012, z); for (const m of this.list) { const k = (t * 1.7 + m.userData.o) % 1; m.scale.setScalar(.004 + far * k); m.material.opacity = .5 * on * (1 - k) * smooth(k * 6); } }
}
export class Steam extends THREE.Mesh {
  constructor(w, h) {
    super(new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 0 }, size: { value: new THREE.Vector2(w, h) } },
      vertexShader: 'uniform vec2 size; varying vec2 v; void main() { v = uv; vec4 c = viewMatrix * modelMatrix * vec4(0., 0., 0., 1.); vec3 up = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; gl_Position = projectionMatrix * (c + vec4(up * position.y * size.y, 0.) + vec4(position.x * size.x, 0., 0., 0.)); }',
      fragmentShader: 'uniform float t, k; varying vec2 v; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); } void main() { float x = v.x - .5 + (n(vec2(v.y * 2.2 - t * .55, 3.)) - .5) * .5 * v.y, w = .1 + .22 * v.y, a = exp(-x * x / (w * w)) * smoothstep(0., .12, v.y) * pow(1. - v.y, 1.4), f = n(vec2(x * 7., v.y * 4. - t * .9)) * .65 + n(vec2(x * 15. + 5., v.y * 8. - t * 1.5)) * .35; gl_FragColor = vec4(vec3(.93, .94, .95), a * smoothstep(.3, .85, f) * .5 * k); }' })); this.renderOrder = 4; this.frustumCulled = false; this.visible = false;
  }
  run(t, k) { this.visible = k > .01; this.material.uniforms.t.value = t; this.material.uniforms.k.value = k; }
}
