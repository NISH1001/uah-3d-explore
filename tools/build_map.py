"""Turn OpenStreetMap + USGS lidar into the game's world data.

  python tools/build_map.py [scan.laz]

Local frame: metres, x = east, z = south, y = up (relative to BASE_ELEV).
Without a scan the terrain is flat and heights come from OSM tags.
"""
import json, math, sys
from pathlib import Path
import numpy as np
from shapely.geometry import Polygon, LineString, box, Point
from shapely import contains_xy, distance, points

ROOT = Path(__file__).resolve().parent.parent
LAT0, LON0 = 34.7232, -86.6440
X0, X1, Z0, Z1, CELL = -410.0, 370.0, -400.0, 410.0, 2.0
p = math.radians(LAT0)
MLAT = 111132.92 - 559.82 * math.cos(2 * p) + 1.175 * math.cos(4 * p)
MLON = 111412.84 * math.cos(p) - 93.5 * math.cos(3 * p)
BOUNDS = box(X0, Z0, X1, Z1)
WIDTH = dict(trunk=11, secondary=12, tertiary=9, unclassified=7.5, residential=7,
             service=5.5, footway=2.2, cycleway=2.5, steps=2.2)

def local(lon, lat):
    return (np.asarray(lon) - LON0) * MLON, -(np.asarray(lat) - LAT0) * MLAT

def ring(e):
    x, z = local([g['lon'] for g in e['geometry']], [g['lat'] for g in e['geometry']])
    return [[round(float(a), 2), round(float(b), 2)] for a, b in zip(x, z)]

def num(v):
    try: return float(str(v).split()[0])
    except (ValueError, IndexError): return None

def read_osm():
    out = dict(buildings=[], water=[], roads=[], parking=[], sites=[], trees=[])
    for e in json.loads((ROOT / 'data/osm-campus.json').read_text())['elements']:
        t = e.get('tags', {})
        if e['type'] == 'node':
            x, z = local(e['lon'], e['lat'])
            if t.get('natural') == 'tree' and BOUNDS.contains(Point(x, z)):
                out['trees'].append([round(float(x), 2), round(float(z), 2), 8.0, 3.0])
            continue
        if e['type'] != 'way' or len(e.get('geometry', [])) < 2: continue
        r = ring(e)
        if not LineString(r).intersects(BOUNDS): continue
        item = dict(id=e['id'], name=t.get('name'), pts=r)
        if 'building' in t:
            lv = num(t.get('building:levels'))
            h = num(t.get('height')) or (lv * 4 if lv else 7)
            out['buildings'].append(item | dict(h=h, levels=lv, base=0, heightSource='osm'))
        elif t.get('natural') == 'water': out['water'].append(item | dict(level=0))
        elif t.get('highway') in WIDTH:
            out['roads'].append(item | dict(kind=t['highway'], w=WIDTH[t['highway']]))
        elif t.get('amenity') == 'parking': out['parking'].append(item)
        elif t.get('landuse') == 'construction': out['sites'].append(item)
    return out

def load_scan(path):
    import laspy
    from pyproj import Transformer
    las = laspy.read(path)
    crs = las.header.parse_crs()
    h = crs.sub_crs_list[0] if crs.is_compound else crs
    lon, lat = Transformer.from_crs(h, 4326, always_xy=True).transform(np.asarray(las.x), np.asarray(las.y))
    x, z = local(lon, lat)
    k = (x > X0 - 5) & (x < X1 + 5) & (z > Z0 - 5) & (z < Z1 + 5)
    c = np.asarray(las.classification)
    k &= ~np.isin(c, (7, 18))
    return x[k], z[k], np.asarray(las.z)[k], c[k], np.where(np.asarray(las.number_of_returns)[k] == 1, np.asarray(las.intensity)[k].astype('i4'), -1)   # canopy splits pulses and dims them

def fill(tot, cnt):
    from scipy.ndimage import gaussian_filter
    out = np.zeros_like(tot); todo = np.ones(tot.shape, bool)
    for s in (1.2, 3, 7, 16):   # widen only where nothing was measured
        c = gaussian_filter(cnt, s); v = gaussian_filter(tot, s); ok = todo & (c > .06); out[ok] = v[ok] / c[ok]; todo &= ~ok
    out[todo] = 1000; return out.astype('f4')

