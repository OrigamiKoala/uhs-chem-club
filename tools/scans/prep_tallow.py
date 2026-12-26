"""Pack Tallow's CC0 photographs and scans (Poly Haven) into public/textures/tallow/real/.

  python3 -I tools/scans/prep_tallow.py <download dir> <out dir> [part ...]      parts: sky crust grain wall steel metal stone soft props (default: all)

Downloads are one folder an asset, holding diff.jpg, nor.jpg (OpenGL), arm.jpg, disp.jpg at 2K (skies: <asset>_4k.hdr). The assets and
their authors are listed in public/textures/tallow/LICENSE.md.

sky.jpg       the upper half of the photographed sky, 4096 x 1024, row 0 the zenith. Stored as sqrt(L / 6) so the bright cloud round the
              sun survives in 8 bits; tallow/atmosphere.js squares it back. The sun's own disc is taken out (the sun light stands for it).
crust_c, _n   the pan. _c colour; _n: R, G the normal's x and y (OpenGL), B the height 0..1.
<skin>_c, _n  a surface (tallow/skin.js). _c colour with the shade of its own cavities in it; _n: R, G the normal, B the roughness.
props_c, _n   the sixteen scanned props' pictures in one 4 x 4 sheet, in the order of prep_tallow_props.mjs (each its folder's 1K glTF maps).
"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree
DL, OUT, PARTS = sys.argv[1], sys.argv[2], sys.argv[3:]
os.makedirs(OUT, exist_ok=True)
Image.MAX_IMAGE_PIXELS = None
W3 = np.array([.2126, .7152, .0722], np.float32)
want = lambda p: not PARTS or p in PARTS
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype(np.float32)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055).astype(np.float32)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t


def load(p, size=None, mode='RGB'):
    im = Image.open(f'{DL}/{p}')
    if mode == 'L' and im.mode.startswith('I'): im = Image.fromarray((np.asarray(im) / 257).astype(np.uint8))
    im = im.convert(mode)
    if size and im.size != (size, size): im = im.resize((size, size), Image.LANCZOS)
    return np.asarray(im, np.float32) / 255


# What each is kept at. A two-metre tile at 1024 is 500 pixels a metre, all a 1080 line screen shows of a wall two metres off; the pan (9 m), the
# cladding (6 m), the hall floors (4.5 m) and the props' sheet need 2048. Everything together is about 300 MB on the GPU, and 80 at the small size.
KEEP = {'sky': 4096, 'crust_c': 2048, 'crust_n': 2048, 'wall_c': 2048, 'floor_c': 2048, 'props_c': 2048, 'props_n': 2048}


def save(a, name, q, sub=0):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); os.makedirs(f'{OUT}/small', exist_ok=True)
    fit = lambda w: im if im.width <= w else im.resize((w, im.height * w // im.width), Image.LANCZOS)
    full = KEEP.get(name, 1024); opts = dict(optimize=True, progressive=True, subsampling=sub)
    fit(full).save(f'{OUT}/{name}.jpg', quality=q, **opts)
    # small/: half of that, for a phone.
    fit(full // 2).save(f'{OUT}/small/{name}.jpg', quality=q, **opts)
    print(name, a.shape[1], 'x', a.shape[0], os.path.getsize(f'{OUT}/{name}.jpg') // 1024, 'KB', flush=True)


def tiled(a, n, size):
    """A photo laid n times across a square of `size` pixels."""
    s = size // n
    b = np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((s, s), Image.LANCZOS), np.float32) / 255
    return np.tile(b, (n, n) + (1,) * (b.ndim - 2))


def noise(size, cells, seed, octaves=4, gain=.5):
    """Smooth noise that tiles, mean 0.5."""
    r = np.random.default_rng(seed); out = np.zeros((size, size), np.float32); a = 1.; t = 0.
    for _ in range(octaves):
        g = r.random((cells, cells)).astype(np.float32)
        out += a * ndimage.zoom(np.pad(g, 3, mode='wrap'), size / cells, order=3, mode='grid-wrap', grid_mode=True)[round(3 * size / cells):][:size, round(3 * size / cells):][:, :size]
        t += a; a *= gain; cells *= 2
        if cells > size // 2: break
    return out / t


def stretch(a, lo=1, hi=99):
    p, q = np.percentile(a, [lo, hi]); return np.clip((a - p) / (q - p), 0, 1)


def normal_of(h, metres):
    """OpenGL tangent normal of a height in metres over a tile `metres` wide."""
    px = metres / h.shape[1]
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px); dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px)
    n = np.dstack([-dx, dy, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True)


blur = lambda a, s: ndimage.gaussian_filter(a, s, mode='wrap')


def read_hdr(p):
    b = open(p, 'rb').read()
    i = b.index(b'\n\n') + 2; j = b.index(b'\n', i)
    H, W = int(b[i:j].split()[1]), int(b[i:j].split()[3])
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
    return out[..., :3] * np.exp2(out[..., 3].astype(np.float32) - 136)[..., None]


if want('sky'):
    a = read_hdr(f'{DL}/kloofendal_38d_partly_cloudy_puresky/kloofendal_38d_partly_cloudy_puresky_4k.hdr')[:1024]
    # Brought to where Tallow's exposure has the horizon a little under white.
    a = a * (.80 / (a[1000:1015] @ W3).mean())
    save(np.sqrt(np.clip(a / 6, 0, 1)), 'sky', 88)

CRUST_M = 9.0          # metres one crust tile covers (terrain.js CRUST_TILE)
CRUST_H = 0.075        # metres the height channel spans (terrain.js CRUST_RELIEF)
if want('crust'):
    S = 2048; px = CRUST_M / S
    r = np.random.default_rng(11)
    # Plates: jittered points of uneven spacing; the borders bow (a warp) and are ragged (a finer one).
    n = 7; g = np.stack(np.meshgrid(np.arange(n), np.arange(n)), -1).reshape(-1, 2) + .5 + (r.random((n * n, 2)) - .5) * .95
    g = g[r.random(len(g)) > .16] / n * CRUST_M
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) * px
    warp = lambda c, s, a: np.stack([noise(S, c, s) - .5, noise(S, c, s + 1) - .5], -1) * a
    P = np.stack([xx, yy], -1) + warp(6, 21, 1.5) + warp(26, 31, .34) + warp(120, 41, .085)

    def borders(P, pts, size):
        """Distance to the nearest border between plates, the plate, its neighbour, and the way along the border."""
        t = np.concatenate([pts + np.array([i, j]) * size for i in (-1, 0, 1) for j in (-1, 0, 1)]); ids = np.tile(np.arange(len(pts)), 9)
        d, k = cKDTree(t).query(P.reshape(-1, 2), k=2, workers=-1)
        p1, p2 = t[k[:, 0]], t[k[:, 1]]; sep = np.linalg.norm(p2 - p1, axis=1)
        return [q.reshape(S, S) for q in ((d[:, 1] ** 2 - d[:, 0] ** 2) / (2 * sep), ids[k[:, 0]], ids[k[:, 1]])]

    b, i1, i2 = borders(P, g, CRUST_M)
    lo, hi = np.minimum(i1, i2), np.maximum(i1, i2)
    h2 = lambda a, c, s: np.modf(np.abs(np.sin(a * 12.9898 + c * 78.233 + s) * 43758.5453))[0].astype(np.float32)
    strong = h2(lo, hi, 1.)                       # how hard this pair of plates has pushed together
    over = np.where((i1 == lo) == (h2(lo, hi, 2.) > .5), 1., 0.)   # 1 on the plate that rides up, 0 on the one beneath
    along = noise(S, 34, 51, 3); fine = noise(S, 150, 61, 3)
    grown = smooth(.18, .62, along + (strong - .5) * .75)       # pushed up here, nearly closed there
    amp = (.006 + .046 * strong * grown + .012 * grown * fine)
    amp = blur(amp, 5)
    wide = blur(.028 + .05 * strong * (.5 + along), 5)
    # The riding plate bends up over a hand's width and breaks off short; the lower one only lifts a little.
    ride = amp * np.exp(-(b / (wide * 1.6)) ** 1.25); under = amp * .62 * np.exp(-(b / (wide * .75)) ** 1.6)
    ridge = blur(np.where(over > .5, ride, under), 1.1)
    crack = np.exp(-((b - .006) / .006) ** 2) * (1 - over) * smooth(.35, .7, along) * .012
    # Slabs snapped off along the crest: small ragged pieces, tilted.
    g3 = r.random((5200, 2)) * CRUST_M
    b3, s1, _ = borders(np.stack([xx, yy], -1) + warp(90, 71, .07), g3, CRUST_M)
    tilt = (h2(s1, s1, 3.) - .35) * .024 * smooth(0, .012, b3)
    crest = np.exp(-(b / (wide * 1.35)) ** 2) * grown
    # The second set of plates: thin cracks lifted a few millimetres.
    g2 = r.random((420, 2)) * CRUST_M
    b2, j1, j2 = borders(P * .6 + np.stack([xx, yy], -1) * .4 + warp(70, 81, .12), g2, CRUST_M)
    k2 = h2(np.minimum(j1, j2), np.maximum(j1, j2), 5.)
    small = np.exp(-(b2 / .012) ** 1.4) * .0075 * smooth(.35, .9, k2) * (.3 + along)
    # Grain: crystal clods from scans, thick on the ridges, thin on the plates, and patches of popcorn salt.
    clod = tiled(load('snow_03/disp.jpg', mode='L'), 5, S)[:S, :S]; clod = np.pad(clod, ((0, S - clod.shape[0]), (0, S - clod.shape[1])), mode='wrap')
    peb = tiled(load('coral_mud_01/disp.jpg', mode='L'), 4, S)
    pop = smooth(.55, .72, noise(S, 7, 91, 4))
    H = ridge - crack + tilt * crest + small + (clod - .5) * .017 * (crest * .8 + .10) + (peb - .5) * (.0045 + .011 * pop) + (noise(S, 5, 95, 3) - .5) * .02
    H = H - np.percentile(H, .2); print('relief', H.min(), np.percentile(H, [5, 50, 95, 99.9]))
    N = normal_of(blur(H, .7), CRUST_M)
    # Colour, linear. Clean halite is a warm white; dust lies in the low places and against the ridges; brine stains some plates.
    lum = (tiled(load('coral_mud_01/diff.jpg'), 4, S) @ W3); lum = lum / blur(lum, 60)
    lum2 = (np.pad(tiled(load('rock_boulder_dry/diff.jpg'), 5, S) @ W3, ((0, S - S // 5 * 5), (0, S - S // 5 * 5)), mode='wrap')); lum2 = lum2 / blur(lum2, 60)
    plate = h2(i1, i1, 9.)
    dust = .20 + .55 * smooth(.42, .72, noise(S, 9, 101, 5)) + .30 * (plate - .5) + .22 * np.exp(-((b - wide * 2.0) / .05) ** 2)
    dust = dust - 1.0 * crest - .35 * pop; low = blur(H, 14) - blur(H, 2); dust = np.clip(dust + low * 45, 0, 1)[..., None]
    dust = blur(dust[..., 0], 1.2)[..., None]
    salt = np.array([.735, .715, .675], np.float32); dirt = np.array([.455, .385, .305], np.float32)
    C = mix(salt, dirt, dust * .68) * (1 + (lum - 1) * .42)[..., None] * (1 + (lum2 - 1) * .30)[..., None]
    ao = np.clip(1 - np.clip(blur(H, 7) - H, 0, None) * 38, .45, 1) * np.clip(1 - np.clip(blur(H, 2) - H, 0, None) * 60, .55, 1)
    C = np.clip(C * ao[..., None], .03, .84)
    print('mean colour', C.mean((0, 1)))
    save(srgb(C), 'crust_c', 86, 1)
    save(np.dstack([N[..., 0] * .5 + .5, N[..., 1] * .5 + .5, H / CRUST_H]), 'crust_n', 88)

if want('grain'):
    # The crystal at the player's feet, 1.6 m a tile: R, G normal, B brightness about mid-grey.
    S = 1024
    n = load('coral_mud_01/nor.jpg', S); d = load('coral_mud_01/diff.jpg', S) @ W3; m = load('rock_boulder_dry/nor.jpg', S); e = load('rock_boulder_dry/diff.jpg', S) @ W3
    L = (d / blur(d, 40)) * .6 + (e / blur(e, 40)) * .4
    xy = (n[..., :2] - .5) * .9 + (m[..., :2] - .5) * .6
    save(np.dstack([xy + .5, np.clip(.5 + (L - 1) * .8, 0, 1)]), 'grain_n', 88)

# ---------------------------------------------------------------- skins (tallow/skin.js): <name>_c colour with the cavities' shade in it,
# <name>_n: R, G normal (OpenGL), B roughness.
def skin(name, C, n, rough, ao=None, kao=.7, size=2048, nsize=None, q=80, qn=82):
    """C linear colour, n normal as 0..1 xy, rough 0..1."""
    if ao is not None: C = C * mix(1, ao, kao)[..., None]
    fit = lambda a, s: a if a.shape[0] == s else np.dstack([np.asarray(Image.fromarray(a[..., k]).resize((s, s), Image.LANCZOS)) for k in range(3)])
    print(name, 'mean', (C.mean((0, 1)) * 1000).round() / 1000)
    save(fit(srgb(np.clip(C, .008, .86)).astype(np.float32), size), name + '_c', q, 1)
    save(fit(np.dstack([n[..., 0], n[..., 1], rough]).astype(np.float32), nsize or size), name + '_n', qn, 1)


def asset(a, size=2048):
    c, n, m = lin(load(f'{a}/diff.jpg', size)), load(f'{a}/nor.jpg', size), load(f'{a}/arm.jpg', size)
    return c, n[..., :2], m[..., 1], m[..., 0]


def to_mean(c, mean, sat=1.):
    """The photo's colour moved to a mean, its saturation scaled."""
    L = (c @ W3)[..., None]; c = L + (c - L) * sat
    return c * (np.array(mean, np.float32) / c.mean((0, 1)))


