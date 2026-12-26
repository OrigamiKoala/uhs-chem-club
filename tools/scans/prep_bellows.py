"""Pack Bellows' CC0 photographs and scans (Poly Haven, ambientCG) into public/textures/bellows/real/.

  python3 -I tools/scans/prep_bellows.py <download dir> <out dir> [part ...]
      parts: tread paint dark clad rivet casing concrete soft bare frost deck props (default: all; `deck` reads <download dir>/plan.json)

Downloads are one folder an asset (Poly Haven: diff, nor, arm, disp .jpg at 2K; ambientCG: Color, NormalGL, Roughness, Displacement .jpg at 2K).
The assets and their authors are listed in public/textures/bellows/LICENSE.md. The sky and the cloud are prep_bellows_sky.py's.

<skin>_c, _n  a surface (bellows/skin.js). _c colour with the shade of its own cavities in it; _n: R, G the normal (OpenGL), B the roughness.
deck          the whole works from above (bellows/skin.js DECK_MAP): R dirt and stains, G paint left of the marked walkways, B bright wear.
props_c, _n   the scanned props' pictures in one 5 x 5 sheet, in the order of prep_bellows_props.mjs (each its folder's 1K glTF maps).
"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage
DL, OUT, PARTS = sys.argv[1], sys.argv[2], sys.argv[3:]
os.makedirs(f'{OUT}/small', exist_ok=True)
Image.MAX_IMAGE_PIXELS = None
W3 = np.array([.2126, .7152, .0722], np.float32)
want = lambda p: not PARTS or p in PARTS
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype(np.float32)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055).astype(np.float32)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)).astype(np.float32)
mix = lambda a, b, t: a + (b - a) * t
blur = lambda a, s: ndimage.gaussian_filter(a, s, mode='wrap')
F = np.float32
# What each is kept at (a two-metre tile at 1024 is 500 pixels a metre). small/ is half of it, for a phone.
KEEP = {'clad_c': 2048, 'rivet_c': 2048, 'casing_c': 2048, 'deck': 3072, 'props_c': 2048, 'props_n': 2048}


def load(p, size=None, mode='RGB'):
    im = Image.open(f'{DL}/{p}')
    if mode == 'L' and im.mode.startswith('I'): im = Image.fromarray((np.asarray(im) / 257).astype(np.uint8))
    im = im.convert(mode)
    if size and im.size != (size, size): im = im.resize((size, size), Image.LANCZOS)
    return np.asarray(im, F) / 255


def save(a, name, q, sub=0):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); full = KEEP.get(name, 1024)
    fit = lambda w: im if im.width <= w else im.resize((w, im.height * w // im.width), Image.LANCZOS)
    o = dict(optimize=True, progressive=True, subsampling=sub); fit(full).save(f'{OUT}/{name}.jpg', quality=q, **o); fit(full // 2).save(f'{OUT}/small/{name}.jpg', quality=q, **o)
    print(name, fit(full).size, os.path.getsize(f'{OUT}/{name}.jpg') // 1024, 'KB', flush=True)


def noise(size, cells, seed, octaves=4, gain=.5):
    """Smooth noise that tiles, mean 0.5. `cells` may be (down, across)."""
    r = np.random.default_rng(seed); out = np.zeros((size, size), F); a = 1.; t = 0.; cy, cx = cells if isinstance(cells, tuple) else (cells, cells)
    for _ in range(octaves):
        g = np.pad(r.random((cy, cx)).astype(F), 3, mode='wrap')
        z = ndimage.zoom(g, (size / cy, size / cx), order=3, mode='grid-wrap', grid_mode=True)
        out += a * z[round(3 * size / cy):][:size, round(3 * size / cx):][:, :size]; t += a; a *= gain; cy *= 2; cx *= 2
        if max(cx, cy) > size // 2: break
    return out / t


def stretch(a, lo=1, hi=99):
    p, q = np.percentile(a[::4, ::4], [lo, hi]); return np.clip((a - p) / (q - p), 0, 1)


def normal_of(h, metres):
    px = metres / h.shape[1]; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px); dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px)
    n = np.dstack([-dx, dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); return (n[..., :2] * .5 + .5).astype(F)


def skin(name, C, n, rough, ao=None, kao=.7, q=80, qn=84):
    if ao is not None: C = C * mix(1, ao, kao)[..., None]
    m = srgb(C.mean((0, 1))); print(name, 'mean 0x' + ''.join(f'{int(v * 255 + .5):02x}' for v in m), 'rough', round(float(rough.mean()), 2))
    save(srgb(np.clip(C, .006, .86)), name + '_c', q, 1); save(np.dstack([n[..., 0], n[..., 1], rough]), name + '_n', qn, 1)


def asset(a, size=2048):
    if os.path.exists(f'{DL}/{a}/Color.jpg'): return lin(load(f'{a}/Color.jpg', size)), load(f'{a}/NormalGL.jpg', size)[..., :2], load(f'{a}/Roughness.jpg', size, 'L'), np.ones((size, size), F)
    c, n, m = lin(load(f'{a}/diff.jpg', size)), load(f'{a}/nor.jpg', size), load(f'{a}/arm.jpg', size); return c, n[..., :2], m[..., 1], m[..., 0]


def to_mean(c, mean, sat=1.):
    L = (c @ W3)[..., None]; c = L + (c - L) * sat; return c * (np.array(mean, F) / c.mean((0, 1)))


def cover(a, metres, M, S):
    """A photo `metres` wide laid across a tile M wide, S pixels: a whole number of times."""
    k = max(1, round(M / metres)); s = -(-S // k); ch = a if a.ndim == 3 else a[..., None]
    b = np.dstack([np.asarray(Image.fromarray(ch[..., i]).resize((s, s), Image.BICUBIC)) for i in range(ch.shape[2])]); b = np.tile(b, (k, k, 1))[:S, :S]; return b if a.ndim == 3 else b[..., 0]


def runs(S, cols, seed, length=.22, octaves=3):
    """Water down a sheet: noise drawn out along y."""
    return stretch(ndimage.gaussian_filter1d(noise(S, cols, seed, octaves, .7), S * length / 3, axis=0, mode='wrap'), 2, 98)


red = lambda c: np.clip((c[..., 0] - c[..., 2]) / (c[..., 0] + 1e-3), 0, 1)
RUST = (.120, .052, .024)

def weather(C, n, ro, M, S, weak, seed, dirt=.4, run=1., rusty=1.):
    """Age a painted sheet: `weak` (0..1) is where its paint fails first. Rust there, brown water below it, soot and rain over all."""
    m02 = asset('rusty_metal_02', 1024)[0]; rc, rn, _, _ = asset('rust_coarse_01', 2048); m4c, m4n, _, _ = asset('rusty_metal_04', 2048)
    freckle, patch = cover(red(m02), 1.1, M, S), cover(red(m4c), 2., M, S)
    r1, r2 = runs(S, max(8, int(M * 9)), seed, .25), runs(S, max(20, int(M * 28)), seed + 1, .10)
    rust = smooth(.36, .64, (weak * (.35 + .9 * freckle) + .14 * patch * smooth(.55, .78, noise(S, 7, seed + 2, 3))) * rusty)
    px = S / M; down = ndimage.gaussian_filter1d(np.roll(rust, int(.10 * px), 0), .16 * px, axis=0, mode='wrap')
    stain = np.clip(blur(rust, .012 * px) * .9 + down * 2.2 * (.3 + r2), 0, 1)
    d = np.clip(dirt * (.55 * smooth(.62, 1., r1) * run + .34 * noise(S, 3, seed + 3, 6) + .55 * smooth(.78, 1, r2) * run), 0, .8)
    C = C * (1 - d[..., None] * np.array([.50, .52, .55], F)); C = mix(C, C * np.array([.80, .50, .30], F), np.clip(stain * .9, 0, .85)[..., None])
    C = mix(C, cover(to_mean(rc, RUST, .95), 2., M, S) * (.7 + .7 * freckle)[..., None], rust[..., None])
    n = n + (cover(rn, 2., M, S) - .5) * (.7 * rust[..., None]) + (cover(m4n, 2., M, S) - .5) * .18
    return C.astype(F), n.astype(F), np.clip(ro + .22 * d + .34 * rust, .05, 1).astype(F)


if want('tread'):
    # Five-bar plate, zinc grey, its bars rubbed bright. 0.6 m.
    c, n, ro, ao = asset('DiamondPlate001', 1024); h = load('DiamondPlate001/Displacement.jpg', 1024, 'L'); top = smooth(.45, .8, stretch(h))
    c = to_mean(c, (.205, .212, .218), .35); g = noise(1024, 6, 3, 5); c = c * (.82 + .36 * g)[..., None] * (1 + .35 * top)[..., None]
    skin('tread', c, n, np.clip(.62 - .22 * top + .25 * (g - .5), .2, 1), np.clip(1 - np.clip(blur(h, 8) - h, 0, None) * 2.2, .55, 1))
    # The floors under cover: the same kind of plate, dark with oil and boots.
    c, n, ro, ao = asset('metal_plate', 1024); skin('floor', to_mean(c, (.098, .100, .102), .18) * (.75 + .5 * noise(1024, 5, 9, 5))[..., None], n, ro * .5 + .28, ao)

if want('paint'):
    # Pale marine paint on plate, chipped and bleeding rust. 2.4 m.
    S, M = 2048, 2.4; p, pn, pr, _ = asset('PaintedMetal004', S); g, gn, gr, _ = asset('green_metal_rust', S); b, bn, _, _ = asset('blue_metal_plate', S)
    chip = smooth(.35, .7, 1 - red(p)) * smooth(.50, .66, noise(S, 5, 41, 4)); L = (g @ W3); L = L / blur(L, 60); pock = smooth(.25, .6, red(g))
    C = np.array([.415, .440, .455], F) * (np.clip(L, .7, 1.3) ** .6)[..., None] * (.93 + .14 * noise(S, 4, 43, 4))[..., None]
    n = .5 + (gn - .5) * .9 + (pn - .5) * .5
    C, n, ro = weather(C, n, gr * .55 + .22, M, S, np.clip(.62 * chip + .66 * pock + .2 * smooth(.6, .9, noise(S, 9, 47, 5)), 0, 1), 51, .42)
    skin('paint', C, n, ro)

if want('dark'):
    # Structural steel in blue-black paint, rusting through. 2 m.
    S, M = 2048, 2.; b, bn, br, ba = asset('blue_metal_plate', S); L = (b @ W3); L = L / blur(L, 50); f = red(asset('rusty_metal_05', S)[0]); gn = asset('green_metal_rust', S)[1]
    C = np.array([.074, .086, .099], F) * (np.clip(L, .5, 1.7) ** .5)[..., None] * (.8 + .4 * noise(S, 5, 61, 5))[..., None]
    C, n, ro = weather(C, .5 + (gn - .5) * .8, br * .45 + .33, M, S, np.clip(.75 * smooth(.50, .80, noise(S, 6, 63, 5)) * (.4 + f) + .35 * smooth(.5, .9, noise(S, (3, 40), 65, 3)), 0, 1), 67, .25)
    skin('dark', C, n, ro)


def plates(S, M, wx, wy, stagger, seed):
    """Plates wx by wy laid in courses: distance to the nearest upright seam and course seam (signed), and each plate's own number."""
    y, x = np.mgrid[0:S, 0:S].astype(F) * (M / S); row = np.floor(y / wy); xs = np.mod(x + row * stagger, M); col = np.floor(xs / wx)
    dx = xs - (col + .5) * wx; dx = np.where(dx > 0, dx - wx / 2, dx + wx / 2); dy = y - (row + .5) * wy; dy = np.where(dy > 0, dy - wy / 2, dy + wy / 2)
    r = np.random.default_rng(seed); k = r.random((int(M / wy) + 1, int(M / wx) + 1)).astype(F); return x, y, dx, dy, k[row.astype(int), col.astype(int)], xs


