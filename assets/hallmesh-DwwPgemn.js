import{Gi as x,Gr as A,M as ne,Ma as re,Na as i,R as a,Un as o,W as s,ar as c,dt as l,ft as u,io as d,j as f,na as p,or as m,ro as h,zn as g}from"./noise.glsl-DFM7KCVP.js";import{c as _}from"./letgo-DM-Y6QA4.js";import{i as v}from"./fitlight-BBmVxKgO.js";import{a as y,f as b,i as e,r as S,t as C}from"./davidson-lJrRaiXf.js";var w=[700,2500],ee={colorSpaceConversion:`none`,premultiplyAlpha:`none`};async function T(e,t=()=>!1){for(let n=0;;n++){let r=``,i=!1;try{let t=await fetch(`data/${e}.webp`,n?{cache:`reload`}:{});if(!t.ok)i=t.status===404,r=`status `+t.status;else{let e=await t.blob();if(/html/.test(e.type))i=!0,r=`there is no such file`;else return await createImageBitmap(e,ee)}}catch(e){r=e.message}if(i||n>=w.length||t())throw Error(`${e}: ${r}`);if(await new Promise(e=>setTimeout(e,w[n])),t())throw Error(e+`: no longer wanted`)}}var E={day:1.2,lamp:5,floorDay:1,floorLamp:2.5,roundDay:1.3,roundLamp:6},D={hall:{lo:[.4,.04,2.2],hi:[144.85,18.7,29.2],n:[194,22,38],small:[130,16,28],pow:1.45},lobby:{lo:[144.6,-4.15,14],hi:[184,5,45],n:[80,22,64],small:[54,16,42],pow:1}},O={lo:[0,2],hi:[145.2,29.4],n:[1742,330]},k={hall:[8,32,56,80,104,132],t:12,h:2.5,lobby:[[152.4,1.7,30],[161,-2.6,34]],w:256,tall:128},t={from:5.2,step:7.4,n:19,t:[5.2,9.7,13.3,18,21.7,26.6],h:16},j=(e,t)=>T(e+(t?`_small`:``)),M=e=>{let t=document.createElement(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`,{willReadFrequently:!0});return n.drawImage(e,0,0),e.close(),n.getImageData(0,0,t.width,t.height)};async function N(e,t,n){let{data:r,width:i}=M(await j(e+`_air`,t)),[a,o,s]=D[e][t?`small`:`n`],c=[];for(let e=0;e<4;e++){await n();let t=new Uint8Array(a*o*s*4);for(let n=0;n<4;n++){let c=n*a,l=e*o*s;for(let e=0,u=n;e<o*s;e++)for(let n=0,o=((l+e)*i+c)*4;n<a;n++,o+=4,u+=4)t[u]=r[o]}let u=new l(t,a,s,o);u.minFilter=u.magFilter=g,u.unpackAlignment=1,u.needsUpdate=!0,c.push(u)}return c}async function te(){let{w:e,tall:t}=k,n=M(await j(`hall_round`)),r=n.width/e,i=r*n.height/t,a=new Uint8Array(e*t*4*i),s=new Uint32Array(n.data.buffer),c=new Uint32Array(a.buffer);for(let a=0;a<i;a++)for(let i=0;i<t;i++){let o=((a/r|0)*t+i)*n.width+a%r*e;c.set(s.subarray(o,o+e),(a*t+i)*e)}let l=new u(a,e,t,i);return l.minFilter=o,l.magFilter=g,l.generateMipmaps=!0,l.wrapS=x,l.needsUpdate=!0,l}async function P(e){let t=await j(`hall_floor`,e),n=new re(t);return n.flipY=!1,n.colorSpace=``,n.generateMipmaps=!1,n.minFilter=n.magFilter=g,n.needsUpdate=!0,n.addEventListener(`dispose`,()=>t.close()),n}async function F(){let e=await new i().loadAsync(`models/hall_mirror.webp`);return e.flipY=!1,e.colorSpace=``,e.anisotropy=8,e}var I=(()=>{let e;return()=>e||=(()=>{let e=new l(new Uint8Array(4),1,1,1);return e.needsUpdate=!0,e})()})(),L=(()=>{let e;return()=>e||=(()=>{let e=new u(new Uint8Array(4),1,1,1);return e.needsUpdate=!0,e})()})(),R=()=>({uBaked:{value:0},uAir:{value:[I(),I(),I(),I()]},uAirL:{value:[I(),I(),I(),I()]},uFloorL:{value:null},uRound:{value:L()}}),n=class{constructor(e,t){Object.assign(this,{u:e,touch:t,state:0,on:0,got:[],gone:!1})}free(){this.gone=!0;for(let e of this.got)e.dispose();this.got.length=0}async fetch(e){this.state=1;let t=()=>new Promise(requestAnimationFrame),n=async n=>{for(let r of[].concat(n)){if(await t(),this.gone)throw[].concat(n).forEach(e=>e.dispose()),Error(`let go`);e.initTexture(r),this.got.push(r)}return n};try{let e=this.u,r=this.touch,i={uFloorL:await n(await P(r)),uAir:await n(await N(`hall`,r,t)),uAirL:await n(await N(`lobby`,r,t)),uRound:await n(await te()),...r?{}:{uStand:await n(await F())}};for(let t in i)e[t].value=i[t];r||(e.uMaps.value.y=1),this.drawn||(e.uBaked.value=this.on=1),this.state=2}catch(e){if(this.gone)return;console.warn(`The light of the long hall did not load`,e),this.state=3}}step(e,t=!0){this.drawn||=t,this.state||this.fetch(e),this.state===2&&this.on<1&&(this.on=Math.min(1,this.on+.03),this.u.uBaked.value=this.on)}},z=e=>{let t=(+e).toFixed(4);return e<0?`(${t})`:t},B=e=>`vec3(${e.map(z)})`,r=(e,t,n)=>`vec3 ${e}(vec3 p,vec3 n){vec3 q=clamp((p-${B(n.lo)})/${B(n.hi.map((e,t)=>e-n.lo[t]))},0.,1.);q.y=pow(q.y,${z(1/n.pow)});vec3 z=vec3(textureSize(${t}[0],0)).xzy;q=((z-1.)*q+.5)/z;vec4 a=textureLod(${t}[0],q.xzy,0.),b=textureLod(${t}[1],q.xzy,0.),c=textureLod(${t}[2],q.xzy,0.),d=textureLod(${t}[3],q.xzy,0.);vec3 w=n*n,s=step(0.,n),e=mix(b.rgb,a.rgb,s),l=mix(d.rgb,c.rgb,s);return uDay*(DAYK*${z(E.day)}*dot(e*e,w))+uLamp*(LAMPK*${z(E.lamp)}*dot(l*l,w))*vec3(a.a,b.a,c.a);}`,ie=`uniform float uBaked;
const float DAYK=4.2;
// in the evening the lamps are all there is, and the eye gets used to them
#define LAMPK (.95*mix(1.75,1.,smoothstep(.15,.6,uDay.g/max(uLamp.g,.001))))
#if HALL
uniform sampler3D uAir[4];uniform sampler2D uFloorL;
${r(`air`,`uAir`,D.hall)}
vec3 ground(vec3 p){vec2 q=(p.xz-vec2(${O.lo.map(z)}))/vec2(${O.hi.map((e,t)=>z(e-O.lo[t]))});q=clamp(q,.0006,.9994);vec3 l=textureLod(uFloorL,vec2(q.x,min(q.y,.998)*.5),0.).rgb,d=textureLod(uFloorL,vec2(q.x,.5+max(q.y,.002)*.5),0.).rgb;return uDay*d*d*(DAYK*${z(E.floorDay)})+uLamp*l*l*(LAMPK*${z(E.floorLamp)});}
#endif
#if LOB_
uniform sampler3D uAirL[4];
${r(`airL`,`uAirL`,D.lobby)}
#endif
#if HALL||LOB_||H8
uniform sampler2DArray uRound;
vec3 one(vec3 o,vec3 d,vec3 m,float i,vec3 lo,vec3 hi,float lod){vec3 k=1./(abs(d)+1e-4)*sign(d+1e-6),e=max((lo-o)*k,(hi-o)*k),q=normalize(o+d*max(0.,min(e.x,min(e.y,e.z)))-m);vec2 h=vec2(atan(q.x,q.z)*.1591549+.5,acos(clamp(q.y,-1.,1.))*.3183099);vec3 a=textureLod(uRound,vec3(h,i*2.),lod).rgb,b=textureLod(uRound,vec3(h,i*2.+1.),lod).rgb;return uLamp*a*a*(LAMPK*${z(E.roundLamp)})+uDay*b*b*(DAYK*${z(E.roundDay)});}
#endif
#if HALL||H8
vec3 all_(vec3 o,vec3 d,float lod){float x=o.x,i=0.,a=0.;${k.hall.slice(1).map((e,t)=>`if(x>${z(k.hall[t])}){i=${z(t)};a=clamp((x-${z(k.hall[t])})/${z(e-k.hall[t])},0.,1.);}`).join(``)}vec3 lo=vec3(.1,0.,2.),hi=vec3(145.1,18.8,29.4);
  float p=${k.hall.slice(0,-1).map((e,t)=>`i<${t}.5?${z(e)}:`).join(``)}${z(k.hall.at(-1))},q=${k.hall.slice(1).map((e,t)=>`i<${t}.5?${z(e)}:`).join(``)}${z(k.hall.at(-1))};
  vec3 c=vec3(0.);if(a<.99)c+=(1.-a)*one(o,d,vec3(p,${z(k.h)},${z(k.t)}),i,lo,hi,lod);if(a>.01)c+=a*one(o,d,vec3(q,${z(k.h)},${z(k.t)}),i+1.,lo,hi,lod);return c;}
#endif
#if LOB_
vec3 all_(vec3 o,vec3 d,float lod){return o.y<-.6?one(o,d,${B(k.lobby[1])},${z(k.hall.length+1)},vec3(145.,-4.2,0.),vec3(200.,-.4,44.),lod):one(o,d,${B(k.lobby[0])},${z(k.hall.length)},vec3(145.,0.,22.),vec3(163.,5.05,46.),lod);}
#endif
`,V=[8.5,15.7],H=[0,25,0,0],U=[0,130,0,0],W=[1,150,255,0],G=[1,60,150,0],K=e=>[2,90,0,e],q=[3,60,0,0],J=[3,60,0,1],Y=[4,160,255,0],ae=[5,220,0,0],oe=[6,0,255,0],se=e=>[7,110,170,e],ce=[8,255,0,0],le=[9,0,0,0],ue=[10,0,0,0],de=[11,70,0,0],et=[12,20,0,0],tt=[13,20,0,0],nt=[13,20,0,1],rt=[14,215,0,0],it=[15,0,0,0],X=[20,0,0,0],Z={x:8.1,z:21,R:2.85,floor:.44,top:4.36,base:.86},Q=Math.PI*2,$=e=>new d(...e),at=class{constructor(e=[C,b,y,S]){this.f=e,this.P=[],this.N=[],this.C=[],this.K=[],this.U=[],this.I=[],this.m=new c,this.n=0}at(e,t){let n=this.m;this.m=n.clone().multiply(e),t(),this.m=n}move(e,t,n,r,i){this.at(new c().makeRotationY(r).setPosition(e,t,n),i)}dot(e,t,n,r,i,a,o,s,c=0,l=0){let u=this.m.elements,d=u[0]*e+u[4]*t+u[8]*n+u[12],f=u[1]*e+u[5]*t+u[9]*n+u[13],p=u[2]*e+u[6]*t+u[10]*n+u[14],m=u[0]*r+u[4]*i+u[8]*a,h=u[1]*r+u[5]*i+u[9]*a,g=u[2]*r+u[6]*i+u[10]*a,_=Math.hypot(m,h,g)||1,[v,y,b,x]=this.f;return this.P.push(v[0]+y[0]*d+b[0]*p,x+f,v[1]+y[1]*d+b[1]*p),this.N.push(m/_*127,h/_*127,g/_*127,0),this.C.push(o>>16&255,o>>8&255,o&255,255),this.K.push(...s),this.U.push(Math.min(1,Math.max(0,c))*65535,Math.min(1,Math.max(0,l))*65535),this.n++}quad(e,t,n,r,i,a=H,o=[0,0,1,1]){let s=$(t).sub($(e)),c=$(r).sub($(e)).cross(s).normalize(),l=this.dot(...e,c.x,c.y,c.z,i,a,o[0],o[1]);this.dot(...t,c.x,c.y,c.z,i,a,o[2],o[1]),this.dot(...n,c.x,c.y,c.z,i,a,o[2],o[3]),this.dot(...r,c.x,c.y,c.z,i,a,o[0],o[3]),this.I.push(l,l+2,l+1,l,l+3,l+2)}sheet(e,t,n=H,r){let i=e.length,a=e[0].length,o=this.n;for(let o=0;o<i;o++)for(let s=0;s<a;s++){let c=e[o][s],l=$(e[o][Math.min(a-1,s+1)]).sub($(e[o][Math.max(0,s-1)])),u=$(e[Math.min(i-1,o+1)][s]).sub($(e[Math.max(0,o-1)][s]));l.cross(u);let d=typeof t==`function`?t(s,o):t;this.dot(...c,l.x,l.y,l.z,d,n,...r?r(s/(a-1),o/(i-1)):[s/(a-1),o/(i-1)])}for(let e=0;e<i-1;e++)for(let t=0;t<a-1;t++){let n=o+e*a+t;this.I.push(n,n+1,n+a,n+1,n+a+1,n+a)}}lathe(e,{seg:t=32,a0:n=0,a1:r=Q,k:i=H,smooth:a=!1,x:o=0,z:s=0}={}){let c=Array.from({length:t+1},(e,i)=>{let a=n+(r-n)*i/t;return[Math.cos(a),Math.sin(a)]});e.map(()=>null);let l=t=>{let n=e[t][0]-e[t-1][0],r=e[t][1]-e[t-1][1],i=Math.hypot(n,r)||1;return[n/i,-r/i]};for(let n=1;n<e.length;n++){let[r,u]=e[n-1],[d,f,p=0xffffff,m=i]=e[n];if(Math.abs(d-r)+Math.abs(f-u)<1e-5)continue;let h=l(n),g=h;if(a){let t=(e,t)=>e[0]*t[0]+e[1]*t[1]>.6?[e[0]+t[0],e[1]+t[1]]:null;n>1&&(h=t(l(n-1),h)||h),n<e.length-1&&(g=t(g,l(n+1))||g)}if(typeof p==`function`){for(let e=0;e<t;e++){let n=p((e+.5)/t),[i,a]=c[e],[l,_]=c[e+1],v=this.n;this.dot(o+i*u,r,s+a*u,i*h[0],h[1],a*h[0],n,m,e/t,0),this.dot(o+l*u,r,s+_*u,l*h[0],h[1],_*h[0],n,m,(e+1)/t,0),this.dot(o+i*f,d,s+a*f,i*g[0],g[1],a*g[0],n,m,e/t,1),this.dot(o+l*f,d,s+_*f,l*g[0],g[1],_*g[0],n,m,(e+1)/t,1),this.I.push(v,v+2,v+1,v+1,v+2,v+3)}continue}let _=this.n;for(let[e,n,i,a]of[[r,u,h,0],[d,f,g,1]])c.forEach(([r,c],l)=>this.dot(o+r*n,e,s+c*n,r*i[0],i[1],c*i[0],p,m,l/t,a));for(let e=0;e<t;e++){let n=_+e,r=n+t+1;this.I.push(n,r,n+1,n+1,r,r+1)}}}box(e,t,n,r,i,a,o,s=H,c=0){this.move(r,i,a,c,()=>{let r=e/2,i=n/2,a=(...e)=>this.quad(...e,o,s);a([-r,t,i],[r,t,i],[r,0,i],[-r,0,i]),a([r,t,-i],[-r,t,-i],[-r,0,-i],[r,0,-i]),a([r,t,i],[r,t,-i],[r,0,-i],[r,0,i]),a([-r,t,-i],[-r,t,i],[-r,0,i],[-r,0,-i]),a([-r,t,-i],[r,t,-i],[r,t,i],[-r,t,i]),a([-r,0,i],[r,0,i],[r,0,-i],[-r,0,-i])})}along(e,t,n){let r=$(e),i=$(t).sub(r),a=i.length();this.at(new c().compose(r,new A().setFromUnitVectors(new d(0,1,0),i.divideScalar(a)),new d(1,1,1)),()=>n(a))}tube(e,t,n,r,i=U,a=8,o=n){this.along(e,t,e=>this.lathe([[0,n],[e,o,r,i]],{seg:a}))}pipe(e,t,n,r=W,i=6){for(let a=1;a<e.length;a++)this.tube(e[a-1],e[a],t,n,r,i)}bar(e,t,n,r,i,a=U){this.along(e,t,e=>this.box(n,e,r,0,0,0,i,a))}ball(e,t,n,r,i,a=W,o=14){let s=[],c=Math.max(5,o>>1);for(let t=0;t<=c;t++){let r=-Math.PI/2+Math.PI*t/c;s.push([n+Math.sin(r)*e,Math.max(1e-4,Math.cos(r)*e),i])}this.lathe(s,{seg:o,k:a,smooth:!0,x:t,z:r})}hoop(e,t,n,r,i=W,{seg:a=32,n:o=8,a0:s=0,a1:c=Q,r1:l=t}={}){let u=[];for(let r=0;r<=a;r++){let i=r/a,d=s+(c-s)*i,f=t+(l-t)*i;u.push(Array.from({length:o+1},(t,r)=>{let i=r/o*Q,a=e+Math.cos(i)*f;return[Math.cos(d)*a,n+Math.sin(i)*f,Math.sin(d)*a]}))}this.sheet(u,r,i)}wrap(e,t,n,r,i,a,o,s=q){let c=i/e,l=[n,t].map(t=>Array.from({length:9},(n,i)=>{let a=r+c/2-c*i/8;return[Math.cos(a)*e,t,Math.sin(a)*e]})),u=this.n;l.forEach((e,t)=>e.forEach((e,n)=>{this.dot(...e,e[0],0,e[2],o,s,a[0]+(a[2]-a[0])*n/8,t?a[3]:a[1])}));for(let e=0;e<8;e++)this.I.push(u+e,u+8+1+e,u+e+1,u+e+1,u+8+1+e,u+8+2+e)}board(e,t,n,r,i,a,o,s,c=2106150,l=q){let u=Math.hypot(a,o),d=o/u*r/2,f=-a/u*r/2;this.quad([e-d,t+i,n-f],[e+d,t+i,n+f],[e+d,t,n+f],[e-d,t,n-f],c,l,s)}mesh(e){let t=new ne,n=this.n>65535?new Uint32Array(this.I):new Uint16Array(this.I);t.setIndex(new f(n,1)),t.setAttribute(`position`,new f(new Float32Array(this.P),3)),t.setAttribute(`side`,new f(new Int8Array(this.N),4,!0)),t.setAttribute(`tint`,new f(new Uint8Array(this.C),4,!0)),t.setAttribute(`make`,new f(new Uint8Array(this.K),4)),t.setAttribute(`spot`,new f(new Uint16Array(this.U),2,!0)),t.computeBoundingSphere(),t.computeBoundingBox();let r=new m(t,e);return r.castShadow=r.receiveShadow=!1,r}},ot=class{constructor(e,t=1){let n=this.c=document.createElement(`canvas`);n.width=this.S=e,n.height=this.H=e*t,this.q=n.getContext(`2d`),this.k=e/2048,this.free=[[0,0,e,this.H]]}put(e,t,n){let r=this.k,i=Math.round(e*r),a=Math.round(t*r),o=i+4,s=a+4,c=this.free,l=c.filter(e=>e[2]>=o&&e[3]>=s).sort((e,t)=>Math.min(e[2]-o,e[3]-s)-Math.min(t[2]-o,t[3]-s))[0];if(!l)throw Error(`hall sheet is full`);let[u,d]=l,f=[];for(let e of c){let[t,n,r,i]=e;u>=t+r||u+o<=t||d>=n+i||d+s<=n?f.push(e):(u>t&&f.push([t,n,u-t,i]),u+o<t+r&&f.push([u+o,n,t+r-u-o,i]),d>n&&f.push([t,n,r,d-n]),d+s<n+i&&f.push([t,d+s,r,n+i-d-s]))}this.free=f.filter((e,t)=>e[2]>8&&e[3]>8&&!f.some((n,r)=>r!==t&&n[0]<=e[0]&&n[1]<=e[1]&&n[0]+n[2]>=e[0]+e[2]&&n[1]+n[3]>=e[1]+e[3]&&(r<t||n[2]>e[2]||n[3]>e[3])));let{q:p,S:m,H:h}=this,g=u+2,_=d+2;return p.save(),p.beginPath(),p.rect(g,_,i,a),p.clip(),p.translate(g,_),p.scale(r,r),n(p,e,t),p.restore(),[(g+.5)/m,(_+.5)/h,(g+i-.5)/m,(_+a-.5)/h]}less(e,t,n,r){return this.put(Math.round(t*e),Math.round(n*e),i=>{i.scale(e,e),r(i,t,n)})}text(e,t,n,r=`700`,i){let{q:a}=this;a.font=`${r} ${t*.8}px Arial`;let o=e.split(`
`),s=i||Math.ceil(Math.max(...o.map(e=>a.measureText(e).width))+t*.3);return Object.assign(this.put(s,t*o.length,(e,i)=>{e.font=`${r} ${t*.8}px Arial`,e.fillStyle=n,e.textAlign=`center`,e.textBaseline=`middle`,o.forEach((n,r)=>e.fillText(n,i/2,t*(r+.54)))}),{ratio:s/(t*o.length)})}stack(e,t,n=56){return this.put(n,n*e.length,(r,i)=>{r.font=`700 ${n*.98}px Arial`,r.fillStyle=t,r.textAlign=`center`,r.textBaseline=`middle`,[...e].forEach((e,t)=>r.fillText(e,i/2,n*(t+.55)))})}texture(){let e=_(new a(this.c));return e.flipY=!1,e.premultiplyAlpha=!0,e.anisotropy=4,e.colorSpace=``,e}},st=`attribute vec4 side,tint,make;attribute vec2 spot;uniform vec3 uFrom;uniform vec2 uAlong;varying vec3 vP,vN;varying vec4 vT;varying vec2 vU;flat varying vec4 vK;
vec3 own(vec3 q){return vec3(dot(q.xz,uAlong),q.y,dot(q.xz,vec2(-uAlong.y,uAlong.x)));}
// most shapes are written down where they stand; models (saturntail.js) are put there by their matrix, and their sides turn with it
void main(){vec4 w=modelMatrix*vec4(position,1.);vP=own(w.xyz-uFrom);vN=dot(modelMatrix[3].xyz,modelMatrix[3].xyz)<.5?side.xyz:own(mat3(modelMatrix)*side.xyz);vT=tint;vU=spot;vK=make;gl_Position=projectionMatrix*viewMatrix*w;}`,ct=`uniform vec3 uDay,uLamp,uSun,uSunC;uniform sampler2D uSheet,uNear,uFeet,uStand;uniform float uTail;uniform vec2 uMaps;uniform vec3 eye;varying vec3 vP,vN;varying vec4 vT;varying vec2 vU;
#define vC vT.rgb
flat varying vec4 vK;
const vec2 AX=vec2(${V[0]},${V[1]});const float LEN=${e.toFixed(1)},TN=2.,TS=29.4,TOP=19.;
const float TAU_=6.2831853;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
#if H5

vec4 concrete(vec2 p,float px,vec2 grid,float busy){
  vec2 w=vec2(vn(p*.21+3.),vn(p*.21+17.))*3.4,q=p+.5*vec2(vn(p*1.3+2.),vn(p*1.3+8.));float k=clamp(1.5-px*7.,0.,1.),k2=clamp(1.5-px*28.,0.,1.),k3=clamp(1.5-px*110.,0.,1.);
  // clouds of the trowel: large soft ones, and in them smaller and smaller ones
  float big=vn(p*.31+w),mid=vn(q*1.1+w*1.6+5.),low=vn(q*2.9+w+9.),fine=mix(.5,vn(mat2(.8,.6,-.6,.8)*q*7.3+3.),k),dust=k2>0.?mix(.5,vn(mat2(.6,-.8,.8,.6)*p*23.+7.),k2):.5;
  float c=.36*big+.26*mid+.18*low+.12*fine+.08*dust,b=.58+.84*c,warm=(vn(p*.27+w+31.)-.5)*1.5,z=.62+.36*vn(p*.8+w+41.)+.22*low+.16*fine,dirt=0.;
  // where water stood and dried: seldom, with a frayed edge on one side
  float o=mid+.22*(low-.5)+.16*(fine-.5)+.08*(dust-.5)-.62-.10*vn(p*.19+61.),s=.02+px*1.2,edge=(1.-smoothstep(0.,s*1.5,abs(o)))*smoothstep(.45,.8,low)*k;b*=1.-.07*smoothstep(-s,s*2.,o)-.09*edge;z*=1.-.12*smoothstep(-s,s*2.,o);
  // rough patches, where the skin of the concrete has come off in small flakes
  if(k2>0.){float r=smoothstep(.62,.86,vn(p*.43+w+83.)*.7+.3*fine),g=smoothstep(.45,.75,.5*vn(p*21.+4.*vec2(fine,low))+.3*vn(p*47.+9.)+.2*dust);b*=1.-.10*r*g*k2;z*=1.-.45*r*g*k2;}
  // grain, and pits like pinpricks
  if(k3>0.){float g=vn(p*71.);b*=1.+k3*.10*(g-.5);z*=1.-.10*k3*g;float t=clamp(1.5-px*260.,0.,1.);if(t>0.)b*=1.+t*(.12*(vn(p*190.)-.5)-.18*smoothstep(.88,.94,vn(p*93.+4.)));}
  // marks of soles and wheels: seldom, faint, each its own way
  if(k3>0.&&busy>.02){vec2 e=floor(p/1.3),f=p-(e+.3+.4*vec2(h1(e+1.),h1(e+2.)))*1.3;float a=6.283*h1(e+3.),l=.05+.16*h1(e+5.);f=mat2(cos(a),-sin(a),sin(a),cos(a))*f;f.y+=f.x*f.x*(h1(e+9.)-.5)*2.;float on=step(h1(e+6.),.45*busy)*(1.-smoothstep(l*.3,l,abs(f.x)))*(1.-smoothstep(.001,.007+px,abs(f.y)))*k3*(.4+.6*dust);b*=1.-.20*on;z*=1.-.3*on;}
  // saw cuts: some 4 mm wide, dirty, a little dull beside them
  if(grid.x>0.){vec2 e=(.5-abs(fract(p/grid)-.5))*grid;float d=min(e.x,e.y),v=.002+px*.5,line=(1.-smoothstep(v*.6,v*1.5,d))*min(1.,.0032/v+.10),side=1.-smoothstep(0.,.07,d);b*=(1.-.82*line)*(1.-.08*side*fine);z*=(1.-.9*line)*(1.-.2*side);dirt=line;}
  z*=1.-.20*busy*(.6+.8*vn(p*vec2(1.7,1.4)+21.));b*=1.-.05*busy;
  return vec4(b,clamp(warm,-1.,1.),clamp(z,0.,1.4),dirt);}
#endif
#if HALL||H8
float body(float s){return s<14.4?0.:s<20.?.4:s<24.5?1.2:s<29.?1.95:s<37.4?2.7:s<40.?0.:s<41.?3.3:s<43.5?0.:s<56.5?3.3:s<59.?1.4:s<66.?0.:s<88.5?5.03:s<90.?3.:s<95.5?0.:s<133.?5.03:s<138.?4.4:0.;}
#endif
#if HALL||H8
vec2 hull(float s,float w){float k=smoothstep(s-w,s+w,39.),m=smoothstep(s-w,s+w,61.);return vec2(mix(mix(5.03,3.3,m),mix(.4,2.7,clamp((s-14.4)/23.,0.,1.)),k),clamp(smoothstep(14.4-w,14.4+w,s)-smoothstep(37.4-w,37.4+w,s)+smoothstep(43.5-w,43.5+w,s)-smoothstep(56.5-w,56.5+w,s)+smoothstep(66.-w,66.+w,s)-.75*(smoothstep(88.5-w,88.5+w,s)-smoothstep(95.5-w,95.5+w,s))-smoothstep(133.-w,133.+w,s),0.,1.));}
#endif
${ie}
float gBare=0.;      // 1 where the soft shadows of the rocket come from a picture
#if HALL
float pass(vec3 p,vec3 q){if(gBare>.99)return 1.;vec2 a=p.yz-AX,d=(q-p).yz;float k=clamp(-dot(a,d)/max(dot(d,d),.001),0.,1.);vec2 h=hull(mix(p.x,q.x,k),1.6);return mix(mix(1.,mix(.12,1.,smoothstep(h.x*.45,h.x*1.12,length(a+d*k))),h.y),1.,gBare);}
#endif
#if HALL
float north(vec3 p,vec3 n,float a,float b){vec3 q=vec3(mix(clamp(p.x,a,b),(a+b)*.5,.3),mix(clamp(p.y,2.9,15.1),9.,.5),TN),d=q-p;float r=dot(d,d);vec3 l=d/sqrt(r);float A=(b-a)*12.2;return A/(3.1416*r+A)*max(0.,dot(n,l)*.72+.28)*max(0.,.1-l.z)*pass(p,q);}
#endif
#if HALL
float east(vec3 p,vec3 n){vec3 q=vec3(LEN,mix(clamp(p.y,.2,15.),8.,.5),mix(clamp(p.z,7.3,25.1),16.2,.4)),d=q-p;float r=dot(d,d);vec3 l=d/sqrt(r);return 268./(3.1416*r+268.)*max(0.,dot(n,l)*.72+.28)*max(0.,l.x+.05);}
#endif
#if HALL
float lamps(vec3 p,vec3 n){float e=0.;for(int i=0;i<2;i++){vec3 q=vec3(p.x,17.,i==0?5.:26.5),d=q-p;float r=length(d);e+=max(0.,dot(n,d/max(r,.1))*.8+.2)*pass(p,q)*(7./(r+4.));}return e;}
#endif
float edge(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x);}
// what a shiny surface sees in a direction; w: how blurred
#if HALL||H8
vec3 seen(vec3 o,vec3 d,float w){
  vec3 k=1./(abs(d)+1e-4)*sign(d+1e-6),a=(vec3(.05,0.,TN)-o)*k,b=(vec3(LEN,TOP,TS)-o)*k,m=max(a,b);float t=min(m.x,min(m.y,m.z));vec3 q=o+d*t;w=w*t+.05;vec3 c=vec3(.03)*uLamp;
  if(d.z<0.){vec3 e=o+d*m.z;float v=min(3.,w*m.z/max(t,.1));c+=uDay*2.6*max(max(edge(e.x,112.1,140.1,v),edge(e.x,79.1,107.1,v)),edge(e.x,46.1,74.1,v))*edge(e.y,0.,15.1,v);}if(d.x>0.){vec3 e=o+d*m.x;float v=min(3.,w*m.x/max(t,.1));c+=uDay*2.4*edge(e.z,7.3,25.1,v)*edge(e.y,0.,15.1,v);}
  if(t<m.y);else if(d.y>0.){vec2 e=vec2(abs(fract(q.x/8.)-.5)*8.,min(abs(q.z-5.),abs(q.z-26.5)));c+=uLamp*(.05+5.*exp(-dot(e,e)/(.05+w*w*1.5))*min(1.,.12/(.04+w*w)));}
  else c+=(uDay*.16*(1.+smoothstep(45.,95.,q.x))+uLamp*.12);
  vec2 f=o.yz-AX,g=d.yz;float A=dot(g,g),B=dot(f,g);if(A>1e-4){float x=o.x-d.x*B/A,R=body(x),D=B*B-A*(dot(f,f)-R*R);if(R>.1&&D>0.){float h=(-B-sqrt(D))/A;if(h>.02&&h<t){vec2 n=(f+g*h)/R;float s=smoothstep(0.,R*R*.25*A*(w+.2),D);c=mix(c,uDay*(.10+.5*max(0.,-n.y))*smoothstep(32.,62.,x)+uLamp*(.10+.3*max(0.,n.x)),s);}}}
  return c;}
#endif
// what the polished floor shows: the tall windows with their frames, drawn out downwards; then the engines and the posts of their stand, softer the higher they are
#if H5
float frames(float x,float n,float v){float f=abs(fract(x/n)-.5)*n;return 1.-min(1.,.14/(.14+v))*smoothstep(n*.5-.14-v,n*.5-.02,f);}
#endif
#if H5
vec3 polish(vec3 o,vec3 d,vec3 c){
  vec3 k=1./(abs(d)+1e-4)*sign(d+1e-6);vec3 far=vec3(.035)*uLamp+uDay*vec3(.09,.12,.155)*(.55+.45*smoothstep(45.,95.,o.x));if(uBaked>0.)far=mix(far,min(all_(o,d,3.2),uDay*.5+uLamp*.5),uBaked);c=far;
  if(d.z<0.){float t=(TN-o.z)*k.z;vec3 e=o+d*t;float v=.30+.075*t,y=.9+.26*t;c+=uDay*(1.+.3*uBaked)*vec3(1.55,2.0,2.65)*max(max(edge(e.x,112.1,140.1,v),edge(e.x,79.1,107.1,v)),edge(e.x,46.1,74.1,v))*edge(e.y,2.9,15.1,y)*frames(mod(e.x-13.1,33.),3.11,v)*frames(e.y,1.52,y);}
  if(d.x>0.){float t=(LEN-o.x)*k.x;vec3 e=o+d*t;float v=.30+.075*t,y=.9+.26*t;c+=uDay*(1.+.3*uBaked)*vec3(1.45,1.9,2.5)*edge(e.z,7.3,25.1,v)*edge(e.y,.4,15.1,y)*frames(e.z-7.3,2.96,v)*frames(e.y,1.52,y);}
  if(uBaked<1.){float t=(16.2-o.y)*k.y;vec3 q=o+d*t;float w=.05+.05*t;vec2 a=d.xz/(length(d.xz)+1e-4);float x0=(floor(q.x/8.)+.5)*8.,g=0.;for(int i=0;i<6;i++){vec2 e=q.xz-vec2(x0+8.*float(i/2-1),i%2==0?5.:26.5);float u=dot(e,a),v=e.x*a.y-e.y*a.x;g+=exp(-v*v/(.05+w*w)-u*u/(.2+min(w*w*14.,9.)));}c+=uLamp*vec3(28.,23.,16.)*g*min(1.,.2/(.06+w*w*1.4));}
  if(uBaked>0.){float t=(${t.h.toFixed(1)}-o.y)*k.y,h=max(0.,-dot(o.yz-AX,d.yz)/max(dot(d.yz,d.yz),1e-4));vec2 hl=hull(o.x+d.x*h,.5);float free=1.-hl.y*(1.-smoothstep(hl.x-.6,hl.x+.5,length(o.yz-AX+d.yz*h)));vec3 q=o+d*t;float w=.04+.02*t;vec2 a=d.xz/(length(d.xz)+1e-4);float x0=clamp(floor((q.x-${t.from.toFixed(1)})/${t.step.toFixed(1)}+.5),0.,${(t.n-1).toFixed(1)}),g=0.;for(int i=0;i<18;i++){int j=i%6;float z=j<3?(j==0?${t.t[0].toFixed(1)}:j==1?${t.t[1].toFixed(1)}:${t.t[2].toFixed(1)}):j==3?${t.t[3].toFixed(1)}:j==4?${t.t[4].toFixed(1)}:${t.t[5].toFixed(1)};vec2 e=q.xz-vec2(${t.from.toFixed(1)}+${t.step.toFixed(1)}*(x0+float(i/6-1)),z);float u=dot(e,a),v=e.x*a.y-e.y*a.x;g+=(.12+.88*step(.6,h1(vec2(x0+float(i/6-1),z))))*exp(-v*v/(.03+w*w)-u*u/(.15+min(w*w*40.,12.)));}c+=uBaked*free*uLamp*vec3(4.6,3.6,2.5)*g*min(1.,.14/(.05+w*w));}      // drawn out towards whoever looks
  vec2 f=o.yz-AX,g=d.yz;float A=max(dot(g,g),1e-4),h=max(0.,-dot(f,g)/A),b=.7+.16*h;vec2 m=f+g*h,hu=hull(o.x+d.x*h,.8+.2*h);vec3 skin=uDay*vec3(.34,.38,.41)*(.5+.5*smoothstep(32.,72.,o.x))+uLamp*.15;if(uBaked>0.&&hu.y>.01){vec2 u=g/sqrt(A),n=normalize(m-u*sqrt(max(.05,hu.x*hu.x-dot(m,m))));skin=mix(skin,.75*air(vec3(o.x+d.x*h,AX+n*(hu.x+.5)),vec3(0.,n)),uBaked);}c=mix(c,skin,hu.y*(1.-smoothstep(hu.x-b*1.6,hu.x+b,length(m)))*mix(.72,.93,uBaked));
  return c;}
#endif
#if H5&&FINE
// what stands on the floor, from a small map seen from above (its colour, and in alpha its height in 5 m): some steps along the mirrored look, each longer than the last and each read over its whole length, so that no edge falls between two of them
vec3 stand(vec3 o,vec3 d,vec3 c){
  vec2 g=d.xz;float l=length(g)+1e-4,s=d.y/l,a=0.,h=.10,in_=smoothstep(.0,.12,textureLod(uStand,(o.xz-vec2(0.,2.))/vec2(145.25,27.5),0.).a);if(in_>.99)return c*.12;g/=l;vec3 e=vec3(0.);float m=0.;
  for(int i=0;i<21;i++){float w=max(.13,h*.195),y=s*h,b=.05+.11*h;if(y>5.||a>.97)break;vec4 t=textureGrad(uStand,(o.xz+g*h-vec2(0.,2.))/vec2(145.25,27.5),g*w*1.9/vec2(145.25,27.5),vec2(-g.y,g.x)*(.08+.10*w)/vec2(145.25,27.5));float v=smoothstep(y-b,y+b,t.a*5.)*smoothstep(0.,.05,t.a)*(1.-a);e+=t.rgb*t.rgb*v;a+=v;m+=v*h;h+=w;}
  if(a>=.01&&uBaked>0.){m/=a;vec3 l=air(o+d*max(0.,m-.45),normalize(vec3(-g.x,.35,-g.y)));return mix(c,e/a*l*1.15,a*.9)*(1.-.88*in_);}
  return a<.01?c*(1.-.88*in_):mix(c,e/a*(uDay*vec3(.34,.40,.46)*(.55+.45*smoothstep(32.,72.,o.x))+uLamp*.42)*1.8,a*.88)*(1.-.88*in_);}
#endif
#if H5
vec3 tail(vec3 o,vec3 d,vec3 c){
  vec2 g=d.yz;float A=max(dot(g,g),1e-4);for(int i=0;i<5;i++){float a=float(i)*1.5708-.7854;      // the two upper ones first
    vec2 m=AX+(i==4?vec2(0.):4.623*vec2(cos(a),sin(a))),f=o.yz-m;
    // where the look passes closest to the engine's axis, and how much of it lies within the engine there: no edge is sharper than b
    float h=max(0.,-dot(f,g)/A),x=o.x+d.x*h,b=.04+.075*h,R=mix(.55,1.8,clamp((x-133.4)/5.,0.,1.)),q=length(f+g*h);vec2 n=(f+g*h)/max(q,.01);
    float e=(1.-smoothstep(-b,b,q-R))*smoothstep(133.2-b,133.4+b,x)*(1.-smoothstep(138.5-b*1.5,138.5+b*1.5,x));c=mix(c,vec3(.31,.31,.31)*(uDay*(.24+.28*max(0.,-n.y))+uLamp*.3)*(1.-.3*exp(-.3*h)*(.5+.5*sin(x*27.))),e*(.12+.8*exp(-.06*h)));}
  for(int i=0;i<8;i++){vec2 m=vec2(134.06-2.44*float(i/2),i%2==0?20.64:10.76)-o.xz;float l=length(d.xz)+1e-4;vec2 g=d.xz/l;float h=dot(m,g),b=abs(m.x*g.y-m.y*g.x),y=d.y/l*h,v=.02+.028*h;if(h>0.)c=mix(c,vec3(.03,.20,.44)*(uDay*.5+uLamp*.45),(1.-smoothstep(.24-v,.24+v,b))*min(1.,.24/v)*(1.-smoothstep(4.0,5.4,y)));}
  return c;}
#endif
// ---- the main building
#if H11||H12||H13||H5
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.15+vn(p*8.3)*.08;}
#endif
// flakes of stone: how far inside one, and which
#if H11
vec2 flake(vec2 p){vec2 i=floor(p),f=p-i;float a=9.,b=9.,id=0.;for(int k=0;k<9;k++){vec2 g=vec2(float(k%3)-1.,float(k/3)-1.),c=i+g,o=vec2(h1(c),h1(c+37.))-f+g;float d=max(abs(o.x)*.9+abs(o.y)*.5,abs(o.y));if(d<a){b=a;a=d;id=h1(c+11.);}else b=min(b,d);}return vec2(b-a,id);}
#endif
#if H11
vec3 stones(vec2 p,float px){vec3 c=mix(vec3(.10,.028,.014),vec3(.21,.062,.028),fb(p*1.6));float big=smoothstep(.42,.62,vn(p*.8+5.));for(int k=0;k<2;k++){float s=k==0?3.2:8.5;vec2 q=flake(p*s+fb(p*3.)*.5);float on=step(k==0?.8:.74,q.y)*(k==0?big:1.),e=smoothstep(.06,.16+px*s,q.x)*on;c=mix(c,mix(vec3(.42,.13,.04),vec3(.70,.29,.10),fb(p*9.+q.y*9.)),e*.9);}return c;}
#endif
// the picture of Mars: s metres from its left end, y over the floor
#if H12
vec3 mars(float s,float y,float px){
  float far=1.12+.16*vn(vec2(s*.35,1.))+.05*vn(vec2(s*1.7,4.)),k=s-5.,up=smoothstep(6.4,9.6,k),down=1.-smoothstep(9.4,18.6,k),hill=1.02+1.62*min(pow(up,1.5),pow(max(down,0.),.8))+.09*(vn(vec2(s*2.1,9.))-.5)+.035*(vn(vec2(s*8.,2.))-.5);
  vec3 sky=mix(vec3(.74,.43,.18),vec3(.88,.55,.25),smoothstep(1.,3.,y));vec3 c=sky;float e=.012+px;
  c=mix(c,mix(vec3(.40,.15,.065),vec3(.55,.25,.11),fb(vec2(s*1.3,y*5.))),1.-smoothstep(far-e,far+e,y));
  vec3 h=mix(vec3(.27,.085,.032),vec3(.47,.18,.075),fb(vec2(s*1.1,y*2.2)));float crag=smoothstep(.55,.0,hill-y)*smoothstep(7.4,8.6,k)*(1.-smoothstep(10.8,12.4,k));h*=1.-.6*crag*smoothstep(.4,.62,vn(vec2(s*2.4+y*3.,y*17.))*.6+vn(vec2(s*13.,y*31.))*.4);h*=.6+.42*vn(vec2(s*6.,y*7.))+.42*vn(vec2(s*19.,y*23.));h=mix(h,vec3(.12,.05,.03),.35*smoothstep(.62,.72,vn(vec2(s*5.,y*9.))));c=mix(c,h,1.-smoothstep(hill-e,hill+e,y));
  // the plain in front, strewn with stones that grow towards the lower edge; a few lie on the slope too
  float g=1.03+.02*vn(vec2(s*3.,2.)),low=1.-smoothstep(g-.02,g,y),z=1.-clamp(y,0.,1.);vec3 q=mix(vec3(.23,.07,.028),vec3(.47,.165,.06),fb(vec2(s*(1.2+2.*y),y*(4.+9.*y))));q*=.78+.44*vn(vec2(s*11.,y*30.));q=mix(q,vec3(.40,.16,.07),smoothstep(.75,1.03,y)*.6);c=mix(c,q,low);
  for(int k=0;k<4;k++){float w=k==0?.46:k==1?.25:k==2?.13:.07,a=k==0?.0:k==1?.12:k==2?.4:.72,b=k==0?.42:k==1?.72:k==2?1.7:1.9;if(y<a||y>b||y>hill-.12&&y>g)continue;vec2 r=vec2(s,y*1.5)/w+float(k)*17.,o=floor(r),f=r-o-.5;float n=h1(o+3.),R=n>(y>g?.86:.66)?.1+.26*h1(o+31.):0.;f+=.36*(vec2(h1(o+5.),h1(o+8.))-.5);if(R>.0){float d=length(f*vec2(.9,1.15))-R*(.72+.5*vn(r*3.7)),v=px/w+.03;c*=1.-.5*(1.-smoothstep(-.02,.1+v,length((f+vec2(-R*.5,R*.55))*vec2(1.,2.4))-R));c=mix(c,mix(vec3(.10,.05,.036),vec3(.37,.20,.12),clamp(.5+f.y/R*.6-f.x/R*.25,0.,1.))*(.8+.4*vn(r*9.)),1.-smoothstep(-v,v,d));}}
  return c;}
