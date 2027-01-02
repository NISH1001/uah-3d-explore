"""Clean ground for the streets of houses north of Holmes Avenue: what tools/build_east.py reads off the lidar dot by dot becomes streets of even width with rounded corners, driveways and
lots with straight edges, and lines for the kerbs. Also the houses along Brickell Road that the two grounds share, fitted like the others, and the colour of every roof (a class, no picture).
Reads and rewrites public/data/east.json; the maps before it are only read.

  python -I tools/build_east_pave.py osm.json south.laz north.laz roofs.json
"""
import base64, io, json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label, gaussian_filter, median_filter, binary_opening, binary_closing, maximum_filter, find_objects
from shapely import affinity, contains_xy, prepare
from shapely.geometry import LineString, MultiPoint, Point, Polygon, box
from shapely.ops import linemerge, unary_union

ROOT = Path(__file__).resolve().parent.parent; D = ROOT / 'public/data'; e = json.loads((D / 'east.json').read_text()); uf = json.loads((D / 'ufc.json').read_text()); E = .4
OLD = Path(sys.argv[5]) if len(sys.argv) > 5 else None      # the ground pictures of build_east.py, once this has replaced them
if OLD and OLD.exists(): e['parts'] = [p | dict(ground=q) for p, q in zip(e['parts'], json.loads(OLD.read_text()))]
elif OLD: OLD.write_text(json.dumps([p['ground'] for p in e['parts']]))
X0, X1, Z0, Z1 = 740, 1236, -1352, -130; W, H = round((X1 - X0) / E), round((Z1 - Z0) / E); K = np.zeros((H, W), 'u1')
def pic(p): a = np.asarray(Image.open(io.BytesIO(base64.b64decode(p['ground']))).convert('RGB')); return np.where(a[..., 1] > 127, 2, np.where(a[..., 0] > 127, 1, 0)).astype('u1')
def lay(a, x0, z0): j, i = round((x0 - X0) / E), round((z0 - Z0) / E); b = a[max(0, -i):, max(0, -j):]; i, j = max(i, 0), max(j, 0); b = b[:H - i, :W - j]; K[i:i + b.shape[0], j:j + b.shape[1]] = b
a = pic(uf['parts'][0]); a = np.asarray(Image.fromarray(a)); lay(a, uf['parts'][0]['x0'], uf['parts'][0]['z0'])
for p in e['parts']: lay(pic(p), p['x0'], p['z0'])
at = lambda x, z: K[min(H - 1, max(0, int((z - Z0) / E))), min(W - 1, max(0, int((x - X0) / E)))]

# ---- the streets: their middle where the black top lies in the scan, evenly wide
WAYS = {r['id']: r for r in e['roads'] + uf['roads'] if r['kind'] in ('residential',) and any(X0 < x < X1 and Z0 + 40 < z < -484 for x, z in r['pts'])}; off = {}
WIDE = {7825263: 7.6}; KERB = 8.5
def shifts(pts, n=6.4):
    L = LineString(pts); out = []
    for s in np.arange(3, L.length - 2, 3):
        a, b = L.interpolate(max(0, s - 2)), L.interpolate(min(L.length, s + 2)); l = a.distance(b); u, v = -(b.y - a.y) / l, (b.x - a.x) / l; p = L.interpolate(s); run = []
        for g in (1, -1):
            d = 0
            while d < n and at(p.x + u * d * g, p.y + v * d * g) == 1: d += .2
            run.append(d)
        out.append((s, (run[0] - run[1]) / 2 if 6.6 < sum(run) < 10.2 and max(run) < n else np.nan))
    return L, np.array(out).reshape(-1, 2)