def apply_scan(out, path):
    from scipy.interpolate import griddata
    from scipy.ndimage import gaussian_filter, maximum_filter
    x, z, y, c, inten = load_scan(path)
    print('points', len(x), 'classes', dict(zip(*[a.tolist() for a in np.unique(c, return_counts=True)])))
    nx, nz = int((X1 - X0) / CELL) + 1, int((Z1 - Z0) / CELL) + 1
    gx, gz = np.meshgrid(X0 + np.arange(nx) * CELL, Z0 + np.arange(nz) * CELL)
    g = c == 2
    n5x, n5z = int((X1 - X0) * 2), int((Z1 - Z0) * 2)
    g1 = g & (inten >= 0); a, b = np.floor((x[g1] - X0) * 2).astype(int), np.floor((z[g1] - Z0) * 2).astype(int)
    k = (a >= 0) & (a < n5x) & (b >= 0) & (b < n5z); f = b[k] * n5x + a[k]
    tot = np.bincount(f, inten[g1][k].astype(float), n5x * n5z); cnt = np.bincount(f, minlength=n5x * n5z)
    # normalised smoothing fills cells without a return
    np.save(ROOT / 'data/reflectance.npy', fill(tot.reshape(n5z, n5x), cnt.reshape(n5z, n5x).astype(float)))
    i = (np.round((z[g] - Z0) / CELL) * nx + np.round((x[g] - X0) / CELL)).astype(int)
    ok = (np.round((x[g] - X0) / CELL) >= 0) & (np.round((x[g] - X0) / CELL) < nx) & (i >= 0) & (i < nx * nz)
    s = np.bincount(i[ok], y[g][ok], nx * nz); n = np.bincount(i[ok], minlength=nx * nz)
    have = n > 0
    P = np.column_stack([gx.ravel(), gz.ravel()])
    vals = s[have] / n[have]
    H = griddata(P[have], vals, P, 'linear')
    bad = np.isnan(H)
    if bad.any(): H[bad] = griddata(P[have], vals, P[bad], 'nearest')
    H = gaussian_filter(H.reshape(nz, nx), 0.6)
    base = float(np.median(H)); H -= base; y = y - base

    def ground(px, pz):
        fx = np.clip((np.asarray(px) - X0) / CELL, 0, nx - 1.001); fz = np.clip((np.asarray(pz) - Z0) / CELL, 0, nz - 1.001)
        a, b = fx.astype(int), fz.astype(int); u, v = fx - a, fz - b
        return (H[b, a] * (1 - u) + H[b, a + 1] * u) * (1 - v) + (H[b + 1, a] * (1 - u) + H[b + 1, a + 1] * u) * v

    hag = y - ground(x, z)
    inb = np.zeros(len(x), bool)
    for b in out['buildings']:
        poly = Polygon(b['pts']); q = np.array(b['pts'])
        b['base'] = round(float(ground(q[:, 0], q[:, 1]).min()), 2)
        x0, z0, x1, z1 = poly.bounds
        near = np.flatnonzero((x > x0 - 3) & (x < x1 + 3) & (z > z0 - 3) & (z < z1 + 3))
        inb[near[contains_xy(poly.buffer(2), x[near], z[near])]] = True
        roof = near[contains_xy(poly.buffer(-1), x[near], z[near])]
        roof = roof[hag[roof] > 2.5]
        if len(roof) > 50:
            b['h'] = round(float(np.percentile(y[roof], 60)) - b['base'], 2)
            b['top'] = round(float(np.percentile(y[roof], 99)) - b['base'], 2)
            b['heightSource'] = 'lidar'
    # NSSTC forecourt is level and flush with the lobby floor (2.47 m); its stone wall holds the hill, a step the 2 m grid smears
    q = (gx > -122.9) & (gx < -109) & (gz > -151) & (gz < -127); H[q] = next(b['base'] for b in out['buildings'] if b['id'] == 87457193) + 2.49
    fl = H[q][0]; top = fl + 2.63
    at = lambda px, pz: (round((pz - Z0) / CELL), round((px - X0) / CELL))
    for cz in (-132, -130, -128, -126):   # cut the stair trench; the steps themselves are in the building model
        for cx, cy in ((-130, top), (-128, top), (-126, fl + 1.1), (-124, fl), (-122, fl)): H[at(cx, cz)] = cy
    for cz in range(-126, -116, 2):
        for cx, cy in ((-122, .2), (-120, .1)): H[at(cx, cz)] = min(H[at(cx, cz)], fl + cy)
    q = ((gx > -87) & (gx < -78) & (gz > -189) & (gz < -183)) | ((gx > -84) & (gx < -75) & (gz > -193) & (gz < -186)); H[q] = H[at(-84, -186)] = fl - 1.33   # level pad at the back door
    q = (gx >= -78) & (gx < -67) & (gz > -193) & (gz < -181); H[q] = (fl - 1.33) - .32 * np.clip((gx[q] + 78) / 11, 0, 1)   # and level ground out to the lot
    q = (gx >= -112.5) & (gx < -109) & (gz > -227) & (gz < -221); H[q] = fl - 1.27   # room for the stairs down to the west badge door
    for w in out['water']:
        poly = Polygon(w['pts'])
        edge = np.array([poly.exterior.interpolate(d).coords[0] for d in np.arange(0, poly.length, 2)])
        w['level'] = round(float(np.percentile(ground(edge[:, 0], edge[:, 1]), 20)), 2)
    for w in out['water']:
        poly = Polygon(w['pts'])
        m = contains_xy(poly, gx, gz)
        d = distance(points(gx[m], gz[m]), poly.exterior)
        H[m] = w['level'] - np.minimum(0.15 + d * 0.22, 2.6)
    # Holmes Avenue bridge: the deck is a separate structure, so the ground below it is the road underneath
    p0 = np.array([134.42, -350.10]); u = np.array([162.80, -369.79])-p0; u /= np.hypot(*u); nn = np.array([-u[1], u[0]]); SK = .508
    S_, T_ = (x-p0[0])*u[0]+(z-p0[1])*u[1], (x-p0[0])*nn[0]+(z-p0[1])*nn[1]; m = (c == 17) & (np.abs(S_-15) < 40) & (np.abs(T_-3) < 12); A = np.c_[np.ones(m.sum()), S_[m], T_[m], S_[m]**2]; yy = y[m]; keep = np.ones(len(yy), bool)
    for _ in range(6): co = np.linalg.lstsq(A[keep], yy[keep], rcond=None)[0]; keep = np.abs(yy-A@co) < .08
    out['bridge'] = dict(name='Holmes Avenue', p0=p0.tolist(), u=u.tolist(), n=nn.tolist(), skew=SK, co=[float(v) for v in co]); print('bridge fit', keep.mean().round(3), co.round(4))
    s, t = (gx-p0[0])*u[0]+(gz-p0[1])*u[1], (gx-p0[0])*nn[0]+(gz-p0[1])*nn[1]; q = s+SK*t; top = co[0]+co[1]*s+co[2]*t+co[3]*s*s; w = (t > -7.2) & (t < 12.4)
    k = w & (q > .9) & (q < 36.4); H[k] = (-2.1-.022*(t-2)+.45*np.clip(np.abs(q-17.9)-10.5, 0, None))[k]
    for d in (.9-q, q-36.4): k = w & (d >= 0) & (d < 12); f = np.clip((12-d)/7, 0, 1); H[k] = (H*(1-f)+(top-.05)*f)[k]
    v = (hag > 2.5) & (hag < 35) & ~inb & (c != 6) & (c != 17) & ~((np.abs(T_-2.6) < 11) & (np.abs(S_-17) < 24))
    cw, ch = int(X1 - X0), int(Z1 - Z0)
    a, b = np.floor(x[v] - X0).astype(int), np.floor(z[v] - Z0).astype(int)
    k = (a >= 0) & (a < cw) & (b >= 0) & (b < ch)
    C = np.zeros((ch, cw)); np.maximum.at(C, (b[k], a[k]), hag[v][k])
    cnt = np.zeros((ch, cw)); np.add.at(cnt, (b[k], a[k]), 1)
    S = gaussian_filter(C, 1.0)
    peak = (S == maximum_filter(S, 5)) & (S > 2.8) & (gaussian_filter(cnt, 1.5) > 1.0)
    trees = []
    for r, q in zip(*np.nonzero(peak)):
        h = float(C[max(r - 1, 0):r + 2, max(q - 1, 0):q + 2].max())
        area = (S[max(r - 6, 0):r + 7, max(q - 6, 0):q + 7] > h * 0.45).sum()
        trees.append([round(X0 + q + .5, 1), round(Z0 + r + .5, 1), round(h, 1), round(min(max(math.sqrt(area / math.pi), 1.2), h * .5), 1)])
    for t in trees:   # canopy over the NSSTC stairs belongs to the tree in the bed beside them
        if -131 < t[0] < -119 and -132.5 < t[1] < -125.6: t[0], t[1] = -119.9, -124.6
    # signal and lamp poles over the main roads read as thin trees; the back entrance recess has a hedge, and the yard beside it holds generators
    from shapely.geometry import LineString, Point
    main = [LineString(r['pts']) for r in out['roads'] if r['kind'] == 'secondary']
    def real(t):
        d = min(l.distance(Point(t[0], t[1])) for l in main); return d > 8 and not (d < 15 and t[3] < t[2]*.22) and not (-84 < t[0] < -59 and -192 < t[1] < -177)
    n = len(trees); trees = [t for t in trees if real(t)]; print('dropped', n-len(trees), 'false trees')
    out['trees'] = trees
    return H, base