def streaks(S, cols, seed, length=.22, octaves=3):
    """Runs of water down a sheet: noise drawn out along y."""
    a = noise(S, cols, seed, octaves, .7); return stretch(ndimage.gaussian_filter1d(a, S * length / 3, axis=0, mode='wrap'), 2, 98)


if want('wall'):
    # Trapezoidal sheet, 6 m square: ribs every 0.2 m, a lap every metre, a row of sheets every 3 m, screws on the rails.
    S = 4096; M = 6.; px = M / S
    y, x = np.mgrid[0:S, 0:S].astype(np.float32) * px          # y runs down the picture, as water does
    r = np.random.default_rng(5)
    f = np.mod(x, .2); t = np.minimum(f, .062 - f)              # a rib 62 mm at its foot, sides 16 mm, 32 mm proud
    rib = smooth(0, .016, t)
    dent = (noise(S, 9, 3, 4) - .5) * .010 + (noise(S, 40, 4, 3) - .5) * .0022
    col, row = (x // 1.).astype(int), (y // 3.).astype(int)
    lapx = np.mod(x, 1.) - .068; lapy = np.mod(y, 3.)
    h = rib * .032 + dent + (lapx < 0) * .0011 + smooth(.0, .004, lapy) * -.0011
    sx = np.mod(x, .2) - .13; sy = np.mod(y + .07, 1.5) - .75; ds = np.hypot(sx, sy)
    screw = ds < .0085; h += smooth(.0095, .0075, ds) * .005 + (ds < .014) * .0012
    n = normal_of(blur(h, .8), M)
    m02, n02, r02, _ = asset('rusty_metal_02', 1024); m04, n04, r04, _ = asset('rusty_metal_04', 2048); rc, ncs, rrc, _ = asset('rust_coarse_01', 2048)
    def cover(a, metres):
        k = max(1, round(M / metres)); s = S // k
        b = np.dstack([np.asarray(Image.fromarray(a[..., i]).resize((s, s), Image.BICUBIC)) for i in range(a.shape[2])]) if a.ndim == 3 else np.asarray(Image.fromarray(a).resize((s, s), Image.BICUBIC))
        b = np.tile(b, (k, k) + (1,) * (a.ndim - 2)); p = S - b.shape[0]
        return np.pad(b, ((0, p), (0, p)) + ((0, 0),) * (a.ndim - 2), mode='wrap') if p else b
    redness = lambda c: np.clip((c[..., 0] - c[..., 2]) / (c[..., 0] + 1e-3), 0, 1)
    freckle, patch = cover(redness(m02), 1.2), cover(redness(m04), 2.)
    # Where paint fails: the cut ends at each lap, round the screws, the edges of the ribs, and downhill of all three.
    end = np.exp(-lapy / .10) + .55 * np.exp(-(3. - lapy) / .22)
    side = np.exp(-np.abs(lapx) / .03) * .55
    run = streaks(S, 60, 13, .25); run2 = streaks(S, 170, 17, .10)
    from_screw = np.exp(-np.abs(sx) / .010) * np.where(sy > 0, np.exp(-sy / .22), 0) * smooth(.45, .8, noise(S, 30, 19, 2))
    weak = .62 * end * (.35 + .9 * run) + side * run + .5 * from_screw + .42 * smooth(.72, .98, run2) * smooth(.3, .8, run) + .30 * smooth(.62, .8, noise(S, 6, 23, 4))
    rust = smooth(.34, .62, weak * (.35 + .9 * freckle) + .16 * patch * smooth(.55, .75, noise(S, 8, 29, 3)))
    stain = np.clip(blur(rust, 7) * 1.1 + ndimage.gaussian_filter1d(rust, 90, axis=0, mode='wrap') * 1.5, 0, 1)
    paint = np.array([.545, .515, .435], np.float32)
    tone = 1 + (r.random((6, 2)) - .5)[:, :, None] * .13 + (r.random((6, 2, 3)) - .5) * .03
    C = paint * tone[col, row]
    # Chalked by the sun, rain-streaked, dirt held in the corner where a rib meets the pan.
    grain = m04 @ W3; grain = cover(grain / blur(grain, 30), 2.)
    corner = np.exp(-np.minimum(np.abs(f - .066), np.abs(f - .196)) / .006)
    dirt = .34 * smooth(.35, .95, streaks(S, 44, 31, .3)) + .34 * corner + .20 * smooth(.45, .8, noise(S, 12, 37, 5)) + .18 * smooth(.6, 1, run2)
    C = C * (1 - dirt[..., None] * np.array([.52, .57, .64])) * (1 + (np.clip(grain, .6, 1.4) - 1) * .16)[..., None]
    C = mix(C, C * np.array([.86, .56, .36]), np.clip(stain * .85, 0, .85)[..., None])
    rustc = cover(to_mean(rc, (.115, .052, .026), .95), 2.2) * (.75 + .6 * freckle)[..., None]
    C = mix(C, rustc, rust[..., None])
    C = np.where(screw[..., None], np.array([.30, .27, .23]) * (1 - .5 * rust[..., None]), C)
    C = C * (1 - .55 * ((lapx > -.004) & (lapx < .001)))[..., None] * (1 - .5 * (lapy < .004))[..., None]
    ao = 1 - .30 * np.exp(-np.minimum(np.abs(f - .064), np.abs(f - .198)) / .010) * (1 - rib)
    rn = cover(n04, 2.)
    nn = np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5]) + (rn - .5) * (.25 + .7 * rust[..., None])
    skin('wall', C.astype(np.float32), nn, (.50 + .20 * dirt + .30 * rust + (np.clip(grain, .5, 1.5) - 1) * .12).astype(np.float32), ao, 1., 4096, 2048, 80, 84)

