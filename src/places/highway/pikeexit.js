import * as THREE from 'three';

// Where the exit lane of Sparkman Drive runs onto the bridge of Old Madison Pike. It joins nobody: it goes on as the right-hand lane, and the lane beside it comes from the lights, on the other side of a long triangle of grass.
// J: dots on the aerial picture as metres here; the lines along the lane itself come from the scan.
const J = (...l) => { const o = []; for (let i = 0; i < l.length; i += 2) o.push([-419.5 + l[i] / 7.7, 850.3 + l[i + 1] / 7.7]); return o; };
// A smooth line through all points.
export const smooth = (l, n = 6) => { const o = []; for (let i = 0; i + 1 < l.length; i++) { const [a, b, c, d] = [l[Math.max(0, i - 1)], l[i], l[i + 1], l[Math.min(l.length - 1, i + 2)]]; for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } } o.push(l.at(-1)); return o; };

export const atExit = (x, z) => x > -419 && x < -262 && z > 851 && z < (x < -340 ? 968 : 975);
const INNER = [[-309, 944.4], [-319, 943.8], [-329, 940.9], [-338, 936.6], [-346, 930.4], ...J(476, 526, 432, 474, 398, 426, 372, 390)];
const RIGHT = [[-309, 945.6], [-319, 945], [-329.4, 942], [-338.6, 937.6], [-346.8, 931.2], ...J(470, 531, 426, 479, 398, 442)], LEFT = J(778, 741, 700, 766, 548, 822, 508, 778, 466, 654, 428, 538, 396, 446);
const MEDIAN = J(0, 92, 60, 124, 130, 170, 190, 222, 240, 281, 290, 347, 330, 420, 380, 545, 425, 688, 466, 826);
// What the picture of the ground took for asphalt: a pond beside the road. And the walk along the rail.
export const LANE = [[[-316, 941.2], [-325, 939.8], [-333, 936], [-340, 931], [-347, 924]]];
export const POND = [[[-296, 933], [-300, 934.3], [-312, 936.7], [-322, 935.7], [-332, 932.1], [-337, 928.8], [-333, 916], [-296, 916]]], RAILWALK = [[[-296, 931.6], [-300, 933.2], [-312, 935.7], [-322, 934.7], [-332.4, 931]]];

export function paintExit(trace, Y) {
  const each = (w, l, c) => { for (const q of l) trace(q, w, c); }, bits = (...l) => l.map(q => J(...q));
  each(.065, [smooth([[-254, 921.6], [-270, 926.4], [-300, 936.4], [-312, 939], [-322, 938], [-332, 934.4], [-342, 927.4], [-352, 915.8], [-361, 904.2], [-371, 891.4], ...J(324, 254, 290, 218, 240, 170, 190, 130, 130, 92, 60, 52, 0, 27)]), smooth(INNER), smooth(J(520, 838, 500, 778, 458, 654, 420, 538, 386, 440, 370, 392)), smooth(J(0, 187, 60, 217, 130, 272, 200, 347, 240, 412, 280, 502, 310, 602, 328, 700, 334, 735))]);
  each(.065, [smooth(J(0, 78, 60, 108, 135, 154, 197, 208, 248, 270, 299, 340, 340, 414, 391, 543, 436, 685, 478, 826)), smooth(J(0, 106, 60, 139, 124, 184, 182, 235, 231, 292, 281, 355, 320, 425, 369, 548, 414, 692, 454, 828))], Y);
  // broken lines: between the exit lane and the lane from the lights, once the grass has ended; and between the two lanes going south
  each(.065, bits([342, 345, 354, 361], [285, 262, 298, 278], [228, 193, 245, 212], [160, 131, 178, 146], [84, 83, 102, 94], [6, 43, 25, 52], [36, 164, 55, 174], [113, 210, 129, 225], [178, 284, 190, 298], [230, 346, 241, 363], [281, 430, 290, 449], [320, 516, 328, 538], [354, 610, 361, 634], [383, 705, 391, 730], [414, 793, 421, 815]));
  each(.26, bits([395, 838, 447, 820], [567, 823, 597, 908]));      // stop lines
  for (const q of bits([658, 640, 637, 682], [548, 826, 577, 916], [341, 772, 382, 942])) { const [a, b] = q, L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / L, z = (b[1] - a[1]) / L; for (let s = .5; s < L; s += 1.9) { const X = a[0] + x * s, Z = a[1] + z * s; trace([[X - z * 1.2, Z + x * 1.2], [X + z * 1.2, Z - x * 1.2]], .34); } }
}

