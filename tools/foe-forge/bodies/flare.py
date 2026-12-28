"""The Flare: Quicklight's flare stack torn off its pad. A bundle of risers on three braced legs, a burner crown for a head, two swinging nozzles."""
from limbs import *

NAME = 'The Flare'; WORLD = True; PARTS = Rig(); SHED = []
FIRE = (1.0, 0.44, 0.10)


def nozzle(at, axis, r, part):
    """A burner tip: a perforated can, a flared shroud, the throat alight."""
    at = V(at); d = V(axis).normalized(); lathe([(.55 * r, -r), (.75 * r, -.9 * r), (.78 * r, .2 * r), (1.0 * r, .9 * r), (1.12 * r, 1.4 * r), (1.02 * r, 1.42 * r), (.88 * r, .9 * r), (.62 * r, .2 * r), (0, .1 * r)], scab(gain=.5, soot=.6), part, at, turnto(d), 40); lathe([(.60 * r, 0), (0, .05 * r)], glow(FIRE, 34), part, at + d * r * .28, turnto(d), 28); _, u, w = frame(d); ring_of(at - d * r * .55, d, .86 * r, 10, .07 * r, part); hoop(at - d * r * .6, d, .74 * r, dark(), part, .16 * r, .16 * r, 36)
    for i in range(8):
        a = i * math.pi / 4; e = u * math.cos(a) + w * math.sin(a); slab([(-.2 * r, 0), (.2 * r, 0), (.12 * r, .62 * r), (-.12 * r, .62 * r)], .05 * r, steel(gain=.5, soot=.7), part, at + d * r * 1.35 + e * r * 1.08, d.cross(e), d + e * .35, .004)


