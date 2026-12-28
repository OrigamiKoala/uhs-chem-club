"""The Twin: two waders of drowned timber, each the other's mirror image, joined across the top by one yoke. Nothing turns one into the other."""
from kit import *

NAME = 'The Twin'


def wader(P):
    """The right-hand one, facing in. `P(name)` names its parts."""
    b, n, h = P('body'), P('neck'), P('head')
    # Two stilt legs, the near one bent back as a wader's is.
    for p, hip, y, k in ((P('legA'), (1.28, 0.10, 1.30), -0.42, 0.18), (P('legB'), (1.46, 0.50, 1.30), 0.75, 0.05)):
        path = [hip, V((hip[0] + 0.18 + k, y * 0.9, 0.86)), V((hip[0] + 0.02, y, 0.44)), V((hip[0] - 0.05, y, 0.0))]; scan('dry_branches_medium_01', p, along=path, girth=(1.7, 1.25, 1.1, 1.3), tris=2600, only='medium_01_b', gain=0.42, tar=0.32); tube(path, (0.085, 0.06, 0.05, 0.05), bark(tar=0.3), p, 14, 50, True, 0.1, 0.25, 3)
        o, d = on(path, 0.36); lathe([(0, -0.10), (0.08, -0.10), (0.10, -0.08), (0.10, 0.08), (0.08, 0.10), (0, 0.10)], iron(), p, o, (90, 0, 0), 22); bolt(o + V((0, -0.1, 0)), (0, -1, 0), None, p, 0.032)
        for a in (-150, -95, -40, 70):
            q = V((path[-1].x, path[-1].y, 0.10)); e = q + V((0.34 * math.cos(math.radians(a)), 0.34 * math.sin(math.radians(a)), -0.12)); tube([q, q.lerp(e, 0.5) + V((0, 0, 0.05)), e], (0.045, 0.035, 0.012), iron(tar=0.12), p, 10, 14)
    # The hull: ribs and strakes like a skiff stood on its stern, tail high.
    def skin(u, v, r=1.0):
        a = (u - 0.5) * 2 * math.pi * 0.80 - math.pi / 2; t = v; w = 0.40 * r * math.sin(math.pi * min(1, 0.10 + 0.90 * t) ** 0.8) ** 0.7; c = V((1.10 + 0.86 * t, 0.30, 1.30 + 0.34 * t + 0.30 * t * t)); return c + V((-0.25 * math.sin(a) * w, math.cos(a) * w * 0.9, math.sin(a) * w))
    for i in range(9):
        u0 = i / 9; ob, _, _ = sheet(lambda u, v: skin(u0 + u * 0.125, v, 1.0 + 0.045 * u), 3, 22, 0.022, timber(gain=0.36, drip=0.4, moss=0.3), b, 0.012, i, (0.14, 1.1)); 
    for t in (0.12, 0.36, 0.60, 0.84):
        tube([skin(u, t, 1.07) for u in np.linspace(0, 1, 15)], 0.020, rust(), b, 8, 50); rivets([(skin(u, t, 1.13), skin(u, t, 1.5) - skin(u, t, 1)) for u in np.linspace(0.06, 0.94, 9)], None, b, 0.014)
    scan('old_drill_press', b, (1.52, 0.30, 1.46), (0, 62, 0), 0.72, 5000, only='old_drill_press', gain=0.35, sat=0.4)
    # The neck: an S of jointed pipe with a cable down it, and the head it strikes with.
    neck = [(1.12, 0.22, 1.42), (0.86, 0.06, 1.62), (1.02, -0.02, 2.02), (1.20, -0.06, 2.36), (0.98, -0.14, 2.60), (0.74, -0.20, 2.50)]
    tube(neck, (0.12, 0.10, 0.085, 0.075, 0.07, 0.075), plateiron(gain=0.5), n, 20, 80)
    for t in np.linspace(0.05, 0.95, 13):
        o, d = on(neck, float(t)); hoop(o, d, 0.118 - 0.045 * min(1, t * 1.6), iron(), n, 0.045, 0.02, 24)
    off = [V(p) + V((0.10, -0.10, 0.02)) for p in neck]; tube(off, 0.017, plain((0.02, 0.018, 0.016), 0.45, dirt=0.4), n, 8, 70)
    lathe([(0, -0.15), (0.07, -0.15), (0.135, -0.08), (0.145, 0.02), (0.12, 0.13), (0.05, 0.17), (0, 0.17)], rust(gain=0.5), h, (0.66, -0.22, 2.42), (0, 40, 0), 28)
    scan('bolt_cutters_01', h, (0.50, -0.26, 2.27), (0, 225, 8), 1.05, 3400, keep=lambda p: p.z > -0.12, gain=0.8, wear=1.0)
    lathe([(0.055, 0), (0.09, 0), (0.092, 0.04), (0.06, 0.05), (0.055, 0)], iron(), h, (0.63, -0.355, 2.46), (90, 0, 0), 24); lathe([(0, 0), (0.058, 0), (0.052, 0.016), (0, 0.024)], glow((1, 0.55, 0.2), 42), h, (0.63, -0.36, 2.46), (90, 0, 0), 24)
    # Wing: four blades of plate laid over the hull like closed feathers.
    for i in range(5):
        ob, G, no = sheet(lambda u, v: (1.06 + 0.10 * i + v * (0.80 - 0.05 * i), -0.10 - 0.035 * (5 - i) - 0.05 * math.sin(u * 3.1), 1.66 - 0.085 * i + 0.30 * v * v + 0.16 * v + (0.5 - u) * 0.20 * (1 - 0.75 * v ** 3)), 6, 18, 0.014, plateiron(gain=0.5), P('wing'), 0.02, i, (0.2, 0.9)); rivets([(G[1, j] , (0, -1, 0)) for j in (2, 4)], None, P('wing'), 0.015)


