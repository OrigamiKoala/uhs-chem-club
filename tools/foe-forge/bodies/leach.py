"""The Leach: Verdigris's sump pump. A snail of cast iron round a turning impeller, five vats on its back, two hoses that end in strainer mouths."""
from limbs import *

NAME = 'The Leach'; WORLD = True; PARTS = Rig(); SHED = []
ACID = (0.55, 1.0, 0.38)


def build():
    WEATHER.update(dirt=.9, wear=.7, damp=.6, drip=.3, moss=.22); P = PARTS; P.clear(); P.joint('body', None); coat = lambda **k: tile('green_metal_rust', 1.0, .004, metal=.3, **{'gain': .85, 'sat': .9, 'tone': (.75, 1.05, .95), 'wear': .8, **k})
    C = V((0, -.06, 1.62)); N = 64   # the volute: a pipe that grows as it winds round the impeller
    pts, rad = [], []
    for i in range(N + 1):
        t = i / N; a = math.radians(205 - 330 * t); r = .70 + .10 * t; pts.append(C + V((r * math.cos(a), 0, r * math.sin(a)))); rad.append(.16 + .20 * t)
    pts += [pts[-1] + V((-.10, 0, .26)), pts[-1] + V((-.16, 0, .58)), pts[-1] + V((-.16, 0, .92))]; rad += [.35, .33, .33]; tube(pts, rad, coat(), 'body', 32, 110, wobble=.01); flange(pts[-1], V((0, 0, 1)), .46, 'body', None, .09, 14)
    for t in np.linspace(.08, .80, 7):
        p, d = on(pts, t); hoop(p, d, float(np.interp(t, np.linspace(0, 1, len(rad)), rad)) * 1.01, dark(), 'body', .05, .022, 36)
    lathe([(0, -.44), (.60, -.44), (.70, -.36), (.70, .22), (.60, .30), (.46, .30), (.44, .12), (0, .10)], coat(gain=.6), 'body', C, (90, 0, 0), 60); ring_of(C + V((0, -.30, 0)), (0, -1, 0), .60, 18, .028, 'body'); lathe([(.42, 0), (0, .02)], glow(ACID, 5), 'body', C + V((0, -.09, 0)), (90, 0, 0), 40)
    P.joint('wheel', 'body', C + V((0, -.24, 0))); w = 'wheel'; lathe([(0, 0), (.12, 0), (.11, .10), (.05, .17), (0, .18)], steel(), w, C + V((0, -.16, 0)), (90, 0, 0), 28)
    for i in range(7):
        a0 = 2 * math.pi * i / 7; sheet(lambda u, v: C + V(((.10 + .31 * u) * math.cos(a0 + u * 1.0 + v * .25), -.13 - .15 * v, (.10 + .31 * u) * math.sin(a0 + u * 1.0 + v * .25))), 12, 5, .022, steel(gain=.7), w, .004, i, (.4, .2))
    for i in range(14):   # teeth round the eye
        a = 2 * math.pi * i / 14; e = V((math.cos(a), 0, math.sin(a))); p = C + e * .47 + V((0, -.30, 0)); talon([p, p + V((0, -.16, 0)) - e * .03, p + V((0, -.24, 0)) - e * .15], .040, 'body')
    for s in (-1, 1):
        lamp_eye(C + V((s * .40, -.44, .66)), (s * .3, -1, .1), .092, 'body', 34, ACID, 3); slab([(-.16, -.04), (.18, -.02), (.18, .05), (-.16, .04)], .2, scab(), 'body', C + V((s * .40, -.48, .80)), (1, 0, s * .4), (0, 0, 1), .012)
    # Back: motor, five vats on a rack, their feed lines.
    lathe([(0, 0), (.30, 0), (.32, .04), (.32, .62), (.28, .70), (0, .70)], dark(), 'body', C + V((0, .30, 0)), (-90, 0, 0), 40)
    for i in range(22):
        a = 2 * math.pi * i / 22; e = V((math.cos(a), 0, math.sin(a))); beam(C + e * .33 + V((0, .36, 0)), C + e * .33 + V((0, .94, 0)), .018, .05, dark(gain=.7), 'body', warp=0)
    for i in range(5):
        a = math.radians(12 + 39 * i); p = V((1.02 * math.cos(a), .62, 1.70 + .82 * math.sin(a) * .9)); scan('Barrel_01' if i % 2 else 'barrel_03', 'body', p, (0, (i - 2) * -14, i * 70), .78, 5000, sat=.35, gain=.45, tone=(.9, 1.1, .85)); hoop(p, (0, 0, 1), .25, dark(), 'body', .06, .02, 30); hose([p + V((0, -.24, -.2)), p.lerp(C, .4) + V((0, .0, .1)), C + V((math.cos(a) * .5, .24, math.sin(a) * .5))], .04, 'body')
    beam((-1.0, .52, 1.50), (1.0, .52, 1.50), .12, .12, scab(), 'body'); slab([(-.70, -.14), (.70, -.14), (.56, .16), (-.56, .16)], .90, coat(gain=.6), 'body', (0, .16, .98), bevel=.03, rivet=.022)
    # Hose arms with strainer maws.
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; a, b, c = V((s * .84, -.02, 1.34)), V((s * 1.56, -.36, 1.86)), V((s * 1.34, -1.14, 1.72)); P.joint('arm' + n, 'body', a); P.joint('fore' + n, 'arm' + n, b); P.joint('fist' + n, 'fore' + n, c); hub(a, (0, 1, 0), .20, .32, 'arm' + n); hose([a, a.lerp(b, .5) + V((s * .10, .04, -.10)), b], .135, 'arm' + n); limb(a + V((0, .12, .10)), b + V((0, .12, .08)), .10, .18, 'arm' + n, coat(), edge=dark(), holes=2); hub(b, (.2, .4, 1), .19, .34, 'fore' + n); hose([b, b.lerp(c, .5) + V((s * .10, 0, .10)), c], .125, 'fore' + n); jack(b + V((0, 0, .24)), c + V((0, .10, .22)), .042, 'fore' + n)
        d = (c - b).normalized(); f = c + d * .10; lathe([(0, -.14), (.16, -.14), (.20, -.04), (.30, .16), (.33, .28), (.29, .30), (.24, .16), (0, .10)], scab(gain=.6), 'fist' + n, f, turnto(d), 36); lathe([(.23, 0), (0, .02)], glow(ACID, 5), 'fist' + n, f + d * .14, turnto(d), 24); _, u, w2 = frame(d); ring_of(f + d * .30, d, .305, 12, .018, 'fist' + n)
        for i in range(4):
            k = (i - 1.5) * .12; y = math.sqrt(.26 ** 2 - k * k); [beam(f + d * .24 + q * k - r * y, f + d * .24 + q * k + r * y, .02, .03, dark(gain=.8), 'fist' + n, warp=0) for q, r in ((u, w2), (w2, u))]
        for i in range(5):
            k = 2 * math.pi * i / 5 + .3; e = u * math.cos(k) + w2 * math.sin(k); p = f + d * .22 + e * .32; talon([p, p + d * .20 + e * .10, p + d * .40 - e * .04, p + d * .46 - e * .16], .042, 'fist' + n)
        leg(P, 'leg1' + n, (s * .56, -.18, .98), (s * 1.02, -.56, 1.02), (s * 1.06, -.70, .22), .15, .23, coat(gain=.7), size=1.05, yaw=s * 14); leg(P, 'leg2' + n, (s * .56, .52, .98), (s * 1.06, .94, 1.04), (s * 1.10, 1.06, .22), .15, .23, coat(gain=.7), size=1.05, yaw=s * 26)
    P.mark('weak1', 'body', C + V((0, -.30, 0)), .40); P.mark('weak2', 'body', C + V((.35, -.3, .7)), .16); P.mark('muzzle', 'body', C + V((0, -.55, 0))); P.mark('fire1', 'body', pts[-1] + V((0, 0, .1)), .2)
