"""The town west and south-west of King Technology Hall: Technology Drive, Wynn Drive and Old Madison Pike to Huntsville Landing, Robinhood Lane and the
U.S. Space & Rocket Center, x -1558 to -258 and z 300 to 1480. Ground, roofs, houses, bridges and trees from the USGS 2024 lidar (public domain),
outlines and streets from OpenStreetMap (ODbL). The maps before it are only read: every point already in the game keeps its place and height.

  python -I tools/build_west.py osm.json points.npy      # osm: answer of the Overpass API with geometry; points: x, z, y above baseElevation, class, returns, intensity (AL_19County_B24)
"""
import base64, io, json, math, sys, zlib
from pathlib import Path
import numpy as np
from scipy.interpolate import griddata
from PIL import Image, ImageDraw
from scipy.ndimage import binary_closing, binary_opening, distance_transform_edt, find_objects, gaussian_filter, label, maximum_filter, minimum_filter
from shapely import contains_xy, affinity, prepare
from shapely.geometry import LineString, MultiPoint, Point, Polygon, box
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent; D = ROOT / 'public/data'; w, u, so, uf = (json.loads((D / f).read_text()) for f in ('world.json', 'outer.json', 'south.json', 'ufc.json')); g, o = w['grid'], w['origin']
X0, X1, Z0, Z1, C = -1558, -258, 300, 1480, 2; OX, OZ = g['x0'], 600      # the map before it: x from OX, z up to OZ
PARTS = [(-522, -410, 300, 600, 2), (-1558, -1038, 300, 600, 4), (-1038, -522, 300, 600, 4), (-1558, -1238, 600, 740, 4), (-1558, -1238, 740, 1132, 2), (-1558, -1238, 1132, 1480, 4), (-1238, -738, 600, 1120, 4), (-738, -410, 600, 1120, 4), (-410, -258, 600, 1120, 2), (-1238, -738, 1120, 1480, 4), (-738, -258, 1120, 1480, 4)]
# the two bridges of Old Madison Pike, over the railway and over Interstate 565; each reaches three metres onto its banks
DECKS = [[(-397.5, 891.5), (-373.2, 883), (-358, 902), (-350.5, 914), (-341, 925), (-335.6, 929.3), (-339, 935.5), (-354, 938.5), (-364, 943.5), (-375.8, 943.8), (-379, 928), (-382.5, 916), (-387, 907), (-392, 899)], [(-356.6, 1010.5), (-332.2, 1006.8), (-312, 1066.5), (-335.5, 1072.5)]]
new = lambda x, z: (x >= X0) & (x <= X1) & (z >= Z0) & (z <= Z1) & ((x < OX) | (z > OZ)); REGION = unary_union([box(X0, Z0, OX, Z1), box(X0, OZ, X1, Z1)]); prepare(REGION)
LOTS = [[(-1313, 1077), (-1294, 1076), (-1294, 1062), (-1268, 1062), (-1267, 1104), (-1309, 1104)], [(-1463, 1078), (-1443, 1075), (-1427, 1073), (-1336, 1074), (-1336, 1096), (-1341, 1100), (-1463, 1099)], [(-1359.5, 1142), (-1324, 1139), (-1316, 1140), (-1313, 1160), (-1316, 1167), (-1360, 1174)],
    [(-1408, 1133), (-1372, 1133), (-1372, 1217), (-1408, 1217)], [(-1303, 1135), (-1224, 1143), (-1227, 1166), (-1302, 1188)], [(-1465, 1049.5), (-1323, 1050.5), (-1323, 1059), (-1465, 1058)], [(-1315, 953), (-1293, 953), (-1293, 1013.5), (-1295.5, 1015), (-1295.5, 1053), (-1316, 1053)]]      # the shops, the yard and the old lot beside them, the south side of Huntsville Landing, the lots across the lane: aerial picture
