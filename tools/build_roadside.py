"""The buildings along University Drive, the cars parked beside them and the lines of their bays, added to public/data/midcity.json. Run it after tools/build_midcity.py, which writes that file anew.
Roofs and cars from the USGS 2024 lidar (public domain). The numbers of the houses are piece.roof; src/places/midcity/roadsidelooks.js says what each looks like.

  uv run --with numpy --with scipy --with shapely python3 -I tools/build_roadside.py points.npy      # x, z, y above baseElevation, class, returns, intensity
"""
import json, math, random, sys
from pathlib import Path
import numpy as np
from scipy.ndimage import binary_closing, binary_erosion, binary_fill_holes, binary_opening, distance_transform_edt, gaussian_filter, label
from shapely import contains_xy, prepare
from shapely.geometry import LineString, MultiPoint, Point, Polygon, box
from shapely.ops import nearest_points, unary_union

F = Path(__file__).resolve().parent.parent / 'public/data/midcity.json'; data = json.loads(F.read_text()); P = np.load(sys.argv[1], mmap_mode='r'); X, Z = np.asarray(P[:, 0]), np.asarray(P[:, 1]); random.seed(4)
# pieces of the scan: from, to, margin, which roofs. They are numbered in the order they turn up, so keep to these limits and to the points up to them, even where the ground of build_midcity.py reaches further
PIECES = [((380, 900, -1410, -1210), 20, [2, 3, 9, 13, 21, 22, 26, 28, 32, 35, 61]), ((20, 380, -1410, -1210), 20, [3, 4, 19, 20, 21, 22, 23, 25, 26]), ((-400, 20, -1500, -1230), 20, [6, 11, 12, 19, 23]), ((-820, -400, -1650, -1350), 20, [4, 6, 16, 18, 27, 38, 42, 45, 50, 52, 57, 59, 72, 78]),
          ((-1240, -820, -1780, -1480), 20, [1, 2, 10, 12, 18, 19, 24, 37, 39, 43, 52, 54, 55, 57, 61, 64, 65, 66, 69]), ((-1690, -1240, -1940, -1650), 20, [1, 2, 5, 26, 31, 32, 33, 36, 38, 40, 44, 48]), ((-2020, -1690, -2030, -1780), 20, [8, 19, 20, 21, 22]), None, ((-2060, -1690, -2088, -1990), 0, [1, 5])]
drive = unary_union([LineString(r['pts']) for r in data['roads'] if 'University Drive' in r.get('name', '')])

def outline(M, x0, z0):
    """A roof of dots .5 m wide as an outline of right angles."""
    M = np.pad(binary_fill_holes(M), 8); jj, ii = np.nonzero(M); q = np.column_stack([ii, jj]).astype(float); J = q + np.random.default_rng(1).uniform(-.5, .5, q.shape); best = (0, 0)
    for a in range(90):      # the angle at which its shadow has the sharpest edges
        t = math.radians(a); u = J[:, 0] * math.cos(t) + J[:, 1] * math.sin(t); v = -J[:, 0] * math.sin(t) + J[:, 1] * math.cos(t); best = max(best, (sum((np.diff(np.bincount((w - w.min()).astype(int))) ** 2).sum() for w in (u, v)), a))
    t = math.radians(best[1]); C, S = math.cos(t), math.sin(t); cx, cy = q.mean(0); u, v = (q[:, 0] - cx) * C + (q[:, 1] - cy) * S, -(q[:, 0] - cx) * S + (q[:, 1] - cy) * C; u0, v0 = u.min() - 4, v.min() - 4
    yy, xx = np.mgrid[:int(v.max() - v0) + 6, :int(u.max() - u0) + 6]; U, V = xx + u0, yy + v0; K = M[np.round(cy + U * S + V * C).astype(int).clip(0, M.shape[0] - 1), np.round(cx + U * C - V * S).astype(int).clip(0, M.shape[1] - 1)]
    k = np.ones((7, 7)); K = binary_opening(binary_closing(np.pad(K, 8), k), k); L, n = label(K); K = L == np.bincount(L.ravel())[1:].argmax() + 1
    R = unary_union([box(a, j, b, j + 1) for j in range(K.shape[0]) for a, b in zip(*[np.flatnonzero(np.diff(np.pad(K[j].astype(int), 1)) == w) for w in (1, -1)])]).buffer(0); r = list(R.exterior.simplify(2.6).coords)[:-1]; E = []
    for a, b in zip(r, r[1:] + r[:1]):
        dx, dy = b[0] - a[0], b[1] - a[1]; flat = abs(dx) > abs(dy); E.append([flat, (a[1] + b[1]) / 2 if flat else (a[0] + b[0]) / 2, math.hypot(dx, dy)])
    go = True
    while go and len(E) > 4:      # join sides that run the same way, then leave out steps under 2.5 m
        go = False
        for i in range(len(E)):
            j = (i + 1) % len(E)
            if E[i][0] == E[j][0]: w = E[i][2] + E[j][2]; E[i] = [E[i][0], (E[i][1] * E[i][2] + E[j][1] * E[j][2]) / w, w]; E.pop(j); go = True; break
        else:
            i = min(range(len(E)), key=lambda i: E[i][2])
            if E[i][2] < 5: E.pop(i); go = True
    f = lambda a, b: (x0 + (cx + (a - 8.5 + u0) * C - (b - 8.5 + v0) * S - 7.5) * .5, z0 + (cy + (a - 8.5 + u0) * S + (b - 8.5 + v0) * C - 7.5) * .5)
    return [f(a[1] if b[0] else b[1], b[1] if b[0] else a[1]) for a, b in zip(E[-1:] + E[:-1], E)]

