// Daylight in a room behind an unlocked door. The room file brings its picture lit by the lamps, and beside it a small one that says how much light the sky throws in there through each
// opening, compared with the lamps. Mixed here by the hour. The sun itself is not painted on: its patch falls through the blinds live, from where the sun of the game stands.
import * as THREE from 'three';
import { touch } from '../player/lite.js';

// By the height of the sun, in degrees: how bright the sky is, its color up high and low down, the trees and the ground under it, the color it lends the room, how far the eye opens (lamps on), and the sun.
const SKY = [
  { el: -8, day: .004, high: [.010, .014, .035], low: [.022, .026, .045], land: [.004, .005, .007], tint: [.6, .75, 1.3], eye: 1, sun: 0 },
  { el: 2.2, day: .05, high: [.045, .06, .14], low: [.17, .13, .16], land: [.014, .016, .02], tint: [.8, .85, 1.25], eye: 1, sun: .35 },
  { el: 9, day: .85, high: [.42, .5, .72], low: [1.15, .9, .72], land: [.2, .17, .08], tint: [1.2, .97, .8], eye: .9, sun: 3 },
  { el: 34, day: 1.35, high: [.75, 1.15, 1.9], low: [2.1, 2.3, 2.5], land: [.26, .36, .16], tint: [.95, 1, 1.08], eye: .78, sun: 7 },
  { el: 70, day: 1.6, high: [.7, 1.15, 2.1], low: [2.2, 2.5, 2.8], land: [.34, .44, .2], tint: [.95, 1, 1.08], eye: .74, sun: 8 },
], WARM = [[1, .42, .16], [1, .55, .24], [1, .74, .46], [1, .92, .78], [1, .96, .88]];
export function hour(el) {
  let i = 0; while (i < SKY.length - 2 && el > SKY[i + 1].el) i++; const a = SKY[i], b = SKY[i + 1], k = THREE.MathUtils.clamp((el - a.el) / (b.el - a.el), 0, 1), mix = (x, y) => Array.isArray(x) ? x.map((v, j) => v + (y[j] - v) * k) : x + (y - x) * k;
  return { day: mix(a.day, b.day), high: mix(a.high, b.high), low: mix(a.low, b.low), land: mix(a.land, b.land), tint: mix(a.tint, b.tint), eye: mix(a.eye, b.eye), sun: mix(a.sun, b.sun), warm: mix(WARM[i], WARM[i + 1]) };
}
const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), num = (v, a, b) => { if (!(v >= a && v <= b)) throw Error('day'); return v; }, SIZE = touch ? 512 : 1024;

