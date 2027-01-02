"""Models NSSTC / Cramer Research Hall and bakes its ambient occlusion.
  blender -b --factory-startup -P tools/build_nsstc.py
Footprint: OSM. Roof levels: 2024 USGS lidar. Facade: Wikimedia photo NSSTCBuilding.jpg (used as reference only).
Coordinates are the game's: x east, y = -z_game, z up. Heights are above the building base."""
import bpy, json, math, subprocess, tempfile
from pathlib import Path
import numpy as np
from mathutils import Matrix, Vector
R = Path(bpy.data.filepath or __file__).resolve().parent.parent
W = json.loads((R/'public/data/world.json').read_text()); G = W['grid']
B = next(b for b in W['buildings'] if b['id'] == 87457193); BASE = B['base']
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
geo = {}   # material -> (verts, faces)

def put(mat, vs, fs):
    V, F = geo.setdefault(mat, ([], [])); o = len(V); V += [tuple(v) for v in vs]; F += [tuple(i+o for i in f) for f in fs]
def ccw(p):
    p = [Vector((a, -b)) for a, b in p]
    s = sum(a.x*b.y-b.x*a.y for a, b in zip(p, p[1:]+p[:1])); return p if s > 0 else p[::-1]
def off(p, d):
    out = []
    for i in range(len(p)):
        a = (p[i]-p[i-1]).normalized(); b = (p[(i+1) % len(p)]-p[i]).normalized()
        n1, n2 = Vector((a.y, -a.x)), Vector((b.y, -b.x)); m = (n1+n2); out.append(p[i]+m*(d/(1+n1.dot(n2))))
    return out
def prism(mat, p, z0, z1, d0=0, d1=None):
    a, b = off(p, d0), off(p, d0 if d1 is None else d1); n = len(p)
    put(mat, [(*v, z0) for v in a]+[(*v, z1) for v in b], [(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)]+[tuple(range(n))[::-1], tuple(range(n, 2*n))])
def ring(mat, p, z0, z1, d0, d1):
    a, b = off(p, d0), off(p, d1); n = len(p); vs = [(*v, z) for v, z in [(v, z) for r, z in ((a, z0), (a, z1), (b, z1), (b, z0)) for v in r]]
    put(mat, vs, [f for i in range(n) for j in [(i+1) % n] for f in ((i, j, n+j, n+i), (n+i, n+j, 2*n+j, 2*n+i), (2*n+i, 2*n+j, 3*n+j, 3*n+i), (3*n+i, 3*n+j, j, i))])
