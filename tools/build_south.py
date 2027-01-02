"""The part of campus south of the first two maps, down to z 600 (King Technology Hall, Shelbie King Hall).
Ground, roof heights and trees from the USGS 2024 lidar (public domain), outlines from OpenStreetMap (ODbL). Paving, bays and the walls of
King Technology Hall were read off the lidar's brightness by hand: they are in src/places/town/south.js and src/places/campus/okt.js.
world.json, height.bin and outer.json are only read: every point already in the game keeps its place and height.

  python -I tools/build_south.py southwest.laz southeast.laz     # tiles 16S_ED_3241 and 16S_ED_3341 of AL_19County_B24
"""
import base64, json, math, sys
from pathlib import Path
import numpy as np
from scipy.interpolate import griddata
from scipy.ndimage import gaussian_filter, maximum_filter
from shapely import contains_xy, affinity, prepare
from shapely.geometry import LineString, Point, Polygon, box

ROOT = Path(__file__).resolve().parent.parent; D = ROOT / 'public/data'
w, u = json.loads((D / 'world.json').read_text()), json.loads((D / 'outer.json').read_text()); g, o = w['grid'], w['origin']; C = g['cell']
S = 95; nx = g['nx'] + u['east']; X0, X1, Z0 = g['x0'], g['x0'] + (nx - 1) * C, g['z0'] + (g['nz'] - 1) * C; Z1 = Z0 + S * C      # rows added to the south
p = math.radians(o['lat']); MLAT = 111132.92 - 559.82 * math.cos(2 * p) + 1.175 * math.cos(4 * p); MLON = 111412.84 * math.cos(p) - 93.5 * math.cos(3 * p)

def scan(path):
    import laspy
    from pyproj import Transformer
    las = laspy.read(path); crs = las.header.parse_crs(); h = crs.sub_crs_list[0] if crs.is_compound else crs
    c = np.asarray(las.classification); k = ~np.isin(c, (7, 18)); lon, lat = Transformer.from_crs(h, 4326, always_xy=True).transform(np.asarray(las.x)[k], np.asarray(las.y)[k]); y, c = np.asarray(las.z)[k], c[k]
    x, z = (lon - o['lon']) * MLON, -(lat - o['lat']) * MLAT; k = (x > X0 - 5) & (x < X1 + 5) & (z > Z0 - 14) & (z < Z1 + 5); return np.column_stack([x[k], z[k], y[k] - g['baseElevation'], c[k]])

P = np.concatenate([scan(a) for a in sys.argv[1:]]); x, z, y, c = P.T; print('points', len(x), x.min(), x.max(), z.min(), z.max())
# the last row of the maps before this one, old part and east part
old = np.fromfile(D / 'height.bin', '<f4').reshape(g['nz'], g['nx']); cm = np.cumsum(np.frombuffer(base64.b64decode(u['h']), '<i2').astype('i8')) / 100; edge = np.concatenate([old[-1], cm[u['north'] * nx:].reshape(g['nz'], u['east'])[-1]])
gx, gz = np.meshgrid(X0 + np.arange(nx) * C, Z0 + np.arange(S + 1) * C); q = (c == 2) & (z > Z0 - .9) & (z < Z1 + .9) & (x > X0 - .9) & (x < X1 + .9)
i = np.round((z[q] - Z0) / C).astype(int) * nx + np.round((x[q] - X0) / C).astype(int); s, n = np.bincount(i, y[q], nx * (S + 1)), np.bincount(i, minlength=nx * (S + 1)); have = n > 0
G = np.column_stack([gx.ravel(), gz.ravel()]); H = griddata(G[have], s[have] / n[have], G, 'linear'); bad = np.isnan(H); print('measured', round(float(have.mean()), 3), 'beyond the scan', int(bad.sum()))
if bad.any(): H[bad] = griddata(G[have], s[have] / n[have], G[bad], 'nearest')
F = gaussian_filter(H.reshape(S + 1, nx), .6); gap = edge - F[0]; print('seam', np.percentile(gap, [0, 5, 50, 95, 100]).round(2), 'over half a metre at x', [int(v) for v in gx[0][np.abs(gap) > .5]])
f = np.clip(1 - (gz - Z0) / 12, 0, 1); f = f * f * (3 - 2 * f); H = F + f * gap[None, :]; H[0] = edge      # meet the old edge exactly, and let what little differs fade out over 12 m
def ground(a, b):
    m, v = np.clip((np.asarray(a) - X0) / C, 0, nx - 1.001), np.clip((np.asarray(b) - Z0) / C, 0, S - .001); i, j = m.astype(int), v.astype(int); m, v = m - i, v - j
    return (H[j, i] * (1 - m) + H[j, i + 1] * m) * (1 - v) + (H[j + 1, i] * (1 - m) + H[j + 1, i + 1] * m) * v
hag = y - ground(x, z)

