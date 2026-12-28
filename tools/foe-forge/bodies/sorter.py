"""The Sorter: a tapped trunk that got up and walked, with six limbs, a pulley at the end of each, and a bucket on every rope."""
from kit import *

NAME = 'The Sorter'
REACH = [(-1, 0.62, 1.05, 0.55), (1, 0.62, 1.10, 0.50), (-1, 1.42, 1.62, -0.10), (1, 1.50, 1.58, -0.05), (-1, 2.12, 1.18, 0.10), (1, 2.18, 1.22, 0.15)]


def limb(k):
    s, z, w, y = REACH[k]; p = f'limb{k + 1}'; root = V((s * 0.20, 0.72, z + 0.05)); tip = V((s * w, y, z + 0.52)); path = [root, V((s * w * 0.55, (0.72 + y) / 2 + 0.05, z + 0.14)), tip]
    scan('dry_branches_medium_01' if k % 2 else 'dead_tree_trunk', p, along=path if k % 2 == 0 else path[::-1], girth=(1.15, 0.85, 0.55) if k % 2 == 0 else (1.4, 1.9, 2.6), tris=2600, only='medium_01_b' if k % 2 else None, gain=0.6)
    if k % 2:
        tube(path, (0.13, 0.10, 0.07), bark(), p, 14, 40, True, 0.10, 0.22, k)
    for t in (0.2, 0.55):
        o, d = on(path, t); hoop(o, d, 0.15 - 0.05 * t, rust(), p, 0.05, 0.015, 24)
    # The pulley, the rope back to the trunk, and the bucket.
    o = tip + V((0, -0.02, -0.10)); lathe([(0.03, -0.04), (0.125, -0.04), (0.10, -0.012), (0.10, 0.012), (0.125, 0.04), (0.03, 0.04)], iron(), p, o, (90, 0, 0), 28); tube([o - V((0, 0.07, 0)), o + V((0, 0.07, 0))], 0.022, iron(), p, 10, 4)
    for y_ in (-0.06, 0.06):
        box((0.05, 0.012, 0.30), rust(), p, o + V((0, y_, 0.06)))
    drop = 0.50 if z < 1 else 0.40; b = o + V((-s * 0.11, 0, -drop)); q = f'pail{k + 1}'; rope([o + V((-s * 0.115, 0, 0.0)), b + V((0, 0, 0.30))], 0.011, q); rope([o + V((s * 0.03, 0, 0.115)), V((s * 0.45, 0.45, z + 0.60)), V((s * 0.21, 0.55, z + 0.34))], 0.011, p)
    scan('wooden_bucket_01', q, b + V((0, 0, 0.04)), (0, 0, 30 + 47 * k), 0.92, 3000, gain=0.42, sat=0.7, drip=0.5, moss=0.1)


