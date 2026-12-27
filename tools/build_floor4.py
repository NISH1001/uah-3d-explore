"""The fourth floor of NSSTC: hallways, lobbies, the link, the rooms you can walk into, and a closed door at every other room.

usage: build_floor4.py layout4.json     (the layout is read off the plan and stays private; only walls, doors and the kind of room come out)
Same units and same output as build_upper.py, with a little more: which side a door is hinged on, walls that cut a corner, and the stairwells.
"""
import json, math, sys
from collections import deque
from pathlib import Path
import numpy as np
R = Path(__file__).resolve().parent.parent; L = json.loads(Path(sys.argv[1]).read_text())
F, C, S = 14.3, 17.05, 2          # floor, ceiling (metres above the building's zero), cells per pixel
OX, OY, W, H = -330, 0, 910, 1100
HEAD = F+2.15
nan = np.isnan; cut = lambda x0, y0, x1, y1: np.s_[max(0, round((y0-OY)*S)):round((y1-OY)*S), max(0, round((x0-OX)*S)):round((x1-OX)*S)]
box = lambda a: [a[k] for k in ('x0', 'y0', 'x1', 'y1')]
halls = [box(a) for a in L['areas'] if a['kind'] == 'hall']; rooms = [(box(a), a['name']) for a in L['areas'] if a['kind'] == 'open room']
# edges that are the same wall drawn twice, a finger's width apart, become one
for i, j in ((0, 2), (1, 3)):
    v = sorted({b[k] for b in halls+[r for r, _ in rooms] for k in (i, j)}); group = [[v[0]]]
    for a in v[1:]: group[-1].append(a) if a-group[-1][0] < .95 else group.append([a])
    to = {a: round(sum(g)/len(g)*S)/S for g in group for a in g}
    for b in halls+[r for r, _ in rooms]:
        for k in (i, j): b[k] = to[b[k]]
ok = np.zeros((H*S, W*S), bool)
for b in halls: ok[cut(*b)] = True
CARPET = ('conference', 'big', 'training', 'shared')
ceil = np.full(ok.shape, np.nan); kind = np.zeros(ok.shape, int); ceil[ok] = C
hard = lambda x, y: 39 <= x < 191 and 830 <= y < 1048 or 500 < y < 616      # tile by the elevators and in the link, like the floors below
for j, i in np.argwhere(ok): kind[j, i] = not hard(i/S+OX, j/S+OY)
for b, n in rooms: ceil[cut(*b)] = C; kind[cut(*b)] = n.startswith(CARPET)
# the last bit of floor between a stairwell and its door
STAIR = [(83, 826, 92, 836), (278.5, 76, 283, 115.5), (270.5, 108, 278.5, 115.5)]
JOIN = [(0, 826, 83, 92), (0, 686.5, 381, 390.5), (0, 467, 518, 527), (1, 278.5, 76, 108), (0, 108, 270.5, 278.5)]      # no wall there (axis, line, from, to)
for b in STAIR: ceil[cut(*b)] = C; kind[cut(*b)] = 0
# doorways with a real way through: from floor to floor across the wall
WELL = {('x', 0): 686.5, ('x', 1): 467}
ways, signs = [], {}
key = lambda x, y: '%g,%g' % (round(x, 2), round(y, 2))
half = lambda v: round(v*S)/S
for d in L['doors']:
    if not d['note']: continue
    along, x, y, w = d['orient'] == 'x', d['x'], d['y'], d['width']; free = lambda t: not nan(ceil[(round((t-OY)*S), round((x-OX)*S)) if along else (round((y-OY)*S), round((t-OX)*S))])
    q = y if along else x; a = b = half(q)
    while not free(a-.5): a -= .5; assert q-a < 6, (d['name'], x, y)
    while not (free(b) or along and b in (686.5, 467) and d['name'] == 'Stairs'): b += .5; assert b-q < 6, (d['name'], x, y)
    m = half((x if along else y)-w/2), half((x if along else y)+w/2); r = [m[0], a, m[1], b] if along else [a, m[0], b, m[1]]
    c = cut(*r); assert nan(ceil[c]).all(), ('doorway overlaps a room', d['name'], r); fire = d['note'].startswith('fire')
    ways.append(dict(r=r, f=F, style='steel' if fire or d['name'] == 'Stairs' else 'wood', s=d['swing'], h=1 if d['hinge'] == 'hi' else -1, **({'hold': 1} if fire else {})))
    if d['name']: signs[key((r[0]+r[2])/2, (r[1]+r[3])/2)] = [d['name'], [0, -d['swing']] if along else [-d['swing'], 0]]
