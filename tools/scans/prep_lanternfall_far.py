"""Make Lanternfall's far country and stars: public/textures/lanternfall/real/{far.bin, far_c.jpg, far_n.jpg, stars.bin, milky.jpg}.

  python3 -I tools/scans/prep_lanternfall_far.py <dem.npz> <sky.hdr> <out dir> [mountains|sky ...]

dem.npz      H (metres, north up, square), mpp (metres a pixel), from the public elevation tiles (terrarium, z 13) round the end of the
             Mendenhall Glacier in Alaska (58.43 N, 134.56 W): a lake, a glacier coming down to it, mountains on both sides, a plain to the south.
sky.hdr      rogland_clear_night, 8K equirectangular (Poly Haven).

THE MAP IS POLAR, seen from the middle of the lake. A column is a bearing (0 = north, turning east), a row a distance: R(v) metres in the real
valley. The game draws the point at a shorter distance r(v) and scales its height by r / R, so every summit stands at its true angle from the
lake though the world ends 850 m out (`src/three/lanternfall/vista.js` holds the same two curves).

far.bin      Int16, 1024 bearings x 192 distances: height over the lake, in decimetres.
far_c.jpg    8192 x 1024, row 0 the farthest: colour, sRGB, with the sky's share of light at each place in it.
far_n.jpg    8192 x 1024: R, G the world normal's x and z (0.5 = 0); B how much of the key light gets there past the ridges.
milky.jpg    2048 x 512: the sky's own glow without its stars, sqrt-coded, row 0 the zenith.
stars.bin    count, then per star Int16 x, y, z (unit direction), then Uint8 r, g, b, then Uint8 log brightness (10 bytes).
"""
import sys, os
import cv2
import numpy as np
from PIL import Image
from scipy import ndimage
dem, sky, OUT, PARTS = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
os.makedirs(f'{OUT}/small', exist_ok=True)
want = lambda p: not PARTS or p in PARTS
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)