def box(mat, c, t, w, d, z0, z1):
    """box centred at c, w along unit tangent t, d along the normal"""
    n = Vector((t.y, -t.x)); q = [c+t*sx*w/2+n*sy*d/2 for sx, sy in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
    put(mat, [(*v, z0) for v in q]+[(*v, z1) for v in q], [(0, 3, 2, 1), (4, 5, 6, 7)]+[(i, (i+1) % 4, 4+(i+1) % 4, 4+i) for i in range(4)][::1])
def edges(p):
    for i in range(len(p)):
        a, b = p[i], p[(i+1) % len(p)]; t = (b-a).normalized(); yield a, t, (b-a).length, Vector((t.y, -t.x))

GLASS = [(7.0, 8.8), (11.1, 12.9), (15.2, 17.0)]
EF = 2.47   # entrance floor level
def wing(p, roof):
    lift = roof-18.0; gl = [(a+lift*(i+1)/3, b+lift*(i+1)/3) for i, (a, b) in enumerate(GLASS)]
    par = roof+.9; solid = [4.9]+[z for g in gl for z in g]+[par]
    for i in range(0, len(solid), 2):
        z0, z1 = solid[i], solid[i+1]; g = z0+(z1-z0)*.72 if i else z0+.8*(z1-z0)
        if i == len(solid)-2: g = z0+.5; z1 = roof
        prism('Precast', p, z0, g-.03); prism('Joint', p, g-.03, g+.03, -.05); prism('Precast', p, g+.03, z1)
        for a, t, L, n in edges(p):                       # panel joints
            k = max(1, round(L/9.2))
            for j in range(1, k): box('Joint', a+t*L*j/k, t, .025, .012, z0, z1)
    ring('Precast', p, roof, par, 0, -.35); ring('Metal', p, par, par+.12, .06, -.42)
    prism('Roof', p, roof-.02, roof+.03, -.34)
    for z0, z1 in gl:
        prism('Glass', p, z0, z1, -.2); ring('Metal', p, z0, z0+.09, -.06, -.25); ring('Metal', p, z1-.07, z1, -.1, -.25)
        for a, t, L, n in edges(p):
            k = max(1, round(L/1.52))
            for j in range(k+1): box('Metal', a+t*min(max(L*j/k, .2), L-.2)-n*.18, t, .055, .07, z0, z1)
            for j in range(k):
                if j % 6 == 5: box('GlassDark', a+t*L*(j+.5)/k-n*.2, t, L/k-.06, .03, z0+.09, z1-.07)
    # ground floor: deep-set glazing, brick piers, battered brick plinth
    prism('Glass', p, 1, 4.9, -1.75); ring('Metal', p, 3.25, 3.4, -1.66, -1.8); ring('Metal', p, 4.78, 4.9, -1.66, -1.8)
    for a, t, L, n in edges(p):
        k = max(1, round(L/4.7))
        for j in range(k+1):
            s = min(max(L*j/k, .45), L-.45); box('Brick', a+t*s-n*.9, t, .85, 1.74, .5, 4.9)
            if j < k: box('Metal', a+t*L*(j+.5)/k-n*1.72, t, .06, .08, 2.9, 4.9)
    prism('Paver', p, -.6, 3.3, 3.5, -1.1)

def south(x): return (x, -137.07+(x+160.36)*2.51/87.09)     # the straight south wall
T0, T1, C1 = -128.6, -120.9, -110.55                          # stair tower | glass atrium | east wing
main = ccw([(-73.27, -134.56), south(C1), (-110.01, -182.67), (-71.9, -181.57)])
west = ccw([south(-160.36), south(T0), (T0, -164.6), (-159.54, -165.5)])
wing(west, 18.0)
tower = ccw([(-107.05, -193.08), (-105.68, -240.15), (-67.62, -239.05), (-68.99, -191.98)])
wing(main, 18.0); wing(tower, 19.0)
def block(p, z0, z1, mat='Brick'):
    p = ccw(p); prism(mat, p, z0, z1); 
    if mat == 'Brick': ring('Metal', p, z1, z1+.12, .05, -.35)
block([(-92.41, -181.0), (-92.0, -206.0), (-72.4, -205.5), (-72.9, -191.16), (-84.43, -191.5), (-84.73, -181.0)], -2, 20.4)
for x, z, w, d, h, r in ((-98, -150, 5, 3, 2.1, 18), (-140, -152, 4, 2.6, 1.9, 18), (-115, -153, 3, 4, 1.8, 18), (-90, -165, 3, 3, 1.6, 18), (-84, -212, 7, 6, 2.6, 19), (-95, -234, 3, 3, 1.7, 19), (-150, -146, 2.4, 2.4, 1.4, 18)):
    box('Metal', Vector((x, -z)), Vector((1, .0288)).normalized(), w, d, r, r+h)

# --- Entrance: brick stair tower, glass atrium wall, recessed lobby doors (from the visitor photo)
t = Vector((1, -2.51/87.09)).normalized(); n = Vector((t.y, -t.x))      # along the wall eastwards, and out to the south
def P(x, out=0): a = south(x); return Vector((a[0], -a[1]))+n*out
def poly(x0, x1, out, deep): q = [P(x0, out), P(x1, out), P(x1, -deep), P(x0, -deep)]; return q
tw = poly(T0, T1, .35, 28); prism('Brick', tw, -2, 22.3); ring('Metal', tw, 22.3, 22.45, .05, -.35)
W = C1-T1; mid = (T1+C1)/2; REC = 3.1; TOP = 4.9; CT = 18.5
atr = poly(T1, C1, -.3, 28); prism('Glass', atr, TOP+.12, CT); prism('Metal', poly(T1, C1, -.12, 28), TOP-.1, TOP+.14); prism('Metal', poly(T1, C1, -.1, 28), CT, CT+.16)
rows, z = [TOP+.12], TOP+.12
for f in (1.25, 2.87, 1.25, 2.87, 1.25, 2.87): z += f*(CT-TOP-.12)/13.61; rows.append(z)
for z in rows[1:]: box('Metal', P(mid, -.27), t, W, .1, z-.035, z+.035)
for j in range(7): box('Metal', P(T1+W*j/6, -.26), t, .08, .13, TOP, CT)
def bar(x, w, z0, z1, d=.11, mat='Metal'): box(mat, P(mid+x, -REC), t, w, d, z0, z1)
half = W/2; HD = EF+2.13
box('Landing', P(mid, -.9), t, W, 4.6, 1.0, EF)
box('Brick', P(C1+.1, -REC/2-.1), t, .5, REC, .5, TOP)
bar(0, W, EF, TOP-.1, .03, 'GlassDoor'); bar(0, W, HD, HD+.1); bar(0, W, EF, EF+.07); bar(0, W, TOP-.2, TOP-.1)
for x in (-half+.05, -3.4, -1.95, 0, 1.95, 3.4, half-.05): bar(x, .1, EF, TOP-.1)
for x in (-.975, .975):
    bar(x, .035, EF, HD, .07)
    for q in (-1, 1): bar(x+q*.48, .9, EF+.07, EF+.27, .06); bar(x+q*.1, .07, EF, HD, .08); box('Steel', P(mid+x+q*.16, -REC+.09), t, .03, .03, EF+.75, EF+1.45)
box('Mat', P(mid, -REC+1.0), t, 4.0, 1.5, EF, EF+.015)
box('Tan', P(T1+.03, -1.55), t, .06, 1.0, EF, EF+2.15); box('Metal', P(T1+.8-.77, -.55), t, .05, .5, EF+1.4, EF+1.9)      # side door and plaque
for x in (-3.4, 0, 3.4):
    box('Lamp', P(mid+x, -1.5), t, .8, .18, TOP-.13, TOP-.1); box('Lamp', P(mid+x, -REC-2.5), t, 1.2, .3, TOP-.13, TOP-.1)
# Hill stairs between battered fieldstone walls (visitor photo). They sit on the mapped footpath; 16 risers match the scanned 2.7 m climb.
V = lambda x, z: Vector((x, -z))
SX, RUN, RISE, NS, ZN, ZS = -122.3, .33, .1675, 16, -130.9, -127.1
for i in range(NS): box('Steps', V(SX-RUN*(i+.5)-.6*(i == NS-1), (ZN+ZS)/2), Vector((1, 0)), RUN+.02+1.2*(i == NS-1), ZS-ZN+.8, 1, EF+RISE*(i+1))
def rubble(a, b, h0, h1, thick=1.2, batter=.34):
    u = (b-a).normalized(); m = Vector((u.y, -u.x)); T = thick/2
    def loop(grow, z0, z1): return [(*(a-u*(T+grow)+m*(T+grow)), z0), (*(b+u*(T+grow)+m*(T+grow)), z1), (*(b+u*(T+grow)-m*(T+grow)), z1), (*(a-u*(T+grow)-m*(T+grow)), z0)]
    quads = [(0, 3, 2, 1), (4, 5, 6, 7)]+[(i, (i+1) % 4, 4+(i+1) % 4, 4+i) for i in range(4)]
    put('Stone', loop(batter, 1, 1)+loop(-.12, h0, h1), quads); put('Stone', loop(-.06, h0, h1)+loop(-.06, h0+.13, h1+.13), quads)
rubble(V(-129.0, -131.65), V(-122.9, -131.65), 6.0, 5.3); rubble(V(-122.9, -131.65), V(-122.9, -135.2), 5.3, 6.2)
rubble(V(-129.0, -126.35), V(-122.9, -126.35), 6.2, 6.2); rubble(V(-122.9, -126.35), V(-123.3, -117.6), 6.2, 4.4)
def tube(pts, r, mat='Metal', k=8):
    pts = [Vector(p) for p in pts]
    for a, b in zip(pts, pts[1:]):
        d = (b-a).normalized(); x = d.cross(Vector((0, 0, 1)) if abs(d.z) < .95 else Vector((1, 0, 0))).normalized(); y = d.cross(x); a = a-d*r*.5; b = b+d*r*.5
        c = [x*math.cos(q*2*math.pi/k)*r+y*math.sin(q*2*math.pi/k)*r for q in range(k)]
        put(mat, [a+v for v in c]+[b+v for v in c], [(q, (q+1) % k, k+(q+1) % k, k+q) for q in range(k)]+[tuple(range(k))[::-1], tuple(range(k, 2*k))])
topx, topz = SX-RUN*NS, EF+RISE*NS
for z, w in ((ZN+.62, -1), (ZS-.62, 1)):
    y = -z; wall = y-w*.5; at = lambda x: EF+.9+(SX-x)/RUN*RISE
    tube([(SX+.3, wall, EF+.88), (SX+.3, y, EF+.88), (topx, y, topz+.9), (topx-.45, y, topz+.9), (topx-.45, wall, topz+.9)], .026)
    for f in (.12, .5, .88): x = SX+(topx-SX)*f; tube([(x, y, at(x)), (x, wall-w*.3, at(x)-.2)], .02)
# serpentine bike rack and bollards
pts = []
for i in range(5):
    y0 = 129.5+i*.62
    pts += [(-112.4, y0, EF if i == 0 else EF+.12), *[(-112.4, y0+.16-.16*math.cos(q*math.pi/6), EF+.72+.16*math.sin(q*math.pi/6)) for q in range(7)], (-112.4, y0+.32, EF+.25 if i < 4 else EF)]
    if i < 4: pts += [(-112.4, y0+.32+.15-.15*math.cos(q*math.pi/5), EF+.25-.13*math.sin(q*math.pi/5)) for q in range(1, 6)]
tube(pts, .027, 'Steel')
for x, z in ((-120.7, -127.5), (-111.7, -134.3)): box('Metal', V(x, z), Vector((1, 0)), .16, .16, EF-.2, EF+.95); box('Steel', V(x, z), Vector((1, 0)), .19, .19, EF+.95, EF+1.0)
# parking lot marker
LP = V(-104.2, -126.9); tube([(*LP, 1), (*LP, 9)], .07, 'Steel'); box('SignBlue', LP-Vector((.12, 0)), Vector((0, 1)), .5, .05, 4.1, 5.0); box('Steel', LP+Vector((.0, 0)), Vector((1, 0)), 1.1, .3, 8.95, 9.08)
# Back entrance in the east corner between the wings: glass doors set flush in the glass wall, one plane, with a flat canopy over them
def spot_(x, y, k=.0985, h=.0288): a, b = (x-568)*k, (1090-y)*k; return V(-73.27+a*math.cos(h)+b*math.sin(h), -134.56+a*math.sin(h)-b*math.cos(h))
BF = 1.15; BT = 4.97; BM = spot_(440.4, 570); e = (spot_(440.4, 580)-BM).normalized(); en = (spot_(450, 570)-BM).normalized()
def bk(mat, o, q, wq, d, z0, z1): box(mat, BM+en*o+e*q, e, wq, d, z0, z1)      # o: out from the glass, q: along it
bk('Landing', 1.05, 0, 2.9, 2.2, BF-.3, BF);      # the canopy is added after the openings are cut, so they leave it whole
bk('Metal', 0, 0, 2.1, .1, 4.54, 4.63)      # the doors reach all the way up
for q in (-1, 1): bk('Metal', 0, q*1.0, .17, .1, BF, 4.63)
bk('Lamp', .8, 0, .7, .16, BT-.33, BT-.3); bk('Mat', .85, 0, 1.9, 1.2, BF, BF+.018)
bk('Metal', .07, -1.0, .15, .05, BF+.92, BF+1.36); bk('SignDark', .105, -1.0, .11, .03, BF+1.06, BF+1.26); bk('Lamp', .125, -1.0, .05, .01, BF+1.29, BF+1.31)   # card reader
# solid brick either side of the recess: no ground-floor windows here
for bx, bz, bw, bt in ((-71.5, -192.74, 5.2, (1, -.029)),): box('Brick', V(bx, bz), Vector(bt).normalized(), bw, 1.5, -1, 4.9)
# Glass on every floor of the link above the back entrance, and in the rooms to the left of it: a low wall with a long window over it
def band(a, b, out, z0, z1, bars, rail=None):
    u = (b-a).normalized(); L = (b-a).length; n_ = Vector((u.y, -u.x)); n_ = n_ if n_.dot(out) > 0 else -n_; c = (a+b)/2
    box('Glass', c+n_*.05, u, L, .06, z0, z1)
    for z in (z0, z1-.09): box('Metal', c+n_*.1, u, L, .14, z, z+.09)
    if rail: box('Metal', c+n_*.1, u, L, .1, rail, rail+.06)
    for i in range(bars+1): box('Metal', a+u*(.04+(L-.08)*i/bars)+n_*.1, u, .08, .14, z0, z1)
    for i in range(bars):
        if i % 5 == 3: box('GlassDark', a+u*L*(i+.5)/bars+n_*.085, u, L/bars-.08, .02, z0+.09, z1-.09)
    box('Precast', c+n_*.12, u, L, .26, z0-.14, z0)
for z0, z1 in ((4.75, 9.75), (10.1, 13.85), (14.2, 18.6)): band(V(-84.44, -191.45), V(-84.72, -181.95), Vector((1, 0)), z0, z1, 7, {4.75: 7.0, 10.1: 11.1, 14.2: 15.2}[z0])      # almost all glass, with a thin line of masonry at each floor
LW, LE_ = V(-84.6, -181.15), V(-71.95, -180.8); LU = (LE_-LW).normalized(); LL = (LE_-LW).length
box('Brick', (LW+LE_)/2-Vector((0, .35)), LU, LL, .7, -1, 3.2); box('Brick', (LW+LE_)/2-Vector((0, .35)), LU, LL, .7, 4.78, 4.9)
band(LW, LE_, Vector((0, 1)), 3.2, 4.78, 9)
# stone retaining wall along the bank between the front walk and the upper lot
def hgt(x, z): return float(HH[int(round((z-G['z0'])/G['cell'])), int(round((x-G['x0'])/G['cell']))])-BASE
HH = np.fromfile(R/'public/data/height.bin', '<f4').reshape(G['nz'], G['nx']); RW = [(-122.7, -125.2), (-122.7, -92.5), (-125.6, -88.6), (-134, -86.6)]
for (ax, az), (bx, bz) in zip(RW, RW[1:]):
    a, b = V(ax, az), V(bx, bz); L = (b-a).length; t_ = (b-a).normalized(); k = max(1, round(L/3)); nn = Vector((t_.y, -t_.x))
    for j in range(k):
        c = a+t_*L*(j+.5)/k; hs = [hgt(c.x+nn.x*q, -(c.y+nn.y*q)) for q in (-2, -1, 0, 1, 2)]; zt = max(hs)+.85; box('Stone', c, t_, L/k+.16, .42, min(hs)-.6, zt); box('Precast', c, t_, L/k+.2, .54, zt, zt+.12)
# West side (visitor photo): a brick stair tower by the north corner, with stairs up to a badge door on the second floor. The first floor is below ground here.
WZ, WX = -230.6, -106.05; ew, ns = Vector((1, 0)), Vector((0, 1)); HI, UP, NW, RN = 4.70, 6.10, 8, .30; SW = -113.0; LE = SW+RN*NW
bt = Vector((1.37, 47.07)).normalized(); box('Brick', V(-105.35, -232.5), bt, 5.9, 1.25, 0, 19.98)
for i in range(NW): box('Landing', V(SW+RN*(i+.5), WZ), ew, RN+.02, 1.9, 2, HI+(UP-HI)*(i+1)/NW)
box('Landing', V((LE+WX)/2, WZ+.35), ew, WX-LE+.1, 2.6, 2, UP); box('Landing', V(SW-.5, WZ), ew, 1.1, 2.3, HI-1, HI+.02)
box('Metal', V(-108.0, WZ+.5), ns, 3.6, 3.9, UP+2.75, UP+2.92); box('Steel', V(-109.9, WZ+.5), ns, 3.7, .06, UP+2.73, UP+2.95); box('Lamp', V(-107.2, WZ), ns, .8, .2, UP+2.72, UP+2.745)
for z_, w_, t_ in [(-239.4, 2.8, 5.34), (-236.6, 2.8, 5.27), (-233.8, 2.8, 5.25), (-227.27, 2.87, 5.11), (-224.4, 2.87, 5.04), (-221.53, 2.87, 4.97), (-218.67, 2.87, 4.9), (-215.8, 2.87, 4.84), (-212.93, 2.87, 4.84)]: box('Landing', V(-110.72, z_), ns, w_+.02, .28, 1.5, t_)      # the low concrete wall between the lot and the drop beside the building
for z in (WZ-.9, WZ+1.55): tube([(LE+.12, -z, UP), (LE+.12, -z, UP+2.75)], .05)
box('Precast', V(-106.72, -197.8), bt, 9.2, .4, 6.95, 8.95)      # no windows at the south end of the lowest row
box('Precast', V(-102.6, -236.4), bt, 3.4, 3.4, 19, 22.3); box('Metal', V(-102.6, -236.4), bt, 3.5, 3.5, 22.3, 22.42)      # on the roof: a small room in a railed platform
for z_ in (20.35, 20.75, 21.15): tube([(-105.1, 239.3, z_), (-96.6, 239.1, z_), (-96.8, 232.6, z_), (-105.2, 232.6, z_), (-105.1, 239.3, z_)], .035, 'Steel')
for x_, y_ in ((-105.1, 239.3), (-102.2, 239.2), (-99.4, 239.2), (-96.6, 239.1), (-96.7, 235.8), (-96.8, 232.6), (-99.6, 232.6), (-102.4, 232.6), (-105.2, 232.6), (-105.15, 236)): tube([(x_, y_, 19.8), (x_, y_, 21.15)], .035, 'Steel')
def badge(x, z, lo):
    def k(mat, along, out, w, d, z0, z1): box(mat, V(x-out, z+along), ns, w, d, z0, z1)
    k('Metal', 0, .02, 1.24, .1, lo, lo+2.28); k('SignDark', 0, .075, 1.04, .04, lo+.02, lo+2.16); k('GlassDoor', 0, .10, .6, .02, lo+1.0, lo+1.95); k('Steel', -.40, .13, .04, .05, lo+.85, lo+1.35); k('Metal', 1.0, .03, .17, .05, lo+.95, lo+1.36); k('SignDark', 1.0, .06, .11, .03, lo+1.08, lo+1.26); k('Lamp', 1.0, .08, .05, .01, lo+1.29, lo+1.31); k('Lamp', 0, .10, .5, .16, lo+2.4, lo+2.5)
badge(WX-.02, WZ, UP)
LX, LZ, LO = -106.91, -198.0, 1.15
box('Brick', V(LX+.72, LZ), ns, 5.4, 1.4, -.6, 4.9)      # the loading bay: a wide roll-up door at the end of the service road, with a concrete apron up to it
for i in range(24): box('Landing', V(LX-.125-.25*i, LZ), ew, .27, 4.8, -.8, LO-.022*i)
box('Steel', V(LX-.16, LZ), ns, 3.9, .36, LO+3.02, LO+3.42)
for q in (-1, 1): box('Steel', V(LX-.05, LZ+q*1.79), ns, .16, .14, LO, LO+3.1); tube([(LX-1.0, -LZ+q*2.2, LO-.3), (LX-1.0, -LZ+q*2.2, LO+.95)], .085, 'Bollard')
box('Metal', V(LX-.03, LZ+2.2), ns, .17, .05, LO+.95, LO+1.36); box('SignDark', V(LX-.06, LZ+2.2), ns, .11, .03, LO+1.08, LO+1.26); box('Lamp', V(LX-.14, LZ), ns, .7, .2, LO+3.5, LO+3.6)
for y, off_ in ((-WZ+.93, 0), (-WZ-.93, 0)):
    for h_ in (.35, .62, .88, 1.08): tube([(SW, y, HI+.17+h_-.1), (LE, y, UP+h_)], .016 if h_ < 1 else .026)
    for f_ in (0, .5, 1): tube([(SW+(LE-SW)*f_, y, HI+(UP-HI)*f_), (SW+(LE-SW)*f_, y, HI+(UP-HI)*f_+1.08)], .022)
for h_ in (.35, .62, .88, 1.08):
    tube([(LE, -WZ+.93, UP+h_), (WX-.1, -WZ+.93, UP+h_)], .016 if h_ < 1 else .026); tube([(LE, -WZ-.93, UP+h_), (LE, -WZ-1.6, UP+h_), (WX-.1, -WZ-1.6, UP+h_)], .016 if h_ < 1 else .026)
# North side: the stair tower's own bay of brick, standing out a little from the face behind it
sb = ccw([(v.x, -v.y) for v in (spot_(36, 797.5), spot_(100.5, 797.5), spot_(100.5, 809), spot_(36, 809))]); prism('Brick', sb, -2, 22.3); ring('Metal', sb, 22.3, 22.45, .05, -.35)
# A plain exit-only door in the brick to the right of the back entrance: no canopy, no path
ex, ez = -73.97, -191.23; tx = Vector((1, 0))
def xk(mat, x, out, w, d, z0, z1): box(mat, V(ex+x, ez+out), tx, w, d, z0, z1)
xk('Metal', 0, .03, 1.24, .1, BF, BF+2.28); xk('SignDark', 0, .085, 1.04, .04, BF+.02, BF+2.16); xk('GlassDark', .27, .11, .16, .02, BF+1.15, BF+1.85); xk('Steel', -.36, .13, .16, .04, BF+.98, BF+1.03); xk('Precast', 0, .3, 1.5, .6, BF-.8, BF); xk('Letters', -.12, .108, .62, .012, BF+1.42, BF+1.72)
# campus monument sign
M = P(-107.2, 5.6); G0 = 2.0
def slab(mat, x, w, z0, z1, d, out=0): box(mat, M+t*x+n*out, t, w, d, z0, z1)
slab('Letters', 0, 1.35, G0-.3, G0+.42, .42); slab('Letters', -.28, .95, G0+.4, G0+2.45, .2); slab('SignBlue', -.8, .12, G0-.3, G0+2.62, .34); slab('SignBlue', .16, 1.72, G0+1.92, G0+2.2, .3); slab('SignDark', .16, 1.72, G0+.55, G0+1.92, .28)

# Hollow out the shell where the inside is (tools/build_interior.py), and open the doors. The doors themselves are drawn by the game.
IN = json.loads((R/'public/data/nsstc_inside.json').read_text()); ox, oz, th = IN['origin']; ik = IN['k']; ipx, ipy = IN['px']
def plan(x, y): a, b = (x-ipx)*ik, (ipy-y)*ik; return Vector((ox+a*math.cos(th)+b*math.sin(th), -(oz+a*math.sin(th)-b*math.cos(th))))
def carve(q, z0, z1, only=None, keep=()):
    """remove everything inside the upright prism over the convex outline q"""
    s = sum(a.x*b.y-b.x*a.y for a, b in zip(q, q[1:]+q[:1])); q = q if s > 0 else q[::-1]; planes = [((b-a).y, -(b-a).x, 0, (b-a).y*a.x-(b-a).x*a.y) for a, b in zip(q, q[1:]+q[:1])]+[(0, 0, 1, z1), (0, 0, -1, -z0)]
    lo = [min(v[i] for v in q) for i in (0, 1)]+[z0]; hi = [max(v[i] for v in q) for i in (0, 1)]+[z1]
    for mat, (V_, F_) in geo.items():
        if only and mat not in only or mat in keep: continue
        out = []
        for f in F_:
            p = [V_[i] for i in f]
            if any(max(v[i] for v in p) <= lo[i]+1e-4 or min(v[i] for v in p) >= hi[i]-1e-4 for i in range(3)): out.append(f); continue
            parts = []; rest = p
            for a, b, c, d in planes:
                e = [a*v[0]+b*v[1]+c*v[2]-d for v in rest]
                if max(e) <= 1e-6: continue
                if min(e) >= -1e-6: parts.append(rest); rest = None; break
                o_, i_ = [], []
                for k in range(len(rest)):
                    v, w, ev, ew_ = rest[k], rest[(k+1) % len(rest)], e[k], e[(k+1) % len(rest)]
                    (o_ if ev > 0 else i_).append(v)
                    if (ev > 0) != (ew_ > 0): m = tuple(v[j]+(w[j]-v[j])*ev/(ev-ew_) for j in range(3)); o_.append(m); i_.append(m)
                if len(o_) > 2: parts.append(o_)
                rest = i_
                if len(rest) < 3: rest = None; break
            if rest is not None and not parts: continue
            if rest is not None or True:
                for r_ in parts: n0 = len(V_); V_.extend(r_); out.append(tuple(range(n0, n0+len(r_))))
        F_[:] = out

# Where rooms reach further out than the recessed ground floor glass, the glass moves out in front of them.
def glaze(x0, y0, x1, y1):
    a, b = plan(x0, y0), plan(x1, y1); L = (b-a).length; u = (b-a).normalized(); k = max(1, round(L/2.35)); box('Glass', (a+b)/2, u, L, .03, -.5, 4.9)
    for z0, z1 in ((3.25, 3.4), (4.78, 4.9)): box('Metal', (a+b)/2, u, L, .08, z0, z1)
    for j in range(k+1): box('Metal', a+u*L*j/k, u, .06, .08, -.5, 4.9)
for q in ((214.3, 126.3, 214.3, 431), (214.3, 481, 214.3, 500.4), (214.3, 126.3, 226, 126.3), (214.3, 500.4, 362, 500.4), (188.6, 616.7, 188.6, 676), (188.6, 616.7, 380, 616.7), (93, 802.3, 193, 802.3)): glaze(*q)

rgb = dict(Bollard=(.8, .5, .02), Tan=(.5, .42, .3), Lobby=(.62, .45, .25), Stone=(.33, .31, .28), Steps=(.37, .32, .26), SignBlue=(.03, .25, .62), SignDark=(.045, .055, .065), Landing=(.40, .385, .35), Steel=(.5, .51, .52), Lamp=(1, .86, .62), Mat=(.03, .03, .032), GlassDoor=(.05, .08, .1), Precast=(.47, .385, .28), Joint=(.17, .14, .11), Metal=(.035, .038, .042), Glass=(.03, .07, .13), GlassDark=(.012, .025, .07), Brick=(.235, .125, .075), Paver=(.15, .085, .065), Roof=(.6, .59, .56), Letters=(.86, .88, .88))
objs = {}
for name, (V, F) in geo.items():
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); m = bpy.data.materials.new(name); m.use_nodes = True
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*rgb[name], 1); me.materials.append(m); me.validate()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); objs[name] = o
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)

