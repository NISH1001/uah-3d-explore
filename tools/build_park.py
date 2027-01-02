"""Charger Park and the ground round it, from John Wright Drive's strip (x 690) to the houses at Arthur Street: public/data/park.json.
Ground, trees and heights from the USGS 2024 lidar (public domain), outlines of houses, roads and light towers from OpenStreetMap (ODbL). Read off the scan by eye and kept in src/places/campus/chargerpark.js: fences, bases, dugouts, stands.

  python -I tools/build_park.py osm.json aerial.jpg points.npy [more.npy] out.json     # points: x, z, height, class, returns, intensity in the game's metres; the picture (x 640..980, z -60..440) only tells pines from bare trees
"""
import base64, json, math, sys, zlib
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, maximum_filter
from scipy.interpolate import griddata
ROOT = Path(__file__).resolve().parent.parent; w = json.loads((ROOT / 'public/data/world.json').read_text()); o = w['origin']; p = math.radians(o['lat'])
ML = 111132.92 - 559.82 * math.cos(2 * p) + 1.175 * math.cos(4 * p); MO = 111412.84 * math.cos(p) - 93.5 * math.cos(3 * p); SH = (1., .8)      # the scan lies this far from OpenStreetMap here
P = np.concatenate([np.load(a) for a in sys.argv[3:-1]]).astype(float); x, z, y, c, n = P.T[:5]; PARTS = [(810, -130, 77, 46), (690, -40, 137, 241), (590, 360, 51, 41)]
X0, Z0, NX, NZ = 588, -136, 192, 292; gx, gz = np.meshgrid(X0 + np.arange(NX) * 2., Z0 + np.arange(NZ) * 2.)
k = c == 2; i, j = np.round((x - X0) / 2).astype(int), np.round((z - Z0) / 2).astype(int); k &= (i >= 0) & (i < NX) & (j >= 0) & (j < NZ); s = np.zeros((NZ, NX)); m = s.copy(); np.add.at(s, (j[k], i[k]), y[k]); np.add.at(m, (j[k], i[k]), 1); have = m > 0
H = griddata((gx[have], gz[have]), s[have] / m[have], (gx, gz), 'linear'); bad = np.isnan(H); H[bad] = H[tuple(a[bad] for a in distance_transform_edt(bad, return_distances=False, return_indices=True))]; H = gaussian_filter(H, .5)
def ground(a, b):
    u, v = np.clip((np.asarray(a) - X0) / 2, 0, NX - 1.001), np.clip((np.asarray(b) - Z0) / 2, 0, NZ - 1.001); i, j = u.astype(int), v.astype(int); u, v = u - i, v - j
    return (H[j, i] * (1 - u) + H[j, i + 1] * u) * (1 - v) + (H[j + 1, i] * (1 - u) + H[j + 1, i + 1] * u) * v
def pack(h):
    q = np.round(h * 50).astype(int); d = q.copy(); d[:, 1:] -= q[:, :-1]; d[1:] -= q[:-1]; d[1:, 1:] += q[:-1, :-1]; v = np.where(d < 0, -2 * d - 1, 2 * d).ravel(); return base64.b64encode(zlib.compress(bytes((v & 255).astype('u1')) + bytes((v >> 8).astype('u1')), 9)).decode()
