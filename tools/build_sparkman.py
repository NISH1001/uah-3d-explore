"""Sparkman Drive south of campus to its interchange with Interstate 565, x -258 to 342 and z 600 to 1152: ground, black top, walks, bridges, trees and every line of paint
from the USGS 2024 lidar (public domain; asphalt, concrete, grass and paint differ in how bright they come back), roofs and rails from OpenStreetMap (ODbL).
The maps beside it are only read: every point already in the game keeps its place and height.

  python -I tools/build_sparkman.py osm.json points.npy      # osm: Overpass answer, ways and nodes; points: x, z, y above baseElevation, class, returns, intensity (AL_19County_B24)
"""
import base64, json, math, sys, zlib
from pathlib import Path
import numpy as np
from scipy.interpolate import griddata
from scipy.ndimage import binary_closing, binary_dilation, binary_opening, distance_transform_edt, find_objects, gaussian_filter, label, maximum_filter, median_filter
from shapely import contains_xy, prepare
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent; D = ROOT / 'public/data'; w, u, so, west = (json.loads((D / f).read_text()) for f in ('world.json', 'outer.json', 'south.json', 'west.json')); g, o = w['grid'], w['origin']
X0, X1, Z0, Z1, C = -258, 342, 600, 1152, 2; REGION = box(X0, Z0, X1, Z1); prepare(REGION)
# the bridge over the railway and the one over the interstate, with three metres of bank at each end
DECKS = [[(-24.6, 768.6), (13.6, 757.5), (20.6, 780), (-18.6, 792.2)], [(9.6, 882.6), (45, 877.6), (65.7, 947.6), (32.9, 958)]]
RAIL_W = 5.2
# where the kerbs run beside the slopes: under trees and on bare rock the scan is as dark as asphalt
VERGE = [[(-62, 590), (-38.7, 590), (-38.7, 620), (-39, 640), (-40.1, 660), (-40.2, 680), (-38.3, 700), (-35.2, 720), (-32, 735), (-28.6, 750), (-26, 760), (-23.8, 769), (-17.6, 790), (-14.4, 800), (-11.9, 812), (-12, 824), (-13.6, 831), (-19.6, 839), (-31, 845.4), (-62, 855.5)],
    [(-12.1, 590), (-12.5, 640), (-11, 660), (-9, 680), (-5.8, 700), (-1, 720), (5, 740), (10.6, 760), (16.7, 780), (19, 792), (21.5, 800), (25, 808), (31, 813.6), (40, 816.6), (50, 817), (60, 814), (90, 804), (90, 770), (30, 590)],
    [(36, 841), (37.5, 837), (50, 833), (60, 830), (70, 828), (80, 825.6), (101, 818.6), (101, 868.5), (70, 881.5), (52, 887.5), (47.5, 890), (46, 886), (40.5, 865)], [(-60, 870), (-50, 866.5), (-20, 857.4), (-5, 851.6), (1, 850), (3.2, 852), (6.3, 862), (16, 897.5), (14, 905), (-8, 914), (-60, 934)],
    [(-60, 981), (0, 960.5), (30, 951), (34, 957), (45.2, 997), (43.5, 999.5), (0, 1012.5), (-60, 1032.5)], [(58.5, 933.5), (62, 932.5), (100, 920), (131, 908), (131, 974), (100, 983.4), (84, 988.5), (77.5, 990), (74.5, 986)],
    [(-60, 1054), (-20, 1041), (0, 1033.6), (15, 1030.6), (27, 1031.6), (38, 1035.6), (48, 1043.4), (58, 1054.5), (68, 1064), (40, 1075), (-60, 1090)]]
