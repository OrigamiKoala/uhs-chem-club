"""Carve Lodestone's canyon out of banded iron and pack it for the game.

  node tools/scans/dump_lodestone_plan.mjs <work dir>
  python3 tools/scans/gen_lodestone_rock.py <work dir> carve            the rock at full detail -> <work dir>/fine.npz
  blender -b -P tools/scans/gen_lodestone_rock.py -- <work dir> thin 300000 100000      -> thin_<n>.npz, one for a desktop, one for a phone
  python3 tools/scans/gen_lodestone_rock.py <work dir> pack 300000 public/textures/lodestone/real/rock.bin
  python3 tools/scans/gen_lodestone_rock.py <work dir> pack 100000 public/textures/lodestone/real/small/rock.bin

THE FIELD. A point is air when it is nearer the open canyon than the wall's `setback` there, or in an alcove under its roof; the wall's setback is where the
shape comes from. The beds: level layers of their own thickness and hardness, the hard ones standing out as ledges. The joints: every bed is broken into
blocks along two directions, each block a little in or out of its neighbours. Clefts where joints open, slow bulges, a rim that has fallen back, grit banked
at the foot. Above head height a hard bed may lean out over the walk; below it the rock always keeps outside the walk's edge.

THE FILE (little endian): "LSRK", chunk count, the box the positions are in (6 floats); a table of [vertices, triangles] a chunk; then for each chunk its
positions (uint16 x 4), normals (int8 x 3, and how far the beds wave there), tones (uint8 x 4: near shade, open sky, stain, kind of stain), indices (uint16 x 3), each padded to 4 bytes.
The beds' heights and kinds go to src/three/world-data/lodestone-beds.json, which the shader (skin.js) colours them by.
"""
import sys, json, os
import numpy as np

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
WORK, WHAT = ARGS[0], ARGS[1]
H = np.array([.26, .20, .26])                                     # the carving's cell, metres
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def load_plan():
    P = json.load(open(f'{WORK}/plan.json')); g = P['grid']; a = np.fromfile(f'{WORK}/plan.bin', np.float32).reshape(3, g['nz'], g['nx'])
    return P, g, a


