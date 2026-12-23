"""Weather Ember Reach's far country: water and falling rock, on a height grid, once, offline.

  node tools/scans/ember-land-grid.mjs <scratch>/land.f32
  python3 tools/scans/prep_ember_land.py <scratch>/land.f32 public/textures/ember/real      (needs numba)

The grid is the plan's own height (ember/caldera-plan.js) over the 1800 m the ground covers, 1024 cells a side. Streams are cut into it by the
stream-power law (Braun and Willett's implicit scheme), beds of hard and soft flow wear at different rates, and what stands steeper than broken
rock can lie slides. Nothing within the walk is touched: there the plan is the ground.

land.bin    the weathered height, 600 x 600, 16 bits from LO to HI metres (ember/land.js reads it)
land.jpg    one picture, 2048 x 3072, of the 1200 m that can be seen (x -600 to 600, z -790 to 410), because the ground may bind only so many.
            Its upper 2048 rows: R, G the normal's x and z; B how much sky the spot sees. Its lower 1024, the same square squeezed to half its
            height: R fallen rock and wash (0 bare face, 1 apron), G whether the sun reaches it, B the bed's hardness
"""
import sys, os
import numpy as np
from numba import njit
from PIL import Image, ImageFile
from scipy import ndimage
ImageFile.MAXBLOCK = 1 << 25
src, OUT = sys.argv[1:3]
N, W = 1024, 1800.; dx = W / N
LO, HI = -24., 330.
h0 = np.fromfile(src, np.float32).reshape(N, N).astype(np.float64)
c = (np.arange(N) + .5) / N * W - W / 2; X, Z = np.meshgrid(c, c)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def noise(cells, seed, octaves=5, gain=.5):
    r = np.random.default_rng(seed); out = np.zeros((N, N)); a = 1.; t = 0.
    for _ in range(octaves):
        g = r.random((cells + 7, cells + 7)); m = round(3 * N / cells)
        out += a * ndimage.zoom(g, N / cells, order=3)[m:m + N, m:m + N]; t += a; a *= gain; cells *= 2
    return out / t


# 0 on the walk and the benches in sight of it, 1 in the country beyond.
d = np.maximum(np.maximum(np.abs(X) - 104, Z - 98), -84 - Z)
free = smooth(0, 34, d)
hard = noise(5, 3); beds = .5 + .5 * np.sin((h0 + 26 * noise(4, 9) + X * .03) * 2 * np.pi / 15.)


@njit(cache=False)
def rivers(h, K, area0, steps, dt, dx, m, talus, free):
    N = h.shape[0]; n = N * N; f = h.ravel(); rec = np.zeros(n, np.int64); dist = np.zeros(n); A = np.zeros(n)
    for s in range(steps):
        for i in range(N):
            for j in range(N):
                k = i * N + j; rec[k] = k; dist[k] = dx; best = 0.
                if i == 0 or j == 0 or i == N - 1 or j == N - 1: continue
                for di in (-1, 0, 1):
                    for dj in (-1, 0, 1):
                        if di == 0 and dj == 0: continue
                        q = (i + di) * N + j + dj; L = dx * (1.41421356 if di and dj else 1.); g = (f[k] - f[q]) / L
                        if g > best: best = g; rec[k] = q; dist[k] = L
        order = np.argsort(-f)
        for k in range(n): A[k] = area0
        for o in order:
            if rec[o] != o: A[rec[o]] += A[o]
        for q in range(n - 1, -1, -1):
            o = order[q]; r = rec[o]
            if r != o:
                e = K.ravel()[o] * A[o] ** m * dt / dist[o] * free.ravel()[o]
                f[o] = (f[o] + e * f[r]) / (1 + e)
        # What is steeper than it can stand slides to its lowest neighbour.
        for it in range(3):
            for i in range(1, N - 1):
                for j in range(1, N - 1):
                    k = i * N + j; lo = k; L = dx; best = 0.
                    for di in (-1, 0, 1):
                        for dj in (-1, 0, 1):
                            q = (i + di) * N + j + dj; Lq = dx * (1.41421356 if di and dj else 1.); g = (f[k] - f[q]) / Lq
                            if g > best: best = g; lo = q; L = Lq
                    t = talus.ravel()[k]
                    if best > t:
                        mv = (best - t) * L * .22 * min(free.ravel()[k], free.ravel()[lo]); f[k] -= mv; f[lo] += mv
    return f.reshape(N, N), A.reshape(N, N)


