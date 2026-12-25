"""Lays out the walkable inside of NSSTC: hallways, a few open rooms, doors and slanted walls.
  python tools/build_interior.py [FOLDER_WITH_FLOOR_PLANS]      (then rerun tools/build_nsstc.py)
The plan drawings are not part of this project. All positions below were read off them; give the folder to check the doors against its list.
The rooms behind the closed doors are not modelled, and no room names or numbers are kept.
Units in here are plan pixels, y down; K metres each. Heights are above the building base."""
import json, sys, math
from pathlib import Path
import numpy as np
R = Path(__file__).resolve().parent.parent; K = .0985; OX, OZ, PX, PY, TH = -73.27, -134.56, 568, 1090, .0288
W = json.loads((R/'public/data/world.json').read_text()); G = W['grid']; BASE = next(b for b in W['buildings'] if b['id'] == 87457193)['base']
def world(x, y): a, b = (x-PX)*K, (PY-y)*K; return OX+a*math.cos(TH)+b*math.sin(TH), OZ+a*math.sin(TH)-b*math.cos(TH)
F, B = 2.47, 1.15      # front wing and back wing floors
H = 5.0; HB = 3.95     # their ceilings
D = 2.15               # door head
# x0, y0, x1, y1, floor, ceiling, surface
AREA = [
 # front wing
 (88, 1030, 189, 1058, F, 4.78, 'tile'), (96, 805, 117.5, 1036, F, H, 'tile'), (40, 924, 96, 967, F, H, 'tile'), (117.5, 971, 122.9, 1030, F, H, 'tile'), (122.9, 971, 188, 1024, F, H, 'carpet'), (117.5, 1024, 189, 1030, F, H, 'tile'),
 (96, 805, 190, 848.5, F, H, 'tile'), (190, 831, 226, 848.5, F, H, 'tile'), (226, 776, 240.5, 849, F, H, 'tile'), (226, 849, 242, 1041, F, H, 'tile'), (189, 1026, 520, 1041, F, H, 'tile'),
 (80, 827.5, 96, 856, F, H, 'tile'), (80, 856, 93, 867.5, F, H, 'tile'), (78.5, 1020.5, 93, 1034, F, H, 'tile'), (73, 1034, 96, 1041, F, H, 'tile'), (78.5, 1041, 88, 1055, F, H, 'tile'),
 (226, 843, 520, 858, F, H, 'tile'), (505, 657, 520, 1041, F, H, 'tile'), (455, 657, 520, 709, F, H, 'tile'), (381, 626, 432, 675, F, H, 'tile'), (434, 657, 520, 674, F, H, 'tile'),
 (354.5, 652, 377.5, 709, F, H, 'tile'), (354.5, 626, 381, 648.5, F, H, 'tile'), (191.5, 619.5, 351, 673, F, H, 'carpet'), (425.5, 712.5, 502, 757, F, H, 'carpet'), (502, 712.5, 505, 744.5, F, H, 'tile'), (502, 753.5, 505, 757, F, H, 'tile'), (425.5, 757, 433.5, 761, F, H, 'tile'), (444.5, 757, 502, 761, F, H, 'tile'), (516.5, 626, 556, 654.5, F, H, 'carpet'), (523.5, 654.5, 556, 667.5, F, H, 'carpet'), (362, 709, 374, 843, F, H, 'tile'), (380, 938.5, 505, 951, F, H, 'tile'), (381, 951, 393, 1026, F, H, 'tile'),
 (119.5, 850.5, 186.5, 966, F, H, 'carpet'), (309, 899.5, 377.5, 985.5, F, H, 'carpet'), (243.5, 804, 300, 839, F, H, 'tile'), (376, 761, 502, 838.5, F, H, 'carpet'),
 (380, 595, 391, 612, F, H, 'tile'), (381, 607.5, 391, 626, F, H, 'tile'), (391, 607.5, 432, 626, F, H, 'tile'), *[(391+3*i, 595, 394+3*i, 607.5, F-.165*(i+1), H, 'tile') for i in range(7)],
 # two stairwells of the front wing, open up to the second floor, and the way into the second one
 (39.5, 802, 95, 826, F, 8.85, 'tile'), (379.5, 677.5, 392.5, 686.5, F, H, 'tile'), (379.5, 686.5, 436.5, 709.5, F, 8.85, 'tile'),
 # link and back wing
 (409.5, 503, 436, 530, B, HB, 'tile'), (409.5, 530, 436, 595, B, H, 'tile'), (412, 595, 436, 607.5, B, H, 'tile'), (362, 504, 409.5, 528, B, HB, 'tile'), (411, 432, 436, 503, B, HB, 'tile'), (309, 404.5, 345.5, 429, B, HB, 'tile'), (348.5, 404.5, 522, 429, B, HB, 'tile'), (513, 408.5, 549.5, 464, B, HB, 'tile'), (505, 431.5, 513, 463, B, HB, 'tile'),
 (464, 467, 528, 500, B, 8.85, 'tile'), (528, 467, 549.5, 500, B, H, 'tile'), (498.5, 100.5, 522, 404.5, B, HB, 'tile'), (522, 344.5, 532, 362.5, B, HB, 'tile'), (282, 100.5, 522, 124, B, HB, 'tile'), (219, 76, 278.5, 108, B, 8.85, 'tile'), (219, 108, 233, 109.5, B, HB, 'tile'), (219, 109.5, 278.5, 124, B, HB, 'tile'), (312, 127.5, 330.5, 310, B, HB, 'tile'), (217, 129, 307, 277.5, B, HB, 'tile'),
 (333, 128, 423.5, 287.5, B, 5.75, 'carpet'), (217.5, 389, 290, 497.5, B, 4.7, 'tile'), (290, 407.5, 306, 497.5, B, 4.7, 'tile'), (207, 438, 217.5, 474, B, B+3.0, 'tile')]
