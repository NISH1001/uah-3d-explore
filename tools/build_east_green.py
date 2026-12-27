# Which trees of the eastern map were still green on the winter aerial (27 January 2026): pines, cedars, magnolias. Marks them in east.json (fifth value 1; `ever` for those in ufc.json).
# python -I tools/build_east_green.py DIR   where DIR holds aerial crops and boxes.json {name: [x0, z0, x1, z1]}
import json, os, sys, numpy as np
from PIL import Image
D, R = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data'); B = json.load(open(f'{D}/boxes.json')); E = f'{R}/east.json'; e = json.load(open(E)); u = json.load(open(f'{R}/ufc.json')); ims = {k: np.asarray(Image.open(f'{D}/{k}.jpg').convert('RGB')).astype(float) + 1 for k in B}
def green(t):
    x, z, r = t[0] - .8, t[1] - .6, max(1, min(t[3] * .6, 3)); k = next((k for k, (x0, z0, x1, z1) in B.items() if x - r > x0 and x + r < x1 and z - r > z0 and z + r < z1), None)
    if not k: return False
    x0, z0, x1, z1 = B[k]; a = ims[k]; s = a.shape[1] / (x1 - x0); v = a[int((z - r - z0) * s):int((z + r - z0) * s), int((x - r - x0) * s):int((x + r - x0) * s)]; return bool(np.mean(v[:, :, 1] > v[:, :, 0] * 1.03) > .2)
e['trees'] = [[*t[:4], 1] if green(t) else t[:4] for t in e['trees']]; e['ever'] = [[t[0], t[1]] for t in u['trees'] if t[0] > 744 and t[1] < -512 and green(t)]
json.dump(e, open(E, 'w'), separators=(',', ':')); print('green', sum(len(t) > 4 for t in e['trees']), len(e['ever']))
