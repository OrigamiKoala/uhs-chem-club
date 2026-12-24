"""Pack Verdigris's CC0 photographs and scans (Poly Haven, ambientCG) into public/textures/verdigris/real/.

  python3 -I tools/scans/prep_verdigris.py <download dir> <out dir> [part ...]     parts: sky stone timber metal ground soft plants props (default: all)

The download dir holds one folder an asset: Poly Haven's as diff.jpg, nor.jpg (OpenGL), arm.jpg, disp.jpg at 2K (the sky: sky/<asset>_4k.hdr;
the props: their 1K glTF folders), ambientCG's 2K-JPG zips unpacked under acg/<asset>/. Assets and authors: public/textures/verdigris/LICENSE.md.

sky.jpg       the upper half of the photographed sky, 4096 x 1024, row 0 the zenith, stored as sqrt(L / 6) (verdigris/atmosphere.js squares it).
              Its sun is drawn up from 9.5 degrees to the world's 17.6 and its disc taken out: the sun light stands for it.
<skin>_c, _n  a surface (verdigris/skin.js). _c colour with the shade of its own cavities in it; _n: R, G the normal (OpenGL), and in B
              the HEIGHT for a masonry or ground skin (RELIEF there), the ROUGHNESS for any other.
boards_*      sixteen photographed boards side by side, each 1/16 of the sheet wide and 2 m long, so a deck is laid board by board.
stains.jpg    R rain running down from a coping, G damp climbing from a foot, B moss's cushions (its height).
trees.webp    two scanned trees seen from three sides and with their leaves off (render_trees.mjs), 4 x 2 cells of 512.
plants.webp   cut-out reeds, seed heads, ivy, grass and fallen leaves with their own alpha (PLANTS in verdigris/growth.js gives the cells).
props_*       the scanned props' pictures in one 4 x 4 sheet, in the order of prep_verdigris_props.mjs.
"""
import sys, os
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
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t
blur = lambda a, s: ndimage.gaussian_filter(a, s, mode='wrap')

# What each is kept at, set last (docs/plans/verdigris-photoreal.md, the optimizing).
KEEP = {'sky': 4096, **dict.fromkeys(['wall_c', 'wall_n', 'mend_c', 'boards_c', 'props_c', 'plants', 'trees'], 2048)}
FULL = 1024


def load(p, size=None, mode='RGB'):
    im = Image.open(f'{DL}/{p}')
    if mode == 'L' and im.mode.startswith('I'): im = Image.fromarray((np.asarray(im) / 257).astype(np.uint8))
    im = im.convert(mode)
    if size and im.size != (size, size): im = im.resize((size, size), Image.LANCZOS)
    return np.asarray(im, np.float32) / 255


