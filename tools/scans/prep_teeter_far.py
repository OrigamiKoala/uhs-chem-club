"""Make Teeter's far country: public/textures/teeter/real/{far.bin, far_c.jpg, far_n.jpg}.

  python3 -I tools/scans/prep_teeter_far.py <dem.npz> <out dir>

dem.npz      H (metres, north up, square), mpp (metres a pixel), cx, cy (the pixel looked from): the public elevation tiles (terrarium, z 12 with z 13 over its
             middle) round the salt terraces of Maras in Peru (13.300 S, 72.150 W), out to the snow peaks across the Urubamba valley.

THE MAP IS POLAR, as Lanternfall's (`prep_lanternfall_far.py`): a column is a bearing (0 = north, turning east), a row a distance r in the game, which stands
for R(r) metres in Peru; heights are scaled by r / R, so every summit stands at its true angle. `teeter/far.js` holds the same curve.

far.bin      Int16, 1024 bearings x 192 distances: height over the terraces' middle (3170 m), in decimetres.
far_c.jpg    4096 x 768, row 0 the farthest: colour, sRGB, with the sky's share of light at each place in it.
far_n.jpg    4096 x 768: R, G the world normal's x and z (0.5 = 0); B how much of the sun gets there past the ridges.
"""
import sys, os
import cv2
import numpy as np
from PIL import Image
from scipy import ndimage
dem, OUT = sys.argv[1:3]; os.makedirs(f'{OUT}/small', exist_ok=True)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
rgb = lambda *c: np.array(c, np.float32)
SUN = np.array([-.80, .40, .44], np.float32); SUN /= np.linalg.norm(SUN)       # teeter/atmosphere.js TEETER_SUN


