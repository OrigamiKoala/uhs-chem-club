"""The Basalt Warden: a colossus of jointed basalt columns, the melt still showing where the joints open."""
from limbs import *

NAME = 'The Basalt Warden'; WORLD = True; PARTS = Rig(); SHED = []
MAGMA = (1.0, 0.30, 0.05)
stone = lambda **k: tile('dark_rock', .62, .022, metal=0, round=.006, **{'sat': .5, 'gain': 3.4, 'tone': (.95, .97, 1.0), 'dirt': .9, **k})
melt = lambda p=9.0: glow(MAGMA, p)


def column(a, b, r, part, mat=None, seed=0, sides=6, cap=.0):
    """One basalt prism, its faces a little uneven, cross-jointed into drums as cooling left them, its corners chipped."""
    a, b = V(a), V(b); d, s, u = frame(b - a); L = (b - a).length; rng = random.Random(seed * 77 + 5); rad = [r * rng.uniform(.88, 1.10) for _ in range(sides)]; off = rng.uniform(0, 1); mat = mat or stone(); m = 5; n = max(5, int(L / (r * .42))); joints = {int(n * f) for f in np.cumsum([rng.uniform(.25, .5) for _ in range(4)]) if f < .9}
    ring = []
    for k in range(sides):
        p, q = (V((math.cos(2 * math.pi * j / sides + off), math.sin(2 * math.pi * j / sides + off), 0)) * rad[j % sides] for j in (k, k + 1)); ring += [p.lerp(q, i / m) for i in range(m)]
    verts, faces, uv = [], [], []; w = len(ring); per = 2 * math.pi * r; prof = [(0, 0), (0, .86), (.02, .97)] + [((i + .5) / n, 1.0) for i in range(n)] + [(.98, .97), (1, .86), (1, 0)]
    for i, (t, k) in enumerate(prof):
        g = .93 if (i - 3) in joints else 1.0
        for j in range(w + 1):
            e = ring[j % w] * k * g; o = a + d * L * t + s * e.x + u * e.y; q = o * 7 + V((seed * .7, 0, 0)); c = noise.noise(q) * .07 + (noise.cell(o * 9 + V((seed, 0, 0))) - .5) * .07 * (1 if k > .8 else .3); o = o + (s * e.x + u * e.y) * c + d * noise.noise(q * .8) * (r * .28 if k < .98 else 0); verts.append(o); uv.append((j / w * per + seed * .37, t * L + seed * .61))
    W = w + 1
    for i in range(len(prof) - 1):
        for j in range(w):
            q = i * W + j; faces.append((q, q + 1, q + W + 1, q + W))
    mesh(verts, faces, mat, part, uv, sharp=26)


def cluster(spots, axis, L, r, part, seed=0, jitter=.12, mat=None):
    """Columns packed side by side, ends broken off at different heights."""
    rng = random.Random(seed); d = V(axis).normalized()
    for i, p in enumerate(spots):
        k = rng.uniform(1 - jitter, 1 + jitter); column(V(p) - d * L * .5 * k, V(p) + d * L * .5 * rng.uniform(1 - jitter, 1 + jitter * 1.6), r * rng.uniform(.92, 1.06), part, mat, seed * 31 + i)


def hexes(n, r):
    """Centres of a honeycomb round the origin."""
    out = []
    for q in range(-n, n + 1):
        for w in range(max(-n, -q - n), min(n, -q + n) + 1):
            out.append((r * 1.74 * (q + w / 2), r * 1.5 * w))
    return out


def seam(a, b, r, part, p=9.0):
    a, b = V(a), V(b); tube([a, a.lerp(b, .5), b], [r * .8, r, r * .8], melt(p), part, 14, 14, wobble=.25)


def crust(p, size, part, seed, id='namaqualand_boulder_05', turn=None, tris=5000):
    scan(id, part, p, turn or (seed * 53 % 360, seed * 97 % 360, seed * 31 % 360), size, tris, sat=.15, gain=.16, dirt=.7, damp=.8)


