"""The lying Saturn V's third stage, the ring with the instruments, the adapter, the service and command modules and the escape tower. Its engine is the J-2 of build_saturn_second.py.
  nice -n 19 blender -b --factory-startup -t 4 -P tools/build_saturn_third.py [-- quick]      then: npm run models saturn_third
After public pictures; which box sits where on the green cone and in the ring is made up in the manner of the real ones."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from saturnkit import *
R, WHITE, BLACK, GREY, GOLD, GREEN, SILVER = 3.30, 0xe4e3de, 0x17181b, 0xb9bab8, 0xf0c468, 0x9ba268, 0xc9cac8
SKIN, PEARL = '19,120,0,0', '19,175,40,0'
P = lambda x, r, a: (x, r*math.cos(a), r*math.sin(a))

def stage():      # x = 56.6 is the edge of its skirt
    K = Kit(); E = 56.6; rnd = random.Random(29); W = lambda f, x: WHITE; ribs = lambda xs, col: K.ribs(xs, col, R, n=132, h=.05)
    def ring(x, w=.08, col=GREY, h=.03): K.lathe([(x-w/2, R-.02), (x-w/2, R+h, col), (x+w/2, R+h, col), (x+w/2, R-.02, col)], 96, mat=PAINT)
    # the yellow ring with its holes
    K.lathe([(E-.02, R+.02), (E-.02, R+.10, GOLD), (E+.24, R+.10, GOLD), (E+.24, 2.98, GOLD), (E+.16, 2.98, GOLD), (E+.16, R-.06, GOLD), (E-.3, R-.06, GOLD)], 96, mat=PAINT)
    for i in range(48): K.at(roll(TAU*(i+.5)/48), lambda: K.rod((E+.236, 3.20, 0), (E+.246, 3.20, 0), .048, 0x15130c, MATT, 10))
    for i in range(4): K.at(roll(TAU*i/4+.1), lambda: K.box((E+.2, R+.16, 0), .3, .2, .34, GOLD, step=9))
    dark = lambda f, x: BLACK if .10 < f < .22 or .60 < f < .72 else WHITE; ribs([54, 55.3, E-.04], dark); ring(53.96)
    K.lathe([(x, R) for x in (46.0, 47.5, 49, 50.5, 52, 53.2, 53.92)], 96, col=WHITE, mat=SKIN); ring(45.96)
    for x in (48, 50.2, 52.2): ring(x, .02, 0xc2c2be, .004)
    ribs([43.72, 44.8, 45.92], W); K.lathe([(43.4, R-.06), (43.4, R+.10, GOLD), (43.7, R+.10, GOLD), (43.7, R-.02, GOLD)], 96, mat=PAINT); K.lathe([(43.4, 2.9), (43.4, R-.06, GOLD)], 96, mat=PAINT)
    for i in range(40): K.at(roll(TAU*(i+.5)/40), lambda: K.rod((43.395, 3.10, 0), (43.385, 3.10, 0), .045, 0x15130c, MATT, 9))
    for a in (1.1, 1.1+math.pi): K.at(roll(a), lambda: (K.at(shift(0, R, 0), lambda: K.lathe([(53.9, .02), (54.8, .50, WHITE), (55.3, .55, BLACK), (56.4, .55, BLACK), (56.7, .32, BLACK), (56.72, .001, 0x2a2b2e)], 26, mat=SKIN)), [K.rod((56.70, R+o, e), (56.95, R+o, e), .06, 0x7b776f, STEEL, 12, r1=.12) for o, e in ((.2, 0), (-.1, .22), (-.1, -.22))]))
    for a in (.35, 3.6): K.at(roll(a), lambda: K.pipe([(x, R+.03, 0) for x in np.linspace(44.2, 55.6, 7)], .09, 0xd2d3cf, SKIN, 8, soft=0))
    # the green cone behind the engine: smooth at its foot, ribbed above, a seam where they meet
    X = lambda r: E-.25+(3.05-r)*.88; K.lathe([(E-.25, 3.05), (X(2.2), 2.2, GREEN), (X(2.2)+.05, 2.2, 0xb0b67e), (X(2.14)+.04, 2.14, 0xb0b67e), (X(1.4), 1.4, GREEN), (X(.62), .62, GREEN), (X(.62)+.10, .60, 0xaab078), (X(.62)+.12, .001, 0x7b8153)], 96, mat=PAINT)
    for i in range(56): l = .8 if i % 2 else 1.25; K.at(roll(TAU*i/56), lambda: K.beam((X(2.1)+.02, 2.1, 0), (X(l)+.02, l, 0), .035, .06, 0xabb179, up=(1, 0, 0), step=1, cut=1))
    for i in range(96): a = TAU*i/96; K.rod(P(X(2.17)+.05, 2.17, a), P(X(2.17)+.075, 2.17, a), .013, 0xc4c89a, METAL, 5)
    # silver tanks in pairs in their brackets, wide corrugated ducts, boxes, hoses
    for a in (.55, 1.95, 3.35, 5.2):
        for o in (-.17, .17):
            b = a+o; c = P(X(1.95)+.42, 1.98, b); K.ball(c, .30, 0xc6c5c0, STEEL, 24); K.at(roll(b), lambda: (K.plate([(X(2.2)+.03, 2.2, -.26), (X(1.95)+.30, 2.22, -.26), (X(1.95)+.30, 1.72, -.26), (X(1.7)+.03, 1.70, -.26)], .025, (0, 0, 1), SILVER, METAL), K.plate([(X(2.2)+.03, 2.2, .26), (X(1.95)+.30, 2.22, .26), (X(1.95)+.30, 1.72, .26), (X(1.7)+.03, 1.70, .26)], .025, (0, 0, 1), SILVER, METAL), K.beam((X(1.95)+.25, 1.72, 0), (X(1.95)+.25, 2.22, 0), .03, .5, SILVER, METAL, up=(0, 0, 1), step=9, cut=1)))
            K.pipe([c, P(X(1.4)+.35, 1.5, b+.05), P(X(1.0)+.3, 1.0, b), P(X(.7)+.25, .7, b-.1)], .018, 0xdedbd2, METAL, 6)
        d = a+.42; K.pipe([P(X(2.95)+.1, 2.95, d), P(X(2.3)+.22, 2.3, d), P(X(1.7)+.30, 1.7, d-.06), P(X(1.1)+.36, 1.12, d-.1), P(X(.75)+.4, .72, d-.1)], .10, 0xb9b8b2, METAL, 12, soft=5, bands=30, band=0x908e88)
    for a, r, w, h, c in ((1.25, 1.75, .5, .42, 0xc8c9c6), (2.7, 1.55, .36, .3, 0xb4b5b1), (4.1, 1.8, .55, .4, 0xc8c9c6), (4.65, 1.3, .3, .26, 0xd4d5d2), (.05, 1.6, .4, .34, 0xbcbdba), (5.75, 1.9, .42, .3, 0xb4b5b1)):
        K.at(roll(a), lambda: (K.beam((X(r+w/2)+.13, r+w/2, 0), (X(r-w/2)+.13, r-w/2, 0), h, .20, c, METAL, up=(1, .9, 0), step=9), K.beam((X(r+w/2+.05)+.02, r+w/2+.05, 0), (X(r-w/2-.05)+.02, r-w/2-.05, 0), h+.1, .03, 0x9da09c, METAL, up=(1, .9, 0), step=9, cut=1)))
    for i in range(26):
        a = rnd.uniform(0, TAU); r = rnd.uniform(1.6, 2.6); L = []
        for j in range(5): L.append(P(X(r)+.06+rnd.uniform(0, .05), r, a)); r = max(.62, r-rnd.uniform(.2, .5)); a += rnd.uniform(-.25, .25)
        K.pipe(L, rnd.uniform(.009, .024), rnd.choice([0xd8d5cc, 0xa9a59b, 0xeceae4, 0x6e6a62]), METAL, 5, soft=3, caps=False)
    D = [(45.0-math.sin(a)*1.4, max(.001, math.cos(a)*3.0)) for a in np.linspace(0, math.pi/2, 9)]; K.lathe([(46, 3.0), (45.0, 3.0, 0x868c5a)], 72, mat=PAINT, col=GREEN); K.lathe(D[::-1], 72, col=GREEN, mat=PAINT)
    return K

def brain():      # the ring with the instruments, x 41 to 40.1, open to both sides
    K = Kit(); rnd = random.Random(19); B2 = 0x3b6fc4
    K.lathe([(40.09, 3.10), (40.09, 3.36, B2), (40.18, 3.36, B2), (40.18, 3.30, BLACK), (40.92, 3.30, BLACK), (40.92, 3.36, B2), (41, 3.36, B2), (41, 3.10, B2), (40.92, 3.14, 0x9aa04a), (40.18, 3.14, 0x9aa04a), (40.09, 3.10, B2)], 96, mat=PAINT)
    for i in range(24):
        a = TAU*i/24; w = rnd.uniform(.36, .66); h = rnd.uniform(.16, .34); c = rnd.choice([0xc9cac6, 0x9b9d99, 0x32353a, 0xd8c58a, 0xe2e2de]); K.at(roll(a), lambda: (K.box((40.55, 3.12, 0), .8, .025, .62, 0xb6b9b4, METAL, step=9, cut=1), K.box((40.55, 3.10-h/2, 0), rnd.uniform(.4, .7), h, w, c, METAL, step=9), [K.rod((40.3+.12*j, 3.10-h, .1), (40.3+.12*j, 3.05-h, .1), .025, 0x77736b, METAL, 6) for j in range(4)]))
    for r, x in ((3.02, 40.24), (3.0, 40.86), (2.96, 40.30)): K.pipe([P(x+.02*math.sin(9*a), r, a) for a in np.linspace(0, TAU, 73)], .022, rnd.choice([0xe3e0d8, 0xb59d6e, 0x8f8b83]), METAL, 5, soft=0, caps=False)
    return K

def craft():      # x = 37.4 is the foot of the adapter
    K = Kit(); F = 37.4; ring = lambda y, r, w, c, h=.02: K.lathe([(F-y-w/2, r-.02), (F-y-w/2, r+h, c), (F-y+w/2, r+h, c), (F-y+w/2, r-.02, c)], 96, mat=SKIN); cone = lambda y: 3.31-(y-.4)/8.1*1.33
    K.lathe([(F, r) for r in (3.28, 3.1, 2.4, 1.6, .8, .2, .001)], 96, col=GREY, mat=MATT); K.ribs([F-.36, F-.01], lambda f, x: WHITE, 3.29, n=132, h=.03)
    K.lathe([(F-y, cone(y)) for y in (8.5, 7.4, 6.2, 5.0, 3.6, 2.2, .4)], 96, col=0xe6e6e2, mat=PEARL); ring(.4, 3.31, .06, 0xbabbb9)
    for y in (3.0, 5.75): ring(y, cone(y), .035, 0xcfcfca, .006)
    for i in range(4): K.at(roll(TAU*i/4+.2), lambda: K.beam((F-.5, cone(.5)+.002, 0), (F-8.4, cone(8.4)+.002, 0), .05, .008, 0xcfcfca, SKIN, step=2, cut=1))
    # service module: matt, a little darker; its four groups of small jets, doors and vents
    K.lathe([(F-13.3, 1.90), (F-13.28, 1.98, 0xd3d1c8), (F-13.0, 1.985, 0xd3d1c8), (F-12.0, 1.985, 0xdedcd4), (F-10.4, 1.985, 0xdedcd4), (F-8.56, 1.985, 0xdedcd4), (F-8.55, 2.03, 0xc9c9c6), (F-8.47, 2.03, 0xc9c9c6)], 96, mat=SKIN)
    for y in (9.6, 11.9, 13.0): ring(y, 1.985, .025, 0xbdbbb2, .005)
    for i in range(6): K.at(roll(TAU*i/6+.3), lambda: K.box((F-10.75, 1.984, 0), 4.2, .006, .02, 0xbdbbb2, SKIN, step=3, cut=1))
    for i in range(4):
        def quad():
            K.box((F-10.8, 2.03, 0), .75, .08, .52, WHITE, SKIN, step=9); y = 2.12
            for d in ((1, 0), (-1, 0), (0, 1), (0, -1)): K.rod((F-10.8+d[0]*.06, y, d[1]*.06), (F-10.8+d[0]*.30, y+.03, d[1]*.30), .035, 0x6f6b64, STEEL, 12, r1=.085)
            K.box((F-10.8, 2.10, 0), .2, .1, .2, 0xc9c9c6, METAL, step=9)
        K.at(roll(TAU*(i+.5)/4), quad)
    for i in range(10): a = .4+TAU*i/10; K.at(roll(a), lambda: K.box((F-12.55, 1.99, 0), .30, .012, .22, 0xc4c2b9, SKIN, step=9, cut=1))
    # command module: red edge, white cone with black fields, windows, hatch
    low = lambda f: BLACK if int(f*16) in (2, 6, 8, 12, 14) else WHITE; high = lambda f: BLACK if int(f*16) in (2, 7, 13) else WHITE; r = lambda y: 1.955-(y-13.62)*.566
    K.lathe([(F-16.62, .001), (F-16.6, .34, WHITE), (F-16.25, .46, WHITE), (F-15.6, r(15.6)-.02, WHITE), (F-15.10, r(15.10), WHITE), (F-15.05, r(15.05), WHITE), (F-15.0, r(15.0), high), (F-14.7, r(14.7), high), (F-14.4, r(14.4), high), (F-14.35, r(14.35), high), (F-14.3, r(14.3), low), (F-14.0, r(14.0), low), (F-13.66, r(13.66), low), (F-13.60, 1.965, 0x9c1f22), (F-13.50, 1.955, 0x9c1f22), (F-13.46, 1.90, 0x2f2c2a), (F-13.32, 1.60, 0x2f2c2a)], 128, col=WHITE, mat=PEARL)
    for a in (.55, 2.9): K.at(roll(a), lambda: K.beam((F-14.62, r(14.62)+.004, 0), (F-14.92, r(14.92)+.004, 0), .26, .012, 0x101216, METAL, step=9, cut=1))
    for y in (14.35, 15.05): ring(y, r(y), .018, 0xb9b8b2, .004)
    # the escape tower: four legs, a lattice, the skirt with its nozzles, the long motor and its nose
    y0, y1 = 15.75, 19.35; leg = lambda i, f: P(F-(y0+(y1-y0)*f), .80-.36*f, TAU/8+i*TAU/4); T = 0xecebe6
    def bar(a, b, r, n, e=.10): a, b = np.array(a), np.array(b); K.pipe([a+(b-a)*f for f in (0, e, .5, 1-e, 1)], r, T, SKIN, n, soft=0, caps=False)      # corners beside the joints too, or the soft shadow of the joint darkens the whole bar
    for i in range(4):
        bar(leg(i, 0), leg(i, 1), .055, 10, .05); K.at(roll(TAU/8+i*TAU/4), lambda: K.box((F-y0+.04, .80, 0), .18, .14, .16, 0x8b8880, STEEL, step=9))
        for k in range(5): f, g = k/5, (k+1)/5; bar(leg(i, f), leg(i+1, g), .030, 7); bar(leg(i+1, f), leg(i, g), .030, 7); bar(leg(i, g), leg(i+1, g), .030, 7)
    Y = lambda L: [(F-q[0],)+tuple(q[1:]) for q in L][::-1]
    K.lathe(Y([(19.3, .001), (19.3, .56, 0xd8d7d2), (19.36, .60), (19.85, .60), (20.12, .36), (20.16, .38), (20.22, .38), (20.24, .355), (22.4, .355), (22.42, .37), (22.48, .37), (22.5, .355), (24.0, .355), (24.02, .372), (24.1, .372), (24.12, .355), (25.0, .355), (25.05, .37), (26.55, .06), (26.62, .035), (26.7, .001)]), 48, col=T, mat=PEARL)
    for i in range(12): a = i*TAU/12; K.rod(P(F-19.42, .60, a), P(F-19.42, .625, a), .02, 0x9b9992, METAL, 6)
    return K

def all_():
    out = []
    for f, n in ((stage, 'third'), (brain, 'brain'), (craft, 'craft')): K = f(); C = shift(0, *AX); K.v = [tuple(C[:3, :3]@np.array(p)+C[:3, 3]) for p in K.v]; out.append(K.make(n))
    return out
if __name__ == '__main__':
    fresh(); L = all_()
    for o in L: soft(o, 1.4, SPP)
    save(L, 'saturn_third'); print('done')
