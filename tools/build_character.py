"""The ink figure: one smooth skinned mesh, plus eyes.
  blender -b --factory-startup -P tools/build_character.py
Faces +Y in Blender, which is forward (-Z) in the game."""
import bpy, math
from pathlib import Path
from mathutils import Vector
OUT = Path(__file__).resolve().parent.parent/'public/models'
SHAPES = {   # half widths in metres
  'figure': dict(sh=.178, shr=.060, chest=.105, waist=.088, hip=.088, hipr=.080, arm=.043, thigh=.072, neck=.052, k=1.0),
}
def hull(spheres):
    bpy.ops.object.select_all(action='DESELECT'); obs = []
    for (x, y, z), r in spheres:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, radius=1, location=(x, y, z)); o = bpy.context.object
        o.scale = r if isinstance(r, tuple) else (r, r, r); obs.append(o)
    for o in obs: o.select_set(True)
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.convex_hull(); bpy.ops.object.mode_set(mode='OBJECT'); return o
def build(name, s):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sh, w = s['sh'], s['waist']; J = {}
    parts = [
      hull([((0, -.028, 1.585), (.128, .142, .128)), ((0, .062, 1.475), (.070, .062, .062))]),              # long cranium, small chin
      hull([((0, -.01, 1.45), s['neck']), ((0, -.012, 1.30), s['neck']*1.12)]),
      hull([((0, -.012, 1.315), s['neck']*1.25), ((-sh, 0, 1.245), s['shr']), ((sh, 0, 1.245), s['shr'])]), # sloping shoulders
      hull([((-sh+.012, 0, 1.235), s['shr']), ((sh-.012, 0, 1.235), s['shr']), ((-w*.75, 0, 1.03), (.055, .078, .06)), ((w*.75, 0, 1.03), (.055, .078, .06)), ((0, .008, 1.17), (s['chest'], .098, .08))]),
      hull([((-w*.75, 0, 1.03), (.055, .078, .06)), ((w*.75, 0, 1.03), (.055, .078, .06)), ((-s['hip']*.75, 0, .90), s['hipr']), ((s['hip']*.75, 0, .90), s['hipr'])]),
    ]
    for d in (-1, 1):
        el, ha = (d*(sh+.10), 0, 1.0), (d*(sh+.185), .012, .765); T = s['thigh']; hx = d*(s['hip']*.75+.012)
        parts += [hull([((d*(sh+.006), 0, 1.24), s['arm']*1.12), (el, s['arm']*.88)]), hull([(el, s['arm']*.88), (ha, s['arm']*.74)]), hull([(ha, s['arm']*.78), ((d*(sh+.212), .02, .685), s['arm']*.62)]),
                  hull([((hx, 0, .87), T), ((hx, .004, .48), T*.72)]), hull([((hx, .004, .48), T*.72), ((hx, -.006, .09), T*.52)]), hull([((hx, -.012, .048), .042), ((hx, .115, .036), .034)])]
        t = 'L' if d < 0 else 'R'; J.update({f'arm{t}': ((d*sh, 0, 1.24), el), f'fore{t}': (el, (d*(sh+.212), .02, .685)), f'thigh{t}': ((hx, 0, .88), (hx, .004, .48)), f'shin{t}': ((hx, .004, .48), (hx, -.006, .06))})
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); b = bpy.context.object; b.name = 'Body'
    b.data.remesh_voxel_size = .0085; bpy.ops.object.voxel_remesh()
    m = b.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = 14; bpy.ops.object.modifier_apply(modifier='s')
    m = b.modifiers.new('d', 'DECIMATE'); m.ratio = .28; bpy.ops.object.modifier_apply(modifier='d'); bpy.ops.object.shade_smooth()
    eyes = []
    for d in (-1, 1):
        ok, p, n, _ = b.ray_cast(Vector((d*.052, .6, 1.548)), Vector((0, -1, 0))); assert ok
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=1, location=p); e = bpy.context.object
        e.scale = (.0185, .0315, .006); e.rotation_mode = 'QUATERNION'; e.rotation_quaternion = n.to_track_quat('Z', 'Y'); bpy.ops.object.shade_smooth(); eyes.append(e)
    bpy.ops.object.select_all(action='DESELECT')
    for e in eyes: e.select_set(True)
    bpy.context.view_layer.objects.active = eyes[0]; bpy.ops.object.join(); eye = bpy.context.object; eye.name = 'Eyes'; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.armature_add(); a = bpy.context.object; a.name = 'Rig'; bpy.ops.object.mode_set(mode='EDIT'); eb = a.data.edit_bones; eb.remove(eb[0])
    def bone(n, h, t, par=None):
        x = eb.new(n); x.head, x.tail = h, t; x.parent = eb[par] if par else None
    bone('hips', (0, 0, .92), (0, 0, 1.04)); bone('spine', (0, 0, 1.04), (0, 0, 1.30), 'hips'); bone('head', (0, -.01, 1.36), (0, -.01, 1.68), 'spine')
    for t in 'LR':
        bone('arm'+t, *J['arm'+t], 'spine'); bone('fore'+t, *J['fore'+t], 'arm'+t); bone('thigh'+t, *J['thigh'+t], 'hips'); bone('shin'+t, *J['shin'+t], 'thigh'+t)
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.select_all(action='DESELECT'); b.select_set(True); a.select_set(True); bpy.context.view_layer.objects.active = a; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    g = eye.vertex_groups.new(name='head'); g.add(range(len(eye.data.vertices)), 1, 'REPLACE'); eye.parent = a; eye.modifiers.new('a', 'ARMATURE').object = a
    loose = sum(1 for v in b.data.vertices if not sum(x.weight for x in v.groups)); a.scale = (s['k'],)*3
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=str(OUT/f'{name}.glb'), use_selection=True, export_yup=True, export_animations=False, export_materials='NONE', export_texcoords=False)
    print('FIGURE', name, 'verts', len(b.data.vertices), 'unweighted', loose)
for n, s in SHAPES.items(): build(n, s)
