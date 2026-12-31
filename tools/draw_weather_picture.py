# The pictures of the climate hall, all made up: clouds with lightning, an evening sky, a globe, a sea, northern lights, maps. One sheet, for computers and for phones.
# python tools/draw_weather_picture.py public/data      needs numpy and Pillow
import sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
out = sys.argv[1]; W, H = 2048, 1280; sheet = Image.new('RGB', (W, H)); rng = np.random.default_rng(5)
def vn(x, y, s=0):
    i, j = np.floor(x), np.floor(y); f, g = x - i, y - j; f = f * f * f * (f * (f * 6 - 15) + 10); g = g * g * g * (g * (g * 6 - 15) + 10)
    def h(a, b): v = np.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - np.floor(v)
    return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g
def fbm(x, y, n=6, s=0, gain=.52):
    v = np.zeros_like(x); a = 1.; t = 0.
    for i in range(n): c, d = math.cos(i * 1.1), math.sin(i * 1.1); v += a * vn((x * c - y * d) * 2 ** i, (x * d + y * c) * 2 ** i, s + i); t += a; a *= gain
    return v / t
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def ramp(t, stops): t = np.clip(t, 0, 1); return np.stack([np.interp(t, [s[0] for s in stops], [s[1][k] for s in stops]) for k in range(3)], -1)
grid = lambda w, h, k: np.meshgrid(np.arange(w) / h * k, np.arange(h) / h * k)
pic = lambda a: Image.fromarray(np.uint8(np.clip(a, 0, 255)))
def storm(w, h):
    x, y = grid(w, h, 2.2); a, b = fbm(x * 1.1, y * 1.5, 5, 1), fbm(x * 1.1 + 5, y * 1.5 + 3, 5, 2); n = fbm(x * .9 + 2.2 * a, y * 1.6 + 2.2 * b, 7, 4); m = fbm(x * .5 + 3, y * .5, 4, 9); lit = ss(.28, .74, n + .35 * (m - .5) - .12 * (y / 2.2 - .4)); c = ramp(lit, [(0, (17, 22, 28)), (.35, (52, 62, 70)), (.7, (112, 126, 132)), (1, (186, 197, 200))])
    low = ss(.72, 1, y / 2.2)[..., None]; c = c * (1 - low * .75) + np.array([14, 26, 26]) * low * .75; line, glow = Image.new('L', (w, h)), Image.new('L', (w, h)); d, g = ImageDraw.Draw(line), ImageDraw.Draw(glow)
    def bolt(p, q, wide, depth):
        pts = [p, q]; dev = math.dist(p, q) * .13
        while len(pts) < 65:
            nxt = [pts[0]]
            for u, v in zip(pts, pts[1:]): nxt += [((u[0] + v[0]) / 2 + rng.normal(0, dev), (u[1] + v[1]) / 2 + rng.normal(0, dev * .7)), v]
            pts = nxt; dev *= .52
        d.line(pts, fill=255, width=max(1, round(wide))); g.line(pts, fill=255, width=round(wide * 3 + 2))
        if depth:
            for k in rng.integers(10, 54, 4 if depth > 1 else 2): u = pts[k]; t = math.atan2(q[1] - p[1], q[0] - p[0]) + rng.choice([-1, 1]) * rng.uniform(.4, .9); l = math.dist(p, q) * rng.uniform(.2, .42); bolt(u, (u[0] + math.cos(t) * l, u[1] + math.sin(t) * l), wide * .5, depth - 1)
    for p, q in (((.05, .16), (.23, .42)), ((.33, .05), (.39, .8)), ((.6, .12), (.76, .36)), ((.93, .04), (.87, .74))): bolt((p[0] * w, p[1] * h), (q[0] * w, q[1] * h), 3.2, 2)
    a = np.asarray(glow.filter(ImageFilter.GaussianBlur(46)), float)[..., None] / 255; b = np.asarray(glow.filter(ImageFilter.GaussianBlur(9)), float)[..., None] / 255; l = np.asarray(line.filter(ImageFilter.GaussianBlur(.7)), float)[..., None] / 255; return pic(c * (1 + 5 * a) + b * np.array([120, 140, 175]) + l * 255)
