"""The form of Luna J.: the free MakeHuman base mesh (makehuman/data of github.com/makehumancommunity/makehuman, released under CC0 1.0), shaped by hand with its own shape
targets and set in the pose the people of the game stand in. Used by build_luna.py. Metres, z up, looking along +y; her right is at +x."""
import json, math, numpy as np
from pathlib import Path
W = lambda t: np.clip(t, 0, 1)**2*(3-2*np.clip(t, 0, 1))
G = lambda d, s: np.exp(-(d/s)**2)
# which targets, and how much of each
MACRO = {'macrodetails/caucasian-female-young': .60, 'macrodetails/asian-female-young': .40, 'macrodetails/universal-female-young-averagemuscle-averageweight': .85, 'macrodetails/universal-female-young-minmuscle-averageweight': .15, 'macrodetails/height/female-young-averagemuscle-averageweight-minheight': .55}
FACE = {'head/head-oval': .62, 'head/head-round': .05, 'chin/chin-jaw-drop-decr': .10, 'chin/chin-width-decr': .12,
    'cheek/*-cheek-volume-incr': .30, 'cheek/*-cheek-bones-incr': .10, 'eyes/*-eye-scale-incr': .48, 'eyes/*-eye-corner1-down': .15, 'eyes/*-eye-corner2-up': .15, 'eyes/*-eye-height2-incr': .10, 'eyes/*-eye-bag-decr': .35,
    'nose/nose-point-width-incr': .32, 'nose/nose-volume-incr': .18, 'nose/nose-scale-vert-incr': .22, 'nose/nose-width2-incr': .04, 'nose/nose-hump-decr': .15, 'nose/nose-scale-depth-decr': .08, 'nose/nose-flaring-incr': .10, 'nose/nose-greek-incr': .16,
    'mouth/mouth-cupidsbow-incr': .30, 'mouth/mouth-upperlip-volume-decr': .55, 'mouth/mouth-lowerlip-volume-decr': .25, 'mouth/mouth-upperlip-height-decr': .45, 'mouth/mouth-lowerlip-height-decr': .10, 'mouth/mouth-scale-horiz-incr': .30, 'mouth/mouth-angles-up': .35, 'forehead/forehead-scale-vert-decr': .15}
X = 'expression/units/caucasian/'
REST = {X+'mouth-corner-puller': .33, 'cheek/*-cheek-trans-up': .35, 'mouth/mouth-dimples-in': .15, X+'eye-*-opened-up': .03}      # the friendly face she has when she does nothing
KEYS = {'blink': {X+'eye-*-closure': 1.0}, 'smile': {X+'mouth-corner-puller': .42, X+'mouth-retraction': .10, X+'eye-*-slit': .16, 'cheek/*-cheek-volume-incr': .30}, 'talk': {X+'mouth-open': .085}, 'brows': {X+'eyebrows-*-up': .7}}
CLOSE = 1
def obj(path):
    V, T, F, g = [], [], {}, None
    for l in open(path):
        a = l.split()
        if not a: continue
        if a[0] == 'v': V.append([float(q) for q in a[1:4]])
        elif a[0] == 'vt': T.append([float(q) for q in a[1:3]])
        elif a[0] == 'g': g = a[1]
        elif a[0] == 'f': F.setdefault(g, []).append([tuple(int(i)-1 if i else -1 for i in (q.split('/')+[''])[:2]) for q in a[1:]])
    return np.array(V), np.array(T), F
