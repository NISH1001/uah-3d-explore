"""The engine end of the lying Saturn V in the Davidson Center: one F-1 engine in three finenesses (used five times), and what stands round the engines:
heat shield, ribbed skirt, engine covers with fins, the blue stand. Then the soft shadows: worked into the corners' colours, and one small picture for the floor.
  nice -n 19 blender -b --factory-startup -t 4 -P tools/build_saturn_tail.py [-- quick]      then: npm run models saturn_tail
Measures are the hall's own (src/rocket-center/hallmesh.js): x along it, y up from its floor, z across it, metres. The engine stands at its joint and looks along x.
Every material's name is what the hall's shader needs to know: kind, gloss, metal, ribs. Colours are written as they are shown; their fourth part is the soft shadow.
Shapes from published measures of the F-1 and the S-IC stage; the course of the thin pipes is made up."""
import bpy, math, sys, random
import numpy as np
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent; QUICK = 'quick' in sys.argv; TAU = math.tau
AX = (8.5, 15.7); PLATE = 132.9; GIMBAL = PLATE+.02; RING = 4.623
MATT, PAINT, METAL, DULL, WORN, SHINGLE, SHIELD, STEEL = '0,25,0,0', '19,120,0,0', '1,150,255,0', '1,60,150,0', '17,125,205,0', '16,70,120,0', '18,40,0,0', '1,120,190,0'
def TUBES(n): return f'7,110,170,{n}'
def rgb(h): return np.array([(h >> 16 & 255)/255, (h >> 8 & 255)/255, (h & 255)/255])

