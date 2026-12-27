"""Pack Quicklight's CC0 photographs and scans (Poly Haven, ambientCG) into public/textures/quicklight/real/.

  python3 -I tools/scans/prep_quicklight_real.py <download dir> <out dir> [part ...]      parts: sky lava yard slab concrete paint metal jacket sheet rock props (default: all)

Downloads are one folder an asset at 2K: diff.jpg, nor.jpg (OpenGL), arm.jpg, disp.jpg; the sky 4k.hdr; acgx/<Asset>/ as ambientCG zips them; models each
folder's 1K glTF. The assets and their authors are in public/textures/quicklight/LICENSE.md.

sky           the upper half of the photographed sky, 4096 x 1024, row 0 the zenith, stored as sqrt(L / 6) (quicklight/atmosphere.js squares it back)
ropes, clink, gravel, slab   the ground's layers. _c colour with the shade of its own cavities; _n: R, G the normal (OpenGL), B the height 0..1
<skin>_c, _n  a surface (quicklight/skin.js): the colour with the shade of its own cavities in it; R, G the normal, B the roughness.
              Paint is neutral grey and rust is brown in one picture: the tint colours only what has no colour of its own.
jacket        aluminium sheet over insulation: the metal is a photograph, the laps, bands, screws and dents are computed (a real one is 0.9 m of sheet a course)
blocks        concrete blockwork: the face is a photograph, the courses are computed (400 x 200 mm)
props_c, _n   the scanned props' pictures in one 8 x 5 sheet, in the order of prep_quicklight_props.txt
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
KEEP = {'sky': 4096, 'ropes_c': 2048, 'ropes_n': 2048, 'slab_c': 2048, 'slab_n': 2048, 'jacket_c': 2048, 'jacket_n': 2048, 'paint_c': 2048, 'conc_c': 2048, 'forms_c': 2048, 'props_c': 4096, 'props_n': 2048}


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

if want('sky'):
    a = cv2.imread(f'{DL}/citrus_orchard_puresky/4k.hdr', cv2.IMREAD_UNCHANGED)[:1024, :, ::-1].astype(np.float32)
    L = (a @ W3)[..., None]; el = np.linspace(1, 0, 1024, dtype=np.float32)[:, None, None]
    # A storm's sky out of a broken one: the blue between the clouds is taken for deeper cloud (slate, darker), the relief is drawn out, and the low gap toward the sun stays lit and warm.
    blue = smooth(.02, .30, (a[..., 2:] - a[..., :1]) / np.maximum(a[..., 2:], 1e-3)); g = np.clip(L, 1e-3, None) * mix(rgb(1.02, 1.0, .985), rgb(.80, .96, 1.18), blue) * mix(1, .58, blue)
    lum = (g @ W3); pad = lambda v: np.vstack([v, v[::-1]]); soft = blur(pad(lum), 70)[:1024]; lum2 = np.clip(soft * np.power(np.maximum(lum, 1e-3) / np.maximum(soft, 1e-3), 1.25), .004, None); g = g * (lum2 / np.maximum(lum, 1e-3))[..., None]
    y0, x0 = np.unravel_index(cv2.GaussianBlur(a @ W3, (0, 0), 9).argmax(), (1024, 4096)); dx = np.abs(((np.arange(4096) - x0 + 2048) % 4096) - 2048) / 4096 * 360
    warm = (np.exp(-(dx / 62) ** 2)[None, :, None] * (1 - el) ** 5).astype(np.float32); g = g * (1 + 1.1 * warm) * mix(rgb(1, 1, 1), rgb(1.32, 1.0, .66), np.clip(warm * 1.3, 0, 1)); g = g * mix(1, .80, smooth(.2, .9, el))
    g = g * (.62 / (g[985:1010] @ W3).mean()); y, x = np.unravel_index(cv2.GaussianBlur(g @ W3, (0, 0), 5).argmax(), (1024, 4096)); print('sun at u', (x0 + .5) / 4096, 'el', 90 - 90 * (y0 + .5) / 1024, 'mean', g.mean((0, 1)), 'top', g.max())
    save(np.sqrt(np.clip(g / 6, 0, 1)), 'sky', 88)

if want('lava'):
    S = 2048
    # Ropy pahoehoe, 5 m: the ropes' own relief, in young black basalt with a dull glassy skin; ash in the folds, rust where steam came through.
    h = stretch(ACG('Lava005', 'Displacement', 'L')); n = ACG('Lava005', 'NormalGL')[..., :2]; d, dn, dr, dao = asset('rock_3'); d = toned(level(d, .9, 60), (.050, .050, .052), .35)
    fold = smooth(.45, .12, h); ash = smooth(.45, .75, noise(S, 6, 3, 5)); rust = smooth(.62, .82, noise(S, 5, 5, 5))
    c = d * (.72 + .75 * h)[..., None]; c = mix(c, rgb(.125, .120, .112), (fold * ash * .6)[..., None]); c = mix(c, rgb(.115, .058, .034), (rust * (.25 + .5 * fold))[..., None])
    put('ropes', c, np.clip((n - .5) * .95 + (dn - .5) * .55 + .5, 0, 1), h, mix(1, .45, fold), .9, 84)
    # Clinker: loose broken crust, 2.5 m.
    c, n, ro, ao = asset('rock_3'); h = stretch(load('rock_3/disp', S, 'L')); e, _, _, _ = asset('rock_ground'); c = mix(toned(level(c, .7), (.072, .066, .062), .55), toned(level(e, .7), (.070, .060, .052), .7), smooth(.45, .6, noise(S, 7, 9, 5))[..., None] * .6)
    put('clink', c, n, h, ao, 1., 82)

if want('yard'):
    S = 2048; c, n, ro, ao = asset('gravel_stones'); h = stretch(load('gravel_stones/disp', S, 'L')); oil = smooth(.58, .75, noise(S, 5, 13, 5)); c = toned(level(c, .7), (.150, .148, .144), .35) * mix(1, .55, oil)[..., None]
    put('gravel', c, n, h, ao, 1., 82)

if want('slab'):
    S = 2048; c, n, ro, ao = asset('concrete_floor_02'); h = stretch(load('concrete_floor_02/disp', S, 'L')); c = toned(level(c, .6, 260), (.225, .222, .212), .5)
    a, an, ar, aao = asset('asphalt_02'); patch = smooth(.60, .63, noise(S, 5, 17, 3)); oil = smooth(.55, .80, noise(S, 8, 19, 5)); c = c * mix(1, .52, oil)[..., None]
    put('slab', c, n, h, ao, .8, 84); c = toned(level(a, .6), (.072, .071, .070), .4); put('tar', c, an, stretch(load('asphalt_02/disp', S, 'L')), aao, .9, 80)

if want('concrete'):
    S = 2048; c, n, ro, ao = asset('concrete_wall_008'); stain = noise(S, 5, 31, 5); c = toned(level(c, .7, 200), (.275, .270, .258), .5) * (.84 + .32 * stain)[..., None]; put('conc', c, n, ro * .5 + .46, ao)
    c, n, ro, ao = asset('concrete_wall_006'); c = toned(level(c, .6, 260), (.250, .246, .236), .5) * (.80 + .4 * noise(S, 7, 33, 5))[..., None]; put('forms', c, n, ro * .5 + .46, ao)
    c, n, ro, ao = asset('concrete_floor_worn_001'); c = toned(level(c, .6, 260), (.190, .188, .180), .5) * (.8 + .4 * noise(S, 6, 35, 5))[..., None]; put('floor', c, n, ro * .7 + .22, ao)
if want('blocks') or want('concrete'):
    S = 2048
    # Blockwork, 2.4 m x 2.4 m: courses of 400 x 200 mm, each block a little apart from its neighbour.
    c, n, ro, ao = asset('concrete_floor_worn_001'); y, x = np.mgrid[0:S, 0:S].astype(np.float32) * 2.4 / S; row = np.floor(y / .2); u = x / .4 + (row % 2) * .5; v = y / .2
    e = np.minimum(np.minimum(u % 1, 1 - u % 1) * .4, np.minimum(v % 1, 1 - v % 1) * .2); w = e + (noise(S, 90, 37, 3) - .5) * .004; j = smooth(.0075, .0040, w); each = np.random.default_rng(39).random((12, 7))[row.astype(int) % 12, np.floor(u).astype(int) % 6]
    H = smooth(.003, .011, w) * .006; c = toned(level(c, .7), (.225, .218, .205), .5) * (.84 + .3 * each)[..., None]; c = mix(c, rgb(.25, .243, .23), (j * .7)[..., None]); put('blocks', c, np.clip(n + (normal_of(H, 2.4) - .5) * .9, 0, 1), np.clip(ro * .3 + .66, 0, 1), ao * mix(1, .72, j))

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
    coat('paint', .36, 151); coat('worn', .60, 157, 80)

if want('metal'):
    c, n, ro, ao = asset('rust_coarse_01'); d, dn, dr, _ = asset('rusty_metal_04'); k = smooth(.42, .62, noise(2048, 5, 61, 5))[..., None]; put('rust', mix(toned(level(c, .7), (.125, .066, .042), .95), toned(d, (.105, .058, .040), .8), k), mix(n, dn, k), ro * .3 + .62, ao)
    c, n, ro, ao = asset('metal_plate_02'); put('plate', toned(level(c, .5, 260), (.190, .195, .198), .4), n, ro * .6 + .22, ao)
    c = lin(ACG('DiamondPlate008C', 'Color')); put('chequer', toned(level(c, .5), (.150, .152, .154), .4), ACG('DiamondPlate008C', 'NormalGL')[..., :2], ACG('DiamondPlate008C', 'Roughness', 'L') * .6 + .3, ACG('DiamondPlate008C', 'AmbientOcclusion', 'L'))

if want('jacket'):
    # Jacketing, 3.6 m x 3.6 m: four courses of sheet, each lapped over the one under it, its upright laps staggered; a band at each lap, screws along the laps.
    S = 2048; y, x = np.mgrid[0:S, 0:S].astype(np.float32) * 3.6 / S; r = np.random.default_rng(71); row = np.floor(y / .9).astype(int); fy = (y % .9); off = np.array([0, .7, 1.3, .35], np.float32)[row]; ux = (x + off) % 1.8; col = np.floor((x + off) / 1.8).astype(int) % 2
    m = lin(ACG('Metal032', 'Color')) @ W3; m = m / m.mean(); fine = ACG('Metal038', 'Roughness', 'L'); fine = fine / fine.mean(); each = r.random((4, 2)).astype(np.float32)[row, col]
    lap = smooth(.010, .003, np.minimum(fy, .9 - fy)); up = smooth(.009, .003, np.minimum(ux, 1.8 - ux)); band = smooth(.013, .010, np.abs(fy - .045))
    dent = (noise(S, 9, 73, 3) - .5) * .0085 + (noise(S, 26, 75, 2) - .5) * .0012; swag = np.sin(np.clip(fy / .9, 0, 1) * np.pi) * .0035
    H = dent + swag + smooth(0, .006, fy) * .0022 + smooth(0, .006, ux) * .0016 + band * .0016
    sx = (ux - .028, (y % .15) - .075); scr = smooth(.0075, .0045, np.hypot(*sx)); H = H + scr * .003
    run = np.zeros((S, S), np.float32); src = np.maximum(lap, scr) * smooth(.42, .75, noise(S, 40, 77, 3))
    for s in range(1, 260, 5): run = np.maximum(run, np.roll(src, s, 0) * np.exp(-s / 90))
    run = blur(run, 1.4, 7); dirt = noise(S, 5, 79, 6)
    c = rgb(.515, .520, .525) * (np.clip(m, .85, 1.15) * (.88 + .22 * each) * (.86 + .28 * dirt))[..., None]; c = c * mix(1, .50, np.clip(run * .9 + lap * .6 + up * .5, 0, 1))[..., None] * mix(rgb(1, 1, 1), rgb(1.02, .97, .90), (run * .8)[..., None])
    put('jacket', c, normal_of(H, 3.6), np.clip(.30 + .16 * (1 - each) + .22 * dirt * fine + run * .3 + (lap + up) * .1, .1, 1), 1 - .5 * np.maximum(lap, up), .8, 84)

if want('sheet'):
    c, n, ro, ao = asset('corrugated_iron_02'); fre = noise(2048, 7, 63, 5); rc, _, _, _ = asset('rust_coarse_01'); c = mix(toned(level(c, .6), (.27, .275, .28), .5), toned(rc, (.16, .085, .05), 1.), (smooth(.58, .80, fre) * .85)[..., None]); put('sheet', c, n, ro * .5 + .4, ao)
    c, n, ro, ao = asset('box_profile_metal_sheet'); L = c @ W3; c = (L / L.mean())[..., None] * rgb(.34, .34, .34); c = c * (.82 + .36 * noise(2048, 5, 65, 5))[..., None]; put('profile', c, n, ro * .6 + .28, ao)

if want('rock'):
    c, n, ro, ao = asset('dark_rock'); put('rock', toned(level(c, .5, 300), (.066, .065, .066), .4), n, ro * .3 + .55, ao, 1.)
    c, n, ro, ao = asset('red_brick_03', 1024); q = lambda v: np.tile(v, (2, 2) + (1,) * (v.ndim - 2)); c, n, ro, ao = q(c), q(n), q(ro), q(ao); put('brick', toned(level(c, .8, 160), (.150, .092, .066), .8) * (.72 + .5 * noise(2048, 5, 67, 5))[..., None], n, ro * .4 + .55, ao)

if want('props'):
    ORDER = [l.split() for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'prep_quicklight_props.txt')).read().split('\n') if l and l[0] != '#']; ORDER = [l[:2] for l in ORDER if 'bare' not in l[2:]]
    KEPT = {'drum': (.7, .8), 'drumb': (.7, .8), 'gas': (.7, .8), 'gen': (.75, .85), 'bin': (.6, .75), 'crate': (.7, .8)}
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