for w in ways: ceil[cut(*w['r'])] = HEAD; kind[cut(*w['r'])] = 0
# men's and women's doors by the lobby open out into their niche: their sign belongs on that side too
for w in ways:
    k = key((w['r'][0]+w['r'][2])/2, (w['r'][1]+w['r'][3])/2)
    if signs.get(k, [''])[0] in ("Men's", "Women's"): signs[k][1] = [-v for v in signs[k][1]] if (signs[k][0] == "Men's") == (signs[k][1][1] > 0) else signs[k][1]
# everything must hang together with the elevator lobby
seen = np.zeros_like(ok); live = ~nan(ceil); q = deque([(round((945-OY)*S), round((66-OX)*S))]); assert live[q[0]]; seen[q[0]] = True
while q:
    j, i = q.popleft()
    for u, v in ((j+1, i), (j-1, i), (j, i+1), (j, i-1)):
        if live[u, v] and not seen[u, v]: seen[u, v] = True; q.append((u, v))
print('cells cut off from the elevators:', int((live & ~seen).sum()))
J_ = np.argwhere(live & ~seen)
if len(J_): print('   at', J_.min(0)[::-1]/S+[OX, OY], J_.max(0)[::-1]/S+[OX, OY])
todo = live.copy(); flat = []
while todo.any():
    y, x = np.argwhere(todo)[0]; v = ceil[y, x], kind[y, x]; same = lambda r, c: todo[r, c] & (ceil[r, c] == v[0]) & (kind[r, c] == v[1]); e = x
    while e < W*S and same(y, e): e += 1
    b = y+1
    while b < H*S and same(b, slice(x, e)).all(): b += 1
    todo[y:b, x:e] = False; flat.append([x/S+OX, y/S+OY, e/S+OX, b/S+OY, F, round(float(v[0]), 3), 'carpet' if v[1] else 'tile'])
segs = []      # axis, line, from, to, bottom, top, side; 'w' is a wall, 'h' the piece over a doorway
for ax in (0, 1):
    f = ceil if ax == 0 else ceil.T; o, p = (OY, OX) if ax == 0 else (OX, OY)
    for i in range(1, f.shape[0]):
        a, b = f[i-1], f[i]; na, nb = nan(a), nan(b); keys = [None]*len(a)
        for j in np.flatnonzero(~(na & nb) & ~(a == b)): keys[j] = ('w', F, b[j], 1) if na[j] else ('w', F, a[j], -1) if nb[j] else ('h', min(a[j], b[j]), max(a[j], b[j]), 1 if b[j] > a[j] else -1)
        j = 0
        while j < len(keys):
            if keys[j] is None: j += 1; continue
            e = j
            while e < len(keys) and keys[e] == keys[j]: e += 1
            k, lo, hi, side = keys[j]; segs.append([ax, i/S+o, j/S+p, e/S+p, F if k == 'w' else round(float(lo), 3), round(float(hi), 3), side, k]); j = e
def opened(g):
    for a, w, p, q in JOIN:
        if g[0] == a and g[1] == w and g[7] == 'w' and min(g[3], q)-max(g[2], p) > .01:
            return [x for x in ([*g[:2], g[2], max(g[2], p), *g[4:]], [*g[:2], min(g[3], q), g[3], *g[4:]]) if x[3]-x[2] > .01]
    return [g]