class Kit:
    """Collects corners and faces; a face keeps its own colour, material and place on the sheet, so that round things stay smooth across a change of colour."""
    def __init__(s): s.v, s.f, s.c, s.m, s.uv, s.mats, s.M = [], [], [], [], [], [], np.eye(4)
    def put(s, P): b = len(s.v); s.v += [tuple(np.round((s.M[:3, :3]@np.asarray(p, float)+s.M[:3, 3])*2048)/2048) for p in P]; return b      # to half a millimetre: smaller files
    def face(s, idx, col, mat, uv=None):
        if mat not in s.mats: s.mats.append(mat)
        s.f.append(tuple(idx)); s.c.append(rgb(col)); s.m.append(s.mats.index(mat)); s.uv.append(uv or [(0, 0)]*len(idx))
    def at(s, M, f): old = s.M; s.M = old@M; f(); s.M = old
    # turned round the x axis: rings (x, radius, colour, material of the piece that ends there); a colour may be a rule (part of the round)
    def lathe(s, R, seg=48, a0=0., a1=TAU, col=0xffffff, mat=STEEL, axis=None):
        shut = abs(a1-a0-TAU) < 1e-6; n = seg if shut else seg+1; A = [a0+(a1-a0)*i/seg for i in range(n)]
        b = s.put([(r[0], r[1]*math.cos(a), r[1]*math.sin(a)) for r in R for a in A]); L = [0]
        for i in range(1, len(R)): L.append(L[-1]+math.hypot(R[i][0]-R[i-1][0], R[i][1]-R[i-1][1]))
        for i in range(1, len(R)):
            c, m = (R[i][2] if len(R[i]) > 2 and R[i][2] is not None else col), (R[i][3] if len(R[i]) > 3 else mat); v0, v1 = L[i-1]/L[-1], L[i]/L[-1]
            for j in range(seg):
                k = (j+1) % n; q = [b+(i-1)*n+j, b+(i-1)*n+k, b+i*n+k, b+i*n+j]; u0, u1 = j/seg, (j+1)/seg; uv = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
                if R[i-1][1] < 1e-4: q, uv = q[1:], uv[1:]
                elif R[i][1] < 1e-4: q, uv = q[:3], uv[:3]
                s.face(q, c((j+.5)/seg) if callable(c) else c, m, uv)
    # a pipe along a line of points, bent smoothly; r may be a rule (part of the way)
    def pipe(s, P, r, col, mat=METAL, seg=8, soft=5, caps=True, bands=0, band=0x8d8a84):
        P = [np.array(p, float) for p in P]; Q = []
        if len(P) == 2 or not soft: Q = P
        else:
            E = [P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]
            for i in range(1, len(E)-2):
                for t in np.linspace(0, 1, soft, endpoint=False): a, b_, c, d = E[i-1:i+3]; Q.append(.5*((2*b_)+(-a+c)*t+(2*a-5*b_+4*c-d)*t*t+(-a+3*b_-3*c+d)*t**3))
            Q.append(P[-1])
        n = len(Q); T = [Q[min(n-1, i+1)]-Q[max(0, i-1)] for i in range(n)]; T = [t/(np.linalg.norm(t)+1e-9) for t in T]; u = np.cross(T[0], (0, 1, 0) if abs(T[0][1]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u); X = []
        for i in range(n): u = u-T[i]*u.dot(T[i]); u /= np.linalg.norm(u)+1e-9; w = np.cross(T[i], u); q = r(i/(n-1)) if callable(r) else r; X += [Q[i]+(u*math.cos(TAU*j/seg)+w*math.sin(TAU*j/seg))*q for j in range(seg)]
        b = s.put(X)
        for i in range(n-1):
            for j in range(seg): k = (j+1) % seg; s.face([b+i*seg+j, b+i*seg+k, b+(i+1)*seg+k, b+(i+1)*seg+j], col, mat, [(j/seg, i/(n-1)), ((j+1)/seg, i/(n-1)), ((j+1)/seg, (i+1)/(n-1)), (j/seg, (i+1)/(n-1))])
        if caps: s.face([b+j for j in range(seg)][::-1], col, mat); s.face([b+(n-1)*seg+j for j in range(seg)], col, mat)
        for i in range(bands):
            f = (i+.5)/bands*(n-1); a = int(f); q = (r(f/(n-1)) if callable(r) else r); p = Q[a]+(Q[min(n-1, a+1)]-Q[a])*(f-a); s.rod(p-T[a]*.018, p+T[a]*.018, q+.014, band, mat, seg)
    def rod(s, a, b, r, col, mat=METAL, seg=8, r1=None): s.pipe([a, b], (lambda t: r+(r1-r)*t) if r1 is not None else r, col, mat, seg)
    # a box between two points, w wide and h high, cut into pieces so that it can carry a soft shadow; `up`: where its height points
    def beam(s, a, b, w, h, col, mat=PAINT, up=(0, 1, 0), step=.45, cut=2):
        a, b, up = (np.array(q, float) for q in (a, b, up)); d = b-a; l = np.linalg.norm(d); d /= l; x = np.cross(d, up); x /= np.linalg.norm(x); y = np.cross(d, x); n = max(1, round(l/step)); C = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; ring = []
        for i in range(4):
            p, q = np.array(C[i], float), np.array(C[(i+1) % 4], float)
            for t in range(cut): ring.append(p+(q-p)*t/cut)
        k = len(ring); o = s.put([a+d*l*i/n+x*c[0]*w/2+y*c[1]*h/2 for i in range(n+1) for c in ring])
        for i in range(n):
            for j in range(k): e = (j+1) % k; s.face([o+i*k+j, o+i*k+e, o+(i+1)*k+e, o+(i+1)*k+j], col, mat)
        s.face([o+j for j in range(k)][::-1], col, mat); s.face([o+n*k+j for j in range(k)], col, mat)
    def box(s, c, w, h, d, col, mat=PAINT, **o): s.beam((c[0]-w/2, c[1], c[2]), (c[0]+w/2, c[1], c[2]), d, h, col, mat, **o)
    # a beam with flanges, as steel is rolled
    def girder(s, a, b, w, h, col, up=(0, 1, 0), ribs=0, t=.035):
        a, b, u = (np.array(q, float) for q in (a, b, up)); d = b-a; l = np.linalg.norm(d); d /= l; u = u-d*u.dot(d); u /= np.linalg.norm(u); s.beam(a, b, t, h-.01, col, up=u)
        for e in (-1, 1): s.beam(a+u*e*(h-t)/2, b+u*e*(h-t)/2, w, t, col, up=u)
        for i in range(ribs): p = a+d*l*(i+.5)/ribs; s.beam(p-d*.012, p+d*.012, w*.92, h-t*2, col, up=u, cut=1)
    def ball(s, c, r, col, mat=METAL, seg=14): n = seg//2; s.at(shift(*c), lambda: s.lathe([(-math.cos(math.pi*i/n)*r, max(1e-5, math.sin(math.pi*i/n)*r)) for i in range(n+1)], seg, col=col, mat=mat))
    def plate(s, P, t, n, col, mat=PAINT):      # a flat piece of any outline, t thick along n
        n = np.array(n, float); n /= np.linalg.norm(n); P = [np.array(p, float) for p in P]; k = len(P); area = sum(np.cross(P[i]-P[0], P[(i+1) % k]-P[0]) for i in range(k)); P = P if area.dot(n) > 0 else P[::-1]; b = s.put([p+n*t/2 for p in P]+[p-n*t/2 for p in P]); s.face(range(b, b+k), col, mat); s.face(range(b+2*k-1, b+k-1, -1), col, mat)
        for i in range(k): j = (i+1) % k; s.face([b+i, b+k+i, b+k+j, b+j], col, mat)
    def make(s, name, angle=38):
        me = bpy.data.meshes.new(name); me.from_pydata(s.v, [], s.f); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        for m in s.mats: me.materials.append(bpy.data.materials.get(m) or bpy.data.materials.new(m))
        me.polygons.foreach_set('material_index', s.m); n = [len(f) for f in s.f]; c = np.repeat(np.array(s.c), n, 0); a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.c_[c, np.ones(len(c))].ravel()); u = me.uv_layers.new(name='UV'); u.data.foreach_set('uv', np.array([q for f in s.uv for q in f], float).ravel())
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle)); me.validate(); print(name, 'triangles', sum(k-2 for k in n), flush=True); return o
def shift(x, y, z): M = np.eye(4); M[:3, 3] = x, y, z; return M
def roll(a): c, q = math.cos(a), math.sin(a); M = np.eye(4); M[1:3, 1:3] = [[c, -q], [q, c]]; return M      # round x: up turns towards z
def pol(x, r, a): return (x, r*math.cos(a), r*math.sin(a))

