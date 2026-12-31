import * as THREE from 'three';

// The four pressure suits: few triangles, with the creases of a finer model in a picture of directions (tools/build_suits.py). Two lamps of the case light each of them; metal cloth throws small bright glints.
// where the first suit hangs and how far the next one is, in the measure of the building; they look out of the case
export const HANG = { a: -36.7, b: 48.1 + .4, up: 1.17, step: 1.6 };
// the packed model: [places in the building's measure, spots on the pictures, triangles, number of each corner's suit]
export function unpack(buf) {
  const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), N = h.corners, p = new Uint16Array(buf, 4 + n, N * 3), at = 4 + n + N * 6 + (N * 6 % 4), uv = new Uint16Array(buf, at, N * 2), I = new Uint16Array(buf, at + N * 4, h.triangles * 3), P = new Float32Array(N * 3), W = new Float32Array(N);
  h.parts.forEach(([, , from, count], k) => { for (let i = from; i < from + count; i++) { const [x, y, z] = [0, 1, 2].map(j => h.low[j] + (h.high[j] - h.low[j]) * p[i * 3 + j] / 65535); P[i * 3] = HANG.a + z; P[i * 3 + 1] = HANG.up + y; P[i * 3 + 2] = HANG.b + HANG.step * (3 - k) - x; W[i] = k; } }); return { P, uv, I, W };
}
const vert = `attribute float which;uniform vec3 uFrom;uniform vec2 uAlong;varying vec3 vP;varying vec2 vU;flat varying int vW;void main(){vP=position;vU=uv;vW=int(which+.5);gl_Position=projectionMatrix*viewMatrix*vec4(uFrom+vec3(uAlong.x*position.x-uAlong.y*position.z,position.y,uAlong.y*position.x+uAlong.x*position.z),1.);}`;
const frag = seen => `uniform vec3 uLamp,eye,uMin,uMax,uMid,uAt[8],uTo[8];uniform float uWatt[8],uCone[8];uniform sampler2D uProbe,uSkin,uNormal;varying vec3 vP;varying vec2 vU;flat varying int vW;
${seen}void main(){
  vec3 col=pow(texture2D(uSkin,vU).rgb,vec3(2.2)),t=texture2D(uNormal,vU).rgb*2.-1.,n=normalize(vec3(t.z,t.y,-t.x)),I=normalize(vP-eye);if(dot(n,I)>.15)n=normalize(n-I*dot(n,I)*1.1);
  float warm=smoothstep(.1,.34,col.r-col.b),metal=vW==0?.86:vW==1?.55-.35*warm:0.,shine=vW==0?46.:vW==1?34.:vW==3?12.:5.,gloss=vW==0?1.:vW==1?.8:vW==3?.35:.06;vec3 f=mix(vec3(.04),col*1.25,metal),D=vec3(.035)+vec3(.05,.048,.044)*(n.y*.5+.5)+.035*max(0.,n.x),S=vec3(0.);
  for(int i=0;i<2;i++){int k=vW*2+i;vec3 l=uAt[k]-vP;float d=dot(l,l);l/=sqrt(d);float c=dot(-l,uTo[k]),e=uWatt[k]/(39.5*d)*smoothstep(uCone[k],mix(uCone[k],1.,.6),c),w=max(0.,dot(n,l));D+=e*w*vec3(1.,.93,.83);float h=max(0.,dot(n,normalize(l-I)));S+=e*vec3(1.,.93,.83)*step(.001,w)*sqrt(w)*pow(h,shine)*(shine+8.)*.125*gloss;}
  vec3 E=seen(vP,reflect(I,n),3.);gl_FragColor=vec4((col*D*(1.-.72*metal)+f*(min(S,vec3(6.))+E*metal))*uLamp,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// brings the suits into their room (LitRoom) once its light is there
export async function dress(room, lamps, get, seen) {
  const r = await fetch('data/suits_model.bin'); if (!r.ok) throw new Error('suits_model'); const { P, uv, I, W } = unpack(await r.arrayBuffer()), s = room.touch ? '_small' : '', skin = await get('skin' + s, { mips: true, srgb: true }), dir = await get('normal' + s, { mips: true, srgb: true }), g = new THREE.BufferGeometry(), V = l => new THREE.Vector3(...l);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('which', new THREE.BufferAttribute(W, 1)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = room.mesh.geometry.boundingSphere; g.boundingBox = room.mesh.geometry.boundingBox;
  const u = { ...room.u, uSkin: { value: skin }, uNormal: { value: dir }, uAt: { value: lamps.map(l => V(l[0])) }, uTo: { value: lamps.map(l => V(l[1]).sub(V(l[0])).normalize()) }, uWatt: { value: lamps.map(l => l[2]) }, uCone: { value: lamps.map(l => Math.cos(l[3] * Math.PI / 180)) } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag(seen), side: THREE.DoubleSide, name: 'nocollide' })); m.name = 'museum pressure suits'; room.mesh.add(m); return m;
}
