"""The roads from Huntsville Landing to MidCity: Wynn Drive between Technology Drive and University Drive (wynnway), and Old Madison Pike with Research Park Boulevard, Highway 255 (parkway): ground, paving, side streets, houses and trees. Grounds with a point every 2 m.
They share their edges with the grounds of tools/build_west.py (z 300) and tools/build_midcity.py (z -1440 and x -820), which are only read.
Ground, paving, heights and trees from the USGS 2024 lidar (public domain), streets and outlines from OpenStreetMap (ODbL). The lanes are in src/places/highway/wynnway.js and src/places/highway/parkway.js.

  uv run --with numpy --with scipy --with pillow --with shapely python3 -I tools/build_wynnway.py osm.json points.npy [wynnway or parkway]
      # osm: Overpass answer (ways, out geom); points: x, z, y above baseElevation, class, returns, intensity (AL_19Co_1_B24)
"""
import base64, gzip, io, json, math, multiprocessing, sys, zlib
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
maps = {f: json.loads((D / f'{f}.json').read_text()) for f in ('world', 'outer', 'south', 'ufc', 'east', 'west', 'midcity')}; o = maps['world']['origin']
p = math.radians(o['lat']); MLAT = 111132.92 - 559.82 * math.cos(2 * p) + 1.175 * math.cos(4 * p); MLON = 111412.84 * math.cos(p) - 93.5 * math.cos(3 * p)
xy = lambda a: ((a['lon'] - o['lon']) * MLON + .9, -(a['lat'] - o['lat']) * MLAT + 1.1)
AREA = sys.argv[3] if len(sys.argv) > 3 else 'wynnway'
RECTS = dict(wynnway=[(-1200, -840, 0, 300), (-1240, -940, -400, 0), (-1240, -940, -700, -400), (-1180, -880, -1060, -700), (-1080, -820, -1440, -1060)],
    parkway=[(-1900, -1558, 980, 1240), (-2260, -1900, 980, 1240), (-2560, -2260, 880, 1240), (-2540, -2300, 600, 880), (-2520, -2320, 250, 600), (-2500, -2300, -100, 250), (-2490, -2280, -450, -100), (-2480, -2170, -800, -450), (-2480, -2140, -1130, -800), (-2480, -2350, -1580, -1130), (-2480, -2350, -2030, -1580),
        (-2680, -2480, -2030, -1880), (-2680, -2350, -2210, -2030), (-2350, -2020, -2190, -2030), (-2660, -2560, 1080, 1240), (-2660, -2440, 1240, 1300)])[AREA]      # the last five: where University Drive passes beneath 255, and the loop by which one leaves 255 for the Pike)[AREA]
# which edges of which grounds lie beside one that is there already: side, and where
SEAMS = dict(wynnway=dict(z0=-1440, z1=300, x1=-820), parkway=dict(z0=-1130, z1=-2030, x1=(-1558, -2350, -2020)))[AREA]
SEAMS = {k: v if isinstance(v, tuple) else (v,) for k, v in SEAMS.items()}
REGION = unary_union([box(a, c, b, d) for a, b, c, d in RECTS]); P = np.load(sys.argv[2], mmap_mode='r')
WIDTH = dict(motorway=11.6, trunk=12.3, motorway_link=6.6, trunk_link=6.6, secondary_link=6, secondary=14, tertiary=18, unclassified=8.6, residential=7.4, service=5.6, footway=1.8, path=1.8)
MINE = {7803072, 1059385546, 399500130, 399500132, 399500129, 399500128, 56221711}; known = {q['id'] for m in maps.values() for q in m.get('roads', [])}; out = dict(roads=[], trees=[], parts=[], buildings=[]); drawn, lots, houses = [], [], []
for e in json.loads(Path(sys.argv[1]).read_text())['elements']:
    if e['type'] != 'way' or len(e.get('geometry', [])) < 2: continue
    t = e.get('tags', {}); r = [xy(a) for a in e['geometry']]; L = LineString(r)
    if not L.intersects(REGION): continue
    if 'building' in t and len(r) > 3: houses.append((e['id'], Polygon(r).buffer(0))); continue
    if t.get('amenity') == 'parking' and len(r) > 3: lots.append(r); continue
    k = t.get('highway')
    if k not in WIDTH: continue
    kind = {'path': 'footway', 'tertiary': 'unclassified', 'trunk': 'secondary'}.get(k, k); wynn = t.get('name') == 'Wynn Drive Northwest' or k == 'motorway' or e['id'] in MINE; q = L.intersection(REGION)
    for i, g in enumerate(getattr(q, 'geoms', [q])):
        if g.geom_type != 'LineString' or g.length < 2: continue
        W = WIDTH[k] if t.get('name') != 'Wynn Drive Northwest' else 10; drawn.append(dict(kind=kind, w=W, pts=list(g.coords), deck=bool(t.get('bridge'))))
        if (e['id'] in known and k != 'trunk') or wynn: continue      # those one drives on come from src/places/highway/wynnway.js and src/places/highway/parkway.js
        # University Drive (trunk), which MidCity has up to its edge, goes on here under a number of its own: its lanes are in src/places/midcity/midcitystreets.js
        out['roads'].append(dict(id=-e['id'] * 10 - i - 5 if e['id'] in known else e['id'] if not i else -e['id'] * 10 - i, kind=kind, w=W, pts=[[round(a, 2), round(b, 2)] for a, b in g.coords]) | ({'name': t['name']} if t.get('name') else {}) | ({'one': True} if t.get('oneway') == 'yes' and k != 'footway' else {}) | ({'lanes': int(t.get('lanes', 3))} if k == 'trunk' else {}))

