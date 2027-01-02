import * as THREE from 'three';
import { asMirror, bare } from '../render/ready.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import noise from '../render/noise.glsl.js';
import { touch } from '../player/lite.js';
import { part, through } from '../render/sight.js';

const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';

const SWIM = touch ? 5 : 12;      // so many swimmers at once have a wake: the ones nearest to the eye
// One lake = a wave-equation ripple field, a planar mirror, and absorption from the real bed depth.
export class Lake {
  constructor(def, terrain, uniforms, mirror = 1024) {
    this.level = def.level; this.pts = def.pts; this.uniforms = uniforms; this.drops = []; this.acc = 0;
    const xs = def.pts.map(p => p[0]), zs = def.pts.map(p => p[1]), pad = 2;
    this.x0 = Math.min(...xs) - pad; this.z0 = Math.min(...zs) - pad;
    this.w = Math.max(...xs) + pad - this.x0; this.d = Math.max(...zs) + pad - this.z0;
    this.cx = this.x0 + this.w / 2; this.cz = this.z0 + this.d / 2;
    const nx = Math.round(this.w / .35), nz = Math.round(this.d / .35);
    const depth = new Float32Array(nx * nz);
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++)
      depth[k] = this.level - terrain.heightAt(this.x0 + (i + .5) / nx * this.w, this.z0 + (j + .5) / nz * this.d);
    if (def.far) for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) if (depth[k] > 0 && def.far(this.x0 + (i + .5) / nx * this.w, this.z0 + (j + .5) / nz * this.d) > .1) depth[k] = -.3;      // behind the wall
    this.depth = new THREE.DataTexture(depth, nx, nz, THREE.RedFormat, THREE.FloatType);
    this.dn = [nx, nz, depth];
    this.depth.minFilter = this.depth.magFilter = THREE.LinearFilter; this.depth.needsUpdate = true;
    const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.a = new THREE.WebGLRenderTarget(nx, nz, opt); this.b = this.a.clone();
    this.sim = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { tH: { value: null }, tD: { value: this.depth }, px: { value: new THREE.Vector2(1 / nx, 1 / nz) }, size: { value: new THREE.Vector2(this.w, this.d) }, drops: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) }, n: { value: 0 } },
      vertexShader: VS, fragmentShader: `varying vec2 vUv;uniform sampler2D tH,tD;uniform vec2 px,size;uniform vec4 drops[16];uniform int n;
void main(){vec2 s=texture2D(tH,vUv).rg;float here=step(.05,texture2D(tD,vUv).r);float sum=0.;
for(int i=0;i<4;i++){vec2 o=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);vec2 u=vUv+o*px;
 sum+=mix(s.r,texture2D(tH,u).r,step(.05,texture2D(tD,u).r));} // solid shore reflects
float h=(2.*s.r-s.g+.36*(sum-4.*s.r))*.9925;
for(int i=0;i<16;i++){if(i>=n)break;float d=length((vUv-drops[i].xy)*size)/drops[i].z;h+=drops[i].w*exp(-d*d);}
gl_FragColor=vec4(clamp(h,-.6,.6)*here,s.r,0.,1.);}` }));
    this.mirror = asMirror(new THREE.WebGLRenderTarget(mirror, mirror, { type: THREE.HalfFloatType, samples: 2 }));
    this.cam = new THREE.PerspectiveCamera(); this.cam.userData.mirror = true; this.texM = new THREE.Matrix4();
    const shape = new THREE.Shape(def.pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const geo = new THREE.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2);
    this.mat = new THREE.ShaderMaterial({
      transparent: true, fog: false,
      uniforms: { tR: { value: this.mirror.texture }, tH: { value: null }, tD: { value: this.depth }, texM: { value: this.texM }, rect: { value: new THREE.Vector4(this.x0, this.z0, this.w, this.d) }, swim: { value: Array.from({ length: SWIM }, () => new THREE.Vector4()) }, swim2: { value: Array.from({ length: SWIM }, () => new THREE.Vector4()) }, swims: { value: 0 }, px: this.sim.material.uniforms.px, uTime: uniforms.uTime, sun: uniforms.sun, sunC: uniforms.sunC, amb: uniforms.amb },
      vertexShader: 'uniform mat4 texM;varying vec4 vR;varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=texM*w;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform sampler2D tR,tH,tD;uniform vec4 rect;uniform vec2 px;uniform float uTime;uniform vec3 sun,sunC,amb;uniform vec4 swim[${SWIM}],swim2[${SWIM}];uniform int swims;varying vec4 vR;varying vec3 vW;${noise}
// what swims leaves two arms of small waves spreading behind it, short waves across between them, and rings close by. xy of the result: slope, z: how much of a crest
vec3 wakes(vec2 p,float dist){vec3 o=vec3(0.);float fine=1.-smoothstep(22.,60.,dist);if(fine<=0.)return o;
for(int i=0;i<${SWIM};i++){if(i>=swims)break;vec2 r=p-swim[i].xy;float R=length(r);if(R>7.5)continue;vec2 d=swim[i].zw;float v=swim2[i].x,z=swim2[i].y,ph=swim2[i].z;
r+=.09*(vec2(vn(p*2.3+uTime*.3),vn(p.yx*2.3-uTime*.25))-.5)*min(R,2.);
float a=-dot(r,d)+z*.55,sd=d.x*r.y-d.y*r.x,m=abs(sd),go=smoothstep(.05,.28,v),reach=.55+v*3.2;vec2 across=vec2(-d.y,d.x)*sign(sd);
if(a>0.){float w=z*.36+a*.35,q=m-w,wide=.07+.11*a,k=6.2832/(.15+.05*a+.12*v),fade=exp(-a/reach)*smoothstep(0.,.2,a),c=exp(-q*q/(wide*wide))*fade*go,f=(m*.80+a*.60)*k;vec2 n=across*.80-d*.60;o.xy+=n*cos(f)*c*.42;o.z+=smoothstep(.35,1.,cos(f-1.3))*c;
float in_=smoothstep(w,w*.5,m),L=.16+.5*v*v;o.xy-=d*cos(a*6.2832/L)*in_*exp(-a/(reach*.7))*go*.17;}
float g=exp(-R*2.1/(.6+z))*smoothstep(z*.25,z*.6,R);o.xy+=r/max(R,.01)*cos(R*(21.-5.*z)-ph)*g*(.26-.12*go);o.z+=max(0.,cos(R*(21.-5.*z)-ph-1.2))*g*.35;}
return o*fine;}
// wind waves: directional sines with analytic slope, plus drifting capillary noise
vec2 wave(vec2 p,vec2 d,float L,float A,float sp){float k=6.2832/L;return d*k*A*cos(dot(d,p)*k-uTime*sp);}
void main(){vec2 g=(vW.xz-rect.xy)/rect.zw;float depth=max(texture2D(tD,g).r,0.);
vec3 toC=cameraPosition-vW;float dist=length(toC);vec3 V=toC/dist;
float gust=.35+1.1*fbm(vW.xz*.028+vec2(uTime*.05,uTime*.03));float calm=smoothstep(0.,.8,depth);
vec2 p=vW.xz+1.4*vec2(fbm(vW.xz*.16),fbm(vW.zx*.16+9.));
vec2 s=wave(p,vec2(.86,.51),4.7,.016,3.6)+wave(p,vec2(.62,.78),2.9,.010,4.6)+wave(p,vec2(.97,-.24),1.73,.0060,6.)+wave(p,vec2(.2,.98),1.1,.0034,7.5);
float e=.05,f=1.-smoothstep(12.,90.,dist);vec2 q=p*3.1+uTime*vec2(.55,.4),q2=p*7.3-uTime*vec2(.5,.9);
vec2 cap=(vec2(vn(q+vec2(e,0)),vn(q+vec2(0,e)))-vn(q))/e*.055+(vec2(vn(q2+vec2(e,0)),vn(q2+vec2(0,e)))-vn(q2))/e*.032*f;
s=(s+cap)*gust*calm;
vec2 rip=vec2(texture2D(tH,g+vec2(px.x,0)).r-texture2D(tH,g-vec2(px.x,0)).r,texture2D(tH,g+vec2(0,px.y)).r-texture2D(tH,g-vec2(0,px.y)).r)/.7;
vec3 wk=wakes(vW.xz,dist);s+=rip+wk.xy;vec3 N=normalize(vec3(-s.x,1.,-s.y));
float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);
vec2 uv=vR.xy/vR.w+N.xz*vec2(.55,.9)*mix(.25,.035,smoothstep(5.,90.,dist));
float bl=.011*smoothstep(12.,90.,dist);vec3 R=(texture2D(tR,clamp(uv+vec2(0.,bl),.002,.998)).rgb+texture2D(tR,clamp(uv+vec2(bl*.12,bl*.33),.002,.998)).rgb+texture2D(tR,clamp(uv-vec2(bl*.12,bl*.33),.002,.998)).rgb+texture2D(tR,clamp(uv-vec2(0.,bl),.002,.998)).rgb)*.25;
float path=depth*(1.+1./max(V.y,.18));vec3 T=exp(-path*vec3(1.35,.72,.95));
vec3 body=vec3(.018,.050,.040)*(amb*1.2+sunC*max(sun.y,0.)*.28);
vec3 H=normalize(V+sun);float sp=pow(max(dot(N,H),0.),mix(900.,260.,smoothstep(10.,150.,dist)));
vec3 col=mix(body*(1.-T),R,F)+sunC*sp*3.*(.05+F);
float foam=smoothstep(.10,.32,length(rip))*.28+smoothstep(.09,.0,depth)*.22*vn(vW.xz*8.+uTime*.4);
col=mix(col,(amb+sunC*max(sun.y,0.)*.35)*.75,clamp(foam+wk.z*.2,0.,.6));
float a=clamp(1.-dot(T,vec3(.333))*(1.-F),0.,1.);
gl_FragColor=vec4(col/max(a,.05),a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    this.mat.plain_ = 0x3f5f5c; this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.position.y = this.level; this.mesh.renderOrder = 2; this.out = true;
  }
  // Asks the graphics chip whether a single dot of the water gets past the buildings and hills in front of it; the answer (`out`) comes a frame or two later.
  watch(renderer) {
    const gl = renderer.getContext(); let q = null, busy = false, asked = false, cost = 0, rest = 0;      // cost: how long an answer takes, in ms. Some browsers (Firefox) stand still for each; there it is asked only now and then
    this.mesh.onBeforeRender = () => { if (busy || rest > 0 || renderer.getRenderTarget()) return; q ||= gl.createQuery(); gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, q); asked = true; };
    this.mesh.onAfterRender = () => { if (!asked) return; asked = false; gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE); busy = true; };
    this.ask = () => { if (rest > 0) { rest--; if (!busy || rest) return; } if (!busy) return; const t = performance.now(), there = gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE); if (there) { busy = false; this.out = !!gl.getQueryParameter(q, gl.QUERY_RESULT); } cost = cost * .8 + (performance.now() - t) * .2; if (cost > .15) rest = there ? 10 : 2; };
  }
  depthAt(x, z) { const [nx, nz, d] = this.dn, i = Math.floor((x - this.x0) / this.w * nx), j = Math.floor((z - this.z0) / this.d * nz); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : d[j * nx + i]; }
  drop(x, z, r, power) { const u = (x - this.x0) / this.w, v = (z - this.z0) / this.d; if (u > 0 && u < 1 && v > 0 && v < 1 && this.drops.length < 64) this.drops.push([u, v, r, power]); }
  // list: { x, z, a, v, r } of everything swimming here
  wakes(list, eye, time) {
    const u = this.mat.uniforms, D = q => (q.x - eye.x) ** 2 + (q.z - eye.z) ** 2, L = list.filter(q => D(q) < 3600 && this.depthAt(q.x, q.z) > .08).sort((a, b) => D(a) - D(b)).slice(0, SWIM); u.swims.value = L.length;
    L.forEach((q, i) => { u.swim.value[i].set(q.x, q.z, -Math.sin(q.a), -Math.cos(q.a)); u.swim2.value[i].set(Math.min(q.v, 1.6), q.r, time * (3.2 + 2 * Math.min(1, q.v)) + i * 1.7, 0); });
  }
  step(renderer, dt) {
    this.acc = Math.min(this.acc + dt, .05);
    const old = renderer.getRenderTarget(), u = this.sim.material.uniforms;
    while (this.acc >= 1 / 60) {
      this.acc -= 1 / 60; const n = Math.min(16, this.drops.length);
      for (let i = 0; i < n; i++) u.drops.value[i].fromArray(this.drops[i]); this.drops.splice(0, n);
      u.n.value = n; u.tH.value = this.a.texture; renderer.setRenderTarget(this.b); this.sim.render(renderer); [this.a, this.b] = [this.b, this.a];
    }
    this.mat.uniforms.tH.value = this.a.texture; renderer.setRenderTarget(old);
  }
  reflect(renderer, scene, camera, hide) {
    const c = this.cam, y = this.level, e = camera.matrixWorld.elements;
    c.projectionMatrix.copy(camera.projectionMatrix);
    // Mirror the eye, its aim point and its up vector across the water.
    c.position.set(e[12], 2 * y - e[13], e[14]);
    c.up.set(e[4], -e[5], e[6]);
    c.lookAt(e[12] - e[8], 2 * y - (e[13] - e[9]), e[14] - e[10]); c.updateMatrixWorld();
    this.texM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const o = part(this.pts, y, c); if (!o) return;      // the part of the mirror that the water shows
    // Oblique near plane, so nothing below the surface leaks into the mirror.
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(y - .03)).applyMatrix4(c.matrixWorldInverse);
    const cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), pe = c.projectionMatrix.elements;
    const qv = new THREE.Vector4((Math.sign(cp.x) + pe[8]) / pe[0], (Math.sign(cp.y) + pe[9]) / pe[5], -1, (1 + pe[10]) / pe[14]);
    cp.multiplyScalar(2 / cp.dot(qv)); pe[2] = cp.x; pe[6] = cp.y; pe[10] = cp.z + 1; pe[14] = cp.w;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const vis = hide.map(o => o.visible); hide.forEach(o => o.visible = false);
    const old = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    const rt = this.mirror, s = rt.width; rt.scissorTest = true; rt.scissor.set(Math.floor(o[0] * s), Math.floor(o[1] * s), Math.ceil((o[2] - o[0]) * s), Math.ceil((o[3] - o[1]) * s)); renderer.setRenderTarget(rt); renderer.clear(); bare(renderer, () => through(o, c, () => renderer.render(scene, c)));
    renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = sh; hide.forEach((o, i) => o.visible = vis[i]);
  }
}