node = {}
for i, r in WAYS.items():
    L, o = shifts(r['pts']); ok = ~np.isnan(o[:, 1]); m = float(np.median(o[ok, 1])) if ok.sum() > 3 else 0; v = np.where(ok, o[:, 1], m); v = np.array([np.median(v[max(0, k - 5):k + 6]) for k in range(len(v))]) if len(v) else v; off[i] = (L, o[:, 0], np.clip(gaussian_filter(v, 3), -1.6, 1.6) if len(v) else v)
    for k in (0, -1):
        s = 0 if k == 0 else L.length; a, b = L.interpolate(max(0, min(L.length, s))), L.interpolate(6 if k == 0 else max(0, L.length - 6)); u = np.array([b.x - a.x, b.y - a.y]) * (1 if k == 0 else -1); u /= np.hypot(*u); d = float(np.interp(s, off[i][1], off[i][2])) if len(v) else 0; node.setdefault(tuple(r['pts'][k]), []).append((-u[1], u[0], d))
for i, r in WAYS.items():      # a street that runs through where another ends pulls that end along
    L = off[i][0]
    for q in node:
        s = L.project(Point(q))
        if L.distance(Point(q)) < .05 and 1 < s < L.length - 1 and len(off[i][1]): a, b = L.interpolate(s - 1), L.interpolate(s + 1); l = a.distance(b); node[q].append((-(b.y - a.y) / l, (b.x - a.x) / l, float(np.interp(s, off[i][1], off[i][2]))))
move = {q: np.linalg.lstsq(np.array([[a, b] for a, b, _ in v] + [[.15, 0], [0, .15]]), np.array([d for *_, d in v] + [0, 0]), rcond=None)[0] for q, v in node.items()}; ways = {}
for q in node:      # where it meets a main road it stays: that road is drawn elsewhere
    if any(r['kind'] == 'secondary' and LineString(r['pts']).distance(Point(q)) < 1 for r in e['roads'] + uf['roads']): move[q] = np.zeros(2)
for i, r in WAYS.items():
    L, s0, v = off[i]; S = sorted({0, L.length, *[L.project(Point(p)) for p in r['pts']], *np.arange(12, L.length - 8, 12)}); P = []
    for s in S:
        p = L.interpolate(s); q = next((q for q in node if math.hypot(q[0] - p.x, q[1] - p.y) < .05), None)
        if q: P.append((q[0] + move[q][0], q[1] + move[q][1])); continue
        a, b = L.interpolate(max(0, s - 1)), L.interpolate(min(L.length, s + 1)); l = a.distance(b); d = float(np.interp(s, s0, v)) if len(v) else 0; P.append((p.x - (b.y - a.y) / l * d, p.y + (b.x - a.x) / l * d))
    keep = {k for k, s in enumerate(S) if any(math.hypot(q[0] - L.interpolate(s).x, q[1] - L.interpolate(s).y) < .05 for q in node)}; Q = []; k0 = 0
    for k in sorted(keep | {0, len(S) - 1}):
        if k > k0: Q += list(LineString(P[k0:k + 1]).simplify(.12).coords)[:-1]; k0 = k
    ways[i] = [[round(a, 2), round(b, 2)] for a, b in Q + [P[-1]]]
print('streets', len(ways), 'biggest shift', max(float(np.hypot(*m)) for m in move.values()))
HOLMES = Polygon([[806, -489.5], [830, -489.4], [900, -489.3], [1010, -488.6], [1120, -488], [1240, -487.3], [1240, -475.9], [1120, -476.6], [1010, -477.2], [900, -477.7], [830, -477.9], [798, -478.2]])      # src/places/campus/holmes.js
REST = unary_union([LineString(r['pts']).buffer(4.8 if r['kind'] == 'secondary' else {'unclassified': 2.7, 'service': 2.5}[r['kind']], cap_style=2) for r in e['roads'] if r['kind'] in ('secondary', 'unclassified') or r['kind'] == 'service' and not r['pts'][0][1] < -1295])
def curved(p): return LineString(p) if len(p) < 3 else LineString(chaikin(p))
def chaikin(p, n=2):
    for _ in range(n): p = [p[0]] + [q for a, b in zip(p, p[1:]) for q in ((a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75))] + [p[-1]]
    return p