class Field:
    def __init__(self):
        self.P, self.g, (self.D, self.F, self.T) = load_plan()
        # E: the same distance with the alcoves counted in, for where the carving ends.
        g = self.g; xs, zs = np.meshgrid(g['x0'] + np.arange(g['nx']) * g['step'], g['z0'] + np.arange(g['nz']) * g['step']); self.E = self.D.copy()
        for A in self.P['alcoves']: q = A['rect']; self.E = np.minimum(self.E, np.hypot(np.maximum(np.maximum(q['minX'] - xs, xs - q['maxX']), 0), np.maximum(np.maximum(q['minZ'] - zs, zs - q['maxZ']), 0)).astype(np.float32))
        r = np.random.default_rng(12); self.perm = r.permutation(4096).astype(np.int32); self.val = r.random(4096).astype(np.float32)
        # The beds, from the foot of the pothole to the top of the ranges: [top, how far the bed is cut back 0..1].
        y, tops, cut = -30., [], []; hard = True
        while y < 60:
            t = r.uniform(.5, 1.9) if hard else r.uniform(.16, .8); y += t; tops.append(y); cut.append(r.uniform(0, .22) if hard else r.uniform(.45, 1.)); hard = not hard if r.random() < .86 else hard
        self.tops, self.cut = np.array(tops), np.array(cut, np.float32)

    def at2(self, A, x, z):
        g = self.g; u = np.clip((x - g['x0']) / g['step'], 0, g['nx'] - 1.001); v = np.clip((z - g['z0']) / g['step'], 0, g['nz'] - 1.001); i, j = u.astype(np.int32), v.astype(np.int32); f, h = (u - i).astype(np.float32), (v - j).astype(np.float32)
        return (A[j, i] * (1 - f) + A[j, i + 1] * f) * (1 - h) + (A[j + 1, i] * (1 - f) + A[j + 1, i + 1] * f) * h

    def hash(self, *k):
        h = np.zeros(np.broadcast(*k).shape, np.int32)
        for q in k: h = self.perm[(h + np.asarray(q, np.int64)) & 4095]
        return self.val[h]

    def noise(self, x, y, z, s=0):
        i, j, k = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32), np.floor(z).astype(np.int32); f, g, h = (x - i).astype(np.float32), (y - j).astype(np.float32), (z - k).astype(np.float32)
        f, g, h = f * f * (3 - 2 * f), g * g * (3 - 2 * g), h * h * (3 - 2 * h); out = 0
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1): out = out + self.hash(i + a + s * 57, j + b, k + c) * (f if a else 1 - f) * (g if b else 1 - g) * (h if c else 1 - h)
        return out

    def bed(self, x, y, z):
        """The bed a point is in, its cut, and how near its top or foot it is (m)."""
        w = y + .05 * x - .02 * z + (self.noise(x * .045, 0 * x, z * .045, 3) - .5) * 1.6
        k = np.searchsorted(self.tops, w); k = np.clip(k, 1, len(self.tops) - 1); return k, self.cut[k], np.minimum(self.tops[k] - w, w - self.tops[k - 1])

    def setback(self, x, y, z, h, up, tall, low):
        """How far outside the walk's edge the wall stands: `h` over its floor, `up` m under the rim, on a wall `tall` high. `low` 1 at a height a body walks, 0 over it."""
        k, cut, lip = self.bed(x, y, z)
        # Two sets of joints, a little off the canyon's own lines; every bed broken at its own spacing.
        a = .19; u, v = x * np.cos(a) + z * np.sin(a), -x * np.sin(a) + z * np.cos(a)
        L = 1.1 + 2.1 * self.hash(k, 7); bu, bv = np.floor(u / L + self.hash(k, 11) * 9), np.floor(v / (L * 1.25) + self.hash(k, 13) * 9)
        block = self.hash(k, bu, bv, 17)
        # Bigger blocks take several beds with them where they fell.
        K = np.floor(y / 4.2 + self.hash(np.floor(u / 5.3), np.floor(v / 5.9)) * 3); big = self.hash(K, np.floor(u / 5.3), np.floor(v / 5.9), 23)
        fell = np.where(big > .62, (big - .62) * 3.2, 0)
        slow = self.noise(x * .085, y * .06, z * .085, 1) - .42; mid = self.noise(x * .3, y * .22, z * .3, 2) - .5; fine = self.noise(x * 1.9, y * 2.6, z * 1.9, 5) - .5
        # A cleft: where a slow noise crosses its middle, the joint has opened from the rim down.
        c = np.abs(self.noise(x * .115, y * .012, z * .115, 9) - .5); cleft = smooth(.022, .0, c) * smooth(.5, 4., h)
        s = .34 + cut * .62 + block * .55 + mid * .5 + fine * .16
        t = np.clip(h / np.maximum(tall, 4), 0, 1)
        high = s + fell * .95 + slow * 3.4 * smooth(2.5, 8, h) + cleft * 1.9 + t * .7 - 1.15 * smooth(3.4, 6.5, h) * smooth(.95, .5, t) * smooth(9, 16, tall)
        # The rim has fallen back in steps.
        rim = np.clip(3.4 - up, 0, 3.6); high = high + rim * (.42 + .5 * (block - .3)) + smooth(1.1, 0, up) * .4
        # The pothole was drilled by falling water: flutes down its wall, and at its back the notch the fall came by.
        px, pz = x - 14, z + 67; ring = smooth(23.5, 21, np.hypot(px, pz)) * smooth(2.2, 6, h); az = np.arctan2(pz, px)
        high = high + ring * ((self.noise(az * 3.1 + 9, y * .035, 0 * x, 61) - .38) * 5.2 + (self.noise(az * 9 + 9, y * .07, 0 * x, 62) - .5) * 1.7 + 5.5 * smooth(2.6, .4, np.abs(px + (self.noise(0 * x, y * .15, 0 * x, 63) - .5) * 2.5)) * (pz < 0) * smooth(3, 9, h))
        high = np.where(high > 4.6, 4.6 + (high - 4.6) * .35, high); high = np.minimum(high, 6.4 + .5 * fine)
        near = np.clip(s * .62 + cleft * .5 + np.clip(slow, -.1, .5) * .35, .13, 1.05)
        return near * low + np.maximum(high, -1.25) * (1 - low)

    def __call__(self, x, y, z):
        """> 0 in rock, < 0 in air, about in metres."""
        P = self.P; d, F, T = self.at2(self.D, x, z), self.at2(self.F, x, z), self.at2(self.T, x, z)
        rough = (self.noise(x * .5, 0 * x, z * .5, 6) - .5) * .7 + (self.noise(x * .16, 0 * x, z * .16, 8) - .5) * 1.5 + np.floor(self.noise(x * .23, 0 * x, z * .23, 4) * 5) * .22 - .5
        top = T + rough * smooth(9., 6.4, self.at2(self.E, x, z)) * smooth(.0, 2.2, d) + .04
        h = y - F; tall = T - F; low = smooth(3.3, 2.5, h)
        S = self.setback(x, y, z, h, top - y, tall, low)
        f = d - S
        # What the water left of a bed over the long run: an arch. Before the alcoves, so that its foot is cut off where the sample house was dug.
        q = z + 28; w = 2.1 + .055 * q * q + (self.noise(x * .5, y * .4, z * .5, 23) - .5) * 1.3; under = -3.1 - .085 * q * q + (self.noise(x * .4, 0 * x, z * .4, 24) - .5) * 1.1; over = 1.0 + (self.noise(x * .35, 0 * x, z * .35, 25) - .5) * 1.1
        k, cut, _ = self.bed(x, y, z); f = np.where(np.abs(q) < 10, np.maximum(f, np.minimum(w - cut * .55 - np.abs(x + 9.), np.minimum(y - under, over - y))), f)
        # The alcoves, each air of its own under its roof.
        for n, A in enumerate(P['alcoves']):
            r = A['rect']; near = (x > r['minX'] - 5) & (x < r['maxX'] + 5) & (z > r['minZ'] - 5) & (z < r['maxZ'] + 5)
            if not near.any(): continue
            X, Y, Z, B = x[near], y[near], z[near], f[near]; side = A['side']; out = {'maxX': X - r['maxX'], 'minX': r['minX'] - X, 'maxZ': Z - r['maxZ'], 'minZ': r['minZ'] - Z}
            deep = (r['maxX'] - r['minX']) if side in ('maxX', 'minX') else (r['maxZ'] - r['minZ']); back = deep + out[side]          # m out from the back wall
            closed = [v for k, v in out.items() if k != side]; e = np.maximum(np.maximum(closed[0], closed[1]), closed[2])
            hh = Y - A['floor']; rad = 1.1 + 1.9 * smooth(1.5, 4.5, hh); so = np.sort(np.stack(closed), 0)[-2:] + rad; e = np.maximum(e, np.hypot(np.maximum(so[0], 0), np.maximum(so[1], 0)) - rad); e = np.maximum(e, out[side] - 1.4)
            k, cut, _ = self.bed(X, Y, Z); U, V = X * .94 + Z * .34, Z * .94 - X * .34; q1 = .3 + .5 * self.hash(k, 71); blk = self.hash(k, np.floor(U * q1 + self.hash(k, 72) * 7), np.floor(V * q1 + self.hash(k, 73) * 7), 31); fine = self.noise(X * 1.7, Y * 2.2, Z * 1.7, 5) - .5
            s = .1 + cut * .42 + blk * .5 + fine * .2 + (self.noise(X * .33, Y * .3, Z * .33, 2) - .5) * 1.0 + (self.noise(X * .9, Y * .7, Z * .9, 14) - .5) * .35; s = np.clip(s * (1 + .7 * smooth(1.6, 3.4, hh)), .13, 1.0 + 1.1 * smooth(1.6, 3.4, hh))
            roof = np.where((back < A['backDepth']) & (A['roofBack'] > 0), A['roofBack'], A['roof']) if A['roofBack'] else A['roof']
            # The ceiling is the underside of one bed: flat where it held, stepped up where slabs have dropped out of it, browed at the mouth.
            slab = self.hash(np.floor(U * .37 + 60), np.floor(V * .33 + 60), n, 41); drop = np.where(slab > .55, (slab - .5) * 1.5, 0.) + (self.noise(X * .9, 0 * X, Z * .9, 12) - .5) * .16 + (self.noise(X * 3.1, 0 * X, Z * 3.1, 13) - .5) * .06
            ceil = A['floor'] + roof + .08 + np.maximum(drop, 0) + smooth(deep - 2.6, deep + .6, back) * 1.5 + smooth(.8, -.5, -e) * -.0
            corner = smooth(-1.3, .4, e) * .75; q = np.maximum(e - s, Y - (ceil - corner))
            if A['chimney']:
                a, b = A['chimney']; mid = (a + b) / 2 + (self.noise(X * .16, Y * .11, Z * .16, 15) - .5) * 1.7 * smooth(3, 12, hh); half = (b - a) / 2 * (.85 + .7 * self.noise(X * .25, Y * .2, Z * .25, 16)); slot = np.maximum(np.abs(back - mid) - half, np.maximum(closed[0], np.maximum(closed[1], closed[2])) - s); q = np.minimum(q, np.maximum(slot, -(hh - .2)))
            f[near] = np.minimum(B, q)
        # A boulder wedged between the walls of the run to the chimney.
        q = 1 - np.sqrt(((x + 19.5) / 2.5) ** 2 + ((y - (F + 9.3)) / 2.0) ** 2 + ((z + 2.4) / 6.7) ** 2 + 1e-6) + (self.noise(x * .55, y * .55, z * .55, 21) - .5) * .30 + (self.noise(x * 1.5, y * 1.5, z * 1.5, 22) - .5) * .12; f = np.maximum(f, q * 2.1)
        # The top of the rock, and the grit banked against its foot.
        f = np.minimum(f, top - y)
        bank = np.clip((d + .12) * .8, 0, .85) * (.25 + 1.1 * self.noise(x * .4, 0 * x, z * .4, 27)) + (self.noise(x * 2.7, 0 * x, z * 2.7, 28) - .5) * .12 - .06; inside = np.zeros(x.shape, bool)
        for A in P['alcoves']: r = A['rect']; inside |= (x > r['minX'] - .4) & (x < r['maxX'] + .4) & (z > r['minZ'] - .4) & (z < r['maxZ'] + .4)
        return np.where(inside | (d < -.12), f, np.maximum(f, bank - h))


