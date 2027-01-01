// Pictures that are painted once and then only looked at take a quarter of the room in a format of the graphics chip's own: 4 by 4 dots in 16 bytes. They are painted while the game runs, so there is no file to
// convert beforehand, and the chip does it itself: a small program looks at the finished picture, every size of it, and gives back the blocks, some in each frame. Only when the last one is there do they take the
// place of the picture, and until then it is shown as it was.
// Which pictures: those of which src/letgo.js knows that nobody paints on them again (`sent`). No place is known here by name. Each is measured while it is turned: if the blocks can't hold it well enough, it stays as it is.
// three.js never hears of it. Its handle of the picture stays, and whoever takes hold of that gets the small one (`instead`). So pictures that are shared, put to sleep, sent again or given up need nothing special:
// the small one goes with the handle. Blocks cannot be read back from the chip, so those of pictures that nobody could paint again are kept here as well, pressed: src/readback.js takes them off the chip and hands them
// over again (`has` to `full`, the same questions as it asks of `Chip` in src/farground.js). Should somebody paint on one after all, it becomes an ordinary picture again and stays one.
import * as THREE from 'three';
import { RULES } from './regionrules.js';
import { fence } from './ready.js';
import { Chip, KINDS as PLAIN, WAIT, SENT } from './farground.js';
import { sent } from './letgo.js';

// Two kinds of blocks, for computers and for phones, and each in the variant that fits all pictures: BC7 (a line between two colours with 16 steps, or two lines of 8 steps) and ASTC 4 by 4
// (12 steps where nothing is transparent, else 8). [extension, with sRGB colours, without, does the size have to be a multiple of 4]
export const KINDS = [
  ['EXT_texture_compression_bptc', 'COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT', 'COMPRESSED_RGBA_BPTC_UNORM_EXT', true],
  ['WEBGL_compressed_texture_astc', 'COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR', 'COMPRESSED_RGBA_ASTC_4x4_KHR', false],
];

// ---- ASTC keeps five numbers of three values each in 8 bits, in an order of its own. From the description: which five are in these 8 bits?
export function five(T) { const b = (v, h, l = h) => v >> l & (1 << h - l + 1) - 1; let t4, t3, t2, t1, t0, C; if (b(T, 4, 2) === 7) { C = b(T, 7, 5) << 2 | T & 3; t4 = t3 = 2; } else { C = T & 31; if (b(T, 6, 5) === 3) { t4 = 2; t3 = b(T, 7); } else { t4 = b(T, 7); t3 = b(T, 6, 5); } }
  if ((C & 3) === 3) { t2 = 2; t1 = b(C, 4); t0 = b(C, 3) << 1 | b(C, 2) & ~b(C, 3) & 1; } else if (b(C, 3, 2) === 3) { t2 = 2; t1 = 2; t0 = C & 3; } else { t2 = b(C, 4); t1 = b(C, 3, 2); t0 = b(C, 1) << 1 | C & ~b(C, 1) & 1; } return [t0, t1, t2, t3, t4]; }
// The other way round: t0 + 3 t1 + 9 t2 + ... to the 8 bits
export const fives = () => { const l = new Array(243).fill(-1); for (let T = 255; T >= 0; T--) l[five(T).reduceRight((a, t) => a * 3 + t, 0)] = T; return l; };
// The 192 steps of a colour next to transparency, and for every one of 256 the step that is nearest.
export const step192 = v => { const t = v >> 6, m = v & 63, A = m & 1 ? 511 : 0, B = m >> 1 << 4 | m >> 5; const T = t * 5 + B ^ A; return A & 128 | T >> 2; };
export const near192 = () => { const l = Array.from({ length: 192 }, (_, v) => step192(v)); return Array.from({ length: 256 }, (_, c) => l.reduce((a, v, i) => Math.abs(v - c) < Math.abs(l[a] - c) ? i : a, 0)); };
const list = (name, l, size = Math.ceil(l.length / 4)) => `const uint ${name}[${size}]=uint[${size}](${Array.from({ length: size }, (_, i) => ((l[i * 4] || 0) + (l[i * 4 + 1] || 0) * 256 + (l[i * 4 + 2] || 0) * 65536 + (l[i * 4 + 3] || 0) * 16777216) + 'u').join()});uint ${name}_(int i){return ${name}[i>>2]>>(8*(i&3))&255u;}`;

