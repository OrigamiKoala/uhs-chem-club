"""The Hopper: Tallow's ore hopper on four girder legs, a salt load in its funnel, a pressure vessel for an abdomen and two sawn scythes."""
from limbs import *

NAME = 'The Hopper'; WORLD = True; PARTS = Rig(); SHED = []


def scythe(part, at, s, L=1.55):
    """A long forged blade, spine up, its inside edge cut into teeth."""
    N = 22; top, low = [], []
    for i in range(N + 1):
        t = i / N; x = L * t; y = -.42 * L * t * t; w = .19 * (1 - t) ** .6 + .012; top.append((x, y + w * .45)); low.append((x, y - w * .62 + (.055 * (1 - t * .6) if i % 2 and 2 < i < N - 1 else 0)))
    slab(top + low[::-1], .045, steel(gain=.95, dirt=.4), part, at, (0, -1, 0), (0, 0, 1), .012); slab([(x, y + .02) for x, y in top[:15]] + [(x, y - .055) for x, y in top[:15]][::-1], .085, rusty(), part, at, (0, -1, 0), (0, 0, 1), .01, rivet=.012)


def build():
    WEATHER.update(dirt=.9, wear=.9, damp=.85, drip=.05); P = PARTS; P.clear(); P.joint('body', None); hull = lambda **k: paint(**{'gain': .95, **k})
    # Funnel: four riveted plates, wider at the lip, braced outside.
    lo, hi, z0, z1 = .36, .86, 1.36, 2.22; pt = lambda k, u, z: Matrix.Rotation(k * math.pi / 2, 3, 'Z') @ V(((u * 2 - 1) * (lo + (hi - lo) * z), -(lo + (hi - lo) * z), z0 + (z1 - z0) * z))
    for k in range(4):
        ob, G, no = sheet(lambda u, v: pt(k, u, v), 16, 12, .04, hull(), 'body', .018, k, (1.6, 1.1)); out = V(no[6, 8]); out = out if out.dot(pt(k, .5, .5) - V((0, 0, 1.6))) > 0 else -out
        for u in (.08, .36, .64, .92):
            beam(pt(k, u, .02) + out * .05, pt(k, u, .99) + out * .05, .055, .06, rusty(), 'body', warp=0); rivets([(pt(k, u + e, z) + out * .025, out) for z in np.linspace(.08, .92, 11) for e in (-.035, .035)], None, 'body', .013)
        beam(pt(k, 0, 1.0), pt(k, 1, 1.0), .12, .13, rusty(), 'body', warp=.004); beam(pt(k, 0, .55) + out * .06, pt(k, 1, .55) + out * .06, .07, .06, dark(), 'body', warp=0)
    # The load.
    lumps([((0, 0, 2.10), (.78, .78, .24))] + [((RNG.uniform(-.62, .62), RNG.uniform(-.62, .62), 2.24 + RNG.uniform(0, .1)), RNG.uniform(.10, .24)) for _ in range(20)] + [((x, -.86, 2.30), .09) for x in (-.5, -.1, .55)], salt()); lumps([((s * .8, y, 2.29), RNG.uniform(.05, .09)) for s in (-1, 1) for y in (-.4, .1, .5)], salt())
    # Chassis under it: boiler, saddle, gearbox, pipes.
    tank((-.52, -.05, 1.20), (.52, -.05, 1.20), .33, dark(gain=.55), 'body', 3); slab([(-.62, -.16), (.62, -.16), (.70, .1), (.5, .2), (-.5, .2), (-.70, .1)], .10, rusty(), 'body', (0, -.36, 1.18), rivet=.014)
    for s in (-1, 1):
        pipe([(s * .34, -.40, 1.10), (s * .50, -.56, .98), (s * .62, -.30, .92), (s * .60, .25, 1.0), (s * .36, .62, 1.22)], .045, 'body', rusty()); hose([(s * .25, -.42, 1.36), (s * .38, -.62, 1.26), (s * .30, -.70, 1.02), (s * .16, -.64, .92)], .035)
        for i in range(5):
            slab([(-.05, -.13), (.05, -.13), (.05, .13), (-.05, .13)], .02, dark(), 'body', (s * (.30 + i * .06), -.40, 1.20))
    gauge((.0, -.43, 1.31), (0, -1, .1), .10, 'body', .7)
    # Abdomen, tail up.
    tank((0, .55, 1.32), (0, 1.35, 1.62), .42, hull(gain=.8), 'body', 3); valve((0, 1.52, 1.88), (0, .5, 1), .16, 'body'); pipe([(-.22, .7, 1.70), (-.26, .62, 2.05), (-.26, .72, 2.42), (-.26, .98, 2.60)], .06, 'body', scale_(), (1, 1), (.4,)); lumps([((RNG.uniform(-.3, .3), .6 + .75 * t, 1.72 + .28 * t), RNG.uniform(.06, .15)) for t in np.linspace(0, 1, 9)], salt())
    # Head: a wedge of plate under the funnel, one great lamp, two small ones, tusked jaws.
    P.joint('head', 'body', (0, -.46, 1.06)); h = 'head'; tube([(0, -.30, 1.10), (0, -.52, 1.04), (0, -.70, 1.00)], (.17, .15, .16), rubber(), h, 24, 22)
    for i in range(4):
        hoop((0, -.36 - i * .09, 1.085 - i * .02), (0, -1, -.2), .165, dark(), h, .03, .02)
    for s in (-1, 1):
        slab([(-.26, -.17), (.34, -.12), (.40, .02), (.18, .17), (-.26, .20)], .045, hull(gain=.7), h, (s * .25, -.86, 1.0), (0, -1, 0), (0, 0, 1), .012, ((-.08, .02, .06),), .012); lamp_eye((s * .20, -1.17, .93), (s * .35, -1, -.05), .052, h, 26, bars=2); jack((s * .20, -.62, .82), (s * .15, -1.0, .76), .028, h)
    slab([(-.25, -.30), (.25, -.30), (.17, .32), (-.17, .32)], .05, rusty(), h, (0, -.88, 1.185), (1, 0, 0), (0, -1, -.22), .014, rivet=.012); slab([(-.23, -.20), (.23, -.20), (.25, .06), (.14, .17), (-.14, .17), (-.25, .06)], .06, dark(), h, (0, -1.13, 1.02), rivet=.012); lamp_eye((0, -1.18, 1.055), (0, -1, 0), .105, h, 34)
    for s in (-1, 1):
        n = f"jaw{'L' if s < 0 else 'R'}"; P.joint(n, 'head', (s * .19, -.82, .84)); hub((s * .19, -.82, .84), (0, 0, 1), .06, .12, n); talon([(s * .20, -.84, .84), (s * .30, -1.10, .80), (s * .22, -1.36, .78), (s * .05, -1.46, .80)], .06, n)
        for i in range(4):
            t = .3 + i * .16; p, d = on([(s * .20, -.84, .84), (s * .30, -1.10, .80), (s * .22, -1.36, .78), (s * .05, -1.46, .80)], t); lathe([(.024, 0), (.012, .05), (0, .085)], steel(), n, p, turnto((-s, -.1, .1)), 8)
    # Scythe arms.
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; a, b, c = V((s * .82, -.38, 1.72)), V((s * 1.42, -.60, 2.62)), V((s * 1.18, -1.36, 2.20)); P.joint('arm' + n, 'body', a); P.joint('fore' + n, 'arm' + n, b); P.joint('blade' + n, 'fore' + n, c)
        slab([(-.2, -.2), (.2, -.2), (.2, .2), (-.2, .2)], .12, dark(), 'body', a + V((-s * .13, .02, -.02)), (0, 1, 0), (0, 0, 1), rivet=.016); hub(a, (1, 0, 0), .17, .30, 'arm' + n); limb(a, b, .15, .24, 'arm' + n, hull()); hub(b, (1, .1, 0), .145, .27, 'fore' + n); limb(b, c, .13, .20, 'fore' + n, hull(gain=.8), holes=2); hub(c, (1, 0, 0), .11, .22, 'blade' + n)
        jack(a + V((0, -.16, .12)), b + V((0, -.10, -.10)), .042, 'arm' + n); hose([a + V((s * .12, .1, .05)), a.lerp(b, .5) + V((s * .15, .16, .05)), b + V((s * .16, .05, .02)), b.lerp(c, .5) + V((s * .12, 0, .10))], .026, 'arm' + n); scythe('blade' + n, c + V((0, -.03, 0)), s)
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; leg(P, 'leg1' + n, (s * .56, -.25, 1.05), (s * 1.10, -.46, 1.28), (s * 1.20, -.62, .22), .13, .21, hull(gain=.85), size=.95, yaw=s * 18); leg(P, 'leg2' + n, (s * .50, .45, 1.10), (s * 1.12, .95, 1.62), (s * 1.18, 1.12, .24), .16, .26, hull(gain=.8), size=1.1, yaw=s * 30)
    P.mark('weak1', 'head', (0, -1.22, 1.05), .16); P.mark('weak2', 'body', (0, .95, 1.75), .3); P.mark('muzzle', 'head', (0, -1.40, .92))
