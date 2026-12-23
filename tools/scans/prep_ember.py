"""Pack Ember Reach's CC0 photographs and scans (Poly Haven, ambientCG) into public/textures/ember/real/.

  python3 -I tools/scans/prep_ember.py <download dir> <out dir> [part ...]    parts: sky cinder talus rock crust lava skins cliffs props (default: all)

Downloads are one folder an asset, holding diff.jpg, nor.jpg (OpenGL), arm.jpg, disp.jpg at 2K (sky: <asset>_4k.hdr; models: the 1K glTF
folder, the two cliffs' 4K one under <download dir>4). The assets and their authors are listed in public/textures/ember/LICENSE.md.

sky.jpg       the upper half of the photographed sky, 4096 x 1024, row 0 the zenith, stored as sqrt(L / 6) (ember/air.js squares it back).
cinder, talus, rock   the ground's three layers (ember/ground-real.js), 4 m a tile. _c colour with its cavities' shade; _n: R, G the normal's x
              and y (OpenGL), B the height 0..1, by which the layers are laid into one another.
lava_c, _n    the lake's crust, 26 m a tile: _c the cold plate; _n: R, G normal, B how hot (1 in an open crack).
<skin>_c, _n  a surface (ember/skin.js). _n: R, G normal, B roughness.
cliffa, cliffb, boulder  the scanned rock faces' own pictures (ember/scarps.js), B roughness.
props_c, _n   the scanned props' pictures in one 4 x 4 sheet, in the order of prep_ember_props.mjs.
"""
import sys, os
import numpy as np
from PIL import Image, ImageFile
from scipy import ndimage
from scipy.spatial import cKDTree
DL, OUT, PARTS = sys.argv[1], sys.argv[2], sys.argv[3:]
os.makedirs(OUT, exist_ok=True)
Image.MAX_IMAGE_PIXELS = None; ImageFile.MAXBLOCK = 1 << 25     # a noisy 2048 picture is more than one of its buffers
W3 = np.array([.2126, .7152, .0722], np.float32)
want = lambda p: not PARTS or p in PARTS
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype(np.float32)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055).astype(np.float32)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t
KEEP = {'sky': 4096, 'cinder_c': 2048, 'cinder_n': 2048, 'rock_c': 2048, 'rock_n': 2048, 'cliffa_c': 2048, 'cliffb_c': 2048, 'props_c': 2048}


def load(p, size=None, mode='RGB', root=None):
    im = Image.open(f'{root or DL}/{p}')
    if mode == 'L' and im.mode.startswith('I'): im = Image.fromarray((np.asarray(im) / 257).astype(np.uint8))
    im = im.convert(mode)
    if size and im.size != (size, size): im = im.resize((size, size), Image.LANCZOS)
    return np.asarray(im, np.float32) / 255