#endif
#if MUS
vec3 inFront(vec3 P,vec3 n,float up){
  bool red=P.x<-37.2&&P.z>48.2&&P.z<65.6;if(red){P=vec3(P.z-48.,P.y-.45,-18.55-P.x);n=vec3(n.z,n.y,-n.x);}      // the gallery of Mars, written down in the measure of its picture
  bool blue=!red&&P.x<-28.6&&P.x>-37.2&&P.z<38.3&&(P.z>23.8||P.z>23.3&&length(vec2(P.x+30.72,max(0.,P.y-1.85)))<1.97);
  vec3 L;if(blue){float y=P.y-.45*clamp((P.z-23.6)/11.1,0.,1.),g=0.;for(int i=0;i<3;i++){vec3 d=vec3(-29.1,clamp(P.y,.3,3.4),25.6+float(i)*3.)-P;g+=1./(1.+2.2*dot(d,d))*(.35+.65*max(0.,dot(n,normalize(d))));}L=uLamp*(vec3(.17,.36,.47)*(.5+.35*up+.1*n.x)+vec3(.12,.75,1.)*g*1.5+vec3(.1,.35,.5)*.6*smoothstep(36.,37.9,P.z));}
  else if(!red&&P.x<-37.2&&P.z>34.6&&P.z<48.){float e=min(min(P.z-34.9,47.8-P.z),min(P.x+51.3,P.x>-44.7?abs(P.z-40.2)+.2:9.)),y=P.y-.45,in_=(1.-smoothstep(.44,.5,e))*step(.72,y)*step(y,2.36);L=uLamp*vec3(1.,.92,.8)*(in_*1.15+(1.-in_)*(.1+.55*max(0.,n.y)*step(y,1.2)+.3*exp(-e*.7)*step(y,2.6))*(y>2.5?.35:1.));return L;}
  else if(!red&&P.z>24.3){L=uLamp*(.74+.5*max(0.,n.y)+.2*abs(n.x)+.1*n.z);}
  else if(red){
    // dark, but for the lamps that point at the picture and at what stands before it
    float in_=smoothstep(29.1,30.2,P.z)*smoothstep(-.3,1.2,P.x)*(1.-smoothstep(17.,17.7,P.x)),pool=.72+.28*cos((P.x-.4)*2.55)*smoothstep(1.2,3.,P.y);
    vec3 d=vec3((8.9-P.x)*.18,3.9-P.y,27.4-P.z);float a=max(0.,dot(n,normalize(d))*.8+.2),b=max(0.,dot(n,normalize(vec3(P.x<9.?1.5:-1.5,2.2,-1.2)))),t=P.y<3.3?1.:exp(-(P.y-3.3)*1.6);
    L=uLamp*vec3(1.,.87,.7)*(in_*(1.55*a+.55*b+.22)*pool*t+.17+.1*up);
    L+=uLamp*vec3(1.,.8,.58)*.3*exp(-abs(P.z-28.6)*.7)*(.25+.75*up)*smoothstep(-2.,1.,P.x)*(1.-smoothstep(17.,20.,P.x));
    L+=uLamp*vec3(1.,.9,.72)*(.75*max(0.,-n.z)*smoothstep(3.05,3.4,P.y)*smoothstep(28.,29.4,P.z)*(.55+.45*cos(P.x*2.99))+.3*exp(-abs(P.y-3.7)*1.2)*max(0.,.6-.5*n.y)*smoothstep(23.,30.,P.z)+.22*exp(-abs(P.x-1.9)*.5-(P.z-24.6)*.4));
    float s=length(P.xz-vec2(-.9,29.6));L+=uLamp*.5*step(-1.,P.x)*exp(-s*s*.5)*(1.-smoothstep(2.6,3.2,P.y));}
  else if(P.x>0.&&P.z<24.5){vec3 q=vec3(clamp(mix(P.x,13.4,.35),1.,26.),mix(P.y,3.2,.5),0.),d=q-P;float r=dot(d,d);vec3 l=d/sqrt(r);float w=110./(3.1416*r+110.)*max(0.,dot(n,l)*.7+.3);q=vec3(26.9,mix(P.y,3.2,.5),clamp(mix(P.z,12.,.35),1.,24.));d=q-P;r=dot(d,d);l=d/sqrt(r);w+=100./(3.1416*r+100.)*max(0.,dot(n,l)*.7+.3);L=uDay*(w*1.15+.1)+uLamp*(.34+.3*max(0.,n.y)+.1*abs(n.x));}
  else L=uLamp*(.42+.42*max(0.,n.y)+.12*abs(n.x))+uDay*.12*smoothstep(-12.,0.,P.x);
  if(!blue&&!red&&P.z<24.3&&P.x<-20.){vec3 d=vec3(-31.,1.5,24.2)-P;L+=uLamp*vec3(.02,.42,.62)*2.2*(.35+.65*max(0.,dot(n,normalize(d))))/(1.+.55*dot(d,d));}
  if(P.y<3.)L*=.84+.16*smoothstep(0.,1.2,P.y+max(0.,n.y)*2.);return L;}