const SHAPE = '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}';
// BC7 knows 64 ways to split a block in two, and which dot of the second part is the first to be written down.
const SPLIT = 'cccc 8888 eeee ecc8 c880 feec fec8 ec80 c800 ffec fe80 e800 ffe8 ff00 fff0 f000 f710 8e 7100 8ce 8c 7310 3100 8cce 88c 3110 6666 366c 17e8 ff0 718e 399c aaaa f0f0 5a5a 33cc 3c3c 55aa 9696 a55a 73ce 13c8 324c 3bdc 6996 c33c 9966 660 272 4e4 4e40 2720 c936 936c 39c6 639c 9336 9cc6 817e e718 ccf0 fcc 7744 ee22'.split(' ');
const FIRST = [...'fffffffffffffffff282288f28228822ff6828ff28222ff66268ff22fffff22f'].map(c => parseInt(c, 16));
// The steps between the two ends, how the ends are rounded, and how all of it is written down
const BC7 = () => `const float W[16]=float[16](0.,4.,9.,13.,17.,21.,26.,30.,34.,38.,43.,47.,51.,55.,60.,64.);
int many(){return 16;} float part(int k){return W[k];}
vec4 end_(vec4 e){vec4 a=clamp(round(e*.5),0.,127.)*2.,b=clamp(round((e-1.)*.5),0.,127.)*2.+1.;if(solid)return vec4(b.rgb,255.);vec4 x=a-e,y=b-e;return dot(x,x)<dot(y,y)?a:b;}
uvec4 write_(){if(two)return write2();uvec4 b=uvec4(0u);int p=0;uvec4 a=uvec4(E0),z=uvec4(E1);if(K[0]>7){uvec4 s=a;a=z;z=s;for(int i=0;i<16;i++)K[i]=15-K[i];}
put(b,p,64u,7);for(int i=0;i<4;i++){put(b,p,a[i]>>1,7);put(b,p,z[i]>>1,7);}put(b,p,a.x&1u,1);put(b,p,z.x&1u,1);for(int i=0;i<16;i++)put(b,p,uint(K[i]),i==0?3:4);return b;}`;
// Where more than two colours meet: two lines of 8 steps, one for each part of the block (mode 1)
const MORE = () => `const uint SPLIT[64]=uint[64](${SPLIT.map(v => '0x' + v + 'u').join()});const int FIRST[64]=int[64](${FIRST.join()});const float V[8]=float[8](0.,9.,18.,27.,37.,46.,55.,64.);
bool two=false;int cut=0;uvec3 A2[2],Z2[2];uint P2[2];
vec3 wide(uvec3 e,uint p){uvec3 v=e<<1|p;return vec3(v<<1|v>>6);}
uvec3 six(vec3 e,uint p){return uvec3(clamp(round((e*127./255.-float(p))*.5),0.,63.));}
void lines(uint M,out vec3 m[2],out vec3 a[2],out float left){vec3 D[2],O[2];float n[2];left=0.;for(int s=0;s<2;s++){m[s]=vec3(0.);D[s]=vec3(0.);O[s]=vec3(0.);n[s]=0.;}
for(int i=0;i<16;i++){int s=int(M>>i&1u);m[s]+=c[i].rgb;n[s]+=1.;}m[0]/=n[0];m[1]/=n[1];for(int i=0;i<16;i++){int s=int(M>>i&1u);vec3 d=c[i].rgb-m[s];D[s]+=d*d;O[s]+=d.xxy*d.yzz;}
for(int s=0;s<2;s++){vec3 d=D[s],o=O[s],x=d.x>=d.y&&d.x>=d.z?vec3(d.x,o.x,o.y):d.y>=d.z?vec3(o.x,d.y,o.z):vec3(o.y,o.z,d.z);for(int i=0;i<4;i++){x=vec3(dot(x,vec3(d.x,o.x,o.y)),dot(x,vec3(o.x,d.y,o.z)),dot(x,vec3(o.y,o.z,d.z)));float g=max(abs(x.x),max(abs(x.y),abs(x.z)));if(g<=0.)break;x/=g;}
float q=dot(x,x);if(q>0.){x/=sqrt(q);left+=max(0.,d.x+d.y+d.z-dot(x,vec3(dot(x,vec3(d.x,o.x,o.y)),dot(x,vec3(o.x,d.y,o.z)),dot(x,vec3(o.y,o.z,d.z)))));}a[s]=x;}}
void more(inout float best,inout float worst){vec3 m[2],a[2],M[2],X[2];float left,least=best;int at=-1;for(int i=0;i<64;i++){lines(SPLIT[i],m,a,left);if(left<least){least=left;at=i;M=m;X=a;}}if(at<0)return;
float all=0.,most=0.;int k[16];uvec3 A[2],Z[2];uint P[2];for(int s=0;s<2;s++){float lo=0.,hi=0.;for(int i=0;i<16;i++)if(int(SPLIT[at]>>i&1u)==s){float t=dot(c[i].rgb-M[s],X[s]);lo=min(lo,t);hi=max(hi,t);}vec3 e=clamp(M[s]+X[s]*lo,0.,255.),f=clamp(M[s]+X[s]*hi,0.,255.);float here=1e9,far=0.;
for(int r=0;r<2;r++){for(uint p=0u;p<2u;p++){uvec3 x=six(e,p),y=six(f,p);vec3 u=wide(x,p),v=wide(y,p),d=v-u;float q=dot(d,d),sum=0.,w=0.;int j[16];for(int i=0;i<16;i++)if(int(SPLIT[at]>>i&1u)==s){j[i]=q>0.?int(clamp(round(dot(c[i].rgb-u,d)/q*7.),0.,7.)):0;vec3 g=floor((u*(64.-V[j[i]])+v*V[j[i]]+32.)/64.)-c[i].rgb;float h=dot(g,g);sum+=h;w=max(w,h);}
if(sum<here){here=sum;far=w;A[s]=x;Z[s]=y;P[s]=p;for(int i=0;i<16;i++)if(int(SPLIT[at]>>i&1u)==s)k[i]=j[i];}}
if(r==0){float p=0.,q=0.,t=0.;vec3 u=vec3(0.),v=vec3(0.);for(int i=0;i<16;i++)if(int(SPLIT[at]>>i&1u)==s){float w=V[k[i]]/64.,o=1.-w;p+=o*o;q+=o*w;t+=w*w;u+=o*c[i].rgb;v+=w*c[i].rgb;}float d=p*t-q*q;if(abs(d)<1e-4)break;e=clamp((u*t-v*q)/d,0.,255.);f=clamp((v*p-u*q)/d,0.,255.);}}all+=here;most=max(most,far);}
if(all<best){best=all;worst=most;two=true;cut=at;A2=A;Z2=Z;P2=P;K=k;}}
uvec4 write2(){uvec4 b=uvec4(0u);int p=0;for(int s=0;s<2;s++)if(K[s==0?0:FIRST[cut]]>3){uvec3 t=A2[s];A2[s]=Z2[s];Z2[s]=t;for(int i=0;i<16;i++)if(int(SPLIT[cut]>>i&1u)==s)K[i]=7-K[i];}
put(b,p,2u,2);put(b,p,uint(cut),6);for(int i=0;i<3;i++)for(int s=0;s<2;s++){put(b,p,A2[s][i],6);put(b,p,Z2[s][i],6);}put(b,p,P2[0],1);put(b,p,P2[1],1);for(int i=0;i<16;i++)put(b,p,uint(K[i]),i==0||i==FIRST[cut]?2:3);return b;}`;
const ASTC = () => `const float W[12]=float[12](0.,5.,11.,17.,23.,28.,36.,41.,47.,53.,59.,64.);const float V[8]=float[8](0.,9.,18.,27.,37.,46.,55.,64.);const uint C[12]=uint[12](0u,4u,8u,2u,6u,10u,11u,7u,3u,9u,5u,1u);
${list('FIVE', fives())}${list('NEAR', near192())}
int many(){return solid?12:8;} float part(int k){return solid?W[k]:V[k];}
float step_(uint v){uint t=v>>6,m=v&63u,A=(m&1u)*511u,T=(t*5u+(m>>1<<4|m>>5))^A;return float(A&128u|T>>2);}
vec4 end_(vec4 e){e=clamp(round(e),0.,255.);if(solid)return vec4(e.rgb,255.);return vec4(step_(NEAR_(int(e.r))),step_(NEAR_(int(e.g))),step_(NEAR_(int(e.b))),step_(NEAR_(int(e.a))));}
void threes(inout uvec4 b,inout int p,uint v[5],int n,int count){uint m=(1u<<n)-1u,T=FIVE_(int((v[0]>>n)+3u*(v[1]>>n)+9u*(v[2]>>n)+27u*(v[3]>>n)+81u*(v[4]>>n)));
put(b,p,v[0]&m,n);put(b,p,T&3u,2);if(count>1){put(b,p,v[1]&m,n);put(b,p,T>>2&3u,2);}if(count>2){put(b,p,v[2]&m,n);put(b,p,T>>4&1u,1);}if(count>3){put(b,p,v[3]&m,n);put(b,p,T>>5&3u,2);put(b,p,v[4]&m,n);put(b,p,T>>7,1);}}
uint turn(uint v){v=(v>>1&0x55555555u)|(v&0x55555555u)<<1;v=(v>>2&0x33333333u)|(v&0x33333333u)<<2;v=(v>>4&0x0f0f0f0fu)|(v&0x0f0f0f0fu)<<4;v=(v>>8&0x00ff00ffu)|(v&0x00ff00ffu)<<8;return v>>16|v<<16;}
uvec4 write_(){uvec4 b=uvec4(0u),w=uvec4(0u);int p=0,q=0;vec4 a=E0,z=E1;if(dot(a.rgb,vec3(1.))>dot(z.rgb,vec3(1.))){vec4 s=a;a=z;z=s;for(int i=0;i<16;i++)K[i]=many()-1-K[i];}uvec4 A=uvec4(a),Z=uvec4(z);uint v[5];
put(b,p,solid?0x251u:0x53u,11);put(b,p,0u,2);put(b,p,solid?8u:12u,4);
if(solid){for(int i=0;i<3;i++){put(b,p,A[i],8);put(b,p,Z[i],8);}for(int i=0;i<16;i+=5){for(int j=0;j<5;j++)v[j]=i+j<16?C[K[i+j]]:0u;threes(w,q,v,2,i<15?5:1);}}
else{uvec4 c=uvec4(NEAR_(int(A.r)),NEAR_(int(A.g)),NEAR_(int(A.b)),NEAR_(int(A.a))),d=uvec4(NEAR_(int(Z.r)),NEAR_(int(Z.g)),NEAR_(int(Z.b)),NEAR_(int(Z.a)));v=uint[5](c.r,d.r,c.g,d.g,c.b);threes(b,p,v,6,5);v=uint[5](d.b,c.a,d.a,0u,0u);threes(b,p,v,6,3);for(int i=0;i<16;i++)put(w,q,uint(K[i]),3);}
return b|uvec4(turn(w.w),turn(w.z),turn(w.y),turn(w.x));}`;
// One dot of what this draws is one block. The line between the two ends first runs along the direction in which the 16 dots differ most, then it is moved twice to where it fits them best.
// Where nothing is to be seen the colour does not matter: it takes that of the dots beside it. `bad`: how far off the block is, in the mean and at its worst dot, in steps of 1/255 times 4 and 1.
const TURN = kind => `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform sampler2D map;uniform ivec4 at;uniform ivec2 off;layout(location=0) out uvec4 block;layout(location=1) out vec4 bad;
bool solid;int K[16];vec4 E0,E1;vec4 c[16];
void put(inout uvec4 b,inout int p,uint v,int n){int i=p>>5,s=p&31;b[i]|=v<<s;if(s+n>32)b[i+1]|=v>>(32-s);p+=n;}
${kind ? ASTC() : MORE() + BC7()}
float err(vec4 a,vec4 b,bool keep,out float worst){vec4 d=b-a;float q=dot(d,d),s=0.;int n=many()-1;worst=0.;for(int i=0;i<16;i++){int k=q>0.?int(clamp(round(dot(c[i]-a,d)/q*float(n)),0.,float(n))):0;float w=part(k);vec4 r=floor((a*(64.-w)+b*w+32.)/64.)-c[i];r.rgb*=c[i].a/255.;float e=dot(r,r);s+=e;worst=max(worst,e);if(keep)K[i]=k;}return s;}
void main(){
ivec2 B=(ivec2(gl_FragCoord.xy)-off+at.xy)*4,most=textureSize(map,at.z)-1;vec4 m=vec4(0.);solid=true;
for(int i=0;i<16;i++){vec4 v=texelFetch(map,min(B+ivec2(i&3,i>>2),most),at.z);if(at.w==1)v.rgb=mix(v.rgb*12.92,1.055*pow(max(v.rgb,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,v.rgb));v=round(v*255.);c[i]=v;if(v.a<255.)solid=false;m+=vec4(v.rgb*v.a,v.a);}
vec3 near=m.a>0.?m.rgb/m.a:c[0].rgb;m=vec4(0.);for(int i=0;i<16;i++){if(c[i].a==0.)c[i].rgb=near;m+=c[i]/16.;}
mat4 S=mat4(0.);for(int i=0;i<16;i++){vec4 d=c[i]-m;S+=outerProduct(d,d);}
int l=0;for(int i=1;i<4;i++)if(S[i][i]>S[l][l])l=i;vec4 x=S[l];for(int i=0;i<8;i++){x=S*x;float g=max(max(abs(x.x),abs(x.y)),max(abs(x.z),abs(x.w)));if(g<=0.)break;x/=g;}
float g=dot(x,x),lo=0.,hi=0.;if(g>0.){x/=sqrt(g);for(int i=0;i<16;i++){float t=dot(c[i]-m,x);lo=min(lo,t);hi=max(hi,t);}}
vec4 a=end_(m+x*lo),b=end_(m+x*hi);E0=a;E1=b;float worst,w2,best=err(a,b,true,worst);
for(int r=0;r<2&&best>0.;r++){float p=0.,q=0.,s=0.;vec4 u=vec4(0.),v=vec4(0.);for(int i=0;i<16;i++){float w=part(K[i])/64.,o=1.-w;p+=o*o;q+=o*w;s+=w*w;u+=o*c[i];v+=w*c[i];}float d=p*s-q*q;if(abs(d)<1e-4)break;
a=end_(clamp((u*s-v*q)/d,0.,255.));b=end_(clamp((v*p-u*q)/d,0.,255.));float e=err(a,b,false,w2);if(e>=best)break;best=err(a,b,true,worst);E0=a;E1=b;}
${kind ? '' : 'if(solid&&best>100.)more(best,worst);'}
bad=vec4(min(sqrt(best/16.)*4./255.,1.),min(sqrt(worst)/255.,1.),0.,1.);block=write_();}`;

