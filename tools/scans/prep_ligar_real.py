"""Pack Ligar's CC0 photographs (Poly Haven, ambientCG) into public/textures/ligar/real/.

  python3 -I tools/scans/prep_ligar_real.py <download dir> <out dir> [part ...]      parts: sky rock ground (default: all)

Downloads are one folder an asset at 2K: diff.jpg, nor.jpg (OpenGL), arm.jpg, disp.jpg; the sky 4k.hdr; acgx/<Asset>/ as ambientCG zips them. The assets
and their authors are in public/textures/ligar/LICENSE.md. Steel, sheet, concrete and the man-made props are Quicklight's own pictures (ligar/pictures.js).

sky           the upper half of the photographed sky, 4096 x 1024, row 0 the zenith, stored as sqrt(L / 6) (ligar/atmosphere.js squares it back)
face_c, _n    a basalt column's side, 2.4 m: fine-grained stone with the hairline breaks a cooling column takes across it. _n: R, G the normal, B the roughness
lid_c, _n     a column's weathered top, 2 m, pitted and crusted with lichen; as face
gravel, talus, moss, mud   the ground's layers and the growth: _n's B is the height 0..1 (the layers meet by it)
"""
import sys, os, glob
import cv2
import numpy as np
from PIL import Image
DL, OUT, PARTS = sys.argv[1], sys.argv[2], sys.argv[3:]
os.makedirs(f'{OUT}/small', exist_ok=True); Image.MAX_IMAGE_PIXELS = None
W3 = np.array([.2126, .7152, .0722], np.float32)
want = lambda p: not PARTS or p in PARTS
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype(np.float32)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055).astype(np.float32)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t
rgb = lambda *c: np.array(c, np.float32)
KEEP = {'sky': 4096, 'face_c': 2048, 'face_n': 2048, 'lid_c': 2048, 'gravel_c': 2048, 'gravel_n': 2048, 'moss_c': 1024}


def load(p, size=2048, mode='RGB'):
    f = glob.glob(f'{DL}/{p}.*')[0]; im = Image.open(f)
    if mode == 'L' and im.mode.startswith('I'): im = Image.fromarray((np.asarray(im) / 257).astype(np.uint8))
    im = im.convert(mode); return np.asarray(im if im.size == (size, size) else im.resize((size, size), Image.LANCZOS), np.float32) / 255


