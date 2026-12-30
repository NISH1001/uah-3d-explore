"""What the scripts for the lying Saturn V share (build_saturn_tail.py, build_saturn_first.py): the measures, a kit for round and straight shapes, soft shadows and the way out as a file.
x runs along the hall, y up from its floor, z across it, metres. A material's name is what the hall's shader needs to know: kind, gloss, metal, ribs."""
import bpy, math, sys, random
import numpy as np
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent; QUICK = 'quick' in sys.argv; TAU = math.tau
AX = (8.5, 15.7); PLATE = 132.9; GIMBAL = PLATE+.02; RING = 4.623
MATT, PAINT, METAL, DULL, WORN, SHINGLE, SHIELD, STEEL = '0,25,0,0', '19,120,0,0', '1,150,255,0', '1,60,150,0', '17,125,205,0', '16,70,120,0', '18,40,0,0', '1,120,190,0'
def TUBES(n): return f'7,110,170,{n}'
def rgb(h): return np.array([(h >> 16 & 255)/255, (h >> 8 & 255)/255, (h & 255)/255])

class Kit:
    """Collects corners and faces; a face keeps its own colour, material and place on the sheet, so that round things stay smooth across a change of colour."""
    def __init__(s): s.v, s.f, s.c, s.m, s.uv, s.mats, s.M = [], [], [], [], [], [], np.eye(4)
    def put(s, P): b = len(s.v); s.v += [tuple(np.round((s.M[:3, :3]@np.asarray(p, float)+s.M[:3, 3])*2048)/2048) for p in P]; return b      # to half a millimetre: smaller files
    def face(s, idx, col, mat, uv=None):
        if mat not in s.mats: s.mats.append(mat)
        s.f.append(tuple(idx)); s.c.append(rgb(col)); s.m.append(s.mats.index(mat)); s.uv.append(uv or [(0, 0)]*len(idx))
    def at(s, M, f): old = s.M; s.M = old@M; f(); s.M = old
    # turned round the x axis: rings (x, radius, colour, material of the piece that ends there); a colour may be a rule (part of the round)
    def lathe(s, R, seg=48, a0=0., a1=TAU, col=0xffffff, mat=STEEL, axis=None):
        shut = abs(a1-a0-TAU) < 1e-6; n = seg if shut else seg+1; A = [a0+(a1-a0)*i/seg for i in range(n)]
        b = s.put([(r[0], r[1]*math.cos(a), r[1]*math.sin(a)) for r in R for a in A]); L = [0]
        for i in range(1, len(R)): L.append(L[-1]+math.hypot(R[i][0]-R[i-1][0], R[i][1]-R[i-1][1]))
        for i in range(1, len(R)):
            c, m = (R[i][2] if len(R[i]) > 2 and R[i][2] is not None else col), (R[i][3] if len(R[i]) > 3 else mat); v0, v1 = L[i-1]/L[-1], L[i]/L[-1]
            for j in range(seg):
                k = (j+1) % n; q = [b+(i-1)*n+j, b+(i-1)*n+k, b+i*n+k, b+i*n+j]; u0, u1 = j/seg, (j+1)/seg; uv = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
                if R[i-1][1] < 1e-4: q, uv = q[1:], uv[1:]
                elif R[i][1] < 1e-4: q, uv = q[:3], uv[:3]
                s.face(q, c((j+.5)/seg) if callable(c) else c, m, uv)
    # a pipe along a line of points, bent smoothly; r may be a rule (part of the way)
    def pipe(s, P, r, col, mat=METAL, seg=8, soft=5, caps=True, bands=0, band=0x8d8a84):
        P = [np.array(p, float) for p in P]; Q = []
        if len(P) == 2 or not soft: Q = P
        else:
            E = [P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]
            for i in range(1, len(E)-2):
                for t in np.linspace(0, 1, soft, endpoint=False): a, b_, c, d = E[i-1:i+3]; Q.append(.5*((2*b_)+(-a+c)*t+(2*a-5*b_+4*c-d)*t*t+(-a+3*b_-3*c+d)*t**3))
            Q.append(P[-1])
        n = len(Q); T = [Q[min(n-1, i+1)]-Q[max(0, i-1)] for i in range(n)]; T = [t/(np.linalg.norm(t)+1e-9) for t in T]; u = np.cross(T[0], (0, 1, 0) if abs(T[0][1]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u); X = []
        for i in range(n): u = u-T[i]*u.dot(T[i]); u /= np.linalg.norm(u)+1e-9; w = np.cross(T[i], u); q = r(i/(n-1)) if callable(r) else r; X += [Q[i]+(u*math.cos(TAU*j/seg)+w*math.sin(TAU*j/seg))*q for j in range(seg)]
        b = s.put(X)
        for i in range(n-1):
            for j in range(seg): k = (j+1) % seg; s.face([b+i*seg+j, b+i*seg+k, b+(i+1)*seg+k, b+(i+1)*seg+j], col, mat, [(j/seg, i/(n-1)), ((j+1)/seg, i/(n-1)), ((j+1)/seg, (i+1)/(n-1)), (j/seg, (i+1)/(n-1))])
        if caps: s.face([b+j for j in range(seg)][::-1], col, mat); s.face([b+(n-1)*seg+j for j in range(seg)], col, mat)
        for i in range(bands):
            f = (i+.5)/bands*(n-1); a = int(f); q = (r(f/(n-1)) if callable(r) else r); p = Q[a]+(Q[min(n-1, a+1)]-Q[a])*(f-a); s.rod(p-T[a]*.018, p+T[a]*.018, q+.014, band, mat, seg)
    def rod(s, a, b, r, col, mat=METAL, seg=8, r1=None): s.pipe([a, b], (lambda t: r+(r1-r)*t) if r1 is not None else r, col, mat, seg)
    # a box between two points, w wide and h high, cut into pieces so that it can carry a soft shadow; `up`: where its height points
    def beam(s, a, b, w, h, col, mat=PAINT, up=(0, 1, 0), step=.45, cut=2):
        a, b, up = (np.array(q, float) for q in (a, b, up)); d = b-a; l = np.linalg.norm(d); d /= l; x = np.cross(d, up); x /= np.linalg.norm(x); y = np.cross(d, x); n = max(1, round(l/step)); C = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; ring = []
        for i in range(4):
            p, q = np.array(C[i], float), np.array(C[(i+1) % 4], float)
            for t in range(cut): ring.append(p+(q-p)*t/cut)
        k = len(ring); o = s.put([a+d*l*i/n+x*c[0]*w/2+y*c[1]*h/2 for i in range(n+1) for c in ring])
        for i in range(n):
            for j in range(k): e = (j+1) % k; s.face([o+i*k+j, o+i*k+e, o+(i+1)*k+e, o+(i+1)*k+j], col, mat)
        s.face([o+j for j in range(k)][::-1], col, mat); s.face([o+n*k+j for j in range(k)], col, mat)
    def box(s, c, w, h, d, col, mat=PAINT, **o): s.beam((c[0]-w/2, c[1], c[2]), (c[0]+w/2, c[1], c[2]), d, h, col, mat, **o)
    # a beam with flanges, as steel is rolled
    def girder(s, a, b, w, h, col, up=(0, 1, 0), ribs=0, t=.035):
        a, b, u = (np.array(q, float) for q in (a, b, up)); d = b-a; l = np.linalg.norm(d); d /= l; u = u-d*u.dot(d); u /= np.linalg.norm(u); s.beam(a, b, t, h-.01, col, up=u)
        for e in (-1, 1): s.beam(a+u*e*(h-t)/2, b+u*e*(h-t)/2, w, t, col, up=u)
        for i in range(ribs): p = a+d*l*(i+.5)/ribs; s.beam(p-d*.012, p+d*.012, w*.92, h-t*2, col, up=u, cut=1)
    def ball(s, c, r, col, mat=METAL, seg=14): n = seg//2; s.at(shift(*c), lambda: s.lathe([(-math.cos(math.pi*i/n)*r, max(1e-5, math.sin(math.pi*i/n)*r)) for i in range(n+1)], seg, col=col, mat=mat))
    def plate(s, P, t, n, col, mat=PAINT):      # a flat piece of any outline, t thick along n
        n = np.array(n, float); n /= np.linalg.norm(n); P = [np.array(p, float) for p in P]; k = len(P); area = sum(np.cross(P[i]-P[0], P[(i+1) % k]-P[0]) for i in range(k)); P = P if area.dot(n) > 0 else P[::-1]; b = s.put([p+n*t/2 for p in P]+[p-n*t/2 for p in P]); s.face(range(b, b+k), col, mat); s.face(range(b+2*k-1, b+k-1, -1), col, mat)
        for i in range(k): j = (i+1) % k; s.face([b+i, b+k+i, b+k+j, b+j], col, mat)
    # ribs as they are rolled: a flat foot, a slanted side, a flat top; `col`: a rule (part of the round, x)
    def ribs(s, xs, col, R, n=216, h=.055, mat='19,95,0,0'):
        prof = [(0, 0), (.30, 0), (.40, h), (.72, h), (.82, 0)]; A = [(i+f)/n*TAU for i in range(n) for f, _ in prof]; H = [q for i in range(n) for _, q in prof]; k = len(A); b = s.put([(x, (R-.01+q)*math.cos(a), (R-.01+q)*math.sin(a)) for x in xs for a, q in zip(A, H)])
        for i in range(len(xs)-1):
            for j in range(k): e = (j+1) % k; s.face([b+(i+1)*k+j, b+(i+1)*k+e, b+i*k+e, b+i*k+j][::(1 if xs[i+1] > xs[i] else -1)][::-1], col((j+.5)/k, (xs[i]+xs[i+1])/2), mat)
    def make(s, name, angle=38):
        me = bpy.data.meshes.new(name); me.from_pydata(s.v, [], s.f); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        for m in s.mats: me.materials.append(bpy.data.materials.get(m) or bpy.data.materials.new(m))
        me.polygons.foreach_set('material_index', s.m); n = [len(f) for f in s.f]; c = np.repeat(np.array(s.c), n, 0); a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.c_[c, np.ones(len(c))].ravel()); u = me.uv_layers.new(name='UV'); u.data.foreach_set('uv', np.array([q for f in s.uv for q in f], float).ravel())
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle)); me.validate(); print(name, 'triangles', sum(k-2 for k in n), flush=True); return o
def shift(x, y, z): M = np.eye(4); M[:3, 3] = x, y, z; return M
def roll(a): c, q = math.cos(a), math.sin(a); M = np.eye(4); M[1:3, 1:3] = [[c, -q], [q, c]]; return M      # round x: up turns towards z
def pol(x, r, a): return (x, r*math.cos(a), r*math.sin(a))