CLEAR = [[(-1459.3, 935.2), (-1424.6, 935.2), (-1424.6, 916), (-1412.5, 916), (-1412.5, 896), (-1388, 896), (-1370, 882), (-1340.4, 921.5), (-1333.6, 934), (-1333.6, 1046), (-1459.3, 1046)], [(-1446.3, 843), (-1443.5, 834), (-1439, 833.5), (-1436.5, 842), (-1425.5, 852.5), (-1412, 851.6), (-1396, 851), (-1388, 853), (-1385.5, 857.5), (-1370, 880), (-1388, 897), (-1412, 897), (-1424, 914.5), (-1459, 914.5), (-1457.4, 890), (-1452, 868)], [(-1312, 936), (-1284, 936), (-1284, 1058), (-1312, 1058)]]      # lawns and blocks there; src/places/town/landing.js lays the walks
ISLES = [(1.1, [(-796.5, 1212), (-797.5, 1239)]), (1.6, [(-773.5, 1214), (-774.5, 1236), (-780.5, 1260)]), (1.2, [(-751.5, 1212), (-752, 1239), (-759, 1267)]), (1.2, [(-728.5, 1210), (-729, 1241), (-735.5, 1268)]), (1.5, [(-705, 1208), (-707, 1251), (-711, 1275)]), (1, [(-827, 1298), (-806, 1292), (-790, 1277)]), (1.1, [(-827, 1321), (-802, 1315.5), (-784, 1304), (-770, 1286)]),
    (1.6, [(-1218, 1297), (-1202, 1337)]), (1.4, [(-1155.6, 1277.6), (-1144, 1311)]),
    (3, [(-1309.4, 965.2), (-1309.2, 1004)]), (1.4, [(-1312, 1025.4), (-1312.4, 1043.6)])]      # planted strips between the rows at the Rocket Center, grass beside Robinhood Lane: half width and line
p = math.radians(o['lat']); MLAT = 111132.92 - 559.82 * math.cos(2 * p) + 1.175 * math.cos(4 * p); MLON = 111412.84 * math.cos(p) - 93.5 * math.cos(3 * p)
P = np.load(sys.argv[2]).astype('f8'); x, z, y, c, nr, refl = P.T; print('points', len(x))

