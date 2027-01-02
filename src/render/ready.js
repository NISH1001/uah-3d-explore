// On a first visit the computer knows none of the programs yet. Building one takes up to a sixth of a second, which the chip does beside the picture, but whoever uses one
// before it is there makes everything stand still until it is. So nothing is drawn with a program that is not there: the ground, streets, houses, trees and
// whatever is larger than a metre or so are drawn plainly meanwhile, all with the same few cheap programs, and small ones wait. Rooms that wait until they are complete by themselves (`whole_`) are not touched. The first use of a program costs another 20 to 30 ms, so there are only a few of those in a frame: many where
// it goes quickly, one where it does not. 
// Some browsers can't say whether a program is there (no KHR_parallel_shader_compile; Firefox is one). A fence behind it tells it as well: it is passed once the program is made (`single`).
// But there the pictures stop while one is made, about an eighth of a second. So only one is under way at a time, with pictures in between.
import * as THREE from 'three';

const PATIENCE = 6000;      // ms: a fence that never comes is no longer waited for
// Has the chip done all it was given until now? Gives a function that tells, without waiting.
export function fence(renderer) {
  const gl = renderer.getContext(), t = performance.now(); let s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  return () => { if (s && (gl.isContextLost() || performance.now() - t > PATIENCE || gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.SIGNALED)) { gl.deleteSync(s); s = null; } return !s; };
}

// The lakes' mirrors take their light as it is, the screen gets it toned and encoded. That used to make two programs of every material; now one does both: an exposure below zero says "as it is".
const C = THREE.ShaderChunk, asIs = s => `#if defined( TONE_MAPPING )\nif ( toneMappingExposure > 0. )\n#endif\n{ ${s} }`;
C.tonemapping_fragment = `#if defined( TONE_MAPPING )\nif ( toneMappingExposure > 0. ) gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );\n#endif`; C.colorspace_fragment = asIs(C.colorspace_fragment);
// `t`: a picture that is drawn into as it is, with the programs of the screen
export const asMirror = t => { t.isXRRenderTarget = true; t.texture.colorSpace = THREE.SRGBColorSpace; return t; };
export function bare(renderer, f) { const e = renderer.toneMappingExposure; renderer.toneMappingExposure = -1; try { return f(); } finally { renderer.toneMappingExposure = e; } }