houses, grounds = [], []
for n, piece in enumerate(PIECES):
    if not piece: grounds.append(None); continue
    (a, b, c, d), m, ids = piece; a, b, c, d = a - m, b + m, c - m, d + m; k = np.flatnonzero((X > a) & (X < b) & (Z > c) & (Z < d)); x, z, y, cl, nr, _ = np.asarray(P[k]).astype('f8').T; W, H = int((b - a) / .5), int((d - c) / .5); i, j = ((x - a) / .5).astype(int).clip(0, W - 1), ((z - c) / .5).astype(int).clip(0, H - 1); t = j * W + i
    g = cl == 2; s, cn = np.bincount(t[g], y[g], W * H), np.bincount(t[g], minlength=W * H); have = (cn > 0).reshape(H, W); G = np.where(have, (s / np.maximum(cn, 1)).reshape(H, W), 0); G = gaussian_filter(G[tuple(distance_transform_edt(~have, return_distances=False, return_indices=True))], 2); grounds.append((a, c, G))
    hag = y - G[j, i]; R = (hag > 2.3) & (cl != 2) & (nr == 1); r = np.bincount(t[R], minlength=W * H).reshape(H, W); top = np.full(W * H, -1.); np.maximum.at(top, t[R], hag[R]); top = top.reshape(H, W); M = binary_opening(binary_closing(r > 0, np.ones((3, 3))), np.ones((5, 5))); L, _ = label(M)
    for q in ids:
        m = L == q; jj, ii = np.nonzero(m); pts = outline(m, a, c); S = Polygon(pts)
        if not S.is_valid: print('crossed', n, q); continue
        cx, cz = a + ii.mean() * .5, c + jj.mean() * .5; hi = top[binary_erosion(m, iterations=5) & (top > 0)]; hi = hi if len(hi) > 20 else top[m & (top > 0)]; e = nearest_points(drive, Point(cx, cz))[0]; f = lambda v: round(float(v), 2)
        houses.append(dict(id=f'{n}.{q}', c=[f(cx), f(cz)], area=round(S.area), ground=f(np.median(G[m])), h=[f(v) for v in np.percentile(hi, [10, 50, 90])], road=[f(e.x), f(e.y)], pts=[[f(u), f(v)] for u, v in pts]))
# built after the scan
houses.append(dict(id='orly', c=[352, -1396], area=690, ground=next(float(np.median(G[int((-1400 - c) / .5):int((-1380 - c) / .5), int((345 - a) / .5):int((360 - a) / .5)])) for a, c, G in grounds[1:2]), h=[5, 5.2, 5.4], road=[352, -1312], pts=[[340.5, -1411], [340.5, -1381], [363.5, -1381], [363.5, -1411]]))

