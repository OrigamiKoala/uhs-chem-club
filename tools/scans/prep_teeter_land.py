"""Pack the weathered hill (teeter-land-grid.mjs) for the game.

  python3 -I tools/scans/prep_teeter_land.py <scratch>/land.f32 public/textures/teeter/real [preview.png]

land.bin    the height over the 860 m square round the terraces, 600 x 600, 16 bits from LO to HI metres (teeter/land-grid.js reads it)
land.jpg    one picture, 2048 x 3072, because the ground may bind only so many. Its upper 2048 rows: R, G the normal's x and z; B how much sky the spot
            sees. Its lower 1024, the same square squeezed to half its height: R washed-down marl (0 bare bed, 1 apron), G whether the sun reaches it,
            B the bed's hardness
"""
import sys, os
import cv2
import numpy as np
from PIL import Image
src, OUT = sys.argv[1:3]; N, W, LO, HI = 1024, 860., -64., 128.; dx = W / N
h, free, bed = np.fromfile(src, np.float32).reshape(3, N, N)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
q = cv2.resize(h, (600, 600), interpolation=cv2.INTER_AREA); np.clip((q - LO) / (HI - LO) * 65535 + .5, 0, 65535).astype('<u2').tofile(f'{OUT}/land.bin')
S = 2048; st = W / S; big = lambda a: cv2.resize(a.astype(np.float32), (S, S), interpolation=cv2.INTER_CUBIC); fine, fr, hard = big(h), np.clip(big(free), 0, 1), np.clip(big(bed), 0, 1)
g = lambda a: np.gradient(a, st); gz, gx = g(fine); sl = np.hypot(gx, gz)
r = np.random.default_rng(5).random((S, S)).astype(np.float32); lift = lambda s, a: (lambda n: n / n.std() * a)(cv2.GaussianBlur(r, (0, 0), s) - .5)
# What the mesh is too coarse for: rubble, each hard bed's lip, and rills straight down the fall of the steep faces.
lip = np.interp(fine + lift(30, .5), np.arange(-70, 130, .1), cv2.GaussianBlur(np.random.default_rng(12).normal(0, 1, (1, 2000)), (0, 0), 3)[0] * 3.2)
fine = fine + fr * smooth(.18, .7, sl) * (lift(1, .04) + lift(2.4, .10) + lift(6, .20) + lip * .34)
gz, gx = g(fine); sl = np.hypot(gx, gz); n = np.dstack([-gx, np.ones_like(gx), -gz]); n /= np.linalg.norm(n, axis=2, keepdims=True)
shift = lambda a, z, x: cv2.warpAffine(a, np.float32([[1, 0, x], [0, 1, z]]), (S, S), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
sky = np.ones((S, S), np.float32)
for a in np.arange(12) * np.pi / 6:
    hor = np.zeros((S, S), np.float32)
    for t in (1.5, 3, 6, 12, 24, 48, 96, 180): hor = np.maximum(hor, (shift(fine, np.sin(a) * t, np.cos(a) * t) - fine) / (t * st))
    sky -= (hor / np.sqrt(1 + hor * hor)) / 12
SUN = np.array([-.80, .40, .44]); SUN /= np.linalg.norm(SUN); lit = np.ones((S, S), np.float32); ref = cv2.GaussianBlur(big(h), (0, 0), 2)      # teeter/atmosphere.js TEETER_SUN
for t in 2.2 * 1.17 ** np.arange(30): lit = np.minimum(lit, smooth(-.03 * t - .6, .03 * t + .2, ref + t * SUN[1] - shift(ref, SUN[2] * t / st, SUN[0] * t / st)))
steep = cv2.dilate(sl, np.ones((41, 41))); apron = np.clip(smooth(.62, .34, sl) * smooth(.4, .8, steep) + smooth(.22, .1, sl), 0, 1)
u8 = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); sheet = Image.new('RGB', (S, 3072))
sheet.paste(u8(np.dstack([n[..., 0] * .5 + .5, n[..., 2] * .5 + .5, sky])), (0, 0)); sheet.paste(u8(np.dstack([apron, lit, hard])).resize((S, 1024), Image.LANCZOS), (0, S))
o = dict(quality=78, optimize=True, progressive=True, subsampling=0); sheet.save(f'{OUT}/land.jpg', **o); sheet.resize((1024, 1536), Image.LANCZOS).save(f'{OUT}/small/land.jpg', **o); print('land', os.path.getsize(f'{OUT}/land.jpg') // 1024, 'KB', 'slope', np.percentile(sl, [50, 90, 99]))
if len(sys.argv) > 3: u8(((np.clip(n @ SUN, 0, 1) * lit * .8 + .2) * sky)[..., None] * (np.array([.8, .62, .45]) + (hard[..., None] - .5) * np.array([.3, .4, .5]))).resize((1200, 1200)).save(sys.argv[3])