MORE = [[(18.6, 793), (22.6, 806.5), (24.2, 811.6), (28, 815.4), (33, 818.6), (40, 820.8), (49, 822.6), (52, 818), (50, 816.8), (40, 816.4), (31, 813.4), (25, 807.8), (21.5, 799.8), (19, 792)], [(-14.4, 800), (-11.9, 812), (-12, 824), (-13.6, 831), (-19.6, 839), (-31, 845.4), (-24, 848.5), (-15.3, 841.4), (-10, 832), (-5.8, 823.4), (-10.6, 800)], [(50, 816.8), (60, 813.8), (72, 810), (92, 803.4), (92, 812), (50, 822)], [(33, 842), (36.2, 842), (40.7, 865), (45.6, 885), (43, 885)], [(168, 1118), (200, 1125), (194, 1131.5), (190.4, 1140), (188.6, 1160), (173, 1160), (174.5, 1138), (172.5, 1128), (166, 1121)]]      # and where they run by the slip lanes
MEDIAN = [(-30.1, 590), (-29.6, 600), (-29.6, 625), (-29.2, 650), (-28.4, 662), (-27.2, 672), (-25.8, 684), (-24.5, 692), (-23.2, 700), (-21.5, 710), (-19.4, 720), (-17, 730), (-14.4, 741), (-12, 750), (-9.3, 761), (-7, 770), (-4.4, 780), (-2.2, 788), (2.3, 805), (8.6, 828), (10.2, 832), (13, 833.8), (16.8, 832.8), (19.5, 830.6), (19.6, 828), (14.8, 811), (7.2, 794.5), (3, 784), (.8, 778), (-2, 771), (-4.3, 765), (-6.3, 759), (-9.8, 749), (-12.2, 741), (-15, 731), (-17.6, 720), (-20, 710), (-21.9, 700), (-23, 692), (-24.4, 680), (-27, 660), (-28.1, 640), (-28.3, 600), (-28.7, 590), (-29.4, 588.4)]
CORNER = [(23.1, 810.6), (27, 815), (32.5, 818.7), (40, 821.2), (48.5, 822.8), (38, 828.2), (30.6, 830), (28.4, 828)]      # the concrete island on the other side of the first lights
# Sparkman Drive north of the railway, where the paint is too worn to stand out: read off the same picture by eye
HAND = [([(-38.6, 640), (-37.6, 655), (-36.5, 670), (-35.3, 685)], .9, 2.7), ([(-35.3, 685), (-34, 700), (-30.5, 720), (-27.3, 735), (-24, 750), (-21, 760), (-19.2, 768), (-16, 780), (-13.3, 789.6), (-12.4, 793)], 0, 0), ([(-29.2, 652), (-29, 670), (-28.9, 685)], .9, 2.7), ([(-28.9, 685), (-26.9, 700), (-22.8, 720), (-19.4, 735), (-16, 750), (-13, 764), (-6.2, 787), (-4.6, 793)], 0, 0),
    ([(-33, 588), (-33.2, 600), (-33.5, 640), (-32.5, 670), (-32, 685), (-30.4, 700), (-26.6, 720), (-23.3, 735), (-20, 750), (-16.7, 764), (-8.6, 792)], 3, 12), ([(3, 784), (7.2, 794.5), (14.6, 811)], 0, 1), ([(-24.7, 588), (-24.7, 640), (-24, 660), (-22.6, 676), (-20.6, 690), (-17.6, 705), (-15, 716), (-11.2, 729), (-7.2, 744), (-4, 753), (-.8, 763), (1.4, 769)], 0, 0), ([(1.4, 769), (5.9, 781), (10.6, 795), (14.6, 808)], .9, 2.7),
    ([(-20.9, 588), (-21, 625), (-20.7, 648), (-19.6, 667), (-17.6, 685), (-14.8, 700), (-11.6, 714), (-7.6, 729), (-3.1, 744), (-.6, 751), (2.8, 761), (6, 770.5), (9.3, 780), (12.4, 791)], 3, 12), ([(-17.3, 588), (-17.4, 625), (-17.1, 648), (-16, 667), (-14, 685), (-11, 700), (-7.7, 714), (-3.6, 729), (1, 744), (3.2, 750), (6.4, 760), (9.7, 770), (13.2, 781)], 3, 12), ([(13.2, 781), (17.1, 793)], 0, 0), ([(16.7, 780), (18.8, 787), (21.7, 796.7)], 0, 0), ([(-16.7, 790), (-13.4, 803), (-11.2, 812), (-11.7, 823), (-13.4, 829.4), (-20, 838), (-30, 844.4)], 0, 0)]      # line, metres of paint, every so many; 0 and 1: solid and yellow
