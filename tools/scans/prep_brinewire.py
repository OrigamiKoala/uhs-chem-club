"""Pack Brinewire's CC0 photographs (Poly Haven) into public/textures/brinewire/real/.

  python3 -I tools/scans/prep_brinewire.py <download dir> <out dir> [part ...]     parts: sky concrete stone inside ground props (default: all)

The download dir holds tex/<asset>/{diff,nor,rough,ao,disp}.jpg at 2K, sky/<asset>/<asset>.hdr at 4K, mod/<asset>/ the props' 1K glTF folders.
Assets and authors: public/textures/brinewire/LICENSE.md.

sky.jpg       the upper half of the photographed sky, 4096 x 1024, row 0 the zenith, stored as sqrt(L / 6) (brinewire/atmosphere.js squares it).
              Its sun is brought down to the world's 36 degrees and its disc taken out: the sun light stands for it.
<skin>_c, _n  a surface (brinewire/skin.js): colour with the shade of its own cavities in it; the normal (OpenGL) in R and G, the roughness in B.
props_*       the scanned props' pictures in one 3 x 3 sheet, in the order of prep_brinewire_props.mjs.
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
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t
blur = lambda a, s: ndimage.gaussian_filter(a, s, mode='wrap')
KEEP = {'sky': 4096, **dict.fromkeys(['board_c', 'board_n', 'pour_c', 'pour_n', 'rock_c', 'rock_n'], 2048)}


def load(p, size=2048, mode='RGB'):
    im = Image.open(f'{DL}/{p}')
    if mode == 'L' and im.mode.startswith('I'): im = Image.fromarray((np.asarray(im) / 257).astype(np.uint8))
    im = im.convert(mode)
    return np.asarray(im if im.size == (size, size) else im.resize((size, size), Image.LANCZOS), np.float32) / 255


def save(a, name, q, sub=0):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); full = KEEP.get(name, 1024)
    fit = lambda w: im if im.width <= w else im.resize((w, im.height * w // im.width), Image.LANCZOS)
    for w, d in ((full, OUT), (full // 2, f'{OUT}/small')): fit(w).save(f'{d}/{name}.jpg', quality=q, optimize=True, progressive=True, subsampling=sub)
    print(name, min(full, im.width), os.path.getsize(f'{OUT}/{name}.jpg') // 1024, 'KB', flush=True)


def noise(size, cells, seed, octaves=4):
    r = np.random.default_rng(seed); out = np.zeros((size, size), np.float32); a = 1.; t = 0.
    for _ in range(octaves):
        z = ndimage.zoom(np.pad(r.random((cells, cells)), 3, mode='wrap'), size / cells, order=3, mode='grid-wrap', grid_mode=True); o = round(3 * size / cells)
        out += a * z[o:o + size, o:o + size]; t += a; a *= .5; cells *= 2
    return out / t


def to_mean(c, mean, sat=1., gain=1.):
    L = (c @ W3)[..., None]; c = np.clip(L + (c - L) * sat, 1e-4, None); c = (c / c.mean((0, 1))) ** gain
    return c / c.mean((0, 1)) * np.array(mean, np.float32)


def asset(a, size=2048):
    g = lambda k, m='RGB': load(f'tex/{a}/{k}.jpg', size, m)
    return lin(g('diff')), g('nor')[..., :2], g('rough', 'L'), g('ao', 'L')


def skin(name, C, n, b, ao, kao=.7, q=82, qn=86):
    C = np.clip(C * mix(1, ao, kao)[..., None], .004, .86); m = srgb(C.mean((0, 1)))
    print(f'{name} srgb 0x' + ''.join('%02x' % int(v * 255 + .5) for v in m))
    save(srgb(C), name + '_c', q, 1); save(np.dstack([n[..., 0], n[..., 1], b]), name + '_n', qn)


def quarter(c, n, r, ao):
    """A picture turned a quarter: its normals turn with it."""
    t = lambda a: np.rot90(a).copy(); m = t(n); return t(c), np.dstack([1 - m[..., 1], m[..., 0]]), t(r), t(ao)


def read_hdr(p):
    b = open(p, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); H, W = int(b[i:j].split()[1]), int(b[i:j].split()[3])
    d = np.frombuffer(b[j + 1:], np.uint8); out = np.zeros((H, W, 4), np.uint8); k = 0
    for y in range(H // 2 + 16):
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
    a = read_hdr(f'{DL}/sky/kloofendal_48d_partly_cloudy_puresky/kloofendal_48d_partly_cloudy_puresky.hdr'); H, W = a.shape[:2]; H2 = H // 2
    L = ndimage.gaussian_filter(a[:H2] @ W3, 5); y, x = np.unravel_index(L.argmax(), L.shape); s0 = 90 - y / H * 180
    print('sun at u', round(x / W, 4), 'elevation', round(s0, 1))
    el = 90 - (np.arange(H2) + .5) / H2 * 90; src = np.interp(el, [0, 36, 90], [.3, s0, 90]); rows = (90 - src) / 90 * H2 - .5
    at = np.meshgrid(rows, np.arange(W), indexing='ij'); a = np.dstack([ndimage.map_coordinates(a[:H2 + 8, :, k], at, order=1, mode='nearest') for k in range(3)]).astype(np.float32)
    # The hot core taken down to what is round it (the sun light stands for it); the blue thinned a little by the sea's damp.
    k = np.minimum(1, 5.6 / np.maximum(a @ W3, 1e-3)); a *= k[..., None]
    g = (a @ W3)[..., None]; a = g + (a - g) * .80
    e = el[:, None, None]; low = ndimage.gaussian_filter(a, (30, 160, 0), mode=['nearest', 'wrap', 'nearest'])[(el > 4) & (el < 12)].mean(0)[None]
    a = mix(a, low * np.array([.98, .99, 1.], np.float32), .55 * np.exp(-e / 4.5))
    a *= .78 / (a[(el > 4) & (el < 60)] @ W3).mean()
    print('horizon', a[-20:].mean((0, 1)), 'zenith', a[:200].mean((0, 1)), 'max', a.max()); save(np.sqrt(np.clip(a / 6, 0, 1)), 'sky', 90)

if want('concrete'):
    # The great faces: cast against boards, laid level. Two photographed walls: the boards' grain, and the pour lines and washed-out lime.
    c, n, r, ao = quarter(*asset('wood_textured_concrete')); skin('board', to_mean(c, (.315, .298, .262), .55, 1.25), n, np.clip(r, .5, 1), ao, .8)
    c, n, r, ao = asset('concrete_layers_02'); skin('pour', to_mean(c, (.330, .315, .282), .8, 1.35), n, np.clip(r, .5, 1), ao, .8)
    c, n, r, ao = asset('concrete_wall_007'); skin('cast', to_mean(c, (.335, .318, .283), .45, 1.2), n, np.clip(r, .45, 1), ao, .8)

if want('stone'):
    c, n, r, ao = asset('factory_brick'); skin('brick', to_mean(c, (.205, .118, .080), .85, 1.1), n, np.clip(r, .6, 1), ao, .8)
    c, n, r, ao = asset('white_sandstone_blocks_02'); skin('ashlar', to_mean(c, (.330, .305, .260), .6, 1.15), n, np.clip(r, .6, 1), ao, .85)

if want('inside'):
    c, n, r, ao = asset('checkered_pavement_tiles'); skin('tiles', to_mean(c, (.165, .140, .112), .7, 1.1), n, np.clip(r * .7, .16, 1), ao, .7)
    c, n, r, ao = asset('floor_tiles_06'); skin('marble', to_mean(c, (.215, .205, .195), .7, 1.05), n, np.clip(r * .55, .12, 1), ao, .7)
    c, n, r, ao = asset('long_white_tiles'); skin('glazed', to_mean(c, (.60, .585, .53), .8), n, np.clip(r * .7, .10, 1), ao, .8)

if want('ground'):
    # Dark bedded slate with its lichen, warmed a little where it has weathered.
    c, n, r, ao = asset('lichen_rock'); c2, n2, r2, ao2 = asset('seaside_rock'); t = smooth(.35, .65, noise(2048, 4, 3, 5))
    skin('rock', mix(to_mean(c, (.170, .152, .128), .55, .8), to_mean(c2, (.150, .142, .126), .5, 1.2), t[..., None]), mix(n, n2, t[..., None]), np.clip(mix(r, r2, t), .5, 1), mix(ao, ao2, t), .8)
    c, n, r, ao = asset('withered_grass'); c2, n2, r2, ao2 = asset('aerial_grass_rock'); t = smooth(.4, .7, noise(2048, 6, 5, 5))
    skin('turf', mix(to_mean(c, (.165, .140, .078), .9, 1.3), to_mean(c2, (.110, .115, .042), .8, 1.2), t[..., None]), mix(n, n2, t[..., None]), np.clip(mix(r, r2, t), .7, 1), mix(ao, ao2, t), .9)
    c, n, r, ao = asset('brown_mud'); wet = smooth(.45, .62, noise(2048, 5, 9, 5))
    skin('mud', to_mean(c, (.150, .130, .104), .8, 1.1) * mix(1., .72, wet)[..., None], mix(n, .5, wet[..., None] * .6), mix(np.clip(r, .55, 1), .24, wet), ao, .8)

if want('props'):
    ORDER = ['ocean_buoy', 'lateral_sea_marker', 'vintage_radio_transceiver', 'wall_clock', 'SchoolChair_01', 'life_jacket', 'industrial_wall_sconce', 'old_tyre', 'wooden_barrels_01']
    S = 682; C, N = np.zeros((3 * S, 3 * S, 3), np.float32), np.zeros((3 * S, 3 * S, 3), np.float32)
    for i, a in enumerate(ORDER):
        g = json.load(open(f'{DL}/mod/{a}/{a}.gltf')); im = lambda t: f"mod/{a}/{g['images'][g['textures'][t['index']]['source']]['uri']}"; mt = next(m for m in g['materials'] if 'normalTexture' in m); p = mt['pbrMetallicRoughness']
        assert '..' not in im(mt['normalTexture'])
        c, n, m = lin(load(im(p['baseColorTexture']), S)), load(im(mt['normalTexture']), S), load(im(p['metallicRoughnessTexture']), S)
        y, x = i // 3 * S, i % 3 * S; C[y:y + S, x:x + S] = srgb(np.clip(c * mix(1, m[..., 0], .6)[..., None], 0, .8)); N[y:y + S, x:x + S] = np.dstack([n[..., 0], n[..., 1], m[..., 1]])
    save(C, 'props_c', 84, 1); save(N, 'props_n', 86)