#endif
#if MUS
vec3 seenFront(vec3 o,vec3 d,float w){
  bool red=o.x<-37.2&&o.z>48.2&&o.z<65.6;if(red){o=vec3(o.z-48.,o.y-.45,-18.55-o.x);d=vec3(d.z,d.y,-d.x);}
  if(red){float t=(34.3-o.z)/max(d.z,1e-3);vec3 q=o+d*t;float v=w*t+.1;return uLamp*(d.z>0.?vec3(.75,.38,.15)*edge(q.x,.4,17.4,v)*edge(q.y,.9,3.05,v)*.8:vec3(.02))+uLamp*.035;}
  if(o.x>0.&&o.z<24.5){vec3 c=uLamp*.1;if(d.z<0.){float t=-o.z/d.z;vec3 q=o+d*t;float v=w*t+.05;c+=uDay*1.5*edge(q.x,0.,26.9,v)*edge(q.y,.85,5.7,v);}if(d.x>0.){float t=(26.9-o.x)/d.x;vec3 q=o+d*t;float v=w*t+.05;c+=uDay*1.4*edge(q.z,0.,25.,v)*edge(q.y,.85,5.7,v);}if(d.y>0.){float t=(4.3-o.y)/d.y;vec2 e=abs(fract((o.xz+d.xz*t-vec2(1.3,1.25))/vec2(3.4,3.5))-.5)*vec2(3.4,3.5);float v=.15+w*t;c+=uLamp*1.6*(1.-smoothstep(.6-v,.6+v,e.x))*(1.-smoothstep(.3-v,.3+v,e.y));}return c;}
  if(o.x<-28.6&&o.x>-37.2&&o.z>23.8&&o.z<38.3){float t=(-29.1-o.x)/max(d.x,1e-3);float z=o.z+d.z*t,y=o.y+d.y*t,v=.05+w*t;vec3 c=uLamp*vec3(.03,.1,.15);if(d.x>0.)for(int i=0;i<3;i++)c+=uLamp*vec3(.1,.8,1.)*1.5*edge(z,25.52+float(i)*3.,25.68+float(i)*3.,v)*step(y,3.4);return c;}
  if(o.x<-37.2&&o.z<48.&&o.z>34.6)return uLamp*.04;
  if(o.x<-.8&&o.x>-37.2&&o.z>38.2&&o.z<76.){if(d.y>0.){float t=(10.9-o.y)/max(d.y,1e-3),v=.15+w*t;vec2 q=o.xz+d.xz*t;if(q.x<-.8&&q.x>-37.2&&q.y>38.2&&q.y<76.){vec2 e=abs(fract(q/6.)-.5)*6.;return uLamp*(.3+.1*sin(q.y*5.46)*clamp(1.-w*4.,0.,1.)+1.5*(1.-smoothstep(.5-v,.6+v,e.x))*(1.-smoothstep(.3-v,.4+v,e.y)));}}return uLamp*mix(.16,.42,smoothstep(-.12-w,.12+w,d.y));}
  bool way=o.z>24.3;float t=((way?4.2:4.16)-o.y)/max(d.y,1e-3),v=.12+w*t;vec2 h=o.xz+d.xz*t,e=way?vec2(abs(fract((h.x+49.4)/4.-.5)-.5)*4.,abs(h.y-36.6)):abs(fract((h-vec2(-28.,5.6))/vec2(3.2,3.6))-.5)*vec2(3.2,3.6);return uLamp*(.1+(d.y>0.?(1.-smoothstep(.3-v,.4+v,e.x))*(1.-smoothstep(.3-v,.4+v,e.y))*.9:0.));}
