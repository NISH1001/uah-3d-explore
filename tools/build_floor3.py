"""The third floor of NSSTC: hallways, lobbies and the link, the rooms to walk into, and a closed door at every other room.

usage: build_floor3.py layout3.json     (the layout is read off the plan and stays private; only walls, doors and the kind of room come out)
Same plan pixels as the floors below, and the same kind of file as tools/build_upper.py makes. Two things are added at the end of a door: which end its hinge is on, and which way it swings.
"""
import json, math, sys
from pathlib import Path
import numpy as np
R = Path(__file__).resolve().parent.parent; L = json.loads(Path(sys.argv[1]).read_text())
F, C = 10.2, 12.95                 # floor and ceiling, metres above the building's zero
HEAD = round(F+2.15, 3)            # top of a doorway
WELL = [(1, 278.5), (0, 826), (0, 686.5), (0, 467)]      # the edge of each stairwell its doorway is on: axis, line (src/places/campus/upper.js has the wells)
box = lambda a: (a['x0'], a['y0'], a['x1'], a['y1'])
hall = [(*box(a), a['floor']) for a in L['areas']]; rooms = [(*box(a), a['floor']) for a in L['open_rooms']]; blocks = [box(b) for b in L['blocks']]
# drawn as a door on the plan, but in the building the hallway simply runs on: x0, y0, x1, y1, full width and height
OPEN = [(127.56, 844.22, 130.15, 860.09)]
L['doors'] = [d for d in L['doors'] if not any('way' in d and d['ax'] == 1 and d['line'] == o[0] and o[1] < d['a'] < o[3] for o in OPEN)]; hall += [(*o, 'carpet') for o in OPEN]
ways, joins = [], []
for d in L['doors']:
    if 'way' not in d: continue
    lo, hi = sorted(d['way']); r = (d['a'], lo, d['b'], hi) if d['ax'] == 0 else (lo, d['a'], hi, d['b']); d['r'] = r; ways.append(d)
    if d['well'] is not None:      # the few steps from the door to the stairs
        ax, w = WELL[d['well']]; assert ax == d['ax']; p, q = sorted((w, d['way'][1])); a, b = d['a']-.5, d['b']+.5
        rooms.append((a, p, b, q, 'tile') if ax == 0 else (p, a, q, b, 'tile')); joins.append((ax, w, a, b))
sorted_joins = [next(j for j in joins if j[:2] == w) for w in WELL]
# a grid whose lines are the walls themselves, so nothing is rounded
near = lambda v: round(v*100)/100
xs, ys = [np.array(sorted({near(e[k]) for e in hall+rooms+[(*b, 0) for b in blocks]+[(*w['r'], 0) for w in ways] for k in ks})) for ks in ((0, 2), (1, 3))]
cx, cy = (xs[1:]+xs[:-1])/2, (ys[1:]+ys[:-1])/2; inside = lambda r: np.ix_((cy > r[1]) & (cy < r[3]), (cx > r[0]) & (cx < r[2]))
ceil = np.full((len(cy), len(cx)), np.nan); kind = np.zeros(ceil.shape, int)
for r in hall+rooms: ceil[inside(r)] = C; kind[inside(r)] = r[4] == 'carpet'
for r in hall:
    if r[4] == 'tile': kind[inside(r)] = 0
for b in blocks: ceil[inside(b)] = np.nan
for w in ways: ceil[inside(w['r'])] = HEAD; kind[inside(w['r'])] = 0
# everything has to hang together
from collections import deque
seen = np.zeros(ceil.shape, bool); s = (int(np.searchsorted(ys, 940))-1, int(np.searchsorted(xs, 66))-1); q = deque([s]); seen[s] = True; assert not np.isnan(ceil[s])
while q:
    j, i = q.popleft()
    for u, v in ((j+1, i), (j-1, i), (j, i+1), (j, i-1)):
        if 0 <= u < ceil.shape[0] and 0 <= v < ceil.shape[1] and not np.isnan(ceil[u, v]) and not seen[u, v]: seen[u, v] = True; q.append((u, v))
