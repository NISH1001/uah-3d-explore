import * as THREE from 'three';
import { light } from '../fitlight.js';
import { O, U, FLOOR } from './museum.js';

// Rooms of the museum whose light was worked out once in Blender (tools/bake_room.mjs). A room is a Shape as everywhere; what is flat and large has a place on a picture of the light,
// every other corner has one dot on a second one, and what shines sees a small picture of the whole room. The pictures lie in public/data: <room>_light, _dots, _probe, and where something is printed _picture, with _picture_small for phones.
// A room with windows has two lights, the lamps' and the sky's: in each of its pictures the sky's lies below the lamps', and the hour says how much of it is added.
export const WIDTH = 1024, ROW = 512, TOP = 8, SHINE = 16;      // of the sheets; the brightest light they hold
const DENSE = { 11: 44, 12: 24, 10: 26, 20: 26 };      // dots to a metre on some kinds of surface, 13 on others
// What is as wide as its lettering must not have a place on the sheet, because the baker has no letters to measure: give it INK or BOARD.
export const INK = [3, 60, 0, 1], BOARD = [0, 130, 0, 1];
// where the light of each corner lies: [u, v] on the sheet, or -1 for those with a dot of their own. The baker and the game both ask here, so both agree.
export function places(s) {
  const L = new Float32Array(s.n * 2).fill(-1), l = [], P = s.P, d = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
  for (let t = 0; t + 5 < s.I.length; t += 3) { const i = s.I[t]; if (s.I[t + 1] !== i + 2 || s.I[t + 2] !== i + 1 || s.I[t + 3] !== i || s.I[t + 4] !== i + 3 || s.I[t + 5] !== i + 2) continue; const k = s.K[i * 4], w = Math.max(d(i, i + 1), d(i + 3, i + 2)), h = Math.max(d(i, i + 3), d(i + 1, i + 2)), m = DENSE[k] || 13; if (k === 6 || k === 15 || (k === 0 || k === 3) && s.K[i * 4 + 3] === 1 || w * h < .3 || Math.min(w, h) < .14) continue; l.push([i, Math.min(1000, Math.max(5, Math.ceil(w * m))), Math.min(1000, Math.max(5, Math.ceil(h * m)))]); t += 3; }
  l.sort((a, b) => b[2] - a[2] || b[1] - a[1] || a[0] - b[0]); let x = 0, y = 0, row = 0; for (const r of l) { if (x + r[1] + 4 > WIDTH) { x = 0; y += row; row = 0; } r.push(x + 2, y + 2); x += r[1] + 4; row = Math.max(row, r[2] + 4); }
  const H = Math.ceil((y + row) / 4) * 4 || 4; for (const [i, w, h, X, Y] of l) [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, v], j) => { L[(i + j) * 2] = (X + .5 + u * (w - 1)) / WIDTH; L[(i + j) * 2 + 1] = (Y + .5 + v * (h - 1)) / H; }); return { L, H, charts: l };
}
// the printed ground: metres along the wall and away from it, running on down the sides of a block. The baker uses the same rule.
export const SOIL = [48.4, 17, -52.95, 5];