# yellow is as bright as white to the laser: these lines are yellow, with how near a stroke has to be
YELLOW = [([(-258, 1021.3), (-250, 1018.7), (-150, 989.7), (0, 936), (60, 909), (100, 894.5), (200, 846.8), (300, 797.5), (342, 776.8)], 5), ([(-3, 848.5), (-20, 853.8), (-30, 857), (-120, 887), (-200, 918), (-272, 944)], 1.6), ([(36.3, 835.9), (121.6, 807.7), (166, 793), (188, 789.3), (270, 766), (342, 744.5)], 1.6), ([(36, 1001.3), (21, 1006.1), (0, 1012.9), (-60, 1032.6), (-120, 1052), (-258, 1097)], 1.6), ([(80, 991.5), (109, 985.2), (137.3, 974.9), (183, 951), (196, 941.4), (235, 905.6), (285, 857), (342, 806)], 1.6), ([(24.4, 868), (28.7, 885), (33.1, 900), (41.8, 930), (50.3, 960), (55, 977)], 1.3), ([(200, 1116.2), (230, 1119.5), (250, 1121.8), (270, 1124.3), (300, 1128), (342, 1132.8)], 1.5), ([(100, 1078.5), (110, 1088), (120, 1095), (145, 1106), (180, 1112.5)], 2), ([(184.5, 1096), (184.5, 1030), (187, 1010), (192, 996), (250, 949), (300, 904), (342, 870)], 1.4)]
# joints beside the parapets, as bright as paint
NOT = [([(15.4, 900), (19.9, 915), (24.3, 930), (28.6, 945)], .8), ([(47.6, 890), (50.5, 900), (54.9, 915), (59.2, 930), (63.6, 945)], .8)]
UNDER = [(-5, 915.5), (70, 883.8), (70, 930.5), (-5, 961.4)]      # the interstate where the bridge hides it
p = math.radians(o['lat']); MLAT = 111132.92 - 559.82 * math.cos(2 * p) + 1.175 * math.cos(4 * p); MLON = 111412.84 * math.cos(p) - 93.5 * math.cos(3 * p); SHIFT = (.9, 1.1)
P = np.load(sys.argv[2]).astype('f8'); x, z, y, c, nr, refl = P.T; print('points', len(x)); osm = json.loads(Path(sys.argv[1]).read_text())['elements']
node = {e['id']: ((e['lon'] - o['lon']) * MLON + SHIFT[0], -(e['lat'] - o['lat']) * MLAT + SHIFT[1]) for e in osm if e['type'] == 'node'}; ways = {e['id']: (e.get('tags', {}), [node[n] for n in e['nodes'] if n in node]) for e in osm if e['type'] == 'way'}
rnd = lambda pts, k=1: [[round(float(a), k), round(float(b), k)] for a, b in pts]; flat_ = lambda pts: [round(float(v) * 10) for q in pts for v in q]

