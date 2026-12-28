"""The Flanker: a raft of lashed logs that crawls the Channels, with a sluice blade reaching round on each side to come in from behind."""
from kit import *

NAME = 'The Flanker'


def blade(s):
    """One reach: shoulder, elbow, wrist, and a sluice gate sharpened along its foot."""
    p = 'armL' if s < 0 else 'armR'; q = 'bladeL' if s < 0 else 'bladeR'
    a, b, c = V((s * 0.86, 0.45, 0.78)), V((s * 1.80, 0.55, 1.50)), V((s * 1.50, 0.05, 2.36))
    lower = [a, (a + b) / 2 + V((s * 0.05, 0, -0.07)), b]; upper = [b, (b + c) / 2 + V((s * 0.10, 0, 0.03)), c]
    scan('dead_tree_trunk', p, along=lower, girth=(1.45, 1.2, 1.1), tris=3000, drip=0.3, gain=0.7); scan('dead_tree_trunk', p, along=upper, girth=(1.2, 0.95, 0.8), tris=2600, drip=0.3, gain=0.7)
    for path, ts, r in ((lower, (0.22, 0.8), 0.18), (upper, (0.25, 0.82), 0.145)):
        for t in ts:
            o, d = on(path, t); hoop(o, d, r, rust(), p, 0.07, 0.018)
    for o, r in ((b, 0.17), (c, 0.13)):
        lathe([(0, -0.2), (r * 0.8, -0.2), (r, -0.17), (r, 0.17), (r * 0.8, 0.2), (0, 0.2)], iron(drip=0.2), p, o, (90, 0, 0), 28); bolt(o + V((0, -0.2, 0)), (0, -1, 0), None, p, 0.05)
    j, k = a + V((-s * 0.2, -0.2, 0.42)), on(upper, 0.34)[0] + V((0, -0.14, 0)); m = j.lerp(k, 0.55); tube([j, m], 0.052, plateiron(), p, 16, 8); tube([m, k], 0.027, iron(gain=1.5, wear=1, dirt=0.2), p, 12, 6); hoop(m, k - j, 0.054, iron(), p, 0.06, 0.014, 20)
    beam((j.x, j.y, 0.62), (j.x, j.y, j.z + 0.05), 0.11, 0.09, timber(), 'body'); bolt(j + V((0, -0.07, 0)), (0, -1, 0), None, 'body', 0.04)
    # The gate: planks in an iron frame, hung from the wrist and swung in toward the middle.
    w = c + V((-s * 0.20, -0.22, -0.02)); tilt = s * 21; n = 5; made = []
    for i in range(n):
        made.append(box((0.135, 0.055, 1.22 - 0.07 * abs(i - 2)), timber(drip=0.4, tar=0), q, ((i - 2) * 0.142, 0, -0.66), (0, 0, 0), 6, 0.012))
    for z, h in ((-0.14, 0.10), (-0.62, 0.08), (-1.10, 0.08)):
        made.append(box((0.80, 0.095, h), rust(), q, (0, 0, z))); made.append(rivets([((x, -0.05, z), (0, -1, 0)) for x in np.linspace(-0.34, 0.34, 6)], None, q, 0.02))
    edge, P, no = sheet(lambda u, v: ((u - 0.5) * (0.86 - 0.10 * v), 0.0, -1.10 - v * (0.30 + 0.16 * math.sin(u * 3.14))), 26, 9, 0.022, plateiron(wear=1.0, drip=0.3), q, 0.012, 3 + s); made.append(edge)
    made.append(tube([(0, 0, 0.16), (0, 0, -0.12)], 0.05, iron(), q, 14, 6)); made.append(lathe([(0.05, 0), (0.11, 0), (0.11, 0.05), (0.05, 0.05)], iron(), q, (0, 0, -0.10), sides=20))
    for o in made:
        place(o, w, (6, tilt, -s * 26))
    chain([w + V((0, 0, 0.1)), c + V((-s * 0.05, -0.05, 0.16)), on(upper, 0.6)[0] + V((s * 0.05, -0.17, 0.1))], 0.07, None, q)


