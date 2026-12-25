import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
export const outlineRes = { value: new THREE.Vector2(1280, 720) };

export class Rig {
  constructor(root) { this.root = root; this.bones = {}; root.updateMatrixWorld(true); root.traverse(o => { if (o.isBone) this.bones[o.name] = { o, rest: o.quaternion.clone(), p: o.parent.getWorldQuaternion(new THREE.Quaternion()) }; }); }
  // Rotate a joint about the figure's own side (x) and forward (z) axes, whatever the bone's roll.
  pose(name, x, z = 0, y = 0) {
    const b = this.bones[name]; qa.setFromAxisAngle(Y, y).multiply(qb.setFromAxisAngle(X, x)).multiply(qb.setFromAxisAngle(Z, z));
    b.o.quaternion.copy(b.p).invert().multiply(qa).multiply(b.p).multiply(b.rest);
  }
}

// Flat ink body with a cream line of constant screen width around its silhouette.
export class Character extends Rig {
  static async load(name) { return new Character((await new GLTFLoader().loadAsync(`models/${name}.glb`)).scene); }
  constructor(root) {
    super(root);
    const ink = new THREE.MeshBasicMaterial({ color: 0x060405 }), cream = new THREE.MeshBasicMaterial({ color: 0xffeedd, toneMapped: false });
    const line = new THREE.MeshBasicMaterial({ color: 0xffe6cc, side: THREE.BackSide, toneMapped: false });
    line.onBeforeCompile = s => {
      s.uniforms.uRes = outlineRes;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uRes;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvec2 on=-transformedNormal.xy;on/=max(length(on),1e-4);vec4 bk=projectionMatrix*(mvPosition-vec4(0.,0.,.05,0.));gl_Position.z=bk.z/bk.w*gl_Position.w;gl_Position.xy+=on*4.2*clamp(6./gl_Position.w,.3,1.)/uRes*gl_Position.w;');
    };
    const skins = []; root.traverse(o => { if (o.isSkinnedMesh) skins.push(o); });
    for (const o of skins) {
      const eyes = o.name.startsWith('Eyes'); o.material = eyes ? cream : ink; o.frustumCulled = false; if (eyes) continue;
      o.castShadow = true; const hull = new THREE.SkinnedMesh(o.geometry, line); hull.bind(o.skeleton, o.bindMatrix); hull.frustumCulled = false;
      hull.position.copy(o.position); hull.quaternion.copy(o.quaternion); hull.scale.copy(o.scale); o.parent.add(hull);
    }
  }
}
