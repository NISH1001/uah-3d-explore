import * as THREE from 'three';
import { PAINT, METAL } from './hallmesh.js';

// Low dark benches between two of the blue posts, lengthways to the hall, on both sides of the way: where the first stage ends and where the second begins (a walk of spring 2026 shows them there; length and height are estimated).
// Under the third stage and at the engines none can be made out, so there are none.
const AT = [96.55, 85.55], T = 15.7, OUT = 4.94, L = 1.5, W = .46, H = .46;
export const POST_BENCHES = AT.flatMap(s => [-1, 1].map(e => [s, T + e * OUT]));
export function postBenches(M, block) {
  for (const [x, z] of POST_BENCHES) {
    for (let i = -1; i <= 1; i++) { const l = L / 3 - .012, c = x + i * L / 3; M.box(l, .075, W, c, H - .1, z, 0x2b3139, PAINT); M.box(l - .03, .025, W - .03, c, H - .025, z, 0x39404a, PAINT); }
    M.box(L - .06, .03, W - .06, x, H - .13, z, 0x14161a, PAINT); for (const e of [-1, 1]) M.box(L - .06, .045, .03, x, H - .165, z + e * (W / 2 - .05), 0x20262e, METAL);
    for (const f of [-.62, 0, .62]) for (const e of [-1, 1]) { M.box(.032, H - .13, .032, x + f, 0, z + e * (W / 2 - .05), 0x20262e, METAL); M.box(.055, .012, .055, x + f, 0, z + e * (W / 2 - .05), 0x121417, PAINT); }
    block(L, H, W, x, 0, z);
  }
}
// The light of the hall was reckoned without them: a soft shadow on the floor, darkest under the seat. One mesh for all; `place` puts a point of the hall into the world.
export function benchShadows(place) {
  const w = L + .9, d = W + .9, P = [], U = [], I = []; for (const [x, z] of POST_BENCHES) { const n = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(...place(x + a * w / 2, .006, z + b * d / 2)); U.push(a * w / 2, b * d / 2); } I.push(n, n + 2, n + 1, n, n + 3, n + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('spot', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, name: 'nocollide', vertexShader: 'attribute vec2 spot;varying vec2 v;void main(){v=spot;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 v;void main(){vec2 q=max(abs(v)-vec2(${(L / 2 - .18).toFixed(2)},${(W / 2 - .18).toFixed(2)}),0.);float f=1.-smoothstep(0.,.6,length(q));gl_FragColor=vec4(0.,0.,0.,.62*f*f);}` })); m.name = 'hall bench shadows'; m.renderOrder = 1; return m;
}