print('cut off from the lobby:', [r for r in hall+rooms if not seen[inside(r)].any()]); ceil[~seen] = np.nan
todo = ~np.isnan(ceil); flat = []
while todo.any():
    y, x = np.argwhere(todo)[0]; v = ceil[y, x], kind[y, x]; same = lambda r, c: todo[r, c] & (ceil[r, c] == v[0]) & (kind[r, c] == v[1]); e = x
    while e < len(cx) and same(y, e): e += 1
    b = y+1
    while b < len(cy) and same(b, slice(x, e)).all(): b += 1
    todo[y:b, x:e] = False; flat.append([xs[x], ys[y], xs[e], ys[b], F, float(v[0]), 'carpet' if v[1] else 'tile'])
segs = []      # axis, line, from, to, bottom, top, side; 'w' is a wall, 'h' the piece over a doorway
for ax in (0, 1):
    f, ln, al = (ceil, ys, xs) if ax == 0 else (ceil.T, xs, ys); f = np.vstack([np.full((1, f.shape[1]), np.nan), f, np.full((1, f.shape[1]), np.nan)])
    for i in range(1, f.shape[0]):
        a, b = f[i-1], f[i]; na, nb = np.isnan(a), np.isnan(b); key = [None]*len(a)
        for j in np.flatnonzero(~(na & nb) & ~(a == b)): key[j] = ('w', F, b[j], 1) if na[j] else ('w', F, a[j], -1) if nb[j] else ('h', min(a[j], b[j]), max(a[j], b[j]), 1 if b[j] > a[j] else -1)
        j = 0
        while j < len(key):
            if key[j] is None: j += 1; continue
            e = j
            while e < len(key) and key[e] == key[j]: e += 1
            k, lo, hi, side = key[j]; segs.append([ax, ln[i-1], al[j], al[e], round(float(lo), 3), round(float(hi), 3), side, k]); j = e
def cutout(segs, ax, w, p, q, tol=.05):      # take a stretch out of a wall
    out = []
    for g in segs:
        if g[0] != ax or abs(g[1]-w) > tol or g[3] <= p+.01 or g[2] >= q-.01: out.append(g); continue
        if g[2] < p-.01: out.append([*g[:3], p, *g[4:]])
        if g[3] > q+.01: out.append([*g[:2], q, *g[3:]])
    return out
for j in joins: segs = cutout(segs, *j)
# corners cut off by a wall with a door in it: the square corner behind it goes
slants, sdoors, signs = [], [], {}
key = lambda x, y: '%g,%g' % (round(x, 2), round(y, 2))
for s in L['slants']:
    a, b, c = s['a'], s['b'], s['corner']; l = math.dist(a, b); m = [(a[0]+b[0])/2, (a[1]+b[1])/2]; n = [-(b[1]-a[1])/l, (b[0]-a[0])/l]
    if n[0]*(m[0]-c[0])+n[1]*(m[1]-c[1]) < 0: n = [-n[0], -n[1]]
    slants.append([*a, *b, F, C, *[round(v, 5) for v in n]]); xl, xh = sorted((a[0], b[0])); yl, yh = sorted((a[1], b[1])); segs = cutout(segs, 0, c[1], xl, xh, 1.6); segs = cutout(segs, 1, c[0], yl, yh, 1.6)
    t = [-n[1], n[0]]; e = s['a'] if s['hinge'] == 'a' else s['b']; x, y = round(m[0], 2), round(m[1], 2); sdoors.append([x, y, round(min(9.2, l-1.6), 2), F, round(n[0], 5), round(n[1], 5), 1 if (e[0]-m[0])*t[0]+(e[1]-m[1])*t[1] > 0 else -1]); signs[key(x, y)] = ['Office']
for (a, b), up in zip(L['partition'], (-1, 1)):      # the angled wall one can walk along on both sides
    l = math.dist(a, b); n = [-(b[1]-a[1])/l*up, (b[0]-a[0])/l*up]; slants.append([*a, *b, F, C, *[round(v, 5) for v in n]])
doors, lost = [], []
for d in L['doors']:
    if 'way' in d: continue
    m, w = (d['a']+d['b'])/2, d['b']-d['a']; at = [g for g in segs if g[0] == d['ax'] and g[6] == d['side'] and g[7] == 'w' and abs(g[1]-d['line']) < 1.6 and g[2] <= m <= g[3]]
    if not at: lost.append(d); continue
    g = min(at, key=lambda g: abs(g[1]-d['line'])); doors.append([d['ax'], g[1], round(m, 2), round(w, 2), F, d['side'], 0 if d['style'] == 'double' else -1 if d['hinge'] == 'a' else 1, d['swing']]); 
    if g[3]-g[2] > w+3: signs[key(*((m, g[1]) if d['ax'] == 0 else (g[1], m)))] = [d['name']]      # no wall beside it, no sign beside it
