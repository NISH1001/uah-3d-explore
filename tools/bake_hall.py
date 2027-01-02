# Follows the light in the long hall of the Saturn V and in its lobby with Blender's Cycles. Started by tools/bake_hall.mjs: folder with the shapes, folder public, rays for each dot.
# What the pictures are and how they are laid out stands in src/places/rocket-center/halllight.js. Everything is in the hall's own measure; in here z is up and y runs to the north.
import bpy, sys, json, os, time
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
src, out, rays = sys.argv[sys.argv.index('--') + 1:][:3]; A = json.load(open(src + '/about.json')); TOP = A['TOP']; T0 = time.time(); say = lambda *a: print(f'{time.time() - T0:6.1f} s', *a, flush=True)
rd = lambda k, t, w: np.fromfile(f'{src}/{k}.bin', t).reshape(-1, w)
P, N, C, K, I = rd('P', np.float32, 3).astype(float), rd('N', np.int8, 3) / 127., rd('C', np.uint8, 3), rd('K', np.uint8, 4), rd('I', np.uint32, 3).astype(np.int64); B = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)
kind = K[:, 0]; tone = (C / 255.) ** 2.2; glow = np.zeros_like(tone)
s = kind == 6; glow[s] = np.minimum(tone[s] * (K[s, 2:3] / 60.), 12); s = kind == 15; glow[s] = tone[s] * 1.1; tone[kind == 4] *= .62; s = (kind >= 16) & (kind <= 19); tone[s] *= .8; tone[kind == 20] = .3; s = (kind == 20) & (P[:, 1] > 2); glow[s] = (3, 2.7, 2.25); tone = np.minimum(tone, .85)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices()
    for d in pr.devices: d.use = True
    cy.device = 'GPU'
except Exception as e: print('no graphics card', e)
sc.render.threads_mode = 'FIXED'; sc.render.threads = 4; cy.samples = int(rays); cy.max_bounces = 7; cy.diffuse_bounces = 6; cy.transparent_max_bounces = 8; cy.sample_clamp_indirect = 6; cy.use_adaptive_sampling = False; cy.use_denoising = False
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sky = sc.world.node_tree.nodes['Background']; sky.inputs[0].default_value = (1, 1, 1, 1); sky.inputs[1].default_value = 0
def material(name, thin=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); M, J = t.nodes.new, t.links.new; o, d, g, s, a, e = M('ShaderNodeOutputMaterial'), M('ShaderNodeBsdfDiffuse'), M('ShaderNodeEmission'), M('ShaderNodeAddShader'), M('ShaderNodeAttribute'), M('ShaderNodeAttribute'); a.attribute_name, e.attribute_name = 'tone', 'glow'
    J(a.outputs['Color'], d.inputs['Color']); J(e.outputs['Color'], g.inputs['Color']); J(d.outputs[0], s.inputs[0]); J(g.outputs[0], s.inputs[1]); last = s
    if thin: x, c = M('ShaderNodeMixShader'), M('ShaderNodeBsdfTransparent'); x.inputs[0].default_value = thin; J(s.outputs[0], x.inputs[1]); J(c.outputs[0], x.inputs[2]); last = x
    J(last.outputs[0], o.inputs['Surface']); return m
def paint(m, name, v): a = m.attributes.new(name, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([v, np.ones((len(v), 1))], 1).astype(np.float32).ravel())
def mesh(name, p, tri, t, g=None, thin=0, uv=None):      # p already upright along z
    m = bpy.data.meshes.new(name); n = len(tri); m.vertices.add(len(p)); m.vertices.foreach_set('co', p.astype(np.float32).ravel()); m.loops.add(n * 3); m.loops.foreach_set('vertex_index', tri.astype(np.int32).ravel()); m.polygons.add(n); m.polygons.foreach_set('loop_start', np.arange(n, dtype=np.int32) * 3); m.update(calc_edges=True)
    paint(m, 'tone', t); paint(m, 'glow', g if g is not None else np.zeros((len(p), 3)))
    if uv is not None: u = m.uv_layers.new(name='light'); u.data.foreach_set('uv', uv[tri.ravel()].astype(np.float32).ravel())
    o = bpy.data.objects.new(name, m); m.materials.append(material(name, thin)); sc.collection.objects.link(o); return o
