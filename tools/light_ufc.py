# How bright it is in every cubic metre of the fitness center (src/places/campus/fitlight.js): daylight and lamplight, from above and from below.
# Input: a folder with S.bin (solid triangles), M.bin (bright panes) and L.json (lamps: x, y, z, power), written from the running game. Output: a grey PNG.
# python3 -I tools/light_ufc.py folder public/data/ufc_light.png
import sys, json
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, distance_transform_edt
src, out = sys.argv[1:3]
O = np.array([637., 5.5, -407.]); N = np.array([102, 16, 87]); C = .25; V = (N / C).astype(int); rng = np.random.default_rng(4)
def cells(f):
    t = np.fromfile(f, np.float32).reshape(-1, 3, 3).astype(float); g = np.zeros(V, bool); e = np.maximum(np.linalg.norm(t[:, 1] - t[:, 0], axis=1), np.linalg.norm(t[:, 2] - t[:, 0], axis=1)); n = np.ceil(e / .12).astype(int) + 1
    for k in np.unique(np.minimum(n, 900)):
        q = t[np.minimum(n, 900) == k]; u = (np.arange(k) + .5) / k; a, b = [m.ravel() for m in np.meshgrid(u, u)]; s = a + b <= 1.02; a, b = a[s], b[s]
        for i in range(0, len(q), max(1, 400000 // len(a))):
            r = q[i:i + max(1, 400000 // len(a))]; p = r[:, None, 0] + a[None, :, None] * (r[:, None, 1] - r[:, None, 0]) + b[None, :, None] * (r[:, None, 2] - r[:, None, 0]); c = np.floor((p.reshape(-1, 3) - O) / C).astype(int); c = c[((c >= 0) & (c < V)).all(1)]; g[c[:, 0], c[:, 1], c[:, 2]] = True
    return g
solid, bright = cells(src + '/S.bin'), cells(src + '/M.bin'); kind = np.where(bright, 2, np.where(solid, 1, 0)).astype(np.uint8); print('solid', solid.mean(), 'bright', bright.mean())
P = np.stack(np.meshgrid(*[np.arange(n) + .5 for n in N], indexing='ij'), -1).reshape(-1, 3) + O
# march many rays through the cells at once: what they meet, and where. 0 nothing, 1 wall, 2 bright pane, 3 sky, 4 ground outside
def march(p, d, far=60., step=.2):
    hit = np.zeros(len(p), np.uint8); end = p.copy(); live = np.arange(len(p)); t = .15
    while len(live) and t < far:
        q = p[live] + d[live] * t; c = np.floor((q - O) / C).astype(int); inb = ((c >= 0) & (c < V)).all(1); k = np.zeros(len(live), np.uint8); k[inb] = kind[c[inb, 0], c[inb, 1], c[inb, 2]]; k[~inb] = np.where(d[live][~inb, 1] > .02, 3, 4)
        s = k > 0; hit[live[s]] = k[s]; end[live[s]] = q[s]; live = live[~s]; t += step
    return hit, end
c0 = np.floor((P - O) / C).astype(int); free = kind[c0[:, 0], c0[:, 1], c0[:, 2]] == 0
R = 128; i = np.arange(R) + .5; y = 1 - 2 * i / R; a = np.pi * (1 + 5 ** .5) * i; D = np.stack([np.cos(a) * np.sqrt(1 - y * y), y, np.sin(a) * np.sqrt(1 - y * y)], -1); H = []; E = []
for k in range(R): h, e = march(P, np.broadcast_to(D[k], P.shape) + rng.normal(0, .04, P.shape)); H.append(h); E.append(e)
H, E = np.array(H), np.array(E); up = D[:, 1] > 0; w = np.abs(D[:, 1])[:, None] * .7 + .3
def gather(L):
    return np.stack([(L[s] * w[s]).sum(0) / w[s].sum(0) for s in (up, ~up)], -1)
def bounce(S):      # light on what each ray met, a little before the wall
    q = (E - D[:, None] * .5 - O - .5).reshape(-1, 3).T; m = map_coordinates(S.mean(-1).reshape(N), q, order=1, mode='nearest').reshape(H.shape); return np.where(H == 1, m * .7, 0)
direct = np.where(H == 2, 1.5, np.where(H == 3, 1.7, np.where(H == 4, .45, 0))); day = first = gather(direct)
for _ in range(5): day = first + gather(bounce(day))
lamp0 = np.zeros((len(P), 2))
for x, yy, z, pw, *upward in json.load(open(src + '/L.json')):      # a fifth number: the lamp shines upward
    q = np.array([x, yy, z]); v = q - P; r = np.linalg.norm(v, axis=1); s = np.where((r < 13) & free)[0]; d = v[s] / r[s, None]; n = np.maximum(1, (r[s] / .2).astype(int)); ok = np.ones(len(s), bool)
    for j in range(1, int(n.max()) if len(n) else 0):
        t = j * .2; m = ok & (t < r[s] - .5)
        if not m.any(): break
        c = np.floor((P[s[m]] + d[m] * t - O) / C).astype(int); ok[np.where(m)[0]] &= kind[c[:, 0], c[:, 1], c[:, 2]] != 1
    h = -d[:, 1] if upward else d[:, 1]; b = pw * ok * (.35 + .65 * np.maximum(0, h)) / (r[s] ** 2 + 1.2); lamp0[s, 0] += b * (.18 + .82 * np.maximum(0, d[:, 1])); lamp0[s, 1] += b * (.18 + .82 * np.maximum(0, -d[:, 1]))
lamp = lamp0
for _ in range(4): lamp = lamp0 + gather(bounce(lamp))
A = np.concatenate([day, lamp], -1).reshape(*N, 4); f = free.reshape(N); idx = distance_transform_edt(~f, return_distances=False, return_indices=True); A = A[tuple(idx)]
print('day', np.percentile(day[free], [5, 25, 50, 75, 95], axis=0).round(2).tolist()); print('lamp', np.percentile(lamp[free], [5, 25, 50, 75, 95], axis=0).round(2).tolist())
# the game squares the value and takes it 1.6 times
B = ((np.sqrt(np.clip(A / 1.6, 0, 1)) * 63 + .5).astype(np.uint8) * 4.0476).astype(np.uint8);      # 64 steps are enough between neighbours and pack well
im = np.concatenate([B[..., k].transpose(1, 2, 0).reshape(-1, N[0]) for k in range(4)], 1); Image.fromarray(im, 'L').save(out, optimize=True); print(im.shape)
