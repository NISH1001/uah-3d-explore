"""The part of campus outside the first map: north to z -520 and east to x 590 (Charger Union, Charger Village).
Ground, roof heights and trees from the USGS 2024 lidar (public domain), outlines and footpaths from OpenStreetMap (ODbL).
world.json and height.bin are only read: every point already in the game keeps its place and height.

  python -I tools/build_outer.py west.laz east.laz     # tiles 16S_ED_3242 and 16S_ED_3342 of AL_19County_B24
"""
import base64, json, math, sys
from pathlib import Path
import numpy as np
from scipy.interpolate import griddata
from scipy.ndimage import gaussian_filter, maximum_filter
from shapely import contains_xy, affinity, prepare
from shapely.geometry import LineString, Point, Polygon, box

ROOT = Path(__file__).resolve().parent.parent
w = json.loads((ROOT / 'public/data/world.json').read_text()); g, o = w['grid'], w['origin']; C = g['cell']
X0, Z0, OX1, Z1 = g['x0'], g['z0'], g['x0'] + (g['nx'] - 1) * C, g['z0'] + (g['nz'] - 1) * C
N, E = 60, 110; NZ0, X1 = Z0 - N * C, OX1 + E * C      # rows added to the north, columns added to the east
p = math.radians(o['lat']); MLAT = 111132.92 - 559.82 * math.cos(2 * p) + 1.175 * math.cos(4 * p); MLON = 111412.84 * math.cos(p) - 93.5 * math.cos(3 * p)
new = lambda x, z: (x > OX1) | (z < Z0)

def scan(path):
    import laspy
    from pyproj import Transformer
    las = laspy.read(path); crs = las.header.parse_crs(); h = crs.sub_crs_list[0] if crs.is_compound else crs
    c = np.asarray(las.classification); k = ~np.isin(c, (7, 18)); X, Y = np.asarray(las.x)[k], np.asarray(las.y)[k]; y, c, n = np.asarray(las.z)[k], c[k], np.asarray(las.number_of_returns)[k]
    lon, lat = Transformer.from_crs(h, 4326, always_xy=True).transform(X, Y); x, z = (lon - o['lon']) * MLON, -(lat - o['lat']) * MLAT
    k = (x > X0 - 5) & (x < X1 + 5) & (z > NZ0 - 5) & (z < Z1 + 5) & ((x > OX1 - 14) | (z < Z0 + 14)); return np.column_stack([x[k], z[k], y[k] - g['baseElevation'], c[k], n[k]])

P = np.concatenate([scan(a) for a in sys.argv[1:]]); x, z, y, c = P[:, 0], P[:, 1], P[:, 2], P[:, 3]; print('points', len(x), x.min(), x.max(), z.min(), z.max())
nx, nz = g['nx'] + E, g['nz'] + N; gx, gz = np.meshgrid(X0 + np.arange(nx) * C, NZ0 + np.arange(nz) * C)
q = c == 2; i = np.round((z[q] - NZ0) / C).astype(int) * nx + np.round((x[q] - X0) / C).astype(int); ok = (np.abs(x[q] - (X0 + X1) / 2) < (X1 - X0) / 2 + .9) & (np.abs(z[q] - (NZ0 + Z1) / 2) < (Z1 - NZ0) / 2 + .9)
s, n = np.bincount(i[ok], y[q][ok], nx * nz), np.bincount(i[ok], minlength=nx * nz); have = n > 0; want = new(gx, gz) | (gx > OX1 - 14) | (gz < Z0 + 14)
G = np.column_stack([gx.ravel(), gz.ravel()]); H = np.zeros(nx * nz); t = want.ravel(); src = have
H[t] = griddata(G[src], s[src] / n[src], G[t], 'linear'); bad = t & np.isnan(H); print('measured', round(float(have[t].mean()), 3), 'beyond the scan', int(bad.sum()))
if bad.any(): H[bad] = griddata(G[src], s[src] / n[src], G[bad], 'nearest')
H = H.reshape(nz, nx); F = gaussian_filter(H, .6)
old = np.fromfile(ROOT / 'public/data/height.bin', '<f4').reshape(g['nz'], g['nx'])
# meet the old edge exactly and let what little differs fade out over 12 m
gapE = old[:, -1] - F[N:, g['nx'] - 1]; gapN = old[0] - F[N, :g['nx']]; print('seam east', np.percentile(gapE, [0, 5, 50, 95, 100]).round(2), 'north', np.percentile(gapN, [0, 5, 50, 95, 100]).round(2))
dx, dz = np.clip(gx - OX1, 0, None), np.clip(Z0 - gz, 0, None); f = np.clip(1 - np.maximum(dx, dz) / 12, 0, 1); f = f * f * (3 - 2 * f)
row = np.clip(np.arange(nz) - N, 0, g['nz'] - 1); col = np.clip(np.arange(nx), 0, g['nx'] - 1); H = F + f * np.where(dx >= dz, gapE[row][:, None], gapN[col][None, :]); H[N:, :g['nx']] = old
def ground(a, b):
    u, v = np.clip((np.asarray(a) - X0) / C, 0, nx - 1.001), np.clip((np.asarray(b) - NZ0) / C, 0, nz - 1.001); i, j = u.astype(int), v.astype(int); u, v = u - i, v - j
    return (H[j, i] * (1 - u) + H[j, i + 1] * u) * (1 - v) + (H[j + 1, i] * (1 - u) + H[j + 1, i + 1] * u) * v