# heights of the neighbours
def west(q): b = zlib.decompress(base64.b64decode(q['h'])); n = q['nx'] * q['nz']; b = np.frombuffer(b, 'u1').astype('i4'); v = b[:n] | b[n:2 * n] << 8; d = (v >> 1) ^ -(v & 1); return np.cumsum(np.cumsum(d.reshape(q['nz'], q['nx']), 1), 0) / 50
def middle(q): return np.cumsum(np.cumsum(np.frombuffer(gzip.decompress(base64.b64decode(q['z'])), '<i2').reshape(q['nz'], q['nx']).astype('i8'), 1), 0) / 100
NEXT = [(q['x0'], q['z0'], q.get('cell', 2), H) for f, u in (('west', west), ('midcity', middle)) for q in maps[f]['parts'] for H in [u(q)]]
def beside(x, z):
    for a, c, s, H in NEXT:
        u, v = (x - a) / s, (z - c) / s
        if 0 <= u <= H.shape[1] - 1 and 0 <= v <= H.shape[0] - 1: i, j = min(int(u), H.shape[1] - 2), min(int(v), H.shape[0] - 2); m, n = u - i, v - j; return (H[j, i] * (1 - m) + H[j, i + 1] * m) * (1 - n) + (H[j + 1, i] * (1 - m) + H[j + 1, i + 1] * m) * n
WALLS = unary_union([h for _, h in houses]); hard = unary_union([LineString(r['pts']).buffer(r['w'] / 2 + .4) for r in drawn if r['kind'] != 'footway'] + [h.buffer(1.5) for _, h in houses]); prepare(hard)
def tree_search(x, z, h, a, b, c, d):
    trees = []; W, H = b - a, d - c; M = np.zeros((H, W)); cnt = np.zeros((H, W)); i, j = (x - a).astype(int).clip(0, W - 1), (z - c).astype(int).clip(0, H - 1); np.maximum.at(M, (j, i), h); np.add.at(cnt, (j, i), 1)
    T = gaussian_filter(M, 1.); peak = (T == maximum_filter(T, 5)) & (T > 2.6) & (gaussian_filter(cnt, 1.5) > 1.)
    for r, q in sorted(zip(*np.nonzero(peak)), key=lambda k: -T[k]):
        X, Z = a + q + .5, c + r + .5
        if hard.contains(Point(X, Z)): continue
        top = float(M[max(r - 1, 0):r + 2, max(q - 1, 0):q + 2].max()); size = (T[max(r - 6, 0):r + 7, max(q - 6, 0):q + 7] > top * .45).sum(); R = min(max(math.sqrt(size / math.pi), 1.), top * .5)
        if R < top * .13 or top > 32 or min((math.hypot(X - t[0], Z - t[1]) for t in trees), default=99) < max(3.6, R * .9): continue
        R = min(R, WALLS.distance(Point(X, Z)) + .3)
        if R >= 1.2: trees.append([round(X, 1), round(Z, 1), round(top, 1), round(R, 1)])
    return trees