if want('clad'):
    # White-painted welded plate: the sphere, its skirt, the gondola, the vessels. Plates 2.5 x 1.25 m, ground welds. 5 m.
    S, M = 4096, 5.; x, y, dx, dy, k, _ = plates(S, M, 2.5, 1.25, 1.25, 5); g, gn, gr, _ = asset('green_metal_rust', 2048); L = (g @ W3); L = cover(L / blur(L, 60), 2.5, M, S)
    bead = lambda d: smooth(.011, .002, np.abs(d)) * .0022; wob = 1 + .5 * np.sin((x + y) * 2 * np.pi / .02)
    h = (bead(dx) + bead(dy)) * wob + (noise(S, 6, 71, 4) - .5) * .012 + np.exp(-np.abs(dy) / .12) * -.0016 + np.exp(-np.abs(dx) / .12) * -.0016
    C = np.array([.60, .62, .62], F) * (.94 + .12 * k)[..., None] * (np.clip(L, .75, 1.25) ** .5)[..., None]
    seam = np.exp(-np.abs(dy) / .016) + .8 * np.exp(-np.abs(dx) / .016)
    weak = .62 * seam * smooth(.45, .75, noise(S, 10, 73, 4)) + .5 * np.where(dy > 0, np.exp(-dy / .10), 0) * smooth(.55, .85, noise(S, 14, 75, 4)) + .45 * smooth(.74, .93, noise(S, 16, 77, 5))
    C, n, ro = weather(C, normal_of(blur(h, .8), M), .36 + .1 * k, M, S, np.clip(weak, 0, 1), 81, .50, 1.)
    skin('clad', C * (1 - .28 * np.clip(seam, 0, 1))[..., None], n, ro)