hag = y - ground(x, z)

WIDTH = dict(trunk=11, secondary=12, tertiary=9, unclassified=7.5, residential=7, service=5.5, footway=2.2, cycleway=2.5, steps=2.2)
SHIFT = (.9, 1.1)      # the scan lies this far from OpenStreetMap here (plaza, SSB, Charger Village, Charger Union agree within .5 m)
have = {q['id'] for k in ('buildings', 'roads', 'parking') for q in w[k]}; out = dict(north=N, east=E, buildings=[], roads=[], parking=[]); area = box(X0, NZ0, X1, Z1); inb = np.zeros(len(x), bool)
for e in json.loads((ROOT / 'data/osm-campus.json').read_text())['elements']:
    t = e.get('tags', {})
    if e['type'] != 'way' or len(e.get('geometry', [])) < 2: continue
    r = np.array([[(a['lon'] - o['lon']) * MLON, -(a['lat'] - o['lat']) * MLAT] for a in e['geometry']]); L = LineString(r)
    if not L.intersects(area) or not new(r[:, 0], r[:, 1]).any(): continue
    if 'building' in t and e['id'] in have: q = Polygon(r).buffer(2); inb |= contains_xy(q, x, z); continue
    if e['id'] in have: continue
    item = dict(id=e['id']) | ({'name': t['name']} if t.get('name') else {})
    if 'building' in t and len(r) > 3:
        q = Polygon(r); a, b, c1, d = q.bounds; k = np.flatnonzero((x > a - 6) & (x < c1 + 6) & (z > b - 6) & (z < d + 6)); hi, lo = k[(hag[k] > 2.5) & (c[k] == 6)], k[c[k] == 2]
        if len(hi) < 50: hi = k[(hag[k] > 2.5) & (P[k, 4] == 1)]
        best = (0, 0, 0)
        if len(hi) > 50:
            hi_, lo_ = hi[::max(1, len(hi) // 6000)], lo[::max(1, len(lo) // 6000)]; kh, kl = len(hi) / len(hi_), len(lo) / max(1, len(lo_))
            for u in np.arange(-3, 3.01, .25):
                for v in np.arange(-3, 3.01, .25):
                    Q = affinity.translate(q, u, v); prepare(Q); m = contains_xy(Q, x[hi_], z[hi_]).sum() * kh - contains_xy(Q, x[lo_], z[lo_]).sum() * kl
                    if m > best[0]: best = (m, u, v)
        u, v = best[1:] if best[0] else SHIFT; q = affinity.translate(q, u, v); inb |= contains_xy(q.buffer(2), x, z); base = float(ground(*np.array(q.exterior.coords).T).min())
        roof = k[contains_xy(q.buffer(-1), x[k], z[k])]; roof = roof[hag[roof] > 2.5]; lv = t.get('building:levels')
        h = float(np.percentile(y[roof], 60)) - base if len(roof) > 50 else float(t.get('height', 7)); top = float(np.percentile(y[roof], 99)) - base if len(roof) > 50 else h
        out['buildings'].append(item | dict(pts=[[round(float(m), 2), round(float(n), 2)] for m, n in q.exterior.coords], h=round(h, 2), top=round(top, 2), base=round(base, 2), levels=float(lv) if lv else None, heightSource='lidar' if len(roof) > 50 else 'osm', shift=[float(u), float(v)]))
    else:
        r = [[round(float(a + SHIFT[0]), 2), round(float(b + SHIFT[1]), 2)] for a, b in r]
        if t.get('highway') in WIDTH: out['roads'].append(item | dict(pts=r, kind=t['highway'], w=WIDTH[t['highway']]))
        elif t.get('amenity') == 'parking': out['parking'].append(item | dict(pts=r))
# trees: the same search as build_map.py, new ground only
v = (hag > 2.5) & (hag < 35) & ~inb & (c != 6) & (c != 17); a, b = np.floor(x[v] - X0).astype(int), np.floor(z[v] - NZ0).astype(int); cw, ch = int(X1 - X0), int(Z1 - NZ0); k = (a >= 0) & (a < cw) & (b >= 0) & (b < ch)
M, cnt = np.zeros((ch, cw)), np.zeros((ch, cw)); np.maximum.at(M, (b[k], a[k]), hag[v][k]); np.add.at(cnt, (b[k], a[k]), 1); S = gaussian_filter(M, 1.); peak = (S == maximum_filter(S, 5)) & (S > 2.8) & (gaussian_filter(cnt, 1.5) > 1.)
main = [LineString(r['pts']) for r in w['roads'] + out['roads'] if r['kind'] == 'secondary']; hard = [LineString(r['pts']).buffer(r['w'] / 2 + .3) for r in w['roads'] + out['roads'] if r['kind'] not in ('footway', 'cycleway', 'steps')] + [Polygon(r['pts']) for r in out['parking'] if len(r['pts']) > 3]; trees = []
for r, q in zip(*np.nonzero(peak)):
    X, Z = X0 + q + .5, NZ0 + r + .5
    if not new(X, Z): continue
    h = float(M[max(r - 1, 0):r + 2, max(q - 1, 0):q + 2].max()); size = (S[max(r - 6, 0):r + 7, max(q - 6, 0):q + 7] > h * .45).sum(); R = min(max(math.sqrt(size / math.pi), 1.2), h * .5); d = min(l.distance(Point(X, Z)) for l in main)
    if math.hypot(X - 386.25, Z + 148.45) < 32 or d < 8 or (d < 15 and R < h * .22) or R < h * .13 or any(l.contains(Point(X, Z)) for l in hard): continue      # pergolas, lamp and signal poles
    trees.append([round(float(X), 1), round(float(Z), 1), round(h, 1), round(R, 1)])
out['trees'] = trees; keep = np.concatenate([H[:N].ravel(), H[N:, g['nx']:].ravel()]); cm = np.round(keep * 100).astype('i4'); out['h'] = base64.b64encode(np.diff(cm, prepend=0).astype('<i2').tobytes()).decode()      # centimetres, each as the step from the one before: the north rows, then the east columns
(ROOT / 'public/data/outer.json').write_text(json.dumps(out, separators=(',', ':')))
print({k: len(v) for k, v in out.items() if isinstance(v, list)}, 'heights', keep.min().round(2), keep.max().round(2), 'biggest step', np.abs(np.diff(cm)).max())
for b in out['buildings']: print(b['id'], b.get('name'), 'base', b['base'], 'h', b['h'], 'top', b['top'], b['levels'], b['heightSource'], b['shift'], [round(v) for v in Polygon(b['pts']).bounds])
