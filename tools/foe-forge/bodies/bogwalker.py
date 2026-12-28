"""The Bogwalker: a tar still that walks the Mounds on stilts of drowned timber. What is worked on hangs between its legs."""
from kit import *

NAME = 'The Bogwalker'


def leg(side, front, k):
    """Hip, knee, foot: two trunks and a jack, spread wide and planted in the tar."""
    s = side; y = -0.55 if front else 0.75; w = 1.62 if front else 1.22; part = f'leg{k}'
    hip = V((s * 0.40, y * 0.45, 1.72)); knee = V((s * (w * 0.93), y * 0.95, 2.06 if front else 1.96)); foot = V((s * w, y * 1.3, -0.05))
    thigh = [hip, (hip + knee) / 2 + V((0, 0, 0.09)), knee]; shin = [knee + V((0, 0, 0.09)), (foot * 0.5 + knee * 0.5) + V((s * 0.07, 0, 0)), foot]
    scan('dead_tree_trunk', part, along=thigh, girth=(1.35, 1.0, 1.05), tris=3200, drip=0.35, gain=0.7)
    scan('dead_quiver_trunk', part, along=shin[::-1], girth=(1.35, 0.95, 0.85, 0.95), tris=3600, tar=0.62, drip=0.55, gain=0.36, sat=0.6)
    for t, r in ((0.2, 0.17), (0.8, 0.145)):
        p, d = on(thigh, t); hoop(p, d, r, rust(), part, 0.06, 0.018)
    lathe([(0.0, -0.19), (0.115, -0.19), (0.15, -0.15), (0.15, 0.15), (0.115, 0.19), (0, 0.19)], iron(drip=0.3), part, knee, (90, 0, 8 * s), 28); bolt(knee + V((0, -0.19, 0)), (0, -1, 0), None, part, 0.05)
    rivets([(knee + V((0.105 * math.cos(q), -0.185, 0.105 * math.sin(q))), (0, -1, 0)) for q in np.linspace(0, 6.28, 9)[:-1]], None, part, 0.013)
    for t, r in ((0.16, 0.125), (0.23, 0.125), (0.58, 0.118)):
        p, d = on(shin, t); hoop(p, d, r, rust(drip=0.4), part, 0.05, 0.016)
    jack = hip + V((s * 0.1, -0.16, -0.30)); end, d = on(shin, 0.4); m = jack.lerp(end, 0.56)
    tube([jack, m], 0.055, plateiron(drip=0.4), part, 16, 8); tube([m, end], 0.028, iron(gain=1.5, wear=1.0, dirt=0.2), part, 12, 6); hoop(m, end - jack, 0.057, iron(), part, 0.06, 0.014, 20); hoop(end, d, 0.12, iron(), part, 0.08, 0.02)
    lathe([(0.0, 0.0), (0.31, 0.0), (0.345, 0.03), (0.33, 0.08), (0.2, 0.13), (0.16, 0.30), (0.0, 0.30)], rust(tar=0.2), part, foot + V((0, 0, 0.02)), (0, 0, 0), 32, wob=0.05)
    strings([(on(thigh, t)[0] + V((0, 0, -0.12)), RNG.uniform(0.1, 0.34)) for t in (0.35, 0.44, 0.62)], None, part)


