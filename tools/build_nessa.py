"""Nessa the cat: a slim ruddy ticked tabby with big ears, sitting, curled up, and on her feet.
  blender -b --factory-startup -P tools/build_nessa.py
Faces +Y in Blender, which is forward (-Z) in the game. The head, tail and right front leg are separate so they can move."""
import bpy, bmesh, math
from pathlib import Path
from mathutils import Vector, noise
OUT = Path(__file__).resolve().parent.parent/'public/models/nessa.glb'
lin = lambda c: c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4
rgb = lambda h: tuple(lin(int(h[i:i+2], 16)/255) for i in (0, 2, 4)); mix = lambda a, b, t: tuple(x+(y-x)*max(0, min(1, t)) for x, y in zip(a, b)); st = lambda a, b, x: (lambda t: t*t*(3-2*t))(max(0, min(1, (x-a)/(b-a))))
RUDDY, DARK, PALE, WHITE, PINK, NOSE = map(rgb, ('8c6844', '35271d', 'cfae86', 'f1e6d8', 'cf9486', 'a8583f'))
bpy.ops.wm.read_factory_settings(use_empty=True)
def ball(c, r, seg=20):
    r = r if isinstance(r, tuple) else (r,)*3; bm = bmesh.new(); vs = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg//2+1, radius=1)['verts']
    for v in vs: v.co = Vector((v.co.x*r[0]+c[0], v.co.y*r[1]+c[1], v.co.z*r[2]+c[2]))
    return bm
def obj(bm, name='p'): m = bpy.data.meshes.new(name); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); return o
def hull(*sph):
    bm = bmesh.new()
    for c, r in sph: t = bpy.data.meshes.new('t'); b = ball(c, r, 14); b.to_mesh(t); b.free(); bm.from_mesh(t)
    g = bmesh.ops.convex_hull(bm, input=bm.verts[:]); keep = {f for f in g['geom'] if isinstance(f, bmesh.types.BMFace)}; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f not in keep], context='FACES'); return obj(bm)
def chain(pts): return [hull(a, b) for a, b in zip(pts, pts[1:])]
def cone(a, b, r0, r1, k=6):
    a, b = Vector(a), Vector(b); d = (b-a).normalized(); x = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); y = d.cross(x); bm = bmesh.new(); R = [[bm.verts.new(c+(x*math.cos(q*2*math.pi/k)+y*math.sin(q*2*math.pi/k))*r) for q in range(k)] for c, r in ((a, r0), (b, r1))]
    for q in range(k): bm.faces.new((R[0][q], R[0][(q+1) % k], R[1][(q+1) % k], R[1][q]))
    return obj(bm)
def fuse(obs, name, voxel, smooth, faces, paint):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name
    if voxel:
        for kind, kw in (('REMESH', dict(mode='VOXEL', voxel_size=voxel)), ('SMOOTH', dict(factor=.5, iterations=smooth))):
            m = o.modifiers.new(kind, kind); [setattr(m, k, v) for k, v in kw.items()]; bpy.ops.object.modifier_apply(modifier=m.name)
        n = len(o.data.polygons)
        if n > faces: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = faces/n; bpy.ops.object.modifier_apply(modifier='d')
    for p in o.data.polygons: p.use_smooth = True
    a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(o.data.vertices): a.data[i].color = (*paint(v.co, v.normal), 1)
    o.data.materials.clear(); o.data.materials.append(MAT); return o