# doorways you can go through: x0, y0, x1, y1, floor, style, swings towards (+1 / -1: east or south / west or north). 'hold' doors stand open across a hallway
WAY = [(351, 654, 354.5, 672.5, F, 'wood', -1), (432, 658.5, 434, 668, F, 'wood', 1), (117.5, 853, 119.5, 862.5, F, 'wood', 1), (117.5, 908.5, 119.5, 918, F, 'wood', 1), (117.5, 954, 119.5, 963.5, F, 'wood', 1), (377.5, 940, 380, 949.5, F, 'wood', -1), (377.5, 974, 381, 983.5, F, 'wood', -1), (270.5, 839, 280, 843, F, 'wood', -1), (374, 789, 376, 798.5, F, 'wood', 1), (502, 789, 505, 798.5, F, 'wood', -1),
       (307, 145.5, 312, 170.5, B, 'steel', -1), (330.5, 145.5, 333, 170.5, B, 'steel', 1), (286.5, 124, 304.5, 129, B, 'steel', 1), (379.5, 124, 397.5, 128, B, 'steel', 1), (540.5, 464, 549, 467, B, 'steel', 1), (306, 408, 309, 427, B, 'steel', -1),
       (313, 124, 323, 127.5, B, 'hold', 1), (345.5, 407.5, 348.5, 426, B, 'hold', 1), (411.5, 429, 435.5, 432, B, 'hold', 1),
       (436, 559, 441, 581, B, 'none', 1, 4.62), (539, 500, 549.5, 515.5, B, 'none', 1),
       (502, 744.5, 505, 753.5, F, 'wood', -1), (434.5, 757, 443.5, 761, F, 'clear', -1), (520, 658, 523.5, 667.2, F, 'wood', 1), (355, 648.5, 377, 652, F, 'wood', -1, H), (278.5, 114, 282, 123.2, B, 'wood', -1), (85.5, 826, 94.5, 827.5, F, 'steel', -1), (381, 675, 390.5, 677.5, F, 'steel', 1)]      # the last one is a tall pair of doors, floor to ceiling
# slanted walls: from, to, a point on the side you walk on; 'cut' takes a corner off a room, 'add' gives the hallway a corner; steps (hidden behind the wall) in pixels
SLANT = [((522, 408.5), (549.5, 436), (522, 436), 'cut', 2), ((502.5, 1041), (520, 1023.5), (502.5, 1023.5), 'cut', 1.5),
         ((218.5, 848.5), (226, 856), (226, 848.5), 'add', 1), ((494.5, 1026), (505, 1015.5), (505, 1026), 'add', 1), ((240.5, 835), (248.5, 843), (240.5, 843), 'add', 1), ((243.5, 834), (248.5, 839), (248.5, 834), 'cut', 1)]
