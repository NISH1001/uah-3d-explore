# The wall picture and the printed ground of the Mars gallery, both made up: a plain under a hazy sky with a dark crest to the right, and red soil with flat orange flakes seen from above.
# /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python tools/bake_mars_picture.py -- public/data/mars_picture.webp [rays]
import bpy, sys, os, math
import numpy as np
out, rays = (sys.argv[sys.argv.index('--') + 1:] + ['48'])[:2]; W, H, GH = 4096, 458, 1200      # the wall's picture above, the ground (17 by 5 metres) below it
rng = np.random.default_rng(11)
def vn(x, y, s=0):      # smooth noise 0..1
    i, j = np.floor(x), np.floor(y); f, g = x - i, y - j; f = f * f * f * (f * (f * 6 - 15) + 10); g = g * g * g * (g * (g * 6 - 15) + 10)
    def h(a, b): v = np.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - np.floor(v)
    return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g
def fbm(x, y, n=5, s=0, gain=.5):
    v = np.zeros_like(x); a = 1.; t = 0.
    for i in range(n): c, d = math.cos(i * 1.1), math.sin(i * 1.1); v += a * vn((x * c - y * d) * 2 ** i, (x * d + y * c) * 2 ** i, s + i); t += a; a *= gain
    return v / t
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.maximum(v, 1e-9) ** (1 / 2.4) - .055)

# ---- the ground from above
def ground():
    X, Y = np.meshgrid((np.arange(W) + .5) / W * 17, (np.arange(GH) + .5) / GH * 5); height = .05 * fbm(X * 1.3, Y * 1.3, 6, 3) + .012 * fbm(X * 9, Y * 9, 4, 5); n = fbm(X * .9, Y * .9, 5, 9); m = fbm(X * 6, Y * 6, 4, 21)
    col = np.stack([.085 + .090 * n + .050 * m, .034 + .038 * n + .020 * m, .022 + .023 * n + .012 * m], -1); lots = ss(.42, .62, fbm(X * .55 + 3, Y * .55, 4, 31))
    for size, share, up in ((.27, .15, .014), (.13, .17, .009), (.065, .15, .005), (.034, .10, .003)):      # flat broken flakes, in fields
        wx, wy = X / size + .45 * (fbm(X / size * 1.4, Y / size * 1.4, 3, 41) - .5) * 2, Y / size * 1.25 + .45 * (fbm(X / size * 1.4 + 9, Y / size * 1.4, 3, 43) - .5) * 2; i, j = np.floor(wx), np.floor(wy); a = np.full(X.shape, 9.); b = a.copy(); who = np.zeros(X.shape); hh = lambda p, q, s: (lambda v: v - np.floor(v))(np.sin(p * 91.7 + q * 241.3 + s) * 24634.63)
        for u in (-1, 0, 1):
            for v in (-1, 0, 1): p, q = i + u, j + v; dx, dy = p + hh(p, q, 1) - wx, q + hh(p, q, 2) - wy; t = hh(p, q, 5) * 3.14; c, s = np.cos(t), np.sin(t); d = np.maximum(abs(dx * c + dy * s) + .35 * abs(dy * c - dx * s), abs(dy * c - dx * s)); near = d < a; b = np.where(near, a, np.minimum(b, d)); who = np.where(near, hh(p, q, 7), who); a = np.where(near, d, a)
        on = (who < share * (.25 + 1.5 * lots)) * ss(.05, .11, b - a) * (a < .62); t = fbm(X * 14, Y * 14, 4, 51); tone = .75 + .5 * hh(who * 100, who * 37, 3); flake = np.stack([(.33 + .28 * t) * tone, (.125 + .14 * t) * tone, (.060 + .075 * t) * tone], -1); col = col * (1 - on[..., None]) + flake * on[..., None]; height += on * up * (1 + .3 * t)
    d = 17 / W; gx, gy = np.gradient(height, d, axis=1), np.gradient(height, 5 / GH, axis=0); light = np.clip((.62 - gx * .8 - gy * .55) / np.sqrt(1 + gx ** 2 + gy ** 2) / .62, .25, 1.7); return col * light[..., None]

# ---- the view: one stands 1.7 m over a plain; round the horizon by angle, far things paler
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.samples = int(rays); cy.use_denoising = True; cy.max_bounces = 3; sc.render.threads_mode = 'FIXED'; sc.render.threads = 4
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices()
    for q in pr.devices: q.use = True
    cy.device = 'GPU'
