"""The Knot: three roots grown round one another into a ring and clamped shut. It stands on its own ends and tightens."""
from kit import *

NAME = 'The Knot'
C = V((0, 0.55, 1.42))


def ring(k, t, R=1.16):
    """The kth root at turn t (0..1): it goes round the ring once while winding round the other two."""
    a = 2 * math.pi * t; b = 2 * math.pi * (t * 3 + k / 3); r = R * (1 + 0.05 * math.sin(2 * a + 1)) + 0.155 * math.cos(b); return C + V((r * math.cos(a) * 1.13, 0.19 * math.sin(b), r * math.sin(a) * 0.98))


def arc(k, lo, hi, part, r, mat, seed, n=64):
    pts = [ring(k, lo + (hi - lo) * i / 22) for i in range(23)]; return tube(pts, r, mat, part, 20, n, True, 0.12, 0.30, seed)


def build():
    WEATHER.update(tar=0.12, drip=0.2, dirt=0.95, wear=0.75, damp=0.62, moss=0.5)
    # The ring in four quarters, so a quarter can come away.
    for q in range(4):
        for k in range(3):
            arc(k, q / 4 - 0.004 + 0.125, (q + 1) / 4 + 0.004 + 0.125, f'arc{q + 1}', 0.128 - 0.012 * k, bark(gain=0.95 - 0.12 * k), k * 5 + 1)
    # Iron clamps over each joint, bolted, with a tightening screw.
    for i in range(8):
        t = (i + 0.5) / 8 + 0.0625; a = 2 * math.pi * t; o = sum((ring(k, t) for k in range(3)), V()) / 3; d = V((-math.sin(a) * 1.13, 0, math.cos(a) * 0.98)); q = f'arc{int(((t - 0.125) % 1) * 4) + 1}'
        hoop(o, d, 0.305, rust(), q, 0.095, 0.028, 40, 0.98); out = V((math.cos(a), 0, math.sin(a)))
        for s in (-1, 1):
            box((0.13, 0.05, 0.10), rust(), q, o + V((0, -0.32, 0)) + d.normalized() * 0.0 + out * 0.03 * s, (0, -math.degrees(a), 0))
        bolt(o + V((0, -0.345, 0)), (0, -1, 0), None, q, 0.045)
        if i % 2:
            e = o + out * 0.30; tube([e, e + out * 0.24], 0.024, iron(gain=1.3), q, 12, 6); hoop(e + out * 0.20, out, 0.028, iron(), q, 0.05, 0.05, 6); tube([e + out * 0.22 - V((0, 0.13, 0)), e + out * 0.22 + V((0, 0.13, 0))], 0.015, iron(gain=1.4), q, 10, 5)
    # Legs: the roots' own ends, braced outward and splayed.
    for i, (x, y, z, r) in enumerate(((-1.62, -0.45, 0.95, 0.15), (1.62, -0.45, 0.95, 0.15), (-0.78, -0.62, 0.52, 0.13), (0.80, -0.62, 0.52, 0.13), (-1.5, 1.5, 0.9, 0.14), (1.5, 1.5, 0.9, 0.14))):
        a = V((x * 0.62, 0.55, z * 0.72)); pts = [a, V((x * 0.90, 0.55 + (y - 0.55) * 0.45, z * 1.02)), V((x * 1.04, 0.55 + (y - 0.55) * 0.85, z * 0.45)), V((x * 1.02, y, -0.05))]; tube(pts, (r, r * 1.05, r * 0.8, r * 0.45), bark(tar=0.18), f'leg{i + 1}', 18, 60, True, 0.14, 0.32, i + 20)
        for j in (-1, 0.2, 1):
            e = V((x * 1.03, y + 0.03, 0.12)); tube([e, e + V((0.16 * j, -0.10, 0.0)), e + V((0.32 * j, -0.20 + 0.06 * abs(j), -0.16))], (r * 0.5, r * 0.36, r * 0.1), bark(tar=0.18), f'leg{i + 1}', 10, 24, True, 0.15, 0.3, i + j)
        o, d = on(pts, 0.42); hoop(o, d, r * 1.12, rust(), f'leg{i + 1}', 0.06, 0.018, 28)
    # Loose rootlets, and the lamp caged where the three cross at the top.
    for i in range(26):
        t = RNG.random(); a = 2 * math.pi * t; o = ring(i % 3, t); out = V((math.cos(a), RNG.uniform(-0.8, 0.4), math.sin(a) + 0.1)).normalized(); L = RNG.uniform(0.14, 0.42); q = f'arc{int(((t - 0.125) % 1) * 4) + 1}'; tube([o + out * 0.05, o + out * (0.10 + L * 0.4) + V((0, 0, 0.03)), o + out * (0.08 + L) - V((0, 0, L * 0.4))], (0.028, 0.017, 0.003), bark(gain=0.7), q, 8, 20, False, 0.2, 0.2, i)
    top = C + V((0, -0.42, 1.10)); lathe([(0.10, -0.05), (0.19, -0.05), (0.20, 0.0), (0.15, 0.06), (0.10, 0.05), (0.10, -0.05)], rust(), 'lamp', top, (90, 0, 0), 32); lathe([(0, 0), (0.105, 0), (0.09, 0.035), (0.04, 0.055), (0, 0.06)], glow((1, 0.5, 0.15), 40), 'lamp', top + V((0, -0.02, 0)), (90, 0, 0), 28)
    for a in range(0, 180, 45):
        v = V((math.cos(math.radians(a)), 0, math.sin(math.radians(a)))); tube([top + v * 0.155 + V((0, -0.05, 0)), top + V((0, -0.13, 0)), top - v * 0.155 + V((0, -0.05, 0))], 0.010, iron(), 'lamp', 8, 16)
    for s in (-1, 1):
        chain([C + V((s * 0.42, -0.36, 1.05)), C + V((s * 0.72, -0.44, 0.62)), C + V((s * 1.14, -0.36, 0.42))], 0.085, None, 'lamp')
    strings([(ring(k, t) - V((0, 0.05, 0.10)), RNG.uniform(0.12, 0.34)) for k, t in ((0, 0.20), (1, 0.24), (2, 0.29), (0, 0.33), (1, 0.17))], None, 'arc1')


PARTS = {'arc3': None}
PARTS.update({'arc1': ('arc3', tuple(C)), 'arc2': ('arc3', tuple(C)), 'arc4': ('arc3', tuple(C)), 'lamp': ('arc1', tuple(C + V((0, -0.3, 1.1))))})
for _i, (_x, _z) in enumerate(((-1.62, 0.95), (1.62, 0.95), (-0.78, 0.52), (0.80, 0.52), (-1.5, 0.9), (1.5, 0.9))):
    PARTS[f'leg{_i + 1}'] = ('arc3', (_x * 0.62, 0.55, _z * 0.72))
SHED = ['leg5', 'arc4', 'leg6', 'leg2']