def build():
    WEATHER.update(tar=0.10, drip=0.15, dirt=0.85, wear=0.7, damp=0.62, moss=0.35)
    # The raft: seven logs side by side, run fore and aft, ends to the player, bound with chain and iron.
    for i, x in enumerate((-0.90, -0.60, -0.30, 0.0, 0.31, 0.61, 0.91)):
        r = 1.12 + 0.12 * math.sin(i * 2.4); y = -0.62 + 0.09 * math.cos(i * 1.9); z = 0.46 + 0.05 * math.cos(i * 1.3) + 0.05 * abs(x)
        scan('dead_tree_trunk', 'body', along=[(x, y, z), (x * 1.02, 0.5, z + 0.05), (x, 1.5, z + 0.02)], girth=r, tris=2600, gain=0.72)
        lathe([(0.0, 0.0), (0.10 * r, 0.0), (0.128 * r, 0.02), (0.13 * r, 0.05)], timber(gain=0.55), 'body', (x, y - 0.005, z), (-90, 0, i * 50), 24, wob=0.12)
    for y in (-0.30, 0.62):
        beam((-1.16, y, 0.70), (1.16, y, 0.70), 0.16, 0.14, timber(), 'body')
        for x in (-0.9, -0.3, 0.31, 0.91):
            bolt((x, y, 0.77), (0, 0, 1), None, 'body', 0.036)
    # Paddle wheels it hauls itself along with, two a side.
    for k, (s, y) in enumerate(((-1, -0.35), (1, -0.35), (-1, 0.85), (1, 0.85))):
        q = f'wheel{k + 1}'; o = V((s * 1.24, y, 0.42)); hoop(o, (1, 0, 0), 0.36, rust(tar=0.12), q, 0.16, 0.03, 40); hoop(o, (1, 0, 0), 0.10, iron(), q, 0.22, 0.03, 24); tube([o - V((0.24, 0, 0)), o + V((0.18, 0, 0))], 0.045, iron(), q, 14, 5); bolt(o + V((s * 0.16, 0, 0)), (s, 0, 0), None, q, 0.05)
        for i in range(8):
            a = 2 * math.pi * i / 8; d = V((0, math.cos(a), math.sin(a))); beam(o + d * 0.10, o + d * 0.46, 0.15, 0.045, timber(tar=0.15), q, math.degrees(0))
    for s in (-1, 1):
        blade(s)
    # The winch house at the back, its drum, and the eye.
    box((1.18, 0.5, 0.06), rust(), 'house', (0, 0.62, 0.80)); lathe([(0, -0.44), (0.29, -0.44), (0.29, -0.40), (0.16, -0.39), (0.16, 0.39), (0.29, 0.40), (0.29, 0.44), (0, 0.44)], plateiron(), 'house', (0, 0.62, 1.08), (0, 90, 0), 36)
    coil = [(0.0 + x, 0.62 + 0.185 * math.cos(a), 1.08 + 0.185 * math.sin(a)) for x, a in zip(np.linspace(-0.36, 0.36, 190), np.linspace(0, 2 * math.pi * 17, 190))]; tube(coil, 0.021, plain((0.13, 0.095, 0.06), 0.9, grain=0.004), 'house', 8, 420)
    for s in (-1, 1):
        beam((s * 0.52, 0.62, 0.74), (s * 0.50, 0.66, 1.52), 0.12, 0.16, timber(), 'house')
        tube([(s * 0.44, 0.62, 1.08), (s * 0.62, 0.62, 1.08)], 0.05, iron(), 'house', 14, 5)
    beam((-0.64, 0.66, 1.55), (0.64, 0.66, 1.55), 0.14, 0.14, timber(), 'house')
    scan('old_military_compressor', 'house', (0.0, 1.30, 1.18), (0, 0, 90), 0.80, 9000, gain=0.42, sat=0.5)
    tube([(0.02, 0.60, 1.58), (0.0, 0.2, 1.80), (0, -0.06, 1.72), (0, -0.08, 1.64)], 0.026, iron(), 'lamp', 12, 24); lantern((0, -0.08, 1.42), 1.65, 'lamp', (0, 0, -20), 60)
    for s in (-1, 1):
        rope([(s * 0.30, 0.50, 1.26), (s * 0.9, 0.3, 1.70), (s * 1.44, 0.02, 2.34)], 0.017, 'bladeL' if s < 0 else 'bladeR')
    chain([(-1.05, -0.60, 0.60), (-0.5, -0.76, 0.42), (0, -0.78, 0.36), (0.5, -0.76, 0.42), (1.05, -0.60, 0.60)], 0.09, None, 'body')
    strings([((x, -0.70, 0.38), RNG.uniform(0.08, 0.22)) for x in (-0.85, -0.55, -0.28, 0.05, 0.33, 0.6, 0.88)])


PARTS = {'body': None, 'house': 'body', 'lamp': ('house', (0.02, 0.6, 1.58)), 'armL': ('body', (-0.86, 0.45, 0.78)), 'armR': ('body', (0.86, 0.45, 0.78)), 'bladeL': ('armL', (-1.30, -0.17, 2.34)), 'bladeR': ('armR', (1.30, -0.17, 2.34)),
         'wheel1': ('body', (-1.24, -0.35, 0.42)), 'wheel2': ('body', (1.24, -0.35, 0.42)), 'wheel3': ('body', (-1.24, 0.85, 0.42)), 'wheel4': ('body', (1.24, 0.85, 0.42))}
SHED = ['wheel1', 'wheel2', 'bladeL', 'bladeR']