lines = {i: LineString(p) for i, p in ways.items()}; STREET = unary_union([l.buffer(WIDE.get(i, KERB) / 2, cap_style=2, join_style=1) for i, l in lines.items()] + [Point(p[k]).buffer(KERB / 2 - .02) for p in ways.values() for k in (0, -1) if sum(tuple(p[k]) in map(tuple, q) for q in ways.values()) > 1])
area = box(744, Z0, X1 + 8, -120); ROAD = unary_union([STREET, HOLMES]).buffer(4.6, join_style=1).buffer(-4.6, join_style=1)
MOUTH = box(700, -512, 805.9, -400); ROAD = ROAD.difference(MOUTH).intersection(area); ROAD = unary_union([q for q in getattr(ROAD, 'geoms', [ROAD]) if q.area > 40]); prepare(ROAD)      # the corner at Nexus on Holmes is drawn in src/places/campus/holmes.js

# ---- everything else that is paved: patches of the scan with straight edges, run on to the kerb
def outline(m):      # the outlines of a mask, along the edges of its dots
    out = []; m = np.pad(m, 1); h, w = m.shape; right = {}
    for i, j in zip(*np.nonzero(m)):
        for a, b, ok in (((j, i), (j + 1, i), m[i - 1, j]), ((j + 1, i), (j + 1, i + 1), m[i, j + 1]), ((j + 1, i + 1), (j, i + 1), m[i + 1, j]), ((j, i + 1), (j, i), m[i, j - 1])):
            if not ok: right.setdefault(a, []).append(b)
    while right:
        a = next(iter(right)); P = [a]
        while True:
            n = right[P[-1]].pop(); 
            if not right[P[-1]]: del right[P[-1]]
            if n == a: break
            P.append(n)
        out.append([(x - 1, y - 1) for x, y in P])
    return out
def straight(q):
    r = q.minimum_rotated_rectangle
    if q.area > r.area * .8 and q.area < 400: return r
    c = q.buffer(.7, join_style=1).buffer(-1.4, join_style=1).buffer(.7, join_style=1).simplify(.55); return c if not c.is_empty else q.simplify(.5)
TR = e['traced']; HAND = unary_union([Polygon(l).buffer(0) for k in ('black', 'green', 'pale', 'pads') for l in TR[k] if len(l) > 3]).buffer(.3); prepare(HAND)
im = Image.new('L', (W, H)); dr = ImageDraw.Draw(im); px = lambda r: [((m - X0) / E, (n - Z0) / E) for m, n in r]
for q in getattr(ROAD.buffer(.35), 'geoms', [ROAD.buffer(.35)]): dr.polygon(px(q.exterior.coords), fill=1); [dr.polygon(px(h.coords), fill=0) for h in q.interiors]
for l in ([[806, -492.6], [1240, -490.5]], [[798, -475.4], [1240, -474.2]]): dr.line(px(l), fill=1, width=round(3.2 / E))
free = (np.asarray(im) == 0) & (np.arange(W) * E + X0 > 744); free[:, :round((806 - X0) / E)] &= (np.arange(H)[:, None] * E + Z0 < -512); OUT = {1: [], 2: []}
for v, least in ((1, 14), (2, 5)):
    m = (K == v) & free; m = binary_closing(np.pad(m, 6), iterations=2)[6:-6, 6:-6] & free & (K != 3 - v) if v == 2 else m; L, n = label(m)
    for k, s in enumerate(find_objects(L), 1):
        a = L[s] == k
        if a.sum() * E * E < least: continue
        i, j = s[0].start, s[1].start; R = sorted((Polygon([(X0 + (x + j) * E, Z0 + (y + i) * E) for x, y in P]).buffer(0) for P in outline(a) if len(P) > 3), key=lambda q: -q.area); q = R[0].difference(unary_union([h for h in R[1:] if h.area > 6])) if len(R) > 1 else R[0]; q = straight(q)
        for q in getattr(q, 'geoms', [q]):
            if q.geom_type != 'Polygon' or q.area < least * .8: continue
            d = q.distance(ROAD)
            if d < 2.6 and q.area < 900:      # a driveway: on over the last metres, straight across
                near = q.buffer(.01).intersection(ROAD.buffer(d + 1.5))
                if near.area > .5:
                    g = near.centroid; u = ROAD.exterior if ROAD.geom_type == 'Polygon' else min(ROAD.geoms, key=lambda r: r.distance(g)).exterior; p = u.interpolate(u.project(g)); l = math.hypot(p.x - g.x, p.y - g.y) or 1; a = (p.x - g.x) / l, (p.y - g.y) / l; q = unary_union([q, unary_union([near, affinity.translate(near, a[0] * (d + 2.4), a[1] * (d + 2.4))]).convex_hull]).buffer(0)
            OUT[v].append(q)
