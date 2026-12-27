"""The part of campus round the University Fitness Center and the Salmon Library: an L outside the maps before it, z -910 to -520 for x 150 to 810
and x 590 to 810 for z -520 to -40. Ground, roof heights and trees from the USGS 2024 lidar (public domain), outlines and paths from OpenStreetMap (ODbL).
world.json, height.bin and outer.json are only read: every point already in the game keeps its place and height.

  python -I tools/build_ufc.py osm.json nw.laz ne.laz sw.laz se.laz [dump.npz]     # tiles 16S_ED_3243, 3343, 3242 and 3342 of AL_19County_B24; dump: the points, for measuring
"""
import base64, io, json, math, sys
from pathlib import Path
import numpy as np
from scipy.interpolate import griddata
from PIL import Image, ImageDraw
from scipy.ndimage import binary_closing, binary_opening, distance_transform_edt, gaussian_filter, label, maximum_filter
from shapely import contains_xy, affinity, prepare
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent; D = ROOT / 'public/data'; UFC, LIB = 413730441, 87450644
w, u, so = (json.loads((D / f).read_text()) for f in ('world.json', 'outer.json', 'south.json')); g, o = w['grid'], w['origin']; C = g['cell']
OX0, OX1, OZ0, OZ1 = g['x0'], g['x0'] + (g['nx'] - 1 + u['east']) * C, g['z0'] - u['north'] * C, g['z0'] + (g['nz'] - 1) * C      # the maps so far, without the south
X0, X1, Z0, Z1 = 150, 810, -910, -40; nx, nz = int((X1 - X0) / C) + 1, int((Z1 - Z0) / C) + 1; REGION = unary_union([box(X0, Z0, X1, OZ0), box(OX1, OZ0, X1, Z1)])
new = lambda x, z: (x >= X0) & (x <= X1) & (z >= Z0) & (z <= Z1) & ((x > OX1) | (z < OZ0))
p = math.radians(o['lat']); MLAT = 111132.92 - 559.82 * math.cos(2 * p) + 1.175 * math.cos(4 * p); MLON = 111412.84 * math.cos(p) - 93.5 * math.cos(3 * p)

def scan(path):
    import laspy
    from pyproj import Transformer
    las = laspy.read(path); crs = las.header.parse_crs(); h = crs.sub_crs_list[0] if crs.is_compound else crs
    c = np.asarray(las.classification); k = ~np.isin(c, (7, 18)); lon, lat = Transformer.from_crs(h, 4326, always_xy=True).transform(np.asarray(las.x)[k], np.asarray(las.y)[k]); y = np.asarray(las.z)[k]
    x, z = (lon - o['lon']) * MLON, -(lat - o['lat']) * MLAT; q = (x > X0 - 5) & (x < X1 + 5) & (z > Z0 - 5) & (z < Z1 + 5) & ((x > OX1 - 16) | (z < OZ0 + 16))
    return np.column_stack([x[q], z[q], y[q] - g['baseElevation'], c[k][q], np.asarray(las.number_of_returns)[k][q], np.asarray(las.intensity)[k][q]]).astype('f8')

