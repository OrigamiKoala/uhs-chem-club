"""Pack Lodestone's CC0 photographs (Poly Haven) into public/textures/lodestone/real/ (and half size in real/small/ for phones).

  python3 -I tools/scans/prep_lodestone_real.py <download dir> <out dir> [part ...]      parts: sky rock ground metal wood props wild (default: all)

Downloads are one folder an asset at 2K: diff.jpg, nor.jpg (OpenGL), arm.jpg, disp.jpg; the sky 4k.hdr; models each folder's 1K glTF. The assets and
their authors are in public/textures/lodestone/LICENSE.md.

sky            the upper half of the photographed sky, 4096 x 1024, row 0 the zenith, stored as sqrt(L / 6) (lodestone/atmosphere.js squares it back)
<skin>_c, _n   a surface (scan/skin.js): the colour with the shade of its own cavities in it; R, G the normal, B the roughness.
               Rock is neutral in its large tones: lodestone/skin.js lays the beds' colours over it. Paint is grey and its rust brown in one picture.
props, wild    the scanned things' pictures, one sheet each, in the order of prep_lodestone_props.mjs
"""
import sys, os, glob, re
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
KEEP = {'sky': 4096, 'cliff_c': 2048, 'cliff_n': 2048, 'iron_c': 2048, 'iron_n': 2048, 'grit_c': 2048, 'props_c': 4096, 'props_n': 2048, 'wild_c': 2048, 'wild_n': 2048, 'paint_c': 2048}


def load(p, size=2048, mode='RGB'):
    im = Image.open(glob.glob(f'{DL}/{p}.*')[0])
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


def normal_of(h, metres):
    px = metres / h.shape[1]; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px); dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px)
    n = np.dstack([-dx, dy, np.ones_like(h)]); return (n / np.linalg.norm(n, axis=2, keepdims=True))[..., :2] * .5 + .5


def toned(c, mean, keep=1.):
    L = (c @ W3)[..., None]; c = L + (c - L) * keep; return c * (np.array(mean, np.float32) / c.mean((0, 1)))
def asset(a, size=2048):
    m = load(f'{a}/arm', size); return lin(load(f'{a}/diff', size)), load(f'{a}/nor', size)[..., :2], m[..., 1], m[..., 0]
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
    a = cv2.imread(f'{DL}/wasteland_clouds_puresky/4k.hdr', cv2.IMREAD_UNCHANGED)[:1024, :, ::-1].astype(np.float32)
    # A dry-season sky: its green is drawn back to blue, the low sky warmed by the dust the wind has lifted.
    L = (a @ W3)[..., None]; el = np.linspace(1, 0, 1024, dtype=np.float32)[:, None, None]; a = mix(a, L, .22) * rgb(1.02, .955, 1.06); low = (1 - el) ** 7
    a = mix(a, blur(np.vstack([a, a[::-1]]), 40)[:1024] * rgb(1.06, .985, .90), low * .55); a = a * (.86 / np.median(a[1000:1015] @ W3))
    y, x = np.unravel_index(cv2.GaussianBlur(a @ W3, (0, 0), 5).argmax(), (1024, 4096)); print('sun at u', (x + .5) / 4096, 'el', 90 - 90 * (y + .5) / 1024); save(np.sqrt(np.clip(a / 6, 0, 1)), 'sky', 88)
    for e in (0, 5, 15, 30, 50, 80): print('   el', e, (np.sqrt(np.clip(a[1023 - int(e / 90 * 1024)].mean(0) / 6, 0, 1)) * 255).astype(int))

if want('rock'):
    S = 2048
    # Bedded shale, 4 m: its own colours kept at half strength, its slow tones taken out (the beds bring theirs).
    c, n, ro, ao = asset('cliff_side'); h = stretch(load('cliff_side/disp', S, 'L')); c = toned(level(c, .7, 230), (.235, .150, .105), .62); put('cliff', c, n, ro * .35 + .58, ao * (.6 + .4 * smooth(.02, .3, h)), 1., 80)
    # Iron: jointed ribs of it, 2.6 m, blue-grey where it is fresh and brown where it is not.
    c, n, ro, ao = asset('dry_riverbed_rock'); d, dn, dr, da = asset('dark_rock_02'); c = toned(level(c, .7, 230), (.128, .118, .116), .75); put('iron', c, n, ro * .5 + .30, ao, 1., 80)
    # The underside of a bed, 3 m.
    c = toned(level(d, .7, 230), (.150, .108, .084), .9); put('slab', c, dn, dr * .4 + .5, da, 1., 78)