// The triangle and the median, on the bridge and beside it: a surface laid a hand above the road, with a pale kerb round it.
export function exitIslands(terrain, more = []) {
  const g = new THREE.Group(), y = (x, z) => terrain.floorAt(x, z), even = (l, n) => { const S = [0]; for (let i = 1; i < l.length; i++) S.push(S.at(-1) + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); return Array.from({ length: n + 1 }, (_, k) => { const s = S.at(-1) * k / n; let i = 1; while (i < S.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1] || 1); return [0, 1].map(j => l[i - 1][j] + (l[i][j] - l[i - 1][j]) * t); }); };
  const lay = (A, B, m, w, lift) => { const pos = [], idx = []; A.forEach((a, i) => { for (let k = 0; k <= w; k++) { const x = a[0] + (B[i][0] - a[0]) * k / w, z = a[1] + (B[i][1] - a[1]) * k / w; pos.push(x, y(x, z) + lift, z); } }); for (let i = 0; i + 1 < A.length; i++) for (let k = 0; k < w; k++) { const p = i * (w + 1) + k; idx.push(p, p + 1, p + w + 1, p + 1, p + w + 2, p + w + 1); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx); o.computeVertexNormals(); const n = o.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); const mesh = new THREE.Mesh(o, m); mesh.receiveShadow = true; mesh.name = 'nocollide'; g.add(mesh); };
  const kerb = new THREE.MeshStandardMaterial({ color: 0xa59f92, roughness: .95, side: THREE.DoubleSide, name: 'nocollide' }), turf = new THREE.MeshStandardMaterial({ color: 0xffffff, envMapIntensity: .35, roughness: 1, side: THREE.DoubleSide, name: 'nocollide' });
  turf.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;float hg(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ng(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hg(i),hg(i+vec2(1,0)),f.x),mix(hg(i+vec2(0,1)),hg(i+vec2(1,1)),f.x),f.y);}').replace('#include <color_fragment>', '#include <color_fragment>\n{vec2 p=vG.xz+vec2(420.,-850.);float a=ng(p*.35)*.5+ng(p*1.7)*.3+ng(p*9.)*.2;diffuseColor.rgb=mix(vec3(.085,.105,.022),vec3(.18,.195,.055),a);}'); };
  const wall = l => { const pos = []; for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], p = [a[0], y(...a), a[1]], q = [b[0], y(...b), b[1]], v = [[p, -.05], [q, -.05], [q, .14], [p, -.05], [q, .14], [p, .14]]; for (const [u, h] of v) pos.push(u[0], u[1] + h, u[2]); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.computeVertexNormals(); const mesh = new THREE.Mesh(o, kerb); mesh.name = 'nocollide'; g.add(mesh); };
  const mid = (a, b, t) => a.map((p, i) => { const q = b[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = Math.min(.5, t / L); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; });
  { const A = even(smooth(RIGHT), 40), B = even(LEFT, 40), a = mid(A, B, .22), b = mid(B, A, .22); lay(A, B, kerb, 6, .13); lay(a, b, turf, 10, .16); wall(A); wall(B); wall([A[0], B[0]]); wall([A.at(-1), B.at(-1)]); }
  for (const [m, w] of [[MEDIAN, .75], ...more.map(m => [m, .5])]) { const l = even(smooth(m), 60), side = e => l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / L * e, p[1] + (b[0] - a[0]) / L * e]; }), A = side(-w), B = side(w); lay(A, B, kerb, 2, .14); wall(A); wall(B); wall([A[0], B[0]]); wall([A.at(-1), B.at(-1)]); }
  return g;
}
