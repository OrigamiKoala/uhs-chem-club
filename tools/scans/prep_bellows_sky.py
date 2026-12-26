"""Render Bellows' cloud sea and pack it with its photographed sky into public/textures/bellows/real/.

  python3 -I tools/scans/prep_bellows_sky.py render <clouds binary> <work dir> [shadow.f32]     about an hour on four cores (clouds/clouds.cpp)
  python3 -I tools/scans/prep_bellows_sky.py pack <download dir> <work dir> <out dir> [part ...]      parts: sky far near heads

The sky is Poly Haven's autumn_field_puresky (CC0, public/textures/bellows/LICENSE.md), <download dir>/autumn_field_puresky/..._4k.hdr. Its sun
(29.05 degrees up) is brought to where the world's stands (34 degrees up, azimuth 250) by turning the picture and stretching it upward.
Directions: u = atan2(z, x) / 2 pi + 1/2, as three's SphereGeometry and bellows/atmosphere.js have it. Every picture holds sqrt(L / max).

sky.jpg     the dome, 4096 x 1024, row 0 the zenith, max 3
far.jpg     everything past the near sea, over that sky: 8192 wide, elevations 14 down to -34, max 2.2
near.jpg    the near sea's light, NEAR_M square about the middle of the works, max 1.6
heads.jpg   the standing heads and the torn wisps, max 1.6; the lower half of the picture is their cover
seah.jpg    the near sea's top, SEA - 64 (black) to SEA + 64 (white)
sea.bin     Uint16: the near sea's heights (NEAR_N square, the same scale), then how far off the far cloud is (FAR_W x FAR_H, in quarter metres)
bellows-sky.json (src/three/world-data/)   where each head stands and where it lies in heads.jpg
"""
import sys, os, json, subprocess
import numpy as np
SEA, NEAR_M, NEAR_N, FAR_W, FAR_H, E0, E1 = -46., 960., 241, 384, 72, -34., 14.
if sys.argv[1] == 'render':
    b, w = sys.argv[2:4]; sh = [f'shadow={sys.argv[4]}'] if len(sys.argv) > 4 else []
    for a in (['near', w, 'w=2048', f'm={NEAR_M}', 'cell=2.5', 'n=480', 'ss=2'] + sh, ['heads', w, 's=896', 'ss=2', 'cell=3.2', 'n=620'], ['wisps', w, 's=512', 'ss=4'],
              ['pano', w, 'w=6144', 'h=819', f'e0={E0}', f'e1={E1}', 'ss=1', 'cell=4', 'n=400']): subprocess.run([b] + a, check=True)
    sys.exit()
from PIL import Image
from scipy import ndimage
DL, WK, OUT = sys.argv[2:5]; PARTS = sys.argv[5:]; os.makedirs(f'{OUT}/small', exist_ok=True)
want = lambda p: not PARTS or p in PARTS
F = np.float32; rng = np.random.default_rng(1)
KEEP = {'far': 6144, 'sky': 4096, 'heads': 3072}


def fill(c, t=.62, k=.5):
    """Cloud in another cloud's shadow is lit by what the lit cloud round it throws back, which clouds.cpp's few bounces fall short of: the darks come up."""
    L = np.maximum(c @ np.array([.2126, .7152, .0722], F), 1e-4)[..., None]; return c * np.where(L < t, (L / t) ** (k - 1), 1)