const LATER = { later: true }, LARGE = .8;
export class Ready {
  constructor(renderer, U) {
    Object.assign(this, { renderer, U, on: false, n: 0, most: 24, left: 24, last: 0, missing: 0, was: 0, shade: false, where: 0, free: false, small: 0, room: +(/[?&]room=(\d+)/.exec(location.search)?.[1] || 1), slow: false, swift: 0, single: !renderer.extensions.has('KHR_parallel_shader_compile'), rest: 0, then: 0, plains: new WeakMap(), dressed: new WeakSet(), spent: 0, pace: 5, hurry: () => false, fly: new Set() });
    const me = this, list = renderer.info.programs, draw = renderer.renderBufferDirect;
    list.push = function (p) {
      const get = p.getUniforms; p.there = 0; p.since = performance.now(); let asked = -1; me.fly.add(p); if (me.single) { const there = fence(renderer); p.isReady = () => !p.program || there(); }
      p.getUniforms = function () {
        const k = me.where; if (k && !(p.there & k)) { if (me.single && !p.done && me.fly.size > +me.fly.has(p)) throw LATER; /* the first question waits for all that are under way */ if (asked === me.n && !p.done) throw LATER; asked = me.n; if (!p.done && !(p.done = p.isReady()) || (me.free ? me.small : me.left) <= 0) throw LATER; if (me.free) me.small--; else me.left--; p.there |= k; }
        return get.call(this);
      };
      return Array.prototype.push.call(this, p);
    };
    renderer.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
      if (!me.on || scene !== null && material.colorWrite === false || me.where || object.whole_) return draw(camera, scene, geometry, material, object, group);
      if (scene !== null && me.waits(material)) { me.missing++; return; }
      const t = scene === null ? null : renderer.getRenderTarget(); me.where = scene === null ? 4 : t === null ? 1 : t.isXRRenderTarget ? 2 : 0;
      try { if ((me.slow || me.single) && me.where && (me.fly.size >= me.room || me.last < me.then) && !renderer.properties.get(material).programs) throw LATER; me.free = !material.isMeshStandardMaterial && scene !== null; draw(camera, scene, geometry, material, object, group); } catch (e) {
        if (e !== LATER) throw e; if (scene === null) { me.shade = true; return; } me.missing++;
        const q = me.plain(material, object, geometry); if (q) try { me.free = true; draw(camera, scene, geometry, q, object, group); } catch (e) { if (e !== LATER) throw e; const l = me.last_(material, q); if (l) try { draw(camera, scene, geometry, l, object, group); } catch (e) { if (e !== LATER) throw e; } } finally { me.free = false; }
      } finally { me.where = 0; me.free = false; }
    };
  }
  // Several large pictures handed to the chip in one frame stop the game for a tenth of a second. So what is seen for the first time comes into sight once its pictures are there, and they take `pace` ms of a frame. One that takes longer is paid for by the next frames (`spent`). Everybody who hands over pictures ahead of time keeps to the same account (`full`, `send`: src/render/warm.js, src/render/letgo.js).
  // Whoever waits to arrive sees nothing yet, and gets them all at once (`hurry`). What has been seen once never waits again.
  get full() { return this.spent >= this.pace && !this.hurry(); }
  send(t) { const t0 = performance.now(); this.renderer.initTexture(t); this.spent += performance.now() - t0; }
  waits(m) {
    if (this.dressed.has(m)) return false; const { renderer } = this;
    for (const k in m) { const t = m[k]; if (!t?.isTexture || t.isRenderTargetTexture || t.isVideoTexture || !t.version || renderer.properties.get(t).__webglTexture) continue; if (this.full) return true; if (t.image && t.image.complete !== false) this.send(t); }
    this.dressed.add(m); return false;
  }
  // Is the first picture still being dressed, or was something missing in the last one?
  get busy() { return !this.on || this.was > 0; }
  // Everything the first picture needs was there at once: the computer knows the programs. Else (`slow`) only a few are asked for at a time, since the first use of one waits behind all that have been asked for.
  quick() { this.most = 400; }
  // Call it at the start of each frame.
  begin() {
    const t = performance.now(), d = t - this.last; this.last = t; this.n++; if (d > 30) this.most = Math.max(1, this.most >> 1); else if (d < 19 && this.most < 64 && !(this.n % 4)) this.most++;
    for (const p of this.fly) { if (!p.program) { this.fly.delete(p); continue; } const old = t - p.since; if (p.done ||= p.isReady()) { this.fly.delete(p); if (this.single && old > 60) this.then = t + Math.max(60, old * this.rest); if (old < 60) this.swift++; else this.swift = 0; } else if (old > 100 + d) { this.slow = true; this.swift = 0; } } if (this.swift > 12) this.slow = false;      // not known, or known again
    if (this.single) this.room = this.slow ? 1 : 3;      // `rest`: how long the pictures go on undisturbed between two, in times of what the last one took
    this.left = this.slow ? +!(this.n % 3) : this.most; this.small = this.slow ? 3 : this.most;      // small: the plain and the cheap ones
    this.was = this.missing; this.missing = 0; this.spent = Math.max(0, Math.min(this.spent, 8 * this.pace) - this.pace);
  }
  // The plain dress of a large thing: its colour or picture in the light of the sun and the sky. `plain_`: the colour for those that have none of their own, such as water; the sky, far beyond the haze, takes the colour of that.
  // `key_`: the picture is no picture but says which ground lies where; this turns it into colours.
  plain(m, o, g) {
    if (!m.plain_ && (!(m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial) || m.transparent && !m.alphaTest || m.side === THREE.BackSide)) return null;      // a hull drawn from its back only would hide what it goes round
    if (!g.boundingSphere) { if (!g.attributes.position?.array) return null; g.computeBoundingSphere(); } if (g.boundingSphere.radius * (o.isInstancedMesh ? 1 : o.matrixWorld.getMaxScaleOnAxis()) < LARGE) return null;
    let q = this.plains.get(m); if (q && q.of === m.version) return q; q?.dispose();
    const cut = m.alphaTest > 0 && m.map ? .5 : 0; q = new THREE.MeshBasicMaterial({ color: m.plain_ ?? m.color, map: cut || m.map?.image ? m.map : null, vertexColors: m.vertexColors && m.plain_ === undefined, side: THREE.DoubleSide, alphaTest: cut, depthWrite: m.side !== THREE.BackSide, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits });
    this.lit(q, m.key_); q.of = m.version; this.plains.set(m, q); return q;
  }
  // Even the plain dress has programs of its own, one for each kind. Until that one is there: one colour, with the one program everything can share, which is asked for before all others (firstlook.js). Never a hole.
  last_(m, q) {
    if (q.alphaTest) return null; if (q.last) return q.last; const grey = q.map || q.vertexColors; const l = q.last = new THREE.MeshBasicMaterial({ color: q.color, side: THREE.DoubleSide, depthWrite: q.depthWrite, polygonOffset: q.polygonOffset, polygonOffsetFactor: q.polygonOffsetFactor, polygonOffsetUnits: q.polygonOffsetUnits });
    if (grey) l.color.multiplyScalar(.3); this.lit(l); q.addEventListener('dispose', () => l.dispose()); return l;
  }
  lit(q, key) {
    q.onBeforeCompile = s => { Object.assign(s.uniforms, { sunP: this.U.sun, sunQ: this.U.sunC, ambP: this.U.amb }); s.vertexShader = 'varying vec3 vPlain;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvPlain=mvPosition.xyz;'); if (key) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + key); s.fragmentShader = 'varying vec3 vPlain;uniform vec3 sunP,sunQ,ambP;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'vec3 nP=normalize(cross(dFdx(vPlain),dFdy(vPlain)));outgoingLight*=ambP*1.1+sunQ*.318*max(0.,.25+.75*dot(nP,(viewMatrix*vec4(sunP,0.)).xyz));\n#include <opaque_fragment>'); };
    q.customProgramCacheKey = () => 'plain' + (key || '');
  }
}