def part(name, tri, **k): used, idx = np.unique(tri, return_inverse=True); return mesh(name, B(P[used]), idx.reshape(-1, 3), tone[used], glow[used], **k)
k = kind[I[:, 0]]; low = P[I][:, :, 1].max(1); cloth = (k == 8) & (K[I[:, 0], 3] > 0); painted = (low < .03) & (k == 3); I = I[~((k == 8) & ~cloth | (k == 9) | (k == 5) | painted)]; k = kind[I[:, 0]]; cloth = k == 8
part('all', I[~cloth]); 
if cloth.any(): part('cloth', I[cloth], thin=.5)
(a0, b0), (a1, b1) = A['FLOOR_']['lo'], A['FLOOR_']['hi']; W, H = A['FLOOR_']['n']; LEN = A['LEN']
slab = lambda name, c, t: mesh(name, B(np.array(c, float)), np.array([[0, 1, 2], [0, 2, 3]]), np.full((4, 3), t)); flat = lambda x0, z0, x1, z1, y: [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]
hall = mesh('floor', B(np.array(flat(a0, b0, a1, b1, 0), float)), np.array([[0, 2, 1], [0, 3, 2]]), np.full((4, 3), .28), uv=np.array([[0, 1], [1, 1], [1, 0], [0, 0]]))
# outside: the terrace, the ground below it, and a lid and two walls so that nothing comes in where the shapes leave a slit
slab('terrace', flat(-90, -90, 133, 1.6, -.2), .3); slab('ground', flat(-90, -90, 300, 160, -4.6), .28); slab('lid', flat(-.5, 1.7, LEN + .05, 30, 19.75), .05); slab('south', [[-.5, -1, 29.6], [LEN, -1, 29.6], [LEN, 20, 29.6], [-.5, 20, 29.6]], .1); slab('west', [[-.1, -1, 1.7], [-.1, -1, 30], [-.1, 20, 30], [-.1, 20, 1.7]], .1)
spot = lambda q: Vector((q[0], -q[2], q[1]))
def lamp(p, to, watts, half, size, hue): l = bpy.data.lights.new('l', 'SPOT'); l.energy = watts; l.spot_size = np.radians(half * 2); l.spot_blend = .8; l.shadow_soft_size = size; l.color = hue; o = bpy.data.objects.new('l', l); a, b = spot(p), spot(to); o.location = a; o.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
Q = A['CANS']
for i in range(Q['n']):
    for t in Q['t']: s = Q['from'] + Q['step'] * i + .35; lamp((s, Q['h'] - .15, t), (s, 0, t), 900, 62, .2, (1, .88, .72))      # a hand beside the girder
for t, hue in ((10.5, (.1, 1, .25)), (12.2, (1, .08, .06)), (13.8, (.1, 1, .25)), (15.4, (1, .08, .06)), (17, (.1, 1, .25))): lamp((2.4, 9.3, t), (9, 0, t), 260, 30, .1, hue)
for x, y, z, w in ((152.4, 4.9, 29, 330), (156, 4.9, 41, 330), (147, 4.9, 38, 330), (148, 4.9, 31, 330), (158, 4.9, 35, 330), *((x, -1, z, 150) for x, z in ((147, 22), (150, 27), (154, 30), (159, 33), (164, 36), (169, 39.5), (175, 41.5), (181, 41.5)))): lamp((x, y, z), (x, y - 4, z), w, 80, .3, (1, .92, .82))      # lobby: rough
say('shapes', len(P), len(I))
def bake(o, w, h, margin=0, more=1):
    keep = cy.samples; cy.samples = keep * more; cy.use_denoising = more > 1
    img = bpy.data.images.new('b', w, h, float_buffer=True, is_data=True); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); t = o.data.materials[0].node_tree; n = t.nodes.new('ShaderNodeTexImage'); n.image = img; t.nodes.active = n
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=margin, margin_type='EXTEND', use_clear=True); a = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(a); t.nodes.remove(n); bpy.data.images.remove(img); cy.samples = keep; cy.use_denoising = False; say('baked', o.name, w, h); return a.reshape(h, w, 4)[::-1, :, :3].copy()
# ---- the places in the air: six tiny sails in each block, one towards every side; nothing else sees them
tree = BVHTree.FromPolygons(B(P).tolist(), I.tolist(), all_triangles=True); face = B(N[I].mean(1)); d14 = [Vector(v).normalized() for v in [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1), (1, 1, 1), (1, 1, -1), (1, -1, 1), (1, -1, -1), (-1, 1, 1), (-1, 1, -1), (-1, -1, 1), (-1, -1, -1)]]
def buried(p):      # does most of what one sees from here show its back?
    n = m = 0
    for d in d14:
        _, _, i, _ = tree.ray_cast(p, d)
        if i is not None: n += 1; m += face[i][0] * d.x + face[i][1] * d.y + face[i][2] * d.z > 0
    return m > n * .45