P = np.concatenate([scan(a) for a in sys.argv[2:] if a.endswith('.laz')]); x, z, y, c, nr, refl = P.T; print('points', len(x), x.min(), x.max(), z.min(), z.max())
if sys.argv[-1].endswith('.npz'): np.savez(sys.argv[-1], P=P.astype('f4'))
# ground
gx, gz = np.meshgrid(X0 + np.arange(nx) * C, Z0 + np.arange(nz) * C); q = (c == 2) & (x > X0 - .9) & (x < X1 + .9) & (z > Z0 - .9) & (z < Z1 + .9)
i = np.round((z[q] - Z0) / C).astype(int) * nx + np.round((x[q] - X0) / C).astype(int); s, n = np.bincount(i, y[q], nx * nz), np.bincount(i, minlength=nx * nz); have = n > 0
want = (new(gx, gz) | (gx > OX1 - 14) & (gz > OZ0 - 1) | (gz < OZ0 + 14)).ravel(); G = np.column_stack([gx.ravel(), gz.ravel()]); H = np.zeros(nx * nz)
H[want] = griddata(G[have], s[have] / n[have], G[want], 'linear'); bad = want & np.isnan(H); print('measured', round(float(have[want].mean()), 3), 'beyond the scan', int(bad.sum()))
if bad.any(): H[bad] = griddata(G[have], s[have] / n[have], G[bad], 'nearest')
F = gaussian_filter(H.reshape(nz, nx), .6)
# the old maps' heights, and how far off they are along the seam; that fades out over 12 m
old = np.zeros((u['north'] + g['nz'], g['nx'] + u['east'])); cm = np.cumsum(np.frombuffer(base64.b64decode(u['h']), '<i2').astype('i8')) / 100; N, W = u['north'], g['nx'] + u['east']
old[:N] = cm[:N * W].reshape(N, W); old[N:, g['nx']:] = cm[N * W:].reshape(g['nz'], u['east']); old[N:, :g['nx']] = np.fromfile(D / 'height.bin', '<f4').reshape(g['nz'], g['nx'])
ix, iz = np.clip((np.minimum(gx, OX1) - OX0) / C, 0, W - 1).astype(int), np.clip((np.maximum(gz, OZ0) - OZ0) / C, 0, old.shape[0] - 1).astype(int)      # nearest point of the old map
jx, jz = np.clip((np.minimum(gx, OX1) - X0) / C, 0, nx - 1).astype(int), np.clip((np.maximum(gz, OZ0) - Z0) / C, 0, nz - 1).astype(int)
gap = old[iz, ix] - F[jz, jx]; far = np.maximum(np.clip(gx - OX1, 0, None), np.clip(OZ0 - gz, 0, None)); f = np.clip(1 - far / 12, 0, 1); f = f * f * (3 - 2 * f); H = F + f * gap
inn = ~new(gx, gz) & (gx <= OX1) & (gz >= OZ0); H[inn] = old[iz, ix][inn]
e = np.concatenate([gap[(gz == OZ0) & (gx <= OX1)], gap[(gx == OX1) & (gz >= OZ0)]]); print('classes', dict(zip(*[v.tolist() for v in np.unique(c, return_counts=True)])))
print('seam, percentiles 0 5 50 95 100', np.percentile(e, [0, 5, 50, 95, 100]).round(2), 'over half a metre:', int((np.abs(e) > .5).sum()), 'of', len(e))
def ground(a, b):
    m, v = np.clip((np.asarray(a) - X0) / C, 0, nx - 1.001), np.clip((np.asarray(b) - Z0) / C, 0, nz - 1.001); i, j = m.astype(int), v.astype(int); m, v = m - i, v - j
    return (H[j, i] * (1 - m) + H[j, i + 1] * m) * (1 - v) + (H[j + 1, i] * (1 - m) + H[j + 1, i + 1] * m) * v
hag = y - ground(x, z)

