// Worn, polished concrete, for every floor of the Rocket Center that wants it: a piece of shader text. The shader it is put into must have h1(vec2) and vn(vec2) already
// (src/places/rocket-center/hallmesh.js and litroom.js have both). It draws no colour and no light of its own, it only says how the floor differs from place to place:
//   vec4 f = concrete(p, px, grid, busy);
//   p: place on the floor in metres; px: metres that one dot of the picture covers there; grid: distance of the saw cuts along and across in metres, 0 for none; busy: 0 to 1, how much people walk here
//   f.x: multiply the colour by it (about 1); f.y: warm (+) or cool (-), about -1 to 1; f.z: multiply the shine by it (about 1, less where it is worn); f.w: 0 to 1, dirt in a saw cut
// Whatever is finer than a dot of the picture fades out, so that nothing flickers from afar. Everything is made up; no picture is loaded.
export const WORN = `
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
`;
