"""Pack Cinder Halo's CC0 photographs and scans (Poly Haven) into public/textures/cinderhalo/real/.

  python3 -I tools/scans/prep_cinderhalo_real.py <download dir> <out dir> [part ...]      parts: sky ground glass concrete paint metal lead tiles props (default: all)

Downloads are one folder an asset at 2K: diff.jpg, nor.jpg (OpenGL), arm.jpg, disp.jpg; the sky 4k.hdr; models each folder's 1K glTF. The assets and their
authors are in public/textures/cinderhalo/LICENSE.md.

sky          the upper half of the photographed sky, 4096 x 1024, row 0 the zenith, stored as sqrt(L / 6) (cinderhalo/atmosphere.js squares it back)
ash, cinder  the ground's loose layers; stone the crater walls. _c colour with the shade of its own cavities; _n: R, G the normal (OpenGL), B the height 0..1
prints_n     boot prints pressed in ash: R, G the normal, B the height
glass_n      the fused floor, computed: R, G the normal, B how much it is cracked or frothed (0 clean glass)
<skin>_c, _n a surface (cinderhalo/skin.js): the colour with the shade of its own cavities in it; R, G the normal, B the roughness
lead, tiles  bricks and tiles are computed courses over a photographed face
props_c, _n  the scanned props' pictures in one 8 x 5 sheet, in the order of prep_cinderhalo_props.txt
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
KEEP = {'sky': 4096, 'ash_n': 2048, 'stone_c': 2048, 'stone_n': 2048, 'glass_n': 2048, 'cast_c': 2048, 'paint_c': 2048, 'props_c': 4096, 'props_n': 2048}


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

if want('sky'):
    a = cv2.imread(f'{DL}/qwantani_late_afternoon_puresky/4k.hdr', cv2.IMREAD_UNCHANGED)[:1024, :, ::-1].astype(np.float32)
    lum = a @ W3; y0, x0 = np.unravel_index(cv2.GaussianBlur(lum, (0, 0), 7).argmax(), (1024, 4096)); el = np.linspace(1, 0, 1024, dtype=np.float32)[:, None, None]
    # The haze this world keeps in its air: the low sky paler and greyer, the high sky a little deeper.
    g = mix(lum[..., None], a, mix(1.12, .82, (1 - el) ** 3)); g = g * mix(1, .84, smooth(.25, .95, el)); g = g * (.80 / (g[985:1010] @ W3).mean())
    print('sun at u', (x0 + .5) / 4096, 'el', 90 - 90 * (y0 + .5) / 1024, 'mean', g.mean((0, 1)), 'top', g.max(), 'zenith', g[:60].mean((0, 1)), 'low', g[980:1010].mean((0, 1)))
    save(np.sqrt(np.clip(g / 6, 0, 1)), 'sky', 90)

if want('ground'):
    S = 2048
    # Ash, 3.2 m: the lumped, pitted fines of an old impact plain, silver; the fine grain is the closer photograph's.
    c, n, ro, ao = asset('moon_03'); d, dn, _, _ = asset('moon_dusted_04'); h = stretch(load('moon_03/disp', S, 'L')); f = 5; t = lambda v: tiled(v, f, S)
    f1 = cv2.resize(t(d), (S, S)); fn = cv2.resize(t(dn), (S, S)); fl = f1 @ W3; c = toned(level(c, .6), (.292, .284, .272), .5) * np.clip(fl / fl.mean(), .7, 1.3)[..., None]
    put('ash', c, np.clip(n + (fn - .5) * .8, 0, 1), h, ao, .9, 84)
    c, n, ro, ao = asset('gray_rocks'); h = stretch(load('gray_rocks/disp', S, 'L')); c = toned(level(c, .7), (.066, .062, .060), .5); put('cinder', c, n, h, ao, 1., 82)
    # The craters' rock, 3.6 m: broken stone with a darker, sharper one coming through it.
    c, n, ro, ao = asset('quarry_wall_02'); d, dn, dr, dao = asset('dark_rock'); h = stretch(load('quarry_wall_02/disp', S, 'L')); e = stretch(load('dark_rock/disp', S, 'L')); k = smooth(-.10, .10, noise(S, 4, 301, 4) - .53 + (e - h) * .35)
    c = mix(toned(level(c, .6), (.150, .141, .132), .45), toned(level(d, .6), (.112, .106, .102), .4), k[..., None]); put('stone', c, mix(n, dn, k[..., None]), mix(h, e, k), mix(ao, dao, k), 1., 84)
    n = load('moon_footprints_01/nor', S)[..., :2]; h = stretch(load('moon_footprints_01/disp', S, 'L')); save(np.dstack([n[..., 0], n[..., 1], h]), 'prints_n', 84, 1)

if want('glass'):
    # The fused floor, 6 m: slabs of dark glass parted by cooling cracks, finer ones inside them, swells left by the melt, froth where the ground boiled.
    S = 2048; r = np.random.default_rng(401); y, x = np.mgrid[0:S, 0:S].astype(np.float32) / S; wx = (noise(S, 6, 403, 4) - .5) * .10; wy = (noise(S, 6, 405, 4) - .5) * .10
    def cells(n, seed):
        q = np.random.default_rng(seed); px = q.random((n, n)); py = q.random((n, n)); X = ((x + wx) * n) % n; Y = ((y + wy) * n) % n; cx = np.floor(X); cy = np.floor(Y); a = np.full((S, S), 9., np.float32); b = a.copy()
        for j in range(-1, 2):
            for i in range(-1, 2):
                u = (cx + i).astype(int) % n; v = (cy + j).astype(int) % n; d = np.hypot(cx + i + px[v, u] - X, cy + j + py[v, u] - Y); b = np.where(d < a, a, np.minimum(b, d)); a = np.minimum(a, d)
        return b - a
    big, mid, fine = cells(4, 407), cells(11, 409), cells(34, 411); some = smooth(.45, .62, noise(S, 5, 413, 4)); most = smooth(.35, .55, noise(S, 4, 415, 4))
    crack = np.maximum(np.maximum(smooth(.055, .015, big), smooth(.06, .015, mid) * .7 * most), smooth(.09, .02, fine) * .35 * some); froth = smooth(.60, .74, noise(S, 6, 417, 5)); bub = noise(S, 220, 419, 2)
    H = (noise(S, 5, 421, 3) - .5) * .05 + (noise(S, 16, 423, 3) - .5) * .008 - crack * .012 + froth * (bub - .5) * .010 + big.clip(0, .3) * .02
    save(np.dstack([normal_of(blur(H, 1.2), 6.), np.clip(np.maximum(crack, froth * .75), 0, 1)]), 'glass_n', 88, 1)

if want('concrete'):
    S = 2048; c, n, ro, ao = asset('concrete_layers_02'); c = toned(level(c, .7, 220), (.330, .322, .306), .5) * (.86 + .28 * noise(S, 5, 431, 5))[..., None]; put('cast', c, n, ro * .5 + .46, ao)
    c, n, ro, ao = asset('concrete_wall_006'); c = toned(level(c, .6, 260), (.270, .262, .250), .5) * (.80 + .4 * noise(S, 7, 433, 5))[..., None]; put('forms', c, n, ro * .5 + .46, ao)
    c, n, ro, ao = asset('concrete_floor_worn_001'); c = toned(level(c, .6, 260), (.215, .210, .200), .5) * (.8 + .4 * noise(S, 6, 435, 5))[..., None]; put('floor', c, n, ro * .7 + .24, ao)
    # Where it is broken: the stones in it, torn.
    c, n, ro, ao = asset('concrete_debris'); c = toned(level(c, .8, 160), (.245, .232, .214), .6); put('spall', c, n, ro * .3 + .68, ao, 1.)

if want('paint'):
    S = 2048; c, n, ro, ao = asset('rusty_metal_04'); r = redness(c); old = smooth(.30, .62, r); g, gn, gr, ga = asset('green_metal_rust'); scuff = g @ W3; scuff = scuff / blur(scuff, 60)
    rc, rn, rr, _ = asset('rust_coarse_01'); m2, _, _, _ = asset('rusty_metal_02'); spot = smooth(.42, .75, redness(m2))
    rust = mix(toned(c, (.150, .072, .040), 1.), toned(rc, (.120, .060, .036), 1.), .35)
    def coat(name, much, seed, q=82):
        # Paint goes where it is knocked and where water stands: a few bare places, each with its own run under it.
        k = noise(S, 6, seed, 6); bare = np.clip(old * smooth(1 - much, 1 - much + .16, k) + spot * smooth(1 - much * .9, 1.12 - much * .9, noise(S, 9, seed + 1, 5)) * .8, 0, 1)
        run = np.zeros_like(bare); b = bare.copy()
        for s in range(1, 120, 3): run = np.maximum(run, np.roll(b, s, 0) * np.exp(-s / 38) * .8)
        run = blur(run, 1.6, 4) * (1 - bare); paint = rgb(.60, .60, .60) * (np.clip(scuff, .72, 1.25) * (.90 + .2 * noise(S, 7, seed + 2, 5)))[..., None]
        C = mix(paint, paint * rgb(.80, .58, .42), (run * .85)[..., None]); C = mix(C, rust, bare[..., None]); H = -bare * .5; e = normal_of(blur(H, 1.) * .004, 2.2)
        N = np.clip(mix(gn, n, bare[..., None]) + (e - .5) * .8, 0, 1); put(name, C, N, mix(mix(.34, .52, run) + (1 - np.clip(scuff, .7, 1)) * .4, .86, bare), np.ones((S, S), np.float32), 0, q)
    coat('paint', .34, 211); coat('worn', .58, 219, 80)


if want('metal'):
    c, n, ro, ao = asset('rust_coarse_01'); d, dn, dr, _ = asset('rusty_metal_04'); k = smooth(.42, .62, noise(2048, 5, 461, 5))[..., None]; put('rust', mix(toned(level(c, .7), (.120, .066, .044), .9), toned(d, (.105, .060, .043), .8), k), mix(n, dn, k), ro * .3 + .62, ao)
    c, n, ro, ao = asset('metal_plate_02'); put('plate', toned(level(c, .5, 260), (.190, .195, .198), .4), n, ro * .6 + .22, ao)
    c, n, ro, ao = asset('metal_plate'); put('tread', toned(level(c, .5), (.150, .152, .154), .4), n, ro * .5 + .35, ao)
    c, n, ro, ao = asset('corrugated_iron_02'); fre = noise(2048, 7, 463, 5); rc, _, _, _ = asset('rust_coarse_01'); c = mix(toned(level(c, .6), (.29, .29, .29), .5), toned(rc, (.16, .085, .05), 1.), (smooth(.60, .82, fre) * .8)[..., None]); put('sheet', c, n, ro * .5 + .4, ao)
    c, n, ro, ao = asset('box_profile_metal_sheet'); L = c @ W3; c = (L / L.mean())[..., None] * rgb(.36, .36, .36); c = c * (.82 + .36 * noise(2048, 5, 465, 5))[..., None]; put('profile', c, n, ro * .6 + .28, ao)
    # The arch's sheets, 2 m: weathered paint over steel.
    c, n, ro, ao = asset('rusty_metal_sheet'); put('clad', toned(level(c, .5, 260), (.300, .300, .292), .55), n, ro * .6 + .3, ao)

if want('lead'):
    # A wall of lead bricks, 1.2 m: 200 x 100 mm, each dulled to its own grey and dented at its corners.
    S = 2048; c, n, ro, ao = asset('metal_plate_02'); y, x = np.mgrid[0:S, 0:S].astype(np.float32) * 1.2 / S; row = np.floor(y / .1); u = x / .2 + (row % 2) * .5; v = y / .1; R = row.astype(int) % 12; U = np.floor(u).astype(int) % 6
    e = np.minimum(np.minimum(u % 1, 1 - u % 1) * .2, np.minimum(v % 1, 1 - v % 1) * .1) + (noise(S, 60, 471, 3) - .5) * .003; q = np.random.default_rng(473); each = q.random((12, 7))[R, U]; tip = (q.random((12, 7))[R, U] - .5) * .004
    H = smooth(.0005, .0065, e) * .005 + tip * (u % 1) + (noise(S, 34, 475, 3) - .5) * .0022; seam = smooth(.0032, .001, e)
    c = toned(level(c, .7), (.150, .157, .168), .25) * (.72 + .56 * each)[..., None]; c = mix(c, rgb(.33, .335, .335), (smooth(.55, .8, noise(S, 9, 477, 5)) * .35)[..., None]); c = c * mix(1, .25, seam)[..., None]
    put('lead', c, np.clip(normal_of(H, 1.2) + (n - .5) * .3, 0, 1), np.clip(ro * .3 + .38 + each * .12, 0, 1), 1 - .5 * seam)

if want('tiles'):
    # Glazed tiles, 1.2 m: 150 mm, a few cracked or gone, grout gone dark.
    S = 2048; g, gn, gr, _ = asset('concrete_floor_worn_001'); y, x = np.mgrid[0:S, 0:S].astype(np.float32) * 1.2 / S; u = x / .15; v = y / .15; R = np.floor(v).astype(int) % 8; U = np.floor(u).astype(int) % 8; q = np.random.default_rng(481)
    e = np.minimum(np.minimum(u % 1, 1 - u % 1), np.minimum(v % 1, 1 - v % 1)) * .15; each = q.random((8, 8))[R, U]; gone = (q.random((8, 8)) > .965)[R, U].astype(np.float32); joint = smooth(.0026, .0012, e); t1 = (q.random((8, 8)) - .5)[R, U] * .02; t2 = (q.random((8, 8)) - .5)[R, U] * .02
    H = smooth(.001, .0045, e) * .0022 + t1 * (u % 1) * .15 + t2 * (v % 1) * .15; H = H * (1 - gone); dirt = noise(S, 5, 483, 6)
    c = rgb(.60, .60, .555) * (.88 + .16 * each)[..., None] * (.80 + .3 * dirt)[..., None]; bare = np.maximum(joint, gone * .9); c = mix(c, toned(g, (.20, .19, .17), .5), bare[..., None])
    put('tiles', c, np.clip(normal_of(H, 1.2) + (gn - .5) * .5 * bare[..., None], 0, 1), mix(.16 + .25 * smooth(.45, .8, dirt), .85, bare), 1 - .3 * joint)

if want('props'):
    ORDER = [l.split() for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'prep_cinderhalo_props.txt')).read().split('\n') if l and l[0] != '#']; ORDER = [l[:2] for l in ORDER if 'bare' not in l[2:]]
    KEPT = {'drum': (.75, .85), 'drumb': (.75, .85), 'gas': (.7, .8), 'gen': (.75, .85), 'bin': (.6, .75), 'crate': (.6, .8)}
    C, N = [], []
    for i, (name, a) in enumerate(ORDER):
        d, _, stem = a.partition('/'); T = f'{DL}/{d}/textures'; f = sorted(glob.glob(f'{T}/{stem or "*"}_diff_1k.*') or glob.glob(f'{T}/*_diff_1k.*'))[0]; q = f.rsplit('_diff_1k', 1)[0]
        pic = lambda *ks: next((g for k in ks for g in (glob.glob(f'{q}_{k}_1k.*') or glob.glob(f'{T}/*_{k}_1k.*'))), None)
        im = lambda g: np.asarray(Image.open(g).convert('RGB').resize((512, 512), Image.LANCZOS), np.float32) / 255
        c, n = lin(im(f)), im(pic('nor_gl')); arm = pic('arm'); arm = im(arm) if arm else np.dstack([np.ones((512, 512)), im(pic('rough', 'roughness'))[..., 0], np.zeros((512, 512))]).astype(np.float32)
        L = (c @ W3)[..., None]; k, g = KEPT.get(name, (.85, .92)); c = (L + (c - L) * k) * g * mix(1, arm[..., :1], .8); C.append(c.astype(np.float32)); N.append(np.dstack([n[..., 0], n[..., 1], np.clip(arm[..., 1] * .8 + .16, 0, 1)]))
    while len(C) < 40: C.append(np.full((512, 512, 3), .1, np.float32)); N.append(np.full((512, 512, 3), .5, np.float32))
    sheet = lambda T: np.vstack([np.hstack(T[r * 8:r * 8 + 8]) for r in range(5)]); c = np.clip(sheet(C), .008, .86); save(srgb(c), 'props_c', 82, 1); save(sheet(N), 'props_n', 84, 1); MEANS['props'] = '0x5a524a'
print(', '.join(f'{k}: {v}' for k, v in MEANS.items()))
