# Follows the light in the tunnel with Blender's Cycles. Started by tools/bake_tunnel.mjs: folder with the shape, folder for the pictures, rays for each dot.
# Out come two kinds of pictures, both holding the square root of the light: how much falls on each spot (tunnel_light, up to 4), and what a shiny surface sees there (tunnel_seen, up to 16).
import bpy, sys, json, os, time
import numpy as np
src, out, rays, keep = (sys.argv[sys.argv.index('--') + 1:] + [''])[:4]; A = json.load(open(src + '/about.json')); SIZE = A['size']
rd = lambda k, t, w: np.fromfile(f'{src}/{k}.bin', t).reshape(-1, w)
P, L, C, K, I = rd('P', np.float32, 3), rd('L', np.float32, 2), rd('C', np.uint8, 3), rd('K', np.uint8, 4), rd('I', np.uint32, 3)
lin = lambda c: (np.asarray(c, float) / 255) ** 2.2
LIGHT, SMALL, PICTURE = 3, 6, 8
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices()
    for d in pr.devices: d.use = True
    cy.device = 'GPU'
except Exception as e: print('no graphics card', e)
sc.render.threads_mode = 'FIXED'; sc.render.threads = 4; cy.samples = int(rays) or 1; cy.max_bounces = 10; cy.diffuse_bounces = 8; cy.sample_clamp_indirect = 8; cy.use_adaptive_sampling = False
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0
def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); a = t.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'tone'; e = t.nodes.new('ShaderNodeAttribute'); e.attribute_name = 'glow'
    d = t.nodes.new('ShaderNodeBsdfDiffuse'); g = t.nodes.new('ShaderNodeEmission'); s = t.nodes.new('ShaderNodeAddShader'); t.links.new(a.outputs['Color'], d.inputs['Color']); t.links.new(e.outputs['Color'], g.inputs['Color']); t.links.new(d.outputs[0], s.inputs[0]); t.links.new(g.outputs[0], s.inputs[1]); t.links.new(s.outputs[0], o.inputs['Surface']); return m
def mesh(name, tri, tone, glow, uv=None):
    used, idx = np.unique(tri, return_inverse=True); idx = idx.reshape(-1, 3); p = P[used]; m = bpy.data.meshes.new(name); m.from_pydata(np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1).tolist(), [], idx.tolist())      # upright is z there
    for k, v in (('tone', tone), ('glow', glow)): a = m.attributes.new(k, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([v[used], np.ones((len(used), 1))], 1).astype(np.float32).ravel())
    if uv is not None: u = m.uv_layers.new(name='light'); q = uv[used][idx.ravel()]; u.data.foreach_set('uv', np.stack([q[:, 0], 1 - q[:, 1]], 1).astype(np.float32).ravel())
    o = bpy.data.objects.new(name, m); m.materials.append(material(name)); sc.collection.objects.link(o); return o
kind = K[:, 0]; tone = lin(C); glow = np.zeros_like(tone); tone[kind == 1] *= 1.12
COOL, ARC, COVE, HOLE, WARM = np.array([.215, .57, .88]), 21, 26, 2.4, np.array([1.15, .68, .33])      # the lamps' colour and their strengths; the three lights are followed apart and mixed at the end
s = kind == LIGHT; lamp = np.zeros_like(tone); lamp[s] = np.where(K[s, 1:2] > 180, ARC, COVE); tone[s] = .5; s = kind == PICTURE; hole = np.zeros_like(tone); hole[s] = lin(C[s]) * HOLE; tone[s] = .1
k3 = kind[I[:, 0]]; own = ~np.isin(k3, [LIGHT, SMALL, PICTURE]); room = mesh('room', I[own], tone, glow, L); mesh('rest', I[~own], tone, glow)
# warm light from the tickets falls in at the mouth, and a little from the next room
warm = []
for name, loc, size, rot, col, power in (('mouth', (A['x0'], -(A['z0'] - .5), 2.2), (3.4, 2.4), (np.radians(80), 0, np.pi), (1, .60, .32), 15), ('next', (A['a0'] - .5, -36.6, 1.8), (2, 2), (0, np.radians(-90), 0), (1, .8, .6), 3)):
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.color = col; l.energy = power; o = bpy.data.objects.new(name, l); o.location = loc; o.rotation_euler = rot; sc.collection.objects.link(o); warm.append(o)
img = bpy.data.images.new('light', SIZE, SIZE, float_buffer=True, is_data=True); t = room.data.materials[0].node_tree; n = t.nodes.new('ShaderNodeTexImage'); n.image = img; t.nodes.active = n; bpy.context.view_layer.objects.active = room; room.select_set(True)
def bake(**k): t0 = time.time(); bpy.ops.object.bake(margin=4, margin_type='EXTEND', use_clear=True, **k); a = np.empty(SIZE * SIZE * 4, np.float32); img.pixels.foreach_get(a); print('BAKE', k, round(time.time() - t0, 1), 's'); return a.reshape(SIZE, SIZE, 4)[::-1, :, :3].copy()
def shine(v, on):
    for o in bpy.data.objects:
        if o.type == 'MESH': used = np.unique(I[own] if o.name == 'room' else I[~own]); o.data.attributes['glow'].data.foreach_set('color', np.concatenate([v[used], np.ones((len(used), 1))], 1).astype(np.float32).ravel()); o.data.update()
    for o in warm: o.hide_render = not on