# ---- the engine: 5.8 m from the joint to the mouth, 3.7 across; the pump sits at angle 0
bell = lambda x: .46+.94*max(0, (x-1.85)/2.1)**.72
ext = lambda x: 1.45+.38*max(0, (x-3.95)/1.85)**.85
def engine(level):
    K = Kit(); seg = (96, 48, 26)[level]; hi = level == 0; low = level == 2; rnd = random.Random(5)
    # chamber, throat and the tube wall with its fine bands
    O = [(.18, .001), (.18, .30, 0x8f8b84), (.3, .34, 0x9a968e), (.34, .56, 0xaaa69d), (.42, .6, 0xaaa69d), (.5, .6, 0x8a867e), (.56, .52, 0x8a867e), (1.45, .5, 0x7f7a72), (1.7, .455, 0x7c776f), (1.85, .47, 0x7c776f)]; n = (17, 9, 0)[level]
    if low: O += [(2.4, bell(2.4), 0x6d6963), (3.1, bell(3.1), 0x6d6963)]
    for i in range(n):
        x = 2+i*1.52/n; w = .5*1.52/n; r = bell(x); O += [(x, r, 0x55514b), (x+.004, r+.03, 0x8e8a82), (x+w, bell(x+w)+.03, 0x9a958c), (x+w+.004, bell(x+w), 0x55514b)]
    O += [(3.6, bell(3.6), 0x6a665f), (3.9, 1.405, 0x6a665f), (3.905, 1.52, 0xa5a098), (4.0, 1.53, 0xa5a098), (4.005, ext(4.01), 0x6d6963)]
    # the extension with its seven hat-shaped hoops
    for i in range(0 if low else 7):
        x = 4.17+i*.226; O += [(x, ext(x), 0x5b5751)]+([(x+.016, ext(x)+.085, 0xa8a39a), (x+.03, ext(x)+.097, 0xb4aea4), (x+.078, ext(x+.07)+.097, 0xb4aea4), (x+.092, ext(x+.08)+.085, 0xb4aea4), (x+.1, ext(x+.1), 0x9b968d)] if hi else [(x+.02, ext(x)+.09, 0xa8a39a), (x+.085, ext(x+.08)+.09, 0xb4aea4), (x+.105, ext(x+.1), 0x8d8880)])
    O += [(5.70, ext(5.70), 0x5b5751), (5.72, ext(5.72)+.035, 0xb9b3a8), (5.755, 1.875, 0xc9c3b7), (5.79, 1.88, 0xd0cabe), (5.80, 1.865, 0xd0cabe), (5.80, 1.825, 0xcfc9bd)]
    K.lathe(O, seg, mat=WORN)
    if hi:
        for i in range(7):      # clips that hold the hoops, bolts in the lip
            x = 4.17+i*.226+.135
            for j in range(36): a = TAU*(j+.37*(i % 2))/36; K.at(roll(a), lambda: K.beam((x-.02, ext(x)+.004, 0), (x+.035, ext(x)+.01, 0), .035, .03, 0xa7a298, METAL, step=9, cut=1))
        for j in range(72): K.at(roll(TAU*j/72), lambda: K.rod((5.742, 1.845, 0), (5.742, 1.892, 0), .011, 0x8b867d, METAL, 5))
    # inside: quilted plates, then the tubes up to the throat and the injector
    K.lathe([(5.80, 1.825), (5.74, 1.785, 0xa29b8f), (5.1, ext(5.1)-.035, 0xa29b8f), (4.5, ext(4.5)-.035, 0x9d968a), (3.98, 1.42, 0x968f83)], seg, mat=SHINGLE); K.lathe([(3.98, 1.42), (3.975, 1.345, 0xb0aa9e)], seg, mat=METAL)
    K.lathe([(3.975, 1.345), (3.5, bell(3.5)-.055, 0x7d776c), (3.0, bell(3)-.055, 0x716b61), (2.5, bell(2.5)-.05, 0x625c53), (2.1, bell(2.1)-.045, 0x4c4740), (1.85, .415, 0x3b3731), (1.4, .45, 0x2f2b26), (1.0, .45, 0x2a2722)], max(24, seg//2*2), mat=TUBES(44)); K.lathe([(1.0, .45), (1.01, .30, 0x5a5650), (.99, .29, 0x1b1a18), (1.01, .12, 0x5a5650), (1.0, .001, 0x1b1a18)], 24, mat=DULL)
    # the pipe that leads the pump's exhaust round the bell, thick where it comes in and thin on the far side
    for e in (1, -1):
        m = (30, 24, 7)[level]; K.pipe([pol(3.66+.02*i/m, bell(3.66)+.30-.17*i/m, e*math.pi*.99*i/m) for i in range(m+1)], lambda t: .315-.19*t, 0xaaa69e, WORN, (18, 12, 6)[level], soft=2 if hi else 0, bands=(9, 0, 0)[level], band=0x97938b)
    if low: K.pipe([pol(3.3, 1.55, 0), pol(1.6, 1.1, 0), pol(.3, 1.0, 0)], .4, 0x89857d, STEEL, 7, soft=0); K.box((.9, .2, .75), 1.1, .5, .5, 0x6f6b65, DULL, step=9, cut=1); return K
    g = 26 if hi else 12
    # exchanger with its bellows, turbine, the two pumps; their shaft runs beside the chamber
    K.pipe([pol(3.62, 1.62, 0), pol(3.25, 1.68, 0), pol(2.9, 1.52, 0), pol(2.65, 1.36, 0)], .315, 0xa39f97, WORN, g, soft=6 if hi else 2)
    P = [(.10, .19), (.14, .25, 0x9d998f), (.30, .25, 0x9d998f), (.32, .33, 0xaca89f), (.36, .33, 0xaca89f), (.38, .43, 0x8f8b83), (.52, .47, 0x8f8b83), (.66, .43, 0x8f8b83), (.70, .30, 0x78746d), (.82, .30, 0x78746d), (.86, .42, 0x949088), (1.0, .46, 0x949088), (1.14, .42, 0x949088), (1.18, .28, 0x6c6862), (1.34, .28, 0x6c6862), (1.36, .50, 0xa19d94), (1.42, .53, 0xa9a59c), (1.62, .53, 0x86827a), (1.68, .50, 0xa9a59c), (1.72, .36, 0x827e76), (1.95, .34, 0x827e76)]
    for i in range(16 if hi else 5): x = 1.97+i*(.034 if hi else .11); P += [(x, .345, 0x77736c), (x+(.017 if hi else .055), .385, 0xb0aca3)]
    P += [(2.52, .35, 0x827e76), (2.7, .315, 0x827e76)]; K.at(shift(0, 1.06, 0), lambda: K.lathe(P, g, mat=STEEL)); K.at(shift(0, .6, 0), lambda: K.lathe([(-.55, .001), (-.55, .27, 0x9d998f), (-.5, .27, 0x9d998f), (-.48, .2, 0x8c8880), (.1, .2, 0x8c8880)], g, mat=METAL))
    K.pipe([(-.5, .95, .02), (-.2, 1.02, 0), (.12, 1.06, 0)], .235, 0xb7b3aa, METAL, g); 
    # high-pressure lines: two for oxygen to the dome, two for fuel to its ring, with their collars and valves
    for e in (1, -1):
        for L, r in (([(.52, 1.06, .44*e), (.42, .92, .78*e), (.30, .52, .86*e), (.36, .16, .72*e), (.40, 0, .5*e)], .13), ([(1.0, 1.06, .43*e), (1.02, .80, .92*e), (.98, .30, 1.06*e), (.86, -.12, .92*e), (.78, -.30, .60*e)], .115), ([(-.45, 1.32, .34*e), (.2, 1.4, .42*e), (.7, 1.32, .42*e), (.95, 1.18, .3*e)], .135)): K.pipe(L, r, 0xb4b0a7, METAL, 14 if hi else 7, soft=6 if hi else 2, bands=5 if hi else 0, band=0xc9c5bc)
        K.ball((.34, .34, .82*e), .2, 0xaba79e, STEEL, 16 if hi else 8); K.rod((.34, .34, .82*e), (.34, .42, 1.14*e), .1, 0x7d7972, STEEL, 10); K.ball((.92, .05, 1.0*e), .165, 0xa39f96, STEEL, 14 if hi else 8)
        # struts that move the engine, and the three-legged frames they are held by
        K.rod((-.35, -.55, 1.18*e), (.75, -.62, 1.0*e), .1, 0x8d8982, STEEL, 14 if hi else 7); K.rod((.75, -.62, 1.0*e), (1.75, -.68, .78*e), .045, 0xd5d1c8, METAL, 8); K.ball((1.78, -.68, .77*e), .09, 0x8d8982, STEEL, 10)
        for q in ((.45, -.2, .58*e), (1.35, -.1, .54*e), (1.55, -.52, .30*e), (.55, -.62, .2*e)): K.rod((1.02, -.78, 1.02*e), q, .036, 0x9a968e, METAL, 7)
    K.at(shift(.74, 0, 0), lambda: K.pipe([pol(0, .63, TAU*i/24) for i in range(25)], .085, 0x96928a, STEEL, 12 if hi else 6, soft=0, caps=False))
    # gas generator beside the turbine
    K.ball((1.18, 1.38, .62), .19, 0xa9a59c, STEEL, 16 if hi else 8); K.pipe([(1.18, 1.38, .62), (1.42, 1.62, .5), (1.52, 1.52, .22)], .13, 0x8b8780, STEEL, 12 if hi else 6); K.pipe([(1.05, 1.38, .75), (.7, 1.5, .8), (.3, 1.2, .72)], .05, 0xbcb8af, METAL, 8 if hi else 5)
    # smaller things on frames round the chamber, and the thin lines: some in bundles, some alone, dark cables in clips
    for i in range(26 if hi else 8):
        a = rnd.uniform(.5, TAU-.5); x = rnd.uniform(.45, 2.0); r = (.56 if x < 1.7 else bell(x)+.05)+rnd.uniform(.06, .2); c = rnd.choice([0x8d8981, 0x5a5751, 0xa7a39a, 0x3a3835]); w = rnd.uniform(.08, .22)
        K.at(roll(a)@shift(x, r, 0), (lambda: K.box((0, 0, 0), w, rnd.uniform(.08, .2), rnd.uniform(.08, .2), c, STEEL, step=9, cut=1)) if i % 3 else (lambda: K.rod((-w, 0, 0), (w, 0, 0), .055, c, METAL, 10 if hi else 6)))
    for i in range(34 if hi else 9):
        a = rnd.uniform(0, TAU); x = rnd.uniform(.35, 1.2); far = rnd.random() < .3; n = rnd.choice([1, 1, 2, 3]) if hi else 1; r0 = rnd.uniform(.64, .9); L = []; t = rnd.uniform(-.9, .9); c = rnd.choice([0xc6c2b9, 0xa9a59c, 0x8a867f, 0x2f2d2b, 0x3b3936]); R = rnd.uniform(.012, .026)
        for j in range(5): f = j/4; X = x+(2.3 if far else 1.1)*f*rnd.uniform(.8, 1.1); L.append((X, a+t*f+rnd.uniform(-.12, .12), max(r0+rnd.uniform(-.05, .12), bell(X)+.07 if X > 1.85 else 0)))
        for k in range(n): K.pipe([pol(X, r+.0*k, q+k*.075/max(r, .4)) for X, q, r in L], R, c, METAL, 5 if hi else 4, soft=4 if hi else 2, caps=False)
    if hi:
        for i in range(10): a = rnd.uniform(.6, TAU-.6); K.pipe([pol(x, bell(x)+.045, a+.02*math.sin(x*9+i)) for x in np.linspace(2.0, 3.35, 7)], .011, rnd.choice([0x2f2d2b, 0xb5b1a8]), METAL, 5, soft=2, caps=False)
        for x, r, k in ((.38, .575, 32), (4-.05, 1.535, 60)):
            for j in range(k): K.at(roll(TAU*j/k), lambda: K.rod((x-.05, r, 0), (x+.05, r, 0), .014, 0xc0bcb3, METAL, 5))
    return K

# ---- round the engines: x is the hall's own here
def tail():
    K = Kit(); C = shift(0, *AX); R = 5.03; ZINC, EDGE, GOLD, BLUE = 0xb9b45e, 0x9b9750, 0xeba136, 0x3a8fcb
    def shield():
        # the plate: rings of small fields that carry the soft shadow; dark openings where the outer engines pass
        rr = [0, .6, 1.2, 1.8, 2.4, 3.0, 3.5, 3.92]; K.lathe([(PLATE-.30, .001)]+[(PLATE-.30, r, ZINC) for r in rr[1:]]+[(PLATE-.17, 3.94, EDGE), (PLATE-.17, 4.02, EDGE), (PLATE-.24, 4.04, EDGE)]+[(PLATE-.24, r, 0xa7a458) for r in (4.3, 4.6, 4.9)]+[(PLATE-.24, R-.02, 0xa7a458), (PLATE-.45, R, 0x8e8b86)], 144, mat=SHIELD)
        for i in range(4):
            a = TAU/8+i*TAU/4; c = [(3.86-.0+dy*1.02, dz*1.02) for dy, dz in ((-1, -.62), (-.62, -1), (.8, -1), (1.05, -.6), (1.05, .6), (.8, 1), (-.62, 1), (-1, .62))]; K.at(roll(a), lambda: (K.plate([(PLATE-.285, y, z) for y, z in c], .03, (1, 0, 0), 0x0d0d0c, MATT), K.pipe([(PLATE-.265, y, z) for y, z in c+c[:1]], .03, 0x8d8a4a, PAINT, 6, soft=0, caps=False)))
            # orange strips on the rim, in fields between the engines, and the lugs outside them
            for g in (-1, 0, 1):
                for j in range(4 if g else 3): b = i*TAU/4+g*.31+(j-1.5+(.5 if not g else 0))*.036; K.at(roll(b), lambda: (K.beam((PLATE-.16, 4.06, 0), (PLATE-.16, 4.94, 0), .10, .07, GOLD if j % 2 else 0xd8912c, up=(1, 0, 0), step=.45, cut=1)))
            for g in (-.13, .15): K.at(roll(i*TAU/4+g), lambda: (K.box((PLATE-.17, 4.5, 0), .1, .34, .09, 0x8e8b48, step=9, cut=1), K.box((PLATE-.13, 4.36, .02), .1, .08, .16, 0x3c3b22, MATT, step=9, cut=1)))
            for g in (-.43, .43): K.at(roll(i*TAU/4+g), lambda: K.plate([(PLATE-.12, 4.85, -.5), (PLATE-.12, 5.0, .5), (PLATE-.12, 5.32, .16), (PLATE-.12, 5.30, -.16)], .2, (1, 0, 0), GOLD))
        # the skirt: real ribs all round, black and white by turns, a row of clips at its edge
        n = 216; prof = [(0, 0), (.30, 0), (.40, .055), (.72, .055), (.82, 0)]; A = [(i+f)/n*TAU for i in range(n) for f, _ in prof]; H = [h for i in range(n) for _, h in prof]; X = [PLATE-.42, PLATE-1.4, PLATE-2.6, PLATE-3.8, PLATE-5.0, PLATE-6.2]; k = len(A); b = K.put([(x, (R+h-.01)*math.cos(a), (R+h-.01)*math.sin(a)) for x in X for a, h in zip(A, H)])
        for i in range(len(X)-1):
            for j in range(k): e = (j+1) % k; f = (j+.5)/k; K.face([b+i*k+j, b+i*k+e, b+(i+1)*k+e, b+(i+1)*k+j], 0x17181b if math.floor(f*8) % 2 else 0xe4e3de, PAINT)
        for j in range(72): K.at(roll(TAU*(j+.5)/72), lambda: K.box((PLATE-.44, R+.045, 0), .07, .05, .13, 0xb9b9b5, METAL, step=9, cut=1))
        # the two upper engine covers: black outside, bare frames within, a bright rim; a fin on each
        for e in (1, -1):
            a = e*TAU/8
            def cover():
                m = lambda f: 4.5+f*.35; q = lambda f, o: (2.35-o)*(1-f*.82); x = lambda f: PLATE+1.4-f*9.6; N = 40; F = [0, .03, .08, .14, .2, .28, .38, .5, .65, .8, 1]; W = 1.85
                pt = lambda f, o, i: (x(f), m(f)+q(f, o)*math.cos(-W+2*W*i/N), q(f, o)*math.sin(-W+2*W*i/N))
                for o, c, mat, turn in ((0, 0x17181b, PAINT, 0), (.05, 0x8c7f68, DULL, 1)):
                    b = K.put([pt(f, o, i) for f in F for i in range(N+1)])
                    for r in range(len(F)-1):
                        for i in range(N): Q = [b+r*(N+1)+i, b+r*(N+1)+i+1, b+(r+1)*(N+1)+i+1, b+(r+1)*(N+1)+i]; K.face(Q[::-1] if turn else Q, c, mat)
                K.pipe([pt(0, .025, i) for i in range(N+1)], .055, 0xb8b6b0, METAL, 8, soft=0)
                for f, r in ((.055, .035), (.115, .04), (.18, .05), (.26, .045)): K.pipe([pt(f, .11, i) for i in range(N+1)], r, 0xb39b6e, DULL, 6, soft=0)
                for i in range(3, N, 5): K.pipe([pt(f, .08, i) for f in (.01, .1, .2, .3)], .02, 0x7f745f, DULL, 5, soft=0)
                for i in range(6, N-5, 6): K.rod(pt(.005, .09, i), pt(.055, .11, i+1.5), .018, 0x6d6352, DULL, 5); K.rod(pt(.005, .09, i+3), pt(.055, .11, i+1.5), .018, 0x6d6352, DULL, 5)
                for i in range(0, N+1, 2): K.pipe([pt(f, -.012, i) for f in (.02, .3, .6, .95)], .02, 0x1c1d20, PAINT, 4, soft=0, caps=False)
                S = [(PLATE-2.6, 6.5), (PLATE+.9, 6.5), (PLATE+.9, 8.6), (PLATE-.6, 8.6)]; b = K.put([(X, r, o*(.12 if r < 7 else .04)) for o in (1, -1) for X, r in S])
                for f in ((0, 1, 2, 3), (7, 6, 5, 4), (4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2)): K.face([b+i for i in f], 0x1a1b1e, PAINT)
                for t in (.25, .5, .75):
                    for o in (1, -1): K.rod((PLATE-2.6+t*2, 6.5+t*2.1, o*(.125-.08*t)), (PLATE+.9, 6.5+t*2.1, o*(.125-.08*t)), .008, 0x2a2b2f, PAINT, 4)
            K.at(roll(a), cover)
    K.at(C, shield)
    # the stand: measured where it could be, see cradles in src/rocket-center/hallrocket.js
    P1, D, UP, OUT, H = 134.06, 2.44, 4.23, 4.94, AX[0]
    def side(e):
        z = AX[1]+e*OUT; O = lambda x, y, o: (x, y, AX[1]+e*o)
        for i in range(4):
            x = P1-i*D; K.at(np.array([[0, -1, 0, x], [1, 0, 0, 0], [0, 0, 1, z], [0, 0, 0, 1.]]), lambda: K.lathe([(0, .001), (0, .36, BLUE), (.035, .36, BLUE), (.04, .243, BLUE)]+[(h, .24, BLUE) for h in (.3, .8, 1.5, 2.3, 3.1, 3.7, 4.05)]+[(4.16, .24, BLUE), (4.165, .34, BLUE), (UP, .34, BLUE)], 32, mat=PAINT))
            for j in range(8): a = TAU*j/8+.2; K.rod((x+math.cos(a)*.3, .03, z+math.sin(a)*.3), (x+math.cos(a)*.3, .07, z+math.sin(a)*.3), .022, 0x9fa6ab, METAL, 6)
            K.box((x, UP+.32, z+e*.02), .05, .56, .5, BLUE, step=9)
            if i < 3: K.box((x-.25, UP+.36, z+e*.262), .34, .42, .03, 0x4a9cd4, step=9); [K.rod((x-.25+u, UP+.36+w, z+e*.27), (x-.25+u, UP+.36+w, z+e*.31), .022, 0x1d4a6b, METAL, 6) for u in (-.1, .1) for w in (-.13, .13)]
        K.girder(O(P1+.62, UP+.31, OUT), O(P1-3*D-.65, UP+.31, OUT), .5, .62, BLUE, ribs=15, t=.045)
        K.box((P1+.12, UP+.86, z), .95, .5, .5, BLUE); K.box((P1+.35, UP+.62, z-e*.02), 1.0, .06, .72, 0x4a9cd4)
        # brace: a gusset at the tip, a short round leg, a long built-up leg
        tip = O(132.75, H-.5, 5.32); K.plate([O(132.55, H-.32, 5.34), O(133.0, H-.32, 5.34), O(133.32, H-1.32, 5.28), O(132.55, H-1.42, 5.28), O(131.55, H-1.85, 5.25), O(131.35, H-1.65, 5.25)], .07, (0, .05, 1), BLUE); K.box((132.78, H-.68, AX[1]+e*5.36), .42, .72, .16, BLUE); K.box((133.02, H-1.34, AX[1]+e*5.32), .62, .05, .4, 0x4a9cd4)
        K.rod(O(133.08, H-1.36, 5.31), O(P1+.02, UP+1.25, 5.02), .105, BLUE, PAINT, 16); K.plate([O(P1-.32, UP+1.1, 5.0), O(P1-.05, UP+1.1, 5.0), O(P1-.28, UP+2.05, 5.12)], .05, (0, 0, 1), 0x4a9cd4); K.at(np.array([[0, 0, 1, P1+.05], [1, 0, 0, UP+1.1], [0, 1, 0, z+e*.06], [0, 0, 0, 1.]]), lambda: K.lathe([(0, .16), (.2, .16, BLUE)], 14, mat=PAINT))
        K.girder(O(132.5, H-.95, 5.28), O(127.82, UP+.68, 5.06), .34, .36, BLUE, up=(0, 1, 0), ribs=9); K.box((127.9, UP+.67, z+e*.1), .9, .05, .55, 0x4a9cd4); K.rod(O(132.35, H-.62, 5.33), O(130.2, H-.72, 5.2), .035, 0x2f7db6, PAINT, 8)
        for u in (0, .28, .56, .84, 1.12): K.rod(O(131.7+u, H-1.62+u*.18, 5.28), O(131.7+u, H-1.62+u*.18, 5.36), .026, 0x1d4a6b, METAL, 6)
        # slanting plates from the post heads down to the low cross beams
        for x in (P1, P1-3*D): K.plate([O(x, UP+.05, OUT-.2), O(x, UP-.95, OUT-.28), O(x, 2.74, 3.55), O(x, 3.36, 3.3)], .09, (1, 0, 0), BLUE); K.plate([O(x+.2, UP-.02, OUT-.22), O(x-.2, UP-.02, OUT-.22), O(x-.2, 3.36, 3.3), O(x+.2, 3.36, 3.3)], .04, (0, 1, -e), 0x4a9cd4); K.plate([O(x+.2, UP-.98, OUT-.3), O(x-.2, UP-.98, OUT-.3), O(x-.2, 2.74, 3.55), O(x+.2, 2.74, 3.55)], .04, (0, 1, -e), 0x2f7db6)
        for i in (1, 2): x = P1-i*D; K.plate([O(x, UP+.05, OUT-.2), O(x, UP-.7, OUT-.25), O(x, 3.3, 4.0), O(x, 3.75, 3.9)], .06, (1, 0, 0), BLUE)
    for e in (1, -1): side(e)
    for x in (P1, P1-3*D):
        a, b = (x, 3.05, AX[1]-3.6), (x, 3.05, AX[1]+3.6); K.girder(a, b, .46, .62, BLUE, ribs=9, t=.045)
        for e in (1, -1): K.box((x, 3.05, AX[1]+e*3.42), .3, .5, .06, 0x2f7db6, step=9)
        if x == P1: K.box((x+.02, 3.52, AX[1]+.05), .62, .6, .78, BLUE); K.rod((x-.3, 3.6, AX[1]+.05), (x-1.05, 3.6, AX[1]+.05), .13, 0x5f6468, METAL, 14); [K.rod((x+.33, 3.4+u, AX[1]+.05+w), (x+.37, 3.4+u, AX[1]+.05+w), .024, 0x1d4a6b, METAL, 6) for u in (-.1, .05, .2) for w in (-.28, 0, .28)]
    for z in (AX[1]-2.2, AX[1]+2.2): K.beam((P1-.25, 2.86, z), (P1-3*D+.25, 2.86, z), .2, .26, 0x2f7db6)
    for a, b in ((-2.2, 2.2), (2.2, -2.2)): K.beam((P1-.4, 2.84, AX[1]+a), (P1-3*D+.4, 2.84, AX[1]+b), .12, .12, 0x2f7db6)
    # a ribbed board with two dark plates on the first post, as a visitor finds it; nothing is written on them
    def board():
        for i in range(9): K.rod((.0, -.4+i*.1, -.42), (.0, -.4+i*.1, .42), .045, 0xb9bcbe, METAL, 8)
        for q in (-.45, .45): K.box((.03, 0, q), .06, .98, .13, 0xc6c8c9, METAL, step=.25)
        for y, h in ((.25, .32), (-.14, .38)): K.box((.055, y, 0), .03, h, .42, 0x1e1b18, DULL, step=9)
    n = math.radians(62); K.at(np.array([[math.cos(n), 0, -math.sin(n), P1+math.cos(n)*.3], [0, 1, 0, 2.72], [math.sin(n), 0, math.cos(n), AX[1]+OUT+math.sin(n)*.3], [0, 0, 0, 1.]]), board)
    return K

bpy.ops.wm.read_factory_settings(use_empty=True); E = [engine(i).make(f'engine{i}') for i in range(3)]; T = tail().make('tail')

# ---- soft shadows
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 4; sc.cycles.use_denoising = False
if not sc.world: sc.world = bpy.data.worlds.new('w')
def only(*show):
    for o in bpy.data.objects: o.hide_render = o not in show
def soft(o, reach, samples, others=()):
    """How open to the room each corner is, written into the fourth part of its colour; corners of one smooth point share one value."""
    sc.world.light_settings.distance = reach; sc.cycles.samples = samples; only(o, *others); me = o.data; a = me.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = a
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); n = len(me.loops); v = np.zeros(n*4); me.color_attributes['ao'].data.foreach_get('color', v); v = v.reshape(-1, 4)[:, 0]
    i = np.zeros(n, int); me.loops.foreach_get('vertex_index', i); N = np.zeros(n*3); me.corner_normals.foreach_get('vector', N); key = np.c_[i, np.round(N.reshape(-1, 3)*20).astype(int)]; _, w = np.unique(key, axis=0, return_inverse=True); w = w.ravel(); v = (np.bincount(w, v)/np.bincount(w))[w]
    c = np.zeros(n*4); me.color_attributes['Color'].data.foreach_get('color', c); c = c.reshape(-1, 4); c[:, 3] = np.round(np.clip(v, 0, 1)*63)/63; me.color_attributes['Color'].data.foreach_set('color', c.ravel()); me.color_attributes.remove(me.color_attributes['ao']); me.color_attributes.active_color = me.color_attributes['Color']; print(o.name, 'soft shadow', v.mean().round(2), flush=True)
def solid(name, V, F, emit=None):
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); s = nt.nodes.new('ShaderNodeEmission' if emit else 'ShaderNodeBsdfDiffuse'); s.inputs['Color'].default_value = (1, 1, 1, 1)
    if emit: s.inputs['Strength'].default_value = emit
    nt.links.new(s.outputs[0], out.inputs['Surface']); me.materials.append(m); return o
