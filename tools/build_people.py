"""Clothed campus characters: stylised, sculpted from simple volumes, one skinned mesh each with vertex colours.
  blender -b --factory-startup -P tools/build_people.py -- [names...]
Faces +Y in Blender, which is forward (-Z) in the game. Colours named KEY_* are swapped per person in the game."""
import bpy, bmesh, math, sys, random
from pathlib import Path
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
OUT = Path(__file__).resolve().parent.parent/'public/models/people'; OUT.mkdir(parents=True, exist_ok=True)
lin = lambda c: c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4
def rgb(h): return tuple(lin(int(h[i:i+2], 16)/255) for i in (0, 2, 4))
KEY = {'KTOP': 'ff00ff', 'KLEG': '00ffff', 'KHAIR': 'ffff00', 'KSKIN': '00ff00', 'KSHOE': '0000ff'}
col = lambda n: rgb(KEY.get(n, n))
mix = lambda a, b, t: tuple(x+(y-x)*t for x, y in zip(a, b))
smooth = lambda t: (lambda q: q*q*(3-2*q))(max(0, min(1, t)))
def ip(pts, x):
    for (a, p), (b, q) in zip(pts, pts[1:]):
        if x <= b: return p+(q-p)*max(0, (x-a)/(b-a))
    return pts[-1][1]
def sel(obs, act=None):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = act or obs[0]
def hull(*spheres, seg=16):
    bm = bmesh.new()
    for c, r in spheres:
        r = r if isinstance(r, tuple) else (r,)*3
        vs = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg//2+1, radius=1)['verts']
        for v in vs: v.co = Vector((v.co.x*r[0]+c[0], v.co.y*r[1]+c[1], v.co.z*r[2]+c[2]))
    if len(spheres) > 1:
        g = bmesh.ops.convex_hull(bm, input=bm.verts[:]); bad = {e for e in g['geom_interior']+g['geom_unused'] if isinstance(e, bmesh.types.BMVert)}
        bmesh.ops.delete(bm, geom=list(bad), context='VERTS')
        faces = {f for f in g['geom'] if isinstance(f, bmesh.types.BMFace)}; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f not in faces], context='FACES_ONLY')
    m = bpy.data.meshes.new('h'); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new('h', m); bpy.context.collection.objects.link(o); return o
def tube(pts, r): return [hull((a, r), (b, r), seg=8) for a, b in zip(pts, pts[1:])]