if int(rays):
    parts = []
    for v, on in ((lamp, False), (hole, False), (np.zeros_like(tone), True)): shine(v, on); parts.append(bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}))
    if keep: np.save(keep, np.stack(parts).astype(np.float16))
else: parts = np.load(keep).astype(np.float32)      # none: only mixed and written anew from what was kept
light = parts[0] * COOL + parts[1] * .6 + parts[2] * WARM
# the colours of the surfaces, laid out the same way
cy.samples = 1; at = next(x for x in t.nodes if x.type == 'ATTRIBUTE' and x.attribute_name == 'tone'); em = next(x for x in t.nodes if x.type == 'EMISSION'); so = next(x for x in t.nodes if x.type == 'OUTPUT_MATERIAL'); t.links.new(at.outputs['Color'], em.inputs['Color']); t.links.new(em.outputs[0], so.inputs['Surface']); skin = bake(type='EMIT')
# the grain of chance is smoothed away: along each rib, and both ways on flat parts, but not over an edge in the light, and not over the end of a part
def smooth(a, m, axis, far, soft):
    def run(v, guide):
        num = np.zeros_like(v); den = np.zeros(v.shape[:2]); g = guide.mean(-1) if guide is not None else None
        for d in range(-far, far + 1):
            w = np.exp(-d * d / (2 * (far / 2) ** 2)) * np.roll(m, d, axis); cut = [slice(None)] * 2; cut[axis] = slice(0, d) if d > 0 else slice(d, None)
            if d: w[tuple(cut)] = 0
            if g is not None: w = w * np.exp(-((np.roll(g, d, axis) - g) / (soft * g + 1e-4)) ** 2)
            num += np.roll(v, d, axis) * w[..., None]; den += w
        return np.where(den[..., None] > 1e-6, num / np.maximum(den, 1e-6)[..., None], v)
    return run(a, run(a, None) if far < 5 else run(run(a, None) * .5 + a * .5, None))
on = (skin.sum(-1) > 0).astype(float)
for k, c in A['chart'].items():
    q = np.s_[c[1]:c[1] + c[3], c[0]:c[0] + c[2]]; v, m = light[q], on[q]
    if k in ('vault', 'bend'): v = smooth(v, m, 0, 9, .25)
    elif min(c[2:]) > 40: v = smooth(smooth(v, m, 0, 9, .3), m, 1, 9, .3)
    else: v = smooth(v, m, 1, 9, .3)
    light[q] = v
def save(name, a, top, quality):
    h, w = a.shape[:2]; v = np.sqrt(np.clip(a / top, 0, 1)); i = bpy.data.images.new(name, w, h, is_data=True); i.pixels.foreach_set(np.concatenate([v, np.ones((h, w, 1))], 2)[::-1].astype(np.float32).ravel()); i.file_format = 'WEBP'; i.filepath_raw = os.path.join(out, name + '.webp'); i.save(quality=quality); print('SAVED', name, w, h, os.path.getsize(i.filepath_raw) // 1024, 'kB')
half = lambda a: (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4
for k, c in A['chart'].items(): q = light[c[1]:c[1] + c[3], c[0]:c[0] + c[2]].mean(-1); print('CHART', k, np.percentile(q, [5, 50, 95]).round(3).tolist(), light[c[1]:c[1] + c[3], c[0]:c[0] + c[2]].mean((0, 1)).round(3).tolist())
save('tunnel_light', light, 4, 93); save('tunnel_light_small', half(light), 4, 92)
# what is seen there: the lit surfaces, and the lamps and portholes painted in
seen = light * skin; X, Y = np.meshgrid(np.arange(SIZE) + .5, np.arange(SIZE) + .5); x, y, w, h = A['chart']['vault']; z = A['z0'] + (X - x) / w * (A['z1'] - A['z0']); s = (Y - y) / h * A['len']; inside = (Y < y + h)
for a in A['arcs']: seen[inside & (abs(z - a) < .055) & (s > .17) & (s < A['len'] / 2)] = COOL * ARC
x, y, w, h = A['chart']['bend']; a = A['a0'] + (X - x) / w * (A['a1'] - A['a0']); s = (1 - (Y - y) / h) * A['blen']; inside = (Y >= y) & (Y < y + h) & (X < x + w)
for ha, hy, col in A['holes']: d = np.hypot(a - ha, s - hy); c = lin([col >> 16 & 255, col >> 8 & 255, col & 255]); seen[inside & (d < .57)] = .01; seen[inside & (d < .36)] = c * 1.2; seen[inside & (d < .15)] = c * 6 + .3
s = (Y - y) / h * A['blen']; seen[inside & (abs(s - 2.72) < .05) & (a > A['a0'] + .5) & (a < A['a1'] - .3)] = COOL * COVE
save('tunnel_seen', half(half(np.minimum(seen, 16))), 16, 90)