MAT = bpy.data.materials.new('fur'); MAT.use_nodes = True; nt = MAT.node_tree; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Col'; nt.links.new(at.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color']); nt.nodes['Principled BSDF'].inputs['Roughness'].default_value = .95
def tick(c, p, k=.5): n = noise.noise(Vector((p.x*420, p.y*300, p.z*420))); return mix(c, DARK, k*(.22+.5*max(0, n)))
def leg(c, p, z0=.03, z1=.15): return mix(c, DARK, .42*st(.45, .85, math.sin(p.z*2*math.pi/.026))*st(z0, z0+.02, p.z)*(1-st(z1-.03, z1, p.z)))
def sitting(p, n):
    c = RUDDY; back = st(.1, .8, -n.y*.8+n.z*.5)*(1-st(.012, .034, abs(p.x))); c = mix(c, DARK, .7*back)
    if p.y > .06 and abs(p.x) < .06: c = mix(c, PALE, st(.2, .8, n.y)*.85)
    c = mix(c, DARK, .28*st(.6, .95, math.sin((p.y*.7+p.z)*2*math.pi/.047+3*noise.noise(p*14)))*st(.02, .045, abs(p.x)))
    if p.z < .15 and p.y > .06: c = leg(c, p)
    return tick(mix(c, PALE, 1-st(.012, .03, p.z)), p)
P = Vector
torso = [((0, -.075, .085), (.072, .085, .078)), ((0, -.045, .135), (.063, .062, .062)), ((0, 0, .195), (.055, .054, .055)), ((0, .04, .25), (.047, .046, .048)), ((0, .056, .275), (.034, .034, .034)), ((0, .066, .30), .03)]
parts = chain(torso)
for s in (-1, 1): parts += [hull(((s*.052, -.035, .075), (.036, .07, .065)), ((s*.058, .02, .05), (.028, .035, .04))), hull(((s*.062, .0, .016), (.018, .045, .015)), ((s*.06, .055, .014), (.019, .024, .013)))]
parts += chain([((-.028, .052, .215), .027), ((-.03, .075, .13), .0185), ((-.03, .083, .04), .0135), ((-.03, .088, .02), .014)])+[hull(((-.03, .086, .014), (.017, .018, .013)), ((-.03, .102, .012), (.018, .016, .011)))]
fuse(parts, 'Sit', .0045, 10, 9000, sitting)
fuse(chain([((.028, .0, .0), .026), ((.03, .023, -.085), .0185), ((.03, .031, -.175), .0135), ((.03, .036, -.195), .014)])+[hull(((.03, .034, -.201), (.017, .018, .013)), ((.03, .05, -.203), (.018, .016, .011)))], 'Paw', .0035, 5, 2500, lambda p, n: tick(mix(leg(mix(RUDDY, PALE, .3*st(.2, .8, n.y)), P((p.x, p.y, p.z+.215)), .03, .19), PALE, 1-st(-.205, -.185, p.z)), p))
def tail(pts, name):
    L = [0]
    for a, b in zip(pts, pts[1:]): L.append(L[-1]+(P(a)-P(b)).length)
    def paint(p, n):
        k = min(range(len(pts)), key=lambda i: (P(pts[i])-p).length); t = L[k]/L[-1]; return tick(mix(mix(RUDDY, DARK, .5*st(.3, .8, n.z)), DARK, max(st(.78, .86, t), .55*st(.5, .9, math.sin(L[k]*2*math.pi/.045)))), p)
    return fuse(chain([(q, .0165-.007*i/len(pts)) for i, q in enumerate(pts)]), name, .0035, 5, 2400, paint)