#endif
// ---- the lobby of the Davidson Center (src/places/rocket-center/lobbyplan.js): a round room above, windows along a bow below; the sun comes in only through the skylight
const vec2 RO=vec2(152.41,36.55),BO=vec2(193.19,-6.72),WD=vec2(.844,-.536);
// floor and ceiling of the capsule's case are mirrors: what a ray meets there is worked out from the capsule's plain form (a cone, its rim, the round top), and the lamps
#if H20
const vec2 CM=vec2(${Z.x.toFixed(2)},${Z.z.toFixed(2)});const float CF=${Z.floor.toFixed(2)},CT=${Z.top.toFixed(2)},CB=${Z.base.toFixed(2)};
vec3 lampsOf(vec2 q,float w){float g=0.;for(int i=0;i<16;i++){float a=float(i)*2.4,r=.45+.56*sqrt(float(i));float d=length(q-CM-vec2(cos(a),sin(a))*min(r,2.4));g+=(1.-smoothstep(.045,.045+w,d))+.05*exp(-d*d*60.);}return vec3(1.7,1.55,1.3)*g;}
vec3 caseSeen(vec3 o,vec3 d,float w){
  float best=1e4;vec3 c=vec3(.004,.005,.007);vec2 f=o.xz-CM;
  for(int k=0;k<2;k++){float ya=CB+(k==0?.6:2.4),yb=CB+(k==0?2.42:3.05),ra=k==0?1.95:.84,m=k==0?-.5795:-.45;float q=ra+(o.y-ya)*m,A=dot(d.xz,d.xz)-m*m*d.y*d.y,B=dot(f,d.xz)-m*d.y*q,C=dot(f,f)-q*q,D=B*B-A*C;if(D>0.){float s=sqrt(D);for(int j=0;j<2;j++){float t=(j==0?-B-s:-B+s)/A,y=o.y+d.y*t;if(t>.001&&t<best&&y>ya&&y<yb){best=t;vec3 p=o+d*t;float a=atan(p.z-CM.y,p.x-CM.x);float w=vn(vec2(a*9.,y*2.))*.5+vn(vec2(a*30.,y*3.))*.3;c=k==0?mix(vec3(.10,.07,.05),vec3(.30,.22,.17),clamp((y-ya)/1.8,0.,1.))*(.6+w):vec3(.20,.20,.12)*(.4+step(.5,fract(a*.955)));}}}}
  for(int k=0;k<3;k++){float y=CB+(k==0?3.2:k==1?2.42:.3),r=k==0?.55:k==1?.93:1.75,t=(y-o.y)/d.y;vec2 p=f+d.xz*t;float l=length(p);if(t>.001&&t<best&&l<r&&(k<2?d.y<0.:d.y>0.)){best=t;c=k==0?vec3(.07,.075,.08)*(1.+2.*step(.46,l)+step(abs(l-.3),.02)):k==1?mix(vec3(.05,.05,.035),vec3(.50,.42,.24),step(.8,l)):vec3(.07,.05,.038)*(.7+.6*vn(p*5.));}}
  float t=((d.y>0.?CT:CF)-o.y)/d.y;if(best>9e3&&t>0.){vec2 p=o.xz+d.xz*t;float r=length(p-CM);c+=lampsOf(CM+mod(p-CM+2.6,5.2)-2.6,.006+w*(1.+t))*(d.y>0.?1.:.35)*(r<2.6?1.:.55);}      // beyond the panes the lamps go on, because the panes mirror as well
  return c;}
