import * as THREE from 'three';
import noise from './noise.glsl.js';
import more from './stuff.js';

// Many plain buildings in few pieces: every wall, roof, window and door is a flat patch with a colour, a sort and a size in metres, and one shader
// draws what it is made of. A square of town is one mesh, so a street of houses costs one draw call.
export const PLAIN = 0, BRICK = 1, LAP = 2, BATTEN = 3, SHINGLE = 4, WINDOW = 5, FLAT = 6, WOOD = 7, METAL = 8, DOOR = 9, GARAGE = 10, STONE = 11, STORE = 12, FENCE = 13, RAIL = 14, LAMP = 15;
const code = `
float K=floor(vT.w*255.+.5),e=max(length(fwidth(vQ))*.75,1e-4),soft=clamp(1.-e*7.,0.,1.);vec2 p=vQ;vec3 c=vT.rgb*vT.rgb;float ro=.88,me=0.;
if(K<.5){c*=.93+.12*fbm(p*.6);}
else if(K<1.5){vec2 q=vec2(p.x/.215+.5*mod(floor(p.y/.075),2.),p.y/.075),f=fract(q);c*=(.82+.42*mix(.45,h21(floor(q)),soft))*(.9+.2*fbm(p*.5));c=mix(c,vec3(.42,.38,.33),max(step(.95,f.x),step(.86,f.y))*soft*.65);}
else if(K<2.5){float f=fract(p.y/.17);c*=(.94+.1*fbm(vec2(p.x*.4,p.y*3.)))*mix(.95,.72+.28*smoothstep(0.,.16,f),soft);}
else if(K<3.5){float f=abs(fract(p.x/.4)-.5);c*=(.95+.08*fbm(p*.7))*mix(.97,1.-.3*smoothstep(.41,.45,f)*(1.-smoothstep(.46,.5,f)),soft);}
else if(K<4.5){vec2 q=vec2(p.x/.3+.37*h21(vec2(floor(p.y/.14),3.)),p.y/.14),f=fract(q);c*=(.78+.42*mix(.5,h21(floor(q)),soft))*(.85+.3*fbm(p*.35))*mix(.95,1.-.4*step(.9,f.y),soft);ro=.97;}
else if(K<5.5){vec2 q=p*vD.xy*25.5,w=vD.xy*25.5;float d=min(min(q.x,w.x-q.x),min(q.y,w.y-q.y)),t=.075,s=floor(vD.z*255./16.+.01),n=floor(vD.z*255.+.5)-s*16.,bar=9.;
 if(s>.5&&s<1.5)bar=abs(q.y-w.y*.5);if(s>1.5){float g=w.x/max(n,1.);bar=abs(mod(q.x+g*.5,g)-g*.5);bar=max(bar,0.);if(q.x<g*.5||q.x>w.x-g*.5)bar=9.;}if(s>2.5)bar=min(bar,abs(q.y-w.y*.72));
 float fr=1.-smoothstep(t-e,t+e,min(d,bar*1.6));float h=h21(vec2(floor(vD.w*255.+.5),7.)),bl=step(q.y/w.y,1.)*step(1.-(.2+.75*h),q.y/w.y)*step(.35,h);vec3 g=mix(vec3(.028,.036,.042),vec3(.33,.32,.29)*(.8+.2*sin(q.y*110.)*soft),bl*.55);c=mix(g,c,fr);ro=mix(.09,.7,fr);me=mix(.35,0.,fr);}
else if(K<6.5){c*=.86+.2*fbm(p*.25)+.06*vn(p*3.);ro=.95;}
else if(K<7.5){float f=fract(p.y/.2);c*=(.78+.4*h21(vec2(floor(p.y/.2),floor(p.x/2.4+h21(vec2(floor(p.y/.2),2.))))))*(.85+.3*vn(vec2(p.x*1.5,p.y*30.)))*mix(.96,1.-.4*step(.93,f),soft);ro=.7;}
else if(K<8.5){float f=abs(fract(p.x/.3)-.5);c*=mix(.96,.8+.25*smoothstep(.1,.45,f),soft);ro=.5;me=.35;}
else if(K<9.5){vec2 q=p*vD.xy*25.5,w=vD.xy*25.5;float d=min(min(q.x,w.x-q.x),w.y-q.y);vec2 r=vec2(abs(q.x-w.x*.5)-w.x*.22,mod(q.y,w.y*.45));float in_=step(abs(r.x),w.x*.13)*step(.18,r.y)*step(r.y,w.y*.38);c*=1.-.25*in_*soft;c=mix(c,vec3(.75),1.-smoothstep(.07-e,.07+e,d));if(distance(q,vec2(w.x*.86,w.y*.47))<.045)c=vec3(.5,.42,.25);ro=.6;}
else if(K<10.5){float f=fract(p.y/.53),g=fract(p.x/.72);c*=mix(.95,1.-.32*max(step(.96,f),0.)-.12*step(.1,g)*step(g,.9)*step(.15,f)*step(f,.8),soft);ro=.6;}
else if(K<11.5){c*=.84+.2*fbm(p*1.1)+.08*vn(p*14.)*soft;ro=.93;}
else if(K<12.5){vec2 q=p*vD.xy*25.5,w=vD.xy*25.5;float n=max(1.,floor(w.x/1.45+.5)),g=w.x/n,d=min(min(mod(q.x,g),g-mod(q.x,g)),min(q.y,w.y-q.y));if(w.y>2.9)d=min(d,abs(q.y-2.35));float fr=1.-smoothstep(.045-e,.045+e,d);c=mix(vec3(.03,.038,.043)+.05*vn(q*.6),c,fr);ro=mix(.07,.5,fr);me=mix(.4,.2,fr);}
else if(K<13.5){float f=fract(p.x/.15),b=floor(p.x/.15);c*=(.75+.4*h21(vec2(b,1.)))*(.8+.35*vn(vec2(p.x*20.,p.y*1.3)))*mix(.9,1.-.7*step(.93,f),soft);}
else if(K<14.5){float f=abs(fract(p.x/.13)-.5),y=p.y*vD.y*25.5,H=vD.y*25.5,r=max(step(H-.06,y),step(abs(y-.12),.03));float a=clamp(1.-e*3.,0.,1.);if(r<.5&&(a>.02?f<.4:h21(floor(gl_FragCoord.xy))>.22))discard;ro=.5;me=.3;}
else if(K<15.5){}${more}
diffuseColor.rgb=c;`;
const mat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, name: 'nocollide' });
mat.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tone,dim;varying vec4 vT,vD;varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=tone;vD=dim;vQ=uv;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vT,vD;varying vec2 vQ;${noise}`).replace('#include <color_fragment>', code).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=ro;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=me;').replace('#include <emissivemap_fragment>', 'if(K>14.5&&K<15.5)totalEmissiveRadiance+=vec3(1.,.93,.78)*.9;');
};
mat.defines = { USE_UV: '' }; mat.customProgramCacheKey = () => 'town';

export class Town {
  constructor(size = 150) { Object.assign(this, { size, cells: new Map(), hard: [], shift: [0, 0, 0] }); }
  cell(x, z) { const k = `${Math.floor(x / this.size)},${Math.floor(z / this.size)}`; let c = this.cells.get(k); if (!c) this.cells.set(k, c = { pos: [], nor: [], uv: [], tone: [], dim: [], ix: [] }); return c; }
  // A flat patch, corners in order. uv: metres on it, or 0..1 with the size in `dim` (windows, doors). `at`: which square it belongs to.
  face(kind, hex, P, uv, dim = [0, 0, 0, 0], solid = false) {
    const [a, b, c] = P, n = P.length, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(N[0], N[1], N[2]) || 1, C = this.at ? this.cell(...this.at) : this.cell(a[0], a[2]), k = C.pos.length / 3, R = hex >> 16 & 255, G = hex >> 8 & 255, B = hex & 255, H = this.hard;
    for (let i = 0; i < n; i++) { const p = P[i], q = uv[i]; C.pos.push(p[0], p[1], p[2]); C.nor.push(N[0] / l, N[1] / l, N[2] / l); C.uv.push(q[0], q[1]); C.tone.push(R, G, B, kind); C.dim.push(dim[0], dim[1], dim[2], dim[3]); if (i > 1) C.ix.push(k, k + i - 1, k + i); }
    if (solid) for (let i = 2; i < n; i++) { const p = P[i - 1], q = P[i]; H.push(a[0], a[1], a[2], p[0], p[1], p[2], q[0], q[1], q[2]); }
  }
  // an upright wall from a to b (left to right seen from outside), its top at y1 or sloping to y2
  wall(kind, hex, a, b, y0, y1, o = {}) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), y2 = o.y2 ?? y1; this.face(kind, hex, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y2, b[1]], [a[0], y1, a[1]]], kind === RAIL ? [[0, 0], [L, 0], [L, 1], [0, 1]] : o.low ? [[0, 0], [L, 0], [L, y2 - y0], [0, y1 - y0]] : [[0, y0], [L, y0], [L, y2], [0, y1]], [o.dx || 0, Math.min(255, (y1 - y0) * 10), o.dz || 0, 0].map(Math.round), o.solid !== false); }
  block(kind, hex, x, y, z, w, h, d, turn = 0, o = {}) {
    const c = Math.cos(turn), s = Math.sin(turn), q = (u, v) => [x + u * c - v * s, z + u * s + v * c], w2 = w / 2, d2 = d / 2, P = [q(-w2, d2), q(w2, d2), q(w2, -d2), q(-w2, -d2)], hard = !!o.solid;
    for (let i = 0; i < 4; i++) this.wall(kind, hex, P[i], P[(i + 1) % 4], y, y + h, { solid: hard }); const top = (Y, f) => { const Q = P.map(p => [p[0], Y, p[1]]); this.face(o.top ?? (kind === RAIL ? PLAIN : kind), o.lid ?? hex, f ? Q.reverse() : Q, f ? [[0, 0], [w, 0], [w, d], [0, d]] : [[0, 0], [w, 0], [w, d], [0, d]], [0, 0, 0, 0], hard); }; top(y + h); if (o.under) top(y, true);
  }
  bar(hex, a, b, w = .06, kind = PLAIN) { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L], s = Math.abs(u[1]) > .9 ? [1, 0, 0] : [-u[2], 0, u[0]], m = Math.hypot(...s), S = s.map(v => v / m * w / 2), T = [u[1] * S[2] - u[2] * S[1], u[2] * S[0] - u[0] * S[2], u[0] * S[1] - u[1] * S[0]], q = [[1, 1], [1, -1], [-1, -1], [-1, 1]], at = (p, [i, j]) => p.map((v, k) => v + S[k] * i + T[k] * j); for (let i = 0; i < 4; i++) { const A = q[i], B = q[(i + 1) % 4]; this.face(kind, hex, [at(a, A), at(b, A), at(b, B), at(a, B)], [[0, 0], [L, 0], [L, w], [0, w]]); } }
  // The flat sides of a group: the wall from a to b with doors and windows on it. s: metres along it, y: height, o: how far it stands out.
  on(a, b) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz, nz = ux, at = (s, y, o) => [a[0] + ux * s + nx * o, y, a[1] + uz * s + nz * o], T = this; let seed = Math.round(Math.abs(a[0] * 7 + a[1] * 3)) % 251;
    const pane = (kind, hex, s, y, w, h, o, z = 0) => T.face(kind, hex, [at(s - w / 2, y, o), at(s + w / 2, y, o), at(s + w / 2, y + h, o), at(s - w / 2, y + h, o)], [[0, 0], [1, 0], [1, 1], [0, 1]], [Math.min(255, Math.round(w * 10)), Math.min(255, Math.round(h * 10)), z, seed = (seed * 31 + 17) % 251]);
    return { L, at, n: [nx, nz], turn: Math.atan2(uz, ux),
      // sash 1: slides up, 2: panes side by side (n of them), 3: those with a row above
      window: (s, y, w, h, hex = 0xf2f1ec, sash = 1, n = 2, o = .04) => pane(WINDOW, hex, s, y, w, h, o, sash * 16 + n), door: (s, y, w = 1, h = 2.1, hex = 0x4a2f22, o = .04) => pane(DOOR, hex, s, y, w, h, o), store: (s, y, w, h, hex = 0x2a2c2f, o = .05) => { for (let k = Math.ceil(w / 20), i = 0; i < k; i++) pane(STORE, hex, s - w / 2 + w / k * (i + .5), y, w / k, h, o); },
      patch: (kind, hex, s0, s1, y0, y1, o = .03) => T.face(kind, hex, [at(s0, y0, o), at(s1, y0, o), at(s1, y1, o), at(s0, y1, o)], [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], [0, Math.round(Math.min(25.5, y1 - y0) * 10), 0, 0]), box: (kind, hex, s, y, o, w, h, d, x = {}) => { const p = at(s, 0, o); T.block(kind, hex, p[0], y, p[2], w, h, d, Math.atan2(uz, ux), x); } };
  }
  // One stretch of building under one roof. r: { x, z, W, L, t, ax, hip, eave, top }: ridge along W (ax 1) or L (2); walls stand `in_` metres inside the eaves.
  hall(r, y0, wall, roof, o = {}) {
    const { x, z, W, L, t, ax, hip, eave, top } = r, g = o.in_ ?? .42, c = Math.cos(t), s = Math.sin(t), P = (u, v, y) => [x + u * c - v * s, y, z + u * s + v * c], a = W / 2, b = L / 2, along = ax !== 2, D = along ? b : a, E = along ? a : b, k = (top - eave) / D, q = (e, d, y) => along ? P(e, d, y) : P(d, -e, y), cut = o.flush ? 0 : g;
    const yWall = eave + k * g - .12, H = [[-E + cut, D - g], [E - cut, D - g], [E - cut, -D + g], [-E + cut, -D + g]].map(([e, d]) => { const p = q(e, d, 0); return [p[0], p[2]]; }), sides = [];
    if (o.walls !== false) for (let i = 0; i < 4; i++) { const A = H[i], B = H[(i + 1) % 4]; this.wall(wall[0], wall[1], A, B, y0, yWall, { dz: o.dz }); const f = this.on(A, B); sides.push(f); if (!hip && i % 2 && ax) { const m = f.at(f.L / 2, top - .16, 0), l = f.at(0, yWall, 0), n = f.at(f.L, yWall, 0); this.face(o.gable?.[0] ?? wall[0], o.gable?.[1] ?? wall[1], [l, n, m], [[0, yWall], [f.L, yWall], [f.L / 2, top - .16]], [0, 0, 0, 0], true); } }
    const R = (P4, w) => this.face(roof[0], roof[1], P4, [[0, 0], [w, 0], [w, D * 1.1], [0, D * 1.1]].slice(0, P4.length), [0, 0, 0, 0], true), trim = o.trim ?? 0xe6e2d8;
    if (!ax) { this.face(roof[0], roof[1], [P(-a, b, top), P(a, b, top), P(a, -b, top), P(-a, -b, top)], [[0, 0], [W, 0], [W, L], [0, L]], [0, 0, 0, 0], true); return { sides, yWall }; }
    const h = hip ? Math.min(D, E - .01) : 0; for (const m of [1, -1]) { const w = E * 2; R([q(-E * m, D * m, eave), q(E * m, D * m, eave), q((E - h) * m, 0, top), q((-E + h) * m, 0, top)], w); if (hip) { R([q(E * m, D * m, eave), q(E * m, -D * m, eave), q((E - h) * m, 0, top)], D * 2); const a0 = q(E * m, D * m, eave), a1 = q(E * m, -D * m, eave); this.wall(PLAIN, trim, [a0[0], a0[2]], [a1[0], a1[2]], eave - .17, eave, { solid: false }); this.face(PLAIN, trim, [q((E - g) * m, D * m, eave - .14), q((E - g) * m, -D * m, eave - .14), q(E * m, -D * m, eave - .15), q(E * m, D * m, eave - .15)], [[0, 0], [D * 2, 0], [D * 2, g], [0, g]]); }
      const e0 = q(-E * m, D * m, eave - .16), e1 = q(E * m, D * m, eave - .16); this.wall(PLAIN, trim, [e0[0], e0[2]], [e1[0], e1[2]], eave - .17, eave, { solid: false }); { const i0 = q(-E * m, (D - g) * m, eave - .14), i1 = q(E * m, (D - g) * m, eave - .14); this.face(PLAIN, trim, [i0, i1, q(E * m, D * m, eave - .15), q(-E * m, D * m, eave - .15)], [[0, 0], [w, 0], [w, g], [0, g]]); }
      if (!hip) for (const n of [1, -1]) { const v0 = q(E * m, D * n, eave - .17), v1 = q(E * m, 0, top - .17), v2 = q(E * m, 0, top), v3 = q(E * m, D * n, eave); this.face(PLAIN, trim, [v0, v1, v2, v3], [[0, 0], [D, 0], [D, .17], [0, .17]]); } }
    return { sides, yWall, q, D, E, k };
  }
  // meshes to look at, one for each square, and the plain shape of all that is solid
  build(touch) { const w = this.steps(touch); let r = w.next(); while (!r.done) r = w.next(); return r.value; }
  // the same with a rest after every square, for whoever builds while the game runs
  *steps(touch) {
    const g = new THREE.Group(); this.meshes = []; for (const [, c] of this.cells) { yield 'square'; const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(c.pos, 3)); o.setAttribute('normal', new THREE.Int8BufferAttribute(c.nor.map(v => Math.round(v * 127)), 3, true)); o.setAttribute('uv', new THREE.Float32BufferAttribute(c.uv, 2)); o.setAttribute('tone', new THREE.Uint8BufferAttribute(c.tone, 4, true)); o.setAttribute('dim', new THREE.Uint8BufferAttribute(c.dim, 4, true)); o.setIndex(c.ix); o.computeBoundingSphere(); const m = new THREE.Mesh(o, mat); m.castShadow = true; m.receiveShadow = true; g.add(m); this.meshes.push(m); }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(this.hard, 3)); this.solid = new THREE.Mesh(s, new THREE.MeshBasicMaterial({ visible: false })); this.solid.name = 'town'; this.cells.clear(); this.hard = [];      // these lists are long, and the shapes have it all now
    return g;
  }
}
export const lots = n => () => (n = n * 16807 % 2147483647) / 2147483647;
