"""Pack Teeter's CC0 photographs (Poly Haven) into public/textures/teeter/real/.

  python3 -I tools/scans/prep_teeter_real.py <download dir> <out dir> [part ...]     parts: sky ground stone plaster wood metal cloth props (default: all)

Downloads are one folder an asset at 2K, as the site names its maps (Diffuse, nor_gl, arm, Displacement); the sky 4k.hdr; models each folder's 1K glTF. The
assets and their authors are in public/textures/teeter/LICENSE.md.

sky           the upper half of the photographed sky, 4096 x 1024, row 0 the zenith, stored as sqrt(L / 6) (teeter/atmosphere.js squares it back)
clay, crust, salt, marl, rock     the ground's layers. _c colour with the shade of its own cavities; _n: R, G the normal (OpenGL), B the height 0..1
<skin>_c, _n  a surface (teeter/skin.js): the colour with the shade of its own cavities in it; R, G the normal, B the roughness.
              `wall` and `flags` keep their height in <name>_h: the salt lies in the joints by it.
props_c, _n   the scanned props' pictures in one 8 x 6 sheet, in the order of prep_teeter_props.txt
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
KEEP = {k: 2048 for k in ('clay_c', 'clay_n', 'crust_c', 'crust_n', 'marl_c', 'marl_n', 'wall_c', 'wall_n', 'props_n', 'boards_c', 'tile_c')} | {'sky': 4096, 'props_c': 4096}
MEANS = {}


def load(p, size=2048, mode='RGB'):
    f = glob.glob(f'{DL}/{p}.*')[0]; im = Image.open(f)
    if mode == 'L' and im.mode.startswith('I'): im = Image.fromarray((np.asarray(im) / 257).astype(np.uint8))
    im = im.convert(mode); return np.asarray(im if im.size == (size, size) else im.resize((size, size), Image.LANCZOS), np.float32) / 255


def save(a, name, q, sub=0):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); fit = lambda w: im if im.width <= w else im.resize((w, im.height * w // im.width), Image.LANCZOS)
    full = KEEP.get(name, 1024); o = dict(optimize=True, progressive=True, subsampling=sub)
    fit(full).save(f'{OUT}/{name}.jpg', quality=q, **o); fit(full // 2).save(f'{OUT}/small/{name}.jpg', quality=q, **o)
    print(name, min(full, a.shape[1]), os.path.getsize(f'{OUT}/{name}.jpg') // 1024, 'KB', flush=True)


def blur(a, s):
    p = int(s * 4) + 2; b = np.pad(a, ((p, p), (p, p)) + ((0, 0),) * (a.ndim - 2), mode='wrap'); return cv2.GaussianBlur(b, (0, 0), s)[p:-p, p:-p]


def noise(S, cells, seed, octaves=4, gain=.5):
    """Smooth noise that tiles, mean 0.5."""
    r = np.random.default_rng(seed); out = np.zeros((S, S), np.float32); a = 1.; t = 0.
    for _ in range(octaves):
        g = np.pad(r.random((cells, cells)).astype(np.float32), 3, mode='wrap'); k = S / cells
        b = cv2.resize(g, (round((cells + 6) * k),) * 2, interpolation=cv2.INTER_CUBIC); out += a * b[round(3 * k):][:S, round(3 * k):][:, :S]; t += a; a *= gain; cells *= 2
        if cells > S // 2: break
    return out / t


def asset(a, size=2048):
    """colour (linear), normal 0..1, roughness, occlusion, height 0..1 stretched to its own range"""
    arm = load(f'{a}/arm', size); h = load(f'{a}/Displacement', size, 'L'); lo, hi = np.percentile(h, [.5, 99.5])
    return lin(load(f'{a}/Diffuse', size)), load(f'{a}/nor_gl', size), arm[..., 1], arm[..., 0], np.clip((h - lo) / max(hi - lo, 1e-3), 0, 1)


def level(c, amount, s=220):
    """Take the slow light and dark out of a picture, so its repeat does not show."""
    L = (c @ W3)[..., None]; b = blur(L[..., 0], s)[..., None]; return c * mix(1, L.mean() / np.maximum(b, 1e-3), amount)


def toned(c, mean, keep):
    """The picture brought to the mean colour `mean` (linear); `keep` of its own colour differences stay."""
    L = (c @ W3)[..., None]; m = c.mean((0, 1)); hue = c / np.maximum(L, 1e-4); hm = m / (m @ W3); t = rgb(*mean); th = t / (t @ W3)
    return L / L.mean() * (t @ W3) * (th + (hue - hm) * keep)


def put(name, c, n, b, ao=None, shade=.7, q=84):
    """b: the third number (roughness of a skin, height of a ground layer)"""
    if ao is not None: c = c * mix(1, ao, shade)[..., None]
    c = np.clip(c, .004, .90); save(srgb(c), f'{name}_c', q, 1); save(np.dstack([n[..., 0], n[..., 1], b]), f'{name}_n', 86)
    m = np.clip(srgb(c.mean((0, 1))), 0, 1); MEANS[name] = '0x%02x%02x%02x' % tuple(int(v * 255 + .5) for v in m)


def relief(h, k):
    """A normal picture from a height (k: metres of height per tile width, times pixels)."""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k
    n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); return n * .5 + .5


def both(n, m, k=1.):
    """Two normal pictures as one: the slopes added."""
    a = n[..., :2] * 2 - 1; b = (m[..., :2] * 2 - 1) * k; s = np.clip(a + b, -.96, .96); return np.dstack([s * .5 + .5, np.ones(n.shape[:2], np.float32)])


if want('sky'):
    a = cv2.imread(f'{DL}/wasteland_clouds_puresky/wasteland_clouds_puresky_4k.hdr', cv2.IMREAD_UNCHANGED)[:1024, :, 2::-1].astype(np.float32); L = a @ W3
    y, x = np.unravel_index(cv2.GaussianBlur(L, (0, 0), 3).argmax(), L.shape); print('sun u %.4f el %.2f' % ((x + .5) / 4096, 90 - (y + .5) / 1024 * 90), 'median', np.median(L))
    # The camera's haze is yellow at the sun and green at the horizon: drawn in toward a plain warm white, and the sky's blue left as it is.
    a = a / np.median(L) * .30; L = (a @ W3)[..., None]; warm = np.clip((a[..., 0:1] - a[..., 2:3]) / np.maximum(L, 1e-4), 0, 2); a = mix(a, L * rgb(1.035, 1.0, .925), np.clip(warm * .9, 0, .62))
    v = np.linspace(0, 1, 1024)[:, None, None]; low = smooth(.93, 1, v); a = mix(a, blur(np.repeat(a, 1, 0), 1.) if False else a, 0) * mix(1, rgb(1.0, .985, 1.0), low)
    L = a @ W3; print('mean sky', (a * np.cos((1 - v) * np.pi / 2)).mean((0, 1)) / np.cos((1 - v) * np.pi / 2).mean(), 'low', a[960:1010].mean((0, 1)))
    # The sun itself is the world's light: the picture holds its glare and not its disc.
    # The game draws the sky under the sun up to three times its height: what is small there is softened sideways by as much, so no wisp comes out as a streak.
    soft = cv2.GaussianBlur(cv2.copyMakeBorder(a.astype(np.float32), 0, 0, 200, 200, cv2.BORDER_WRAP), (0, 0), sigmaX=15, sigmaY=5)[:, 200:-200]
    el = 90 * (1 - (np.arange(a.shape[0]) + .5) / a.shape[0]); k = np.clip((9.5 - el) / 3.5, 0, 1)[:, None, None]; far = np.abs(((np.arange(a.shape[1]) + .5) / a.shape[1] - .6 + .5) % 1 - .5) * 360; k = k * np.clip((far - 5) / 8, 0, 1)[None, :, None]
    a = a * (1 - k) + soft * k
    a = np.minimum(a, 6.); Image.fromarray((np.sqrt(a / 6.) * 255 + .5).astype(np.uint8)).save(f'{OUT}/sky.jpg', quality=90, optimize=True, progressive=True, subsampling=0)
    Image.fromarray((np.sqrt(cv2.resize(a, (2048, 512), interpolation=cv2.INTER_AREA) / 6.) * 255 + .5).astype(np.uint8)).save(f'{OUT}/small/sky.jpg', quality=90, optimize=True, progressive=True, subsampling=0); print('sky', os.path.getsize(f'{OUT}/sky.jpg') // 1024, 'KB')

if want('ground'):
    # The dikes: trodden clay, small stones in it.
    c, n, ro, ao, h = asset('dry_ground_rocks'); put('clay', toned(level(c, .8), (.40, .335, .25), .55), n, h, ao, .9)
    # A drained pan: a sheet of salt split into plates, their rims grown up.
    c, n, ro, ao, h = asset('mud_cracked_dry_03'); s = blur(h, 60); L = (level(c, .9) @ W3); L = L / L.mean()
    put('crust', np.clip(L, .3, 1.35)[..., None] ** .8 * rgb(.79, .765, .715), n, h, ao, .8)
    # Loose salt: grains, clots and the hollows the wind leaves.
    c, n, ro, ao, h = asset('sandstone_cracks'); L = level(c, .9) @ W3; L = L / L.mean(); put('salt', np.clip(L, .5, 1.3)[..., None] ** .7 * rgb(.83, .815, .785), n, h, ao, .7)
    # The hill: marl washed of its fines, limestone chips lying on it; and its ledges.
    c, n, ro, ao, h = asset('coral_mud_01'); put('marl', toned(level(c, .85), (.36, .285, .205), .6), n, h, ao, .9)
    c, n, ro, ao, h = asset('marble_cliff_02'); put('rock', toned(level(c, .85), (.36, .29, .225), .45), n, h, ao, .8)

if want('stone'):
    c, n, ro, ao, h = asset('yellow_stone_wall'); put('wall', toned(level(c, .8), (.42, .36, .275), .8), n, ro * .35 + .60, ao, .85); save(np.dstack([h] * 3), 'wall_h', 84)
    # Dressed blocks: the copings, sills and arches.
    c, n, ro, ao, h = asset('sandstone_cracks'); put('dressed', toned(level(c, .85), (.47, .41, .325), .5), n, ro * .4 + .52, ao, .6)
    c, n, ro, ao, h = asset('slate_floor_02'); put('flags', toned(level(c, .85), (.33, .285, .22), .5), n, ro * .5 + .34, ao, .9)
    c, n, ro, ao, h = asset('cobblestone_floor_08'); put('setts', toned(level(c, .7), (.34, .30, .24), .5), n, ro * .4 + .45, ao, 1.)
    c, n, ro, ao, h = asset('medieval_red_brick'); put('brick', toned(level(c, .8), (.27, .155, .10), .8), n, ro * .4 + .55, ao, .9)

if want('plaster'):
    c, n, ro, ao, h = asset('rough_plaster_broken'); put('lime', toned(level(c, .55, 160), (.66, .62, .54), .55), n, ro * .3 + .62, ao, .8)
    c, n, ro, ao, h = asset('clay_roof_tiles_02'); put('tile', toned(level(c, .7), (.36, .185, .105), .8), n, ro * .4 + .5, ao, 1.)

if want('wood'):
    c, n, ro, ao, h = asset('weathered_planks'); put('boards', toned(level(c, .7), (.215, .18, .145), .8), n, ro * .5 + .42, ao, .9)
    c, n, ro, ao, h = asset('rough_wood'); put('oak', toned(level(c, .7, 160), (.225, .19, .155), .7), n, ro * .4 + .5, ao, .9)
    c, n, ro, ao, h = asset('reed_roof_03'); c, n, ro, ao, h = [cv2.resize(q[520:2048], (2048, 2048)) for q in (c, n, ro, ao, h)]; put('twigs', toned(level(c, .8), (.155, .118, .085), .8), n, ro * .3 + .65, ao, 1.)

if want('cloth'):
    c, n, ro, ao, h = asset('rough_linen'); L = c @ W3; put('linen', (L / L.mean())[..., None] ** 1.6 * rgb(.62, .565, .47) * (.8 + .4 * noise(2048, 5, 41))[..., None], n, ro * .2 + .74, ao, .8)

if want('props'):
    ORDER = [l.split() for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'prep_teeter_props.txt')).read().split('\n') if l and l[0] != '#']; ORDER = [l[:2] for l in ORDER if 'bare' not in l[2:]]
    C, N, A = [], [], []
    for name, a in ORDER:
        d, _, stem = a.partition('/'); T = f'{DL}/{d}/textures'; f = sorted(glob.glob(f'{T}/{stem or "*"}_diff_1k.*') or glob.glob(f'{T}/*_diff_1k.*'))[0]; q = f.rsplit('_diff_1k', 1)[0]
        pic = lambda *ks: next((g for k in ks for g in (glob.glob(f'{q}_{k}_1k.*') or glob.glob(f'{T}/*_{k}_1k.*'))), None)
        im = lambda g: np.asarray(Image.open(g).convert('RGB').resize((512, 512), Image.LANCZOS), np.float32) / 255
        c, n = lin(im(f)), im(pic('nor_gl')); arm = pic('arm'); arm = im(arm) if arm else np.dstack([np.ones((512, 512)), im(pic('rough', 'roughness'))[..., 0], np.zeros((512, 512))]).astype(np.float32)
        L = (c @ W3)[..., None]; c = (L + (c - L) * .8) * mix(1, arm[..., :1], .8); C.append(c.astype(np.float32)); N.append(np.dstack([n[..., 0], n[..., 1], np.clip(arm[..., 1] * .7 + .26, 0, 1)]))
    print(len(C), 'squares')
    while len(C) < 48: C.append(np.full((512, 512, 3), .1, np.float32)); N.append(np.full((512, 512, 3), .5, np.float32))
    sheet = lambda T: np.vstack([np.hstack(T[r * 8:r * 8 + 8]) for r in range(6)]); c = np.clip(sheet(C), .008, .86); save(srgb(c), 'props_c', 82, 1); save(sheet(N), 'props_n', 84, 1); MEANS['props'] = '0x6a5c48'
print(', '.join(f'{k}: {v}' for k, v in MEANS.items()))
