# Follows the light in a room of the museum with Blender's Cycles. Started by tools/bake_room.mjs: folder with the room, folder for the pictures, rays for each dot.
# Out come <room>_light (light on what is flat), <room>_dots (one dot for every corner of the rest) and <room>_probe (the room seen from its middle, all round); each holds the square root.
import bpy, sys, json, os, time
import numpy as np
src, out, rays = sys.argv[sys.argv.index('--') + 1:][:3]; A = json.load(open(src + '/about.json')); W, H, ROW = A['WIDTH'], A['H'], A['ROW']
rd = lambda k, t, w: np.fromfile(f'{src}/{k}.bin', t).reshape(-1, w)
P, N, C, K, UV, L, I, R = rd('P', np.float64, 3), rd('N', np.float32, 4)[:, :3] / 127, rd('C', np.uint8, 4)[:, :3], rd('K', np.uint8, 4), rd('U', np.float32, 2), rd('L', np.float32, 2), rd('I', np.uint32, 3), rd('R', np.uint32, 5)
O, U, V, F = A['O'], A['U'], A['N'], A['FLOOR']; mid = np.array([O[0] + U[0] * A['mid'][0] + V[0] * A['mid'][2], F + A['mid'][1], O[1] + U[1] * A['mid'][0] + V[1] * A['mid'][2]])
B = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)      # upright is z there
spot = lambda q: B(np.array([O[0] + U[0] * q[0] + V[0] * q[2], F + q[1], O[1] + U[1] * q[0] + V[1] * q[2]]) - mid)
kind = K[:, 0]; tone = (C / 255.) ** 2.2; tone[(kind == 1) | (kind == 4)] *= .62; tone[kind == 13] *= .92; glow = np.zeros_like(tone); s = kind == 6; glow[s] = tone[s] * (K[s, 2:3] / 60.); s = kind == 15; glow[s] = tone[s] * 1.1; s = kind == 21; glow[s] = tone[s] * (K[s, 1:2] / 100.); tone = np.minimum(tone, .85)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices()
    for d in pr.devices: d.use = True
    cy.device = 'GPU'
except Exception as e: print('no graphics card', e)
sc.render.threads_mode = 'FIXED'; sc.render.threads = 4; cy.samples = int(rays); cy.max_bounces = 8; cy.diffuse_bounces = 7; cy.sample_clamp_indirect = 6; cy.use_adaptive_sampling = False; cy.use_denoising = False
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; air = sc.world.node_tree.nodes['Background']; air.inputs[0].default_value = (1, .95, .89, 1); air.inputs[1].default_value = A['air']
def material(name, picture=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); M = t.nodes.new; o, d, g, s = M('ShaderNodeOutputMaterial'), M('ShaderNodeBsdfDiffuse'), M('ShaderNodeEmission'), M('ShaderNodeAddShader'); e = M('ShaderNodeAttribute'); e.attribute_name = 'glow'; J = t.links.new
    if picture: a = M('ShaderNodeTexImage'); a.image = picture; u = M('ShaderNodeUVMap'); u.uv_map = 'pic'; J(u.outputs[0], a.inputs[0])
    else: a = M('ShaderNodeAttribute'); a.attribute_name = 'tone'
    J(a.outputs['Color'], d.inputs['Color']); J(e.outputs['Color'], g.inputs['Color']); J(d.outputs[0], s.inputs[0]); J(g.outputs[0], s.inputs[1]); J(s.outputs[0], o.inputs['Surface']); return m
def mesh(name, tri, uv=None, pic=None, picture=None):
    used, idx = np.unique(tri, return_inverse=True); idx = idx.reshape(-1, 3); m = bpy.data.meshes.new(name); m.from_pydata(B(P[used] - mid).tolist(), [], idx.tolist())
    for k, v in (('tone', tone), ('glow', glow)): a = m.attributes.new(k, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([v[used], np.ones((len(used), 1))], 1).astype(np.float32).ravel())
    for k, v in (('light', uv), ('pic', pic)):
        if v is not None: u = m.uv_layers.new(name=k); q = v[used][idx.ravel()]; u.data.foreach_set('uv', np.stack([q[:, 0], 1 - q[:, 1]], 1).astype(np.float32).ravel())
    o = bpy.data.objects.new(name, m); m.materials.append(material(name, picture)); sc.collection.objects.link(o); return o
