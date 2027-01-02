"""The town east and north-east of campus: Holmes Avenue past Nexus on Holmes, the streets of houses round Henderson Road, Summer Crossing and the shops up to
University Drive. Two grounds beside the ones before (tools/build_ufc.py): x 810 to 1236 for z -910 to -130, and x 740 to 1236 for z -1352 to -910.
Ground, roofs, paving and trees from the USGS lidar (public domain), outlines and streets from OpenStreetMap (ODbL). The other files are only read.

  python -I tools/build_east.py osm.json south.laz north.laz [work.npz]     # an Overpass answer (way, out geom) and tiles 16S_ED_3342 and 3343 of AL_19County_B24
"""
import base64, gzip, io, json, math, sys
from pathlib import Path
import numpy as np
from scipy.interpolate import griddata
from PIL import Image, ImageDraw
from scipy.ndimage import binary_closing, binary_opening, distance_transform_edt, gaussian_filter, label, maximum_filter, uniform_filter, find_objects
from shapely import contains_xy, affinity, prepare
from shapely.geometry import LineString, Point, Polygon, box, MultiPoint
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent; D = ROOT / 'public/data'
w, u, so, uf = (json.loads((D / f).read_text()) for f in ('world.json', 'outer.json', 'south.json', 'ufc.json')); g, o = w['grid'], w['origin']; C = 2
X0, X1, Z0, Z1, XS, ZS = 740, 1236, -1352, -130, 810, -910; nx, nz = (X1 - X0) // C + 1, (Z1 - Z0) // C + 1      # XS, ZS: where the ground before it ends
REGION = unary_union([box(XS, ZS, X1, Z1), box(X0, Z0, X1, ZS)]); new = lambda x, z: (x >= X0) & (x <= X1) & (z >= Z0) & (z <= Z1) & ((x > XS) | (z < ZS)); LAND = unary_union([REGION, box(784, -490, XS, -320)])
p = math.radians(o['lat']); MLAT = 111132.92 - 559.82 * math.cos(2 * p) + 1.175 * math.cos(4 * p); MLON = 111412.84 * math.cos(p) - 93.5 * math.cos(3 * p)

def scan(path):
    import laspy
    from pyproj import Transformer
    las = laspy.read(path); crs = las.header.parse_crs(); h = crs.sub_crs_list[0] if crs.is_compound else crs; c = np.asarray(las.classification); X, Y = np.asarray(las.x), np.asarray(las.y)
    k = ~np.isin(c, (7, 18)) & (X > 533280) & (X < 533860) & (Y > 3842500) & (Y < 3843790); lon, lat = Transformer.from_crs(h, 4326, always_xy=True).transform(X[k], Y[k]); x, z = (lon - o['lon']) * MLON, -(lat - o['lat']) * MLAT; q = (x > X0 - 5) & (x < X1 + 5) & (z > Z0 - 5) & (z < Z1 + 5)
    return np.column_stack([x[q], z[q], np.asarray(las.z)[k][q] - g['baseElevation'], c[k][q], np.asarray(las.number_of_returns)[k][q], np.asarray(las.intensity)[k][q]]).astype('f8')

P = np.concatenate([scan(a) for a in sys.argv[2:] if a.endswith('.laz')]); x, z, y, c, nr, refl = P.T; print('points', len(x))
# ground
gx, gz = np.meshgrid(X0 + np.arange(nx) * C, Z0 + np.arange(nz) * C); q = (c == 2) & (x > X0 - .9) & (x < X1 + .9) & (z > Z0 - .9) & (z < Z1 + .9)
i = np.round((z[q] - Z0) / C).astype(int) * nx + np.round((x[q] - X0) / C).astype(int); s, n = np.bincount(i, y[q], nx * nz), np.bincount(i, minlength=nx * nz); have = n > 0; G = np.column_stack([gx.ravel(), gz.ravel()])
H = griddata(G[have], s[have] / n[have], G, 'linear'); bad = np.isnan(H); print('measured', round(float(have.mean()), 3), 'beyond the scan', int(bad.sum())); H[bad] = griddata(G[have], s[have] / n[have], G[bad], 'nearest'); F = gaussian_filter(H.reshape(nz, nx), .6)
# the ground before it, and how far off it is along the seam; that fades out over 12 m
old = np.full((nz, nx), np.nan)
for q in uf['parts']:
    K = (np.cumsum(np.frombuffer(base64.b64decode(q['h']), '<i2').astype('i8')) / 100).reshape(q['nz'], q['nx']); i0, j0 = int((q['x0'] - X0) / C), int((q['z0'] - Z0) / C); a, b, e, d = max(i0, 0), min(i0 + q['nx'], nx), max(j0, 0), min(j0 + q['nz'], nz); old[e:d, a:b] = K[e - j0:d - j0, a - i0:b - i0]