# open the plinth in front of the doors
me = bpy.data.meshes.new('cut'); q = [P(-121.5, 5), P(-101.6, 5), P(-101.6, -7), P(-121.5, -7)]
q2 = [Vector((x, -z)) for x, z in ((-85.6, -187.9), (-65, -187.9), (-65, -193.4), (-85.6, -193.4))]; q4 = [Vector((x, -z)) for x, z in ((-111, -195.2), (-104.6, -195.2), (-104.6, -200.8), (-111, -200.8))]; q3 = [Vector((x, -z)) for x, z in ((-82.4, -180.3), (-68.2, -180.3), (-68.2, -185.4), (-82.4, -185.4))]; box8 =[(0, 3, 2, 1), (4, 5, 6, 7)]+[(i, (i+1) % 4, 4+(i+1) % 4, 4+i) for i in range(4)]
me.from_pydata([(*v, z) for r, lo in ((q, .2), (q2, -2), (q3, -2), (q4, -2)) for z in (lo, 4.8) for v in r], [], [tuple(i+8*k for i in f) for k in range(4) for f in box8]); cut = bpy.data.objects.new('cut', me); bpy.context.collection.objects.link(cut)
bpy.context.view_layer.objects.active = cut; bpy.ops.object.select_all(action='DESELECT'); cut.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
pv = objs['Paver']; before = len(pv.data.polygons); m = pv.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.object = cut; bpy.context.view_layer.objects.active = pv; bpy.ops.object.modifier_apply(modifier='b'); print('PLINTH faces', before, '->', len(pv.data.polygons)); bpy.data.objects.remove(cut)
V = lambda x, z: Vector((x, -z))
# now cut the openings: the faces already point the right way, and clipping keeps it so
geo = {k: ([tuple(v.co) for v in o.data.vertices], [tuple(f.vertices) for f in o.data.polygons]) for k, o in objs.items()}; cnt = {k: len(v[1]) for k, v in geo.items()}
for x0, y0, x1, y1, f, c, s_ in IN['flat']:
    m = 2.2      # a little beyond the walls, so nothing of the shell shows through
    q = [plan(x0-m, y0-m), plan(x1+m, y0-m), plan(x1+m, y1+m), plan(x0-m, y1+m)]
    front = lambda x: P(min(C1, max(T1, T1+(x-84.5)*(C1-T1)/104.5)), -REC-.06)
    if y1 == 1058: q = [plan(x0-m, y0-m), plan(x1+m, y0-m), front(x1+m), front(x0-m)]
    if x1 > 440 and 558 < y0 < 561: q = [plan(435, y0), plan(444, y0), plan(444, y1), plan(435, y1)]
    elif x1 == 436 and y1 > 500: q = [plan(x0-m, y0-m), plan(436.4, y0-m), plan(436.4, y1+m), plan(x0-m, y1+m)]      # leave the outer brick beside the link
    if x0 == 207: q = [plan(207.4, y0), plan(x1, y0), plan(x1, y1), plan(207.4, y1)]
    if y1 > 509 and y1 < 520 and y0 >= 500: q = [plan(x0, y0-2), plan(x1, y0-2), plan(x1, 520), plan(x0, 520)]
    door = y1 == 1058 or x0 == 207 or x1 > 440 and 558 < y0 < 561 or y1 == 515.5; carve(q, f-.12 if not door else f+.001, c+.15 if not door else c)