picture = None; pic = UV.copy()
if A['picture']:
    picture = bpy.data.images.load(A['picture']); wall, S = A['wall'], A['SOIL']; s = kind == 12; pic[s, 1] *= wall; s = kind == 11; a = (P[s, 0] - O[0]) * U[0] + (P[s, 2] - O[1]) * U[1]; c = (P[s, 0] - O[0]) * V[0] + (P[s, 2] - O[1]) * V[1]; h = P[s, 1] - F; pic[s, 0] = (c - S[0] + h - .45) / S[1]; pic[s, 1] = wall + (1 - wall) * np.clip((a - S[2] + h - .45) / S[3], .002, .998)
flat = L[I[:, 0], 0] >= 0; printed = np.isin(kind[I[:, 0]], [11, 12]) & (picture is not None); parts = [mesh('flat', I[flat & ~printed], L)]
if (flat & printed).any(): parts.append(mesh('printed', I[flat & printed], L, pic, picture))
if os.path.exists(src + '/X.bin'):      # ready-made things, which only stand in the light
    q = np.fromfile(src + '/X.bin').reshape(-1, 3); m = bpy.data.meshes.new('ready'); m.from_pydata(B(q - mid).tolist(), [], np.fromfile(src + '/Y.bin', np.uint32).reshape(-1, 3).tolist()); a = m.attributes.new('tone', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.full(len(q) * 4, .4, np.float32)); m.materials.append(material('ready')); sc.collection.objects.link(bpy.data.objects.new('ready', m))
ink = ~flat & (kind[I[:, 0]] == 3)      # letters on a thin plate of their own throw no shadow on what they stand on
if (~flat & ~ink).any(): mesh('rest', I[~flat & ~ink])
if ink.any(): o = mesh('ink', I[ink]); o.visible_shadow = o.visible_diffuse = o.visible_glossy = o.visible_transmission = False
# lamps, and light that comes in by the doors
from mathutils import Vector
for p, to, watts, half, size, *hue in A['lamps']: l = bpy.data.lights.new('l', 'SPOT'); l.energy = watts; l.spot_size = np.radians(half * 2); l.spot_blend = .75; l.shadow_soft_size = size; l.color = hue[0] if hue else (1, .91, .80); o = bpy.data.objects.new('l', l); a, b = Vector(spot(p)), Vector(spot(to)); a += (b - a).normalized() * .22; o.location = a; o.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
for g in A['glow']: l = bpy.data.lights.new('g', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = g['size']; l.energy = g['watts']; l.color = g['color']; o = bpy.data.objects.new('g', l); a, b = Vector(spot(g['at'])), Vector(spot(g['to'])); o.location = a; o.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
# the room all round, from its middle
def probe():
    cam = bpy.data.cameras.new('c'); cam.type = 'PANO'; pan = cam if hasattr(cam, 'panorama_type') else cam.cycles; pan.panorama_type = 'EQUIRECTANGULAR'; o = bpy.data.objects.new('c', cam); o.rotation_euler = (np.pi / 2, 0, 0); sc.collection.objects.link(o); sc.camera = o; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1024, 512, 100; keep = cy.samples; cy.samples = 256; cy.use_denoising = True
    sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; tmp = src + '/probe.exr'; sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); i = bpy.data.images.load(tmp); a = np.empty(1024 * 512 * 4, np.float32); i.pixels.foreach_get(a); a = a.reshape(512, 1024, 4)[::-1, :, :3]; cy.samples = keep; cy.use_denoising = False
    w, h = 256, 128; u, v = np.meshgrid((np.arange(w * 4) + .5) / w / 4, (np.arange(h * 4) + .5) / h / 4); t, f = (u - .5) * 2 * np.pi, v * np.pi; d = np.stack([np.sin(t) * np.sin(f), np.cos(f), np.cos(t) * np.sin(f)], -1)      # in the building's measure: a, up, b
    x, y, z = d[..., 0] * U[0] + d[..., 2] * V[0], -(d[..., 0] * U[1] + d[..., 2] * V[1]), d[..., 1]; p, q = np.arctan2(x, y) / (2 * np.pi) + .5, np.arccos(np.clip(z, -1, 1)) / np.pi; a = a[np.minimum(511, (q * 512).astype(int)), np.minimum(1023, (p * 1024).astype(int))]; return np.minimum(a, 60).reshape(h, 4, w, 4, 3).mean((1, 3))
