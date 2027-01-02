"""Take the small dark spots off the ground picture that the laser saw as black top on the lawns: shade, leaves and bare earth under trees, and ditches.
None of them is black top on the aerial picture. Beside a tree they become bare, brown ground, elsewhere lawn. build_surface.py uses this; alone it cleans the picture that is there.
  python tools/surface_spots.py"""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label, find_objects, binary_dilation

R = Path(__file__).resolve().parent.parent / 'public/data'
LARGEST, TREE = 130, 7      # square metres; metres from the trunk

def clean(a, w):
    g = w['grid']; N = a.shape[0]; sx, sz = N / ((g['nx'] - 1) * g['cell']), N / ((g['nz'] - 1) * g['cell'])
    at = lambda p: ((p[0] - g['x0']) * sx, (p[1] - g['z0']) * sz)
    m = Image.new('L', (N, N)); d = ImageDraw.Draw(m)      # streets, paths and parking lots: what touches them stays
    for r in w['roads']: d.line([at(p) for p in r['pts']], fill=255, width=round((r.get('w') or 3) * sx) + 2)
    for p in w['parking']: d.polygon([at(q) for q in p['pts']], fill=255)
    trees = np.array([at(t) for t in w['trees'] if not (-231 < t[0] < -200 and -246 < t[1] < -218)])      # those beside SWIRLL are not planted, see src/places/campus/swirll.js
    known = np.asarray(m) > 0; a = a.copy(); red = a[..., 0].copy(); marks, _ = label(red > 100); left = brown = 0
    for i, box in enumerate(find_objects(marks), 1):
        spot = marks[box] == i
        if spot.sum() > LARGEST * sx * sz or (known[box] & spot).any(): continue
        y, x = np.nonzero(spot); y = y.mean() + box[0].start; x = x.mean() + box[1].start; near = np.hypot((trees[:, 0] - x) / sx, (trees[:, 1] - y) / sz).min() < TREE
        big = tuple(slice(max(0, s.start - 5), s.stop + 5) for s in box); soft = binary_dilation(marks[big] == i, iterations=5) & ((marks[big] == i) | (marks[big] == 0))      # with its soft edge
        if near: a[big][..., 2][soft] = np.maximum(a[big][..., 2], red[big])[soft]; brown += 1
        else: left += 1
        a[big][..., 0][soft] = 0
    print(left, 'spots now lawn,', brown, 'bare ground under trees'); return a

if __name__ == '__main__':
    f = R / 'surface.png'; Image.fromarray(clean(np.asarray(Image.open(f).convert('RGB')), json.loads((R / 'world.json').read_text()))).save(f, optimize=True)
