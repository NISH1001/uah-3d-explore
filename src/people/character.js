import * as THREE from 'three';
import { loadModel } from '../core/models.js';
import { dissolve } from '../places/campus/cave.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
export const outlineRes = { value: new THREE.Vector2(1280, 720) };

export class Rig {
  // The joints turn about the figure's own axes, whichever way the one who puts it on is looking just then.
  constructor(root) { this.root = root; this.bones = {}; root.updateWorldMatrix(true, true); const way = root.parent ? root.parent.getWorldQuaternion(new THREE.Quaternion()).invert() : new THREE.Quaternion(); root.traverse(o => { if (o.isBone) this.bones[o.name] = { o, rest: o.quaternion.clone(), p: o.parent.getWorldQuaternion(new THREE.Quaternion()).premultiply(way) }; }); }
  // Rotate a joint about the figure's own side (x) and forward (z) axes, whatever the bone's roll.
  pose(name, x, z = 0, y = 0) {
    if (this.rests) return;      // nobody sees it: src/people/unseen.js
    const b = this.bones[name]; qa.setFromAxisAngle(Y, y).multiply(qb.setFromAxisAngle(X, x)).multiply(qb.setFromAxisAngle(Z, z));
    b.o.quaternion.copy(b.p).invert().multiply(qa).multiply(b.p).multiply(b.rest);
  }
}

// The body is a window onto deep space: the stars belong to the direction you look in, not to the skin, so they stand still while the figure moves across them.
const now = { value: 0 };
const SPACE = `
varying vec3 vSky; uniform float uNow;
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return n3(p)*.5+n3(p*2.1+7.)*.27+n3(p*4.3+3.)*.15+n3(p*8.7)*.08;}
vec3 stars(vec3 d,float k,float share,float size){vec3 p=d*k,c=floor(p),o=vec3(h3(c+1.7),h3(c+5.3),h3(c+9.1))*.6+.2;float on=step(1.-share,h3(c)),t=h3(c+3.3),r=length(p-normalize(c+o)*k),px=fwidth(length(p.xy)+length(p.yz))*.6;
 float s=max(size,px);return on*smoothstep(s,s*.15,r)*min(1.,size*size/(px*px)+.25)*(.65+.35*sin(uNow*(.5+t*1.7)+t*40.))*mix(vec3(.62,.76,1.),vec3(1.,.82,.62),t*t);}
vec3 cosmos(vec3 d){float a=uNow*.006;d.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*d.xz;vec3 w=d*5.;float q=fbm(w+vec3(0,uNow*.012,0)),f=fbm(w*1.3+q*2.6+4.),dust=smoothstep(.45,.72,fbm(w*2.2-q*1.7+11.));
 vec3 c=mix(vec3(.10,.03,.24),vec3(.02,.15,.26),smoothstep(.35,.7,q))*smoothstep(.40,.78,f)*1.6+vec3(.42,.10,.24)*pow(smoothstep(.52,.86,f),2.);c*=1.-.75*dust;
 return c*.5+stars(d,30.,.22,.085)*2.6+stars(d.zxy,62.,.22,.11)*1.5+stars(d.yzx,120.,.2,.15)*.8;}`;
function cosmos(s) {
  s.uniforms.uNow = now;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSky;').replace('#include <project_vertex>', '#include <project_vertex>\nvSky=mvPosition.xyz*mat3(viewMatrix);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + SPACE).replace('#include <opaque_fragment>', 'outgoingLight+=cosmos(normalize(vSky));\n#include <opaque_fragment>');
}
// Ink body with a cream line of constant screen width around its silhouette.
export class Character extends Rig {
  static async load(name) { return new Character(await loadModel(name)); }
  constructor(root) {
    super(root);
    const ink = new THREE.MeshBasicMaterial({ color: 0x060405 }), cream = new THREE.MeshBasicMaterial({ color: 0xffeedd, toneMapped: false });
    const line = new THREE.MeshBasicMaterial({ color: 0xffe6cc, side: THREE.BackSide, toneMapped: false });
    line.onBeforeCompile = s => {
      s.uniforms.uRes = outlineRes;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uRes;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvec2 on=-transformedNormal.xy;on/=max(length(on),1e-4);vec4 bk=projectionMatrix*(mvPosition-vec4(0.,0.,.05,0.));gl_Position.z=bk.z/bk.w*gl_Position.w;gl_Position.xy+=on*4.2*clamp(6./gl_Position.w,.3,1.)/uRes*gl_Position.w;');
    };
    ink.onBeforeCompile = cosmos;
    for (const m of [ink, cream, line]) dissolve(m, .1, .2);
    const skins = []; root.traverse(o => { if (o.isSkinnedMesh) skins.push(o); });
    for (const o of skins) {
      const eyes = o.name.startsWith('Eyes'); o.material = eyes ? cream : ink; o.frustumCulled = false; if (eyes) continue;
      o.castShadow = true; o.onBeforeRender = () => { now.value = performance.now() / 1000 % 3600; }; const hull = new THREE.SkinnedMesh(o.geometry, line); hull.bind(o.skeleton, o.bindMatrix); hull.frustumCulled = false;
      hull.position.copy(o.position); hull.quaternion.copy(o.quaternion); hull.scale.copy(o.scale); o.parent.add(hull);
    }
  }
}