const HEAD = /* glsl */`
varying vec3 vRoom; uniform vec3 uTint, uLiv, uSunD, uSunC, uHigh, uLow, uLand, uEye, uHue; uniform float uLamp, uNight, uBed, uRear, uExp, uOpen; uniform vec4 uWin, uBars, uSlat, uPane; uniform vec2 uDeep; uniform vec3 uCurA, uCurB; uniform sampler2D uStill, uMove;
float band(float a, float b, float x, float s) { return clamp((x - a) / s + .5, 0., 1.) - clamp((x - b) / s + .5, 0., 1.); }
float gaps(float t) { return floor(t) * uOpen + min(fract(t), uOpen); }
float clear_(vec2 q, float z) { return step(z, texture2D(uStill, q).r) * step(z, texture2D(uMove, q).r); }
// How much of the sun gets to p on a side that looks along n: through the frame, between the slats, past what stands in the way. Farther from the window all edges are softer.
float beam(vec3 p, vec3 n, float px) {
  float nl = dot(n, uSunD); if (uSunD.z < .03 || nl <= 0.) return 0.; float t = (uDeep.x - p.z) / uSunD.z; if (t < .03) return 0.; vec2 q = p.xy + uSunD.xy * t - uWin.xy; float s = .004 + t * .0095 + px;
  float m = band(0., uWin.z, q.x, s) * band(0., uWin.w, q.y, s) * (1. - band(uBars.x - uBars.y, uBars.x + uBars.y, q.x, s)) * (1. - band(uBars.z - uBars.w, uBars.z + uBars.w, q.y, s)); if (m < .003) return 0.;
  float w = s / uSlat.x, y = (q.y - uSlat.y) / uSlat.x + 8.; m *= (gaps(y + w * .5) - gaps(y - w * .5)) / w; vec2 e = q / uWin.zw, r = vec2(.003 + t * .0032) / uWin.zw; float z = (uDeep.x - uDeep.y - p.z) / 8.5 - .0022;
  m *= (clear_(e, z) + clear_(e + r * vec2(.9, .35), z) + clear_(e + r * vec2(-.35, .9), z) + clear_(e + r * vec2(-.9, -.35), z) + clear_(e + r * vec2(.35, -.9), z)) * .2; return m * nl;
}
vec3 film(vec3 x) { return 1. - exp(-1.25 * uExp * max(x, 0.)); }
`, BODY = /* glsl */`
vec3 nR = cross(dFdx(vRoom), dFdy(vRoom)); nR = normalize(nR + vec3(0., 1e-12, 0.)); if (dot(nR, uEye - vRoom) < 0.) nR = -nR; float pxR = length(fwidth(vRoom)) * .5;
#ifdef SEEN
  vec3 cR = diffuseColor.rgb, oR = cR * uLow * 1.15; float gR = max(cR.r, cR.b); oR = mix(oR, mix(uLow, uHigh, vMapUv.y * .8), smoothstep(-.02, .05, cR.b - cR.r) * smoothstep(.45, .6, cR.r));
  oR += vec3(1., .62, .28) * .5 * uNight * smoothstep(.03, .07, cR.b - cR.r) * smoothstep(.4, .3, cR.r) * step(.35, vMapUv.x) * (1. - step(.62, vMapUv.y));      // at dark somebody over there is at home
#elif defined(PAINTED)
  vec4 dR = texture2D(uDay, vMapUv); vec3 xR = -log(max(1. - diffuseColor.rgb, .0035)) / 1.25, aR = xR / uHue; float eR = exp2(dR.b * 12. - 8.), rR = exp2(dR.r * 13. - 9.5), sR = exp2(dR.g * 13. - 9.5);
  vec3 oR = xR * uLamp + aR * (uLiv * rR + uTint * sR * (vRoom.x < uSplit ? uBed : uRear)); aR /= eR;
#else
  vec3 aR = diffuseColor.rgb * vec3(1.02, 1.05, 1.19); vec3 oR = aR * (vLampR * uLamp + uLiv * vDayR.x + uTint * (vDayR.y * uBed + vDayR.z * uRear));
#endif
#ifndef SEEN
  if (uSunC.r > 0.) oR += min(aR, vec3(1.1)) * uSunC * beam(vRoom, nR, pxR);
#endif
#ifdef PAINTED
  vec2 wR = vRoom.xy - uWin.xy; if (vRoom.z > uDeep.x - .075 && wR.x > 0. && wR.y > 0. && wR.x < uWin.z && wR.y < uWin.w) { if (vRoom.z < uDeep.x + .012) oR += min(aR, vec3(1.)) * (uLow * .16 + uSunC * .05 * max(uSunD.z, 0.)); }
  if (vRoom.z > uCurA.z && all(greaterThan(vRoom, uCurA)) && all(lessThan(vRoom, uCurB))) { vec2 c = vRoom.xy - uPane.xy; oR += min(aR, vec3(1.1)) * (uLow * .2 + uSunC * .07 * max(uSunD.z, 0.)) * (.12 + .88 * band(0., uPane.z, c.x, .3) * band(0., uPane.w, c.y, .34)); }
#endif
  diffuseColor.rgb = film(oR);
`;

