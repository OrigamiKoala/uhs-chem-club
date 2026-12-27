"""Pack Brinewire's weathered country for the game.

  node tools/scans/brinewire-land-grid.mjs <scratch>
  python3 tools/scans/prep_brinewire_land.py <scratch> public/textures/brinewire/real [preview.jpg]

land.bin    the height, 720 x 720 over 1800 m, 16 bits from LO to HI metres (brinewire/land.js reads it)
land.jpg    2048 x 3072 over the 800 m round the barrage (x -340 to 460, z -400 to 400), because the ground may bind only so many pictures.
            Upper 2048 rows: R, G the normal's x and z; B how much sky the spot sees. Lower 1024, the same square squeezed to half its height:
            R plants (0 bare, 1 thick), G creek and wet mud, B bare rock
"""
import sys, os
import numpy as np
from PIL import Image, ImageFile
from scipy import ndimage
ImageFile.MAXBLOCK = 1 << 25
SRC, OUT = sys.argv[1:3]
N, W = 720, 1800.; dx = W / N; LO, HI = -8., 260.
rd = lambda n: np.fromfile(f'{SRC}/{n}.f32', np.float32).reshape(N, N)
h, creek, gain, marsh, area = map(rd, ('land', 'creek', 'gain', 'marsh', 'area'))
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
os.makedirs(f'{OUT}/small', exist_ok=True)
np.clip((h - LO) / (HI - LO) * 65535 + .5, 0, 65535).astype('<u2').tofile(f'{OUT}/land.bin')
S, P, X0, Z0 = 2048, 800., -340., -400.; st = P / S
c = (np.arange(S) + .5) * st; at = np.meshgrid((c + Z0 + W / 2) / dx - .5, (c + X0 + W / 2) / dx - .5, indexing='ij')
see = lambda a, o=1: ndimage.map_coordinates(a, at, order=o, mode='nearest')
h = np.where(h > 1, ndimage.gaussian_filter(h, .7), h); fine = see(h, 3); X, Z = np.meshgrid(c + X0, c + Z0)
r = np.random.default_rng(4).random((S, S)); g = lambda s, a: (lambda q: q / q.std() * a)(ndimage.gaussian_filter(r, s))
gz, gx = np.gradient(fine, st); sl = np.hypot(gx, gz); above = smooth(-.4, 3, fine)
mr = see(marsh)
# Beds of slate and grit, no two as thick, standing out of a face or eaten back.
col = np.random.default_rng(12); prof = np.zeros(3200); y = 0
while y < 3100:
    t = int(col.gamma(2., 9)) + 5; prof[y:y + t] = col.normal(0, 1); y += t
prof = ndimage.gaussian_filter1d(prof, 2)
bed = np.interp(fine + 10 + X * .10 - Z * .04 + g(50, 3) + g(14, .7), np.arange(3200) / 10., prof) * .34
rough = sum(g(s, a) for s, a in ((1.2, .025), (3, .07), (7, .18), (16, .4)))
fine = fine + (rough * smooth(.15, 1.1, sl) + bed * smooth(.55, 1.2, sl)) * above + g(1.4, .035) * mr + g(6, .05) * mr
gz, gx = np.gradient(fine, st); n = np.dstack([-gx, np.ones_like(gx), -gz]); n /= np.linalg.norm(n, axis=2, keepdims=True)
sky = np.ones((S, S))
for a in np.arange(12) * np.pi / 6:
    hor = np.zeros((S, S))
    for t in (1.5, 3, 6, 12, 24, 48, 96): hor = np.maximum(hor, (ndimage.shift(fine, (np.sin(a) * t, np.cos(a) * t), order=1, mode='nearest') - fine) / (t * st))
    sky -= hor / np.sqrt(1 + hor * hor) / 12
sky = np.clip(sky, 0, 1)
gz, gx = np.gradient(ndimage.gaussian_filter(fine, 1.5), st); sl = np.hypot(gx, gz)
wet = np.clip(see(creek) * 1.25, 0, 1) * mr
rock = smooth(.95, 1.4, sl + g(4, .12)) * above
hillgrass = smooth(1.25, .85, sl + g(6, .12)) * smooth(11.2, 14, fine) * (X < -34.6) + smooth(1.25, .85, sl + g(6, .12)) * smooth(1.5, 5, fine) * (X >= -34.6)
platform = smooth(-1.30, -.62, fine + g(5, .10) + g(20, .14)) * mr * (1 - smooth(.10, .38, wet))
plants = np.clip(np.maximum(hillgrass, platform) * (1 - rock), 0, 1)
u8 = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
sheet = Image.new('RGB', (2048, 3072))
sheet.paste(u8(np.dstack([n[..., 0] * .5 + .5, n[..., 2] * .5 + .5, sky])), (0, 0))
sheet.paste(u8(np.dstack([plants, wet, rock])).resize((2048, 1024), Image.LANCZOS), (0, 2048))
o = dict(quality=78, optimize=True, progressive=True, subsampling=0)
sheet.save(f'{OUT}/land.jpg', **o); sheet.resize((1024, 1536), Image.LANCZOS).save(f'{OUT}/small/land.jpg', **o)
print('height', h.min(), h.max(), 'land.jpg', os.path.getsize(f'{OUT}/land.jpg') // 1024, 'KB')
if len(sys.argv) > 3:
    L = np.array([.78, .56, .28]); L /= np.linalg.norm(L); lit = (np.clip(n @ L, 0, 1) * .8 + .2) * sky
    C = np.array([.42, .38, .32]) * np.ones((S, S, 3)); C = C + (np.array([.45, .40, .20]) - C) * plants[..., None]; C = C + (np.array([.38, .34, .30]) - C) * rock[..., None]
    C[fine < np.where(X < -34.6, 10.2, -1.6)] = (.15, .4, .4); Image.fromarray((np.clip(C * lit[..., None] * 1.7, 0, 1) * 255).astype(np.uint8)).save(sys.argv[3])