# closed doors, read off the plan: x, y, wall runs along (0: x, 1: y), width
DOOR = [*[(x, 858, 0, 9.5) for x in (251.5, 278.5, 328, 392.5, 407.5, 465.5, 477.8)], *[(x, 938.5, 0, 9.5) for x in (402, 416, 465)], *[(x, 951, 0, 9.5) for x in (431, 449)], *[(x, 1026, 0, 9.5) for x in (274.8, 326, 361.5, 453.5)],
        *[(x, 1041, 0, 9.5) for x in (220.5, 261, 307.5, 354.5, 401.5, 448)], *[(520, y, 1, 9.5) for y in (706, 744.5, 766, 811.5, 829.5, 905, 938.5, 967.5, 985.5)], (505, 928, 1, 9.5), (393, 1015, 1, 9.5),
        *[(226, y, 1, 9.5) for y in (796.5, 886, 899, 973, 991)], (240.5, 793.5, 1, 9.5), (242, 921.5, 1, 9.5), (242, 968, 1, 9.5), *[(362, y, 1, 9) for y in (795.5, 809.5)], (374, 720.5, 1, 9.5), (374, 749, 1, 9.5), (462.5, 657, 0, 9.5), (478.5, 657, 0, 9.5),
        (233.2, 776, 0, 13.4), (354.5, 692, 1, 18), (411, 675, 0, 18), (283.5, 673, 0, 9.5), (380, 600, 1, 9), (40, 945, 1, 15), (80, 837, 1, 9), (86.5, 867.5, 0, 9.5), (87.5, 1020.5, 0, 9), (78.5, 1048, 1, 9), 
        (441, 100.5, 0, 18), (522, 111, 1, 18), (522, 146, 1, 18), (522, 335, 1, 9.5), (532, 353.5, 1, 17), (498.5, 180.5, 1, 24), (498.5, 233, 1, 24), (498.5, 322, 1, 9.5), (322, 404.5, 0, 18), (370, 404.5, 0, 18), (324.5, 429, 0, 18), (444.5, 429, 0, 9.5),
        (411, 484.5, 1, 9.5), (436, 494, 1, 8), (374.5, 504, 0, 9.5), (362, 516.5, 1, 22), (549.5, 443, 1, 9.5), (217, 155, 1, 25), (231, 389, 0, 18), (300, 407.5, 0, 9.5),
        (498.5, 296.5, 1, 9), (83.2, 1055, 0, 8.6)]      # a dead-end corridor nobody uses, and the stairs off the front lobby
