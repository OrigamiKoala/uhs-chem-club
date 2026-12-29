"""arrive-diff.py — for a run of pictures of one still view, the share (%) of 16-pixel tiles in each that differ from the last. For perf-arrive.mjs."""
import json, sys
import numpy as np
from PIL import Image
T = 16
def tiles(p):
    a = np.asarray(Image.open(p).convert('RGB'), np.float32)
    h, w = a.shape[0] // T * T, a.shape[1] // T * T
    a = a[:h, :w].reshape(h // T, T, w // T, T, 3)
    # The tile's mean and its roughness: a stand-in differs in colour, a blurred surface in detail.
    return np.concatenate([a.mean((1, 3)), a.std((1, 3))], -1)
S = [tiles(p) for p in sys.argv[1:]]
print(json.dumps([round(float((np.abs(s - S[-1]).max(-1) > 6).mean() * 100), 1) for s in S]))