# cars: low lumps of the right size that do not stand on a street or a lane
walls = unary_union([Polygon(h['pts']).buffer(.8) for h in houses]); prepare(walls); street = unary_union([LineString(r['pts']).buffer(r['w'] / 2 + .3) for r in data['roads'] if r['kind'] not in ('footway', 'service')]); prepare(street); lane = unary_union([LineString(r['pts']).buffer(1.2) for r in data['roads'] if r['kind'] == 'service']); prepare(lane); cars, e = [], .25
for n, piece in enumerate(PIECES[:7]):
    (a, b, c, d), *_ = piece; b = min(b, 740); d = min(d, -1790) if n == 6 else d; a0, c0, G = grounds[n]; k = np.flatnonzero((X > a) & (X < b) & (Z > c) & (Z < d)); x, z, y, cl, *_ = np.asarray(P[k]).astype('f8').T; h = y - G[((z - c0) / .5).astype(int).clip(0, G.shape[0] - 1), ((x - a0) / .5).astype(int).clip(0, G.shape[1] - 1)]
    w, H = int((b - a) / e), int((d - c) / e); t = ((z - c) / e).astype(int).clip(0, H - 1) * w + ((x - a) / e).astype(int).clip(0, w - 1); hi = np.zeros(w * H); np.maximum.at(hi, t, np.where(cl != 2, h, 0)); hi = hi.reshape(H, w); m = (h > .55) & (h < 2.6) & (cl != 2) & ~contains_xy(walls, x, z) & ~contains_xy(street, x, z)
    M = (np.bincount(t[m], minlength=w * H).reshape(H, w) > 0) & (hi <= 3.2); M = binary_closing(np.pad(M, 3), np.ones((3, 3)))[3:-3, 3:-3]; L, _ = label(M); jj, uu = np.nonzero(M); l = L[jj, uu]; o = np.argsort(l); jj, uu, l = jj[o], uu[o], l[o]
    for q in np.split(np.arange(len(l)), np.flatnonzero(np.diff(l)) + 1):
        if not 3.2 < len(q) * e * e < 17: continue
        r = MultiPoint(np.column_stack([a + (uu[q] + .5) * e, c + (jj[q] + .5) * e])).minimum_rotated_rectangle
        if r.geom_type != 'Polygon': continue
        p = list(r.exterior.coords); l1, l2 = math.dist(p[0], p[1]) + e, math.dist(p[1], p[2]) + e; lg, wd = max(l1, l2), min(l1, l2); cx, cz = r.centroid.x, r.centroid.y
        if not (3.3 < lg < 6.6 and 1.45 < wd < 2.7) or len(q) * e * e / (lg * wd) < .62 or contains_xy(lane, cx, cz) or cx < -1690 and cz > -1900: continue      # those of the district are in src/places/midcity/midcitystreets.js
        u, v = (p[0], p[1]) if l1 >= l2 else (p[1], p[2]); cars.append([cx, cz, math.atan2(v[0] - u[0], v[1] - u[1]) % math.pi, lg, float(hi[jj[q], uu[q]].max())])
# Chick-fil-A was closed on the day of the scan: its rows as they stand on the picture from the air
rows = [((-790.2, -1508.6), (-768.6, -1502.4), 9, 0), ((-800.2, -1488.6), (-810.2, -1460.5), 11, 0)]
for (ax, az), (bx, bz), n, _ in rows:
    H = math.atan2(bx - ax, bz - az) + math.pi / 2
    for i in range(n):
        if random.random() < .88: cars.append([ax + (bx - ax) * i / (n - 1), az + (bz - az) * i / (n - 1), H % math.pi, random.choice([4.5, 4.7, 4.9, 5.5]), random.choice([1.45, 1.7, 1.75, 1.9])])
# Cars at the dealers that the scan missed, by the picture from the air: rows from, to, how many
MORE = [(-1436.9, -1794.9, -1426.4, -1791.2, 5), (-1418.6, -1788.4, -1416, -1787.5, 2), (-1405.5, -1783.8, -1395, -1780, 5), (-1384.5, -1776.3, -1371.5, -1771.7, 6), (-1363.6, -1768.9, -1361, -1768, 2), (-1428.2, -1805, -1391, -1792, 15), (-1383.1, -1789.2, -1369.8, -1784.6, 6),
        (-1431.3, -1853, -1428.4, -1853, 2), (-1415.4, -1853, -1409.6, -1853, 3), (-1403.6, -1853, -1387.3, -1853, 7), (-1381.5, -1852.5, -1375.6, -1852.5, 3), (-1367.2, -1804.7, -1355, -1800.5, 5), (-1489.6, -1816.4, -1488.66, -1816.06, 1)]
