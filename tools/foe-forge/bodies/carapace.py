"""The Carapace: the last machine on Thornmere. Rows of lapped plate over a crawler, two shears, six legs, and sheet lead under all of it."""
from kit import *

NAME = 'The Carapace'
lead = lambda **k: tile('metal_plate_02', 1.6, 0.006, metal=0.45, **{'tone': (0.50, 0.53, 0.58), 'sat': 0.25, 'gain': 0.95, 'wear': 0.25, 'dirt': 0.6, 'drip': 0.1, **k})
armour = lambda **k: tile('rusty_metal_04', 1.5, 0.005, metal=0.45, **{'sat': 0.42, 'gain': 0.46, 'wear': 1.0, 'tone': (0.92, 0.86, 0.78), **k})


def shell(a, h, r=1.0):
    """The dome: `a` runs left to right (-1..1), `h` from the brow (0) back over the top (1)."""
    q = a * math.pi / 2 * 1.04; t = h * math.pi * 0.62 + 0.10; w = 1.42 * r; return V((w * math.sin(q) * (0.86 + 0.14 * math.sin(t)), 0.62 - 0.98 * r * math.cos(t) * math.cos(q * 0.55) + 0.25 * h, 1.02 + 1.42 * r * math.cos(q) ** 0.82 * (0.42 + 0.58 * math.sin(t)) if abs(q) < math.pi / 2 else 1.02))


def scale(row, i, n, part):
    """One plate of a row: wide, bowed, its foot round and turned out over the row below."""
    lap = 0.31; h0 = 0.02 + row * 0.205; mid = -1 + (2 * i + 1) / n; half = 1.0 / n * 1.22
    def f(u, v):
        k = u * 2 - 1; edge = 1.0 if v > 0.45 else math.sqrt(max(0.0, 1 - ((0.45 - v) / 0.45) ** 2)); a = max(-1, min(1, mid + k * half * max(0.10, edge))); p = shell(a, h0 + v * lap, 1.0); c = V((0, 0.62, 1.05)); out = (p - c).normalized(); return p + out * (0.085 + 0.075 * (1 - v) ** 1.5 + 0.030 * (1 - k * k) + 0.012 * ((i * 7 + row * 3) % 4))
    ob, G, no = sheet(f, 14, 12, 0.030, armour(), part, 0.016, row * 11 + i, (0.7, 0.6)); c = V((0, 0.62, 1.05)); spots = []
    for u in (3, 6, 8, 11):
        p = V(G[9, u]); spots.append((p + (p - c).normalized() * 0.014, p - c))
    rivets(spots, None, part, 0.021)
    rim = [V(f(u, 0.0 + 0.45 * abs(u * 2 - 1) ** 3.0)) for u in np.linspace(0.04, 0.96, 15)]; tube(rim, 0.017, iron(wear=1.0, gain=1.1), part, 8, 34)