# the second floor's hallways, but never through an outside wall
for x0, y0, x1, y1, f, c, s_ in json.loads((R/'public/data/nsstc_floor2.json').read_text())['flat']+[[278.5, 83.6, 285.5, 92.8, 6.1, 8.3, '']]:
    a0 = x0-(0 if x0 < 215 and y0 < 125 or x0 < -275 else 2.2); a1 = x1+(0 if 500 < (y0+y1)/2 < 616 and x1 > 435 else 2.2); b0 = y0-(0 if 828 < y0 < 834 else 2.2)
    carve([plan(a0, b0), plan(a1, b0), plan(a1, y1+2.2), plan(a0, y1+2.2)], f-.12, c+.12)
# the second floor's windows: the glass goes, the bars stay (src/places/campus/inside.js draws clear panes); and the porch at its north entrance
PORCH = (101, 183, 829.4, 5.2, 6.04, 8.6)      # from, to, back wall, underside, floor, ceiling
for x, ya, yb, lo, hi, out_, along, n_bars in json.loads((R/'public/data/nsstc_floor2.json').read_text())['wins']:
    if x < -300: carve([plan(out_-4, ya), plan(x+.5, ya), plan(x+.5, yb), plan(out_-4, yb)], lo, hi, only=('Glass', 'GlassDark'))