# between Holmes Avenue and Summer Crossing the scan loses the driveways under the trees: there they are traced on the aerial of January 2026 (tools/east_drives.json: width, sort, middle line)
DR = json.loads((ROOT / 'tools/east_drives.json').read_text()); TOWN = Polygon([[744, -498], [1240, -498], [1240, -1065], [1160, -1065], [1130, -1040], [1085, -1036], [1036, -1047], [1000, -1000], [744, -1000]]); SOUTH = box(806, -475, 1240, -452); HOUSES = unary_union([Polygon(b['pts']) for b in e['buildings'] if b['kind'] in ('house', 'shed', 'detached')]).buffer(-.3)
for v in OUT: OUT[v] = [q for q in OUT[v] if not TOWN.contains(q.centroid)]
strip_ = {k: [LineString(l).buffer(w / 2, cap_style=2, join_style=1) for w, t, l in DR['drives'] if t == k] for k in 'ca'}
def reach(q):      # on over the last metres to the kerb
    d = q.distance(ROAD) if q.distance(ROAD) < q.distance(HOLMES) else 99
    if not .02 < d < 3.4: return q
    near = q.intersection(ROAD.buffer(d + .9)); g = near.centroid; u = ROAD.boundary; p = u.interpolate(u.project(g)); l = math.hypot(p.x - g.x, p.y - g.y) or 1; return unary_union([q, unary_union([near, affinity.translate(near, (p.x - g.x) / l * (d + 1.2), (p.y - g.y) / l * (d + 1.2))]).convex_hull])
OUT[2] += [reach(q) for q in strip_['c']] + [Polygon(p).buffer(1.5).buffer(-1.5) for _, p in DR['lots']]; OUT[1] += [reach(q) for q in strip_['a']]
black, pale = unary_union(OUT[1]).difference(HOUSES), unary_union(OUT[2]).difference(HOUSES).difference(unary_union(OUT[1]).buffer(-.05)); both = unary_union([black, pale, ROAD]); prepare(both)
flare = both.buffer(1.1, join_style=1).buffer(-1.1, join_style=1).difference(both).intersection(ROAD.buffer(2)); pale = unary_union([pale, flare.buffer(.03)]).difference(ROAD.buffer(-.5)); black = black.difference(ROAD.buffer(-.5))
def rings(g, least=2.5):
    out = []
    for q in getattr(g, 'geoms', [g]):
        if q.geom_type != 'Polygon' or q.area < least: continue
        q = q.simplify(.09); out.append([[[round(x, 1), round(z, 1)] for x, z in r.coords][:-1] for r in (q.exterior, *[h for h in q.interiors if Polygon(h).area > 1.5])])
    return out
