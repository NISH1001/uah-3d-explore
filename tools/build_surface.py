"""Align the NAIP aerial to the world grid and pull paved areas out of it.
  python tools/build_surface.py aerial_source.jpg"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates, binary_opening, binary_closing
import math
from surface_spots import clean
R = Path(__file__).resolve().parent.parent / 'public/data'
w = json.loads((R / 'world.json').read_text()); g = w['grid']; o = w['origin']
# The server squares its pixels by widening the requested box, so recover the true north and south edges.
W0, W1 = -86.6485, -86.6400; H_, W_ = 1660, 1600; HALF = (W1 - W0) / W_ * H_ / 2; N0, S1 = 34.72315 + HALF, 34.72315 - HALF
p = math.radians(o['lat']); MLAT = 111132.92 - 559.82 * math.cos(2*p) + 1.175*math.cos(4*p); MLON = 111412.84*math.cos(p) - 93.5*math.cos(3*p)
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32); N = 2048
gw, gd = (g['nx']-1)*g['cell'], (g['nz']-1)*g['cell']
x = g['x0'] + (np.arange(N)+.5)/N*gw; z = g['z0'] + (np.arange(N)+.5)/N*gd
u = (o['lon'] + x/MLON - W0)/(W1-W0)*im.shape[1]; v = (N0 - (o['lat'] - z/MLAT))/(N0-S1)*im.shape[0]
V, UU = np.meshgrid(v, u, indexing='ij')
a = np.stack([map_coordinates(im[..., c], [V, UU], order=1, mode='nearest') for c in range(3)], -1)
Image.fromarray(a.astype('uint8')).save(R / 'aerial.jpg', quality=88)
# Laser reflectance (near infrared): lawn returns ~1000, asphalt under ~550. Tree shade does not matter.
refl = np.load(R.parent.parent / 'data/reflectance.npy')
refl = np.asarray(Image.fromarray(refl).resize((N, N), Image.BILINEAR))
paved = binary_closing(binary_opening(refl < 640, iterations=3), iterations=3)
m = Image.fromarray((paved*255).astype('uint8')); d = ImageDraw.Draw(m)
for k in ('water', 'buildings'):
    for e in w[k]: d.polygon([((q[0]-g['x0'])/gw*N, (q[1]-g['z0'])/gd*N) for q in e['pts']], fill=0, outline=0, width=10)
d.rectangle([(-84-g['x0'])/gw*N, (-192-g['z0'])/gd*N, (-66.5-g['x0'])/gw*N, (-182-g['z0'])/gd*N], fill=0)   # planted recess at the NSSTC back entrance
r = np.uint8(gaussian_filter(np.asarray(m).astype('f4'), 1.2)); Image.fromarray(clean(np.stack([r, r*0, r*0], -1), w)).save(R / 'surface.png', optimize=True)
print('paved share', round(float((r > 0).mean()), 3))