def bake(o, w, h, uv='light', margin=2):
    t0 = time.time(); img = bpy.data.images.new('b', w, h, float_buffer=True, is_data=True); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); o.data.uv_layers.active = o.data.uv_layers[uv]; t = o.data.materials[0].node_tree; n = t.nodes.new('ShaderNodeTexImage'); n.image = img; t.nodes.active = n
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=margin, margin_type='EXTEND', use_clear=True); a = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(a); print('BAKE', o.name, round(time.time() - t0, 1), 's'); return a.reshape(h, w, 4)[::-1, :, :3].copy()
# the grain of chance is smoothed away on every flat part, but not over an edge in the light
def smooth(v, axis, far, soft):
    num = np.zeros_like(v); den = np.zeros(v.shape[:2]); g = v.mean(-1)
    for d in range(-far, far + 1):
        w = np.exp(-d * d / (2 * (far / 2) ** 2)) * np.exp(-((np.roll(g, d, axis) - g) / (soft * g + 2e-3)) ** 2); cut = [slice(None)] * 2; cut[axis] = slice(0, d) if d > 0 else slice(d, None)
        if d: w[tuple(cut)] = 0
        num += np.roll(v, d, axis) * w[..., None]; den += w
    return num / den[..., None]
def sheet():
    light = np.zeros((H, W, 3), np.float32)
    for o in parts: a = bake(o, W, H); light = np.where(a.sum(-1, keepdims=True) > 0, a, light)
    for _, w, h, x, y in R.astype(int): q = np.s_[y:y + h, x:x + w]; v = light[q]; f = 3 if min(w, h) > 8 else 1; v = smooth(smooth(v, 0, f, .22), 1, f, .22); light[q] = v; light[y - 2:y + h + 2, x - 2:x + w + 2] = np.pad(v, ((2, 2), (2, 2), (0, 0)), 'edge')
    return light