#endif
#if LOB_
vec3 sunny(vec3 P,vec3 n){vec2 c=P.xz-RO;float r=length(c);if(uSun.y>.03){float t=(5.05-P.y)/uSun.y,u=(6.15-P.y)/uSun.y,e=.05+.006*u;vec2 q=c+uSun.xz*u;float m=1.-smoothstep(2.95-e,2.95+e,length(q));if(t>0.){vec2 p=c+uSun.xz*t;m*=(1.-smoothstep(2.95-e,2.95+e,length(p)))*smoothstep(.17-e,.17+e,abs(dot(p,vec2(.674,.738))))*smoothstep(.17-e,.17+e,abs(dot(p,vec2(-.738,.674))));}float a=abs(fract(atan(q.y,q.x)*1.9099)-.5)*length(q)*.52;m*=.55+.45*smoothstep(.03,.03+e,a);if(P.y<-.6&&r>9.3)m=0.;return uSunC*m*max(0.,dot(n,uSun));}return vec3(0.);}
#endif
#if LOB_
vec3 inLobby(vec3 P,vec3 n,float up){
  vec2 c=P.xz-RO,b=BO-P.xz;float r=length(c),l=length(b),sky=exp(-r*r/36.);b/=l;vec3 L;
  if(P.y<-.6){float d=max(0.,l-47.6),f=1./(1.+d*d/34.);L=uDay*(f*(.17+.8*max(0.,dot(n.xz,b))+.42*max(0.,n.y)+.14*max(0.,-n.y))+sky*(.07+.34*max(0.,n.y)))+uLamp*(.26+.24*max(0.,n.y)+.08*up);}
  else if(P.y>5.02&&r<3.1)L=uDay*(1.+.3*n.y);
  else L=uDay*(.2+.5*max(0.,dot(n.xz,WD))+.16*max(0.,-n.y)+sky*.55*max(0.,n.y))*smoothstep(-20.,-6.,-r)+uLamp*(.3+.2*up);
  return L+sunny(P,n);}