K = (.004 + .022 * hard) * (.25 + 1.5 * (1 - beds)); talus = .72 + 1.9 * smooth(.35, .8, beds) * smooth(.3, .65, hard)
# The cone is loose scoria, not flows, and young: no stream has worked on it. Its rills are drawn (below), straight down its sides.
cone = smooth(158, 146, np.hypot(X - 130, Z + 354)); keep = free * (1 - cone)
# Buttresses, bays and old slides, so the water finds no even slope to comb.
wall = smooth(8, 60, h0) * keep
h = h0 + (noise(120, 21, 3) - .5) * 1.6 * keep + ((noise(18, 23, 3) - .5) * 88 + (noise(64, 25, 3) - .5) * 26) * wall
lake = ((X + 14) / 92) ** 2 + ((Z + 174) / 74) ** 2 < .86
h, A = rivers(h, K, dx * dx, 26, 6., dx, .45, talus, keep)
h = np.where(lake, h0, h); h = h0 + (h - h0) * keep
# Fallen rock: where the ground stands above what the same place was, or lies near the angle broken rock lies at, under a face.
gz, gx = np.gradient(h, dx); slope = np.hypot(gx, gz)
gain = ndimage.gaussian_filter(h - h0, 2); steep = ndimage.maximum_filter(slope, 25)
apron = np.clip(smooth(1.05, .62, slope) * smooth(.8, 1.3, steep) + smooth(0, 3, gain) * smooth(1.2, .7, slope), 0, 1) * free
print('height', h.min(), h.max(), 'moved', np.abs(h - h0).mean(), 'slope', np.percentile(slope, [50, 90, 99]))
os.makedirs(f'{OUT}/small', exist_ok=True)
M = 600
q = ndimage.zoom(h, M / N, order=1, grid_mode=True, mode='nearest')
np.clip((q - LO) / (HI - LO) * 65535 + .5, 0, 65535).astype('<u2').tofile(f'{OUT}/land.bin')
# The picture carries what the mesh is too coarse for: finer rills down every face, along the way water runs.
S = 2048; P = 1200.; cc = (np.arange(S) + .5) / S * P; at = np.meshgrid((cc - 790 + W / 2) / dx - .5, (cc - 600 + W / 2) / dx - .5, indexing='ij')
see = lambda a, o=1: ndimage.map_coordinates(a, at, order=o, mode='nearest')
fine, fr = see(h, 3), see(free)
gz, gx = np.gradient(fine, P / S); sl = np.hypot(gx, gz)
big = np.random.default_rng(5); r = big.random((S, S)); rough = sum(ndimage.gaussian_filter(r, s) / ndimage.gaussian_filter(r, s).std() * a for s, a in ((.9, .06), (2, .13), (5, .30), (12, .55)))
# Beds: a column of flows, no two as thick, each standing out from the face or eaten back; bent a little along the wall and lost here and there.
col = np.random.default_rng(12); prof = np.zeros(4200); y0 = 0
while y0 < 4100:
    t0 = int(col.gamma(2.2, 26)) + 12; prof[y0:y0 + t0] = col.normal(0, 1); y0 += t0
prof = ndimage.gaussian_filter1d(prof, 5)
lift = lambda s, a: (lambda g: g / g.std() * a)(ndimage.gaussian_filter(r, s))
bed = np.interp(fine + 30 + lift(60, 7) + lift(18, 1.5), np.arange(4200) / 10., prof) * 1.15 * smooth(-.6, .9, lift(34, 1) + .5)
fine = fine + (rough * smooth(.1, 1.1, sl) * (1 - .8 * see(cone)) + bed * smooth(.6, 1.3, sl) * (1 - see(cone))) * fr
cz, cx = np.meshgrid(cc - 790 + 354, cc - 600 - 130, indexing='ij'); rr = np.hypot(cx, cz); an = np.arctan2(cz, cx)
pick = lambda g, a, r: ndimage.map_coordinates(np.pad(g, 4, mode='wrap'), [(a / (2 * np.pi) % 1) * g.shape[0] + 4, np.clip(r / 146, 0, 1) * (g.shape[1] - 1) + 4], order=3)
gr = np.random.default_rng(8); wob = an + .06 * (pick(gr.random((24, 6)), an, rr) - .5)
rill = sum(np.abs(pick(gr.random((n, 4)), wob, rr) - .5) * -a for n, a in ((70, 3.2), (170, 1.6), (380, .7)))
fine = fine + rill * smooth(30, 60, rr) * smooth(150, 118, rr) * see(cone)
gz, gx = np.gradient(fine, P / S); n = np.dstack([-gx, np.ones_like(gx), -gz]); n /= np.linalg.norm(n, axis=2, keepdims=True)
sky = np.ones((S, S))
for a in np.arange(12) * np.pi / 6:
    hor = np.zeros((S, S))
    for t in (1.5, 3, 6, 12, 24, 48, 96, 170):
        hor = np.maximum(hor, (ndimage.shift(fine, (np.sin(a) * t, np.cos(a) * t), order=1, mode='nearest') - fine) / (t * P / S))
    sky -= (hor / np.sqrt(1 + hor * hor)) / 12
sky = np.clip(sky, 0, 1)
# Does the sun reach it? Walked toward the sun over the weathered ground, in the walk's own sun (atmosphere.js EMBER_SUN); G of the lower part.
SUN = np.array([-.82, .39, .44]); SUN /= np.linalg.norm(SUN); lit = np.ones((S, S)); st = P / S
ref = ndimage.gaussian_filter(see(h, 3), 2)
for t in 2.2 * 1.17 ** np.arange(34):
    over = ref + t * SUN[1] - ndimage.shift(ref, (-SUN[2] * t / st, -SUN[0] * t / st), order=1, mode='nearest')
    lit = np.minimum(lit, smooth(-.03 * t - .8, .03 * t + .2, over))
u8 = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
sheet = Image.new('RGB', (2048, 3072))
sheet.paste(u8(np.dstack([n[..., 0] * .5 + .5, n[..., 2] * .5 + .5, sky])).resize((2048, 2048), Image.LANCZOS), (0, 0))
sheet.paste(u8(np.dstack([see(apron), lit, see(beds * .5 + hard * .5)])).resize((2048, 1024), Image.LANCZOS), (0, 2048))
opts = dict(quality=76, optimize=True, progressive=True, subsampling=0)
sheet.save(f'{OUT}/land.jpg', **opts); sheet.resize((1024, 1536), Image.LANCZOS).save(f'{OUT}/small/land.jpg', **opts)
print('land', os.path.getsize(f'{OUT}/land.jpg') // 1024, 'KB')
if len(sys.argv) > 3:
    L = np.array([-.82, .39, .44]); L /= np.linalg.norm(L); Image.fromarray((np.clip((np.clip(n @ L, 0, 1) * lit * .75 + .25) * sky, 0, 1) * 255).astype(np.uint8)).save(sys.argv[3])