class Person:
    def __init__(s, **k):
        s.k = k; s.parts = []; s.f = k.get('female', False); s.fat = k.get('fat', 1.0)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        sh = .158 if s.f else .185; s.sh = sh
        s.J = dict(sh=(sh, 0, 1.43), el=(sh+.05, -.012, 1.155), wr=(sh+.074, .028, .91), hip=(.092, 0, .93), kn=(.098, .006, .50), an=(.1, -.012, .085))
    # weights: which bones may move a part, blended across the joint between them
    def weigh(s, kind, p, side):
        J = s.J; t = 'R' if side > 0 else 'L'; q = Vector((abs(p.x), p.y, p.z))
        if kind == 'head': return {'head': 1}
        if kind == 'neck': w = smooth((p.z-1.46)/.08); return {'spine': 1-w, 'head': w}
        if kind == 'torso': w = smooth((p.z-.98)/.16); return {'hips': 1-w, 'spine': w}
        if kind == 'spine': return {'spine': 1}
        if kind == 'hips': return {'hips': 1}
        if kind == 'skirt': w = smooth((.98-p.z)/.22)*smooth(abs(p.x)/.05); return {'hips': 1-w, 'thigh'+('R' if p.x > 0 else 'L'): w}
        a, b, c, n1, n2 = (J['sh'], J['el'], J['wr'], 'arm', 'fore') if kind == 'arm' else (J['hip'], J['kn'], J['an'], 'thigh', 'shin')
        d = ((Vector(b)-Vector(a)).normalized()+(Vector(c)-Vector(b)).normalized()).normalized(); w = smooth(((q-Vector(b)).dot(d)+.045)/.09); return {n1+t: 1-w, n2+t: w}
    def add(s, obs, colour, kind, side=0, voxel=.007, relax=6, keep=.35, bump=None, cut=None, shade=None, remesh=True, open_front=None):
        sel(obs); 
        if len(obs) > 1: bpy.ops.object.join()
        o = bpy.context.object
        if remesh:
            o.data.remesh_voxel_size = voxel; bpy.ops.object.voxel_remesh()
            if relax: m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = relax; bpy.ops.object.modifier_apply(modifier='s')
        if bump:
            o.data.update(); new = [v.co+v.normal*bump(v.co, v.normal) for v in o.data.vertices]
            for v, c in zip(o.data.vertices, new): v.co = c
        if keep < 1: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = keep*(.32 if remesh else 1); bpy.ops.object.modifier_apply(modifier='d')
        bm = bmesh.new(); bm.from_mesh(o.data)
        for co, no in (cut or []): bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=co, plane_no=no)
        if open_front: bmesh.ops.delete(bm, geom=[f for f in bm.faces if open_front(f.calc_center_median())], context='FACES')
        lay = bm.loops.layers.float_color.new('Col'); base = col(colour) if isinstance(colour, str) else None
        for f in bm.faces:
            f.smooth = True; fc = base or col(colour(f.calc_center_median()))
            for l in f.loops: l[lay] = (*(shade(l.vert.co, fc) if shade else fc), 1)
        bm.to_mesh(o.data); bm.free(); o.data.color_attributes.active_color = o.data.color_attributes['Col']
        for v in o.data.vertices:
            for b, w in s.weigh(kind, v.co, side).items():
                if w > .001: (o.vertex_groups.get(b) or o.vertex_groups.new(name=b)).add([v.index], w, 'REPLACE')
        o['head'] = kind == 'head'; s.parts.append(o); return o
    def tree(s, *obs):
        bm = bmesh.new()
        for o in obs: bm.from_mesh(o.data)
        t = BVHTree.FromBMesh(bm); bm.free(); return t
    def front(s, t, x, z, out=0, back=False):
        h = t.ray_cast(Vector((x, -.8 if back else .8, z)), Vector((0, 1 if back else -1, 0)))[0]; y = h.y if h else 0; return (x, y+(-out if back else out), z)

    # A closer sculpt for the main cast: lids, lips, nostrils, short beards that follow the jaw, combed hair.
    def portrait(s):
        k = s.k; skin = k['skin']; w = k.get('face', 1.0); C = Vector((0, -.012, 1.655)); hc = col(k['hair']); bc = col(k.get('beardc', k['hair'])); den = k.get('beardd', 0); short = k.get('beard') in ('short', 'chin'); chin = .036*w if k.get('beard') == 'chin' else 1; G = lambda x, z, X, Z, a, b: math.exp(-((x-X)/a)**2-((z-Z)/b)**2)
        def edge(c):   # 1 inside the beard area, fading out over the cheeks, round the lips and under the jaw
            x, z = abs(c.x)/w, c.z; top = ip([(0, 1.6035), (.012, 1.6035), (.026, 1.596), (.036, 1.590), (.050, 1.604), (.064, 1.628), (.075, 1.655), (.1, 1.66)], x)
            q = smooth((top-z)/.010+.35)*smooth((z-1.527)/.012)*smooth((c.y+.028)/.020); lips = smooth((((x/.0255)**2+((z-1.5845)/.0098)**2)**.5-.92)/.28); under = 1-.18*G(x, z, .0125, 1.570, .005, .004); return q*(lips if c.y > .05 else 1)*under
        def sh(c, f):
            x, z, y = abs(c.x), c.z, c.y; q = den*edge(c)*(.80+.35*noise.noise(c*330)); fr = smooth((y-.02)/.03)
            red = .26*G(x, z, .040, 1.612, .020, .018)*fr+.22*G(x, z, 0, 1.612, .014, .012)*fr+(.30 if y < .02 and x > .072 else 0); dark = .24*G(x, z, .031, 1.645, .020, .010)*fr+.16*G(x, z, .024, 1.628, .013, .006)*fr+.16*G(x, z, .029, 1.596, .006, .012)*fr+.22*smooth((1.565-z)/.02)*(1-fr)
            f = mix(f, (f[0]*.93, f[1]*.60, f[2]*.55), red); f = tuple(v*(1-dark)*(1+.05*noise.noise(c*60)) for v in f); return mix(f, bc, max(0, min(1, q)))
        def form(c, n):
            x, z = abs(c.x), c.z
            if c.y < .03: return 0
            return -.0075*G(x, z, .0310, 1.6425, .0150, .0095)+.0022*G(x, z, .034, 1.6625, .018, .006)+.0030*G(x, z, .041, 1.611, .016, .014)*k.get('cheek', 1)-.0016*G(x, z, 0, 1.6005, .0035, .006)-.0018*G(x, z, 0, 1.5715, .016, .0035)+.0030*G(x, z, 0, 1.556, .014, .010)-.0014*G(x, z, .030, 1.598, .0045, .014)*k.get('cheek', 1)
        jw = k.get('jaw', 1)
        P = [hull(((0, -.014, 1.668), (.076*w, .096, .097)), seg=32), hull(((0, .012, 1.632), (.0695*w, .074, .062)), ((0, .056, 1.556), (.023*w*jw, .025, .017)), ((-.045*w*jw, .010, 1.578), .021), ((.045*w*jw, .010, 1.578), .021), seg=28), hull(((-.031*w, .042, 1.603), (.030*w, .031, .032)), ((.031*w, .042, 1.603), (.030*w, .031, .032)), ((0, .052, 1.575), (.027*w, .028, .024)), seg=24)]
        nl = k.get('nose', 1); P += [hull(((0, .0835, 1.656), (.0062, .007, .008)), ((0, .0985*1.0, 1.6225), (.0082, .0085, .008)), seg=14), hull(((0, .0965+.004*(nl-1), 1.6150), (.0098*nl, .0100, .0082)), seg=16)]
        P += [hull(((d*.0112*nl, .0895, 1.6115), (.0066, .0088, .0066)), ((d*.006, .092, 1.615), .007), seg=12) for d in (-1, 1)]
        for d in (-1, 1):   # ears: rim, bowl and lobe
            e = lambda y, z, o=0: (d*(.0785*w+o), y, z); P += tube([e(-.004, 1.622, .002), e(.002, 1.640, .003), e(-.002, 1.658, .007), e(-.014, 1.667, .011), e(-.026, 1.658, .013), e(-.027, 1.640, .011), e(-.018, 1.622, .007), e(-.008, 1.612, .003)], .0042)+[hull((e(-.012, 1.642, -.002), (.006, .013, .021)), seg=12), hull((e(-.007, 1.615, .002), (.0045, .0065, .0075)), seg=10)]
        o = s.add(P, skin, 'head', voxel=.0030, relax=7, keep=.62, bump=form, shade=sh); T = s.T = s.tree(o); F = lambda x, z, out=0: s.front(T, x, z, out)
        s.add([hull(((0, -.008, 1.40), (.064, .058, .03)), ((0, -.004, 1.585), (.054*jw, .054, .03)))], skin, 'neck', keep=.5, shade=lambda c, f: tuple(v*(1-.22*smooth((c.z-1.49)/.05)) for v in f))
        lid = mix_hex(skin, '7a4636', .25); op = k.get('open', 1)
        for d in (-1, 1):
            X, Z = d*.0312, 1.6425; ey = F(X, Z)[1]; ctr = Vector((X, ey-.0085, Z)); R = .0136; surf = lambda x, z, o=0: tuple(ctr+Vector((x, math.sqrt(max(1e-6, (R+o)**2-x*x-z*z)), z)))
            s.add([hull((tuple(ctr), R), seg=24)], 'e9e3da', 'head', remesh=False, keep=1); g = surf(-d*.0004, .0003, -.0009); s.add([hull((g, (.0064, .0018, .0064)), seg=20)], k.get('iris', '2b1a10'), 'head', remesh=False, keep=1)
            s.add([hull(((g[0], g[1]+.0009, g[2]), (.0028, .0014, .0028)), seg=14)], '050505', 'head', remesh=False, keep=1); s.add([hull(((g[0]+.0017, g[1]+.0019, g[2]+.0019), .00075), seg=8)], 'ffffff', 'head', remesh=False, keep=1)
            up = [surf(x*.0132, .0064*op*(1-abs(x)**2.2)+.0004*x*d, .0010) for x in [-1+i/6 for i in range(13)]]; lo = [surf(x*.0132, -.0050*op*(1-abs(x)**2.4)+.0004*x*d, .0008) for x in [-1+i/6 for i in range(13)]]
            skinlid = [hull(*[((p[0], p[1]-dy, p[2]+dz), r) for p in q for dy, dz, r in ((0, .0011, .0017), (.0030, .0058, .0024))], seg=8) for q in zip(up, up[1:])]+[hull(*[((p[0], p[1]-dy, p[2]-dz), r) for p in q for dy, dz, r in ((0, .0009, .0013), (.0026, .0052, .0022))], seg=8) for q in zip(lo, lo[1:])]
            s.add(skinlid, lid, 'head', voxel=.0014, relax=3, keep=.45, shade=lambda c, f: tuple(v*(1+.10*smooth((c.z-Z-.006)/.004)) for v in f)); s.add(tube([(p[0], p[1]+.0011, p[2]+.0001) for p in up], .00085), '1a100c', 'head', remesh=False, keep=1)
            bt = k.get('brow', .0044); B = [(.0135, 1.6645, .62), (.021, 1.6660, .95), (.029, 1.6674, 1), (.038, 1.6672, .78), (.046, 1.6640, .5), (.052, 1.6600, .22)]
            s.add([hull(*[(F(d*x, z, .0002), (.0030, .0021, bt*t)) for x, z, t in q], seg=10) for q in zip(B, B[1:])], k['hair'], 'head', voxel=.0016, relax=2, keep=.9, bump=lambda c, n: .0006*noise.noise(Vector((c.x*700, 0, c.z*260))), shade=lambda c, f: tuple(v*(1+.5*noise.noise(c*500)) for v in f))
            s.add([hull((F(d*.0062, 1.6068, -.0004), (.0031, .0024, .0015)), seg=10)], mix_hex(skin, '2a0f0a', .8), 'head', remesh=False, keep=1)
        smile = k.get('smile', 0); mw = .0225+.0035*smile; lip = k.get('lip') or mix_hex(skin, 'a04a45', .50); cz = 1.5845; up_ = lambda x: cz+.0012+.0040*smile*abs(x)**1.8; lo_ = lambda x: up_(x)-(.0082*smile*(1-abs(x)**2.2)); xs = [-1+i/6 for i in range(13)]
        if smile: s.add([hull(*[(F(x*mw*.93, z, -.0012), .0012) for x in xs for z in (up_(x), lo_(x))], seg=8)], '2a0d0c', 'head', remesh=False, keep=1); s.add([hull(*[(F(x*mw*.72, up_(x*.72)-dz, .0002), .0010) for x in xs for dz in (.0002, .0046*(1-abs(x)**3))], seg=8)], 'eee8dd', 'head', remesh=False, keep=1)
        ul = [hull(*[(F(x*mw, up_(x)+.0021*(1-abs(x)**1.6)+(.0009*math.exp(-((abs(x)-.22)/.14)**2)), .0006), (.0022, .0022, .0004+.0021*(1-abs(x)**2))) for x in q], seg=10) for q in zip(xs, xs[1:])]; ll = [hull(*[(F(x*mw*.94, lo_(x)-.0030*(1-abs(x)**1.8), .0010), (.0022, .0030, .0005+.0030*(1-abs(x)**2))) for x in q], seg=10) for q in zip(xs, xs[1:])]
        s.add(ul, mix_hex(lip, '5a2420', .18), 'head', voxel=.0015, relax=3, keep=.45); s.add(ll, lip, 'head', voxel=.0015, relax=3, keep=.45)
        if not smile: s.add(tube([F(x*mw, up_(x)-.0002, .0018*(1-abs(x))+.0004) for x in xs], .0007), '45191a', 'head', remesh=False, keep=1)
        if short:   # a close-cropped beard: a thin textured layer on the jaw, with painted hair fading out around it
            pts = []; n = 5200
            for i in range(n):
                z = 1-2*(i+.5)/n; a = i*2.39996; r = math.sqrt(1-z*z); d = Vector((r*math.sin(a), r*math.cos(a), z)); h = T.ray_cast(Vector((0, .012, 1.605))+d*.3, -d)[0]
                if h and abs(h.x) < chin and edge(h) > .72 and not (h.y < .022 and abs(h.x) > .0725*w) and h.y > -.012: pts.append(hull((tuple(h-d*.0022), .0052), seg=6))
            s.add(pts, k.get('beardc', k['hair']), 'head', voxel=.0026, relax=3, keep=.42, bump=lambda c, n: .0011*noise.noise(Vector((c.x*420, c.y*420, c.z*150))), shade=lambda c, f: mix(tuple(v*(1+.55*noise.noise(Vector((c.x*420, c.y*420, c.z*130)))) for v in f), col(skin), .22*(1-smooth((edge(c)-.70)/.28))))
        s.mane(C, w)
        if k.get('locks'): s.locks(C, w)
    def locks(s, C, w):   # loose waves: strands combed from the part over the ears, then falling to the shoulders
        k = s.k; T = s.T; rnd = random.Random(7); hs = []; n = 74; zlo = k['locks']
        for i in range(n):
            q = i/(n-1)*2-1; sd = 1 if q > 0 else -1; b = 180-abs(q)*104; a0 = 180-abs(q)*146; ph = i*.55+rnd.uniform(-.7, .7); amp = rnd.uniform(.75, 1.3)*k.get('wave', 1); end = zlo+rnd.uniform(-.028, .022)+.018*abs(q); layer = rnd.uniform(0, .007); P = []
            for j in range(9):
                t = j/8; az = math.radians(a0+(b-a0)*smooth(t*1.05))*sd; el = math.radians(62-60*t); d = Vector((math.sin(az)*math.cos(el), math.cos(az)*math.cos(el), math.sin(el))); h = Vector((0, -.014, 1.668))+d/math.sqrt((d.x/(.0775*w))**2+(d.y/.096)**2+(d.z/.097)**2)
                P.append((h+d*(.008+.009*t+layer)+Vector((.012*(1-t), 0, .004*math.sin(t*3.1))), .0095))
            p = P[-1][0].copy(); out = Vector((p.x, p.y+.012, 0)).normalized(); side = Vector((-out.y, out.x, 0)); z0 = p.z
            for j in range(1, 17):
                t = j/16; wv = amp*(.004+.0165*t**.8); P.append((Vector((p.x, p.y, z0+(end-z0)*t))+out*(.010*math.sin(t*2.6)-.010*t*t+wv*math.sin(ph+t*13))+side*(wv*.8*math.cos(ph+t*13))+Vector((0, -.012*t, 0)), .0104*(1-.52*t**2)))
            hs += [hull((tuple(u), ru), (tuple(v), rv), seg=8) for (u, ru), (v, rv) in zip(P, P[1:])]
        hc = col(k['hair']); s.add(hs, k['hair'], 'head', voxel=.0032, relax=1, keep=.32, bump=lambda c, n: .0016*noise.noise(Vector((math.atan2(c.x, c.y+.012)*34, c.z*9, 0))), shade=lambda c, f: tuple(max(0, v*(1+.8*noise.noise(Vector((math.atan2(c.x, c.y+.012)*30, c.z*7, 0))))+.0035*smooth((c.z-1.66)/.09)) for v in f))
    def mane(s, C, w):
        k = s.k; T = s.T; rnd = random.Random(3); blobs = []; tall, side, part = k['cut']; hi = k.get('high', 0); line = [(0, 45+hi), (22, 43+hi), (40, 42+hi*.7), (54, 33+hi*.3), (66, 20), (76, 2), (84, -2), (92, 8), (104, 2), (114, -16), (135, -30), (180, -37)]; n = 4200
        for i in range(n):
            z = 1-2*(i+.5)/n; a = i*2.39996; r = math.sqrt(1-z*z); d = Vector((r*math.sin(a), r*math.cos(a), z)); az = abs(math.degrees(math.atan2(d.x, d.y))); el = math.degrees(math.asin(z))
            if el < ip(line, az)+1.6*noise.noise(d*9): continue
            h = T.ray_cast(C+d*.4, -d)[0]
            if not h or (el < 25 and 80 < az < 112 and abs(h.x) > .0815*w): continue
            t = side+(tall-side)*smooth((el-28)/34)*(.55+.45*smooth((d.y+.75)/1.1)); t *= .45+.55*smooth((el-ip(line, az))/9); t += k.get('mess', .003)*noise.noise(Vector((d.x*7+3*d.z, d.y*3.2, d.z*7)))*smooth((el-20)/30); lean = Vector((part*.010, -.006, 0))*smooth((el-35)/30)
            blobs.append(hull((tuple(h+d*(t-.004)+lean), .0078), ((tuple(h+d*.001)), .0070), seg=6))
        flow = lambda c: noise.noise(Vector(((c.x+part*.35*(c.y))*230, c.y*42, c.z*(42 if c.z > 1.70 else 60))))+.5*noise.noise(Vector((c.x*420+part*c.y*140, c.y*80, c.z*80)))
        s.add(blobs, k['hair'], 'head', voxel=.0032, relax=4, keep=k.get('capkeep', .16 if k.get('fine') else .5), bump=lambda c, n: .0026*flow(c)*smooth((c.z-1.62)/.05)+.0006*flow(c), shade=lambda c, f: mix(tuple(max(0, v*(1+.75*flow(c))+.003*flow(c)) for v in f), col(k['skin']), k.get('fade', .34)*(1-smooth((c.z-1.60)/.07)) if c.y < .03 else 0))
    def head(s):
        if s.k.get('fine'): return likeness(s)
        if s.k.get('real'): return s.portrait()
        k = s.k; skin = k['skin']; w = k.get('face', 1.0)*(.94 if s.f else 1); C = Vector((0, -.012, 1.655)); beard = k.get('stubble', 0); hc = col(k['hair'])
        def sh(c, f):
            q = 0
            if beard and c.y > -.02 and c.z < 1.622: q = beard*smooth((1.622-c.z-.012*math.cos(c.x*30))/.03)*smooth((c.y+.02)/.03)*(1-smooth((1.55-c.z)/.02))
            lip = math.exp(-((c.x/.05)**2)); warm = .10*math.exp(-(((abs(c.x)-.042)/.02)**2+((c.z-1.612)/.018)**2)) if c.y > .04 else 0
            return f if skin == 'KSKIN' else mix(mix(f, (f[0], f[1]*.55, f[2]*.5), warm), hc, q)
        o = s.add([hull(((0, -.014, 1.668), (.077*w, .096, .098))), hull(((0, .012, 1.625), (.070*w, .076, .07)), ((0, .052, 1.553), (.026*w, .03, .02)), ((-.046*w, .004, 1.575), .02), ((.046*w, .004, 1.575), .02)),
          hull(((-.034*w, .040, 1.602), (.030*w, .032, .032)), ((.034*w, .040, 1.602), (.030*w, .032, .032)), ((0, .045, 1.572), (.034*w, .034, .026))),
          hull(((0, .088, 1.652), .007), ((0, .104, 1.617), .0115)), hull(((-.012, .092, 1.612), .0085), ((.012, .092, 1.612), .0085), ((0, .10, 1.614), .009)),
          hull(((-.03, .072, 1.667), (.022, .013, .009)), ((.03, .072, 1.667), (.022, .013, .009)))]
          + [hull(((d*.078*w, -.008, 1.632), (.009, .017, .026)), ((d*.084*w, -.016, 1.645), (.007, .013, .017))) for d in (-1, 1)], skin, 'head', voxel=.0045, relax=5, keep=.4, shade=sh)
        T = s.T = s.tree(o); F = lambda x, z, out=0: s.front(T, x, z, out); sk = col(skin)
        s.add([hull(((0, -.008, 1.40), (.062*(.85 if s.f else 1), .058, .03)), ((0, -.004, 1.585), (.05*(.86 if s.f else 1), .052, .03)))], skin, 'neck', keep=.3)
        for d in (-1, 1):
            e = F(d*.0305, 1.641, -.0045); s.add([hull((e, (.0150, .0085, .0088)))], 'f4f1ec', 'head', remesh=False, keep=1)
            s.add([hull(((e[0]-d*.001, e[1]+.0052, e[2]), (.0068, .0045, .0068)))], k.get('iris', '2b1a10'), 'head', remesh=False, keep=1); s.add([hull(((e[0]-d*.001, e[1]+.0080, e[2]), (.0033, .0026, .0033)))], '050505', 'head', remesh=False, keep=1)
            s.add([hull(((e[0]+x*.0145, e[1]+.0062-abs(x)*.0035, e[2]+.0080-abs(x)*.0055), .0022), ((e[0]+(x+.4)*.0145, e[1]+.0062-abs(x+.4)*.0035, e[2]+.0080-abs(x+.4)*.0055), .0022), seg=8) for x in (-1, -.6, -.2, .2, .6)], '140d0a' if s.f else '2a1a12' if skin == 'KSKIN' else mix_hex(skin, '1a0f0a', .7), 'head', remesh=False, keep=1)
            br = .0032 if s.f else .0044; s.add(sum((tube([F(d*x, z, .001) for x, z in ((.015, 1.6695), (.026, 1.6705), (.038, 1.6685), (.049, 1.6620))], br),), []), k['hair'] if k['hair'] != 'KHAIR' else 'KHAIR', 'head', voxel=.003, relax=2, keep=.5)
        sm = .0062/(.012**1.6)*.5; mouth = [F(x*.024*w, 1.5835+.0052*abs(x)**1.6, .0004) for x in (-1, -.5, 0, .5, 1)]; lipc = k.get('lip') or mix_hex(skin, '8c3535', .42)
        s.add(tube(mouth, .0042)+tube([F(x*.016*w, 1.5785+.0030*abs(x)**1.6, .0004) for x in (-1, 0, 1)], .0044), lipc if skin != 'KSKIN' else '9a5148', 'head', voxel=.0028, relax=3, keep=.5)
        s.add(tube([(p[0], p[1]+.0036, p[2]+.0004) for p in mouth], .0011), '3a1512', 'head', remesh=False, keep=1)
        s.hair(C, w)
    # hair and beards are clusters of soft clumps grown on the scalp
    def hair(s, C, w):
        k = s.k; st = k['style']; rnd = random.Random(k['name']); T = s.T; blobs = []
        front = {'recede': 62, 'quiff': 50}.get(st, 47); line = [(0, front), (38, front-4 if st != 'recede' else 63), (62, 34), (76, 8), (92, 6), (108, -8), (135, -26), (180, -34)]
        thick, size, curl = {'short': (.010, .015, .004), 'recede': (.006, .013, .002), 'curly': (.021, .017, .010), 'quiff': (.010, .015, .004), 'swept': (.012, .015, .003), 'longcurly': (.022, .019, .010), 'wavy': (.015, .018, .006), 'long': (.013, .017, .002), 'pony': (.008, .015, .001), 'bun': (.008, .015, .001), 'buzz': (.002, .011, .000)}[st]
        n = 1100
        for i in range(n):
            z = 1-2*(i+.5)/n; a = i*2.39996; r = math.sqrt(1-z*z); d = Vector((r*math.sin(a), r*math.cos(a), z)); az = abs(math.degrees(math.atan2(d.x, d.y))); el = math.degrees(math.asin(z))
            if el < ip(line, az)+rnd.uniform(-1.5, 1.5): continue
            h = T.ray_cast(C+d*.4, -d)[0]
            if not h: continue
            up = max(0, z); t = thick*(.55+.45*smooth((el-5)/40)) + rnd.uniform(-curl, curl)
            if st == 'quiff': t += .034*smooth((el-38)/30)*smooth((d.y+.25)/.7)
            if st == 'swept': t += .020*smooth((el-35)/30)*smooth((d.y+.1)/.6)*(1+.5*d.x)
            if st == 'curly': t += .008*up
            blobs.append(hull((tuple(h+d*t), size), seg=8))
        if st in ('longcurly', 'long', 'wavy'):
            m, zlo = (46, 1.33) if st == 'longcurly' else (46, 1.40) if st == 'wavy' else (40, 1.30)
            for i in range(m):
                a = math.radians(74+(286-74)*i/(m-1)); d = Vector((math.sin(a), math.cos(a), 0)); out = .016 if st == 'long' else .03; flare = .045 if st == 'longcurly' else .026 if st == 'wavy' else .008; steps = 13 if st == 'longcurly' else 26
                for j in range(steps):
                    q = j/(steps-1); z = 1.665+(zlo+rnd.uniform(-.02, .02)-1.665)*q; wob = curl*1.3; R = .080+out*.6+flare*math.sin(q*2.6)
                    blobs.append(hull(((d.x*R*w+rnd.uniform(-wob, wob), d.y*(R+.022)-.014+rnd.uniform(-wob, wob)-.02*q, z), size*(1.1-.35*q)), seg=8))
        if st == 'pony':
            for j in range(16): q = j/15; blobs.append(hull(((math.sin(q*3)*.006, -.115-.05*math.sin(q*2.4), 1.715-.30*q), .026*(1-.55*q)+.004), seg=10))
        if st == 'bun': blobs.append(hull(((0, -.112, 1.735), (.042, .038, .038))))
        s.add(blobs, k['hair'], 'head', voxel=.0052, relax=2 if curl > .003 else 9, keep=.32, shade=None if k['hair'] == 'KHAIR' else lambda c, f: mix(f, tuple(min(1, x*1.9+.01) for x in f), .28*smooth((c.z-1.68)/.08)))
        b = k.get('beard')
        if b:
            pts = []
            for i in range(1500):
                z = 1-2*(i+.5)/1500; a = i*2.39996; r = math.sqrt(1-z*z); d = Vector((r*math.sin(a), r*math.cos(a), z)); h = T.ray_cast(Vector((0, .015, 1.61))+d*.3, -d)[0]
                if not h or h.y < -.012: continue
                x, zz = abs(h.x), h.z; top = ip([(0, 1.598), (.022, 1.602), (.034, 1.588), (.048, 1.605), (.07, 1.632), (.09, 1.64)], x); mouthgap = x < .027 and 1.5755 < zz < 1.5915
                if b == 'goatee' and (x > .036 or zz > 1.602): continue
                if zz > top or mouthgap or zz < 1.528 or (h.y > .098 and zz > 1.6): continue
                f = b == 'full'; pts.append(hull((tuple(h+d*(.0045 if f and zz < 1.575 else .0005)), .0105 if f else .0066), seg=8))
            s.add(pts, k.get('beardc', k['hair']), 'head', voxel=.0042, relax=2, keep=.4)
    def hands(s, skin):
        x, y, z = s.J['wr']; q = .86 if s.f else 1
        for d in (-1, 1):
            f = [hull(((d*(x+.001), y, z+.03), .023*q), ((d*(x+.004), y+.008, z-.015), (.017*q, .026*q, .02)), ((d*(x+.006), y+.012, z-.062), (.012*q, .037*q, .014)))]
            for i, (o, l) in enumerate(((-.026, .055), (-.009, .068), (.008, .072), (.025, .066))): f += tube([(d*(x+.006), y+.012+o*q, z-.065), (d*(x+.005), y+.014+o*q, z-.065-l*.5), (d*(x-.006), y+.018+o*q, z-.065-l*.95)], .0078*q)
            f += tube([(d*(x+.002), y+.032*q, z-.02), (d*(x-.002), y+.052*q, z-.05), (d*(x-.006), y+.054*q, z-.078)], .0088*q)
            s.add(f, skin, 'arm', d, voxel=.0042, relax=3, keep=.35)
    def top(s, colour, sleeve='long', loose=0, puff=0, hem=.90, cut=None, opening=None, kind='torso', shade=None, sleevec=None, collar=None):
        F, g = s.fat, loose; J = s.J; S = s.sh
        if s.f: hs = [hull(((-S+.02, 0, 1.425), .043+g), ((S-.02, 0, 1.425), .043+g), ((0, -.01, 1.500), (.055, .048, .015)), ((-.06, .012, 1.31), (.078+g, .098+g, .07)), ((.06, .012, 1.31), (.078+g, .098+g, .07))), hull(((-.06, .012, 1.31), (.078+g, .098+g, .07)), ((.06, .012, 1.31), (.078+g, .098+g, .07)), ((-.048, 0, 1.12), (.078+g, .083+g, .06)), ((.048, 0, 1.12), (.078+g, .083+g, .06))), hull(((-.048, 0, 1.12), (.078+g, .083+g, .06)), ((.048, 0, 1.12), (.078+g, .083+g, .06)), ((-.084, -.006, hem+.03), (.102+g, .117+g, .03)), ((.084, -.006, hem+.03), (.102+g, .117+g, .03)))]
        else: hs = [hull(((-S+.022, -.004, 1.425), .052+g), ((S-.022, -.004, 1.425), .052+g), ((0, -.012, 1.505), (.062, .052, .015)), ((-.085, 0, 1.31), (.088+g, .108*F+g, .08)), ((.085, 0, 1.31), (.088+g, .108*F+g, .08))), hull(((-.085, 0, 1.31), (.088+g, .108*F+g, .08)), ((.085, 0, 1.31), (.088+g, .108*F+g, .08)), ((-.07, .006, 1.08), (.088*F+g, .102*F+g, .06)), ((.07, .006, 1.08), (.088*F+g, .102*F+g, .06))), hull(((-.07, .006, 1.08), (.088*F+g, .102*F+g, .06)), ((.07, .006, 1.08), (.088*F+g, .102*F+g, .06)), ((-.082, -.003, hem+.025), (.104*F+g, .120*F+g, .025)), ((.082, -.003, hem+.025), (.104*F+g, .120*F+g, .025)))]
        fold = lambda c, n: .0024*math.sin(c.z*38+c.x*17+2.4*math.sin(c.x*13+c.z*9))*smooth((1.30-c.z)/.2)-(.015*math.exp(-(c.x/.050)**2-((c.z-1.472)/.032)**2) if s.k.get('fine') and c.y > .02 else 0)      # room for the chin when the head bows
        quilt = (lambda c, n: -.013+puff*abs(math.sin(math.pi*(c.z-.02*math.sin(c.x*9))/.052))**.55) if puff else fold
        o = s.add(hs, colour, kind, bump=quilt, relax=8 if puff else 22, keep=.4 if puff else .28, cut=(cut or [])+([] if not opening else opening[0]), open_front=opening[1] if opening else None, shade=shade); s.torso = s.tree(o)
        a, b, c = (Vector(J[n]) for n in ('sh', 'el', 'wr')); r0, r1, r2 = (.043, .036, .030) if s.f else (.052*F**.5, .045, .036)
        for d in (-1, 1):
            m = lambda p, e=0: (d*p.x, p.y, p.z)
            if sleeve == 'none': continue
            roll = sleeve == 'rolled'; c1 = b.lerp(c, .34) if roll else c; e = b if roll or sleeve == 'long' else a.lerp(b, .62)
            hs = [hull((m(a-Vector((.018, 0, .014))), r0+g), (m(e), (r1+g*.8 if roll or sleeve == 'long' else r0*.97+g)))] + ([hull((m(b), r1+g*.8), (m(c1), r2+g*.6+(.006 if roll else 0)))] if roll or sleeve == 'long' else [])
            ax = (c-a).normalized(); al = lambda p: (Vector((abs(p.x), p.y, p.z))-a).dot(ax)
            wr = (lambda p, n: -.007+puff*.62*abs(math.sin(math.pi*al(p)/.052))**.6) if puff else (lambda p, n: .0022*math.sin(al(p)*47+p.y*40+p.x*30)*smooth(al(p)/.15)*(.35+smooth(1-abs(al(p)-.28)/.1)))
            s.add(hs, sleevec or colour, 'arm', d, bump=wr, keep=.4 if puff else .28, shade=shade)
            if roll: s.add([hull((m(b), r1-.004), (m(c), .026 if not s.f else .022))], s.k['skin'], 'arm', d, keep=.25); s.add([hull((m(b.lerp(c, .30)), r2+g*.6+.010), (m(b.lerp(c, .40)), r2+g*.6+.008))], s.k.get('cuff', colour), 'arm', d, keep=.3)
            if sleeve == 'short':
                skin = s.k['skin']; s.add([hull((m(a.lerp(b, .3)), .040*F**.4 if not s.f else .033), (m(b), .037 if not s.f else .030)), hull((m(b), .037 if not s.f else .030), (m(c), .026 if not s.f else .022))], skin, 'arm', d, keep=.25)
        if collar: s.add([hull(*[((math.sin(t)*(.066+g*.5), math.cos(t)*(.062+g*.5)-.008, z), .009+g*.35) for z in (1.472+math.cos(t)*-.012, 1.472+collar[1]-math.cos(t)*.012)], *[((math.sin(t+.42)*(.066+g*.5), math.cos(t+.42)*(.062+g*.5)-.008, z), .009+g*.35) for z in (1.472-math.cos(t+.42)*.012, 1.472+collar[1]-math.cos(t+.42)*.012)], seg=8) for t in [i*.4189 for i in range(15)] if not (collar[2] and abs(math.sin(t/2)) < .2)], collar[0], 'spine', voxel=.005, relax=3, keep=.35)
    def legs(s, colour, length='long', loose=0, stripe=None):
        J, g = s.J, loose; h, kn, an = (Vector(J[n]) for n in ('hip', 'kn', 'an')); T = (.086 if s.f else .084)*s.fat**.4; hp = .102 if s.f else .09
        s.add([hull(((-.07, -.004, .955), (hp*.98+g*.4, .1+g*.4, .05)), ((.07, -.004, .955), (hp*.98+g*.4, .1+g*.4, .05)), ((-.075, -.012, .885), (hp*.9+g*.5, .102+g*.4, .06)), ((.075, -.012, .885), (hp*.9+g*.5, .102+g*.4, .06)))], colour, 'hips', keep=.25)
        for d in (-1, 1):
            m = lambda p: (d*p.x, p.y, p.z); fold = lambda p, n: .003*math.sin(p.z*70+p.x*30)*max(smooth((.30-p.z)/.2), 1-smooth(abs(p.z-.5)/.09))
            if length == 'long': hs = [hull((m(h-Vector((0, 0, .02))), T+g), (m(kn), .058+g)), hull((m(kn), .058+g), (m(an+Vector((0, 0, .015))), .047+g))]
            else: e = kn-Vector((0, 0, .08 if length == 'capri' else -.09)); hs = [hull((m(h-Vector((0, 0, .02))), T+g), (m(e), .068+g)), ]
            cut = [((d*(.155+g*.3), 0, 0), (1, 0, 0)), ((0, .024, 0), (0, 1, 0)), ((0, -.024, 0), (0, 1, 0))] if stripe else []
            s.add(hs, (lambda c, d=d: stripe if stripe and d*c.x > .135 and abs(c.y) < .024 else colour) if stripe else colour, 'leg', d, bump=fold, keep=.28, cut=cut[1:])
            if length != 'long': s.add([hull((m(kn+Vector((0, 0, .06))), .055), (m(kn-Vector((0, .008, .13))), .053)), hull((m(kn-Vector((0, .012, .12))), .053), (m(an), .034))], s.k['skin'], 'leg', d, keep=.25)
    def shoes(s, colour='KSHOE', sole='e9e6df', kind='shoe'):
        for d in (-1, 1):
            x = d*.1; out = d*.012
            if kind == 'sandal':
                s.add([hull(((x, -.045, .035), (.031, .035, .03)), ((x, .0, .07), .034)), hull(((x, 0, .07), .034), ((x+out, .11, .042), (.04, .03, .016)), ((x, -.03, .035), .028))]+[hull(((x+out+d*o, .128, .038), .012), ((x+out+d*o*1.05, .158-abs(o+.02)*.5, .034), .0105 if o > -.02 else .0135), seg=10) for o in (-.028, -.010, .006, .020, .033)], s.k['skin'], 'leg', d, voxel=.005, relax=3, keep=.35)
                s.add([hull(((x, -.055, .014), (.038, .036, .013)), ((x+out, .13, .014), (.05, .045, .012)))], 'b48a60', 'leg', d, voxel=.005, relax=2, keep=.3)
                s.add([hull(((x+out-.044, y, .024), .006), ((x+out-.03, y, .066+q), .006), ((x+out+.03, y, .066+q), .006), ((x+out+.044, y, .024), .006), ((x+out-.044, y+.03, .024), .006), ((x+out-.03, y+.03, .058+q), .006), ((x+out+.03, y+.03, .058+q), .006), ((x+out+.044, y+.03, .024), .006), seg=8) for y, q in ((.045, .012), (.092, -.002))], '151515', 'leg', d, voxel=.0045, relax=2, keep=.4)
            else:
                s.add([hull(((x, -.045, .055), (.036, .038, .04)), ((x, -.012, .105), (.040, .044, .02)), ((x, .03, .075), .036)), hull(((x, .02, .07), .038), ((x, -.04, .045), .034), ((x+out, .125, .045), (.043, .045, .026)))], colour, 'leg', d, voxel=.0055, relax=4, keep=.3)
                s.add([hull(((x, -.05, .015), (.042, .042, .015)), ((x+out, .125, .015), (.049, .052, .015)))], sole, 'leg', d, voxel=.0055, relax=2, keep=.3)
    def glasses(s, colour='17130f', round_=False, wire=1):
        T = s.T; w = s.k.get('face', 1.0); y = max(s.front(T, x, z)[1] for x in (.012, .03, .045) for z in (1.632, 1.65))+.004; hs = []; a, b, e = (.0225, .0185, 2.2) if round_ else (.0255, .0165, 3.6)
        for d in (-1, 1):
            c = [(d*.0325+math.copysign(abs(math.cos(t))**(2/e), math.cos(t))*a, y-.35*abs(d*.0325+math.cos(t)*a-0)**1.6, 1.641+math.copysign(abs(math.sin(t))**(2/e), math.sin(t))*b) for t in [i*math.pi/14 for i in range(29)]]
            hs += tube(c, (.0019 if round_ else .0028)*wire); ex = d*(.0325+a); hs += tube([(ex, y-.35*abs(ex)**1.6, 1.648), (d*.071*w, .052, 1.648), (d*.084*w, -.005, 1.646), (d*.083*w, -.028, 1.63)], .0022*wire)
        hs += tube([(-.0095, y+.001, 1.645), (0, y+.004, 1.647), (.0095, y+.001, 1.645)], .002); s.add(hs, colour, 'head', remesh=False, keep=1)
    def ribbon(s, path, width, thick, colour, lift=0, back=False, kind='torso', side=0):
        p = [Vector(s.front(s.torso, x, z, thick*.6+lift, back)) for x, z in path]; hs = []
        for a, b in zip(p, p[1:]):
            t = b-a; u = Vector((-t.z, 0, t.x)).normalized()*width/2; hs.append(hull(*[(tuple(q+v), thick) for q in (a, b) for v in (u, -u)], seg=8))
        s.add(hs, colour, kind, side, voxel=.0045, relax=2, keep=.35)
    def finish(s, name):
        for o in s.parts:   # a slightly large head on a shorter neck reads as friendly
            if o['head']:
                e = 1.045 if s.k.get('real') else 1.1
                for v in o.data.vertices: v.co = (v.co.x*e, v.co.y*e, (v.co.z-1.53)*e+1.508)
        sel(s.parts); bpy.ops.object.join(); b = bpy.context.object; b.name = 'Body'; b.data.materials.clear(); m = bpy.data.materials.new('Cloth'); b.data.materials.append(m)
        J = s.J; bpy.ops.object.armature_add(); a = bpy.context.object; a.name = 'Rig'; bpy.ops.object.mode_set(mode='EDIT'); eb = a.data.edit_bones; eb.remove(eb[0])
        def bone(n, h, t, par=None): x = eb.new(n); x.head, x.tail = h, t; x.parent = eb[par] if par else None
        bone('hips', (0, 0, .95), (0, 0, 1.06)); bone('spine', (0, 0, 1.06), (0, 0, 1.45), 'hips'); bone('head', (0, -.005, 1.52), (0, -.005, 1.76), 'spine')
        for d, t in ((-1, 'L'), (1, 'R')):
            g = lambda n: (d*J[n][0], J[n][1], J[n][2]); bone('arm'+t, g('sh'), g('el'), 'spine'); bone('fore'+t, g('el'), g('wr'), 'arm'+t); bone('thigh'+t, g('hip'), g('kn'), 'hips'); bone('shin'+t, g('kn'), g('an'), 'thigh'+t)
        bpy.ops.object.mode_set(mode='OBJECT'); b.parent = a; b.modifiers.new('a', 'ARMATURE').object = a; k = s.k.get('scale', .955 if s.f else 1); a.scale = (k,)*3
        bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=str(OUT/f'{name}.glb'), use_selection=True, export_yup=True, export_animations=False, export_materials='PLACEHOLDER', export_texcoords=False, export_vertex_color='ACTIVE')
        print('PERSON', name, 'verts', len(b.data.vertices), 'unweighted', sum(1 for v in b.data.vertices if not sum(g.weight for g in v.groups)))