def ground(rect):
    a, b, c, d = rect; m = 12; x, z = P[:, 0], P[:, 1]; k = np.flatnonzero((x > a - m) & (x < b + m) & (z > c - m) & (z < d + m)); x, z, y, cl, nr, ii = np.asarray(P[k]).astype('f8').T; nx, nz = (b - a) // C + 1, (d - c) // C + 1; pad = 6; NX, NZ = nx + 2 * pad, nz + 2 * pad; X0, Z0 = a - pad * C, c - pad * C
    g = cl == 2; i = np.round((z[g] - Z0) / C).astype(int).clip(0, NZ - 1) * NX + np.round((x[g] - X0) / C).astype(int).clip(0, NX - 1); s, n = np.bincount(i, y[g], NX * NZ), np.bincount(i, minlength=NX * NZ); have = n > 0
    gx, gz = np.meshgrid(X0 + np.arange(NX) * C, Z0 + np.arange(NZ) * C); G = np.column_stack([gx.ravel(), gz.ravel()]); H = griddata(G[have], s[have] / n[have], G, 'linear'); bad = np.isnan(H); H[bad] = griddata(G[have], s[have] / n[have], G[bad], 'nearest'); F = gaussian_filter(H.reshape(NZ, NX), .6)
    fx, fz = np.clip((x - X0) / C, 0, NX - 1.001), np.clip((z - Z0) / C, 0, NZ - 1.001); I, J = fx.astype(int), fz.astype(int); m1, m2 = fx - I, fz - J; hag = y - ((F[J, I] * (1 - m1) + F[J, I + 1] * m1) * (1 - m2) + (F[J + 1, I] * (1 - m1) + F[J + 1, I + 1] * m1) * m2)
    F = F[pad:-pad, pad:-pad].copy(); gx, gz = gx[pad:-pad, pad:-pad], gz[pad:-pad, pad:-pad]; tops = {}
    for id_, h in houses:
        if not (a <= h.centroid.x < b and c <= h.centroid.y < d): continue
        q = h.buffer(-1.5); q = h if q.is_empty else q; prepare(q); u = contains_xy(q, x, z) & (hag > 2); v = contains_xy(h.buffer(3), gx, gz)
        if u.sum() > 20 and v.any(): tops[id_] = (round(float(np.median(F[v])), 2), round(float(np.percentile(hag[u], 60)), 2))
    # what the ground is made of, .4 m to a dot, by how bright it comes back; as in tools/build_midcity.py
    e = .4; sw, sh = round((b - a) / e), round((d - c) / e); k = (cl == 2) & (x > a) & (x < b) & (z > c) & (z < d); i = ((z[k] - c) / e).astype(int).clip(0, sh - 1) * sw + ((x[k] - a) / e).astype(int).clip(0, sw - 1); s = gaussian_filter(np.bincount(i, np.minimum(ii[k], 1300), sw * sh).reshape(sh, sw), 1.); n = gaussian_filter(np.bincount(i, minlength=sw * sh).reshape(sh, sw).astype(float), 1.); V = s / np.maximum(n, 1e-6); seen = n > .25
    clean = lambda m, size: (lambda l: np.isin(l[0], np.flatnonzero(np.bincount(l[0].ravel(), minlength=l[1] + 1)[1:] >= size) + 1))(label(m)); px = lambda r: [((m - a) / e, (n - c) / e) for m, n in r]
    black = clean(binary_opening(seen & (V < 545)), 80); pale = clean(binary_opening(seen & (V >= 560) & (V < 850)), 70); im = Image.new('L', (sw, sh)); dr = ImageDraw.Draw(im); [dr.polygon(px(l), fill=1) for l in lots]
    for foot in (True, False):
        for r in drawn:
            if (r['kind'] == 'footway') == foot: dr.line(px(r['pts']), fill=2 if foot else 1, width=max(2, round(r['w'] / e)), joint='curve')
    mapped = np.asarray(im); near = lambda v, m: distance_transform_edt(mapped != v) * e < m; KIND = np.zeros((sh, sw), 'u1'); KIND[pale & (near(2, 3.5) | near(1, 5))] = 2; KIND[black & near(1, 14)] = 1; KIND[~seen] = mapped[~seen]; KIND[(mapped == 2) & (KIND == 0)] = 2
    m = binary_closing(np.pad(KIND == 1, 4), np.hypot(*np.mgrid[-3:4, -3:4]) <= 3.2)[4:-4, 4:-4] & (KIND == 0); KIND[m] = 1
    im = Image.new('L', (sw, sh)); dr = ImageDraw.Draw(im); [dr.line(px(r['pts']), fill=1, width=round(({'service': 4.8}.get(r['kind'], r['w'] - .4)) / e), joint='curve') for r in drawn if r['kind'] != 'footway']; KIND[np.asarray(im) > 0] = 1
    for v, q in ((2, 1.3), (1, 1.2)): m = gaussian_filter((KIND == v).astype('f4'), q) > .47; KIND[(KIND == v) & ~m] = 0; KIND[m & (KIND == 0)] = v
    im = Image.fromarray(KIND); dr = ImageDraw.Draw(im); [dr.polygon(px(g.exterior.coords), fill=2) for id_, h in houses if id_ in tops for g in getattr(h, 'geoms', [h])]; KIND = np.array(im)
    k = (hag > 2.5) & (hag < 34) & (cl != 6) & (cl != 17) & (cl != 2) & (x > a) & (x < b) & (z > c) & (z < d); trees = tree_search(x[k], z[k], hag[k], a, b, c, d)
    m = Image.fromarray(KIND, 'P'); m.putpalette([0, 0, 0, 255, 0, 0, 0, 255, 0]); f = io.BytesIO(); m.save(f, 'PNG', optimize=True, bits=2); print(rect, 'heights', F.min().round(1), F.max().round(1), 'asphalt', (KIND == 1).mean().round(2), 'pale', (KIND == 2).mean().round(2), 'trees', len(trees), 'houses', len(tops), flush=True)
    return F, f.getvalue(), trees, tops