if want('steel'):
    # Structural steel: grey-green primer gone thin over brown rust. 2.2 m.
    c, n, ro, ao = asset('rust_coarse_01'); g, gn, gr, ga = asset('green_metal_rust'); f, fn, fr, _ = asset('rusty_metal_05')
    S = 2048
    k = smooth(.40, .60, noise(S, 5, 7, 5) * .75 + .35 * (1 - np.clip((f[..., 0] - f[..., 2]) / (f[..., 0] + 1e-3), 0, 1)))[..., None]
    prim = to_mean(g, (.135, .128, .112), .25); rst = to_mean(c, (.115, .062, .036), .8)
    skin('steel', mix(rst, prim, k), mix(n, gn, k), mix(ro, gr * .9, k[..., 0]) * .5 + .38, ao)

if want('metal'):
    c, n, ro, ao = asset('rusty_metal_04'); skin('drum', to_mean(c, c.mean((0, 1)) * np.array([1.0, .97, .90]) * .92, .9), n, ro, ao)
    c, n, ro, ao = asset('blue_metal_plate'); f, _, _, _ = asset('rusty_metal_02')
    L = (c @ W3)[..., None]; L = L / L.mean(); spot = smooth(.62, .92, (f[..., 0] - f[..., 2]) / (f[..., 0] + 1e-3) * smooth(.4, .75, noise(2048, 6, 3, 4)))[..., None]
    skin('plate', mix(np.array([.36, .345, .30], np.float32) * L ** .55, np.array([.17, .075, .032], np.float32) * L ** .4, spot * .85), n, ro * .7 + .25, ao)
    c, n, ro, ao = asset('rusty_metal_02', 1024); d = (noise(1024, 7, 5, 4))[..., None]
    k = smooth(.25, .7, (c[..., 0] - c[..., 2]) / (c[..., 0] + 1e-3))[..., None]; L = (c @ W3)[..., None]
    c = mix(np.array([.36, .345, .30], np.float32) * (L / .6), to_mean(c, (.17, .085, .04), .8), k) * (.75 + .5 * d); skin('pipe', c, n, ro * .6 + .35, ao, size=1024)
    c, n, ro, ao = asset('metal_plate', 1024); skin('tread', to_mean(c, (.128, .119, .098), .25), n, ro * .55 + .35, ao, 1., 1024)