def mix_hex(a, b, t):
    a = KEY.get(a, a); return ''.join(f'{round(int(a[i:i+2], 16)*(1-t)+int(b[i:i+2], 16)*t):02x}' for i in (0, 2, 4))
def V_open(w0, w1, z0, z1):   # straight-edged front opening, w0 wide at the bottom, w1 at the top
    n = lambda d: (Vector((z1-z0, 0, d*(w0-w1)))).normalized()*d
    at = lambda z: w0+(w1-w0)*(z-z0)/(z1-z0)
    return [((d*w0, 0, z0), n(d)) for d in (-1, 1)], lambda c: c.y > .02 and abs(c.x) < at(c.z)

def paradox():
    p = Person(name='paradox', skin='b9845f', hair='100d0c', style='short', real=True, cut=(.0125, .0055, .0), mess=.003, beardd=.60, beardc='2a201b', iris='21140d', face=.965, jaw=.93, cheek=1.25, nose=1.07, brow=.0052, fat=.94, scale=.96); p.head()
    p.top('17494b', 'none', collar=('17494b', .020, True)); buttons(p); fleece = lambda c, f: tuple(v*(1+.22*noise.noise(c*150)) for v in f)
    p.top('3d62a6', loose=.017, hem=.855, opening=V_open(.062, .060, .84, 1.48), shade=fleece, collar=('3d62a6', .034, True))
    for d in (-1, 1): p.ribbon([(d*.105, 1.455), (d*.118, 1.40), (d*.128, 1.33), (d*.138, 1.25), (d*.150, 1.18)], .05, .007, '25262a', kind='spine')
    p.add([hull(((-.105, -.15, 1.40), .035), ((.105, -.15, 1.40), .035), ((-.115, -.16, 1.07), .04), ((.115, -.16, 1.07), .04), ((-.09, -.235, 1.10), .04), ((.09, -.235, 1.10), .04), ((-.08, -.2, 1.39), .035), ((.08, -.2, 1.39), .035))], '1f2023', 'spine', keep=.2)
    p.hands(p.k['skin']); p.legs('85745c', loose=.008); p.shoes('8f9296', 'eceae4'); p.finish('paradox')