def build():
    WEATHER.update(tar=0.10, drip=0.22, dirt=0.85, wear=0.7, damp=0.7, moss=0.35)
    # The trunk, tapped all over: a scanned bole split and bound back together.
    spine = [(0.03, 0.85, 0.35), (-0.07, 0.92, 1.0), (0.05, 0.90, 1.7), (-0.02, 0.86, 2.55)]
    scan('dead_tree_trunk_02', 'body', along=spine[::-1], girth=(0.62, 0.66, 0.78, 0.92), tris=11000, gain=0.42, sat=0.6)
    tube(spine, (0.34, 0.30, 0.26, 0.20), bark(gain=0.6), 'body', 28, 60, True, 0.12, 0.3, 4)
    for t in (0.10, 0.30, 0.52, 0.72, 0.90):
        o, d = on(spine, t); hoop(o, d, 0.40 - 0.12 * t, rust(), 'body', 0.085, 0.022, 40); bolt(o + V((0.02, -0.42 + 0.12 * t, 0)), (0, -1, 0), None, 'body', 0.034)
    for i, (x, z) in enumerate(((-0.12, 0.86), (0.10, 1.12), (-0.04, 1.36), (0.13, 1.72), (-0.11, 1.90))):   # taps
        tube([(x, 0.62, z), (x * 1.1, 0.42, z - 0.015), (x * 1.1, 0.38, z - 0.07)], 0.022, iron(gain=1.2), 'body', 12, 14); strings([((x * 1.1, 0.38, z - 0.07), 0.10 + 0.05 * (i % 3))])
    # Root legs, four to the front and two behind, clenched in the mud.
    for i, (x, y, r) in enumerate(((-1.25, -0.15, 0.13), (-0.62, -0.62, 0.12), (0.66, -0.60, 0.12), (1.28, -0.10, 0.13), (-0.9, 1.5, 0.12), (0.9, 1.5, 0.12))):
        k = V((x * 0.55, 0.85 + (y - 0.85) * 0.5, 0.62)); tube([(x * 0.12, 0.85, 0.62), k, V((x * 0.9, 0.85 + (y - 0.85) * 0.86, 0.26)), (x, y, -0.06)], (r * 1.5, r * 1.15, r * 0.9, r * 0.55), bark(tar=0.16), f'root{i + 1}', 18, 60, True, 0.16, 0.34, i + 9)
        for j in (-1, 1):
            tube([(x * 0.86, 0.85 + (y - 0.85) * 0.82, 0.30), (x + 0.12 * j, y - 0.02, 0.10), (x * 1.08 + 0.22 * j, y - 0.10 * abs(j), -0.05)], (r * 0.6, r * 0.42, r * 0.12), bark(tar=0.16), f'root{i + 1}', 12, 30, True, 0.16, 0.3, i * 3 + j)
    for k in range(6):
        limb(k)
    # The head: a cracked cask with a lamp in the split, under a cap of iron.
    scan('barrel_stove', 'head', (0, 0.82, 2.62), (0, 0, 20), (0.80, 0.80, 0.62), 5000, gain=0.40, sat=0.7); lathe([(0.0, 0.16), (0.10, 0.155), (0.29, 0.02), (0.31, 0.0), (0.29, -0.01), (0, 0.10)], plateiron(), 'head', (0, 0.82, 2.88), (0, 4, 0), 36)
    lathe([(0.10, 0), (0.15, 0), (0.155, 0.05), (0.11, 0.06), (0.10, 0)], iron(), 'head', (0, 0.60, 2.62), (90, 0, 0), 30); lathe([(0, 0), (0.10, 0), (0.10, 0.004), (0, 0.004)], glow((1, 0.45, 0.12), 34), 'head', (0, 0.585, 2.62), (90, 0, 0), 30)
    for i in (-1, 0, 1):
        tube([(i * 0.045, 0.535, 2.525), (i * 0.045, 0.535, 2.715)], 0.010, iron(), 'head', 8, 5)
    lantern((0.52, 0.34, 2.30), 1.35, 'lamp', (0, 0, 12), 50); chain([(0.50, 0.40, 2.74), (0.52, 0.34, 2.56)], 0.05, None, 'lamp'); tube([(0.12, 0.8, 2.74), (0.34, 0.6, 2.84), (0.50, 0.40, 2.75)], 0.024, iron(), 'head', 10, 16)


PARTS = {'body': None, 'head': ('body', (0, 0.86, 2.45)), 'lamp': ('head', (0.5, 0.4, 2.74))}
for _k, (_s, _z, _w, _y) in enumerate(REACH):
    PARTS[f'limb{_k + 1}'] = ('body', (_s * 0.20, 0.72, _z + 0.05)); PARTS[f'pail{_k + 1}'] = (f'limb{_k + 1}', (_s * _w, _y - 0.02, _z + 0.42)); PARTS[f'root{_k + 1}'] = ('body', (0, 0.85, 0.62))
SHED = ['pail3', 'pail4', 'limb5', 'limb6']