def save(a, name, q, sub=0):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); fit = lambda w: im if im.width <= w else im.resize((w, im.height * w // im.width), Image.LANCZOS)
    full = KEEP.get(name, 1024); o = dict(optimize=True, progressive=True, subsampling=sub)
    fit(full).save(f'{OUT}/{name}.jpg', quality=q, **o); fit(full // 2).save(f'{OUT}/small/{name}.jpg', quality=q, **o)
    print(name, min(full, a.shape[1]), os.path.getsize(f'{OUT}/{name}.jpg') // 1024, 'KB', flush=True)


def blur(a, s, sy=None):
    p = int(max(s, sy or 0) * 4) + 2; b = np.pad(a, ((p, p), (p, p)) + ((0, 0),) * (a.ndim - 2), mode='wrap'); return cv2.GaussianBlur(b, (0, 0), s, sigmaY=sy or s)[p:-p, p:-p]


def noise(S, cells, seed, octaves=4, gain=.5):
    """Smooth noise that tiles, mean 0.5."""
    r = np.random.default_rng(seed); out = np.zeros((S, S), np.float32); a = 1.; t = 0.
    for _ in range(octaves):
        g = np.pad(r.random((cells, cells)).astype(np.float32), 3, mode='wrap'); k = S / cells
        b = cv2.resize(g, (round((cells + 6) * k),) * 2, interpolation=cv2.INTER_CUBIC); out += a * b[round(3 * k):][:S, round(3 * k):][:, :S]; t += a; a *= gain; cells *= 2
        if cells > S // 2: break
    return out / t


def tiled(a, n, S):
    s = S // n; b = cv2.resize(a, (s, s), interpolation=cv2.INTER_AREA); return np.tile(b, (n, n) + (1,) * (a.ndim - 2))


def normal_of(h, metres):
    px = metres / h.shape[1]; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px); dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px)
    n = np.dstack([-dx, dy, np.ones_like(h)]); return (n / np.linalg.norm(n, axis=2, keepdims=True))[..., :2] * .5 + .5


def toned(c, mean, keep=1.):
    L = (c @ W3)[..., None]; c = L + (c - L) * keep; return c * (np.array(mean, np.float32) / c.mean((0, 1)))
def asset(a, size=2048):
    m = load(f'{a}/arm', size) if glob.glob(f'{DL}/{a}/arm.*') else np.dstack([np.ones((size, size)), np.full((size, size), .85), np.zeros((size, size))]).astype(np.float32)
    return lin(load(f'{a}/diff', size)), load(f'{a}/nor', size)[..., :2], m[..., 1], m[..., 0]
def level(c, k=1., s=60):
    """Take the slow light and dark out of a tile, so its repeat does not show."""
    L = c @ W3; return c * (mix(1, L.mean() / np.maximum(blur(L, s), 1e-3), k))[..., None]
MEANS = {}
def put(name, c, n, b, ao, shade=.85, q=80):
    c = np.clip(c * mix(1, ao, shade)[..., None], .008, .9); save(srgb(c), f'{name}_c', q, 1); save(np.dstack([n[..., 0], n[..., 1], np.clip(b, 0, 1)]), f'{name}_n', q + 3, 1)
    MEANS[name] = '0x%02x%02x%02x' % tuple(int(v * 255) for v in srgb(c.mean((0, 1)))); print('   mean', MEANS[name], flush=True)
redness = lambda c: np.clip((c[..., 0] - c[..., 2]) / (c[..., 0] + 1e-3), 0, 1)
stretch = lambda h: np.clip((h - np.percentile(h, 1)) / (np.percentile(h, 99) - np.percentile(h, 1)), 0, 1)



ACG = lambda a, k, m='RGB': load(f'acgx/{a}/{a}_2K-JPG_{k}', 2048, m)
H = lambda a: stretch(load(f'{a}/disp', 2048, 'L'))
bump = lambda a, b, k: np.clip((a - .5) + (b - .5) * k + .5, 0, 1)

if want('sky'):
    a = cv2.imread(f'{DL}/industrial_sunset_puresky/4k.hdr', cv2.IMREAD_UNCHANGED)[:1024, :, ::-1].astype(np.float32)
    L = (a @ W3)[..., None]; el = np.linspace(1, 0, 1024, dtype=np.float32)[:, None, None]
    g = L + (a - L) * .82                                   # an evening after rain: grey and pearl, never orange
    y0, x0 = np.unravel_index(cv2.GaussianBlur(a @ W3, (0, 0), 9).argmax(), (1024, 4096))
    lum = np.maximum(g @ W3, 1e-3); pad = lambda v: np.vstack([v, v[::-1]]); soft = blur(pad(lum), 60)[:1024]; g = g * (np.power(lum / np.maximum(soft, 1e-3), .22))[..., None]   # the clouds' relief, drawn out
    g = g * (.80 / (g[960:1005] @ W3).mean())
    print('sun at u', (x0 + .5) / 4096, 'el', 90 - 90 * (y0 + .5) / 1024, 'mean', g.mean((0, 1)), 'horizon', g[960:1010].mean((0, 1)), 'top', g.max())
    save(np.sqrt(np.clip(g / 6, 0, 1)), 'sky', 88)

if want('rock'):
    c, n, ro, ao = asset('seaside_rock'); d, dn, dr, dao = asset('dark_rock_02'); l, ln, lr, lao = asset('lichen_rock')
    # The breaks: where the fractured scan is deep, and only there, laid into the fine-grained one.
    crack = smooth(.42, .12, H('dark_rock_02')); f = mix(toned(level(c, .85), (.092, .092, .094), .30), toned(level(d, .9), (.066, .067, .070), .3), (.30 + .55 * crack)[..., None])
    f = f * (.80 + .4 * noise(2048, 6, 5, 5))[..., None]
    rust = smooth(.60, .78, noise(2048, 5, 21, 5)); f = f * mix(rgb(1, 1, 1), rgb(1.22, 1.0, .80), (rust * .5)[..., None])
    put('face', f, bump(bump(n, dn, .55), n, .25), ro * .35 + .50, ao * mix(1, dao, .7), 1.)
    # The top: rain-pitted, paler, with crusts of grey and pale green lichen in rings.
    pal = toned(level(c, .8), (.118, .117, .112), .35); crust = smooth(.56, .70, noise(2048, 9, 33, 6)) * smooth(.35, .6, noise(2048, 40, 34, 4)); speck = smooth(.64, .74, noise(2048, 70, 35, 3))
    t = mix(pal, toned(l, (.20, .205, .175), .5), (crust * .75)[..., None]); t = mix(t, np.broadcast_to(rgb(.26, .235, .13), t.shape), (speck * crust * .5)[..., None])
    put('lid', t * (.82 + .36 * noise(2048, 5, 36, 5))[..., None], bump(n, ln, .4 * 1.), ro * .3 + .58, ao, 1.)

if want('ground'):
    c, n, ro, ao = asset('gravel_floor_03'); c2, n2, _, a2 = asset('low_tide_rocks'); k = smooth(.45, .62, noise(2048, 4, 51, 5))[..., None]
    g = mix(toned(level(c, .8), (.074, .074, .076), .35), toned(level(c2, .8), (.090, .088, .084), .4), k * .8); put('gravel', g, mix(n, n2, k), mix(H('gravel_floor_03'), H('low_tide_rocks'), k[..., 0]), mix(ao, a2, k[..., 0]), 1.)
    c, n, ro, ao = asset('river_small_rocks'); put('talus', toned(level(c, .8), (.094, .094, .095), .22), n, H('river_small_rocks'), ao, 1.)
    c, n, ro, ao = asset('muddy_tracks'); put('mud', toned(level(c, .8), (.068, .062, .056), .45), n, H('muddy_tracks'), ao, .9)
    c = lin(ACG('Moss002', 'Color')); n = ACG('Moss002', 'NormalGL')[..., :2]; ao = ACG('Moss002', 'AmbientOcclusion', 'L'); h = stretch(ACG('Moss002', 'Displacement', 'L')); w = lin(load('aerial_grass_rock/diff', 2048))
    # The grey-green wool that grows on old lava: the close moss's depth, the colour of the moss heath seen from over it.
    m = mix(toned(level(c, .8), (.118, .135, .052), .75), toned(level(w, .9), (.158, .162, .068), .8), .5) * (.74 + .52 * noise(2048, 6, 61, 5))[..., None]; put('moss', m, n, h, ao, 1.)
print(', '.join(f'{k}: {v}' for k, v in MEANS.items()))