def shear(s):
    """An arm of three joints and a pair of blades that close on what is hung in front."""
    p, q, j = ('armL', 'jawL', 'pinL') if s < 0 else ('armR', 'jawR', 'pinR'); a, b, c = V((s * 1.02, 0.02, 0.86)), V((s * 1.86, -0.32, 1.18)), V((s * 1.62, -0.72, 1.86))
    for path, r in (([a, a.lerp(b, 0.5) + V((0, 0, 0.08)), b], (0.17, 0.15, 0.135)), ([b, b.lerp(c, 0.5) + V((s * 0.06, 0, 0)), c], (0.14, 0.13, 0.105))):
        tube(path, r, plateiron(gain=0.45), p, 22, 30)
        for t in (0.25, 0.5, 0.75):
            o, d = on(path, t); hoop(o, d, 0.155 - 0.02 * t, iron(), p, 0.05, 0.022, 28)
    for o, r in ((a, 0.21), (b, 0.20), (c, 0.16)):
        lathe([(0, -0.20), (r * 0.8, -0.20), (r, -0.16), (r, 0.16), (r * 0.8, 0.20), (0, 0.20)], iron(), p, o, (90, 0, 0), 32); bolt(o + V((0, -0.20, 0)), (0, -1, 0), None, p, 0.055); rivets([(o + V((r * 0.72 * math.cos(k), -0.195, r * 0.72 * math.sin(k))), (0, -1, 0)) for k in np.linspace(0, 2 * math.pi, 10, endpoint=False)], None, p, 0.014)
    for i in range(3):   # small plates down the forearm
        o, d = on([b, b.lerp(c, 0.5) + V((s * 0.06, 0, 0)), c], 0.2 + 0.26 * i); ob, G, no = sheet(lambda u, v: (0.27 * (u - 0.5) * (1 - 0.35 * v * v), -0.155 - 0.05 * (1 - (2 * u - 1) ** 2) - 0.03 * v, 0.16 - 0.32 * v), 8, 8, 0.02, armour(), p, 0.010, i + 40, (0.3, 0.3)); place(ob, o, (0, -s * 14, 0))
    jack = a + V((-s * 0.10, -0.05, 0.42)); k = on([b, c], 0.30)[0] + V((0, -0.10, 0)); m = jack.lerp(k, 0.56); tube([jack, m], 0.050, plateiron(), p, 16, 8); tube([m, k], 0.026, iron(gain=1.5, wear=1, dirt=0.2), p, 12, 6)
    # The blades: ground plate, one fixed to the wrist, one on the pin.
    for part, side, z in ((q, 1, 0), (j, -1, 0.0)):
        made = []
        ob, G, no = sheet(lambda u, v: ((0.20 * (1 - v) ** 0.8 * (u if side > 0 else -u) + side * (0.10 * math.sin(v * math.pi) + 0.02)), -0.026 * side, v * 0.92), 9, 26, 0.040, plateiron(gain=0.62, wear=1.0), part, 0.006, 60 + side, (0.25, 0.9)); made.append(ob)
        ob, G, no = sheet(lambda u, v: (side * (0.10 * math.sin(v * math.pi) + 0.02) - side * 0.055 * u, -0.026 * side, 0.10 + v * 0.80), 4, 26, 0.014, iron(gain=1.7, wear=1.0, dirt=0.15, drip=0.0), part, 0.0, 3, (0.06, 0.8)); made.append(ob)
        made.append(lathe([(0, -0.05), (0.15, -0.05), (0.16, 0), (0.15, 0.05), (0, 0.05)], iron(), part, (0, -0.03 * side, 0.02), (90, 0, 0), 30)); made += bolt((0, -0.09, 0.02), (0, -1, 0), None, part, 0.05)
        for o in made:
            place(o, c + V((-s * 0.02, -0.10, 0.10)), (4, -s * 52 + side * 15, 0))