carve([plan(PORCH[0], 796), plan(PORCH[1], 796), plan(PORCH[1], 831), plan(PORCH[0], 831)], PORCH[3], PORCH[5])
# the elevator shafts (src/world/lift.js)
for x0, y0, x1, y1, f in ((41.5, 902, 90.5, 925, 2.47), (386.5, 567.5, 410.5, 590.5, 1.15), (368, 532.5, 410.5, 561.5, 1.15)): carve([plan(x0, y0), plan(x1, y0), plan(x1, y1), plan(x0, y1)], f-.4, 9.1)
for x, ya, yb, lo, hi, out_, *flat_ in IN['wins']:
    if flat_: carve([plan(ya, out_-3), plan(yb, out_-3), plan(yb, x+3), plan(ya, x+3)], lo, hi)
    else: carve([plan(x-3, ya), plan(out_+4, ya), plan(out_+4, yb), plan(x-3, yb)], lo, hi)
for s_ in (-.975, .975): carve([P(mid+s_+q*.93, -REC+d) for q, d in ((-1, -.2), (1, -.2), (1, .2), (-1, .2))], EF+.071, HD-.001)
carve([V(ex-.52, ez-.2), V(ex+.52, ez-.2), V(ex+.52, ez+.2), V(ex-.52, ez+.2)], BF+.001, BF+2.16); carve([V(LX-.015, LZ-1.7), V(LX+.3, LZ-1.7), V(LX+.3, LZ+1.7), V(LX-.015, LZ+1.7)], LO+.001, LO+3.0)
for mat, o0, o1, w_, z0, z1 in (('Precast', .1, 1.85, 1.9, BT-.3, BT), ('Metal', .1, 1.9, 1.95, BT, BT+.07)):      # the canopy over the back doors
    V_, F_ = geo[mat]; n0 = len(V_); q = [BM+en*o+e*r for o, r in ((o0, -w_), (o1, -w_), (o1, w_), (o0, w_))]
    if (q[1]-q[0]).cross(q[2]-q[1]) < 0: q.reverse()
    V_ += [(*v, z) for z in (z0, z1) for v in q]; F_ += [tuple(n0+i for i in g) for g in ((3, 2, 1, 0), (4, 5, 6, 7), *[(i, (i+1) % 4, 4+(i+1) % 4, 4+i) for i in range(4)])]
