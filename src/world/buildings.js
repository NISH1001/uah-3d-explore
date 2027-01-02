import * as THREE from 'three';
import noise from '../render/noise.glsl.js';

// Walls carry real metres in `uv`, so floors and bays keep true size on any footprint.
function facade(color, floor, bay, tall = false) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: .9, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 wall;attribute float wallH;varying vec2 vWall;varying float vH;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWall=wall;vH=wallH;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vWall;varying float vH;${noise}`)
      .replace('#include <color_fragment>', `
float fy=mod(vWall.y,${floor.toFixed(2)}),fx=mod(vWall.x,${bay.toFixed(2)});
float inW=step(.9,fy)*step(fy,${(floor - .75).toFixed(2)})*step(.4,fx)*step(fx,${(bay - .4).toFixed(2)})*step(vWall.y,vH-1.);
vec2 br=vec2(vWall.x/.22+.5*mod(floor(vWall.y/.075),2.),vWall.y/.075);vec2 bf=fract(br);
float mort=max(step(.95,bf.x),step(.87,bf.y));float fade=clamp(1.-fwidth(br.y)*1.2,0.,1.);
vec3 wallc=diffuseColor.rgb*(.85+.3*mix(.5,h21(floor(br)),fade))*(.85+.3*fbm(vWall*.4));
wallc=mix(wallc,vec3(.5,.47,.43),mort*fade*.6);
${tall ? `float px=fwidth(vWall.x)+.004,b=vWall.x/6.2,e=abs(fract(b)-.5)*6.2,ends=step(.5,mod(floor(b),6.));
float post=smoothstep(2.86-px,2.86,e)*ends,band=step(vH-1.25,vWall.y),gl=ends*(1.-post)*step(1.,vWall.y)*(1.-band),bar=smoothstep(.40-px,.42,abs(fract(vWall.x/.95)-.5)*.95);
inW=gl*(1.-bar);diffuseColor.rgb=mix(mix(wallc,vec3(.6,.59,.56),max(post,band)),mix(vec3(.05,.075,.1),vec3(.03),bar),gl);` : 'diffuseColor.rgb=mix(wallc,vec3(.05,.085,.115),inW);'}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.92,.08,inW);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=inW*.55;');
  };
  m.customProgramCacheKey = () => `facade${floor},${bay},${tall}`;
  return m;
}

// the low hall on Sparkman Drive south of Shelbie King Hall: brown brick, pale posts, glass from knee height to the roof band
const TALL = 461176634;
export function buildGeneric(buildings, skip = new Set()) {
  const group = new THREE.Group();
  const roof = new THREE.MeshStandardMaterial({ color: 0xb9b8b2, roughness: .95 });
  const kinds = [[0x7d4a36, 3.9, 3.2], [0xa98b6d, 3.9, 2.6], [0xb9b0a2, 4.4, 4.2]].map(a => facade(...a)), tall = facade(0x7b6350, 6, 6.2, true);
  for (const b of buildings) {
    if (skip.has(b.id)) continue;
    let p = b.pts.slice(0, -1);
    if (THREE.ShapeUtils.area(p.map(([x, z]) => new THREE.Vector2(x, z))) < 0) p = p.reverse();
    const pos = [], wall = [], wh = [], y0 = b.base - .5, H = b.h, P = .7; let run = 0;
    p.forEach(([ax, az], i) => {
      const [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az), top = b.base + H + P;
      for (const [x, y, z, u] of [[ax, y0, az, run], [ax, top, az, run], [bx, top, bz, run + L], [ax, y0, az, run], [bx, top, bz, run + L], [bx, y0, bz, run + L]]) {
        pos.push(x, y, z); wall.push(u, y - b.base); wh.push(H + P);
      }
      run += L;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('wall', new THREE.Float32BufferAttribute(wall, 2));
    g.setAttribute('wallH', new THREE.Float32BufferAttribute(wh, 1)); g.computeVertexNormals();
    const walls = new THREE.Mesh(g, b.id === TALL ? tall : kinds[b.id % 3]); walls.castShadow = walls.receiveShadow = true;
    const rg = new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)))); rg.rotateX(-Math.PI / 2);
    const top = new THREE.Mesh(rg, roof); top.position.y = b.base + H; top.castShadow = top.receiveShadow = true;
    group.add(walls, top);
  }
  return group;
}