def void():   # the other one of the two: long loose curls, a light beard, a brown hooded jacket over a white T-shirt, gray sweatpants
    p = Person(name='void', skin='b9845f', hair='100d0d', style='wavy', real=True, fine=True, cut=(.0125, .0070, .10), mess=.004, high=5, beardd=.92, cheekhair=.50, cheekline=-.010, beardc='17110e', beardn=1500, beardl=.0040, beardr=.00036, beardh='1c1411', lipgap=(.0225, .0080), smile=.26, gap=0, iris='21140d', face=.97, jaw=.95, cheek=1.25, nose=1.10, brow=.0068, browhairs=300, open=1.0, lip='a8675a', fat=.95, scale=.96,
      brows=[(.0125, 1.6605, .80), (.021, 1.6625, 1.05), (.031, 1.6645, 1.05), (.040, 1.6640, .80), (.048, 1.6605, .5), (.054, 1.6565, .2)]); p.head(); waves(p, 1.430, part=5, n=150, r=.0062, wave=2.7, turn=12, flare=1.5, body=.013, lift=.0065, fine=70, voxel=.0029, keep=.135, front=71, seed=17)
    B = '7a4a2e'; cotton = lambda c, f: tuple(v*(1+.16*noise.noise(c*38)+.10*noise.noise(c*170)) for v in f)
    p.top('ece9e2', 'none'); ring(p, 'e4e0d8'); p.top(B, loose=.020, hem=.86, opening=V_open(.052, .060, .80, 1.48), shade=cotton); wings(p, '6f432a')
    p.add([hull(((-.080, -.085, 1.475), .036), ((.080, -.085, 1.475), .036), ((0, -.128, 1.425), (.075, .034, .055)))], '744529', 'spine', bump=lambda c, n: .005*noise.noise(c*24), keep=.35, shade=cotton)
    for d in (-1, 1): q = [p.front(p.torso, d*x, z, .021) for x, z in ((.056, 1.43), (.055, 1.30), (.053, 1.15), (.052, 1.00), (.052, .90))]; p.add(sweep([[(v, .0028) for v in q]], 6), 'b59a5a', 'spine', remesh=False, keep=1)
    p.hands(p.k['skin']); p.legs('74767c', loose=.012); p.shoes('2a2c31', 'e6e2d8'); return p.finish('void')
def epoch():   # full dark curls down to the jaw, a moustache and a chin beard with little on the cheeks, a dark T-shirt and gray sweatpants
    p = Person(name='epoch', skin='c08a64', hair='0f0d0d', style='wavy', real=True, fine=True, cut=(.0135, .0080, .10), mess=.006, high=5, beardd=.80, cheekhair=.12, cheekline=-.030, beardc='15100e', beardn=1000, beardl=.0042, beardr=.00036, beardh='1c1411', lipgap=(.0225, .0080), smile=.85, gap=0, iris='1c110b', face=1.03, jaw=1.0, cheek=1.25, nose=1.08, brow=.0066, browhairs=300, open=1.0, lip='b0705f', fat=1.02, scale=.97,
      brows=[(.0125, 1.6605, .80), (.021, 1.6625, 1.05), (.031, 1.6645, 1.05), (.040, 1.6640, .80), (.048, 1.6605, .5), (.054, 1.6565, .2)]); p.head(); waves(p, 1.575, part=20, n=180, r=.0070, wave=3.4, turn=15, flare=1.1, body=.026, lift=.026, fine=90, voxel=.0029, keep=.135, front=58, seed=23)
    p.top('242733', 'short', loose=.011, hem=.87); ring(p, '2b2e3b'); p.hands(p.k['skin']); p.legs('74767c', loose=.012); p.shoes('2a2c31', 'e6e2d8'); return p.finish('epoch')
def friend_scarf():
    p = Person(name='scarf', skin='b98661', hair='13100f', style='curly', stubble=.3, fat=1.04, scale=.99); p.head()
    p.top('7ea6cf', loose=.014, puff=.016, hem=.87, collar=('7ea6cf', .04, False)); sc = '75614c'
    for d in (-1, 1): p.ribbon([(d*.062, 1.47), (d*.088, 1.40), (d*.098, 1.28), (d*.10, 1.15), (d*.10, 1.02), (d*.10, .93)], .085, .010, sc, .008)
    p.add([hull(((math.sin(t)*.090, math.cos(t)*.084-.02, 1.487-math.cos(t)*.012), .021), ((math.sin(t+.45)*.090, math.cos(t+.45)*.084-.02, 1.487-math.cos(t+.45)*.012), .021), seg=8) for t in [.75+i*.4 for i in range(12)]], sc, 'spine', keep=.3)
    p.hands(p.k['skin']); p.legs('2a3444', loose=.004); p.shoes('ddd9d0', 'f0eee8'); p.finish('friend_scarf')
def friend_brown():
    p = Person(name='brown', skin='b27d58', hair='17110e', style='longcurly', stubble=.62, fat=.95, scale=1.0); p.head()
    p.top('ece9e2', 'none'); p.top('80502f', loose=.012, hem=.87, opening=V_open(-.03, .062, 1.24, 1.48), collar=('80502f', .03, True)); p.ribbon([(0, z/100) for z in range(89, 126, 6)], .011, .003, '2b211b'); p.hands(p.k['skin']); p.legs('74777d', loose=.007); p.shoes('3a332e', 'cfc8ba'); p.finish('friend_brown')
def friend_red():
    p = Person(name='red', skin='bf8a66', hair='15110f', style='quiff', stubble=.5, fat=.98, scale=.98); p.head(); p.glasses(round_=True)
    p.top('6488ac', 'none', collar=('5d80a3', .003, False)); p.top('a31c42', loose=.016, hem=.86, opening=V_open(.075, .058, .84, 1.48), collar=('a31c42', .045, True)); p.hands(p.k['skin']); p.legs('8b7558', loose=.005); p.shoes('4b3b2f', 'd9d2c4'); p.finish('friend_red')
def friend_black():
    p = Person(name='black', skin='b67f59', hair='110e0d', style='short', face=1.09, fat=1.12, scale=.965); p.head(); p.glasses('2a2320')
    p.top('17181b', loose=.012, hem=.87, collar=('17181b', .032, False)); p.ribbon([(0, z/100) for z in range(89, 148, 6)], .008, .003, '4a4c50')
    a, e = Vector(p.J['sh']), Vector(p.J['el']); t = p.tree(*[o for o in p.parts[-6:]])
    for d in (-1, 1):
        for o in (-.016, 0, .016):
            pts = []
            for q in (0, .3, .6, .9): c = a.lerp(e, q); c = Vector((d*c.x, c.y+o, c.z+.0)); h = t.ray_cast(c+Vector((d*.3, 0, .06)), Vector((-d, 0, -.2)))[0]; pts.append(tuple(h or c+Vector((d*.068, 0, 0))))
            p.add(tube(pts, .0032), '8d9096', 'arm', d, remesh=False, keep=1)
    for d in (-1, 1): p.add([hull(((d*.090*1.05, -.008, 1.632), (.018, .034, .042))), hull(((d*.106*1.05, -.008, 1.632), (.012, .029, .036)))], '1b1c1f', 'head', voxel=.004, relax=3, keep=.3)
    p.add(tube([(math.sin(t)*.106, -.012, 1.665+math.cos(t)*.122) for t in [-1.5+i*.2 for i in range(16)]], .009), '1b1c1f', 'head', voxel=.004, relax=2, keep=.35); p.hands(p.k['skin']); p.legs('26282d', loose=.006); p.shoes('1c1d20', 'e8e8e8'); p.finish('friend_black')
def student(n, **k):
    out = k.pop('out'); p = Person(name=n, skin='KSKIN', hair='KHAIR', **k); p.head()
    if k.get('style') == 'short' and out == 'polo': p.glasses()
    if out == 'tee': p.top('KTOP', 'short', loose=.006, hem=.88, collar=('KTOP', .003, False)); p.legs('KLEG', 'short', loose=.012)
    elif out == 'polo': p.top('KTOP', 'short', loose=.005, hem=.90, collar=('KTOP', .018, True)); p.legs('KLEG', loose=.003)
    elif out == 'hoodie':
        p.top('KTOP', loose=.014, hem=.87); p.legs('KLEG', loose=.004); p.add([hull(((-.07, -.09, 1.47), .032), ((.07, -.09, 1.47), .032), ((0, -.125, 1.42), (.065, .03, .045))), hull(((-.075, -.02, 1.488), .02), ((-.07, -.09, 1.475), .03)), hull(((.075, -.02, 1.488), .02), ((.07, -.09, 1.475), .03)), hull(((-.075, -.02, 1.488), .019), ((-.03, .058, 1.462), .015)), hull(((.075, -.02, 1.488), .019), ((.03, .058, 1.462), .015))], 'KTOP', 'spine', keep=.3)
        for d in (-1, 1): p.ribbon([(d*.028, 1.44), (d*.032, 1.36), (d*.03, 1.31)], .005, .0025, 'f0eee8', kind='spine')
    p.hands('KSKIN'); p.shoes()
    if k.get('pack'):
        for d in (-1, 1): p.ribbon([(d*.09, 1.455), (d*.105, 1.40), (d*.115, 1.33), (d*.125, 1.25), (d*.135, 1.18)], .042, .006, '2c3140', kind='spine')
        p.add([hull(((-.095, -.13, 1.40), .035), ((.095, -.13, 1.40), .035), ((-.1, -.14, 1.09), .04), ((.1, -.14, 1.09), .04), ((-.08, -.2, 1.12), .04), ((.08, -.2, 1.12), .04), ((-.07, -.17, 1.39), .035), ((.07, -.17, 1.39), .035))], '2c3140', 'spine', keep=.2)
    p.finish(n)
def buttons(p, colour='e8e6df', z0=.95, z1=1.44):
    for i in range(6): p.add([hull((p.front(p.torso, 0, z0+(z1-z0)*i/5, .001), (.0058, .0028, .0058)), seg=10)], colour, 'torso', remesh=False, keep=1)
def badge(p):
    for d in (-1, 1): p.ribbon([(d*.05, 1.45), (d*.028, 1.35), (0, 1.24)], .007, .0025, '1f56a8', lift=.003, kind='spine')
    y = p.front(p.torso, 0, 1.20, .010)[1]; p.add([hull(*[((x, y, z), .0028) for x in (-.028, .028) for z in (1.165, 1.24)], seg=8)], 'f4f2ec', 'spine', remesh=False, keep=1)
def fringe(p):   # hair combed from a part on one side, falling over the forehead in a few loose locks
    k = p.k; T = p.T; rnd = random.Random(11); C = Vector((0, -.012, 1.655)); hs = []; L = [(-15, 30, 4), (-5, 24, 5), (6, 17, 5), (18, 13, 5), (29, 15, 5), (41, 13, 5), (53, 20, 5), (64, 19, 4), (-30, 31, 4), (-44, 27, 4), (-57, 22, 4), (-66, 18, 3)]      # where each lock ends: side and height in degrees, strands
    for end, low, n in L:
        for i in range(n):
            u = (i+.5)/n-.5; a0 = -25+(end+25)*.30+u*20+rnd.uniform(-2, 2); a1 = end+u*9; lo = low+abs(u)*9+rnd.uniform(-1, 2); out = rnd.uniform(0, .003); P = []
            for j in range(10):
                t = j/9; az = math.radians(a0+(a1-a0)*t**1.2+3*math.sin(t*6+end)); el = math.radians(68+(lo-68)*t); d = Vector((math.sin(az)*math.cos(el), math.cos(az)*math.cos(el), math.sin(el))); h = T.ray_cast(C+d*.4, -d)[0]
                P.append((h+d*(.016+.014*math.sin(t*2.6)-.011*t+out), .0088*(1-.76*t**2.4)))
            hs += [hull((tuple(u_), ru), (tuple(v), rv), seg=8) for (u_, ru), (v, rv) in zip(P, P[1:])]
    flow = lambda c: noise.noise(Vector(((c.x-.45*(c.z-1.7))*280, c.y*60, c.z*30)))
    p.add(hs, k['hair'], 'head', voxel=.0026, relax=2, keep=.42, bump=lambda c, n: .0017*flow(c), shade=lambda c, f: tuple(max(0, v*(1+.8*flow(c))+.003*flow(c)) for v in f))
def whiskers(p):   # a thin moustache and a light growth on the chin: short hairs with skin showing between them
    F = lambda x, z, o=-.0012: p.front(p.T, x, z, o); rnd = random.Random(5); dark = p.k['beardc']; skin = p.k['skin']; tone = lambda c, f: mix(tuple(v*(1+.5*noise.noise(c*600)) for v in f), col(skin), .38+.35*noise.noise(c*260))
    M = [(0, 1.5990, .55), (.006, 1.5992, .9), (.013, 1.5976, 1), (.020, 1.5945, .8), (.026, 1.5900, .5), (.0295, 1.5850, .3)]
    for d in (-1, 1): p.add([hull(*[(F(d*x, z), (.0030, .0019, .0029*t)) for x, z, t in q], seg=10) for q in zip(M, M[1:])], mix_hex(dark, skin, .25), 'head', voxel=.0015, relax=2, keep=.8, bump=lambda c, n: .0006*noise.noise(Vector((c.x*800, 0, c.z*260))), shade=tone)
    pts = []
    for i in range(420):
        x, z = rnd.uniform(-.026, .026), rnd.uniform(1.538, 1.576); w = .0035 if z > 1.566 else .022*math.sqrt(max(0, 1-((z-1.551)/.0155)**2))
        if abs(x) < w: pts.append(hull((F(x, z, -.0019), .0025), seg=6))
    p.add(pts, mix_hex(dark, skin, .28), 'head', voxel=.0015, relax=1, keep=.5, bump=lambda c, n: .0008*noise.noise(Vector((c.x*620, c.y*300, c.z*220))), shade=tone)
def denim(parts):   # washed jeans: paler on the thighs and shins, darker along the seams and at the hems
    for o in parts:
        a = o.data.color_attributes['Col'].data
        for l in o.data.loops:
            c = o.data.vertices[l.vertex_index].co; x = abs(c.x)-.10; q = .80+.42*smooth((c.y+.01)/.07)*math.exp(-(x/.045)**2)*(.55+.45*math.exp(-((c.z-.68)/.20)**2))-.16*smooth((.12-c.z)/.05)+.10*noise.noise(Vector((c.x*60, c.y*60, c.z*22)))+.07*noise.noise(c*260); f = a[l.index].color; a[l.index].color = (f[0]*q, f[1]*q, f[2]*(.25+.75*q), 1)