segs = [x for g in segs for x in opened(g)]
doors, inner, off = [], 0, []
for d in L['doors']:
    if d['note']: continue
    if not d['hall']: inner += 1; continue
    ax = 0 if d['orient'] == 'x' else 1; u, v = (d['x'], d['y']) if ax == 0 else (d['y'], d['x']); w = d['width']; best = None
    for a, at, p, q, lo, hi, side, k in segs:
        if a != ax or k != 'w' or hi < C or not (p <= u <= q): continue
        if best is None or abs(at-v) < abs(best[1]-v): best = [ax, at, u, w, F, side, {'hi': 1, 'lo': -1, 'two': 0}[d['hinge']], int(d['swing'] == side), p, q]
    assert best and abs(best[1]-v) < 5, ('no wall for a door', d); p, q = best[8:]
    c = min(max(u, p+w/2+.1), q-w/2-.1) if q-p > w+.2 else (p+q)/2; best[3] = round(min(w, q-p-.2), 2); off.append(abs(c-u))
    if abs(c-u) > .7: print('   door moved along its wall', d['name'], round(u, 1), round(v, 1), 'by', round(c-u, 2), 'wall', p, q, 'width', w)
    best[2] = round(c, 2); best = best[:8]
    x, y = (best[2], best[1]) if ax == 0 else (best[1], best[2]); signs[key(x, y)] = [d['name']]; doors.append(best)
for i, a in enumerate(doors):
    for b in doors[:i]: assert not (a[:2] == b[:2] and abs(a[2]-b[2]) < (a[3]+b[3])/2), ('two doors in one place', a, b)
slants, sdoors = [], []
for s in L['slants']:
    n = math.hypot(*s['n']); (xa, ya), (xb, yb) = s['a'], s['b']; t = math.hypot(xb-xa, yb-ya); nx, ny = (yb-ya)/t, -(xb-xa)/t
    if nx*s['n'][0]+ny*s['n'][1] < 0: nx, ny = -nx, -ny
    slants.append([xa, ya, xb, yb, F, C, round(nx, 4), round(ny, 4)]); k = ((s['door'][0]-xa)*(xb-xa)+(s['door'][1]-ya)*(yb-ya))/t/t; x, y = round(xa+(xb-xa)*k, 2), round(ya+(yb-ya)*k, 2)
    t_ = (-ny, nx); h = {'NE': (1, -1), 'SE': (1, 1), 'NW': (-1, -1), 'W': (-1, 0)}[s['hinge']]; sdoors.append([x, y, s['width'], F, round(nx, 4), round(ny, 4), 1 if t_[0]*h[0]+t_[1]*h[1] > 0 else -1]); signs[key(x, y)] = ['Office']
# the long window of the link: line of the wall, from, to, sill, head, where the glass is, runs along x?, bars
WIN = [(next(g[1] for g in segs if g[0] == 1 and g[7] == 'w' and 436 < g[1] < 439 and g[3]-g[2] > 60), 516.5, 606, 15.19, 16.99, 439.3, 0, 0)]
# and the two of the shared office, along x, with a piece of wall between them where the building has its corner outside
WIN += [(807, -41, -3.4, 15.25, 16.95, 806, 1, 3), (807, 6.6, 36, 15.25, 16.95, 806, 1, 2)]
for x, a, b, lo, hi, _, flat_, _ in WIN:
    i = next(i for i, g in enumerate(segs) if g[0] == 1-flat_ and g[1] == x and g[2] <= a and g[3] >= b and g[7] == 'w'); ax, at, p, q, l, h, side, k = segs[i]
    segs[i:i+1] = [[ax, at, p, a, l, h, side, k], [ax, at, b, q, l, h, side, k], [ax, at, a, b, l, lo, side, 'l'], [ax, at, a, b, hi, h, side, 'h']]
print('area m2', round(live.sum()/S/S*.0985**2), 'pieces', len(flat), 'walls', len(segs), 'closed doors', len(doors)+len(sdoors), 'doorways', len(ways), 'between closed rooms, not built', inner, 'largest shift of a door along its wall, px', round(max(off), 2))
numbers = {}      # none can be read on the plan
for d in L['doors']:
    if d.get('room'): numbers[key(d['x'], d['y'])] = d['room']
(R/'rooms4.local.json').write_text(json.dumps(numbers, indent=0))
(R/'public/data/nsstc_floor4.json').write_text(json.dumps(dict(floor=F, ceiling=C, flat=flat, segs=segs, doors=doors, ways=ways, wins=WIN, slants=slants, sdoors=sdoors, signs=signs), separators=(',', ':')))