export class Daylight {
  // d: what the room file says: win [right, up, width, height] of the window with the blinds and deep, how far in; bars; slat [distance, first, depth, tilt]; pane: the other window, behind the curtain; the pictures; the light on the corners of the doors and in the air
  constructor(d, g, q0) {
    const vec = (a, n) => { if (!Array.isArray(a) || a.length !== n) throw Error('day'); return a.map(v => num(v, -40, 40)); }, v = (T, a, n) => new T(...vec(a, n)); this.g = g; this.d = d; this.on = true; this.lamp = 1; this.turn = q0.clone().invert(); this.sun = new THREE.Vector3(); this.wide = new THREE.Vector3(); this.maps = d.maps.slice(0, 6); this.fresh = true; this.glow = 1;
    g.updateMatrixWorld(true); this.into = g.matrixWorld.clone().invert(); const map = () => { const t = new THREE.WebGLRenderTarget(SIZE, SIZE, { depthTexture: new THREE.DepthTexture(SIZE, SIZE, THREE.UnsignedIntType) }); return t; }; this.still = map(); this.move = map();
    const c = () => ({ value: new THREE.Vector3() }), k = value => ({ value }); this.u = { uTint: c(), uLiv: c(), uSunD: c(), uSunC: c(), uHigh: c(), uLow: c(), uLand: c(), uEye: c(), uHue: k(v(THREE.Vector3, d.hue, 3)), uLamp: k(1), uNight: k(0), uBed: k(0), uRear: k(0), uExp: k(1), uOpen: k(.3), uWin: k(v(THREE.Vector4, d.win, 4)), uBars: k(v(THREE.Vector4, d.bars, 4)), uSlat: k(v(THREE.Vector4, d.slat, 4)), uPane: k(v(THREE.Vector4, d.pane, 4)), uDeep: k(new THREE.Vector2(num(d.deep, -30, 30), .09)), uCurA: k(v(THREE.Vector3, d.curtain.slice(0, 3), 3)), uCurB: k(v(THREE.Vector3, d.curtain.slice(3), 3)), uStill: k(this.still.depthTexture), uMove: k(this.move.depthTexture), uInto: k(this.into), uSplit: k(num(d.split, -30, 30)) };
    this.air = raw(d.air.data); this.points = raw(d.leaves); this.at = 0; this.cam = new THREE.Camera(); this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false; this.cam.matrixWorldInverse.copy(this.into); this.cam.matrixWorld.copy(g.matrixWorld);
    this.set = new THREE.Scene(); this.set.matrixWorldAutoUpdate = false; this.set.overrideMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); this.p = new THREE.Vector3(); this.q = new THREE.Vector3();
  }
  // kind: 1 a painted piece, 0 one with light on its corners, 2 the picture of what is outside the window
  patch(M, kind, day) {
    const painted = kind === 1;
    M.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u, painted ? { uDay: { value: day } } : { uSwing: M.userData.swing }); const put = (k, a, b) => { if (!s[k].includes(a)) console.error('Daylight: the shader changed'); s[k] = s[k].replace(a, b); };
      put('vertexShader', '#include <common>', '#include <common>\nvarying vec3 vRoom; uniform mat4 uInto;' + (painted ? '' : 'attribute vec4 lit0, lit1, lit2; uniform float uSwing, uMost2; varying vec3 vLampR, vDayR;')); put('vertexShader', '#include <project_vertex>', '#include <project_vertex>\n{ vec4 r = uInto * modelMatrix * vec4(transformed, 1.); vRoom = vec3(r.xy, -r.z); }' + (painted ? '' : '{ vec4 a = mix(lit0 * lit0, lit1 * lit1, uSwing), b = lit2 * lit2; vLampR = a.rgb * uMost2; vDayR = vec3(a.a, mix(b.xy, b.zw, uSwing)) * uMost2; }'));
      put('fragmentShader', '#include <common>', '#include <common>\n' + (painted ? '#define PAINTED\nuniform sampler2D uDay; uniform float uSplit;' : (kind ? '#define SEEN\n' : '') + 'varying vec3 vLampR, vDayR;') + HEAD); put('fragmentShader', '#include <alphatest_fragment>', '#include <alphatest_fragment>\n' + BODY); if (!painted) s.uniforms.uMost2 = { value: this.d.top };
    }; M.customProgramCacheKey = () => 'daylight' + kind; return M;
  }
  // The material of a painted piece, i: which one.
  async painted(M, i) {
    const s = this.maps[i]; if (!s) return M; this.maps[i] = null; const im = await createImageBitmap(new Blob([raw(s)], { type: 'image/webp' }), { imageOrientation: 'flipY', colorSpaceConversion: 'none', ...touch ? { resizeWidth: 1024, resizeHeight: 1024, resizeQuality: 'high' } : {} }), t = new THREE.Texture(im); t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; im.close(); }; (this.own ||= []).push(t); return this.patch(M, 1, t);
  }
  // A door that moves: each corner knows its light when shut and when open. They come in the order of the file. colors: without any light.
  leaf(G) { const n = G.attributes.position.count, A = this.points.subarray(this.at, this.at += n * 12); if (A.length !== n * 12) throw Error('day'); const L = [0, 1, 2].map(k => { const a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) a[i * 4 + j] = A[i * 12 + k * 4 + j]; return a; }); L.forEach((a, k) => G.setAttribute('lit' + k, new THREE.BufferAttribute(a, 4, true))); return this.lone(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); }
  lone(M, kind = 0) { M.userData.swing = { value: 0 }; return this.patch(M, kind); }
  // Something small and still, such as a picture on a wall: the light of the air before it.
  hang(G, M, u, y, d) { const n = G.attributes.position.count, k = this.cell(u, d), a = new Uint8Array(n * 4), b = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let j = 0; j < 4; j++) a[i * 4 + j] = this.air[k + j]; b[i * 4] = b[i * 4 + 2] = this.air[k + 4]; b[i * 4 + 1] = b[i * 4 + 3] = this.air[k + 5]; } G.setAttribute('lit0', new THREE.BufferAttribute(a, 4, true)); G.setAttribute('lit1', G.attributes.lit0); G.setAttribute('lit2', new THREE.BufferAttribute(b, 4, true)); const w = this.d.win, out = d > this.d.deep - .4 && u > w[0] && u < w[0] + w[2] && y > w[1] && y < w[1] + w[3]; return [M].flat().map(m => this.lone(m, out && m.map ? 2 : 0)); }
  cell(u, d) { const { at, step, n } = this.d.air, f = (v, a, m) => Math.min(m - 1, Math.max(0, Math.round((v - a) / step))); return (f(d, at[1], n[1]) * n[0] + f(u, at[0], n[0])) * 6; }
  // The light in the air where somebody is: [red, green, blue], as the room is painted.
  there(pos, out) {
    const p = this.p.copy(pos).applyMatrix4(this.into), k = this.cell(p.x, -p.z), A = this.air, u = this.u, f = j => (A[k + j] / 255) ** 2 * this.d.top, l = u.uLamp.value, a = f(3), b = f(4) * u.uBed.value, c = f(5) * u.uRear.value; out.set(f(0) * l + a * u.uLiv.value.x + (b + c) * u.uTint.value.x, f(1) * l + a * u.uLiv.value.y + (b + c) * u.uTint.value.y, f(2) * l + a * u.uLiv.value.z + (b + c) * u.uTint.value.z);
    const s = u.uSunD.value, w = u.uWin.value, D = u.uDeep.value.x; if (u.uSunC.value.x > 0) { const t = (D + p.z) / s.z, x = p.x + s.x * t - w.x, y = p.y + .25 + s.y * t - w.y, e = (v, m) => THREE.MathUtils.clamp(Math.min(v, m - v) / .15 + .5, 0, 1); if (t > 0) out.addScaledVector(u.uSunC.value, .16 * e(x, w.z) * e(y, w.w)); } return out;
  }
  // Every frame before drawing. dir: to the sun; door: how far the balcony door is open; still, moving: what throws a shadow in the patch
  frame(renderer, dir, camera, dt, door, moving) {
    const u = this.u, w = u.uWin.value, D = u.uDeep.value; this.lamp += Math.max(-dt * 6, Math.min(dt * 6, (this.on ? 1 : 0) - this.lamp)); u.uLamp.value = this.lamp;
    if (!this.H || this.wide.distanceToSquared(dir) > 1e-8) {
      this.wide.copy(dir); const s = this.sun.copy(dir).applyQuaternion(this.turn); s.z = -s.z; const H = this.H = hour(Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1)) * 180 / Math.PI); u.uSunD.value.copy(s); u.uTint.value.set(...H.tint).multiplyScalar(H.day); u.uHigh.value.set(...H.high); u.uLow.value.set(...H.low); u.uLand.value.set(...H.land);
      const [pitch, , deep, tilt] = this.d.slat, open = 1 - Math.abs(Math.max(.02, s.y) / Math.max(.05, s.z) * Math.cos(tilt) - Math.sin(tilt)) * deep / pitch, hits = s.z > .05 && s.y > 0 ? 1 : 0; u.uOpen.value = THREE.MathUtils.clamp(open, .22, .92); u.uSunC.value.set(...H.warm).multiplyScalar(hits * H.sun); u.uLiv.value.copy(u.uTint.value).addScaledVector(u.uSunC.value, .09 * Math.max(0, s.z)); u.uNight.value = Math.max(0, 1 - H.day / .3); this.fresh = true;
      if (hits) { const X = s.x / s.z, Y = s.y / s.z; this.cam.projectionMatrix.set(2 / w.z, 0, 2 * X / w.z, 2 * (X * D.x - w.x) / w.z - 1, 0, 2 / w.w, 2 * Y / w.w, 2 * (Y * D.x - w.y) / w.w - 1, 0, 0, 2 / 8.5, 2 * (D.x - D.y) / 8.5 - 1, 0, 0, 0, 1); this.cam.projectionMatrixInverse.copy(this.cam.projectionMatrix).invert(); }
    }
    const H = this.H, dark = 1 + .9 * (1 - this.lamp); u.uExp.value += (H.eye * (this.lamp < .5 ? dark : 1) - u.uExp.value) * Math.min(1, dt * 3 + (this.begun ? 0 : 1)); this.begun = true; u.uBed.value = 1; u.uRear.value = door; u.uEye.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(this.into); u.uEye.value.z *= -1; if (!(u.uSunC.value.x > 0)) return;
    const S = this.set, old = renderer.getRenderTarget(), draw = (t, list) => { S.children = list; renderer.setRenderTarget(t); renderer.clear(); renderer.render(S, this.cam); }; this.cam.layers.mask = camera.layers.mask | 1 << 5; if (this.fresh) { this.fresh = false; draw(this.still, this.g.children.filter(o => o.userData.leaf !== true && !o.getRenderTarget)); } draw(this.move, moving); S.children = []; renderer.setRenderTarget(old);
  }
  dispose() { this.still.dispose(); this.move.dispose(); this.still.depthTexture.dispose(); this.move.depthTexture.dispose(); this.set.overrideMaterial.dispose(); for (const t of this.own || []) t.dispose(); }
}