is_, js = (XS - X0) // C, (ZS - Z0) // C; ix, iz = np.minimum((gx - X0) // C, is_), np.maximum((gz - Z0) // C, js); gap = old[iz, ix] - F[iz, ix]; far = np.hypot(np.clip(gx - XS, 0, None), np.clip(ZS - gz, 0, None)); f = np.clip(1 - far / 12, 0, 1); f = f * f * (3 - 2 * f); H = F + f * gap
inn = (gx <= XS) & (gz >= ZS); H[inn] = old[inn]; e = np.concatenate([gap[js:, is_], gap[js, :is_ + 1]]); print('seam, percentiles 0 5 50 95 100', np.percentile(e, [0, 5, 50, 95, 100]).round(2), 'heights without a value', int(np.isnan(H).sum()))
def ground(a, b, H=H):
    m, v = np.clip((np.asarray(a) - X0) / C, 0, nx - 1.001), np.clip((np.asarray(b) - Z0) / C, 0, nz - 1.001); i, j = m.astype(int), v.astype(int); m, v = m - i, v - j
    return (H[j, i] * (1 - m) + H[j, i + 1] * m) * (1 - v) + (H[j + 1, i] * (1 - m) + H[j + 1, i + 1] * m) * v
hag = y - ground(x, z, F)

# ---- roofs: the outline cut into right-angled pieces, each with a gable, hipped or flat roof fitted to the points on it
def pieces(q):
    r = q.minimum_rotated_rectangle.exterior.coords; e = max(((r[k], r[k + 1]) for k in range(4)), key=lambda e: math.dist(*e)); t = math.atan2(e[1][1] - e[0][1], e[1][0] - e[0][0]); O = q.centroid; R = affinity.rotate(q, -t, origin=O, use_radians=True)
    a = np.array(R.exterior.coords)[:-1]; U, V = (np.unique(np.round(np.sort(a[:, k]) / .7) * .7) for k in (0, 1)); U[0], V[0], U[-1], V[-1] = R.bounds[0], R.bounds[1], R.bounds[2], R.bounds[3]
    m = np.array([[R.buffer(.05).contains(Point((U[i] + U[i + 1]) / 2, (V[j] + V[j + 1]) / 2)) for i in range(len(U) - 1)] for j in range(len(V) - 1)]); done, out = np.zeros_like(m), []; cell = np.outer(np.diff(V), np.diff(U))
    while len(out) < 4:
        best = None
        for j0 in range(m.shape[0]):
            for j1 in range(j0, m.shape[0]):
                ok = m[j0:j1 + 1].all(0); i = 0
                while i < len(ok):
                    if not ok[i]: i += 1; continue
                    k = i
                    while k < len(ok) and ok[k]: k += 1
                    gain = (cell[j0:j1 + 1, i:k] * ~done[j0:j1 + 1, i:k]).sum(); all_ = cell[j0:j1 + 1, i:k].sum(); s = gain + .15 * all_
                    if gain > 5 and V[j1 + 1] - V[j0] > 1.6 and U[k] - U[i] > 1.6 and (best is None or s > best[0]): best = (s, i, k, j0, j1 + 1)
                    i = k
        if not best: break
        _, i, k, j0, j1 = best; done[j0:j1, i:k] = True; out.append((U[i], V[j0], U[k], V[j1]))
    return t, (O.x, O.y), out
def roof(q, pts, base):
    t, O, R = pieces(q); co, si = math.cos(t), math.sin(t); a = (pts[:, 0] - O[0]) * co + (pts[:, 1] - O[1]) * si + O[0]; b = -(pts[:, 0] - O[0]) * si + (pts[:, 1] - O[1]) * co + O[1]; out = []
    for x0, z0, x1, z1 in R:
        k = (a > x0 + .3) & (a < x1 - .3) & (b > z0 + .3) & (b < z1 - .3); W, L = x1 - x0, z1 - z0; cu, cv = (x0 + x1) / 2, (z0 + z1) / 2; Y = pts[k, 2]; best = (9, 0, 0, float(np.median(Y)) if k.sum() > 8 else base + 3.2, 0)
        if k.sum() > 25:
            for ax in (0, 1):
                l, d, s, r = (W, L, a[k] - cu, b[k] - cv) if ax == 0 else (L, W, b[k] - cv, a[k] - cu)
                if min(l, d) < 2.5: continue
                for hip in (0, 1):
                    m = np.abs(r) if not hip else np.maximum(np.abs(r), np.abs(s) - (l - d) / 2); 
                    if hip and l < d * .95: continue
                    sel = np.ones(len(Y), bool)
                    for _ in range(4):
                        A = np.column_stack([np.ones(sel.sum()), -m[sel]]); v = np.linalg.lstsq(A, Y[sel], rcond=None)[0]; e = Y - v[0] + v[1] * m; sel = np.abs(e) < max(.25, 2 * np.median(np.abs(e)))
                        if sel.sum() < 12: break
                    err = float(np.minimum(np.abs(e), 1).mean()) + .01 * hip
                    if v[1] > .08 and err < best[0]: best = (err, ax + 1, hip, float(v[0]), float(v[1]))
        err, ax, hip, top, sl = best; d = (L if ax == 1 else W) / 2; X, Z = cu - O[0], cv - O[1]; eave = top - sl * d if ax else top
        if eave - base < 2.1: eave = base + 2.1; top = max(top, eave + (.6 if ax else 0))
        out.append([round(X * co - Z * si + O[0], 2), round(X * si + Z * co + O[1], 2), round(W, 2), round(L, 2), round(t, 4), ax, hip, round(eave, 2), round(top, 2)])
    return out