if want('stone'):
    c, n, ro, ao = asset('concrete_wall_008'); skin('concrete', to_mean(c, (.365, .355, .315), .8), n, ro, ao)
    c, n, ro, ao = asset('damaged_concrete_floor'); skin('floor', to_mean(c, (.235, .215, .185), .75) ** 1.0, n, ro, ao)
    c, n, ro, ao = asset('concrete_block_wall'); skin('block', to_mean(c, (.36, .335, .29), .5), n, ro, ao, 1.)
    c, n, ro, ao = asset('cliff_side'); skin('cliff', to_mean(c, (.36, .285, .215), .55), n, ro, ao, 1.)
    c, n, ro, ao = asset('rock_face_03'); skin('rock', to_mean(c, (.34, .285, .225), .6), n, ro, ao, 1.)

if want('soft'):
    c, n, ro, ao = asset('weathered_brown_planks', 1024); skin('timber', to_mean(c, (.24, .19, .135), .55), n, ro, ao, 1., 1024)
    c, n, ro, ao = asset('hessian_230', 1024); skin('sacking', to_mean(c, (.42, .34, .225), .7), n, ro, ao, 1., 1024, 1024, 78, 78)
    c, n, ro, ao = asset('rubberized_track', 1024); skin('rubber', to_mean(c, (.030, .028, .026), .2), n, ro, ao, .6, 1024, 1024, 78, 78)
    # Harvested salt: rounded grains and clods, white, with the dirt that came up with it. 2 m.
    S = 2048; M = 2.
    h = load('snow_03/disp.jpg', S, 'L') * .030 + load('coral_mud_01/disp.jpg', S, 'L') * .016 + (noise(S, 9, 5, 5) - .5) * .05
    n = normal_of(blur(h, .8), M); lum = load('coral_mud_01/diff.jpg', S) @ W3; lum = lum / blur(lum, 50)
    cav = np.clip(1 - np.clip(blur(h, 12) - h, 0, None) * 42, .42, 1) * np.clip(1 - np.clip(blur(h, 3) - h, 0, None) * 70, .6, 1)
    dirt = (smooth(.45, .85, noise(S, 5, 15, 5)) * .5 + smooth(.95, .6, cav) * .35)[..., None]
    C = mix(np.array([.76, .74, .705], np.float32), np.array([.47, .40, .32], np.float32), np.clip(dirt, 0, 1)) * (1 + (np.clip(lum, .5, 1.5) - 1) * .4)[..., None]
    skin('salt', C, np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5]), np.full((S, S), .93, np.float32), cav, 1.)

