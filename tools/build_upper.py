"""The second floor of NSSTC: hallways, lobbies and the link, four rooms to walk into, and a closed door at every other room.

usage: build_upper.py layout.json     (the layout is read off the plan and stays private; only walls, doors and the kind of room come out; the room numbers go to a second file that is never published)
Everything is in the same plan pixels as the first floor, so the two sit on top of each other. x can be negative: the west wing.
"""
import json, math, sys
from pathlib import Path
import numpy as np
R = Path(__file__).resolve().parent.parent; L = json.loads(Path(sys.argv[1]).read_text())
F, C, S = 6.10, 8.85, 2            # floor, ceiling (metres above the building's zero), cells per pixel
OX, OY, W, H = -330, 0, 910, 1100  # corner and size of the grid
HEAD = F+2.15                      # top of a doorway
WALK = ('hall', 'lobby', 'vestibule')
ok = np.zeros((H*S, W*S), bool); cut = lambda x0, y0, x1, y1: np.s_[max(0, round((y0-OY)*S)):round((y1-OY)*S), max(0, round((x0-OX)*S)):round((x1-OX)*S)]
rects = [dict(a) for a in L['areas'] if a['kind'] in WALK or 'open to hall' in (a.get('name') or '')]
# the building's west face stands a little further out than the plan has it: this hallway runs on to the window in it
for a in rects:
    if a['x0'] < -275 and a['kind'] == 'hall': a['x0'] = -313.5
for a in rects:
    if a['kind'] == 'service': a['y0'] -= .5*(a['y0'] > 1000); a['y1'] += .5*(a['y0'] < 1000)      # a niche with a restroom door at the end
for a in rects: ok[cut(a['x0'], a['y0'], a['x1'], a['y1'])] = True
# thin gaps between two pieces of the same hallway are drawing lines, not walls
gap = 3*S
for m in (ok, ok.T):
    for row in m:
        i = np.flatnonzero(np.diff(row.astype(int))); 
        for a, b in zip(i[:-1], i[1:]):
            if row[a] and not row[a+1] and b-a <= gap: row[a+1:b+1] = True
# keep only what hangs together with the elevator lobby
from collections import deque
seen = np.zeros_like(ok); q = deque([(round((945-OY)*S), round((66-OX)*S))]); seen[q[0]] = True
while q:
    j, i = q.popleft()
    for u, v in ((j+1, i), (j-1, i), (j, i+1), (j, i-1)):
        if 0 <= u < ok.shape[0] and 0 <= v < ok.shape[1] and ok[u, v] and not seen[u, v]: seen[u, v] = True; q.append((u, v))
lost = [a.get('name') for a in rects if not seen[cut(a['x0'], a['y0'], a['x1'], a['y1'])].any()]; print('cut off from the lobby:', lost)
hall = seen
# rooms to walk into: x0, y0, x1, y1, floor
ROOM = [(129, 939.5, 190, 1029, 'carpet'), (371.5, 748, 469.5, 841.5, 'carpet'), (246.5, 805, 302, 841.5, 'tile'), (-56.5, 857, 3, 935, 'carpet'),
        (83, 826, 92, 836, 'tile')]      # the last one: from a stairwell to its door
# doorways: x0, y0, x1, y1, style, swings towards (+1 / -1: east or south / west or north), what the sign says, which side of it is the hallway
WAY = [(127, 1007, 129, 1025, 'wood', 1, 'Conference room', (-1, 0)), (373.5, 841.5, 383, 844.5, 'wood', -1, 'Conference room', (0, 1)), (459.5, 841.5, 469, 844.5, 'wood', -1, 'Conference room', (0, 1)),
       (270, 841.5, 279.5, 844.5, 'wood', -1, 'Kitchen', (0, 1)), (-17.5, 854.5, .5, 857, 'wood', 1, 'Classroom', (0, -1)),
       (83, 836, 92, 838, 'steel', -1, 'Stairs', (0, 1)), (381, 684.5, 390.5, 686.5, 'steel', 1, 'Stairs', (0, -1)), (518, 463, 527, 467, 'steel', 1, 'Stairs', (0, -1))]
JOIN = [(0, 826, 83, 92), (0, 686.5, 381, 390.5), (0, 467, 518, 527)]      # where the stairwells begin: no wall here (axis, line, from, to)
# windows: line of the wall, from, to, sill, head, where the glass is, runs along x?, bars
WIN = [(439, 516.5, 612, F+.1, 8.75, 439.3, 0, 0), (-313.5, 931.5, 944.5, 7.09, 8.73, -314.6, 0, 1), (831, 163.5, 182.5, F+.1, 8.4, 829.4, 1, 3), (831, 131, 155, F+.05, 8.4, 829.4, 1, 0)]
SPLIT = 'north entry'      # doors with this in the name are part of the window there
carpet = lambda x, y: not (39 <= x < 191 and 830 <= y < 1048) and not (y > 500 and y < 616) and not (380 < x < 393 and 674 < y < 685)
ceil = np.full(ok.shape, np.nan); kind = np.zeros(ok.shape, int); ceil[hall] = C
for j, i in np.argwhere(hall): kind[j, i] = 1 if carpet(i/S+OX, j/S+OY) else 0
for x0, y0, x1, y1, k in ROOM: ceil[cut(x0, y0, x1, y1)] = C; kind[cut(x0, y0, x1, y1)] = k == 'carpet'
for x0, y0, x1, y1, *_ in WAY: c = cut(x0, y0, x1, y1); assert np.isnan(ceil[c]).all(), ('doorway overlaps a room', x0, y0); ceil[c] = HEAD; kind[c] = 0
todo = ~np.isnan(ceil); flat = []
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
        a, b = f[i-1], f[i]; na, nb = np.isnan(a), np.isnan(b); key = [None]*len(a)
        for j in np.flatnonzero(~(na & nb) & ~(a == b)): key[j] = ('w', F, b[j], 1) if na[j] else ('w', F, a[j], -1) if nb[j] else ('h', min(a[j], b[j]), max(a[j], b[j]), 1 if b[j] > a[j] else -1)
        j = 0
        while j < len(key):
            if key[j] is None: j += 1; continue
            e = j
            while e < len(key) and key[e] == key[j]: e += 1
            k, lo, hi, side = key[j]; segs.append([ax, i/S+o, j/S+p, e/S+p, F if k == 'w' else round(float(lo), 3), round(float(hi), 3), side, k]); j = e