def build():
    WEATHER.update(tar=0.14, drip=0.28, dirt=0.95, wear=0.85, damp=0.6, moss=0.12)
    # Under everything: lead, beaten over a frame in long lapped sheets.
    for i in range(7):
        lo, hi = -1 + 2 * i / 7 - 0.02, -1 + 2 * (i + 1) / 7 + 0.02; ob, G, no = sheet(lambda u, v: shell(lo + (hi - lo) * u, v * 0.98, 0.955 + 0.008 * (i % 2)), 8, 30, 0.030, lead(), 'body', 0.030, i + 80, (0.6, 2.2)); rivets([(V(G[j, 1]) + (V(G[j, 1]) - V((0, .62, 1.05))).normalized() * 0.014, V(G[j, 1]) - V((0, 0.62, 1.05))) for j in range(2, 30, 4)], lead(gain=1.2), 'body', 0.020)
    sheet(lambda u, v: V(shell(-0.93 + 1.86 * u, 0.02, 0.94)).lerp(V((-1.12 + 2.24 * u, 0.02 - 0.22 * math.sin(u * math.pi), 0.98)), v), 24, 8, 0.03, lead(gain=0.35, dirt=1.0), 'body', 0.02, 91, (2.0, 0.5))   # the dark behind the brow
    # Four rows of lapped plate, the lowest over the brow.
    for row, n in ((0, 7), (1, 8), (2, 7), (3, 6)):
        for i in range(n):
            scale(row, i, n, f'scales{row + 1}')
    # The face: a slot in plate, bars across it, and the lamps behind.
    ob, G, no = sheet(lambda u, v: ((u - 0.5) * 1.86, -0.30 - 0.20 * math.cos((u - 0.5) * math.pi) , 1.34 - v * 0.62 + 0.05 * math.cos((u - 0.5) * 6)), 26, 12, 0.05, armour(gain=0.36), 'face', 0.018, 7, (1.8, 0.6)); rivets([((x, -0.335 - 0.20 * math.cos(x / 1.86 * math.pi), z), (0, -1, 0)) for x in np.linspace(-0.84, 0.84, 15) for z in (1.33, 0.78)], None, 'face', 0.020)
    for s in (-1, 1):
        for i, (x, r) in enumerate(((0.20, 0.088), (0.46, 0.066))):
            o = V((s * x, -0.345 - 0.20 * math.cos(x / 1.86 * math.pi), 1.10 + 0.03 * i)); lathe([(r, 0), (r * 1.55, 0), (r * 1.62, 0.035), (r * 1.2, 0.065), (r, 0.05), (r, 0)], iron(), 'face', o, (90, 0, 14 * s * i), 28); lathe([(0, 0), (r, 0), (r, 0.004), (0, 0.004)], glow((1.0, 0.40, 0.10), 44), 'face', o + V((0, -0.012, 0)), (90, 0, 14 * s * i), 26)
            for b in (-1, 0, 1):
                h = r * math.sqrt(1 - (b * 0.5) ** 2) * 1.1; tube([o + V((b * r * 0.5, -0.05, -h)), o + V((b * r * 0.5, -0.05, h))], 0.008, iron(), 'face', 8, 5)
    for i in range(7):   # the grille below, like a jaw
        x = -0.42 + 0.14 * i; tube([(x, -0.50 + 0.10 * abs(x), 0.86), (x, -0.56 + 0.10 * abs(x), 0.70), (x * 0.96, -0.46 + 0.10 * abs(x), 0.56)], (0.026, 0.028, 0.012), iron(), 'face', 10, 14)
    # The chassis and six jointed legs.
    for x in (-0.62, 0.62):
        beam((x, -0.36, 0.72), (x, 1.75, 0.74), 0.18, 0.22, rust(), 'body')
    box((1.5, 1.8, 0.10), rust(), 'body', (0, 0.72, 0.60)); 
    for i, (x, y) in enumerate(((-1.52, -0.52), (1.52, -0.52), (-1.85, 0.62), (1.85, 0.62), (-1.60, 1.75), (1.60, 1.75))):
        s = -1 if x < 0 else 1; p = f'leg{i + 1}'; h = V((s * 0.70, 0.30 + (y - 0.3) * 0.55, 0.70)); k = V((x * 0.86, 0.3 + (y - 0.3) * 0.86, 0.98)); f = V((x, y, -0.04)); tube([h, h.lerp(k, 0.5) + V((0, 0, 0.05)), k], (0.12, 0.105, 0.09), plateiron(gain=0.45), p, 18, 24); tube([k, k.lerp(f, 0.5) + V((s * 0.05, 0, 0)), f], (0.095, 0.075, 0.030), iron(gain=0.8, tar=0.2), p, 16, 30)
        lathe([(0, -0.12), (0.115, -0.12), (0.135, -0.10), (0.135, 0.10), (0.115, 0.12), (0, 0.12)], iron(), p, k, (90, 0, 0), 26); bolt(k + V((0, -0.12, 0)), (0, -1, 0), None, p, 0.045)
        ob, G, no = sheet(lambda u, v: (0.30 * (u - 0.5) * (1 - 0.6 * v * v), -0.12 - 0.05 * (1 - (2 * u - 1) ** 2), 0.08 - 0.50 * v), 8, 10, 0.02, armour(), p, 0.012, i + 20, (0.3, 0.5)); place(ob, k, (4, -s * 7, 0))
    for s in (-1, 1):
        shear(s)
    strings([(V((x, -0.47 + 0.09 * abs(x), 0.60)), RNG.uniform(0.10, 0.34)) for x in (-0.55, -0.35, -0.1, 0.16, 0.39, 0.6)], None, 'face')


PARTS = {'body': None, 'face': ('body', (0, 0.0, 1.0)), 'scales1': ('body', (0, 0.62, 1.05)), 'scales2': ('body', (0, 0.62, 1.05)), 'scales3': ('body', (0, 0.62, 1.05)), 'scales4': ('body', (0, 0.62, 1.05))}
for _s, _n in ((-1, 'L'), (1, 'R')):
    PARTS['arm' + _n] = ('body', (_s * 1.02, 0.02, 0.86)); PARTS['jaw' + _n] = ('arm' + _n, (_s * 1.62, -0.8, 1.94)); PARTS['pin' + _n] = ('arm' + _n, (_s * 1.62, -0.8, 1.94))
for _i, _x in enumerate((-1, 1) * 3):
    PARTS[f'leg{_i + 1}'] = ('body', (_x * 0.70, 0.3, 0.70))
SHED = ['scales4', 'scales3', 'scales2', 'scales1']
