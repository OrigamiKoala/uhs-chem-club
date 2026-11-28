"""Grade and pack Lodestone's CC0 texture sets into public/textures/lodestone/.

Every pack: <name>_diff.jpg (sRGB albedo), <name>_nor.jpg (OpenGL normal), <name>_arm.jpg (R AO, G rough, B metal).
No albedo value reaches pure black or white. Prints each pack's mean linear luminance: `rock.js` divides the map's
grain by it (`grainMean` in `src/three/lodestone.js`, `initPacks`), so the beds keep their colour over any photo.
Run: python3 -I prep_lodestone.py <download dir> <out dir>
"""
import sys, os
import numpy as np
from PIL import Image

DL, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
SIZE = 1024
LUM = np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)


def load(p, mode='RGB'):
    return np.asarray(Image.open(p).convert(mode).resize((SIZE, SIZE), Image.LANCZOS), dtype=np.float32) / 255.0


def save(a, p, q):
    a = np.clip(a * 255.0 + 0.5, 0, 255).astype(np.uint8)
    Image.fromarray(a).save(p, quality=q, optimize=True, progressive=True)


def lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def grade(rgb, sat, mean, tint=(1, 1, 1), contrast=1.0, lo=0.04, hi=0.88):
    lum = rgb @ LUM
    out = lum[..., None] + (rgb - lum[..., None]) * sat
    m = out.mean()
    out = (out - m) * contrast + m
    out = out * (mean / out.mean())
    out = out * np.array(tint, dtype=np.float32)
    return np.clip(out, lo, hi)


def ph(asset):
    d = f'{DL}/{asset}'
    return load(f'{d}/{asset}_diff_1k.jpg'), load(f'{d}/{asset}_nor_gl_1k.jpg'), load(f'{d}/{asset}_arm_1k.jpg')


def pack(name, diff, nor, arm, q=(80, 74, 70), metal=False, rough=None):
    save(diff, f'{OUT}/{name}_diff.jpg', q[0])
    save(nor, f'{OUT}/{name}_nor.jpg', q[1])
    arm = arm.copy()
    if not metal:
        arm[..., 2] = 0
    if rough is not None:
        g = arm[..., 1]
        arm[..., 1] = rough[0] + (g - g.min()) / max(1e-6, g.max() - g.min()) * (rough[1] - rough[0])
    save(arm, f'{OUT}/{name}_arm.jpg', q[2])
    print(name, 'mean linear luminance', round(float((lin(diff) @ LUM).mean()), 4))


# FACE (cliff_side): thin flaggy beds broken by joints, as banded iron weathers. Greyed almost to neutral: the beds'
# colour is drawn by height in the world (rock.js); the photo gives only grain, joints and relief.
d, n, a = ph('cliff_side')
pack('face', grade(d, 0.1, 0.5, contrast=1.25), n, a, q=(78, 76, 70), rough=(0.62, 0.95))

# FLOOR (red_laterite_soil_stones): red grit with angular pebbles, the dry wash and the hollow. Kept red, a little
# less saturated and a touch darker, the colour of iron-rich desert soil.
d, n, a = ph('red_laterite_soil_stones')
pack('floor', grade(d, 0.85, 0.3, tint=(1.0, 0.97, 0.95), contrast=1.1), n, a, q=(80, 72, 68), rough=(0.78, 1.0))

# RUST (rusty_metal_02): sheet steel rusted through its paint. Saturation down, warmed toward brown; the materials
# multiply it by their own grey, so one photo serves rusted, cast and dark steel.
d, n, a = ph('rusty_metal_02')
pack('rust', grade(d, 0.55, 0.34, tint=(1.0, 0.95, 0.9), contrast=1.05), n, a, q=(78, 72, 68), metal=True)