def save(a, name, q, top=None, sub=0):
    v = np.sqrt(np.clip(a / top, 0, 1)) if top else np.clip(a, 0, 1)
    # A grain of half a step, so a clear sky does not band.
    im = Image.fromarray(np.clip(v * 255 + rng.random(v.shape[:2] + (1,) * (v.ndim - 2)).astype(F), 0, 255).astype(np.uint8)); full = KEEP.get(name, im.width)
    for w, d in ((full, OUT), (full // 2, f'{OUT}/small')):
        i = im if im.width <= w else im.resize((w, im.height * w // im.width), Image.LANCZOS); i.save(f'{d}/{name}.jpg', quality=q, optimize=True, progressive=True, subsampling=sub)
    print(name, im.size, os.path.getsize(f'{OUT}/{name}.jpg') // 1024, 'KB', flush=True)


def read_hdr(p):
    b = open(p, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); H, W = int(b[i:j].split()[1]), int(b[i:j].split()[3])
    d = np.frombuffer(b[j + 1:], np.uint8); out = np.zeros((H, W, 4), np.uint8); k = 0
    for y in range(H):
        k += 4
        for c in range(4):
            x = 0
            while x < W:
                n = int(d[k]); k += 1
                if n > 128: n -= 128; out[y, x:x + n, c] = d[k]; k += 1
                else: out[y, x:x + n, c] = d[k:k + n]; k += n
                x += n
    return out[..., :3] * np.exp2(out[..., 3].astype(F) - 136)[..., None]


EL, AZ = np.radians(34), np.radians(250); SX, SZ = np.sin(AZ) * np.cos(EL), np.cos(AZ) * np.cos(EL); SUN_U = np.arctan2(SZ, SX) / (2 * np.pi) + .5
PH_EL, PH_U = 29.05, .6007


def sky_at(W, el):
    """The photographed sky on rows of elevation `el` (degrees, 0 and up), W across."""
    H = SKY.shape[0]; e = np.where(el < 34, el * PH_EL / 34, (el - 34) * (90 - PH_EL) / 56 + PH_EL); y = (90 - np.maximum(e, .6)) / 180 * H - .5
    x = ((np.arange(W) + .5) / W - SUN_U + PH_U) * SKY.shape[1] - .5; yy, xx = np.meshgrid(y, x, indexing='ij')
    return np.dstack([ndimage.map_coordinates(SKY[..., k], [yy.clip(0, H - 1), xx % SKY.shape[1]], order=1, mode='grid-wrap') for k in range(3)])


if want('sky') or want('far'):
    c = f'{WK}/sky.npy'
    if not os.path.exists(c): np.save(c, read_hdr(f'{DL}/autumn_field_puresky/autumn_field_puresky_4k.hdr'))
    SKY = np.load(c) * .80
    # The camera's own banding along the horizon: smoothed along it.
    h = SKY.shape[0] // 2; low = SKY[h - 90:h + 10]; SKY[h - 90:h + 10] = low + (ndimage.gaussian_filter1d(low, 90, axis=1, mode='wrap') - low) * np.linspace(0, 1, 100)[:, None, None] ** .5
if want('sky'):
    save(sky_at(4096, 90 - (np.arange(1024) + .5) / 1024 * 90), 'sky', 92, 3.)
if want('far'):
    W, H = 6144, 819; a = np.fromfile(f'{WK}/pano.f32', F).reshape(H, W, 4); el = E1 - (np.arange(H) + .5) / H * (E1 - E0)
    s = sky_at(W, np.maximum(el, 0)); save(fill(a[..., :3] / np.maximum(a[..., 3:], .02)) * a[..., 3:] + s * (1 - a[..., 3:]), 'far', 88, 2.2, 1)
    d = np.fromfile(f'{WK}/pano_d.f32', F).reshape(H, W)
    # How far off: near edges win (a head's edge must not be dragged back to the sky), then smoothed; the open sky stands with the farthest cloud under it.
    d = np.where((d < 1) | (a[..., 3] < .5), 6000, np.minimum(d, 6000)); d = ndimage.minimum_filter(d, (15, 21), mode=('nearest', 'wrap')); d = np.exp(ndimage.gaussian_filter(np.log(d), (9, 14), mode=('nearest', 'wrap')))
    v = np.linspace(0, H - 1, FAR_H); u = np.arange(FAR_W) * W / FAR_W; far = ndimage.map_coordinates(d, np.meshgrid(v, u, indexing='ij'), order=1, mode='nearest'); np.save(f'{WK}/far_d.npy', far)
if want('near'):
    W = 2048; h = np.fromfile(f'{WK}/near_h.f32', F).reshape(W, W); c = np.fromfile(f'{WK}/near_c.f32', F).reshape(W, W, 3)
    c = np.dstack([ndimage.median_filter(c[..., k], 3) for k in range(3)]) * .5 + c * .5; save(fill(c), 'near', 88, 1.6, 1)
    hs = ndimage.gaussian_filter(h, 3); q = np.clip((hs - SEA) / 128 + .5, 0, 1); save(np.asarray(Image.fromarray(q.astype(F)).resize((1024, 1024), Image.BOX)), 'seah', 90)
    k = np.linspace(0, W - 1, NEAR_N); g = ndimage.map_coordinates(q, np.meshgrid(k, k, indexing='ij'), order=1); np.save(f'{WK}/near_g.npy', g)
if want('near') or want('far'):
    g, far = np.load(f'{WK}/near_g.npy'), np.load(f'{WK}/far_d.npy')
    np.concatenate([(g * 65535).astype('<u2').ravel(), np.clip(far * 4, 0, 65535).astype('<u2').ravel()]).tofile(f'{OUT}/sea.bin')
if want('heads'):
    pics = [(tuple(map(float, l.split()))) for l in open(f'{WK}/heads.txt')]; T = 4096; items = []
    for k, w, h, cx, cy, cz, R, hh in pics: items.append((f'head_{int(k):02d}', int(w), int(h), dict(at=[cx, cy, cz], half=[R, hh])))
    for k in range(6): items.append((f'wisp_{k:02d}', 512, 256, dict(half=[48, 24])))
    x = y = row = 0; place = []; P = 8
    for n, w, h, m in items:
        if x + w + P > T: x = 0; y += row + P; row = 0
        place.append((x, y)); x += w + P; row = max(row, h)
    H = -(-(y + row) // 64) * 64; C, A = np.zeros((H, T, 3), F), np.zeros((H, T), F); out = []
    for (n, w, h, m), (x, y) in zip(items, place):
        q = np.fromfile(f'{WK}/{n}.f32', F).reshape(h, w, 4); a = q[..., 3]; yy, xx = np.mgrid[0:h, 0:w]; e = np.minimum.reduce([xx, w - 1 - xx, yy + (1e3 if n[0] == 'h' and 0 else 0), h - 1 - yy]) / (w * .02)
        a = np.where(a < .02, 0, a); p = ndimage.gaussian_filter(q[..., :3], (12, 12, 0)); pa = ndimage.gaussian_filter(a, 12)[..., None]
        wide = [ndimage.gaussian_filter(q[..., :3], (60, 60, 0)), ndimage.gaussian_filter(a, 60)[..., None]]; fill = np.where(pa > .02, p / np.maximum(pa, .02), wide[0] / np.maximum(wide[1], 1e-3))
        col = np.where(a[..., None] > .25, q[..., :3] / np.maximum(a, .25)[..., None], fill); C[y:y + h, x:x + w] = col; A[y:y + h, x:x + w] = a * np.clip(e, 0, 1)
        out.append(dict(m, name=n, uv=[x / T, y / H, (x + w) / T, (y + h) / H]))
    save(np.vstack([np.sqrt(np.clip(C / 1.6, 0, 1)), np.repeat(A[..., None], 3, 2)]), 'heads', 88, None, 1)
    json.dump(dict(near=[NEAR_M, NEAR_N], far=[FAR_W, FAR_H, E0, E1], cards=out), open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/three/world-data/bellows-sky.json'), 'w'))