def block_(mat, x0, y0, x1, y1, z0, z1):      # a box in plan pixels, put in after the cutting
    V_, F_ = geo[mat]; n0 = len(V_); q = [plan(x0, y0), plan(x1, y0), plan(x1, y1), plan(x0, y1)]
    if (q[1]-q[0]).cross(q[2]-q[1]) < 0: q.reverse()
    V_ += [(*v, z) for z in (z0, z1) for v in q]; F_ += [tuple(n0+i for i in g) for g in ((3, 2, 1, 0), (4, 5, 6, 7), *[(i, (i+1) % 4, 4+(i+1) % 4, 4+i) for i in range(4)])]
a_, b_, y_, u_, f_, c_ = PORCH
block_('Landing', a_, 805.7, b_, y_, u_, f_); block_('Landing', 125, 801.7, 160, 805.7, u_-.1, f_-.16); block_('Metal', a_, 805.7, b_, y_, c_, c_+.06); block_('Metal', a_, 804.9, b_, 805.9, c_, c_+.3)
block_('Brick', a_-.9, 805.7, a_, y_, u_, c_); block_('Brick', b_, 805.7, b_+.9, y_, u_, c_)
for x0, x1, mat in ((a_, 131, 'Glass'), (155, 163.5, 'Precast'), (182.5, b_, 'Precast')): block_(mat, x0, y_, x1, y_+1.2, f_, c_)
block_('Metal', 131, y_, 155, y_+.8, 8.4, c_); block_('Metal', 163.5, y_, 182.5, y_+.8, 8.4, c_)
for x in range(7): block_('Metal', a_+x*5, y_-.5, a_+x*5+.6, y_, f_, c_)
block_('Lamp', 138, 816, 148, 818, c_-.03, c_)
for k, (V_, F_) in geo.items():
    old = objs[k].data; me = bpy.data.meshes.new(k); used = sorted({i for f in F_ for i in f}); ix = {i: j for j, i in enumerate(used)}
    me.from_pydata([V_[i] for i in used], [], [tuple(ix[i] for i in f) for f in F_]); me.materials.append(old.materials[0]); objs[k].data = me
