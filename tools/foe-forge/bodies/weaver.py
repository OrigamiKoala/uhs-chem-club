"""The Weaver: a loom on eight legs that lives in the wet of the Mire. It strings links onto one long thread and hangs the thread behind it."""
from kit import *

NAME = 'The Weaver'


def build():
    WEATHER.update(tar=0.08, drip=0.12, dirt=0.9, wear=0.6, damp=0.6, moss=0.75)
    # The body: a mossed stump carried high, a wheel turning in the front of it.
    scan('tree_stump_01', 'body', (0, 0.62, 2.30), (0, 0, 40), (0.72, 0.86, 1.05), 9000, gain=0.62); belly = [(0, 1.45, 2.12), (0, 0.9, 1.98), (0, 0.35, 1.98), (0, -0.12, 2.10)]; tube(belly, (0.10, 0.40, 0.44, 0.22), bark(gain=0.7, moss=0.3), 'body', 34, 50, True, 0.16, 0.34, 5)
    tail = [(0, 1.2, 2.1), (0, 1.75, 2.42), (0, 2.15, 2.30)]; tube(tail, (0.30, 0.44, 0.10), bark(), 'body', 28, 40, True, 0.16, 0.3, 8)
    # Eight legs, thin and high-kneed.
    feet, bent = [], []
    for i, (x, y, k) in enumerate(((-1.72, -0.75, 2.55), (1.72, -0.75, 2.55), (-1.95, 0.05, 2.40), (1.95, 0.05, 2.40), (-1.80, 1.05, 2.45), (1.80, 1.05, 2.45), (-1.25, 1.95, 2.50), (1.25, 1.95, 2.50))):
        s = -1 if x < 0 else 1; h = V((s * 0.30, 0.35 + 0.28 * (y - 0.35), 2.05)); knee = V((x * 0.66, 0.4 + (y - 0.4) * 0.60, k)); shin = V((x * 0.93, 0.4 + (y - 0.4) * 0.92, k * 0.52)); foot = V((x, y, -0.05)); feet.append(foot); bent.append((knee, shin, foot)); p = f'leg{i + 1}'
        path = [h, h.lerp(knee, 0.55) + V((0, 0, 0.16)), knee, shin, foot]; tube(path, (0.105, 0.085, 0.082, 0.055, 0.022), bark(gain=0.85), p, 14, 90, True, 0.16, 0.34, i + 40)
        if i < 6:
            scan('dry_branches_medium_01', p, along=[knee + V((0, 0, 0.02)), shin + V((s * 0.02, 0, 0)), foot + V((0, 0, 0.05))][::-1], girth=(0.8, 1.05, 1.25), tris=1800, only='medium_01_a' if i % 2 else 'medium_01_b', gain=0.5)
        for t, r in ((0.12, 0.112), (0.40, 0.098)):
            o, d = on(path, t); hoop(o, d, r, rust(), p, 0.045, 0.015, 24)
        for j in range(3):   # broken twigs at the knee
            v = V((s * RNG.uniform(0.2, 1), RNG.uniform(-0.8, 0.2), RNG.uniform(0.2, 1))).normalized(); tube([knee, knee + v * 0.12, knee + v * RNG.uniform(0.18, 0.34)], (0.035, 0.02, 0.004), bark(), p, 8, 14, False, 0.2, 0.3, i * 3 + j)
    # The wheel, the eyes, and the two feelers that feed the thread.
    scan('spinning_wheel_01', 'wheel', (0.0, -0.30, 2.22), (0, 0, 90), 1.05, 9000, keep=lambda q: q.z > -0.16 and q.y < 0.14, gain=0.55, moss=0.2)
    hoop((0, -0.36, 2.02), (0, 1, 0), 0.20, rust(), 'body', 0.10, 0.03, 34)
    for i, (x, z, r) in enumerate(((-0.10, 1.98, 0.052), (0.10, 1.98, 0.052), (-0.215, 2.10, 0.036), (0.215, 2.10, 0.036), (-0.05, 2.12, 0.030), (0.05, 2.12, 0.030))):
        lathe([(r, 0), (r * 1.5, 0), (r * 1.55, 0.03), (r, 0.04), (r, 0)], iron(), 'lamp', (x, -0.44, z), (90, 0, 0), 22); lathe([(0, 0), (r, 0), (r * 0.75, 0.018), (0, 0.028)], glow((1.0, 0.58, 0.22), 36), 'lamp', (x, -0.45, z), (90, 0, 0), 20)
    for s in (-1, 1):
        q = 'feelL' if s < 0 else 'feelR'; f = [(s * 0.17, -0.38, 1.92), (s * 0.50, -0.80, 1.98), (s * 0.62, -0.95, 1.58), (s * 0.40, -0.90, 1.24)]; tube(f, (0.06, 0.05, 0.042, 0.018), iron(gain=1.0, moss=0.2), q, 14, 40); tube([V(f[-1]) + V((0, 0, 0.12)), V(f[-1]) + V((-s * 0.09, 0, 0.0)), V(f[-1]) + V((-s * 0.13, 0, -0.10))], (0.03, 0.022, 0.004), iron(gain=1.4), q, 10, 14)
        for t in (0.34, 0.64):
            o, d = on(f, t); lathe([(0, -0.07), (0.075, -0.07), (0.075, 0.07), (0, 0.07)], rust(), q, o, (90, 0, 0), 20); bolt(o + V((0, -0.07, 0)), (0, -1, 0), None, q, 0.028)
    # Its work: warp hung each side from the knees to the mud, strung with beads of wood, and a web of it behind.
    hemp = plain((0.23, 0.19, 0.125), 0.9, grain=0.004, moss=0.25)
    for s in (-1, 1):
        q = 'warpL' if s < 0 else 'warpR'; top = [V((s * (0.70 + 0.105 * i), -0.12 - 0.05 * i, 2.42 + 0.01 * i)) for i in range(7)]
        beam((s * 0.60, -0.05, 2.45), (s * 1.42, -0.46, 2.50), 0.075, 0.075, timber(), q); beam((s * 0.66, -0.10, 0.36), (s * 1.44, -0.48, 0.34), 0.08, 0.08, timber(), q)
        for i, a in enumerate(top):
            b = V((s * (0.72 + 0.105 * i), -0.13 - 0.05 * i, 0.38)); tube([a, a.lerp(b, 0.5) + V((0.012 * math.sin(i * 2.1), 0, 0)), b], 0.0075, hemp, q, 6, 20, False)
            for j in range(5 + (i * 5) % 4):
                z = 0.10 + 0.8 * ((i * 0.37 + j * 0.171) % 1); c = a.lerp(b, z); lathe([(0.008, -0.030), (0.028, -0.022), (0.036, 0.0), (0.028, 0.022), (0.008, 0.030)], timber(gain=0.32 + 0.14 * ((i + j) % 3), moss=0.1), q, c, (RNG.uniform(-9, 9), 0, 40 * j), 14)
        rope([(s * 1.30, -0.42, 2.50), (s * 1.10, -0.2, 2.60), (s * 0.88, 0.1, 2.52)], 0.015, q)
    for i in range(11):
        x = -1.15 + 0.23 * i; tube([(x * 1.05, 1.35, 2.35 - 0.25 * abs(x)), (x * 0.9 + 0.03, 1.30, 1.2), (x * 1.2, 1.35, 0.0)], 0.0065, hemp, 'web', 5, 24, False)
    def tied(i, z):
        """Where the ith leg is at height z: the web is tied there."""
        a, b, c = bent[i]; a, b = (a, b) if z > b.z else (b, c); return a.lerp(b, (a.z - z) / (a.z - b.z))
    for z in (0.5, 0.95, 1.35, 1.72, 2.02):
        tube([tied(4, z + 0.18), (-1.15, 1.32, z + 0.08), (-0.4, 1.28, z - 0.05), (0.4, 1.28, z - 0.05), (1.15, 1.32, z + 0.08), tied(5, z + 0.18)], 0.006, hemp, 'web', 5, 60, False)
    tube([tied(4, 2.16), *[(x * 1.05, 1.35, 2.35 - 0.25 * abs(x)) for x in np.linspace(-1.15, 1.15, 7)], tied(5, 2.16)], 0.011, hemp, 'web', 6, 70, False)   # the strand the rest hangs from


PARTS = {'body': None, 'wheel': ('body', (0, -0.3, 2.4)), 'lamp': 'body', 'feelL': ('body', (-0.17, -0.38, 1.92)), 'feelR': ('body', (0.17, -0.38, 1.92)), 'warpL': ('body', (-1.0, -0.25, 2.47)), 'warpR': ('body', (1.0, -0.25, 2.47)), 'web': 'body'}
for _i, _x in enumerate((-1, 1) * 4):
    PARTS[f'leg{_i + 1}'] = ('body', (_x * 0.30, 0.35, 2.05))
SHED = ['warpL', 'wheel', 'warpR', 'feelR']