def sunset(w, h):
    x, y = grid(w, h, 1.); a = fbm(x * 1.6, y * 5, 5, 11); n = fbm(x * 1.5 + a, y * 6.5 + 1.4 * a, 6, 13); c = ramp(y + .16 * (n - .5), [(0, (74, 58, 50)), (.25, (128, 82, 50)), (.5, (178, 112, 58)), (.64, (232, 170, 92)), (.71, (250, 208, 130)), (.78, (160, 98, 58)), (.86, (66, 48, 40)), (1, (30, 26, 26))]); sun = np.exp(-((x - .55) ** 2 * 5 + (y - .7) ** 2 * 60))[..., None]; c = c * (.72 + .5 * ss(.3, .7, n)[..., None]) + sun * np.array([70, 60, 40]); return pic(c)
def ball(r, tilt, paint):
    s = np.linspace(-1, 1, r * 2); x, y = np.meshgrid(s, s); q = x * x + y * y; z = np.sqrt(np.clip(1 - q, 0, 1)); c = paint(np.arctan2(x, z + 1e-6) * 1.3 + tilt, np.arcsin(np.clip(y, -1, 1)) * 1.3, z) * (.35 + .75 * np.clip(.55 * z - .35 * x - .3 * y + .3, 0, 1))[..., None]; return pic(c), Image.fromarray(np.uint8(255 * np.clip((1 - np.sqrt(q)) * r, 0, 1)))
def earth(u, v, z):
    land = ss(.5, .54, fbm(u * 1.2 + 3, v * 1.2 + 1, 6, 21)); dry = fbm(u * 3, v * 3, 4, 23); w = fbm(u * 2, v * 4, 4, 25); cloud = ss(.5, .72, fbm(u * 2 + 2 * w, v * 3.4 + w, 6, 27)); c = np.array([18, 58, 112]) * (1 - land[..., None]) + ramp(dry, [(0, (52, 92, 46)), (.5, (98, 118, 62)), (1, (176, 146, 96))]) * land[..., None]; c = c * (1 - cloud[..., None]) + 238 * cloud[..., None]; rim = (1 - z)[..., None] ** 3; return c * (1 - rim * .6) + np.array([120, 180, 235]) * rim
HEAT = [(0, (60, 70, 170)), (.25, (80, 170, 210)), (.45, (150, 210, 130)), (.6, (245, 225, 110)), (.78, (238, 140, 52)), (1, (190, 36, 32))]
def swirl(s, stops):
    def f(u, v, z): a = fbm(u * 1.3, v * 1.3, 4, s); b = fbm(u * 1.5 + 4 * a, v * 1.5 + 3 * a, 5, s + 3); c = ramp((b - .25) * 2, stops); lines = np.abs((b * 14) % 1 - .5) < .07; c[lines] = c[lines] * .5 + 120; return c
    return f
def heat(w, h, s, k=1.6, stops=HEAT):
    x, y = grid(w, h, k); t = fbm(x * .8, y * .8, 5, s) * .9 + .42 * y / k - .08; land = fbm(x * .55 + 7, y * .7 + 2, 6, s + 5) > .43; c = ramp((t - .15) * 1.5, stops); c[~land] = np.array([28, 58, 98]) * (.8 + .4 * fbm(x, y, 3, s + 9)[~land])[..., None]; e = np.zeros(land.shape, bool); e[1:, 1:] = (land[1:, 1:] != land[:-1, 1:]) | (land[1:, 1:] != land[1:, :-1]); c[e] = 235
    cx, cy = rng.random(26) * w, rng.random(26) * h; X, Y = np.meshgrid(np.arange(w), np.arange(h)); near = np.argmin((X[..., None] - cx) ** 2 + (Y[..., None] - cy) ** 2, -1); b = np.zeros(land.shape, bool); b[1:, 1:] = (near[1:, 1:] != near[:-1, 1:]) | (near[1:, 1:] != near[1:, :-1]); c[b & land] = c[b & land] * .55 + 95; return pic(c)