def build():
    WEATHER.update(dirt=.9, wear=.9, damp=.9, soot=.22); P = PARTS; P.clear(); P.joint('body', None); coat = lambda **k: grey(**{'gain': .8, **k})
    # Trunk: a knock-out drum with risers strapped round it.
    lathe([(0, .82), (.30, .86), (.46, .98), (.50, 1.12), (.50, 1.86), (.44, 2.02), (.28, 2.12), (.24, 2.30), (0, 2.32)], coat(), 'body', sides=56, wob=.01); z = [1.02, 1.42, 1.82]
    for q in z:
        hoop((0, 0, q), (0, 0, 1), .50, dark(), 'body', .07, .11, 48); rivets([((math.cos(a) * .61, math.sin(a) * .61, q), (math.cos(a), math.sin(a), 0)) for a in np.linspace(0, 2 * math.pi, 28, endpoint=False)], None, 'body', .018)
    for i, m in enumerate((rusty, scab, copper, rusty, coat, scab, rusty, copper, scab, coat, rusty)):
        a = math.radians(-54 + 26 * i) if i < 11 else 0; e = V((math.cos(a), math.sin(a), 0)); pipe([e * .57 + V((0, 0, .84)), e * .57 + V((0, 0, 1.5)), e * .55 + V((0, 0, 2.02)), e * .34 + V((0, 0, 2.26))], .050 + .012 * (i % 3), 'body', m(), (1, 0), (.3, .6))
    # Face plate between the risers: sight glasses and a flame-arrestor mouth.
    slab([(-.34, -.42), (.34, -.42), (.40, .05), (.30, .40), (-.30, .40), (-.40, .05)], .14, dark(gain=.55), 'body', (0, -.56, 1.50), bevel=.025, rivet=.020); lathe([(.24, -.05), (.27, 0), (.27, .07), (.21, .09), (.20, 0)], brass(), 'body', (0, -.64, 1.36), (90, 0, 0), 40); lathe([(.21, 0), (0, .01)], glow(FIRE, 20), 'body', (0, -.65, 1.36), (90, 0, 0), 30); ring_of((0, -.72, 1.36), (0, -1, 0), .24, 10, .016, 'body')
    for i in range(-3, 4):
        y = math.sqrt(.205 ** 2 - (i * .056) ** 2); beam((i * .056, -.70, 1.36 - y), (i * .056, -.70, 1.36 + y), .014, .05, dark(gain=.8), 'body', warp=0)
    for s in (-1, 1):
        lamp_eye((s * .18, -.66, 1.74), (s * .15, -1, .05), .080, 'body', 36, FIRE, 2); slab([(-.14, -.03), (.13, -.05), (.15, .03), (-.14, .05)], .17, scab(gain=.6), 'body', (s * .19, -.70, 1.86), (1, 0, s * .35), (0, 0, 1), .010); gauge((s * .29, -.64, 1.16), (s * .2, -1, 0), .075, 'body', .8); valve((s * .56, -.52, 1.64), (s * .5, -1, 0), .12, 'body')
    # Crown: the stack's neck and a ring of burners.
    P.joint('head', 'body', (0, 0, 2.30)); h = 'head'; pipe([(0, 0, 2.28), (0, -.02, 2.50), (0, -.06, 2.72)], .19, h, scab(gain=.5), (1, 0), (.6,)); nozzle((0, -.08, 2.92), (0, -.22, 1), .25, h); tube([V((math.cos(a) * .42, math.sin(a) * .42 - .05, 2.74)) for a in np.linspace(0, 2 * math.pi, 33)], .042, rusty(gain=.6), h, 14, 80, caps=False)
    for i in range(6):
        a = i * math.pi / 3 + .52; e = V((math.cos(a), math.sin(a), 0)); nozzle(V((0, -.05, 2.86)) + e * .42, e * .35 + V((0, 0, 1)), .085, h); beam(V((0, -.05, 2.74)) + e * .18, V((0, -.05, 2.74)) + e * .42, .035, .035, dark(), h, warp=0)
    # Nozzle arms on swing joints.
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; a, b, c = V((s * .62, .02, 1.98)), V((s * 1.32, -.10, 2.20)), V((s * 1.36, -.78, 1.72)); P.joint('arm' + n, 'body', a); P.joint('fore' + n, 'arm' + n, b); P.joint('fist' + n, 'fore' + n, c); hub(a, (0, 1, 0), .19, .36, 'arm' + n); pipe([a, a.lerp(b, .5), b], .105, 'arm' + n, coat(), (0, 0), (.3, .7)); flange(a.lerp(b, .5), b - a, .17, 'arm' + n); limb(a + V((0, .16, .02)), b + V((0, .16, .02)), .09, .20, 'arm' + n, yellow(gain=.6), edge=dark(), holes=2); hub(b, (1, .1, 0), .17, .36, 'fore' + n); d = (c - b).normalized(); pipe([b, b.lerp(c, .5), c], .11, 'fore' + n, scab(gain=.6), (0, 1), (.5,)); jack(a + V((0, -.12, -.26)), a.lerp(b, .85) + V((0, -.10, -.14)), .042, 'arm' + n); jack(b + V((0, .10, -.20)), b.lerp(c, .8) + V((0, .02, -.16)), .036, 'fore' + n)
        hose([a + V((0, -.16, .16)), a.lerp(b, .5) + V((0, -.18, .22)), b + V((s * .18, -.08, .14)), b.lerp(c, .6) + V((s * .18, 0, .1))], .036, 'arm' + n); hub(c, (1, 0, 0), .14, .30, 'fist' + n); nozzle(c + d * .32, d, .215, 'fist' + n)
        for i in range(4):
            k = i * math.pi / 2 + .78; _, u, w = frame(d); e = u * math.cos(k) + w * math.sin(k); talon([c + d * .22 + e * .19, c + d * .50 + e * .34, c + d * .86 + e * .24], .036, 'fist' + n, steel(gain=.6, soot=.4))
    for i, a in enumerate((-128, -52, 90)):
        a = math.radians(a); e = V((math.cos(a), math.sin(a), 0)); leg(P, ('leg1L', 'leg1R', 'leg2R')[i], e * .44 + V((0, 0, 1.04)), e * 1.02 + V((0, 0, 1.16)), e * 1.28 + V((0, 0, .24)), .17, .26, yellow(gain=.65), size=1.2, yaw=math.degrees(a) + 90, edge=dark())
    P.mark('weak1', 'body', (0, -.75, 1.36), .24); P.mark('weak2', 'head', (0, -.12, 3.0), .26); P.mark('muzzle', 'body', (0, -.95, 1.36)); P.mark('fire1', 'head', (0, -.14, 3.20), .34)
    for s in (-1, 1):
        P.mark('fire' + ('2' if s < 0 else '3'), 'fist' + ('L' if s < 0 else 'R'), V((s * 1.36, -.78, 1.72)) + (V((s * 1.36, -.78, 1.72)) - V((s * 1.32, -.10, 2.20))).normalized() * .62, .16)