def save(a, name, q, small=2):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
    if im.width == 8192: im = im.resize((6144, 768), Image.LANCZOS)
    im.save(f'{OUT}/{name}.jpg', quality=q, optimize=True, progressive=True, subsampling=1)
    im.resize((im.width // small, im.height // small), Image.LANCZOS).save(f'{OUT}/small/{name}.jpg', quality=q, optimize=True, progressive=True, subsampling=1)
    print(name, a.shape, os.path.getsize(f'{OUT}/{name}.jpg') // 1024, 'KB')


def noise2(shape, cell, seed, octaves=5, gain=.55):
    r = np.random.default_rng(seed); out = np.zeros(shape, np.float32); a = 1; t = 0
    for _ in range(octaves):
        g = r.random((int(shape[0] / cell) + 4, int(shape[1] / cell) + 4)).astype(np.float32)
        out += a * cv2.resize(g, (int(g.shape[1] * cell) + 1, int(g.shape[0] * cell) + 1), interpolation=cv2.INTER_CUBIC)[int(cell):int(cell) + shape[0], int(cell):int(cell) + shape[1]]
        t += a; a *= gain; cell /= 2
        if cell < 1.5: break
    return out / t


R0, R1, NEAR, FAR = 100., 13400., 100., 850.
def real_of(r):
    """Metres in the valley for metres in the game."""
    t = (r - NEAR) / (FAR - NEAR); return r * np.exp(np.log(R1 / FAR) * t ** .8)


if want('mountains'):
    d = np.load(dem); H, mpp = d['H'], float(d['mpp']); cx, cy = 1634., 1446.
    base = float(np.median(H[1436:1457, 1624:1645])); H = H - base; print('lake', base)
    H = np.maximum(H, -6.)                                        # the sea and the river flats lie under snow, level
    # Seams between surveys: a step or a crease one pixel wide, straight for a kilometre or more, along the grid. Bridged over 80 m.
    def bridge(H):
        r = np.abs(H - (np.roll(H, 2, 0) + np.roll(H, -2, 0)) / 2) + np.abs(np.roll(H, 1, 0) - H)
        run = cv2.blur(np.minimum(r, 30), (81, 1)); beside = np.minimum(np.roll(run, 6, 0), np.roll(run, -6, 0)); seam = (run > beside * 2.0 + .8).astype(np.uint8)
        seam = cv2.dilate(cv2.morphologyEx(seam, cv2.MORPH_OPEN, np.ones((1, 61), np.uint8)), np.ones((3, 41), np.uint8)); y, x = np.nonzero(seam); out = H.copy()
        up, dn = np.zeros(H.shape, np.float32), np.zeros(H.shape, np.float32)
        for i in range(1, H.shape[0]): up[i] = np.where(seam[i], up[i - 1] + 1, 0); dn[-1 - i] = np.where(seam[-1 - i], dn[-i] + 1, 0)
        u, w = up[y, x] + 3, dn[y, x] + 3; n = H.shape[0] - 1; ya, yb = np.clip(y - u, 0, n).astype(int), np.clip(y + w, 0, n).astype(int)
        out[y, x] = (H[ya, x] * w + H[yb, x] * u) / (u + w); print('seam', len(y)); return out
    for _ in range(2): H = bridge(H); H = bridge(np.ascontiguousarray(H.T)).T.copy()
    # Between the survey's 10 m and the 3 m a near ridge shows: crags where it is steep, wind-drift where it is not.
    Z = 2; H2 = cv2.resize(cv2.GaussianBlur((H).astype(np.float32), (0, 0), .6), None, fx=Z, fy=Z, interpolation=cv2.INTER_CUBIC); px = mpp / Z
    gy, gx = np.gradient(cv2.GaussianBlur((H2).astype(np.float32), (0, 0), 2), px); steep = np.hypot(gx, gy)
    crag = noise2(H2.shape, 22, 3, 5, .62); crag = 1 - np.abs(crag * 2 - 1)
    gully = noise2(H2.shape, 9, 5, 3, .6) - .5
    H2 += (smooth(.45, 1.1, steep) * ((crag - .5) * 46 + gully * 16)).astype(np.float32) + (noise2(H2.shape, 30, 7, 4) - .5).astype(np.float32) * 5
    gy, gx = np.gradient(H2, px); nl = np.sqrt(1 + gx * gx + gy * gy); steep = np.hypot(gx, gy)
    # Snow lies up to about 50 degrees, less where the wind scours the ribs, more in the gullies between them.
    hollow = cv2.GaussianBlur((H2).astype(np.float32), (0, 0), 5) - H2; broad = cv2.GaussianBlur((H2).astype(np.float32), (0, 0), 24) - H2
    hold = .84 + np.clip(hollow * .05, -.4, .5) + np.clip(broad * .008, -.25, .35) + (noise2(H2.shape, 60, 9, 5) - .5) * .7
    rock = smooth(-.14, .16, steep - hold)
    rock = np.clip(rock - .25 * smooth(.55, .8, noise2(H2.shape, 4, 11, 2)), 0, 1)     # snow caught on ledges
    # Sky's share: horizon angle in 12 directions.
    print('horizons'); vis = np.zeros_like(H2); SUN = np.array([-40, 120, -90], np.float32); SUN /= np.linalg.norm(SUN)
    low = H2[::2, ::2]; p2 = px * 2
    def horizon(az, reach=5200):
        """Tangent of the horizon's height toward bearing az, over the half-size map."""
        out = np.full_like(low, -1e3); dx, dy = np.sin(az), -np.cos(az); s = 1.5
        while s * p2 < reach:
            out = np.maximum(out, (cv2.warpAffine(low, np.float32([[1, 0, dx * s], [0, 1, dy * s]]), low.shape[::-1], flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE) - low) / (s * p2)); s *= 1.32
        return out
    for k in range(12): vis[::2, ::2] += 1 - np.sin(np.arctan(np.maximum(horizon(k / 12 * 2 * np.pi), 0))) ** 1.0
    vis = cv2.resize(vis[::2, ::2] / 12, None, fx=2, fy=2); vis = cv2.GaussianBlur((vis).astype(np.float32), (0, 0), 1.)
    sun_az = np.arctan2(SUN[0], -SUN[2]); sun_tan = SUN[1] / np.hypot(SUN[0], SUN[2])
    lit = np.mean([smooth(-.16, .16, sun_tan - horizon(sun_az + o)) for o in (-.24, 0, .24)], axis=0); lit = cv2.resize(lit.astype(np.float32), None, fx=2, fy=2)

    W, Hh = 8192, 1024
    r = NEAR + (FAR - NEAR) * (1 - (np.arange(Hh) + .5) / Hh); R = real_of(r)[:, None]          # row 0 the farthest
    az = ((np.arange(W) + .5) / W * 2 * np.pi)[None]
    X, Y = cx * Z + np.sin(az) * R / px, cy * Z - np.cos(az) * R / px
    at = lambda a: cv2.remap(a.astype(np.float32), X.astype(np.float32), Y.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    print('polar'); foot = np.clip(np.maximum(R * 2 * np.pi / W, np.gradient(-R[:, 0])[:, None]) / px, 1, None)
    n = np.stack([-at(gx / nl), -at(gy / nl)], -1)
    k, v, hh = at(rock), at(vis), at(H2)
    rk = np.array([.115, .108, .105]) * (0.75 + .6 * at(noise2(H2.shape, 26, 13, 6, .7)))[..., None]
    sn = np.array([.80, .825, .85]) * (0.95 + .08 * at(noise2(H2.shape, 90, 15, 5)))[..., None]
    C = mix(sn, rk, k[..., None]); C = C * mix(.42, 1, v ** 1.15)[..., None]
    save(srgb(C), 'far_c', 82); save(np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, at(lit)]), 'far_n', 86)
    # The shape.
    NA, NR = 1024, 192; rr = NEAR + (FAR - NEAR) * np.arange(NR) / (NR - 1); RR = real_of(rr)[:, None]; aa = (np.arange(NA) / NA * 2 * np.pi)[None]
    sm = cv2.GaussianBlur((H2).astype(np.float32), (0, 0), 1.4); h = ndimage.map_coordinates(sm, [cy * Z - np.cos(aa) * RR / px, cx * Z + np.sin(aa) * RR / px], order=1, mode='nearest')
    np.clip(np.round(h * 10), -32000, 32000).astype('<i2').tofile(f'{OUT}/far.bin'); el = np.degrees(np.arctan2(h, RR)).max(0)
    print('horizon, degrees, every 30 from north:', np.round(el[::NA // 12], 1))

if want('sky'):
    b = open(sky, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); HH, W = int(b[i:j].split()[1]), int(b[i:j].split()[3])
    d = np.frombuffer(b[j + 1:], np.uint8); rows = HH // 2; out = np.zeros((rows, W, 4), np.uint8); k = 0
    for y in range(rows):
        k += 4
        for c in range(4):
            x = 0
            while x < W:
                n = int(d[k]); k += 1
                if n > 128: n -= 128; out[y, x:x + n, c] = d[k]; k += 1
                else: out[y, x:x + n, c] = d[k:k + n]; k += n
                x += n
    a = out[..., :3] * np.exp2(out[..., 3].astype(np.float32) - 136)[..., None]; del out
    L = a @ np.array([.2126, .7152, .0722], np.float32)
    small = a.reshape(rows // 4, 4, W // 4, 4, 3); small = np.median(small.transpose(0, 2, 1, 3, 4).reshape(rows // 4, W // 4, 16, 3), axis=2)
    bg = np.dstack([ndimage.gaussian_filter(ndimage.median_filter(small[..., c], 9, mode='wrap'), (2, 2), mode=('nearest', 'wrap')) for c in range(3)])
    bgL = ndimage.zoom(bg @ np.array([.2126, .7152, .0722]), 4, order=1)
    el = 90 - (np.arange(rows) + .5) / rows * 90
    peak = (L == ndimage.maximum_filter(L, 9)) & (L > bgL * 1.7) & (el[:, None] > 14)
    ys, xs = np.nonzero(peak); flux = np.array([np.clip(L[max(0, y - 2):y + 3, np.arange(x - 2, x + 3) % W] - bgL[y, x], 0, None).sum() for y, x in zip(ys, xs)])
    flux *= np.cos(np.radians(el[ys]))                                             # a pixel near the zenith covers less sky
    o = np.argsort(-flux)[:5200]; ys, xs, flux = ys[o], xs[o], flux[o]
    e, z = np.radians(el[ys]), (xs + .5) / W * 2 * np.pi; D = np.stack([np.sin(z) * np.cos(e), np.sin(e), -np.cos(z) * np.cos(e)], 1)
    col = np.array([a[max(0, y - 1):y + 2, np.arange(x - 1, x + 2) % W].reshape(-1, 3).max(0) for y, x in zip(ys, xs)]); col = col / col.max(1, keepdims=True); col = col ** .7
    m = np.log2(flux / flux[-1]); m = np.clip(m / m[8] * 235, 0, 255); print(len(ys), 'stars; range', flux[0] / flux[-1])
    rec = np.zeros(len(ys), dtype=[('d', '<i2', 3), ('c', 'u1', 3), ('m', 'u1')]); rec['d'] = np.round(D * 32767); rec['c'] = np.round(col * 255); rec['m'] = np.round(m)
    open(f'{OUT}/stars.bin', 'wb').write(np.uint32(len(ys)).tobytes() + rec.tobytes())
    # The glow alone: the town's light at the horizon taken off, each row brought to the same dark, what stands above it kept.
    g = bg[:, :, :]; rowlow = np.percentile(g, 62, axis=1, keepdims=True); g = np.clip(g - rowlow, 0, None); e2 = 90 - (np.arange(g.shape[0]) + .5) / g.shape[0] * 90
    g = g * smooth(22, 42, e2)[:, None, None]; lum = g.mean(2, keepdims=True); g = (lum + (g - lum) * .45) / np.percentile(lum, 99.7)
    save(np.sqrt(np.clip(np.asarray([np.asarray(Image.fromarray(g[..., c].astype(np.float32)).resize((2048, 512), Image.LANCZOS)) for c in range(3)]).transpose(1, 2, 0), 0, 1)), 'milky', 86)