class Form:
    def __init__(s, src, tall=1.50):
        s.src = Path(src); V, s.uv, s.F = obj(s.src/'3dobjs/base.obj' if (s.src/'3dobjs').exists() else s.src/'base.obj'); s.n = len(V); s.base = V
        V = V+s.shape(MACRO)+s.shape(FACE)+s.shape(REST); keys = {k: s.shape(w) for k, w in KEYS.items()}
        turn = lambda A: np.stack([-A[:, 0], A[:, 2], A[:, 1]], 1)
        V = turn(V); body = np.unique([q[0] for f in s.F['body'] for q in f]); s.body = body; lo, hi = V[body, 2].min(), V[body, 2].max(); k = tall/(hi-lo); mid = V[body, 1]; V[:, 2] -= lo; V *= k; V[:, 0] -= np.sign(V[:, 0])*.011*W((np.abs(V[:, 0])-.05)/.07)*W((V[:, 2]-.90)/.12)*(1-W((V[:, 2]-1.235)/.03)); s.V = V;      # narrower shoulders
        s.keys = {n: turn(A)*k for n, A in keys.items()}
        s.W = json.load(open(s.src/'rigs/default_weights.mhw'))['weights']; s.pose()
    def shape(s, want):
        A = np.zeros((s.n, 3))
        for n, w in want.items():
            for q in ([n] if '*' not in n else [n.replace('*-cheek', 'l-cheek').replace('*-ear-', 'l-ear-').replace('*-eye-', 'l-eye-').replace('-*-', '-left-'), n.replace('*-cheek', 'r-cheek').replace('*-ear-', 'r-ear-').replace('*-eye-', 'r-eye-').replace('-*-', '-right-')]):
                for l in open(s.src/'targets'/f'{q}.target'):
                    a = l.split()
                    if len(a) == 4 and a[0][0] != '#': A[int(a[0])] += [w*float(x) for x in a[1:]]
        return A
    def joint(s, n): return s.V[np.unique([q[0] for f in s.F['joint-'+n] for q in f])].mean(0)
    def weight(s, *names):
        w = np.zeros(s.n)
        for n in names:
            for i, x in s.W.get(n, []): w[i] += x
        return np.clip(w, 0, 1)
    def turn(s, w, c, axis, a):      # turns what hangs on w about a point
        ax = np.array(axis, float); ax /= np.linalg.norm(ax); a = w[:, None]*a; P = s.V-c; s.V = c+P*np.cos(a)+np.cross(ax, P)*np.sin(a)+ax*(P@ax)[:, None]*(1-np.cos(a))
    def pose(s):
        for t, d in (('L', -1), ('R', 1)):      # her left is at -x
            l = t.lower(); F = lambda i, j: [f'finger{i}-{q}.{t}' for q in range(j, 4)]; hand = [f'wrist.{t}']+[f'metacarpal{i}.{t}' for i in range(1, 5)]+[f'finger{i}-{j}.{t}' for i in range(1, 6) for j in (1, 2, 3)]; low = [f'lowerarm01.{t}', f'lowerarm02.{t}']+hand; up = [f'upperarm01.{t}', f'upperarm02.{t}']+low
            sh, el, wr = (s.joint(f'{l}-{n}') for n in ('shoulder', 'elbow', 'hand')); along = (el-sh)/np.linalg.norm(el-sh); fwd = np.array([0, 1, 0.])
            wrist_ax = np.cross(s.joint(f'{l}-finger-3-1')-wr, s.joint(f'{l}-finger-5-1')-s.joint(f'{l}-finger-2-1')); knuckle = s.joint(f'{l}-finger-5-1')-s.joint(f'{l}-finger-2-1'); knuckle /= np.linalg.norm(knuckle)
            palm = wrist_ax/np.linalg.norm(wrist_ax)
            # a hand at rest: the fingers curl in a little, the little finger most, and the thumb hangs beside the forefinger
            for i, a in ((2, .19), (3, .20), (4, .20), (5, .21)):
                for j, k in ((3, .55), (2, 1.15), (1, 1)): s.turn(s.weight(*F(i, j)), s.joint(f'{l}-finger-{i}-{j}'), knuckle, -a*k*d)      # most at the middle joint, least at the tip
            for ax, a in ((palm, .30), (knuckle, .25)): s.turn(s.weight(*F(1, 1)), s.joint(f'{l}-finger-1-1'), ax, a*d)
            for i, a in ((2, .30), (4, -.25), (5, -.55)): s.turn(s.weight(*F(i, 1)), s.joint(f'{l}-finger-{i}-1'), palm, a*d*CLOSE)
            # the upper arm to where arms hang, then the forearm a little forward
            goal = np.array([d*math.sin(math.radians(7)), .02, -math.cos(math.radians(7))]); goal /= np.linalg.norm(goal); ax = np.cross(along, goal); ang = math.asin(np.linalg.norm(ax)); s.turn(np.clip(s.weight(*up)+.45*s.weight(f'shoulder01.{t}'), 0, 1), sh, ax, ang)
            el, wr = s.joint(f'{l}-elbow'), s.joint(f'{l}-hand'); u = (wr-el)/np.linalg.norm(wr-el); goal = np.array([d*.085, .17, -.98]); goal /= np.linalg.norm(goal); ax = np.cross(u, goal); s.turn(s.weight(*low), el, ax, math.asin(np.linalg.norm(ax)))
            el, wr = s.joint(f'{l}-elbow'), s.joint(f'{l}-hand'); u = (wr-el)/np.linalg.norm(wr-el); kn = s.joint(f'{l}-finger-5-1')-s.joint(f'{l}-finger-2-1'); kn -= u*(kn@u); kn /= np.linalg.norm(kn); goal = np.array([d*.32, -1, 0]); goal -= u*(goal@u); goal /= np.linalg.norm(goal)      # the thumb to the front, the palm to the thigh
            a = math.atan2(np.cross(kn, goal)@u, kn@goal); s.turn(.5*s.weight(f'lowerarm01.{t}')+1*s.weight(f'lowerarm02.{t}', *hand), wr, u, a)
            leg = [n for n in s.W if n.endswith('.'+t) and n.startswith(('upperleg', 'lowerleg', 'foot', 'toe'))]; hp, an = s.joint(f'{l}-upper-leg'), s.joint(f'{l}-ankle'); goal = np.array([d*.082, hp[1]+.005, an[2]])-hp; goal /= np.linalg.norm(goal); u = (an-hp)/np.linalg.norm(an-hp); ax = np.cross(u, goal); s.turn(s.weight(*leg), hp, ax, math.asin(np.linalg.norm(ax)))
        mid = s.joint('pelvis')[1]; s.V[:, 1] -= s.joint('neck')[1]*0+mid
        s.J = {}
        for n, j in (('sh', 'shoulder'), ('el', 'elbow'), ('wr', 'hand'), ('hip', 'upper-leg'), ('kn', 'knee'), ('an', 'ankle')): q = (s.joint('r-'+j)*[1, 1, 1]+s.joint('l-'+j)*[-1, 1, 1])/2; s.J[n] = tuple(float(x) for x in q)
        s.J['neck'] = tuple(s.joint('neck')); s.J['head'] = tuple(s.joint('head')); s.J['hips'] = tuple(s.joint('pelvis')); s.J['eyeR'], s.J['eyeL'] = tuple(s.joint('r-eye')), tuple(s.joint('l-eye'))