def munim():
    p = Person(name='munim', skin='c08d6a', hair='100e0e', style='swept', real=True, cut=(.034, .017, .55), mess=.012, beardd=.24, beardc='1c1512', smile=.9, fade=.10, iris='24160e', face=.955, jaw=.90, cheek=1.15, nose=1.0, brow=.0050, fat=.92, scale=.957); p.head(); fringe(p); whiskers(p); p.glasses('75543f', wire=1.0)
    p.top('eceae5', 'none', loose=.002, hem=.885); p.add(tube([(math.sin(t)*.060, math.cos(t)*.055-.006, 1.506-.022*math.cos(t)) for t in [i*.3142 for i in range(21)]], .0065), 'e4e2dc', 'spine', voxel=.004, relax=2, keep=.4); p.top('KTOP', 'rolled', loose=.016, hem=.845, opening=V_open(.092, .070, .80, 1.48))      # a flannel shirt worn open; the game weaves its plaid
    on = lambda x, z, o=.007: (x, max(p.front(p.torso, x, z)[1], .030)+o, z)
    p.add([hull(*[((math.sin(t)*(.064+w), math.cos(t)*(.058+w)-.010, z), .0065) for t in (a, a+.42) for w, z in ((0, 1.527), (.016, 1.488))], seg=8) for a in [.95+i*.4397 for i in range(10)]], 'KTOP', 'spine', voxel=.0045, relax=3, keep=.4)
    for d in (-1, 1):
        p.add([hull(*[(q, .0052) for q in (on(d*.060, 1.520, .012), on(d*.096, 1.490), on(d*.070, 1.450), on(d*.114, 1.412))], seg=8)], 'KTOP', 'spine', voxel=.0045, relax=3, keep=.4); p.ribbon([(d*x, z) for x, z in ((.077, 1.43), (.079, 1.34), (.083, 1.24), (.087, 1.12), (.091, 1.0), (.096, .88))], .022, .004, 'KTOP', .001)
    p.hands(p.k['skin']); n = len(p.parts); p.legs('728cae', loose=.009); denim(p.parts[n:]); p.shoes('a89a86', 'd8cfbf'); p.finish('munim')
# the desks in the big shared rooms
def quasar():
    p = Person(name='quasar', skin='bd8a66', hair='120f0d', style='curly', real=True, cut=(.046, .030, .1), mess=.024, beard='short', beardd=.72, beardc='17120f', smile=.95, iris='21140d', face=.97, jaw=.92, cheek=1.15, nose=1.06, brow=.0052, fat=.96, scale=.985); p.head(); p.glasses('c3b9b4', wire=.75)
    p.top('b9b8b8', loose=.010, hem=.87, collar=('c0bfbf', .024, True)); buttons(p, '8d8c8c'); p.hands(p.k['skin']); p.legs('3a3d45', loose=.005); p.shoes('6b5a48', 'd9d2c4'); p.finish('quasar')
def vertex():
    p = Person(name='vertex', skin='a9714c', hair='0f0d0c', style='curly', real=True, cut=(.036, .013, .3), mess=.017, beard='short', beardd=.90, beardc='14100e', smile=.75, iris='1c110b', face=1.04, jaw=1.03, cheek=1.2, nose=1.10, brow=.0058, fat=1.05, scale=1.06); p.head(); p.glasses('a4acab', wire=1.1)
    p.top('c6ae8c', loose=.017, hem=.86, collar=('bda483', .012, False)); p.hands(p.k['skin']); p.legs('2c444b', loose=.006); p.shoes('2a2d36', 'dfe0dd'); p.finish('vertex')
# ---- the closer look shared by the friends: a softer sculpt, hair and beards made of real strands, thin glasses, proper collars
def sweep(paths, sides=3, closed=False):   # thin tubes along paths of ((x, y, z), radius); a last radius of 0 makes a point
    vs, fs = [], []
    for P in paths:
        n = len(P); rings = []; up = None
        for i, (q, r) in enumerate(P):
            a, b = P[(i-1) % n if closed else max(0, i-1)][0], P[(i+1) % n if closed else min(n-1, i+1)][0]; t = (Vector(b)-Vector(a)).normalized(); u = (up-t*up.dot(t)) if up else t.cross(Vector((.31, .17, .93))); u = (u if u.length > 1e-6 else t.orthogonal()).normalized(); up = u; w = t.cross(u)
            if r <= 0: rings.append([len(vs)]); vs.append(tuple(q)); continue
            rings.append(list(range(len(vs), len(vs)+sides))); vs += [tuple(Vector(q)+(u*math.cos(k*math.tau/sides)+w*math.sin(k*math.tau/sides))*r) for k in range(sides)]
        for A, B in list(zip(rings, rings[1:]))+([(rings[-1], rings[0])] if closed else []):
            for k in range(sides):
                f = [A[k % len(A)], A[(k+1) % len(A)], B[(k+1) % len(B)], B[k % len(B)]]; f = [v for j, v in enumerate(f) if v not in f[:j]]
                if len(f) > 2: fs.append(f)
    m = bpy.data.meshes.new('h'); m.from_pydata(vs, [], fs); m.update(); o = bpy.data.objects.new('h', m); bpy.context.collection.objects.link(o); return [o]
def fibres(p, paths, colour, var=.45, sides=3): return p.add(sweep(paths, sides), colour, 'head', remesh=False, keep=1, shade=lambda c, f: tuple(max(0, v*(1+var*noise.noise(c*420))+.004*max(0, noise.noise(c*170))) for v in f))
def likeness(p):
    k = p.k; skin = k['skin']; w = k.get('face', 1.0); jw = k.get('jaw', 1); nl = k.get('nose', 1); ck = k.get('cheek', 1); bc = col(k.get('beardc', k['hair'])); den = k.get('beardd', 0); full = k.get('beard'); rnd = random.Random(21); G = lambda x, z, X, Z, a, b: math.exp(-((x-X)/a)**2-((z-Z)/b)**2)
    top = k.get('cheekline', 0); lx, lz = k.get('lipgap', (.0255, .0098))
    def edge(c):   # 1 inside the beard area, fading out over the cheeks, round the lips and under the jaw
        x, z = abs(c.x)/w, c.z; t = ip([(0, 1.6045), (.012, 1.6045), (.026, 1.597), (.036, 1.590+top*.4), (.050, 1.604+top), (.064, 1.628+top), (.075, 1.655), (.1, 1.66)], x)
        q = smooth((t-z)/.012+.35)*smooth((z-1.527)/.012)*smooth((c.y+.028)/.020); lips = smooth((((x/lx)**2+((z-1.5845)/lz)**2)**.5-.92)/.28); return q*(lips if c.y > .05 else 1)*(1-(1-k.get('cheekhair', 1))*smooth((x-.030-.30*max(0, 1.580-z))/.016))*(1-.45*G(x, z, .0125, 1.571, .005, .004))
    BR = k.get('brows', [(.0125, 1.6613, .72), (.021, 1.6627, 1), (.030, 1.6640, .95), (.039, 1.6640, .70), (.047, 1.6610, .45), (.053, 1.6570, .2)]); bt = k.get('brow', .0044); hc = col(k['hair'])
    def sh(c, f):   # warmth on cheeks, nose and ears; soft shadow round the eyes, nose and mouth; the shade of shaved hair
        x, z, y = abs(c.x), c.z, c.y; fr = smooth((y-.02)/.03); q = den*edge(c)*(.62+.40*noise.noise(c*520)+.25*noise.noise(c*140))
        red = (.24*G(x, z, .040, 1.612, .020, .016)+.24*G(x, z, 0, 1.615, .013, .010)+.10*G(x, z, 0, 1.555, .016, .010))*fr+(.26 if y < .02 and x > .072*w else 0)
        dark = (.26*G(x, z, .0165, 1.6475, .007, .009)+.16*G(x, z, .031, 1.6545, .017, .0045)+.13*G(x, z, .029, 1.6315, .012, .004)+.20*G(x, z, .0175*nl, 1.6105, .0040, .006)+.10*G(x, z, .0275, 1.596, .005, .010)+.20*G(x, z, 0, 1.5735, .012, .0035)+.10*G(x, z, 0, 1.6000, .004, .005))*fr+.10*smooth((x-.052*w)/.02)*smooth((z-1.60)/.02)+.24*smooth((1.562-z)/.022)*(1-fr)
        light = (.07*G(x, z, 0, 1.70, .035, .020)+.08*G(x, z, .036, 1.622, .012, .008)+.07*G(x, z, 0, 1.640, .005, .018)+.05*G(x, z, 0, 1.553, .010, .007))*fr
        f = mix(f, (f[0]*.95, f[1]*.62, f[2]*.56), red); f = tuple(v*(1-dark+light)*(1+.05*noise.noise(c*60)+.05*noise.noise(c*330)) for v in f); f = tuple(v*(1-dark*g) for v, g in zip(f, (0, .18, .22)))
        b = smooth(1.15-abs(z-ip([(a, h) for a, h, t in BR], x))/(bt*1.1*max(.2, ip([(a, t) for a, h, t in BR], x)))) if .012 < x < .053 and y > .03 else 0; return mix(mix(f, hc, .62*b), bc, max(0, min(.9, q)))
    def form(c, n):
        x, z = abs(c.x), c.z
        if c.y < .03: return 0
        return -.0058*G(x, z, .0300, 1.6420, .0165, .0100)-.0030*G(x, z, .0150, 1.6460, .0060, .0100)+.0024*G(x, z, .031, 1.6620, .020, .006)*k.get('ridge', 1)+.0028*G(x, z, .043, 1.614, .015, .012)*ck-.0018*G(x, z, 0, 1.6005, .0032, .006)-.0024*G(x, z, 0, 1.5725, .015, .0035)+.0030*G(x, z, 0, 1.553, .013, .009)-.0010*G(x, z, .0290, 1.5985, .0040, .011)*ck+.0012*G(x, z, .020, 1.593, .010, .006)-.0010*G(x, z, .0165*nl, 1.6125, .0025, .005)
    P = [hull(((0, -.014, 1.668), (.0765*w, .096, .097)), seg=32), hull(((0, .012, 1.632), (.0700*w, .074, .062)), ((0, .055, 1.5545), (.0190*w*jw, .025, .0165)), ((-.0415*w*jw, .012, 1.5800), .021), ((.0415*w*jw, .012, 1.5800), .021), ((-.032*w*jw, .038, 1.5670), .019), ((.032*w*jw, .038, 1.5670), .019), seg=28), hull(((-.031*w, .042, 1.604), (.029*w, .031, .032)), ((.031*w, .042, 1.604), (.029*w, .031, .032)), ((0, .052, 1.576), (.028*w, .028, .024)), seg=24)]
    P += [hull(((0, .0815, 1.657), (.0072, .009, .009)), ((0, .0900, 1.634), (.0082*nl, .0090, .009)), ((0, .0940, 1.6225), (.0095*nl, .0088, .0080)), seg=16), hull(((0, .0800, 1.650), (.0125, .0040, .012)), ((0, .0830, 1.620), (.0180*nl, .0050, .008)), seg=16), hull(((0, .0950, 1.6180), (.0108*nl, .0098, .0084)), seg=18)]+[hull(((d*.0122*nl, .0865, 1.6140), (.0060, .0092, .0066)), ((d*.005, .092, 1.6145), .0072), seg=14) for d in (-1, 1)]
    for d in (-1, 1):   # ears: rim, bowl and lobe, lying close to the head
        e = lambda y, z, o=0: (d*(.0765*w+o*.72), y, z); P += tube([e(-.004, 1.622, .002), e(.002, 1.638, .003), e(-.002, 1.654, .007), e(-.013, 1.662, .011), e(-.024, 1.654, .013), e(-.025, 1.638, .011), e(-.017, 1.623, .007), e(-.008, 1.616, .003)], .0038)+[hull((e(-.012, 1.640, .001), (.006, .013, .020)), seg=12), hull((e(-.007, 1.618, .002), (.0042, .0060, .0062)), seg=10)]
    o = p.add(P, skin, 'head', voxel=k.get('grain', .0029), relax=8, keep=.78, bump=form, shade=sh); T = p.T = p.tree(o); F = lambda x, z, out=0: p.front(T, x, z, out)
    p.add([hull(((0, -.008, 1.40), (.064*(.90 if p.f else 1), .058, .03)), ((0, -.006, 1.578), (.051*jw*w*(.88 if p.f else 1), .050, .028)))], skin, 'neck', keep=.5, shade=lambda c, f: tuple(v*(1-.26*smooth((c.z-1.485)/.05)) for v in f))
    lid = mix_hex(skin, '7a4636', .10); op = k.get('open', 1); R = .0142; hw = .0134; Z = 1.6425; eyes = k.get('squint', 0)
    for d in (-1, 1):
        X = d*.0312; ey = F(X, Z)[1]; ctr = Vector((X, ey-.0104, Z)); surf = lambda x, z, o=0: tuple(ctr+Vector((x, math.sqrt(max(1e-6, (R+o)**2-x*x-z*z)), z)))
        rest = lambda q, dy, z: min(q[1]-dy, F(q[0], z, -.0012)[1] if dy > .004 else 9); p.add([hull((tuple(ctr), (R*.91, R, R)), seg=24)], 'e9e3da', 'head', remesh=False, keep=1); g = surf(-d*.0003, -.0002, -.0009); p.add([hull((g, (.0063, .0018, .0063)), seg=22)], k.get('iris', '2b1a10'), 'head', remesh=False, keep=1, shade=lambda c, f: tuple(v*(1.35-.8*smooth(((c.x-g[0])**2+(c.z-g[2])**2)**.5/.0063-.25)) for v in f))
        p.add([hull(((g[0], g[1]+.0009, g[2]), (.0027, .0014, .0027)), seg=14)], '050505', 'head', remesh=False, keep=1); p.add([hull(((g[0]+.0018, g[1]+.0019, g[2]+.0020), .00070), seg=8)], 'ffffff', 'head', remesh=False, keep=1)
        U = lambda x: (.0056*op*(1-abs(x-.10*d*-1)**2.3) if abs(x) < 1 else 0)+.0007*x*d; Lw = lambda x: -(.0050-.0018*eyes)*op*(1-abs(x)**2.2)+.0007*x*d; xs = [-1+i/8 for i in range(17)]; up = [surf(x*hw, max(U(x), Lw(x)+.0004), .0009) for x in xs]; lo = [surf(x*hw, Lw(x), .0007) for x in xs]
        lids = [hull(*[((q[0], rest(q, dy, q[2]+dz), q[2]+dz), r) for q in s_ for dy, dz, r in ((0, .0012, .0014), (.0010, .0036, .0020), (.0050, .0066, .0024))], seg=8) for s_ in zip(up, up[1:])]+[hull(*[((q[0], rest(q, dy, q[2]-dz), q[2]-dz), r) for q in s_ for dy, dz, r in ((0, .0007, .0009), (.0050, .0050, .0021))], seg=8) for s_ in zip(lo, lo[1:])]
        k_ = -1 if d > 0 else 0; lids += [hull((up[k_], .0012), (lo[k_], .0012), (F(up[k_][0]+d*.0012, Z+.0032, -.0030), .0022), (F(up[k_][0]+d*.0030, Z-.0002, -.0034), .0022), (F(up[k_][0]+d*.0012, Z-.0034, -.0030), .0022), seg=8)]      # the outer corner of the eye
        p.add(lids, lid, 'head', voxel=.0013, relax=3, keep=.42, bump=lambda c, n: -.0007*math.exp(-((c.z-Z-.0056*op*(1-((c.x-X)/hw)**2)-.0036)/.0008)**2) if abs(c.x-X) < hw else 0, shade=lambda c, f: tuple(v*(1-.34*math.exp(-((c.z-Z-.0056*op*(1-min(1, ((c.x-X)/hw)**2))-.0036)/.0009)**2)) for v in sh(c, f)))
        p.add(sweep([[((q[0], q[1]+.0009, q[2]+.0002), .00085*(.45+.55*(1-abs(x)))) for q, x in zip(up, xs)]], 5), '1a100c', 'head', remesh=False, keep=1)
        if p.f or k.get('lash'): fibres(p, [[((q[0], q[1]+.0009, q[2]+.0003), .00032), ((q[0]+(q[0]-X)*.16, q[1]+.0040, q[2]+.0026), 0)] for q in up[2:-1]], '120c0a')
        hs = []      # brows: a hundred or so short hairs along a line, upright near the nose and lying outwards further on
        for i in range(k.get('browhairs', 190)):
            u = rnd.random(); x = .0122+u*(BR[-1][0]-.0122); th = ip([(a, t) for a, h, t in BR], x)*bt; z = ip([(a, h) for a, h, t in BR], x)+rnd.uniform(-.75, .75)*th; ang = math.radians(ip([(0, 58), (.15, 38), (.45, 16), (1, -20)], u)+rnd.uniform(-9, 9)); L = rnd.uniform(.0040, .0062)*(1-.3*u); x2, z2 = x+L*math.cos(ang), z+L*math.sin(ang)-.10*L; q = F(d*x, z, .0001); e = F(d*x2, z2, .0008); hs.append([(q, .00046), (e, 0)])
        fibres(p, hs, k.get('browc', k['hair'])); p.add([hull((F(d*.0064*nl, 1.6070, -.0002), (.0034, .0024, .0016)), seg=10)], mix_hex(skin, '2a0f0a', .72), 'head', remesh=False, keep=1)
    smile = k.get('smile', 0); mw = (.0225+.0035*smile)*k.get('mouth', 1); lip = k.get('lip') or mix_hex(skin, '9a453f', .40); cz = 1.5845; full_ = k.get('lips', 1); gap = k.get('gap', smile if smile >= .3 else 0); up_ = lambda x: cz+.0010+(.0014+.0034*smile)*abs(x)**1.9; lo_ = lambda x: up_(x)-(.0080*gap*(1-abs(x)**2.2)); xs = [-1+i/8 for i in range(17)]
    if gap: p.add([hull(*[(F(x*mw*.93, z, -.0012), .0012) for x in xs for z in (up_(x), lo_(x))], seg=8)], '2a0d0c', 'head', remesh=False, keep=1); p.add([hull(*[(F(x*mw*.76, up_(x*.76)-dz, .0002), .0010) for x in xs for dz in (.0002, .0062*gap*(1-abs(x)**3))], seg=8)], 'f4ead2', 'head', remesh=False, keep=.999, shade=lambda c, f: tuple(v*(1-.28*smooth((abs(c.x)-mw*.40)/(mw*.35))) for v in f))
    ul = [hull(*[(F(x*mw, up_(x)+.0019*full_*(1-abs(x)**1.6)+(.0009*math.exp(-((abs(x)-.22)/.14)**2)), .0004), (.0020, .0020, .0004+.0019*full_*(1-abs(x)**2))) for x in q], seg=10) for q in zip(xs, xs[1:])]; ll = [hull(*[(F(x*mw*.94, lo_(x)-.0028*full_*(1-abs(x)**1.8), .0008), (.0020, .0028, .0005+.0027*full_*(1-abs(x)**2))) for x in q], seg=10) for q in zip(xs, xs[1:])]; crease = lambda c, f: mix(tuple(v*(1+.16*noise.noise(Vector((c.x*900, c.y*200, c.z*120)))) for v in f), col(skin), .60*smooth((abs(c.x)/mw-.70)/.30))
    p.add(ul, mix_hex(lip, '5a2420', .20), 'head', voxel=.0015, relax=3, keep=.45, shade=crease); p.add(ll, lip, 'head', voxel=.0015, relax=3, keep=.45, shade=crease)
    if not gap: p.add(sweep([[(F(x*mw, up_(x)-.0002, .0016*(1-abs(x))+.0004), .0007*(1.2-abs(x))) for x in xs]], 5), '45191a', 'head', remesh=False, keep=1)
    hit = lambda v: T.ray_cast(Vector((0, .012, 1.605))+v*.3, -v); long_ = k.get('beardl', .0060 if full else .0020)
    if full:   # the body of a beard, with its own lumps, under the hairs
        pts = []; thick = k.get('beardt', .003)
        for i in range(5200):
            z = 1-2*(i+.5)/5200; a = i*2.39996; r = math.sqrt(1-z*z); v = Vector((r*math.sin(a), r*math.cos(a), z)); h = hit(v)[0]
            if h and edge(h) > .74 and not (h.y < .022 and abs(h.x) > .0725*w) and h.y > -.012: e = smooth((edge(h)-.74)/.26); pts.append(hull((tuple(h+v*(thick*e*smooth((1.612-h.z)/.03)-.0024)), .0052), seg=6))
        p.add(pts, k.get('beardc', k['hair']), 'head', voxel=.0026, relax=3, keep=.27, bump=lambda c, n: .0012*noise.noise(Vector((c.x*420, c.y*420, c.z*130))), shade=lambda c, f: mix(tuple(v*(1+.6*noise.noise(Vector((c.x*420, c.y*420, c.z*120)))) for v in f), col(skin), .25*(1-smooth((edge(c)-.70)/.28))))
    hs = []; want = k.get('beardn', 0); tries = 0
    while len(hs) < want and tries < 60000:   # single beard hairs, lying down and outwards along the jaw
        tries += 1; z = rnd.uniform(-1, .5); a = rnd.uniform(-1.9, 1.9); r = math.sqrt(1-z*z); v = Vector((r*math.sin(a), r*math.cos(a), z)); h, n = hit(v)[:2]
        if not h or rnd.random() > edge(h)**1.5*(1 if full else .35+.65*max(G(abs(h.x), h.z, .010, 1.5985, .016, .006), G(abs(h.x), h.z, 0, 1.553, .020, .014))) or h.y < -.010 or (h.y < .022 and abs(h.x) > .0735*w): continue
        base = k.get('beardt', .003)*smooth((edge(h)-.74)/.26)*smooth((1.612-h.z)/.03) if full else 0; o_ = h+n*base*.8; L = long_*rnd.uniform(.6, 1.25)*(.55 if h.z > 1.592 else 1); t = Vector((h.x*6, 0, -1)).normalized()+n*(.45 if full else .12)+Vector((rnd.uniform(-.3, .3), rnd.uniform(-.2, .2), 0)); hs.append([(tuple(o_-n*.0004), k.get('beardr', .00055 if full else .00024)), (tuple(o_+t.normalized()*L), 0)])
    if hs: fibres(p, hs, k.get('beardh', k.get('beardc', k['hair']) if full else mix_hex(k.get('beardc', k['hair']), skin, .42)), .8 if full else .5)
    C = Vector((0, -.012, 1.655))
    if k.get('cap', True): p.mane(C, w)
    if k.get('comb'): comb(p, C, w, **k['comb'])
