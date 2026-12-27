# John Wright Drive from Technology Drive east and north to Charger Way, and the ground beside its east side: public/data/wright.json from the 2024 lidar.
# In: edges.npy (points along the street, their normals, metres to the left and right kerb), east.npy (x, z, height, class, returns, intensity), seam.json (heights of the neighbouring ground along x 590 and z -40).
import base64, json, sys, zlib
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, gaussian_filter1d, maximum_filter, median_filter
E = np.load(sys.argv[1]); P = np.load(sys.argv[2]).astype(float); S = json.load(open(sys.argv[3])); X0, Z0, NX, NZ, C = 590, -40, 51, 201, 2
def fit(v, lo, hi):      # the kerb runs on straight past driveways and trees
    v = np.where((v < lo) | (v > hi), np.nan, v); m = np.array([np.nanmedian(v[max(0, k - 14):k + 15]) if np.isfinite(v[max(0, k - 14):k + 15]).any() else np.nan for k in range(len(v))]); v = np.where(abs(v - m) > .45, np.nan, v); i = np.arange(len(v)); k = np.isfinite(v); return gaussian_filter1d(np.interp(i, i[k], v[k]), 3)
pts, nor = E[:, :2], E[:, 2:4]; left = fit(E[:, 4], -7.6, -4); right = fit(E[:, 5], 4, 9.4)
k = np.arange(0, len(pts), 3); r = lambda a: [[round(float(x), 2), round(float(z), 2)] for x, z in a]
out = dict(mid=r(pts[k]), left=[round(float(v), 2) for v in left[k]], right=[round(float(v), 2) for v in right[k]])
g = P[P[:, 3] == 2]; i = np.clip(((g[:, 0] - X0) / C + .5).astype(int), 0, NX - 1); j = np.clip(((g[:, 1] - Z0) / C + .5).astype(int), 0, NZ - 1); ok = (g[:, 0] > X0 - 1) & (g[:, 0] < X0 + 101) & (g[:, 1] > Z0 - 1) & (g[:, 1] < Z0 + 401); s = np.zeros((NZ, NX)); n = s.copy(); np.add.at(s, (j[ok], i[ok]), g[ok, 2]); np.add.at(n, (j[ok], i[ok]), 1)
H = np.where(n > 0, s / np.maximum(n, 1), 0); H = H[tuple(distance_transform_edt(n == 0, return_distances=False, return_indices=True))]; H = gaussian_filter(H, .6)
w, nn = np.array(S['w']), np.interp(np.arange(NX) * 2, np.arange(len(S['n'])) * 2, S['n']); print('step at the west and north seam', np.abs(H[:, 0] - w).max().round(2), np.abs(H[0] - nn).max().round(2))
dw = w - H[:, 0]; H += dw[:, None] * np.clip(1 - np.arange(NX) / 6, 0, 1); dn = nn - H[0]; H += dn[None] * np.clip(1 - np.arange(NZ) / 6, 0, 1)[:, None]; H[:, 0] = w; H[0] = nn
q = np.round(H * 50).astype(int); d = q.copy(); d[:, 1:] -= q[:, :-1]; d[1:] -= q[:-1]; d[1:, 1:] += q[:-1, :-1]; z = np.where(d < 0, -2 * d - 1, 2 * d).ravel(); b = bytes((z & 255).astype('u1')) + bytes((z >> 8).astype('u1'))
out['part'] = dict(x0=X0, z0=Z0, nx=NX, nz=NZ, cell=C, h=base64.b64encode(zlib.compress(b, 9)).decode())
u = P[~np.isin(P[:, 3], (2, 7, 18))]; h = u[:, 2] - H[np.clip(((u[:, 1] - Z0) / C).round().astype(int), 0, NZ - 1), np.clip(((u[:, 0] - X0) / C).round().astype(int), 0, NX - 1)]; T = np.zeros((420, 110)); np.maximum.at(T, (np.clip((u[:, 1] + 50).astype(int), 0, 419), np.clip((u[:, 0] - 583).astype(int), 0, 109)), np.where(h < 40, h, 0)); D = np.zeros_like(T); np.add.at(D, (np.clip((u[:, 1] + 50).astype(int), 0, 419), np.clip((u[:, 0] - 583).astype(int), 0, 109)), (h > 2) & (h < 40))
M = gaussian_filter(T, 1); pk = (M == maximum_filter(M, 7)) & (M > 2.2); trees = []
for a, c in zip(*np.nonzero(pk)):
    x, z_, t = c + 583.5, a - 49.5, T[max(0, a - 2):a + 3, max(0, c - 2):c + 3].max(); R = 1.
    while R < 8 and (T[max(0, a - int(R)):a + int(R) + 1, max(0, c - int(R)):c + int(R) + 1] > t * .3).mean() > .72: R += .5
    trees.append((round(x, 1), round(z_, 1), round(float(t), 1), R, round(float(np.median(D[max(0, a - 1):a + 2, max(0, c - 1):c + 2])), 0)))
print(len(trees), trees)
for (x, z_) in [(597, 227.5), (588.5, 231), (593.5, 301.5), (585.5, 304), (682, 229), (682, 303), (680, 173), (598.3, 253), (598, 266), (676, 116), (684, 116)]:
    m = (abs(P[:, 0] - x) < 2) & (abs(P[:, 1] - z_) < 2); t = h[(abs(u[:, 0] - x) < 2) & (abs(u[:, 1] - z_) < 2)]; print((x, z_), 'top', t.max().round(1) if len(t) else None)
json.dump(out, open(sys.argv[4], 'w'), separators=(',', ':')); print('bytes', len(json.dumps(out)))