except Exception as e: print('no graphics card', e)
WIDE, LOW, HIGH = math.radians(152), math.radians(-6.4), math.radians(10.6); sky = (.62, .385, .265)
nt = 2200; nr = 620; t = np.linspace(-WIDE / 2 - .03, WIDE / 2 + .03, nt); r = 9 * (420 / 9) ** np.linspace(0, 1, nr); T, R = np.meshgrid(t, r); X, Y = np.sin(T) * R, np.cos(T) * R; share = (T + WIDE / 2) / WIDE
crest = ss(.50, .63, share) * (1 - ss(.66, .92, share)) ; far = np.exp(-((R - 150) / 58) ** 2); rough = fbm(X * .05, Y * .05, 6, 61)
Z = .28 * (fbm(X * .22, Y * .22, 5, 71) - .5) * np.minimum(1, R / 20) + far * (crest * 18.5 * (.8 + .4 * rough) + 1.5 * rough) + ss(230, 400, R) * (4 + 7 * fbm(share * 9, R * 0 + 1, 5, 81)); ledges = far * crest; Z += ledges * 1.5 * (np.abs((Z * .42 + 1.4 * rough) % 1 - .5) * 2 - .5) * ss(.35, .8, ledges); Z += ledges * 1.4 * (fbm(X * .35, Y * .35, 5, 91) - .5)
def mesh(name, v, f, smooth=True):
    m = bpy.data.meshes.new(name); m.vertices.add(len(v)); m.vertices.foreach_set('co', v.astype(np.float32).ravel()); m.loops.add(f.size); m.loops.foreach_set('vertex_index', f.ravel()); m.polygons.add(len(f)); m.polygons.foreach_set('loop_start', np.arange(len(f)) * f.shape[1]); m.polygons.foreach_set('loop_total', np.full(len(f), f.shape[1])); m.polygons.foreach_set('use_smooth', np.full(len(f), smooth)); m.update(); return m
idx = np.arange(nt * nr).reshape(nr, nt); quads = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
def look(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; o, mix, d, e, a, cam, mr = N('ShaderNodeOutputMaterial'), N('ShaderNodeMixShader'), N('ShaderNodeBsdfDiffuse'), N('ShaderNodeEmission'), N('ShaderNodeAttribute'), N('ShaderNodeCameraData'), N('ShaderNodeMath'); a.attribute_name = 'tone'; e.inputs['Color'].default_value = (*sky, 1); mr.operation = 'MULTIPLY'; mr.inputs[1].default_value = -1 / 850
    ex, one = N('ShaderNodeMath'), N('ShaderNodeMath'); ex.operation = 'EXPONENT'; one.operation = 'SUBTRACT'; one.inputs[0].default_value = 1; L = t.links.new; L(cam.outputs['View Distance'], mr.inputs[0]); L(mr.outputs[0], ex.inputs[0]); L(ex.outputs[0], one.inputs[1]); L(one.outputs[0], mix.inputs[0]); L(a.outputs['Color'], d.inputs['Color']); L(d.outputs[0], mix.inputs[1]); L(e.outputs[0], mix.inputs[2]); L(mix.outputs[0], o.inputs['Surface']); return m
stuff = look('soil')
def tone(m, c): a = m.attributes.new('tone', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([c, np.ones((len(c), 1))], 1).astype(np.float32).ravel()); m.materials.append(stuff)
n, k = fbm(X * .12, Y * .12, 6, 101), fbm(X * 1.4, Y * 1.4, 4, 111); c = np.stack([.040 + .100 * n + .052 * k, .016 + .044 * n + .024 * k, .013 + .034 * n + .018 * k], -1); steep = ss(.18, .62, ledges) * ss(.38, .56, fbm(X * .13, Y * .13 + Z * .5, 6, 121)); c = c * (1 - .78 * steep[..., None]) + np.array([.035, .022, .016]) * steep[..., None]; g = mesh('land', np.stack([X, Y, Z], -1).reshape(-1, 3), quads); tone(g, c.reshape(-1, 3)); sc.collection.objects.link(bpy.data.objects.new('land', g))
# stones of a few shapes, strewn; more of them near, small ones in fields
kinds = []
for q in range(7):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4); o = bpy.context.object; m = o.data; v = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
    for _ in range(11): d = rng.normal(size=3); d /= np.linalg.norm(d); s = v @ d; lim = rng.uniform(.45, .85); v -= np.outer(np.maximum(0, s - lim), d) * .92      # broken faces
    v *= 1 + .10 * (fbm(v[:, 0] * 3 + q, v[:, 1] * 3 + v[:, 2] * 2, 4, 131) - .5)[:, None]; v *= [1, rng.uniform(.7, 1), rng.uniform(.42, .7)]; m.vertices.foreach_set('co', v.ravel()); w = fbm(v[:, 0] * 4, v[:, 1] * 4 + v[:, 2] * 3, 4, 141); a = m.attributes.new('tone', 'FLOAT_COLOR', 'POINT'); dust = ss(.1, .5, v[:, 2])[:, None]; cc = np.stack([.12 + .08 * w, .058 + .040 * w, .040 + .028 * w], -1) * (1 - dust * .6) + np.array([.16, .066, .046]) * dust * .6; a.data.foreach_set('color', np.concatenate([cc, np.ones((len(cc), 1))], 1).astype(np.float32).ravel()); m.materials.append(stuff); m.polygons.foreach_set('use_smooth', np.zeros(len(m.polygons), bool)); kinds.append(m); bpy.data.objects.remove(o)