SPP = 12 if QUICK else 64
for i, o in enumerate(E): soft(o, 1.6, SPP)
engines = []; spots = [(AX[0]+RING*math.cos(a), AX[1]+RING*math.sin(a), a) for a in (TAU/8+i*TAU/4 for i in range(4))]+[(*AX, 0)]
for y, z, a in spots: c = bpy.data.objects.new('copy', E[1].data); c.location = (GIMBAL, y, z); c.rotation_euler = (a+TAU*3/8 if (y, z) != AX else 1.05, 0, 0); bpy.context.collection.objects.link(c); engines.append(c)
hull = Kit(); hull.at(shift(0, *AX), lambda: hull.lathe([(PLATE-.5, 4.9), (45, 4.9)], 48, mat=MATT)); hull = hull.make('hull'); soft(T, 2.2, SPP, engines+[hull])
# the floor from x 100 to 145, z 2 to 29.4: red the light of the windows, green that of the lamps, blue what is close above; each as a share of what would come with nothing in between
X0, X1, Z0, Z1 = 100., 145., 2., 29.4; w, h = (512, 312) if QUICK else (1024, 624); floor = solid('floor', [(X0, 0, Z0), (X1, 0, Z0), (X1, 0, Z1), (X0, 0, Z1)], [(3, 2, 1, 0)]); uv = floor.data.uv_layers.new(name='UV'); uv.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); nt = floor.data.materials[0].node_tree; tex = nt.nodes.new('ShaderNodeTexImage'); nt.nodes.active = tex
day = [solid('n', [(a, 2.9, 2.05), (b, 2.9, 2.05), (b, 15.1, 2.05), (a, 15.1, 2.05)], [(0, 1, 2, 3)], 3) for a, b in ((79.1, 107.1), (112.1, 140.1))]+[solid('e', [(144.95, 0, 7.3), (144.95, 0, 25.1), (144.95, 15.1, 25.1), (144.95, 15.1, 7.3)], [(0, 1, 2, 3)], 3)]
lamp = [solid('l', [(60, 18.4, z-.3), (145, 18.4, z-.3), (145, 18.4, z+.3), (60, 18.4, z+.3)], [(0, 1, 2, 3)], 20) for z in (5, 26.5)]; things = [T, hull]+engines
def bake(kind, show, name):
    img = bpy.data.images.new(name, w, h, float_buffer=True); img.colorspace_settings.name = 'Non-Color'; tex.image = img; only(floor, *show); bpy.ops.object.select_all(action='DESELECT'); floor.select_set(True); bpy.context.view_layer.objects.active = floor; sc.cycles.samples = SPP*(1 if kind == 'AO' else 2)
    if kind == 'AO': sc.world.light_settings.distance = 1.3; bpy.ops.object.bake(type='AO', margin=0)
    else: bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT'}, margin=0)
    p = np.zeros(w*h*4, np.float32); img.pixels.foreach_get(p); return p.reshape(h, w, 4)[::-1, :, 0].copy()
