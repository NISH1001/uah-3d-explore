# The four pressure suits of the museum. Each is sewn a little too large, laid over a slim body and left to fall (Blender's cloth); its creases go into a picture of directions, so that the game needs few triangles.
# Blender -b --factory-startup --python tools/build_suits.py -- public/data [frames] [size of the pictures] [only these, as 013]
# Out come suits_model.bin (places, spots on the pictures, triangles; four suits one after the other), suits_skin.webp (colour with its crevices) and suits_normal.webp (directions in the suit's own measure), both also _small for phones.
import bpy, bmesh, sys, math, json, struct, time
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
args = sys.argv[sys.argv.index('--') + 1:]; out = args[0]; frames = int(args[1]) if len(args) > 1 else 60; size = int(args[2]) if len(args) > 2 else 1024; only = args[3] if len(args) > 3 else '0123'; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.threads_mode = 'FIXED'; sc.render.threads = 4
# places in metres: x to the side, y up, z to the front; [x, y, z, half width, half depth]. Legs and arms: right and left differ, so that no two stand alike.
SUITS = [
  dict(name='silver', torso=[(0, .74, 0, .150, .105), (0, .86, 0, .172, .115), (0, 1.0, 0, .17, .112), (0, 1.14, .004, .174, .118), (0, 1.27, 0, .176, .112), (0, 1.35, -.01, .140, .095), (0, 1.42, -.004, .112, .1)],
       legs=[[(-.075, .8, 0, .092, .1), (-.088, .62, .006, .08, .086), (-.098, .45, .018, .066, .072), (-.1, .28, 0, .06, .066), (-.104, .1, -.01, .05, .054)], [(.075, .8, 0, .092, .1), (.092, .62, .012, .08, .086), (.108, .45, .03, .066, .072), (.112, .28, .008, .06, .066), (.118, .1, -.006, .05, .054)]],
       arms=[[(-.13, 1.325, -.006, .075, .07), (-.205, 1.24, 0, .072, .07), (-.24, 1.1, .008, .062, .064), (-.258, .98, .03, .055, .057), (-.264, .86, .062, .048, .05)], [(.13, 1.325, -.006, .075, .07), (.205, 1.24, 0, .072, .07), (.244, 1.1, .004, .062, .064), (.264, .98, .02, .055, .057), (.274, .86, .046, .048, .05)]], loose=.10, seams=[1.0]),
  dict(name='sand', torso=[(0, .72, 0, .168, .118), (0, .84, 0, .186, .13), (0, .98, .006, .19, .132), (0, 1.12, .01, .186, .134), (0, 1.26, 0, .184, .12), (0, 1.35, -.01, .146, .1), (0, 1.42, -.006, .114, .1)],
       legs=[[(-.085, .8, 0, .108, .114), (-.1, .6, .01, .094, .1), (-.106, .44, .022, .078, .086), (-.11, .27, .002, .068, .074), (-.114, .1, -.008, .054, .058)], [(.085, .8, 0, .108, .114), (.104, .6, .004, .096, .102), (.118, .44, .012, .08, .086), (.128, .27, -.004, .07, .074), (.136, .1, -.012, .054, .058)]],
       arms=[[(-.14, 1.32, -.006, .08, .076), (-.216, 1.22, 0, .076, .074), (-.252, 1.08, .012, .066, .068), (-.272, .95, .04, .058, .06), (-.278, .83, .078, .05, .052)], [(.14, 1.32, -.006, .08, .076), (.222, 1.23, 0, .078, .076), (.262, 1.1, .008, .068, .07), (.286, .98, .03, .06, .062), (.296, .87, .06, .052, .054)]], loose=.10, seams=[.9]),
  dict(name='white', torso=[(0, .74, 0, .2, .15), (0, .86, 0, .216, .158), (0, 1.0, .006, .21, .156), (0, 1.14, .01, .216, .158), (0, 1.27, .002, .212, .142), (0, 1.36, -.008, .17, .118), (0, 1.43, -.006, .122, .108)],
       legs=[[(-.1, .82, 0, .126, .134), (-.112, .62, .008, .116, .122), (-.118, .46, .02, .106, .112), (-.122, .28, .004, .096, .1), (-.126, .1, -.006, .08, .084)], [(.1, .82, 0, .126, .134), (.114, .62, .004, .116, .122), (.122, .46, .012, .106, .112), (.128, .28, -.002, .096, .1), (.134, .1, -.01, .08, .084)]],
       arms=[[(-.155, 1.325, -.006, .098, .092), (-.242, 1.22, 0, .096, .092), (-.274, 1.09, .01, .086, .088), (-.288, .98, .034, .076, .078), (-.29, .89, .062, .064, .066)], [(.155, 1.325, -.006, .098, .092), (.246, 1.22, 0, .096, .092), (.282, 1.09, .012, .086, .088), (.298, .98, .04, .076, .078), (.302, .89, .072, .064, .066)]], loose=.055, seams=[]),
  dict(name='ochre', torso=[(0, .7, 0, .186, .126), (0, .8, 0, .2, .138), (0, .96, .004, .188, .13), (0, 1.1, .008, .186, .136), (0, 1.26, 0, .19, .122), (0, 1.35, -.01, .152, .104), (0, 1.42, -.006, .116, .102)],
       legs=[[(-.09, .78, 0, .114, .12), (-.112, .6, .012, .102, .108), (-.124, .43, .026, .09, .096), (-.126, .26, .002, .084, .088), (-.126, .09, -.01, .058, .062)], [(.09, .78, 0, .114, .12), (.106, .6, .006, .102, .108), (.112, .43, .018, .09, .096), (.12, .26, 0, .084, .088), (.13, .09, -.012, .058, .062)]],
       arms=[[(-.142, 1.32, -.006, .084, .08), (-.218, 1.22, 0, .08, .078), (-.248, 1.08, .012, .07, .072), (-.262, .96, .04, .062, .064), (-.264, .86, .074, .054, .056)], [(.142, 1.32, -.006, .084, .08), (.226, 1.23, 0, .08, .078), (.276, 1.11, .006, .07, .072), (.31, 1.0, .026, .062, .064), (.33, .9, .054, .054, .056)]], loose=.13, seams=[1.0])]