def build():
    WEATHER.update(tar=0.12, drip=0.25, dirt=0.85, wear=0.75, damp=0.65, moss=0.2)
    before = set(bpy.data.objects); wader(lambda n: n + 'R'); made = [o for o in bpy.data.objects if o not in before]
    for o in made:   # the other hand: the same pieces through a mirror, faces turned back out
        m = o.copy(); m.data = o.data.copy(); m.data.transform(Matrix.Diagonal((-1, 1, 1, 1)) @ o.matrix_world); m.data.flip_normals(); m.matrix_world = Matrix(); m['part'] = o['part'][:-1] + 'L'; bpy.context.scene.collection.objects.link(m)
    # The yoke.
    yoke = [(-1.62, 0.55, 2.02), (-0.8, 0.62, 2.16), (0, 0.64, 2.20), (0.8, 0.62, 2.16), (1.62, 0.55, 2.02)]; scan('dead_tree_trunk', 'yoke', along=yoke, girth=(0.95, 1.15, 0.95), tris=4200, gain=0.6)
    for x in (-1.2, -0.55, 0.55, 1.2):
        o, d = on(yoke, (x + 1.62) / 3.24); hoop(o, d, 0.17, rust(), 'yoke', 0.06, 0.018)
    for s in (-1, 1):
        chain([(s * 1.30, 0.52, 2.0), (s * 1.34, 0.42, 1.86), (s * 1.34, 0.36, 1.72)], 0.075, None, 'yoke')
    hoop((0, 0.62, 2.16), (0, 1, 0), 0.20, iron(), 'yoke', 0.10, 0.03, 36); lantern((0, 0.56, 1.84), 1.5, 'lamp', (0, 0, 0), 55); chain([(0, 0.6, 2.14), (0, 0.56, 2.08)], 0.05, None, 'lamp')


PARTS = {'yoke': None, 'lamp': ('yoke', (0, 0.6, 2.2))}
for _h, _s in (('L', -1), ('R', 1)):
    PARTS.update({'body' + _h: ('yoke', (_s * 1.30, 0.5, 2.0)), 'neck' + _h: ('body' + _h, (_s * 1.12, 0.22, 1.42)), 'head' + _h: ('neck' + _h, (_s * 0.74, -0.2, 2.5)), 'wing' + _h: ('body' + _h, (_s * 1.06, -0.1, 1.6)), 'legA' + _h: ('body' + _h, (_s * 1.28, 0.1, 1.3)), 'legB' + _h: ('body' + _h, (_s * 1.46, 0.5, 1.3))})
SHED = ['wingL', 'wingR', 'headL', 'headR']