WIDTH = dict(trunk=11.5, trunk_link=5, secondary=12, secondary_link=5, tertiary=9, unclassified=7.5, residential=7, service=5.5, footway=2.2, path=1.8, cycleway=2.5, steps=2.2); SHIFT = (.9, 1.1)      # as in build_ufc.py
APART = range(1272116990, 1272117006)      # Summer Crossing has a file of its own: src/places/town/summercrossing.js
known = {q['id'] for m in (w, u, so, uf) for k in ('buildings', 'roads', 'parking') for q in m.get(k, [])}; out = dict(buildings=[], roads=[], parking=[], poles=[]); inb = np.zeros(len(x), bool); shapes = []
for a, b, c1, d in ((794, -470, 884, -332), (850, -400, 884, -330)): inb |= (x > a) & (x < c1) & (z > b) & (z < d) & (hag > 5)
for e in json.loads(Path(sys.argv[1]).read_text())['elements']:
    t = e.get('tags', {})
    if e['type'] == 'node' and t.get('power') == 'pole':
        X, Z = (e['lon'] - o['lon']) * MLON + SHIFT[0], -(e['lat'] - o['lat']) * MLAT + SHIFT[1]
        if new(X + 3, Z) and new(X - 3, Z):
            k = (np.hypot(x - X, z - Z) < 3) & (hag > 6) & (hag < 24)
            if k.sum() > 3: q = np.flatnonzero(k); q = q[np.argsort(-y[q])[:12]]; X, Z = float(np.median(x[q])), float(np.median(z[q]))
            out['poles'].append([round(X, 2), round(Z, 2), round(float(np.percentile(hag[k], 98)) if k.sum() > 3 else 11, 1)])
    if e['type'] != 'way' or len(e.get('geometry', [])) < 2 or 'building:part' in t: continue
    r = np.array([[(a['lon'] - o['lon']) * MLON, -(a['lat'] - o['lat']) * MLAT] for a in e['geometry'] if a]); 
    if e['id'] in known or not LineString(r).intersects(LAND): continue
    item = dict(id=e['id']) | ({'name': t['name']} if t.get('name') else {})
    if 'building' in t and len(r) > 3:
        q = Polygon(r); a, b, c1, d = q.bounds; k = np.flatnonzero((x > a - 6) & (x < c1 + 6) & (z > b - 6) & (z < d + 6)); hi, lo = k[(hag[k] > 2.2) & (c[k] == 6)], k[c[k] == 2]; best = (0, 0, 0)
        if len(hi) < 50: hi = k[(hag[k] > 2.2) & (nr[k] == 1)]
        if len(hi) > 50:
            hi_, lo_ = hi[::max(1, len(hi) // 2500)], lo[::max(1, len(lo) // 2500)]; kh, kl = len(hi) / len(hi_), len(lo) / max(1, len(lo_))
            for dx in np.arange(-2.5, 2.51, .25):
                for dz in np.arange(-2.5, 2.51, .25):
                    Q = affinity.translate(q, dx, dz); prepare(Q); m = contains_xy(Q, x[hi_], z[hi_]).sum() * kh - contains_xy(Q, x[lo_], z[lo_]).sum() * kl
                    if m > best[0]: best = (m, dx, dz)
        lost = max(map(abs, best[1:])) > 2.3; dx, dz = best[1:] if best[0] and not lost else SHIFT; q = affinity.translate(q, dx, dz); inb |= contains_xy(q.buffer(2), x, z)
        if not REGION.contains(q.buffer(1)) or e['id'] in APART and e['id'] != 1272116991: shapes.append(q); continue
        base = float(ground(*np.array(q.exterior.coords).T).min()); k = k[contains_xy(q, x[k], z[k])]; top = k[(hag[k] > 1.8) & (nr[k] == 1) & (hag[k] < 14)]; ok = len(top) > 60; flat = t.get('building') in ('yes', 'retail', 'roof')
        R = roof(q, P[top][:, :3], base) if ok else [[round(v, 2) for v in (*q.centroid.coords[0], *(q.bounds[2] - q.bounds[0], q.bounds[3] - q.bounds[1]))] + [0, 0, 0, round(base + 3.2, 2), round(base + 3.2, 2)]]
        out['buildings'].append(item | dict(pts=[[round(float(m), 2), round(float(n), 2)] for m, n in q.exterior.coords], base=round(base, 2), h=round(float(np.percentile(y[top], 60)) - base if ok else 3.2, 2), roof=R, kind='office' if e['id'] in APART else t['building'])); shapes.append(q)
    else:
        r = [[round(float(a + SHIFT[0]), 2), round(float(b + SHIFT[1]), 2)] for a, b in r]
        if t.get('highway') in WIDTH:
            k = t['highway']; W = 23 if k == 'trunk' and t.get('oneway') != 'yes' else WIDTH[k]; out['roads'].append(item | dict(pts=r, kind={'path': 'footway', 'secondary_link': 'unclassified', 'tertiary': 'unclassified', 'trunk': 'secondary', 'trunk_link': 'unclassified'}.get(k, k), w=W) | ({'one': True} if t.get('oneway') == 'yes' and k != 'footway' else {}) | ({'lanes': int(t['lanes'])} if t.get('lanes') else {}))
        elif t.get('amenity') == 'parking' and len(r) > 3: out['parking'].append(item | dict(pts=r))
# the ways into Summer Crossing: two one-way halves with a strip of trees between, where OpenStreetMap has them, but on the black top
rd = {r['id']: r for r in out['roads']}; a, b = rd[7805223], rd[7805227]; i = next(k for k, p in enumerate(a['pts']) if math.dist(p, b['pts'][0]) < 2); W0, E0 = a['pts'][0], a['pts'][i]
out['roads'] += [dict(id=-7805223, kind='service', w=5.5, pts=a['pts'][i:]), dict(id=-7805227, kind='service', w=5.5, pts=[W0] + [p for p in b['pts'] if p[0] < W0[0] - 1])]; a.update(pts=a['pts'][:i + 1][::-1], one=True); hen = [p for r in out['roads'] if r.get('name', '').startswith('Henderson') for p in r['pts'] if -1093 < p[1] < -1080]
b.update(pts=[W0, [957.8, -1069.6], [971, -1076.4], [984, -1086.4], *(hen[:1] or [[1001, -1092.5]]), [1004, -1093.8], [1020, -1099.6], [1036, -1110.5], E0], one=True); print('Henderson Road between the two halves', hen, 'west', W0, 'east', E0)
# sheds and other small houses that nobody has mapped: patches of roof in the scan
E1 = .5; sw, sh = int((X1 - X0) / E1), int((Z1 - Z0) / E1); k = (c != 2) & (nr == 1) & (hag > 1.7) & (hag < 6.5) & ~inb & new(x, z); a, b = ((x[k] - X0) / E1).astype(int), ((z[k] - Z0) / E1).astype(int); X_, Z_, Y_ = x[k], z[k], y[k]; i = b * sw + a; cnt = np.bincount(i, minlength=sw * sh).reshape(sh, sw); S1 = np.bincount(i, Y_, sw * sh).reshape(sh, sw); S2 = np.bincount(i, Y_ * Y_, sw * sh).reshape(sh, sw)
mean = S1 / np.maximum(cnt, 1); sd = np.sqrt(np.maximum(S2 / np.maximum(cnt, 1) - mean ** 2, 0)); gap = np.maximum(np.abs(np.roll(mean, 1, 0) - mean), np.abs(np.roll(mean, 1, 1) - mean)); M = (cnt > 1) & (sd < .16) & (gap < .5); M = binary_opening(binary_closing(M, iterations=1), iterations=2); L, m = label(M); lab = L[b, a]; ALL = unary_union([q.buffer(1) for q in shapes]); prepare(ALL)
for n, at in enumerate(find_objects(L), 1):
    k = lab == n
    if k.sum() < 40: continue
    q = MultiPoint(np.column_stack([X_[k], Z_[k]])).minimum_rotated_rectangle
    if q.geom_type != 'Polygon' or not 8 < q.area < 200 or not REGION.contains(q.buffer(2)) or (L[at] == n).sum() * E1 * E1 < q.area * .72 or ALL.intersects(q.buffer(-.4)) or box(772, -480, 898, Z1).intersects(q): continue
    a, b = sorted(math.dist(q.exterior.coords[i], q.exterior.coords[i + 1]) for i in (0, 1)); base = float(ground(*np.array(q.exterior.coords).T).min()); h = float(np.percentile(Y_[k], 60)) - base
    if a < 2.2 or b > a * 3.5 or h < 1.95: continue
    q = q.buffer(.15, join_style=2); inb |= contains_xy(q.buffer(1), x, z); shapes.append(q); out['buildings'].append(dict(id=-3000 - n, pts=[[round(m, 2), round(v, 2)] for m, v in q.exterior.coords], base=round(base, 2), h=round(h, 2), roof=roof(q, np.column_stack([X_[k], Z_[k], Y_[k]]), base), kind='shed'))
print('buildings', len(out['buildings']), 'sheds', sum(b['kind'] == 'shed' for b in out['buildings']))

# trees: the same search as build_outer.py, new ground only
v = (hag > 2.5) & (hag < 40) & ~inb & (c != 6) & (c != 17); a, b = np.floor(x[v] - X0).astype(int), np.floor(z[v] - Z0).astype(int); cw, ch = X1 - X0, Z1 - Z0; k = (a >= 0) & (a < cw) & (b >= 0) & (b < ch)
M, cnt = np.zeros((ch, cw)), np.zeros((ch, cw)); np.maximum.at(M, (b[k], a[k]), hag[v][k]); np.add.at(cnt, (b[k], a[k]), 1); T = gaussian_filter(M, 1.); peak = (T == maximum_filter(T, 5)) & (T > 2.8) & (gaussian_filter(cnt, 1.5) > 1.); trees = []
for r in out['roads']:      # the aisle between the shops, where the aerial of 2026 shows it
    for q in r['pts']:
        if 795 < q[0] < 936 and -1191 < q[1] < -1188.5: q[1] = round(q[1] - 2.8, 2)
R_ = uf['roads'] + out['roads']; hard = [LineString(r['pts']).buffer(r['w'] / 2 + .6) for r in R_ if r['kind'] not in ('footway', 'cycleway', 'steps')]; hard = unary_union([q for q in hard if q.intersects(REGION)] + [q.buffer(.8) for q in shapes]); prepare(hard); prev = [t for t in uf['trees'] if new(t[0] + 8, t[1]) or new(t[0], t[1] - 8)]; wires = [LineString(r['pts']) for r in R_ if r['kind'] in ('secondary', 'residential')]
for r, q in sorted(zip(*np.nonzero(peak)), key=lambda a: -T[a]):
    X, Z = X0 + q + .5, Z0 + r + .5
    if not new(X, Z) or hard.contains(Point(X, Z)) or min((math.hypot(X - a[0], Z - a[1]) for a in out['poles']), default=9) < 2: continue
    h = float(M[max(r - 1, 0):r + 2, max(q - 1, 0):q + 2].max()); size = (T[max(r - 6, 0):r + 7, max(q - 6, 0):q + 7] > h * .45).sum(); R = min(max(math.sqrt(size / math.pi), 1.2), h * .5); d = min(l.distance(Point(X, Z)) for l in wires)
    if (d < 11 and R < h * .22) or R < h * .13 or min((math.hypot(X - t[0], Z - t[1]) for t in trees + prev), default=99) < max(3, R * .75): continue      # lamp and signal poles, or there already
    trees.append([round(float(X), 1), round(float(Z), 1), round(h, 1), round(R, 1)])
# What the ground is made of, .4 m to a dot, as in build_ufc.py; and driveways and yards of concrete: even patches of middling brightness that touch black top or a house.
E_ = .4; sw, sh = round((X1 - X0) / E_), round((Z1 - Z0) / E_); q = (c == 2) & (nr == 1); a, b = np.floor((x[q] - X0) / E_).astype(int), np.floor((z[q] - Z0) / E_).astype(int); k = (a >= 0) & (a < sw) & (b >= 0) & (b < sh)
i = b[k] * sw + a[k]; s, n = (np.bincount(i, v, sw * sh).reshape(sh, sw) for v in (np.minimum(refl[q][k], 1300), np.ones(len(i)))); s, n = gaussian_filter(s, .8), gaussian_filter(n, .8); V = s / np.maximum(n, 1e-6); seen = n > .7
def clean(m, size): l, k = label(m); return np.isin(l, np.flatnonzero(np.bincount(l.ravel(), minlength=k + 1)[1:] >= size) + 1)
black = clean(binary_opening(seen & (V < 520), iterations=1), 60); pale = clean(binary_opening(seen & (V >= 520) & (V < 905), iterations=1), 60); green = seen & (V >= 905)
im = Image.new('L', (sw, sh)); dr = ImageDraw.Draw(im); px = lambda r: [((m - X0) / E_, (n - Z0) / E_) for m, n in r]; foot = ('footway', 'cycleway', 'steps')
for r in out['parking']: dr.polygon(px(r['pts']), fill=1)
for kinds, v in ((True, 2), (False, 1)):
    for r in out['roads'] + uf['roads'] + u['roads']:
        if (r['kind'] in foot) == kinds: dr.line(px(r['pts']), fill=v, width=max(1, round(min(r['w'], 14) / E_)), joint='curve')
mapped = np.asarray(im); near = lambda v, m: distance_transform_edt(mapped != v) * E_ < m
KIND = np.zeros((sh, sw), 'u1'); KIND[binary_closing(pale & near(2, 2.2), iterations=5) & near(2, 2.6) & ~(seen & (V > 1000))] = 2; KIND[black & (near(1, 16) | near(2, 1.5))] = 1; KIND[~seen] = mapped[~seen]
full = Image.new('L', (sw, sh)); dr = ImageDraw.Draw(full); [dr.polygon(px(q.exterior.coords), fill=1) for q in shapes]; house = np.asarray(full) > 0
Vm = uniform_filter(np.where(seen, V, 0), 5) / np.maximum(uniform_filter(seen.astype(float), 5), .01); V2 = uniform_filter(np.where(seen, V * V, 0), 5) / np.maximum(uniform_filter(seen.astype(float), 5), .01); rough = np.sqrt(np.maximum(V2 - Vm * Vm, 0)); drive = binary_opening(seen & (V > 330) & (V < 845) & (rough < 130) & ~house, iterations=2); drive = binary_closing(drive, iterations=2) & ~house
l, m = label(drive | (KIND == 1)); size = np.bincount(l.ravel()); road_ = np.bincount(l.ravel(), (mapped == 1).ravel()); touch = np.bincount(l.ravel(), (distance_transform_edt(~house) * E_ < 1.2).ravel()); good = (size > 90) & ((road_ > 10) | (touch > 25) & (size < 260)); good[0] = False; KIND[good[l] & drive & (KIND == 0)] = np.where(Vm < 470, 1, 2)[good[l] & drive & (KIND == 0)]
KIND[house] = 0
lost = (mapped == 2) & (KIND == 0) & (distance_transform_edt(KIND != 2) * E_ > 1.1); KIND[binary_closing(lost | (KIND == 2), iterations=3) & (mapped == 2) & (KIND == 0)] = 2
for v, e in ((2, 1.4), (1, 1.2)):      # smooth edges
    m = gaussian_filter((KIND == v).astype('f4'), e) > .47; KIND[(KIND == v) & ~m] = 0; KIND[m & (KIND == 0) & ~house] = v
for v in (1, 2): KIND[(KIND == v) & ~clean(KIND == v, 70)] = 0
im = Image.new('L', (sw, sh)); dr = ImageDraw.Draw(im); [dr.line(px(r['pts']), fill=1, width=round((r['w'] - (.8 if r['w'] > 9 else 0)) / E_), joint='curve') for r in out['roads'] + uf['roads'] if r['kind'] in ('residential', 'secondary')]; KIND[np.asarray(im) > 0] = 1      # worn asphalt that shines like concrete
# parked cars hide the bays under them: close the gaps, then what was traced by hand on the aerial of 2026 (east_traced.json)
disc = np.hypot(*np.mgrid[-3:4, -3:4]) <= 3.2; m = binary_closing(np.pad(KIND == 1, 4), disc)[4:-4, 4:-4] & (KIND == 0) & ~house; KIND[m] = 1; l, n_ = label(KIND != 1); KIND[(np.bincount(l.ravel()) < 90)[l] & (KIND != 1) & ~house] = 1
TR = json.loads((ROOT / 'tools/east_traced.json').read_text()); street = np.asarray(im) > 0; im = Image.fromarray(KIND); dr = ImageDraw.Draw(im); NOW = [[784, -476], [893, -475], [893, -420], [889, -331], [886, -300], [771, -300], [771, -330], [780, -334], [780, -470]]
for a in [*TR['clear'], NOW]: dr.polygon(px(a), fill=0)
for a in TR['black']: dr.polygon(px(a), fill=1)
for k, v in (('green', 0), ('pale', 2), ('pads', 2)):
    for a in TR[k]: dr.polygon(px(a), fill=v)
HEN = LineString(sorted([p for r in out['roads'] if r.get('name', '').startswith('Henderson') and r['pts'][0][1] < -1200 for p in r['pts'] if -1296 < p[1] < -1104], key=lambda p: p[1]))
for a in TR['lines'] + [dict(w=1.5, pts=list(HEN.parallel_offset(5.4, 'left' if HEN.parallel_offset(5.4, 'left').centroid.x > HEN.centroid.x else 'right').coords))]: dr.line(px(a['pts']), fill=2, width=max(2, round(a['w'] / E_)), joint='curve')
KIND = np.array(im); KIND[street] = 1
ways_ = unary_union([LineString(r['pts']).buffer({'service': 2.2, 'residential': 3.1, 'unclassified': 2.5, 'secondary': 5}[r['kind']] + .7) for r in out['roads'] if r['kind'] != 'footway'] + [LineString(l).buffer(1.1) for l in TR['walks']]); prepare(ways_)
def grass(x, z, r=.9): i, j, n = round((x - X0) / E_), round((z - Z0) / E_), round(r / E_); return 0 <= i - n and i + n < KIND.shape[1] and 0 <= j - n and j + n < KIND.shape[0] and not KIND[j - n:j + n + 1, i - n:i + n + 1].any() and not ways_.contains(Point(x, z))
moved, gone, keep_ = 0, 0, []
for t in trees:
    if grass(t[0], t[1], .4) or not (X0 + 2 < t[0] < X1 - 2 and Z0 + 2 < t[1] < Z1 - 2): keep_.append(t); continue
    c_ = [(d, t[0] + d * math.cos(a), t[1] + d * math.sin(a)) for d in (1, 1.5, 2, 3, 4, 5) for a in np.arange(0, 6.28, .4)]; c_ = next((q for q in c_ if grass(q[1], q[2]) and not any(b.contains(Point(q[1], q[2])) for b in shapes if b.distance(Point(t[0], t[1])) < 6)), None)
    if c_: keep_.append([round(c_[1], 1), round(c_[2], 1), *t[2:]]); moved += 1
    else: gone += 1
trees[:] = keep_; print('trees moved off black top or paving', moved, 'left out', gone)
print('asphalt', round(float((KIND == 1).mean()), 3), 'concrete', round(float((KIND == 2).mean()), 3))
def picture(a0, a1, b0, b1):
    m = Image.fromarray(KIND[round((b0 - Z0) / E_):round((b1 - Z0) / E_), round((a0 - X0) / E_):round((a1 - X0) / E_)], 'P'); m.putpalette([0, 0, 0, 255, 0, 0, 0, 255, 0]); f = io.BytesIO(); m.save(f, 'PNG', optimize=True, bits=2); return base64.b64encode(f.getvalue()).decode()
# Ways to walk: the paths of both complexes, Henderson Road's sidewalk and the verge south of it, tied together where they come closest and no house is between
homes = json.loads((ROOT / 'tools/east_homes.json').read_text()); wall = [Polygon(l).buffer(.3) for l in homes['nexus']]
for b in homes['apart']:
    f = lambda m, v: (b['x'] + m * math.cos(b['t']) - v * math.sin(b['t']), b['z'] + m * math.sin(b['t']) + v * math.cos(b['t'])); wall += [Polygon([f(u0, v0 + .5), f(u1, v0 + .5), f(u1, v1 - .5), f(u0, v1 - .5)]) for u0, u1, v0, v1, *_ in b['parts']]
wall = unary_union([q for q in shapes if q.area > 40 and REGION.contains(q)] + wall).buffer(.6); wall = unary_union([wall.difference(box(816.6, -470, 820.6, -448)), Point(1104.7, -1138.2).buffer(7)]); prepare(wall); hen = [p for r in sorted((r for r in out['roads'] if r.get('name', '').startswith('Henderson')), key=lambda r: r['pts'][0][1]) for p in r['pts'] if -1110 < p[1] < -590] + [[1079.7, -597.3], [794.3, -598.8], [791.1, -491]]
W = [[list(p) for p in l] for l in TR['walks'] + [a['pts'] for a in TR['lines'] if a['w'] > 1.06 and a['pts'] not in TR['walks']]] + [[list(p) for p in HEN.parallel_offset(5.4, 'left' if HEN.parallel_offset(5.4, 'left').centroid.x > HEN.centroid.x else 'right').coords], [list(p) for p in LineString(hen).simplify(.8).parallel_offset(4.7, 'left' if LineString(hen).parallel_offset(5.2, 'left').centroid.x > LineString(hen).centroid.x else 'right').coords]]
thru = []      # the open stair passages of the four blocks: the way goes beside the stairs
for b in homes['apart']:
    for u0, u1, v0, v1, *_ in b.get('gaps') or []:
        u = u0 + 1.12 + (u1 - u0 - 1.12) / 2; q = [[b['x'] + u * math.cos(b['t']) - v * math.sin(b['t']), b['z'] + u * math.sin(b['t']) + v * math.cos(b['t'])] for v in (v0 - .6, v1 + .6)]; l = min(W, key=lambda l: LineString(l).distance(Point((q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2)) if len(l) == 2 else 99); W.remove(l); q = q if math.dist(q[0], l[0]) < math.dist(q[1], l[0]) else q[::-1]; thru.append([l[0], *q, l[1]])
W = [l for w_ in W for l in ([w_] if not LineString(w_).intersects(wall) else [[list(p) for p in q.coords] for q in getattr(LineString(w_).difference(wall), 'geoms', [LineString(w_).difference(wall)]) if q.length > 4])] + thru; print('passages', thru); fixed = [r['pts'] for r in uf['roads'] + out['roads'] if r['kind'] == 'footway']; L_ = [LineString(l) for l in W]; comp = list(range(len(W))) ; more = []; old_ = unary_union([LineString(l) for l in fixed])
def tie(l, q):      # a point on line l nearest q, made one of its corners
    s = LineString(l); d = s.project(q); p = s.interpolate(d); p = [round(p.x, 2), round(p.y, 2)]; near_ = min(l, key=lambda a: math.dist(a, p))
    if math.dist(near_, p) < 1.2: return near_
    at = 0
    for i in range(1, len(l)):
        at += math.dist(l[i - 1], l[i])
        if d <= at: l.insert(i, p); return p
    return l[-1]
from shapely.ops import nearest_points
while len(set(comp)) > 1:
    best = None
    for i in range(len(W)):
        for j in range(i):
            if comp[i] == comp[j]: continue
            a, b = nearest_points(LineString(W[i]), LineString(W[j])); cand = [(a, b)] + [(Point(p), nearest_points(Point(p), LineString(W[j]))[1]) for p in W[i]] + [(nearest_points(Point(p), LineString(W[i]))[1], Point(p)) for p in W[j]]
            for a, b in cand:
                d = a.distance(b)
                if d < 70 and (best is None or d < best[0]) and (d < .01 or not LineString([a, b]).intersects(wall)): best = (d, i, j, a, b)
    if not best: break
    d, i, j, a, b = best; m, n = tie(W[i], a), tie(W[j], b); more.append([list(m), list(n)]); comp = [comp[i] if q == comp[j] else q for q in comp]
print('ways to walk', len(W), 'ties', len(more), 'longest', max((math.dist(*m) for m in more), default=0), 'apart still', len(set(comp)) - 1)
corner = [p for l in fixed for p in l]
for l in [max((q for q in W if q not in thru and q[0][0] > 1000), key=lambda l: max(p[1] for p in l)), *[q for q in W if q[0][1] > -480 and q[0][0] < 850]]:      # on to the sidewalks of Holmes Avenue
    e_ = min(((math.dist(p, q), p, q) for p in (l[0], l[-1]) for q in corner), key=lambda v: v[0])
    if e_[0] < 26: more.append([e_[1], e_[2]])
out['walks'] = [dict(pts=[[round(a, 2), round(b, 2)] for a, b in l]) for l in W + [m for m in more if math.dist(*m) > .02]]
out['trees'] = trees; out['parts'] = []
for a0, a1, b0, b1 in ((XS, X1, ZS, Z1), (X0, X1, Z0, ZS)):
    K = H[(b0 - Z0) // C:(b1 - Z0) // C + 1, (a0 - X0) // C:(a1 - X0) // C + 1]; cm = np.round(K * 100).astype('i4'); d = np.diff(cm, axis=0, prepend=0); d = np.diff(d, axis=1, prepend=0)      # steps down, then along: small numbers pack well
    out['parts'].append(dict(x0=a0, z0=b0, nx=K.shape[1], nz=K.shape[0], z=base64.b64encode(gzip.compress(d.astype('<i2').tobytes(), 9, mtime=0)).decode(), ground=picture(a0, a1, b0, b1))); print('part', a0, a1, b0, b1, 'heights', K.min().round(2), K.max().round(2), 'biggest step', np.abs(d).max(), 'bytes', len(out['parts'][-1]['z']), len(out['parts'][-1]['ground']))
out |= json.loads((ROOT / 'tools/east_homes.json').read_text()) if (ROOT / 'tools/east_homes.json').exists() else {}      # Summer Crossing and Nexus on Holmes, measured in the same scan and on the aerial
out['traced'] = {k: TR[k] for k in ('black', 'green', 'pale', 'pads', 'lines')}; out['patch'] = dict(x0=771, z0=-476, x1=XS, z1=-300, ground=picture(771, XS, -476, -300))      # the old ground beside Nexus on Holmes, as it is now
(D / 'east.json').write_text(json.dumps(out, separators=(',', ':'))); print({k: len(v) for k, v in out.items()}, 'bytes', (D / 'east.json').stat().st_size)
if sys.argv[-1].endswith('.npz'): np.savez(sys.argv[-1], KIND=KIND, F=F)