def blur(a, r): k = np.exp(-np.arange(-3*r, 3*r+1)**2/(2*r*r)); k /= k.sum(); f = lambda x: np.convolve(np.pad(x, 3*r, 'edge'), k, 'valid'); return np.apply_along_axis(f, 0, np.apply_along_axis(f, 1, a))
def share(show, name): return np.clip(blur(bake('L', show+things, name), 2)/np.maximum(blur(bake('L', show, name+'0'), 2), 1e-5), 0, 1)
P = np.stack([share(day, 'day'), share(lamp, 'lamp'), np.clip(blur(bake('AO', things, 'near'), 1), 0, 1)], -1); print('floor', P.reshape(-1, 3).mean(0).round(2), P.reshape(-1, 3).min(0).round(2), flush=True)
out = bpy.data.images.new('out', w, h); out.colorspace_settings.name = 'Non-Color'; out.pixels.foreach_set(np.concatenate([P, np.ones((h, w, 1))], -1)[::-1].astype(np.float32).ravel()); sc.view_settings.view_transform = 'Raw' if 'Raw' in [i.name for i in bpy.types.ColorManagedViewSettings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
out.filepath_raw = str(ROOT/'public/models/saturn_floor.webp'); out.file_format = 'WEBP'; out.save(quality=88)
bpy.ops.object.select_all(action='DESELECT')
for o in E+[T]: o.hide_render = False; o.select_set(True)
(ROOT/'models').mkdir(exist_ok=True); bpy.ops.export_scene.gltf(filepath=str(ROOT/'models/saturn_tail.glb'), use_selection=True, export_yup=False, export_format='GLB', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_apply=False, export_animations=False)
# the two lighter engines once more for the rocket that stands outside: ordinary materials, three of them
P3 = {}
for n, m, r in (('bare metal', .85, .42), ('dull metal', .45, .72), ('dark', 0, .9)):
    a = P3[n] = bpy.data.materials.new(n); a.use_nodes = True; b = a.node_tree.nodes['Principled BSDF']; b.inputs['Metallic'].default_value = m; b.inputs['Roughness'].default_value = r
for o in E[1:]:
    old = [m.name for m in o.data.materials]; new = ['bare metal' if int(n.split('.')[0].split(',')[2]) > 160 else 'dark' if n == MATT else 'dull metal' for n in old]; i = np.zeros(len(o.data.polygons), int); o.data.polygons.foreach_get('material_index', i); K3 = list(dict.fromkeys(new)); o.data.materials.clear()
    for n in K3: o.data.materials.append(P3[n])
    o.data.polygons.foreach_set('material_index', np.array([K3.index(n) for n in new])[i]); o.data.uv_layers.remove(o.data.uv_layers[0])
bpy.ops.object.select_all(action='DESELECT')
for o in E[1:]: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(ROOT/'models/f1_far.glb'), use_selection=True, export_yup=False, export_format='GLB', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_apply=False, export_animations=False)
print('done')