const SEEN = { [THREE.RepeatWrapping]: 'REPEAT', [THREE.ClampToEdgeWrapping]: 'CLAMP_TO_EDGE', [THREE.MirroredRepeatWrapping]: 'MIRRORED_REPEAT' }, side = (n, l) => Math.max(1, n >> l), FEW = 5;      // the smallest sizes, which stay on the chip while a picture sleeps
const flow = (Kind, b) => new Response(new Blob([].concat(b)).stream().pipeThrough(new Kind('deflate-raw'))).arrayBuffer().then(b => new Uint8Array(b));
// All sizes of a picture in pieces of at most `wide` blocks across, put together to sheets of at most `high` rows: [[{ level, x, y, w, h, row }], ...], in blocks
export function sheets(w, h, levels, wide, high) {
  const out = []; let s = [], row = 0; for (let l = 0; l < levels; l++) { const W = Math.ceil(side(w, l) / 4), H = Math.ceil(side(h, l) / 4); for (let x = 0; x < W; x += wide) for (let y = 0; y < H;) { if (row === high) { out.push(s); s = []; row = 0; } const n = Math.min(H - y, high - row); s.push({ level: l, x, y, w: Math.min(wide, W - x), h: n, row }); row += n; y += n; } } if (s.length) out.push(s); return out;
}