for d in L['inner_doors']:      # closed doors in the rooms one can enter
    if not d['open_room']: continue
    m, w = (d['a']+d['b'])/2, d['b']-d['a']; at = [g for g in segs if g[0] == d['ax'] and g[6] == d['side'] and abs(g[1]-d['line']) < 1.6 and g[2] <= m <= g[3]]; assert at, d
    doors.append([d['ax'], at[0][1], round(m, 2), round(w, 2), F, d['side'], -1 if d['hinge'] == 'a' else 1, 'in'])
print('doors that found no wall:', [(d['name'], d['ax'], d['line'], d['a']) for d in lost])
out_ways = []
for w in ways:
    x0, y0, x1, y1 = w['r']; n = [0, w['side']] if w['ax'] == 0 else [w['side'], 0]; swing = w['side']*(1 if w['swing'] == 'out' else -1)
    if w['name']: signs[key((x0+x1)/2, (y0+y1)/2)] = [w['name'], n]
    out_ways.append(dict(r=[round(v, 2) for v in w['r']], f=F, style=w['leaf'], s=swing, hinge=0 if w['style'] == 'double' else -1 if w['hinge'] == 'a' else 1, **({'hold': 1} if w['hold'] else {})))
# windows: cut into their walls
wins = []
for w in L['windows']:
    lo, hi = F+.42, F+2.65; i = next(i for i, g in enumerate(segs) if g[0] == 1 and abs(g[1]-w['line']) < 1.6 and g[2] <= w['a'] and g[3] >= w['b'] and g[7] == 'w'); ax, at, p, q, l, h, side, k = segs[i]
    segs[i:i+1] = [[ax, at, p, w['a'], l, h, side, k], [ax, at, w['b'], q, l, h, side, k], [ax, at, w['a'], w['b'], l, lo, side, 'l'], [ax, at, w['a'], w['b'], hi, h, side, 'h']]; wins.append([at, w['a'], w['b'], round(lo, 3), round(hi, 3), 437.6, 0, 7])
# ceiling lights: down the middle of every hallway and room, never two on top of each other
lamps = []
for a in sorted(L['areas']+L['open_rooms'], key=lambda a: -(a['x1']-a['x0'])*(a['y1']-a['y0'])):
    x0, y0, x1, y1 = box(a); w, d = x1-x0, y1-y0
    if min(w, d) < 9: continue
    nx, ny = max(1, round(w/(30 if w > d else 36))), max(1, round(d/(36 if w > d else 30)))
    for i in range(nx):
        for j in range(ny):
            x, y = x0+w*(i+.5)/nx, y0+d*(j+.5)/ny
            if all(math.dist((x, y), l) > 17 for l in lamps) and all(any(r[0]+.2 < x+u < r[2]-.2 and r[1]+.2 < y+v < r[3]-.2 for r in hall+rooms) for u in (-6.4, 6.4) for v in (-3.3, 3.3)): lamps.append([round(x, 1), round(y, 1)])
segs = [[g[0], *[round(float(v), 2) for v in g[1:4]], *g[4:]] for g in segs if g[3]-g[2] > .02]; flat = [[*[round(float(v), 2) for v in r[:4]], *r[4:]] for r in flat]
print('area m2', round(sum((r[2]-r[0])*(r[3]-r[1]) for r in flat)*.0985**2), 'pieces', len(flat), 'walls', len(segs), 'doors', len(doors), 'corner doors', len(sdoors), 'ways', len(out_ways), 'signs', len(signs))
(R/'public/data/nsstc_floor3.json').write_text(json.dumps(dict(floor=F, ceiling=C, flat=flat, segs=segs, slants=slants, doors=doors, sdoors=sdoors, ways=out_ways, wins=wins, signs=signs, lamps=lamps, rooms=[[round(v, 1) for v in box(a)] for a in L['open_rooms']], wells=[[ax, w, round(a, 2), round(b, 2)] for ax, w, a, b in sorted_joins]), separators=(',', ':')))
(R/'rooms3.local.json').write_text(json.dumps({key(*k): v for k, v in [((d['x'], d['y']), d['room']) for d in L.get('numbered', [])]}, indent=0))      # room numbers: none can be read off this plan