#endif
#if LOB_||H8
vec3 seenLobby(vec3 o,vec3 d,float w){
  float A=dot(d.xz,d.xz)+1e-5;if(o.y<-.6){vec2 f=o.xz-BO;float B=dot(f,d.xz),D=B*B-A*(dot(f,f)-2294.);vec3 c=uLamp*.09;if(D>0.&&B<0.){float h=(-B-sqrt(D))/A,y=o.y+d.y*h,v=.04+w*h;c+=uDay*1.25*edge(y,-3.9,-1.65,v)+uLamp*vec3(.35,.02,.03)*edge(y,-1.6,-.9,v);}return c;}
  vec2 f=o.xz-RO;float B=dot(f,d.xz),D=B*B-A*(dot(f,f)-87.4),h=(-B+sqrt(max(D,0.)))/A,y=o.y+d.y*h,v=.04+w*h;vec2 q=f+d.xz*h;return uLamp*.1+uDay*1.25*edge(y,.45,4.3,v)*smoothstep(.3,.36,dot(normalize(q),WD));}
#endif
void main(){
  int kind=int(vK.x+.5);float wear=1.,gloss=vK.y/255.,metal=K6?0.:vK.z/255.,px=length(fwidth(vP));vec3 P=vP,I=normalize(P-eye),n=normalize(vN),gn=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(gn,I)>0.)gn=-gn;if(dot(n,gn)<0.)n=-n;vec3 col=pow(vC,vec3(2.2));float alpha=1.;
  if(false);