def comb(p, C, w, flow, size, lift, n=300, r=.0062, curl=0, turns=1.6, fine=120, line=None, seed=3, voxel=.0028, keep=.27, ears=False):
    # hair in locks: each one starts at a root on the scalp and follows `flow` (a direction for every place), `size` long, standing `lift` high
    k = p.k; T = p.T; rnd = random.Random(seed); hi = k.get('high', 0); line = line or [(0, 45+hi), (22, 43+hi), (40, 42+hi*.7), (54, 33+hi*.3), (66, 20), (76, 6), (92, 12), (104, 2), (114, -16), (135, -28), (180, -34)]
    def lock(thin):
        while True:
            z = rnd.uniform(-.55, 1); a = rnd.uniform(-math.pi, math.pi); q = math.sqrt(1-z*z); d = Vector((q*math.sin(a), q*math.cos(a), z)); az, el = abs(math.degrees(a)), math.degrees(math.asin(z))
            if el > ip(line, az)+rnd.uniform(-1, 3) and not (66 < az < 108 and el < (2 if ears else 24)): break
        L = size(d)*rnd.uniform(.75, 1.2)*(.45 if 62 < az < 108 and el < 32 else 1); H = lift(d)*rnd.uniform(.7, 1.15)*(.25+.75*smooth((el+35)/45))*(.6 if 62 < az < 108 and el < 32 else 1); ph = rnd.uniform(0, 6.3); j = Vector([rnd.uniform(-.22, .22) for _ in range(3)]); P = []; N = 8; e0 = ip(line, az); near = smooth((az-38)/20)*smooth((40-el)/20)
        H *= 1-.45*near; cur = curl*(1-.55*near)
        for i in range(N):
            t = i/(N-1); h = T.ray_cast(C+d*.4, -d)[0]
            if not h: break
            v = Vector(flow(d))+j; v = (v-d*v.dot(d)).normalized(); s = d.cross(v); rise = H*(math.sin(min(1, t*1.7)*1.5708)-.72*t**2)*min(1, .35+(el-e0)/14)
            cu = cur*smooth(t*1.6)*(1-.4*t*t); P.append((tuple(h+d*(.0025+rise+(.0022 if thin else 0)+cu*.7*math.cos(ph+t*turns*6.283))+s*cu*math.sin(ph+t*turns*6.283)), (.00062 if t < .8 else .0004) if thin else r*(1-.80*t**2.4)*(.75+.25*min(1, t*4)))); d = (d+v*(L/(N-1))/.10).normalized()
        return P
    hs = []
    for _ in range(n): P = lock(False); hs += [hull((u, a), (v, b), seg=8) for (u, a), (v, b) in zip(P, P[1:])]
    hue = k['hair']; tint = lambda c, f: mix(tuple(max(0, v*(1+.75*noise.noise(Vector((c.x*330, c.y*330, c.z*190))))+.0030*noise.noise(c*120)) for v in f), col(k['skin']), k.get('fade', .30)*(1-smooth((c.z-1.60)/.06)) if c.y < .03 else 0)
    if k.get('streak'): X, Y, Z_, rr, grey = k['streak']; base = tint; tint = lambda c, f: mix(base(c, f), col(grey), .75*smooth(1.2-((c.x-X)**2+(c.y-Y)**2+(c.z-Z_)**2)**.5/rr)*smooth(.55+1.6*noise.noise(Vector((c.x*230, c.y*60, c.z*60)))))      # a lighter lock
    p.add(hs, hue, 'head', voxel=voxel, relax=1, keep=keep, bump=lambda c, n: .0007*noise.noise(Vector((c.x*460, c.y*460, c.z*300))), shade=tint)
    if fine: fibres(p, [q[:-1:2]+[(q[-1][0], 0)] for q in (lock(True) for _ in range(fine)) if len(q) > 3], hue, .9)
def specs(p, colour, a=.0255, b=.0185, e=3.2, wire=.0011, top=1, taper=.10, low=None, z0=1.6405, gap=.0072, arm=None):   # glasses: two lenses of a given size and squareness, rims round in section
    T = p.T; w = p.k.get('face', 1.0); cx = a+gap; y = max(p.front(T, x, z)[1] for x in (.012, .03, .045) for z in (1.630, 1.65))+.0045; bow = lambda x: y-.42*abs(x)**1.65; arm = arm or colour
    for d in (-1, 1):
        c = []
        for i in range(44):
            t = i*math.tau/44; C, S = math.cos(t), math.sin(t); u = math.copysign(abs(C)**(2/e), C); v = math.copysign(abs(S)**(2/e), S); x = d*(cx+u*a*(1+taper*.5*v)); c.append(((x, bow(x), z0+v*b), wire*(top if v > .55 else 1)))
        p.add(sweep([c], 7, True), (lambda q, f=0: colour if q.z > z0-b*.35 else low) if low else colour, 'head', remesh=False, keep=1); ex = d*(cx+a); p.add(sweep([[((ex*.985, bow(ex), z0+b*.55), wire*1.15), ((ex*1.03, bow(ex)-.005, z0+b*.52), wire*1.25), ((d*.0755*w, .040, z0+b*.42), wire*1.2), ((d*.0800*w, -.004, z0+.004), wire*1.2), ((d*.0800*w, -.026, z0-.010), wire*1.2), ((d*.079*w, -.032, z0-.022), wire)]], 6), arm, 'head', remesh=False, keep=1)
        p.add(sweep([[((d*(gap+.0004), bow(d*gap)-.0010, z0-.0030), wire*.7), ((d*(gap-.0012), y-.0045, z0-.0065), wire*.9), ((d*(gap+.0010), y-.0055, z0-.0095), 0)]], 5), arm, 'head', remesh=False, keep=1)
    p.add(sweep([[((x, y+.0012*(1-(x/gap)**2), z0+b*.28+.0022*(1-(x/gap)**2)), wire*1.05) for x in [gap*1.06*(i/4-1) for i in range(9)]]], 7), arm, 'head', remesh=False, keep=1)
def ring(p, colour): p.add(tube([(math.sin(t)*.060, math.cos(t)*.055-.006+.0075*max(0, math.cos(t))**2, 1.506-.022*math.cos(t)-.026*max(0, math.cos(t))**2) for t in [i*.3142 for i in range(21)]], .0058), colour, 'spine', voxel=.004, relax=2, keep=.4)   # the neck band of a T-shirt
def shirtcollar(p, colour, open_=1, edge=None):   # a shirt collar: a band round the neck and two folded points
    on = lambda x, z, o=.007: (x, max(p.front(p.torso, x, z)[1], .030)+o, z); g = .90 if p.f else 1
    p.add([hull(*[((math.sin(t)*(.064*g+w), math.cos(t)*(.058*g+w)-.010, z), .0062) for t in (a, a+.42) for w, z in ((0, 1.524), (.015, 1.488))], seg=8) for a in [.95-.25*(1-open_)+i*(.4397+.05*(1-open_)) for i in range(10)]], colour, 'spine', voxel=.0045, relax=3, keep=.4)
    for d in (-1, 1): p.add([hull(*[(q, .0048) for q in (on(d*(.044+.012*open_)*g, 1.518, .010), on(d*.076*g, 1.498, .008), on(d*(.007+.030*open_), 1.497, .013), on(d*(.032+.030*open_), 1.447, .008))], seg=8)], colour, 'spine', voxel=.0040, relax=2, keep=.45)
def wings(p, colour):   # the open collar of an overshirt or a light jacket
    on = lambda x, z, o=.007: (x, max(p.front(p.torso, x, z)[1], .030)+o, z)
    p.add([hull(*[((math.sin(t)*(.064+w), math.cos(t)*(.058+w)-.010, z), .0065) for t in (a, a+.42) for w, z in ((0, 1.527), (.016, 1.488))], seg=8) for a in [.95+i*.4397 for i in range(10)]], colour, 'spine', voxel=.0045, relax=3, keep=.4)
    for d in (-1, 1): p.add([hull(*[(q, .0052) for q in (on(d*.060, 1.520, .012), on(d*.096, 1.490), on(d*.070, 1.450), on(d*.114, 1.412))], seg=8)], colour, 'spine', voxel=.0045, relax=3, keep=.4)
def lapels(p, colour):   # a jacket's collar and lapels, folded back along the opening
    on = lambda x, z, o=.006: (x, max(p.front(p.torso, x, z)[1], .030)+o, z); g = .92 if p.f else 1
    p.add([hull(*[((math.sin(t)*(.066*g+w), math.cos(t)*(.060*g+w)-.012, z), .0055) for t in (a, a+.42) for w, z in ((.006, 1.515), (.023, 1.482))], seg=8) for a in [1.0+i*.429 for i in range(10)]], colour, 'spine', voxel=.0045, relax=3, keep=.4)
    A = [(.056, .078, 1.505), (.060, .098, 1.462), (.061, .108, 1.425)]; B = [(.061, .100, 1.418), (.060, .112, 1.400), (.058, .098, 1.340), (.056, .078, 1.275), (.053, .058, 1.215)]
    for d in (-1, 1):
        for R, o in ((A, .0085), (B, .0065)): p.add([hull(*[(on(d*x*g, z, o), .0032) for a, b, z in q for x in (a, (a+b)/2, b)], seg=8) for q in zip(R, R[1:])], colour, 'spine', voxel=.0034, relax=2, keep=.4)
