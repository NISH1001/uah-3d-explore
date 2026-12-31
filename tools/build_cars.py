"""Everyday cars, shaped from measured proportions: subdivided cages with panels cut in. Unofficial likenesses, no logos.
  blender -b --factory-startup -P tools/build_cars.py
Nose towards +Y in Blender, which is -Z in the game. One object per material: <model>_<Material>."""
import bpy, bmesh, math, json
from pathlib import Path
from mathutils import Vector
ROOT = Path(__file__).resolve().parent.parent; OUT = ROOT/'models'   # then: node tools/build_sports.mjs (puts the Porsche and the Corvette back in), npm run models
MATS = ['Paint', 'Glass', 'Dark', 'Head', 'Tail', 'Chrome', 'Plate', 'Trim', 'Livery', 'Red', 'Blue', 'Amber']
def ip(p, x):
    if x <= p[0][0]: return p[0][1]
    for (a, u), (b, v) in zip(p, p[1:]):
        if x <= b: t = (x-a)/(b-a); return u+(v-u)*t
    return p[-1][1]
# x: metres ahead of centre. deck: hood, belt and boot line. roof: roofline. cab: glass base front/rear. All heights from the ground.
C = {
 'model3': dict(L=4.69, W=1.85, wb=2.875, wx=.06, r=.335, sill=.20, deck=[(-2.34, .98), (-2.0, 1.05), (-1.3, 1.02), (0, .93), (.95, .93), (1.6, .82), (2.05, .70), (2.34, .57)], cab=(1.28, -1.95), top=(.32, -.72), roof=[(-.72, 1.40), (-.3, 1.435), (.32, 1.415)], tum=.70, side=[[(1.0, .97), (.28, 1.34), (-.62, 1.35), (-1.42, 1.06), (-1.35, 1.0)]], glassroof=True,
   head=[(.50, .60), (.84, .70), (.80, .75), (.46, .66)], tail=[(.42, .88), (.86, .85), (.86, .96), (.42, .97)], grille=[], intake=[(-.55, .24), (.55, .24), (.5, .32), (-.5, .32)], badge='MODEL 3'),
 'modely': dict(L=4.75, W=1.92, wb=2.89, wx=.04, r=.36, sill=.24, deck=[(-2.37, 1.08), (-2.0, 1.14), (-1.3, 1.10), (0, 1.02), (.95, 1.03), (1.6, .92), (2.05, .80), (2.37, .64)], cab=(1.36, -2.18), top=(.42, -.98), roof=[(-.98, 1.57), (-.4, 1.62), (.42, 1.585)], tum=.70, side=[[(1.08, 1.07), (.38, 1.50), (-.86, 1.51), (-1.70, 1.21), (-1.62, 1.11)]], glassroof=True,
   head=[(.52, .68), (.87, .79), (.83, .84), (.48, .74)], tail=[(.44, .97), (.9, .94), (.9, 1.05), (.44, 1.06)], grille=[], intake=[(-.58, .28), (.58, .28), (.52, .37), (-.52, .37)], badge='MODEL Y'),
 'accord': dict(L=4.96, W=1.86, wb=2.83, wx=.10, r=.335, sill=.20, deck=[(-2.48, .96), (-2.1, 1.03), (-1.5, 1.01), (-.2, .93), (.75, .95), (1.5, .89), (2.15, .80), (2.48, .70)], cab=(1.0, -1.98), top=(.05, -.90), roof=[(-.90, 1.39), (-.45, 1.445), (.05, 1.43)], tum=.70, side=[[(.76, .98), (.02, 1.36), (-.80, 1.355), (-1.55, 1.06), (-1.5, 1.0)]],
   head=[(.50, .68), (.88, .70), (.88, .76), (.50, .76)], tail=[(0, .86), (.88, .86), (.88, .92), (0, .92)], grille=[(-.50, .46), (.50, .46), (.52, .74), (-.52, .74)], intake=[(-.62, .23), (.62, .23), (.58, .33), (-.58, .33)], badge='ACCORD'),
 'accord07': dict(L=4.86, W=1.82, wb=2.74, wx=.06, r=.32, sill=.19, deck=[(-2.43, 1.00), (-2.1, 1.07), (-1.5, 1.05), (-.2, .94), (.80, .96), (1.5, .88), (2.1, .77), (2.43, .62)], cab=(1.12, -1.72), top=(.18, -.80), roof=[(-.80, 1.395), (-.35, 1.45), (.18, 1.43)], tum=.71, side=[[(.88, .99), (.16, 1.36), (-.70, 1.365), (-1.28, 1.11), (-1.24, 1.01)]],
   head=[(.42, .62), (.86, .70), (.84, .80), (.40, .71)], tail=[(.36, .90), (.87, .86), (.87, 1.00), (.52, 1.01)], grille=[(-.34, .55), (.34, .55), (.38, .69), (-.38, .69)], intake=[(-.58, .24), (.58, .24), (.52, .36), (-.52, .36)], badge='ACCORD'),
 'camry': dict(L=4.90, W=1.84, wb=2.825, wx=.07, r=.335, sill=.20, deck=[(-2.45, .99), (-2.15, 1.06), (-1.6, 1.04), (-.2, .93), (.80, .95), (1.5, .87), (2.1, .77), (2.45, .62)], cab=(1.06, -1.78), top=(.10, -.85), roof=[(-.85, 1.39), (-.4, 1.445), (.10, 1.425)], tum=.70, side=[[(.82, .98), (.08, 1.355), (-.74, 1.36), (-1.32, 1.10), (-1.28, 1.0)]],
   head=[(.44, .67), (.88, .68), (.86, .77), (.44, .71)], tail=[(.42, .87), (.88, .84), (.88, .97), (.42, .94)], grille=[(-.70, .26), (.70, .26), (.56, .52), (-.56, .52)], intake=[], badge='CAMRY'),
 'cx5': dict(L=4.58, W=1.84, wb=2.70, wx=.03, r=.36, sill=.26, deck=[(-2.29, 1.12), (-1.95, 1.17), (-1.2, 1.12), (0, 1.05), (.80, 1.07), (1.45, 1.01), (1.95, .93), (2.29, .80)], cab=(1.10, -2.12), top=(.28, -1.50), roof=[(-1.50, 1.60), (-.6, 1.675), (.28, 1.645)], tum=.72, side=[[(.86, 1.10), (.24, 1.56), (-1.22, 1.54), (-1.74, 1.28), (-1.70, 1.17)]], clad=True,
   head=[(.44, .83), (.88, .84), (.88, .92), (.44, .89)], tail=[(.40, 1.00), (.88, .98), (.88, 1.08), (.40, 1.07)], grille=[(-.28, .48), (.28, .48), (.46, .70), (.44, .88), (-.44, .88), (-.46, .70)], intake=[(-.62, .29), (.62, .29), (.58, .39), (-.58, .39)], badge='CX-5'),
 'rav4': dict(L=4.60, W=1.855, wb=2.69, wx=.03, r=.365, sill=.27, deck=[(-2.30, 1.13), (-2.05, 1.16), (-1.2, 1.12), (0, 1.07), (.82, 1.09), (1.45, 1.05), (1.98, .99), (2.30, .86)], cab=(1.08, -2.14), top=(.34, -1.62), roof=[(-1.62, 1.655), (-.6, 1.70), (.34, 1.665)], tum=.75, side=[[(.86, 1.12), (.30, 1.58), (-1.32, 1.58), (-1.80, 1.36), (-1.74, 1.18)]], clad=True,
   head=[(.50, .86), (.88, .85), (.88, .95), (.50, .94)], tail=[(.46, 1.01), (.88, 1.00), (.88, 1.10), (.46, 1.07)], grille=[(-.50, .72), (.50, .72), (.46, .93), (-.46, .93)], intake=[(-.62, .36), (.62, .36), (.52, .62), (-.52, .62)], badge='RAV4'),
 'f150': dict(L=5.88, W=2.03, wb=3.69, wx=.02, r=.40, sill=.38, deck=[(-2.94, 1.33), (-1.0, 1.33), (.95, 1.33), (1.6, 1.30), (2.5, 1.26), (2.94, 1.14)], cab=(1.42, -.92), top=(.70, -.72), roof=[(-.72, 1.90), (0, 1.945), (.70, 1.91)], tum=.80, side=[[(1.18, 1.38), (.66, 1.83), (-.62, 1.83), (-.70, 1.38)]], bed=(-2.80, -1.02), blunt=True,
   head=[(.66, .92), (.98, .92), (.98, 1.16), (.66, 1.16)], tail=[(.80, .92), (1.0, .92), (1.0, 1.24), (.80, 1.24)], grille=[(-.62, .80), (.62, .80), (.64, 1.14), (-.64, 1.14)], intake=[(-.55, .46), (.55, .46), (.55, .56), (-.55, .56)], badge='F-150'),
}
C['sierra'] = dict(L=6.05, W=2.07, wb=3.90, wx=.03, r=.435, sill=.50, deck=[(-3.02, 1.47), (-1.0, 1.47), (.95, 1.47), (1.6, 1.45), (2.6, 1.42), (3.02, 1.33)], cab=(1.46, -.95), top=(.74, -.76), roof=[(-.76, 2.03), (0, 2.07), (.74, 2.04)], tum=.81, side=[[(1.2, 1.52), (.70, 1.96), (-.66, 1.96), (-.74, 1.52)]], bed=(-2.88, -1.06), blunt=True,
   head=[(.72, .98), (1.0, .98), (1.0, 1.30), (.72, 1.30)], tail=[(.82, 1.02), (1.02, 1.02), (1.02, 1.38), (.82, 1.38)], grille=[(-.66, .82), (.66, .82), (.68, 1.32), (-.68, 1.32)], intake=[(-.6, .58), (.6, .58), (.6, .70), (-.6, .70)], badge='SIERRA')