tail([(.0+.128*math.sin(a), -.0-.15*math.cos(a)+.0, .02) for a in [i*2.5/24 for i in range(25)]], 'Tail')
# the head, around its own pivot at the top of the neck
hd = [ball((0, .012, .036), (.044, .046, .039)), ball((0, .036, .026), (.036, .03, .027)), ball((0, .06, .018), (.0195, .019, .0145)), ball((0, .057, .008), (.013, .014, .009)), ball((0, .05, .034), (.012, .024, .013)), ball((0, -.004, .012), (.034, .032, .034))]; hd = [obj(b) for b in hd]
for s in (-1, 1):
    hd += [obj(ball((s*.022, .036, .022), (.019, .02, .017)))]
    bm = bmesh.new(); k = 12; tip = P((s*.046, -.002, .112)); ring = [P((s*.0265+math.cos(q*2*math.pi/k)*.0195, .006+math.sin(q*2*math.pi/k)*.013, .052-s*math.cos(q*2*math.pi/k)*.017)) for q in range(k)]; vs = [bm.verts.new(q) for q in ring]; mid_ = [bm.verts.new(q.lerp(tip, .5)+(q-sum(ring, P())/k)*.22) for q in ring]; t_ = bm.verts.new(tip)
    for q in range(k): bm.faces.new((vs[q], vs[(q+1) % k], mid_[(q+1) % k], mid_[q])); bm.faces.new((mid_[q], mid_[(q+1) % k], t_))
    bm.faces.new(vs[::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); hd.append(obj(bm))
def face(p, n):
    x = abs(p.x); c = RUDDY
    if p.z > .066 and x > .012:                            # ears: pink inside, dark rims
        inner = st(.2, .6, n.y); u = max(0, min(1, (p.z-.066)/.05)); cx = .031+.018*u; w = .0135*(1-u)+.002; return mix(mix(RUDDY, DARK, .35+.4*u), PINK, inner*(1-st(w*.6, w, abs(x-cx))))
    if p.z > .046: c = mix(c, DARK, .8*max(st(.0025, .0, abs(x-.0055)), st(.003, .0, abs(x-.0155-.35*max(0, p.z-.06)))))      # the M and the lines over the crown
    if .028 < p.z < .05 and x > .03: c = mix(c, DARK, .65*st(.003, .0, abs(p.z-.036-.25*(x-.034))))                            # line from the corner of the eye
    if .012 < p.z < .028 and x > .03: c = mix(c, DARK, .45*st(.0028, .0, abs(p.z-.021)))
    if p.y > .045 and p.z > .024 and x < .010: c = mix(c, rgb('b5703f'), .7)                                                      # warm bridge of the nose
    ex, ez = x-.0205, p.z-.037; r = math.hypot(ex/.0112, ez/.0098)
    if p.y > .03: c = mix(c, PALE, st(1.75, 1.35, r)*.8); c = mix(c, DARK, st(1.12, .98, r))
    if p.y > .044 and p.z < .025: c = mix(c, WHITE, st(.026, .018, p.z)*st(.03, .02, x))
    if p.z < .008: c = mix(c, WHITE, .8*st(.0, .04, p.y))
    if p.y > .0745 and .0205 < p.z < .0285 and x < .0065: c = NOSE
    if p.y > .062 and x < .0014 and .006 < p.z < .021: c = mix(c, DARK, .7)
    return c if p.y > .05 else tick(c, p, .4)
fuse(hd, 'Head', .0021, 6, 11000, face); head = bpy.data.objects['Head']
ex = []
IRIS, RIM = rgb('a9b84a'), rgb('5d6f2a')
for s in (-1, 1):
    e = obj(ball((s*.0205, .0475, .037), (.0106, .0095, .0096), 40)); ex.append(e)
def eye(p, n): x, z = abs(p.x)-.0208, p.z-.037; r = math.hypot(x, z); return rgb('0a0a08') if (x/.0024)**2+(z/.0066)**2 < 1 else rgb('ffffff') if False else mix(IRIS, RIM, st(.004, .0085, r)) if r < .0088 else rgb('17120c')
fuse(ex, 'Eyes', 0, 0, 0, eye); G = bpy.data.materials.new('eye'); G.use_nodes = True; a2 = G.node_tree.nodes.new('ShaderNodeVertexColor'); a2.layer_name = 'Col'; G.node_tree.links.new(a2.outputs[0], G.node_tree.nodes['Principled BSDF'].inputs['Base Color']); G.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .06; bpy.data.objects['Eyes'].data.materials[0] = G
wh = [cone((s*.012, .068, .017+.003*i), (s*(.072-.004*abs(i)), .06-.006*i, .012+.013*i), .0005, .0002) for s in (-1, 1) for i in (-1, 0, 1, 2)]; fuse(wh, 'Whiskers', 0, 0, 0, lambda p, n: WHITE)
# curled up asleep: a ring of cat, the head laid on the end of it
R_ = .088; arc = [(math.cos(a)*R_, math.sin(a)*R_*.92, a) for a in [(-20+i*13)*math.pi/180 for i in range(20)]]
body = [((x, y, .056+.018*math.sin(math.pi*i/19)), .043+.024*math.sin(math.pi*min(1, i/13))) for i, (x, y, a) in enumerate(arc)]
cu = chain(body)+[hull(((.03, -.06, .035), (.035, .03, .032)), ((.0, -.02, .03), (.045, .04, .028))), hull(((.02, -.10, .03), .018), ((.085, -.085, .022), .015))]
def curled(p, n): r = math.hypot(p.x, p.y); c = mix(RUDDY, DARK, .7*st(.022, .0, abs(r-.093))*st(.3, .9, n.z)); c = mix(c, DARK, .28*st(.6, .95, math.sin(math.atan2(p.y, p.x)*13+3*noise.noise(p*14)))); return tick(mix(c, PALE, .6*st(.05, .02, r)), p)
fuse(cu, 'Curl', .0045, 10, 8000, curled)
tail([(math.cos(a)*(.138-.0008*i), math.sin(a)*(.132-.0008*i), .022) for i, a in enumerate([(230+i*9)*math.pi/180 for i in range(18)])], 'CurlTail')
# up on her feet: a level body, legs in two parts each (drawn once, used on both sides), and the tail held high
def standing(p, n):
    c = mix(RUDDY, DARK, .75*st(.3, .8, n.z)*(1-st(.010, .032, abs(p.x)))); c = mix(c, DARK, .28*st(.6, .95, math.sin((p.y+.25*p.z)*2*math.pi/.047+3*noise.noise(p*14)))*st(.02, .04, abs(p.x))); return tick(mix(c, PALE, .8*max(st(.35, .9, -n.z), st(.5, .9, n.y)*(p.y > .08))), p)
fuse(chain([((0, -.135, .198), (.041, .045, .047)), ((0, -.075, .2), (.045, .055, .05)), ((0, .0, .196), (.044, .06, .047)), ((0, .07, .202), (.044, .05, .052)), ((0, .112, .232), (.034, .034, .038)), ((0, .138, .256), .03)]), 'Walk', .0045, 9, 7000, standing)
def limb(p, n, z): return tick(mix(leg(RUDDY, P((p.x, p.y, p.z+z)), .03, .16), PALE, 1-st(.012, .03, p.z+z)), p)
fuse(chain([((0, 0, .0), (.022, .032, .034)), ((0, .004, -.05), .0175), ((0, -.002, -.088), .0135)]), 'Fore', .0035, 5, 1500, lambda p, n: limb(p, n, .175))
paw = lambda y, z: [hull(((0, y, z+.013), (.0165, .018, .013)), ((0, y+.018, z+.011), (.0175, .016, .011)))]
fuse(chain([((0, 0, 0), .0135), ((0, .003, -.075), .011)])+paw(.006, -.09), 'Fore2', .003, 4, 1500, lambda p, n: limb(p, n, .087))
fuse(chain([((0, 0, .0), (.028, .045, .044)), ((0, .018, -.045), (.022, .03, .03)), ((0, .024, -.085), .016)]), 'Hind', .0035, 5, 1700, lambda p, n: limb(p, n, .19))
fuse(chain([((0, 0, 0), .0155), ((0, -.036, -.045), .012), ((0, -.028, -.09), .0105)])+paw(-.018, -.106), 'Hind2', .003, 4, 1500, lambda p, n: limb(p, n, .103))
tail([(0, -.045*math.sin(min(1, i/9)*math.pi/2)-.014*math.sin(max(0, i-15)/8*math.pi), .0115*i) for i in range(24)], 'TailUp')
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=str(OUT), export_apply=True, export_yup=True, export_vertex_color='MATERIAL')
print('NESSA', {o.name: len(o.data.polygons) for o in bpy.data.objects})