def save(a, name, q):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); o = dict(quality=q, optimize=True, progressive=True, subsampling=1)
    im.save(f'{OUT}/{name}.jpg', **o); im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(f'{OUT}/small/{name}.jpg', **o); print(name, a.shape, os.path.getsize(f'{OUT}/{name}.jpg') // 1024, 'KB')


def noise2(shape, cell, seed, octaves=5, gain=.55):
    r = np.random.default_rng(seed); out = np.zeros(shape, np.float32); a = 1; t = 0
    for _ in range(octaves):
        g = r.random((int(shape[0] / cell) + 4, int(shape[1] / cell) + 4)).astype(np.float32)
        out += a * cv2.resize(g, (int(g.shape[1] * cell) + 1, int(g.shape[0] * cell) + 1), interpolation=cv2.INTER_CUBIC)[int(cell):int(cell) + shape[0], int(cell):int(cell) + shape[1]]
        t += a; a *= gain; cell /= 2
        if cell < 1.5: break
    return out / t


NEAR, FAR, R1 = 100., 850., 34000.
real_of = lambda r: r * np.exp(np.log(R1 / FAR) * ((r - NEAR) / (FAR - NEAR)) ** .8)
d = np.load(dem); H, px, cx, cy = d['H'] - 3170., float(d['mpp']), float(d['cx']), float(d['cy'])
gy, gx = np.gradient(cv2.GaussianBlur(H, (0, 0), 1.6), px); steep = np.hypot(gx, gy)
# Between the survey's 19 m and what a near ridge shows: ribs and gullies where it is steep.
crag = 1 - np.abs(noise2(H.shape, 26, 3, 5, .62) * 2 - 1); H = H + smooth(.3, .9, steep) * ((crag - .5) * 90 + (noise2(H.shape, 7, 5, 2, .6) - .5) * 26) + (noise2(H.shape, 30, 7, 4) - .5) * 8
gy, gx = np.gradient(H, px); nl = np.sqrt(1 + gx * gx + gy * gy); steep = np.hypot(gx, gy); alt = H + 3170
hollow = cv2.GaussianBlur(H, (0, 0), 6) - H; big = noise2(H.shape, 220, 9, 6); mid = noise2(H.shape, 40, 11, 5); fine = noise2(H.shape, 7, 13, 3, .7)
# What grows and what shows: straw grass, red earth where it is worn, green scrub down the gullies, bare rock on the steeps, snow over five thousand metres.
C = mix(rgb(.262, .200, .112), rgb(.215, .128, .080), smooth(.46, .62, mid + (big - .5) * .8)[..., None])
C = mix(C, rgb(.088, .092, .048), (smooth(2, 16, hollow) * smooth(4300, 3600, alt) * .8)[..., None])
# Fields on what is level enough to plough: patches with straight sides, each its own crop or fallow.
r = np.random.default_rng(4); ys, xs = np.mgrid[0:H.shape[0], 0:H.shape[1]].astype(np.float32); warp = (noise2(H.shape, 90, 17, 2) - .5) * 60
a, b = (xs * .87 + ys * .5 + warp) / 11, (ys * .87 - xs * .5 - warp) / 7; k = (np.floor(a).astype(int) * 7919 + np.floor(b + (np.floor(a) % 3) * .33).astype(int) * 104729) % 512
crop = r.choice(5, 512, p=[.34, .24, .18, .14, .10]); tints = np.array([[.275, .21, .118], [.225, .15, .095], [.17, .16, .085], [.30, .24, .145], [.20, .135, .09]], np.float32); C = mix(C, tints[crop[k]] * (.85 + .3 * r.random(512)[k])[..., None], (smooth(.2, .09, steep) * smooth(4000, 3850, alt) * .7)[..., None])
C = mix(C, rgb(.165, .135, .112) * (.7 + .7 * mid)[..., None], (smooth(.55, .95, steep + (fine - .5) * .3) * .9)[..., None]); C = mix(C, rgb(.185, .165, .140), (smooth(4350, 4800, alt) * .8)[..., None])
snow = smooth(4980, 5150, alt + (mid - .5) * 500 + hollow * 4) * smooth(1.35, .85, steep); C = mix(C, rgb(.80, .82, .85), snow[..., None]); C = C * (.8 + .4 * fine)[..., None]
low = H[::2, ::2]; p2 = px * 2
def horizon(az, reach=9000):
    out = np.full_like(low, -1e3); dx, dy = np.sin(az), -np.cos(az); s = 1.5
    while s * p2 < reach:
        out = np.maximum(out, (cv2.warpAffine(low, np.float32([[1, 0, dx * s], [0, 1, dy * s]]), low.shape[::-1], flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE) - low) / (s * p2)); s *= 1.32
    return out
up2 = lambda a: cv2.resize(a.astype(np.float32), None, fx=2, fy=2)
vis = up2(np.mean([1 - np.sin(np.arctan(np.maximum(horizon(k / 12 * 2 * np.pi), 0))) for k in range(12)], axis=0))
az0, tan = np.arctan2(SUN[0], -SUN[2]), SUN[1] / np.hypot(SUN[0], SUN[2]); lit = up2(np.mean([smooth(-.10, .10, tan - horizon(az0 + o)) for o in (-.15, 0, .15)], axis=0))
W, Hh = 4096, 768; r = NEAR + (FAR - NEAR) * (1 - (np.arange(Hh) + .5) / Hh); R = real_of(r)[:, None]; az = ((np.arange(W) + .5) / W * 2 * np.pi)[None]; X, Y = (cx + np.sin(az) * R / px).astype(np.float32), (cy - np.cos(az) * R / px).astype(np.float32)
# Read with the footprint a texel has there, so far ridges do not sparkle: a stack of blurred copies.
foot = np.clip(np.maximum(R * 2 * np.pi / W, np.abs(np.gradient(R[:, 0]))[:, None] * .5) / px, .5, None); lv = np.clip(np.log2(foot * 1.2), 0, 3.99)
def at(a):
    a = a.astype(np.float32); S = [cv2.remap(a if s == 0 else cv2.GaussianBlur(a, (0, 0), .5 * 2 ** s), X, Y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for s in range(5)]; i = lv.astype(int); f = lv - i; out = np.zeros_like(S[0])
    for s in range(4): m = (i == s) * 1.; m = m * np.ones_like(X); m, q = (m[..., None], f[..., None]) if out.ndim == 3 else (m, f); out += m * mix(S[s], S[s + 1], q)
    return out
save(srgb(at(C) * mix(.45, 1, at(vis))[..., None]), 'far_c', 84); save(np.dstack([at(-gx / nl) * .5 + .5, at(-gy / nl) * .5 + .5, at(lit)]), 'far_n', 86)
NA, NR = 1024, 192; rr = NEAR + (FAR - NEAR) * np.arange(NR) / (NR - 1); RR = real_of(rr)[:, None]; aa = (np.arange(NA) / NA * 2 * np.pi)[None]
h = ndimage.map_coordinates(cv2.GaussianBlur(H, (0, 0), 1.4), [cy - np.cos(aa) * RR / px, cx + np.sin(aa) * RR / px], order=1, mode='nearest'); np.clip(np.round(h * 10), -32000, 32000).astype('<i2').tofile(f'{OUT}/far.bin')
print('horizon, degrees, every 30 from north:', np.round(np.degrees(np.arctan2(h, RR)).max(0)[::NA // 12], 1))
if len(sys.argv) > 3: Image.fromarray((np.clip(srgb(at(C) * (np.clip(at(-gx / nl) * SUN[0] + at(1 / nl) * SUN[1] + at(-gy / nl) * SUN[2], 0, 1) * at(lit) * 2.6 + .5)[..., None]), 0, 1) * 255).astype(np.uint8)).save(sys.argv[3])