# doors in the slanted walls: which wall, how far along it (0 to 1), width
SDOOR = [(1, .715, 9.5)]
# where the shell has to open: the front doors, the back vestibule, the badge door, the exit door
# windows over a low wall, either side of the back entrance: x of the wall, from, to, sill, head, how far out the glass is
WIN = [(436, 518, 529.6, B+.03, min(HB-.1, 4.62), 441), (436, 530.4, 558.8, B+.03, 4.62, 441), (436, 581.2, 606.6, B+1.2, 4.62, 441), (626, 519, 554, F+.9, 4.7, 621.5, 1), (556, 630, 664.5, F+.9, 4.7, 561)]
def lay():
    A = [list(a) for a in AREA]+[[*w[:4], w[4], w[7] if len(w) > 7 else w[4]+D, 'tile'] for w in WAY]; S = 2; nx, ny = 600*S, 1100*S     # half-pixel cells
    fl = np.full((ny, nx), np.nan); ce = fl.copy(); sf = np.zeros((ny, nx), int); names = ['tile', 'carpet']
    for x0, y0, x1, y1, f, c, s in A:
        q = np.s_[round(y0*S):round(y1*S), round(x0*S):round(x1*S)]; new = np.isnan(fl[q]); fl[q] = np.where(new, f, fl[q]); ce[q] = np.where(new, c, ce[q]); sf[q] = np.where(new, names.index(s), sf[q])
    slants = []
    for (xa, ya), (xb, yb), (wx, wy), op, step in SLANT:
        nx_, ny_ = yb-ya, xa-xb; n = math.hypot(nx_, ny_); nx_, ny_ = nx_/n, ny_/n
        if (wx-xa)*nx_+(wy-ya)*ny_ < 0: nx_, ny_ = -nx_, -ny_
        X0, X1, Y0, Y1 = min(xa, xb), max(xa, xb), min(ya, yb), max(ya, yb); far = lambda x, y: (x-xa)*nx_+(y-ya)*ny_
        def val(x, y): j, i = int(y*S), int(x*S); return fl[j, i], ce[j, i], sf[j, i]
        base = next(v for q in (.02, .1, .3, .5, .7, .9) for r in (.02, .1, .3, .5, .7, .9) for v in [val(X0+(X1-X0)*q, Y0+(Y1-Y0)*r)] if not np.isnan(v[0])) if op == 'cut' else val(wx+.75*(1 if wx == X1 else -1), wy+.75*(1 if wy == Y1 else -1))
        y = Y0
        while y < Y1-1e-6:      # rows of cells, each as long as its widest part in front of the wall
            y2 = min(Y1, y+step); xs = np.arange(X0+.25, X1, .5); front = [any(far(x+a, q) > 1e-6 for a in (-.25, .25) for q in (y, y2)) for x in xs]
            for x, k in zip(xs, front):
                c = np.s_[round(y*S):round(y2*S), int(x*S)]
                if k and op == 'add': fl[c], ce[c], sf[c] = base
                if not k and op == 'cut': fl[c] = ce[c] = np.nan
            y = y2
        slants.append([xa, ya, xb, yb, round(float(base[0]), 3), round(float(base[1]), 3), round(nx_, 4), round(ny_, 4)])
    # flat rectangles
    todo = ~np.isnan(fl); flat = []
    while todo.any():
        y, x = np.argwhere(todo)[0]; v = (fl[y, x], ce[y, x], sf[y, x]); same = lambda r, c: todo[r, c] & (fl[r, c] == v[0]) & (ce[r, c] == v[1]) & (sf[r, c] == v[2]); e = x
        while e < nx and same(y, e): e += 1
        b = y+1
        while b < ny and same(b, slice(x, e)).all(): b += 1
        todo[y:b, x:e] = False; flat.append([x/S, y/S, e/S, b/S, round(float(v[0]), 3), round(float(v[1]), 3), names[v[2]]])
    # walls, and the steps in floor and ceiling: every edge between two cells that differ
    segs = []
    for ax in (0, 1):      # 0: walls running along x
        f, c = (fl, ce) if ax == 0 else (fl.T, ce.T)
        for i in range(1, f.shape[0]):
            a, b = f[i-1], f[i]; ca, cb = c[i-1], c[i]; key = [None]*f.shape[1]
            for j in np.where((~np.isnan(a) | ~np.isnan(b)) & ~((a == b) & (ca == cb)))[0]:
                if np.isnan(a[j]): key[j] = (('w', b[j], cb[j], 1),)
                elif np.isnan(b[j]): key[j] = (('w', a[j], ca[j], -1),)
                else: key[j] = tuple(k for k in (('r', min(a[j], b[j]), max(a[j], b[j]), 1 if b[j] < a[j] else -1) if a[j] != b[j] else None, ('h' if abs(cb[j]-ca[j]) > 2.3 else 'w', min(ca[j], cb[j]), max(ca[j], cb[j]), 1 if cb[j] > ca[j] else -1) if ca[j] != cb[j] else None) if k)
            j = 0
            while j < len(key):
                if key[j] is None: j += 1; continue
                e = j
                while e < len(key) and key[e] == key[j]: e += 1
                for kind, lo, hi, side in key[j]: segs.append([ax, i/S, j/S, e/S, round(float(lo), 3), round(float(hi), 3), side, kind])
                j = e
    segs = [g for g in segs if (g[0], g[1]) not in ((0, 1058), (0, 515.5), (1, 207), (1, 441))]      # the outside doors stand here, not walls
    for x, ya, yb, lo, hi, _, *flat_ in WIN:
        i = next(i for i, g in enumerate(segs) if g[0] == (0 if flat_ else 1) and g[1] == x and g[2] <= ya and g[3] >= yb and g[7] == 'w'); a, at, p, q, l, h, side, kind = segs[i]
        segs[i:i+1] = [[a, at, p, ya, l, h, side, kind], [a, at, yb, q, l, h, side, kind], [a, at, ya, yb, l, lo, side, 'l'], [a, at, ya, yb, hi, h, side, 'w']]
    def hidden(g):      # the little steps behind a slanted wall
        q = [(g[2], g[1]), (g[3], g[1])] if g[0] == 0 else [(g[1], g[2]), (g[1], g[3])]
        return any(all(min(a[0], b[0])-.01 <= x <= max(a[0], b[0])+.01 and min(a[1], b[1])-.01 <= y <= max(a[1], b[1])+.01 for x, y in q) and g[3]-g[2] <= step*2 for a, b, _, _, step in SLANT)
    return flat, [g for g in segs if not hidden(g)], slants
