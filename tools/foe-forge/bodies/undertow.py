"""The Undertow: Mirrowen's brine crawler. A wrecked buoy's hull on six legs, crusted white, a siphon neck with a ringed maw, two gaffs held high."""
from limbs import *

NAME = 'The Undertow'; WORLD = True; PARTS = Rig(); SHED = []


def build():
    WEATHER.update(dirt=.9, wear=.8, damp=.55, drip=.25); P = PARTS; P.clear(); P.joint('body', None); hull = lambda **k: scab(**{'gain': .62, 'tone': (.80, .92, 1.0), **k})
    # Hull: two riveted tanks under a turtle deck, a keel plate in front.
    lathe([(0, -.30), (.50, -.30), (.80, -.16), (.96, .06), (.96, .26), (.84, .46), (.52, .62), (.30, .66), (0, .66)], hull(), 'body', (0, .30, 1.24), sides=60, size=(1, 1.18, 1), wob=.015)
    for z, r in ((1.30, .965), (1.50, .965)):
        lathe([(r, -.04), (r + .03, -.04), (r + .03, .04), (r, .04)], dark(), 'body', (0, .30, z), sides=60, size=(1, 1.18, 1)); rivets([((math.cos(a) * (r + .03), .30 + math.sin(a) * (r + .03) * 1.18, z), (math.cos(a), math.sin(a), 0)) for a in np.linspace(0, 2 * math.pi, 48, endpoint=False)], None, 'body', .02)
    for i in range(10):
        a = i / 10 * 2 * math.pi; beam((.94 * math.cos(a), .30 + 1.1 * math.sin(a), 1.52), (.42 * math.cos(a), .30 + .50 * math.sin(a), 1.90), .07, .05, dark(), 'body', warp=0)
    scan('ocean_buoy', 'body', (0, .42, 2.62), (0, 0, 20), .52, 16000, keep=lambda c: c.z > -.2, sat=.7, gain=.55, dirt=.95); salty = [(math.cos(a) * r, .30 + math.sin(a) * r * 1.15, z) for a, r, z in ((RNG.uniform(0, 6.28), RNG.uniform(.35, .92), 0) for _ in range(46))]
    lumps([((x, y, 1.90 - .42 * (math.hypot(x, (y - .3) / 1.15) / .94) ** 2.4), RNG.uniform(.06, .19)) for x, y, _ in salty], salt(), 'body', 5); lumps([((x, -.78 - .06 * math.cos(x * 3), 1.22 + .1 * math.sin(x * 9)), RNG.uniform(.03, .10)) for x in np.linspace(-.7, .7, 34)], salt(gain=1.7), 'body', 8)
    for s in (-1, 1):   # icicles of salt off the rim, buoyancy bottles, intake pipes
        strings([((s * RNG.uniform(.3, .9), .3 - math.sqrt(RNG.uniform(.3, .9)), 1.26), RNG.uniform(.14, .42)) for _ in range(9)], salt(gain=2.4), 'body', .020); scan('propane_tank', 'body', (s * .66, .92, 1.98), (70, 0, s * 20), .55, 5000, sat=.35, gain=.4); pipe([(s * .30, -.60, 1.60), (s * .46, -.86, 1.58), (s * .62, -.80, 1.34), (s * .72, -.40, 1.22)], .06, 'body', rusty())
    # Siphon neck and maw: rings of teeth in a lamprey's mouth, lit from the throat.
    P.joint('neck', 'body', (0, -.60, 1.62)); P.joint('head', 'neck', (0, -1.02, 2.14)); hose([(0, -.45, 1.55), (0, -.86, 1.66), (0, -.98, 1.90), (0, -.86, 2.12)], .19, 'neck', rubber(gain=1.0))
    for s in (-1, 1):
        jack((s * .30, -.62, 1.72), (s * .22, -1.0, 2.10), .045, 'neck')
    h = 'head'; at = V((0, -1.10, 2.26)); ax = V((0, -1, -.20)).normalized(); t = turnto(ax); lathe([(0, -.32), (.20, -.32), (.27, -.18), (.34, .06), (.46, .22), (.48, .30), (.42, .32), (.33, .18), (.25, .02), (.12, -.10), (0, -.12)], hull(gain=.7), h, at, t, 48); ring_of(at + ax * .30, ax, .455, 18, .020, h); lathe([(.20, 0), (0, .03)], glow((.62, .80, .74), 6), h, at + ax * .02, t, 24); d, u, w = frame(ax)
    for r, n, L, z in ((.41, 18, .17, .28), (.30, 14, .13, .16), (.21, 10, .09, .05)):
        for i in range(n):
            a = 2 * math.pi * i / n; e = u * math.cos(a) + w * math.sin(a); p = at + ax * z + e * r; talon([p, p + ax * L * .7 - e * L * .15, p + ax * L - e * L * .75], .028 * (r / .3), h, steel(gain=1.1))
    for s in (-1, 1):
        lamp_eye(at + V((s * .30, -.02, .34)), (s * .45, -1, .15), .062, h, 30, (.95, .92, .80), 2); tube([at + V((s * .22, .20, .24)), at + V((s * .36, .30, .56)), at + V((s * .60, .34, .72))], [.05, .035, .010], salt(), h, 10, 18, wobble=.2)
    lumps([(at + V((x, .16, .30)), RNG.uniform(.06, .12)) for x in (-.2, -.05, .1, .22)], salt(), h, 11)
    # Gaffs.
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; a, b, c = V((s * .78, -.38, 1.62)), V((s * 1.42, -.62, 2.26)), V((s * 1.30, -1.30, 2.10)); P.joint('arm' + n, 'body', a); P.joint('fore' + n, 'arm' + n, b); P.joint('blade' + n, 'fore' + n, c); hub(a, (.3, 1, 0), .17, .32, 'arm' + n); limb(a, b, .15, .24, 'arm' + n, hull(), edge=dark()); hub(b, (1, .2, 0), .14, .28, 'fore' + n); limb(b, c, .13, .20, 'fore' + n, hull(), edge=dark()); hub(c, (1, 0, 0), .11, .22, 'blade' + n); jack(a + V((0, -.18, .10)), b + V((0, -.12, -.12)), .042, 'arm' + n)
        talon([c, c + V((s * .06, -.40, .16)), c + V((0, -.84, -.02)), c + V((-s * .10, -1.06, -.46)), c + V((-s * .12, -.92, -.74))], .095, 'blade' + n, steel(gain=.8)); talon([c + V((0, -.12, -.04)), c + V((0, -.40, -.18)), c + V((-s * .05, -.46, -.42))], .055, 'blade' + n); lumps([(a.lerp(b, k) + V((0, 0, .12)), RNG.uniform(.05, .09)) for k in (.3, .55, .8)], salt(), 'arm' + n, 14)
        for i, (hx, hy, kx, ky, kz, fx, fy) in enumerate(((.78, -.30, 1.34, -.58, 1.24, 1.56, -.92), (.92, .34, 1.56, .34, 1.32, 1.90, .34), (.74, 1.04, 1.28, 1.38, 1.24, 1.52, 1.78))):
            leg(P, f'leg{i + 1}{n}', (s * hx, hy, 1.18), (s * kx, ky, kz), (s * fx, fy, .20), .12, .19, hull(gain=.6), size=.85, toes=2, yaw=s * (20 + i * 40), edge=dark(), ram=i == 0)
    P.mark('weak1', 'head', at + ax * .2, .30); P.mark('weak2', 'body', (0, -.70, 1.50), .28); P.mark('muzzle', 'head', at + ax * .42)