with ProcessPoolExecutor(3, mp_context=multiprocessing.get_context('fork')) as pool: done = dict(zip(RECTS, pool.map(ground, RECTS)))
out['trees'] = [t for q in done.values() for t in q[2]]; tops = {k: v for q in done.values() for k, v in q[3].items()}
for id_, h in houses:
    if id_ in tops and h.geom_type == 'Polygon' and h.area > 40 and REGION.buffer(-3).contains(h): out['buildings'].append(dict(id=id_, pts=[[round(a, 2), round(b, 2)] for a, b in h.exterior.coords], base=tops[id_][0], h=max(3.2, tops[id_][1])))
# the edge shared with the grounds that are there already, where the difference fades out over 20 m; then those of these five among each other
for (a, b, c, d), (F, *_) in done.items():
    nz, nx = F.shape
    for side, n in (('z0', nx), ('z1', nx), ('x1', nz)):
        if {'z0': c, 'z1': d, 'x1': b}[side] not in SEAMS.get(side, ()): continue
        gap = np.array([(lambda y, here: np.nan if y is None else y - here)(*{'z0': lambda i: (beside(a + i * 2, c), F[0, i]), 'z1': lambda i: (beside(a + i * 2, d), F[-1, i]), 'x1': lambda i: (beside(b, c + i * 2) if AREA != 'wynnway' or c + i * 2 <= -1300 else None, F[i, -1])}[side](i)) for i in range(n)], float); ok = ~np.isnan(gap)
        if not ok.any(): continue
        print('seam', (a, c), side, 'largest step', np.nanmax(np.abs(gap)).round(2)); far = np.interp(np.arange(n), np.flatnonzero(ok), gap[ok]); dist = np.abs(np.arange(n)[:, None] - np.flatnonzero(ok)).min(1) * 2; far *= np.clip(1 - dist / 20, 0, 1)
        k = np.arange(nz if side != 'x1' else nx) * 2; f = np.clip(1 - (k if side == 'z0' else k[::-1]) / 20, 0, 1); f = f * f * (3 - 2 * f); F += f[:, None] * far[None] if side != 'x1' else far[:, None] * f[None]
near = {}
for (a, b, c, d), (F, *_) in done.items():
    for j in range(F.shape[0]):
        for i in (range(F.shape[1]) if j in (0, F.shape[0] - 1) else (0, F.shape[1] - 1)): near.setdefault((a + i * 2, c + j * 2), []).append((F, j, i))
for (x, z), l in near.items():
    y = beside(x, z) if z in SEAMS.get('z0', ()) + SEAMS.get('z1', ()) or x in SEAMS.get('x1', ()) else None; y = np.mean([F[j, i] for F, j, i in l]) if y is None else y
    for F, j, i in l: F[j, i] = y
for (a, b, c, d), (F, png, *_) in done.items():
    q = np.diff(np.diff(np.round(F * 100).astype('i4'), axis=0, prepend=0), axis=1, prepend=0); assert np.abs(q).max() < 32768
    out['parts'].append(dict(x0=a, z0=c, nx=F.shape[1], nz=F.shape[0], z=base64.b64encode(gzip.compress(q.astype('<i2').tobytes(), 9, mtime=0)).decode(), ground=base64.b64encode(png).decode()))
f = D / f'{AREA}.json'; f.write_text(json.dumps(out, separators=(',', ':'))); print('roads', len(out['roads']), 'buildings', len(out['buildings']), 'trees', len(out['trees']), 'bytes', f.stat().st_size)