def vn(p, f, s=0):      # smooth noise 0..1 in space
    q = p * f + s * 17.3; i = np.floor(q); g = q - i; g = g * g * (3 - 2 * g); h = lambda a: (lambda v: v - np.floor(v))(np.sin(a @ np.array([127.1, 311.7, 74.7])) * 43758.5453); r = 0
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1): r = r + h(i + np.array([x, y, z])) * (g[:, 0] if x else 1 - g[:, 0]) * (g[:, 1] if y else 1 - g[:, 1]) * (g[:, 2] if z else 1 - g[:, 2])
    return r
PATCH = dict(silver=[(.03, 1.1, .035, .035, .01, .001, None)], sand=[(-.1, 1.29, .035, .012, .003, .002, (70, 58, 44)), (.105, 1.28, .04, .012, .003, .001, None)], white=[(-.112, .6, .062, .075, .03, .014, None), (.118, .59, .062, .085, .012, .011, None), (.125, .545, .032, .035, .006, .017, None), (.09, 1.02, .06, .02, .005, .008, None), (.085, .9, .055, .014, .004, .003, None)],
  ochre=[(-.112, .56, .058, .085, .026, .003, (48, 78, 56)), (.11, .57, .056, .09, .026, .003, (48, 78, 56)), (-.075, 1.28, .018, .035, .005, .003, (48, 78, 56)), (.075, 1.28, .018, .035, .005, .003, (48, 78, 56)), (.05, .87, .05, .02, .005, .003, (44, 58, 44)), (-.12, .27, .05, .06, .02, .012, None)])
