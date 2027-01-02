// A television in a locked room, with its remote and the hand that works it. While it is on and in view the graphics chip draws a slow night sky into a small picture, thirty times a second: no film is stored.
// { at: the middle of the screen [right, up, in], size: [width, height], remote: [right, up, in, turn] }. The screen looks to the right.
import * as THREE from 'three';
import * as tone from '../audio/tone.js';
import { music } from '../audio/music.js';
import { Grip } from '../people/grip.js';
import { ask, reach } from '../people/hands.js';
const num = (v, a, b, or) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : or, ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, UP = new THREE.Vector3(0, 1, 0), WALK = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const LOUD = [0, .04, .075, .13, .24, .43, .75]; let level = 3, chosen;      // how loud each step is; that and which music (none: null, the first one: undefined) are kept while the page is open
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', FLAT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const SKY = `uniform float t, wide, amp; uniform sampler2D body; varying vec2 vUv;
float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float stars(vec2 p, float n, float some, float px) { vec2 g = p * n, i = floor(g); float r = h1(i + n); if (r > some) return 0.; vec2 o = vec2(h1(i + 3.1), h1(i + 7.7)) * .7 + .15; float big = h1(i + 5.3), R = mix(.022, .1, big * big * big * big), d = length(fract(g) - o), w = max(px * n, .02), T = .62 + .38 * sin(t * (.35 + big * 1.1) + r * 90.); return T * (.35 + .65 * big) * smoothstep(R + w, R - w * .3, d) * min(1., R / w * 1.6 + .2); }
// thin lines at whole numbers of v; where they would be finer than the screen shows, their mean
float lines(float v, float th) { float w = fwidth(v), d = abs(fract(v) - .5); return mix(smoothstep(.5 - th - w, .5 - th + w, d), th * 2., smoothstep(.16, .5, w)); }
// a globe with drawn bands that turns slowly, lit from the upper left: x how bright, y whether it covers what is behind
vec2 globe(vec2 p, vec2 c, float r, float tilt, float n, float turn, float dark, float px) {
  vec2 q = rot(tilt) * (p - c) / r; float d = length(q), e = min(px / r, .05); if (d > 1. + 2. * e) return vec2(0); float z = sqrt(max(0., 1. - d * d)), lon = atan(q.x, z + .02) + t * turn, v = q.y * n + 1.1 * ns(vec2(lon * 1.6, q.y * 3.)) + .25 * ns(vec2(lon * 5., q.y * 9.));
  float dash = smoothstep(.26, .4, ns(vec2(lon * 2.4 + 17. * floor(v + .5), floor(v + .5) * 3.7))), L = lines(v, .17) * dash, rim = smoothstep(1. - 5. * e - .03, 1. - 2.4 * e, d), in_ = smoothstep(1. + e, 1. - e, d), lit = .5 + .5 * smoothstep(-.75, .5, dot(p - c, vec2(-.6, .8)) / r); return vec2(mix((1. - .97 * L) * lit, max(L * .95 * lit, rim), dark) * in_, in_);
}
const vec3 cream = vec3(1., .95, .87), rose = vec3(.82, .58, .6);
// a planet on a long slow way round, and its moon, which passes behind it and then in front
vec2 ringed() { return vec2(.5 + .13 * sin(t * .036), .235 + .05 * sin(t * .047 + 1.)); }
vec2 banded() { return vec2(-.44 + .16 * sin(t * .041 + .6), .23 + .06 * cos(t * .033)); }
vec3 sky(vec2 p, float px) {
  // nebula that flows, never quite black
  vec2 w = p * 1.9 + vec2(t * .022, -t * .013); float a = ns(w + 3. * ns(w * .7 + t * .028)), b = ns(w * 2.3 - 2. * a + 7.), n = a * .65 + b * .35; vec3 c = mix(vec3(.075, .05, .17), vec3(.05, .11, .27), ns(w * .8 + 20.)) + smoothstep(.42, .85, n) * mix(vec3(.33, .15, .46), vec3(.1, .32, .5), ns(w * 1.1 + 40.)) * (.75 + .35 * amp);
  vec2 far = p + vec2(t * .0018, 0.); float s1 = stars(far, 8., .5, px), s2 = stars(far * 1.02 + vec2(3.7 + t * .0012, 3.7), 15., .34, px); c += cream * s1 * 1.25 + mix(rose, cream, .5) * s2;
  // ribbons of light that come and go
  float A = smoothstep(-.35, .6, sin(t * .063 - .6)); if (A > 0.) for (int i = 0; i < 2; i++) { float I = float(i), x = p.x * (1.3 + .5 * I) + t * .02 * (1. - 1.7 * I), y = p.y - (.02 + .1 * I + .07 * sin(x * 2.6 + t * .06 + I * 2.) + .05 * ns(vec2(x * 3., t * .05 + I * 9.))), ray = .45 + .55 * ns(vec2(x * 15. + 3. * ns(vec2(x * 3., t * .09)), t * .16 + I * 5.)); c += A * (.62 + .3 * amp) * ray * smoothstep(-.012, .025, y) * exp(-max(y, 0.) * 7.5) * mix(vec3(.2, .85, .68), vec3(.62, .3, .9), clamp(y * 4.2 + .1, 0., 1.)); }
  // a shooting star now and then
  float N = floor(t / 6.), f = fract(t / 6.) * 6. - 3. * h1(vec2(N, 6.)); if (f > 0. && f < 1.7) { vec2 s = vec2(mix(-.4, .95, h1(vec2(N, 2.))), mix(.25, .5, h1(vec2(N, 9.)))), dir = normalize(vec2(-1., -.3 - .4 * h1(vec2(N, 4.)))), v = p - s - dir * f * .42; float l = clamp(dot(v, -dir), 0., .24), d = length(v + dir * l); c += cream * smoothstep(.0045 + px, .0005, d) * (1. - l / .24) * smoothstep(1.7, .9, f) * smoothstep(0., .2, f); }
  #define PUT(g) { vec2 G = g; c = mix(c, cream * G.x, G.y); }
  PUT(globe(p, vec2(.86 - mod(t * .009 + .5, 1.9), .43 + .02 * sin(t * .05)), .026, .3, 2., .1, 0., px)) PUT(globe(p, vec2(-.95 + mod(t * .013 + .75, 1.95), .36 + .03 * sin(t * .037)), .05, .22, 5., -.07, 1., px))
  vec2 B = banded(); { float o = t * .17, near = cos(o); vec2 M = B + rot(.35) * vec2(.2 * sin(o), -.05 * near); vec2 m = globe(p, M, .036 + .008 * near, .33, 5., .1, 1., px); if (near < 0.) c = mix(c, cream * m.x, m.y); PUT(globe(p, B, .118, -.24, 10., .1, 0., px)) if (near >= 0.) c = mix(c, cream * m.x, m.y); }
  { vec2 C = ringed(), q = rot(.26 + .1 * sin(t * .017)) * (p - C); float e = length(q * vec2(1., 4.6)), an = atan(q.y * 4.6, q.x), ring = smoothstep(.186, .192, e) * smoothstep(.298, .292, e), l = lines((e - .19) * 46. + .5, .17), edge = min(1., smoothstep(.008, .003, abs(e - .292)) + smoothstep(.007, .002, abs(e - .194))), dust = smoothstep(.5, .8, ns(vec2(an * 7. + t * (.9 - 1.6 * e), floor(e * 46.) * 3.1))); vec3 R = mix(rose, cream, .5 + .5 * edge) * max(max(l * .6, dust), edge); vec2 g = globe(p, C, .138, .22, 9., .085, 0., px);
    if (q.y > 0.) c = mix(c, R, ring * max(edge, max(l, dust) * .92)); c = mix(c, cream * g.x, g.y); if (q.y <= 0.) c = mix(c, R, ring * .96);
    float o = t * .21 + 2.; vec2 m = globe(p, C + rot(-.4) * vec2(.25 * sin(o), .085 * cos(o)), .024, 0., 3., .1, 0., px); if (cos(o) < 0.) c = mix(c, cream * m.x, m.y * (1. - g.y * 0.)); else c = mix(c, cream * m.x, m.y * (1. - g.y)); }
  return c;
}
void main() {
  vec2 p = vec2((vUv.x - .5) * wide, vUv.y - .5); float px = 1. / 530., s = -.27 - p.y, D = 0., L = 0.; vec2 at = p; vec3 tint = vec3(1);
  // still water: rings spread from the one who stands in it, and bend what is mirrored there
  if (s > 0.) { float Z = .16 / max(s, .004); vec2 w = vec2((p.x - .066) * Z / .8, Z - .8); D = length(w); float v = D * 9. - t * .42 + .7 * ns(w * 1.7 + t * .05), row = floor(v + .5), an = atan(w.x, w.y); L = lines(v, .12) * smoothstep(.3, .46, ns(vec2(an * 2.6 + row * 5.3, row * 1.9))) * smoothstep(0., .035, s) * mix(1., .35, smoothstep(.2, 2.2, D)); at = vec2(p.x + .012 * sin(v * 6.28) * smoothstep(0., .1, s) + .01 * (ns(vec2(p.x * 9., Z * 5. + t * .4)) - .5), -.27 + s * 2.1 + .01 * sin(v * 6.28)); }
  vec3 c = sky(at, px); if (s > 0.) { c = c * vec3(.5, .56, .68) + vec3(.02, .05, .1); c += mix(cream, rose, smoothstep(.3, 1.6, D)) * L * (.72 + .4 * amp); } c += vec3(.4, .36, .55) * exp(-abs(s) * 34.) * (.45 + .4 * amp);
  // sparks that rise from the water around the figure
  { float d = length((p - vec2(.07, -.08)) * vec2(1., .8)); if (d < .42) c += vec3(1., .8, .62) * stars(vec2(p.x + .012 * sin(p.y * 14. + t * .5), p.y - t * .022), 13., .3, px) * smoothstep(.42, .12, d) * smoothstep(-.34, -.22, p.y) * (.8 + .5 * amp); }
  // the one who looks up: breathes, blinks, turns to one planet and then to the other, and carries a small galaxy inside
  { float up = smoothstep(-.36, 0., p.y), who = smoothstep(-.35, .35, sin(t * .057 + .9)); vec2 to = mix(banded(), ringed(), who) - vec2(.09, .06), q = p - vec2(.0022 * sin(t * .23) * up, .0032 * sin(t * .95) * up), n = vec2(.081, -.1); float head = smoothstep(-.02, .08, q.y - n.y), T = mix(.17, -.1, who) + .12 * (to.y - .18); vec2 h = n + rot(-T * head) * (q - n), U = vec2((h.x + .1358) / .4145, (h.y + .5) / .6301), E = U - vec2(mix(-.17, .012, who), .01 * who); float in01 = step(0., min(min(U.x, 1. - U.x), min(U.y, 1. - U.y))), lid = 1. - smoothstep(.09, .02, abs(mod(t + 1.7, 6.3) - .1));
    vec3 m = texture2D(body, clamp(U, .003, .997)).rgb * in01; float eye = texture2D(body, clamp(E, .003, .997)).b * lid * step(.3, m.g);
    if (m.g > 0.) { vec2 z = (q - vec2(.07, -.3)) * vec2(1., 1.25); float r = length(z), a = atan(z.y, z.x), arm = pow(.5 + .5 * cos(2. * a + 7. * log(r + .02) - t * .3), 2.5), glow = .5 + .5 * smoothstep(-.8, .6, sin(t * .049)); vec3 in_ = vec3(.03, .018, .07) + glow * (mix(vec3(1., .78, .62), vec3(.42, .3, .95), smoothstep(.0, .17, r)) * (arm * (.35 + .65 * ns(z * 38. + t * .05)) * exp(-r * 6.5) * (.85 + .4 * amp) + .9 * exp(-r * r * 900.))) + cream * (stars(z + 5. + t * .0012, 15., .55, px) + .8 * stars(z * 1.1 + 1.3, 27., .5, px)); c = mix(c, in_, m.g); }
    c = mix(c, cream, clamp(m.r * 1.2, 0., 1.)); c = mix(c, vec3(1., .99, .96), eye); }
  gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
}`;
// What hangs on the wall: that picture, how it opens and closes, and the volume for a moment.
const SHOW = `uniform float k, tell; uniform sampler2D film, bar; varying vec2 vUv; void main() { float open = smoothstep(.28, 1., k); if (abs(vUv.y - .5) * 2. > open + .012 || abs(vUv.x - .5) * 2. > smoothstep(0., .3, k)) discard;
  vec3 c = texture2D(film, vUv).rgb; vec2 b = (vUv - vec2(.25, .85)) / vec2(.5, .1133); if (tell > 0. && b.x > 0. && b.x < 1. && b.y > 0. && b.y < 1.) { vec4 q = texture2D(bar, b); c = mix(c, q.rgb / max(q.a, .01), q.a * tell); }
  c = mix(vec3(1.), c, smoothstep(.45, 1., k)); gl_FragColor = vec4(pow(max(c, 0.), vec3(2.2)), 1.);
  #include <colorspace_fragment>
}`;
const GLOW = `uniform float t, k, amp; varying vec2 vUv; void main() { vec2 q = abs(vUv - .5) * 2.; float a = smoothstep(1., .25, q.x) * smoothstep(1., .1, q.y); gl_FragColor = vec4(vec3(.8, .78, 1.) * a * k * (.055 + .02 * amp), 1.); }`;
// Outline, inside and eyes of the figure, each in a channel of its own.
function figure() {
  const c = document.createElement('canvas'), W = c.width = 520, H = c.height = 790, q = c.getContext('2d'), P = [[984, 1600], [985, 1480], [986, 1380], [990, 1240], [1005, 1185], [1050, 1147], [1130, 1100], [1188, 1064], [1211, 1032], [1212, 985], [1194, 940], [1150, 900], [1105, 848], [1080, 795], [1072, 745], [1084, 690], [1120, 645], [1180, 613], [1250, 603], [1305, 610], [1340, 635], [1385, 695], [1424, 765], [1443, 830], [1447, 875], [1436, 911], [1400, 932], [1380, 955], [1376, 995], [1394, 1040], [1435, 1082], [1500, 1115], [1530, 1147], [1550, 1210], [1560, 1300], [1565, 1450], [1567, 1600]].map(([x, y]) => [(x - 950) * .8, (y - 580) * .8]);
  q.fillStyle = '#000'; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'lighter'; const path = new Path2D(); path.moveTo(...P[0]); for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], e = P[Math.min(P.length - 1, i + 2)]; path.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]); }
  q.fillStyle = '#0f0'; q.fill(path); q.strokeStyle = '#f00'; q.lineWidth = 7.5; q.lineJoin = 'round'; q.stroke(path); for (const [x, y0] of [[1089, 1470], [1502, 1470]]) { q.beginPath(); q.moveTo((x - 950) * .8, (y0 - 580) * .8); q.lineTo((x - 950) * .8, H); q.lineWidth = 5; q.stroke(); }
  q.save(); q.clip(path); q.fillStyle = '#00f'; for (const [x, y, a, b, r] of [[1310, 729, 14, 27, -.45], [1391, 704, 12, 25, -.5]]) { q.beginPath(); q.ellipse((x - 950) * .8, (y - 580) * .8, a * .8, b * .8, r, 0, 7); q.fill(); } q.restore();
  const m = new THREE.CanvasTexture(c); m.generateMipmaps = true; m.minFilter = THREE.LinearMipmapLinearFilter; m.anisotropy = 4; return m;
}
// What the set shows for a moment. The volume: a speaker, a bar in steps, the number; crossed out at none. Or the name of the music.
function draw(c, n, name) {
  const q = c.getContext('2d'), W = c.width, H = c.height; q.clearRect(0, 0, W, H); q.fillStyle = 'rgba(12,9,24,.82)'; q.beginPath(); q.roundRect(2, 2, W - 4, H - 4, 26); q.fill(); q.fillStyle = q.strokeStyle = '#fff1de'; q.lineWidth = 7; q.lineCap = 'round';
  if (name) { q.font = '600 46px system-ui, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; const w = Math.min(380, q.measureText(name).width), x = W / 2 - w / 2; q.fillText(name, W / 2 + 28, 67, 380); q.beginPath(); q.ellipse(x - 38, 84, 12, 9, -.4, 0, 7); q.fill(); q.lineWidth = 6; q.beginPath(); q.moveTo(x - 28, 82); q.lineTo(x - 28, 36); q.quadraticCurveTo(x - 14, 44, x - 10, 58); q.stroke(); return; }
  q.beginPath(); q.moveTo(34, 50); q.lineTo(52, 50); q.lineTo(76, 28); q.lineTo(76, 100); q.lineTo(52, 78); q.lineTo(34, 78); q.fill(); if (n) for (let i = 0; i < Math.min(2, Math.ceil(n / 3)); i++) { q.beginPath(); q.arc(78, 64, 20 + i * 16, -.8, .8); q.stroke(); } else { q.beginPath(); q.moveTo(92, 48); q.lineTo(122, 80); q.moveTo(122, 48); q.lineTo(92, 80); q.stroke(); }
  for (let i = 0; i < 6; i++) { q.globalAlpha = i < n ? 1 : .22; q.beginPath(); q.roundRect(150 + i * 56, 46, 46, 36, 8); q.fill(); } q.globalAlpha = 1; q.font = '700 62px system-ui, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(n ? String(n) : '0', 524, 67);
}
const V = () => new THREE.Vector3(), HOLD = V(), HAND = V(), EYE = V(), A = V(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), M = new THREE.Matrix4();
export class Tv {
  static read(d) { return d && [d.at, d.size, d.remote].every(Array.isArray) ? d : null; }
  // d: from the room; g: the room; acts: the list of choices, which stays open while you press volume
  constructor(d, g, acts) {
    const [u, y, i] = d.at.map(v => num(v, -30, 30, 0)), W = num(d.size[0], .2, 3, 1.1), H = num(d.size[1], .1, 2, .6); this.g = g; this.acts = acts; this.on = this.will = false; this.k = 0; this.spot = new THREE.Vector3(u, y, -i); this.tell = 0;
    const c = document.createElement('canvas'); c.width = 576; c.height = 128; this.bar = new THREE.CanvasTexture(c); draw(c, level);
    this.film = new THREE.WebGLRenderTarget(960, 530, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.film.texture.anisotropy = 4;
    this.u = { t: { value: 0 }, k: { value: 0 }, amp: { value: 0 }, tell: { value: 0 }, wide: { value: W / H }, body: { value: figure() }, film: { value: this.film.texture }, bar: { value: this.bar } }; const flat = (w, h, m) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.visible = false; g.add(o); return o; };
    this.sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: FLAT, fragmentShader: SKY, depthTest: false, depthWrite: false, toneMapped: false })); this.sky.frustumCulled = false; this.eye = new THREE.Camera(); this.drawn = 0;
    this.screen = flat(W, H, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: SHOW, toneMapped: false })); this.screen.rotation.y = Math.PI / 2; this.screen.position.copy(this.spot); this.screen.onBeforeRender = (r, _, c) => { if (!c.userData.mirror) this.paint(r); };
    const [ru, ry, ri, turn] = [0, 1, 2, 3].map(n => num(d.remote[n], -30, 30, 0)), glow = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: GLOW, toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), top = flat(W * 1.15, .48, glow), wall = flat(W * 1.9, H * 2, glow); top.rotation.set(-Math.PI / 2, 0, Math.PI / 2); top.position.set(u + .2, ry + .0015, -i); wall.rotation.y = Math.PI / 2; wall.position.set(u - .16, y, -i); this.glow = [top, wall];
    const R = this.remote = new THREE.Group(), box = (w, h, l, c, x, Y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); m.position.set(x, Y, z); R.add(m); return m; };      // -z is its front
    box(.042, .012, .152, '#1b1c22', 0, .007, 0); box(.038, .003, .148, '#26272e', 0, .0145, 0); this.lamp = box(.004, .0015, .004, '#3a1512', -.012, .0165, -.068); box(.01, .002, .01, '#b13a32', .008, .0168, -.045); box(.012, .002, .03, '#4c4f5c', 0, .0168, -.014); box(.006, .001, .0015, '#d8d2c8', 0, .0181, -.022); box(.0015, .001, .006, '#d8d2c8', 0, .0181, -.022); box(.006, .001, .0015, '#d8d2c8', 0, .0181, -.006); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) box(.008, .0015, .006, '#454752', (c - 1) * .0115, .0165, .018 + r * .0145);
    this.home = { p: new THREE.Vector3(ru, ry, -ri), q: new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 2 + turn) }; g.add(R); this.grip = new Grip(); g.add(this.grip.g); this.lay();
  }
  world(v) { return this.g.localToWorld(v.clone()); }
  get open() { return !!(this.acts?.on && this.acts.now?.tv); }
  near(p) {
    const w = this.world(this.home.p); if (Math.hypot(p.x - w.x, p.z - w.z) > 1.15) return null; if (this.state !== 'rest' && this.state !== 'back') return this.menu(w);
    return { title: 'Remote', at: { x: w.x, y: w.y + .05, z: w.z }, r: .3, first: .7, actions: [{ label: 'Pick up the remote', run: () => { this.want = true; music.list(); } }] };
  }
  // What it can do. The list stays open for the next press, until it is put down or you walk off.
  menu(w = this.world(this.home.p)) {
    const again = i => { this.acts?.open(this.menu()); this.acts?.mark(i); }, row = (label, what, i) => ({ label, run: () => { this.press(what); again(i); } });
    return { tv: true, title: 'Remote', at: { x: w.x, y: w.y + .05, z: w.z }, r: .3, first: .7, actions: [...this.will ? [row('Turn off the TV', 0, 0), row('Volume up', 1, 1), row('Volume down', -1, 2), ...music.sets.length ? [{ label: 'Music', more: () => this.songs() }] : []] : [row('Turn on the TV', 0, 1)], { label: 'Put it down', run: () => { this.down = true; } }] };
  }
  songs() { const now = this.next !== undefined ? this.next : chosen === undefined ? music.sets[0]?.id : chosen, L = [...music.sets.map(q => [q.name, q.id]), ['No music', null]]; return { title: 'Music', actions: L.map(([name, n], i) => ({ label: name + (n === now ? '  ✓' : ''), run: () => { this.next = n; this.press({ n }); const m = this.menu(); this.acts?.open({ ...m, ...this.songs() }, [m]); this.acts?.mark(i); } })) }; }
  // what: 0 the red button, 1 louder, -1 softer, { n } which music, null for none
  press(what) { music.wake(); if (!what) this.will = !this.will; this.todo.push(what); }
  tells(name) { draw(this.bar.image, level, name); this.bar.needsUpdate = true; this.tell = 2.3; }
  does(what) { tone.click(1); if (!what) return this.set(!this.on); if (!this.on) return; if (what.n !== undefined) { chosen = what.n; this.next = undefined; this.tells(music.sets.find(q => q.id === chosen)?.name || 'No music'); return chosen === null ? music.stop() : music.start(chosen); } level = Math.min(6, Math.max(0, level + what)); this.tells(); }
  // The cat: a paw on the red button where it lies. False when she is not at it.
  by(cat) { const c = this.g.worldToLocal(cat.pos.clone()), p = this.home.p, out = c.x - p.x; return p.y - c.y < .3 ? Math.hypot(out, c.z - p.z) < .45 : out > .14 && out < .75 && Math.abs(c.z - p.z) < .4; }      // from the floor only from in front of the table, not from under it
  paw(cat, look) { if (this.state !== 'rest' || this.pat || !this.by(cat)) return false; if (look) return true; music.wake(); this.pat = { cat, t: 0 }; return true; }
  set(on) { this.will = on; if (this.on === on) return; this.on = on; if (on) { this.u.t.value = Math.random() * 600; if (chosen !== null) music.start(chosen, .1); } else music.stop(.5); }
  off() { this.set(false); this.k = 0; this.lay(); this.show(); }
  lay() { if (this.player && (this.b && this.player.pushing?.b === this.b || this.state === 'take')) { this.player.pushing = this.b ? null : this.player.pushing; this.player.auto = null; } this.b = this.pat = null; this.state = 'rest'; this.T = this.idle = this.arm = 0; this.pt = -1; this.todo = []; this.will = this.on; this.want = this.down = false; this.next = undefined; this.remote.position.copy(this.home.p); this.remote.quaternion.copy(this.home.q); this.grip.g.visible = false; this.lamp.material.color.set('#3a1512'); }
  show() { const k = this.u.k.value = this.k; this.u.tell.value = Math.min(1, Math.max(0, this.tell) / .3); this.screen.visible = k > 0; for (const o of this.glow) o.visible = k > .5; }
  // The picture itself, only when the screen is really being drawn, and not more often than needed.
  paint(r) { const now = performance.now(); if (now - this.drawn < 31 && this.drawn) return; this.drawn = now; const was = r.getRenderTarget(), auto = r.shadowMap.autoUpdate, need = r.shadowMap.needsUpdate, clear = r.autoClear; r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false; r.autoClear = false; r.setRenderTarget(this.film); r.render(this.sky, this.eye); r.setRenderTarget(was); r.shadowMap.autoUpdate = auto; r.shadowMap.needsUpdate = need; r.autoClear = clear; }
  go(state) { this.state = state; this.T = 0; }
  // Where the hand holds it: in the first person low in the picture, otherwise before the chest. Then turned to the screen.
  held(camera, player, side) {
    const tall = innerWidth < 640, half = Math.tan(camera.fov * Math.PI / 360) * .4; if (player.third) HOLD.set(.15 * side, 1.14, -.5).applyAxisAngle(UP, player.heading).add(player.pos); else HOLD.set(Math.min(.12, half * camera.aspect * .42) * side, tall ? -.05 : -.115, -.4).applyQuaternion(camera.quaternion).add(camera.position);
    this.g.worldToLocal(HOLD); M.lookAt(HOLD, this.spot, UP); QB.setFromRotationMatrix(M); if (!player.third) QB.multiply(QA.setFromAxisAngle(A.set(1, 0, 0), .22)); }
  // Laid back; what was asked for in the meantime still counts.
  over() { const t = this.todo, w = this.want && !this.down; this.lay(); this.todo = t; this.want = w; for (const x of t) if (!x) this.will = !this.will; }
  // The hand: reaches for it, holds it while there is something to press, and lays it back. Never leaves the table with it.
  hand(camera, player, dt) {
    const R = this.remote, G = this.grip, third = player.third, w = this.world(this.home.p), out = Math.hypot(player.pos.x - w.x, player.pos.z - w.z), side = this.side || 1; this.T += dt;
    if (this.state === 'rest') { if (!this.todo.length && !this.want) return; this.side = player.calling || player.ph > .3 || player.ear > .1 ? -1 : 1; G.dress(player.rig); this.go('take'); this.first = !third; this.got = false; if (third) { const n = V().subVectors(player.pos, w).setY(0).normalize(), at = w.clone(); at.y += .02; this.b = { at: o => o.copy(at), n: [n.x, n.z], lean: .5 }; if (!ask(player, this.b, () => { this.got = true; this.T = 0; })) this.got = true; } return; }
    if (this.first === third) { const t = this.todo; this.lay(); for (const x of t) this.does(x); this.want = this.open; return; }      // changed the view halfway
    this.held(camera, player, this.side); let k = 1, roll = 0, seen = true, here = 1; const steers = WALK.some(k => player.keys?.has(k)) || Math.hypot(player.stick?.f || 0, player.stick?.s || 0) > .2, away = out > 1.45 || steers;
    // whoever walks off is let go: before it is picked up nothing happens, afterwards what was asked for is done at once and it goes back
    if (steers) { if (this.open) this.acts.close(); if (this.state === 'take' && !(third ? this.got : this.T > .4)) return this.lay(); if (this.state !== 'back' || !this.quick) { const t = this.todo; if (this.pt >= 0 && !this.hit) t.unshift(this.what); this.todo = []; this.pt = -1; for (const x of t) this.does(x); if (player.pushing?.b === this.b) player.pushing = null; player.auto = null; this.want = false; this.go('back'); this.quick = true; } }
    if (this.state === 'take') {
      if (third) { if (!this.got && player.pushing?.b !== this.b) return this.lay(); k = this.got ? ease(this.T / .42) : 0; roll = 1 - k; seen = this.got; here = this.got ? ease(this.T / .12) : 0; if (this.got && this.T > .42) this.go('hold'); }
      else { here = ease(this.T / .36); k = ease((this.T - .4) / .4); roll = 1 - ease((this.T - .42) / .3); if (this.T > .8) this.go('hold'); if (this.T < .5 && out > .62 && !away) { A.subVectors(w, player.pos).setY(0).normalize(); player.auto = { x: A.x * .7, z: A.z * .7 }; } else player.auto = null; } this.idle = 0; if (this.state === 'hold' && this.want) { this.want = false; if (this.acts && !this.acts.on && !this.acts.idle?.()) this.acts.open(this.menu()); } }
    else if (this.state === 'hold') { this.idle = this.open ? 0 : this.idle + dt; this.want = false; if (this.pt < 0 && this.todo.length) { this.pt = 0; this.idle = 0; this.what = this.todo.shift(); this.hit = false; } if (this.pt >= 0) { this.pt += dt; if (this.pt > .13 && !this.hit) { this.hit = true; this.does(this.what); } if (this.pt > .27) this.pt = -1; } if (this.pt < 0 && !this.todo.length && (away || this.down || this.idle > 4)) { this.go('back'); this.got = false; this.quick = away || !third; if (third && !this.quick && !ask(player, this.b, () => { this.got = true; })) this.quick = true; } if (third && !away) { const d = this.world(this.spot).sub(player.pos), h = Math.atan2(-d.x, -d.z) - player.heading; player.heading += Math.atan2(Math.sin(h), Math.cos(h)) * (1 - Math.exp(-6 * dt)); } }
    else { let done = false; if (this.quick) { k = 1 - ease(this.T / .42); roll = ease((this.T - .1) / .3); here = 1 - ease((this.T - .46) / .3); done = this.T > (third ? .44 : .78); } else { const p = player.pushing; k = p?.b === this.b ? 1 - ease(p.on ? p.t / .34 : 0) : 0; roll = 1 - k; done = this.got || !p; } if (done) { return this.over(); } }
    R.position.lerpVectors(this.home.p, HOLD, k); R.position.y += .05 * Math.sin(Math.PI * k) * (1 - k); R.quaternion.copy(this.home.q).slerp(QB, k); const lit = this.pt > .11 && this.pt < .24; this.lamp.material.color.set(lit ? '#ff5a48' : '#3a1512');
    const down = this.pt < 0 ? 0 : ease(this.pt / .11) * (1 - ease((this.pt - .15) / .1)), aim = this.pt < 0 ? this.todo[0] ?? this.what ?? 1 : this.what; G.g.visible = seen; G.pose(R, this.side, roll, down, aim, dt);
    if (!third) { HAND.set(.24 * this.side, -.42, .06).applyQuaternion(camera.quaternion).add(camera.position); this.g.worldToLocal(HAND); if (here < 1) { A.copy(HAND).sub(G.g.position).multiplyScalar((1 - here) * .8); G.g.position.add(A); } G.sleeve(HAND, true); if (player.rig) { player.rig.root.updateWorldMatrix(true, true); G.g.updateWorldMatrix(true, false); reach(player.rig, this.side > 0 ? 'R' : 'L', G.palm(A), here); } }      // the body as a mirror shows it
    else { G.sleeve(null, false); G.g.scale.multiplyScalar(Math.max(.05, here)); const p = player.pushing; if (player.rig && !(this.state === 'back' && p?.b === this.b && p.on)) { player.rig.root.updateWorldMatrix(true, true); G.g.updateWorldMatrix(true, false); G.palm(A); this.missed = !reach(player.rig, this.side > 0 ? 'R' : 'L', A, this.state === 'take' ? ease(this.T / .16) * +this.got : 1); } }
  }
  // Every frame of the game. far: how much of the sound gets to you, 0 to 1; dull: through a shut door.
  update(camera, player, far, dull) {
    const now = performance.now(), dt = Math.min(.05, (now - (this.then || now)) / 1000); this.then = now; this.player = player; this.hand(camera, player, dt);
    if (this.pat) { const p = this.pat, was = p.t, c = p.cat, low = this.world(this.home.p).y - c.pos.y > .3, s = ease(p.t / .3) * (1 - ease((p.t - .5) / .3)); p.t += dt; c.reachUp?.(s, low); if (was < .4 && p.t >= .4) this.does(0); if (p.t > .8) this.pat = null; this.lamp.material.color.set(p.t > .4 && p.t < .55 ? '#ff5a48' : '#3a1512'); }
    const to = this.on ? 1 : 0; if (this.k !== to) this.k = to ? Math.min(1, this.k + dt / .7) : Math.max(0, this.k - dt / .4); if (this.k > 0) this.u.t.value += dt; if (this.tell > 0) this.tell -= dt; this.show();
    if (this.k > 0) { const e = (this.on && level ? music.level : null) ?? .5 + .3 * Math.sin(now * .0004), a = this.u.amp; a.value += (e - a.value) * (1 - Math.exp(-1.6 * dt)); }
    if (this.on) music.tick(LOUD[level] * far, dull);
  }
  dispose() { this.off(); this.u.body.value.dispose(); this.bar.dispose(); this.film.dispose(); this.sky.material.dispose(); this.grip.dispose(); }
}