# kerbs: along the streets, open at the driveways and where the map ends
drives = unary_union([black, pale]).buffer(.25); WALKS = []; edge = ROAD.boundary.difference(drives).difference(REST.buffer(1)).intersection(box(745.5, -1290, X1 - 1, -474)).difference(box(700, -512.3, 806.2, -400)); edge = linemerge([g for g in getattr(edge, 'geoms', [edge]) if g.length > .05]) if edge.geom_type != 'LineString' else edge
KERBS = [[[round(x, 1), round(z, 1)] for x, z in g.simplify(.08).coords] for g in getattr(edge, 'geoms', [edge]) if g.length > 1.6]
# sidewalks: the west side of Brickell Road (aerial of January 2026), and the one along Henderson Road up to University Drive as before
B = linemerge([lines[i] for i in (7822465, 55283363, 55283777)]); B = LineString(sorted(B.coords, key=lambda p: -p[1])); side = [[round(x - KERB / 2 - 2.55, 2), round(z, 2)] for x, z in LineString([p for p in B.coords if p[1] < -505]).simplify(.3).coords]; side = [[784.7, -512]] + [p for p in side if p[1] < -524]; WALKS.append(dict(w=1.25, pts=side))
HEN = LineString(sorted([p for i, l in ways.items() if WAYS[i].get('name', '').startswith('Henderson') and l[0][1] < -1200 for p in l if -1296 < p[1] < -1104], key=lambda p: p[1])); q = max((HEN.parallel_offset(6.4, s) for s in ('left', 'right')), key=lambda l: l.centroid.x); WALKS.append(dict(w=1.5, pts=[[round(x, 2), round(z, 2)] for x, z in q.simplify(.1).coords]))
for w, l in ((1.65, [[830, -491.6], [900, -491.5], [1010, -490.8], [1120, -490.2], [1236, -489.5]]), (1.65, [[830, -475.9], [900, -475.8], [1010, -475.2], [1120, -474.6], [1236, -473.9]])): WALKS.append(dict(w=w, pts=l))
e['pave'] = dict(road=rings(ROAD), black=rings(black, 8), pale=rings(pale, 2), walks=WALKS, kerbs=KERBS); e['moved'] = {str(i): p for i, p in ways.items() if WAYS[i] in uf['roads']}
for i, r in WAYS.items():      # a street that leaves the map keeps its own points: with too few of them its first piece would be dropped
    if any(p[1] < -1340 for p in r['pts']): ways[i] = [list(p) for p in r['pts']]
# drives and alleys that met a street go on meeting it: the street gets a point there again and the other way ends on it
for i, r in WAYS.items():
    for p in r['pts']:
        others = [o for o in e['roads'] + uf['roads'] if o['id'] not in WAYS and o['kind'] != 'footway' and any(math.hypot(p[0] - v[0], p[1] - v[1]) < .05 for v in o['pts'])]
        if not others: continue
        L = LineString(ways[i]); t = L.project(Point(p)); q = L.interpolate(t); q = [round(q.x, 2), round(q.y, 2)]
        if any(o in uf['roads'] for o in others): q = list(p)      # those are kept as they are
        near = [k for k, v in enumerate(ways[i]) if math.hypot(v[0] - q[0], v[1] - q[1]) < .6]
        if near and not any(o in uf['roads'] for o in others): q = list(ways[i][near[0]])
        elif near: ways[i][near[0]] = q
        else: ways[i].insert(sum(L.project(Point(v)) < t for v in ways[i]), q)
        for o in others:
            if o in e['roads']: o['pts'] = [q if math.hypot(p[0] - v[0], p[1] - v[1]) < .05 else v for v in o['pts']]
for r in e['roads']:
    if r['id'] in ways: r['pts'] = ways[r['id']]
for p in e['parts']: p.pop('ground', None)
# ways to walk beside a street keep off the black top, and so do trees; a letter box at every driveway
hw = [l for i, l in lines.items() if WAYS[i].get('name', '').startswith('Henderson')]; ALL_ = unary_union(list(lines.values()))
def beside(p):
    q = Point(p); d = ALL_.distance(q)
    if not .5 < d < 6.9 or p[1] > -520: return p
    want = 6.4 if p[1] < -1100 and min(l.distance(q) for l in hw) < d + .1 else max(d, 5.6); n = ALL_.interpolate(ALL_.project(q)); k = want / d; return [round(n.x + (p[0] - n.x) * k, 2), round(n.y + (p[1] - n.y) * k, 2)]