WIDTH = dict(trunk=11, secondary=12, tertiary=9, unclassified=7.5, residential=7, service=5.5, footway=2.2, cycleway=2.5, steps=2.2); SHIFT = (.9, 1.1)
known = {q['id'] for m in (w, u) for k in ('buildings', 'roads', 'parking') for q in m[k]}; out = dict(south=S, buildings=[], roads=[]); area, inb = box(X0, Z0, X1, Z1), np.zeros(len(x), bool)
for e in json.loads((ROOT / 'data/osm-campus.json').read_text())['elements']:
    t = e.get('tags', {})
    if e['type'] != 'way' or len(e.get('geometry', [])) < 2 or e['id'] in known: continue
    r = np.array([[(a['lon'] - o['lon']) * MLON, -(a['lat'] - o['lat']) * MLAT] for a in e['geometry']])
    if not LineString(r).intersects(area): continue
    item = dict(id=e['id']) | ({'name': t['name']} if t.get('name') else {})
    if 'building' in t and len(r) > 3:
        q = Polygon(r); a, b, c1, d = q.bounds; k = np.flatnonzero((x > a - 6) & (x < c1 + 6) & (z > b - 6) & (z < d + 6)); hi, lo = k[(hag[k] > 2.5) & (c[k] == 1)], k[c[k] == 2]; best = (0, 0, 0)
        if len(hi) > 50 and d < Z1 - 3:
            hi_, lo_ = hi[::max(1, len(hi) // 6000)], lo[::max(1, len(lo) // 6000)]; kh, kl = len(hi) / len(hi_), len(lo) / max(1, len(lo_))
            for dx in np.arange(-3, 3.01, .25):
                for dz in np.arange(-3, 3.01, .25):
                    Q = affinity.translate(q, dx, dz); prepare(Q); m = contains_xy(Q, x[hi_], z[hi_]).sum() * kh - contains_xy(Q, x[lo_], z[lo_]).sum() * kl
                    if m > best[0]: best = (m, dx, dz)
        lost = max(map(abs, best[1:])) > 2.2      # hidden under trees
        dx, dz = best[1:] if best[0] and not lost else SHIFT; q = affinity.translate(q, dx, dz); inb |= contains_xy(q.buffer(2), x, z)
        if d > Z1 - 3: q = q.intersection(box(X0, Z0, X1 - 1, Z1 - 1)); q = max(q.geoms, key=lambda v: v.area) if hasattr(q, 'geoms') else q      # cut at the edge of the map
        if q.is_empty or q.area < 15: continue
        base = float(ground(*np.array(q.exterior.coords).T).min()); roof = k[contains_xy(q.buffer(-1), x[k], z[k])]; roof = roof[hag[roof] > 2.5]; lv = t.get('building:levels'); ok = len(roof) > 50 and not lost
        h = float(np.percentile(y[roof], 60)) - base if ok else 4.5; top = float(np.percentile(y[roof], 99)) - base if ok else h
        out['buildings'].append(item | dict(pts=[[round(float(m), 2), round(float(n), 2)] for m, n in q.exterior.coords], h=round(h, 2), top=round(top, 2), base=round(base, 2), levels=float(lv) if lv else None, heightSource='lidar' if ok else 'osm', shift=[float(dx), float(dz)]))
    elif t.get('highway') in WIDTH: out['roads'].append(item | dict(pts=[[round(float(a + SHIFT[0]), 2), round(float(b + SHIFT[1]), 2)] for a, b in r], kind=t['highway'], w=WIDTH[t['highway']]))
# trees: the same search as build_outer.py; in the woods, where nobody walks, only the bigger ones
v = (hag > 2.5) & (hag < 35) & ~inb & (c != 17) & (z > Z0); a, b = np.floor(x[v] - X0).astype(int), np.floor(z[v] - Z0).astype(int); cw, ch = int(X1 - X0), int(Z1 - Z0); k = (a >= 0) & (a < cw) & (b >= 0) & (b < ch)
M, cnt = np.zeros((ch, cw)), np.zeros((ch, cw)); np.maximum.at(M, (b[k], a[k]), hag[v][k]); np.add.at(cnt, (b[k], a[k]), 1); T = gaussian_filter(M, 1.); peak = (T == maximum_filter(T, 5)) & (T > 2.2) & (gaussian_filter(cnt, 1.5) > 1.); trees = []
main = [LineString(r['pts']) for r in w['roads'] + u['roads'] + out['roads'] if r['kind'] == 'secondary']; prev = [t for t in w['trees'] + u['trees'] if t[1] > Z0 - 6]
for r, q in sorted(zip(*np.nonzero(peak)), key=lambda a: -T[a]):
    X, Z = X0 + q + .5, Z0 + r + .5; h = float(M[max(r - 1, 0):r + 2, max(q - 1, 0):q + 2].max()); size = (T[max(r - 6, 0):r + 7, max(q - 6, 0):q + 7] > h * .45).sum(); R = min(max(math.sqrt(size / math.pi), 1.), h * .5); d = min(l.distance(Point(X, Z)) for l in main)
    if d < 12 or R < h * .13 or (h < 4 and size < 5): continue      # lamp and signal poles
    wood = X > 30 or X < -310; near = min((math.hypot(X - t[0], Z - t[1]) for t in trees + prev), default=99)
    if near < (max(6.5, R * 1.35) if wood else 3) or (wood and h < 5): continue
    trees.append([round(float(X), 1), round(float(Z), 1), round(h, 1), round(R * (1.15 if wood else 1), 1)])
out['trees'] = trees; cm = np.round(H[1:].ravel() * 100).astype('i4'); out['h'] = base64.b64encode(np.diff(cm, prepend=0).astype('<i2').tobytes()).decode()      # centimetres, each as the step from the one before
(D / 'south.json').write_text(json.dumps(out, separators=(',', ':')))
print({k: len(v) for k, v in out.items() if isinstance(v, list)}, 'heights', H.min().round(2), H.max().round(2), 'biggest step', np.abs(np.diff(cm)).max(), 'bytes', (D / 'south.json').stat().st_size)
for b in out['buildings']: print(b['id'], b.get('name'), 'base', b['base'], 'h', b['h'], 'top', b['top'], b['levels'], b['heightSource'], b['shift'], [round(v) for v in Polygon(b['pts']).bounds])
print('trees round the hall', sum(-310 < t[0] < -30 for t in trees))