out = read_osm()
out['roads'].append(dict(id=3, name='NSSTC back walk', kind='footway', w=1.9, pts=[[-83, -186.1], [-78, -186.0], [-72, -185.4], [-69, -182.7], [-68.1, -178.5], [-66.24, -175.51]]))
for r in out['roads']:   # Holmes: follow the middle of the real roadway (lidar), which OpenStreetMap draws a few metres off
    if r['id'] == 384343742: r['pts'] = [[5.68, -317.39], [19.81, -319], [52.75, -322.5], [75.7, -327], [106.91, -334], [135.96, -347.88]]; r['w'] = 16
    if r['id'] == 70930943: r['pts'] = [[135.96, -347.88], [164.34, -367.57]]; r['w'] = 16; r['bridge'] = True
    if r['id'] == 70930942: r['pts'] = [[164.34, -367.57], [170, -371.5]]; r['w'] = 16
    if r['id'] in (7824402, 184049917): r['pts'] = [[170, -371.5] if p == [167.97, -373.25] else p for p in r['pts']]
out['roads'].append(dict(id=2, name='NSSTC hill stairs', kind='footway', w=5.0, pts=[[-128.5, -129], [-120.5, -129]]))
out['roads'].append(dict(id=1, name='NSSTC front walk', kind='footway', w=9, pts=[[-115.6, -129.6], [-115.6, -146]]))
nx, nz = int((X1 - X0) / CELL) + 1, int((Z1 - Z0) / CELL) + 1
H, base = apply_scan(out, sys.argv[1]) if len(sys.argv) > 1 else (np.zeros((nz, nx)), None)
if base is None:
    gx, gz = np.meshgrid(X0 + np.arange(nx) * CELL, Z0 + np.arange(nz) * CELL)
    for w in out['water']:
        poly = Polygon(w['pts']); w['level'] = -0.4
        m = contains_xy(poly, gx, gz)
        H[m] = -0.4 - np.minimum(0.15 + distance(points(gx[m], gz[m]), poly.exterior) * 0.22, 2.6)
out['grid'] = dict(x0=X0, z0=Z0, cell=CELL, nx=nx, nz=nz, baseElevation=base)
out['origin'] = dict(lat=LAT0, lon=LON0)
(ROOT / 'public/data/world.json').write_text(json.dumps(out, separators=(',', ':')))
H.astype('<f4').tofile(ROOT / 'public/data/height.bin')
print({k: len(v) for k, v in out.items() if isinstance(v, list)}, 'relief', H.min(), H.max())
for b in out['buildings']: print(b['id'], b['name'], b['h'], b.get('top'), b['heightSource'])
for w in out['water']: print('water', w['id'], w['level'])
