"""Pack Thornmere's CC0 photographs (sky, ground, bark, scan skins, leaves) into public/textures/thornmere/real/.

  python3 -I tools/scans/prep_images.py <download dir> <out dir>          (downloads: see LICENSE.md for the assets)

sky.jpg      the upper half of the photographed sky (elevation 0 to 90), 4096 x 1024. Linear light is stored as sqrt(L / 6), so the bright
             break in the cloud (6 times the rest) survives in 8 bits; thornmere/atmosphere.js squares it back.
<layer>_c    colour; <layer>_n: R, G the normal's x and y (OpenGL), B the height, so a ground layer is two files.
bark         <name>_diff, _nor, _arm, as every other pack (materials/texture-pack.js).
scan skins   the same three, 1K.
leaves       WebP with the cut-out in alpha, the leaf's own colour spread out past its edge so no dark rim shows when it is small.
"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
DL, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
Image.MAX_IMAGE_PIXELS = None
W3 = np.array([.2126, .7152, .0722], np.float32)


def load(p, size=None, mode='RGB'):
    im = Image.open(f'{DL}/{p}')
    if mode == 'L' and im.mode.startswith('I'): im = Image.fromarray((np.asarray(im) / 257).astype(np.uint8))
    im = im.convert(mode)
    if size and im.size != size: im = im.resize(size, Image.LANCZOS)
    return np.asarray(im, np.float32) / 255


def save(a, name, q, sub=0):
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.jpg', quality=q, optimize=True, progressive=True, subsampling=sub)
    print(name, os.path.getsize(f'{OUT}/{name}.jpg') // 1024, 'KB')


def grade(c, sat=1., mean=None, tint=(1, 1, 1), contrast=1.):
    lum = (c @ W3)[..., None]
    c = lum + (c - lum) * sat
    m = c.mean()
    c = (c - m) * contrast + m
    return np.clip(c * ((mean or m) / c.mean()) * np.array(tint, np.float32), .012, .93)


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


sky = read_hdr(f'{DL}/kloofendal_overcast_puresky/kloofendal_overcast_puresky_4k.hdr')[:1024]
save(np.sqrt(np.clip(sky / 6, 0, 1)), 'sky', 90)

# GROUND. Mud is peat-black under a grey-brown skin; litter is what falls from the trees; moss is the living edge.
for name, asset, g in (('mud', 'brown_mud_03', dict(sat=.55, mean=.30, contrast=1.05)), ('litter', 'mud_forest', dict(sat=.8, mean=.21, contrast=1.1)),
                       ('moss', 'brown_mud_leaves_01', dict(sat=.72, mean=.27, tint=(.92, 1.0, .86)))):
    save(grade(load(f'{asset}/diff.jpg', (2048, 2048)), **g), f'{name}_c', 80, 1)
    n = load(f'{asset}/nor.jpg', (2048, 2048)); h = load(f'{asset}/disp.jpg', (2048, 2048), 'L')
    lo, hi = np.percentile(h, [.5, 99.5]); n[..., 2] = np.clip((h - lo) / (hi - lo), 0, 1)
    save(n, f'{name}_n', 80)

for name, asset, g in (('oak', 'jolcham_oak_bark_01', dict(sat=.6, mean=.27, contrast=1.05)), ('mossbark', 'bark_brown_02', dict(sat=.75, mean=.27)),
                       ('ribbark', 'tree_bark_03', dict(sat=.55, mean=.33))):
    im = Image.open(f'{DL}/{asset}/diff.jpg'); s = (1536, round(1536 * im.height / im.width / 4) * 4)
    save(grade(load(f'{asset}/diff.jpg', s), **g), f'{name}_diff', 80, 1); save(load(f'{asset}/nor.jpg', s), f'{name}_nor', 78)
    a = load(f'{asset}/arm.jpg', (s[0] // 2, s[1] // 2)); a[..., 2] = 0; save(a, f'{name}_arm', 76)

# SCANS. Each keeps its photograph; only the soil's red is taken out where a scan brought its own ground with it.
for name, asset, mid, g in (('rocka', 'rock_moss_set_01', '', dict(sat=.6, mean=.30)), ('rockb', 'rock_moss_set_02', '', dict(sat=.8, mean=.27)),
                            ('stumpa', 'tree_stump_01', '', dict(sat=.55, mean=.27)), ('stumpb', 'tree_stump_02', '', dict(sat=.45, mean=.24)),
                            ('loga', 'dead_tree_trunk', '', dict(sat=.6, mean=.30)), ('logb', 'dead_tree_trunk_02', '', dict(sat=.5, mean=.33)),
                            ('stick', 'dry_branches_medium_01', '', dict(sat=.6, mean=.27)), ('chip', 'bark_debris_01', '', dict(sat=.6, mean=.27)),
                            ('rootsa', 'pine_roots', '_a', dict(sat=.7, mean=.23)), ('rootsb', 'pine_roots', '_b', dict(sat=.7, mean=.23)),
                            ('rootsc', 'root_cluster_02', '', dict(sat=.3, mean=.24))):
    p = f'{asset}/textures/{asset}{mid}_%s_1k.jpg'
    save(grade(load(p % 'diff'), **g), f'{name}_diff', 82, 1); save(load(p % 'nor_gl'), f'{name}_nor', 80)
    f = p % 'arm'
    if os.path.exists(f'{DL}/{f}'): a = load(f, (512, 512))
    else: r = load(p % 'rough', (512, 512)); a = np.dstack([np.ones_like(r[..., 0]), r[..., 1], r[..., 0] * 0])
    a[..., 2] = 0; save(a, f'{name}_arm', 78)


def leaves(name, diff, alpha, g, q=82):
    c = grade(load(diff), **g); a = load(alpha, (c.shape[1], c.shape[0]), 'L')
    i = ndimage.distance_transform_edt(a < .6, return_distances=False, return_indices=True)
    c = c[i[0], i[1]]
    Image.fromarray((np.dstack([c, a]) * 255 + .5).astype(np.uint8), 'RGBA').save(f'{OUT}/{name}.webp', quality=q, method=6, exact=True, alpha_quality=80)
    print(name, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB')


leaves('fern', 'fern_02/textures/fern_02_diff_1k.jpg', 'fern_02/Alpha.png', dict(sat=.7, mean=.24))
leaves('grass', 'grass_medium_01/textures/grass_medium_01_diff_1k.jpg', 'grass_medium_01/Alpha.png', dict(sat=.65))
leaves('frond', 'jacaranda_tree/leaves_diff.jpg', 'jacaranda_tree/leaves_alpha.png', dict(sat=.7))
leaves('mosstip', 'moss_01/textures/moss_01_diff_1k.jpg', 'moss_01/Alpha.png', dict(sat=.8))


def beard():
    """Hanging moss (Spanish moss), drawn strand by strand: grey-green threads that curl, fork and thin toward the tip. Four hanks side by side."""
    rng = np.random.default_rng(7); W, H, S = 1024, 1024, 2
    from PIL import ImageDraw
    img = Image.new('L', (W * S, H * S), 0); tone = Image.new('L', (W * S, H * S), 128); d, t = ImageDraw.Draw(img), ImageDraw.Draw(tone)
    for hank in range(4):
        cx = (hank + .5) * W / 4 * S; L = H * S * (.97 - .13 * hank)
        for k in range(330):
            u = rng.normal(0, .24); x = cx + u * W / 4 * S * .55; y = rng.random() ** 2 * L * .5; end = y + (L - y) * (1 - abs(u) * 1.1) * rng.uniform(.35, 1); a = rng.normal(0, .3); g = int(rng.uniform(80, 200))
            while y < end:
                a += rng.normal(0, .33); a *= .9; nx = x + np.sin(a) * 9 * S + (cx - x) * .003; ny = y + np.cos(a) * 9 * S
                w = max(1, round(2.6 * S * (1 - y / end * .6) * .7)); d.line([x, y, nx, ny], fill=255, width=w); t.line([x, y, nx, ny], fill=g, width=w)
                if rng.random() < .22: b = a + rng.choice([-1, 1]) * rng.uniform(.5, 1.2); d.line([nx, ny, nx + np.sin(b) * 16 * S, ny + np.cos(b) * 16 * S], fill=235, width=max(1, S))
                x, y = nx, ny
    a = np.asarray(img.resize((W, H), Image.LANCZOS), np.float32) / 255; g = np.asarray(tone.resize((W, H), Image.LANCZOS), np.float32) / 255
    i = ndimage.distance_transform_edt(a < .5, return_distances=False, return_indices=True); g = g[i[0], i[1]][..., None]
    c = (np.array([.23, .24, .19]) * (1 - g) + np.array([.47, .49, .40]) * g).astype(np.float32)
    Image.fromarray((np.dstack([c, a]) * 255).astype(np.uint8), 'RGBA').save(f'{OUT}/beard.webp', quality=80, method=6, exact=True, alpha_quality=80)
    print('beard', os.path.getsize(f'{OUT}/beard.webp') // 1024, 'KB')


beard()
