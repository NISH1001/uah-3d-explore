"""Hominin skull casts for Atlas's table: simplified sculpts that keep each species' tell-tale proportions.
  blender -b --factory-startup -P tools/build_skulls.py      (faces +Y, sits on z = 0, metres)"""
import bpy, bmesh, math, sys
from pathlib import Path
from mathutils import Vector, noise
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_people import hull, tube, sel
OUT = Path(__file__).resolve().parent.parent/'public/models/skulls.glb'
# w l h: braincase half sizes; cz: its centre height; brow: ridge radius; slope: how far the forehead falls back; prog: jaw forward; fw: face half width; crest: sagittal crest
SP = {
 'sapiens':     dict(w=.069, l=.090, h=.070, cz=.103, brow=.0062, slope=.000, prog=.004, fw=.046, orb=.0185, crest=0),
 'neanderthal': dict(w=.074, l=.102, h=.060, cz=.092, brow=.0125, slope=.014, prog=.022, fw=.050, orb=.0205, crest=0),
 'kabwe':       dict(w=.069, l=.100, h=.057, cz=.092, brow=.0160, slope=.020, prog=.022, fw=.053, orb=.0205, crest=0),
 'erectus':     dict(w=.066, l=.092, h=.050, cz=.083, brow=.0130, slope=.022, prog=.026, fw=.049, orb=.0185, crest=.004),
 'afarensis':   dict(w=.050, l=.066, h=.043, cz=.074, brow=.0090, slope=.020, prog=.042, fw=.045, orb=.0165, crest=.004),
 'paranthropus':dict(w=.050, l=.068, h=.040, cz=.078, brow=.0110, slope=.024, prog=.026, fw=.056, orb=.0165, crest=.014),
 'sahelanthropus':dict(w=.048, l=.072, h=.036, cz=.074, brow=.0165, slope=.020, prog=.024, fw=.048, orb=.0165, crest=.004),
}
def build(name, s):
    w, l, h, cz, b, fw, pg, o = (s[k] for k in ('w', 'l', 'h', 'cz', 'brow', 'fw', 'prog', 'orb')); yb = l*.80-s['slope']*.3; zo = cz-h*.30; zt = .012; P = []
    P += [hull(((0, -.014, cz), (w, l*.96, h)), ((0, -l*.42, cz-h*.12), (w*.92, l*.56, h*.74)), seg=28), hull(((0, l*.45-s['slope'], cz+h*.10), (w*.72, l*.34, h*.62)), ((0, yb-.022, zo+.012), (fw*.86, .02, .018)), seg=24)]
    P += tube([(x*fw*1.02, yb-.017*abs(x)**2.2*1.4+.001, zo+o*1.02+b*.35-.007*abs(x)**2) for x in (-1, -.75, -.45, -.18, .18, .45, .75, 1)], b)
    P += [hull(((x*fw*.95, yb-.012-.017*abs(x)**2.2*1.4, zo+o*1.02+b*.35-.007*x*x), b*.85), ((x*w*.80, yb-.048, zo+o+h*.18), .012), seg=10) for x in (-.9, -.6, -.3, 0, .3, .6, .9)]
    P += [hull(((-.6*fw, yb-.018, zo-o*.9), .012), ((.6*fw, yb-.018, zo-o*.9), .012), ((-.022, yb+pg*.75, zt+.014), .0105), ((.022, yb+pg*.75, zt+.014), .0105), ((0, yb-.002, zo+.002), (.012, .012, .018)), ((-.024, yb-.03, zt+.014), .010), ((.024, yb-.03, zt+.014), .010))]
    P += tube([(0, yb+.004, zo+o*.8), (0, yb+.010, zo+.001), (0, yb+.0135, zo-o*.55)], .0052)
    for d in (-1, 1):
        P += tube([(d*fw*1.0, yb-.020, zo+o*.9), (d*fw*1.04, yb-.022, zo), (d*fw*.92, yb-.012, zo-o*1.05), (d*fw*.55, yb-.004, zo-o*1.15)], .0072)
        P += tube([(d*fw*1.02, yb-.022, zo-o*.8), (d*(max(w, fw)+.007), yb-.058, zo-o*.95), (d*(w*.98), -.004, zo-o*.95), (d*w*.93, -.022, zo-o*.8)], .0058)
        P += [hull(((d*w*.78, -.026, cz-h*.55), .015), ((d*w*.74, -.022, cz-h*.95), .008))]
        P += [hull(((d*.0175, yb-.004, zo-o*.6), .006), ((d*.022, yb+pg*.6, zt+.012), .0075))]
    if s['crest']: P += tube([(0, y, cz+h*math.sqrt(max(0, 1-((y+.014)/(l*.96))**2))+s['crest']*.45*math.sin(math.pi*t)) for t in [i/8 for i in range(9)] for y in [l*.42-t*l*1.15]], .0050+s['crest']*.22)
    n = 14   # tooth row
    for i in range(n):
        a = math.pi*(i+.5)/n; x, y = -math.cos(a)*.0255*(fw/.047), yb+pg*.75-.040+math.sin(a)*.046; front = abs(math.cos(a)) < .5; big = 1.25 if name == 'paranthropus' and not front else 1
        P += [hull(((x, y, zt+.004), (.0036*big, .0036*big, .005)), ((x, y, zt-(.004 if not front else .0055)), (.0031*big, .0029*big, .003)), seg=8)]
    sel(P); bpy.ops.object.join(); k = bpy.context.object; k.data.remesh_voxel_size = .0017; bpy.ops.object.voxel_remesh(); m = k.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = 11; bpy.ops.object.modifier_apply(modifier='s')
    cut = []
    for d in (-1, 1): cut += [hull(((d*fw*.54, yb+.016, zo-.001), (o*1.0, .012, o*.90)), ((d*fw*.50, yb-.030, zo), (o*.55, .010, o*.5)), seg=20)]
    cut += [hull(((0, yb+.010+pg*.2, zo-o*.55), (.0045, .014, .004)), ((-.0105, yb+.010+pg*.45, zo-o*1.38), (.0048, .018, .0055)), ((.0105, yb+.010+pg*.45, zo-o*1.38), (.0048, .018, .0055)), seg=14)]
    cut += [hull(((0, -.030, cz-h*1.0), (.014, .018, .016)))]   # foramen magnum
    for c in cut:
        m = k.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.object = c; bpy.context.view_layer.objects.active = k; bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(c)
    k.data.update()
    for v in k.data.vertices: p = v.co*55; v.co += v.normal*(.0009*noise.noise(p)+.0011*noise.noise(p*.4+Vector((len(name), 0, 0))))
    m = k.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, 11000/max(1, len(k.data.polygons)*2)); bpy.ops.object.modifier_apply(modifier='d'); z = min(v.co.z for v in k.data.vertices)
    for v in k.data.vertices: v.co.z -= z
    lay = k.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')   # shade the hollows
    for v in k.data.vertices:
        x, y, zz = abs(v.co.x), v.co.y, v.co.z+z; e = math.hypot((x-fw*.53)/(o*1.02), (zz-zo)/(o*.95)); q = max(0, min(1, (1.02-e)*3))*max(0, min(1, (yb-.001-y)/.022))*(y > 0)
        nh = max(0, 1-math.hypot(x/.013, (zz-(zo-o*1.05))/.014))*max(0, min(1, (yb+pg*.45-.002-y)/.010))*(y > yb-.05); t = 1-.86*max(q, min(1, nh*2)); lay.data[v.index].color = (.78*t, .755*t, .70*t, 1)
    k.data.color_attributes.active_color = lay; k.data.materials.clear(); k.data.materials.append(bpy.data.materials.get('Cast') or bpy.data.materials.new('Cast')); k.data.shade_smooth(); k.name = k.data.name = name; print('SKULL', name, len(k.data.polygons), [round(x, 3) for x in k.dimensions]); return k
bpy.ops.wm.read_factory_settings(use_empty=True)
for n, s in SP.items(): build(n, s)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=str(OUT), use_selection=True, export_yup=True, export_animations=False, export_materials='PLACEHOLDER', export_texcoords=False, export_vertex_color='ACTIVE')
