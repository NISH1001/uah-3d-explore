"""University Drive from the shops at Summer Crossing west to the MidCity District, and the district itself: ground, paving, streets, ponds and trees.
Seven grounds along the road and four for the district, all with a point every 2 m; the first shares its edge with the ground of tools/build_east.py.
Ground, paving and trees from the USGS 2024 lidar (public domain), streets and outlines from OpenStreetMap (ODbL). The other files are only read.

  uv run --with numpy --with scipy --with pillow --with shapely python3 -I tools/build_midcity.py osm.json rel.json points.npy
      # osm: Overpass answer (ways, out geom); rel: the same for relations and ponds; points: x, z, y above baseElevation, class, returns, intensity (AL_19Co_1_B24)
"""
import base64, gzip, io, json, math, multiprocessing, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.interpolate import griddata
from scipy.ndimage import binary_closing, binary_opening, distance_transform_edt, gaussian_filter, label, maximum_filter
from shapely import contains_xy, prepare
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent; D = ROOT / 'public/data'; C = 2
w, u, so, uf, ea, we = (json.loads((D / f).read_text()) for f in ('world.json', 'outer.json', 'south.json', 'ufc.json', 'east.json', 'west.json')); o = w['origin']
p = math.radians(o['lat']); MLAT = 111132.92 - 559.82 * math.cos(2 * p) + 1.175 * math.cos(4 * p); MLON = 111412.84 * math.cos(p) - 93.5 * math.cos(3 * p); SHIFT = (.9, 1.1)
RECTS = [(380, 740, -1460, -1210), (20, 380, -1460, -1210), (-380, 20, -1500, -1230), (-820, -380, -1690, -1300), (-1240, -820, -1820, -1440), (-1690, -1240, -1980, -1650),
         (-2020, -1690, -2110, -1580), (-2350, -2020, -2030, -1580), (-2020, -1690, -1580, -1130), (-2350, -2020, -1580, -1130)]
P = np.load(sys.argv[3], mmap_mode='r')
xy = lambda a: ((a['lon'] - o['lon']) * MLON + SHIFT[0], -(a['lat'] - o['lat']) * MLAT + SHIFT[1])

# Floors one walks on: outline and the spot whose height the floor takes (before the front door). src/places/midcity/midcityshops.js stands on these.
FLOORS = json.loads((ROOT / 'tools/midcity_floors.json').read_text())
WIDTH = dict(trunk=12.4, trunk_link=5.5, primary=11, secondary=11, tertiary=9, unclassified=8.6, residential=7.4, service=5.6, footway=1.8, path=1.8)
known = {q['id'] for m in (w, u, so, uf, ea, we) for q in m.get('roads', [])}; REGION = unary_union([box(a, c, b, d) for a, b, c, d in RECTS]); out = dict(roads=[], trees=[], water=[], parts=[], floors={}, lots=[])
raw = {e['id']: e for f in sys.argv[1:3] for e in json.loads(Path(f).read_text())['elements'] if e['type'] == 'way' and len(e.get('geometry', [])) > 1}; houses = []
for e in raw.values():
    t = e.get('tags', {}); r = [xy(a) for a in e['geometry'] if a]; L = LineString(r)
    if not L.intersects(REGION): continue
    if 'building' in t and len(r) > 3: houses.append(Polygon(r)); continue
    if t.get('amenity') == 'parking' and len(r) > 3: out['lots'].append(dict(pts=[[round(a, 1), round(b, 1)] for a, b in r])); continue
    k = t.get('highway')
    if k not in WIDTH or e['id'] in known: continue
    if k == 'footway' and not L.intersects(box(-2350, -2030, -1690, -1130)): continue
    kind = {'path': 'footway', 'tertiary': 'unclassified', 'trunk': 'secondary', 'primary': 'secondary', 'trunk_link': 'unclassified'}.get(k, k); q = L.intersection(REGION)
    for i, g in enumerate(getattr(q, 'geoms', [q])):
        if g.geom_type != 'LineString' or g.length < 2: continue
        lanes = int(t.get('lanes', 0) or 0); W = lanes * 3.7 + 1.2 if k == 'trunk' and lanes else WIDTH[k]
        out['roads'].append(dict(id=e['id'] if not i else -e['id'] * 10 - i, kind=kind, w=round(W, 1), pts=[[round(a, 2), round(b, 2)] for a, b in g.coords]) | ({'name': t['name']} if t.get('name') else {}) | ({'one': True} if t.get('oneway') == 'yes' and k != 'footway' else {}) | ({'lanes': lanes} if lanes else {}) | ({'bridge': True} if t.get('bridge') else {}))