# ---- ground, 2 m, eased over 12 m into the maps before it
nx, nz = (X1 - X0) // C + 1, (Z1 - Z0) // C + 1; gx, gz = np.meshgrid(X0 + np.arange(nx) * C, Z0 + np.arange(nz) * C); q = (c == 2) & (x > X0 - .9) & (x < X1 + .9) & (z > Z0 - .9) & (z < Z1 + .9)
i = np.round((z[q] - Z0) / C).astype(int) * nx + np.round((x[q] - X0) / C).astype(int); s, n = np.bincount(i, y[q], nx * nz), np.bincount(i, minlength=nx * nz); have = n > 1; G = np.column_stack([gx.ravel(), gz.ravel()]); d0 = Polygon(DECKS[0]).buffer(-2.5); d1 = Polygon(DECKS[1]).buffer(-3.5); have &= ~contains_xy(d0, *G.T) & ~contains_xy(d1, *G.T)
H = np.where(have, s / np.maximum(n, 1), np.nan); H[~have] = griddata(G[have], H[have], G[~have], 'linear'); bad = np.isnan(H); H[bad] = griddata(G[have], s[have] / n[have], G[bad], 'nearest'); F = gaussian_filter(H.reshape(nz, nx), .6)
W = g['nx'] + u['east']; nzo = so['south']; old = (np.cumsum(np.frombuffer(base64.b64decode(so['h']), '<i2').astype('i8')) / 100).reshape(nzo, W)[-1]      # the last row of the map to the north
north = old[int(X0 - g['x0']) // C:int(X1 - g['x0']) // C + 1]
def part(k):
    b = np.frombuffer(zlib.decompress(base64.b64decode(k['h'])), 'u1'); n = k['nx'] * k['nz']; v = b[:n].astype('i4') | b[n:].astype('i4') << 8; v = (v >> 1) ^ -(v & 1); return np.cumsum(np.cumsum(v.reshape(k['nz'], k['nx']), 0), 1) / 50
side = np.zeros(nz)      # and the last column of the one to the west: 2 m apart up to z 1120, then 4 m
for k in west['parts']:
    if k['x0'] + (k['nx'] - 1) * k['cell'] != X0: continue
    e = part(k)[:, -1]; zz = k['z0'] + np.arange(k['nz']) * k['cell']; m = (gz[:, 0] >= zz[0]) & (gz[:, 0] <= zz[-1]); side[m] = np.interp(gz[m, 0], zz, e)
ease = lambda d: (lambda f: f * f * (3 - 2 * f))(np.clip(1 - d / 12, 0, 1)); gapn, gapw = north - F[0], side - F[:, 0]; print('seam north', np.percentile(gapn, [0, 5, 50, 95, 100]).round(2), 'west', np.percentile(gapw, [0, 5, 50, 95, 100]).round(2))
a, b = ease(gz - Z0), ease(gx - X0); H = F + a * gapn[None, :] + b * gapw[:, None] - a * b * gapn[0]; H[0] = north; H[:, 0] = side; H = np.round(H * 50) / 50
def ground(a, b):
    m, v = np.clip((np.asarray(a) - X0) / C, 0, nx - 1.001), np.clip((np.asarray(b) - Z0) / C, 0, nz - 1.001); i, j = m.astype(int), v.astype(int); m, v = m - i, v - j
    return (H[j, i] * (1 - m) + H[j, i + 1] * m) * (1 - v) + (H[j + 1, i] * (1 - m) + H[j + 1, i + 1] * m) * v
decks = []
for d in DECKS:      # the lie of the road as a polynomial of the third degree
    Q = Polygon(d); m = contains_xy(Q.buffer(1), x, z) & np.isin(c, (2, 17)); cx, cz = Q.centroid.coords[0]; k = np.flatnonzero(m); k = k[y[k] > np.percentile(y[k], 60) - 1.3]; T = lambda a, b: np.column_stack([a ** i * b ** j for i in range(4) for j in range(4 - i)]); X, Z = (x[k] - cx) / 30, (z[k] - cz) / 30
    co = np.linalg.lstsq(T(X, Z), y[k], rcond=None)[0]
    for _ in range(3): r = y[k] - T(X, Z) @ co; k2 = np.abs(r) < .2; co = np.linalg.lstsq(T(X[k2], Z[k2]), y[k][k2], rcond=None)[0]
    e = np.array(d); r = y[k][k2] - T(X[k2], Z[k2]) @ co; print('bridge', len(k), 'left out', int((~k2).sum()), 'spread', r.std().round(3), 'corners', (T((e[:, 0] - cx) / 30, (e[:, 1] - cz) / 30) @ co).round(2), 'ground there', ground(e[:, 0], e[:, 1]).round(2)); decks.append(dict(pts=[list(v) for v in d], at=[round(cx, 2), round(cz, 2)], co=[round(float(v), 4) for v in co]))
hag = y - ground(x, z)

# ---- roofs: outlines from the map, or read off the scan where it has none
BY_SCAN = [[(269, 996.5), (281.4, 1009.5), (331.6, 965.4), (330.6, 959.5), (322.4, 951)], [(288.6, 957.8), (299.4, 949), (308.4, 957.4), (297.6, 966.6)]]
rails, roofs = [], [(i, t.get('name'), r) for i, (t, r) in ways.items() if 'building' in t and len(r) > 3 and i not in (461176632,)] + [(-990 - k, None, r) for k, r in enumerate(BY_SCAN)]; buildings = []
for i, name, r in roofs:
    q = Polygon(r).buffer(0)
    if q.bounds[0] > X1 or q.bounds[2] < X0 or q.bounds[1] < Z0 - 8 or q.bounds[3] > Z1: continue
    k = np.flatnonzero(contains_xy(q.buffer(-1), x, z)); k = k[(hag[k] > 2.5) & (nr[k] == 1)]
    if len(k) < 200: print('no roof', i); continue
    base = float(ground(*np.array(q.exterior.coords).T).min()); buildings.append({'id': i} | ({'name': name} if name else {}) | dict(pts=rnd(q.exterior.coords), h=round(float(np.percentile(y[k], 60)) - base, 2), top=round(float(np.percentile(y[k], 99)) - base, 2), base=round(base, 2))); print('roof', i, buildings[-1]['h'], [round(v) for v in q.bounds])
for i, (t, r) in ways.items():
    if t.get('railway') == 'rail' and len(r) > 1:
        l = LineString(r).intersection(box(X0 - 6, Z0, X1, Z1))
        if not l.is_empty: rails.append(list(l.coords))
rail = unary_union([LineString(r) for r in rails]); inb = contains_xy(unary_union([Polygon(b['pts']).buffer(2) for b in buildings] + [Polygon(d).buffer(1) for d in DECKS]), x, z)

# ---- what the ground is made of, .25 m to a dot
E = .25; AX, AZ = X0 - 6, Z0 - 6; sw, sh = round((X1 + 6 - AX) / E), round((Z1 + 6 - AZ) / E); q = np.isin(c, (2, 17)) & (x > AX) & (x < X1 + 6) & (z > AZ) & (z < Z1 + 6)
def picture(E, sig, sw, sh):
    i = ((z[q] - AZ) / E).astype(int).clip(0, sh - 1) * sw + ((x[q] - AX) / E).astype(int).clip(0, sw - 1); s, n = np.bincount(i, np.minimum(refl[q], 1400), sw * sh).reshape(sh, sw), np.bincount(i, minlength=sw * sh).reshape(sh, sw).astype(float); s, n = gaussian_filter(s, sig), gaussian_filter(n, sig)
    V = s / np.maximum(n, 1e-6); seen = n > (.12 if sig > 1 else .05); j = distance_transform_edt(~seen, return_distances=False, return_indices=True); return V[tuple(j)].astype('f4'), seen
V, seen = picture(E, 1.1, sw, sh); S = median_filter(V, 5); px, pz = np.meshgrid(AX + (np.arange(sw) + .5) * E, AZ + (np.arange(sh) + .5) * E)
clean = lambda m, size: (lambda l: np.isin(l, np.flatnonzero(np.bincount(l.ravel())[1:] >= size / E ** 2) + 1))(label(m)[0])
# streets and lots only: not the ballast of the railway, wet ditches or bare earth under trees
ROADS = unary_union([LineString(a).buffer(b) for a, b in [([(-29, 590), (-29, 660), (-24, 700), (-12, 745), (10, 820), (22, 850), (38, 910), (60, 985), (75, 1040), (105, 1075), (145, 1100), (190, 1110), (350, 1127)], 19), ([(-270, 936), (-150, 893), (-60, 862), (5, 842)], 16), ([(5, 842), (80, 816), (170, 785), (260, 760), (350, 738)], 15), ([(-20, 790), (-12, 828), (-30, 850)], 10), ([(-270, 1025), (-120, 975), (40, 915), (200, 852), (350, 780)], 38), ([(-270, 1106), (-120, 1060), (-10, 1024), (60, 1002)], 17),
    ([(60, 1000), (150, 975), (200, 945), (270, 885), (350, 795)], 14), ([(0, 1026), (40, 1030), (85, 1068)], 11), ([(90, 1045), (90, 1020), (110, 992)], 9), ([(183, 1160), (187, 1105), (184, 1035), (195, 998), (260, 940), (350, 860)], 13), ([(20, 790), (50, 815)], 12)]] + [Polygon(r) for r in ([(-258, 600), (-222, 600), (-222, 618), (-198, 690), (-190, 735), (-150, 758), (-150, 792), (-258, 826)], [(-90, 596), (-68, 596), (-66, 700), (-120, 730), (-185, 750), (-190, 735), (-130, 715), (-88, 692)], [(235, 985), (340, 885), (344, 1070), (300, 1078), (255, 1000)])]).difference(unary_union([rail.buffer(RAIL_W), *map(Polygon, VERGE)]))
solid = contains_xy(ROADS, px, pz); black = seen & (S < 470) & solid; black = clean(binary_opening(binary_closing(black, iterations=4), iterations=4), 60); pale = seen & ~black & (S >= 470) & (S < 780) & solid
closed = lambda a, r: a.buffer(-r, quad_segs=4).buffer(2 * r, quad_segs=4).buffer(-r, quad_segs=4)
def parts_of(a): return [q for q in getattr(a, 'geoms', [a]) if q.geom_type == 'Polygon' and not q.is_empty]
def outline(m):      # the dots of a picture as polygons
    runs = []
    for j in range(m.shape[0]): e = np.flatnonzero(np.diff(np.concatenate([[0], m[j].astype('i1'), [0]]))); runs += [box(AX + a * E, AZ + j * E, AX + b * E, AZ + (j + 1) * E) for a, b in zip(e[::2], e[1::2])]
    return unary_union(runs)
black_ = closed(outline(black).simplify(.4), .9); decked = unary_union([Polygon(d) for d in DECKS])
# trees and cars hide bits of edge: bends inwards are filled, holes too unless they are islands
black_ = unary_union([Polygon(q.exterior, [h for h in q.interiors if Polygon(h).area > 28 and not Polygon(h).buffer(-.8).is_empty]) for q in parts_of(black_.buffer(1.6, quad_segs=4).buffer(-1.6, quad_segs=4))]); black_ = unary_union([q for q in parts_of(black_) if q.area > 60]).difference(unary_union([Polygon(b['pts']) for b in buildings]))
isle = unary_union([Polygon(MEDIAN), Polygon(CORNER)]); black_ = unary_union([black_, *[Polygon(q).buffer(.05) for q in MORE]]).difference(isle)
def soft(q, k=2.2):      # the kerb runs smoothly where the dots of the scan do not
    n = max(8, round(q.length / .7)); a = np.array([q.interpolate(i / n, normalized=True).coords[0] for i in range(n)]); return Polygon(np.column_stack([gaussian_filter(a[:, i], k, mode='wrap') for i in (0, 1)])).buffer(0)
black_ = unary_union([soft(q.exterior).difference(unary_union([soft(h, 1.2) for h in q.interiors])) for q in parts_of(black_)]).difference(isle)
black_ = unary_union([black_.difference(decked), Polygon(UNDER)]); black_ = unary_union([q for q in parts_of(black_) if q.area > 60]).simplify(.1)
# walks: along the west side of Sparkman Drive and of the road to Old Madison Pike, as far as the scan and the map show them; concrete islands
walk = lambda pts, w=1.5: LineString(pts).buffer(w / 2, cap_style='flat', quad_segs=3); near = black_.buffer(7).difference(black_.buffer(.35)); m = binary_opening(binary_closing(pale & contains_xy(near, px, pz), iterations=2), iterations=2); ISLES = unary_union([q for q in parts_of(closed(outline(clean(m, 14)).simplify(.4), .7)) if q.area > 14])
holes = unary_union([Polygon(h) for q in parts_of(black_) for h in q.interiors if Polygon(h).area < 420]); ISLES = unary_union([ISLES.intersection(holes.buffer(.5)).difference(box(-40, 760, 60, 836)), isle.difference(Polygon(DECKS[0]))]); print('islands', [round(q.area) for q in parts_of(ISLES)])
def ring(r): q = np.round(np.array(r.coords)[:-1] * 10).astype(int); return np.concatenate([q[:1], np.diff(q, axis=0)]).ravel().tolist()
pave = [[[ring(r) for r in (q.exterior, *q.interiors)] for q in parts_of(a.intersection(box(AX, AZ, X1 + 6, Z1 + 6)))] for a in (black_, ISLES)]; print('black top', round(black_.area), 'm2')

# ---- paint: what is brighter than the asphalt round it, thinned to lines
e = .2; tw, th = round((X1 + 6 - AX) / e), round((Z1 + 6 - AZ) / e); V, seen = picture(e, .75, tw, th); T = V - median_filter(V, 13); tx, tz = np.meshgrid(AX + (np.arange(tw) + .5) * e, AZ + (np.arange(th) + .5) * e); on = unary_union([black_.buffer(-.25), decked]).difference(box(-300, 590, -60, 830)).difference(box(-60, 590, 30, 793)).difference(box(228, 880, 350, 1080).difference(LineString([(187, 1105), (184, 1035), (195, 998), (260, 940), (350, 860)]).buffer(12)))
m = (T > 105) & seen & contains_xy(on, tx, tz); l, k = label(m, np.ones((3, 3))); n = np.bincount(l.ravel()); m = m & (n[l] >= 9)
def thin(m):      # Zhang and Suen
    m = np.pad(m, 1).astype('u1')
    while True:
        gone = 0
        for turn in (0, 1):
            N = [np.roll(m, d, (0, 1)) for d in ((1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1))]; B = sum(N); A = sum((N[i] == 0) & (N[(i + 1) % 8] == 1) for i in range(8)); a, b = (N[0] * N[2] * N[4], N[2] * N[4] * N[6]) if not turn else (N[0] * N[2] * N[6], N[0] * N[4] * N[6]); k = (m == 1) & (B >= 2) & (B <= 6) & (A == 1) & (a == 0) & (b == 0); gone += k.sum(); m[k] = 0
        if not gone: return m[1:-1, 1:-1].astype(bool)
sk = thin(m); pts = set(zip(*np.nonzero(sk))); nb = lambda p: [(p[0] + a, p[1] + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if (a or b) and (p[0] + a, p[1] + b) in pts]; deg = {p: len(nb(p)) for p in pts}; used = set(); lines = []
def follow(p, q):
    L = [p, q]
    while deg[q] == 2:
        r = [s for s in nb(q) if s != L[-2] and s not in L[-3:]]
        if not r: break
        q = r[0]; L.append(q)
        if q == p or len(L) > 9000: break
    return L
for p in sorted(pts, key=lambda p: deg[p] == 2):
    for q in nb(p) if deg[p] != 2 or p not in used else []:
        if (p, q) in used: continue
        L = follow(p, q); used.update(zip(L, L[1:])); used.update(zip(L[1:], L)); used.update(L); lines.append(np.array([(AX + (b + .5) * e, AZ + (a + .5) * e) for a, b in L]))
length = lambda l: float(np.hypot(*np.diff(l, axis=0).T).sum()); out = []
for l in lines:
    n = length(l); d = np.hypot(*(l[-1] - l[0]))
    if n < .5: continue
    if n < 6 or d / n > .97 and n < 9:      # a short one is a dash: one straight stroke, if it is straight
        c0 = l.mean(0); vt = np.linalg.svd(l - c0, full_matrices=False)[2]; t, r = (l - c0) @ vt[0], (l - c0) @ vt[1]
        if len(l) > 3 and np.abs(r).max() > .32: continue
        out.append(np.array([c0 + vt[0] * (t.min() - .1), c0 + vt[0] * (t.max() + .1)])); continue
    k = max(2, round(1.6 / e)); f = np.column_stack([gaussian_filter(np.pad(l[:, i], 4 * k, mode='reflect', reflect_type='odd'), k)[4 * k:-4 * k] for i in (0, 1)]); out.append(np.array(LineString(f).simplify(.045).coords))
# pieces that go on in line with each other are one line: there the paint is worn or a car stood on it. First the crumbs, then over wider gaps
def join(L, gap, bend):
    L = list(L); alive = np.ones(len(L), bool); ends = np.array([[l[0], l[-1]] for l in L]); unit = lambda v: v / max(np.hypot(*v), 1e-9)
    for i in np.argsort([-length(l) for l in L]):
        if not alive[i]: continue
        for f in (0, 1):
            while True:
                a = L[i] if f else L[i][::-1]; ua = unit(a[-1] - a[max(-3, -len(a))]); d = np.hypot(*(ends - a[-1]).transpose(2, 0, 1)); d[~alive] = 99; d[i] = 99; best = None
                for j, h in zip(*np.nonzero(d < gap)):
                    b = L[j] if h == 0 else L[j][::-1]; v = b[0] - a[-1]; ub = unit(b[min(2, len(b) - 1)] - b[0])
                    if ua @ ub > bend and (d[j, h] < .5 or unit(v) @ ua > bend) and (best is None or d[j, h] < best[0]): best = (d[j, h], j, b)
                if not best: break
                L[i] = np.vstack([a, best[2]]) if f else np.vstack([a, best[2]])[::-1]; alive[best[1]] = False; ends[i] = L[i][0], L[i][-1]
    return [l for l, k in zip(L, alive) if k]
out = join(out, .85, .95); LONG = join([l for l in out if length(l) >= 3.8], 5, .985); rest = [l for l in out if length(l) < 3.8]
def even(l):      # one smooth line again
    if length(l) < 5: return np.array([l[0], l[-1]])
    L = LineString(l); n = max(2, round(L.length / .5)); q = np.array([L.interpolate(i / n, normalized=True).coords[0] for i in range(n + 1)]); k = 5; f = np.column_stack([gaussian_filter(np.pad(q[:, i], 4 * k, mode='reflect', reflect_type='odd'), k)[4 * k:-4 * k] for i in (0, 1)]); return np.array(LineString(f).simplify(.04).coords)
LONG = [even(l) for l in LONG]
hand = []
for l, on_, every in HAND:
    L = LineString(l)
    if every < 2: hand.append((np.array(l), every)); continue
    t = 0
    while t < L.length: hand.append((np.array([L.interpolate(t).coords[0], L.interpolate(min(L.length, t + on_)).coords[0]]), 0)); t += every
yel = [(LineString(l), d) for l, d in YELLOW]; strokes = LONG + rest; strokes = [l for l in strokes if REGION.contains(Point(*l[0])) and REGION.contains(Point(*l[-1]))]; nope = [LineString(l).buffer(d, cap_style='flat') for l, d in NOT]; strokes = [(l, 0) for l in strokes if not any(a.contains(LineString(l)) for a in nope)] + [h for h in hand if h[0][:, 1].max() > Z0]
def tint(l, k): m = [Point(*q) for q in (l[0], l[len(l) // 2], l[-1])]; return 1 if k or any(all(a.distance(q) < d for q in m) for a, d in yel) and length(l) > .7 else 0
strokes = [(l, tint(l, k)) for l, k in strokes]
print('paint: long lines', len(LONG), round(sum(map(length, LONG))), 'm; dashes', len(rest))

# ---- trees: tops of the crowns, pines told from broadleaf trees by how little of the ground shows under them (flown in winter)
b_ = ~inb & (c != 17) & (hag > 2.5) & (hag < 35); a, b = np.floor(x[b_] - X0).astype(int), np.floor(z[b_] - Z0).astype(int); cw, ch = X1 - X0, Z1 - Z0; k = (a >= 0) & (a < cw) & (b >= 0) & (b < ch); M, cnt, mul = (np.zeros((ch, cw)) for _ in range(3)); np.maximum.at(M, (b[k], a[k]), hag[b_][k]); np.add.at(cnt, (b[k], a[k]), 1); np.add.at(mul, (b[k], a[k]), nr[b_][k] > 1)
low = (c == 2); a, b = np.floor(x[low] - X0).astype(int), np.floor(z[low] - Z0).astype(int); k = (a >= 0) & (a < cw) & (b >= 0) & (b < ch); gnd = np.zeros((ch, cw)); np.add.at(gnd, (b[k], a[k]), 1); dens = gaussian_filter(cnt, 2) / np.maximum(gaussian_filter(gnd, 2), .05)
T = gaussian_filter(M, 1.); soft = gaussian_filter(mul, 1.5) / np.maximum(gaussian_filter(cnt, 1.5), .01); peak = (T == maximum_filter(T, 5)) & (T > 2.6) & (gaussian_filter(cnt, 1.5) > 1.) & (soft > .2); hard = unary_union([black_.buffer(1.1), decked.buffer(2), rail.buffer(3)]); prepare(hard); trees = []; grid = {}
for t in so['trees']:
    if t[1] > Z0 - 9: grid.setdefault((int(t[0] // 8), int(t[1] // 8)), []).append(t)
for r, q in sorted(zip(*np.nonzero(peak)), key=lambda a: -T[a]):
    X, Z = X0 + q + .5, Z0 + r + .5
    if hard.contains(Point(X, Z)) or X < X0 + 1.5 or X > X1 - 1.5 or Z < Z0 + 1 or Z > Z1 - 1.5: continue
    h = float(M[max(r - 1, 0):r + 2, max(q - 1, 0):q + 2].max()); size = (T[max(r - 6, 0):r + 7, max(q - 6, 0):q + 7] > h * .45).sum(); R = min(max(math.sqrt(size / math.pi), 1.1), h * .5)
    if R < h * .12 or any(math.hypot(X - t[0], Z - t[1]) < (4.6 if h > 9 else 3.4) for i in (-1, 0, 1) for j in (-1, 0, 1) for t in grid.get((int(X // 8) + i, int(Z // 8) + j), [])): continue
    trees.append([round(X, 1), round(Z, 1), round(h, 1), round(R, 1), round(float(dens[r, q]), 1)]); grid.setdefault((int(X // 8), int(Z // 8)), []).append(trees[-1])
print('trees', len(trees), 'cover', np.percentile([t[4] for t in trees], [5, 25, 50, 75, 95]))

def packed(K):      # as in build_west.py
    k = np.round(K * 50).astype('i4'); a = np.zeros((k.shape[0] + 1, k.shape[1] + 1), 'i4'); a[1:, 1:] = k; r = (a[1:, 1:] - a[1:, :-1] - a[:-1, 1:] + a[:-1, :-1]).ravel(); r = (r << 1) ^ (r >> 31); assert r.max() < 65536
    return base64.b64encode(zlib.compress((r & 255).astype('u1').tobytes() + (r >> 8).astype('u1').tobytes(), 9)).decode()
cm = lambda l: (lambda q: np.concatenate([q[:1], np.diff(q, axis=0)]).ravel().tolist())(np.round(np.asarray(l) * 20).astype(int))      # paint in steps of five centimetres
out = dict(part=dict(x0=X0, z0=Z0, nx=nx, nz=nz, cell=C, h=packed(H)), decks=decks, pave=pave, paint=[[cm(l) for l, k in strokes if k == c] for c in (0, 1)], buildings=buildings, rails=[flat_(r) for r in rails], trees=[round(v * 10) for t in trees for v in t])
(D / 'sparkman.json').write_text(json.dumps(out, separators=(',', ':'))); print({k: len(json.dumps(v, separators=(',', ':'))) for k, v in out.items()}, 'bytes', (D / 'sparkman.json').stat().st_size)