def save(a, name, q, sub=0):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); os.makedirs(f'{OUT}/small', exist_ok=True)
    fit = lambda w: im if im.width <= w else im.resize((w, im.height * w // im.width), Image.LANCZOS)
    full = KEEP.get(name, 1024); opts = dict(optimize=True, progressive=True, subsampling=sub)
    fit(full).save(f'{OUT}/{name}.jpg', quality=q, **opts)
    fit(full // 2).save(f'{OUT}/small/{name}.jpg', quality=q, **opts)     # for a phone
    print(name, a.shape[1], 'x', a.shape[0], os.path.getsize(f'{OUT}/{name}.jpg') // 1024, 'KB', flush=True)


def tiled(a, n, size):
    """A photo laid n times across a square of `size` pixels (n divides size)."""
    s = size // n
    fit = lambda b: np.asarray(Image.fromarray((np.clip(b, 0, 1) * 255 + .5).astype(np.uint8)).resize((s, s), Image.LANCZOS), np.float32) / 255
    return np.tile(fit(a), (n, n) + (1,) * (a.ndim - 2))


def noise(size, cells, seed, octaves=4, gain=.5):
    """Smooth noise that tiles, mean 0.5."""
    r = np.random.default_rng(seed); out = np.zeros((size, size), np.float32); a = 1.; t = 0.
    for _ in range(octaves):
        g = r.random((cells, cells)).astype(np.float32); m = round(3 * size / cells)
        out += a * ndimage.zoom(np.pad(g, 3, mode='wrap'), size / cells, order=3, mode='grid-wrap', grid_mode=True)[m:, m:][:size, :size]
        t += a; a *= gain; cells *= 2
        if cells > size // 2: break
    return out / t


def normal_of(h, metres):
    """OpenGL tangent normal of a height in metres over a tile `metres` wide."""
    px = metres / h.shape[1]
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px); dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px)
    n = np.dstack([-dx, dy, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True)


blur = lambda a, s: ndimage.gaussian_filter(a, s, mode='wrap')
rng01 = lambda a, lo=.5, hi=99.5: (lambda p, q: np.clip((a - p) / (q - p), 0, 1))(*np.percentile(a, [lo, hi]))


def to_mean(c, mean, sat=1.):
    """The photo's colour moved to a mean, its saturation scaled."""
    L = (c @ W3)[..., None]; c = np.clip(L + (c - L) * sat, 0, None)
    return c * (np.array(mean, np.float32) / c.mean((0, 1)))


def even(c, s=160):
    """The photo with its large light and dark patches taken out, so its tile does not show from far off."""
    L = c @ W3; return c * (L.mean() / np.clip(blur(L, s), 1e-3, None))[..., None]


def asset(a, size=2048):
    c, n, m = lin(load(f'{a}/diff.jpg', size)), load(f'{a}/nor.jpg', size), load(f'{a}/arm.jpg', size)
    return c, n[..., :2], m[..., 1], m[..., 0]


def layer(name, C, H, metres, relief, nxy=None, kn=.5, q=80):
    """A ground layer: linear colour, height 0..1 spanning `relief` metres, and the scans' own fine normals over the height's."""
    n = normal_of(blur(H, .6) * relief, metres)[..., :2]
    if nxy is not None: n = n + (nxy - .5) * 2 * kn
    cav = np.clip(1 - np.clip(blur(H, 9) - H, 0, None) * 2.6, .35, 1) * np.clip(1 - np.clip(blur(H, 2.5) - H, 0, None) * 3.2, .5, 1)
    C = C * mix(1, cav, .8)[..., None]
    print(name, 'mean', (C.mean((0, 1)) * 1000).round() / 1000)
    save(srgb(np.clip(C, .004, .8)), name + '_c', q, 1)
    save(np.dstack([np.clip(n * .5 + .5, 0, 1), H]), name + '_n', 80)


def skin(name, C, n, rough, ao=None, kao=.7, size=1024, q=82, qn=84):
    """C linear colour, n normal as 0..1 xy, rough 0..1."""
    if ao is not None: C = C * mix(1, ao, kao)[..., None]
    print(name, 'mean', (C.mean((0, 1)) * 1000).round() / 1000)
    save(srgb(np.clip(C, .006, .86)), name + '_c', q, 1)
    save(np.dstack([n[..., 0], n[..., 1], np.clip(rough, 0, 1)]), name + '_n', qn, 1)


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
    a = read_hdr(f'{DL}/scythian_tombs_puresky/scythian_tombs_puresky_4k.hdr')[:1024]
    a = a * (.80 / (a[985:1012] @ W3).mean())          # the horizon a little under white at the world's exposure
    # Fume: a caldera's own haze takes the blue out of the open sky and lies thickest low down. The cloud keeps its shape.
    el = (np.arange(1024)[::-1] / 1024)[:, None, None]
    L = (a @ W3)[..., None]; k = mix(.72, .38, smooth(.0, .7, el))
    a = mix(a, L * np.array([1.07, .985, .87], np.float32), k)
    save(np.sqrt(np.clip(a / 6, 0, 1)), 'sky', 88)

if want('cinder'):
    # Black scoria lapilli, 4 m: fine clinker, patches of oxidised red, and blocks lying in it.
    S = 2048; M = 4.
    fine, red, big = 'gravel_stones', 'terrain_red_01', 'rocks_ground_09'
    hf, hr = tiled(load(f'{fine}/disp.jpg', mode='L'), 2, S), tiled(load(f'{red}/disp.jpg', mode='L'), 2, S)
    hb = load(f'{big}/disp.jpg', S, 'L')
    hb = rng01(hb - blur(hb, 220))
    k = smooth(.47, .60, noise(S, 5, 3, 5)); blk = smooth(.56, .74, hb + (noise(S, 9, 8, 3) - .5) * .25)
    cf = to_mean(even(tiled(lin(load(f'{fine}/diff.jpg')), 2, S)), (.066, .062, .060), .8)
    cr = to_mean(even(tiled(lin(load(f'{red}/diff.jpg')), 2, S)), (.108, .064, .047), .85)
    cb = to_mean(even(lin(load(f'{big}/diff.jpg', S))), (.120, .108, .098), .45)
    C = mix(mix(cf, cr, (k * .8)[..., None]), cb, blk[..., None])
    H = mix(mix(rng01(hf), rng01(hr), k) * .34 + .10, .22 + hb * .78, blk)
    nf, nr, nb = (tiled(load(f'{fine}/nor.jpg'), 2, S), tiled(load(f'{red}/nor.jpg'), 2, S), load(f'{big}/nor.jpg', S))
    layer('cinder', C, H, M, .055, mix(mix(nf, nr, k[..., None]), nb, blk[..., None])[..., :2], .75)

if want('talus'):
    # Broken basalt at the foot of a face, 4 m: angular blocks, clinker down between them.
    S = 2048; M = 4.
    h = tiled(load('gray_rocks/disp.jpg', mode='L'), 2, S); hf = tiled(load('gravel_stones/disp.jpg', mode='L'), 2, S)
    H = rng01(h); gap = smooth(.34, .16, H)
    c = to_mean(even(tiled(lin(load('gray_rocks/diff.jpg')), 2, S)), (.118, .108, .100), .22)
    tone = noise(S, 26, 12, 2)[..., None]; c = c * (.62 + .76 * tone) * mix(np.ones(3), np.array([1.12, .94, .84]), smooth(.5, .62, noise(S, 14, 5, 3))[..., None])
    c = mix(c, to_mean(tiled(lin(load('gravel_stones/diff.jpg')), 2, S), (.05, .046, .044)), gap[..., None])
    layer('talus', c.astype(np.float32), np.clip(H * .92 + rng01(hf) * .08, 0, 1), M, .11, tiled(load('gray_rocks/nor.jpg'), 2, S)[..., :2], .7)

if want('rock'):
    # The flows' own face, 4 m: jointed basalt, thin veins of it stained by iron.
    S = 2048; M = 4.
    a, b, l = 'dark_rock_02', 'dark_rock', 'lichen_rock'
    k = smooth(.42, .58, noise(S, 4, 21, 5))[..., None]
    ca = to_mean(even(tiled(lin(load(f'{a}/diff.jpg')), 2, S), 260), (.098, .088, .080), .75); cb = to_mean(even(tiled(lin(load(f'{b}/diff.jpg')), 2, S), 260), (.088, .074, .063), .8)
    C = mix(ca, cb, k); lum = tiled(load(f'{l}/diff.jpg'), 2, S) @ W3; lum = lum / blur(lum, 60)
    C = C * (1 + (np.clip(lum, .5, 1.6) - 1) * .35)[..., None] * (.8 + .4 * noise(S, 7, 25, 5))[..., None]
    C = C * mix(np.ones(3), np.array([1.35, .92, .70]), (smooth(.56, .72, noise(S, 6, 33, 5)) * .6)[..., None])
    ha, hb = tiled(load(f'{a}/disp.jpg', mode='L'), 2, S), tiled(load(f'{b}/disp.jpg', mode='L'), 2, S)
    H = mix(rng01(ha), rng01(hb), k[..., 0])
    layer('rock', C.astype(np.float32), H, M, .10, mix(tiled(load(f'{a}/nor.jpg'), 2, S), tiled(load(f'{b}/nor.jpg'), 2, S), k)[..., :2], .8)

if want('crust'):
    # Silica and salts round a vent, 3 m, pale; the shader tints it sulphur where the fume is (its B is a height, as the ground's are).
    S = 2048; a, b = 'rock_boulder_dry', 'rock_3'
    ca = to_mean(even(lin(load(f'{a}/diff.jpg', S))), (.50, .455, .385), .8); hb = load(f'{b}/disp.jpg', S, 'L')
    pit = smooth(.42, .22, rng01(hb)); H = np.clip(rng01(load(f'{a}/disp.jpg', S, 'L')) * .6 + rng01(hb) * .4, 0, 1)
    C = ca * (1 - pit * .6)[..., None] * (.8 + .4 * noise(S, 8, 4, 5))[..., None]
    KEEP['crust_c'] = 1024
    layer('crust', C.astype(np.float32), H, 3., .06, mix(load(f'{a}/nor.jpg', S), load(f'{b}/nor.jpg', S), .45)[..., :2], .8)

LAVA_M = 26.
if want('lava'):
    # The skin of a lava lake: plates a few metres across, dull and wrinkled, torn open along bright cracks that run into one another.
    S = 2048; px = LAVA_M / S; r = np.random.default_rng(4)
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) * px
    warp = lambda c, s, a: np.stack([noise(S, c, s) - .5, noise(S, c, s + 1) - .5], -1) * a

    def cells(P, pts):
        t = np.concatenate([pts + np.array([i, j]) * LAVA_M for i in (-1, 0, 1) for j in (-1, 0, 1)]); ids = np.tile(np.arange(len(pts)), 9)
        d, k = cKDTree(t).query(P.reshape(-1, 2), k=2, workers=-1); p1, p2 = t[k[:, 0]], t[k[:, 1]]
        return [q.reshape(S, S) for q in ((d[:, 1] ** 2 - d[:, 0] ** 2) / (2 * np.linalg.norm(p2 - p1, axis=1)), ids[k[:, 0]], ids[k[:, 1]])]
    P = np.stack([xx, yy], -1)
    b, i1, i2 = cells(P + warp(5, 21, 3.4) + warp(22, 31, .9) + warp(90, 41, .22), r.random((26, 2)) * LAVA_M)
    b2, j1, j2 = cells(P + warp(9, 51, 1.6) + warp(60, 61, .4), r.random((150, 2)) * LAVA_M)
    h2 = lambda a, c, s: np.modf(np.abs(np.sin(a * 12.9898 + c * 78.233 + s) * 43758.5453))[0].astype(np.float32)
    live = h2(np.minimum(i1, i2), np.maximum(i1, i2), 1.); live2 = h2(np.minimum(j1, j2), np.maximum(j1, j2), 2.)
    wide = blur(.03 + .26 * live ** 3, 6) * (.45 + 1.1 * noise(S, 30, 71, 3))
    heat = np.exp(-(b / wide) ** 1.3) * mix(.55, 1, smooth(.1, .5, live)) + .42 * np.exp(-(b2 / .05) ** 1.2) * smooth(.55, .95, live2)
    glow = .16 * np.exp(-(b / (wide * 5 + .2))) * smooth(.3, .9, live)
    rope = load('Lava001/disp.jpg' if os.path.exists(f'{DL}/Lava001/disp.jpg') else 'Lava001/Lava001_2K-JPG_Displacement.jpg', S // 4, 'L'); rope = np.tile(rope, (4, 4))
    turned = np.tile(np.rot90(rope[:S // 4, :S // 4]), (4, 4)); wr = np.where(h2(i1, i1, 7.) > .5, rope, turned)
    H = rng01(wr) * .16 + smooth(0, .9, b) * .16 - np.exp(-(b / .12) ** 2) * .14 - np.exp(-(b2 / .06) ** 2) * .05 + (noise(S, 64, 81, 4) - .5) * .06 + (h2(i1, i1, 3.) - .5) * .05
    n = normal_of(blur(H, .8), LAVA_M)
    c = to_mean(even(tiled(lin(load('seaside_rock/diff.jpg')), 8, S), 20), (.040, .037, .036), .4) * (.55 + .9 * h2(i1, i1, 5.) * .6 + .5 * noise(S, 40, 91, 4))[..., None]
    # Fresh crust by the cracks is still smooth and silver-dark; old plate is ash-dusted.
    c = c * mix(.6, 1.25, smooth(.1, 1.2, b))[..., None]
    save(srgb(np.clip(c, .004, .5).astype(np.float32)), 'lava_c', 85, 1)
    save(np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, np.clip(heat + glow, 0, 1)]), 'lava_n', 80)

if want('skins'):
    c, n, ro, ao = asset('factory_brick'); skin('brick', to_mean(c, (.165, .098, .072), .8) * (.72 + .56 * noise(2048, 5, 3, 5))[..., None], n, ro, ao, 1.)
    c, n, ro, ao = asset('concrete_wall_006'); skin('poured', to_mean(c, (.205, .195, .180), .8), n, ro, ao)
    c, n, ro, ao = asset('hangar_concrete_floor'); f, _, _, _ = asset('rock_ground')
    d = smooth(.50, .72, noise(2048, 5, 9, 5))[..., None]; skin('slab', mix(to_mean(c, (.125, .118, .110), .6), to_mean(even(f), (.15, .135, .118), .5), d * .55), n, ro * .55 + .32 + d[..., 0] * .15, ao)
    # Sheet: galvanised, its zinc gone in runs, rust under it. The photo's ribs run down the picture.
    c, n, ro, ao = asset('worn_corrugated_iron'); r2, _, rr, _ = asset('rusty_corrugated_iron')
    run = lambda a: ndimage.gaussian_filter1d(a, 420, axis=0, mode='wrap', truncate=2) - .5
    k = (smooth(.05, .16, run(noise(2048, 60, 19, 3)) + run(noise(2048, 400, 21, 2)) * .8) * .5 * smooth(.35, .6, noise(2048, 3, 17, 5)))[..., None]
    zinc = to_mean(c, (.225, .214, .198), .55); rst = to_mean(r2, (.125, .070, .044), .7)
    skin('sheet', mix(zinc, rst, k), n, mix(ro * .7 + .22, .86, k[..., 0]), ao, 1.)
    # Lagging jacket: bright rolled sheet gone dull, stained at its laps.
    c, n, ro, ao = asset('metal_plate_02'); L = (c @ W3); L = L / blur(L, 200)
    st = smooth(.52, .78, noise(2048, 7, 23, 5) + (ndimage.gaussian_filter1d(noise(2048, 70, 29, 3), 200, axis=0, mode='wrap') - .5) * 2.4)[..., None]
    base = np.array([.40, .395, .38], np.float32) * (1 + (np.clip(L, .5, 1.5) - 1) * .45)[..., None]
    skin('clad', mix(base, base * np.array([.58, .46, .35]), st * .75).astype(np.float32), mix(np.full_like(n, .5), n, .55), np.clip(ro * .5 + .16 + st[..., 0] * .25, 0, 1), ao, .5)
    # Paint over steel: grey-white, so a material's own colour is the paint's; rust only where it has let go.
    for name, pic, floor in (('paint', 'green_metal_rust', .62), ('panel', 'blue_metal_plate', .60)):
        c, n, ro, ao = asset(pic); med = np.median(c.reshape(-1, 3), 0); L = (c @ W3) / (med @ W3)
        lean = np.linalg.norm(c / (c.sum(2, keepdims=True) + 1e-4) - med / med.sum(), axis=2)
        bare = (smooth(.05, .13, lean) * (c[..., 0] > c[..., 2]))[..., None] if name == 'paint' else smooth(1.9, 3.2, L)[..., None]
        pt = np.array([.62, .612, .595], np.float32) * np.clip(L, .55, 1.3)[..., None] * (.86 + .28 * noise(2048, 6, 33, 4))[..., None]
        rust = np.array([.12, .062, .036], np.float32) * (.5 + 1.0 * noise(2048, 60, 37, 3))[..., None]
        skin(name, mix(pt, rust, bare).astype(np.float32), n, np.clip(mix(ro * .7 + .12, .9, bare[..., 0]), 0, 1), ao)
    c, n, ro, ao = asset('metal_grate_rusty'); skin('grate', to_mean(c, (.105, .075, .055), .5), n, ro, ao, 1.)
    c, n, ro, ao = asset('rock_boulder_cracked'); skin('mud', to_mean(c, (.200, .180, .162), .45), n, ro, ao, 1.)

if want('cliffs'):
    root = DL.rstrip('/') + '4'
    def face(name, d, stem, mean, sat, red):
        c, n, m = lin(load(f'{d}/textures/{stem}_diff_4k.jpg', 2048, root=root)), load(f'{d}/textures/{stem}_nor_gl_4k.jpg', 2048, root=root), load(f'{d}/textures/{stem}_arm_4k.jpg', 2048, root=root)
        green = smooth(.0, .06, (c[..., 1] - c[..., 0]) / (c[..., 1] + 1e-3))[..., None]; L = (c @ W3)[..., None]
        c = mix(c, L * np.array([1.05, .97, .9]), green)
        print(name, 'photo mean', c.mean((0, 1))); c = to_mean(c, mean, sat) * mix(np.ones(3), np.array([1.4, .9, .66]), (smooth(.55, .75, noise(2048, 9, red, 5)) * .55)[..., None])
        skin(name, c.astype(np.float32), n, m[..., 1] * .55 + .42, m[..., 0], .85, q=80, qn=78)
    face('cliffa', 'namaqualand_cliff_02', 'namaqualand_cliff_02', (.108, .096, .086), .55, 41)
    face('cliffb', 'mountainside', 'mountainside', (.102, .091, .082), .55, 43)
    c, n, m = lin(load('boulder_01/textures/boulder_01_diff_1k.jpg')), load('boulder_01/textures/boulder_01_nor_gl_1k.jpg'), load('boulder_01/textures/boulder_01_arm_1k.jpg')
    skin('boulder', to_mean(c, (.112, .099, .088), .5), n, m[..., 1] * .5 + .45, m[..., 0], .85)

if want('props'):
    # In the order of tools/scans/prep_ember_props.mjs: folder, picture stem, how much of its colour the sun and the fume have left it.
    ORDER = [('Barrel_01', 'Barrel_01_explosive', .55), ('Barrel_02', 'Barrel_02', .55), ('small_lpg_tank', 'small_lpg_tank', .6), ('portable_welding_cart', 'portable_welding_cart', .6),
             ('power_box_01', 'power_box_01', .6), ('utility_box_01', 'utility_box_01', .6), ('portable_generator', 'portable_generator', .6), ('bench_vice_01', 'bench_vice_01', .7),
             ('metal_toolbox', 'metal_toolbox', .6), ('pipe_wrench', 'pipe_wrench', .7), ('steel_frame_shelves_01', 'steel_frame_shelves_01', .6), ('ladder_sectioned_01', 'ladder_sectioned_01', .6),
             ('metal_office_desk', 'metal_office_desk', .6), ('exterior_aircon_unit', 'exterior_aircon_unit_01', .7), ('concrete_road_barrier_02', 'concrete_road_barrier_02', .5), ('modular_industrial_pipes_01', 'modular_industrial_pipes_01_group02', .5)]
    C, NR = [], []
    for i, (d, stem, k) in enumerate(ORDER):
        if stem.endswith('group02') and not os.path.exists(f'{DL}/{d}/textures/{stem}_diff_1k.jpg'): stem = stem.replace('group02', 'group01')
        c, n, m = lin(load(f'{d}/textures/{stem}_diff_1k.jpg', 1024)), load(f'{d}/textures/{stem}_nor_gl_1k.jpg', 1024), load(f'{d}/textures/{stem}_arm_1k.jpg', 1024)
        L = (c @ W3)[..., None]; dust = (noise(1024, 6, 40 + i, 5) * .24 + .04)[..., None]
        c = mix(L + (c - L) * k, np.array([.13, .112, .096], np.float32), dust) * mix(1, m[..., :1], .75)
        C.append(c); NR.append(np.dstack([n[..., 0], n[..., 1], np.clip(m[..., 1] * .8 + .22, 0, 1)]))
    sheet = lambda T: np.vstack([np.hstack(T[r * 4:r * 4 + 4]) for r in range(4)])
    save(srgb(np.clip(sheet(C), .006, .86)), 'props_c', 82, 1); save(sheet(NR), 'props_n', 84, 1)
