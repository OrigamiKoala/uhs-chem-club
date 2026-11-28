"""Grade and pack Thornmere's CC0 texture sets into public/textures/thornmere/.

Every pack: <name>_diff.jpg (sRGB albedo), <name>_nor.jpg (OpenGL normal), <name>_arm.jpg (R AO, G rough, B metal).
No albedo value reaches pure black or white. The ground is graded pale and nearly grey, because the terrain's vertex
colours (thornmere/terrain.js `groundTint`) say what each patch is; the others are graded close to the colour the
world wants, and the materials in `src/three/thornmere.js` (`initPacks`) multiply each by a plain grey.
Run: python3 -I prep_thornmere.py <download dir> <out dir>
"""
import sys, os
import numpy as np
from PIL import Image

DL, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)


def load(p, size, mode='RGB'):
    return np.asarray(Image.open(p).convert(mode).resize(size, Image.LANCZOS), dtype=np.float32) / 255.0


def save(a, p, q):
    a = np.clip(a * 255.0 + 0.5, 0, 255).astype(np.uint8)
    Image.fromarray(a).save(p, quality=q, optimize=True, progressive=True)


def grade(rgb, sat, mean, tint=(1, 1, 1), contrast=1.0, lo=0.04, hi=0.9):
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    out = lum[..., None] + (rgb - lum[..., None]) * sat
    m = out.mean()
    out = (out - m) * contrast + m
    out = out * (mean / out.mean())
    out = out * np.array(tint, dtype=np.float32)
    return np.clip(out, lo, hi)


def lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def ph(asset, size=(1024, 1024)):
    d = f'{DL}/{asset}'
    return (load(f'{d}/{asset}_diff_1k.jpg', size), load(f'{d}/{asset}_nor_gl_1k.jpg', size),
            load(f'{d}/{asset}_arm_1k.jpg', size))


def pack(name, diff, nor, arm, q=(80, 74, 70), rough=None, metal=False):
    save(diff, f'{OUT}/{name}_diff.jpg', q[0])
    save(nor, f'{OUT}/{name}_nor.jpg', q[1])
    arm = arm.copy()
    if not metal:
        arm[..., 2] = 0                  # bark, pitch and wood are not bare metal
    if rough is not None:                # (lo, hi): the roughness channel remapped into this range
        g = arm[..., 1]
        arm[..., 1] = rough[0] + (g - g.min()) / max(1e-6, g.max() - g.min()) * (rough[1] - rough[0])
    save(arm, f'{OUT}/{name}_arm.jpg', q[2])
    return lin(diff).mean(axis=(0, 1))


means = {}

# GROUND (mud_cracked_dry_riverbed_002, 2 m): a crust broken into plates a hand to a forearm across, which is how
# weathered pitch crazes in the sun. Greyed almost to neutral and kept pale: the vertex colours make it pitch.
d, n, a = ph('mud_cracked_dry_riverbed_002')
means['ground'] = pack('ground', grade(d, sat=0.12, mean=0.6, tint=(1.0, 0.99, 0.96), contrast=1.25), n, a, rough=(0.55, 0.95))

# BARK (bark_willow_02, 2.15 m): deep vertical furrows with ridges between. The stumps, the gate's towers, the snags.
d, n, a = ph('bark_willow_02')
means['bark'] = pack('bark', grade(d, sat=0.45, mean=0.4, contrast=1.1), n, a, rough=(0.72, 0.98))

# ROOT (japanese_cedar_bark, 1 m x 2 m): long fibrous strips. The root columns and the inside of the fallen trunk.
# The photo is twice as tall as wide; it is kept that way at half size (512 x 1024).
d, n, a = ph('japanese_cedar_bark', (512, 1024))
means['root'] = pack('root', grade(d, sat=0.4, mean=0.4, contrast=1.05), n, a, rough=(0.75, 0.98))

# PLATE (metal_plate_02, 2 m): dark riveted plate in panels. The armour, the still's roof and the steel fittings.
d, n, a = ph('metal_plate_02')
means['plate'] = pack('plate', grade(d, sat=0.3, mean=0.36, contrast=1.05), n, a, rough=(0.38, 0.9), metal=True)

# RUST (rust_coarse_01, 2.2 m): coarse scaled rust. The retort, the pails, a receiver, the pump beams.
d, n, a = ph('rust_coarse_01')
means['rust'] = pack('rust', grade(d, sat=0.6, mean=0.32, contrast=1.05), n, a, rough=(0.62, 0.95), metal=True)

# PLANKS (weathered_planks, 2 m): grey boards, grain along v. The pit's piles, deck timbers and shelves.
d, n, a = ph('weathered_planks')
means['planks'] = pack('planks', grade(d, sat=0.4, mean=0.4, tint=(1.0, 0.98, 0.94), contrast=1.05), n, a, rough=(0.68, 0.97))

for k, v in means.items():
    print(f'{k}: linear mean {v.round(4).tolist()}')
