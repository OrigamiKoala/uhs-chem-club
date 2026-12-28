"""pack.py — the tracer's raw numbers as pictures (called by tools/bake-ship.mjs): <raw dir> <out dir> <sheet w> <sheet h> <probes>

Light is written on a log scale, log2(1 + 40 L) over log2(1 + 40 MAX), which is an even step of about 2.5% from the darkest corner to a lamp;
`ship/light.js` undoes it. A probe's reflection is blurred here once for each roughness step, so the game reads one texel and never filters.
"""
import sys
import numpy as np
from PIL import Image

raw, out, W, H, P = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
rng = np.random.default_rng(1)


def enc(x, top, dither=True):
    y = np.log2(1 + 40 * np.maximum(x, 0)) / np.log2(1 + 40 * top) * 255
    if dither:
        y = y + rng.random(y.shape) - 0.5
    return np.clip(np.round(y), 0, 255).astype(np.uint8)


sheet = np.fromfile(f'{raw}/sheet.bin', np.float32).reshape(H, W, 4)
gone = sheet[..., 0] < 0
rgb, op = np.where(gone[..., None], 0, sheet[..., :3]), np.where(gone, 0, sheet[..., 3])
# Spill each face a texel outward, so the picture's compression and the filter never pull black in.
have = ~gone
for _ in range(2):
    acc, w = np.zeros_like(rgb), np.zeros((H, W), np.float32)
    ao = np.zeros((H, W), np.float32)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            m = np.roll(have, (dy, dx), (0, 1))
            acc += np.roll(rgb, (dy, dx), (0, 1)) * m[..., None]
            ao += np.roll(op, (dy, dx), (0, 1)) * m
            w += m
    new = ~have & (w > 0)
    rgb[new] = acc[new] / w[new][:, None]
    op[new] = ao[new] / w[new]
    have |= new
Image.fromarray(enc(rgb, 32)).save(f'{out}/sheet.webp', quality=92, method=6)
o = Image.fromarray(np.clip(np.round(op * 255), 0, 255).astype(np.uint8)).resize((W // 2, H // 2), Image.BOX).convert('RGB')
o.save(f'{out}/open.webp', quality=82, method=6)

# Probes: octahedral squares, y up. Levels: size on the sheet and the roughness it stands for.
R = 256
LEVELS = [(256, 0.0), (128, 0.14), (64, 0.28), (32, 0.5), (16, 0.85)]
probes = np.fromfile(f'{raw}/probes.bin', np.float32).reshape(P, R, R, 3)


def dirs(n):
    g = (np.arange(n) + 0.5) / n * 2 - 1
    u, v = np.meshgrid(g, g)
    y = 1 - np.abs(u) - np.abs(v)
    x, z = np.where(y < 0, (1 - np.abs(v)) * np.where(u >= 0, 1, -1), u), np.where(y < 0, (1 - np.abs(u)) * np.where(v >= 0, 1, -1), v)
    d = np.stack([x, y, z], -1)
    l = np.linalg.norm(d, axis=-1, keepdims=True)
    return (d / l).reshape(-1, 3).astype(np.float32), (1 / l[..., 0] ** 3).reshape(-1).astype(np.float32)


def border(t):
    """One texel round an octahedral square, folded over as the map folds."""
    n = t.shape[0]
    b = np.zeros((n + 2, n + 2, 3), t.dtype)
    b[1:-1, 1:-1] = t
    b[0, 1:-1], b[-1, 1:-1] = t[0, ::-1], t[-1, ::-1]
    b[1:-1, 0], b[1:-1, -1] = t[::-1, 0], t[::-1, -1]
    b[0, 0], b[0, -1], b[-1, 0], b[-1, -1] = t[-1, -1], t[-1, 0], t[0, -1], t[0, 0]
    return b


TW, TH = 256 + 2 + 128 + 2, 258
cols = 2
atlas = np.zeros((TH * ((P + cols - 1) // cols), TW * cols, 3), np.float32)
half = {n: (dirs(n)) for n in (16, 32, 64, 128)}
for p in range(P):
    ox, oy = (p % cols) * TW, (p // cols) * TH
    cur = probes[p]
    atlas[oy:oy + 258, ox:ox + 258] = border(cur)
    y = 0
    src = cur.reshape(128, 2, 128, 2, 3).mean((1, 3))
    for n, rough in LEVELS[1:]:
        # GGX lobe about the mirror direction, from the half-size picture (from the quarter-size one for the wide lobes).
        s = src if n == 128 else src.reshape(64, 2, 64, 2, 3).mean((1, 3))
        sd, sw = half[s.shape[0]]
        dd, _ = half[n]
        a2 = max(rough, 0.02) ** 4
        res = np.zeros((n * n, 3), np.float32)
        flat = s.reshape(-1, 3)
        for i in range(0, n * n, 2048):
            c = np.clip(dd[i:i + 2048] @ sd.T, -1, 1)
            h2 = (1 + c) / 2  # (n.h)^2 with n = v = r
            w = a2 / (h2 * (a2 - 1) + 1) ** 2 * np.maximum(c, 0) * sw
            res[i:i + 2048] = (w @ flat) / w.sum(1, keepdims=True)
        atlas[oy + y:oy + y + n + 2, ox + 258:ox + 258 + n + 2] = border(res.reshape(n, n, 3))
        y += n + 2
Image.fromarray(enc(atlas, 32)).save(f'{out}/probes.webp', quality=90, method=6)
print('probes', atlas.shape[1], 'x', atlas.shape[0])