const f = x => { const s = (+x).toFixed(4); return x < 0 ? `(${s})` : s; };
// The light is read at the middle of what a pixel covers (centroid): at the edges of a surface it would else be read beyond its end, which shows as dark dashes that shimmer when one walks.
const vert = `attribute vec4 side,tint,make;attribute vec2 spot,lit;uniform highp sampler2D uDots;uniform vec3 uFrom,uSky;uniform float uRows;uniform vec2 uAlong;varying vec3 vP,vN,vC;centroid varying vec3 vB;varying vec2 vU;centroid varying vec2 vL;flat varying vec4 vK;
void main(){vec3 q=position-uFrom;vP=vec3(dot(q.xz,uAlong),q.y,dot(q.xz,vec2(-uAlong.y,uAlong.x)));vN=side.xyz;vC=tint.rgb;vU=spot;vL=lit;vK=make;vB=vec3(0.);if(lit.x>.9999){vec3 t=texelFetch(uDots,ivec2(gl_VertexID%${ROW},gl_VertexID/${ROW}),0).rgb;if(uSky.r>0.){vec3 d=texelFetch(uDots,ivec2(gl_VertexID%${ROW},gl_VertexID/${ROW}+int(uRows+.5)),0).rgb;t=sqrt(t*t+d*d*uSky);}vB=t*t*${f(TOP)};}gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const seen = `uniform vec3 uSky;
// what is seen from o along d, blurred: followed to the wall of the room, and from its middle looked up in the round picture
vec3 seen(vec3 o,vec3 d,float lod){vec3 k=1./(abs(d)+1e-4)*sign(d+1e-6),m=max((uMin-o)*k,(uMax-o)*k);vec3 q=normalize(o+d*max(0.,min(m.x,min(m.y,m.z)))-uMid);vec2 h=vec2(atan(q.x,q.z)*.1591549+.5,acos(clamp(q.y,-1.,1.))*.3183099);if(uSky.r>0.){float e=min(.4,exp2(lod)/256.);h.y=clamp(h.y,e,1.-e)*.5;vec3 a=textureLod(uProbe,h,lod).rgb,b=textureLod(uProbe,h+vec2(0.,.5),lod).rgb;return (a*a+b*b*uSky)*${f(SHINE)};}vec3 t=textureLod(uProbe,h,lod).rgb;return t*t*${f(SHINE)};}
`;
// A polished floor (kind 25) mirrors: about object `mirror: { k: how strongly (1 is a waxed floor), things: [[a, b, y0, y1, half its width, [r, g, b]], ...] }` (half the width below 0: a flat thing that faces along b, not seen from the side), up to MANY bright upright things of the room, heights like those of its box. A 1 after the colour: the thing is daylight, a window or an open door; its colour is multiplied by the daylight (uSky), so at night it is gone from the floor.
// They are not drawn again: each is a pillar of light, and the floor's pixel only asks how near its mirrored ray passes it. The farther away, the softer, more so upwards than sideways, which gives the long upright streaks, brightest at a thing's foot. The rest comes from the round picture, there very soft: it is taken from the middle of the room, so a thing in it would lie beside its own streak.
// What stands in between is not known here: a thing behind a wall or a fin still shows in the floor. Name only what is seen from nearly everywhere.
// A glowing surface (kind 6) whose fourth number is above 0 is a painted window: it follows the daylight, times a tenth of that number; 12.8 times the room's `bright` gives in the morning what 0 gives at any hour. Only in rooms with `day`, else it is black.
// `deep`: above 1 dark places get darker and bright ones brighter than they were baked.
const MANY = 16;
const frag = `uniform float uWax,uDeep;uniform int uMany;uniform vec4 uThing[${MANY}],uTone[${MANY}];
uniform vec3 uLamp,eye,uMin,uMax,uMid;uniform float uOn,uWall,uPrint;uniform sampler2D uSheet,uLit,uProbe,uPic;varying vec3 vP,vN,vC;centroid varying vec3 vB;varying vec2 vU;centroid varying vec2 vL;flat varying vec4 vK;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),g=fract(p);g=g*g*(3.-2.*g);return mix(mix(h1(i),h1(i+vec2(1.,0.)),g.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),g.x),g.y);}
// the same without a repeat, for fine grain: h1 comes round again after 50 cells, which shows on a floor
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vf(vec2 p){p=mat2(.8,.6,-.6,.8)*p;vec2 i=floor(p),g=fract(p);g=g*g*(3.-2.*g);return mix(mix(h2(i),h2(i+vec2(1.,0.)),g.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),g.x),g.y);}
vec3 pillars(vec3 P,vec3 R){float l=length(R.xz)+1e-4;vec2 h=R.xz/l;float s=R.y/l;vec3 e=vec3(0.);float g=.62+.55*vn(P.xz*3.1)+.22*(vn(P.xz*17.)-.5);for(int i=0;i<${MANY};i++){if(i>=uMany)break;vec4 q=uThing[i];vec2 d=q.xy-P.xz;float t=dot(d,h);if(t<=0.)continue;float r=abs(uTone[i].w),w=.03+.02*t,v=.12+.09*t,y=P.y+t*s;e+=uTone[i].rgb*smoothstep(r+w,max(0.,r-w),abs(d.x*h.y-d.y*h.x))*min(1.,r/w)*smoothstep(q.z-v,q.z+v,y)*smoothstep(q.w+v*1.6,q.w-v,y)/((1.+.03*t)*(1.+.3*max(0.,y-q.z)))*(uTone[i].w<0.?smoothstep(.55,.9,abs(h.y)):1.);}return e*g;}
float fb(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.15+vn(p*8.3)*.08;}
${seen}void main(){
  int kind=int(vK.x+.5);float gloss=vK.y/255.,metal=kind==6?0.:vK.z/255.,px=length(fwidth(vP));vec3 P=vP,I=normalize(P-eye),n=normalize(vN),gn=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(gn,I)>0.)gn=-gn;if(dot(n,gn)<0.)n=-n;vec3 col=pow(vC,vec3(2.2)),c;
  if(kind==15){vec4 t=texture2D(uSheet,vU);c=pow(mix(vC,t.rgb/max(t.a,.01),t.a),vec3(2.2))*1.1;}
  else if(kind==21)c=mix(col,pow(texture2D(uPic,vU).rgb,vec3(2.2)),uPrint)*vK.y/100.;
  else if(kind==22){      // small discs on hooks, each a little turned: they throw back the coloured lamps
    vec2 g=vec2(P.x,P.y)/.044;g.x+=.5*mod(floor(g.y),2.);vec2 id=floor(g),r=vec2(h1(id),h1(id+17.))-.5;float k=clamp(1.5-px*22.,0.,1.),m=smoothstep(.5,.5-min(.4,px*20.+.04),length(fract(g)-.5));vec3 t=normalize(vec3(r*.62,-1.)),R=reflect(I,t);vec3 s=vec3(0.);
    float x=(P.x-uMin.x)/(uMax.x-uMin.x);vec3 hue=mix(mix(vec3(.62,.3,1.),vec3(.16,.34,1.),smoothstep(.02,.2,x)),vec3(.08,.7,.95),smoothstep(.5,.72,x));float a=h1(id+41.);hue=mix(hue,vec3(.72,.4,1.),step(.82,a));hue=mix(hue,vec3(1.),step(.93,a));
    float q=max(0.,dot(R,normalize(vec3(uMid.x,4.6,uMid.z+1.5)-P)));s=hue*(pow(q,22.)*2.6+pow(q,4.)*.3)+vec3(.035,.04,.045);c=mix(hue*.15+.02,s*m,k)*mix(.25,1.,uOn);}
  else if(kind==6)c=col*vK.z/60.*(vK.w>.5?uSky*vK.w*.1:vec3(1.));
  else{
    vec3 L=vB;if(vL.x<=.9999){if(uSky.r>0.){vec3 a=texture2D(uLit,vL*vec2(1.,.5)).rgb,b=texture2D(uLit,vL*vec2(1.,.5)+vec2(0.,.5)).rgb;L=(a*a+b*b*uSky)*${f(TOP)};}else{L=texture2D(uLit,vL).rgb;L=L*L*${f(TOP)};}}if(uDeep!=1.)L*=min(1.8,pow(max(dot(L,vec3(.33)),1e-4)/.3,uDeep-1.));L=mix(vec3(.3,.26,.21)*(.7+.2*abs(n.x)+.35*max(n.y,0.)),L,uOn);
    if(kind==3){vec4 t=texture2D(uSheet,vU);col=mix(col,pow(t.rgb/max(t.a,.01),vec3(2.2)),t.a);}
    else if(kind==2){float x=vU.x*vK.w*4.,w=fwidth(x),k=clamp(1.4-w*2.5,0.,1.),a=x*6.2832;col*=1.+k*.3*cos(a);}
    else if(kind==10){      // looped threads in small waves; by patches of a few centimetres some of them pale, so that dashes stand in rows
      vec2 q=P.zx,c=floor(q/vec2(.052,.047));float r=h1(c),r2=h1(c+31.),y=q.y/.0118+.32*sin(q.x*120.8+c.y*2.4),l=abs(fract(y)-.5)*2.,k=clamp(1.5-px*95.,0.,1.),k2=clamp(1.5-px*17.,0.,1.),par=step(.5,mix(mod(c.x+c.y,2.),r,.6)),on=par*smoothstep(.02,.14,fract(q.x/.052))*smoothstep(.98,.84,fract(q.x/.052));col*=mix(1.,.72+.56*(1.-l)+(.75*on*(1.-smoothstep(.25,.7,l))-.16),k)*mix(1.,.95+.10*par*(.6+.8*r2),k2*(1.-.5*k))*(.92+.16*vn(P.xz*.8));col*=mix(vec3(1.),vec3(1.07,1.,.9),on*k2);}
    else if(kind==20){      // short pile, thread by thread of slightly different colour
      float k=clamp(1.5-px*150.,0.,1.),k2=clamp(1.5-px*40.,0.,1.);col*=mix(1.,.62+.76*vn(P.xz*230.),k)*mix(1.,.74+.52*vn(P.xz*74.+9.),k2)*(.84+.32*fb(P.xz*2.1));col*=mix(vec3(1.),vec3(1.12,1.,.86),.7*(vn(P.xz*130.+5.)-.5)*k2);
      if(vK.w>.5){vec2 t=floor(P.xz/vec2(.5,1.)+vec2(0.,.5*mod(floor(P.x/.5),2.)));vec2 q=mod(t.x+t.y,2.)<1.?P.xz:P.zx;col*=(.92+.15*h1(t))*(1.-.16*smoothstep(.6,.78,vn(q*vec2(1.7,46.)+t*3.))*clamp(1.4-px*30.,0.,1.));}}
    else if(kind==25){      // ground and polished concrete: small stones, clouds, a few hair cracks
      float k=clamp(1.4-px*70.,0.,1.),a=vf(P.xz*95.),b=vf(P.zx*61.+20.),cl=fb(P.xz*.55);col*=(.72+.5*cl)*(1.+k*(.3*smoothstep(.66,.8,a)-.34*smoothstep(.68,.82,b)));float cr=abs(vn(P.xz*.9+3.*vn(P.xz*.6))-.5);col*=1.-.35*smoothstep(.006,.001,cr)*clamp(1.3-px*60.,0.,1.);gloss*=.86+.14*cl;}
    else if(kind==24){      // chequered steel: short raised bars, turned by turns
      vec2 q=P.xz/.05,id=floor(q),g=fract(q)-.5;if(mod(id.x+id.y,2.)>.5)g=g.yx;g=mat2(.707,.707,-.707,.707)*g;float k=clamp(1.4-px*45.,0.,1.),d=length(vec2(max(0.,abs(g.x)-.26),g.y)),m=smoothstep(.13,.07,d);col*=mix(1.,.8+.4*m,k);if(abs(gn.y)>.6)n=normalize(n+k*.5*smoothstep(.02,.1,d)*m*vec3(g.x,0.,g.y)*3.);}
    else if(kind==23){      // birch: long pale grain, a little cloud
      vec2 q=abs(gn.y)>.6?P.xz:vec2(P.x+P.z,P.y);float k=clamp(1.4-px*60.,0.,1.);col*=(.88+.2*fb(q*vec2(1.3,5.)))*mix(1.,.9+.2*vn(q*vec2(5.,150.)+3.*vn(q*2.)),k);}
    else if(kind==11){vec2 q=vec2((P.z-${f(SOIL[0])}+P.y-.45)/${f(SOIL[1])},(P.x+${f(-SOIL[2])}+P.y-.45)/${f(SOIL[3])});col=pow(texture2D(uPic,vec2(q.x,mix(uWall,1.,.002+.996*(1.-abs(fract(q.y*.5)*2.-1.))))).rgb,vec3(2.2));}
    else if(kind==12)col=pow(texture2D(uPic,vec2(vU.x,vU.y*(uWall-.002))).rgb,vec3(2.2));
    else if(kind==26){      // a deck of folded steel: broad ribs, narrow dark valleys
      float q=P.z/.152,w=fwidth(q),k=clamp(1.5-w*2.2,0.,1.),g=abs(fract(q)-.5)*2.;col*=mix(.84,mix(1.02,.42,smoothstep(.66,.8,g)),k)*(.96+.08*vn(P.xz*vec2(.5,3.)));n=normalize(n+vec3(0.,0.,k*.5*smoothstep(.5,.66,g)*(1.-smoothstep(.72,.86,g))*sign(fract(q)-.5)));}
    else if(kind==27){      // pebbles set in concrete; vK.w: how many to a metre, 42 if it says nothing
      vec2 q=vec2(abs(gn.x)>.5?P.z:P.x,P.y)*(vK.w>.5?vK.w:42.),id=floor(q);float k=clamp(1.5-px*(vK.w>.5?vK.w:42.)*.86,0.,1.),d=9.,h=0.;for(int i=0;i<9;i++){vec2 c=id+vec2(float(i%3-1),float(i/3-1)),o=c+.5+.7*(vec2(h2(c),h2(c+9.))-.5);float e=length(q-o);if(e<d){d=e;h=h2(c+23.);}}col*=mix(.92,mix(.45,.6+.75*h,smoothstep(.62,.36,d)),k)*mix(vec3(1.),mix(vec3(.9,.95,1.05),vec3(1.12,1.,.84),fract(h*7.)),k);}
    else if(kind==13){      // poured between boards: grey, light and dark clouds, small pits; of the boards only faint edges, and joints farther apart
      bool under=abs(gn.y)>.6,xw=abs(gn.x)>.5;vec2 q=under?(uMax.x>uMin.x?P.zx:P.xz):vec2(xw?P.z:P.x,P.y);float b=q.y/.145,id=floor(b),k=clamp(1.3-px*20.,0.,1.),k2=clamp(1.3-px*90.,0.,1.),t=fract(b);col=mix(col,vec3(dot(col,vec3(.3,.55,.15)))*vec3(1.01,1.,.97),.7);
      col*=(.74+.5*fb(q*.75+3.*vn(q*.4)))*(.94+.12*vn(q*5.))*(1.+k*(.05*(h1(vec2(id,3.))-.5)-.11*smoothstep(.95,1.,t)));vec2 g=q*46.,c=floor(g);float o=h1(c),z=.16+.3*h1(c+7.);col*=1.-k2*.45*step(.955,o)*smoothstep(z,z*.5,length(fract(g)-.5));n=normalize(n+.035*k*(vec3(vn(q*9.),vn(q*9.+5.),vn(q*9.+9.))-.5));}
    else if(kind==4){vec3 q=vec3(vn(P.xy*31.+P.z*17.),vn(P.yz*29.+P.x*13.),vn(P.zx*33.+P.y*19.))-.5;n=normalize(n+q*.9);col*=.8+.5*vn(P.xy*23.+P.z*31.);}
    else col*=.95+.1*fb(P.xz*2.3+P.y*3.1)-.05*metal*vn(P.xy*21.+P.z*13.);
    float cs=max(0.,-dot(n,I)),F=pow(1.-cs,5.),rough=1.-gloss;vec3 f0=mix(vec3(.04),min(col*1.25+.04,vec3(1.)),metal),G=f0+(1.-f0)*F*gloss*gloss;bool wax=kind==25&&uWax>0.&&n.y>.8;vec3 E=seen(P,reflect(I,n),wax?4.4:1.+rough*4.6)*uOn;if(wax){vec3 R=reflect(I,n);R.xz+=.01*(vec2(vn(P.xz*2.3),vn(P.zx*2.3+4.))-.5);E=(E+pillars(P,R)*uOn)*uWax;G=vec3(.05+.95*pow(1.-cs,3.6))*(.8+.2*gloss);}else E*=min(1.,.25+1.6*dot(L,vec3(.33)));
    c=col*L*(1.-metal*.75)+E*G*(kind==10||kind==20?.1:kind==11?.25:1.);}
  gl_FragColor=vec4(c*uLamp,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// panes of glass: nothing but what they mirror, stronger the flatter one looks at them
const glassVert = `uniform vec3 uFrom;uniform vec2 uAlong;varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(uFrom+vec3(uAlong.x*position.x-uAlong.y*position.z,position.y,uAlong.y*position.x+uAlong.x*position.z),1.);}`;
const glassFrag = `uniform vec3 uLamp,eye,uMin,uMax,uMid;uniform float uOn;uniform sampler2D uProbe;varying vec3 vP;
${seen}void main(){vec3 I=normalize(vP-eye),n=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(n,I)>0.)n=-n;float F=.05+.95*pow(1.+dot(n,I),5.);gl_FragColor=vec4(seen(vP,reflect(I,n),.6)*uLamp,min(.55,F*1.5)*uOn);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const dot = () => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; };
const GONE = new Error('let go');
// A room with windows asks for a second light, that of the sky, in its about object: day: { sky: how bright, color: [r, g, b], ground: how light the ground outside is, roof: [[a, y, b], [a, y, b]] a roof over the glass, if there is one }.
// Leave the window open in the room's shape: the baker lets the sky in there. In the game this light follows the hour, the lamps keep theirs. It doubles the three pictures.
export class LitRoom {
  // box: the room from corner to corner [a, height, b], mid: from where its round picture was taken; bright: how bright its lamps look; picture: which part of the picture's height is the wall's
  constructor(shape, sheet, eye, { name, box, mid, bright = 1, wall = 1, picture = false, panes = [], extra = null, day = null, soon = false, mirror = null, deep = 1 }, touch) {
    const s = shape, { L } = s.spots || places(s), g = new THREE.BufferGeometry(), A = (n, a, k, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, k, norm)); Object.assign(this, { name, box, picture, touch, extra, dots: s.n }); g.setIndex(new THREE.BufferAttribute(s.n > 65535 ? new Uint32Array(s.I) : new Uint16Array(s.I), 1));
    A('position', new Float32Array(s.P), 3); A('side', new Int8Array(s.N), 4, true); A('tint', new Uint8Array(s.C), 4, true); A('make', new Uint8Array(s.K), 4); A('spot', new Uint16Array(s.U), 2, true); A('lit', Uint16Array.from(L, v => v < 0 ? 65535 : Math.min(65440, Math.round(v * 65535))), 2, true); g.computeBoundingSphere(); g.computeBoundingBox();
    const V = l => new THREE.Vector3(...l), u = this.u = { uFrom: { value: new THREE.Vector3(O[0], FLOOR, O[1]) }, uAlong: { value: new THREE.Vector2(...U) }, uLamp: { value: new THREE.Color() }, eye: { value: eye }, uMin: { value: V(box[0]) }, uMax: { value: V(box[1]) }, uMid: { value: V(mid) }, uOn: { value: 0 }, uWall: { value: wall }, uPrint: { value: 0 }, uSheet: { value: sheet }, uLit: { value: dot() }, uDots: { value: dot() }, uProbe: { value: dot() }, uPic: { value: dot() }, uWax: { value: mirror ? mirror.k ?? 1 : 0 }, uDeep: { value: deep }, uMany: { value: Math.min(MANY, mirror?.things?.length || 0) }, uThing: { value: Array.from({ length: MANY }, (_, i) => { const t = mirror?.things?.[i]; return t ? new THREE.Vector4(t[0], t[1], t[2], t[3]) : new THREE.Vector4(); }) }, uTone: { value: Array.from({ length: MANY }, (_, i) => { const t = mirror?.things?.[i]; return t ? new THREE.Vector4(...t[5], t[4]) : new THREE.Vector4(); }) }, uSky: { value: new THREE.Vector3() }, uRows: { value: Math.ceil(s.n / ROW) } }; this.day = day; this.suns = (mirror?.things || []).slice(0, MANY).flatMap((t, i) => t[6] ? [[i, t[5]]] : []); this.got = []; this.soon = soon; this.asked = soon && !picture;      /* soon: its light is not worked out yet, only what is printed is fetched */
    this.bright = soon ? bright * 1.9 : bright; this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide, name: 'nocollide' })); this.mesh.name = 'museum ' + name;
    if (panes.length) { const q = new THREE.BufferGeometry(), I = panes.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map(k => i * 4 + k)); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(panes.flat(2)), 3)); q.setIndex(I); const m = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: u, vertexShader: glassVert, fragmentShader: glassFrag, side: THREE.DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true, name: 'nocollide' })); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; m.name = 'museum glass ' + name; this.mesh.add(m); }
  }
  // its pictures are fetched when it is asked for the first time (museumstate.js says when), one after the other so that no frame has to wait
  step(renderer) {
    this.u.uLamp.value.setScalar(light.uLamp.value.r * this.bright); if (this.day || this.suns.length) { const d = light.uDay.value, k = 1 / (light.uLamp.value.r * this.bright), x = d.r * k, y = d.g * k, z = d.b * k; if (this.day) this.u.uSky.value.set(x, y, z); for (const [i, c] of this.suns) { const t = this.u.uTone.value[i]; t.set(c[0] * x, c[1] * y, c[2] * z, t.w); } } if (this.asked) return; this.asked = true;
    const get = async (part, { mips = false, near = false, round = false, srgb = false } = {}) => { const r = await fetch(`data/${this.name}_${part}.webp`); if (!r.ok) throw new Error(this.name + ' ' + part); const o = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }, blob = await r.blob(); const b = await createImageBitmap(blob, o);
      const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = mips; t.magFilter = near ? THREE.NearestFilter : THREE.LinearFilter; t.minFilter = near ? THREE.NearestFilter : mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; if (round) t.wrapS = THREE.RepeatWrapping; if (srgb) t.anisotropy = this.touch ? 2 : 8; t.needsUpdate = true; await new Promise(requestAnimationFrame); if (this.gone) { b.close(); throw GONE; } renderer.initTexture(t); b.close(); this.got.push(t); return t; };
    (async () => { const u = this.u, set = (k, t) => { u[k].value.dispose(); u[k].value = t; }; const pic = this.picture ? await get(this.touch ? 'picture_small' : 'picture', { mips: true, srgb: true }) : null; if (pic) { set('uPic', pic); u.uPrint.value = 1; } if (this.soon) return; const l = await get('light'), d_ = await get('dots', { near: true }), e = await get('probe', { mips: true, round: true }); set('uLit', l); set('uDots', d_); set('uProbe', e); u.uOn.value = 1; if (this.extra && !this.dressed && !this.gone) { await this.extra(this, get, seen); this.dressed = true; } })().catch(e => { if (this.gone) return; console.warn('The light of a room did not load', e); setTimeout(() => { this.asked = false; }, 2e4); });
  }
  // lets its pictures go; those still on their way are dropped when they arrive
  free() { this.gone = this.asked = true; for (const t of this.got) t.dispose(); this.got.length = 0; for (const k of ['uLit', 'uDots', 'uProbe', 'uPic']) this.u[k].value.dispose(); }
}