C['explorer'] = dict(L=5.05, W=2.00, wb=3.025, wx=.05, r=.385, sill=.28, deck=[(-2.52, 1.18), (-2.2, 1.22), (-1.3, 1.17), (0, 1.12), (.95, 1.14), (1.6, 1.10), (2.15, 1.03), (2.52, .90)], cab=(1.20, -2.36), top=(.42, -1.85), roof=[(-1.85, 1.72), (-.6, 1.78), (.42, 1.75)], tum=.75, side=[[(.98, 1.17), (.38, 1.66), (-1.55, 1.65), (-2.02, 1.42), (-1.96, 1.24)]], clad=True,
   head=[(.52, .88), (.95, .89), (.95, .99), (.52, .97)], tail=[(.50, 1.05), (.95, 1.04), (.95, 1.16), (.50, 1.13)], grille=[(-.50, .60), (.50, .60), (.48, .94), (-.48, .94)], intake=[(-.66, .32), (.66, .32), (.6, .46), (-.6, .46)], badge='EXPLORER')
C['police'] = dict(C['explorer'], livery='UAH POLICE', sub='UNIVERSITY POLICE', beacon=('Red', 'Blue'))
C['parking'] = dict(C['rav4'], livery='PARKING', sub='PARKING ENFORCEMENT', beacon=('Amber', 'Amber'))
def lattice(nx, ny, nz, f):   # skin of a box lattice
    bm = bmesh.new(); V = {}
    def v(i, j, k):
        if (i, j, k) not in V: V[i, j, k] = bm.verts.new(f(i, j, k))
        return V[i, j, k]
    for a, b, c, g in ((ny, nz, nx, lambda p, q, r: (r, p, q)), (nz, nx, ny, lambda p, q, r: (q, r, p)), (nx, ny, nz, lambda p, q, r: (p, q, r))):
        for e in (0, c-1):
            for p in range(a-1):
                for q in range(b-1):
                    vs = [v(*g(p, q, e)), v(*g(p+1, q, e)), v(*g(p+1, q+1, e)), v(*g(p, q+1, e))]; bm.faces.new(vs if e else vs[::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return bm
def subd(bm, n):
    me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('c', me); bpy.context.collection.objects.link(o); m = o.modifiers.new('s', 'SUBSURF'); m.levels = n
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='s'); return o
def cutter(o, kind, **k):
    if kind == 'cyl': bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=k['r'], depth=k['d'], location=k['at'], rotation=(0, math.pi/2, 0))
    else: bpy.ops.mesh.primitive_cube_add(size=1, location=k['at']); bpy.context.object.scale = k['size']
    c = bpy.context.object; bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); c.data.materials.clear()
    m = o.modifiers.new('b', 'BOOLEAN'); m.object = c; m.solver = 'EXACT'; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(c)