# a tiny sail for every corner of the rest, a little towards the middle of its faces and off the surface; nothing else sees the sails
own = np.unique(I[~flat]); mean = np.zeros_like(P); num = np.zeros(len(P)); tri = I[~flat]
for j in range(3): np.add.at(mean, tri[:, j], P[tri].mean(1)); np.add.at(num, tri[:, j], 1)
size = lambda: np.linalg.norm(P[tri].max(1) - P[tri].min(1), axis=1); n_ = B(N[own]); n_ /= np.maximum(1e-6, np.linalg.norm(n_, axis=1))[:, None]; q = B(P[own] + (mean[own] / num[own][:, None] - P[own]) * .14 - mid) + n_ * .004; e = np.where(abs(n_[:, 2:]) < .9, [[0, 0, 1.]], [[1., 0, 0]]); a = np.cross(e, n_); a /= np.linalg.norm(a, axis=1)[:, None]; b = np.cross(n_, a); z = .0015
rows = (len(P) + ROW - 1) // ROW; v = np.stack([q + a * z * 2, q - a * z + b * z * 1.8, q - a * z - b * z * 1.8], 1).reshape(-1, 3); m = bpy.data.meshes.new('sails'); m.from_pydata(v.tolist(), [], np.arange(len(v)).reshape(-1, 3).tolist()); u = m.uv_layers.new(name='light'); x, y = own % ROW + .5, own // ROW + .5; u.data.foreach_set('uv', np.stack([np.stack([x + .9, y], 1), np.stack([x - .45, y + .8], 1), np.stack([x - .45, y - .8], 1)], 1).reshape(-1, 2).astype(np.float32).ravel() / np.tile([ROW, rows], len(v)).astype(np.float32) * np.tile([1, -1], len(v)) + np.tile([0, 1], len(v)))
c = m.attributes.new('tone', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.full(len(v) * 4, .5, np.float32)); o = bpy.data.objects.new('sails', m); m.materials.append(material('sails')); sc.collection.objects.link(o)
for k in ('camera', 'diffuse', 'glossy', 'transmission', 'volume_scatter', 'shadow'): setattr(o, 'visible_' + k, False)
sails, all_ = o, [(probe(), sheet(), bake(o, ROW, rows, margin=0))]
# the sky by itself, where a room has windows: the lamps go out, ground and roof outside are put there; its three pictures come below those of the lamps
if A.get('day'):
    D = A['day']
    for o in list(sc.objects):
        if o.type == 'LIGHT': o.hide_render = True
        elif o.type == 'MESH' and 'glow' in o.data.attributes: a = o.data.attributes['glow'].data; a.foreach_set('color', np.zeros(len(a) * 4, np.float32))
    air.inputs[0].default_value = (*D['color'], 1); air.inputs[1].default_value = D['sky']
    def slab(name, c, tone): m = bpy.data.meshes.new(name); m.from_pydata([spot(q).tolist() for q in c], [], [(0, 1, 2, 3)]); a = m.attributes.new('tone', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.full(16, tone, np.float32)); m.materials.append(material(name)); sc.collection.objects.link(bpy.data.objects.new(name, m))
    (x0, y0, z0), (x1, _, z1) = A['box']; slab('ground', [[x0 - 80, y0 - .15, z0 - 80], [x1 + 80, y0 - .15, z0 - 80], [x1 + 80, y0 - .15, z1 + 80], [x0 - 80, y0 - .15, z1 + 80]], D['ground'])
    for i, ((x0, y, z0), (x1, _, z1)) in enumerate([D['roof']] if D.get('roof') else []): slab('roof', [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], .4)
    for i, (c, light) in enumerate(D.get('shut') or []):      # a doorway into another room, no sky in it: what light comes in there
        slab('shut%d' % i, c, .08); o = bpy.data.objects['shut%d' % i]; a = o.data.attributes.new('glow', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.tile([*light, 1], 4).astype(np.float32))
    all_.append((probe(), sheet(), bake(sails, ROW, rows, margin=0)))
round_, light, dots = (np.concatenate(l) for l in zip(*all_)); print('DOTS', len(own), 'lit', int((dots.sum(-1) > 0).sum()), 'normals', np.isnan(n_).sum(), 'places', np.isnan(q).sum(), q.min(0).round(1), q.max(0).round(1))
def save(name, a, top, **k):
    h, w = a.shape[:2]; v = np.sqrt(np.clip(a / top, 0, 1)); i = bpy.data.images.new(name, w, h, is_data=True); i.pixels.foreach_set(np.concatenate([v, np.ones((h, w, 1))], 2)[::-1].astype(np.float32).ravel()); i.file_format = 'WEBP'; i.filepath_raw = os.path.join(out, A['name'] + '_' + name + '.webp'); i.save(**k); print('SAVED', name, w, h, os.path.getsize(i.filepath_raw) // 1024, 'kB', 'light 5/50/95/max', np.percentile(a.mean(-1), [5, 50, 95, 100]).round(3).tolist())
save('light', light, A['TOP'], quality=96); save('dots', dots, A['TOP'], quality=100); save('probe', round_, A['SHINE'], quality=92)