segs = [g for g in segs if not any(g[0] == a and g[1] == w and g[2] >= p-.01 and g[3] <= q+.01 for a, w, p, q in JOIN)]
def snap(x, y, w, axes, reach=6):
    best = None
    for a, at, p, q, lo, hi, side, kind in segs:
        if a not in axes or q-p < w+.4 or kind != 'w' or hi < C: continue
        u, v = (x, y) if a == 0 else (y, x); c = min(max(u, p+w/2+.2), q-w/2-.2); d = math.hypot(u-c, v-at)
        if d < reach and (best is None or d < best[0]): best = (d, [a, at, round(c, 2), w, F, side])
    return best and best[1]
def what(n):      # the kind of room, never its name
    n = (n or '').upper(); has = lambda *w: any(k in n for k in w)
    return ('Stairs' if has('STAIR') else 'Exit' if has('OUTSIDE') else "Women's" if has('WOMEN') else "Men's" if has('MEN') and not has('MENT') else 'Office' if n.startswith('OFFICE') else 'Conference room' if has('CONF') else 'Classroom' if has('CLASSROOM') else 'Kitchen' if has('KITCHEN')
            else 'Library' if has('LIBRARY') else 'Storage' if has('STORAGE', 'MISC EQUIPMENT') else 'Computer room' if has('COMPUTER') else 'Operations' if has(' OPS ') else 'Lab' if has(' LAB', 'OPTICS', 'ASTRONOMY', 'HARDWARE', 'CLEAN') else 'Staff only' if has('JAN', 'STOR', 'ELEC', 'DATA', 'UTILITY', 'EQUIP') else 'Office' if has('SEC') and not has('SECTION') else '')
doors, signs, numbers, inner, sure = [], {}, {}, 0, lambda d: d.get('room') if d.get('room') and '?' not in d['room'] else ''
key = lambda x, y: '%g,%g' % (round(x, 2), round(y, 2))
for x0, y0, x1, y1, style, swing, text, side in WAY: signs[key((x0+x1)/2, (y0+y1)/2)] = [text, side]
for d in L['doors']:
    if SPLIT in d['name'] or 'link double' in d['name'] or 'STAIRS 1 outside' in d['name']: inner += 1; continue
    near = [w for w in WAY if w[0]-6 < d['x'] < w[2]+6 and w[1]-7 < d['y'] < w[3]+7 and what(d['name']) == w[6]]
    if near:
        if sure(d): w = near[0]; numbers[key((w[0]+w[2])/2, (w[1]+w[3])/2)] = sure(d)
        continue
    axes = {'x': (0,), 'y': (1,)}.get(d['orient'], (0, 1)); s = snap(d['x'], d['y'], min(d['width'], 18.5), axes, 6 if len(axes) == 1 else 9)
    if not s: inner += 1; continue
    if any(o[0] == s[0] and o[1] == s[1] and abs(o[2]-s[2]) < (o[3]+s[3])/2 for o in doors): print('two doors in one place, left out:', what(d['name']), d['x'], d['y']); continue
    if s[1] == 83 and s[0] == 0 and s[2] < 300 or what(d['name']) == 'Stairs' and s[0] == 1: continue      # the stair beside the Cave has a real way through (src/places/campus/upper.js)
    x, y = (s[2], s[1]) if s[0] == 0 else (s[1], s[2]); t = what(d['name']); k = key(x, y)
    if not t: print('no sign for the door at', k); 
    else: signs[k] = [t]
    if sure(d): numbers[k] = sure(d)
    doors.append(s)
# windows: cut into their walls
for x, a, b, lo, hi, _, along, _ in WIN:
    i = next(i for i, g in enumerate(segs) if g[0] == (0 if along else 1) and g[1] == x and g[2] <= a and g[3] >= b and g[7] == 'w'); ax, at, p, q, l, h, side, k = segs[i]
    segs[i:i+1] = [[ax, at, p, a, l, h, side, k], [ax, at, b, q, l, h, side, k], [ax, at, a, b, l, lo, side, 'l'], [ax, at, a, b, hi, h, side, 'h']]
print('area m2', round((~np.isnan(ceil)).sum()/S/S*.0985**2), 'pieces', len(flat), 'walls', len(segs), 'doors', len(doors), 'signs', len(signs), 'numbered', len(numbers), 'inside rooms', inner)
(R/'rooms2.local.json').write_text(json.dumps(numbers, indent=0))
ways = [dict(r=w[:4], f=F, style=w[4], s=w[5]) for w in WAY]
(R/'public/data/nsstc_floor2.json').write_text(json.dumps(dict(floor=F, ceiling=C, flat=flat, segs=segs, doors=doors, ways=ways, wins=WIN, signs=signs), separators=(',', ':')))
