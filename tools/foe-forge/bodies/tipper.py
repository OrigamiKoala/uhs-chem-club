"""The Tipper: Teeter's beam pump grown huge. A lattice beam on a trunnion, a horse-head and a loaded salt pan at each end, a level dial for an eye."""
from limbs import *

NAME = 'The Tipper'; WORLD = True; PARTS = Rig(); SHED = []


def build():
    WEATHER.update(dirt=.9, wear=.9, damp=.85, drip=.08); P = PARTS; P.clear(); P.joint('body', None); coat = lambda **k: bluep(**{'gain': 1.25, 'sat': .7, **k})
    # Samson post: a squat box chassis with an A-frame up to the trunnion.
    slab([(-.62, -.24), (.62, -.24), (.72, .02), (.52, .26), (-.52, .26), (-.72, .02)], .86, coat(gain=.9), 'body', (0, .10, 1.16), bevel=.03, rivet=.022); slab([(-.50, -.16), (.50, -.16), (.44, .16), (-.44, .16)], .08, deck(), 'body', (0, -.36, 1.16), rivet=.016); scan('portable_generator', 'body', (0, .62, 1.58), (0, 0, 180), .95, 14000, sat=.4, gain=.55, dirt=.95)
    for s in (-1, 1):
        for y in (-.24, .40):
            girder((s * .50, y, 1.36), (s * .10, .06, 2.50), .13, .16, 'body', coat(), 5, .026)
        hub((s * .16, .06, 2.52), (1, 0, 0), .17, .14, 'body'); pipe([(s * .56, -.34, 1.30), (s * .62, -.52, 1.10), (s * .40, -.56, .94), (s * .16, -.44, .94)], .05, 'body', rusty()); beam((s * .36, -.26, 1.86), (-s * .36, -.26, 1.86), .07, .07, dark(), 'body', warp=0) if s > 0 else None
    # Beam and pans.
    P.joint('beam', 'body', (0, .06, 2.52)); k = 'beam'
    for y in (-.05, .17):
        for z0, z1 in ((.17, .10), (-.17, -.10)):
            beam((-1.62, y, 2.60 + z1), (0, y, 2.60 + z0), .055, .075, coat(), k, warp=0); beam((1.62, y, 2.60 + z1), (0, y, 2.60 + z0), .055, .075, coat(), k, warp=0)
        for i in range(12):
            x0, x1 = -1.62 + 3.24 * i / 12, -1.62 + 3.24 * (i + 1) / 12; o = 1 if i % 2 else -1; f = lambda x: .10 + .07 * (1 - abs(x) / 1.62); beam((x0, y, 2.60 - o * f(x0)), (x1, y, 2.60 + o * f(x1)), .036, .026, coat(gain=.9), k, warp=0)
    slab([(-.34, -.22), (.34, -.22), (.26, .20), (-.26, .20)], .32, dark(), k, (0, .06, 2.60), bevel=.02, rivet=.02); hub((0, .06, 2.52), (0, 1, 0), .20, .50, k)
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; pts = [(-.10, -.20), (.10, -.34), (.27, -.30), (.35, 0), (.27, .34), (.08, .36), (-.10, .20)]; slab([(s * x, y) for x, y in pts][::s], .30, yellow(gain=.65), k, (s * 1.62, .06, 2.60), bevel=.02, rivet=.018); tube([(s * (1.62 + x), .06, 2.60 + z) for x, z in ((.10, .40), (.31, .34), (.40, 0), (.31, -.30))], .05, dark(), k, 12, 24); lamp_eye((s * 1.70, -.12, 2.68), (0, -1, 0), .072, k, 28, bars=3)
        c = V((s * 1.96, .06, 2.22)); P.joint('pan' + n, 'beam', c); b = 'pan' + n; bowl = c + V((0, 0, -1.02)); lathe([(0, -.16), (.30, -.15), (.50, -.05), (.58, .08), (.60, .13), (.56, .13), (.46, .0), (0, -.06)], scab(gain=.6), b, bowl, sides=48, wob=.015); hoop(bowl + V((0, 0, .06)), (0, 0, 1), .575, dark(), b, .07, .024, 48); rivets([(bowl + V((math.cos(a) * .602, math.sin(a) * .602, .06)), (math.cos(a), math.sin(a), 0)) for a in np.linspace(0, 2 * math.pi, 28, endpoint=False)], None, b, .016)
        lumps([(bowl + V((0, 0, .06)), (.48, .48, .17))] + [(bowl + V((RNG.uniform(-.34, .34), RNG.uniform(-.34, .34), .20)), RNG.uniform(.08, .17)) for _ in range(12)], salt(), b, 5 + s); lathe([(0, -.05), (.08, -.05), (.10, 0), (.08, .05), (0, .05)], dark(), b, c, sides=20)
        for i in range(3):
            a = 2 * math.pi * i / 3 + .5; chain([c, bowl + V((math.cos(a) * .57, math.sin(a) * .57, .14))], .085, dark(gain=.7), b)
        for i in range(10):
            a = 2 * math.pi * i / 10; e = V((math.cos(a), math.sin(a), 0)); lathe([(.05, 0), (.04, .06), (0, .17)], steel(gain=.7), b, bowl + e * .57 + V((0, 0, -.03)), turnto(e + V((0, 0, -.25))), 10)
    # Face: the level dial over a jaw of trip hammers.
    P.joint('head', 'body', (0, -.22, 1.92)); h = 'head'; lathe([(0, -.16), (.34, -.16), (.40, -.08), (.40, .06), (.35, .12), (0, .12)], coat(gain=.8), h, (0, -.44, 1.92), (90, 0, 0), 48); gauge((0, -.57, 1.94), (0, -1, 0), .29, h, .5); ring_of((0, -.56, 1.92), (0, -1, 0), .355, 12, .018, h); tube([(0, -.10, 1.92), (0, -.34, 1.92)], .20, rubber(), h, 24, 8)
    for s in (-1, 1):
        lamp_eye((s * .36, -.50, 2.20), (s * .3, -1, 0), .085, h, 34); slab([(-.16, -.04), (.16, -.02), (.18, .05), (-.16, .03)], .22, scab(), h, (s * .34, -.54, 2.32), (1, 0, s * .35), (0, 0, 1), .01); hose([(s * .34, -.40, 1.78), (s * .52, -.52, 1.62), (s * .46, -.40, 1.40)], .035, h)
    P.joint('jaw', 'head', (0, -.36, 1.62)); slab([(-.30, -.07), (.30, -.07), (.33, .06), (-.33, .06)], .22, scab(gain=.6), 'jaw', (0, -.50, 1.50), bevel=.02, rivet=.016)
    for i in range(6):
        x = -.25 + i * .10; tube([(x, -.60, 1.52), (x, -.63, 1.62), (x, -.60, 1.71)], [.034, .030, .010], steel(), 'jaw', 10, 10)
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; leg(P, 'leg1' + n, (s * .60, -.26, 1.12), (s * 1.12, -.66, 1.18), (s * 1.14, -.76, .24), .16, .25, coat(), size=1.1, yaw=s * 12); leg(P, 'leg2' + n, (s * .60, .46, 1.12), (s * 1.14, .92, 1.22), (s * 1.16, 1.02, .24), .16, .25, coat(), size=1.1, yaw=s * 24)
    P.mark('weak1', 'head', (0, -.60, 1.94), .28); P.mark('weak2', 'beam', (0, -.22, 2.56), .22); P.mark('muzzle', 'head', (0, -.75, 1.62))