if want('rivet'):
    # Riveted, lapped plate in old grey-green paint: the gasholder and the Compressor. Plates 2 x 1 m, a double row of rivets at every lap. 4 m.
    S, M = 4096, 4.; x, y, dx, dy, k, xs = plates(S, M, 2., 1., 1., 15); g, gn, gr, _ = asset('green_metal_rust', 2048); L = (g @ W3); L = cover(L / blur(L, 60), 2., M, S)
    lap = np.where(dy > 0, .0, .0035) * (np.abs(dy) < .5) + np.where(dx > 0, 0, .003)
    P = .0625; riv = np.zeros((S, S), F)
    for off, sh in ((.028, 0), (.075, .5)):
        for d, a in ((dy + off, x), (dx + off, y)):
            q = np.mod(a / P + sh, 1.) - .5; r = np.hypot(q * P, d); riv = np.maximum(riv, np.sqrt(np.clip(1 - (r / .0125) ** 2, 0, 1)))
    h = np.where(np.abs(dy) < .0025, -.002, 0) + np.where((dy < 0) & (dy > -.10), .004, 0) + np.where((dx < 0) & (dx > -.10), .003, 0) + riv * .007 + (noise(S, 7, 83, 4) - .5) * .012 + (noise(S, 34, 84, 3) - .5) * .0016
    C = np.array([.255, .285, .290], F) * (.88 + .24 * k)[..., None] * (np.clip(L, .7, 1.3) ** .6)[..., None]
    edge = np.exp(-np.abs(dy) / .014) + np.exp(-np.abs(dx) / .014)
    ring = np.clip(blur(riv, 5) * 1.8 - riv, 0, 1)
    weak = .55 * edge * smooth(.35, .7, noise(S, 9, 85, 4)) + .42 * ring * smooth(.45, .8, noise(S, 13, 87, 4)) + .50 * smooth(.70, .92, noise(S, 13, 89, 5)) + .3 * np.where(dy > 0, np.exp(-dy / .14), 0) * smooth(.4, .8, noise(S, (4, 60), 90, 3))
    C, n, ro = weather(C, normal_of(blur(h, .9), M), .42 + .1 * k, M, S, np.clip(weak, 0, 1), 91, .42)
    skin('rivet', C * (1 - .45 * np.clip(edge * .6 + ring * .5, 0, 1))[..., None] * (1 + .12 * riv)[..., None], n, ro)

