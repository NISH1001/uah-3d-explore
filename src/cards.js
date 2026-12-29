// Leaves are small pictures of twigs, many hundred to a tree. From far off fewer and larger ones do: how many follows the distance of each tree without a step, and the last ones shrink
// away before they go, so nothing pops. They are in random order, so any first part of the list is a thinner crown of the same shape.
import * as THREE from 'three';
const START = 45, LEAST = .16, share = d => Math.min(1, Math.max(LEAST, START / Math.max(d, 1))), v = new THREE.Vector3();
// Each point gets the middle of its card and the place of the card in the list, plus 2 (a shape without them is left as it is).
const cards = g => { if (g.attributes.card) return; const P = g.attributes.position, n = P.count / 4, a = new Float32Array(P.count * 4); for (let i = 0; i < n; i++) { const c = [0, 1, 2].map(k => (P.getComponent(i * 4, k) + P.getComponent(i * 4 + 2, k)) / 2); for (let j = 0; j < 4; j++) a.set([...c, 2 + i / n], (i * 4 + j) * 4); } g.setAttribute('card', new THREE.BufferAttribute(a, 4)); };
export function fade(m) {
  const old = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { old(s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 card;').replace('#include <begin_vertex>', `#include <begin_vertex>
if(card.w>1.5){float cd=distance((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz,cameraPosition),cs=clamp(${START.toFixed(1)}/max(cd,1.),${LEAST},1.);if(cs<.999)transformed=card.xyz+(transformed-card.xyz)*pow(cs,-.38)*smoothstep(0.,.1*cs,cs-(card.w-2.));}`); };
  m.customProgramCacheKey = () => 'cards ' + key; return m;
}
// `shade`: how many of them make its shadow.
export function leaves(L, shade = .5) {
  const g = L.geometry, all = g.index.count; cards(g); const thin = f => g.setDrawRange(0, Math.ceil(all * f / 6) * 6), near = (o, cam) => { if (!o.boundingSphere) o.computeBoundingSphere(); return share(v.copy(o.boundingSphere.center).applyMatrix4(o.matrixWorld).distanceTo(cam.position) - o.boundingSphere.radius); };
  L.onBeforeShadow = function (r, o, cam) { thin(shade * Math.max(.5, near(this, cam))); }; L.onBeforeRender = function (r, s, cam) { const f = near(this, cam); thin(cam.userData.mirror ? Math.min(.4, f) : f); };
}