# ---- soft shadows
def scene():
    global sc
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 4; sc.cycles.use_denoising = False
    if not sc.world: sc.world = bpy.data.worlds.new('w')
def only(*show):
    for o in bpy.data.objects: o.hide_render = o not in show
def soft(o, reach, samples, others=()):
    """How open to the room each corner is, written into the fourth part of its colour; corners of one smooth point share one value."""
    sc.world.light_settings.distance = reach; sc.cycles.samples = samples; only(o, *others); me = o.data; a = me.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = a
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); n = len(me.loops); v = np.zeros(n*4); me.color_attributes['ao'].data.foreach_get('color', v); v = v.reshape(-1, 4)[:, 0]
    i = np.zeros(n, int); me.loops.foreach_get('vertex_index', i); N = np.zeros(n*3); me.corner_normals.foreach_get('vector', N); key = np.c_[i, np.round(N.reshape(-1, 3)*20).astype(int)]; _, w = np.unique(key, axis=0, return_inverse=True); w = w.ravel(); v = (np.bincount(w, v)/np.bincount(w))[w]
    c = np.zeros(n*4); me.color_attributes['Color'].data.foreach_get('color', c); c = c.reshape(-1, 4); c[:, 3] = np.round(np.clip(v, 0, 1)*63)/63; me.color_attributes['Color'].data.foreach_set('color', c.ravel()); me.color_attributes.remove(me.color_attributes['ao']); me.color_attributes.active_color = me.color_attributes['Color']; print(o.name, 'soft shadow', v.mean().round(2), flush=True)
def solid(name, V, F, emit=None):
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); s = nt.nodes.new('ShaderNodeEmission' if emit else 'ShaderNodeBsdfDiffuse'); s.inputs['Color'].default_value = (1, 1, 1, 1)
    if emit: s.inputs['Strength'].default_value = emit
    nt.links.new(s.outputs[0], out.inputs['Surface']); me.materials.append(m); return o
SPP = 12 if QUICK else 64
def fresh(): bpy.ops.wm.read_factory_settings(use_empty=True); scene(); return sc
def save(objects, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects: o.hide_render = False; o.select_set(True)
    (ROOT/'models').mkdir(exist_ok=True); bpy.ops.export_scene.gltf(filepath=str(ROOT/f'models/{name}.glb'), use_selection=True, export_yup=False, export_format='GLB', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_apply=False, export_animations=False)
