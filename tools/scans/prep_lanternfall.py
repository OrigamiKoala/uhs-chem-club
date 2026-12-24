"""Pack Lanternfall's CC0 scans (Poly Haven, ambientCG) into public/textures/lanternfall/real/.

  python3 -I tools/scans/prep_lanternfall.py <download dir> <out dir> [part ...]      parts: snow trod lake ice rock props (default: all)

Downloads are one folder an asset at 2K: diff.jpg, nor.jpg (OpenGL), arm.jpg, disp.* (Poly Haven), or ambientCG's own file names. Models: each
folder's 1K glTF. The assets, their authors and what was taken from each are in public/textures/lanternfall/LICENSE.md.

snow_n        wind-packed snow, 8 m: R, G the normal, B the height (0..1 over SNOW_H metres)
grain_n       snow close to, 1 m: R, G the normal, B a mask of the crystals that can glint
trod_n        snow walked on, 2.4 m; as snow_n (over TROD_H)
lake_c, _n    clear lake ice, 6 m; _n: R, G the normal, B the roughness
crack         what is seen down in the lake ice, 5 m: R fine fractures, G broad white planes, B bubbles
<skin>_c, _n  a surface (tallow/skin.js): the colour with the shade of its own cavities in it; R, G the normal, B the roughness
ice_m, _n     glacier ice in section, 5 m: _m holds a brightness round 0.5, the shade of its cavities and its white crackle (R, G, B); _n as a skin's
props_c, _n   the scanned props' pictures in one 8 x 4 sheet, in the order of prep_lanternfall_props.mjs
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
KEEP = {'snow_n': 2048, 'trod_n': 1536, 'grain_n': 1024, 'lake_c': 1024, 'crack': 1536, 'ice_n': 2048, 'ice_m': 2048, 'props_c': 3072, 'props_n': 3072}


def load(p, size=2048, mode='RGB'):
    f = glob.glob(f'{DL}/{p}.*')[0]; im = Image.open(f)
    if mode == 'L' and im.mode.startswith('I'): im = Image.fromarray((np.asarray(im) / 257).astype(np.uint8))
    im = im.convert(mode); return np.asarray(im if im.size == (size, size) else im.resize((size, size), Image.LANCZOS), np.float32) / 255
acg = lambda a, m, size=2048, mode='RGB': load(f'{a}/{a}_2K-JPG_{m}', size, mode)


def save(a, name, q, sub=0):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); fit = lambda w: im if im.width <= w else im.resize((w, im.height * w // im.width), Image.LANCZOS)
    full = KEEP.get(name, 1024); o = dict(optimize=True, progressive=True, subsampling=sub)
    fit(full).save(f'{OUT}/{name}.jpg', quality=q, **o); fit(full // 2).save(f'{OUT}/small/{name}.jpg', quality=q, **o)
    print(name, a.shape[1], os.path.getsize(f'{OUT}/{name}.jpg') // 1024, 'KB', 'mean', np.round(a.reshape(-1, a.shape[-1]).mean(0), 3), flush=True)


def blur(a, s):
    p = int(s * 4) + 2; b = np.pad(a, ((p, p), (p, p)) + ((0, 0),) * (a.ndim - 2), mode='wrap'); return cv2.GaussianBlur(b, (0, 0), s)[p:-p, p:-p]


def noise(S, cells, seed, octaves=4, gain=.5, wide=1):
    """Smooth noise that tiles, mean 0.5. `wide` > 1 stretches it along x."""
    r = np.random.default_rng(seed); out = np.zeros((S, S), np.float32); a = 1.; t = 0.
    for _ in range(octaves):
        cx = max(1, round(cells / wide)); g = np.pad(r.random((cells, cx)).astype(np.float32), 3, mode='wrap'); py, px = S / cells, S / cx
        b = cv2.resize(g, (round((cx + 6) * px), round((cells + 6) * py)), interpolation=cv2.INTER_CUBIC); out += a * b[round(3 * py):][:S, round(3 * px):][:, :S]
        t += a; a *= gain; cells *= 2
        if cells > S // 2: break
    return out / t


def tiled(a, n, S):
    """A picture laid n times across S pixels (n whole)."""
    s = -(-S // n); b = cv2.resize(a, (s, s), interpolation=cv2.INTER_AREA); b = np.tile(b, (n, n) + (1,) * (a.ndim - 2)); return cv2.resize(b, (S, S), interpolation=cv2.INTER_LINEAR) if b.shape[0] != S else b


def normal_of(h, metres):
    px = metres / h.shape[1]; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px); dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px)
    n = np.dstack([-dx, dy, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True)
code = lambda n, b: np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, b])
flat = lambda h, s=200: h - blur(h, s)


def toned(c, mean, keep):
    """A photograph brought to a mean colour (linear), keeping `keep` of its own colourfulness."""
    L = (c @ W3)[..., None]; c = L + (c - L) * keep; return c * (np.array(mean, np.float32) / c.mean((0, 1)))
def asset(a, size=2048):
    m = load(f'{a}/arm', size); return lin(load(f'{a}/diff', size)), load(f'{a}/nor', size), m[..., 1], m[..., 0]
def skin(name, c, n, ro, ao, shade=.85, q=82):
    c = np.clip(c * mix(1, ao, shade)[..., None], .008, .86); save(srgb(c), f'{name}_c', q); save(np.dstack([n[..., 0], n[..., 1], np.clip(ro, 0, 1)]), f'{name}_n', q)
    print('   mean #%02x%02x%02x' % tuple(int(v * 255) for v in srgb(c.mean((0, 1)))))


if want('snow'):
    S, M, SNOW_H = 2048, 8., .14; y, x = np.mgrid[0:S, 0:S].astype(np.float32) / S
    # Sastrugi: the wind (from the west) cuts the pack into tongues along itself, steep on the side it comes from, tapering away.
    def tongues(cells, seed, wide):
        n = noise(S, cells, seed, 2, .5, wide); n = np.clip((n - .5) * 3.4 + .5, 0, 1); lee = blur(n, 3)
        k = 90; run = lee.copy()
        for i in range(1, 9): run = np.maximum(run, np.roll(lee, i * k // 8, 1) * (1 - i / 9) ** .8)
        return run
    sas = tongues(26, 3, 5.) * smooth(.40, .66, noise(S, 3, 5, 3)) + tongues(60, 7, 6.) * .35 * smooth(.62, .38, noise(S, 4, 9, 3))
    ripple = noise(S, 90, 11, 2, .5, 3.); lum = tiled(acg('Snow010A', 'Displacement', mode='L'), 3, S); pit = tiled(acg('Snow006', 'Displacement', mode='L'), 6, S)
    h = sas * .075 + flat(lum) * .06 + (noise(S, 11, 17, 3) - .5) * .07 + flat(pit, 80) * .012 + (ripple - .5) * .012 + (noise(S, 3, 13, 3) - .5) * .05
    h = h - np.percentile(h, .1); print('snow relief', np.percentile(h, [1, 50, 99, 100])); save(code(normal_of(blur(h, .7), M), np.clip(h / SNOW_H, 0, 1)), 'snow_n', 88)
    # Grain: the photographed granules, and which of them are turned to catch a light.
    n = load('snow_floor/nor'); n2 = acg('Snow010A', 'NormalGL'); r = np.random.default_rng(3)
    g = r.random((1024, 1024)).astype(np.float32); g = np.where(g > .985, r.random((1024, 1024)), 0).astype(np.float32); g = cv2.resize(cv2.GaussianBlur(g, (0, 0), .5) * 3, (2048, 2048), interpolation=cv2.INTER_LINEAR)
    save(np.dstack([(n[..., 0] - .5) * .8 + (n2[..., 0] - .5) * .5 + .5, (n[..., 1] - .5) * .8 + (n2[..., 1] - .5) * .5 + .5, g]), 'grain_n', 88)

if want('trod'):
    M, TROD_H = 2.4, .07; h = load('snow_01/disp', mode='L'); n = load('snow_01/nor')
    save(np.dstack([n[..., 0], n[..., 1], h]), 'trod_n', 78)

if want('lake'):
    S = 2048; a, b = lin(acg('Ice003', 'Color')), lin(acg('Ice004', 'Color')); n = acg('Ice003', 'NormalGL'); n4 = acg('Ice004', 'NormalGL'); r3 = acg('Ice003', 'Roughness', mode='L'); h3 = acg('Ice003', 'Displacement', mode='L')
    k = smooth(.44, .60, noise(S, 3, 21, 4))[..., None]; La, Lb = a @ W3, b @ W3
    # The plates' white seams and clouded corners, over ice that is nearly black where it is clear.
    cloud = np.clip(mix((La - np.percentile(La, 20)) / .22, (Lb - np.percentile(Lb, 25)) / .55, k[..., 0]), 0, 1)
    c = mix(np.array([.012, .030, .038], np.float32), np.array([.34, .47, .50], np.float32), (cloud ** 1.25)[..., None])
    save(srgb(c), 'lake_c', 84); save(np.dstack([mix(n[..., :2], n4[..., :2], k) , np.clip(.05 + r3 * .30 + cloud * .25, 0, 1)]), 'lake_n', 86)
    # Down in it. Fractures: borders of two sets of plates, bowed; planes: those borders, seen as leaning sheets of white; bubbles frozen in columns.
    from scipy.spatial import cKDTree
    r = np.random.default_rng(31); yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) / S; w = lambda s, c, amt: np.stack([noise(S, c, s, 3) - .5, noise(S, c, s + 1, 3) - .5], -1) * amt; P = np.stack([xx, yy], -1)
    def border(pts, P):
        t = np.concatenate([pts + np.array([i, j]) for i in (-1, 0, 1) for j in (-1, 0, 1)]); d, k = cKDTree(t).query(P.reshape(-1, 2), k=2, workers=-1)
        s = np.linalg.norm(t[k[:, 1]] - t[k[:, 0]], axis=1); pair = np.minimum(k[:, 0] % len(pts), k[:, 1] % len(pts)) * 977 + np.maximum(k[:, 0] % len(pts), k[:, 1] % len(pts)); return ((d[:, 1] ** 2 - d[:, 0] ** 2) / (2 * s)).reshape(S, S), (np.modf(np.abs(np.sin(pair * 12.9898) * 43758.5453))[0]).reshape(S, S)
    b1, i1 = border(r.random((9, 2)), P + w(41, 4, .16) + w(43, 22, .02)); b2, i2 = border(r.random((60, 2)), P + w(51, 6, .07) + w(53, 40, .008))
    fine = np.exp(-(b1 / .0011) ** 1.2) + np.exp(-(b2 / .0007) ** 1.2) * smooth(.45, .8, i2) * .7; veil = np.exp(-b1 / (.004 + .03 * i1)) * i1 * (.35 + .9 * noise(S, 60, 57, 4)) + np.exp(-b2 / .012) * smooth(.8, .97, i2) * .5 * noise(S, 90, 59, 3)
    bub = np.zeros((S, S), np.float32); keepout = noise(S, 5, 61, 3)
    for _ in range(2600):
        u, v = r.random(2) * S
        if keepout[int(v), int(u)] < .53: continue
        rad = 2 + r.gamma(1.6, 3.4)
        for a in (-S, 0, S):
            for q in (-S, 0, S):
                if -40 < u + a < S + 40 and -40 < v + q < S + 40: cv2.circle(bub, (int(u + a), int(v + q)), int(rad), float(.35 + .65 * r.random()), -1, cv2.LINE_AA)
    save(np.dstack([np.clip(blur(fine, .6), 0, 1), np.clip(blur(veil, 1.2), 0, 1), blur(bub, 1.1)]), 'crack', 84)

if want('ice'):
    S, M = 2048, 5.
    # Glacier ice in section breaks as clean stone does, in upright shells and faces: the relief is two marble cliffs', polished by melt; the colour is ice's own.
    h1, h5 = load('marble_cliff_01/disp', mode='L'), load('marble_cliff_05/disp', mode='L'); sc = noise(S, 26, 71, 2, .5, 1.6); scal = 1 - np.abs(sc * 2 - 1) ** .7
    h = flat(h1, 160) * .30 + flat(h5, 160) * .28 + scal * .02; n = normal_of(blur(h, 2.2), M) ; f = normal_of(blur(load('marble_cliff_05/disp', mode='L') * .28, .8), M); nn = np.dstack([n[..., 0] * .8 + f[..., 0] * .35, n[..., 1] * .8 + f[..., 1] * .35, n[..., 2]]); nn /= np.linalg.norm(nn, axis=2, keepdims=True)
    cav = np.clip(1 - np.clip(blur(h, 16) - h, 0, None) * 9, .35, 1); lb = lin(acg('Ice004', 'Color')) @ W3; crackle = np.clip((lb - np.percentile(lb, 30)) / .5, 0, 1); edge = np.clip((h - blur(h, 9)) * 26, 0, 1)
    v = .5 + (crackle - crackle.mean()) * .42 + edge * .22 - (1 - cav) * .42 + (noise(S, 6, 73, 5) - .5) * .28
    save(np.dstack([v, cav, crackle]), 'ice_m', 84); save(code(nn, np.clip(.22 + crackle * .28 + (1 - cav) * .25 + (noise(S, 9, 75, 4) - .5) * .3, .06, .9)), 'ice_n', 86)

if want('rock'):
    c, n, ro, ao = asset('rock_face_04'); skin('bedrock', toned(c, (.105, .102, .102), .32), n, ro, ao, 1.)
    c, n, ro, ao = asset('rock_face_03'); skin('boulder', toned(c, (.20, .192, .182), .30), n, ro, ao, 1.)
    c, n, ro, ao = asset('gray_rocks'); g = np.clip(c[..., 1] - np.maximum(c[..., 0], c[..., 2]) * 1.02, 0, 1); c = np.where(g[..., None] > 0, (c @ W3)[..., None], c); d, dn, dr, da = asset('rocks_ground_02')
    k = smooth(.40, .58, noise(2048, 5, 81, 5))[..., None]; skin('till', mix(toned(d, (.17, .162, .152), .3), toned(c, (.215, .21, .205), .3), k), mix(dn, n, k), mix(dr, ro, k[..., 0]), mix(da, ao, k[..., 0]), 1.)
    c, n, ro, ao = asset('rock_wall_10'); skin('stack', toned(c, (.165, .158, .150), .28), n, ro, ao, 1.)

if want('props'):
    ORDER = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'prep_lanternfall_props.txt')).read().split('\n'); ORDER = [l.split()[1] for l in ORDER if l and l[0] != '#' and 'bare' not in l.split()[2:]]
    C, N = [], []
    for i, a in enumerate(ORDER):
        d, _, stem = a.partition('/'); T = glob.glob(f'{DL}/{d}/textures/*_diff_1k.*') if not stem else glob.glob(f'{DL}/{d}/textures/{stem}_diff_1k.*') or glob.glob(f'{DL}/{d}/textures/*_diff_1k.*'); f = sorted(T)[0]; q = f.rsplit('_diff_1k', 1)[0]; pic = lambda k: glob.glob(f'{q}_{k}_1k.*')
        im = lambda g: np.asarray(Image.open(g[0]).convert('RGB').resize((512, 512), Image.LANCZOS), np.float32) / 255; c, n = lin(im(pic('diff'))), im(pic('nor_gl')); m = im(pic('arm')) if pic('arm') else np.dstack([np.ones((512, 512)), im(pic('rough') or pic('roughness'))[..., 0], np.zeros((512, 512))])
        L = (c @ W3)[..., None]; rime = (np.clip(noise(512, 7, 90 + i, 5) - .52, 0, 1) * 1.1)[..., None]; c = mix(L + (c - L) * .82, np.array([.70, .74, .78], np.float32), rime) * mix(1, m[..., :1], .7).astype(np.float32)
        C.append(c); N.append(np.dstack([n[..., 0], n[..., 1], np.clip(m[..., 1] * .85 + .12, 0, 1)]))
    while len(C) < 32: C.append(np.full((512, 512, 3), .3, np.float32)); N.append(np.full((512, 512, 3), .5, np.float32))
    sheet = lambda T: np.vstack([np.hstack(T[r * 8:r * 8 + 8]) for r in range(4)]); save(srgb(np.clip(sheet(C), .008, .86)), 'props_c', 82, 1); save(sheet(N), 'props_n', 84, 1)