def inside(poly, a, b):
    s = 0
    for (x0, y0), (x1, y1) in zip(poly, poly[1:]+poly[:1]):
        c = (x1-x0)*(b-y0)-(y1-y0)*(a-x0)
        if abs(c) < 1e-9: continue
        if s and (c > 0) != (s > 0): return False
        s = c
    return True
def panel(bm, axes, poly, where, mat, only=(0,)):   # cut a polygon, seen along one axis, into the skin
    u, w = axes; other = 3-u-w
    for (x0, y0), (x1, y1) in zip(poly, poly[1:]+poly[:1]):
        fs = [f for f in bm.faces if where(f.calc_center_median(), f.normal)]; g = set(fs); [g.update(f.edges, f.verts) for f in fs]
        co = Vector((0, 0, 0)); co[u], co[w] = x0, y0; n = Vector((0, 0, 0)); n[u], n[w] = y1-y0, x0-x1
        if n.length > 1e-6: bmesh.ops.bisect_plane(bm, geom=list(g), plane_co=co, plane_no=n.normalized(), dist=1e-5)
    for f in bm.faces:
        c = f.calc_center_median()
        if f.material_index in only and where(c, f.normal) and inside(poly, c[u], c[w]): f.material_index = MATS.index(mat)
def grow(poly, d):
    cx, cy = sum(p[0] for p in poly)/len(poly), sum(p[1] for p in poly)/len(poly); return [(x+math.copysign(d, x-cx), y+math.copysign(d, y-cy)) for x, y in poly]