if want('props'):
    import glob
    ORDER = ['barrel_03', 'wooden_crate_02', 'old_tyre', 'rusted_wheel_rim_01', 'hand_truck', 'hanging_industrial_lamp', 'metal_jerrycan', 'metal_stool_01', 'metal_tool_chest',
             'metal_trash_can/metal_trash_can_rust', 'old_military_compressor', 'rusted_spade_01', 'utility_box_02', 'tool_cart', 'worn_metal_rack', 'concrete_road_barrier']
    # Forty years of sun: how much of its colour each has kept, and how light it has gone.
    KEPT = {'barrel_03': .55, 'metal_tool_chest': .5, 'metal_jerrycan': .6, 'tool_cart': .5, 'utility_box_02': .6, 'hand_truck': .6, 'wooden_crate_02': .55, 'metal_stool_01': .7}
    C, NR = [], []
    for i, a in enumerate(ORDER):
        d, stem = a.split('/')[0], a.split('/')[-1]
        c, n, m = lin(load(f'{d}/textures/{stem}_diff_1k.jpg', 1024)), load(f'{d}/textures/{stem}_nor_gl_1k.jpg', 1024), load(f'{d}/textures/{stem}_arm_1k.jpg', 1024)
        L = (c @ W3)[..., None]; k = KEPT.get(d, .85)
        dust = (noise(1024, 6, 40 + i, 5) * .22 + .06)[..., None]
        c = mix((L + (c - L) * k) * 1.12, np.array([.46, .42, .35], np.float32), dust) * mix(1, m[..., :1], .75)
        C.append(c); NR.append(np.dstack([n[..., 0], n[..., 1], np.clip(m[..., 1] * .8 + .25, 0, 1)]))
    sheet = lambda T: np.vstack([np.hstack(T[r * 4:r * 4 + 4]) for r in range(4)])
    save(srgb(np.clip(sheet(C), .008, .86)), 'props_c', 80, 1); save(sheet(NR), 'props_n', 82, 1)