#if H15
  else if(K15){vec4 t=texture2D(uSheet,vU);gl_FragColor=vec4(pow(mix(vC,t.rgb/max(t.a,.01),t.a),vec3(2.2))*uLamp*1.1,1.);}
#endif
#if H6
  else if(K6){gl_FragColor=vec4(col*uLamp*vK.z/60.,1.);}
#endif
#if H20
  else if(K20){vec3 c=lampsOf(P.xz,.004+px*.8)*(P.y>2.?1.:0.);vec3 d=vec3(I.x,-I.y,I.z);c+=caseSeen(P,d,px*.8)*(P.y>2.?.62:.5);gl_FragColor=vec4(c*uLamp,1.);}
#endif
#if H9
  else if(K9){gl_FragColor=vec4(uDay*vec3(1.5,1.6,1.65),.5);}
#endif
  else{
  if(false);
#if H3
  else if(K3){vec4 t=texture2D(uSheet,vU);vec2 du=dFdx(vU),dv=dFdy(vU);if(vK.w<.5&&du.x*dv.y-du.y*dv.x>0.)t=vec4(0.);col=mix(col,pow(t.rgb/max(t.a,.01),vec3(2.2)),t.a);}
#endif
#if H2
  else if(K2){float x=vU.x*vK.w*4.,f=fwidth(x),k=clamp(1.4-f*2.5,0.,1.),a=x*6.2832;col*=1.+k*.32*cos(a);vec3 u=dFdx(vP)*dFdx(x)+dFdy(vP)*dFdy(x);n=normalize(n+normalize(u+1e-6)*sin(a)*.38*k);}
#endif
#if H7
  else if(K7){float x=vU.x*vK.w*4.,f=fwidth(x),k=clamp(1.2-f*2.,0.,1.);col*=1.-.42*k*pow(abs(cos(x*3.1416)),6.);col*=.82+.3*vn(vec2(vU.x*90.,vU.y*5.))+.12*vn(vP.xy*3.);}
#endif
  // the engine: worn metal, streaked along; quilted plates in its mouth; the painted plate behind it with seams and rivets; painted steel
#if H17
  else if(K17){float a=vU.x*40.,s=vn(vec2(a*2.3,vU.y*7.))*.5+vn(vec2(a*9.,vU.y*19.))*.3+vn(P.xy*7.+P.zz*5.)*.2;col*=(.66+.62*s)*vec3(.70,.72,.75);col=mix(col,col*vec3(1.13,.97,.80),smoothstep(.45,.75,vn(vec2(a*.4,vU.y*5.)+3.))*.55);gloss*=.72+.4*s;}
#endif
#if H16
  else if(K16){vec2 q=vec2(vU.x*76.,vU.y*15.);float row=floor(q.y);q.x+=.5*mod(row,2.);vec2 i=floor(q),f=fract(q);float w=fwidth(q.y)*1.2,k=clamp(1.3-w*2.2,0.,1.),k2=clamp(1.3-fwidth(q.x)*2.2,0.,1.);float e=smoothstep(.0,.10+w,f.y)*smoothstep(1.,.93-w,f.y);col*=mix(.80,.62+.42*e,k)*mix(1.,.86+.14*smoothstep(0.,.08,f.x)*smoothstep(1.,.92,f.x),k2);col*=mix(1.,.80+.38*h1(i),k2)*(.80+.4*vn(vec2(vU.x*31.,vU.y*4.)));vec3 u=normalize(dFdx(vP)*dFdx(vU.y)+dFdy(vP)*dFdy(vU.y)+1e-6);n=normalize(n+u*(f.y-.5)*.34*k);}
#endif
#if H18
  else if(K18){vec2 q=P.yz-AX;float r=length(q),a=atan(q.y,q.x),w=px*1.2+.004;col*=.86+.2*vn(q*1.4)+.1*vn(q*9.);col*=1.-.10*smoothstep(.55,.8,vn(vec2(q.x*.6,q.y*4.)));if(r<3.9){vec2 g=mat2(.7071,.7071,-.7071,.7071)*q;float l=min(abs(abs(g.x)-.98),min(abs(g.y),abs(abs(g.y)-2.05)));col*=1.-.45*(1.-smoothstep(.004,.004+w,l))*min(1.,.02/w);}
    for(int i=0;i<4;i++){float R=i==0?3.80:i==1?4.10:i==2?4.52:4.93,m=floor(R*TAU_/.085);float c=(fract(a/TAU_*m)-.5)*R*TAU_/m;float f=1.-smoothstep(.009,.012+w,length(vec2(c,r-R)));col*=1.-.4*f*clamp(1.6-w*90.,0.,1.);}}
#endif
#if H19
  else if(K19){float s=vn(P.xy*2.1+P.zz)*.6+vn(P.zy*13.+P.xx*7.)*.4;col*=.86+.24*s;gloss*=.75+.4*s;}
#endif
#if H4
  else if(K4){vec2 w=P.xz;float e=.35;vec2 z=w*vec2(1.,.45)+.6*vec2(vn(w*1.1),vn(w*1.3+4.));vec3 q=vec3(vn(z*3.1)-.5,0.,vn(z*2.7+7.)-.5)+.8*vec3(vn(z*9.)-.5,0.,vn(z*8.+3.)-.5)+.6*vec3(vn(z*21.)-.5,0.,vn(z*19.+3.)-.5);n=normalize(n+q*e*.75);col*=.8+.3*vn(w*1.3);float g_=min(abs(fract(P.x/1.85)-.5),abs(fract(P.z/1.55)-.5));col*=.55+.45*smoothstep(.0,.035,g_);}
#endif
#if H10
  else if(K10){vec2 q=P.xz/vec2(.09,.05),i=floor(q);float f=clamp(1.2-px*24.,0.,1.);col*=mix(1.,.6+.8*h1(i),f)*mix(1.,.8+.4*h1(floor(q*.25)+3.),clamp(1.2-px*7.,0.,1.))*(.85+.3*vn(P.xz*1.3));}
#endif
#if H11
  else if(K11){vec3 a=abs(gn);vec2 q=a.y>.55?P.xz:a.z>a.x?P.xy:P.zy;col=stones(q,px);}
#endif
#if H12
  else if(K12)col=mars(vU.x*27.3,(1.-vU.y)*3.05,px);
#endif
  // tall walls: upright ribs up to a ledge, smooth panels above it
#if H13
  else if(K13&&vK.w>.5){float h=abs(gn.x)>.5?P.z:P.x,s=P.y-5.2;col*=.86+.12*vn(vec2(h*.7,P.y*.5))+.1*vn(vec2(h*5.,P.y*1.3));if(s<0.){float f=clamp(1.3-px*9.,0.,1.);col*=.9-.2*f*smoothstep(.25,.95,cos(h*20.944));}else{vec2 j=abs(fract(vec2(h/2.4,s/1.9))-.5)*vec2(2.4,1.9);col*=1.-.4*max(smoothstep(1.185-px,1.195,j.x),smoothstep(.935-px,.945,j.y))*min(1.,.03/px);}col*=1.-.45*smoothstep(.12+px,.1,abs(s));}
#endif
#if H13
  else if(K13){float y=abs(gn.y)>.6?P.x*.35:P.y,f=clamp(1.2-px*18.,0.,1.),b=floor(y/.14);col*=(.58+.62*fb(vec2(P.x*.9+P.z*.35,P.y*1.3+P.z*.8)))*(1.+f*(.12*(h1(vec2(b,3.))-.5)-.16*smoothstep(.9,1.,fract(y/.14))))*(.92+.16*vn(vec2(P.x*9.+P.z*7.,P.y*9.+P.z*3.)));}
#endif
#if H14
  else if(K14){float m=vn(P.xz*.6)*.5+vn(P.xz*2.3)*.5,f=clamp(1.-px*22.,0.,1.);col*=.82+.22*m+f*.5*(h1(floor(P.xz*52.))-.5);vec2 j=abs(fract(P.xz/3.2)-.5)*3.2;col*=1.-.35*smoothstep(1.592-px,1.598,max(j.x,j.y))*min(1.,.012/px);}
#endif
#if H5
  else if(K5){
    float m=vn(P.xz*.45)*.5+vn(P.xz*1.7)*.3+vn(P.xz*7.)*.2,busy=.75*exp(-pow((P.z-7.6)*.45,2.))+.75*exp(-pow((P.z-21.2)*.5,2.))+.45*exp(-pow((P.z-15.7)*.4,2.));vec4 cf=concrete(P.xz,px,vec2(7.4,6.6),min(1.,busy));wear=cf.z;
    col=vec3(.118,.114,.105)*cf.x*(1.+cf.y*vec3(.10,.01,-.12));
    vec3 blue=(MUS==1)?vec3(.035,.24,.56):vec3(.026,.135,.30);float r=length(P.xz-vec2(126.,15.7)),q=px+.01,lane=abs(P.z-15.75),bow=length(P.xz-vec2(161.5,4.));
    float b=max((1.-smoothstep(1.25-q,1.25+q,lane))*step(P.x,122.)*step(43.5,P.x),max(edge(r,3.3,5.1,q),edge(bow,16.,27.7,q)));col=mix(col,blue*(.85+.3*m),b*.93);
    float y=edge(lane,1.25,1.62,q)*step(P.x,121.)*step(43.5,P.x);col=mix(col,mix(vec3(.21,.22,.24),vec3(.8,.58,.04),step(fract(P.x/2.95),.5)),y);      // blue between two rows of yellow and grey fields
    if(r<3.3+q){vec2 d=P.xz-vec2(126.,15.7);vec3 c=d.x*d.y>0.?vec3(.8,.42,.02):vec3(.5,.028,.02);c=mix(c,vec3(.75,.72,.66),max(edge(d.x,-1.5,-.7,q)*edge(d.y,-1.7,1.7,q),edge(d.x,-.7,1.7,q)*edge(d.y,-.5,.5,q)));c*=1.-.8*edge(r,3.12,3.3,q);col=mix(c,col,smoothstep(3.3-q,3.3+q,r));wear*=mix(1.-.5*uBaked,1.,smoothstep(3.3-q,3.3+q,r));}
    // the pale round floor about the Moon with its dark edge, and from the Moon to the rocket's feet a dark lane between two yellow broken lines
    if(P.x<64.){float z=length(P.xz-vec2(24.3,15.7)),g=abs(P.z-15.8);if(z<16.1){float on=1.-smoothstep(15.1-q,15.1+q,z);col=mix(col,vec3(.36,.35,.345)*(.90+.16*m)*mix(1.,cf.x,.34),on);wear=mix(wear,.95+.25*(cf.z-.95),on);col=mix(col,vec3(.03),edge(z,15.1,15.9,q));}float s=step(27.3,P.x)*step(P.x,43.5);col=mix(col,vec3(.075,.078,.082)*(.85+.3*m),(1.-smoothstep(1.3-q,1.3+q,g))*s);col=mix(col,vec3(.8,.58,.04),edge(g,1.3,1.62,q)*s*step(fract((P.x-27.3)/2.95),.5));
      z*=1.247;if(z<4.4){vec3 c=vec3(.23,.21,.18)*(.55+.9*vn(P.xz*1.4)*vn(P.xz*4.+3.));c=mix(c,vec3(.03),edge(z,2.9,3.7,q));c=mix(c,vec3(.34,.27,.17),max(edge(z,2.86,2.95,q),edge(z,3.62,3.72,q)));col=mix(c,col,smoothstep(3.72-q,3.72+q,z));}}
    n=normalize(n+.006*vec3(vn(P.xz*3.)-.5,0.,vn(P.xz*3.+9.)-.5)+.010*vec3(vn(P.xz*.9+4.)-.5,0.,vn(P.xz*.9+13.)-.5));}
#endif
  vec3 L=vec3(0.),near=vec3(1.);float up=.5+.5*n.y,open_=vT.a;
#if H5
  if(K5&&uTail>.5&&P.x>90.){vec2 q=vec2((P.x-90.)/55.,(P.z-2.)/27.4);gBare=smoothstep(0.,.08,q.x);near=mix(vec3(1.),texture2D(uNear,q).rgb,gBare);}
  if(K5&&uMaps.x>.5&&P.x<LEN){float f=texture2D(uFeet,(P.xz-vec2(0.,2.))/vec2(145.1,27.4)).r;near*=mix(vec3(mix(.25,1.,f),mix(.18,1.,f),mix(.10,1.,f)),vec3(1.),gBare);}
#endif
#if MUS
  L=inFront(P,n,up);
#elif LOB_
  L=inLobby(P,n,up);if(uBaked>0.)L=mix(L,airL(P+n*.3,n)+(uDay*.15+uLamp*.12)*(.85-.15*n.y)+sunny(P,n),uBaked);
#elif HALL
  if(uBaked<1.){float w=north(P,n,112.1,140.1)+north(P,n,79.1,107.1)+north(P,n,46.1,74.1)+.4*north(P,n,14.,33.),e=east(P,n);vec2 v=AX-P.yz;vec2 hu=hull(P.x,1.6);float d=length(v),o=hu.y*clamp(hu.x/max(d,.1),0.,1.),shut=1.-.62*o*o*max(0.,dot(n.yz,v/max(d,.1)));
    float open=.65+.35*smoothstep(12.,90.,P.x);float far=(1.-smoothstep(12.,55.,P.x))*(K5?.8:1.);L=uDay*((1.35*w+1.1*e)*near.r+open*(.035+.055*(1.-up))*shut*near.b)+uLamp*((1.05+1.1*far)*lamps(P,n)*near.g+(.085+.05*(1.-up)+far*(.07+.05*(1.-up)))*shut*near.b);L*=1.22;if(K3&&P.y<4.8)L+=uLamp*.26;if(K5)L*=mix(.62,1.,gBare);if(P.y>12.2&&P.y<16.4&&abs(n.x)>.8){float x=(fract((P.x-4.)/8.)-.5)*8.,g=0.;for(int i=0;i<2;i++){vec3 d=vec3(-x,16.1-P.y,(i==0?5.:26.5)-P.z);float r=length(d);g+=max(0.,dot(n,d/r)+.15)/(1.+r*r*.16);}L+=uLamp*vec3(1.1,.95,.72)*1.5*g*(.45+1.1*vn(vec2(P.z*11.,P.y*.5+P.x)));}{vec2 z=P.xz-vec2(${Z.x.toFixed(2)},${Z.z.toFixed(2)});if(P.y<4.6&&P.y>.27&&dot(z,z)<8.4)L+=uLamp*(.7+.9*max(0.,dot(n,normalize(vec3(-z.x,4.6-P.y,-z.y+.01))))+.3*max(0.,.6-P.y*.2));}if(P.y<4.)L*=.82+.18*smoothstep(0.,1.5,P.y+max(0.,n.y)*2.);}
  if(uBaked>0.){vec3 B=K5||P.y<.05&&n.y>.7?ground(P):air(P+n*.34,n);B+=(uDay*.09+uLamp*(.07*LAMPK))*(.85+.15*n.y);if(K3&&P.y<4.8)B+=uLamp*.3;L=mix(L,B,uBaked);}
#endif
#if H4&&HALL
  if(K4&&uBaked<.5){L=L+uLamp*.05+uDay*.035;float x=(fract((P.x-4.)/8.)-.5)*8.;for(int i=0;i<2;i++){vec3 d=vec3(-x,-2.9,(i==0?5.:26.5)-P.z);float r=length(d);d/=r;L+=uLamp*2.6*max(0.,dot(n,d))/(1.+r*r*.3);col+=vec3(1.,.93,.80)*uLamp*pow(max(0.,dot(normalize(d-I),n)),26.)*1.7/(1.+r*r*.16);}}
#endif
  L*=mix(.12,1.,open_);float c=max(0.,-dot(n,I)),F=pow(1.-c,5.)*(K5?1.2*wear:K14?.38+.3*vn(P.xz*vec2(.9,2.3)):1.),rough=1.-gloss;vec3 r=reflect(I,n),E=L*.25;
#if MUS
  if(gloss>.15)E=seenFront(P+n*.02,r,K14?.05:.07+rough*.55);
#endif
#if LOB_||H8
  if(gloss>.15&&LOB)E=seenLobby(P+n*.02,r,K14?.05:.07+rough*.55);
#endif
#if HALL||H8
  if(gloss>.15&&!LOB)E=seen(P+n*.02,r,K4?.8:.07+rough*.55);
#endif
#if H8
  if(!LOB&&uBaked>0.)E=mix(E,all_(P+n*.02,r,1.),uBaked);
#endif
#if H5
  if(K5&&!LOB&&MUS==0){E=polish(P,r,E);if(uTail>.5&&P.x>100.)E=mix(E,tail(P,r,E),smoothstep(100.,110.,P.x));
#if FINE
    if(uMaps.y>.5)E=stand(P,r,E);
#endif
  }
#endif
#if HALL&&!H5||LOB_
  if(uBaked>0.&&gloss>.15){vec3 e=all_(P+n*.02,r,.6+rough*4.4);e*=min(1.,.2+3.*dot(L,vec3(.33)));E=mix(E,e,uBaked);}
#endif
  E*=mix(.25,1.,open_)*mix(1.,near.b,.6);
  if(false);
#if H8
  else if(K8){gl_FragColor=vec4(mix(E,vec3(.006)+uDay*.015,vK.w),.06+.5*F+.5*vK.w);}      // vK.w: thin black cloth
#endif
  else{vec3 base=K5||K14?vec3(K5&&!(MUS==1)?(HALL==1?.36:.17)*wear:.1):mix(vec3(.04),col,metal);if(K4)E*=.8;gl_FragColor=vec4((col+.006*uBaked)*L*(1.-metal*.72)+E*(base+(1.-base)*F*gloss)*mix(gloss,1.,metal),alpha);}
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,lt={hall:[0,1,2,3,4,6,7,15],floor:[5],rocket:[0,1,2,3,16,17,18,19],lobby:[0,1,2,3,6,10,14,15],glass:[8,9,20],museum:[0,1,2,3,4,6,10,11,12,13,14,15]},ut=(e,t)=>{let n=lt[e],r=e=>+!!e;return Array.from({length:21},(e,t)=>`#define H${t} ${r(n.includes(t))}
#define K${t} ${n.includes(t)?n.length>1?`(kind==${t})`:`true`:`false`}
`).join(``)+`#define FINE ${r(e===`floor`&&!t)}
#define MUS ${r(e===`museum`)}
#define LOB_ ${r(e===`lobby`)}
#define HALL ${r([`hall`,`floor`,`rocket`].includes(e))}
#define LOB ${e===`lobby`?`true`:e===`glass`?`(P.x>LEN+.2)`:`false`}
`+ct};function dt(e,[t,n,,r]=[C,b,y,S],i=0,a=!1){let o={uFrom:{value:new d(t[0],r,t[1])},uAlong:{value:new h(...n)},uDay:v.uDay,uLamp:v.uLamp,uSheet:{value:e},uNear:{value:null},uTail:{value:0},uFeet:{value:null},uStand:{value:null},uMaps:{value:new h},eye:{value:new d},uSun:{value:new d(0,-1,0)},uSunC:{value:new s(0,0,0)},...R()},c={},l=e=>c[e]??=new p({uniforms:o,vertexShader:st,fragmentShader:ut(e,a),side:2,name:`nocollide`,...e===`glass`?{transparent:!0,depthWrite:!1,forceSinglePass:!0}:{}});return{of:l,solid:l(i?`museum`:`hall`),uniforms:o,eye:o.eye.value,sun:o.uSun.value,sunC:o.uSunC.value}}export{ot as C,t as D,dt as E,n as O,at as S,le as T,q as _,J as a,it as b,Y as c,H as d,W as f,et as g,nt as h,ce as i,T as k,oe as l,U as m,ue as n,tt as o,X as p,Z as r,G as s,V as t,ae as u,K as v,se as w,rt as x,de as y};