print('roads', len(out['roads']), 'lots', len(out['lots']), 'bridges', [(r.get('name'), r['pts']) for r in out['roads'] if r.get('bridge')])
# Two ponds, level: heights by hand from the banks in the scan
for id_, in ((1014427446,), (1347696834,)):
    r = [xy(a) for a in raw[id_]['geometry']]; out['water'].append(dict(id=id_, pts=[[round(a, 2), round(b, 2)] for a, b in r]))

east = {}
for q in ea['parts']:
    d = np.frombuffer(gzip.decompress(base64.b64decode(q['z'])), '<i2').reshape(q['nz'], q['nx']).astype('i8'); east[(q['x0'], q['z0'])] = np.cumsum(np.cumsum(d, 1), 0) / 100
E1 = east[(740, -1352)]
def tree_search(x, z, h, a, b, c, d, hard, trees):
    W, H = b - a, d - c; M = np.zeros((H, W)); cnt = np.zeros((H, W)); i, j = (x - a).astype(int).clip(0, W - 1), (z - c).astype(int).clip(0, H - 1); np.maximum.at(M, (j, i), h); np.add.at(cnt, (j, i), 1)
    T = gaussian_filter(M, 1.); peak = (T == maximum_filter(T, 5)) & (T > 2.6) & (gaussian_filter(cnt, 1.5) > 1.); n = 0
    for r, q in sorted(zip(*np.nonzero(peak)), key=lambda k: -T[k]):
        X, Z = a + q + .5, c + r + .5
        if hard.contains(Point(X, Z)): continue
        top = float(M[max(r - 1, 0):r + 2, max(q - 1, 0):q + 2].max()); size = (T[max(r - 6, 0):r + 7, max(q - 6, 0):q + 7] > top * .45).sum(); R = min(max(math.sqrt(size / math.pi), 1.), top * .5)
        if R < top * .13 or top > 32 or min((math.hypot(X - t[0], Z - t[1]) for t in trees[-900:]), default=99) < max(3.4, R * .85): continue
        R = min(R, WALLS.distance(Point(X, Z)) + .3)      # crowns end at the walls
        if R < 1.2: continue
        trees.append([round(X, 1), round(Z, 1), round(top, 1), round(R, 1)]); n += 1
    return n
for e in json.loads(Path(sys.argv[2]).read_text())['elements']:      # the big blocks of flats, with their courtyards
    if e['type'] != 'relation' or 'building' not in e.get('tags', {}): continue
    ring = lambda k: [Polygon([xy(a) for a in m['geometry']]).buffer(0) for m in e['members'] if m.get('role') == k and len(m.get('geometry', [])) > 3]; houses.append(unary_union(ring('outer')).difference(unary_union(ring('inner'))))
