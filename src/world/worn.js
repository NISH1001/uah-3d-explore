// Streets, slabs and lawns east of campus as they are after some decades: grey asphalt with grain, patches, sealed cracks and dark lanes, stained concrete with joints, lawns with dry spots and leaves.
// Changes the colours of terrain.js; what is where stays as it is there. It sets in along Holmes Avenue between x 745 and 790; on University Drive (z below -1130) the worn road goes on westward.
export function worn(s) {
  s.fragmentShader = s.fragmentShader.replace('float far=smoothstep(30.', 'if(vW.x>745.)air=min(air,vec3(.15,.19,.09));      // the light roofs on the map picture are not to brighten the lawn\nfloat far=smoothstep(30.');
  // distance to the nearest border between cells, and a number that belongs to that border
  s.fragmentShader = s.fragmentShader.replace('void main() {', 'vec4 seam(vec2 p){vec2 n=floor(p),f=fract(p),g0=vec2(0.),r0=vec2(0.),k=vec2(0.);float d=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),o=vec2(h21(n+g),h21(n+g+57.))*.86+.07,r=g+o-f;float e=dot(r,r);if(e<d){d=e;r0=r;g0=g;}}d=9.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=g0+vec2(i,j),o=vec2(h21(n+g),h21(n+g+57.))*.86+.07,r=g+o-f;if(dot(r0-r,r0-r)>.0001){float e=dot(.5*(r0+r),normalize(r-r0));if(e<d){d=e;k=g;}}}return vec4(d,h21(n*2.+g0+k+5.),0.,0.);}\nvoid main() {').replace('vec3 c=mix(grass,asphalt', `
vec2 w=vW.xz;float ww=smoothstep(745.,790.,w.x);ww=max(ww,step(w.y,-1130.));vec3 a0=asphalt,c0=conc,g0=grass;float nr=1.-smoothstep(6.,38.,distance(vW,cameraPosition)),mid=1.-smoothstep(30.,130.,distance(vW,cameraPosition));
vec2 bend=vec2(vn(w*.9),vn(w*.9+31.))*1.3;float big=fbm(w*.09+3.),st=fbm(w*.5+bend);
float grit=mix(.5,h21(floor(w*95.)),nr),stone=mix(.5,vn(w*62.),nr);
asphalt=mix(vec3(.128,.126,.121),vec3(.185,.181,.172),big)*(.74+.2*st+.18*grit+.2*stone);
{vec2 q=w*.055+vec2(vn(w*.07),vn(w*.07+9.))*.5,i=floor(q),f=fract(q);float on=step(.8,h21(i+3.)),d=max(abs(f.x-.5)*(1.+h21(i)),abs(f.y-.5)*(1.+2.*h21(i+8.)));float ed=abs(d-.42);asphalt=mix(asphalt,asphalt*(.66+.5*h21(i+5.)),on*step(d,.42));asphalt*=1.-.45*on*mid*(1.-smoothstep(.002,.006,ed));}
if(m.r>.3&&mid>.01){vec2 q=w+(vec2(vn(w*1.7),vn(w*1.7+13.))-.5)*.55+(vec2(vn(w*6.),vn(w*6.+13.))-.5)*.1;vec4 a=seam(q/3.4),b=seam(q/.62+7.);float old=fbm(w*.045+11.),tar=(1.-smoothstep(.02,.034,a.x*3.4))*step(.5,a.y)*smoothstep(.45,.52,old);asphalt=mix(asphalt,vec3(.052,.052,.053),tar*mid*.85);
 float hair=(1.-smoothstep(.003,.01,b.x*.62))*step(.35,b.y)*smoothstep(.5,.6,fbm(w*.13+27.))*nr+(1.-smoothstep(.004,.012,a.x*3.4))*step(a.y,.3)*nr;asphalt*=1.-.55*min(hair,1.);}
conc=mix(vec3(.40,.375,.325),vec3(.475,.45,.40),big)*(.7+.2*st+.12*grit+.14*stone+.1*fbm(w*3.));conc*=1.-.16*smoothstep(.55,.8,fbm(w*.33+50.));
{vec2 sl=abs(fract(w/1.6)-.5),id=floor(w/1.6);conc*=.94+.12*h21(id);float j=smoothstep(.484,.496,max(sl.x,sl.y));conc*=1.-.42*mid*j;}
{float dry=smoothstep(.5,.72,fbm(w*.16+70.)+.18*vn(w*1.7));grass=mix(grass,vec3(.235,.205,.105)*(.62+.3*n2+.3*n3),dry*.5);float lf=step(.967,h21(floor(w*17.+vn(w*3.)*2.)))*nr*smoothstep(.4,.6,fbm(w*.11+90.));grass=mix(grass,mix(vec3(.21,.12,.05),vec3(.30,.21,.09),h21(floor(w*17.)+2.)),lf*.8);
float bare=smoothstep(.02,.35,max(m.r,m.g))*(1.-smoothstep(.35,.5,max(m.r,m.g)));grass=mix(grass,vec3(.17,.135,.085)*(.7+.5*n2),bare*.65*smoothstep(.35,.65,vn(w*1.1)));}
asphalt=mix(a0,asphalt,ww);conc=mix(c0,conc,ww);grass=mix(g0,grass,ww);
vec3 c=mix(grass,asphalt`).replace("vec2 slab=abs(fract(vW.xz/1.6)-.5);conc*=1.-.25*(1.-far)*smoothstep(.485,.497,max(slab.x,slab.y));", 'vec2 slab=abs(fract(vW.xz/1.6)-.5);conc*=1.-.25*(1.-far)*smoothstep(.485,.497,max(slab.x,slab.y))*(1.-smoothstep(745.,790.,vW.x));');
}