for w_ in e['walks']: w_['pts'] = [beside(p) for p in w_['pts']]
DRIVES = unary_union([black, pale, *[LineString(w_['pts']).buffer(w_['w'] / 2) for w_ in WALKS]]); no = unary_union([ROAD.buffer(.8), DRIVES.buffer(.35), HOLMES.buffer(.8)]); prepare(no); TREE_ = [[-1, 0], [1, 0], [0, -1], [0, 1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]
def shove(t):
    if not no.contains(Point(t[0], t[1])): return t
    return next(([round(t[0] + a * d, 1), round(t[1] + b * d, 1), *t[2:]] for d in (1, 1.6, 2.4, 3.2, 4.2) for a, b in TREE_ if not no.contains(Point(t[0] + a * d, t[1] + b * d)) and not HOUSES.contains(Point(t[0] + a * d, t[1] + b * d))), None)
n = len(e['trees']); e['trees'] = [t for t in map(shove, e['trees']) if t]; strip_t = [(t, shove(t)) for t in uf['trees'] if 744 < t[0] < 811 and -1000 < t[1] < -512]; e['shoved'] = [[t[0], t[1], *(q[:2] if q else [])] for t, q in strip_t if q != t]; print('trees', n, '->', len(e['trees']), 'west strip moved', len(e['shoved'])); POSTS = []
for w_, k, l in DR['drives']:
    q = Point(l[-1]) if ROAD.distance(Point(l[-1])) < ROAD.distance(Point(l[0])) else Point(l[0])
    if ROAD.distance(q) > 2.5 or w_ < 2: continue
    b = ROAD.boundary; at_ = b.project(q)
    for g in (w_ / 2 + 1.3, -w_ / 2 - 1.3):
        p, a, c_ = b.interpolate(at_ + g), b.interpolate(at_ + g - .3), b.interpolate(at_ + g + .3); u, v = c_.x - a.x, c_.y - a.y; l_ = math.hypot(u, v) or 1; x_, z_ = next(((p.x - v / l_ * m, p.y + u / l_ * m) for m in (.55, -.55) if not ROAD.contains(Point(p.x - v / l_ * m, p.y + u / l_ * m))), (0, 0))
        if x_ and not DRIVES.buffer(.2).contains(Point(x_, z_)): POSTS.append([round(x_, 2), round(z_, 2), round(math.atan2(p.x - x_, p.y - z_), 2)]); break
e['posts'] = POSTS; print('letter boxes', len(POSTS)); ENDS = [Point(p) for w_, k, l in DR['drives'] if w_ > 2 for p in (l[0], l[-1])]

# ---- houses that lie on the line between two grounds, and the row west of Brickell Road, fitted to the scan as in build_east.py
EAST = e; src = (ROOT / 'tools/build_east.py').read_text(); sys.argv = [sys.argv[0], *sys.argv[1:]]; old = json.loads((D / 'east.json').read_text()); exec(compile(src[:src.index('WIDTH = dict(')].replace("ROOT = Path(__file__).resolve().parent.parent", "ROOT = ROOT"), 'build_east.py', 'exec')); CL = c; e = EAST
WANT = {1575940113, 1575940131, *range(1575940184, 1575940198)}; new_ = []; shapes = []
for w_ in json.loads(Path(sys.argv[1]).read_text())['elements']:
    if w_['type'] != 'way' or w_['id'] not in WANT: continue
    r = np.array([[(a['lon'] - o['lon']) * MLON, -(a['lat'] - o['lat']) * MLAT] for a in w_['geometry']]); q = Polygon(r); a, b, c1, d = q.bounds; k = np.flatnonzero((x > a - 6) & (x < c1 + 6) & (z > b - 6) & (z < d + 6)); hi, lo = k[(hag[k] > 2.2) & (CL[k] == 6)], k[CL[k] == 2]; best = (0, 0, 0)
    if len(hi) < 50: hi = k[(hag[k] > 2.2) & (nr[k] == 1) & (hag[k] < 7)]
    for dx in np.arange(-2.5, 2.51, .25):
        for dz in np.arange(-2.5, 2.51, .25):
            Q = affinity.translate(q, dx, dz); prepare(Q); m = contains_xy(Q, x[hi], z[hi]).sum() - contains_xy(Q, x[lo], z[lo]).sum()
            if m > best[0]: best = (m, dx, dz)
    q = affinity.translate(q, *best[1:]); base = float(ground(*np.array(q.exterior.coords).T).min()); k = k[contains_xy(q, x[k], z[k])]; top = k[(hag[k] > 1.8) & (nr[k] == 1) & (hag[k] < 14)]; R = roof(q, P[top][:, :3], base); shapes.append(q); print('house at', [round(v) for v in q.centroid.coords[0]], 'points', len(top), 'roof', [v[5:7] for v in R], 'shift', best[1:])
    new_.append(dict(id=w_['id'], pts=[[round(float(m), 2), round(float(n), 2)] for m, n in q.exterior.coords], base=round(base, 2), h=round(float(np.percentile(y[top], 60)) - base, 2), roof=R, kind='house'))
E1 = .5; bx = (745, 786, -1010, -512); sw, sh = int((bx[1] - bx[0]) / E1), int((bx[3] - bx[2]) / E1); inb = np.zeros(len(x), bool); near = (x > bx[0]) & (x < bx[1]) & (z > bx[2]) & (z < bx[3])
for q in shapes: inb |= near & contains_xy(q.buffer(2), x, z)
k = near & (CL != 2) & (nr == 1) & (hag > 1.7) & (hag < 6.5) & ~inb; a, b = ((x[k] - bx[0]) / E1).astype(int), ((z[k] - bx[2]) / E1).astype(int); X_, Z_, Y_ = x[k], z[k], y[k]; i = b * sw + a; cnt = np.bincount(i, minlength=sw * sh).reshape(sh, sw); S1 = np.bincount(i, Y_, sw * sh).reshape(sh, sw); S2 = np.bincount(i, Y_ * Y_, sw * sh).reshape(sh, sw)
mean = S1 / np.maximum(cnt, 1); sd = np.sqrt(np.maximum(S2 / np.maximum(cnt, 1) - mean ** 2, 0)); gap = np.maximum(np.abs(np.roll(mean, 1, 0) - mean), np.abs(np.roll(mean, 1, 1) - mean)); M = (cnt > 1) & (sd < .16) & (gap < .5); M = binary_opening(binary_closing(M, iterations=1), iterations=2); L, m = label(M); lab = L[b, a]
for n, s in enumerate(find_objects(L), 1):
    k = lab == n
    if k.sum() < 40: continue
    q = MultiPoint(np.column_stack([X_[k], Z_[k]])).minimum_rotated_rectangle
    if q.geom_type != 'Polygon' or not 8 < q.area < 120 or (L[s] == n).sum() * E1 * E1 < q.area * .7 or q.centroid.x < 747: continue
    a, b = sorted(math.dist(q.exterior.coords[i], q.exterior.coords[i + 1]) for i in (0, 1)); base = float(ground(*np.array(q.exterior.coords).T).min()); h = float(np.percentile(Y_[k], 60)) - base
    if a < 2.2 or b > a * 3.5 or h < 1.95: continue
    q = q.buffer(.15, join_style=2); new_.append(dict(id=-7000 - n, pts=[[round(m, 2), round(v, 2)] for m, v in q.exterior.coords], base=round(base, 2), h=round(h, 2), roof=roof(q, np.column_stack([X_[k], Z_[k], Y_[k]]), base), kind='shed')); print('shed at', [round(v) for v in q.centroid.coords[0]])
ids = {b['id'] for b in new_}; e['buildings'] = [b for b in e['buildings'] if b['id'] not in ids] + new_; n = len(e['buildings']); e['buildings'] = [b for b in e['buildings'] if b['kind'] != 'shed' or ROAD.distance(Polygon(b['pts'])) > 6 and not Polygon(b['pts']).area < 9]; print('sheds that were bushes', n - len(e['buildings']))
for b in e['buildings']:      # where a driveway ends at the house
    q = Polygon(b['pts']); p = min(ENDS, key=q.distance)
    if b['kind'] != 'shed' and q.distance(p) < 3.5: b['drive'] = [p.x, p.y]
if Path(sys.argv[4]).exists():
    tone = json.loads(Path(sys.argv[4]).read_text())
    for b in e['buildings']:
        if str(b['id']) in tone: b['tint'] = tone[str(b['id'])]
(D / 'east.json').write_text(json.dumps(e, separators=(',', ':'))); print('kerbs', len(KERBS), round(sum(LineString(k).length for k in KERBS)), 'm; rings', {k: len(v) for k, v in e['pave'].items()}, 'bytes', {k: len(json.dumps(v, separators=(',', ':'))) for k, v in e['pave'].items()}, (D / 'east.json').stat().st_size)