def carve_tile(job):
    fld = Field(); (i0, i1, k0, k1), org, ny = job; X = org[0] + np.arange(i0, i1 + 2) * H[0]; Z = org[2] + np.arange(k0, k1 + 2) * H[2]; Y = org[1] + np.arange(ny + 1) * H[1]
    x2, z2 = np.meshgrid(X, Z, indexing='ij'); d, F, T, E = (fld.at2(A, x2, z2) for A in (fld.D, fld.F, fld.T, fld.E))
    alc = np.zeros(d.shape, bool); arch = (np.abs(z2 + 28) < 10) & (np.abs(x2 + 9) < 6) | (np.abs(x2 + 19.5) < 4) & (np.abs(z2 + 2.4) < 8)
    for A in fld.P['alcoves']: r = A['rect']; alc |= (x2 > r['minX'] - 2.2) & (x2 < r['maxX'] + 2.2) & (z2 > r['minZ'] - 2.2) & (z2 < r['maxZ'] + 2.2)
    # Rough answer where the surface cannot be: rock deep in the wall, air out in the canyon.
    V = np.where((d[:, None, :] > 1) & (Y[None, :, None] < T[:, None, :]), 5., -5.).astype(np.float32)
    y3 = Y[None, :, None]; wall = (d[:, None, :] > -1.6) & (d[:, None, :] < 7.5) & (y3 > F[:, None, :] - 1.2) & (y3 < T[:, None, :] + 2.2); crust = (d[:, None, :] >= 7.5) & (E[:, None, :] < 10.5) & (np.abs(y3 - T[:, None, :]) < 2.4)
    ask = wall | crust | (alc[:, None, :] & (y3 > F[:, None, :] - 1.2) & (y3 < T[:, None, :] + 2.2)) | (arch[:, None, :] & (y3 > F[:, None, :] + 3) & (y3 < T[:, None, :] + 2))
    a, b, c = np.nonzero(ask)
    if not len(a): return None
    for s in range(0, len(a), 2_000_000): q = slice(s, s + 2_000_000); V[a[q], b[q], c[q]] = fld(X[a[q]], Y[b[q]], Z[c[q]])
    V[~ask & (y3 <= F[:, None, :] - 1.2)] = np.nan; V = np.nan_to_num(V, nan=5.)
    # Surface nets: a vertex in every cell the surface passes through, a face across every edge that crosses it.
    S = V > 0; n = S.shape; cells = np.zeros((n[0] - 1, n[1] - 1, n[2] - 1), np.int8)
    for i in (0, 1):
        for j in (0, 1):
            for k in (0, 1): cells += S[i:n[0] - 1 + i, j:n[1] - 1 + j, k:n[2] - 1 + k]
    ci = np.nonzero((cells > 0) & (cells < 8)); ids = -np.ones(cells.shape, np.int64); m = len(ci[0]); ids[ci] = np.arange(m); P = np.zeros((m, 3)); W = np.zeros(m)
    for ax in range(3):
        o = [q for q in range(3) if q != ax]
        for u in (0, 1):
            for v in (0, 1):
                A = [ci[0].copy(), ci[1].copy(), ci[2].copy()]; A[o[0]] += u; A[o[1]] += v; B = [q.copy() for q in A]; B[ax] += 1; va, vb = V[tuple(A)], V[tuple(B)]; x = (va > 0) != (vb > 0); t = np.where(x, va / np.where(x, va - vb, 1), 0); p = np.stack(A, 1).astype(float); p[:, ax] += t; P += p * x[:, None]; W += x
    P /= W[:, None]; tri = []
    for ax in range(3):
        o = [(ax + 1) % 3, (ax + 2) % 3]; sl = [slice(1, n[q] - 1) for q in range(3)]; sl[ax] = slice(0, n[ax] - 1); s2 = list(sl); s2[ax] = slice(1, n[ax]); a, b = S[tuple(sl)], S[tuple(s2)]; e = np.nonzero(a != b); up = b[e]; e = [q + (0 if i == ax else 1) for i, q in enumerate(e)]
        def cell(u, v): c = [q.copy() for q in e]; c[o[0]] -= u; c[o[1]] -= v; return ids[tuple(c)]
        q = np.stack([cell(1, 1), cell(0, 1), cell(0, 0), cell(1, 0)], 1); q = np.where(up[:, None], q[:, ::-1], q); tri += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
    tri = np.concatenate(tri); tri = tri[(tri >= 0).all(1)]
    # Faces belong to the tile their first corner's cell lies in, so no two tiles make the same one.
    g = np.stack([ci[0] + i0, ci[1], ci[2] + k0], 1); key = (g[:, 0] * 4096 + g[:, 1]) * 4096 + g[:, 2]; lo = tri.min(1) * 0 + g[tri][:, :, 0].min(1), g[tri][:, :, 2].min(1); own = (lo[0] >= i0) & (lo[0] < i1) & (lo[1] >= k0) & (lo[1] < k1); tri = tri[own]
    pos = np.stack([X[0] + P[:, 0] * H[0], Y[0] + P[:, 1] * H[1], Z[0] + P[:, 2] * H[2]], 1).astype(np.float32); return key, pos, key[tri]


