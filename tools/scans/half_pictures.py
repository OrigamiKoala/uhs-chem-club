"""half_pictures.py — the half-size copies a phone takes of the pictures that are loaded by address.

  python3 tools/scans/half_pictures.py            makes any that are missing or older than the picture they are half of
  python3 tools/scans/half_pictures.py --check    only says which are

Worlds with a picture store (`scan/store.js`) make their own halves in their own prep scripts. The folders below are read through
`materials/image-texture.js`, which sends a touch device to `small/` in the same folder (`HALVED` there lists the same folders).
A quarter of the memory each, on a screen that has not the pixels to show the difference. A normal map is averaged as directions and
made unit length again; a cut-out keeps the colour under its clear parts, so no dark line grows round a leaf.
"""
import os, sys, json
import numpy as np
from PIL import Image, ImageFile
ImageFile.MAXBLOCK = 1 << 25

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
FOLDERS = json.load(open(os.path.join(ROOT, 'src/three/materials/halved.json')))
check = '--check' in sys.argv
made = old = 0
for folder in FOLDERS:
    src = os.path.join(ROOT, 'public', folder.strip('/')); out = os.path.join(src, 'small')
    for f in sorted(os.listdir(src)):
        if not f.endswith(('.jpg', '.webp')): continue
        a, b = os.path.join(src, f), os.path.join(out, f)
        if os.path.exists(b):
            w, h = Image.open(a).size
            if Image.open(b).size == (w // 2, h // 2) and os.path.getmtime(b) >= os.path.getmtime(a) - (1e9 if check else 0): continue
        old += 1
        if check: print('needs a half-size copy:', os.path.relpath(a, ROOT)); continue
        os.makedirs(out, exist_ok=True)
        im = Image.open(a); half = (im.width // 2, im.height // 2)
        stem = f.rsplit('.', 1)[0]
        if im.mode == 'RGBA':
            r = Image.merge('RGBA', [c.resize(half, Image.BOX) for c in im.split()])
            r.save(b, quality=84, method=6, exact=True)
        else:
            im = im.convert('RGB').resize(half, Image.LANCZOS)
            if stem.endswith(('_nor', '_n')):
                v = np.asarray(im, np.float32) / 127.5 - 1; v /= np.maximum(np.linalg.norm(v, axis=2, keepdims=True), 1e-4)
                im = Image.fromarray(np.uint8(np.clip((v + 1) * 127.5 + 0.5, 0, 255)))
            im.save(b, quality=84, optimize=True, progressive=True, subsampling=0 if stem.endswith(('_nor', '_n', '_arm')) else 2)
        made += 1
print(f'{old} missing or old' if check else f'{made} made')
sys.exit(1 if check and old else 0)
