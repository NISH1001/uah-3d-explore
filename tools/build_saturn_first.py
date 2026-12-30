"""The lying Saturn V's first stage in front of its skirt: tank with the lettering's field, the ribbed part, the long tank, the front skirt, the yellow wheel that holds it open, the dome behind it, and the blue support under its front.
  nice -n 19 blender -b --factory-startup -t 4 -P tools/build_saturn_first.py [-- quick]      then: npm run models saturn_first
Where the fields and parts begin is measured in the hall; how the beams of the wheel cross is close to the real one, not counted beam by beam."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from saturnkit import *
R, WHITE, BLACK, GREY, GOLD, BLUE, LIGHT, GREEN = 5.03, 0xe4e3de, 0x17181b, 0xb9bab8, 0xe3b04c, 0x3a8fcb, 0x4a9cd4, 0x8f9563
SKIN, RIBS = '19,120,0,0', '19,95,0,0'; field = lambda f: BLACK if math.floor((f % 1)*8) % 2 else WHITE

def stage():
    K = Kit()
    def smooth(xs, col): K.lathe([(x, R) for x in xs], 128, col=col, mat=SKIN)
    ribs = lambda xs, col: K.ribs(xs, col, R)
    def ring(x, w=.09, col=GREY, h=.035): K.lathe([(x-w/2, R-.02), (x-w/2, R+h, col), (x+w/2, R+h, col), (x+w/2, R-.02, col)], 128, mat=PAINT)
    def bolts(x, n=144, r=R+.035): [K.at(roll(TAU*(i+.5)/n), lambda: K.box((x, r, 0), .05, .02, .05, 0x9fa1a0, METAL, step=9, cut=1)) for i in range(n)]
    ring(126.68); smooth([120.24, 121.8, 123.4, 125, 126.64], field); ring(120.2); bolts(120.2); bolts(126.68, 108)
    for x in (122.35, 124.5): ring(x, .02, 0xb4b4b0, .004)
    ribs([112.04, 113.4, 115.1], lambda f, x: BLACK); ribs([115.1, 116.8, 118.5, 120.16], lambda f, x: field(f)); ring(112)
    # a panel of fine lines and two hatches in the white field
    A = [math.radians(97+19*i/12) for i in range(13)]; r = R+.07; b = K.put([(x, r*math.cos(a), r*math.sin(a)) for x in (115.6, 118.95) for a in A])
    for j in range(12): K.face([b+j, b+j+1, b+14+j, b+13+j], WHITE, SKIN)
    for k in range(30): K.pipe([(115.68+k*.11, (r-.006)*math.cos(a), (r-.006)*math.sin(a)) for a in A[::2]], .018, 0xe4e3de, SKIN, 4, soft=0, caps=False)
    for a in (A[0], A[-1]): K.pipe([(115.6, r*math.cos(a), r*math.sin(a)), (118.95, r*math.cos(a), r*math.sin(a))], .03, 0xc4c5c2, PAINT, 4, soft=0)
    for a in (102, 283): K.at(roll(math.radians(a)), lambda: K.box((118.9+.35, R+.05, 0), .5, .03, .7, 0xcfd0cc, SKIN, step=9))
    smooth([97.94, 99.8, 101.7, 103.6, 105.5, 107.4, 109.2, 110.8, 111.96], WHITE)
    for x in (100.6, 103.4, 106.2, 109): ring(x, .02, 0xc2c2be, .004)
    ring(97.9); bolts(97.9); ribs([96.32, 97.1, 97.86], lambda f, x: field(f)); smooth([95.40, 95.85, 96.3], WHITE)
    # covers of the lines that run outside, at the top and the bottom
    for a, c in ((178, 0xb2b4b2), (2, 0xcfd0cc)): K.at(roll(math.radians(a)), lambda: (K.pipe([(x, R+.05, 0) for x in np.linspace(97.6, 126.4, 13)], .17, c, SKIN, 10, soft=0), [K.box((x, R+.06, 0), .08, .3, .46, c, SKIN, step=9, cut=1) for x in np.linspace(99, 125.5, 10)]))
    K.at(roll(math.radians(168)), lambda: K.pipe([(x, R+.06, 0) for x in np.linspace(97.6, 111.8, 7)], .1, 0x26282b, SKIN, 8, soft=0))
    # ---- the open front: ring, clips, dome
    K.lathe([(95.40, 5.07, GOLD), (95.40, 5.07), (95.26, 5.07, GOLD), (95.26, 4.70, GOLD), (95.33, 4.70, GOLD), (95.33, 4.93, GOLD), (95.62, 4.93, GOLD)][::-1], 128, col=GOLD, mat=PAINT)
    K.lathe([(98.6, 4.93), (97, 4.93, 0x868b5c), (95.6, 4.93, 0x868b5c)], 96, col=GREEN, mat=PAINT)
    for i in range(96): K.at(roll(TAU*i/96), lambda: (K.beam((95.42, 4.93, 0), (95.42, 4.56, 0), .03, .16, 0xd9a440, up=(1, 0, 0), step=9, cut=1), K.box((97, 4.88, 0), 2.6, .08, .045, 0x9aa06c, step=1.3, cut=1) if i % 2 else None))
    D = [(99.4-math.sin(a)*3.1, max(.001, math.cos(a)*4.88)) for a in np.linspace(0, math.pi/2, 13)]; K.lathe(D[::-1], 72, col=GREEN, mat=PAINT)
    for i in range(12): K.at(roll(TAU*i/12+.13), lambda: K.pipe([(99.39-math.sin(a)*3.1, math.cos(a)*4.89, 0) for a in np.linspace(.05, 1.5, 9)], .016, 0x7b8153, PAINT, 4, soft=0, caps=False))
    for r, a in ((1.7, .5), (3, 2.2), (3.4, 4.1), (2.2, 5.3)): x = 99.4-3.1*math.sqrt(1-(r/4.88)**2); K.at(roll(a), lambda: (K.rod((x-.02, r, 0), (x-.3, r, 0), .2, 0xa9aa9f, STEEL, 14), K.rod((x-.3, r, 0), (x-.34, r, 0), .26, 0xb8b9ae, STEEL, 14)))
    # ---- the wheel: two layers of beams between the ring and a hub that stands out
    n = 16; P = lambda i, r, x: (x, r*math.cos(TAU*i/n+.1), r*math.sin(TAU*i/n+.1))
    for i in range(n):
        s = .42 if i % 2 else -.42; K.beam(P(i, 4.82, 95.30), P(i+s*.35, .34, 93.92), .10, .20, GOLD, up=(1, 0, 0), step=1.1); K.beam(P(i+s, 4.8, 95.36), P(i-s*.4, .3, 94.5), .08, .15, 0xd6a13d, up=(1, 0, 0), step=1.3)
        K.beam(P(i, 2.75, 94.70), P(i+1, 2.75, 94.70), .07, .12, 0xdca947, up=(1, 0, 0), step=9); K.plate([P(i-.17, 4.86, 95.24), P(i+.17, 4.86, 95.24), P(i+.12, 4.35, 95.12), P(i-.12, 4.35, 95.12)], .03, (1, 0, 0), GOLD)
        if i % 2 == 0: K.beam(P(i, 4.8, 95.34), P(i+2, 4.8, 95.34), .08, .13, 0xd6a13d, up=(1, 0, 0), step=1.2); K.beam(P(i, 4.6, 95.2), P(i+1, 2.75, 94.66), .07, .11, 0xdca947, up=(1, 0, 0), step=9)
    K.lathe([(93.0, .001), (93.0, .17, 0xe9e3d2), (93.08, .21, 0xe9e3d2), (93.4, .21, 0xe9e3d2), (93.42, .16, GOLD), (93.8, .16, GOLD), (93.8, .5, GOLD), (93.98, .52, GOLD), (94.0, .28, GOLD), (94.6, .28, GOLD), (94.6, .42, GOLD), (94.72, .42, GOLD), (94.72, .001, GOLD)], 24, mat=PAINT)
    return K

# the support: two posts and a girder on each side, a box beam across, and an A of two legs that holds the ring at the height of the axis
def support():
    K = Kit(); P1, D, UP, OUT, H = 97.6, 2.1, 4.23, 4.94, AX[0]
    for e in (1, -1):
        z = AX[1]+e*OUT; O = lambda x, y, o: (x, y, AX[1]+e*o)
        for x in (P1, P1-D):
            K.at(np.array([[0, -1, 0, x], [1, 0, 0, 0], [0, 0, 1, z], [0, 0, 0, 1.]]), lambda: K.lathe([(0, .001), (0, .36, BLUE), (.035, .36, BLUE), (.04, .243, BLUE)]+[(h, .24, BLUE) for h in (.3, 1.2, 2.4, 3.6)]+[(4.16, .24, BLUE), (4.165, .34, BLUE), (UP, .34, BLUE)], 28, mat=PAINT))
            for j in range(8): a = TAU*j/8+.2; K.rod((x+math.cos(a)*.3, .03, z+math.sin(a)*.3), (x+math.cos(a)*.3, .07, z+math.sin(a)*.3), .022, 0x9fa6ab, METAL, 6)
        K.box(((P1*2-D)/2, UP+.31, z), D+2.1, .62, .56, BLUE); K.box(((P1*2-D)/2, UP+.63, z), D+2.2, .04, .7, LIGHT); K.box(((P1*2-D)/2, UP+.02, z), D+2.2, .04, .7, 0x2f7db6)
        for x in (P1-D-.6, P1-D+.35, P1+.5): K.at(np.array([[1, 0, 0, x], [0, 0, 1, UP+.36], [0, 1, 0, z+e*.283], [0, 0, 0, 1.]]), lambda: K.rod((0, -.004, 0), (0, .004, 0), .075, 0x0d1a26, MATT, 14))
        for k in range(12): K.rod((P1-1.9+k*.2, UP-.01, z-.12), (P1-1.9+k*.2, UP-.03, z-.12), .03, 0x1d4a6b, METAL, 6)
        tip = O(95.6, H+.1, 5.28); K.box((95.62, H-.02, AX[1]+e*5.24), .5, .62, .24, BLUE); K.box((95.42, H+.1, AX[1]+e*5.1), .16, .9, .42, GOLD)
        K.beam(O(95.62, H-.25, 5.28), O(95.95, UP+.62, 5.02), .24, .26, BLUE); K.beam(O(95.75, H-.1, 5.28), O(99.2, UP+.62, 5.02), .24, .26, BLUE, up=(0, 1, 0)); K.beam(O(95.85, H-1.7, 5.18), O(97.55, H-1.95, 5.16), .16, .16, LIGHT)
        K.box((99.1, UP+.68, z+e*.06), .8, .06, .5, LIGHT); K.box((95.95, UP+.68, z+e*.06), .7, .06, .5, LIGHT)
        K.plate([O(P1-D, UP+.0, OUT-.2), O(P1-D, UP-.9, OUT-.28), O(P1-D, 2.8, 3.5), O(P1-D, 3.4, 3.3)], .1, (1, 0, 0), BLUE)
    x = P1-D; K.beam((x, 3.08, AX[1]-3.7), (x, 3.08, AX[1]+3.7), .5, .62, BLUE); K.box((x, 3.41, AX[1]), .62, .04, 7.3, LIGHT, step=9); K.box((x, 2.75, AX[1]), .62, .04, 7.3, 0x2f7db6, step=9)
    for z in np.linspace(-3.2, 3.2, 14): K.rod((x-.25, 3.2, AX[1]+z), (x-.28, 3.2, AX[1]+z), .03, 0x1d4a6b, METAL, 6)
    return K
def both():
    K = stage(); C = shift(0, *AX); K.v = [tuple(C[:3, :3]@np.array(p)+C[:3, 3]) for p in K.v]; return K.make('first'), support().make('support1')
if __name__ == '__main__': fresh(); A, B = both(); soft(A, 2.4, SPP, [B]); soft(B, 2.2, SPP, [A]); save([A, B], 'saturn_first'); print('done')