lm = bpy.data.materials.new('Letters'); lm.use_nodes = True; lm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*rgb['Letters'], 1)
font = bpy.data.fonts.load('/System/Library/Fonts/Supplemental/Arial Bold.ttf')
def sign(txt, p, along, z, size):
    # east wall runs south to north in this ccw order
    a, t, L, n = max(edges(p), key=lambda e: e[3].x)
    c = bpy.data.curves.new(txt, 'FONT'); c.body = txt; c.font = font; c.size = size; c.extrude = .045; c.space_line = .82; c.resolution_u = 3
    o = bpy.data.objects.new('Sign', c); bpy.context.collection.objects.link(o); pos = a+t*along+n*.07
    o.matrix_world = Matrix(((t.x, 0, n.x, pos.x), (t.y, 0, n.y, pos.y), (0, 1, 0, z), (0, 0, 0, 1))); c.materials.append(lm)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.convert(target='MESH'); o.name = 'Letters'; return o
def sign_at(txt, pos, size, t=t, n=n):
    c = bpy.data.curves.new(txt, 'FONT'); c.body = txt; c.font = font; c.size = size; c.extrude = .006; c.space_line = .95; c.resolution_u = 3
    o = bpy.data.objects.new('Sign', c); bpy.context.collection.objects.link(o); o.matrix_world = Matrix(((t.x, 0, n.x, pos.x), (t.y, 0, n.y, pos.y), (0, 1, 0, pos.z), (0, 0, 0, 1))); c.materials.append(lm)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.convert(target='MESH'); return o
