"""The Static: a snag the lightning split, strung with wire and wound with copper. It drowns every reading near it."""
from kit import *

NAME = 'The Static'
copper = lambda **k: plain((0.36, 0.155, 0.075), 0.34, 1.0, 0.001, **{'dirt': 0.9, 'wear': 0.4, **k})
china = lambda **k: plain((0.34, 0.31, 0.27), 0.22, 0.0, 0.0005, **{'dirt': 0.8, **k})
wire = lambda **k: plain((0.03, 0.026, 0.024), 0.5, 0.6, 0.001, **{'dirt': 0.3, 'wear': 0, **k})


def insulator(p, out, part, size=1.0):
    q = V(out).to_track_quat('Z', 'Y').to_euler(); t = [math.degrees(a) for a in q]; prof = [(0, 0), (0.025, 0), (0.025, 0.03)]
    for i in range(4):
        z = 0.03 + i * 0.045; r = 0.085 - i * 0.010; prof += [(0.032, z), (r, z + 0.006), (r * 0.98, z + 0.016), (0.034, z + 0.036)]
    lathe(prof + [(0.03, 0.225), (0.04, 0.24), (0.03, 0.262), (0, 0.265)], china(), part, p, t, 28, size); return V(p) + V(out).normalized() * 0.235 * size