WALLS = unary_union([h.buffer(0) for h in houses] + [Polygon(f['pts']) for f in FLOORS]); cars = [r for r in out['roads'] if r['kind'] != 'footway']; hard = unary_union([LineString(r['pts']).buffer(r['w'] / 2 + .4) for r in cars] + [h.buffer(1.5) for h in houses] + [Polygon(f['pts']).buffer(1.5) for f in FLOORS]); prepare(hard)
NET = Polygon([(-2352, -1850), (-2225, -1850), (-2225, -1600), (-2352, -1600)]); hard = hard.union(NET); prepare(hard)      # the nets of the driving range are no trees
# The grounds do not depend on each other: four at a time, in two rounds, since the floors have to be known before the second.
def measure(rect):
    a, b, c, d = rect; floors = {}
    m = 12; x, z = P[:, 0], P[:, 1]; k = np.flatnonzero((x > a - m) & (x < b + m) & (z > c - m) & (z < d + m)); Q = np.asarray(P[k]).astype('f8'); x, z, y, cl, nr, ii = Q.T; nx, nz = (b - a) // C + 1, (d - c) // C + 1; pad = 6; NX, NZ = nx + 2 * pad, nz + 2 * pad; X0, Z0 = a - pad * C, c - pad * C
    g = cl == 2; i = np.round((z[g] - Z0) / C).astype(int).clip(0, NZ - 1) * NX + np.round((x[g] - X0) / C).astype(int).clip(0, NX - 1); s, n = np.bincount(i, y[g], NX * NZ), np.bincount(i, minlength=NX * NZ); have = n > 0
    gx, gz = np.meshgrid(X0 + np.arange(NX) * C, Z0 + np.arange(NZ) * C); G = np.column_stack([gx.ravel(), gz.ravel()]); H = griddata(G[have], s[have] / n[have], G, 'linear'); bad = np.isnan(H); H[bad] = griddata(G[have], s[have] / n[have], G[bad], 'nearest'); F = gaussian_filter(H.reshape(NZ, NX), .6)
    fx, fz = np.clip((x - X0) / C, 0, NX - 1.001), np.clip((z - Z0) / C, 0, NZ - 1.001); I, J = fx.astype(int), fz.astype(int); m1, m2 = fx - I, fz - J; hag = y - ((F[J, I] * (1 - m1) + F[J, I + 1] * m1) * (1 - m2) + (F[J + 1, I] * (1 - m1) + F[J + 1, I + 1] * m1) * m2)
    F = F[pad:-pad, pad:-pad].copy(); gx, gz = gx[pad:-pad, pad:-pad], gz[pad:-pad, pad:-pad]
    if b == 740:      # the edge shared with the ground to the east; the difference fades out over 16 m
        gap = np.array([E1[(zz + 1352) // 2, 0] - F[(zz - c) // 2, -1] if -1352 <= zz <= -910 else np.nan for zz in range(c, d + 1, 2)]); ok = ~np.isnan(gap); gap = np.interp(np.arange(len(gap)), np.flatnonzero(ok), gap[ok]); f = np.clip(1 - (740 - gx) / 16, 0, 1); F += (f * f * (3 - 2 * f)) * gap[:, None]; print('seam', np.abs(gap).max().round(2))
    for fl in FLOORS:      # even ground under each floor, fading into the land around it over 5 m
        X, Z = fl['at']
        if a <= X < b and c <= Z < d:
            r = np.hypot(x - X, z - Z); k2 = next(k for k in (g & (r < R) for R in (1.6, 3, 5, 9, 12)) if k.sum() > 3); floors[fl['name']] = round(float(np.median(y[k2])) + fl.get('up', .05), 2)
    return F, gx, gz, Q, hag, floors
def surface(job):
    (a, b, c, d), (F, gx, gz, Q, hag), floors, water = job; trees = []; x, z, y, cl, nr, ii = Q.T; nz, nx = F.shape
    for fl in FLOORS:
        q = Polygon(fl['pts'])
        if not q.buffer(6).intersects(box(a, c, b, d)): continue
        lev = floors[fl['name']] - .12; q = q.buffer(1.2, join_style=2); prepare(q); near = [(j, i) for j, i in zip(*np.nonzero((gx > q.bounds[0] - 6) & (gx < q.bounds[2] + 6) & (gz > q.bounds[1] - 6) & (gz < q.bounds[3] + 6)))]
        for j, i in near: t = max(0, 1 - q.distance(Point(gx[j, i], gz[j, i])) / 5); F[j, i] += (lev - F[j, i]) * t * t * (3 - 2 * t)
    for q in water:
        W = Polygon(q['pts']); prepare(W); m = contains_xy(W.buffer(1), gx, gz)
        if m.any(): F[m] = np.minimum(F[m], q['y'] - 1.1)
    # what the ground is made of, .4 m to a dot, by how bright it comes back
    e = .4; sw, sh = round((b - a) / e), round((d - c) / e); k = (cl == 2) & (x > a) & (x < b) & (z > c) & (z < d); i = ((z[k] - c) / e).astype(int).clip(0, sh - 1) * sw + ((x[k] - a) / e).astype(int).clip(0, sw - 1); s = gaussian_filter(np.bincount(i, np.minimum(ii[k], 1300), sw * sh).reshape(sh, sw), 1.); n = gaussian_filter(np.bincount(i, minlength=sw * sh).reshape(sh, sw).astype(float), 1.); V = s / np.maximum(n, 1e-6); seen = n > .25
    clean = lambda m, size: (lambda l: np.isin(l[0], np.flatnonzero(np.bincount(l[0].ravel(), minlength=l[1] + 1)[1:] >= size) + 1))(label(m)); px = lambda r: [((m - a) / e, (n - c) / e) for m, n in r]
    dirt = Image.new('L', (sw, sh)); dr = ImageDraw.Draw(dirt)
    for r in ([(-2230, -1430), (-1905, -1415), (-1905, -1335), (-2230, -1345)], [(-2015, -1705), (-1892, -1705), (-1892, -1620), (-1930, -1665), (-2015, -1665)], [(-2030, -1826), (-1962, -1812), (-1975, -1782), (-2035, -1800)], [(-1812, -1690), (-1715, -1665), (-1715, -1626), (-1815, -1626)], [(-2215, -1560), (-2140, -1575), (-2155, -1420), (-2225, -1420)], [(-2345, -1535), (-2235, -1535), (-2235, -1330), (-2345, -1330)]): dr.polygon(px(r), fill=1)
    dirt = np.asarray(dirt) > 0; black = clean(binary_opening(seen & (V < 545) & ~dirt), 80); pale = clean(binary_opening(seen & (V >= 560) & (V < 850) & ~dirt), 70)
    im = Image.new('L', (sw, sh)); dr = ImageDraw.Draw(im); [dr.polygon(px(l['pts']), fill=1) for l in out['lots']]
    for foot in (True, False):
        for r in out['roads']:
            if (r['kind'] == 'footway') == foot: dr.line(px(r['pts']), fill=2 if foot else 1, width=max(2, round(r['w'] / e)), joint='curve')
    mapped = np.asarray(im); near = lambda v, m: distance_transform_edt(mapped != v) * e < m; KIND = np.zeros((sh, sw), 'u1'); KIND[pale & (near(2, 3.5) | near(1, 9))] = 2; KIND[black & near(1, 30)] = 1; KIND[~seen] = mapped[~seen]; KIND[(mapped == 2) & (KIND == 0)] = 2
    m = binary_closing(np.pad(KIND == 1, 4), np.hypot(*np.mgrid[-3:4, -3:4]) <= 3.2)[4:-4, 4:-4] & (KIND == 0); KIND[m] = 1
    im = Image.new('L', (sw, sh)); dr = ImageDraw.Draw(im); [dr.line(px(r['pts']), fill=1, width=round((r['w'] - .4) / e), joint='curve') for r in cars if r['kind'] != 'service' and not r.get('bridge')]; [dr.line(px(r['pts']), fill=1, width=round(4.8 / e)) for r in cars if r['kind'] == 'service']; KIND[np.asarray(im) > 0] = 1
    for v, q in ((2, 1.3), (1, 1.2)): m = gaussian_filter((KIND == v).astype('f4'), q) > .47; KIND[(KIND == v) & ~m] = 0; KIND[m & (KIND == 0)] = v
    im = Image.fromarray(KIND); dr = ImageDraw.Draw(im); [dr.polygon(px(f['pts']), fill=2) for f in FLOORS]; [dr.polygon(px(h.exterior.coords), fill=2) for h in houses if h.area > 60 and h.centroid.x > -2350 and h.centroid.x < -1690]; KIND = np.array(im)
    k = (hag > 2.5) & (hag < 34) & (cl != 6) & (cl != 17) & (cl != 2) & (x > a) & (x < b) & (z > c) & (z < d); n = tree_search(x[k], z[k], hag[k], a, b, c, d, hard, trees)
    m = Image.fromarray(KIND, 'P'); m.putpalette([0, 0, 0, 255, 0, 0, 0, 255, 0]); f = io.BytesIO(); m.save(f, 'PNG', optimize=True, bits=2); print((a, b, c, d), 'heights', F.min().round(1), F.max().round(1), 'asphalt', (KIND == 1).mean().round(2), 'pale', (KIND == 2).mean().round(2), 'trees', n, flush=True)
    return F, f.getvalue(), trees
with ProcessPoolExecutor(4, mp_context=multiprocessing.get_context('fork')) as pool:
    first = list(pool.map(measure, RECTS)); [out['floors'].update(q[5]) for q in first]
    for q in out['water']:      # as high as the lowest of its banks
        W = Polygon(q['pts']).buffer(4); L = np.concatenate([F[contains_xy(W, gx, gz)] for F, gx, gz, *_ in first]); q['y'] = round(float(np.percentile(L, 8)), 2)
    second = list(pool.map(surface, [(r, q[:5], out['floors'], out['water']) for r, q in zip(RECTS, first)]))
heights = {r: q for r, q in zip(RECTS, second)}; out['trees'] = [t for q in second for t in q[2] if not (-1963 < t[0] < -1924 and -1352 < t[1] < -1330)]      # the frame of the pavilion is no tree
# neighbours share the heights along their common edges
near = {}
for (a, b, c, d), (F, *_) in heights.items():
    for j in range(F.shape[0]):
        for i in (range(F.shape[1]) if j in (0, F.shape[0] - 1) else (0, F.shape[1] - 1)): near.setdefault((a + i * 2, c + j * 2), []).append(F[j, i])
for (a, b, c, d), (F, png, _) in heights.items():
    for j in range(F.shape[0]):
        for i in (range(F.shape[1]) if j in (0, F.shape[0] - 1) else (0, F.shape[1] - 1)):
            if a + i * 2 != 740: F[j, i] = np.mean(near[(a + i * 2, c + j * 2)])
    cm = np.round(F * 100).astype('i4'); q = np.diff(np.diff(cm, axis=0, prepend=0), axis=1, prepend=0); assert np.abs(q).max() < 32768
    out['parts'].append(dict(x0=a, z0=c, nx=F.shape[1], nz=F.shape[0], z=base64.b64encode(gzip.compress(q.astype('<i2').tobytes(), 9, mtime=0)).decode(), ground=base64.b64encode(png).decode()))
SHELLS = {1485267939: 'bank', 568363827: 'steak', 568364034: 'fifth', 290400188: 'peaks', 568364633: 'inn'}; X, Z, CL = (np.asarray(P[:, k]) for k in (0, 1, 3)); k = np.flatnonzero((X < -1700) & (Z < -1780) & (X > -2280)); X, Z, Y, CL = X[k], Z[k], np.asarray(P[k, 2]), CL[k]; out['shells'] = []
for i, n in SHELLS.items():
    r = [xy(a) for a in raw[i]['geometry']]; q = Polygon(r); a, b, c, d = q.bounds; m = (X > a) & (X < c) & (Z > b) & (Z < d); m[m] = contains_xy(q.buffer(-.6), X[m], Z[m]); e = q.buffer(4); a, b, c, d = e.bounds; g = (CL == 2) & (X > a) & (X < c) & (Z > b) & (Z < d); out['shells'].append(dict(name=n, base=round(float(np.percentile(Y[g], 20)), 2), top=round(float(np.percentile(Y[m & (CL != 2)], 70)), 2), pts=[[round(a, 2), round(b, 2)] for a, b in r[:-1]]))
print([(q['name'], q['base'], q['top']) for q in out['shells']]); missing = [f['name'] for f in FLOORS if f['name'] not in out['floors']]; print('floors', out['floors'], 'missing', missing, 'water', [q.get('y') for q in out['water']], 'trees', len(out['trees']))
del out['lots']; (D / 'midcity.json').write_text(json.dumps(out, separators=(',', ':'))); print('bytes', (D / 'midcity.json').stat().st_size)