# how hair lies: blends a direction for the top of the head into one for the sides and back
def lay(top, side=(0, -.45, -1), at=.55, over=.25, out=0): return lambda d: Vector(top).lerp(Vector(side)+Vector((d.x*out, 0, 0)), 1-smooth((d.z-at)/over))
def by(top, side, at=.50, over=.30, back=1): return lambda d: side+(top*(1 if d.y > -.2 else back)-side)*smooth((d.z-at)/over)
def atlas():
    p = Person(name='atlas', skin='d9a98c', hair='4a3423', style='swept', real=True, fine=True, cut=(.012, .0035, .35), beard='short', beardd=.82, beardc='573c28', beardh='7a5538', beardn=800, lipgap=(.0215, .0072), beardl=.0105, beardt=.0085, beardr=.0006, cheekline=.004, iris='4b544f', face=1.01, jaw=1.0, nose=1.10, brow=.0042, browc='3c291b', open=.88, mouth=.92, lips=.8, fade=.42, fat=1.05, scale=1.03,
      brows=[(.0130, 1.6590, .8), (.021, 1.6605, 1), (.030, 1.6620, .95), (.039, 1.6620, .70), (.047, 1.6595, .45), (.054, 1.6555, .2)], comb=dict(flow=lay((.75, -.55, .45)), size=by(.085, .030), lift=by(.021, .003, back=.45), n=330, r=.0062, curl=.0012, fine=0)); p.head()
    p.top('1d2740', 'none', loose=-.014); p.top(lambda c: 'a63c20' if c.z > 1.335 else 'dd8a2c' if c.z > 1.265 else '4b4a68', loose=.016, puff=.017, hem=.86, cut=[((0, 0, z), (0, 0, 1)) for z in (1.265, 1.335)], sleevec='a63c20', collar=('a63c20', .035, True))
    p.add([hull(((-.075, -.095, 1.475), .036), ((.075, -.095, 1.475), .036), ((0, -.13, 1.43), (.07, .035, .05))), hull(((-.075, -.03, 1.487), .024), ((-.075, -.095, 1.48), .034)), hull(((.075, -.03, 1.487), .024), ((.075, -.095, 1.48), .034))], '9c381f', 'spine', bump=lambda c, n: .008*abs(math.sin(c.x*60)), keep=.35)
    p.ribbon([(0, z/100) for z in range(88, 147, 6)], .010, .004, '2a2a33'); p.hands(p.k['skin']); n = len(p.parts); p.legs('3a5375', loose=.004); denim(p.parts[n:]); p.shoes('5a4030', 'd8cdbb'); p.finish('atlas')
def volt():
    p = Person(name='volt', skin='c8977a', hair='14100e', style='curly', real=True, fine=True, cut=(.013, .006, -.55), mess=.006, beardd=.30, beardc='2a201b', beardn=620, smile=.9, iris='2a1a10', face=1.0, jaw=.97, cheek=1.15, nose=1.14, brow=.0054, open=1.04, lip='b06a5c', fat=1.07, scale=1.0,
      brows=[(.0125, 1.6600, .85), (.021, 1.6625, 1.05), (.031, 1.6645, 1.05), (.041, 1.6640, .80), (.049, 1.6605, .5), (.055, 1.6560, .2)], comb=dict(flow=lay((.80, .30, .05), (0, -.15, -1)), size=by(.058, .034), lift=by(.027, .011, back=.8), n=400, r=.0060, curl=.0036, turns=1.0, fine=0, seed=5)); p.head()
    p.top('e6ecf4', 'short', loose=.008, hem=.86); ring(p, 'dde4ee'); p.hands(p.k['skin']); p.legs('15161a', 'capri', loose=.012, stripe='c0202c'); p.shoes(kind='sandal'); p.finish('volt')
def dot():
    p = Person(name='dot', female=True, skin='b98262', hair='17110e', style='wavy', real=True, fine=True, cut=(.010, .007, .45), mess=.003, locks=1.415, smile=.95, iris='24160e', face=.955, jaw=.85, cheek=1.2, nose=1.04, brow=.0042, lip='a8615a', open=1.06, cuff='8d9096', scale=.94); p.head(); waves(p, 1.375, wave=2.1, fine=110, r=.0060, body=.013, n=124, keep=.155); specs(p, 'c3b7a2', a=.0265, b=.0205, e=2.9, wire=.00085, taper=.06)
    p.top('KTOP', 'rolled', loose=.010, hem=.87); shirtcollar(p, 'KTOP', .1); buttons(p); p.hands(p.k['skin']); p.legs('23262e', loose=.004); p.shoes('ece8de', 'f4f1ea')
    x, y, z = p.J['wr']; p.add([hull(((x, y, z+.030), (.027, .027, .006)))], '101114', 'arm', 1, keep=.3); p.finish('dot')