for ax, az, bx, bz, n in MORE:
    H = (math.atan2(bx - ax, bz - az) + math.pi / 2) % math.pi; cars += [[ax + (bx - ax) * i / max(1, n - 1), az + (bz - az) * i / max(1, n - 1), H, random.choice([4.5, 4.7, 4.9, 5.7]), random.choice([1.45, 1.5, 1.75, 1.9])] for i in range(n)]
# lumps that are no cars: a small tree at Mavis
WRONG = [(-890.1, -1621)]; cars = [c for c in cars if all(math.dist(c[:2], w) > 1.5 for w in WRONG)]
# rows: cars side by side, looking the same way or against each other. Gaps in the rows of the car dealers were cars too low or too close for the scan: filled. Lines between all of them.
DEALERS = [box(-800, -1665, -590, -1520), box(-1545, -1945, -1270, -1800)]; left, bays, extra = set(range(len(cars))), [], []
while left:
    row = [left.pop()]; grow = True
    while grow:
        grow = False
        for i in list(left):
            for j in row:
                dx, dz = cars[i][0] - cars[j][0], cars[i][1] - cars[j][1]; H = cars[j][2]; s, t = dx * math.sin(H) + dz * math.cos(H), dx * math.cos(H) - dz * math.sin(H); turn = abs((cars[i][2] - H + math.pi / 2) % math.pi - math.pi / 2)
                if abs(s) < 1.3 and 1.9 < abs(t) < 12.5 and turn < .16: row.append(i); left.discard(i); grow = True; break
    if len(row) < 2: continue
    v = [cars[i] for i in row]; H = np.median([q[2] if abs(q[2] - v[0][2]) < 1.5 else q[2] - math.copysign(math.pi, q[2] - v[0][2]) for q in v]); ax, az, sx, sz = math.sin(H), math.cos(H), math.cos(H), -math.sin(H); v.sort(key=lambda q: q[0] * sx + q[1] * sz); face = random.random() < .5
    for q in v: q[2] = H + (math.pi if face != (random.random() < .12) else 0) + random.uniform(-.02, .02)
    gap = [math.dist(p[:2], q[:2]) for p, q in zip(v, v[1:])]; step = float(np.clip(np.median([g / max(1, round(g / 2.75)) for g in gap]), 2.5, 3.1)); marks = [(-.5, v[0])]
    for p, q in zip(v, v[1:]):
        n = max(1, round(math.dist(p[:2], q[:2]) / step)); at = lambda t: (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
        for i in range(n): m = at((i + .5) / n); bays.append([m[0] - ax * 2.5, m[1] - az * 2.5, m[0] + ax * 2.5, m[1] + az * 2.5])
        for i in range(1, n):
            m = at(i / n)
            if any(D.contains(Point(m)) for D in DEALERS) and not contains_xy(lane, *m) and all(math.dist(m, w[:2]) > 2.3 for w in cars + extra): extra.append([*m, p[2], 4.7, random.choice([1.45, 1.7, 1.8, 1.9])])
    for q, s in ((v[0], -1), (v[-1], 1)): m = (q[0] + sx * step / 2 * s, q[1] + sz * step / 2 * s); bays.append([m[0] - ax * 2.5, m[1] - az * 2.5, m[0] + ax * 2.5, m[1] + az * 2.5])
part = lambda x: 1 + min(6, int((740 - x) // 360)); data['houses'] = houses; data['cars'] = [[round(a, 2), round(b, 2), round(h, 3), round(l, 1), round(t, 2), part(a)] for a, b, h, l, t in cars + extra]; data['bays'] = [[round(v, 2) for v in q] for q in bays]
F.write_text(json.dumps(data, separators=(',', ':'))); print('houses', len(houses), 'cars', len(cars), '+', len(extra), 'lines', len(bays), 'bytes', F.stat().st_size)
