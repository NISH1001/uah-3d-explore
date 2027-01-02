import { lasting } from '../core/areas.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fade, leaves } from '../render/cards.js';

export const trunkRadius = h => .06 + h * .016;

function rng(s) { return () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296; }

function leafTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'), r = rng(7);
  for (let i = 0; i < 520; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 104, l = 34 + r() * 44;
    q.save(); q.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); q.rotate(r() * 6.283);
    q.fillStyle = `rgb(${l * 1.2},${l * 1.5},${l * .55})`;
    q.beginPath(); q.ellipse(0, 0, 7.5, 3.6, 0, 0, 6.283); q.fill();
    q.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// Unit tree: height 1, crown radius 1.
function crown(seed, cards, size = 1) {
  const r = rng(seed), pos = [], nor = [], uv = [], idx = [], v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const B = 22, blobs = Array.from({ length: B }, (_, i) => { const t = i * 2.4 + r() * .8, y = .27 + .66 * ((i + .5) / B), k = (.3 + .55 * r()) * Math.sin(Math.PI * Math.min(1, .22 + (1 - y) * .95)); return [Math.cos(t) * k, y, Math.sin(t) * k, .17 + r() * .17]; });
  for (let i = 0; i < cards; i++) {
    const [bx, by, bz, br] = blobs[i % B];
    v.set(r() - .5, r() - .5, r() - .5).normalize(); const d = br * (.35 + .8 * r());
    const c = [bx + v.x * d, Math.min(.99, by + v.y * d * .5), bz + v.z * d];
    const tilt = v.clone().add(a.set(r() - .5, r() - .5, r() - .5).multiplyScalar(2.4)).normalize(); a.set(r() - .5, r() - .5, r() - .5).cross(tilt).normalize(); b.crossVectors(tilt, a);
    const s = (.13 + r() * .1) * size, k = pos.length / 3;
    const n = [c[0], (c[1] - .5) * 1.5 + .3, c[2]];
    for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      pos.push(c[0] + (a.x * p + b.x * q) * s, c[1] + (a.y * p + b.y * q) * s * .42, c[2] + (a.z * p + b.z * q) * s);
      nor.push(...n); uv.push(p * .5 + .5, q * .5 + .5);
    }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.normalizeNormals(); return g;
}

export function woods(uniforms) {
  const map = leafTexture(), leaf = new THREE.MeshStandardMaterial({ map, alphaTest: .45, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .6 });
  leaf.onBeforeCompile = s => {
    s.uniforms.uTime = uniforms.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vec3 ip=instanceMatrix[3].xyz;transformed.x+=.018*position.y*sin(uTime*1.3+ip.x*.3+position.z*4.);transformed.z+=.014*position.y*sin(uTime*1.7+ip.z*.3+position.x*5.);`);
    // leaves glow a little when backlit; keep both faces lit from the crown normal
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*.07;');
  };
  const bark = new THREE.MeshStandardMaterial({ color: 0x4a3b2e, roughness: 1 });
  return { leaf: fade(leaf), bark };
}

const made = new Map(), once = (k, f) => { if (!made.has(k)) { made.set(k, f()); lasting(made.get(k)); } return made.get(k); };      // the same shape again: one copy for every wood
// `o`: V kinds of crown, cards in each and their size, bare: no limbs, kit: leaf and bark materials to share.
export function buildTrees(trees, terrain, uniforms, lite, { V = 4, first = 0, cards = lite ? 330 : 760, size = lite ? 1.4 : 1, bare = false, kit = woods(uniforms) } = {}) {
  const group = new THREE.Group(), { leaf, bark } = kit;
  const trunk = once('trunk', () => new THREE.CylinderGeometry(.45, 1, 1, 7).translate(0, .5, 0));
  const wood = once('wood', () => { const limbs = [], q0 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); for (let i = 0; i < 7; i++) { const t = i * 2.4, g = new THREE.CylinderGeometry(.012, .045, 1, 5); g.translate(0, .5, 0); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(0, .42 + i * .055, 0), q0.setFromUnitVectors(up, new THREE.Vector3(Math.cos(t), .75, Math.sin(t)).normalize()), new THREE.Vector3(1, 1, 1))); limbs.push(g); } return mergeGeometries(limbs); });
  const sets = Array.from({ length: V }, () => []); trees.forEach((t, i) => sets[i % V].push(t));
  const o = new THREE.Object3D(), col = new THREE.Color();
  sets.forEach((set, k) => {
    if (!set.length) return;
    const L = new THREE.InstancedMesh(once(`${(k + first) * 91 + 5},${cards},${size}`, () => crown((k + first) * 91 + 5, cards, size)), leaf, set.length), T = new THREE.InstancedMesh(trunk, bark, set.length), M = new THREE.InstancedMesh(wood, bark, set.length);
    set.forEach(([x, z, h, r], i) => {
      const y = terrain.heightAt(x, z), q = Math.abs(Math.sin(x * 12.9 + z * 78.2)) ;
      o.position.set(x, y, z); o.rotation.y = q * 6.283; o.scale.set(r * 1.05, h, r * 1.05); o.updateMatrix(); L.setMatrixAt(i, o.matrix);
      L.setColorAt(i, col.setHSL(.2 + q * .09,   .28, .6 + .22 * (1 - q)));
      const tr = trunkRadius(h); o.position.y = y - .2; o.scale.set(tr, h * .6, tr); o.updateMatrix(); T.setMatrixAt(i, o.matrix);
      o.position.y = y; o.scale.set(r * .62, h, r * .62); o.scale.y = h * .55; o.position.y = y + h * .1; o.updateMatrix(); M.setMatrixAt(i, o.matrix);
    });
    if (cards > 700) leaves(L); else { const all = L.geometry.index.count, thin = f => L.geometry.setDrawRange(0, Math.floor(all * f / 6) * 6); L.onBeforeShadow = () => thin(.5); L.onBeforeRender = (r, s, cam) => thin(cam.userData.mirror ? .4 : 1); }
    for (const m of bare ? [L, T] : [L, T, M]) { m.castShadow = m.receiveShadow = true; group.add(m); }
  });
  return group;
}