def carve():
    from multiprocessing import Pool
    fld = Field(); g = fld.g; org = np.array([g['x0'] + 1., -17.6, g['z0'] + 1.]); nx, nz = int((g['nx'] * g['step'] - 2) / H[0]), int((g['nz'] * g['step'] - 2) / H[2]); ny = int((27 - org[1]) / H[1]); N = 96
    jobs = [((i, min(i + N, nx), k, min(k + N, nz)), org, ny) for i in range(0, nx, N) for k in range(0, nz, N)]
    with Pool(6) as p: R = [r for r in p.imap_unordered(carve_tile, jobs) if r is not None]
    key = np.concatenate([r[0] for r in R]); pos = np.concatenate([r[1] for r in R]); tri = np.concatenate([r[2] for r in R]); u, first = np.unique(key, return_index=True); pos = pos[first]; tri = np.searchsorted(u, tri)
    # Only what can be seen: nothing under the floor, nothing past where the ground mesh takes over, no crumbs in the air.
    F, E = (fld.at2(A, pos[:, 0], pos[:, 2]) for A in (fld.F, fld.E)); ok = ~((pos[:, 1] < F - .75) | (E > 9.2)); tri = tri[ok[tri].all(1)]
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    n = len(pos); m = coo_matrix((np.ones(len(tri) * 2), (np.concatenate([tri[:, 0], tri[:, 1]]), np.concatenate([tri[:, 1], tri[:, 2]]))), (n, n)); _, lab = connected_components(m, False); size = np.bincount(lab[tri[:, 0]], minlength=lab.max() + 1); tri = tri[size[lab[tri[:, 0]]] > 4000]
    use = np.unique(tri); back = np.zeros(n, np.int64); back[use] = np.arange(len(use)); pos, tri = pos[use], back[tri]; np.savez(f'{WORK}/fine.npz', pos=pos, tri=tri.astype(np.int32)); print('carved', len(pos), 'vertices', len(tri), 'triangles', pos.min(0), pos.max(0))


