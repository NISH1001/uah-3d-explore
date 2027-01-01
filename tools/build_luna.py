"""Luna J., the guide of the Saturn V hall, with everything that is hers alone: a modelled and painted face, hair of soft-edged strands, a blue flight suit whose folds come from a cloth simulation.
  blender -b --factory-startup -P tools/build_luna.py -- DATA [WORK]      (then: npm run models luna)
DATA: makehuman/data of github.com/makehumancommunity/makehuman (CC0 1.0), of which luna_form.py uses the base mesh, the shape targets and the default weights. WORK: a folder that keeps the finished suit
between runs. Everything else is made here; no photograph is used. Writes models/people/luna.glb and, next to the packed models, public/models/people/luna_skin, luna_suit, luna_fold and luna_hair (.webp; _s: half the size, for phones).
Meshes: Skin, Eyes, Lash, Hair, Suit, Kit, Patches (painted by the game). Shapes: blink, smile, talk, brows. Extra bones: eyeL, eyeR."""
import sys; from pathlib import Path; sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_people import hull, tube, sweep, sel, col, smooth, mix, ip, OUT
from mathutils.bvhtree import BVHTree
import luna_form; from luna_form import *
import bpy, bmesh, random
from mathutils import Vector, noise
A_ = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []; DATA = A_[0]; WORK = Path(A_[1]) if len(A_) > 1 else None; AGAIN = 'suit' in A_; PIC = Path(__file__).resolve().parent.parent/'public/models/people'
srgb = lambda a: np.where(a <= .0031308, a*12.92, 1.055*np.maximum(a, 1e-9)**(1/2.4)-.055); hexa = lambda h: np.array([int(h[i:i+2], 16)/255 for i in (0, 2, 4)])      # pictures are painted in the colours one sees