def build():
    WEATHER.update(dirt=.8, wear=0, damp=.9); P = PARTS; P.clear(); P.joint('body', None)
    # Torso: a leaning bundle of columns, tallest at the shoulders, a furnace of melt in the split down its chest.
    for i, (x, y) in enumerate(hexes(4, .118)):
        q = math.hypot(x / .74, y / .42)
        if q > 1.05:
            continue
        front = y < -.12 and abs(x) < .13; top = 2.42 - .34 * q + .22 * abs(x) + (i * 37 % 10) * .014; low = .98 + .24 * q + (i * 53 % 10) * .012
        if front:
            column((x, y + .16, low), (x, y + .12, 1.36), .114, 'body', None, i); column((x, y + .12, 1.98), (x, y + .10, top), .114, 'body', None, i + 90); continue
        column((x, y, low), (x * 1.10, y - .02, top), .116, 'body', None, i)
    seam((0, -.02, 1.22), (0, -.04, 2.12), .20, 'body', 11); lumps([((x, -.20 + abs(x) * .2, z), .10) for x, z in ((-.13, 1.42), (.12, 1.55), (-.10, 1.80), (.14, 1.92), (.02, 1.36))], stone(gain=2.4), 'body')
    for s in (-1, 1):   # broken ribs that close over the melt
        for i, z in enumerate((1.46, 1.68, 1.90)):
            column((s * .44, -.38, z + .05), (s * .10, -.50, z - .03 + .02 * i), .062, 'body', None, 200 + i + s)
        crust((s * .60, .02, 2.42), .50, 'body', 3 + s, 'rock_09', (20, s * 25, 40 * s)); crust((s * .42, .28, 2.30), .20, 'body', 8 + s, 'namaqualand_boulder_04')
    # Head: a wedge of rock sunk between the shoulders, two slots of melt under a heavy brow.
    P.joint('head', 'body', (0, -.12, 2.40)); h = 'head'; cluster([(-.13, -.16, 2.58), (.13, -.16, 2.58), (0, -.02, 2.66), (-.20, .04, 2.60), (.20, .04, 2.60)], (0, .12, 1), .40, .135, h, 9, .15)
    slab([(-.33, -.05), (-.15, -.10), (0, -.05), (.15, -.10), (.33, -.05), (.27, .11), (0, .15), (-.27, .11)], .20, stone(gain=2.4), h, (0, -.32, 2.70), (1, 0, 0), (0, -.35, 1), .02)
    for s in (-1, 1):
        slab([(-.075, -.024), (.075, -.004), (.066, .03), (-.066, .016)], .05, melt(26), h, (s * .125, -.325, 2.585), (1, 0, s * .22), (0, 0, 1), .006); column((s * .23, -.25, 2.36), (s * .25, -.30, 2.62), .070, h, None, 60 + s)
        for i in range(3):
            column((s * (.12 + .10 * i), .06 + .05 * i, 2.74), (s * (.16 + .17 * i), .14 + .08 * i, 3.06 - .07 * i), .052, h, None, 70 + i + 5 * s)
    P.joint('jaw', 'head', (0, -.14, 2.46)); cluster([(-.13, -.30, 2.40), (0, -.35, 2.38), (.13, -.30, 2.40)], (0, -.2, 1), .20, .080, 'jaw', 12, .1)
    # Arms: shoulder boss, column upper arm, a forearm like a gatepost, a fist of broken prisms.
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; a, b, c = V((s * .82, 0, 2.14)), V((s * 1.30, -.10, 1.52)), V((s * 1.34, -.62, .98)); P.joint('arm' + n, 'body', a); P.joint('fore' + n, 'arm' + n, b); P.joint('fist' + n, 'fore' + n, c)
        crust(a + V((s * .06, 0, .08)), .46, 'arm' + n, 21 + s, 'rock_07' if s < 0 else 'namaqualand_boulder_05', (30 * s, 20, 70)); d = b - a
        for i, (x, y) in enumerate(hexes(1, .115)):
            _, u, w = frame(d); o = u * x + w * y; column(a + o + d * .10, b + o - d * (.06 + (i % 3) * .03), .112, 'arm' + n, None, 300 + i)
        seam(b - d * .12, b + (c - b) * .14, .12, 'fore' + n); d = c - b
        for i, (x, y) in enumerate(hexes(2, .108)):
            if math.hypot(x, y) > .33:
                continue
            _, u, w = frame(d); o = u * x + w * y; column(b + o * .92 + d * (.12 + (i % 4) * .03), c + o * 1.12 - d * (i % 3) * .04, .108, 'fore' + n, None, 330 + i)
        seam(c - d * .10, c + d * .22, .13, 'fist' + n); f = c + d.normalized() * .24; cluster([f + V((s * x, y, z)) for x, y, z in ((-.17, -.04, .10), (0, -.06, .13), (.17, -.04, .10), (-.17, -.02, -.10), (0, -.04, -.12), (.17, -.02, -.10), (0, .10, 0))], d, .44, .122, 'fist' + n, 40 + s, .16)
        for i in range(3):
            column(f + V((s * (-.17 + .17 * i), -.10, .20)), f + V((s * (-.17 + .17 * i), -.36, .06)), .066, 'fist' + n, None, 420 + i)
    # Legs: pillars, the knee a boulder with melt showing round it.
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; a, b, c = V((s * .38, .02, 1.20)), V((s * .54, -.16, .70)), V((s * .58, .02, .14)); P.joint('leg1' + n, 'body', a); P.joint('leg1' + n + 'b', 'leg1' + n, b); crust(a, .24, 'leg1' + n, 31 + s)
        for i, (x, y) in enumerate(hexes(2, .088)):
            if math.hypot(x, y) > .27:
                continue
            column(a + V((x, y, .02)), b + V((x, y, .04 + (i % 3) * .03)), .087, 'leg1' + n, None, 500 + i); column(b + V((x * 1.1, y * 1.1, .02 - (i % 4) * .03)), c + V((x * 1.3, y * 1.3, -.12)), .098, 'leg1' + n + 'b', None, 530 + i)
        seam(b + V((0, 0, .06)), b - V((0, 0, .06)), .20, 'leg1' + n + 'b', 6); crust(b + V((0, -.20, .02)), .17, 'leg1' + n + 'b', 37 + s); cluster([c + V((x, -.30, -.04)) for x in (-.20, -.07, .07, .20)], (0, -1, -.1), .24, .070, 'leg1' + n + 'b', 60 + s, .14)
    P.mark('weak1', 'body', (0, -.30, 1.70), .24); P.mark('weak2', 'head', (0, -.40, 2.58), .18); P.mark('muzzle', 'body', (0, -.45, 1.75)); P.mark('fire1', 'body', (0, -.2, 1.7), .2)