SIDE = np.array([[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1.]]); air = {}
for room in ('hall', 'lobby'):
    q = A['AIR'][room]; lo, hi, (nx, ny, nz) = np.array(q['lo']), np.array(q['hi']), q['n']; y, z, x = np.meshgrid((np.arange(ny) / (ny - 1)) ** q['pow'], np.arange(nz) / (nz - 1), np.arange(nx) / (nx - 1), indexing='ij'); p = lo + np.stack([x, y, z], -1).reshape(-1, 3) * (hi - lo)
    bad = np.array([buried(Vector(v)) for v in B(p).tolist()]); 
    if room == 'lobby': bad |= np.fromfile(src + '/within.bin', np.uint8) == 0
    air[room] = p, bad, (ny, nz, nx); say(room, len(p), 'blocks', int(bad.sum()), 'inside something')
p = np.concatenate([air[r][0] for r in air]); n = np.repeat(SIDE[None], len(p), 0).reshape(-1, 3); c = np.repeat(p, 6, 0) + n * .003; e = np.where(abs(n[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]); a = np.cross(e, n); b = np.cross(n, a); z = .002; v = np.stack([c + a * z * 2, c - a * z + b * z * 1.8, c - a * z - b * z * 1.8], 1).reshape(-1, 3); m = len(c); SW = 1024; SH = (m + SW - 1) // SW; x, y = np.arange(m) % SW + .5, np.arange(m) // SW + .5
uv = np.stack([np.stack([x + .9, y], 1), np.stack([x - .45, y + .8], 1), np.stack([x - .45, y - .8], 1)], 1).reshape(-1, 2) / [SW, SH]; uv[:, 1] = 1 - uv[:, 1]; sails = mesh('sails', B(v), np.arange(m * 3).reshape(-1, 3), np.full((m * 3, 3), .5), uv=uv)
for k in ('camera', 'diffuse', 'glossy', 'transmission', 'volume_scatter', 'shadow'): setattr(sails, 'visible_' + k, False)
# ---- the room all round
cam = bpy.data.cameras.new('c'); cam.type = 'PANO'; pan = cam if hasattr(cam, 'panorama_type') else cam.cycles; pan.panorama_type = 'EQUIRECTANGULAR'; eye = bpy.data.objects.new('c', cam); eye.rotation_euler = (np.pi / 2, 0, 0); sc.collection.objects.link(eye); sc.camera = eye
R = A['ROUND']; w, tall = R['w'], R['tall']; EYES = [(s, R['h'], R['t']) for s in R['hall']] + R['lobby']
def around(q):
    eye.location = spot(q); sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w * 2, tall * 2, 100; keep = cy.samples; cy.samples = min(160, max(48, int(rays))); cy.use_denoising = True; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; tmp = src + '/round.exr'; sc.render.filepath = tmp; bpy.ops.render.render(write_still=True)
    i = bpy.data.images.load(tmp); a = np.empty(w * tall * 16, np.float32); i.pixels.foreach_get(a); bpy.data.images.remove(i); cy.samples = keep; cy.use_denoising = False; return np.minimum(a.reshape(tall * 2, w * 2, 4)[::-1, :, :3], 40).reshape(tall, 2, w, 2, 3).mean((1, 3))
def all_(): r = [around(q) for q in EYES]; say('seen all round'); return bake(hall, W, H, 1, 2), bake(sails, SW, SH).reshape(-1, 3)[:m].reshape(-1, 6, 3), r
lamps = all_()
for o in list(sc.objects):
    if o.type == 'LIGHT': o.hide_render = True
    elif o.type == 'MESH': q = o.data.attributes['glow'].data; q.foreach_set('color', np.zeros(len(q) * 4, np.float32)); o.data.update()
sky.inputs[1].default_value = 1; day = all_()
# ---- made ready
def near(v, bad, n):      # places inside something take over what their neighbours know; v has the room's three measures first
    v = v.copy(); known = ~bad; v[bad] = 0
    for _ in range(n):
        if known.all(): break
        s = np.zeros_like(v); c = np.zeros(known.shape)
        for ax in range(known.ndim):
            for d in (1, -1):
                q = np.roll(v, d, ax); k = np.roll(known, d, ax).copy(); cut = [slice(None)] * known.ndim; cut[ax] = 0 if d > 0 else -1; k[tuple(cut)] = False; s += q * k[(...,) + (None,) * (v.ndim - known.ndim)]; c += k
        new = ~known & (c > 0); v[new] = s[new] / c[new][(...,) + (None,) * (v.ndim - known.ndim)]; known |= new
    return v
def soft(v, bad, k=.18):      # the grain of chance, a little smoothed, never through what is inside something
    for ax in range(3):
        s = v.copy(); c = np.ones(bad.shape)
        for d in (1, -1): q = np.roll(~bad, d, ax).copy(); cut = [slice(None)] * 3; cut[ax] = 0 if d > 0 else -1; q[tuple(cut)] = False; q &= ~bad; s += k * np.roll(v, d, ax) * q[..., None, None]; c += k * q
        v = s / c[..., None, None]
    return v
def save(name, a, q, folder='data'):
    h, w = a.shape[:2]; a = np.clip(a, 0, 1); a = a if a.ndim == 3 else np.repeat(a[..., None], 3, 2); i = bpy.data.images.new(name, w, h, is_data=True); i.pixels.foreach_set(np.concatenate([a, np.ones((h, w, 1))], 2)[::-1].astype(np.float32).ravel()); i.file_format = 'WEBP'; i.filepath_raw = os.path.join(out, folder, name + '.webp'); i.save(quality=q); bpy.data.images.remove(i); say('saved', name, w, h, os.path.getsize(os.path.join(out, folder, name + '.webp')) // 1024, 'kB')
def shrink(v, shape):      # to fewer blocks, by reading between the old ones
    for ax, n in enumerate(shape): f = np.linspace(0, v.shape[ax] - 1, n); i = np.minimum(f.astype(int), v.shape[ax] - 2); t = (f - i).reshape([-1 if j == ax else 1 for j in range(v.ndim)]); v = np.take(v, i, ax) * (1 - t) + np.take(v, i + 1, ax) * t
    return v
at = 0
for room, (p, bad, shape) in air.items():
    l, d = (q[1][at:at + len(p)].reshape(*shape, 6, 3) for q in (lamps, day)); at += len(p); bad = bad.reshape(shape); bad = bad | (l.mean((-1, -2)) + d.mean((-1, -2)) < .0015); l, d = (near(soft(q, bad), bad, 40) for q in (l, d)); print(room, 'day 5/50/95/99.9', np.percentile(d.mean(-1), [5, 50, 95, 99.9]).round(3).tolist(), 'lamps', np.percentile(l.mean(-1), [5, 50, 95, 99.9]).round(3).tolist())
    def atlas(l, d):
        ny, nz, nx = l.shape[:3]; g = l.max(-1); hue = l.sum(3) / np.maximum(l.sum(3).max(-1, keepdims=True), 1e-6); D, G = np.sqrt(d.mean(-1) / TOP['day']), np.sqrt(g / TOP['lamp']); one = lambda v: v.reshape(ny * nz, nx); half = lambda v, a, c: np.concatenate([one(v[..., a]), one(v[..., a + 1]), one(v[..., a + 2]), one(c)], 1); return np.concatenate([half(D, 0, hue[..., 0]), half(D, 3, hue[..., 1]), half(G, 0, hue[..., 2]), half(G, 3, np.ones((ny, nz, nx)))])
    save(room + '_air', atlas(l, d), 88); nx, ny, nz = A['AIR'][room]['small']; save(room + '_air_small', atlas(*(shrink(q, (ny, nz, nx)) for q in (l, d))), 86)
zz, xx = np.meshgrid(b0 + (np.arange(H) + .5) / H * (b1 - b0), a0 + (np.arange(W) + .5) / W * (a1 - a0), indexing='ij'); under = np.zeros((H, W), bool)
for j, (x, z) in enumerate(zip(xx.ravel(), zz.ravel())):
    _, _, i, d = tree.ray_cast(Vector((x, -z, .004)), Vector((0, 0, 1)), .6)
    if i is not None and face[i][2] > 0: under.flat[j] = True
def smooth(v, axis, far, soft_):
    num = np.zeros_like(v); den = np.zeros(v.shape[:2]); g = v.mean(-1)
    for d in range(-far, far + 1): w_ = np.exp(-d * d / (2 * (far / 2) ** 2)) * np.exp(-((np.roll(g, d, axis) - g) / (soft_ * g + 2e-3)) ** 2); num += np.roll(v, d, axis) * w_[..., None]; den += w_
    return num / den[..., None]
f = [near(smooth(smooth(q[0], 0, 3, .2), 1, 3, .2), under, 200) for q in (lamps, day)]; print('floor day', np.percentile(f[1].mean(-1), [5, 50, 95, 100]).round(3).tolist(), 'lamps', np.percentile(f[0].mean(-1), [5, 50, 95, 100]).round(3).tolist(), 'below something', int(under.sum()))
F = np.concatenate([np.sqrt(f[0] / TOP['floorLamp']), np.sqrt(f[1] / TOP['floorDay'])]); save('hall_floor', F, 88); save('hall_floor_small', F[:, :W // 2 * 2].reshape(H, 2, W // 2, 2, 3).mean((1, 3)), 86)
r = [q for l, d in zip(lamps[2], day[2]) for q in (np.sqrt(l / TOP['roundLamp']), np.sqrt(d / TOP['roundDay']))]; save('hall_round', np.concatenate([np.concatenate(r[i:i + 4], 1) for i in range(0, len(r), 4)]), 90); 
# ---- for the mirror of the floor: what stands on it, seen from above, in cells of 25 cm: its colour, and in alpha its height in 5 m. What only hangs above (the rocket) stays out, the shader draws that from its form
Qc = .25; w, h = int(np.ceil(145.1 / Qc)), int(np.ceil(27.4 / Qc)); T = P[I]; k = (T[:, :, 1].min(1) < 5) & (T[:, :, 1].max(1) > .03) & (T[:, :, 0].max(1) > 0) & (T[:, :, 0].min(1) < 145.1) & (T[:, :, 2].max(1) > 2) & (T[:, :, 2].min(1) < 29.4); T, c = T[k], (tone + np.minimum(glow, 1.5))[I[k]].mean(1); rng = np.random.default_rng(4)
a, b = T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]; n = np.minimum(400000, np.ceil(.5 * np.linalg.norm(np.cross(a, b), axis=1) / .05 ** 2 * 3).astype(int)); i = np.repeat(np.arange(len(T)), n); u, v = rng.random((2, len(i))); q = u + v > 1; u[q], v[q] = 1 - u[q], 1 - v[q]; p = T[i, 0] + a[i] * u[:, None] + b[i] * v[:, None]
k = (p[:, 1] > .03) & (p[:, 1] < 5) & (p[:, 0] > 0) & (p[:, 0] < 145.1) & (p[:, 2] > 2) & (p[:, 2] < 29.4); p, i = p[k], i[k]; g = np.minimum(h - 1, ((p[:, 2] - 2) / Qc).astype(int)) * w + np.minimum(w - 1, (p[:, 0] / Qc).astype(int)); low = np.full(w * h, 9.); np.minimum.at(low, g, p[:, 1]); top = np.zeros(w * h); np.maximum.at(top, g, p[:, 1])
k = p[:, 1] < 3; n = np.bincount(g[k], minlength=w * h); c = np.stack([np.bincount(g[k], c[i[k], j], w * h) for j in range(3)], -1) / np.maximum(n, 1)[:, None]; raw = ((low < .9) & (n > 5)).reshape(h, w); nine = lambda a: [np.roll(a, (y, x), (0, 1)) for y in (-1, 0, 1) for x in (-1, 0, 1)]; wide = np.logical_or.reduce(nine(np.logical_and.reduce(nine(raw)))) & raw
on = wide.ravel() | ((low < .9) & (n > .62 * 1200 * Qc * np.maximum(np.minimum(top, 3), .15)) & (top > 1.35)); on = on.reshape(h, w); c = near(c.reshape(h, w, 3), ~on, 6); a = np.where(on, np.maximum(.03, np.minimum(top.reshape(h, w), 5) / 5), .008)
i = bpy.data.images.new('m', w, h, alpha=True, is_data=True); i.alpha_mode = 'CHANNEL_PACKED'; i.pixels.foreach_set(np.concatenate([np.clip(c, 0, 1) ** (1 / 2.2), a[..., None]], 2)[::-1].astype(np.float32).ravel()); i.file_format = 'WEBP'; i.filepath_raw = os.path.join(out, 'models/hall_mirror.webp'); i.save(quality=100); say('saved mirror', w, h, os.path.getsize(i.filepath_raw) // 1024, 'kB', int(on.sum()), 'cells'); say('done')