# ---------------------------------------------------------------- small tools
def mesh(name, V, F, uv=None, N=None, colour=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(int(i) for i in f) for f in F]); me.update(); me.shade_smooth(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if uv is not None: l = me.uv_layers.new(name='UV'); l.data.foreach_set('uv', np.asarray(uv, np.float32).ravel())      # one for each corner of a face
    if N is not None: me.normals_split_custom_set_from_vertices([tuple(map(float, n)) for n in N])
    return o
strip = lambda *a: (lambda r: r[0] if isinstance(r, list) else r)(sweep(*a))
def rough(P, k, seed=0):      # smooth noise over many places at once
    h = lambda I: np.modf(np.abs(np.sin(I@np.array([127.1, 311.7, 74.7])+seed*17.3)*43758.5453))[0]; Q = P*k; I = np.floor(Q); f = Q-I; f = f*f*(3-2*f); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r+h(I+[a, b, c])*(f[:, 0] if a else 1-f[:, 0])*(f[:, 1] if b else 1-f[:, 1])*(f[:, 2] if c else 1-f[:, 2])
    return r*2-1
def save(name, a, q=86, small=True):      # a: rows from the bottom, 0 to 1, in the colours one sees
    h, w = a.shape[:2]; n = a.shape[2]; b = np.ones((h, w, 4), np.float32); b[:, :, :n] = a; sc = bpy.context.scene; sc.view_settings.view_transform = 'Raw'
    for s, c in (('', b), ('_s', (b[::2, ::2]+b[1::2, ::2]+b[::2, 1::2]+b[1::2, 1::2])/4)) if small else (('', b),):
        i = bpy.data.images.new(name, c.shape[1], c.shape[0], alpha=n == 4); i.colorspace_settings.name = 'Non-Color'; i.alpha_mode = 'CHANNEL_PACKED'; i.pixels.foreach_set(np.ascontiguousarray(c, np.float32).ravel()); i.filepath_raw = str(PIC/f'{name}{s}.webp'); i.file_format = 'WEBP'; i.save(filepath=str(PIC/f'{name}{s}.webp'), quality=q); bpy.data.images.remove(i)
def spread(img, on, n=12):      # colours run a little over the edge of what is painted
    img, on = img.copy(), on.copy()
    for _ in range(n):
        s = np.zeros_like(img); c = np.zeros(on.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): m = np.roll(on, (dy, dx), (0, 1)); s += np.roll(img, (dy, dx), (0, 1))*m[..., None]; c += m
        new = (c > 0) & ~on; img[new] = s[new]/c[new][:, None]; on |= new
    return img
def raster(size, T, *attrs):      # T: triangles of (u, v); attrs: what their corners carry. Gives pictures of it and where there is anything
    h, w = size; on = np.zeros((h, w), bool); out = [np.zeros((h, w, a.shape[2]), np.float32) for a in attrs]
    for k, t in enumerate(T):
        p = t*[w, h]-.5; x0, y0 = np.floor(p.min(0)).astype(int); x1, y1 = np.ceil(p.max(0)).astype(int); x0, y0, x1, y1 = max(0, x0), max(0, y0), min(w-1, x1), min(h-1, y1)
        if x1 < x0 or y1 < y0: continue
        d = (p[1, 0]-p[0, 0])*(p[2, 1]-p[0, 1])-(p[2, 0]-p[0, 0])*(p[1, 1]-p[0, 1])
        if abs(d) < 1e-9: continue
        X, Y = np.meshgrid(np.arange(x0, x1+1), np.arange(y0, y1+1)); b = ((X-p[0, 0])*(p[2, 1]-p[0, 1])-(p[2, 0]-p[0, 0])*(Y-p[0, 1]))/d; c = ((p[1, 0]-p[0, 0])*(Y-p[0, 1])-(X-p[0, 0])*(p[1, 1]-p[0, 1]))/d; a = 1-b-c; m = (a > -.02) & (b > -.02) & (c > -.02)
        if not m.any(): continue
        on[Y[m], X[m]] = True
        for o, q in zip(out, attrs): o[Y[m], X[m]] = a[m][:, None]*q[k, 0]+b[m][:, None]*q[k, 1]+c[m][:, None]*q[k, 2]
    return on, out

class Luna:
    def __init__(s):
        bpy.ops.wm.read_factory_settings(use_empty=True); s.f = Form(DATA); s.J = s.f.J; s.V = s.f.V; s.parts = {}; body = s.f.F['body']; s.Q = [[q[0] for q in a] for a in body]; s.U = [[q[1] for q in a] for a in body]; s.mid = np.array([s.V[q].mean(0) for q in s.Q])
        s.armw = s.f.weight(*[f'{b}.{t}' for t in 'LR' for b in ('upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist')+tuple(f'metacarpal{i}' for i in range(1, 5))+tuple(f'finger{i}-{j}' for i in range(1, 6) for j in (1, 2, 3))]); s.handw = s.f.weight(*[f'{b}.{t}' for t in 'LR' for b in ('wrist',)+tuple(f'metacarpal{i}' for i in range(1, 5))+tuple(f'finger{i}-{j}' for i in range(1, 6) for j in (1, 2, 3))])
        full = s.smoothed(s.V); s.S, s.N = full; s.tree = BVHTree.FromPolygons([tuple(v) for v in s.S], s.Q); ear = np.zeros(s.f.n)
        for n in ('ears/l-ear-scale-incr', 'ears/r-ear-scale-incr'): ear += np.linalg.norm(s.f.shape({n: 1}), axis=1)
        s.ear = ear > 0; s.lobe = ear/ear.max(); s.skull = BVHTree.FromPolygons([tuple(v) for v in s.S], [q for q, c in zip(s.Q, s.mid) if c[2] > s.J['neck'][2] and not any(s.ear[i] for i in q)])
    def smoothed(s, V):      # where the points of the rough mesh lie once it is made smooth, and which way they look
        o = mesh('t', V[:13380] if False else V, s.Q); m = o.modifiers.new('s', 'SUBSURF'); m.levels = 2; m.render_levels = 2; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); n = len(V); P = np.empty(len(me.vertices)*3, np.float32); me.vertices.foreach_get('co', P); N = np.empty(len(me.vertices)*3, np.float32); me.vertices.foreach_get('normal', N); P, N = P.reshape(-1, 3)[:n].astype(float), N.reshape(-1, 3)[:n].astype(float); e.to_mesh_clear(); bpy.data.objects.remove(o); return P, N
    # which bones move a place
    def weigh(s, kind, p):
        J = s.J; t = 'R' if p[0] > 0 else 'L'; z = p[2]; q = np.array([abs(p[0]), p[1], p[2]])
        if kind == 'head': return {'head': 1}
        if kind == 'neck': w = smooth((z-J['neck'][2]+.005)/.060); return {'head': w, 'spine': 1-w}
        if kind == 'hair': w = smooth((z-1.235)/.085); return {'head': .22+.78*w, 'spine': .78*(1-w)}
        if kind == 'spine': return {'spine': 1}
        if kind == 'suit':
            hz = J['hip'][2]; kz = J['kn'][2]; up = smooth((z-hz-.055)/.12); leg = smooth((hz+.035-z)/.12); out = smooth(abs(p[0])/.03) if z > hz-.16 else 1; knee = smooth((z-kz+.04)/.08); o = 'L' if t == 'R' else 'R'; q = (1-up)*leg; return {'spine': up, 'hips': (1-up)*(1-leg), 'thigh'+t: q*(.5+.5*out)*knee, 'shin'+t: q*(1-knee), 'thigh'+o: q*(.5-.5*out)*knee}
        a, b, c = (np.array(J[n]) for n in (('sh', 'el', 'wr') if kind == 'arm' else ('hip', 'kn', 'an'))); n1, n2 = ('arm', 'fore') if kind == 'arm' else ('thigh', 'shin'); d = (b-a)/np.linalg.norm(b-a)+(c-b)/np.linalg.norm(c-b); d /= np.linalg.norm(d); w = smooth(((q-b)@d+.038)/.076)
        if kind == 'arm': u = smooth(((q-a)@((b-a)/np.linalg.norm(b-a))+.030)/.060); return {'spine': 1-u, 'arm'+t: u*(1-w), 'fore'+t: w}
        return {n1+t: 1-w, n2+t: w}
    def put(s, o, kind, into):      # kind: one for all, or one for each point
        g = {}
        for v in o.data.vertices:
            for b, w in s.weigh(kind[v.index] if isinstance(kind, list) else kind, v.co).items():
                if w > .002: (g.get(b) or g.setdefault(b, o.vertex_groups.get(b) or o.vertex_groups.new(name=b))).add([v.index], w, 'REPLACE')
        s.parts.setdefault(into, []).append(o); return o

    # ---------------------------------------------------------------- skin
    BOX = {'head': ((.638, .145, 1.0, .822), (.002, .002, .535, .998)), 'ear': ((.008, .545, .155, .637), (.545, .84, .775, .985)), 'mouth': ((.753, .008, .928, .139), (.785, .84, .995, .985)), 'hand': ((.357, .008, .768, .200), (.545, .50, .995, .712)), 'eye': ((0, 0, 1, 1), (.56, .28, .76, .48))}
    def place(s, which, uv): (a, b, c, d), (A, B, C, D) = s.BOX[which]; return np.stack([A+(uv[:, 0]-a)/(c-a)*(C-A), B+(uv[:, 1]-b)/(d-b)*(D-B)], 1)
    def skin(s):
        J = s.J; F, UV, kinds = [], [], []; wr = J['wr'][2]; lips = (np.linalg.norm(s.f.shape({'mouth/mouth-upperlip-volume-incr': 1}), axis=1)/.0297, np.linalg.norm(s.f.shape({'mouth/mouth-lowerlip-volume-incr': 1}), axis=1)/.0479); low = []
        for q, u, c in zip(s.Q, s.U, s.mid):
            uv = s.f.uv[u]; m = uv.mean(0)
            if m[0] > .638 and .145 < m[1] < .83 and c[2] > 1.10: w = 'head'
            elif m[0] < .156 and .54 < m[1] < .64: w = 'ear'
            elif m[0] > .753 and m[1] < .14 and c[2] > 1.2: w = 'mouth'
            elif c[2] > J['neck'][2]-.035 and c[2] < 1.34 and abs(c[0]) < .085: w = 'neck'
            elif m[1] < .20 and .357 < m[0] < .768 and .45 < c[2] < 1: w = 'hand'
            elif s.handw[q].mean() > .25 and abs(c[0]) > .15 and c[2] < wr+.03: w = 'wrist'
            elif c[2] > J['neck'][2]+.01: w = 'neck'
            else: continue
            F.append(q); kinds.append(w)
            if w in ('neck', 'wrist'): t = (s.S[q]-[0, 0, J['neck'][2]-.05])/[.2, .2, .13]; uv = np.stack([.56+(np.arctan2(s.S[q][:, 0], s.S[q][:, 1]+.03)/math.pi*.5+.5)*.43, .73+.10*np.clip(t[:, 2], 0, 1)], 1) if w == 'neck' else np.stack([.80+.15*np.clip((s.S[q][:, 1]+.02)/.08, 0, 1)*(1 if c[0] > 0 else 1), .30+.15*np.clip((s.S[q][:, 2]-wr+.04)/.08, 0, 1)], 1)
            else: uv = s.place(w, uv)
            UV.append(uv)
        k = (lips[0] > .12) | (lips[1] > .12); I = np.array([i for i in np.nonzero(k)[0] if s.S[i][1] > .05]); P_ = s.S[I]; U_, L1 = lips[0][I] > .35, lips[1][I] > .35; c_ = np.abs(P_[:, 0]) < .004; far = np.array([i for i in np.nonzero((lips[0] > .012) | (lips[1] > .012))[0] if s.S[i][1] > .05 and abs(s.S[i][2]-P_[:, 2].mean()) < .012]); far = s.S[far]; s.mouth = (min(np.abs(far[:, 0]).max(), np.abs(P_[:, 0]).max()*1.16), P_[np.argmax(np.abs(P_[:, 0]))][2]+.0012, (P_[U_ & c_][:, 2].min()+P_[L1 & c_][:, 2].max())/2, P_[U_ & (np.abs(P_[:, 0]) < .009)][:, 2].max(), P_[L1 & c_][:, 2].min()); print('MOUTH', s.mouth)
        used = np.unique([i for q in F for i in q]); to = {int(a): b for b, a in enumerate(used)}; P, N = s.S[used], s.N[used]
        for q, w in zip(F, kinds): pass
        o = mesh('Skin', P, [[to[i] for i in q] for q in F], np.concatenate(UV), N); kd = ['x']*len(used)
        for i, v in enumerate(used): kd[i] = 'arm' if s.handw[v] > .05 and P[i][2] < 1.0 else 'neck'
        s.put(o, kd, 'Skin'); s.keys(o, used)
        # the picture
        H = 2048; tris, at, nr, lp = [], [], [], []
        for q, u, w in zip(F, UV, kinds):
            for a in range(1, len(q)-1):
                i = [0, a, a+1]; v = [q[j] for j in i]; tris.append(u[i]); at.append(s.S[v]); nr.append(s.N[v]); lp.append(np.stack([lips[0][v], lips[1][v], np.full(3, {'head': 0, 'ear': 1, 'mouth': 2, 'neck': 0, 'hand': 3, 'wrist': 3}[w])], 1))
        on, (Pp, Np, Lp) = raster((H, H), np.array(tris), np.array(at), np.array(nr), np.array(lp)); I = np.nonzero(on); P, N, L_ = Pp[I].astype(float), Np[I].astype(float), Lp[I]; C = s.paint(P, N, L_); img = np.zeros((H, H, 3), np.float32); img[I] = C
        ao = s.shade(o, H); img *= 1-(1-ao[..., None])*np.array([.55, .78, .84]); img = spread(img, on, 14); s.eyes(img); s.skinpic = img; save('luna_skin', np.clip(img, 0, 1), 88); return o
    def keys(s, o, used):
        o.shape_key_add(name='Basis')
        for n, d in s.f.keys.items():
            K = s.smoothed(s.V+d)[0][used] if len(used) != len(s.V) else None; k = o.shape_key_add(name=n); k.value = 0; k.data.foreach_set('co', K.astype(np.float32).ravel())
    def shade(s, o, H):      # how much of the sky each place sees
        sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.device = 'CPU'; i = bpy.data.images.new('ao', H//2, H//2); i.colorspace_settings.name = 'Non-Color'; m = bpy.data.materials.new('ao'); m.use_nodes = True; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = i; m.node_tree.nodes.active = n; o.data.materials.append(m); w = bpy.data.worlds.get('w') or bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .05
        sel([o]); sc.render.bake.margin = 6; bpy.ops.object.bake(type='AO'); a = np.empty(H*H, np.float32); i.pixels.foreach_get(a); a = a.reshape(H//2, H//2, 4)[:, :, 0]; o.data.materials.clear(); return a.repeat(2, 0).repeat(2, 1)
    def brow(s, d): ex, ey, ez = s.J['eyeR']; return [(d*(ex+a), ez+b, t) for a, b, t in ((-.0160, .0134, .0022), (-.011, .0146, .0033), (-.003, .0166, .0035), (.006, .0181, .0030), (.013, .0170, .0021), (.0205, .0126, .0009))]
    def hairline(s, P):      # above 0 on the scalp, in degrees over the line where hair begins
        d = P-s.C; r = np.linalg.norm(d, axis=1); az = np.degrees(np.abs(np.arctan2(d[:, 0], d[:, 1]))); el = np.degrees(np.arcsin(d[:, 2]/r)); L = np.array([(0, 45), (18, 44), (34, 37), (48, 29), (58, 15), (66, 8), (72, -4), (80, -14), (88, 4), (100, 0), (112, -24), (135, -37), (180, -41)]); return el-np.interp(az, L[:, 0], L[:, 1])
    @property
    def C(s): return np.array([0, .018, 1.412])
    def paint(s, P, N, L):
        ex, ey, ez = s.J['eyeR']; x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; part = L[:, 2]; n = len(P); head = part < 1.5; front = W((y-.03)/.05)*(z > 1.28); base = hexa('d69a7d'); C = np.tile(base, (n, 1)); rnd = np.random.default_rng(4)
        C *= (1+.022*rough(P, 55, 1)+.022*rough(P, 190, 2)+.020*rough(P, 620, 3)+.014*rnd.standard_normal(n))[:, None]; C[:, 0] *= 1+.012*rough(P, 90, 5); C[:, 2] *= 1-.02*rough(P, 70, 6)
        def to(c, w): nonlocal C; w = np.clip(w, 0, 1)[:, None]; C = C*(1-w)+hexa(c)*w
        def by(r, g, b, w): nonlocal C; C = C*(1+np.clip(w, 0, 1)[:, None]*(np.array([r, g, b])-1))
        blot = .75+.35*rough(P, 130, 8); zn = ez-.040; zm = ez-.068
        by(1.0, .84, .80, front*blot*.80*np.exp(-((x-.041)/.017)**2-((z-ez+.034)/.013)**2)); by(1.01, .86, .84, front*blot*.85*np.exp(-(x/.011)**2-((z-zn)/.010)**2)); by(1, .90, .88, front*.6*np.exp(-(x/.016)**2-((z-ez+.088)/.008)**2)); by(1.05, 1.04, 1.0, front*.55*np.exp(-(x/.030)**2-((z-ez-.045)/.018)**2)); by(1.06, 1.06, 1.05, front*.5*np.exp(-(x/.0035)**2-((z-ez+.014)/.017)**2))
        by(.93, .84, .84, front*.45*np.exp(-((x-ex+.002)/.015)**2-((z-ez+.0125)/.0042)**2)); by(.90, .78, .74, front*.40*np.exp(-((x-ex)/.016)**2-((z-ez-.0085)/.0048)**2)); by(.97, .90, .90, W((ez-.050-z)/.03)*(z > 1.20)*.5); by(1, .82, .80, (part == 1)*.55)
        # the hands: redder knuckles and fingertips, paler nails
        hand = part == 3; by(1, .86, .82, hand*W((.700-z)/.05)*.8); by(.94, .88, .84, hand*.35*(N[:, 0]*np.sign(P[:, 0]) > 0))
        # lips, with fine lines across
        mw, zk, zc, zu, zl = s.mouth; u_ = np.clip(x/mw, 0, 1); zline = zc+(zk-zc)*u_**2; rim = (1-u_**2.2); q = z-zline; hu = (zu-zc)*rim*(.84+.16*np.exp(-((x-.0062)/.0045)**2)); hl = (zc-zl)*rim**.8; soft = .0007; on_ = (part == 0)*front*(x < mw+.001); up = W((hu-q)/soft)*(q >= 0)*on_; lo = W((hl+q)/soft)*(q < 0)*on_; lip = np.maximum(up, lo); line = rough(P*[1, .25, .12], 1900, 9); to('b0565a', up*.62); to('c5666a', lo*.60); C *= (1+lip*(.07*line+.03*rough(P, 500, 3)))[:, None]; by(1.10, 1.10, 1.08, lip*lo*.5*np.exp(-(x/.010)**2-((z-zm+.0075)/.0025)**2)); m = part == 2; to('96484a', m*1.0)
        # brows: a soft shade and single hairs
        rn = random.Random(5); K = []
        for d in (-1, 1):
            B = np.array(s.brow(d)); u = np.abs(B[:, 0]); h, t = np.interp(x, u, B[:, 1]), np.interp(x, u, B[:, 2]); on = (np.sign(P[:, 0]) == d)*(y > .05)*W((x-u[0]+.004)/.011)*W((u[-1]+.003-x)/.006); to('5a3f33', .46*on*np.exp(-((z-h)/(t*1.05))**2*1.1)); near = np.nonzero((np.sign(P[:, 0]) == d)*(y > .05)*(np.abs(z-h) < .010)*(x > u[0]-.006)*(x < u[-1]+.010)*(part == 0))[0]; Q = P[near][:, [0, 2]]; A = np.zeros(len(near)); T = np.ones(len(near))
            for i in range(420):
                q = rn.random()**.9; bx = u[0]+(u[-1]-u[0])*q; th = np.interp(bx, u, B[:, 2]); k = rn.uniform(-1, 1); bz = np.interp(bx, u, B[:, 1])+k*th*.95; a = math.radians(np.interp(q, [0, .12, .4, .75, 1], [52, 38, 17, 0, -22])-k*16+rn.uniform(-9, 9)); l = rn.uniform(.0042, .0070)*(1-.35*q); a0 = np.array([d*bx, bz]); t1 = np.array([d*math.cos(a), math.sin(a)]); v = Q-a0; e = v@t1; bend = -.10*(np.clip(e, 0, l)/l)**2*l; off = np.abs(v@np.array([-t1[1], t1[0]])*d-bend); w = .00032*(1-.55*np.clip(e/l, 0, 1)); g = np.clip(1.5-off/w, 0, 1)*(e > 0)*(e < l)*rn.uniform(.45, .85)*min(1, .45+q*3); A = 1-(1-A)*(1-g)
            c = np.zeros(n); c[near] = A; to('2c1e18', c*.82)
        # the edge of the upper lids, where the lashes stand
        for k, a in (('2', .80), ('1', .30)):
            for sd in 'lr': R = s.lash[f'{sd}{k}']; near = np.nonzero((z > ez-.02)*(z < ez+.02)*(y > .05)*(x > .008)*(x < .055))[0]; d = np.min(np.linalg.norm(P[near][:, None]-R[None], axis=2), 1) if len(near) else 0; c = np.zeros(n); c[near] = W((.0016-d)/.0012); to('2a1712', c*a)
        for i in range(46):      # a few freckles and one or two small marks
            a = rn.uniform(-1.3, 1.3); q = s.tree.ray_cast(Vector((0, .02, rn.uniform(ez-.07, ez+.0))), Vector((math.sin(a), math.cos(a), rn.uniform(-.15, .1))))[0]
            if q: by(.86, .74, .68, np.exp(-(np.linalg.norm(P-np.array(q), axis=1)/rn.uniform(.0004, .0008))**2)*rn.uniform(.2, .55)*(part == 0))
        # the scalp: hair colour that sets in softly
        h = s.hairline(P); e = h+3.0*rough(P, 210, 11)+2.2*rough(P*[1, 1, .3], 900, 12); to('2a1c16', (part == 0)*W((e+1.5)/7)*W((z-ez+.070)/.025)*.96); to('8f6a55', .5*(part == 0)*np.exp(-((P[:, 0]+.0205*np.clip((z-1.40)/.1, 0, 1))/.0006)**2)*(e > 2)*(y > -.03)); return C
    def eyes(s, img):      # one picture of an eye for both
        (A, B, C, D) = s.BOX['eye'][1]; H = img.shape[0]; x0, y0, x1, y1 = (int(v*H) for v in (A, B, C, D)); n = y1-y0; yy, xx = np.mgrid[0:n, 0:x1-x0]; u, v = (xx+.5)/(x1-x0)*2-1, (yy+.5)/n*2-1; r = np.hypot(u, v); a = np.arctan2(v, u); R = .455; P = np.stack([np.cos(a)*3, np.sin(a)*3, r*2], -1).reshape(-1, 3)
        w = np.ones((n, x1-x0, 3))*hexa('e9e1da'); w = w*(1-W((r-.55)/.5)[..., None]*np.array([.06, .16, .17])); vein = W((np.abs(rough(np.stack([np.cos(a)*6, np.sin(a)*6, r*3], -1).reshape(-1, 3), 1.0, 4).reshape(r.shape))*-1+.045)/.045)*W((r-.62)/.3); w *= 1-vein[..., None]*np.array([.03, .16, .15])
        q = r/R; fib = rough(np.stack([np.cos(a)*16, np.sin(a)*16, r*1.2], -1).reshape(-1, 3), 1, 2).reshape(r.shape)*.6+rough(np.stack([np.cos(a)*34, np.sin(a)*34, r*2], -1).reshape(-1, 3), 1, 7).reshape(r.shape)*.4; ir = hexa('2f1b12')*(1+.42*fib*W((q-.35)/.2))[..., None]; ir = ir*(1-.72*W((q-.74)/.26))[..., None]; ir = ir*(1+.65*np.exp(-((v+.20)/.15)**2)*np.exp(-(u/.28)**2))[..., None]; ir = ir+(hexa('4d2d1b')-ir)*(.35*np.exp(-((q-.50)/.10)**2))[..., None]; pup = W((.40-q)/.05)[..., None]; ir = ir*(1-pup)+hexa('060404')*pup
        k = W((1.03-q)/.07)[..., None]; w = w*(1-k)+ir*k; img[y0:y1, x0:x1] = w
    def lashes(s):
        s.lash = {}; J = s.J; F, uv, used = [], [], []; top = 0
        for sd in 'lr':
            for k in '12':
                g = s.f.F[f'helper-{sd}-eyelashes-{k}']; q = [[c[0] for c in a] for a in g]; v = np.unique([i for a in q for i in a]); e = np.array(J['eye'+sd.upper()]); near = [s.tree.find_nearest(Vector(s.V[i]))[3] for i in v]; nb = {int(i): set() for i in v}
                for a in q:
                    for i, b in zip(a, a[1:]+a[:1]): nb[i].add(b); nb[b].add(i)
                # the rows of the strip: the first lies on the lid
                ends = [i for i in nb if len(nb[i]) == 2]; rim = [i for i in nb if len(nb[i]) <= 3]; dist = dict(zip(map(int, v), near)); start = sorted(rim, key=lambda i: dist[i])[:1]; level = {}; L = [i for i in rim if dist[i] < .0011]; level = {i: 0 for i in L}; now = L
                while now:
                    nx = []
                    for i in now:
                        for b in nb[i]:
                            if b not in level: level[b] = level[i]+1; nx.append(b)
                    now = nx
                m = max(level.values()) or 1; s.lash[sd+k] = s.V[L]; xs = {i: (s.V[i][0]) for i in nb}; lo, hi = min(xs.values()), max(xs.values())
                for a in q: F.append(a); uv += [(.02+.28*(xs[i]-lo)/(hi-lo), (.012+.080*level[i]/m) if k == '2' else (.100+.040*level[i]/m)) for i in a]
                used += list(v)
        used = np.unique(used); to = {int(a): b for b, a in enumerate(used)}; s.lashdata = (used, [[to[i] for i in q] for q in F], uv)
    def lashmesh(s):
        used, F, uv = s.lashdata; N = np.tile([0, .8, .6], (len(used), 1)); o = mesh('Lash', s.V[used], F, uv, N); s.put(o, 'head', 'Lash'); o.shape_key_add(name='Basis')
        for n, d in s.f.keys.items(): k = o.shape_key_add(name=n); k.value = 0; k.data.foreach_set('co', (s.V+d)[used].astype(np.float32).ravel())
    def eyeballs(s):
        for t, d in (('L', -1), ('R', 1)):
            g = np.unique([q[0] for a in s.f.F[f'helper-{t.lower()}-eye'] for q in a]); V = s.V[g]; c = (V.max(0)+V.min(0))/2; r = (V.max(0)-V.min(0))[[0, 2]].mean()/2; s.J['eye'+t] = tuple(map(float, c)); vs, fs, uv, no = [], [], [], []; n, m = 26, 15
            for j in range(m+1):
                th = math.radians(100)*(j/m)**1.0
                for i in range(n): a = i/n*math.tau; dr = np.array([math.sin(th)*math.cos(a), math.cos(th), math.sin(th)*math.sin(a)]); b = 1+.035*math.exp(-(th/.42)**2); vs.append(c+dr*r*b); no.append(dr); uv.append((dr[0], dr[2]))
            for j in range(m):
                for i in range(n): a, b = j*n+i, j*n+(i+1) % n; fs.append((a, b, b+n, a+n) if j else (a, b+n, a+n))
            U = s.place('eye', (np.array(uv)*[1, 1]*.98+1)/2); o = mesh('Eyes', vs, fs, np.array([U[i] for f in fs for i in f]), no); g_ = o.vertex_groups.new(name='eye'+t); g_.add(list(range(len(vs))), 1, 'REPLACE'); s.parts.setdefault('Eyes', []).append(o); s.R = r
            s.kit([hull((tuple(c+np.array([.0021, r*1.045, .0027])), (.00085, .0004, .00085)), seg=8)], 'ffffff', 'head')
        for n in ('helper-upper-teeth', 'helper-lower-teeth'):
            q = [[c[0] for c in a] for a in s.f.F[n]]; v = np.unique([i for a in q for i in a]); to = {int(a): b for b, a in enumerate(v)}; P, N = s.V[v], None; uv = np.tile([.90, .60], (sum(len(a) for a in q), 1)); o = mesh('t', P+[0, .0015, 0], [[to[i] for i in a] for a in q]); s.colour(o, 'e6dccd'); s.put(o, 'head', 'Kit'); 
    def colour(s, o, c, f=None):
        a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); b = col(c)
        for l in o.data.loops: k = f(o.data.vertices[l.vertex_index].co) if f else 1; a.data[l.index].color = (*(x*k for x in b), 1)
        o.data.color_attributes.active_color = a
    def kit(s, obs, c, kind, voxel=0, relax=3, keep=1, f=None, into='Kit'):
        sel(obs); bpy.ops.object.join() if len(obs) > 1 else None; o = bpy.context.object
        if voxel:
            o.data.remesh_voxel_size = voxel; bpy.ops.object.voxel_remesh(); m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = relax; bpy.ops.object.modifier_apply(modifier='s')
            if keep < 1: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = keep; bpy.ops.object.modifier_apply(modifier='d')
        o.data.shade_smooth(); s.colour(o, c, f); return s.put(o, kind, into)
    def at(s, x, z, out=0): h = s.tree.ray_cast(Vector((x, .4, z)), Vector((0, -1, 0)))[0]; return Vector((x, (h.y if h else .05)+out, z))
    def studs(s):
        I = np.unique([i for q, u in zip(s.Q, s.U) for i in q if .008 < s.f.uv[u].mean(0)[0] < .155 and .54 < s.f.uv[u].mean(0)[1] < .64])
        for d in (-1, 1): V = s.S[I][s.S[I][:, 0]*d > 0]; low = V[V[:, 2] < V[:, 2].min()+.006]; p = low[np.argmax(low[:, 0]*d+low[:, 1])]; s.kit([hull((tuple(p+[d*.0004, .0006, .0012]), .0016), seg=8)], 'b9b4b8', 'head')

    # ---------------------------------------------------------------- hair: strips that carry a picture of strands, over a painted scalp
    def hairpic(s):
        H = 1024; rg = np.random.default_rng(8); img = np.zeros((H, H, 3)); al = np.zeros((H, H)); X = np.arange(H); v = (np.arange(H)+.5)/H; y0 = int(.15*H); n = 5; wd = H/n
        for k in range(n):
            a0 = k*wd; m = [70, 62, 52, 40, 11][k]; order = np.argsort(rg.random(m))
            for j in range(m):
                c = (j+.5)/m; t = np.clip((v-.15)/.85, 0, 1); ph = rg.uniform(0, 6.3); spread_ = 1-.30*W((t-.55)/.45)*rg.uniform(.2, 1); x = a0+wd*(.5+(c-.5)*.86*spread_+.020*np.sin(ph+t*rg.uniform(4, 9))*t+.012*np.sin(ph*2+t*17)*t); last = rg.uniform(.74, 1.0) if k < 4 else rg.uniform(.6, 1); w = rg.uniform(.8, 2.1)*(1-.65*W((t-last+.35)/.35)); tone = rg.uniform(.60, 1.45)*(1 if rg.random() > .12 else 1.35); warm = rg.uniform(-.06, .10)
                x0 = int(a0); x1 = int(a0+wd); D = np.abs(X[None, x0:x1]-x[:, None]); g = np.clip(1.25-D/np.maximum(w, .35)[:, None], 0, 1)*(t < last)[:, None]*(1 if k < 4 else .9); g *= W((v-.15-rg.uniform(0, .012))/.014)[:, None]; c0 = hexa('2b1c15')*tone; c1 = hexa('5a3d2c')*tone; q = W((t-.25)/.7)[:, None, None]; cc = c0*(1-q)+c1*q; cc = cc*(1+np.array([warm, 0, -warm]))*(1+.10*np.sin(t*40+ph))[:, None, None]; cc = cc*(1-.25*(D/np.maximum(w, .35)[:, None]).clip(0, 1))[..., None]; R = slice(x0, x1); img[:, R] = img[:, R]*(1-g[..., None])+cc*g[..., None]; al[:, R] = 1-(1-al[:, R])*(1-g)
        # lashes: upper row, lower row
        for (a, b, m, w0) in ((.012, .092, 74, 1.9), (.100, .140, 46, 1.1)):
            for j in range(m):
                u = (.02+.28*(j+rg.random())/m)*H; L = (b-a)*H*rg.uniform(.65, 1); lean = rg.uniform(-.35, .35)
                for r in range(int(a*H), int(a*H+L)):
                    t = (r-a*H)/L; x = u+lean*L*t*t; q = w0*(1-t*.85); g = np.clip(1.2-np.abs(X-x)/max(q, .4), 0, 1)*(1-t*.4); al[r] = np.maximum(al[r], g); img[r] = np.where(g[:, None] > .02, hexa('120b09'), img[r])
            r = int(a*H); al[r-3:r+2, int(.02*H):int(.30*H)] = .9; img[r-3:r+2, int(.02*H):int(.30*H)] = hexa('120b09')
        bg = hexa('33221a'); img = np.where(al[..., None] > .02, img, bg); save('luna_hair', np.dstack([img, al]), 88)
    def strands(s):
        rnd = random.Random(12); L_ = [s.cloth]+[o for o in s.parts['Suit'] if 'Collar' in o.name or 'Arm' in o.name]; cv, cf = [], []
        for o in L_: k = len(cv); cv += [tuple(v.co) for v in o.data.vertices]; cf += [tuple(i+k for i in f.vertices) for f in o.data.polygons]
        cloth = BVHTree.FromPolygons(cv, cf); C = Vector(s.C); PART = -.235; vs, fs, ns, uv = [], [], [], []; cards = []; tone = []
        def skull(d): h = s.skull.ray_cast(C+d*.4, -d)[0]; return h if h else C+d*.085
        def path(sd, along, ph, am, deep, end, r2, tight=0):
            deg = along*150; a = math.radians(41+deg*.95) if deg < 90 else math.radians(126.5+(deg-90)*.72); k = 1 if deg < 90 else 1-.75*(deg-90)/60; s0 = Vector((PART*k*(.55+.45*math.sin(min(a, math.pi/2)))+sd*.006, math.cos(a), math.sin(a))).normalized(); b = math.radians(64+deg*(180-64)/150); e1 = Vector((sd*math.sin(b), math.cos(b), -.30-.10*along)).normalized(); P = []
            high = .0035+.0110*(1-deep)
            for j in range(10):
                t = j/9; d = s0.slerp(e1, t*.55+smooth(t)*.45); az = math.degrees(math.atan2(abs(d.x), d.y)); ear = .0100*math.exp(-((az-84)/22)**2)*smooth((.30-d.z)/.35); rise = high*math.sin(min(1.57, .25+t*2.2)); P.append([skull(d)+d*(.0012+rise+ear+am*.0016*t*math.sin(ph-(1-t)*5)), d])
            flick = r2.uniform(-1.3, 1.0); q0 = P[-1][0]; lead = along < .36; f = along/.36 if lead else (along-.36)/.64; out = Vector((q0.x, q0.y-.0, 0)).normalized(); goal = Vector((sd*(.066+.056*f+r2.uniform(-.014, .014)), .085-.030*f, end)) if lead else Vector((sd*(.100*(1-f)**1.0+.002), -.070-.035*f, end-.020)); side = Vector((-out.y, out.x, 0)); N = 13
            for j in range(1, N+1):
                t = j/N; h = Vector((q0.x+(goal.x-q0.x)*smooth(t*1.05), q0.y+(goal.y-q0.y)*smooth(t*1.1), q0.z+(goal.z-q0.z)*t)); wv = am*(.001+.0250*t**1.05); tw = ph+t*8.6; h += out*((.018+.006*lead)*math.sin(t*2.7)*(1-deep*.5)+wv*math.sin(tw))+side*wv*1.1*math.cos(tw)
                if t > .66: h += (out*.016*flick+Vector((-sd*.010, 0, 0)))*((t-.66)/.34)**2
                nz = s.J['neck'][2]; r_ = math.hypot(h.x, h.y-s.J['neck'][1]+.004); over = (.082+.010*(1-deep))*smooth((.062-abs(h.z-nz+.004))/.03)
                if not lead and h.y < s.J['neck'][1]-.01 and 0 < r_ < over: h = Vector((h.x*over/r_, s.J['neck'][1]-.004+(h.y-s.J['neck'][1]+.004)*over/r_, h.z))      # outside the collar, not between it and the neck
                hit = cloth.find_nearest(h, .3) if h.z < 1.34 else (None,); need = .004+.017*(1-deep)
                if hit[0]:
                    o_ = (h-hit[0]).dot(hit[1]); h = h+hit[1]*(need-o_) if o_ < need else h
                f_ = s.tree.find_nearest(h, .05)
                if f_[0] and (h-f_[0]).dot(f_[1]) < .003+.006*(1-deep): h = h+f_[1]*(.003+.006*(1-deep)-(h-f_[0]).dot(f_[1]))
                P.append([h, out])
            for _ in range(2): P = P[:1]+[[(P[i-1][0]+P[i][0]*2+P[i+1][0])/4, P[i][1]] for i in range(1, len(P)-1)]+P[-1:]
            for i in range(10, len(P)):
                hit = cloth.find_nearest(P[i][0], .05); near = smooth((.05-hit[3])/.04) if hit[0] else 0; P[i][1] = (out*(1-near)+hit[1]*near).normalized() if near else out
            return P
        def card(P, width, k, flip, twist, ph, dark):
            n = len(P); b0 = len(vs); L = [0]; tone.extend([dark]*(2*n))
            for i in range(1, n): L.append(L[-1]+(P[i][0]-P[i-1][0]).length)
            for i, (q, o) in enumerate(P):
                t = (P[min(n-1, i+1)][0]-P[max(0, i-1)][0]).normalized(); side = t.cross(o).normalized(); u = L[i]/L[-1]; a = twist*math.sin(ph+u*5)*min(1, u*3); side = side*math.cos(a)+o*math.sin(a); w = width*(.62+.38*min(1, u*4))*(1-.35*smooth((u-.8)/.2))
                for e in (-1, 1): vs.append(q+side*e*w*.5); ns.append((o+side*e*.55+Vector((0, 0, .12))).normalized()); uv.append((((k+.5)+(.485*e*(-1 if flip else 1)))/5, .155+.84*u))
            for i in range(n-1): k_ = b0+i*2; fs.append((k_, k_+1, k_+3, k_+2))
        n = 0
        def lot(M, deep, widths, kinds, am_, end_, twist, seed, lo=0, hi=.999):
            r2 = random.Random(seed)
            for i in range(M): sd = 1 if i % 2 else -1; al = lo+(hi-lo)*min(1, max(0, (i//2+r2.random())/(M//2))); dp = max(0, min(1, deep+r2.uniform(-.12, .12))); cards.append((path(sd, al, al*9+sd+r2.uniform(-.6, .6), r2.uniform(.75, 1.3)*am_, dp, (1.108 if al < .36 else 1.062)+end_+r2.uniform(-.025, .030), r2), r2.uniform(*widths), r2.choice(kinds), r2.random() < .5, r2.uniform(-twist, twist), r2.uniform(0, 6), .16 if deep > 1 else 1-.62*dp))      # what lies further in is darker

        lot(64, .95, (.026, .034), (0, 1), .8, .0, .15, 1); lot(96, .72, (.020, .030), (0, 1, 2), 1, .0, .35, 2); lot(92, .40, (.016, .027), (0, 1, 2, 3), 1.1, .005, .45, 3); lot(90, .10, (.011, .022), (1, 2, 3), 1.2, -.005, .55, 4); lot(34, -.15, (.010, .018), (4,), 1.5, .01, .7, 5); lot(34, 1.15, (.040, .052), (0,), .3, .02, .05, 6, .36); lot(44, 1.35, (.046, .058), (0,), .1, .03, .02, 8, .45, 1); lot(28, .55, (.007, .013), (4, 3), 1.2, .01, .3, 7, 0, .12); lot(46, .62, (.040, .052), (0, 1), .25, .02, .05, 9, .60, 1)      # the last: a closed layer over the nape and the collar
        J = s.J; ny = J['neck'][1]; astray = lambda P, dark: any(abs(q.x) < .064 and q.y > ny+(-.030 if dark > .2 else .014) and J['neck'][2]-.03 < q.z < J['eyeR'][2]-.045 for q, _ in P)      # no lock across the throat
        cards = [c for c in cards if not astray(c[0], c[-1])]
        for c in cards: card(*c)
        o = mesh('Hair', vs, fs, np.array([uv[i] for f in fs for i in f]), ns); a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, q in enumerate(tone): a.data[i].color = (q, q, q, 1)
        o.data.color_attributes.active_color = a; s.put(o, 'hair', 'Hair'); print('HAIR', len(cards), 'strips', len(fs)*2, 'triangles')

    # ---------------------------------------------------------------- the suit
    def solid(s, hs, voxel, n=6): sel(hs); bpy.ops.object.join() if len(hs) > 1 else None; o = bpy.context.object; o.data.remesh_voxel_size = voxel; bpy.ops.object.voxel_remesh(); m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = n; bpy.ops.object.modifier_apply(modifier='s'); o.data.shade_smooth(); return o
    def swell(s, want, grow, name='b'):      # part of the body, `grow` metres larger
        F = [q for q, c in zip(s.Q, s.mid) if want(q, c)]; u = np.unique([i for q in F for i in q]); to = {int(a): b for b, a in enumerate(u)}; g = np.array([grow(s.S[i]) for i in u]); o = mesh(name, s.S[u]+s.N[u]*g[:, None], [[to[i] for i in q] for q in F]); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary]); bm.to_mesh(o.data); bm.free(); return o
    def fall(s, o, inner, hold, loose, frames=50, stiff=.10):
        g = o.vertex_groups.new(name='pin')
        for v in o.data.vertices:
            w = hold(v.co)
            if w > .01: g.add([v.index], min(1, w), 'REPLACE')
        sc = bpy.context.scene; inner.modifiers.new('c', 'COLLISION'); inner.collision.thickness_outer = .0025; inner.collision.cloth_friction = 12; sel([o]); m = o.modifiers.new('cloth', 'CLOTH'); q = m.settings; q.quality = 8; q.mass = .22; q.tension_stiffness = q.compression_stiffness = 20; q.shear_stiffness = 6; q.bending_stiffness = stiff; q.air_damping = 2.5; q.vertex_group_mass = 'pin'; q.pin_stiffness = 1.5; q.shrink_min = q.shrink_max = -loose; q.effector_weights.gravity = .9; e = m.collision_settings; e.distance_min = .002; e.use_self_collision = True; e.self_distance_min = .002; e.collision_quality = 3; sc.use_gravity = True; sc.gravity = (0, 0, -9.81); m.point_cache.frame_start, m.point_cache.frame_end = 1, frames; sc.frame_end = frames
        for f in range(1, frames+1): sc.frame_set(f)
        bpy.ops.object.modifier_apply(modifier='cloth'); bpy.data.objects.remove(inner); o.vertex_groups.clear(); sc.frame_set(1); m = o.modifiers.new('s', 'SMOOTH'); m.factor = .4; m.iterations = 2; bpy.ops.object.modifier_apply(modifier='s'); return o
    def sew(s):
        J = s.J; waist = J['hip'][2]+.135; s.waist = waist; nz = J['neck'][2]; az = J['an'][2]; near = lambda v, w: max(0, 1-abs(v)/w); vx = .0052
        trunk = lambda q, c: s.armw[q].mean() < .72 and az-.005 < c[2] < nz+.012 and not (abs(c[0]) > .17 and c[2] < J['sh'][2]-.06)
        g = lambda p: .013+.006*smooth((J['kn'][2]+.12-p[2])/.2)-.0065*smooth((p[2]-J['sh'][2]+.03)/.05)+(.006 if abs(p[2]-waist-.05) < .05 else 0)
        o = s.solid([s.swell(trunk, g)], vx, 10)
        for v in o.data.vertices: k = math.exp(-((v.co.z-waist)/.014)**2); v.co.x *= 1-.085*k; v.co.y *= 1-.085*k
        s.fall(o, s.solid([s.swell(trunk, lambda p: -.001)], .010, 4), lambda c: max(near(c.z-waist, .016)*.95, smooth((c.z-nz+.012)/.012), near(c.z-az-.022, .012)*.9, smooth((az+.018-c.z)/.01), smooth((abs(c.x)-J['sh'][0]+.016)/.014) if c.z > J['sh'][2]-.08 else 0), .070); o.name = 'Trunk'; out = [o]
        a, e, w = (np.array(J[n]) for n in ('sh', 'el', 'wr')); L1 = np.linalg.norm(e-a); ax = (e-a)/L1; fx = (w-e)/np.linalg.norm(w-e); L2 = np.linalg.norm(w-e)
        for d in (-1, 1):
            m = np.array([d, 1, 1]); arm = lambda q, c: s.armw[q].mean() > .22 and c[0]*d > 0 and s.handw[q].mean() < .6; al = lambda p: (np.array(p)*m-a)@ax; fo = lambda p: (np.array(p)*m-e)@fx
            o = s.solid([s.swell(arm, lambda p: .0035+.0065*smooth((al(p)-.005)/.07)+.003*smooth(fo(p)/.1))], vx*.92, 8); s.fall(o, s.solid([s.swell(arm, lambda p: -.001)], .009, 3), lambda c: max(smooth((.030-al(c))/.025), smooth((fo(c)-L2+.030)/.012)), .105); o.name = 'Arm'+('R' if d > 0 else 'L'); out.append(o)
        return out
    def lines(s, T):      # what is sewn: height in metres and darkness, seen from the front and from behind, a picture of 1.1 by 1.4 m
        K = 1900; w, h = 1.10, 1.40; nx, ny = int(w*K), int(h*K); x, z = np.meshgrid((np.arange(nx)+.5)/K-w/2, (np.arange(ny)+.5)/K); J = s.J; X = np.abs(x); W_ = s.waist; sz = J['sh'][2]; out = {}
        def seam(d, along, hg, dk, off=(.0045,), gap=.0042):      # d: metres to the line; a groove with a row of stitches beside it
            hg -= .0011*np.exp(-(d/.0009)**2); dk *= 1-.34*np.exp(-(d/.0011)**2); hg += .0007*np.exp(-((np.abs(d)-.0030)/.0026)**2)
            for o in off: st = np.exp(-((d-o)/.00055)**2)*(np.modf(along/gap+100)[0] < .62); hg += .0005*st-.0004*np.exp(-((d-o)/.0008)**2); dk *= 1-.16*st
            return hg, dk
        def cut(d, e): return np.where(e, d, 9.)
        for side in ('f', 'b'):
            hg = np.zeros_like(x); dk = np.ones_like(x); front = side == 'f'
            if front:
                zip_ = z > W_-.20; c = cut(X, zip_ & (z < 1.25)); hg += .0016*W((.0150-c)/.004); hg, dk = seam(cut(np.abs(c-.0135), c < 1), z, hg, dk, (.0,)); teeth = np.exp(-(c/.0030)**4); dk *= 1-.93*teeth; hg += teeth*(-.0010+.0010*(np.modf(z/.0032+100)[0] < .5))      # the front zip under its flaps
                for a, b, c_, d_ in ((.040, sz-.135, .088, sz-.185),):      # slanted zip pockets on the chest
                    t = np.clip(((X-a)*(c_-a)+(z-b)*(d_-b))/((c_-a)**2+(d_-b)**2), 0, 1); q = np.hypot(X-a-t*(c_-a), z-b-t*(d_-b)); hg += .0013*W((.0085-q)/.002); dk *= 1-.28*np.exp(-((q-.0085)/.0009)**2); dk *= 1-.90*np.exp(-(q/.0019)**4); dk *= 1-.16*np.exp(-((q-.0062)/.0006)**2)*(np.modf(t*15)[0] < .6)
                q = np.maximum(np.abs(x+.083)-.0065*0-.0, 0); a, b, c_, d_ = -.052, sz-.108, -.040, sz-.090; t = np.clip(((x-a)*(c_-a)+(z-b)*(d_-b))/((c_-a)**2+(d_-b)**2), 0, 1)*0
                px, pz = -.118, sz-.150; R = np.maximum(np.abs((x-px)*.94+(z-pz)*.34)-.0105, np.abs((z-pz)*.94-(x-px)*.34)-.0) ; hg += 0
                hg, dk = seam(cut(z-(sz-.028-.10*X), (X > .018) & (X < .15)), X, hg, dk)      # the yoke
                hg, dk = seam(cut(X-.118+.10*(z-W_), (z < W_-.030) & (z > W_-.135)), z, hg, dk, (-.005, -.011)); hg, dk = seam(cut(X-.086*1.0-.02*np.sin((z-.4)*5), (z < W_-.14) & (z > .10)), z, hg, dk, (.004, -.004))
                for zz, tt in ((.43, .12),): kx = .082; r = np.maximum(np.abs(X-kx)-.040, np.abs(z-zz)-.062); hg, dk = seam(cut(r, np.abs(r) < .02), X+z, hg, dk, (-.004,)); hg += .0008*W(-r/.003)      # the patch over the knee
            else:
                hg, dk = seam(cut(z-(sz-.045), X < .15), X, hg, dk); hg, dk = seam(cut(x, (z < W_-.02) & (z > W_-.20)), z, hg, dk, (.004, -.004)); hg, dk = seam(cut(X-.088, (z < W_-.15) & (z > .10)), z, hg, dk, (.004, -.004))
                for xx in (.065,): r = np.maximum(np.abs(X-xx)-.035, np.abs(z-W_+.115)-.040); hg, dk = seam(cut(r, np.abs(r) < .02), X+z, hg, dk, (-.004, -.008)); hg += .0009*W(-r/.003)
            band = np.abs(z-W_); hg += .0012*W((.016-band)/.003)+.0009*np.sin(x*math.tau/.0062)*W((.014-band)/.004); hg, dk = seam(np.minimum(np.abs(z-W_-.0165), np.abs(z-W_+.0165)), x, hg, dk, (.0,)); hg, dk = seam(z-J['an'][2]-.030, x, hg, dk, (.004, .009))
            out[side] = (hg, dk)
        return out
    def suit(s):
        f = WORK/'luna_suit.blend' if WORK else None; J = s.J
        if f and f.exists() and not AGAIN:
            with bpy.data.libraries.load(str(f)) as (a, b): b.objects = a.objects
            hi = sorted([o for o in b.objects if o], key=lambda o: o.name); [bpy.context.collection.objects.link(o) for o in hi]
        else:
            hi = s.sew()
            if f: bpy.data.libraries.write(str(f), set(hi))
        hi = {o.name.split('.')[0]: o for o in hi}; s.waist = J['hip'][2]+.135; s.cloth = hi['Trunk']
        for v in s.cloth.data.vertices:      # the ends of the legs are gathered: they stay under their bands
            k = smooth((J['an'][2]+.085-v.co.z)/.03)
            if k > 0: x = math.copysign(J['an'][0], v.co.x); q = Vector((v.co.x-x, v.co.y-J['an'][1]+.003)); r = math.hypot(q.x/.0405, q.y/.0455); f = 1+(1/max(1, r)-1)*k; v.co.x = x+q.x*f; v.co.y = J['an'][1]-.003+q.y*f; v.co.z = max(v.co.z, J['an'][2]+.032)
        s.cloth.data.update(); T = s.T = BVHTree.FromPolygons([tuple(v.co) for v in hi['Trunk'].data.vertices], [tuple(p.vertices) for p in hi['Trunk'].data.polygons]); s.sleeve = {d: BVHTree.FromPolygons([tuple(v.co) for v in hi[n].data.vertices], [tuple(p.vertices) for p in hi[n].data.polygons]) for d, n in ((-1, 'ArmL'), (1, 'ArmR'))}
        g = WORK/'luna_cut.blend' if WORK else None
        if g and g.exists() and not AGAIN and 'bake' not in A_:
            with bpy.data.libraries.load(str(g)) as (a, b): b.objects = a.objects
            low = [o for o in b.objects if o]; [bpy.context.collection.objects.link(o) for o in low]; return s.cutout(hi, low)
        # the collar: a band that turns over and falls into two points; the cuffs
        nz = J['neck'][2]; cy = J['neck'][1]-.004; vs, fs = [], []; n = 44; rows = 9
        for j in range(rows):
            q = j/(rows-1)
            for i in range(n+1):
                a = .20+(math.tau-.40)*i/n; fr = .5+.5*math.cos(a); pt = math.exp(-((min(a, math.tau-a)-.20)/.34)**2); up = .024-.007*fr; fold = .40
                if q < fold: t = q/fold; r = .0525+.0035*t; z = nz-.004+up*t-.020*fr**2
                else: t = (q-fold)/(1-fold); r = .0560+.010*math.sin(t*1.57)+(.007+.029*pt)*t; z = nz-.004+up*(1-.10*t*t)-(.030+.020*pt)*t**1.15-.020*fr**2
                p = Vector((math.sin(a)*r*(1.02+.10*pt*t*(q >= fold)), cy+math.cos(a)*r*1.02, z)); hit = T.find_nearest(p, .2)
                if hit[0] and q >= fold and (p-hit[0]).dot(hit[1]) < .0045: p = p+hit[1]*(.0045-(p-hit[0]).dot(hit[1]))
                vs.append(p)
        fs = [(j*(n+1)+i, j*(n+1)+i+1, (j+1)*(n+1)+i+1, (j+1)*(n+1)+i) for j in range(rows-1) for i in range(n)]; c = mesh('Collar', vs, fs); sel([c]); m = c.modifiers.new('t', 'SOLIDIFY'); m.thickness = .0028; m.offset = 0; m = c.modifiers.new('b', 'SUBSURF'); m.levels = 2; bpy.ops.object.modifier_apply(modifier='t'); bpy.ops.object.modifier_apply(modifier='b'); hi['Collar'] = c; e, w = np.array(J['el']), np.array(J['wr']); fx = (w-e)/np.linalg.norm(w-e)
        for d, n_ in ((-1, 'CuffL'), (1, 'CuffR')):
            m = np.array([d, 1, 1]); a, b = (w-fx*.030)*m, (w+fx*.004)*m; o = s.solid([hull((tuple(a), (.0285, .0300, .006)), (tuple(b), (.0270, .0285, .006)), seg=28)], .0032, 3); o.name = n_; hi[n_] = o
        for d, n_ in ((-1, 'HemL'), (1, 'HemR')): ax, ay, az = J['an']; o = s.solid([hull(((d*ax, ay-.002, az+.022), (.0440, .0495, .007)), ((d*ax, ay-.004, az+.056), (.0450, .0500, .007)), seg=28)], .0036, 4); o.name = n_; hi[n_] = o
        low = []
        for name, want in (('Trunk', 5600), ('ArmL', 1500), ('ArmR', 1500), ('Collar', 620), ('CuffL', 160), ('CuffR', 160), ('HemL', 420), ('HemR', 420)):
            o = hi[name]; l = o.copy(); l.data = o.data.copy(); bpy.context.collection.objects.link(l); sel([l]); t = sum(len(p.vertices)-2 for p in l.data.polygons); m = l.modifiers.new('d', 'DECIMATE'); m.ratio = want/t; bpy.ops.object.modifier_apply(modifier='d'); l.data.shade_smooth(); l.name = 'Low'+name; low.append(l)
        sel(low); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=.003, area_weight=0, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
        s.bake([(hi[l.name[3:].split('.')[0]], l) for l in low])
        if g: bpy.data.libraries.write(str(g), set(low))
        s.cutout(hi, low)
    def cutout(s, hi, low):
        for l in low: n = l.name[3:].split('.')[0]; s.put(l, 'suit' if n == 'Trunk' else 'spine' if n == 'Collar' else 'leg' if n[0] == 'H' else 'arm', 'Suit')
        for o in hi.values():
            if o is not s.cloth: bpy.data.objects.remove(o)
        s.cloth.hide_render = True
    def bake(s, pairs, H=2048):
        L = s.lines(None); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; im = lambda n, a: (lambda i: (setattr(i.colorspace_settings, 'name', 'Non-Color'), i.pixels.foreach_set(np.dstack([a]*3+[np.ones_like(a)]).astype(np.float32).ravel()), i)[2])(bpy.data.images.new(n, a.shape[1], a.shape[0], float_buffer=True)); m = bpy.data.materials.new('hi'); m.use_nodes = True; t = m.node_tree; nd = lambda k, **q: (lambda x: ([setattr(x, a, b) for a, b in q.items()], x)[1])(t.nodes.new(k)); ln = t.links.new; bs = t.nodes['Principled BSDF']; geo = nd('ShaderNodeNewGeometry'); sp = nd('ShaderNodeSeparateXYZ'); ln(geo.outputs['Position'], sp.inputs[0]); nn = nd('ShaderNodeSeparateXYZ'); ln(geo.outputs['True Normal'], nn.inputs[0]); mp = nd('ShaderNodeMapping'); mp.inputs['Location'].default_value = (.5, 0, 0); mp.inputs['Scale'].default_value = (1/1.10, 1/1.40, 1); cb = nd('ShaderNodeCombineXYZ'); ln(sp.outputs['X'], cb.inputs['X']); ln(sp.outputs['Z'], cb.inputs['Y']); ln(cb.outputs[0], mp.inputs[0]); st = nd('ShaderNodeMapRange'); st.inputs['From Min'].default_value = -.15; st.inputs['From Max'].default_value = .15; ln(nn.outputs['Y'], st.inputs['Value']); tex = {}
        def both(k):
            a = nd('ShaderNodeTexImage', image=im('f'+str(k), L['f'][k])); b = nd('ShaderNodeTexImage', image=im('b'+str(k), L['b'][k])); ln(mp.outputs[0], a.inputs[0]); ln(mp.outputs[0], b.inputs[0]); x = nd('ShaderNodeMix', data_type='FLOAT'); ln(st.outputs[0], x.inputs[0]); ln(b.outputs[0], x.inputs[2]); ln(a.outputs[0], x.inputs[3]); return x.outputs[0]
        hg, dk = both(0), both(1); wv = nd('ShaderNodeTexNoise'); wv.inputs['Scale'].default_value = 420; wv.inputs['Detail'].default_value = 3; ln(geo.outputs['Position'], wv.inputs['Vector']); ad = nd('ShaderNodeMath', operation='MULTIPLY_ADD'); ln(wv.outputs[0], ad.inputs[0]); ad.inputs[1].default_value = .00045; sw = nd('ShaderNodeValue'); mu = nd('ShaderNodeMath', operation='MULTIPLY'); ln(hg, mu.inputs[0]); ln(sw.outputs[0], mu.inputs[1]); ln(mu.outputs[0], ad.inputs[2]); bp = nd('ShaderNodeBump'); bp.inputs['Distance'].default_value = 1; bp.inputs['Strength'].default_value = 1; ln(ad.outputs[0], bp.inputs['Height']); ln(bp.outputs[0], bs.inputs['Normal']); mx = nd('ShaderNodeMix', data_type='FLOAT'); ln(sw.outputs[0], mx.inputs[0]); mx.inputs[2].default_value = 1; ln(dk, mx.inputs[3]); em = nd('ShaderNodeEmission'); ln(mx.outputs[0], em.inputs[0]); outn = t.nodes['Material Output']
        lo = bpy.data.materials.new('lo'); lo.use_nodes = True; tn = lo.node_tree.nodes.new('ShaderNodeTexImage'); lo.node_tree.nodes.active = tn; got = {}; B = sc.render.bake; B.use_selected_to_active = True; B.cage_extrusion = .006; B.max_ray_distance = .014; B.margin = 8; B.use_clear = False
        w = bpy.data.worlds.get('w') or bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .06
        for h, l in pairs: h.data.materials.clear(); h.data.materials.append(m); l.data.materials.clear(); l.data.materials.append(lo); h.hide_render = False
        everything = [o for p in pairs for o in p]
        for kind, fill, smp in (('NORMAL', (.5, .5, 1, 1), 8), ('AO', (1, 1, 1, 1), 64), ('EMIT', (1, 1, 1, 1), 4)):
            i = bpy.data.images.new(kind, H, H, float_buffer=True); i.colorspace_settings.name = 'Non-Color'; i.pixels.foreach_set(np.tile(np.array(fill, np.float32), H*H)); tn.image = i; sc.cycles.samples = smp
            if kind == 'EMIT': ln(em.outputs[0], outn.inputs[0])
            for h, l in pairs:
                n = l.name[3:].split('.')[0]; sw.outputs[0].default_value = 1 if n == 'Trunk' else 0
                for o in everything: o.hide_render = o not in (h, l)
                bpy.ops.object.select_all(action='DESELECT'); h.select_set(True); l.select_set(True); bpy.context.view_layer.objects.active = l; bpy.ops.object.bake(type=kind)
            a = np.empty(H*H*4, np.float32); i.pixels.foreach_get(a); got[kind] = a.reshape(H, H, 4)[:, :, :3]
        for o in everything: o.hide_render = False
        B.use_selected_to_active = False; B.use_clear = True
        N = got['NORMAL']; yy, xx = np.mgrid[0:H, 0:H]; cloth = 1+.018*np.sin(xx*2.1)*np.sin(yy*2.1); rg = np.random.default_rng(1); soft = rg.random((H//64+2, H//64+2)); k = np.arange(H)/64; i0 = k.astype(int); f = W(k-i0); soft = (soft[i0][:, i0]*(1-f)[:, None]+soft[i0+1][:, i0]*f[:, None])*(1-f)+(soft[i0][:, i0+1]*(1-f)[:, None]+soft[i0+1][:, i0+1]*f[:, None])*f
        c = hexa('1c3890')[None, None]*(got['EMIT'][:, :, :1]*(1-.62*(1-got['AO'][:, :, :1])*np.array([1.05, 1, .85]))*(cloth*(.96+.08*soft)+.012*rg.standard_normal((H, H)))[..., None]); save('luna_suit', np.clip(c, 0, 1), 84); save('luna_fold', N, 84); [(PIC/f'luna_{n}.webp').unlink() for n in ('suit', 'fold')]      # the smaller ones do
    def fittings(s):      # the boots, the pull of the zip
        J = s.J; ax, ay, az = J['an']
        for d in (-1, 1):
            x = d*ax; t = lambda a, b, c: (x+d*a, ay+b, c); leather = lambda c: 1+.25*noise.noise(c*90)
            s.kit([hull((t(0, -.030, .046), (.030, .032, .036)), (t(0, -.006, .105), (.037, .041, .012)), (t(.002, .030, .066), (.031, .030, .026))), hull((t(0, -.030, .040), (.030, .030, .028)), (t(.003, .045, .047), (.033, .032, .030)), (t(.006, .100, .034), (.037, .036, .021)))], '191a1d', 'leg', .0040, 4, .17, leather)
            s.kit([hull((t(0, -.030, .011), (.0305, .031, .010)), (t(.003, .03, .010), (.0315, .035, .010)), (t(.006, .099, .010), (.0368, .0365, .010)))], '0b0b0c', 'leg', .0045, 1, .15); s.kit([hull((t(0, -.040, .016), (.032, .026, .016)), seg=14)], '0b0b0c', 'leg')
            for i in range(5): z = .060+.011*i; y = .052-.0105*i; s.kit([strip([[(t(.003+q*.016, y+.0175-abs(q)*.008, z+.006+.003*q*(-1)**i), .0013) for q in (-1, -.5, 0, .5, 1)]], 5)], '34353a', 'leg')
        y = s.T.ray_cast(Vector((0, .4, J['neck'][2]-.040)), Vector((0, -1, 0)))[0].y; z = J['neck'][2]-.040; s.kit([hull(((0, y+.0035, z+.004), (.0030, .0018, .0030)), ((0, y+.0040, z-.012), (.0020, .0010, .0035)), seg=10)], 'aeb2b9', 'spine')
    def patch(s, hit, w, h, box, kind, n=10):
        vs = []; uv = []; fs = []
        for j in range(n+1):
            for i in range(n+1): a, b = i/n*2-1, j/n*2-1; vs.append(hit(a*w/2, b*h/2)); uv.append((box[0]+(box[2]-box[0])*i/n, box[1]+(box[3]-box[1])*j/n))
        V_ = np.array(vs).reshape(n+1, n+1, 3)
        for _ in range(4): Q = V_.copy(); Q[1:-1, 1:-1] = (V_[:-2, 1:-1]+V_[2:, 1:-1]+V_[1:-1, :-2]+V_[1:-1, 2:])/4; Q[:, 1:-1, [0, 2]] = V_[:, 1:-1, [0, 2]]; V_ = Q
        T = [s.T, s.sleeve[-1], s.sleeve[1]]
        for p in V_.reshape(-1, 3):      # nowhere under the cloth
            for _ in range(2):
                for t in T[:1] if kind != 'arm' else T[1:]:
                    q, m, _, _ = t.find_nearest(Vector(p), .03)
                    if q and (Vector(p)-q).dot(m) < .0030: p += np.array(m)*(.0030-(Vector(p)-q).dot(m))
        for j in range(n):
            for i in range(n): k = j*(n+1)+i; fs.append((k, k+1, k+n+2, k+n+1))
        s.put(mesh('Patches', V_.reshape(-1, 3), fs, [uv[i] for f in fs for i in f]), kind, 'Patches')
    def patches(s):
        sz = s.J['sh'][2]; F = lambda x, z: lambda a, b: tuple((s.T.ray_cast(Vector((x-a, .4, z+b)), Vector((0, -1, 0)))[0] or Vector((x-a, .08, z+b)))+Vector((0, .0022, 0)))      # u runs from her right to her left
        def arm(d, z, back=.30):
            a, e = Vector(s.J['sh']), Vector(s.J['el']); c = a.lerp(e, (a.z-z)/(a.z-e.z)); c.x *= d
            def hit(u, v): t = -u/.040*d+back; n = Vector((d*math.cos(t), math.sin(t), 0)); o = Vector((c.x, c.y, c.z+v)); h = s.sleeve[d].ray_cast(o+n*.2, -n)[0]; return tuple((h or o+n*.045)+n*.0020)
            return hit
        q = lambda i, j: (i/4+.004, 1-(j+1)/2+.004, (i+1)/4-.004, 1-j/2-.004)
        s.patch(F(.072, sz-.062), .066, .066, q(0, 0), 'spine'); s.patch(F(.088, sz-.108), .016, .016, (.005, .255, .120, .485), 'spine', 3); s.patch(F(.066, sz-.110), .016, .016, (.130, .255, .245, .485), 'spine', 3)
        s.patch(F(-.074, sz-.048), .062, .056, q(1, 0), 'spine'); s.patch(F(-.076, sz-.096), .066, .033, (.254, .254, .745, .496), 'spine')
        s.patch(arm(1, sz-.085), .056, .056, q(2, 0), 'arm'); s.patch(arm(1, sz-.148), .052, .052, q(3, 0), 'arm'); s.patch(arm(-1, sz-.090), .050, .058, (.754, .004, .996, .496), 'arm')
    def finish(s, name):
        made = []
        for o in list(bpy.data.objects):
            if not any(o in l for l in s.parts.values()): bpy.data.objects.remove(o)
        for n, l in s.parts.items():
            sel(l); bpy.ops.object.join() if len(l) > 1 else None; b = bpy.context.object; b.name = b.data.name = n; b.data.materials.clear(); b.data.materials.append(bpy.data.materials.new(n)); made.append(b)
        J = s.J; bpy.ops.object.armature_add(); a = bpy.context.object; a.name = 'Rig'; bpy.ops.object.mode_set(mode='EDIT'); eb = a.data.edit_bones; eb.remove(eb[0]); hz = J['hip'][2]; nz = J['neck'][2]
        def bone(n, h, t, par=None): x = eb.new(n); x.head, x.tail = h, t; x.parent = eb[par] if par else None
        bone('hips', (0, 0, hz+.015), (0, 0, hz+.11)); bone('spine', (0, 0, hz+.11), (0, 0, nz-.03), 'hips'); bone('head', (0, J['neck'][1]+.014, nz+.035), (0, J['neck'][1]+.014, nz+.24), 'spine')
        for d, t in ((-1, 'L'), (1, 'R')): g = lambda n: (d*J[n][0], J[n][1], J[n][2]); bone('arm'+t, g('sh'), g('el'), 'spine'); bone('fore'+t, g('el'), g('wr'), 'arm'+t); bone('thigh'+t, g('hip'), g('kn'), 'hips'); bone('shin'+t, g('kn'), g('an'), 'thigh'+t); c = Vector(J['eye'+t]); bone('eye'+t, c, c+Vector((0, .02, 0)), 'head')
        bpy.ops.object.mode_set(mode='OBJECT'); all_ = 0
        for b in made: b.parent = a; b.modifiers.new('a', 'ARMATURE').object = a; t = sum(len(f.vertices)-2 for f in b.data.polygons); all_ += t; print('MESH', b.name, t, 'triangles, without bones', sum(1 for v in b.data.vertices if not sum(g.weight for g in v.groups)))
        print('ALL', all_); bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=str(OUT/f'{name}.glb'), use_selection=True, export_yup=True, export_animations=False, export_materials='PLACEHOLDER', export_texcoords=True, export_vertex_color='ACTIVE', export_morph=True, export_morph_normal=True, export_morph_tangent=False)
if __name__ == '__main__':
    import time; t = time.time(); p = Luna()
    for step in (p.lashes, p.skin, p.lashmesh, p.eyeballs, p.studs) if 'face' in A_ else (p.lashes, p.skin, p.lashmesh, p.eyeballs, p.studs, p.suit, p.hairpic, p.strands, p.fittings, p.patches): step(); print('STEP', step.__name__, round(time.time()-t), 's', flush=True)
    p.finish('luna_face' if 'face' in A_ else 'luna')