if want('ground'):
    S = 2048
    # The floor, 2.4 m: red grit with stones in it; the gravel the wash has sorted; _n's B is the height, for one to lie in the other's hollows.
    c, n, ro, ao = asset('red_laterite_soil_stones'); h = stretch(load('red_laterite_soil_stones/disp', S, 'L')); put('grit', toned(level(c, .8, 200), (.205, .108, .068), .85), n, h, ao, .9, 80)
    c, n, ro, ao = asset('terrain_red_01'); h = stretch(load('terrain_red_01/disp', S, 'L')); put('gravel', toned(level(c, .8, 200), (.135, .098, .078), 1.), n, h, ao, .9, 78)
    # The ground reads only this one's colour (skin.js, `flat`): its trail_n.jpg is not shipped.
    c, n, ro, ao = asset('rocky_trail'); h = stretch(load('rocky_trail/disp', S, 'L')); put('trail', toned(level(c, .8, 200), (.270, .180, .130), .9), n, h, ao, .9, 78)

if want('metal'):
    S = 2048; c, n, ro, ao = asset('rusty_metal_04'); r = redness(c); old = smooth(.30, .62, r); g, gn, gr, ga = asset('green_metal_rust'); scuff = g @ W3; scuff = scuff / blur(scuff, 60)
    rc, rn, rr, _ = asset('rust_coarse_01'); m2, _, _, _ = asset('rusty_metal_02'); spot = smooth(.42, .75, redness(m2)); rust = mix(toned(c, (.150, .076, .046), .9), toned(rc, (.125, .064, .040), .9), .35); dust = rgb(.30, .165, .11)
    def coat(name, much, seed, dusty, q=80):
        # Paint goes where it is knocked and where water stands: bare places, each with its own run under it, and red dust in what is left.
        k = noise(S, 6, seed, 6); bare = np.clip(old * smooth(1 - much, 1 - much + .16, k) + spot * smooth(1 - much * .9, 1.12 - much * .9, noise(S, 9, seed + 1, 5)) * .8, 0, 1); run = np.zeros_like(bare)
        for s in range(1, 120, 3): run = np.maximum(run, np.roll(bare, s, 0) * np.exp(-s / 38) * .8)
        run = blur(run, 1.6, 4) * (1 - bare); paint = rgb(.60, .60, .60) * (np.clip(scuff, .72, 1.25) * (.90 + .2 * noise(S, 7, seed + 2, 5)))[..., None]; C = mix(paint, paint * rgb(.80, .58, .42), (run * .85)[..., None]); film = smooth(.38, .8, noise(S, 5, seed + 3, 6)) * dusty; C = mix(C, dust * 1.3, film[..., None])
        C = mix(C, rust, bare[..., None]); e = normal_of(blur(-bare * .5, 1.) * .004, 2.2); N = np.clip(mix(gn, n, bare[..., None]) + (e - .5) * .8, 0, 1); put(name, C, N, mix(mix(.40, .58, run) + (1 - np.clip(scuff, .7, 1)) * .4 + film * .3, .86, bare), np.ones((S, S), np.float32), 0, q)
    coat('paint', .27, 61, .26); coat('worn', .45, 67, .34)
    d, dn, dr, _ = asset('rusty_metal_04'); k = smooth(.42, .62, noise(S, 5, 71, 5))[..., None]; put('rust', mix(toned(level(rc, .7), (.140, .070, .044), .85), toned(d, (.110, .060, .042), .75), k), mix(rn, dn, k), rr * .3 + .62, ao)
    # Ribbed iron sheet, 2.7 m: zinc gone dull, rust come through it in patches and run down it.
    c, n, ro, ao = asset('corrugated_iron_02'); d, dn, _, _ = asset('worn_corrugated_iron'); f = noise(S, 26, 73, 5) * .62 + noise(S, 7, 74, 5) * .38; k = smooth(.60, .74, f) * .8; dr = np.zeros_like(k)
    for s in range(1, 520, 6): dr = np.maximum(dr, np.roll(k, s, 0) * np.exp(-s / 210))
    dr = blur(dr, 1.2, 9)
    C = toned(level(c, .7), (.265, .262, .255), .35) * (.85 + .3 * noise(S, 9, 75, 4))[..., None]; C = mix(C, C * rgb(.90, .64, .48), (dr * .75)[..., None]); C = mix(C, toned(rc, (.165, .078, .046), .9), (k * .72)[..., None]); put('sheet', C, n, mix(ro * .4 + .36, .88, k), ao, .9)

