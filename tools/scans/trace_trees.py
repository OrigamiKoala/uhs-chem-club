#!/usr/bin/env python3
"""trace_trees.py — the outlines of the six live trees on Verdigris' sheet, as boxes, so a tree drawn on a card can throw its own shadow.

A card turns to face the player, so it cannot be what shades the ground. Touchstone stands a second, unseen sheet behind each tree, square to the sun,
cut to the tree's own outline (`src/three/touchstone/yard.js`). This reads the outline off the picture's alpha.

  python3 tools/scans/trace_trees.py      writes src/three/world-data/tree-shade.json (needs Pillow and numpy)

For each cell of the sheet (0 to 2, 4 to 6): `fine` and `plain`, lists of [x0, y0, x1, y1] in hundredths, x from -100 to 100 across the card, y up it from 0 to 100.
"""
import json, os
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
im = np.asarray(Image.open(os.path.join(ROOT, 'public/textures/verdigris/real/trees.webp')).split()[3], dtype=float) / 255
H, W = im.shape

def boxes(cell, n, least):
    u0, top = int((cell % 4) / 4 * W + 0.002 * W), (0 if cell < 4 else H // 2)
    a = im[top:top + H // 2, u0:u0 + int(0.246 * W)]
    grid = np.zeros((n, n), bool)
    for j in range(n):
        for i in range(n):
            part = a[int(j / n * a.shape[0]):max(int((j + 1) / n * a.shape[0]), int(j / n * a.shape[0]) + 1), int(i / n * a.shape[1]):int((i + 1) / n * a.shape[1])]
            grid[j, i] = (part > 0.35).mean() > least
    out, used = [], np.zeros_like(grid)
    for j in range(n):
        for i in range(n):
            if not grid[j, i] or used[j, i]: continue
            w = 1
            while i + w < n and grid[j, i + w] and not used[j, i + w]: w += 1
            h = 1
            while j + h < n and grid[j + h, i:i + w].all() and not used[j + h, i:i + w].any(): h += 1
            used[j:j + h, i:i + w] = True
            out.append([round(-100 + 200 * i / n, 1), round(100 - 100 * (j + h) / n, 1), round(-100 + 200 * (i + w) / n, 1), round(100 - 100 * j / n, 1)])
    return out

out = {str(c): {'fine': boxes(c, 80, 0.42), 'plain': boxes(c, 26, 0.4)} for c in (0, 1, 2, 4, 5, 6)}
with open(os.path.join(ROOT, 'src/three/world-data/tree-shade.json'), 'w') as f: json.dump(out, f, separators=(',', ':'))
print({c: (len(v['fine']), len(v['plain'])) for c, v in out.items()})
