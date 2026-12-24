"""Pack Kettle's CC0 photographs and scans (Poly Haven) into public/textures/kettle/real/.

  python3 -I tools/scans/prep_kettle_real.py <download dir> <out dir> [part ...]      parts: sky ground brick sheet shell metal stone loose soft props (default: all)

Downloads are one folder an asset at 2K: diff.jpg, nor.jpg (OpenGL), arm.jpg, disp.jpg; the sky 4k.hdr; models each folder's 1K glTF. The assets
and their authors are in public/textures/kettle/LICENSE.md.

sky           the upper half of the photographed sky, 4096 x 1024, row 0 the zenith, stored as sqrt(L / 6) (kettle/atmosphere.js squares it back)
crust_c, _n   the soda flat, 4 m. _n: R, G the normal (OpenGL), B the height
cinder_c, _n  the yard: trodden ash, clinker and mud, 2.6 m; as the crust
<skin>_c, _n  a surface (kettle/skin.js): the colour with the shade of its own cavities in it; R, G the normal, B the roughness
props_c, _n   the scanned props' pictures in one 8 x 3 sheet, in the order of prep_kettle_props.txt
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
# What each is kept at (default 1024): what a 1080 line screen can show of it from two metres off.
KEEP = {'sky': 4096, 'crust_c': 2048, 'crust_n': 1536, 'cinder_c': 1536, 'cinder_n': 1024, 'brick_c': 2048, 'brick_n': 1024, 'sheet_c': 2048, 'sheet_n': 1536, 'shell_c': 1536, 'shell_n': 1024,
        'floor_c': 1536, 'firebrick_c': 1024, 'firebrick_n': 1024, 'props_c': 4096, 'props_n': 2048}


def load(p, size=2048, mode='RGB'):
    f = glob.glob(f'{DL}/{p}.*')[0]; im = Image.open(f)
    if mode == 'L' and im.mode.startswith('I'): im = Image.fromarray((np.asarray(im) / 257).astype(np.uint8))
    im = im.convert(mode); return np.asarray(im if im.size == (size, size) else im.resize((size, size), Image.LANCZOS), np.float32) / 255


def save(a, name, q, sub=0):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); fit = lambda w: im if im.width <= w else im.resize((w, im.height * w // im.width), Image.LANCZOS)
    full = KEEP.get(name, 1024); o = dict(optimize=True, progressive=True, subsampling=sub)
    fit(full).save(f'{OUT}/{name}.jpg', quality=q, **o); fit(full // 2).save(f'{OUT}/small/{name}.jpg', quality=q, **o)
    print(name, a.shape[1], os.path.getsize(f'{OUT}/{name}.jpg') // 1024, 'KB', flush=True)


def blur(a, s, sy=None):
    p = int(max(s, sy or 0) * 4) + 2; b = np.pad(a, ((p, p), (p, p)) + ((0, 0),) * (a.ndim - 2), mode='wrap'); return cv2.GaussianBlur(b, (0, 0), s, sigmaY=sy or s)[p:-p, p:-p]


def noise(S, cells, seed, octaves=4, gain=.5, wide=1):
    """Smooth noise that tiles, mean 0.5. `wide` < 1 stretches it down the picture."""
    r = np.random.default_rng(seed); out = np.zeros((S, S), np.float32); a = 1.; t = 0.
    for _ in range(octaves):
        cx = max(1, round(cells / wide)); g = np.pad(r.random((cells, cx)).astype(np.float32), 3, mode='wrap'); py, px = S / cells, S / cx
        b = cv2.resize(g, (round((cx + 6) * px), round((cells + 6) * py)), interpolation=cv2.INTER_CUBIC); out += a * b[round(3 * py):][:S, round(3 * px):][:, :S]
        t += a; a *= gain; cells *= 2
        if cells / min(1, wide) > S // 2: break
    return out / t


def tiled(a, n, S):
    s = -(-S // n); b = cv2.resize(a, (s, s), interpolation=cv2.INTER_AREA); b = np.tile(b, (n, n) + (1,) * (a.ndim - 2)); return cv2.resize(b, (S, S), interpolation=cv2.INTER_LINEAR) if b.shape[0] != S else b


def normal_of(h, metres):
    px = metres / h.shape[1]; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px); dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px)
    n = np.dstack([-dx, dy, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True)
half = lambda n: n[..., :2] * .5 + .5
add = lambda a, b, k=1.: np.clip(a + (b - .5) * k, 0, 1)
runs = lambda S, cols, seed, length=.2: (lambda a: np.clip((a - np.percentile(a, 2)) / (np.percentile(a, 98) - np.percentile(a, 2)), 0, 1))(blur(noise(S, cols, seed, 3, .7), .6, S * length / 3))
rnd = lambda *k: np.modf(np.abs(np.sin(sum(v * c for v, c in zip(k, (12.9898, 78.233, 37.719)))) * 43758.5453))[0].astype(np.float32)


def toned(c, mean, keep=1.):
    L = (c @ W3)[..., None]; c = L + (c - L) * keep; return c * (np.array(mean, np.float32) / c.mean((0, 1)))
def asset(a, size=2048):
    m = load(f'{a}/arm', size); return lin(load(f'{a}/diff', size)), load(f'{a}/nor', size)[..., :2], m[..., 1], m[..., 0]
def skin(name, c, n, ro, ao, shade=.85, q=80):
    c = np.clip(c * mix(1, ao, shade)[..., None], .008, .86); save(srgb(c), f'{name}_c', q, 1); save(np.dstack([n[..., 0], n[..., 1], np.clip(ro, 0, 1)]), f'{name}_n', q + 2, 1)
    print('   mean 0x%02x%02x%02x' % tuple(int(v * 255) for v in srgb(c.mean((0, 1)))), flush=True)
redness = lambda c: np.clip((c[..., 0] - c[..., 2]) / (c[..., 0] + 1e-3), 0, 1)


if want('sky'):
    a = cv2.imread(f'{DL}/table_mountain_1_puresky/4k.hdr', cv2.IMREAD_UNCHANGED)[:1024, :, ::-1].astype(np.float32)
    # The works' own dust and smoke hang in this air: the deep blue is greyed and warmed, most of all low down.
    L = (a @ W3)[..., None]; el = np.linspace(1, 0, 1024, dtype=np.float32)[:, None, None]; k = .42 + .22 * (1 - el) ** 2
    a = mix(a, L * rgb(1.09, .99, .84), k); low = (1 - el) ** 9
    a = mix(a, blur(np.vstack([a, a[::-1]]), 60)[:1024] * rgb(1.06, .99, .88), low * .55)
    a = a * (.62 / (a[1000:1015] @ W3).mean()); y, x = np.unravel_index(cv2.GaussianBlur(a @ W3, (0, 0), 4).argmax(), (1024, 4096)); print('sun at u', (x + .5) / 4096, 'el', 90 - 90 * (y + .5) / 1024)
    save(np.sqrt(np.clip(a / 6, 0, 1)), 'sky', 88)

if want('ground'):
    S = 2048
    # Soda: the flat's cracked mud under a skin of washing soda, thick in the low places and grown into rosettes, with grit where the wind has left it.
    c, n, ro, ao = asset('dry_ground_01'); h = load('dry_ground_01/disp', mode='L'); g, gn, gr, ga = asset('coral_mud_01'); gh = load('coral_mud_01/disp', mode='L'); g, gn, gr, ga, gh = [tiled(v, 2, S) for v in (g, gn, gr, ga, gh)]
    grit = smooth(.54, .70, noise(S, 5, 7, 5)); soda = smooth(.40, .68, noise(S, 7, 9, 5) + (h - blur(h, 30)) * .5) * (1 - grit * .6)
    dirt = toned(c, (.300, .245, .185), .75); grt = toned(g, (.36, .30, .225), .45); lum = (g @ W3); lum = np.clip(lum / blur(lum, 40), .6, 1.5)
    C = mix(dirt, grt, grit[..., None]); C = mix(C, rgb(.60, .565, .49) * (.72 + .28 * lum)[..., None] * (.85 + .15 * ao)[..., None], (soda * .78)[..., None])
    H = np.clip(h * .55 + grit * gh * .35 + soda * .1, 0, 1); N = mix(n, gn, (grit * .8)[..., None])
    C = np.clip(C * mix(1, mix(ao, ga, grit), .9)[..., None], .01, .84); print('crust mean', srgb(C.mean((0, 1))) * 255); save(srgb(C), 'crust_c', 82, 1); save(np.dstack([N, H]), 'crust_n', 84)
    # The yard: sixty years of ash and clinker trodden into the mud.
    c, n, ro, ao = asset('brown_mud_rocks_01'); h = load('brown_mud_rocks_01/disp', mode='L'); b, bn, br, ba = asset('gravel_stones'); gre = np.clip(c[..., 1] - c[..., 0] * .92, 0, 1); c = np.where(gre[..., None] > 0, (c @ W3)[..., None] * rgb(1.05, .98, .88), c)
    k = smooth(.42, .62, noise(S, 4, 17, 5))[..., None]; C = mix(toned(c, (.092, .078, .064), .55), toned(b, (.062, .057, .052), .3), k); N = mix(n, bn, k)
    pale = smooth(.56, .74, noise(S, 6, 19, 5))[..., None]; C = mix(C, C * rgb(2.5, 2.4, 2.2), pale * .45); C = np.clip(C * mix(1, mix(ao, ba, k[..., 0]), .9)[..., None], .008, .8)
    print('cinder mean', srgb(C.mean((0, 1))) * 255); save(srgb(C), 'cinder_c', 82, 1); save(np.dstack([N, mix(h, .45, k[..., 0])]), 'cinder_n', 84)


def coursed(a, courses, rows, seed):
    """A photographed wall relaid: each of `rows` courses is one of the photograph's own `courses`, taken at random and slid along, so nothing repeats up or along the wall.
    -> colour, normal, roughness, shade, height, and a number for each course"""
    Z = 1024; h = load(f'{a}/disp', Z, 'L'); c, n, ro, ao = asset(a, Z); P = np.dstack([c, n, ro, ao, h]).astype(np.float32); prof = blur(h.mean(1)[:, None].repeat(8, 1), .1, 3)[:, 0]; step = Z / courses
    off = min(range(int(step)), key=lambda o: sum(prof[int(o + i * step) % Z] for i in range(courses))); cuts = [int(off + i * step) for i in range(courses + 1)]
    cuts = [c0 - 6 + int(np.argmin([prof[(c0 - 6 + d) % Z] for d in range(13)])) for c0 in cuts[:-1]]; cuts.append(cuts[0] + Z)
    r = np.random.default_rng(seed); th = int(round(step)); W = rows * th // Z * Z; out = np.zeros((rows * th, W, 8), np.float32); last = -1
    for i in range(rows):
        j = r.integers(courses)
        while j == last: j = r.integers(courses)
        last = j; band = P[np.arange(cuts[j], cuts[j + 1]) % Z]; band = cv2.resize(band[..., :4], (Z, th)), cv2.resize(band[..., 4:], (Z, th)); band = np.dstack(band); s = int(r.integers(Z)); line = np.tile(np.roll(band, s, 1), (1, W // Z + 1, 1))[:, :W]
        out[i * th:(i + 1) * th] = line
    return out


if want('brick'):
    # The works' brick, 3.36 m square (42 courses of 80 mm): sooty stock brick, no course twice alike.
    S = 2048; o = coursed('brick_wall_001', 14, 42, 5); o = np.dstack([cv2.resize(o[..., k:k + 4], (S, S), interpolation=cv2.INTER_AREA) for k in (0, 4)])
    c = toned(o[..., :3], (.128, .078, .058), .78); run = runs(S, 34, 25, .3) ** 2
    c = mix(c, c * rgb(.70, .68, .68), (run * .3)[..., None])   # no patches: a tile that has any shows its repeat, and the shader lays the dirt
    skin('brick', c, o[..., 3:5], o[..., 5] * .8 + .2, o[..., 6], 1.)
    o = coursed('factory_brick', 16, 32, 9); o = np.dstack([cv2.resize(o[..., k:k + 4], (S, S), interpolation=cv2.INTER_AREA) for k in (0, 4)])
    c = toned(o[..., :3], (.215, .140, .092), .85); burn = smooth(.40, .75, noise(S, 5, 33, 5)); glaze = smooth(.55, .8, noise(S, 9, 35, 4)); run = runs(S, 30, 37, .35) ** 2; c = c * (1 - .16 * burn)[..., None] * (1 - .3 * run)[..., None]
    skin('firebrick', c, o[..., 3:5], o[..., 5] * .7 + .25 - glaze * .15, o[..., 6], 1.)

if want('sheet'):
    # Corrugated iron, 6.08 m square: 80 corrugations of 76 mm, sheets eight corrugations wide lapped by one, 2.03 m long, nailed through the crowns on the purlins. Zinc gone grey, then brown from the laps and the nails down.
    S = 4096; M = 6.08; px = M / S; y, x = np.mgrid[0:S, 0:S].astype(np.float32) * px; r = np.random.default_rng(5); P = .076
    wave = .5 + .5 * np.cos(2 * np.pi * x / P); W, Ht = .608, M / 3; row = np.minimum((y // Ht).astype(int), 2); xs = np.mod(x + row * .304, M); col = np.minimum((xs // W).astype(int), 9); lapx = xs - col * W; lapy = y - row * Ht
    dent = (noise(S, 14, 3, 4) - .5) * .010; bent = smooth(.72, .86, noise(S, 6, 4, 3)) * (noise(S, 90, 6, 3) - .5) * .012; h = wave * .0175 + dent + bent - smooth(0, .003, lapy) * .0012 + (lapx < .055) * .0010
    crown = np.abs(np.mod(x + P / 2, P) - P / 2); third = np.mod(np.floor(x / P + .5), 3) == 0; dy = np.abs(np.mod(y + .08, Ht / 2) - Ht / 4); nail = (np.hypot(crown, dy) < .0085) & third; cap = np.where(third, smooth(.012, .006, np.hypot(crown, dy)), 0); h = h + cap * .003
    n = normal_of(blur(h, .8), M); m4, n4, r4, _ = asset('rusty_metal_04'); m5, _, _, _ = asset('rusty_metal_05'); rc, rn, rr, _ = asset('rust_coarse_01'); wc = lin(load('worn_corrugated_iron/diff')); lay = lambda a, k: tiled(a, k, S)
    fre, pat = lay(redness(m4), 3), lay(redness(m5), 4); end = np.exp(-lapy / .16) + .7 * np.exp(-(Ht - lapy) / .35); run = runs(S, 80, 13, .3); fine = runs(S, 260, 17, .12); side = np.exp(-np.abs(lapx - .03) / .03) * .6
    below = np.where(third, np.exp(-crown / .012), 0) * np.exp(-np.mod(y + .08 - Ht / 4, Ht / 2) / .30); age = (r.random((3, 10)) ** 1.6)[row, col].astype(np.float32); old = noise(S, 5, 23, 4)
    weak = .55 * end * (.3 + .9 * run) + side * run + .5 * below * (.4 + fine) + .50 * age + .42 * smooth(.45, .75, old) + .25 * smooth(.7, 1, fine)
    rust = smooth(.42, .80, weak * (.45 + .75 * fre) + .14 * pat); gone = smooth(.80, 1.15, weak * (.6 + .5 * fre)); stain = np.clip(blur(rust, 6) * .8 + blur(rust, 4, 110) * .9, 0, 1)
    tone = (.84 + .32 * r.random((3, 10)))[row, col].astype(np.float32); spang = lay(wc @ W3, 3); spang = np.clip(spang / blur(spang, 60), .6, 1.5); C = rgb(.215, .212, .198) * (tone * (.75 + .25 * spang))[..., None]
    valley = 1 - wave; C = C * (1 - .40 * valley * (.5 + run))[..., None] * (1 - .35 * smooth(.5, .95, run))[..., None]; C = mix(C, C * rgb(.98, .66, .44), (stain * .8)[..., None])
    rustc = lay(toned(rc, (.140, .062, .031), .95), 3) * (.65 + .7 * fre)[..., None] * (.75 + .5 * noise(S, 30, 31, 3))[..., None]; C = mix(C, rustc, rust[..., None]); C = mix(C, rgb(.050, .024, .014) * (.6 + .8 * pat)[..., None], (gone * .75)[..., None])
    C = np.where(nail[..., None], C * .55, C) * (1 - .6 * (lapy < .006))[..., None] * (1 - .45 * (np.abs(lapx - .057) < .003))[..., None]; ao = .62 + .38 * wave
    skin('sheet', C, add(half(n), lay(n4, 3), .3 + 0 * rust[..., None]) + (lay(rn, 3) - .5) * (.5 * rust[..., None]), .42 + .42 * rust + .15 * (1 - wave) + (lay(r4, 3) - .5) * .15, ao, 1.)

if want('shell'):
    # A furnace's or a stove's shell, 4.8 m square: plates 2.4 by 1.2 m, courses broken, lapped and double-riveted, brown with heat and rain.
    S = 4096; M = 4.8; px = M / S; y, x = np.mgrid[0:S, 0:S].astype(np.float32) * px; r = np.random.default_rng(7); Hc = 1.2; row = np.minimum((y // Hc).astype(int), 3); xs = np.mod(x + (row % 2) * 1.2, M); col = (xs // 2.4).astype(int) % 2; u, v = xs - col * 2.4, y - row * Hc
    d1 = lambda t, p: np.abs(np.mod(t, p) - p / 2)
    riv = np.full((S, S), 9., np.float32)
    for yy in (.035, .095, Hc - .04): riv = np.minimum(riv, np.hypot(d1(x, .08), v - yy))
    for xx in (.035, .095): riv = np.minimum(riv, np.hypot(u - xx, d1(y, .08)))
    dome = np.sqrt(np.clip(1 - (riv / .017) ** 2, 0, 1)); step = smooth(.125, .121, v) * .010 + smooth(.125, .121, u) * .010; bulge = (noise(S, 6, 3, 4) - .5) * .016
    p2 = load('metal_plate_02/disp', mode='L'); pits = tiled(p2 - blur(p2, 30), 3, S); h = step + dome * .011 + bulge + pits * .004; n = normal_of(blur(h, .8), M)
    m4, n4, r4, _ = asset('rusty_metal_04'); rc, rn, rr, _ = asset('rust_coarse_01'); m5, n5, r5, _ = asset('rusty_metal_05'); lay = lambda a, k=2: tiled(a, k, S); scale = lay(redness(m4)); run = runs(S, 60, 13, .3); fine = runs(S, 220, 15, .1); under = np.exp(-np.abs(v - .13) / .10) * (v > .12) + .8 * np.exp(-np.abs(u - .13) / .05) * (u > .12)
    tone = (.78 + .44 * r.random((4, 2)))[row, col].astype(np.float32); C = mix(rgb(.082, .066, .056) * (.7 + .6 * lay(m4 @ W3) / (m4 @ W3).mean())[..., None], lay(toned(rc, (.118, .055, .030), .9)), smooth(.25, .7, scale * .8 + (noise(S, 5, 21, 5) - .4))[..., None])
    C = C * tone[..., None]; hot = smooth(.45, .85, under * .7 + run * .5 + (noise(S, 9, 25, 4) - .5)); C = mix(C, lay(toned(m5, (.175, .078, .034), 1.)), (hot * .62)[..., None]); C = mix(C, C * rgb(.45, .44, .45), (smooth(.55, .95, fine) * .6)[..., None]); C = mix(C, rgb(.27, .25, .22), (smooth(.72, .95, run) * smooth(.5, .7, noise(S, 7, 27, 4)) * .35)[..., None])
    C = np.where((dome > .1)[..., None], C * (.8 + .5 * dome)[..., None], C); ao = 1 - .45 * np.exp(-np.clip(riv - .017, 0, 1) / .006) * (riv >= .016) - .5 * np.exp(-np.abs(np.where(v > .123, v - .123, 9)) / .008) - .4 * np.exp(-np.abs(np.where(u > .123, u - .123, 9)) / .008)
    skin('shell', C, add(half(n), lay(n4), .5), .50 + .30 * lay(rr) + .12 * hot, np.clip(ao, .3, 1), 1.)

if want('metal'):
    c, n, ro, ao = asset('rusty_painted_metal'); g, gn, gr, ga = asset('rusty_metal_04'); f, fn, fr, fa = asset('rust_coarse_01')
    # Structural steel: red lead under black under sixty years of smoke, bare brown where it has scaled.
    k = smooth(.40, .62, noise(2048, 5, 7, 5) * .7 + .4 * (1 - redness(g)))[..., None]; L = (g @ W3)[..., None] / (g @ W3).mean()
    skin('steel', mix(toned(f, (.075, .042, .027), .8), rgb(.052, .049, .046) * (.55 + .45 * L), k), mix(fn, gn, .6), mix(fr, gr, .5) * .55 + .36, ga)
    skin('rust', toned(mix(f, g, .35), (.128, .060, .033), .95), add(fn, gn, .8), fr * .4 + .55, mix(fa, ga, .5))
    # Cast iron: black, sanded by its mould, greased by hands.
    p, pn, pr, pa = asset('metal_plate_02'); gb, gbn, _, gba = asset('gravel_stones'); k = smooth(.55, .8, noise(2048, 6, 41, 5))[..., None]; skin('iron', mix(toned(p, (.046, .042, .039), .4), toned(f, (.082, .045, .029), .8), k * .7), add(pn, gbn, .22), .40 + .35 * pr + k[..., 0] * .18, pa)
    # Painted plate (cabinets, clad vessels): a grey enamel, chipped and stained; tinted per use.
    c, n, ro, ao = asset('blue_metal_plate'); q, qn, qr, qa = asset('rusty_metal_sheet'); L = (c @ W3)[..., None]; L = L / L.mean(); chip = smooth(.60, .86, redness(g) * smooth(.42, .72, noise(2048, 6, 3, 5)))[..., None]; stain = smooth(.25, .75, redness(q))[..., None]
    C = rgb(.34, .335, .30) * L ** .45 * (1 - .25 * stain) ; C = mix(C, C * rgb(.95, .74, .52), stain * .5); C = mix(C, rgb(.095, .046, .026) * L ** .3, chip * .9); skin('plate', C, add(n, gn, .6 * chip), .38 + .3 * qr + .3 * chip[..., 0], ao)
    c, n, ro, ao = asset('metal_grate_rusty', 1024); skin('tread', toned(c, (.088, .062, .046), .45), n, ro * .5 + .32, ao, 1.)

if want('stone'):
    S = 2048; c, n, ro, ao = asset('concrete_floor_damaged_01'); c2, n2, r2, a2 = asset('damaged_concrete_floor'); k = smooth(.42, .60, noise(S, 3, 51, 5))[..., None]
    cr = 1 - np.exp(-np.abs(noise(S, 3, 53, 5) - .5) / .0022) * smooth(.45, .6, noise(S, 5, 55, 3)); C = mix(toned(c, (.150, .128, .104), .75), toned(c2, (.105, .090, .074), .7), k) * (.35 + .65 * cr)[..., None]; oil = smooth(.66, .82, noise(S, 9, 57, 5)); C = C * (1 - .55 * oil)[..., None]
    skin('floor', C, mix(n, n2, k), mix(ro, r2, k[..., 0]) * .55 + .38 - oil * .22, mix(ao, a2, k[..., 0]), 1.)
    c, n, ro, ao = asset('worn_brick_floor'); skin('paver', toned(c, (.092, .062, .046), .6) * (1 - .2 * smooth(.45, .75, noise(S, 5, 59, 5)))[..., None], n, ro * .6 + .3, ao, 1.)
    c, n, ro, ao = asset('concrete_wall_008'); d, dn, dr, da = asset('dirty_concrete'); l = lin(load('concrete_layers/diff')) @ W3; l = np.clip(l / blur(l, 200), .5, 1.6); k = .5 * smooth(.40, .66, noise(S, 4, 61, 5))[..., None]; wet = runs(S, 26, 63, .3) ** 1.5
    C = mix(toned(c, (.215, .200, .170), .6), toned(d, (.195, .178, .150), .6), k) * (.55 + .45 * l)[..., None] * (1 - .42 * wet)[..., None]; skin('concrete', C, mix(n, dn, k), mix(ro, dr, k[..., 0]) * .6 + .36, mix(ao, da, k[..., 0]), 1.)
    c, n, ro, ao = asset('cliff_side'); c2, n2, r2, a2 = asset('rock_face_03'); k = smooth(.40, .62, noise(S, 3, 65, 5))[..., None]; skin('rock', mix(toned(c, (.255, .200, .148), .45), toned(c2, (.275, .222, .170), .5), k), mix(n, n2, k), mix(ro, r2, .5), mix(ao, a2, k[..., 0]), 1.)

if want('loose'):
    S = 2048; g, gn, gr, ga = asset('gravel_stones'); b, bn, br, ba = asset('burned_ground_01'); y, yn, yr, ya = asset('rocky_gravel'); m, mn, mr, ma = asset('red_laterite_soil_stones')
    C = mix(toned(g, (.098, .090, .084), .35), toned(y, (.075, .060, .052), .35), smooth(.42, .60, noise(S, 6, 71, 5))[..., None]); skin('clinker', C, add(gn, yn, .7), gr * .3 + .6, np.minimum(ga, mix(1, ya, .6)), 1.)
    C = mix(toned(m, (.150, .062, .036), .9), toned(y, (.120, .058, .034), .7), smooth(.40, .62, noise(S, 6, 73, 5))[..., None]); skin('ore', C, add(mn, yn, .8), .82 + 0 * gr, np.minimum(ma, mix(1, ya, .7)), 1.)

if want('soft'):
    c, n, ro, ao = asset('weathered_brown_planks'); skin('timber', toned(c, (.118, .085, .058), .6), n, ro * .5 + .45, ao, 1.)

if want('props'):
    ORDER = [l.split() for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'prep_kettle_props.txt')).read().split('\n') if l and l[0] != '#']; ORDER = [l[:2] for l in ORDER if 'bare' not in l[2:]]
    # Smoke and hands: how much of its colour each has kept, and how light it has gone. The drum is brought to a grey the world paints (its tint is the geometry's).
    KEPT = {'gas': (.45, .8), 'welder': (.45, .8), 'cabinet': (.35, .7), 'hammer': (.35, .55), 'press': (.6, .9), 'cart': (.6, .9), 'jug': (.7, .85), 'desk': (.8, 1.), 'oilcan': (.55, .8), 'crate': (.55, .7), 'box': (.5, .6), 'cask': (.6, .8), 'bucket': (.6, .7), 'crane': (.8, .8), 'stoolb': (.6, .9)}
    C, N = [], []
    for i, (name, a) in enumerate(ORDER):
        d, _, stem = a.partition('/'); f = sorted(glob.glob(f'{DL}/{d}/textures/{stem or "*"}_diff_1k.*') or glob.glob(f'{DL}/{d}/textures/*_diff_1k.*'))[0]; q = f.rsplit('_diff_1k', 1)[0]; pic = lambda k: glob.glob(f'{q}_{k}_1k.*') or glob.glob(f'{DL}/{d}/textures/*_{k}_1k.*')
        im = lambda g: np.asarray(Image.open(g[0]).convert('RGB').resize((512, 512), Image.LANCZOS), np.float32) / 255; c, n = lin(im(pic('diff'))), im(pic('nor_gl')); arm = im(pic('arm')) if pic('arm') else np.dstack([np.ones((512, 512)), im(pic('rough') or pic('roughness'))[..., 0], np.zeros((512, 512))]).astype(np.float32)
        L = (c @ W3)[..., None]
        if name == 'drum':
            sign = smooth(.18, .40, c[..., 1] / (c[..., 0] + 1e-3)) * (c[..., 0] > .12); red = np.clip(c[..., 0] / .30, 0, 1.6)[..., None]; chip = smooth(.5, .2, c[..., 0] / .30)[..., None]; c = mix(rgb(.42, .42, .42) * np.clip(red, .55, 1.25), rgb(.12, .062, .036), chip); c = np.where(sign[..., None] > .2, rgb(.40, .40, .40), c)
        else: k, g = KEPT.get(name, (.85, .95)); c = (L + (c - L) * k) * g
        dust = (np.clip(noise(512, 6, 40 + i, 5) - .42, 0, 1) * .9)[..., None]; c = mix(c, rgb(.15, .125, .10), dust) * mix(1, arm[..., :1], .8); C.append(c.astype(np.float32)); N.append(np.dstack([n[..., 0], n[..., 1], np.clip(arm[..., 1] * .8 + .18, 0, 1)]))
    while len(C) < 24: C.append(np.full((512, 512, 3), .1, np.float32)); N.append(np.full((512, 512, 3), .5, np.float32))
    sheet = lambda T: np.vstack([np.hstack(T[r * 8:r * 8 + 8]) for r in range(3)]); save(srgb(np.clip(sheet(C), .008, .86)), 'props_c', 82, 1); save(sheet(N), 'props_n', 84, 1)