flat, segs, slants = lay()
def snap(x, y, ax, w, reach=4):
    best = None
    for a, at, p, q, lo, hi, side, kind in segs:
        if kind != 'w' or hi-lo < 2.3 or a != ax or q-p < w+.4: continue
        u, v = (x, y) if a == 0 else (y, x); c = min(max(u, p+w/2+.2), q-w/2-.2); d = math.hypot(u-c, v-at)
        if d < reach and (best is None or d < best[0]): best = (d, [a, at, round(c, 2), w, lo, side])
    return best and best[1]
doors = []
for x, y, ax, w in DOOR:
    d = snap(x, y, ax, w)
    if d: doors.append(d)
    else: print('no wall for the door at', x, y)
sdoors = []
for i, t, w in SDOOR: xa, ya, xb, yb, f, c, nx_, ny_ = slants[i]; sdoors.append([round(xa+(xb-xa)*t, 2), round(ya+(yb-ya)*t, 2), w, f, nx_, ny_])
if len(sys.argv) > 1:      # check against the listed door spots of the plan
    ways = [((w[0]+w[2])/2, (w[1]+w[3])/2) for w in WAY]+[(d[2], d[1]) if d[0] == 0 else (d[1], d[2]) for d in doors]+[(d[0], d[1]) for d in sdoors]
    for row in (Path(sys.argv[1])/'room_coordinates.csv').read_text().splitlines()[1:]:
        c = row.split(',')
        if len(c) > 2 and c[0][:1] == '1' and c[1].strip().isdigit() and c[2].strip().isdigit():
            r = min(math.hypot(int(c[2])-x, int(c[1])-y) for x, y in ways)
            if r > 11: print('listed door spot without a door within a metre:', c[:3], round(r, 1))
L = lambda x, y: [round((x-PX)*K, 3), round((y-PY)*K, 3)]
out = dict(wins=WIN, origin=[OX, OZ, TH], base=BASE, k=K, px=[PX, PY], flat=flat, segs=segs, slants=slants, doors=doors, sdoors=sdoors, ways=[dict(r=w[:4], f=w[4], style='steel' if w[5] == 'hold' else w[5], s=w[6], **(dict(h=round(w[7]-w[4]-.02, 2)) if len(w) > 7 else {}), **(dict(hold=1) if w[5] == 'hold' else {})) for w in WAY if w[5] != 'none'])
(R/'public/data/nsstc_inside.json').write_text(json.dumps(out, separators=(',', ':')))
# the hillside runs under the building; push it below the rooms, but well away from the outer walls (the game cuts the rest out of the ground)
h = np.fromfile(R/'public/data/height.bin', '<f4').reshape(G['nz'], G['nx']); n = 0
pts = next(b for b in W['buildings'] if b['id'] == 87457193)['pts']
def inside(x, z):
    c = False
    for (ax, az), (bx, bz) in zip(pts, pts[1:]+pts[:1]):
        if (az > z) != (bz > z) and x < (bx-ax)*(z-az)/(bz-az)+ax: c = not c
    return c
for j in range(G['nz']):
    for i in range(G['nx']):
        x, z = G['x0']+i*2, G['z0']+j*2
        if not (-135 < x < -60 and -245 < z < -130) or not inside(x, z): continue
        dx, dz = x-OX, z-OZ; a = dx*math.cos(TH)+dz*math.sin(TH); b = dx*math.sin(TH)-dz*math.cos(TH); u, v = a/K+PX, PY-b/K
        near = [r for r in flat if r[0]-30 < u < r[2]+30 and r[1]-30 < v < r[3]+30]
        if not near: continue
        deep = all(inside(x+math.cos(q)*1.3, z+math.sin(q)*1.3) for q in np.arange(0, 6.28, .4)); wide = all(inside(x+math.cos(q)*5, z+math.sin(q)*5) for q in np.arange(0, 6.28, .4))
        lo = min(r[4] for r in near)+BASE-(.45 if deep else .07)
        if not deep and h[j, i] > lo+1 or not wide and h[j, i] > lo+.02: continue      # leave the steep hillside against the outer wall alone
        if h[j, i] > lo: h[j, i] = lo; n += 1
h.astype('<f4').tofile(R/'public/data/height.bin'); print('rects', len(flat), 'wall pieces', len(segs), 'closed doors', len(doors), 'ground points lowered', n)