if want('wood'):
    c, n, ro, ao = asset('weathered_planks'); put('deck', toned(level(c, .6, 260), (.175, .135, .108), .7), n, ro * .5 + .45, ao)
    c, n, ro, ao = asset('wood_planks_grey'); put('grey', toned(level(c, .5, 260), (.180, .155, .135), .7), n, ro * .4 + .55, ao)
    c, n, ro, ao = asset('concrete_wall_008'); stain = noise(2048, 5, 31, 5); put('conc', mix(toned(level(c, .7, 200), (.300, .262, .225), .5), rgb(.26, .15, .105), (smooth(.5, .85, stain) * .45)[..., None]), n, ro * .5 + .46, ao)


def sheet(name, grid, px, kept, q):
    """The pictures of `name`'s pieces, in their order, on one square sheet."""
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'prep_lodestone_props.mjs')).read(); part = re.search(name + r': \{ grid: \d+, pieces: \{(.*?)\n  \} \}', src, re.S)[1]; C, N = [], []
    for piece, a in re.findall(r"(\w+): \['([^']+)'", part):
        d, _, mat = a.partition('/'); T = f'{DL}/{d}/textures'; f = (sorted(glob.glob(f'{T}/{mat}_diff_1k.*')) if mat else []) or sorted(glob.glob(f'{T}/*_diff_1k.*')); f = f[0]; stem = f.rsplit('_diff_1k', 1)[0]
        pic = lambda *ks: next((g for k in ks for g in (glob.glob(f'{stem}_{k}_1k.*') or glob.glob(f'{T}/*_{k}_1k.*'))), None); im = lambda g: np.asarray(Image.open(g).convert('RGB').resize((px, px), Image.LANCZOS), np.float32) / 255
        c, n = lin(im(f)), im(pic('nor_gl')); arm = pic('arm'); arm = im(arm) if arm else np.dstack([np.ones((px, px)), im(pic('rough', 'roughness'))[..., 0], np.zeros((px, px))]).astype(np.float32); L = (c @ W3)[..., None]; k, g, *tint = kept.get(piece, (.8, .9)); c = (L + (c - L) * k) * g * mix(1, arm[..., :1], .8)
        if tint: c = c * rgb(*tint)
        C.append(c.astype(np.float32)); N.append(np.dstack([n[..., 0], n[..., 1], np.clip(arm[..., 1] * .8 + .16, 0, 1)]))
    while len(C) < grid * grid: C.append(np.full((px, px, 3), .1, np.float32)); N.append(np.full((px, px, 3), .5, np.float32))
    lay = lambda T: np.vstack([np.hstack(T[r * grid:r * grid + grid]) for r in range(grid)]); c = np.clip(lay(C), .008, .86); save(srgb(c), f'{name}_c', q, 1); save(lay(N), f'{name}_n', q + 2, 1); MEANS[name] = '0x%02x%02x%02x' % tuple(int(v * 255) for v in srgb(c.mean((0, 1))))


if want('props'): sheet('props', 6, 682, {'drum': (.5, .8), 'gen': (.75, .85), 'weld': (.7, .85), 'ubox': (.6, .9), 'ubox2': (.6, .9), 'tcart': (.6, .85), 'chest': (.75, .8), 'gas': (.6, .85), 'crate': (.7, .8), 'desk': (.7, .9), 'can': (.6, .75), 'barrier': (.6, .85), 'press': (.7, .85)}, 82)
# The boulders are the canyon's own rock: the scans' greys and ochres are drawn to its red.
if want('wild'): sheet('wild', 4, 512, {'ra': (.8, .70, 1.0, .72, .62), 'rb': (.65, .72, 1.0, .64, .52), 'rc': (.65, .74, 1.0, .68, .58), 'rd': (.8, 1.0, 1.0, .82, .74), 're': (.75, 1.35, 1.0, .82, .74), 'rf': (.8, 1.35, 1.0, .82, .74), 'rg': (.7, .8, 1.0, .70, .60), 'trunk': (.9, .85), 'leaf': (.75, .9), 'quiver': (.75, .9), 'deadtrunk': (.9, .8), 'deadbranch': (.8, .85), 'branches': (.9, 1.0)}, 84)
print(', '.join(f'{k}: {v}' for k, v in MEANS.items()))