# ---- ground, 2 m
nx, nz = (X1 - X0) // C + 1, (Z1 - Z0) // C + 1; gx, gz = np.meshgrid(X0 + np.arange(nx) * C, Z0 + np.arange(nz) * C); q = (c == 2) & (x > X0 - .9) & (x < X1 + .9) & (z > Z0 - .9) & (z < Z1 + .9)
i = np.round((z[q] - Z0) / C).astype(int) * nx + np.round((x[q] - X0) / C).astype(int); s, n = np.bincount(i, y[q], nx * nz), np.bincount(i, minlength=nx * nz); have = n > 0; G = np.column_stack([gx.ravel(), gz.ravel()])
H = np.where(have, s / np.maximum(n, 1), np.nan); H[~have] = griddata(G[have], H[have], G[~have], 'linear'); bad = np.isnan(H); H[bad] = griddata(G[have], s[have] / n[have], G[bad], 'nearest'); F = gaussian_filter(H.reshape(nz, nx), .6)
N, W = u['north'], g['nx'] + u['east']; nzo = N + g['nz'] + so['south']; old = np.zeros((nzo, W)); cm = np.cumsum(np.frombuffer(base64.b64decode(u['h']), '<i2').astype('i8')) / 100      # the old map: outer.json, height.bin, south.json
old[:N] = cm[:N * W].reshape(N, W); old[N:N + g['nz'], g['nx']:] = cm[N * W:].reshape(g['nz'], u['east']); old[N:N + g['nz'], :g['nx']] = np.fromfile(D / 'height.bin', '<f4').reshape(g['nz'], g['nx']); old[N + g['nz']:] = (np.cumsum(np.frombuffer(base64.b64decode(so['h']), '<i2').astype('i8')) / 100).reshape(so['south'], W)
OZ0 = g['z0'] - N * C; ex, ez = np.where(gx < OX, OX, gx), np.where(gz > OZ, OZ, gz); both = (gx < OX) & (gz > OZ); a, b = OX - gx, gz - OZ; ex = np.where(gx < OX, OX, gx); ez = np.where((gz > OZ), OZ, gz)
at = lambda A, X, Z, x0, z0: A[((Z - z0) / C).astype(int), ((X - x0) / C).astype(int)]; O = at(old, np.maximum(ex, OX), ez, OX, OZ0); E = at(F, np.maximum(ex, X0), ez, X0, Z0); gap = O - E; far = np.hypot(np.clip(a, 0, None), np.clip(b, 0, None)); f = np.clip(1 - far / 12, 0, 1); f = f * f * (3 - 2 * f)
H = F + f * gap; inn = ~new(gx, gz) | (gx == OX) & (gz <= OZ) | (gz == OZ) & (gx >= OX); H[inn] = O[inn]
sm = (gx == OX) & (gz <= OZ) | (gz == OZ) & (gx >= OX); e = gap[sm]; print('worst at', [(int(gx[sm][i]), int(gz[sm][i]), round(float(e[i]), 2)) for i in np.argsort(-abs(e))[:8]]); print('seam, percentiles 0 5 50 95 100', np.percentile(e, [0, 5, 50, 95, 100]).round(2))
H = np.round(H * 50) / 50      # two centimetres
for x0, x1, z0, z1, cell in PARTS:      # where fine ground meets coarse ground its edge follows the coarse one
    if cell > 2: continue
    J, I = slice((z0 - Z0) // 2, (z1 - Z0) // 2 + 1), slice((x0 - X0) // 2, (x1 - X0) // 2 + 1)
    for v, X in ((x0, True), (x1, True), (z0, False), (z1, False)):
        if X and v in (OX, X0, X1) and v != OX or not X and v in (OZ, Z0) : continue
        if X and v == OX and z0 < OZ: continue
        k = H[J, (v - X0) // 2] if X else H[(v - Z0) // 2, I]; k[1:-1:2] = (k[:-2:2] + k[2::2]) / 2
flat_ = lambda r: [round(v * 10) for q in r for v in q]      # tenths of a metre, in a row
def ground(a, b):
    m, v = np.clip((np.asarray(a) - X0) / C, 0, nx - 1.001), np.clip((np.asarray(b) - Z0) / C, 0, nz - 1.001); i, j = m.astype(int), v.astype(int); m, v = m - i, v - j
    return (H[j, i] * (1 - m) + H[j, i + 1] * m) * (1 - v) + (H[j + 1, i] * (1 - m) + H[j + 1, i + 1] * m) * v
hag = y - ground(x, z)

# ---- bridges: the lie of the road as a polynomial of the third degree
decks = []; ondeck = np.zeros(len(x), bool)
for d in DECKS:
    q = Polygon(d); m = contains_xy(q.buffer(1), x, z); ondeck |= m; m &= np.isin(c, (2, 17)); cx, cz = q.centroid.coords[0]; k = np.flatnonzero(m); k = k[(y[k] > np.percentile(y[k], 50) - 1.6)]; T = lambda a, b: np.column_stack([a ** i * b ** j for i in range(4) for j in range(4 - i)]); X, Z = (x[k] - cx) / 30, (z[k] - cz) / 30
    co = np.linalg.lstsq(T(X, Z), y[k], rcond=None)[0]; r = y[k] - T(X, Z) @ co; k2 = np.abs(r) < .25; co = np.linalg.lstsq(T(X[k2], Z[k2]), y[k][k2], rcond=None)[0]; r = y[k][k2] - T(X[k2], Z[k2]) @ co; print('bridge', len(k), 'left out', int((~k2).sum()), 'spread', r.std().round(3), 'height', np.median(y[k]).round(2))
    decks.append(dict(pts=d, at=[round(cx, 2), round(cz, 2)], co=[round(float(v), 4) for v in co]))
ways = [Polygon(d) for d in DECKS]

# ---- streets, lots and buildings
WIDTH = dict(motorway=20, motorway_link=8, trunk=11, secondary=8, secondary_link=5, tertiary=8, unclassified=7.5, residential=7, service=5.5, footway=1.8, path=1.8, cycleway=2.5, steps=2.2, pedestrian=3); SHIFT = (.9, 1.1)
BY_HAND = {i for i in (1430806943, 1430806944, 1450633512, 1454388563, 1454388562, 1454388564, 1450633506, 1450633505, 1435030492, 1435030493, 1444466502, 1444466503, 1432701058, 1435030491, 1435030490, 1432701059, 1454388561, 1161123970, 1161123972)}      # Huntsville Landing: src/places/town/landing.js
known = {q['id'] for m in (w, u, so, uf) for k in ('buildings', 'roads', 'parking') for q in m.get(k, [])}; out = dict(buildings=[], roads=[], parking=[], rails=[], decks=decks); inb = ondeck.copy()
for e in json.loads(Path(sys.argv[1]).read_text())['elements']:
    t = e.get('tags', {})
    if e['type'] != 'way' or len(e.get('geometry', [])) < 2 or 'building:part' in t or t.get('area') == 'yes' or t.get('level') and t.get('highway') or t.get('indoor') or t.get('tunnel') in ('yes', 'building_passage'): continue
    r = np.array([[(a['lon'] - o['lon']) * MLON, -(a['lat'] - o['lat']) * MLAT] for a in e['geometry']])
    if not LineString(r).intersects(REGION) or e['id'] in known: continue
    item = dict(id=e['id']) | ({'name': t['name']} if t.get('name') else {})
    if t.get('railway') == 'rail':
        r = np.array(LineString(r + SHIFT).simplify(.15).intersection(REGION).coords) if LineString(r + SHIFT).simplify(.15).intersection(REGION).geom_type == 'LineString' else np.zeros((0, 2)); out['rails'] += [flat_(r)] if len(r) > 1 else []; continue
    if 'building' in t and len(r) > 3:
        q = Polygon(r).buffer(0); a, b, c1, d = q.bounds; k = np.flatnonzero((x > a - 6) & (x < c1 + 6) & (z > b - 6) & (z < d + 6)); hi, lo = k[(hag[k] > 2.5) & (nr[k] == 1)], k[c[k] == 2]; best = (0, 0, 0)
        if len(hi) > 50 and REGION.contains(q.buffer(3)):
            hi_, lo_ = hi[::max(1, len(hi) // 6000)], lo[::max(1, len(lo) // 6000)]; kh, kl = len(hi) / len(hi_), len(lo) / max(1, len(lo_))
            for dx in np.arange(-3, 3.01, .25):
                for dz in np.arange(-3, 3.01, .25):
                    Q = affinity.translate(q, dx, dz); prepare(Q); m = contains_xy(Q, x[hi_], z[hi_]).sum() * kh - contains_xy(Q, x[lo_], z[lo_]).sum() * kl
                    if m > best[0]: best = (m, dx, dz)
        lost = max(map(abs, best[1:])) > 2.4; dx, dz = best[1:] if best[0] and not lost else SHIFT; q = affinity.translate(q, dx, dz); inb |= contains_xy(q.buffer(2), x, z)
        if e['id'] in BY_HAND or not REGION.contains(q) or q.area < 15: continue
        base = float(ground(*np.array(q.exterior.coords).T).min()); roof = k[contains_xy(q.buffer(-1), x[k], z[k])]; roof = roof[(hag[roof] > 2.5) & (nr[roof] == 1)]; ok = len(roof) > 50
        if not ok: print('no roof in the scan', e['id'], t.get('name')); continue
        h = float(np.percentile(y[roof], 60)) - base; out['buildings'].append(item | dict(pts=[[round(float(m), 1), round(float(n), 1)] for m, n in q.exterior.coords], h=round(h, 2), top=round(float(np.percentile(y[roof], 99)) - base, 2), base=round(base, 2)))
    else:
        r = [[round(float(a + SHIFT[0]), 1), round(float(b + SHIFT[1]), 1)] for a, b in r]; k = t.get('highway')
        if k in WIDTH:
            L = int(t['lanes']) if t.get('lanes', '').isdigit() else 0; one = t.get('oneway') == 'yes' and k not in ('footway', 'path', 'steps'); W_ = WIDTH[k]
            if L and k not in ('service', 'motorway'): W_ = max(W_ if L < 2 else 0, L * 3.6 + .8)
            elif k in ('secondary', 'tertiary') or k == 'unclassified' and one: W_, L = (7.8, 2) if one else (18.8, 5)      # Old Madison Pike has five lanes all along: aerial picture
            off = {5: 5.4, 4: 5.4, 3: 3.6}.get(L) if not one else 1.8 if (L or 2) > 1 and k in ('secondary', 'tertiary', 'unclassified') else None
            out['roads'].append(item | dict(pts=flat_(r), kind={'path': 'footway', 'pedestrian': 'footway', 'secondary_link': 'unclassified', 'tertiary': 'unclassified'}.get(k, k), w=round(W_, 1)) | ({'one': True} if one else {}) | ({'off': off} if off else {}) | ({'mid': True} if L in (3, 5) and not one else {}) | ({'bridge': True} if t.get('bridge') == 'yes' and any(d.intersects(LineString(r)) for d in ways) else {}))
        elif t.get('amenity') == 'parking' and len(r) > 3: out['parking'].append(item | dict(pts=r))
# ---- houses nobody has drawn: even roofs in the scan, as rectangles with a ridge
cw, ch = (X1 - X0) * 2, (Z1 - Z0) * 2; one = (nr == 1) & (c != 17) & ~inb; a, b = np.floor((x[one] - X0) * 2).astype(int), np.floor((z[one] - Z0) * 2).astype(int); k = (a >= 0) & (a < cw) & (b >= 0) & (b < ch); hi = np.full((ch, cw), -9.); lo = np.full((ch, cw), 99.); np.maximum.at(hi, (b[k], a[k]), hag[one][k]); np.minimum.at(lo, (b[k], a[k]), hag[one][k])
flat = (hi > 2.1) & (hi < 9) & (hi - lo < .7); rough = maximum_filter(hi, 3) - minimum_filter(np.where(hi > 0, hi, 9), 3); roof = binary_opening(flat & (rough < 1.6), iterations=2); l, n = label(binary_closing(roof, iterations=2)); homes = []
for j, sl in enumerate(find_objects(l), 1):
    v, h_ = np.nonzero(l[sl] == j)
    if len(v) < 130 or len(v) > 2400: continue
    X, Z = X0 + (h_ + sl[1].start + .5) / 2, Z0 + (v + sl[0].start + .5) / 2; r = MultiPoint(np.column_stack([X, Z])).minimum_rotated_rectangle
    if len(v) / 4 / r.area < .68 or not REGION.contains(r) or any(r.intersects(d) for d in ways): continue
    q = np.array(r.exterior.coords)[:4]; e1, e2 = q[1] - q[0], q[2] - q[1]
    if np.hypot(*e1) < np.hypot(*e2): e1, e2 = e2, e1
    L, B = np.hypot(*e1), np.hypot(*e2); cx, cz = r.centroid.coords[0]
    if B < 5 or L > 60 or L / B > 5: continue
    V = hi[v + sl[0].start, h_ + sl[1].start]; t = np.abs((X - cx) * -e1[1] / L + (Z - cz) * e1[0] / L) / (B / 2); eave, ridge = np.median(V[t > .75]) if (t > .75).any() else V.min(), np.percentile(V[t < .2], 60) if (t < .2).any() else V.max()
    if eave < 2.1: continue
    homes.append([round(cx, 1), round(cz, 1), round(L + .6, 1), round(B + .6, 1), round(math.atan2(e1[1], e1[0]), 3), round(float(eave), 1), round(float(max(ridge, eave)), 1)]); inb |= contains_xy(r.buffer(1.5), x, z)
out['homes'] = homes; print('houses from the scan', len(homes))

# ---- trees
v = (hag > 2.5) & (hag < 35) & ~inb & (c != 17); a, b = np.floor(x[v] - X0).astype(int), np.floor(z[v] - Z0).astype(int); cw, ch = X1 - X0, Z1 - Z0; k = (a >= 0) & (a < cw) & (b >= 0) & (b < ch)
M, cnt, mul = (np.zeros((ch, cw)) for _ in range(3)); np.maximum.at(M, (b[k], a[k]), hag[v][k]); np.add.at(cnt, (b[k], a[k]), 1); np.add.at(mul, (b[k], a[k]), nr[v][k] > 1); T = gaussian_filter(M, 1.); soft = gaussian_filter(mul, 1.5) / np.maximum(gaussian_filter(cnt, 1.5), .01); peak = (T == maximum_filter(T, 7)) & (T > 2.6) & (gaussian_filter(cnt, 1.5) > 1.) & (soft > .22); trees = []
full = [r | dict(pts=[[r['pts'][i] / 10, r['pts'][i + 1] / 10] for i in range(0, len(r['pts']), 2)]) for r in out['roads']]; R_ = full + [r for r in w['roads'] + so['roads'] if any(pt[0] < OX or pt[1] > OZ for pt in r['pts'])]; hard = unary_union([LineString(r['pts']).buffer(r['w'] / 2 + .8) for r in R_ if r['kind'] not in ('footway', 'cycleway', 'steps')] + [LineString(r['pts']).buffer(r['w'] / 2 + .5) for r in R_ if r['kind'] in ('footway', 'cycleway', 'steps')] + ways); prepare(hard); main = [LineString(r['pts']) for r in R_ if r['kind'] in ('secondary', 'motorway')]; prev = [t for t in w['trees'] + so['trees'] if t[0] < OX + 9 or t[1] > OZ - 9]; grid = {}
for t in prev: grid.setdefault((int(t[0] // 8), int(t[1] // 8)), []).append(t)
APT = box(-1480, 780, -1325, 1056)
for r, q in sorted(zip(*np.nonzero(peak)), key=lambda a: -T[a]):
    X, Z = X0 + q + .5, Z0 + r + .5
    if not new(X, Z) or hard.contains(Point(X, Z)): continue
    h = float(M[max(r - 1, 0):r + 2, max(q - 1, 0):q + 2].max()); size = (T[max(r - 6, 0):r + 7, max(q - 6, 0):q + 7] > h * .45).sum(); R = min(max(math.sqrt(size / math.pi), 1.2), h * .5); d = min(l.distance(Point(X, Z)) for l in main)
    near = 3 if APT.contains(Point(X, Z)) else 6.2 if h > 9 else 5.4
    if d < 8 or (d < 15 and R < h * .22) or R < h * .13 or any(math.hypot(X - t[0], Z - t[1]) < near for i in (-1, 0, 1) for j in (-1, 0, 1) for t in grid.get((int(X // 8) + i, int(Z // 8) + j), [])): continue
    t = [round(float(X), 1), round(float(Z), 1), round(h, 1), round(R, 1)]; trees.append(t); grid.setdefault((int(X // 8), int(Z // 8)), []).append(t)

# ---- what the ground is made of, .4 m to a dot, as in build_ufc.py
E_ = .4; sw, sh = round((X1 - X0) / E_), round((Z1 - Z0) / E_); q = (c == 2) & (nr == 1); a, b = np.floor((x[q] - X0) / E_).astype(int), np.floor((z[q] - Z0) / E_).astype(int); k = (a >= 0) & (a < sw) & (b >= 0) & (b < sh)
i = b[k] * sw + a[k]; s, n = (np.bincount(i, v, sw * sh).reshape(sh, sw) for v in (np.minimum(refl[q][k], 1300), np.ones(len(i)))); s, n = gaussian_filter(s, .8), gaussian_filter(n, .8); V = s / np.maximum(n, 1e-6); seen = n > .7
def clean(m, size): l, k = label(m); return np.isin(l, np.flatnonzero(np.bincount(l.ravel(), minlength=k + 1)[1:] >= size) + 1)
black = clean(binary_opening(seen & (V < 560), iterations=1), 60); pale = clean(binary_opening(seen & (V >= 560) & (V < 905), iterations=1), 60)
im = Image.new('L', (sw, sh)); dr = ImageDraw.Draw(im); px = lambda r: [((m - X0) / E_, (n - Z0) / E_) for m, n in r]; foot = ('footway', 'cycleway', 'steps'); allr = full + w['roads'] + so['roads']
for r in out['parking']: dr.polygon(px(r['pts']), fill=1)
for kinds, v in ((True, 2), (False, 1)):
    for r in allr:
        if (r['kind'] in foot) == kinds and not r.get('bridge') and any(X0 - 50 < m < X1 + 50 and Z0 - 50 < n < Z1 + 50 for m, n in r['pts']): dr.line(px(r['pts']), fill=v, width=max(1, round(r['w'] / E_)), joint='curve')
mapped = np.asarray(im); dist = {v: distance_transform_edt(mapped != v) * E_ for v in (1, 2)}; near = lambda v, m: dist[v] < m
KIND = np.zeros((sh, sw), 'u1'); KIND[binary_closing(pale & (near(2, 2.2) | near(1, 9)), iterations=3) & ~(seen & (V > 960))] = 2; KIND[black & (near(1, 16) | near(2, 1.5))] = 1; KIND[~seen] = mapped[~seen]; KIND[(mapped == 1) & near(1, .1) & (distance_transform_edt(mapped == 1) * E_ > .8) & (V < 980)] = 1
gone = Image.new('L', (sw, sh)); dr = ImageDraw.Draw(gone); [dr.polygon(px(r['pts']), fill=1) for r in out['buildings']]; KIND[np.asarray(gone) > 0] = 0
lost = (mapped == 2) & (KIND == 0) & (distance_transform_edt(KIND != 2) * E_ > 1.1); KIND[binary_closing(lost | (KIND == 2), iterations=3) & (mapped == 2) & (KIND == 0)] = 2
for v, e in ((2, 1.7), (1, 1.2)):
    m = gaussian_filter((KIND == v).astype('f4'), e) > .47; KIND[(KIND == v) & ~m] = 0; KIND[m & (KIND == 0) & (np.asarray(gone) == 0)] = v
for v in (1, 2): KIND[(KIND == v) & ~clean(KIND == v, 140)] = 0
print('asphalt', round(float((KIND == 1).mean()), 3), 'concrete', round(float((KIND == 2).mean()), 3)); Image.fromarray(np.array([[[90, 110, 60]], [[70, 70, 74]], [[205, 198, 180]]], 'u1')[KIND, 0]).save(Path(sys.argv[2]).parent / 'kind.png')
# ---- clean outlines from it: streets as their centre lines with their widths and rounded corners, lots simplified and smoothed with their islands, walks as lines
FOOT = ('footway', 'cycleway', 'steps'); AREA = box(X0 - 6, Z0 - 6, X1 + 6, Z1 + 6)
def parts_of(a): return [q for q in getattr(a, 'geoms', [a]) if q.geom_type == 'Polygon' and not q.is_empty]
def disk(m, r): return distance_transform_edt(~m) * E_ <= r      # wider by r
def core(m, r): return distance_transform_edt(m) * E_ > r      # narrower by r
def outline(m):      # the dots of a picture as polygons
    runs = []
    for j in range(m.shape[0]):
        e = np.flatnonzero(np.diff(np.concatenate([[0], m[j].astype('i1'), [0]]))); runs += [box(X0 + a * E_, Z0 + j * E_, X0 + b * E_, Z0 + (j + 1) * E_) for a, b in zip(e[::2], e[1::2])]
    return unary_union(runs)
round_ = lambda a, r: a.buffer(-r, quad_segs=4).buffer(2 * r, quad_segs=4).buffer(-r, quad_segs=4)
def fill_(a, size, wide): return unary_union([Polygon(q.exterior, [h for h in q.interiors if Polygon(h).area >= size and not Polygon(h).buffer(-wide).is_empty]) for q in parts_of(a)])
here = [r for r in allr if LineString(r['pts']).intersects(AREA)]; line_ = lambda r, e=0: LineString(r['pts']).buffer(r['w'] / 2 + e, cap_style='flat' if r['kind'] not in FOOT else 'round', quad_segs=5)
cars = [r for r in here if r['kind'] not in FOOT and not r.get('bridge')]; streets = unary_union([line_(r) for r in cars] + [Point(r['pts'][e]).buffer(r['w'] / 2, quad_segs=5) for r in cars for e in (0, -1)])
corners = streets.buffer(5, quad_segs=5).buffer(-5, quad_segs=5).difference(streets.buffer(.01)); streets = unary_union([streets, streets.buffer(1).buffer(-1)] + [q.buffer(.05) for q in parts_of(corners) if q.area < 70])      # curves where streets meet, but no filling of medians
tracks = unary_union([LineString([(r[i] / 10, r[i + 1] / 10) for i in range(0, len(r), 2)]).buffer(5) for r in out['rails']]); roofs = unary_union([Polygon(b['pts']).buffer(0) for b in out['buildings']])
im = Image.new('L', (sw, sh)); dr = ImageDraw.Draw(im); [dr.polygon([((m - X0) / E_, (n - Z0) / E_) for m, n in r['pts']], fill=1) for r in out['parking']]
m = (KIND == 1); m = disk(core(core(disk(m, 1.9), 1.9), 2.3), 2.3); l, k = label(m); m = np.isin(l, np.flatnonzero(np.bincount(l.ravel())[1:] > 130 / E_ ** 2) + 1)
lots = unary_union([outline(m).difference(unary_union([Polygon(a) for a in CLEAR] + [tracks])), *[Polygon(a) for a in LOTS]]); lots = round_(lots.simplify(1.5), 1.6)
verge = unary_union([line_(r, 4.5) for r in cars if r['kind'] != 'service'])
def even(q):      # what parked cars hid along the edges: dents in the outer edge and tips of the large lawns inside go, away from the streets; islands stay as they are
    big = [h for h in map(Polygon, q.interiors) if h.area > 300]; isles = unary_union([h for h in map(Polygon, q.interiors) if h.area <= 300]); lawn = unary_union([h.buffer(-3.2, quad_segs=3).buffer(3.2, quad_segs=3).intersection(h) for h in big])
    full_ = Polygon(q.exterior).buffer(4, quad_segs=3).buffer(-4, quad_segs=3).difference(unary_union([lawn, isles])); return unary_union([q, full_.difference(q).difference(unary_union([verge, *[Polygon(a) for a in CLEAR]])).buffer(.05)])
lots = unary_union([even(q) for q in parts_of(lots)]).simplify(.3); more = lots.difference(streets).buffer(-2, quad_segs=3).buffer(2.05, quad_segs=3); lots = unary_union([q.buffer(.4) for q in parts_of(more) if q.area > 110] + [lots.intersection(unary_union([line_(r, 7) for r in cars if r['kind'] not in ('service', 'residential')]))])      # no bumps along narrow drives; turn lanes beside the wide streets stay
black_ = unary_union([streets, lots]); black_ = black_.buffer(1.1, quad_segs=3).buffer(-1.1, quad_segs=3); black_ = fill_(black_, 13, .85).difference(unary_union([roofs.buffer(-.2), *[Polygon(q).buffer(-3.4) for q in DECKS], *[LineString(a).buffer(b, cap_style='round', quad_segs=3) for b, a in ISLES]]))
rows_ = unary_union([box(-1300, 1235, -1020, 1385), box(-870, 1195, -620, 1345), box(-1465, 1040, -1262, 1200)]); beds = black_.difference(unary_union([streets.buffer(1.9), rows_])); prepare(beds); black_ = black_.difference(unary_union([Point(t[0], t[1]).buffer(1.5, quad_segs=3) for t in trees if beds.contains(Point(t[0], t[1]))]).buffer(.7, quad_segs=3).buffer(-.7, quad_segs=3))      # trees in a lot stand in beds
black_ = unary_union([q for q in parts_of(black_.intersection(AREA)) if q.area > 40]).simplify(.12)
m = (KIND == 2); m = disk(core(m, 2), 2); near_ = streets.buffer(9); plazas = [q for q in parts_of(round_(outline(m).simplify(.9), .9)) if q.area > 60 and q.bounds[0] > -1240 and q.intersection(near_).area < q.area * .3]
walks = unary_union([line_(r) for r in here if r['kind'] in FOOT and not r.get('bridge')] + plazas); walks = walks.buffer(1.2, quad_segs=4).buffer(-1.2, quad_segs=4); walks = fill_(walks, 4, .5).difference(black_.buffer(-1)).intersection(AREA).simplify(.1); walks = unary_union([q for q in parts_of(walks) if q.area > 5])
def ring(r):      # tenths of a metre: the first corner, then the steps from one to the next
    q = np.round(np.array(r.coords)[:-1] * 10).astype(int); return np.concatenate([q[:1], np.diff(q, axis=0)]).ravel().tolist()
pave = [[[ring(r) for r in (q.exterior, *q.interiors)] for q in parts_of(a)] for a in (black_, walks)]
was = len(trees); prepare(black_); trees = [t for t in trees if not black_.contains(Point(t[0], t[1]).buffer(.4))]; print('trees that stood on asphalt', was - len(trees)); out['pave'] = pave
def packed(K):      # steps of two centimetres from what the three neighbours before it make likely, low and high bytes apart, squeezed
    k = np.round(K * 50).astype('i4'); a = np.zeros((k.shape[0] + 1, k.shape[1] + 1), 'i4'); a[1:, 1:] = k; r = (a[1:, 1:] - a[1:, :-1] - a[:-1, 1:] + a[:-1, :-1]).ravel(); r = (r << 1) ^ (r >> 31); assert r.max() < 65536
    return base64.b64encode(zlib.compress((r & 255).astype('u1').tobytes() + (r >> 8).astype('u1').tobytes(), 9)).decode()
out['trees'] = [round(v * 10) for t in trees for v in t]; out['parts'] = []
for x0, x1, z0, z1, cell in PARTS:
    st = cell // 2; K = H[(z0 - Z0) // 2:(z1 - Z0) // 2 + 1:st, (x0 - X0) // 2:(x1 - X0) // 2 + 1:st]; t = dict(x0=x0, z0=z0, nx=K.shape[1], nz=K.shape[0], cell=cell, h=packed(K)); out['parts'].append(t); print('part', x0, x1, z0, z1, cell, 'heights', K.min().round(2), K.max().round(2), 'bytes', len(t['h']))
(D / 'west.json').write_text(json.dumps(out, separators=(',', ':'))); print({k: len(v) for k, v in out.items()}, {k: len(json.dumps(v, separators=(',', ':'))) for k, v in out.items()}, 'bytes', (D / 'west.json').stat().st_size)
for b in out['buildings']: print(b['id'], b.get('name'), 'base', b['base'], 'h', b['h'], 'top', b['top'], [round(v) for v in Polygon(b['pts']).bounds])