def build():
    WEATHER.update(tar=0.12, drip=0.15, dirt=0.8, wear=0.7, damp=0.66, soot=0.75)
    # The snag, split down the middle from the top: two horns off one bole.
    stem = [(0.0, 0.95, -0.05), (0.03, 0.95, 0.45), (0.0, 0.92, 0.95)]; tube(stem, (0.52, 0.40, 0.36), bark(gain=0.7), 'body', 34, 40, True, 0.16, 0.4, 2)
    horns = {}
    for s in (-1, 1):
        h = [V((s * 0.12, 0.92, 0.80)), V((s * 0.62, 0.85, 1.30)), V((s * 1.12, 0.62, 1.90)), V((s * 1.02, 0.48, 2.72))]; horns[s] = h; p = 'hornL' if s < 0 else 'hornR'
        scan('dead_tree_trunk_02', p, along=h, girth=(0.52, 0.44, 0.34, 0.22), tris=6500, gain=0.36, sat=0.5); tube(h, (0.27, 0.20, 0.13, 0.05), bark(gain=0.55), p, 24, 70, True, 0.18, 0.42, 3 + s)
        for i, (t, L, up) in enumerate(((0.42, 0.50, 0.25), (0.62, 0.62, 0.05), (0.78, 0.44, 0.40), (0.90, 0.34, 0.2))):   # broken branches, each with an insulator
            o, d = on(h, t); v = V((s * 1.0, -0.35 - 0.2 * (i % 2), up)).normalized(); tube([o, o + v * L * 0.5 + V((0, 0, 0.04)), o + v * L], (0.07 - 0.010 * i, 0.045, 0.028), bark(gain=0.5), p, 12, 24, True, 0.2, 0.4, i + s * 5)
        for t in (0.30, 0.55, 0.80):
            o, d = on(h, t); hoop(o, d, 0.235 - 0.15 * t, rust(), p, 0.05, 0.016, 28)
    # Root feet.
    for i, (x, y) in enumerate(((-1.35, -0.25), (-0.72, -0.60), (0.75, -0.58), (1.38, -0.20), (-1.0, 1.7), (1.0, 1.7))):
        tube([(x * 0.18, 0.95 + (y - 0.95) * 0.12, 0.42), (x * 0.5, 0.95 + (y - 0.95) * 0.48, 0.34), (x * 0.82, 0.95 + (y - 0.95) * 0.82, 0.10), (x, y, -0.08)], (0.21, 0.16, 0.11, 0.04), bark(gain=0.65, tar=0.16), f'leg{i + 1}', 16, 50, True, 0.2, 0.4, i + 30)
    # The coil: copper wound round and round a ring of plate, stood in the fork, wide enough to work through.
    O = V((0, 0.34, 1.42)); tube([O + V((0.74 * math.cos(q), 0, 0.74 * math.sin(q))) for q in np.linspace(0, 2 * math.pi, 41)], 0.098, rust(soot=0.4), 'coil', 18, 120, False)
    for seg in range(8):
        a0 = 2 * math.pi * (seg + 0.12) / 8; a1 = 2 * math.pi * (seg + 0.88) / 8; turns = 12; pts = []
        for i in range(turns * 12 + 1):
            q = a0 + (a1 - a0) * i / (turns * 12); w = 2 * math.pi * i / 12; c = V((math.cos(q), 0, math.sin(q))); pts.append(O + c * (0.74 + 0.118 * math.cos(w)) + V((0, 0.118 * math.sin(w), 0)))
        from kit import _strand
        _strand(pts, 0.0145, copper(soot=0.12), 'coil', 5)
        q = 2 * math.pi * seg / 8; c = V((math.cos(q), 0, math.sin(q))); d = (-math.sin(q), 0, math.cos(q)); hoop(O + c * 0.74, d, 0.108, iron(soot=0.2), 'coil', 0.075, 0.030, 26); bolt(O + c * 0.74 + V((0, -0.135, 0)), (0, -1, 0), None, 'coil', 0.026)
    for a in (35, 145, 215, 325):
        v = V((math.cos(math.radians(a)), 0, math.sin(math.radians(a)))); beam(O + v * 0.84 + V((0, 0.02, 0)), O + v * 1.02 + V((0, 0.32, 0)), 0.09, 0.09, rust(soot=0.3), 'coil')
    box((0.34, 0.24, 0.16), rust(soot=0.3), 'coil', O + V((0, 0.0, -0.89))); lead = [insulator(O + V((s * 0.10, -0.02, -0.80)), (s * 0.35, -0.7, 0.35), 'coil', 0.62) for s in (-1, 1)]
    # Wires from insulator to insulator, horn to horn, sagging.
    ends = {}
    for s in (-1, 1):
        p = 'hornL' if s < 0 else 'hornR'; ends[s] = [insulator(on(horns[s], t)[0] + V((s * w, y, z)), (s * a, -0.25, 1), p, 0.95) for t, w, y, z, a in ((0.42, 0.44, -0.24, 0.13, 0.5), (0.62, 0.52, -0.28, 0.06, 0.4), (0.78, 0.36, -0.14, 0.17, 0.3), (0.985, 0.0, -0.02, 0.0, 0.0))]
        for a, b in zip(ends[s], ends[s][1:]):
            tube([a, a.lerp(b, 0.5) + V((s * 0.05, 0, -0.06)), b], 0.0075, wire(), p, 6, 20)
        lathe([(0, -0.05), (0.10, -0.05), (0.115, 0.0), (0.10, 0.05), (0, 0.05)], rust(), p, ends[s][3] + V((0, 0, 0.03)), (0, 0, 0), 28)
    for i, z in ((3, -0.30), (2, -0.42)):
        a, b = ends[-1][i], ends[1][i]; tube([a, a.lerp(b, 0.25) + V((0, 0, z * 0.72)), a.lerp(b, 0.5) + V((0, 0, z)), a.lerp(b, 0.75) + V((0, 0, z * 0.72)), b], 0.0085, wire(), 'wires', 6, 60)
    for s in (-1, 1):
        a, b = ends[s][0], lead[0 if s < 0 else 1]; tube([a, a.lerp(b, 0.5) + V((0, -0.05, -0.30)), b], 0.010, wire(), 'wires', 6, 40)
    # Three valves on the crown of the coil, lit from inside: the face it has.
    for i, (x, r) in enumerate(((-0.26, 0.85), (0.0, 1.05), (0.26, 0.85))):
        o = O + V((x, -0.03, 0.845 - abs(x) * 0.42)); lathe([(0, 0), (0.075 * r, 0), (0.08 * r, 0.03), (0.055 * r, 0.09), (0, 0.09)], iron(soot=0.2), 'lamp', o, (0, x * 60, 0), 24); lathe([(0.045 * r, 0.09), (0.085 * r, 0.16), (0.09 * r, 0.22), (0.06 * r, 0.29), (0.0, 0.315)], glow((1.0, 0.72, 0.42), 14), 'lamp', o, (0, x * 60, 0), 24)
        for a in range(0, 360, 90):
            place(tube([(0.075 * r, 0, 0.05), (0.107 * r, 0, 0.18), (0.085 * r, 0, 0.30), (0, 0, 0.355)], 0.006, iron(), 'lamp', 6, 16), o, (0, x * 60, a + 45))
    scan('power_box_01', 'body', (0.0, 0.52, 0.42), (0, 0, 0), 0.92, 4200, only='power_box_01_box', gain=0.34, sat=0.15, soot=0.5)


PARTS = {'body': None, 'hornL': ('body', (-0.12, 0.92, 0.9)), 'hornR': ('body', (0.12, 0.92, 0.9)), 'coil': ('body', (0, 0.34, 0.62)), 'lamp': ('coil', (0, 0.3, 2.1)), 'wires': 'body'}
for _i, (_x, _y) in enumerate(((-1.35, -0.25), (-0.72, -0.60), (0.75, -0.58), (1.38, -0.20), (-1.0, 1.7), (1.0, 1.7))):
    PARTS[f'leg{_i + 1}'] = ('body', (_x * 0.18, 0.95, 0.42))
SHED = ['wires', 'hornL', 'lamp', 'hornR']
