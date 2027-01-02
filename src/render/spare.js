// Shapes are kept twice: once here, and once on the graphics chip, which is the only one that draws them. So the copy here is let go as soon as the chip has its own.
// Should anything ask for it later (what does this ray hit? how high is this car?), it is still there as long as somebody else holds it, and is read back from the chip if not.
// Whatever is changed again after that is kept for good.
import * as THREE from 'three';

const SMALL = 4096, state = { on: true, freed: 0, back: 0, backs: 0 };
export const packed = new WeakSet();      // lists that src/render/asleep.js has put away: not to be read back when their place on the chip is given up
let done = new WeakSet(); export const afresh = a => { done.delete(a); };      // the next time it is sent counts as the first
export function spare(renderer) {
  const gl = renderer.getContext(); if (typeof WeakRef === 'undefined' || !gl.getBufferSubData) return state;
  const copies = new WeakMap(); let target = 0;
  const put = gl.bufferData, drop = gl.deleteBuffer; gl.bufferData = function (t) { target = t; return put.apply(this, arguments); };      // tells corner lists from the rest
  gl.deleteBuffer = function (b) { if (b) copies.get(b)?.(); return drop.call(this, b); };      // whoever still has the shape may want to draw it again
  renderer.domElement.addEventListener('webglcontextrestored', () => location.reload());      // the chip has forgotten everything, and this page no longer has it all

  THREE.BufferAttribute.prototype.onUploadCallback = THREE.InterleavedBuffer.prototype.onUploadCallback = function () {
    packed.delete(this);
    if (done.has(this)) { if (Object.hasOwn(this, 'array') && Object.getOwnPropertyDescriptor(this, 'array').get) { const a = this.array; Object.defineProperty(this, 'array', { value: a, writable: true, configurable: true, enumerable: true }); } return; }
    done.add(this); const a = this.array; if (!state.on || a.byteLength < SMALL || this.isInstancedBufferAttribute || this.isInstancedInterleavedBuffer || this.usage !== THREE.StaticDrawUsage) return;
    const buffer = gl.getParameter(target === gl.ELEMENT_ARRAY_BUFFER ? gl.ELEMENT_ARRAY_BUFFER_BINDING : gl.ARRAY_BUFFER_BINDING); if (!buffer) return;
    const Kind = a.constructor, n = a.length, ref = new WeakRef(a); let kept = null; state.freed += a.byteLength;
    Object.defineProperty(this, 'array', { configurable: true, enumerable: true, set(v) { Object.defineProperty(this, 'array', { value: v, writable: true, configurable: true, enumerable: true }); }, get() {
      if (kept) return kept; kept = ref.deref() || null; if (kept) return kept;
      if (gl.isContextLost()) return new Kind(n);
      kept = new Kind(n); gl.bindBuffer(gl.COPY_READ_BUFFER, buffer); gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, kept); gl.bindBuffer(gl.COPY_READ_BUFFER, null); state.back += kept.byteLength; state.backs++; return kept;
    } }); const own = new WeakRef(this); copies.set(buffer, () => { const o = own.deref(); if (o && !packed.has(o)) o.array; });
  };
  return state;
}
