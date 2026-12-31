"""The lying Saturn V's second stage: skirt with the five engines in it, tank, the yellow cover over its front with its wheel, and the two blue cradles; and the J-2 engine by itself in three finenesses, which the third stage uses too.
  nice -n 19 blender -b --factory-startup -t 4 -P tools/build_saturn_second.py [-- quick]      then: npm run models saturn_second
After public pictures; the finer pipes round the engines are made up in the manner of the real ones."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from saturnkit import *
R, E, WHITE, BLACK, GREY, GOLD, BLUE, LIGHT, GREEN = 5.03, 88.3, 0xe4e3de, 0x17181b, 0xb9bab8, 0xf0c468, 0x3a8fcb, 0x4a9cd4, 0x9ba268
SKIN = '19,120,0,0'; J2 = [(8.5+2.67*math.cos(a), 15.7+2.67*math.sin(a), a) for a in (TAU/8+i*TAU/4 for i in range(4))]+[(*AX, 0)]; HINGE = E-1.2

# J-2: 3.4 m long, 2 across; x runs from the joint to the mouth
def engine(level):
    K = Kit(); hi = level == 0; seg = (56, 28, 14)[level]; rnd = random.Random(23); bell = lambda x: .23+.78*max(0, (x-1.25)/2.12)**.62; pol = lambda x, r, a: (x, r*math.cos(a), r*math.sin(a))
    O = [(.10, .001), (.10, .17, 0x8f8b84), (.18, .33, 0xaaa69d), (.60, .33, 0x8a867e), (.63, .42, 0xb5b1a8), (.75, .42, 0xb5b1a8), (.78, .30, 0x8a867e), (1.25, .235, 0x7f7a72)]; n = (14, 7, 3)[level]
    for i in range(1, n+1):
        x = 1.28+i*2.03/n; w = .034 if hi else .06; r = bell(x); O += [(x-w, bell(x-w), 0x9b958a)]+([(x-w*.7, r+.034, 0xc9c4b9), (x, r+.034, 0xc9c4b9), (x+.004, bell(x), 0x8d877c)] if level < 2 else [(x, r+.03, 0xc4bfb4)])
    K.lathe(O+[(3.36, 1.012, 0x9b958a), (3.37, 1.05, 0xd5d0c5), (3.40, 1.05, 0xd5d0c5), (3.40, .99, 0xd5d0c5)], seg, mat=WORN); K.lathe([(3.40, .99)]+[(x, bell(x)-.03, 0x8b8579) for x in np.linspace(3.2, 1.45, 8 if level < 2 else 3)]+[(1.25, .19, 0x6b665d), (.9, .24, 0x5a564e), (.9, .001, 0x5a564e)], seg, mat=TUBES(48))
    if level == 2: K.ball((.45, .62, .35), .33, 0xd9d8d2, PAINT, 10); K.rod((.3, -.62, .1), (1.4, -.55, .1), .22, 0x9c978e, STEEL, 8); K.rod((.3, .2, -.68), (1.3, .2, -.62), .2, 0x9c978e, STEEL, 8); return K
    # the collar the pumps' exhaust enters by, and its thick feed
    s2 = (32, 16)[level]; T = lambda x, r, q, c, a0=0, a1=TAU, k=8: K.pipe([pol(x, r, a0+(a1-a0)*i/s2) for i in range(s2+1)], q, c, METAL, k if hi else 5, soft=0, caps=a1-a0 < TAU-.01)
    T(1.86, bell(1.86)+.10, .095, 0xb7b2a7); T(2.02, bell(2.02)+.03, .035, 0xd0cbc0); T(.98, .43, .055, 0xa9a59b, .3, 5.6)
    K.pipe([(.72, -.62, .16), (1.1, -.86, .18), (1.55, -.80, .16), (1.86, -.60, .10)], .115, 0xb2ada2, STEEL, 12 if hi else 7); K.pipe([(.8, .30, -.66), (1.2, .46, -.74), (1.6, .52, -.62), (1.86, .46, -.45)], .10, 0xaaa59a, STEEL, 12 if hi else 7)
    # two pumps, each a stack of drums, and the wide ducts that come down to them from the stage
    for y, z, c in ((-.62, .1, 0xa8a399), (.25, -.68, 0x9a958b)):
        K.at(shift(0, y, z), lambda: K.lathe([(.22, .001), (.22, .14, c), (.28, .24, c), (.52, .24, c), (.54, .30, 0xc3beb3), (.62, .30, 0xc3beb3), (.64, .23, 0x7d786f), (.86, .23, c), (.88, .28, 0xc3beb3), (.95, .28, 0xc3beb3), (.97, .20, c), (1.3, .17, 0x8d8880), (1.34, .05, c), (1.34, .001, c)], 24 if hi else 12, mat=STEEL))
        q = 1.25; K.pipe([(.3, y, z), (.05, y*1.12, z*1.12), (-.25, y*q, z*q), (-.75, y*q, z*q)], .135, 0xb7b2a8, STEEL, 14 if hi else 8, bands=7 if hi else 0, band=0x77736b)
        if hi:      # the braces round the bellows
            for i in range(6): a, b = i*TAU/6, (i+.5)*TAU/6; K.rod((-.28, y*q+.19*math.cos(a), z*q+.19*math.sin(a)), (-.5, y*q+.2*math.cos(b), z*q+.2*math.sin(b)), .014, 0xd5d1c8, METAL, 5); K.rod((-.5, y*q+.2*math.cos(b), z*q+.2*math.sin(b)), (-.72, y*q+.19*math.cos(a), z*q+.19*math.sin(a)), .014, 0xd5d1c8, METAL, 5)
    K.ball((.50, .64, .36), .33, 0xdedcd5, PAINT, 24 if hi else 12); K.ball((.32, -.45, -.5), .19, 0x9e9a91, STEEL, 18 if hi else 10); K.ball((1.05, -.42, .52), .13, 0xc9c5bb, METAL, 14 if hi else 8)
    # the joint: a cross in a yoke, red struts that hold it for the journey
    K.box((-.02, 0, 0), .16, .34, .34, 0x9c988f, STEEL, step=9); K.rod((-.14, 0, 0), (.1, 0, 0), .11, 0x7b776f, STEEL, 12)
    for a, b in (((-.42, .30, .66), (.95, .16, .44)), ((-.42, -.30, -.62), (.95, -.16, -.42))): K.rod(a, b, .038, 0xb5342a, PAINT, 8 if hi else 5); K.rod(a, tuple(np.array(a)+(np.array(b)-a)*.42), .065, 0xb5342a, PAINT, 10 if hi else 6)
    for i in range(84 if hi else 12):
        a = rnd.uniform(0, TAU); x = rnd.uniform(.05, 1.3); P = []
        for j in range(5): P.append(pol(x, max(.4, .40+.12*j % .3+rnd.uniform(0, .26)), a)); a += rnd.uniform(-.55, .55); x = min(1.75, max(-.1, x+rnd.uniform(-.3, .42)))
        K.pipe(P, rnd.uniform(.007, .012) if i % 2 else rnd.uniform(.014, .032), rnd.choice([0xd2cec4, 0x8f8b83, 0xb0aca3, 0xb59d6e, 0xe9e6de]), METAL, 5 if hi else 4, soft=2, caps=False)
    if hi:
        for i in range(22): a = rnd.uniform(0, TAU); r = rnd.uniform(.44, .66); K.at(roll(a), lambda: K.box((rnd.uniform(.1, 1.1), r, 0), rnd.uniform(.12, .3), rnd.uniform(.08, .16), rnd.uniform(.1, .24), rnd.choice([0x77736b, 0xc2beb5, 0x3d3b38]), STEEL, step=9, cut=1))
        for i in range(7): a = .5+i*.055; K.pipe([pol(x, bell(x)+.05, a) for x in np.linspace(1.95, 3.0, 6)], .008, 0xe0ddd4, METAL, 4, soft=2, caps=False)
    return K

def stage():
    K = Kit(); W = lambda f, x: WHITE; B = lambda f, x: BLACK
    def ring(x, w=.09, col=GREY, h=.035, r=R): K.lathe([(x-w/2, r-.02), (x-w/2, r+h, col), (x+w/2, r+h, col), (x+w/2, r-.02, col)], 128, mat=PAINT)
    # the wide bare edge with its bolts; the skirt; the tank
    K.lathe([(E-.30, R, GREY), (E-.30, R+.07, 0xa9a9a5), (E, R+.07, 0xa9a9a5), (E, 4.50, 0xb4b4ae), (E-.10, 4.50, 0x9a9a94), (E-.10, 4.84, 0x9a9a94)], 128, mat=DULL)
    for i in range(108): K.at(roll(TAU*(i+.5)/108), lambda: K.rod((E-.01, 4.93, 0), (E+.025, 4.93, 0), .022, 0x77776f, METAL, 6))
    for i in range(12): K.at(roll(TAU*i/12+.1), lambda: (K.box((E+.02, 4.62, 0), .04, .10, .16, 0x8e8e88, DULL, step=9, cut=1), K.box((E-.15, R+.09, 0), .22, .06, .26, 0x8e8e88, METAL, step=9, cut=1)))
    K.ribs([83.9, 85.4, 86.9, E-.30], B, R); ring(83.86); K.lathe([(x, R) for x in (71.12, 73, 75, 77, 79, 81, 82.6, 83.82)], 128, col=WHITE, mat=SKIN); ring(71.08); K.ribs([69.6, 70.3, 71.04], B, R)
    for x in (74.4, 77.6, 80.8): ring(x, .02, 0xc2c2be, .004)
    for a in (28, 166, 309): K.at(roll(math.radians(a)), lambda: (K.pipe([(x, R+.04, 0) for x in np.linspace(70.4, 84.4, 8)], .13, 0xd2d3cf, SKIN, 10, soft=0), [K.box((x, R+.05, 0), .07, .22, .36, 0xd2d3cf, SKIN, step=9, cut=1) for x in np.linspace(71.6, 83.4, 7)]))
    # inside the skirt: green, with a stringer every five degrees, frames, white blankets, and the cone that takes the engines' push
    low = lambda f: .27 < f % 1 < .50; wall = lambda f: 0x5d594e if low(f) else GREEN      # below on the far side the wall is bare: no blankets, dark frames close together
    K.lathe([(85.7, 4.84), (87, 4.84, wall), (E-.10, 4.84, wall)], 96, mat=PAINT)
    for i in range(72): K.at(roll(TAU*i/72), lambda: K.box((86.95, 4.78, 0), 2.4, .12, .045, 0x6b665a if low(i/72) else 0xa0a572, step=1.2, cut=1))
    for x in (86.1, 87.2): K.lathe([(x-.04, 4.84), (x-.04, 4.60, 0x868c5a), (x+.04, 4.60, 0x868c5a), (x+.04, 4.84, 0x868c5a)], 96, mat=PAINT)
    for x in (86.45, 86.8, 87.55, 87.9): K.lathe([(x-.03, 4.84), (x-.03, 4.56, 0x77725f), (x+.03, 4.56, 0x77725f), (x+.03, 4.84, 0x77725f)], 28, .275*TAU, .495*TAU, mat=PAINT)
    for i in range(8):
        a = TAU*i/8+.2
        if low(a/TAU): continue
        A = np.linspace(a-.20, a+.20, 9); b = K.put([(x, r*math.cos(q), r*math.sin(q)) for x, r in ((86.25, 4.50), (87.95, 4.62)) for q in A])
        for j in range(8): K.face([b+j, b+9+j, b+10+j, b+1+j], 0xe9e9e5, MATT); K.face([b+j, b+1+j, b+10+j, b+9+j], 0xd9d9d4, MATT)
        for j in range(5): K.at(roll(a-.16+j*.08), lambda: K.beam((86.28, 4.47, 0), (87.92, 4.59, 0), .05, .06, 0xf0f0ec, MATT, up=(0, 1, 0), step=.9, cut=1))
        for q in (a-.21, a+.21): K.at(roll(q), lambda: K.beam((86.25, 4.58, 0), (87.95, 4.70, 0), .03, .24, 0xe2e2de, MATT, up=(0, 1, 0), step=.9, cut=1))
    K.lathe([(85.7, 4.84), (85.72, 4.7, 0x7d8352), (86.35, 3.7, GREEN), (86.95, 2.75, GREEN), (87.05, 2.70, 0xa0a572), (87.05, 2.45, 0xa0a572), (86.6, 2.3, 0x767c4e), (86.5, .001, 0x767c4e)], 96, mat=PAINT)
    for i in range(48): K.at(roll(TAU*(i+.5)/48), lambda: K.beam((85.80, 4.63, 0), (86.98, 2.78, 0), .04, .07, 0xa0a572, up=(1, 0, 0), step=1.2, cut=1))
    for i in range(4): K.at(roll(TAU*i/4+TAU/8), lambda: (K.beam((86.85, .3, 0), (86.85, 2.9, 0), .30, .34, 0x9aa06c, up=(1, 0, 0)), K.box((87.0, 2.67, 0), .14, .62, .62, 0xaeb37f, step=9)))
    K.box((86.95, 0, 0), .14, .7, .7, 0xaeb37f, step=9)
    rnd = random.Random(41)
    for i in range(4):
        for j in range(9):
            a = TAU*i/4+TAU/8+rnd.uniform(-.5, .5); b = a+rnd.uniform(-.35, .35); q = rnd.uniform(1.5, 2.1); K.pipe([(87.5+rnd.uniform(0, .3), q*math.cos(a), q*math.sin(a)), (87.25, (q+.35)*math.cos(a), (q+.35)*math.sin(a)), (86.9, 2.95*math.cos(b), 2.95*math.sin(b)), (86.28, 3.7*math.cos(b), 3.7*math.sin(b))], rnd.uniform(.015, .04), rnd.choice([0xd8d5cc, 0xa9a59b, 0xe9e6de, 0x6e6a62]), METAL, 6, soft=4, caps=False)
        a = TAU*i/4+.12; K.pipe([(86.9, 3.0*math.cos(a), 3.0*math.sin(a)), (87.9, 3.1*math.cos(a+.05), 3.1*math.sin(a+.05)), (88.2, 2.9*math.cos(a+.2), 2.9*math.sin(a+.2)), (87.9, 2.7*math.cos(a+.34), 2.7*math.sin(a+.34)), (87.0, 2.75*math.cos(a+.4), 2.75*math.sin(a+.4))], .035, 0xeceae4, PAINT, 8)
        for e in (-.25, .25): b = TAU*i/4+TAU/8+e; K.rod((86.9, 2.95*math.cos(b), 2.95*math.sin(b)), (87.75, 2.95*math.cos(b+e*.3), 2.95*math.sin(b+e*.3)), .03, 0xb5342a, PAINT, 7)
    # ---- the front: a yellow cone of plates with standing seams, tongues round its foot, rods to a wheel of pierced plate with a star in its eye
    first = len(K.f); F = 69.5; GO = 0xffda84; cone = lambda r: F-.12-(4.86-r)*.80
    K.lathe([(F+.12, R), (F+.12, R+.10, SUN), (F-.14, R+.10, SUN), (F-.14, 4.88, SUN), (cone(4.86), 4.86, GO)]+[(cone(r), r, GO) for r in (4.3, 3.6, 2.9, 2.2, 1.7)][:], 128, mat=PAINT)
    for i in range(24):
        K.at(roll(TAU*(i+.5)/24), lambda: (K.beam((cone(4.62)-.05, 4.62, 0), (cone(1.9)-.05, 1.9, 0), .05, .11, 0xffd57c, up=(1, 0, 0), step=1.4, cut=1), K.rod((cone(2.75)-.08, 2.75, 0), (66.62, 2.06, 0), .022, 0xffd57c, PAINT, 6), K.box((cone(2.75)-.05, 2.75, 0), .1, .16, .08, SUN, step=9, cut=1)))
    for i in range(96): K.at(roll(TAU*i/96), lambda: K.beam((F-.20, 4.93, 0), (cone(4.62)-.04, 4.64, 0), .16, .03, 0xffe09a if i % 2 else 0xf6c866, up=(1, 0, 0), step=9, cut=1))
    K.lathe([(66.72, 2.10), (66.72, 2.18, SUN), (66.36, 2.18, SUN), (66.36, 2.10, SUN), (66.50, 2.08, GO), (66.50, 1.02, GO), (66.36, 1.0, SUN), (66.36, .92, SUN), (66.72, .92, SUN), (66.72, 1.0, SUN), (66.58, 1.04, 0xe0ae4c), (66.58, 2.08, 0xe0ae4c), (66.72, 2.10, SUN)][::-1], 72, mat=PAINT)
    for r in np.linspace(1.12, 2.0, 8):      # the holes
        for i in range(60): a = TAU*(i+.5*(round(r*8) % 2))/60; K.at(roll(a), lambda: K.beam((66.492, r-.030, 0), (66.492, r+.030, 0), .042, .006, 0x2a2210, MATT, up=(1, 0, 0), step=9, cut=1))
    for i in range(5): K.at(roll(TAU*i/5+.3), lambda: (K.beam((66.50, 1.0, 0), (66.42, .1, 0), .17, .12, SUN, up=(1, 0, 0), step=.4), K.plate([(66.52, .95, -.26), (66.52, .95, .26), (66.46, .25, 0)], .03, (1, 0, 0), GO)))
    K.lathe([(66.6, .001), (66.6, .26, SUN), (66.3, .26, SUN), (66.28, .1, SUN), (66.02, .1, 0xf0dcae), (66.0, .001, 0xf0dcae)][::-1], 24, mat=PAINT); K.at(shift(66.0, 0, 0), lambda: K.pipe([(-.02, .16*math.cos(a), .16*math.sin(a)) for a in np.linspace(0, TAU, 17)], .035, 0xf0dcae, PAINT, 7, soft=0, caps=False))
    K.mats.append(CLEAN); old = K.mats.index(PAINT); K.m[first:] = [len(K.mats)-1 if m == old else m for m in K.m[first:]]      # clean paint, without the wear of the white skin
    K.lathe([(67.6, 1.7), (67.6, .001, 0x2b2c20)], 32, mat=MATT)
    return K

# a cradle: two posts and a girder on each side, a beam across below, and on them half a ring that holds the stage, on struts
def cradle(P1, x0):
    K = Kit(); D, UP, OUT = 2.1, 4.23, 4.94; O = lambda x, y, z: (x, y, AX[1]+z)
    for e in (1, -1):
        z = AX[1]+e*OUT
        for x in (P1, P1-D): K.at(np.array([[0, -1, 0, x], [1, 0, 0, 0], [0, 0, 1, z], [0, 0, 0, 1.]]), lambda: K.lathe([(0, .001), (0, .36, BLUE), (.035, .36, BLUE), (.04, .243, BLUE)]+[(h, .24, BLUE) for h in (.3, 1.2, 2.4, 3.6)]+[(4.16, .24, BLUE), (4.165, .34, BLUE), (UP, .34, BLUE)], 28, mat=PAINT))
        K.girder(O(P1+.6, UP+.31, e*OUT), O(P1-D-.6, UP+.31, e*OUT), .5, .62, BLUE, ribs=9, t=.045)
        K.beam(O(P1-D/2, 2.62, e*3.2), O(P1-D/2, UP+.05, e*4.75), .34, .40, BLUE)
        for a, q in ((97, 0), (107, 0), (117, 0), (127, 4.3), (138, 3.6), (149, 2.8), (160, 1.9), (171, .9)):      # struts from the ring down to the girder and to the beam below
            a = math.radians(a); y, z = AX[0]+5.40*math.cos(a), 5.40*math.sin(a); low, w = (UP+.60, OUT) if not q else (2.82+max(0, q-3.2)*1.07, q), P1-D/2
            for o in (-.5, .5): K.rod(O(x0+o*.4, y, e*z), O(max(P1-D-.5, min(P1+.5, x0+o*1.6)) if not q else w+o*.3, low[0], e*low[1]), .06, BLUE, PAINT, 8)
    K.box(O(P1-D/2, 2.62, 0), .44, .46, 6.5, BLUE, step=.6)
    K.at(shift(x0, *AX), lambda: K.lathe([(-.28, 5.14), (-.28, 5.42, BLUE), (-.23, 5.42, BLUE), (-.23, 5.19, BLUE), (.23, 5.19, BLUE), (.23, 5.42, BLUE), (.28, 5.42, BLUE), (.28, 5.14, BLUE), (-.28, 5.14, LIGHT)], 56, math.radians(92), math.radians(268), mat=PAINT))
    for i in range(29): a = math.radians(94+i*172/28); K.at(shift(x0, *AX)@roll(a), lambda: K.box((0, 5.30, 0), .46, .22, .03, BLUE, step=9, cut=1))
    return K

CLEAN, SUN = '0,120,0,0', 0xffd272
def bright(o, low):      # light goes to and fro between yellow faces: their soft shadow is never black
    me = o.data; n = len(me.loops); c = np.zeros(n*4); me.color_attributes['Color'].data.foreach_get('color', c); c = c.reshape(-1, 4); k = next(i for i, m in enumerate(me.materials) if m.name.split('.')[0] == CLEAN)
    for p in me.polygons:
        if p.material_index == k: q = list(p.loop_indices); c[q, 3] = low+(1-low)*c[q, 3]
    me.color_attributes['Color'].data.foreach_set('color', c.ravel())
def both():
    K = stage(); C = shift(0, *AX); K.v = [tuple(C[:3, :3]@np.array(p)+C[:3, 3]) for p in K.v]; return K.make('second'), cradle(86.6, 87.55).make('support2'), cradle(71, 69.95).make('support3')
if __name__ == '__main__':
    fresh(); E3 = [engine(i).make(f'j2_{i}') for i in range(3)]; A, B, C = both(); hung = []
    for y, z, a in J2: c = bpy.data.objects.new('copy', E3[1].data); c.location = (HINGE, y, z); c.rotation_euler = (a+TAU*3/8, 0, 0); bpy.context.collection.objects.link(c); hung.append(c)
    for o in E3: soft(o, .9, SPP)
    soft(A, 2.4, SPP, hung+[B, C]); bright(A, .5); soft(B, 2.2, SPP, [A]); soft(C, 2.2, SPP, [A]); save(E3+[A, B, C], 'saturn_second'); print('done')