export class Fountain {
  constructor(lake, x, z, uniforms, n = 5000) {
    Object.assign(this, { lake, x, z });
    const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 4));
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: uniforms.uTime, amb: uniforms.amb, sunC: uniforms.sunC },
      vertexShader: `attribute vec4 s;uniform float uTime;varying float vA;void main(){float ring=step(.35,s.w);float up=7.*(.9+.12*fract(s.y*7.3)),out_=mix(.5+1.3*s.z,1.7+1.05*s.z,ring);
float T=2.*up/9.81;float t=fract(uTime/T+s.x)*T;float a=s.y*61.+s.z*17.;vec3 p=vec3(cos(a)*out_*t,up*t-4.905*t*t,sin(a)*out_*t);p.x+=.22*t*t;
vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp((85.+150.*t/T)/-m.z*(.6+s.w),1.7,24.);vA=.55*(1.-.55*t/T);}`,
      fragmentShader: `varying float vA;uniform vec3 amb,sunC;void main(){vec2 p=gl_PointCoord-.5;float a=smoothstep(.5,.05,length(p))*vA;gl_FragColor=vec4(amb*.65+sunC*.18,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
    this.mesh.frustumCulled = false; this.mesh.position.set(x, lake.level, z); this.mesh.renderOrder = 3;
  }
  update() { for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 4.6; this.lake.drop(this.x + Math.cos(a) * r, this.z + Math.sin(a) * r, .55, -.035 - Math.random() * .045); } }
}