def waves(p, end, part=14, n=120, r=.0060, wave=2.1, fine=110, body=.012, seed=9, voxel=.0030, keep=.18, front=74, turn=11, flare=1, lift=.014):   # shoulder-length wavy hair: thin locks fall from a parting, over the ears, and curl loosely
    k = p.k; w = k.get('face', 1.0); rnd = random.Random(seed); C = Vector((0, -.014, 1.668)); P0 = math.radians(part); skull = lambda d: C+d/math.sqrt((d.x/(.0775*w))**2+(d.y/.096)**2+(d.z/.097)**2)
    def lock(i, m, thin):
        sd = 1 if i % 2 else -1; q = (i//2+.5)/(m//2); along = q*150+rnd.uniform(-3, 3)      # how far back along the parting it starts, 0 at the forehead
        a = math.radians(43+along*.92) if along < 90 else math.radians(125+(along-90)*.9); s0 = Vector((math.sin(P0)*math.cos(a)*.9, math.cos(a), math.sin(a))).normalized() if along < 90 else Vector((math.sin(P0)*.3, math.cos(a), math.sin(a))).normalized()
        b = math.radians(front+along*(180-front)/150); e1 = Vector((sd*math.sin(b), math.cos(b), -.10)).normalized(); ph = i*.7+rnd.uniform(-.6, .6); am = wave*rnd.uniform(.7, 1.3); fin = end+rnd.uniform(-.035, .025)+.012*abs(math.cos(b)); ex = rnd.uniform(0, body)+(.002 if thin else 0); P = []
        for j in range(9):
            t = j/8; d = s0.slerp(e1, smooth(t*.98)) if s0.dot(e1) > -.99 else e1; P.append((skull(d)+d*(.003+lift*math.sin(t*2.3)+ex*min(1, .3+t*2)+am*.0032*t*math.sin(ph-(1-t)*7)), r*(.65+.35*min(1, t*3))))
        s = P[-1][0].copy(); o = Vector((s.x, s.y+.012, 0)).normalized(); side = Vector((-o.y, o.x, 0))
        for j in range(1, 15):
            t = j/14; wv = am*(.003+.0135*t**.9); tw = ph+t*turn; P.append((Vector((s.x, s.y, s.z+(fin-s.z)*t))+o*(flare*.012*math.sin(t*2.4)-.012*t*t+wv*math.sin(tw))+side*(wv*.9*math.cos(tw))+Vector((0, -.010*t, 0)), r*(1.05-.62*t**2)))
        return [(tuple(v), (.0006 if thin else a_)) for v, a_ in P]
    hs = []
    for i in range(n): P = lock(i, n, False); hs += [hull((u, a), (v, b), seg=6) for (u, a), (v, b) in zip(P, P[1:])]
    p.add(hs, k['hair'], 'head', voxel=voxel, relax=1, keep=keep, bump=lambda c, n: .0009*noise.noise(Vector((c.x*380, c.y*380, c.z*60))), shade=lambda c, f: tuple(max(0, v*(1+.75*noise.noise(Vector((c.x*260, c.y*260, c.z*40))))+.0035*noise.noise(c*90)) for v in f))
    fibres(p, [q[:-1:2]+[(q[-1][0], 0)] for q in (lock(i, fine, True) for i in range(fine))], k['hair'], .9)
def pixel():
    p = Person(name='pixel', skin='a8714b', hair='15110f', style='swept', real=True, fine=True, cut=(.0075, .0035, .35), mess=.002, beardd=.16, beardc='1c1512', beardn=220, smile=.45, gap=.25, iris='23150d', face=1.12, jaw=1.03, cheek=1.3, high=9, nose=1.24, brow=.0040, open=.92, fade=.40, fat=1.17, scale=.925,
      comb=dict(flow=lay((-.85, -.45, .25), (0, -.75, -.7)), size=by(.060, .028), lift=by(.0085, .0035), n=330, r=.0052, curl=.0008, fine=0)); p.head(); specs(p, '17181c', a=.0275, b=.0185, e=3.4, wire=.00125, top=1.35, taper=.12)
    p.top('KTOP', 'short', loose=.008, hem=.86); shirtcollar(p, '1f2024', .3); p.hands(p.k['skin']); n = len(p.parts); p.legs('44648f', loose=.004); denim(p.parts[n:]); p.shoes('26282c', 'e2dfd8')
    for d in (-1, 1): p.ribbon([(d*.105, 1.455), (d*.118, 1.40), (d*.128, 1.33), (d*.138, 1.25), (d*.150, 1.18)], .05, .007, '232326', kind='spine')
    p.add([hull(((-.105, -.15, 1.40), .035), ((.105, -.15, 1.40), .035), ((-.115, -.16, 1.07), .04), ((.115, -.16, 1.07), .04), ((-.09, -.235, 1.10), .04), ((.09, -.235, 1.10), .04), ((-.08, -.2, 1.39), .035), ((.08, -.2, 1.39), .035))], '1e1f22', 'spine', keep=.2)
    q = p.front(p.torso, 0, 1.27, .006); p.ribbon([(-.03, 1.455), (0, 1.33)], .007, .0025, '2b2b30', kind='spine'); p.add([hull(*[((x, q[1], z), .003) for x in (-.03, .03) for z in (1.235, 1.325)], seg=8)], 'f1ece2', 'spine', remesh=False, keep=1)
    x, y, z = p.J['wr']; p.add([hull(((-x, y, z+.028), (.031, .031, .008)))], '0d0d0f', 'arm', -1, keep=.3); p.add([hull(((-(x+.031), y, z+.028), (.006, .019, .019)))], '101114', 'arm', -1, remesh=False, keep=1); p.finish('pixel')
def blazer(p, cloth, shirt, collar=True, weave=0):   # an open jacket over a shirt or a plain top
    p.top(shirt, 'none')
    if collar: shirtcollar(p, mix_hex(shirt, 'ffffff', .06), .1); buttons(p, '8d8f94')
    else: ring(p, shirt)
    p.top(cloth, loose=.013, hem=.85, opening=V_open(.05, .058, .78, 1.48), shade=(lambda c, f: tuple(v*(1+weave*noise.noise(c*420)) for v in f)) if weave else None); lapels(p, mix_hex(cloth, '000000', .12))
def helm():
    p = Person(name='helm', skin='deb096', hair='3a281b', style='swept', real=True, fine=True, cut=(.012, .0045, .55), beard='short', beardd=.62, beardc='5d4330', beardh='6d4f38', beardn=850, beardl=.0055, beardt=.0028, cheekline=-.005, cheekhair=.86, smile=1, iris='4d5a4c', face=1.02, jaw=.99, nose=1.16, brow=.0038, open=.92, lip='c0776a', fade=.30, fat=1.02, scale=1.03,
      brows=[(.0130, 1.6605, .8), (.021, 1.6620, 1), (.030, 1.6630, .9), (.039, 1.6625, .65), (.047, 1.6600, .4), (.054, 1.6565, .2)], comb=dict(flow=lay((-.90, -.10, .15), (0, -.30, -1)), size=by(.085, .036), lift=by(.021, .007, back=.6), n=340, r=.0062, curl=.0024, turns=.8, fine=0, seed=8)); p.head(); specs(p, '23211f', a=.0245, b=.0228, e=2.15, wire=.00095, taper=0)
    p.top('KTOP', 'rolled', loose=.009, hem=.87); shirtcollar(p, 'KTOP', 0); p.hands(p.k['skin']); p.legs('2b2f3a', loose=.005)
    def silk(c): q = math.sin(c.x*210+math.sin(c.z*60)*2)+math.sin(c.z*150+c.x*90); return '3a1f4e' if q > 1.05 else 'c9762c' if q < -.7 else 'a02c6b'
    p.ribbon([(0, 1.482), (0, 1.452)], .030, .008, silk, .004); p.ribbon([(0, z) for z in (1.455, 1.41, 1.34, 1.26, 1.18)], .042, .004, silk, .003); p.ribbon([(0, z) for z in (1.19, 1.12, 1.05, .985)], .058, .004, silk, .003)
    x, y, z = p.J['wr']; p.add([hull(((-x, y, z+.028), (.030, .030, .008)))], '3b241a', 'arm', -1, keep=.3); p.add([hull(((-(x+.029), y, z+.028), (.005, .018, .018)))], 'e9e8e2', 'arm', -1, remesh=False, keep=1); p.shoes('8a8d90', 'eceae4'); p.finish('helm')
def vortex():
    p = Person(name='vortex', skin='b98663', hair='13100f', style='curly', real=True, fine=True, cut=(.014, .010, .3), mess=.005, beard='short', beardd=.72, cheekhair=.60, high=-4, beardc='1b1512', beardn=950, beardl=.0036, beardr=.00036, beardt=.0024, lipgap=(.0225, .0080), iris='22150e', face=1.05, jaw=.98, cheek=1.1, nose=1.20, brow=.0050, open=.88, lips=1.05, lip='a86a5c', fat=1.04, scale=.97,
      brows=[(.0135, 1.6600, .75), (.022, 1.6625, 1), (.031, 1.6640, .95), (.040, 1.6630, .70), (.048, 1.6595, .40), (.054, 1.6560, .2)], comb=dict(flow=lay((.55, -.10, .25), (0, -.20, -1)), size=by(.070, .045), lift=by(.026, .016), n=430, r=.0060, curl=.0046, turns=1.0, fine=0, ears=True, seed=12)); p.head()
    p.top('dcc6c4', 'none'); ring(p, 'd2bab8'); p.top('1d2535', loose=.019, hem=.85, opening=V_open(.075, .062, .80, 1.48)); wings(p, '1d2535')      # a navy rain jacket, open, over a pale pink T-shirt
    p.add([hull(((-.07, -.09, 1.47), .030), ((.07, -.09, 1.47), .030), ((0, -.125, 1.42), (.062, .028, .042)))], '1d2535', 'spine', keep=.3); p.hands(p.k['skin']); n = len(p.parts); p.legs('34466a', loose=.006); denim(p.parts[n:]); p.shoes('30333a', 'd9d2c4'); p.finish('vortex')
def kernel():
    p = Person(name='kernel', skin='9c6844', hair='100d0c', style='swept', real=True, fine=True, cut=(.014, .007, .75), mess=.003, high=-2, beard='short', beardd=.80, cheekhair=.92, cheekline=-.016, beardc='17110f', beardn=1000, beardl=.0034, beardr=.00034, beardt=.0018, lipgap=(.0225, .0082), smile=.2, iris='1c110b', face=1.03, jaw=.99, cheek=1.15, nose=1.14, brow=.0050, open=.94, lip='9a5c50', fat=1.08, scale=.985,
      brows=[(.0130, 1.6605, .75), (.021, 1.6628, 1), (.030, 1.6652, .95), (.039, 1.6650, .70), (.047, 1.6615, .45), (.054, 1.6570, .2)], comb=dict(flow=lay((-.80, -.25, .35), (0, -.95, -.35)), size=by(.070, .032), lift=by(.021, .009), n=360, r=.0062, curl=.0008, fine=0)); p.head(); specs(p, '8a7a6c', a=.0255, b=.0165, e=3.0, wire=.00062, taper=.06)
    p.top('e9bfa6', 'short', loose=.008, hem=.89); shirtcollar(p, 'ecc6ae', .4)
    for z in (1.42, 1.38): p.add([hull((p.front(p.torso, 0, z, .001), (.0050, .0025, .0050)), seg=10)], 'd8a98e', 'torso', remesh=False, keep=1)
    p.hands(p.k['skin']); n = len(p.parts); p.legs('3b4a68', loose=.005); denim(p.parts[n:]); p.shoes('d9d6cf', 'f0eee8'); p.finish('kernel')
def raster():
    p = Person(name='raster', skin='b17b57', hair='0f0d0c', style='swept', real=True, fine=True, cut=(.012, .009, .10), mess=.002, beardd=.95, cheekhair=.80, cheekline=-.030, beardc='14100e', beardn=1100, beardl=.0044, beardr=.00034, beardh='1c1512', smile=.25, iris='1f130c', face=1.01, jaw=1.0, cheek=1.1, nose=1.12, brow=.0052, lip='a8685c', fat=.97, scale=.985); p.head(); waves(p, 1.600, part=4, n=170, r=.0050, wave=.32, turn=4, flare=.35, fine=50, body=.015, voxel=.0027, keep=.20, front=70); specs(p, '17181c', a=.0248, b=.0212, e=2.2, wire=.00115, top=1.25, taper=.05)
    p.top('15161a', loose=.012, hem=.88); ring(p, '1b1c21'); p.hands(p.k['skin']); n = len(p.parts); p.legs('445679', loose=.006); denim(p.parts[n:]); p.shoes('26282c', 'e2dfd8'); p.finish('raster')
def lambda_():
    p = Person(name='lambda', skin='b07a55', hair='14100e', style='swept', real=True, fine=True, cut=(.014, .006, .45), mess=.005, high=-2, beardd=.90, beardc='17110f', beardn=1150, beardl=.0036, beardr=.00034, beardh='261c17', smile=.28, iris='20130c', face=1.05, jaw=1.0, cheek=1.15, nose=1.14, brow=.0050, lip='a4655a', fat=1.06, scale=.985, comb=dict(flow=lay((.45, -.30, .70), (0, -.8, -.5)), size=by(.058, .030), lift=by(.029, .0085, back=.7), n=390, r=.0060, curl=.0030, turns=.9, fine=0)); p.head(); specs(p, 'c9ccd2', a=.0268, b=.0205, e=2.8, wire=.0016, top=1.2, taper=.10)
    p.top('101114', 'none'); shirtcollar(p, '15161a', .1); buttons(p, '2c2d31'); p.top('17171a', loose=.014, hem=.85, opening=V_open(.050, .058, .78, 1.48)); lapels(p, '1c1c20'); p.hands(p.k['skin']); p.legs('1e2026', loose=.005); p.shoes('1d1b1a', 'b9b2a5'); p.finish('lambda')
def nexus():
    p = Person(name='nexus', skin='c68c5e', hair='0f0d0d', style='swept', real=True, fine=True, cut=(.012, .0030, .75), fade=.36, mess=.002, beardd=.16, cheekhair=.1, beardc='2a201b', beardn=130, beardl=.0024, iris='21140d', face=.97, jaw=.97, cheek=1.25, nose=1.08, brow=.0048, open=.86, lips=1.35, lip='ad6a58', fat=.95, scale=.951,
      brows=[(.0135, 1.6606, .7), (.021, 1.6622, .95), (.030, 1.6645, 1), (.038, 1.6655, .85), (.046, 1.6625, .5), (.053, 1.6580, .2)], comb=dict(flow=lay((.95, -.10, .16), (0, -.25, -1)), size=by(.085, .018), lift=lambda d: by(.027, .0035)(d)*(1.25 if d.x > .25 else .75 if d.x < -.45 else 1), n=380, r=.0060, curl=.0012, fine=0)); p.head()
    p.top('17181b', 'rolled', loose=.008, hem=.87); shirtcollar(p, '1c1d21', .3); buttons(p, '3a3c41'); p.hands(p.k['skin']); p.legs('3b414c', loose=.005); p.shoes('2a2522', 'd9d4ca'); p.finish('nexus')
def token():
    p = Person(name='token', skin='97623f', hair='0f0c0b', style='swept', real=True, fine=True, cut=(.014, .006, .35), mess=.004, beardd=.42, cheekhair=.75, beardc='17110f', beardn=620, smile=.7, gap=.55, iris='1c110b', face=.975, jaw=.93, nose=1.06, brow=.0072, high=-3, open=1.03, lip='a4625a', fat=.97, scale=.985,
      brows=[(.0120, 1.6590, .85), (.021, 1.6610, 1.05), (.031, 1.6630, 1.05), (.041, 1.6630, .85), (.049, 1.6600, .5), (.055, 1.6560, .2)], comb=dict(flow=lay((-.45, -.30, .60)), size=by(.070, .032), lift=by(.029, .0085, back=.7), n=390, r=.0064, curl=.0006, turns=.8, fine=0)); p.head()
    blazer(p, '1a1b1f', '4a484b'); p.hands(p.k['skin']); n = len(p.parts); p.legs('3a5072', loose=.005); denim(p.parts[n:]); p.shoes('e9e6df', 'f4f1ea'); p.finish('token')
def ember():
    p = Person(name='ember', female=True, skin='c39070', hair='110d0d', style='long', real=True, fine=True, cut=(.009, .006, .25), mess=.001, high=3, grain=.00305, smile=.9, iris='24150e', face=.95, jaw=.84, cheek=1.15, nose=1.04, brow=.0060, lip='b5605c', lips=1.1, open=1.06, scale=.94,
      brows=[(.0125, 1.6612, .80), (.021, 1.6624, 1.0), (.031, 1.6637, 1.0), (.041, 1.6636, .75), (.049, 1.6608, .45), (.055, 1.6570, .2)]); p.head(); waves(p, 1.335, part=-9, n=130, wave=.55, fine=60, body=.006, keep=.17, front=92)
    for d in (-1, 1): p.add(sweep([[((d*(.0765*.95+.005), -.004+.0135*math.sin(t), 1.601-.0135*math.cos(t)), .0015) for t in [i*math.tau/18 for i in range(18)]]], 6, True), 'c9ccd0', 'head', remesh=False, keep=1)
    blazer(p, '6f7075', 'efece6', False, .55); p.hands(p.k['skin']); p.legs('24262c', loose=.004); p.shoes('e6e2d8', 'f2efe8'); p.finish('ember')
def widget():
    p = Person(name='widget', skin='a9744f', hair='100e0e', style='curly', real=True, fine=True, cut=(.016, .010, .5), mess=.005, beardd=.32, beardc='1a1412', beardn=520, smile=.3, gap=0, iris='1f130c', face=1.08, jaw=1.02, high=-3, cheek=1.2, nose=1.14, brow=.0060, lip='a56a5c', fat=1.08, scale=.985, streak=(.006, .040, 1.790, .030, '8f8984'),
      brows=[(.0130, 1.6610, .8), (.022, 1.6640, 1), (.032, 1.6655, 1), (.041, 1.6645, .75), (.049, 1.6610, .45), (.055, 1.6570, .2)], comb=dict(flow=lay((.55, -.15, .35), (0, -.20, -1)), size=by(.062, .042), lift=by(.032, .017), n=450, r=.0062, curl=.0040, turns=.9, fine=0, ears=True, seed=8)); p.head(); specs(p, '1b1a1b', a=.0272, b=.0212, e=2.7, wire=.0014, top=1.1, taper=.09)
    blazer(p, '2c3d5c', '76757a'); p.hands(p.k['skin']); p.legs('33353c', loose=.006); p.shoes('30291f', 'cfc8ba'); p.finish('widget')
def orbit():
    p = Person(name='orbit', skin='9a6440', hair='15110f', style='short', real=True, fine=True, cut=(.0070, .0045, .0), mess=.002, high=8, beard='short', beardd=.95, beardc='14100e', beardn=850, beardl=.0085, beardr=.00042, beardt=.0075, lipgap=(.0240, .0085), smile=1, iris='1c110b', face=1.03, jaw=1.0, cheek=1.15, nose=1.14, brow=.0054, fade=.36, fat=1.05, scale=.985,
      brows=[(.0130, 1.6612, .8), (.022, 1.6640, 1), (.031, 1.6658, 1), (.040, 1.6648, .75), (.048, 1.6612, .45), (.054, 1.6570, .2)], comb=dict(flow=lay((-.55, -.60, .25), (0, -.9, -.4)), size=by(.045, .024), lift=by(.0085, .0050), n=420, r=.0050, curl=.0014, fine=0)); p.head(); specs(p, '1a1614', a=.0285, b=.0212, e=2.8, wire=.0015, top=1.35, taper=.13, low='6e6259')
    p.top('KTOP', 'none'); ring(p, 'KTOP'); p.top('1d1f23', loose=.015, hem=.85, opening=V_open(.070, .060, .80, 1.48)); wings(p, '1d1f23'); p.hands(p.k['skin']); p.legs('2a2d35', loose=.005); p.shoes('2a2522', 'cfc8ba'); p.finish('orbit')
def cipher():
    p = Person(name='cipher', skin='a8704a', hair='100d0c', style='short', real=True, fine=True, cut=(.0100, .0030, .15), mess=.002, high=-4, beard='short', beardd=.86, beardc='130f0d', beardn=850, beardl=.0055, beardr=.00042, beardt=.0046, lipgap=(.0245, .0088), smile=1, iris='1c110b', face=1.0, jaw=.96, cheek=1.2, nose=1.12, brow=.0050, fade=.50, fat=.98, scale=.99,
      brows=[(.0130, 1.6606, .8), (.021, 1.6624, 1), (.030, 1.6645, .95), (.039, 1.6645, .70), (.047, 1.6610, .45), (.054, 1.6565, .2)], comb=dict(flow=lay((-.75, .12, .20), (0, -.9, -.4)), size=by(.042, .016), lift=by(.014, .0028, back=.8), n=470, r=.0048, curl=.0006, fine=0)); p.head()
    p.top('KTOP', loose=.015, hem=.875); ring(p, 'KTOP'); p.hands(p.k['skin']); n = len(p.parts); p.legs('4a5a78', loose=.005); denim(p.parts[n:]); p.shoes('e6e2d8', 'f4f1ea'); p.finish('cipher')
def tensor():
    p = Person(name='tensor', skin='8f5c3b', hair='14100e', style='curly', real=True, fine=True, cut=(.011, .0045, .15), mess=.004, high=4, beardd=.72, cheekhair=.70, beardc='17110f', beardn=1400, beardl=.0024, beardr=.00028, beardh='2a1d16', smile=.05, iris='1a100a', face=.99, jaw=.98, cheek=1.2, nose=1.20, brow=.0048, open=.95, lip='8a5248', fat=.98, scale=.985, comb=dict(flow=lay((.40, .05, .50), (0, -.8, -.5)), size=by(.042, .024), lift=by(.021, .0055, back=.8), n=430, r=.0054, curl=.0044, turns=1.2, fine=0, seed=6)); p.head(); specs(p, 'a4683c', a=.0275, b=.0205, e=2.6, wire=.0013, top=1.3, taper=.11)
    p.top('KTOP', loose=.009, hem=.87); shirtcollar(p, 'KTOP', .2); buttons(p, '3a1a20'); p.hands(p.k['skin']); p.legs('2b2f3a', loose=.005); p.shoes('30291f', 'cfc8ba'); p.finish('tensor')
# computer scientists: invented people in office clothes
def coder(n, out, glasses=None, lanyard=False, pack=False, **k):
    p = Person(name=n, skin='KSKIN', hair='KHAIR', **k); p.head()
    if glasses: p.glasses(glasses[0], round_=glasses[1])
    if out == 'shirt': p.top('KTOP', 'rolled', loose=.007, hem=.88, collar=('KTOP', .020, True)); buttons(p); p.legs('KLEG', loose=.003)
    if out == 'sweater': p.top('KTOP', loose=.013, hem=.885, collar=('KTOP', .010, False)); p.legs('KLEG', loose=.004)
    if out in ('blazer', 'cardigan'):
        w = .05 if out == 'blazer' else .075; p.top('ece9e2', 'none', collar=('ece9e2', .003, False)); p.top('KTOP', loose=.013, hem=.85 if out == 'blazer' else .80, opening=V_open(w, .058, .78, 1.48), collar=('KTOP', .024, True)); p.legs('KLEG', loose=.003)
    if out == 'dress':
        p.top('KTOP', 'short', loose=.004, hem=.92); p.add([hull(((-.075, -.004, .98), (.10, .105, .05)), ((.075, -.004, .98), (.10, .105, .05)), ((-.10, 0, .56), (.125, .15, .02)), ((.10, 0, .56), (.125, .15, .02)))], 'KTOP', 'skirt', bump=lambda c, n: .010*math.sin(math.atan2(c.y, c.x)*13)*smooth((.95-c.z)/.35), keep=.35, cut=[((0, 0, .562), (0, 0, 1))], open_front=lambda c: c.z < .562); p.legs('KSKIN')
    if lanyard: badge(p)
    if pack:
        for d in (-1, 1): p.ribbon([(d*.09, 1.455), (d*.105, 1.40), (d*.115, 1.33), (d*.125, 1.25), (d*.135, 1.18)], .042, .006, '2c3140', kind='spine')
        p.add([hull(((-.095, -.13, 1.40), .035), ((.095, -.13, 1.40), .035), ((-.1, -.14, 1.09), .04), ((.1, -.14, 1.09), .04), ((-.08, -.2, 1.12), .04), ((.08, -.2, 1.12), .04), ((-.07, -.17, 1.39), .035), ((.07, -.17, 1.39), .035))], '2c3140', 'spine', keep=.2)
    p.hands('KSKIN'); p.shoes(); p.finish(n)
ALL = {'lambda': lambda_} | dict(munim=munim, epoch=epoch, orbit=orbit, cipher=cipher, kernel=kernel, raster=raster, tensor=tensor, quasar=quasar, vertex=vertex, dot=dot, helm=helm, nexus=nexus, token=token, ember=ember, vortex=vortex, widget=widget, m_shirt=lambda: coder('m_shirt', 'shirt', ('17130f', False), True, style='quiff', stubble=.3), m_sweater=lambda: coder('m_sweater', 'sweater', ('6d6a64', True), style='recede', fat=1.1), m_blazer=lambda: coder('m_blazer', 'blazer', style='short'),
  f_shirt=lambda: coder('f_shirt', 'shirt', ('17130f', True), True, pack=True, female=True, style='bun'), f_cardigan=lambda: coder('f_cardigan', 'cardigan', ('8a5a3a', False), female=True, style='wavy'), f_dress=lambda: coder('f_dress', 'dress', female=True, style='long'),
  atlas=atlas, volt=volt, paradox=paradox, void=void, pixel=pixel, friend_scarf=friend_scarf, friend_brown=friend_brown, friend_red=friend_red, friend_black=friend_black,
  m_tee=lambda: student('m_tee', style='short', out='tee'), m_polo=lambda: student('m_polo', style='short', out='polo', pack=True), m_hoodie=lambda: student('m_hoodie', style='curly', out='hoodie', stubble=.2),
  f_tee=lambda: student('f_tee', female=True, style='pony', out='tee', pack=True), f_polo=lambda: student('f_polo', female=True, style='long', out='polo'), f_hoodie=lambda: student('f_hoodie', female=True, style='bun', out='hoodie'))
if __name__ == '__main__':
    for n in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ALL): ALL[n]()
