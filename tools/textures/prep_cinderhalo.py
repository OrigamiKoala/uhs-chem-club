"""Grade and pack Cinder Halo's CC0 texture sets into public/textures/cinderhalo/.

Every pack: <name>_diff.jpg (sRGB albedo), <name>_nor.jpg (OpenGL normal), <name>_arm.jpg (R AO, G rough, B metal).
No albedo value reaches pure black or white. The ground packs (cinder, rock) are multiplied by the terrain's vertex
paint in the ground shader, which divides by the mean printed here (mirrored as GROUND_MEAN in
`src/three/cinderhalo/ground.js`), so their mean only sets contrast, not tone. The concrete pack sets its own tone.
Run: python3 -I prep_cinderhalo.py <download dir> <out dir>
"""
import sys, os
import numpy as np
from PIL import Image

DL, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
SIZE = 1024


def load(p, mode='RGB'):
    return np.asarray(Image.open(p).convert(mode).resize((SIZE, SIZE), Image.LANCZOS), dtype=np.float32) / 255.0


def save(a, p, q):
    a = np.clip(a * 255.0 + 0.5, 0, 255).astype(np.uint8)
    Image.fromarray(a).save(p, quality=q, optimize=True, progressive=True)


def grade(rgb, sat, mean, tint=(1, 1, 1), contrast=1.0, lo=0.03, hi=0.88):
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    out = lum[..., None] + (rgb - lum[..., None]) * sat
    m = out.mean()
    out = (out - m) * contrast + m
    out = out * (mean / out.mean())
    out = out * np.array(tint, dtype=np.float32)
    return np.clip(out, lo, hi)


def ph(asset):
    d = f'{DL}/{asset}'
    return load(f'{d}/{asset}_diff_1k.jpg'), load(f'{d}/{asset}_nor_gl_1k.jpg'), load(f'{d}/{asset}_arm_1k.jpg')


def pack(name, diff, nor, arm, q=(78, 76, 70)):
    save(diff, f'{OUT}/{name}_diff.jpg', q[0])
    save(nor, f'{OUT}/{name}_nor.jpg', q[1])
    arm = arm.copy()
    arm[..., 2] = 0          # nothing here is bare metal
    save(arm, f'{OUT}/{name}_arm.jpg', q[2])
    return diff.mean(axis=(0, 1))


means = {}

# CINDER (rock_ground): broken grit and clasts in dust. Almost grey: the terrain's paint (black cinder, pale ash, glass)
# sets the colour, the photo gives the grain.
d, n, a = ph('rock_ground')
means['cinder'] = pack('cinder', grade(d, sat=0.25, mean=0.45, contrast=1.2), n, a)

# ROCK (dark_rock_02): fractured, layered dark rock, for the crater walls (the ejecta in section) and the rims.
d, n, a = ph('dark_rock_02')
means['rock'] = pack('rock', grade(d, sat=0.3, mean=0.32, contrast=1.1, hi=0.66), n, a)

# CONCRETE (concrete_wall_006): poured concrete with form-tie holes and stains; a little cool to sit with the plates.
d, n, a = ph('concrete_wall_006')
means['concrete'] = pack('concrete', grade(d, sat=0.35, mean=0.46, tint=(0.99, 1.0, 1.01), contrast=1.1), n, a)

for k, v in means.items():
    print(k, 'mean rgb', np.round(v, 3).tolist())
for f in sorted(os.listdir(OUT)):
    print(f, os.path.getsize(f'{OUT}/{f}'))
