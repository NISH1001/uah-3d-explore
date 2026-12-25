"""Lays out the walkable inside of NSSTC: hallways, a few open rooms, doors and furniture.
  python tools/build_interior.py FOLDER_WITH_FLOOR_PLANS      (then rerun tools/build_nsstc.py)
The plan drawings are not part of this project. They are only used to find where closed doors sit along the hallways;
the rooms behind those doors are not modelled, and no room names or numbers are kept.
Units in here are plan pixels, y down; K metres each. Heights are above the building base."""
import json, sys, math
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image
R = Path(__file__).resolve().parent.parent; K = .0985; OX, OZ, PX, PY, TH = -73.27, -134.56, 568, 1090, .0288
W = json.loads((R/'public/data/world.json').read_text()); G = W['grid']; BASE = next(b for b in W['buildings'] if b['id'] == 87457193)['base']
def world(x, y): a, b = (x-PX)*K, (PY-y)*K; return OX+a*math.cos(TH)+b*math.sin(TH), OZ+a*math.sin(TH)-b*math.cos(TH)
F, B = 2.47, 1.15      # front wing and back wing floors
H = 5.0; HB = 3.95     # their ceilings
D = 2.15               # door head
# x0, y0, x1, y1, floor, ceiling, surface
AREA = [
 (84.5, 1030, 189, 1058, F, 4.78, 'tile'), (96, 828, 117.5, 1036, F, H, 'tile'), (40, 924, 96, 967, F, H, 'tile'), (117.5, 971, 188, 1024, F, H, 'carpet'), (117.5, 1024, 189, 1030, F, H, 'tile'),
 (96, 828, 190, 848.5, F, H, 'tile'), (190, 834, 226, 848.5, F, H, 'tile'), (226, 790, 240.5, 849, F, H, 'tile'), (226, 849, 242, 1041, F, H, 'tile'), (189, 1026, 520, 1041, F, H, 'tile'),
 (226, 843, 520, 858, F, H, 'tile'), (505, 655, 520, 1041, F, H, 'tile'), (455, 657, 520, 709, F, H, 'tile'), (381, 626, 432, 675, F, H, 'tile'), (434, 657, 520, 674, F, H, 'tile'),
 (354.5, 652, 381, 709, F, H, 'tile'), (205, 637, 351, 672, F, H, 'carpet'), (351, 637, 377, 650, F, H, 'carpet'), (362, 709, 374, 843, F, H, 'tile'), (380, 938.5, 505, 951, F, H, 'tile'), (381, 951, 393, 1026, F, H, 'tile'),
 (119.5, 850.5, 186.5, 967, F, H, 'carpet'), (310.5, 901, 377, 982, F, H, 'carpet'), (243.5, 804, 300, 839, F, H, 'tile'), (376, 761, 502, 838.5, F, H, 'carpet'),
 (370, 595, 391, 612, F, H, 'tile'), (381, 612, 391, 626, F, H, 'tile'), *[(391+3*i, 595, 394+3*i, 607.5, F-.165*(i+1), H, 'tile') for i in range(7)],
 (409.5, 503, 436, 595, B, HB, 'tile'), (412, 595, 436, 607.5, B, HB, 'tile'), (362, 504, 409.5, 528, B, HB, 'tile'), (411, 404, 436, 503, B, HB, 'tile'), (312, 404.5, 522, 429, B, HB, 'tile'), (513, 409, 549, 464, B, HB, 'tile'), (540.5, 467, 549, 505, B, HB, 'tile'), (513, 494, 549, 505, B, HB, 'tile'),
 (499, 100.5, 522, 404.5, B, HB, 'tile'), (282, 100.5, 522, 124, B, HB, 'tile'), (312, 292.5, 499, 311, B, HB, 'tile'), (312, 124, 330.5, 311, B, HB, 'tile'), (236, 129, 307, 277, B, HB, 'tile'),
 (333, 128, 423, 287, B, HB, 'carpet'), (232, 389, 303, 484, B, 4.7, 'tile')]
# doorways you can go through: x0, y0, x1, y1, floor, style, swings into (+1 / -1 along the wall normal), leaves
WAY = [(351, 655, 354.5, 671.5, F, 'wood', -1), (432, 658.5, 434, 668, F, 'wood', 1), (117.5, 908.5, 119.5, 917.5, F, 'wood', 1), (117.5, 954.5, 119.5, 963.5, F, 'wood', 1), (377, 940, 380, 949.5, F, 'wood', -1), (271, 839, 280, 843, F, 'wood', -1), (374, 790, 376, 799, F, 'wood', 1), (502, 790, 505, 799, F, 'wood', -1),
       (307, 145.5, 312, 165, B, 'steel', -1), (540.5, 464, 549, 467, B, 'steel', 1),
       (436, 559.5, 441, 580.5, B, 'none', 1), (207, 450.5, 232, 461.5, B, 'none', 1), (330.5, 147, 333, 166, B, 'steel', 1), (303, 407, 312, 424, B, 'steel', -1), (513.5, 505, 526, 515.5, B, 'none', 1)]
