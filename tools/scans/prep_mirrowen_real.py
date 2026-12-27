"""Pack Mirrowen's CC0 photographs and scans (Poly Haven, ambientCG) into public/textures/mirrowen/real/.

  python3 -I tools/scans/prep_mirrowen_real.py <download dir> <out dir> [part ...]      parts: sky ground ice stone brick paint metal wood roof rock props (default: all)

Downloads are one folder an asset at 2K: diff.jpg, nor.jpg (OpenGL), arm.jpg, disp.jpg; the sky 4k.hdr; ice/Ice00N/ as ambientCG zips them;
models each folder's 1K glTF. The assets and their authors are in public/textures/mirrowen/LICENSE.md.

sky           the upper half of the photographed sky, 4096 x 1024, row 0 the zenith, stored as sqrt(L / 6) (mirrowen/atmosphere.js squares it back)
setts, snow, slush, ice   the ground's layers. _c colour with the shade of its own cavities; _n: R, G the normal (OpenGL), B the height 0..1
<skin>_c, _n  a surface (mirrowen/skin.js): the colour with the shade of its own cavities in it; R, G the normal, B the roughness.
              Paint is neutral grey and rust is brown in one picture: the shader tints only what has no colour of its own.
props_c, _n   the scanned props' pictures in one 8 x 4 sheet, in the order of prep_mirrowen_props.txt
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
KEEP = {'sky': 4096, 'setts_c': 2048, 'setts_n': 1024, 'paint_c': 2048, 'ashlar_c': 2048, 'brick_c': 2048, 'props_c': 4096, 'props_n': 2048}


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
    a = cv2.imread(f'{DL}/quarry_04_puresky/4k.hdr', cv2.IMREAD_UNCHANGED)[:1024, :, ::-1].astype(np.float32)
    # A winter sky: the turquoise is drawn back toward steel, and a little of the ice's own brightness lies along the horizon.
    L = (a @ W3)[..., None]; el = np.linspace(1, 0, 1024, dtype=np.float32)[:, None, None]
    a = mix(a, L * rgb(.86, 1.0, 1.24), .45); low = (1 - el) ** 10
    a = mix(a, blur(np.vstack([a, a[::-1]]), 50)[:1024] * rgb(1.02, 1.0, .985), low * .5)
    a = a * (.80 / (a[1000:1015] @ W3).mean()); y, x = np.unravel_index(cv2.GaussianBlur(a @ W3, (0, 0), 5).argmax(), (1024, 4096)); print('sun at u', (x + .5) / 4096, 'el', 90 - 90 * (y + .5) / 1024)
    save(np.sqrt(np.clip(a / 6, 0, 1)), 'sky', 88)

if want('ground'):
    S = 2048
    # Granite setts, 2 m (the photograph's metre four times over, worn differently in each).
    c, n, ro, ao = asset('cobblestone_square', 1024); h = stretch(load('cobblestone_square/disp', 1024, 'L'))
    quad = lambda v: np.tile(v, (2, 2) + (1,) * (v.ndim - 2))
    c, n, ro, ao, h = quad(c), quad(n), quad(ro), quad(ao), quad(h)
    c = level(c, .8, 160); c = toned(c, (.205, .205, .200), .34); wear = noise(S, 9, 3, 5); c = c * (.80 + .40 * wear)[..., None]
    joint = smooth(.34, .12, h); c = mix(c, rgb(.055, .052, .048), (joint * .75)[..., None])
    put('setts', c, n, h, ao, .9, 82)
    # Wind-packed snow, 3 m: the photograph's own relief, its marks taken out.
    h = stretch(load('snow_02/disp', S, 'L')); g = stretch(load('snow_01/disp', S, 'L')); h = mix(h, g, .35); h = h - blur(h, 170); fine = noise(S, 200, 5, 4, .7) - .5; h2 = stretch(blur(h, 2)) + fine * .05
    lum = .80 + .10 * (noise(S, 6, 7, 5) - .5) + fine * .05; cs = lum[..., None] * rgb(.965, .985, 1.02); put('snow', cs, normal_of(h2 * .055, 3), stretch(h2), smooth(-.1, .35, stretch(h2)) * .25 + .75, .6, 78)
    # Trodden snow and slush over grit, 2 m.
    c, n, ro, ao = asset('snow_03'); h = stretch(load('snow_03/disp', S, 'L')); w = smooth(.20, .46, c @ W3)
    cs = mix(rgb(.105, .100, .095) * (.7 + .6 * noise(S, 60, 9, 3))[..., None], rgb(.62, .645, .675) * (.82 + .3 * (c @ W3) / .6)[..., None], w[..., None]); put('slush', cs, n, h, ao, .8, 80)

if want('ice'):
    S = 2048; I = lambda i, k, m='RGB': np.asarray(Image.open(f'{DL}/ice/Ice{i}/Ice{i}_2K-JPG_{k}.jpg').convert(m), np.float32) / 255
    # Lake ice, 4 m: the clear dark plates of one scan, the white fractures and old healed cracks of another, bubbles frozen in.
    a, b = lin(I('003', 'Color')), lin(I('004', 'Color')); La, Lb = a @ W3, b @ W3; n = I('003', 'NormalGL')[..., :2]; ro = I('003', 'Roughness', 'L')
    crack = np.clip(La / np.maximum(blur(La, 14), .01) - 1.05, 0, 1.5) / 1.5; vein = np.clip(Lb / np.maximum(blur(Lb, 40), .02) - 1.1, 0, 1.6) / 1.6
    milk = smooth(.45, .75, noise(S, 5, 21, 5)); bub = smooth(.80, .86, noise(S, 170, 23, 2)) * smooth(.5, .7, noise(S, 7, 25, 3))
    c = mix(rgb(.020, .058, .072), rgb(.095, .215, .245), (milk * .55 + La / La.max() * .5)[..., None]); c = c + (crack * .55 + vein * .16 + bub * .4)[..., None] * rgb(.62, .80, .86)
    put('ice', c, n * .6 + .2, np.clip(ro * .55 + milk * .10 + crack * .3 + .04, .05, .8), np.ones((S, S), np.float32), 0, 82)

if want('stone'):
    S = 2048; c, n, ro, ao = asset('stone_brick_wall_001'); h = stretch(load('stone_brick_wall_001/disp', S, 'L')); c = level(c, .75, 220)
    c = toned(c, (.215, .213, .205), .22); joint = smooth(.30, .12, h); c = mix(c, rgb(.16, .155, .145), (joint * .6)[..., None]); put('ashlar', c, n, ro * .3 + .66, ao, .95, 82)
    c, n, ro, ao = asset('concrete_wall_008'); stain = noise(S, 5, 31, 5); c = toned(level(c, .7, 200), (.245, .245, .238), .4) * (.86 + .28 * stain)[..., None]; put('conc', c, n, ro * .5 + .46, ao)
    c, n, ro, ao = asset('concrete_wall_004'); c = toned(level(c, .6, 260), (.190, .195, .190), .4) * (.80 + .4 * noise(S, 7, 33, 5))[..., None]; put('forms', c, n, ro * .5 + .46, ao)
    c, n, ro, ao = asset('concrete_floor_worn_001'); c = toned(level(c, .6, 260), (.165, .166, .162), .5) * (.8 + .4 * noise(S, 6, 35, 5))[..., None]; put('floor', c, n, ro * .7 + .22, ao)
    c, n, ro, ao = asset('worn_plaster_wall'); d, dn, dr, da = asset('painted_plaster_wall'); k = smooth(.60, .72, noise(S, 6, 37, 5))[..., None]
    c = mix(toned(level(d, .8), (.60, .60, .60), .1), toned(level(c, .8), (.42, .40, .37), .5), k); put('plaster', c, mix(dn, n, k), mix(dr, ro, k[..., 0]) * .3 + .65, mix(da, ao, k[..., 0]))

if want('brick'):
    S = 2048
    # Hard-burnt harbour brick, 2 m: the photograph's metre four times over, each bay in its own tone.
    def bricks(a, name, mean, keep, reps, seed):
        s = S // reps; c, n, ro, ao = asset(a, s); c = level(c, .9, s // 6); c, n, ro, ao = [np.tile(v, (reps, reps) + (1,) * (v.ndim - 2)) for v in (c, n, ro, ao)]
        c = toned(c, mean, keep); soot = noise(S, 5, seed, 5); each = cv2.resize(np.random.default_rng(seed).random((S // 73, S // 230)).astype(np.float32), (S, S), interpolation=cv2.INTER_NEAREST)
        c = c * (.74 + .34 * soot + .22 * blur(each, 1.2))[..., None]; put(name, c, n, ro * .4 + .55, ao, .95, 82)
    bricks('red_brick_03', 'brick', (.150, .072, .054), .95, 2, 41)

if want('paint'):
    S = 2048; c, n, ro, ao = asset('rusty_metal_04'); r = redness(c); old = smooth(.30, .62, r); L = c @ W3; g, gn, gr, ga = asset('green_metal_rust'); scuff = g @ W3; scuff = scuff / blur(scuff, 60)
    rc, rn, rr, _ = asset('rust_coarse_01'); m2, _, _, _ = asset('rusty_metal_02'); spot = smooth(.42, .75, redness(m2))
    rust = mix(toned(c, (.150, .072, .040), 1.), toned(rc, (.120, .060, .036), 1.), .35)
    def coat(name, much, seed, q=82):
        # Paint goes where it is knocked and where water stands: a few bare places, each with its own run under it.
        k = noise(S, 6, seed, 6); bare = np.clip(old * smooth(1 - much, 1 - much + .16, k) + spot * smooth(1 - much * .9, 1.12 - much * .9, noise(S, 9, seed + 1, 5)) * .8, 0, 1)
        run = np.zeros_like(bare); b = bare.copy()
        for s in range(1, 120, 3): run = np.maximum(run, np.roll(b, s, 0) * np.exp(-s / 38) * .8)
        run = blur(run, 1.6, 4) * (1 - bare); paint = rgb(.60, .60, .60) * (np.clip(scuff, .72, 1.25) * (.90 + .2 * noise(S, 7, seed + 2, 5)))[..., None]
        C = mix(paint, paint * rgb(.80, .58, .42), (run * .85)[..., None]); C = mix(C, rust, bare[..., None]); H = -bare * .5; e = normal_of(blur(H, 1.) * .004, 2.2)
        N = np.clip(mix(gn, n, bare[..., None]) + (e - .5) * .8, 0, 1); put(name, C, N, mix(mix(.38, .55, run) + (1 - np.clip(scuff, .7, 1)) * .4, .86, bare), np.ones((S, S), np.float32), 0, q)
    coat('paint', .40, 51); coat('worn', .66, 57, 80)

if want('metal'):
    c, n, ro, ao = asset('rust_coarse_01'); d, dn, dr, _ = asset('rusty_metal_04'); k = smooth(.42, .62, noise(2048, 5, 61, 5))[..., None]; put('rust', mix(toned(level(c, .7), (.125, .066, .042), .95), toned(d, (.105, .058, .040), .8), k), mix(n, dn, k), ro * .3 + .62, ao)
    c, n, ro, ao = asset('metal_plate_02'); put('plate', toned(level(c, .5, 260), (.115, .118, .120), .5), n, ro * .7 + .25, ao)
    c, n, ro, ao = asset('corrugated_iron_02'); fre = noise(2048, 7, 63, 5); rc, _, _, _ = asset('rust_coarse_01'); c = mix(toned(level(c, .6), (.25, .26, .265), .5), toned(rc, (.16, .085, .05), 1.), (smooth(.58, .80, fre) * .85)[..., None]); put('sheet', c, n, ro * .5 + .4, ao)

if want('wood'):
    c, n, ro, ao = asset('weathered_planks'); put('deck', toned(level(c, .6, 260), (.155, .140, .122), .5), n, ro * .5 + .45, ao)
    c, n, ro, ao = asset('weathered_plank_siding'); put('siding', toned(level(c, .6, 260), (.110, .090, .072), .8), n, ro * .4 + .55, ao)
    c, n, ro, ao = asset('wood_planks_grey'); put('grey', toned(level(c, .5, 260), (.165, .155, .142), .6), n, ro * .4 + .55, ao)

if want('roof'):
    c, n, ro, ao = asset('roof_slates_03'); put('slate', toned(level(c, .6, 260), (.090, .098, .110), .5), n, ro * .6 + .3, ao)

if want('rock'):
    c, n, ro, ao = asset('rock_face_03'); put('rock', toned(level(c, .5, 300), (.130, .130, .132), .25), n, ro * .3 + .62, ao, 1.)

if want('props'):
    ORDER = [l.split() for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'prep_mirrowen_props.txt')).read().split('\n') if l and l[0] != '#']; ORDER = [l[:2] for l in ORDER if 'bare' not in l[2:]]
    KEPT = {'drum': (.55, .75), 'drumb': (.6, .8), 'gas': (.6, .8), 'crate': (.6, .75), 'box': (.55, .7), 'cask': (.6, .8), 'ring': (.8, .9), 'jacket': (.75, .8), 'car': (.6, .9), 'seat': (.5, .7), 'buoy': (.8, .85), 'marker': (.75, .85), 'desk': (.7, .9), 'bucket': (.6, .75), 'can': (.6, .7)}
    C, N = [], []
    for i, (name, a) in enumerate(ORDER):
        d, _, stem = a.partition('/'); T = f'{DL}/{d}/textures'; f = sorted(glob.glob(f'{T}/{stem or "*"}_diff_1k.*') or glob.glob(f'{T}/*_diff_1k.*'))[0]; q = f.rsplit('_diff_1k', 1)[0]
        pic = lambda *ks: next((g for k in ks for g in (glob.glob(f'{q}_{k}_1k.*') or glob.glob(f'{T}/*_{k}_1k.*'))), None)
        im = lambda g: np.asarray(Image.open(g).convert('RGB').resize((512, 512), Image.LANCZOS), np.float32) / 255
        c, n = lin(im(f)), im(pic('nor_gl')); arm = pic('arm'); arm = im(arm) if arm else np.dstack([np.ones((512, 512)), im(pic('rough', 'roughness'))[..., 0], np.zeros((512, 512))]).astype(np.float32)
        L = (c @ W3)[..., None]; k, g = KEPT.get(name, (.8, .9)); c = (L + (c - L) * k) * g * mix(1, arm[..., :1], .8); C.append(c.astype(np.float32)); N.append(np.dstack([n[..., 0], n[..., 1], np.clip(arm[..., 1] * .8 + .16, 0, 1)]))
    while len(C) < 32: C.append(np.full((512, 512, 3), .1, np.float32)); N.append(np.full((512, 512, 3), .5, np.float32))
    sheet = lambda T: np.vstack([np.hstack(T[r * 8:r * 8 + 8]) for r in range(4)]); c = np.clip(sheet(C), .008, .86); save(srgb(c), 'props_c', 82, 1); save(sheet(N), 'props_n', 84, 1); MEANS['props'] = '0x5a524a'
print(', '.join(f'{k}: {v}' for k, v in MEANS.items()))
