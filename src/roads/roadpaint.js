// Paint on the grounds east of campus in one mesh: lane lines, crosswalks and stop lines in white, middle lines in yellow, worn thin in places.
import * as THREE from 'three';
const NOISE = 'varying vec2 vRP;float rh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+1.),f.x),f.y);}';
export const roadPaint = (...a) => { const w = painting(...a); let r = w.next(); while (!r.done) r = w.next(); return r.value; };
// The same in small steps, for what is built while one plays.
export function* painting(terrain, white = [], yellow = []) {
  const pos = [], col = [], idx = [], strip = ([x0, z0, x1, z1, w], c) => { const l = Math.hypot(x1 - x0, z1 - z0), a = (x1 - x0) / l, b = (z1 - z0) / l, m = Math.ceil(l / .9); if (!terrain.inside(x0, z0, 1) || !terrain.inside(x1, z1, 1)) return; for (let i = 0; i <= m; i++) { const X = x0 + (x1 - x0) * i / m, Z = z0 + (z1 - z0) * i / m, n = pos.length / 3; for (const s of [1, -1]) { const u = X + b * w * s, v = Z - a * w * s; pos.push(u, terrain.heightAt(u, v) + .016, v); col.push(...c); } if (i) idx.push(n - 2, n, n - 1, n - 1, n, n + 1); } };
  let n = 0; for (const [list, c] of [[white, [.62, .62, .59]], [yellow, [.6, .41, .09]]]) for (const l of list) { strip(l, c); if (!(++n % 60)) yield; } yield;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, name: 'nocollide' }); mat.customProgramCacheKey = () => 'roadpaint';
  mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRP=position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE).replace('#include <color_fragment>', '#include <color_fragment>\nfloat worn=rn(vRP*.7)*.6+rn(vRP*2.3)*.4,fine=1.-smoothstep(.01,.05,fwidth(vRP.x)+fwidth(vRP.y));diffuseColor.a*=.55+.45*smoothstep(.15,.6,mix(worn+.12,worn*.6+.5*rn(vRP*38.),fine));diffuseColor.rgb*=.86+.2*worn;'); };
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = 'road paint'; return m;
}