# where the shell has to open: the front doors, the back vestibule, the badge door, the exit door
def lay(folder):
    A = [list(a) for a in AREA]+[[*w[:4], w[4], w[4]+D, 'tile'] for w in WAY]; S = 2; nx, ny = 600*S, 1100*S     # half-pixel cells
    fl = np.full((ny, nx), np.nan); ce = fl.copy(); sf = np.zeros((ny, nx), int); names = ['tile', 'carpet']
    for x0, y0, x1, y1, f, c, s in A:
        q = np.s_[round(y0*S):round(y1*S), round(x0*S):round(x1*S)]; new = np.isnan(fl[q]); fl[q] = np.where(new, f, fl[q]); ce[q] = np.where(new, c, ce[q]); sf[q] = np.where(new, names.index(s), sf[q])
    # flat rectangles
    todo = ~np.isnan(fl); flat = []
    while todo.any():
        y, x = np.argwhere(todo)[0]; v = (fl[y, x], ce[y, x], sf[y, x]); same = lambda r, c: todo[r, c] & (fl[r, c] == v[0]) & (ce[r, c] == v[1]) & (sf[r, c] == v[2]); e = x
        while e < nx and same(y, e): e += 1
        b = y+1
        while b < ny and same(b, slice(x, e)).all(): b += 1
        todo[y:b, x:e] = False; flat.append([x/S, y/S, e/S, b/S, round(float(v[0]), 3), round(float(v[1]), 3), names[v[2]]])
    # walls, and the steps in floor and ceiling: every edge between two cells that differ
    ink = np.asarray(Image.open(Path(folder)/'floor1.bmp').convert('RGBA')).astype(int); dark = (ink[..., :3].mean(2) < 205) & (ink[..., 3] > 127); segs = []; doors = []
    for ax in (0, 1):      # 0: walls running along x
        f, c = (fl, ce) if ax == 0 else (fl.T, ce.T); ink_ = dark if ax == 0 else dark.T
        for i in range(1, f.shape[0]):
            a, b = f[i-1], f[i]; ca, cb = c[i-1], c[i]; key = [None]*f.shape[1]
            for j in np.where((~np.isnan(a) | ~np.isnan(b)) & ~((a == b) & (ca == cb)))[0]:
                if np.isnan(a[j]): key[j] = (('w', b[j], cb[j], 1),)
                elif np.isnan(b[j]): key[j] = (('w', a[j], ca[j], -1),)
                else: key[j] = tuple(k for k in (('r', min(a[j], b[j]), max(a[j], b[j]), 1 if b[j] < a[j] else -1) if a[j] != b[j] else None, ('w', min(ca[j], cb[j]), max(ca[j], cb[j]), 1 if cb[j] > ca[j] else -1) if ca[j] != cb[j] else None) if k)
            j = 0
            while j < len(key):
                if key[j] is None: j += 1; continue
                e = j
                while e < len(key) and key[e] == key[j]: e += 1
                for kind, lo, hi, side in key[j]: segs.append([ax, i/S, j/S, e/S, round(float(lo), 3), round(float(hi), 3), side, kind])
                if key[j][0][0] == 'w' and len(key[j]) == 1 and key[j][0][2]-key[j][0][1] > 2.3 and (np.isnan(a[j]) or np.isnan(b[j])):   # look behind the wall for gaps with a door in them
                    side = key[j][0][3]; at = i//S; rows = [at-side*k for k in range(-1, 5)]; run = np.any([ink_[r, j//S:e//S] for r in rows if 0 <= r < ink_.shape[0]], 0); g = 0
                    lines = np.array([ink_[r, j//S:e//S] for r in rows if 0 <= r < ink_.shape[0]]); n = lines.shape[1]; solid = np.zeros(n, bool)
                    for r in lines:      # only long strokes count as wall
                        p = 0
                        while p < n:
                            if r[p]:
                                q = p
                                while q < n and r[q]: q += 1
                                if q-p >= 5: solid[p:q] = True
                                p = q
                            else: p += 1
                    while g < n:
                        if solid[g]: g += 1; continue
                        q = g
                        while q < n and not solid[q]: q += 1
                        if 7 <= q-g <= 24 and g > 0 and q < n: doors.append([ax, i/S, j//S+(g+q)/2, q-g, round(float(key[j][0][1]), 3), side])
                        g = q
                j = e
    segs = [g for g in segs if (g[0], g[1]) not in ((0, 1058), (0, 515.5), (1, 207), (1, 441))]      # the outside doors stand here, not walls
    return flat, segs, doors
flat, segs, found = lay(sys.argv[1])
# closed doors: the listed door spots snapped to the nearest hallway wall, plus the gaps found in the drawing
spots = []
for row in (Path(sys.argv[1])/'room_coordinates.csv').read_text().splitlines()[1:]:
    c = row.split(',')
    if len(c) > 2 and c[0][:1] == '1' and c[1].strip().isdigit() and c[2].strip().isdigit(): spots.append((int(c[2]), int(c[1])))
MORE = [(231, 790, 0, 12), (522, 112, 1, 14), (522, 143, 1, 14), (282, 118, 1, 9), (443, 100.5, 0, 18), (330.5, 157, 1, 25), (388, 124, 0, 18), (499, 180, 1, 24), (499, 234, 1, 24), (312, 416, 1, 19), (323, 404.5, 0, 18), (369, 404.5, 0, 18), (325, 429, 0, 18), (96, 1012, 1, 9.5), (96, 900, 1, 9.5), (96, 874, 1, 9.5), (96, 845, 1, 9.5), (354.5, 692, 1, 18), (386, 675, 0, 9.5), (411, 675, 0, 16), (370, 603.5, 1, 9.5), (362, 516, 1, 21), (374.5, 504, 0, 9.5), (455, 690, 1, 18), (411, 465, 1, 9.5), (549, 443, 1, 9.5), (436, 440, 1, 9.5)]
doors = []; lost = []
def snap(x, y, ax=None, w=9.5, reach=9):
    best = None
    for a, at, p, q, lo, hi, side, kind in segs:
        if kind != 'w' or hi-lo < 2.3 or ax is not None and a != ax or q-p < w+1: continue
        u, v = (x, y) if a == 0 else (y, x); c = min(max(u, p+w/2+.5), q-w/2-.5); d = math.hypot(u-c, v-at)
        if d < reach and (best is None or d < best[0]): best = (d, [a, at, round(c, 2), w, lo, side])
    return best and best[1]
for x, y in spots:
    d = snap(x, y); doors.append(d) if d else lost.append((x, y))
for x, y, ax, w in MORE:
    d = snap(x, y, 0 if ax == 0 else 1, w); doors.append(d) if d else lost.append((x, y))
doors += found; keep = []
for d in doors:      # one door per spot, none over an open doorway
    c = (d[2], d[1]) if d[0] == 0 else (d[1], d[2])
    if any(w[0]-9 < c[0] < w[2]+9 and w[1]-9 < c[1] < w[3]+9 for w in WAY): continue
    if any(k[0] == d[0] and k[1] == d[1] and abs(k[2]-d[2]) < (k[3]+d[3])/2+1.5 for k in keep): continue
    if d[1] > 1030 and d[2] < 190 and d[0] == 0: continue      # the glass front
    if d[0] == 1 and d[1] in (436, 412, 409.5) : continue             # glass wall of the link
    keep.append(d)
doors = keep; print('door spots with no hallway wall near', lost)
L = lambda x, y: [round((x-PX)*K, 3), round((y-PY)*K, 3)]
out = dict(origin=[OX, OZ, TH], base=BASE, k=K, px=[PX, PY], flat=flat, segs=segs, doors=doors, ways=[dict(r=w[:4], f=w[4], style=w[5], s=w[6]) for w in WAY if w[5] != 'none'])
(R/'public/data/nsstc_inside.json').write_text(json.dumps(out, separators=(',', ':')))
# the hillside runs under the building; push it below the rooms, never closer than 2.2 m to the outside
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
        deep = all(inside(x+math.cos(q)*1.3, z+math.sin(q)*1.3) for q in np.arange(0, 6.28, .4))
        lo = min(r[4] for r in near)+BASE-(.45 if deep else .07)
        if not deep and h[j, i] > lo+1: continue      # leave the steep hillside against the outer wall alone
        if h[j, i] > lo: h[j, i] = lo; n += 1
h.astype('<f4').tofile(R/'public/data/height.bin'); print('rects', len(flat), 'wall pieces', len(segs), 'closed doors', len(doors), 'ground points lowered', n)
