import * as THREE from 'three';
import { loadModel } from '../../core/models.js';
import { TINT } from './inside.js';
import { small } from '../../render/letgo.js';
import noise from '../../render/noise.glsl.js';

// Procedural surface detail in world metres; the Blender bake supplies only the occlusion.
const DETAIL = {
  Brick: `vec2 q=vec2(U/.215+.5*mod(floor(Y/.075),2.),Y/.075),f=fract(q);float fd=clamp(1.-fwidth(q.y)*1.1,0.,1.);
diffuseColor.rgb*=(.78+.5*mix(.45,h21(floor(q)),fd))*(.9+.2*fbm(vec2(U,Y)*.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.23,.19),max(step(.95,f.x),step(.86,f.y))*fd*.75);`,
  Paver: `vec2 q=vec2(U/.3+.5*mod(floor(Y/.13),2.),Y/.13),f=fract(q);float fd=clamp(1.-fwidth(q.y)*1.1,0.,1.);
diffuseColor.rgb*=(.7+.65*mix(.45,h21(floor(q)),fd))*(.85+.3*fbm(vec2(U,Y)*.6));diffuseColor.rgb*=1.-.45*max(step(.97,f.x),step(.93,f.y))*fd;`,
  Precast: `float st=fbm(vec2(U*1.4,Y*.18));diffuseColor.rgb*=.9+.14*fbm(vec2(U,Y)*1.1)+.12*(vn(vec2(U,Y)*38.)-.5)*clamp(1.-fwidth(Y)*20.,0.,1.);diffuseColor.rgb*=1.-.1*st;`,
  Steps: `diffuseColor.rgb*=(.72+.4*fbm(vP.xz*2.2))*(.9+.2*vn(vP.xz*60.));`,
  Stone: `vec2 sp=abs(vN2.y)>.8?vP.xz:vec2(U,Y);sp+=.22*vec2(vn(sp*3.1),vn(sp*3.1+7.));vec2 q=sp*vec2(2.7,3.3),ip=floor(q),f=fract(q);float d1=9.,d2=9.,id=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 o=vec2(i,j);float hh=h21(ip+o);float d=length(o+vec2(hh,h21(ip+o+7.))*.8+.1-f);if(d<d1){d2=d1;d1=d;id=hh;}else if(d<d2)d2=d;}
diffuseColor.rgb*=mix(vec3(.62,.66,.7),vec3(1.25,1.02,.8),fract(id*7.3))*(.55+.95*id)*(.7+.6*fbm(sp*9.))*mix(.22,1.12,smoothstep(.0,.3,d2-d1));`,
  Glass: `float pane=floor(U/1.52);diffuseColor.rgb*=.8+.4*h21(vec2(pane,floor(Y/4.1)));`,
  Roof: `diffuseColor.rgb*=.75+.4*fbm(vP.xz*.5);`,
};
// `shade`: its picture of light and shade, asked for early, since it is large
export async function loadNSSTC(shade = new THREE.TextureLoader().loadAsync('models/nsstc_ao.webp')) {
  const [scene, ao] = await Promise.all([loadModel('nsstc'), shade]);
  ao.flipY = false; ao.anisotropy = 8; small(ao, 'R8');      // only its red is read: a quarter of the memory
  scene.traverse(o => {
    if (!o.isMesh) return; const n = o.material.name.replace(/\.\d+$/, ''), m = o.material = new THREE.MeshStandardMaterial({ color: o.material.color, roughness: .9 });
    o.castShadow = o.receiveShadow = true;
    if (['Glass', 'GlassDark'].includes(n)) Object.assign(m, { roughness: .04, metalness: .75, envMapIntensity: 1.9 }), m.color.set(n === 'Glass' ? 0x575449 : 0x2c2a26);
    if (n === 'GlassDoor') { o.material = TINT; o.castShadow = false; return; } if (n === 'Lobby') Object.assign(m, { emissive: m.color.clone(), emissiveIntensity: .75 }); if (n === 'Tan') Object.assign(m, { emissive: m.color.clone(), emissiveIntensity: .12 }); if (n === 'Steel') Object.assign(m, { roughness: .3, metalness: .8 }); if (n === 'Lamp') Object.assign(m, { emissive: new THREE.Color(0xffd9a0), emissiveIntensity: 2 });
    if (n === 'Precast') m.color.setRGB(.5, .375, .24); if (n === 'Stone') m.color.setRGB(.15, .125, .1);
    if (n === 'Metal') Object.assign(m, { roughness: .45, metalness: .5 }); if (n === 'Letters') Object.assign(m, { roughness: .35 });
    const useAO = ['Precast', 'Brick', 'Paver'].includes(n); if (!DETAIL[n]) return;
    m.onBeforeCompile = s => {
      s.uniforms.tAO = { value: ao };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP,vN2;varying vec2 vAO;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;vN2=normal;${useAO ? 'vAO=uv;' : ''}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP,vN2;varying vec2 vAO;uniform sampler2D tAO;${noise}`)
        .replace('#include <color_fragment>', `float U=dot(vP.xz,normalize(vec2(-vN2.z,vN2.x)+1e-5)),Y=vP.y;${DETAIL[n]}`)
        .replace('#include <aomap_fragment>', useAO ? 'float occ=max(texture2D(tAO,vAO).r,vP.x<-104.3&&vP.x>-111.&&vP.y<5.6&&vP.z<-206.&&vP.z>-239.?.62:0.);reflectedLight.indirectDiffuse*=occ;reflectedLight.indirectSpecular*=occ;reflectedLight.directDiffuse*=mix(1.,occ,.25);' : '');
    };
    m.customProgramCacheKey = () => 'nsstc' + n;
  });
  return scene;
}