// What is done on the graphics chip.
export class Press {
  constructor(renderer, kinds = KINDS) {
    const gl = renderer.getContext(), i = kinds.findIndex(k => k && renderer.extensions.has(k[0])); Object.assign(this, { renderer, gl, state: renderer.state, can: i >= 0 && !!gl.getBufferSubData, whole: new WeakMap() }); if (!this.can) return;
    const [name, srgb, plain, by4] = kinds[i], X = renderer.extensions.get(name); Object.assign(this, { kind: i, by4, srgb: X[srgb], plain: X[plain], most: renderer.capabilities.maxTextureSize }); this.stand(gl);
  }
  // Whoever takes hold of a picture that has been turned gets the small one.
  stand(gl) {
    const { whole } = this, bind = gl.bindTexture, drop = gl.deleteTexture, paint = gl.texSubImage2D; this.bind = bind; this.erase = drop; gl.bindTexture = function (k, x) { return bind.call(this, k, x?.instead || x); };
    gl.deleteTexture = function (x) { if (x) { x.gone = true; x.pack = null; for (const k of ['instead', 'tiny']) if (x[k]) { drop.call(this, x[k]); x[k] = null; } } return drop.call(this, x); };
    gl.texSubImage2D = function (k, l, ...a) { const y = k === gl.TEXTURE_2D ? gl.getParameter(gl.TEXTURE_BINDING_2D) : null, back = y && whole.get(y); if (back) back(); return paint.call(this, k, l, ...a); };
  }
  handle(t) { return this.renderer.properties.get(t).__webglTexture; }
  // Built beside the game, where the browser can do that. True when it is there.
  ready(wide, high) {
    const { gl, renderer } = this; if (this.on) return true; if (!this.prog) { const p = this.prog = gl.createProgram(); this.parts = [[gl.VERTEX_SHADER, SHAPE], [gl.FRAGMENT_SHADER, TURN(this.kind)]].map(([k, s]) => { const q = gl.createShader(k); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); return q; }); gl.linkProgram(p); const P = renderer.extensions.has('KHR_parallel_shader_compile') && renderer.extensions.get('KHR_parallel_shader_compile'); this.there = P ? () => gl.getProgramParameter(p, P.COMPLETION_STATUS_KHR) : fence(renderer); return false; }
    if (!this.there()) return false; const p = this.prog; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { this.can = false; throw new Error('the program is refused: ' + this.parts.map(q => gl.getShaderInfoLog(q)).join(' ')); } for (const q of this.parts) gl.deleteShader(q);
    this.u = ['map', 'at', 'off'].map(n => gl.getUniformLocation(p, n)); this.frame = gl.createFramebuffer(); this.box = gl.createBuffer(); this.air = gl.createVertexArray(); this.sheet(wide, high); if (this.can) this.first(); return this.on = true;
  }
  // The first use of the program stops the picture for a tenth of a second. So it turns a single block at once, before anybody plays.
  first() { const { gl, state } = this, x = gl.createTexture(); state.activeTexture(gl.TEXTURE0); state.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 4, 4); this.turn(x, [{ level: 0, x: 0, y: 0, w: 1, h: 1, row: 0 }], true); this.drop(x); }
  sheet(wide, high) {
    const { gl } = this; this.size = wide * high; const s = this.sheet_ = [gl.RGBA32UI, gl.RGBA8].map(f => { const x = gl.createTexture(); this.state.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, f, wide, high); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return x; });
    this.state.bindFramebuffer(gl.FRAMEBUFFER, this.frame); s.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0)); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); const whole = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; this.renderer.setRenderTarget(this.renderer.getRenderTarget());
    if (!whole) { this.can = false; throw new Error('the chip cannot draw blocks'); } this.bytes = new Uint8Array(wide * high * 20);
  }
  // The pieces of one sheet are turned and lie ready to be fetched. Gives a function that says when.
  turn(x, sheet, srgb) {
    const { gl, state, renderer } = this, air = gl.getParameter(gl.VERTEX_ARRAY_BINDING); let n = 0;
    state.setBlending(THREE.NoBlending); state.setCullFace(THREE.CullFaceNone); state.buffers.depth.setTest(false); state.buffers.stencil.setTest(false); state.buffers.color.setMask(true); state.setScissorTest(false); state.bindFramebuffer(gl.FRAMEBUFFER, this.frame); state.useProgram(this.prog); gl.bindVertexArray(this.air); state.activeTexture(gl.TEXTURE0); state.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(this.u[0], 0);
    for (const q of sheet) { gl.viewport(0, q.row, q.w, q.h); gl.uniform4i(this.u[1], q.x, q.y, q.level, srgb ? 1 : 0); gl.uniform2i(this.u[2], 0, q.row); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.box); gl.bufferData(gl.PIXEL_PACK_BUFFER, this.size * 20, gl.STREAM_READ); gl.readBuffer(gl.COLOR_ATTACHMENT0); for (const q of sheet) { q.from = n; gl.readPixels(0, q.row, q.w, q.h, gl.RGBA_INTEGER, gl.UNSIGNED_INT, n); n += q.w * q.h * 16; }
    gl.readBuffer(gl.COLOR_ATTACHMENT1); sheet.blocks = n; for (const q of sheet) { gl.readPixels(0, q.row, q.w, q.h, gl.RGBA, gl.UNSIGNED_BYTE, n); n += q.w * q.h * 4; } sheet.bytes = n; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.bindVertexArray(air); const v = renderer.getCurrentViewport(AT); gl.viewport(v.x, v.y, v.z, v.w); renderer.setRenderTarget(renderer.getRenderTarget()); return fence(renderer);
  }
  // Fetching waits until the chip has got through all it has been given, by anybody. So that is asked first: has it done everything of the last frame?
  idle() { if (!this.asked) { this.asked = true; Promise.resolve().then(() => { this.asked = false; this.done = fence(this.renderer); }); } const d = this.done; this.done = null; return !!d?.(); }
  fetch(sheet) { const { gl } = this, b = this.bytes.subarray(0, sheet.bytes); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.box); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, b); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); return b; }
  // An empty picture, seen the same way as t
  fresh(q) {
    const { gl, state } = this, { t } = q, P = gl.TEXTURE_2D, x = gl.createTexture(), F = this.renderer.extensions.has('EXT_texture_filter_anisotropic') && this.renderer.extensions.get('EXT_texture_filter_anisotropic'); state.bindTexture(P, x); gl.texStorage2D(P, q.levels, q.srgb ? this.srgb : this.plain, q.w, q.h);
    gl.texParameteri(P, gl.TEXTURE_WRAP_S, gl[SEEN[t.wrapS]]); gl.texParameteri(P, gl.TEXTURE_WRAP_T, gl[SEEN[t.wrapT]]); gl.texParameteri(P, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(P, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (F && t.anisotropy > 1) gl.texParameterf(P, F.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(t.anisotropy, this.renderer.capabilities.getMaxAnisotropy())); return x;
  }
  lay(q, y, sheet, b) { const { gl, state } = this, f = q.srgb ? this.srgb : this.plain; state.bindTexture(gl.TEXTURE_2D, y); for (const p of sheet) { const W = side(q.w, p.level), H = side(q.h, p.level); gl.compressedTexSubImage2D(gl.TEXTURE_2D, p.level, p.x * 4, p.y * 4, Math.min(p.w * 4, W - p.x * 4), Math.min(p.h * 4, H - p.y * 4), f, b.subarray(p.from, p.from + p.w * p.h * 16)); } }
  drop(y) { this.state.unbindTexture(); this.gl.deleteTexture(y); }
  ok() { const { gl } = this; return !gl.isContextLost(); }
  // From here on everybody who draws with this picture gets the other one: also where it lies ready at this moment.
  swap(x, y, old = x) { const { gl, bind } = this, unit = gl.getParameter(gl.ACTIVE_TEXTURE), n = this.renderer.capabilities.maxTextures; for (let i = 0; i < n; i++) { gl.activeTexture(gl.TEXTURE0 + i); if (gl.getParameter(gl.TEXTURE_BINDING_2D) === old) bind.call(gl, gl.TEXTURE_2D, y); } gl.activeTexture(unit); }
  put(q, y) { const { gl } = this, { x } = q, old = x.instead || x; this.state.unbindTexture(); this.swap(x, y, old); if (old !== x.tiny) this.erase.call(gl, old); x.instead = y; this.whole.set(y, () => this.back(q)); }
  // Somebody paints on it after all: an ordinary picture takes its place at once.
  back(q) {
    const { gl, bind } = this, { x } = q, old = x.instead, P = gl.TEXTURE_2D, z = gl.createTexture(), way = [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_MAG_FILTER, gl.TEXTURE_MIN_FILTER].map(k => [k, gl.getTexParameter(P, k)]); bind.call(gl, P, z); gl.texStorage2D(P, q.levels, q.srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, q.w, q.h); for (const [k, v] of way) gl.texParameteri(P, k, v);
    bind.call(gl, P, old); this.swap(x, z, old); gl.deleteTexture(old); if (x.tiny && x.tiny !== old) gl.deleteTexture(x.tiny); x.tiny = null; x.instead = z; x.pack = null; q.moved?.();
  }
  // From here on the blocks are the picture. `blocks`: all of them, pressed, if nobody could paint it again. Then its smallest sizes stay beside them as they are.
  take(q, y, blocks, moved) { const { x } = q; q.moved = moved; if (blocks) { const k = Math.max(1, q.levels - FEW), c = this.plain_ ||= new Chip(this.renderer); x.tiny = c.fresh({ ...q, kind: KIND[+q.srgb] }, k); for (let l = 0; l < q.levels - k; l++) c.look(x, k + l, () => this.gl.copyTexSubImage2D(this.gl.TEXTURE_2D, l, 0, 0, 0, 0, side(q.w, k + l), side(q.h, k + l))); x.pack = { q, blocks }; } this.put(q, y); }
  // ---- for src/readback.js
  has(t) { const x = this.handle(t); return !!x?.pack && !x.gone; }
  at(c) { return this.handle(c.t); }
  *read(c) { return this.at(c).pack.blocks; }
  cut(c, k) { const x = this.at(c), { q } = x.pack; if (x.instead === x.tiny) return; this.put(q, x.tiny); c.k = k; }
  *full(c) {
    const x = this.at(c), { q, blocks } = x.pack, { sheets } = q; let d, bad, n = 0; flow(DecompressionStream, blocks).then(b => { d = b; }, e => { bad = e; }); while (!d && !bad) yield WAIT; if (bad) throw bad; const same = () => this.has(c.t) && this.handle(c.t) === x && x.instead === x.tiny; if (!same()) return; const y = this.fresh(q); let done = false;
    try { for (const s of sheets) { this.lay(q, y, s, d.subarray(n, n += s.blocks)); yield SENT; if (!same()) return; } this.put(q, y); c.k = 0; done = true; } finally { if (!done) this.drop(y); }
  }
}
const AT = new THREE.Vector4(), KIND = [PLAIN[''], PLAIN.srgb];

export class Squeeze {
  // hurry: () => does somebody wait to arrive?; ours: t => may this picture be turned? hold: t => is somebody else busy with it? quiet: () => has the chip little to do? Else it waits: nobody misses it, and while something new is built the picture would stop
  constructor({ renderer, kind = 0, hurry = () => false, ours = () => true, hold = () => false, quiet = () => true, rules = RULES, press = new Press(renderer), list = sent, now = () => performance.now() }) { Object.assign(this, { press, hurry, ours, hold, quiet, rules: rules.squeeze, list, now, high: rules.squeeze.rows[kind === 1 ? 1 : 0], wait: [], job: null, never: new WeakSet(), stat: { turned: 0, kept: 0, dots: 0, longest: 0 } }); }
  // What is this picture, and can it be turned?
  look(t) {
    const P = this.press, x = P.handle(t), [w, h] = t.userData.later || t.userData.dots || [0, 0]; if (!x || x.instead || x.gone || this.never.has(t.source) || w * h < this.rules.least || Math.max(w, h) > P.most || P.by4 && (w % 4 || h % 4)) return null;
    if (t.format !== THREE.RGBAFormat || t.internalFormat || t.type !== THREE.UnsignedByteType || t.premultiplyAlpha || t.magFilter !== THREE.LinearFilter || t.minFilter !== THREE.LinearMipmapLinearFilter || !t.generateMipmaps) return null;
    return { t, x, w, h, levels: Math.floor(Math.log2(Math.max(w, h))) + 1, srgb: t.colorSpace === THREE.SRGBColorSpace, v: t.source.version };
  }
  same(q) { return !q.x.gone && this.press.handle(q.t) === q.x && q.t.source.version === q.v; }
  on(t) { return this.job?.q.t === t; }
  // In steps, with a pause wherever there is something to wait for
  *work(q) {
    const P = this.press, { bad, share } = this.rules; const keep = !q.t.userData.later && typeof CompressionStream !== 'undefined' ? [] : null; let y = null, done = false, off = 0, blocks = null;
    try {
      y = P.fresh(q); yield;
      q.sheets = sheets(q.w, q.h, q.levels, this.rules.wide, this.high); for (const s of q.sheets) {
        const there = P.turn(q.x, s, q.srgb); let late = 0; do yield; while (!there() || this.hurry() || !P.idle() && ++late < 12); if (!this.same(q) || !P.ok()) return; const b = P.fetch(s); for (let i = s.blocks; i < b.length; i += 4) if (b[i] > bad * 4) off++;
        if (off > share * q.w * q.h / 12) { this.never.add(q.t.source); this.stat.kept++; return; } P.lay(q, y, s, b); keep?.push(b.slice(0, s.blocks));
      }
      if (keep) { let bad = false; flow(CompressionStream, keep).then(b => { blocks = b; }, () => { bad = true; }); keep.length = 0; while (!blocks && !bad) yield; }
      if (!this.same(q)) return; P.take(q, y, blocks, () => { this.never.add(q.t.source); this.stat.turned--; }); done = true; this.stat.turned++; this.stat.dots += q.w * q.h;
    } finally { if (!done && y) P.drop(y); }
  }
  there() { try { return this.press.ready(this.rules.wide, this.high); } catch (e) { console.warn('Pictures stay as they are', e); return false; } }      // `can` is false from then on
  // ---- every picture
  step() {
    if (!this.press.can) { this.list.clear(); return; } const t = this.now(); if (this.rest > 0) { this.rest--; return; } for (const p of this.list) this.wait.push({ t: p, at: t }); this.list.clear(); if (!this.there() || (this.hurry() ? !this.job : !this.quiet())) return;
    try {
      if (this.job) { const { q } = this.job; if (this.job.next().done) { this.job = null; if (!q.x.instead && !this.never.has(q.t.source) && this.press.handle(q.t)) this.list.add(q.t); /* its place on the chip has changed meanwhile */ } }
      else if (this.wait.length) { let q = null, w = null, rest = []; for (const e of this.wait) { if (this.hold(e.t)) { rest.push(e); continue; } const l = this.look(e.t); if (!l) continue; rest.push(e); if (t - e.at > this.rules.after * 1000 && (!q || l.w * l.h > q.w * q.h)) { q = l; w = e; } } this.wait = rest; if (q) { rest.splice(rest.indexOf(w), 1); if (this.ours(q.t)) this.job = Object.assign(this.work(q), { q }); } }
    } catch (e) { this.job = null; if (!this.told) console.warn('A picture stays as it is', e); this.told = true; }
    const d = this.now() - t; if (d > 3) this.rest = 10; /* fetching waits for the chip, which has a lot to do just now */ this.stat.longest = Math.max(this.stat.longest, d);
  }
}