def thin():
    import bpy
    z = np.load(f'{WORK}/fine.npz'); pos, tri = z['pos'], z['tri']
    for n in map(int, ARGS[2:]):
        me = bpy.data.meshes.new('rock'); me.from_pydata(pos.tolist(), [], tri.tolist()); ob = bpy.data.objects.new('rock', me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob
        m = ob.modifiers.new('thin', 'DECIMATE'); m.ratio = n / len(tri); m.use_collapse_triangulate = True; e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); p = np.empty(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', p); e.calc_loop_triangles(); t = np.empty(len(e.loop_triangles) * 3, np.int32); e.loop_triangles.foreach_get('vertices', t)
        np.savez(f'{WORK}/thin_{n}.npz', pos=p.reshape(-1, 3), tri=t.reshape(-1, 3)); print('thinned to', len(t) // 3); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)


def normals(pos, tri):
    a, b, c = pos[tri[:, 0]], pos[tri[:, 1]], pos[tri[:, 2]]; f = np.cross(b - a, c - a); n = np.zeros_like(pos)
    for i in range(3): np.add.at(n, tri[:, i], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def pack():
    from scipy.spatial import cKDTree
    from scipy.ndimage import map_coordinates
    n, out = int(ARGS[2]), ARGS[3]; z = np.load(f'{WORK}/thin_{n}.npz'); pos, tri = z['pos'], z['tri']; f = np.load(f'{WORK}/fine.npz'); fine, fn = f['pos'], normals(f['pos'], f['tri']); fld = Field()
    # The carving's own normals, taken over a hand's breadth, bent a little to the thin mesh's.
    _, near = cKDTree(fine).query(pos, k=6, workers=-1); own = normals(pos, tri); nor = fn[near].mean(1) + own * .35; nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-9)
    # How much sky each point sees, and how much is shut off close by: rays through the rock as half-metre blocks.
    step = .5; lo = np.array([-75., -17., -107.]); dim = [376, 88, 430]; gx, gz = lo[0] + np.arange(dim[0]) * step, lo[2] + np.arange(dim[2]) * step; solid = np.zeros(dim, np.uint8); x2, z2 = np.meshgrid(gx, gz, indexing='ij'); fl = fld.at2(fld.F, x2, z2); d2 = fld.at2(fld.E, x2, z2); t2 = fld.at2(fld.T, x2, z2)
    for j in range(dim[1]):
        y = lo[1] + j * step; v = np.where((d2 > 4) & (y < t2), 1., -1.); a, b = np.nonzero(d2 < 5); v[a, b] = fld(x2[a, b], np.full(len(a), y), z2[a, b]); solid[:, j, :] = (v > 0) | (y < fl - .05) & (d2 < 5)
    r = np.random.default_rng(5); k = 64; i = np.arange(k) + .5; ph, th = np.arccos(1 - 2 * i / k), np.pi * (1 + 5 ** .5) * i; dirs = np.stack([np.sin(ph) * np.cos(th), np.cos(ph), np.sin(ph) * np.sin(th)], 1); shut, sky, w = (np.zeros(len(pos)) for _ in range(3)); ts = np.array([.7, 1.1, 1.6, 2.2, 3, 4, 5.2, 6.6, 8.2, 10, 12, 14.5, 17.5, 21, 25, 30])
    for q in dirs:
        c = np.maximum(nor @ q, 0); hit = np.zeros(len(pos), bool); close = np.zeros(len(pos))
        for t in ts:
            p = (pos + nor * .35 + q * t - lo) / step; g = np.round(p).astype(int); ins = ((g >= 0) & (g < dim)).all(1); g = np.clip(g, 0, np.array(dim) - 1); s = ins & (solid[g[:, 0], g[:, 1], g[:, 2]] > 0) & ~hit; hit |= s; close = np.where(s, np.clip(1 - (t - .7) / 4.5, 0, 1), close)
        shut += c * close; sky += c * ~hit * (q[1] > 0); w += c
    shade, sky = 1 - shut / w, sky / w * 1.0
    stain, kind = np.zeros(len(pos)), np.zeros(len(pos), int); X, Y, Z = pos.T
    for A in fld.P['alcoves']:
        q = A['rect']; ins = (X > q['minX'] - 1.6) & (X < q['maxX'] + 1.6) & (Z > q['minZ'] - 1.6) & (Z < q['maxZ'] + 1.6); h = Y - A['floor']; nz = lambda s, m, j: fld.noise(X * m, Y * m * s, Z * m, j)
        if A['id'] == 'chimney': run = smooth(.42, .72, nz(.05, 1.3, 51)); p = nz(.03, .55, 52); v = run * smooth(-.3, 1.2, h) * smooth(9.5, 6, h) * (np.abs(nor[:, 1]) < .75); kd = np.where(p < .46, 1, np.where(p < .6, 2, 3))
        elif A['id'] == 'manganese-face': w1 = (nz(.4, .3, 53) - .5) * 1.1; v = smooth(.75, 1.05, h + w1) * smooth(2.75, 2.4, h + w1); kd = np.full(len(pos), 3)
        elif A['id'] == 'magnetite-pocket': w1 = (nz(.4, .3, 54) - .5) * .5; v = np.maximum(smooth(1.1, 1.25, h + w1) * smooth(2.15, 2.0, h + w1), smooth(2.95, 3.05, h + w1) * smooth(3.6, 3.45, h + w1)); kd = np.full(len(pos), 4)
        elif A['id'] == 'seep': v = smooth(.35, .7, nz(.06, .8, 55)) * smooth(6.5, 3, h); kd = np.full(len(pos), 5)
        else: continue
        stain = np.where(ins, v, stain); kind = np.where(ins, kd, kind)
    tone = np.stack([shade, sky, stain, kind / 8], 1)
    # How the beds roll here (bed()'s own noise), so the colour the shader draws by bed lies on the ledges carved by bed; the beds go to a JSON.
    wave = np.round((fld.noise(X * .045, 0 * X, Z * .045, 3) - .5) * 254).reshape(-1, 1).clip(-127, 127)
    if len(ARGS) > 4: json.dump({'tops': [round(float(v), 3) for v in fld.tops], 'cut': [round(float(v), 3) for v in fld.cut]}, open(ARGS[4], 'w'))
    # Chunks: squares of the ground, so what is behind the eye is not drawn.
    cell = np.floor((pos[tri].mean(1)[:, [0, 2]] + 200) / 38).astype(int); key = cell[:, 0] * 100 + cell[:, 1]; box = np.concatenate([pos.min(0), pos.max(0)]).astype(np.float32); q16 = np.round((pos - box[:3]) / (box[3:] - box[:3]) * 65535).astype(np.uint16); parts, table = [], []
    pad = lambda b: b + b'\0' * (-len(b) % 4)
    for c in np.unique(key):
        t = tri[key == c]
        for s in range(0, len(t), 60000):
            u, ix = np.unique(t[s:s + 60000], return_inverse=True); assert len(u) < 65536; one = lambda a, ty: np.concatenate([a, np.zeros((len(a), 1), a.dtype)], 1).astype(ty).tobytes()
            table.append([len(u), len(ix.reshape(-1)) // 3]); parts += [one(q16[u], np.uint16), np.concatenate([np.round(nor[u] * 127), wave[u]], 1).astype(np.int8).tobytes(), np.round(np.clip(tone[u], 0, 1) * 255).astype(np.uint8).tobytes(), pad(ix.reshape(-1).astype(np.uint16).tobytes())]
    os.makedirs(os.path.dirname(out), exist_ok=True); b = b'LSRK' + np.uint32(len(table)).tobytes() + box.tobytes() + np.array(table, np.uint32).tobytes() + b''.join(parts); open(out, 'wb').write(b); print(out, len(table), 'chunks', len(pos), 'vertices', len(tri), 'triangles', len(b) // 1024, 'KB; shade', shade.mean().round(2), 'sky', sky.mean().round(2))


if __name__ == '__main__': {'carve': carve, 'thin': thin, 'pack': pack}[WHAT]()