WIDTH = dict(trunk=11, secondary=12, secondary_link=5, tertiary=9, unclassified=7.5, residential=7, service=5.5, footway=2.2, path=1.8, cycleway=2.5, steps=2.2); SHIFT = (.9, 1.1)      # as in build_outer.py
NAMELESS = {413730453}      # houses of student groups: drawn, not named
known = {q['id'] for m in (w, u, so) for k in ('buildings', 'roads', 'parking') for q in m.get(k, [])}; out = dict(buildings=[], roads=[], parking=[]); inb = np.zeros(len(x), bool)
for a, b, c1, d in ((382, -762.5, 391, -753.5), (337, -730, 390, -710), (339, -714, 389, -664), (660, -314, 673, -299)): inb |= (x > a) & (x < c1) & (z > b) & (z < d)      # parts of the two buildings that their outlines leave out
for e in json.loads(Path(sys.argv[1]).read_text())['elements']:
    t = e.get('tags', {})
    if e['type'] != 'way' or len(e.get('geometry', [])) < 2 or 'building:part' in t: continue
    r = np.array([[(a['lon'] - o['lon']) * MLON, -(a['lat'] - o['lat']) * MLAT] for a in e['geometry']])
    if not LineString(r).intersects(REGION): continue
    if 'building' in t and e['id'] in known: inb |= contains_xy(Polygon(r).buffer(2), x, z)
    if e['id'] in known: continue
    item = dict(id=e['id']) | ({'name': t['name']} if t.get('name') and e['id'] not in NAMELESS else {})
    if 'building' in t and len(r) > 3:
        q = Polygon(r); a, b, c1, d = q.bounds; k = np.flatnonzero((x > a - 6) & (x < c1 + 6) & (z > b - 6) & (z < d + 6)); hi, lo = k[(hag[k] > 2.5) & (c[k] == 6)], k[c[k] == 2]; best = (0, 0, 0)
        if len(hi) < 50: hi = k[(hag[k] > 2.5) & (nr[k] == 1)]
        if len(hi) > 50 and REGION.contains(q.buffer(3)):
            hi_, lo_ = hi[::max(1, len(hi) // 6000)], lo[::max(1, len(lo) // 6000)]; kh, kl = len(hi) / len(hi_), len(lo) / max(1, len(lo_))
            for dx in np.arange(-3, 3.01, .25):
                for dz in np.arange(-3, 3.01, .25):
                    Q = affinity.translate(q, dx, dz); prepare(Q); m = contains_xy(Q, x[hi_], z[hi_]).sum() * kh - contains_xy(Q, x[lo_], z[lo_]).sum() * kl
                    if m > best[0]: best = (m, dx, dz)
        lost = max(map(abs, best[1:])) > 2.4; dx, dz = best[1:] if best[0] and not lost else SHIFT; q = affinity.translate(q, dx, dz); inb |= contains_xy(q.buffer(2), x, z)
        full = q.area; q = q.intersection(box(X0 + 1, Z0 + 1, X1 - 1, Z1 - 1)); q = max(q.geoms, key=lambda v: v.area) if hasattr(q, 'geoms') else q      # cut at the edge of the map
        if q.is_empty or q.area < 15 or q.area < full * .4: continue
        base = float(ground(*np.array(q.exterior.coords).T).min()); roof = k[contains_xy(q.buffer(-1), x[k], z[k])]; roof = roof[(hag[roof] > 2.5) & (nr[roof] == 1)]; lv = t.get('building:levels'); ok = len(roof) > 50
        h = float(np.percentile(y[roof], 60)) - base if ok else 4.5; top = float(np.percentile(y[roof], 99)) - base if ok else h
        out['buildings'].append(item | dict(pts=[[round(float(m), 2), round(float(n), 2)] for m, n in q.exterior.coords], h=round(h, 2), top=round(top, 2), base=round(base, 2), levels=float(lv) if lv else None, heightSource='lidar' if ok else 'osm', shift=[float(dx), float(dz)]))
    else:
        r = [[round(float(a + SHIFT[0]), 2), round(float(b + SHIFT[1]), 2)] for a, b in r]
        if t.get('highway') in WIDTH: k = t['highway']; out['roads'].append(item | dict(pts=r, kind={'path': 'footway', 'secondary_link': 'unclassified', 'tertiary': 'unclassified'}.get(k, k), w=WIDTH[k]) | ({'one': True} if t.get('oneway') == 'yes' and k != 'footway' else {}) | ({'lanes': int(t['lanes'])} if t.get('lanes') else {}))
        elif t.get('amenity') == 'parking' and len(r) > 3: out['parking'].append(item | dict(pts=r))
# trees: the same search as build_outer.py, new ground only
v = (hag > 2.5) & (hag < 35) & ~inb & (c != 6) & (c != 17); a, b = np.floor(x[v] - X0).astype(int), np.floor(z[v] - Z0).astype(int); cw, ch = X1 - X0, Z1 - Z0; k = (a >= 0) & (a < cw) & (b >= 0) & (b < ch)
M, cnt = np.zeros((ch, cw)), np.zeros((ch, cw)); np.maximum.at(M, (b[k], a[k]), hag[v][k]); np.add.at(cnt, (b[k], a[k]), 1); T = gaussian_filter(M, 1.); peak = (T == maximum_filter(T, 5)) & (T > 2.8) & (gaussian_filter(cnt, 1.5) > 1.); trees = []
R_ = u['roads'] + w['roads'] + out['roads']; main = [LineString(r['pts']) for r in R_ if r['kind'] == 'secondary']; hard = [LineString(r['pts']).buffer(r['w'] / 2 + .3) for r in R_ if r['kind'] not in ('footway', 'cycleway', 'steps')]; hard = unary_union([q for q in hard if q.intersects(REGION)]); prepare(hard)
prev = [t for t in w['trees'] + u['trees'] if new(t[0] + 8, t[1]) or new(t[0], t[1] - 8)]
for r, q in sorted(zip(*np.nonzero(peak)), key=lambda a: -T[a]):
    X, Z = X0 + q + .5, Z0 + r + .5
    if not new(X, Z) or hard.contains(Point(X, Z)): continue
    h = float(M[max(r - 1, 0):r + 2, max(q - 1, 0):q + 2].max()); size = (T[max(r - 6, 0):r + 7, max(q - 6, 0):q + 7] > h * .45).sum(); R = min(max(math.sqrt(size / math.pi), 1.2), h * .5); d = min(l.distance(Point(X, Z)) for l in main)
    if d < 8 or (d < 15 and R < h * .22) or R < h * .13 or min((math.hypot(X - t[0], Z - t[1]) for t in trees + prev), default=99) < 3: continue      # lamp and signal poles, or there already
    trees.append([round(float(X), 1), round(float(Z), 1), round(h, 1), round(R, 1)])
# What the ground is made of, .4 m to a dot: asphalt, concrete and grass throw back the laser's near infrared at about 400, 750 and 1050. Where trees
# hid it the mapped roads and paths are drawn instead.
E_ = .4; sw, sh = round((X1 - X0) / E_), round((Z1 - Z0) / E_); q = (c == 2) & (nr == 1); a, b = np.floor((x[q] - X0) / E_).astype(int), np.floor((z[q] - Z0) / E_).astype(int); k = (a >= 0) & (a < sw) & (b >= 0) & (b < sh)
i = b[k] * sw + a[k]; s, n = (np.bincount(i, v, sw * sh).reshape(sh, sw) for v in (np.minimum(refl[q][k], 1300), np.ones(len(i)))); s, n = gaussian_filter(s, .8), gaussian_filter(n, .8); V = s / np.maximum(n, 1e-6); seen = n > .7
def clean(m, size): l, k = label(m); return np.isin(l, np.flatnonzero(np.bincount(l.ravel(), minlength=k + 1)[1:] >= size) + 1)
black = clean(binary_opening(seen & (V < 560), iterations=1), 60); pale = clean(binary_opening(seen & (V >= 560) & (V < 905), iterations=1), 60); green = seen & (V >= 905)
im = Image.new('L', (sw, sh)); dr = ImageDraw.Draw(im); px = lambda r: [((m - X0) / E_, (n - Z0) / E_) for m, n in r]; foot = ('footway', 'cycleway', 'steps')
for r in out['parking']: dr.polygon(px(r['pts']), fill=1)
for kinds, v in ((True, 2), (False, 1)):
    for r in out['roads'] + u['roads'] + w['roads']:
        if (r['kind'] in foot) == kinds: dr.line(px(r['pts']), fill=v, width=max(1, round(r['w'] / E_)), joint='curve')
mapped = np.asarray(im); near = lambda v, m: distance_transform_edt(mapped != v) * E_ < m
KIND = np.zeros((sh, sw), 'u1'); KIND[binary_closing(pale & near(2, 2.2), iterations=5) & near(2, 2.6) & ~(seen & (V > 1000))] = 2; KIND[black & (near(1, 14) | near(2, 1.5))] = 1; KIND[~seen] = mapped[~seen]
gone = Image.new('L', (sw, sh)); dr = ImageDraw.Draw(gone); [dr.polygon(px(r['pts']), fill=1) for r in out['buildings']]; KIND[np.asarray(gone) > 0] = 0
lost = (mapped == 2) & (KIND == 0) & (distance_transform_edt(KIND != 2) * E_ > 1.1); KIND[binary_closing(lost | (KIND == 2), iterations=3) & (mapped == 2) & (KIND == 0)] = 2      # new concrete shines like grass: the mapped path where none was seen
for v, e in ((2, 1.7), (1, 1.2)):      # smooth edges
    m = gaussian_filter((KIND == v).astype('f4'), e) > .47; KIND[(KIND == v) & ~m] = 0; KIND[m & (KIND == 0) & (np.asarray(gone) == 0)] = v
for v in (1, 2): KIND[(KIND == v) & ~clean(KIND == v, 90)] = 0
print('ground seen', round(float(seen[new(*np.meshgrid(X0 + (np.arange(sw) + .5) * E_, Z0 + (np.arange(sh) + .5) * E_))].mean()), 3), 'asphalt', round(float((KIND == 1).mean()), 3), 'concrete', round(float((KIND == 2).mean()), 3))
def picture(a0, a1, b0, b1):
    m = Image.fromarray(KIND[round((b0 - Z0) / E_):round((b1 - Z0) / E_), round((a0 - X0) / E_):round((a1 - X0) / E_)], 'P'); m.putpalette([0, 0, 0, 255, 0, 0, 0, 255, 0]); f = io.BytesIO(); m.save(f, 'PNG', optimize=True, bits=2); return base64.b64encode(f.getvalue()).decode()
out['trees'] = trees; out['parts'] = []; full = 0
for a0, a1, b0, b1 in ((X0, X1, Z0, OZ0), (OX1, X1, OZ0, Z1)):      # the north strip and the east strip, edges shared with their neighbours
    K = H[int((b0 - Z0) / C):int((b1 - Z0) / C) + 1, int((a0 - X0) / C):int((a1 - X0) / C) + 1]; cm = np.round(K.ravel() * 100).astype('i4'); full += cm.size
    out['parts'].append(dict(x0=a0, z0=b0, nx=K.shape[1], nz=K.shape[0], h=base64.b64encode(np.diff(cm, prepend=0).astype('<i2').tobytes()).decode(), ground=picture(a0, a1, b0, b1)))      # centimetres, each as the step from the one before
    print('part', a0, a1, b0, b1, 'heights', K.min().round(2), K.max().round(2), 'biggest step', np.abs(np.diff(cm)).max())
(D / 'ufc.json').write_text(json.dumps(out, separators=(',', ':')))
print({k: len(v) for k, v in out.items()}, 'heights', full, 'bytes', (D / 'ufc.json').stat().st_size)
for b in out['buildings']: print(b['id'], b.get('name'), 'base', b['base'], 'h', b['h'], 'top', b['top'], b['heightSource'], b['shift'], [round(v) for v in Polygon(b['pts']).bounds])