if want('casing'):
    # Trapezoidal sheet round the cold box: mill-finish aluminium gone dull. Ribs every 0.25 m, laps every metre, rows of 3 m, screws. 6 m.
    S, M = 4096, 6.; y, x = np.mgrid[0:S, 0:S].astype(F) * (M / S); f = np.mod(x, .25); rib = smooth(0, .018, np.minimum(f, .075 - f)); r = np.random.default_rng(25)
    lx, ly = np.mod(x, 1.) - .082, np.mod(y, 3.); tone = r.random((2, 6)).astype(F)[(y // 3).astype(int), (x // 1).astype(int)]
    sx, sy = np.mod(x, .25) - .16, np.mod(y + .07, 1.5) - .75; ds = np.hypot(sx, sy); w, wn, wr, _ = asset('Metal032', 2048); L = (w @ W3); L = cover(L / blur(L, 200), 2., M, S)
    h = rib * .036 + (noise(S, 9, 93, 4) - .5) * .010 + (noise(S, 40, 94, 3) - .5) * .0022 + (lx < 0) * .0011 - smooth(0, .004, ly) * .0011 + smooth(.0095, .0075, ds) * .005
    spangle = noise(S, 90, 95, 3)
    C = np.array([.50, .515, .525], F) * (.86 + .22 * tone)[..., None] * L[..., None] * (.92 + .16 * spangle)[..., None]
    corner = np.exp(-np.minimum(np.abs(f - .080), np.abs(f - .246)) / .007); lap = np.exp(-ly / .06) + .5 * np.exp(-(3 - ly) / .12)
    hole = np.exp(-np.abs(sx) / .009) * np.where(sy > 0, np.exp(-sy / .25), 0)
    C, n, ro = weather(C, normal_of(blur(h, .8), M), .34 + .22 * spangle, M, S, np.clip(.30 * lap * noise(S, 30, 97, 3) + .42 * hole * smooth(.45, .8, noise(S, 26, 99, 2)), 0, 1), 101, .52)
    skin('casing', C * (1 - .30 * corner)[..., None] * (1 - .5 * (np.abs(lx) < .003))[..., None] * (1 - .5 * (ly < .004))[..., None], n, ro)

if want('concrete'):
    c, n, ro, ao = asset('concrete_wall_008'); d, dn, _, _ = asset('concrete_wall_006'); L = (d @ W3); L = np.clip(L / blur(L, 220), .45, 1.5)
    r = runs(2048, 24, 111, .4); C = to_mean(c, (.335, .335, .320), .45) * (.55 + .45 * L)[..., None] * (1 - .38 * smooth(.5, 1, r))[..., None]
    skin('concrete', C, n * .8 + dn * .2, ro * .9 + .08, ao, 1.)

if want('soft'):
    # Aluminised balloon cloth: taped seams across the gore every 1.33 m, puckered along them, quilted by its own weight, grey with weather. 4 m; u runs along the gore.
    S, M = 4096, 4.; y, x = np.mgrid[0:S, 0:S].astype(F) * (M / S); w = cover(load('Fabric030/Displacement.jpg', 2048, 'L'), .5, M, S); wc = asset('Fabric030', 2048)[0] @ W3; wc = cover(wc / wc.mean(), .5, M, S)
    d = np.mod(x + .665, M / 3) - .665; near = np.exp(-np.abs(d) / .13); tape = smooth(.021, .018, np.abs(d)); r = np.random.default_rng(31)
    puck = noise(S, (110, 6), 121, 2) - .5; wr = noise(S, (3, 7), 123, 3, .45) - .5; fold = blur(1 - np.abs(noise(S, (4, 9), 125, 2) * 2 - 1), 22)
    h = blur(puck, 5) * near * .016 + wr * .055 + fold ** 5 * .022 + tape * .0009 + (w - .5) * .0005
    f, _, _, _ = asset('rusty_metal_02', 1024); st = runs(S, 26, 127, .3); scuff = smooth(.60, .85, noise(S, 14, 129, 6)); cell = r.random(3).astype(F)[np.clip(((x + .665) % M / (M / 3)).astype(int), 0, 2)]
    C = np.array([.355, .365, .372], F) * (.92 + .16 * cell)[..., None] * (.75 + .25 * np.clip(wc, .3, 1.7))[..., None] * (1 + .10 * tape)[..., None]
    grime = np.clip(.24 * smooth(.6, 1., st) + .22 * noise(S, 4, 131, 6) + .25 * near * noise(S, 40, 133, 3), 0, 1); C = C * (1 - grime[..., None] * np.array([.52, .54, .58], F)) * (1 - .10 * scuff)[..., None] * (1 - .35 * (np.abs(np.abs(d) - .021) < .0022))[..., None]
    skin('bag', C, normal_of(blur(h, .8), M), np.clip(.50 + .25 * grime + .15 * scuff - .06 * tape, 0, 1))
    c, n, ro, ao = asset('Fabric030', 1024); S = 1024; g = noise(S, 5, 135, 5); skin('canvas', to_mean(c, (.40, .375, .315), .3) * (.92 + .16 * g)[..., None], .5 + (n - .5) * 1.0, np.full((S, S), .93, F))
    c, n, ro, ao = asset('rubberized_track', 1024); skin('rubber', to_mean(c, (.030, .029, .028), .2), n, ro, ao, .6)

if want('bare'):
    # Bare turned metal, colour neutral (the material's tint makes it steel, brass or copper): fine lathe lines, oil, finger-dulled. 0.8 m.
    S = 1024; c, n, ro, ao = asset('Metal032', S); g = noise(S, 6, 141, 5); line = noise(S, (256, 3), 143, 2) - .5; p = asset('PaintedMetal004', S)[0]; scr = smooth(.4, .8, 1 - red(p)) * .4
    L = (c @ W3); C = np.repeat((np.clip(L / L.mean(), .5, 1.5) * .62 * (.80 + .34 * g) * (1 + .15 * line))[..., None], 3, 2) * (1 - .16 * smooth(.5, .9, noise(S, 9, 145, 5)))[..., None]
    skin('bare', C.astype(F), .5 + (n - .5) * .6 + np.dstack([line * 0, line * .05]).astype(F), np.clip(.20 + .32 * g + .2 * scr + .15 * line, .06, 1).astype(F))
    # Aluminium sheet round the lagged lines: bands every 0.5 m, dented. 2 m, u along the pipe.
    S = 2048; M = 2.; y, x = np.mgrid[0:S, 0:S].astype(F) * (M / S); d = np.mod(x, .5) - .25; w, wn, _, _ = asset('Metal032', S); L = (w @ W3); L = L / L.mean()
    h = smooth(.012, .010, np.abs(d)) * .0016 + (noise(S, 22, 151, 4) - .5) * .008 + (d > 0) * .0008; band = np.exp(-np.abs(np.abs(d) - .012) / .004)
    C = np.array([.56, .575, .585], F) * (L * (.8 + .4 * noise(S, 6, 153, 5)))[..., None] * (1 - .45 * band)[..., None]; C, n, ro = weather(C, normal_of(blur(h, 1), M), .30 + .2 * noise(S, 20, 155, 4), M, S, .3 * band * noise(S, 20, 157, 3), 159, .4, .8, .8)
    skin('lag', C, n, ro)

if want('frost'):
    S, M = 1024, .8; c, n, ro, ao = asset('snow_02', S); f = np.maximum.reduce([1 - np.abs(noise(S, k, 161 + k, 4) * 2 - 1) for k in (9, 21)]); h = noise(S, 60, 165, 3) * .004 + f ** 5 * .004 + noise(S, 12, 167, 4) * .010
    skin('frost', (np.array([.72, .77, .82], F) * (.82 + .3 * noise(S, 8, 169, 5))[..., None]).astype(F), normal_of(blur(h, .8), M), np.clip(.55 + .3 * noise(S, 30, 171, 3), 0, 1))

if want('deck'):
    # The works from above, x west to east, z north to south, DECK_M across about DECK_C: what lies on the plate and what is painted on it.
    P = json.load(open(f'{DL}/plan.json')); S = 4096; M = P['m']; px = S / M; cx, cz = P['c']; r = np.random.default_rng(77)
    X = lambda x: (x - cx + M / 2) * px; Z = lambda z: (z - cz + M / 2) * px
    from PIL import ImageDraw
    def layer(draw, k=2):
        im = Image.new('L', (S * k, S * k)); draw(ImageDraw.Draw(im), k); return np.asarray(im.resize((S, S), Image.LANCZOS), F) / 255
    rect = lambda d, k, a, b, c, e, v=255: d.rectangle((X(a) * k, Z(c) * k, X(b) * k, Z(e) * k), fill=v)
    n1, n2, n3 = noise(S, 40, 1, 6, .55), noise(S, 160, 2, 5, .6), noise(S, 640, 3, 2)
    dirt = .30 * n1 + .25 * smooth(.5, .8, n1) + .18 * smooth(.45, .8, n2)
    wear = np.zeros((S, S), F); wall = np.zeros((S, S), F)
    def lines(d, k):
        for a, b in P['worn']: d.line((X(a[0]) * k, Z(a[1]) * k, X(b[0]) * k, Z(b[1]) * k), fill=255, width=int(1.3 * px * k))
    wear = blur(layer(lines, 1), .45 * px) * smooth(.25, .65, n2 * .6 + n1 * .4) * 1.15
    solid = layer(lambda d, k: [rect(d, k, *q) for q in P['solid']] + [d.ellipse((X(a - c) * k, Z(b - c) * k, X(a + c) * k, Z(b + c) * k), fill=255) for a, b, c in P['round']], 1)
    foot = np.clip(np.maximum(blur(solid, .55 * px), blur(solid, .14 * px)) * 1.7, 0, 1)
    open_ = layer(lambda d, k: [rect(d, k, *q) for q in P['open']], 1); rim = np.clip((1 - blur(open_, .35 * px)) * 2 * open_, 0, 1)
    # Plate seams: sheets 6 x 2 m, a welded joint dark with dirt, some lifted and patched.
    y, x = np.mgrid[0:S, 0:S].astype(F) / px; sx, sz = np.abs(np.mod(x + np.floor(y / 2) * 3 + 1.5, 6.) - 3), np.abs(np.mod(y, 2.) - 1); seam = np.maximum(smooth(2.93, 2.985, sx), smooth(.93, .985, sz)); tone = r.random((200, 200)).astype(F)[(y // 2).astype(int) % 200, ((x + np.floor(y / 2) * 3 + 1.5) // 6).astype(int) % 200]
    # Oil under what stands and drips, rings where drums stood, rust tears from the rails' feet.
    def spots(d, k):
        q = np.random.default_rng(5)
        for a, b, c, e in P['open']:
            for _ in range(int((b - a) * (e - c) / 26) + 1):
                u, v, w = q.uniform(a, b), q.uniform(c, e), q.uniform(.08, .5) ** 1.3
                for _ in range(7): j = q.normal(0, w * .7, 2); s = w * q.uniform(.2, .8); d.ellipse((X(u + j[0] - s) * k, Z(v + j[1] - s) * k, X(u + j[0] + s) * k, Z(v + j[1] + s) * k), fill=int(q.uniform(110, 255)))
            for _ in range(int((b - a) * (e - c) / 90)):
                u, v = q.uniform(a + 1, b - 1), q.uniform(c + 1, e - 1); d.arc((X(u - .29) * k, Z(v - .29) * k, X(u + .29) * k, Z(v + .29) * k), q.uniform(0, 200), q.uniform(220, 400), fill=190, width=max(2, int(.03 * px * k)))
    oil = blur(layer(spots, 1), 1.4) * smooth(.30, .6, n2)
    d_ = np.clip(dirt + .36 * foot + .30 * rim * (.5 + n2) + .55 * oil + .35 * seam + .16 * (tone - .5) - .28 * wear, 0, 1)
    # Paint: a white line each side of the walkways, the pad's rings, all scuffed through where they are walked on.
    def paint(d, k):
        w = max(1, int(.10 * px * k))
        for q in P['lines']: d.line([(X(a) * k, Z(b) * k) for a, b in q], fill=255, width=w)
        a, b, R = P['pad']
        for rad, ww in ((R - .55, .34), (R * .62, .20)): d.ellipse((X(a - rad) * k, Z(b - rad) * k, X(a + rad) * k, Z(b + rad) * k), outline=255, width=int(ww * px * k))
        for ang in range(0, 360, 45):
            c, s = np.cos(np.radians(ang + 22.5)), np.sin(np.radians(ang + 22.5)); d.line((X(a + c * R * .72) * k, Z(b + s * R * .72) * k, X(a + c * R * .86) * k, Z(b + s * R * .86) * k), fill=255, width=int(.24 * px * k))
        d.polygon([(X(a + u) * k, Z(b + v) * k) for u, v in ((0, -3.1), (1.45, .6), (0, -.35), (-1.45, .6))], fill=255)
    pt = layer(paint, 2) * np.clip(1.25 - smooth(.42, .72, n2 * .55 + n3 * .45) * .95 - .55 * wear - .3 * oil, 0, 1)
    save(np.dstack([d_, pt, np.clip(wear + .12 * n3, 0, 1)]), 'deck', 82, 0)

if want('props'):
    ORDER = json.load(open(f'{DL}/props.json')); NN = 5
    KEPT = {'metal_tool_chest': .75, 'tool_cart': .7, 'hand_truck': .8, 'korean_fire_extinguisher_01': .9, 'lifebuoy': .9, 'wooden_crate_02': .7}; C, NR = [], []
    for i, (d, stem) in enumerate(ORDER):
        q = f'{DL}/{d}/textures/{stem}'; c, n, m = lin(load(f'{d}/textures/{stem}_diff_1k.jpg', 1024)), load(f'{d}/textures/{stem}_nor_gl_1k.jpg', 1024), load(f'{d}/textures/{stem}_arm_1k.jpg', 1024)
        L = (c @ W3)[..., None]; c = (L + (c - L) * KEPT.get(d, .9)) * mix(1, m[..., :1], .8); s = 512
        f = lambda a: np.dstack([np.asarray(Image.fromarray(a[..., k].astype(F)).resize((s, s), Image.LANCZOS)) for k in range(3)])
        C.append(f(c)); NR.append(f(np.dstack([n[..., 0], n[..., 1], np.clip(m[..., 1] * .85 + .12, 0, 1)])))
    while len(C) < NN * NN: C.append(np.full((s, s, 3), .2, F)); NR.append(np.full((s, s, 3), .5, F))
    sheet = lambda T: np.vstack([np.hstack(T[r * NN:r * NN + NN]) for r in range(NN)])
    save(srgb(np.clip(sheet(C), .006, .86)), 'props_c', 82, 1); save(sheet(NR), 'props_n', 84, 1)