def ground(w, h, s): x, y = grid(w, h, 3); n = fbm(x, y, 6, s); m = fbm(x * 3, y * 3, 4, s + 3); return pic(ramp(n * .7 + m * .3, [(0, (22, 48, 34)), (.45, (54, 88, 44)), (.6, (96, 112, 60)), (1, (170, 150, 110))]))
def globe(w, h):
    x, y = grid(w, h, 1.); c = pic(np.stack([26 + 60 * fbm(x * 2, y * 2, 4, 40), 12 + 14 * fbm(x * 2, y * 2, 4, 41), 10 + 10 * fbm(x * 2, y * 2, 4, 42)], -1)); r = int(h * .4); p, m = ball(r, .4, earth); o = (int(w * .46) - r, h // 2 - r); d = ImageDraw.Draw(c); c.paste(p, o, m); d.ellipse([o[0] - 14, o[1] - 14, o[0] + 2 * r + 14, o[1] + 2 * r + 14], outline=(225, 120, 60), width=2)
    for i in range(16): a = i * .39 + .2; u, v = o[0] + r + math.cos(a) * (r + 14), o[1] + r + math.sin(a) * (r + 14); d.ellipse([u - 4, v - 4, u + 4, v + 4], fill=(240, 220, 190))
    return c
def sea(w, h):
    x, y = grid(w, h, 1.); d = np.clip(y - .3, .001, 1); a = fbm(x * 2 / (d + .25), 5 / (d + .22), 5, 51); foam = ss(.5, .68, fbm(x * 3 / (d + .3) + a * 2, 9 / (d + .3) + a, 6, 53) + .1 * d); c = ramp(a * .8 + .25 * d, [(0, (30, 46, 58)), (.5, (72, 98, 112)), (1, (134, 160, 170))]); c = c * (1 - .85 * foam[..., None]) + 232 * .85 * foam[..., None]; sky = ramp(fbm(x * 1.6, y * 4, 6, 57), [(.2, (70, 84, 98)), (.8, (190, 200, 208))]); t = ss(.29, .31, y + .012 * np.sin(x * 30))[..., None]; return pic(sky * (1 - t) + c * t)
def aurora(w, h):
    x, y = grid(w, h, 1.); e = .62 + .2 * np.sin(x * 2.1) + .1 * np.sin(x * 5.3 + 1); r = fbm(x * 9, y * .5, 5, 61); v = np.where(y < e, np.exp(-(e - y) * 3.2), np.exp(-(y - e) * 26)) * (.35 + r); top = np.clip((e - y) * 1.5, 0, 1); c = v[..., None] * (np.array([70, 235, 120]) * (1 - top[..., None]) + np.array([130, 80, 190]) * top[..., None]) * 1.15 + np.array([8, 14, 26]); c[rng.random(x.shape) > .998] += 120; return pic(c)
def console(w, h):
    x, y = grid(w, h, 1.); c = pic(np.stack([10 + 16 * y, 22 + 30 * y, 44 + 60 * y], -1) * (.8 + .4 * fbm(x, y, 3, 70))[..., None]); d = ImageDraw.Draw(c); d.rectangle([0, 0, w, 27], fill=(196, 44, 40))
    def at(im, x, y, m=None): c.paste(im, (int(x), int(y)), m)
    def bar(x, y, w, h, t): at(pic(ramp(np.repeat(np.linspace(0, 1, h)[::-1, None], w, 1), t)), x, y)
    p, m = ball(92, 0, swirl(71, [(0, (30, 60, 130)), (.35, (60, 150, 170)), (.55, (240, 235, 190)), (.75, (235, 150, 60)), (1, (200, 50, 50))])); at(p, 150, 52, m); p, m = ball(46, 1, swirl(77, HEAT)); at(p, 424, 152, m); at(heat(150, 100, 81), 398, 40); at(ground(190, 116, 83), 560, 34); at(heat(190, 88, 85, 1.6, [(0, (230, 232, 235)), (.5, (160, 180, 200)), (1, (90, 120, 160))]), 560, 158); at(heat(480, 206, 87, 1.3), 900, 38); bar(808, 70, 16, 150, HEAT); bar(40, 90, 10, 120, HEAT)
    for x0, y0, n in ((30, 46, 3), (60, 95, 6), (770, 40, 2), (832, 74, 8)):
        for i in range(n): d.rectangle([x0, y0 + i * 18, x0 + 44 - i * 11 % 17, y0 + 5 + i * 18], fill=(205, 215, 228))
    return c
place = lambda im, x, y: sheet.paste(im, (x, y))
place(storm(2048, 512), 0, 0); place(sunset(768, 512), 0, 512); place(globe(640, 320), 768, 512); place(sea(640, 320), 1408, 512); place(aurora(640, 192), 768, 832); place(heat(640, 192, 91, 1.1), 1408, 832); place(console(1400, 256), 0, 1024)
for i, im in enumerate((storm(162, 256), sunset(162, 256), heat(162, 256, 95, 1), sea(162, 256))): place(im, 1400 + i * 162, 1024)
sheet.save(out + '/weather_picture.webp', quality=80, method=6); sheet.resize((W // 2, H // 2), Image.LANCZOS).save(out + '/weather_picture_small.webp', quality=76, method=6)