for i in range(9000):
    d = 11 * (170 / 11) ** (rng.random() ** 1.15); a = rng.uniform(-WIDE / 2, WIDE / 2); x, y = math.sin(a) * d, math.cos(a) * d
    if fbm(np.array([x * .09]), np.array([y * .09]), 3, 151)[0] < .40 + .2 * rng.random(): continue
    s = min(.9, .035 * (1 - rng.random()) ** -.62) * (1 + d / 45); o = bpy.data.objects.new('s', kinds[rng.integers(7)]); u = (a + WIDE / 2 + .03) / (WIDE + .06) * (nt - 1); w = math.log(d / 9) / math.log(420 / 9) * (nr - 1); o.location = (x, y, Z[int(w), int(u)] + s * .12); o.scale = (s, s, s); o.rotation_euler = (rng.uniform(-.2, .2), rng.uniform(-.2, .2), rng.uniform(0, 6.3)); sc.collection.objects.link(o)
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.4; sun.angle = .05; sun.color = (1, .90, .78); o = bpy.data.objects.new('sun', sun); o.rotation_euler = (math.radians(48), 0, math.radians(-62)); sc.collection.objects.link(o)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.85, .66, .54, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .62
cam = bpy.data.cameras.new('c'); cam.type = 'PANO'; pan = cam if hasattr(cam, 'panorama_type') else cam.cycles; pan.panorama_type = 'EQUIRECTANGULAR'; pan.longitude_min, pan.longitude_max, pan.latitude_min, pan.latitude_max = -WIDE / 2, WIDE / 2, LOW, HIGH; co = bpy.data.objects.new('c', cam); co.location = (0, 0, 1.75); co.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(co); sc.camera = co
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'; tmp = out + '.exr'; sc.render.filepath = tmp; bpy.ops.render.render(write_still=True)
i = bpy.data.images.load(tmp); a = np.empty(W * H * 4, np.float32); i.pixels.foreach_get(a); a = a.reshape(H, W, 4)[::-1]; os.remove(tmp)
v = np.linspace(1, 0, H)[:, None]; u = np.linspace(0, 1, W)[None]; pale = np.array([.88, .57, .37]) * (1 - v[..., None]) + np.array([.76, .44, .265]) * v[..., None]; air = pale * (.94 + .10 * fbm(u * 5 + v * 0, v * 1.2 + u * 0, 4, 161))[..., None]
view = a[..., :3] + air * (1 - a[..., 3:]); full = np.concatenate([view, ground()], 0); full = srgb(np.clip(full, 0, 1)); print('RANGE', full[:H].mean((0, 1)).round(3), full[H:].mean((0, 1)).round(3))
sc.view_settings.view_transform = 'Standard'; p = bpy.data.images.new('p', W, H + GH, is_data=True); p.pixels.foreach_set(np.concatenate([full, np.ones((H + GH, W, 1))], 2)[::-1].astype(np.float32).ravel()); p.file_format = 'WEBP'; p.filepath_raw = out; p.save(quality=72); print('SAVED', os.path.getsize(out) // 1024, 'kB')
# half the size, for phones
small = out.replace('.webp', '_small.webp'); p.scale(W // 2, (H + GH) // 2); p.filepath_raw = small; p.save(quality=72); print('SAVED', os.path.getsize(small) // 1024, 'kB')
