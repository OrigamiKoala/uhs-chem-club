"""Pack the Avalon's CC0 surfaces (ambientCG) into public/textures/ship/real/.

  python3 -I tools/scans/prep_ship_real.py <download dir> <out dir> [skin ...]

Downloads are one folder an asset, unzipped from ambientCG's 2K-JPG archive (<id>/<id>_2K-JPG_Color.jpg and so on). The assets are listed in
public/textures/ship/LICENSE.md.

Each skin is two pictures (three/ship/skins.js): <skin>_c, the colour with the shade of its own cavities in it; <skin>_n, R and G the normal
(OpenGL), B the roughness. A skin marked `grey` has its colour drawn in to a neutral of a set mean, so the material's own colour is its paint.
Prints the mean colour of each: three/ship/skins.js holds them, for the light bake.
"""
import sys, os, glob
import cv2
import numpy as np
from PIL import Image
DL, OUT, WANT = sys.argv[1], sys.argv[2], sys.argv[3:]
os.makedirs(f'{OUT}/small', exist_ok=True)
N = 2048
W3 = np.array([.2126, .7152, .0722], np.float32)
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype(np.float32)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055).astype(np.float32)

def rd(asset, kind, grey=False):
    im = Image.open(f'{DL}/{asset}/{asset}_2K-JPG_{kind}.jpg').convert('L' if grey else 'RGB').resize((N, N), Image.LANCZOS)
    return np.asarray(im, np.float32) / 255
def blur(a, s):   # wraps, as the tile does
    p = int(s * 3) + 1
    return cv2.GaussianBlur(np.pad(a, [(p, p), (p, p)] + [(0, 0)] * (a.ndim - 2), mode='wrap'), (0, 0), s)[p:-p, p:-p]
def cavity(asset, s, k):
    h = rd(asset, 'Displacement', True); d = blur(h, s) - h
    return np.clip(1 - np.clip(d, 0, None) * k, .25, 1)[..., None]
def norm(asset, k=1): return (rd(asset, 'NormalGL')[..., :2] * 2 - 1) * k
def grey(c, mean, sat=0.):   # keep the picture's own variation, about a neutral of this linear mean
    l = (c @ W3)[..., None]; m = l.mean(); t = c / np.maximum(c.reshape(-1, 3).mean(0), 1e-4) * m
    return np.clip((l * (1 - sat) + t * sat) / m * mean, 0, 1)
def flat(l): return l / blur(l, 180) * l.mean()   # take out what is uneven over a third of a tile: it shows as a repeat

