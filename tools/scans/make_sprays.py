#!/usr/bin/env python3
"""make_sprays.py REAL_DIR — compose `spray.webp` from `frond.webp`: four sprays of foliage (2 x 2), each a forked twig hung with some fifty small leaves,
and `limbs.webp`: four bare twigs for dead trees. One card then holds a whole leafy bough end, at a leaf size that is right for a tree.
Each spray grows from the middle of its cell's left edge toward the right."""
import math, os, random, sys
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
D = sys.argv[1]; C = 768
sheet = Image.open(os.path.join(D, 'frond.webp')).convert('RGBA')
s = sheet.width / 1024
# The three leaves of the photograph, each cut out and turned so that its stalk is at the left, its tip to the right.
cuts = [sheet.crop(tuple(int(v * s) for v in b)) for b in ((160, 20, 1010, 480), (0, 330, 440, 720), (240, 600, 1024, 1024))]
cuts[2] = cuts[2].transpose(Image.FLIP_LEFT_RIGHT)

def spray(seed, bare):
    r = random.Random(seed); im = Image.new('RGBA', (C, C), (0, 0, 0, 0)); twigs = []
    def grow(x, y, a, L, w, depth):
        n = 14; pts = [(x, y)]; bend = r.uniform(-0.05, 0.05)
        for i in range(n):
            a += bend + r.uniform(-0.09, 0.09); a += (0.02 if math.sin(a) < 0.5 else -0.01); x += math.cos(a) * L / n; y += math.sin(a) * L / n; pts.append((x, y))
            if depth < 2 and i > 1 and i % (2 if depth == 0 else 3) == 0:
                q = 1 if (i // 2) % 2 else -1
                grow(x, y, a + q * r.uniform(0.45, 0.95), L * r.uniform(0.34, 0.55) * (1 - i / n * 0.5), w * 0.55, depth + 1)
        twigs.append((pts, w, depth, a))
    grow(6, C * 0.5, r.uniform(-0.1, 0.1), C * (0.80 if bare else 0.70), 13 if bare else 9, 0)
    d = ImageDraw.Draw(im)
    def wood():
        for pts, w, depth, _ in twigs:
            for i in range(len(pts) - 1):
                k = w * (1 - 0.75 * i / len(pts)); t = r.randint(-8, 8)
                d.line([pts[i], pts[i + 1]], fill=(74 + t, 64 + t, 53 + t, 255), width=max(2, int(k)))
    wood()
    if not bare:
        leaves = []
        for pts, w, depth, a in twigs:
            for i in range(3 if depth else 6, len(pts), 2 if depth else 3):
                h = math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0])
                for q in (-1, 1):
                    if r.random() < 0.44: leaves.append((pts[i], h + q * r.uniform(0.35, 1.15), r.uniform(0.05, 0.085)))
            leaves.append((pts[-1], a, 0.08))
        r.shuffle(leaves)
        for k, ((x, y), a, size) in enumerate(leaves):
            leaf = r.choice(cuts); W = int(C * size); leaf = leaf.resize((W, max(4, int(leaf.height * W / leaf.width))), Image.LANCZOS)
            # The leaves underneath are in the shade of the others.
            leaf_a = leaf.getchannel('A'); lit = 0.55 + 0.5 * k / len(leaves) + r.uniform(-0.08, 0.08)
            leaf = ImageEnhance.Brightness(leaf.convert('RGB')).enhance(lit).convert('RGBA'); leaf.putalpha(leaf_a)
            pad = Image.new('RGBA', (W * 2, W * 2), (0, 0, 0, 0)); pad.paste(leaf, (W, W - leaf.height // 2)); pad = pad.rotate(-math.degrees(a), resample=Image.BICUBIC)
            X, Y = int(x - W), int(y - W)
            cx, cy = max(0, -X), max(0, -Y)
            if X + cx < C and Y + cy < C and cx < pad.width and cy < pad.height: im.alpha_composite(pad.crop((cx, cy, min(pad.width, C - X), min(pad.height, C - Y))), (X + cx, Y + cy))
    return im

for name, bare in (('spray', False), ('limbs', True)):
    out = Image.new('RGBA', (2 * C, 2 * C), (0, 0, 0, 0))
    for i in range(4): out.paste(spray(40 + i * 7 + bare, bare), ((i % 2) * C, (i // 2) * C))
    # Spread the colour out under the clear parts, so that no dark or white rim shows when the picture is shrunk.
    rgb, a = out.convert('RGB'), out.getchannel('A'); fill = out.copy()
    for rad in (2, 6, 18, 60):
        pm = Image.new('RGBA', out.size); pm = Image.composite(out, pm, a).filter(ImageFilter.GaussianBlur(rad))
        fill = Image.alpha_composite(Image.merge('RGBA', (*pm.convert('RGB').split(), pm.getchannel('A').point(lambda v: 255 if v > 3 else 0))), fill)
    solid = Image.new('RGB', out.size, (70, 78, 44) if not bare else (74, 64, 53)); solid.paste(fill.convert('RGB'), (0, 0), fill.getchannel('A'))
    small = Image.merge('RGBA', (*solid.split(), a)).resize((1024, 1024), Image.LANCZOS)
    small.save(os.path.join(D, f'{name}.webp'), quality=86, method=5, exact=True); print(name, os.path.getsize(os.path.join(D, f'{name}.webp')) // 1024, 'KB')

# Each hank of the hanging moss narrows to its own rope: the drawn sheet runs on from hank to hank, and a card cut out of it would have straight sides.
import numpy as np
b = Image.open(os.path.join(D, 'beard.webp')).convert('RGBA'); a = np.asarray(b).astype(float).copy()
if not a[:, 0, 3].any() and not a[:, a.shape[1] // 4, 3].any(): sys.exit('beard already trimmed')
H, W = a.shape[:2]; u = (np.arange(W) / W * 4) % 1; v = np.arange(H) / H; ph = np.floor(np.arange(W) / W * 4)
half = 0.44 - 0.20 * v[:, None] ** 1.3 + 0.035 * np.sin(v[:, None] * 17 + ph[None] * 2.1) + 0.02 * np.sin(v[:, None] * 41 + ph[None] * 4.7)
edge = np.clip((half - np.abs(u[None] - 0.5)) / 0.11, 0, 1)
rough = np.random.default_rng(5).random((H // 6 + 1, W // 3 + 1)).repeat(6, 0).repeat(3, 1)[:H, :W]
a[..., 3] *= np.where(edge >= 1, 1, np.where(edge > rough, 1, 0)) * (edge > 0)
Image.fromarray(a.astype('uint8'), 'RGBA').save(os.path.join(D, 'beard.webp'), quality=86, method=5, exact=True); print('beard trimmed')