q = M+t*-.6+n*.145
signs = [sign_at('LOT\nB50', Vector((*(LP+Vector((-.15, .2))), 4.68)), .19, Vector((0, -1)), Vector((-1, 0))), sign_at('Robert (Bud)\nCramer\nResearch\nHall', Vector((*q, G0+1.6)), .27), sign('320', main, 1.7, 17.5, 1.45), sign('NATIONAL SPACE SCIENCE\n& TECHNOLOGY CENTER', main, 7.4, 18.12, .82), sign('ROBERT "BUD" CRAMER\nRESEARCH HALL', tower, 16.5, 19.1, .72)]

# terrain, so the bake sees the hillside
h = np.fromfile(R/'public/data/height.bin', '<f4').reshape(G['nz'], G['nx']); i0, i1 = [int((x-G['x0'])/G['cell']) for x in (-190, -40)]; j0, j1 = [int((z-G['z0'])/G['cell']) for z in (-270, -105)]
nx, ny = i1-i0, j1-j0
gm = bpy.data.meshes.new('g'); gm.from_pydata([(G['x0']+i*2, -(G['z0']+j*2), float(h[j, i])-BASE) for j in range(j0, j1) for i in range(i0, i1)], [], [(a, a+nx, a+nx+1, a+1) for r in range(ny-1) for a in range(r*nx, r*nx+nx-1)])
ground = bpy.data.objects.new('g', gm); bpy.context.collection.objects.link(ground)

sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; sc.cycles.device = 'GPU'
except Exception as e: print('CPU bake', e)
sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.light_settings.distance = 9
img = bpy.data.images.new('ao', 2048, 2048); baked = [objs[k] for k in ('Precast', 'Brick', 'Paver')]
bpy.ops.object.select_all(action='DESELECT')
for o in baked:
    o.select_set(True); n = o.data.materials[0].node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; o.data.materials[0].node_tree.nodes.active = n
bpy.context.view_layer.objects.active = baked[0]
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.0, island_margin=.0015, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.bake(type='AO', margin=4)
ao = Path(tempfile.gettempdir())/'nsstc_ao.png'; img.filepath_raw = str(ao); img.file_format = 'PNG'; img.save()
subprocess.run(['cwebp', '-quiet', '-lossless', '-exact', '-z', '9', '-m', '6', str(ao), '-o', str(R/'public/models/nsstc_ao.webp')], check=True)      # half the size, the same dots
for o in baked: nt = o.data.materials[0].node_tree; nt.nodes.remove(nt.nodes.active)
bpy.ops.object.select_all(action='DESELECT')
for o in [*objs.values(), *signs]: o.location.z += BASE if o in objs.values() else 0; o.select_set(True)
for o in signs: o.location.z += BASE
bpy.ops.export_scene.gltf(filepath=str(R/'models/nsstc.glb'), use_selection=True, export_apply=True, export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=str(R/'tools/nsstc.blend'))
print('NSSTC faces', sum(len(o.data.polygons) for o in [*objs.values(), *signs]))