def save(name, c, nxy, r, size_c, size_n):
    # The relief is stretched to fill the byte and `skins.js` takes it back (GAIN): flat enamel leans two or three steps of 255 as scanned, and
    # what the picture's compression does to those shows as squares in every reflection.
    g = float(np.clip(.95 / max(np.quantile(np.abs(cv2.resize(nxy.astype(np.float32), (size_n,) * 2, interpolation=cv2.INTER_AREA)), .998), 1e-3), 1, 14)); nxy = np.clip(nxy * g, -1, 1)
    for d, k in (('', 1), ('small/', 2)):
        Image.fromarray((srgb(np.clip(cv2.resize(c.astype(np.float32), (size_c // k,) * 2, interpolation=cv2.INTER_AREA), 0, 1)) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{d}{name}_c.webp', quality=82, method=6)
        a = np.dstack([nxy * .5 + .5, r]).astype(np.float32)
        Image.fromarray((np.clip(cv2.resize(a, (size_n // k,) * 2, interpolation=cv2.INTER_AREA), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{d}{name}_n.jpg', quality=80, subsampling=0, optimize=True)
    m = srgb(c.reshape(-1, 3).mean(0)); print(f"  {name}: 0x{''.join('%02x' % int(v * 255 + .5) for v in m)},   // roughness {r.mean():.2f}, gain {g:.2f}")

def paint():
    """Shop enamel over sheet: brush and roller marks, scuffs that have gone pale, forty years of fingers."""
    sc = rd('Plastic018B', 'Color'); sc = grey(lin(sc), .62); sr = rd('Plastic018B', 'Roughness', True)
    g = flat(rd('SurfaceImperfections014', 'Color', True)); g = np.clip((g - g.mean()) * 2.2, -.5, .5)
    st = rd('SurfaceImperfections003', 'Color', True); st = np.clip((st - .12) * 1.6, 0, 1)
    l = sc[..., :1] * (1 - .16 * np.clip(g, 0, 1)[..., None]) * (1 - .14 * st[..., None])
    c = l * (1 + np.array([.03, 0, -.05], np.float32) * (np.clip(g, 0, 1) + .5 * st)[..., None] * 2)
    n = norm('Paint005', .55) + norm('Plastic018B', .9)
    r = np.clip(.40 + (flat(sr) - sr.mean()) * .55 + .16 * g + .10 * st, .16, .95)
    save('paint', c, n, r, 1536, 1280)
def metal(name, asset, mean=None, sat=1., size=1024, nk=1., cav=None, rough=(1, 0)):
    c = lin(rd(asset, 'Color'))
    if mean: c = grey(c, mean, sat)
    if cav: c = c * cavity(asset, *cav)
    r = np.clip(rd(asset, 'Roughness', True) * rough[0] + rough[1], .05, 1)
    save(name, c, norm(asset, nk), r, size, size)
def soil():
    """Dirt for every surface aboard, one mask a channel: R grime in blooms, G what has run down, B fingers."""
    st = lambda a, lo, hi: np.clip((a - np.quantile(a, lo)) / (np.quantile(a, hi) - np.quantile(a, lo)), 0, 1)
    a = np.dstack([st(flat(rd('SurfaceImperfections014', 'Color', True)), .02, .98), st(rd('SurfaceImperfections003', 'Color', True), .05, .995), st(rd('Fingerprints002', 'Color', True), .3, .99)])
    for d, n in (('', 1024), ('small/', 512)):
        Image.fromarray((cv2.resize(a, (n, n), interpolation=cv2.INTER_AREA) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{d}soil.jpg', quality=84, subsampling=0)
    print('  soil means', a.reshape(-1, 3).mean(0))
DULL = {'tote': (2.2, .22), 'gloves': (.8, .5), 'medic': (.9, .75)}
def props():
    """The scanned props' pictures in one sheet of 6 x 4, in the order of prep_ship_props.txt; the relief as it is (no gain)."""
    here = os.path.dirname(os.path.abspath(__file__)); order = [l.split()[:2] for l in open(f'{here}/prep_ship_props.txt') if l.strip() and l[0] != '#']
    S = 640; C, M = np.full((S * 4, S * 6, 3), .1, np.float32), np.full((S * 4, S * 6, 3), .5, np.float32)
    im = lambda g: cv2.resize(np.asarray(Image.open(g).convert('RGB'), np.float32) / 255, (S, S), interpolation=cv2.INTER_AREA)
    for i, (name, a) in enumerate(order):
        d, _, stem = a.partition('/'); T = f'{DL}/{d}/textures'
        f = sorted(glob.glob(f'{T}/{stem}_diff_1k.*') if stem else [], key=len) or sorted(glob.glob(f'{T}/*_diff_1k.*') or glob.glob(f'{T}/*_diff_*.*'), key=len); f = f[0]; q = f.rsplit('_diff', 1)[0]
        pic = lambda *ks: next((g for k in ks for g in (glob.glob(f'{q}_{k}_*.*') or glob.glob(f'{T}/*_{k}_*.*'))), None)
        c, n = lin(im(f)), im(pic('nor_gl')); arm = pic('arm'); arm = im(arm) if arm else np.dstack([np.ones((S, S)), im(pic('rough', 'roughness'))[..., 0], np.zeros((S, S))])
        if name in DULL: c = grey(c, float((c @ W3).mean()) * DULL[name][0], DULL[name][1])   # shop-bright plastic, gone the way the rest has
        y, x = i // 6 * S, i % 6 * S
        C[y:y + S, x:x + S] = np.clip(c * (.25 + .75 * arm[..., :1]), .006, .85); M[y:y + S, x:x + S] = np.dstack([n[..., 0], n[..., 1], np.clip(arm[..., 1], .08, 1)])
    for d, k in (('', 1), ('small/', 2)):
        put = lambda a, n, q: Image.fromarray((np.clip(cv2.resize(a, (S * 6 // k, S * 4 // k), interpolation=cv2.INTER_AREA), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{d}{n}', quality=q, **({'method': 6} if n.endswith('webp') else {'subsampling': 0, 'optimize': True}))
        put(srgb(C), 'props_c.webp', 82); put(M, 'props_n.jpg', 80)
    print('  props')
SKINS = {
    'props': props,
    'soil': soil,
    'paint': paint,
    'steel': lambda: metal('steel', 'Metal055A', .50, .6, 1024),
    'iron':  lambda: metal('iron', 'Metal046B', .50, .5, 1024, rough=(1, .02)),
    'scorch': lambda: metal('scorch', 'Metal062C', .42, .9, 1024),
    'oxide': lambda: metal('oxide', 'Metal021', .50, .8, 1024),
    'brass': lambda: metal('brass', 'Metal048C', None, 1, 512),
    'tread': lambda: metal('tread', 'DiamondPlate008C', .46, .5, 1024, cav=(9, 1.2)),
    'plate': lambda: metal('plate', 'DiamondPlate007D', .46, .5, 1024, cav=(9, 1.2)),
    'rubber': lambda: metal('rubber', 'Rubber004', .55, .2, 512),
    'plastic': lambda: metal('plastic', 'Plastic012B', .55, .2, 512),
    'black': lambda: metal('black', 'Leather032', .50, .3, 512),
    'quilt': lambda: metal('quilt', 'Fabric049', .50, .2, 1024, cav=(26, 1.1)),
    'canvas': lambda: metal('canvas', 'Fabric063', .50, .3, 512),
    'wool': lambda: metal('wool', 'Fabric028', .50, .3, 512),
    'weave': lambda: metal('weave', 'Fabric061', .55, .4, 512),
}
# `props` reads the Poly Haven downloads, the rest ambientCG's.
for k in WANT or [k for k in SKINS if k != 'props']: SKINS[k]()