def build():
    WEATHER.update(tar=0.18, drip=0.3, dirt=0.9, wear=0.7, damp=0.72)
    k = 0
    for front in (True, False):
        for s in (-1, 1):
            k += 1; leg(s, front, k)
    # The still: a stove drum on its side, a coopered cask riding over it, all of it hung from two bearers.
    Z = 1.74; R = 0.40
    scan('barrel_stove', 'body', (0, 0.05, Z), (90, 0, 0), (1.42, 1.42, 1.42), 7000, drip=0.45, gain=0.42, sat=0.75)
    lathe([(0.0, 0.0), (0.38, 0.0), (0.425, 0.02), (0.43, 0.06), (0.385, 0.09), (0.22, 0.13), (0.0, 0.14)], plateiron(gain=0.5, drip=0.2), 'body', (0, -0.54, Z), (90, 0, 0), 48)
    rivets([((0.365 * math.cos(a), -0.635, Z + 0.365 * math.sin(a)), (0, -1, 0)) for a in np.linspace(0, 2 * math.pi, 22, endpoint=False)], None, 'body', 0.019)
    lathe([(0.16, 0.0), (0.215, 0.0), (0.22, 0.05), (0.185, 0.08), (0.16, 0.05), (0.16, 0.0)], iron(dirt=0.9), 'body', (0, -0.655, Z - 0.02), (90, 0, 0), 36)
    lathe([(0.0, 0.0), (0.158, 0.0), (0.158, 0.004), (0, 0.004)], glow((1.0, 0.42, 0.10), 26), 'body', (0, -0.68, Z - 0.02), (90, 0, 0), 36)
    for i in range(-2, 3):
        h = math.sqrt(max(0, 0.18 ** 2 - (i * 0.058) ** 2)); tube([(i * 0.058, -0.72, Z - 0.02 - h), (i * 0.058, -0.72, Z - 0.02 + h)], 0.0125, iron(), 'body', 8, 6)
    for x in (-0.46, 0.46):
        beam((x, -0.86, Z + 0.2), (x * 0.95, 0.95, Z + 0.23), 0.17, 0.21, timber(drip=0.5), 'body')
    for y in (-0.66, 0.72):
        beam((-0.76, y, Z + 0.37), (0.76, y, Z + 0.36), 0.15, 0.15, timber(drip=0.5), 'body')
        for x in (-0.46, 0.46):
            bolt((x, y, Z + 0.45), (0, 0, 1), None, 'body', 0.034)
    scan('wine_barrel_01', 'cask', (0.0, 0.18, Z + 0.80), (90, 0, 10), (1.12, 1.12, 1.25), 7000, drip=0.6, gain=0.40, sat=0.6)
    for y in (-0.12, 0.46):
        rope([(-0.58, y, Z + 0.32), (-0.55, y, Z + 0.72), (-0.34, y, Z + 1.14), (0.0, y, Z + 1.27), (0.34, y, Z + 1.14), (0.55, y, Z + 0.72), (0.58, y, Z + 0.32)], 0.021, 'cask')
    for s, tilt in ((-1, 7), (1, -10)):   # a keg slung at each side
        scan('barrel_03', 'keg' + 'LR'[s > 0], (s * 0.80, 0.30, Z + 0.62), (0, tilt, 40), (0.56, 0.56, 0.6), 1400, drip=0.7, gain=0.30, sat=0.35); rope([(s * 0.62, 0.0, Z + 0.62), (s * 0.80, 0.09, Z + 0.68), (s * 0.99, 0.22, Z + 0.70), (s * 1.0, 0.42, Z + 0.7)], 0.016, 'keg' + 'LR'[s > 0])
    # A stack, a feed pipe, and the lamp it looks out with.
    pipe = lambda **k: rust(gain=0.42, **k)
    tube([(0.34, 0.45, Z + 0.1), (0.60, 0.72, Z + 0.6), (0.62, 0.75, Z + 1.0), (0.70, 0.75, Z + 1.38)], 0.095, pipe(), 'stack', 22, 30); hoop((0.62, 0.75, Z + 1.0), (0, 0, 1), 0.097, iron(), 'stack', 0.06); lathe([(0.096, 0), (0.15, 0.03), (0.155, 0.10), (0.115, 0.10), (0.09, 0.03)], pipe(), 'stack', (0.70, 0.75, Z + 1.34), (0, 12, 0), 26)
    feed = [(-0.36, -0.45, Z + 0.3), (-0.62, -0.62, Z + 0.42), (-0.70, -0.5, Z + 0.74), (-0.52, -0.3, Z + 0.98), (-0.25, -0.2, Z + 0.95)]; tube(feed, 0.043, pipe(), 'body', 16, 44)
    for t in (0.08, 0.36, 0.72):
        p, d = on(feed, t); hoop(p, d, 0.045, iron(), 'body', 0.04, 0.018, 18)
    tube([(0.12, -0.35, Z + 0.72), (0.2, -0.95, Z + 0.98), (0.08, -1.2, Z + 0.86), (0.05, -1.22, Z + 0.78)], 0.026, iron(), 'lamp', 12, 24); lantern((0.05, -1.22, Z + 0.53), 1.75, 'lamp', (0, 0, 18), 60)
    # The hook that hangs in the middle, clear of the work.
    chain([(0, 0.45, Z - 0.38), (0.02, 0.47, 1.1), (0, 0.45, 0.95)], 0.075, None, 'hook'); tube([(0, 0.45, 0.96), (0.02, 0.45, 0.84), (0.10, 0.45, 0.73), (0.03, 0.45, 0.62), (-0.08, 0.45, 0.69), (-0.085, 0.45, 0.77)], (0.025, 0.030, 0.032, 0.025, 0.008), iron(), 'hook', 12, 30)
    for a, b in (((-0.74, -0.66, Z + 0.33), (-1.30, -0.55, 2.0)), ((0.74, -0.66, Z + 0.33), (1.30, -0.55, 2.0))):
        a, b = V(a), V(b); rope([a, (a + b) / 2 + V((0, 0, -0.26)), b], 0.016, 'body')
    strings([((x, y, Z + 0.10 - (0.02 if abs(x) > 0.4 else 0)), RNG.uniform(0.12, 0.45)) for x, y in ((-0.47, -0.86), (-0.44, -0.80), (0.46, -0.85), (0.50, -0.5), (-0.5, 0.1))] + [((x, -0.63, Z - math.sqrt(0.41 ** 2 - x * x)), RNG.uniform(0.1, 0.5)) for x in (-0.24, -0.15, -0.02, 0.07, 0.21)])


PARTS = {'body': None, 'cask': 'body', 'kegL': 'body', 'kegR': 'body', 'stack': 'body', 'lamp': ('body', (0.12, -0.35, 2.46)), 'hook': ('body', (0, 0.45, 1.36)), 'leg1': ('body', (-0.40, -0.25, 1.72)), 'leg2': ('body', (0.40, -0.25, 1.72)), 'leg3': ('body', (-0.40, 0.33, 1.72)), 'leg4': ('body', (0.40, 0.33, 1.72))}
SHED = ['kegL', 'stack', 'kegR', 'cask']