def build(name, c):
    L, W, r, deck = c['L'], c['W'], c['r'], c['deck']; ax = [c['wx']+c['wb']/2, c['wx']-c['wb']/2]; blunt = c.get('blunt'); H = L/2
    xs = [-H, -H+.10, -H+.45]+[ -H+.45+(L-.9)*i/9 for i in range(1, 9)]+[H-.45, H-.10, H]; nx = len(xs); ys = [-1, -.72, -.3, .3, .72, 1]
    def body(i, j, k):
        x, t = xs[i], ys[j]; e = max(0, (abs(x)-(H-.75))/.75); hw = W/2*1.025*(1-(.05 if blunt else .16)*e**2.2); top = ip(deck, x); z = [c['sill'], c['sill']+.13, c['sill']+(top-c['sill'])*.55, top-.075, top+.012][k]
        side = [.93, .985, 1.0, .965, .885][k]; y = t*hw*side
        if k == 4: z += .028*(1-t*t)
        if i in (0, nx-1): s = 1 if i else -1; x -= s*((.05 if blunt else .17)*abs(t)**2.4+[.07, .0, .0, .035, .13 if s > 0 and not blunt else .05][k]); x += s*.02
        return (y, x, z)
    o = subd(lattice(nx, 6, 5, body), 2)
    if 'bed' in c: a, b = c['bed']; cutter(o, 'box', at=(0, (a+b)/2, 1.3), size=(W-.34, b-a, 1.0))
    for a in ax: cutter(o, 'cyl', r=r+.055, d=W+.4, at=(0, a, r+.01))
    o.data.materials.clear(); [o.data.materials.append(bpy.data.materials.get(m) or bpy.data.materials.new(m)) for m in MATS]
    bm = bmesh.new(); bm.from_mesh(o.data)
    for f in bm.faces:
        p = f.calc_center_median(); f.material_index = 0; f.smooth = True
        if any(math.hypot(p.y-a, p.z-r-.01) < r+.05 for a in ax) or f.normal.z < -.8: f.material_index = 2
        if 'bed' in c and c['bed'][0] < p.y < c['bed'][1] and abs(p.x) < W/2-.18 and p.z < 1.31: f.material_index = 2
    D = MATS.index; F = lambda p, n: p.y > H-.62 and n.y > .12; R = lambda p, n: p.y < -H+.5 and n.y < -.12; both = lambda q: [q, [(-x, z) for x, z in q][::-1]]
    if c.get('clad'): bm.faces.ensure_lookup_table(); z = c['sill']+.17; panel(bm, (1, 2), [(-H-.1, 0), (H+.1, 0), (H+.1, z), (-H-.1, z)], lambda p, n: True, 'Trim')
    if c['grille']: panel(bm, (0, 2), grow(c['grille'], .018), F, 'Chrome' if name in ('cx5', 'f150', 'accord', 'accord07') else 'Trim'); panel(bm, (0, 2), c['grille'], F, 'Dark', (D('Chrome'), D('Trim'), 0))
    if c['intake']: panel(bm, (0, 2), c['intake'], F, 'Dark', (0, D('Trim')))
    for q in both(c['head']): panel(bm, (0, 2), grow(q, .012), F, 'Dark'); panel(bm, (0, 2), q, F, 'Head', (D('Dark'), 0))
    for q in both(c['tail']): panel(bm, (0, 2), q, R, 'Tail')
    zb = c['sill']; panel(bm, (0, 2), [(-.62, zb), (.62, zb), (.58, zb+.15), (-.58, zb+.15)], R, 'Trim')
    sd = lambda p, n: abs(n.x) > .4; b0 = c['side'][0]; xa, xb = b0[0][0]-.02, (b0[-1][0]+.12 if 'bed' not in c else b0[-1][0]); xm = c['wx']-.12 if 'bed' not in c else .30; top = lambda x: ip(deck, x)
    for x in (xa, xm, xb): panel(bm, (1, 2), [(x-.0045, c['sill']+.10), (x+.0045, c['sill']+.10), (x+.0045, top(x)+.05), (x-.0045, top(x)+.05)], sd, 'Dark')
    panel(bm, (1, 2), [(min(xa, xb), c['sill']+.10), (max(xa, xb), c['sill']+.10), (max(xa, xb), c['sill']+.109), (min(xa, xb), c['sill']+.109)], sd, 'Dark')
    up = lambda p, n: n.z > .5 and p.y > 1.0; hx = W/2*.74
    for s in (-1, 1): panel(bm, (0, 1), [(s*hx-.004, c['cab'][0]+.02), (s*hx+.004, c['cab'][0]+.02), (s*hx*.86+.004, H-.30), (s*hx*.86-.004, H-.30)], up, 'Dark')
    if 'bed' not in c: zt = top(-H+.1); panel(bm, (0, 2), [(-W*.36, zt-.36), (W*.36, zt-.36), (W*.36, zt-.352), (-W*.36, zt-.352)], R, 'Dark')
    if 'livery' in c:
        z = c['sill']+.27; panel(bm, (1, 2), [(-H+.5, z), (H-.55, z), (H-.75, z+.055), (-H+.5, z+.10)], sd, 'Livery')
    bm.to_mesh(o.data); bm.free(); parts = [o]
    # cabin
    cf, cr = c['cab']; tf, tr = c['top']; gx = [0, .06, .3, .55, .8, .95, 1]; gy = [-1, -.75, -.3, .3, .75, 1]
    def cabin(i, j, k):
        t, s = gx[i], gy[j]; q = [0, .32, .72, 1][k]; bx = cr+(cf-cr)*t; rx = tr+(tf-tr)*t; x = bx+(rx-bx)*q; zb = ip(deck, bx)-.05; zr = ip(c['roof'], rx)+.012; z = zb+(zr-zb)*q
        hw = W/2*(.90+(c['tum']-.90)*q**1.15)*(1-.10*(abs(t-.5)*2)**3); 
        if i in (0, 6): x += (-1 if i else 1)*.16*abs(s)**2.4*(1-.3*q)
        if k == 3: z += .02*(1-s*s)-.012*abs(s)**3
        return (s*hw, x, z)
    g = subd(lattice(7, 6, 4, cabin), 2); [g.data.materials.append(bpy.data.materials[m]) for m in MATS]; bm = bmesh.new(); bm.from_mesh(g.data)
    for f in bm.faces: f.smooth = True
    q = c['side'][0]; side = lambda p, n: abs(n.x) > .45
    panel(bm, (1, 2), grow(q, .016), side, 'Dark'); panel(bm, (1, 2), q, side, 'Glass', (D('Dark'), 0))
    for x in ((xm,) if 'bed' not in c else (.30,)): panel(bm, (1, 2), [(x-.035, .8), (x+.035, .8), (x+.02, 2.2), (x-.05, 2.2)], side, 'Dark', (D('Glass'),))
    zf, zr = ip(c['roof'], tf), ip(c['roof'], tr); b0, b1 = ip(deck, cf)-.02, ip(deck, cr)-.02; wt = c['tum']*W/2
    fr = lambda p, n: n.y > .28 and p.y > tf-.12; rr = lambda p, n: n.y < -.22 and p.y < tr+.12
    panel(bm, (0, 2), [(-W/2*.83, b0), (W/2*.83, b0), (wt*.90, zf-.045), (-wt*.90, zf-.045)], fr, 'Glass'); panel(bm, (0, 2), [(-W/2*.70, b1+.05), (W/2*.70, b1+.05), (wt*.84, zr-.05), (-wt*.84, zr-.05)], rr, 'Glass')
    if c.get('glassroof'): panel(bm, (0, 1), [(-wt*.80, tr+.05), (wt*.80, tr+.05), (wt*.82, tf-.03), (-wt*.82, tf-.03)], lambda p, n: n.z > .7, 'Glass')
    bm.to_mesh(g.data); bm.free(); parts.append(g)
    def blob(at, size, mat, sub=2):
        bpy.ops.mesh.primitive_cube_add(size=1, location=at); b = bpy.context.object; b.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        if sub: m = b.modifiers.new('b', 'BEVEL'); m.width = min(size)*.3; m.segments = sub; bpy.ops.object.modifier_apply(modifier='b')
        b.data.materials.clear(); [b.data.materials.append(bpy.data.materials[m]) for m in MATS]
        for f in b.data.polygons: f.material_index = MATS.index(mat); f.use_smooth = sub > 0
        parts.append(b); return b
    dz = top(xa)
    for s in (-1, 1):
        blob((s*(W/2+.035), xa-.05, dz+.085), (.21, .11, .135), 'Paint', 2); blob((s*(W/2+.035), xa-.107, dz+.085), (.17, .01, .10), 'Glass', 0); blob((s*(W/2-.10), xa-.03, dz+.03), (.20, .06, .05), 'Dark')
        for x in (xm+.13, xb+.13) if 'bed' not in c else (xm+.13, xb+.13): blob((s*(W/2*.985), x, top(x)-.15), (.03, .17, .026), 'Paint' if name != 'f150' else 'Dark')
        if c.get('clad') and name == 'rav4': blob((s*wt*.86, (tf+tr)/2-.1, ip(c['roof'], 0)+.015), (.035, 1.5, .03), 'Dark')
    blob((0, c['wx'], c['sill']+.12), (W*.80, L*.80, .14), 'Dark', 0)
    dep = bpy.context.evaluated_depsgraph_get()
    def surf(x, z, s):
        ok, p, n, _ = o.ray_cast(Vector((x, s*4, z)), Vector((0, -s, 0))); return p.y if ok else s*H
    zp = {'f150': .72}.get(name, top(-H+.1)-.30); y = surf(0, zp, -1); blob((0, y-.004, zp), (.31, .014, .155), 'Plate', 0)
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = c['badge']; cu.size = .085; cu.align_x = 'CENTER'; cu.extrude = .004; cu.resolution_u = 1; t = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(t); zt = top(-H+.1)-(.185 if 'bed' not in c else .22); tx = .36 if 'bed' not in c else 0
    t.location = (tx, max(-9, min(surf(tx-.15, zt+.03, -1), surf(tx, zt+.03, -1)))-.004, zt); t.rotation_euler = (math.pi/2, 0, 0); bpy.ops.object.select_all(action='DESELECT'); t.select_set(True); bpy.context.view_layer.objects.active = t; bpy.ops.object.convert(target='MESH'); t = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    t.data.materials.clear(); [t.data.materials.append(bpy.data.materials[m]) for m in MATS]
    for f in t.data.polygons: f.material_index = D('Chrome')
    parts.append(t)
    if 'livery' in c:   # lettering and stripe laid onto the doors, plus a roof light bar
        def lay(body, size, yc, z0, s, mat):
            cu = bpy.data.curves.new('t', 'FONT'); cu.body = body; cu.size = size; cu.align_x = 'CENTER'; cu.resolution_u = 2; cu.offset = size*.018; q = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(q)
            bpy.ops.object.select_all(action='DESELECT'); q.select_set(True); bpy.context.view_layer.objects.active = q; bpy.ops.object.convert(target='MESH'); q = bpy.context.object
            for v in q.data.vertices:
                y, z = yc+s*v.co.x, z0+v.co.y; ok, p, n, _ = o.ray_cast(Vector((s*4, y, z)), Vector((-s, 0, 0))); v.co = Vector(((p.x if ok else s*W/2)+s*.006, y, z))
            q.data.materials.clear(); [q.data.materials.append(bpy.data.materials[m]) for m in MATS]
            for f in q.data.polygons: f.material_index = D(mat)
            parts.append(q)
        zs = top(0); yc = c['wx']+.0
        for s in (-1, 1): lay(c['livery'], .27, yc, zs-.40, s, 'Livery'); lay(c['sub'], .085, yc, zs-.53, s, 'Livery')
        zr = ip(c['roof'], 0)+.075; bar = 1.15 if name == 'police' else .5
        blob((0, -.05, zr-.045), (bar+.04, .24, .04), 'Dark')
        for s, m in zip((-1, 1), c['beacon']): blob((s*bar/4, -.05, zr+.012), (bar/2-.02, .24, .085), m)
        if name == 'police': blob((0, H+.03, .62), (.62, .06, .42), 'Dark')
    bpy.ops.object.select_all(action='DESELECT'); [p.select_set(True) for p in parts]; bpy.context.view_layer.objects.active = o; bpy.ops.object.join(); o = bpy.context.object; o.name = name
    bpy.ops.object.shade_smooth_by_angle(angle=.6); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT'); n = 0
    for p in bpy.context.selected_objects: m = p.data.materials[p.data.polygons[0].material_index].name if len(p.data.materials) > 1 else p.data.materials[0].name; p.name = p.data.name = f'{name}_{m}'; n += len(p.data.polygons)
    print('CAR', name, 'faces', n)
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for n, c in C.items(): build(n, c)
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=str(OUT/'cars.glb'), use_selection=True, export_yup=True, export_animations=False, export_materials='PLACEHOLDER', export_texcoords=False, export_apply=True)
    (ROOT/'public/models/cars.json').write_text(json.dumps({n: {k: c[k] for k in ('L', 'W', 'wb', 'wx', 'r')} for n, c in C.items()}))