def save(a, name, q, sub=0, ext='jpg'):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
    fit = lambda w: im if im.width <= w else im.resize((w, im.height * w // im.width), Image.LANCZOS)
    full = KEEP.get(name, FULL)
    opts = dict(optimize=True, progressive=True, subsampling=sub) if ext == 'jpg' else dict(method=6, alpha_quality=90)
    for w, d in ((full, OUT), (full // 2, f'{OUT}/small')): fit(w).save(f'{d}/{name}.{ext}', quality=q, **opts)
    print(name, im.size, '->', min(full, im.width), os.path.getsize(f'{OUT}/{name}.{ext}') // 1024, 'KB', flush=True)


def noise(size, cells, seed, octaves=4, gain=.5):
    """Smooth noise that tiles, mean 0.5."""
    r = np.random.default_rng(seed); out = np.zeros((size, size), np.float32); a = 1.; t = 0.
    for _ in range(octaves):
        g = r.random((cells, cells)).astype(np.float32)
        z = ndimage.zoom(np.pad(g, 3, mode='wrap'), size / cells, order=3, mode='grid-wrap', grid_mode=True); o = round(3 * size / cells)
        out += a * z[o:o + size, o:o + size]; t += a; a *= gain; cells *= 2
        if cells > size // 2: break
    return out / t


def stretch(a, lo=1, hi=99):
    p, q = np.percentile(a, [lo, hi]); return np.clip((a - p) / (q - p), 0, 1)


def to_mean(c, mean, sat=1., gain=1.):
    """The photo's colour moved to a mean (linear), its saturation and its contrast scaled."""
    L = (c @ W3)[..., None]; c = L + (c - L) * sat; m = np.maximum(c.mean((0, 1)), 1e-4)
    c = np.clip(c, 1e-4, None) / m
    return (c ** gain) / (c ** gain).mean((0, 1)) * np.array(mean, np.float32)


def asset(a, size=2048):
    c, n, m = lin(load(f'{a}/diff.jpg', size)), load(f'{a}/nor.jpg', size), load(f'{a}/arm.jpg', size)
    h = stretch(load(f'{a}/disp.jpg', size, 'L'), .3, 99.7) if os.path.exists(f'{DL}/{a}/disp.jpg') else None
    return c, n[..., :2], m[..., 1], m[..., 0], h


def skin(name, C, n, b, ao=None, kao=.7, q=82, qn=86):
    """C linear colour, n normal as 0..1 xy, b the B channel (height or roughness)."""
    if ao is not None: C = C * mix(1, ao, kao)[..., None]
    C = np.clip(C, .004, .86)
    m = srgb(C.mean((0, 1))); print(f'{name} mean linear {np.round(C.mean((0, 1)), 3)} srgb 0x' + ''.join('%02x' % int(v * 255 + .5) for v in m))
    save(srgb(C), name + '_c', q, 1); save(np.dstack([n[..., 0], n[..., 1], b]), name + '_n', qn, 0)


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
    a = read_hdr(f'{DL}/sky/evening_road_01_puresky_4k.hdr'); H, W = a.shape[:2]; H2 = H // 2
    L = a @ W3; y, x = np.unravel_index(ndimage.gaussian_filter(L, 6).argmax(), L.shape)
    print('sun at u', x / W, 'elevation', 90 - y / H * 180)
    s0, s1 = 90 - y / H * 180, 17.6
    # Elevation drawn up so the photo's sun stands where the world's does, the zenith and the horizon where they were.
    el = 90 - (np.arange(H2) + .5) / H2 * 90
    src = np.interp(el, [0, s1, 45, 90], [0.3, s0, 38, 90])
    rows = (90 - src) / 90 * H2 - .5
    a = np.dstack([ndimage.map_coordinates(a[:H2 + 8, :, k], np.meshgrid(rows, np.arange(W), indexing='ij'), order=1, mode='nearest') for k in range(3)]).astype(np.float32)
    # The hot core taken down to the cloud round it (the sun light stands for it), the evening's blue thinned by the marsh's damp air.
    Lm = a @ W3; k = np.minimum(1, 5.4 / np.maximum(Lm, 1e-3)); a *= k[..., None]
    g = (a @ W3)[..., None]; a = g + (a - g) * .72
    a *= np.array([1.03, 1.0, .93], np.float32)
    e = el[:, None, None]
    low = ndimage.gaussian_filter(a, (30, 160, 0), mode=['nearest', 'wrap', 'nearest'])[(el > 3) & (el < 9)].mean(0)[None]
    glow = np.array([.86, .88, .80], np.float32)
    a = mix(a, low * glow, .62 * np.exp(-e / 5.5))
    a *= 1.0 / (a[(el > 4) & (el < 25)] @ W3).mean() * .62
    print('horizon', a[-20:].mean((0, 1)), 'zenith', a[:200].mean((0, 1)), 'max', a.max())
    save(np.sqrt(np.clip(a / 6, 0, 1)), 'sky', 90)

if want('stone'):
    # The curtain and the towers: coursed rubble, greyed and greened by a wet place.
    c, n, r, ao, h = asset('castle_wall_slates'); skin('wall', to_mean(c, (.235, .225, .180), .62), n, h, ao, .6)
    # What it was mended with: squarer stone in a paler mortar (verdigris/skin.js lays it over the first in patches).
    c, n, r, ao, h = asset('castle_wall_varriation'); skin('mend', to_mean(c, (.215, .205, .170), .75), n, h, ao, .6)
    # Dressed blocks: footings, piers, courses.
    c, n, r, ao, h = asset('rock_tile_floor'); skin('dressed', to_mean(c, (.245, .235, .195), .8, 1.15), n, h, ao, .7)
    # One weathered face grown over with lichen: copings, merlons, sills.
    c, n, r, ao, h = asset('mossy_rock'); skin('cap', to_mean(c, (.215, .215, .165), .72), n, h, ao, .6)
    # The vaults' brick, its red gone brown under a century of lime.
    c, n, r, ao, h = asset('castle_brick_07'); lime = smooth(.45, .75, noise(2048, 5, 7, 5))[..., None] * .30
    skin('brick', mix(to_mean(c, (.180, .142, .110), .26), np.array([.36, .34, .29], np.float32) * (.55 + .6 * h[..., None]), lime), n, h, ao, .7)
    # The floors' flags, dark with damp in their joints.
    # (That scan's height is empty: its cavities' shade and its brightness stand for it.)
    c, n, r, ao, _ = asset('medieval_blocks_03'); h = stretch(blur(ao, 2) + .5 * (lambda L: L / blur(L, 60))(blur(c @ W3, 3)))
    skin('flags', to_mean(c, (.165, .152, .122), .6), n, h, ao, .8)
    # Salt grown over stone to the old water line.
    c, n, r, ao, h = asset('coral_mud_01'); l = (c @ W3)[..., None]; l = l / l.mean()
    skin('salt', np.clip(np.array([.60, .59, .54], np.float32) * (.55 + .45 * l) * mix(np.array([1., .93, .80], np.float32), 1., smooth(.3, .7, noise(2048, 6, 9, 5))[..., None]), 0, .82), n, h, ao, .7)
    a = f'{DL}/acg/Leaking003/Leaking003_2K-JPG_Opacity.jpg'; b = f'{DL}/acg/Leaking007/Leaking007_2K-JPG_Opacity.jpg'; m = f'{DL}/acg/Moss002/Moss002_2K-JPG_Displacement.jpg'
    g = lambda p: np.asarray(Image.open(p).convert('L').resize((1024, 1024), Image.LANCZOS), np.float32) / 255
    mo = stretch(g(m), .5, 99.5); save(np.dstack([stretch(g(a), 1, 99), stretch(g(b), 1, 99.5), mo]), 'stains', 88)

if want('timber'):
    # Sixteen boards: eight from one photographed deck, five from another, three grey ones, straightened to one width. A dark gap is left out.
    S = 2048; wid = S // 16; C, N, R = np.zeros((S, S, 3), np.float32), np.zeros((S, S, 2), np.float32), np.zeros((S, S), np.float32)
    cut = [('weathered_planks', x0 + 14, x1 - 14, 1.) for x0, x1 in zip((123, 343, 572, 804, 1031, 1262, 1493, 1723), (343, 572, 804, 1031, 1262, 1493, 1723, 1947))]
    cut += [('old_planks_02', x0 + 16, x1 - 16, .82) for x0, x1 in zip((45, 336, 642, 934, 1223), (336, 642, 934, 1223, 1491))]
    cut += [('wood_planks_grey', x0, x1, 1.05) for x0, x1 in ((24, 396), (436, 808), (846, 1200))]
    order = np.random.default_rng(3).permutation(16); got = {}
    for i, k in enumerate(order):
        a, x0, x1, gain = cut[k]
        if a not in got: got[a] = asset(a)
        c, n, r, ao, h = got[a]; ze = lambda q: np.asarray(Image.fromarray(q[:, x0:x1]).resize((wid, S), Image.LANCZOS), np.float32)
        s = slice(i * wid, (i + 1) * wid); cc = np.dstack([ze(c[..., j]) for j in range(3)]) * ze(mix(1, ao, .5))[..., None]
        L = (cc @ W3)[..., None]; cc = L + (cc - L) * .7; cc = cc / cc.mean((0, 1)) * np.array([.168, .152, .124], np.float32) * (.78 + .44 * np.random.default_rng(k).random()) * gain
        C[:, s] = cc; N[:, s] = np.dstack([ze(n[..., j]) for j in range(2)]); R[:, s] = ze(r)
    skin('boards', C, N, np.clip(R * .5 + .42, 0, 1))
    # One split grey oak face: posts, piles, beams, rails.
    c, n, r, ao, h = asset('rough_wood'); skin('oak', to_mean(c, (.150, .134, .108), .8), n, np.clip(r, .5, 1), ao, .6)
    c, n, r, ao, h = asset('bark_brown_02'); skin('bark', to_mean(c, (.120, .112, .090), .55), n, np.clip(r, .6, 1), ao, .7)

if want('metal'):
    # COPPER GONE GREEN. A photographed corroded sheet: where it is sound it wears the pale patina, where it has rusted the bare brown metal
    # shows; paler runs lie down it.
    c, n, r, ao, h = asset('rusty_metal_sheet'); L = c @ W3; red = stretch((c[..., 0] - c[..., 2]) / (c.sum(2) + 1e-3), 2, 98)
    fine = L / blur(L, 24); wide = noise(2048, 4, 21, 5); runs = ndimage.gaussian_filter1d(noise(2048, 60, 22, 3), 120, axis=0, mode='wrap'); runs = stretch(runs)
    pat = mix(np.array([.125, .215, .180], np.float32), np.array([.235, .335, .285], np.float32), np.clip(wide * 1.3 - .25 + (runs - .5) * .5, 0, 1)[..., None])
    bare = np.array([.085, .062, .043], np.float32); w = smooth(.52, .86, red + (wide - .5) * .5)[..., None]
    skin('copper', mix(pat, bare, w * .85) * np.clip(fine, .4, 1.7)[..., None], n, np.clip(.82 - .32 * w[..., 0], 0, 1), ao, .5)
    # Paint chipped to rust: the paint is grey here, and a material's colour paints it (the rust goes with it, a little).
    c, n, r, ao, h = asset('rusty_metal_04'); skin('chipped', to_mean(c, (.150, .125, .108), .75), n, r, ao, .5)
    c, n, r, ao, h = asset('green_metal_rust'); L = (c @ W3); rust = smooth(.02, .10, (c[..., 0] - c[..., 1] * .92) / (L + .02))[..., None]
    skin('paint', mix((L / L.mean() * .52)[..., None] * np.ones(3, np.float32), np.array([.24, .13, .065], np.float32), rust), n, r, ao, .5)
    c, n, r, ao, h = asset('rust_coarse_01'); skin('rust', to_mean(c, (.160, .088, .052), .7), n, np.clip(r, .45, 1), ao, .5)
    # Cast iron: the same corrosion, black.
    skin('iron', to_mean(c, (.062, .054, .047), .42, 1.1), n, np.clip(r * .85, .4, 1), ao, .5)

if want('ground'):
    c, n, r, ao, h = asset('brown_mud_03'); c2, n2, r2, ao2, h2 = asset('mud_forest'); t = smooth(.42, .58, noise(2048, 5, 31, 4) + (h2 - .5) * .35)
    skin('mud', mix(to_mean(c, (.085, .074, .052), .8), to_mean(c2, (.080, .064, .040), .7), t[..., None]), mix(n, n2, t[..., None]), mix(h, h2, t), mix(ao, ao2, t), .7)
    c, n, r, ao, h = asset('brown_mud_leaves_01'); m = lin(np.asarray(Image.open(f'{DL}/acg/Moss004/Moss004_2K-JPG_Color.jpg').convert('RGB'), np.float32) / 255)
    skin('turf', mix(to_mean(c, (.105, .108, .046), .75), to_mean(m, (.070, .095, .030), .75), smooth(.45, .7, noise(2048, 6, 33, 4))[..., None]), n, h, ao, .7)

if want('soft'):
    c, n, r, ao, h = asset('hessian_230'); skin('sacking', to_mean(c, (.36, .32, .24), .7), n, np.clip(r, .7, 1), ao, .6)

if want('plants'):
    # 2048 square, straight alpha, the colour bled out past every edge. Top half: fifteen strips 1024 tall (growth.js PLANTS): eleven leaf blades 88
    # wide, straightened along their midrib, then four seed heads 256 wide. Below: a row of eight ivy leaves, a row of eight fallen
    # leaves (256 each), then four tufts of grass (512 each).
    S = 2048; A = np.zeros((S, S, 4), np.float32)
    def cut(a, rot=False):
        c = lin(load(f'acg/{a}/{a}_2K-JPG_Color.jpg')); m = load(f'acg/{a}/{a}_2K-JPG_Opacity.jpg', mode='L')
        if rot: c, m = np.rot90(c, 1), np.rot90(m, 1)
        lab, n = ndimage.label(ndimage.binary_dilation(m > .4, iterations=3)); out = []
        for i, s in enumerate(ndimage.find_objects(lab)):
            k = m[s] * (lab[s] == i + 1)
            if k.sum() > 2500: out.append((c[s], k, s))
        return out
    def bleed(c, m):
        i = ndimage.distance_transform_edt(m < .75, return_distances=False, return_indices=True); return c[i[0], i[1]]
    fitimg = lambda q, w, h: np.asarray(Image.fromarray(q.astype(np.float32)).resize((w, h), Image.LANCZOS), np.float32)
    fit3 = lambda c, w, h: np.dstack([fitimg(c[..., j], w, h) for j in range(3)])
    def put(c, m, x, y, w, h, keep=True, pad=6):
        c = bleed(c, m); H, W = m.shape; iw, ih = w - 2 * pad, h - 2 * pad
        if keep: k = min(iw / W, ih / H); iw, ih = max(1, int(W * k)), max(1, int(H * k))
        ox, oy = x + (w - iw) // 2, y + h - pad - ih
        cell = np.zeros((h, w, 4), np.float32); cell[oy - y:oy - y + ih, ox - x:ox - x + iw] = np.dstack([fit3(c, iw, ih), np.clip(fitimg(m, iw, ih), 0, 1)])
        cell[..., :3] = bleed(cell[..., :3], cell[..., 3]); A[y:y + h, x:x + w] = cell
    def straight(c, m, w, h, pad=6):
        """The blade as a strip: each row taken across its own width, foot at the bottom."""
        c = bleed(c, m); rows = np.where((m > .5).sum(1) > 2)[0]; y0, y1 = rows[0], rows[-1]
        lo = np.array([np.where(m[y] > .5)[0][0] if (m[y] > .5).any() else np.nan for y in range(y0, y1 + 1)]); hi = np.array([np.where(m[y] > .5)[0][-1] if (m[y] > .5).any() else np.nan for y in range(y0, y1 + 1)])
        mid = ndimage.gaussian_filter1d(np.nan_to_num((lo + hi) / 2, nan=np.nanmean((lo + hi) / 2)), 8); half = np.percentile(np.nan_to_num(hi - lo), 92) / 2 * 1.08
        yy = np.linspace(0, len(mid) - 1, h - pad); xx = np.linspace(-1, 1, w - 2 * pad); my = np.interp(yy, np.arange(len(mid)), mid)
        co = [np.repeat((yy + y0)[:, None], len(xx), 1), my[:, None] + xx[None] * half]
        o = np.zeros((h, w, 4), np.float32); o[pad:, pad:w - pad, :3] = np.dstack([ndimage.map_coordinates(c[..., j], co, order=1, mode='nearest') for j in range(3)]); o[pad:, pad:w - pad, 3] = ndimage.map_coordinates(m, co, order=1)
        o[..., :3] = bleed(o[..., :3], o[..., 3]); return o
    # Marsh reed is a duller, yellower green than garden grass, and some of it is last year's.
    tone = lambda c, mean, sat: to_mean(c, mean, sat)
    bl = [(c, m) for c, m, s in sorted(cut('Foliage001'), key=lambda t: t[2][1].start) if m.shape[0] > 1500 and m.shape[1] < 260][:8]; bl += [(c, m) for c, m, s in cut('Foliage005', True)][:3]
    print('blades', len(bl)); greens = [(.105, .125, .045), (.12, .13, .05), (.10, .12, .05), (.13, .13, .055), (.12, .125, .045), (.105, .125, .05), (.14, .13, .06), (.11, .13, .05), (.16, .135, .07), (.20, .165, .095), (.27, .215, .125)]
    for i, (c, m) in enumerate(bl):
        o = straight(c, m, 88, 1024); w = np.clip(o[..., 3:], 0, 1); mean = (o[..., :3] * w).sum((0, 1)) / w.sum(); L = (o[..., :3] @ W3)[..., None]; Lm = mean @ W3
        # Its own colour half and its light alone half, at the reed's mean: a green photo's empty blue would come up purple.
        o[..., :3] = mix(L / Lm, np.clip(o[..., :3] / np.maximum(mean, .02), 0, 2.5), .45 if i < 8 else 0) * np.array(greens[i], np.float32); A[:1024, i * 88:i * 88 + 88] = o
    for i, (c, m, s) in enumerate([t for t in sorted(cut('Foliage002'), key=lambda t: t[2][1].start) if t[1].shape[0] > 1200][:4]): put(c * np.array([.95, .9, .85], np.float32), m, 1024 + i * 256, 0, 256, 1024)
    iv = [(c, m) for c, m, s in cut('LeafSet017')][:4] + [(np.rot90(c, 1), np.rot90(m, 1)) for c, m, s in cut('LeafSet029')][:4]; print('ivy', len(iv))
    for i, (c, m) in enumerate(iv): L = (c @ W3)[..., None]; c = (L + (c - L) * .75); k = (c * m[..., None]).sum((0, 1)) / m.sum(); put(c / k * np.array([.052, .078, .026], np.float32) * (.8 + .1 * i), m, i * 256, 1024, 256, 256)
    lf = [(np.rot90(c, 1), np.rot90(m, 1)) for c, m, s in cut('LeafSet030')][:8]
    for i, (c, m) in enumerate(lf): put(c * .55, m, i * 256, 1280, 256, 256)
    r = np.random.default_rng(12); gr = [t[:2] for t in cut('Foliage006') if t[1].shape[0] > 500] + bl[:4]
    for t in range(4):
        w, h = 512, 512; C, M = np.zeros((h, w, 3), np.float32), np.zeros((h, w), np.float32)
        for k in range(46):
            c, m = gr[r.integers(len(gr))]; H = int(h * (.35 + .62 * r.random() ** .7)); W = max(5, int(m.shape[1] * H / m.shape[0] * (.5 + .4 * r.random())))
            ang = (r.random() - .5) * 70; cc, mm = fit3(bleed(c, m), W, H), fitimg(m, W, H); big = max(H, W) * 2 + 4; pc = np.zeros((big, big, 4), np.float32); pc[big // 2 - H:big // 2, big // 2 - W // 2:big // 2 - W // 2 + W] = np.dstack([cc, mm])
            pc = np.dstack([np.asarray(Image.fromarray(pc[..., j]).rotate(ang, Image.BICUBIC), np.float32) for j in range(4)])
            fx, fy = int(w / 2 + (r.random() - .5) * w * .34), h - 2; x0, y0 = fx - big // 2, fy - big // 2
            ys, xs = max(0, -y0), max(0, -x0); ye, xe = min(big, h - y0), min(big, w - x0); q = pc[ys:ye, xs:xe]; a = np.clip(q[..., 3:], 0, 1); s = np.s_[y0 + ys:y0 + ye, x0 + xs:x0 + xe]
            g = np.array([(.10, .125, .04), (.12, .13, .05), (.17, .15, .08), (.085, .115, .035)][r.integers(4)], np.float32); L = (q[..., :3] @ W3)[..., None]; k0 = (L * a).sum() / max(a.sum(), 1)
            shade = np.linspace(1.25, .45, h)[y0 + ys:y0 + ye][:, None, None]
            C[s] = np.where(a > .02, C[s] * (1 - a) + (L / max(k0, 1e-3)) * g * shade * a, C[s]); M[s] = np.maximum(M[s], a[..., 0])
        o = np.dstack([bleed(C / np.maximum(M, .2)[..., None], M), M]); A[1536:2048, t * 512:t * 512 + 512] = o
    A[..., :3] = srgb(np.clip(A[..., :3], 0, .8)); save(A, 'plants', 88, ext='webp')

if want('trees'):
    A = np.zeros((1024, 2048, 4), np.float32)
    for i, f in enumerate(['tree_small_02_c0', 'tree_small_02_c1', 'tree_small_02_c2', 'tree_small_02_bare', 'island_tree_02_c0', 'island_tree_02_c1', 'island_tree_02_c2', 'island_tree_02_bare']):
        a = np.asarray(Image.open(f'{DL}/trees/{f}.png').convert('RGBA'), np.float32) / 255; c, m = lin(a[..., :3]), a[..., 3]
        L = (c @ W3)[..., None]; c = (L + (c - L) * .7) * np.array([1.08, 1.0, .85], np.float32)
        if 'bare' in f: c = mix(L * np.array([1.05, 1., .92], np.float32), c, .3) * 1.1
        j = ndimage.distance_transform_edt(m < .9, return_distances=False, return_indices=True); c = c[j[0], j[1]]
        t = np.dstack([np.asarray(Image.fromarray(q).resize((512, 512), Image.BOX)) for q in (*np.moveaxis(c, 2, 0), m)]); y, x = i // 4 * 512, i % 4 * 512
        A[y:y + 512, x:x + 512] = t; print(f, np.round((t[..., :3] * t[..., 3:]).sum((0, 1)) / t[..., 3].sum(), 3))
    A[..., :3] = srgb(np.clip(A[..., :3], 0, 1)); save(A, 'trees', 88, ext='webp')

if want('props'):
    import json
    ORDER = ['wooden_barrels_01', 'wine_barrel_01', 'wooden_bucket_01', 'wooden_bucket_02', 'Lantern_01', 'wooden_crate_01', 'metal_jug', 'brass_pot_01', 'wooden_stool_01', 'wooden_table_02', 'tree_stump_02', 'dead_tree_trunk_02', 'rock_moss_set_02', 'industrial_wall_lamp', 'wooden_ladder', 'dead_tree_trunk']
    S = 1024; C, N = np.zeros((4 * S, 4 * S, 3), np.float32), np.zeros((4 * S, 4 * S, 3), np.float32)
    for i, a in enumerate(ORDER):
        g = json.load(open(f'{DL}/{a}/{a}.gltf')); im = lambda t: g['images'][g['textures'][t['index']]['source']]['uri']; mt = g['materials'][0]; p = mt['pbrMetallicRoughness']
        c, n, m = lin(load(f"{a}/{im(p['baseColorTexture'])}", S)), load(f"{a}/{im(mt['normalTexture'])}", S), load(f"{a}/{im(p['metallicRoughnessTexture'])}", S)
        # Everything of wood here has stood in the wet: its varnish gone, its red with it.
        L = (c @ W3)[..., None]; wood = i in (0, 1, 2, 3, 5, 8, 9, 14); c = L + (c - L) * (.38 if wood else .8); c = c * mix(1, m[..., 0], .6)[..., None] * (1.15 if wood else 1); y, x = i // 4 * S, i % 4 * S; print(a, np.round(c.mean((0, 1)), 3))
        C[y:y + S, x:x + S] = srgb(np.clip(c, 0, .8)); N[y:y + S, x:x + S] = np.dstack([n[..., 0], n[..., 1], m[..., 1]])
    save(C, 'props_c', 82, 1); save(N, 'props_n', 86, 0)