out = dict(parts=[dict(x0=a, z0=b, nx=nx, nz=nz, cell=2, h=pack(H[(b - Z0) // 2:(b - Z0) // 2 + nz, (a - X0) // 2:(a - X0) // 2 + nx])) for a, b, nx, nz in PARTS])
POLES = [(740.7, 290), (783.9, 248.2), (758.9, 207.1), (730, 208.3), (703.7, 233.2), (701.7, 260.3), (766.9, 146.8), (724.5, 154.5), (687.6, 113.1), (695.3, 72.4), (755.7, 19.5), (819.9, 80.6), (779.5, 248.5)]; BUILT = [(685, 695, 92, 158), (700, 745, 144, 157), (700, 716, 203, 219), (704, 745, 208, 216), (703, 711, 230, 249), (695, 712, 172, 179)]
inside = lambda a, b, m=0: any(q[0] + m <= a <= q[0] + (q[2] - 1) * 2 - m and q[1] + m <= b <= q[1] + (q[3] - 1) * 2 - m for q in PARTS)
hag = y - ground(x, z); osm = json.loads(Path(sys.argv[1]).read_text())['elements']; F = lambda e: np.array([[(q['lon'] - o['lon']) * MO + SH[0], -(q['lat'] - o['lat']) * ML + SH[1]] for q in e['geometry']]); r = lambda l: [[round(float(a), 1), round(float(b), 1)] for a, b in l]
from shapely.geometry import LineString, Point, Polygon, box
from shapely import contains_xy
area = [box(a, b, a + (nx - 1) * 2, b + (nz - 1) * 2) for a, b, nx, nz in PARTS]; old = {q['id'] for f in ('world', 'outer', 'ufc', 'east') for q in json.loads((ROOT / f'public/data/{f}.json').read_text())['buildings']}; out['houses'] = []; out['roads'] = []; blocked = []
for e in osm:
    t = e.get('tags', {})
    if e['type'] != 'way': continue
    g = F(e)
    if 'building' in t and len(g) > 3:
        q = Polygon(g); cx, cz = q.centroid.x, q.centroid.y; blocked.append(q.buffer(1.5))
        if e['id'] in old or not inside(cx, cz, 6) or cx < 900 and cz < 340: continue
        kk = contains_xy(q.buffer(-.6), x, z); hh = hag[kk & (hag > 1.8)]
        if len(hh) < 20: print('gone', e['id']); continue
        e_, top = np.percentile(hh, [12, 98]); mr = np.array(q.minimum_rotated_rectangle.exterior.coords)[:4]; d1, d2 = mr[1] - mr[0], mr[2] - mr[1]; mid = mr.mean(0)
        it = dict(base=round(float(ground(*g.T).max()), 2), eave=round(float(e_), 1), top=round(float(top), 1))
        if q.area > 700 or cz > 340: it['pts'] = r(g[:-1])
        else: it['box'] = [round(float(v), 2) for v in (*mid, np.hypot(*d1), np.hypot(*d2), math.atan2(d1[1], d1[0]))]
        out['houses'].append(it)
    elif 'highway' in t and t['highway'] in ('service', 'residential', 'unclassified') and any(LineString(g).intersects(a) for a in area):
        out['roads'].append(dict(id=e['id'], kind=t['highway'], w=7 if t['highway'] == 'residential' else 5.5, pts=r(g)))
# trees: tops of the scan's canopy; green ones are pines
u = ~np.isin(c, (2,)) & (hag > 1) & (hag < 38); T = np.zeros((580, 384)); a, b = (z[u] + 138).astype(int), (x[u] - 584).astype(int); ok = (a >= 0) & (a < 580) & (b >= 0) & (b < 384); np.maximum.at(T, (a[ok], b[ok]), hag[u][ok])
M = gaussian_filter(T, 1); im = np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(float); im = gaussian_filter(im, (8, 8, 0)); trees = []
for size in (5,):
    for a, b in zip(*np.nonzero((M == maximum_filter(M, size)) & (M > 2.4))):
        X, Z, t = b + 584.5, a - 137.5, T[max(0, a - 2):a + 3, max(0, b - 2):b + 3].max(); R = 1.
        if t > 8 and R <= 2 and T[max(0, a - 3):a + 4, max(0, b - 3):b + 4].mean() < t * .4 or any(math.hypot(X - u, Z - v) < 3 for u, v in POLES) or any(u0 < X < u1 and v0 < Z < v1 for u0, u1, v0, v1 in BUILT): continue      # poles, stands and dugouts
        if not inside(X, Z, 1) or any(q.contains(Point(X, Z)) for q in blocked): continue
        while R < 8 and (T[max(0, a - int(R)):a + int(R) + 1, max(0, b - int(R)):b + int(R) + 1] > t * .3).mean() > .72: R += .5
        px, py = int((X + .9 - 640) * 8), int((Z - 2.6 + 60) * 8); g = 0
        if 0 <= px < im.shape[1] and 0 <= py < im.shape[0]: q = im[py, px]; g = (q[1] - q[0]) / (q.sum() / 3 + 1)
        trees.append([round(X, 1), round(Z, 1), round(float(t), 1), R, int(g > .03)])
out['trees'] = trees; json.dump(out, open(sys.argv[-1], 'w'), separators=(',', ':')); print('trees', len(trees), 'pines', sum(t[4] for t in trees), 'houses', len(out['houses']), 'roads', len(out['roads']), 'kB', Path(sys.argv[-1]).stat().st_size // 1024); print(out['houses'])
for X, Z in [(741, 288.8), (784.8, 247.3), (758.8, 206.1), (730.3, 208.1), (704.5, 231.3), (702.8, 259), (767.3, 144.9), (727, 143.8), (688.3, 111.5), (695.7, 71.6), (755.6, 18.2), (819.5, 81.6)]:
    kk = (abs(x - X - 1) < 2.5) & (abs(z - Z - .8) < 2.5) & (hag > 8); print((X, Z), 'light', hag[kk].max().round(1) if kk.any() else None, x[kk].mean().round(1) if kk.any() else '', z[kk].mean().round(1) if kk.any() else '')
def top(name, x0, x1, z0, z1):
    kk = (x > x0) & (x < x1) & (z > z0) & (z < z1); v = hag[kk]; print(name, 'pct', np.percentile(v, [5, 50, 75, 90, 99]).round(1))
for a in [('ticket', 673, 684, 168, 180), ('club', 721, 734, 164, 189), ('train', 784, 806, 173, 184), ('3b dugout', 689.5, 693, 98, 113), ('1b dugout', 725, 741, 147, 149.5), ('sb dugout n', 731, 742, 211, 213.5), ('stand w', 684.5, 692, 125.5, 133.5), ('stand mid', 688, 697, 139, 148), ('stand s', 705, 713, 147, 155), ('sb stand', 702, 712, 208, 217), ('soccer stand', 682, 689, 260, 271), ('fence cf', 760, 762, 24, 30), ('fence rf', 812.5, 816, 95, 105), ('score', 712, 722, 20, 27)]: top(*a)
