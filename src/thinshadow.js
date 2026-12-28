// Tubes and tyres are thinner than a dot of the shadow map and would throw no shadow of their own: for the shadow alone they are drawn a little thicker.
import * as THREE from 'three';
const made = {};
// marked: the geometry says with `thick` (0 or 1) which parts to thicken, so that the spokes stay fine
export const thinShadow = (marked = false) => made[marked] ||= Object.assign(new THREE.MeshDepthMaterial(), { onBeforeCompile: s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + (marked ? 'attribute float thick;' : 'const float thick=1.;')).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=normal*.024*thick;'); }, customProgramCacheKey: () => 'thin' + marked });