def inside(P, p):      # metres to the edge of a patch, positive within; only in front
    x, y, z = P.T; a, b = np.abs(x - p[0]) - p[2] + p[4], np.abs(y - p[1]) - p[3] + p[4]; return np.where(z > .01, p[4] - np.hypot(np.maximum(a, 0), np.maximum(b, 0)) - np.minimum(np.maximum(a, b), 0), -1)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def fine(P, n=8):      # a smooth way through the given places
    P = np.array(P, float); o = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for t in np.arange(n) / n: o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [P[-1]])
def tube(bm, P, k, side):
    P = fine(P); rings = []
    for i, p in enumerate(P):
        t = Vector(P[min(len(P) - 1, i + 1)][:3] - P[max(0, i - 1)][:3]).normalized(); u = (Vector(side) - t * t.dot(Vector(side))).normalized(); v = t.cross(u); c = Vector(p[:3]); rings.append([bm.verts.new(c + u * math.cos(a) * p[3] * k + v * math.sin(a) * p[4] * k) for a in np.arange(24) / 24 * 2 * math.pi])
    for a, b in zip(rings, rings[1:]):
        for i in range(24): bm.faces.new((a[i], a[(i + 1) % 24], b[(i + 1) % 24], b[i]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
def use(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def body(s, k, grain, name):
    bm = bmesh.new(); tube(bm, s['torso'], k, (1, 0, 0))
    for l in s['legs']: tube(bm, l, k, (1, 0, 0))
    for l in s['arms']: tube(bm, l, k, (0, 0, 1))
    m = bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new(name, m); sc.collection.objects.link(o); use(o); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = grain; r.adaptivity = 0; r.use_smooth_shade = True; q = o.modifiers.new('s', 'SMOOTH'); q.factor = .5; q.iterations = 6
    for n in ('r', 's'): bpy.ops.object.modifier_apply(modifier=n)
    return o
BOOTS = dict(silver=(.062, .075, .23, .30), sand=(.06, .072, .15, .26), white=(.082, .09, .15, .29), ochre=(.05, .05, .09, .27))      # half width of the shaft, of the foot, height, length
def boots(s):
    w, f, h, l = BOOTS[s['name']]; bm = bmesh.new(); flat = .026 if s['name'] == 'ochre' else .05
    for k, leg in enumerate(s['legs']):
        x, _, z = leg[-1][:3]; e = -1 if k == 0 else 1; a = e * (.22 + .1 * k); u, v = math.sin(a), math.cos(a); at = lambda d, y, p, q: (x + u * d, y, z + v * d, p, q)
        tube(bm, [at(-.012, h, w, w * 1.08), at(-.012, h * .6, w * .95, w * 1.05), at(-.004, .06, w * .94, w * 1.1), at(0, .012, w * .9, w * 1.1)], 1, (v, 0, -u)); tube(bm, [at(-.085, flat * .9, f * .5, flat * .7), at(-.06, flat, f * .78, flat), at(.0, flat * 1.12, f * .86, flat * 1.15), at(l * .36, flat * .95, f, flat * .95), at(l * .56, flat * .78, f * .9, flat * .76), at(l - .09, flat * .55, f * .4, flat * .5)], 1, (v, 0, -u))
    m = bpy.data.meshes.new('boots'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new('boots', m); sc.collection.objects.link(o); use(o); q = o.modifiers.new('r', 'REMESH'); q.mode = 'VOXEL'; q.voxel_size = .0075; q.use_smooth_shade = True; q = o.modifiers.new('s', 'SMOOTH'); q.factor = .5; q.iterations = 5
    for n in ('r', 's'): bpy.ops.object.modifier_apply(modifier=n)
    P = places(o); P[:, 1] = np.maximum(P[:, 1], .004); o.data.vertices.foreach_set('co', P.astype(np.float32).ravel()); return o
def places(o): a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3).astype(float)
def ends(s): return [(np.array(s['torso'][-1][:3]), np.array([0, 1., 0]))] + [(np.array(l[-1][:3]), (lambda d: d / np.linalg.norm(d))(np.array(l[-1][:3]) - np.array(l[-2][:3]))) for l in s['legs'] + s['arms']]
def sew(s):
    o = body(s, 1.04, .0105, s['name']); P = places(o); far = np.full(len(P), 9.); gone = np.zeros(len(P), bool)
    for c, d in ends(s): r = P - c; t = r @ d; near = np.linalg.norm(r, axis=1) < .17; far = np.minimum(far, np.where(near, np.abs(t + .012), 9)); gone |= near & (t > -.012)
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(gone)[0]], context='VERTS'); bm.to_mesh(o.data); bm.free(); P, far = P[~gone], far[~gone]
    g = o.vertex_groups.new(name='pin'); hold = np.clip(1 - far / .022, 0, 1)
    for y in s['seams']: hold = np.maximum(hold, .75 * np.exp(-((P[:, 1] - y) / .008) ** 2) * (np.abs(P[:, 0]) < .185))
    for i in np.nonzero(hold > .02)[0]: g.add([int(i)], float(hold[i]), 'REPLACE')
    b = body(s, .84, .02, 'body'); b.modifiers.new('c', 'COLLISION'); b.collision.thickness_outer = .004; b.collision.cloth_friction = 14
    use(o); m = o.modifiers.new('cloth', 'CLOTH'); q = m.settings; white = s['name'] == 'white'; q.quality = 7; q.mass = .25; q.tension_stiffness = q.compression_stiffness = 22; q.shear_stiffness = 6; q.bending_stiffness = .9 if white else .16; q.air_damping = 2.5; q.vertex_group_mass = 'pin'; q.pin_stiffness = 1.5; q.shrink_min = q.shrink_max = -s['loose']; q.effector_weights.gravity = .8; e = m.collision_settings; e.distance_min = .003; e.use_self_collision = True; e.self_distance_min = .003; e.collision_quality = 3
    sc.use_gravity = True; sc.gravity = (0, -9.81, 0); m.point_cache.frame_start, m.point_cache.frame_end = 1, frames; sc.frame_end = frames; t = time.time()
    for f in range(1, frames + 1): sc.frame_set(f)
    bpy.ops.object.modifier_apply(modifier='cloth'); Q = places(o); print('SEWN', s['name'], len(Q), 'places', round(time.time() - t), 's, moved', np.round(np.abs(Q - P).max(0), 3), 'broken', int(np.isnan(Q).sum()), flush=True); bpy.data.objects.remove(b); return o
def height(s, P, N):      # what is sewn on: seams, stitches, quilting; in metres off the cloth
    x, y, z = P.T; h = np.zeros(len(P)); front = z > 0; line = lambda d, w=.0022: np.exp(-(d / w) ** 2); n = s['name']; edge = lambda d: .0016 * (ss(-.004, 0, d) - ss(0, .004, d)) + .0009 * line(np.abs(d) - .006, .0016)
    if n == 'white':
        for l in s['legs']: a = fine(l); cx = np.interp(y, a[::-1, 1], a[::-1, 0]); on = (np.sign(x) == np.sign(l[0][0])) & (y < .8); h += np.where(on & (y < .44), .006 * np.abs(np.sin((y - .05) / .072 * math.pi)) ** .6, 0) + np.where(on, edge(x - cx - .06), 0)
        h += np.where(np.abs(x) < .2, edge(y - .985), 0) + edge(np.abs(x) - .195) * (y > .85)
    else:
        for l in s['legs']: a = fine(l); on = (np.sign(x) == np.sign(l[0][0])) & (y < .74); h += np.where(on, edge(z - np.interp(y, a[::-1, 1], a[::-1, 2])), 0)
        h += np.where((np.abs(x) < .2) & (y > .75), edge(np.abs(x) - (.012 if n != 'silver' else .5)) * front, 0) + np.where(np.abs(x) < .19, edge(y - s['seams'][0] - .012), 0)
    if n == 'silver': h += .0011 * line(((y - .4) % .021) - .0105, .003) * ((y > .36) & (y < .5)); h += np.where((np.abs(x) < .17) & front & (y > 1.0) & (y < 1.36), edge((x + .1) * .62 - (y - 1.12) * .78), 0)
    if n == 'ochre': h += .034 * np.exp(-((y - 1.155 + .25 * x * x) / .042) ** 2) * ss(.205, .15, np.abs(x)) * ss(.0, .06, z)      # the padded chest
    for p in PATCH[n]: d = inside(P, p); h += p[5] * ss(0, .006, d) - .0012 * line(d - .007, .0016)
    return h + .00045 * (vn(P, 260) - .5) + .0006 * (vn(P, 90, 3) - .5)
def dye(s, P, cave):      # its colour, 0..255
    x, y, z = P.T; n = s['name']; mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[:, None]; C = lambda r, g, b: np.array([r, g, b], float)[None].repeat(len(P), 0); a, b = vn(P, 9, 1), vn(P, 34, 2); worn = a * .65 + b * .35
    if n == 'silver': c = mix(C(148, 146, 138), C(196, 192, 180), worn * 1.5 - .3); c = mix(c, C(118, 104, 76), ss(.55, .8, vn(P, 6, 4)) * .8 + .35 * (y > 1.0))
    elif n == 'sand': c = mix(C(186, 160, 122), C(212, 188, 150), worn); c = mix(c, C(176, 104, 42), ss(.44, .72, vn(P, 7, 5) + .22 * (y < .86) * (x > -.02) + .1 * b) * .85)
    elif n == 'white':
        c = mix(C(206, 201, 186), C(226, 221, 206), worn); band = np.zeros(len(P), bool)
        for l in s['legs']: band |= (np.sign(x) == np.sign(l[0][0])) & (np.abs(y - .455 - .012 * np.sin(x * 20)) < .021)
        for l in s['arms']: p, d = np.array(l[1][:3]), np.array(l[2][:3]) - np.array(l[1][:3]); t = ((P - p) @ d) / (d @ d); band |= (np.sign(x) == np.sign(l[0][0])) & (np.abs(x) > .19) & (np.abs(t - .42) < .13)
        c[band] = (186, 46, 34)
    else: c = mix(C(158, 116, 42), C(188, 142, 58), worn); c = mix(c, C(120, 84, 30), ss(.6, .8, vn(P, 5, 8)) * .5)
    for p in PATCH[n]:
        if p[6]: c = mix(c, C(*p[6]) * (.85 + .3 * worn[:, None]), ss(0, .003, inside(P, p)))
    for p in PATCH[n]: d = inside(P, p); c = c * (1 - .42 * np.exp(-((d + .001) / .0032) ** 2) - (.3 * np.exp(-((y - p[1] - p[3] * .45) / .0028) ** 2) * (d > 0) if p[3] > .05 and not p[6] else 0))[:, None]      # the edge of what is sewn on, the flap of a pocket
    return c * (.62 + .38 * cave[:, None])
def sole(s, P):      # the boots: colour, laces on the instep, a dark sole
    x, y, z = P.T; n = s['name']; C = lambda r, g, b: np.array([r, g, b], float)[None].repeat(len(P), 0); c = C(*dict(silver=(150, 142, 122), sand=(168, 128, 72), white=(214, 208, 192), ochre=(62, 62, 60))[n]) * (.8 + .35 * vn(P, 22, 6)[:, None]); h = .0006 * (vn(P, 120, 2) - .5)
    if n in ('silver', 'sand'):
        for l in s['legs']: d = np.abs(x - l[-1][0] - (z - l[-1][2]) * (.22 if l[-1][0] < 0 else .32) * np.sign(l[-1][0])); on = (d < .03) & (z > l[-1][2] + .03) & (z < l[-1][2] + .15); k = np.sin((y * 1.3 - z) * 2 * math.pi / .021); lace = on & (k > .45) & (d < .024); h += np.where(on, .0012, 0) + np.where(lace, .0018, 0); c[lace] = (206, 192, 158) if n == 'sand' else (74, 66, 52); c[on & ~lace] *= .72
    if n == 'silver': strap = np.abs(((y - .1) % .062) - .02) < .008; h += np.where(strap & (y > .1), .002, 0); c[strap & (y > .1)] = (92, 80, 60)
    if n == 'white': h += .003 * np.abs(np.sin(y / .034 * math.pi)) * (y > .04)
    if n != 'ochre': c[y < .013] = (44, 40, 36) if n != 'white' else (150, 146, 136)
    return c, h
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48; imgs = {n: bpy.data.images.new(n, size, size, float_buffer=True, is_data=True) for n in ('normal', 'skin', 'shade')}; parts = []
def unseen(bm):      # what no visitor before the case can see goes; one row more stays round what is seen
    tree = BVHTree.FromBMesh(bm); eyes = [Vector((x, y, z)) for x in (-4, -2.2, -1.2, -.5, 0, .5, 1.2, 2.2, 4) for y in (.3, .85, 1.5) for z in (.6, 1.6)]
    def free(v): p = v.co + v.normal * .003; return any((e - p).dot(v.normal) > -.02 and tree.ray_cast(p, (e - p).normalized(), 3)[0] is None for e in eyes)
    see = {v for v in bm.verts if free(v)}; see |= {w for v in see for e in v.link_edges for w in e.verts}; n = len(bm.faces); bmesh.ops.delete(bm, geom=[f for f in bm.faces if not any(v in see for v in f.verts)], context='FACES'); print('SEEN', len(bm.faces), 'of', n, flush=True)
def finish(s, o, slot):
    b = boots(s); o.data.attributes.new('shoe', 'FLOAT', 'POINT'); a = b.data.attributes.new('shoe', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.ones(len(b.data.vertices), np.float32)); use(o); b.select_set(True); bpy.ops.object.join(); d = o.modifiers.new('d', 'SUBSURF'); d.levels = d.render_levels = 1; bpy.ops.object.modifier_apply(modifier='d'); o.data.update(); P = places(o); N = np.empty(len(P) * 3, np.float32); o.data.vertices.foreach_get('normal', N); N = N.reshape(-1, 3); shoe = np.empty(len(P), np.float32); o.data.attributes['shoe'].data.foreach_get('value', shoe); shoe = shoe > .5
    # crevices: how far a place lies under the mean of its neighbours
    E = np.empty(len(o.data.edges) * 2, np.int32); o.data.edges.foreach_get('vertices', E); E = E.reshape(-1, 2); soft = P.copy(); deg = np.maximum(1, np.bincount(E.ravel(), minlength=len(P)))[:, None]
    for _ in range(14): q = np.zeros_like(soft); np.add.at(q, E[:, 0], soft[E[:, 1]]); np.add.at(q, E[:, 1], soft[E[:, 0]]); soft = q / deg
    cave = np.clip(.75 + ((P - soft) * N).sum(1) / .008, 0, 1); col = dye(s, P, cave); lift = height(s, P, N); c, h = sole(s, P); col[shoe], lift[shoe] = c[shoe], h[shoe]; o.data.vertices.foreach_set('co', (P + N * lift[:, None]).astype(np.float32).ravel()); a = o.data.attributes.new('dye', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([(np.clip(col, 0, 255) / 255.) ** 2.2, np.ones((len(P), 1))], 1).astype(np.float32).ravel()); o.data.update()
    low = o.copy(); low.data = o.data.copy(); sc.collection.objects.link(low); use(low); q = low.modifiers.new('s', 'SMOOTH'); q.factor = .5; q.iterations = 12; d = low.modifiers.new('d', 'DECIMATE'); d.ratio = 1750 / (len(o.data.polygons) * 2)
    for n in ('s', 'd'): bpy.ops.object.modifier_apply(modifier=n)
    bm = bmesh.new(); bm.from_mesh(low.data); bm.normal_update(); unseen(bm); bm.to_mesh(low.data); bm.free()
    bpy.ops.object.shade_smooth(); low.data.uv_layers.new(name='uv'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(80), island_margin=.012); bpy.ops.object.mode_set(mode='OBJECT'); uv = np.empty(len(low.data.loops) * 2, np.float32); lay = low.data.uv_layers.active.data; lay.foreach_get('uv', uv); uv = uv.reshape(-1, 2); uv = (uv * .97 + .015 + np.array([slot % 2, slot // 2])) / 2; lay.foreach_set('uv', uv.astype(np.float32).ravel())
    for ob in (o, low): m = bpy.data.materials.new(ob.name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); A = t.nodes.new('ShaderNodeAttribute'); A.attribute_name = 'dye'; e = t.nodes.new('ShaderNodeEmission'); r = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(A.outputs['Color'], e.inputs['Color']); t.links.new(e.outputs[0], r.inputs[0]); i = t.nodes.new('ShaderNodeTexImage'); t.nodes.active = i; ob.data.materials.clear(); ob.data.materials.append(m)
    pic = low.data.materials[0].node_tree.nodes.active; use(o); low.select_set(True); bpy.context.view_layer.objects.active = low
    for img, k in (('normal', dict(type='NORMAL', normal_space='OBJECT', normal_r='POS_X', normal_g='POS_Y', normal_b='POS_Z')), ('skin', dict(type='EMIT')), ('shade', dict(type='AO'))): pic.image = imgs[img]; bpy.ops.object.bake(use_selected_to_active=True, cage_extrusion=.02, max_ray_distance=.05, margin=6, use_clear=False, **k)
    me = low.data; me.calc_loop_triangles(); T = np.array([t.loops for t in me.loop_triangles]); lv = np.array([l.vertex_index for l in me.loops]); key = np.concatenate([lv[:, None], np.round(uv * 65535).astype(int)], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); parts.append((places(low)[lv[first]], uv[first], inv.reshape(-1)[T])); print('LIGHT MODEL', s['name'], len(T), 'triangles', len(first), 'corners', flush=True); o.hide_render = low.hide_render = True
for i, s in enumerate(SUITS):
    if str(i) in only: finish(s, sew(s), i)
n = sum(len(p[0]) for p in parts); pos = np.concatenate([p[0] for p in parts]); uvs = np.concatenate([p[1] for p in parts]); lo, hi = pos.min(0), pos.max(0); tri, ranges, b, c = [], [], 0, 0
for p, u, t in parts: tri.append(t + b); ranges.append([c, len(t) * 3, b, len(p)]); b += len(p); c += len(t) * 3
head = json.dumps({'corners': n, 'triangles': c // 3, 'low': lo.round(5).tolist(), 'high': hi.round(5).tolist(), 'parts': ranges}).encode(); head += b' ' * (-len(head) % 4)
with open(out + '/suits_model.bin', 'wb') as f: f.write(struct.pack('<I', len(head)) + head + np.round((pos - lo) / (hi - lo) * 65535).astype('<u2').tobytes() + b'\0' * (n * 6 % 4) + np.round(np.stack([uvs[:, 0], 1 - uvs[:, 1]], 1) * 65535).astype('<u2').tobytes() + np.concatenate(tri).astype('<u2').tobytes())
def save(name, w, quality):
    a = np.empty(size * size * 4, np.float32); imgs[name].pixels.foreach_get(a); a = a.reshape(size, size, 4)
    if name == 'skin': a[..., :3] = np.clip(a[..., :3], 0, 1) ** (1 / 2.2)
    if name == 'skin': b = np.empty(size * size * 4, np.float32); imgs['shade'].pixels.foreach_get(b); a[..., :3] *= (.12 + .88 * np.clip(b.reshape(size, size, 4)[..., :3], 0, 1)) ** (1 / 2.2)
    a[..., 3] = 1; k = size // w; a = a.reshape(w, k, w, k, 4).mean((1, 3)); i = bpy.data.images.new(name + 'o', w, w, float_buffer=False, is_data=True); i.pixels.foreach_set(a.astype(np.float32).ravel()); i.file_format = 'WEBP'; i.filepath_raw = f'{out}/suits_{name}{"_small" if w < size else ""}.webp'; i.save(quality=quality)
for w in (size, size // 2): save('normal', w, 56); save('skin', w, 62)
print('SAVED', n, 'corners', c // 3, 'triangles')
