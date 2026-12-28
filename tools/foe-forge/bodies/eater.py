"""The Lantern-Eater: Lanternfall's winged thing. An iron cage of ribs round the light it has swallowed, an iris of blades for a mouth, wings of torn sheet copper."""
from limbs import *

NAME = 'The Lantern-Eater'; WORLD = True; PARTS = Rig(); SHED = []
FLAME = (1.0, 0.62, 0.22)


def build():
    WEATHER.update(dirt=.9, wear=.8, damp=.8, soot=.3); P = PARTS; P.clear(); P.joint('body', None); bone = lambda **k: dark(**{'gain': .5, **k}); skin = lambda **k: tile('green_metal_rust', .9, .004, metal=.6, **{'gain': .55, 'sat': .45, 'wear': .4, 'dirt': 1.0, 'tone': (1.1, .95, .75), **k})
    # Ribcage: a spine behind, nine pairs of ribs closing on a breastbone, the swallowed lamps inside.
    spine = [(0, .10, .72), (0, .34, 1.10), (0, .42, 1.60), (0, .30, 2.10), (0, .02, 2.36)]
    for i in range(15):
        p, d = on(spine, i / 14); lathe([(0, -.05), (.07, -.05), (.095, -.02), (.095, .02), (.07, .05), (0, .05)], bone(), 'body', p, turnto(d), 18); slab([(-.03, 0), (.03, 0), (.016, .17), (-.016, .19)], .035, steel(gain=.6), 'body', p + V((0, .08, 0)), (0, 0, 1), (0, 1, .1), .006)
    tube(spine, .045, steel(gain=.5), 'body', 12, 40); keel = [(0, -.30, .96), (0, -.44, 1.30), (0, -.42, 1.70), (0, -.26, 2.06)]; tube(keel, [.035, .06, .06, .04], bone(), 'body', 12, 30)
    for i in range(9):
        t = .12 + .80 * i / 8; p, _ = on(spine, t); q, _ = on(keel, .02 + .96 * i / 8); w = .30 + .20 * math.sin(math.pi * (.15 + .75 * t))
        for s in (-1, 1):
            tube([p, p + V((s * w * .8, -.06, .03)), (p + q) / 2 + V((s * w * 1.16, 0, .02)), q + V((s * w * .62, .04, 0)), q], [.030, .036, .032, .026, .022], steel(gain=.55), 'body', 10, 28); rivets([(p + V((s * .05, -.02, .03)), (s, -.2, .5))], None, 'body', .016)
    scan('Lantern_01', 'body', (0, 0, 1.46), (0, 0, 15), 2.0, 9000, only='Lantern_01', gain=.6); lathe([(0, -.20), (.10, -.14), (.15, 0), (.09, .16), (0, .30)], glow(FLAME, 46), 'body', (0, 0, 1.40), sides=20)
    for x, y, z, k in ((-.20, -.10, 1.12, .8), (.22, .02, 1.84, .7), (-.18, .06, 1.96, .6)):
        lantern((x, y, z), k, 'body', (8, 12, 40 * k), 40)
    # Shoulders and collar.
    for s in (-1, 1):
        hub((s * .34, .22, 2.16), (0, 1, .2), .14, .30, 'body'); beam((0, .16, 2.24), (s * .36, .22, 2.16), .13, .10, bone(), 'body', warp=0)
        for i in range(4):
            slab([(-.09, 0), (.09, 0), (.05, .30), (0, .38), (-.05, .30)], .022, skin(), 'body', (s * (.14 + .11 * i), .10 - .03 * i, 2.26 - .05 * i), (1, 0, -s * .3), (s * .4, .5, .7), .006, rivet=.010)
    # Head: a hood of plate over an iris of eight blades, its throat lit.
    P.joint('neck', 'body', (0, .02, 2.34)); P.joint('head', 'neck', (0, -.34, 2.62)); hose([(0, .06, 2.30), (0, -.10, 2.52), (0, -.32, 2.60)], .105, 'neck', rubber()); h = 'head'; at = V((0, -.52, 2.60)); ax = V((0, -1, -.16)).normalized(); d, u, w = frame(ax); lathe([(0, -.30), (.16, -.28), (.27, -.14), (.31, .04), (.33, .14), (.29, .17), (.26, .06), (0, .02)], skin(gain=.45), h, at, turnto(ax), 44, wob=.01); ring_of(at + ax * .16, ax, .31, 16, .016, h); lathe([(.24, 0), (0, .02)], glow(FLAME, 26), h, at + ax * .055, turnto(ax), 28)
    for i in range(8):
        a = i * math.pi / 4; e = u * math.cos(a) + w * math.sin(a); f = u * -math.sin(a) + w * math.cos(a); c = at + ax * (.125 + .006 * (i % 2)); slab([(-.02, -.13), (.17, -.15), (.21, .0), (.10, .05), (-.02, .13)], .016, steel(gain=.8), h, c + e * .075, e, f, .004)
    for i in range(10):
        a = 2 * math.pi * i / 10 + .3; e = u * math.cos(a) + w * math.sin(a); p = at + ax * .15 + e * .27; talon([p, p + ax * .13 + e * .02, p + ax * .24 - e * .07], .024, h, steel())
    for s in (-1, 1):
        lamp_eye(at + V((s * .24, .02, .24)), (s * .35, -1, .1), .058, h, 34, FLAME, 2); tube([at + V((s * .18, .16, .22)), at + V((s * .30, .34, .46)), at + V((s * .30, .62, .62)), at + V((s * .20, .92, .60))], [.055, .046, .030, .008], bone(gain=.7), h, 14, 30, ridge=.10)
    # Wings: three long fingers and torn sheet between them.
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; a, b = V((s * .42, .24, 2.16)), V((s * 1.10, .42, 2.62)); P.joint('wing' + n, 'body', a); P.joint('wing' + n + 'b', 'wing' + n, b); limb(a, b, .09, .17, 'wing' + n, bone(), edge=steel(gain=.5), holes=2); hub(b, (0, 1, .1), .10, .18, 'wing' + n + 'b'); jack(a + V((0, .10, -.10)), a.lerp(b, .85) + V((0, .08, -.10)), .030, 'wing' + n)
        tips = [V((s * 2.45, .62, 3.02)), V((s * 2.55, .66, 2.10)), V((s * 2.05, .62, 1.36)), V((s * 1.35, .52, 1.10))]; fing = [[b, b.lerp(q, .5) + V((0, .04, .14 - .03 * i)), q] for i, q in enumerate(tips)]
        for i, f in enumerate(fing):
            tube(f, [.040, .030, .008], steel(gain=.55), 'wing' + n + 'b', 10, 26)
        rows = [[a, a.lerp(b, .5) + V((0, .02, -.08)), V((s * .62, .42, 1.18))], *fing]
        for i in range(3):
            f0, f1 = fing[i], fing[i + 1]; c0, c1 = [curve(f, 41)[0] for f in (f0, f1)]
            def web(x, y, c0=c0, c1=c1, i=i):
                k = min(40, int(y * 40 * (1 - .16 * math.sin(math.pi * x) ** .7 - .07 * noise.noise(V((x * 9, i * 3.3 + s, 0)))))); p = V(c0[k]).lerp(V(c1[k]), x); return p + V((0, .10 * math.sin(math.pi * x) * y, -.05 * math.sin(math.pi * x)))
            sheet(web, 16, 22, .010, skin(), 'wing' + n + 'b', .012, i + 7, (.7, 1.1)); [rivets([(V(c0[k]) + V((0, -.02, -.02)), (0, -1, 0)) for k in range(4, 38, 5)], None, 'wing' + n + 'b', .012)]
        c1 = curve(fing[3], 41)[0]; sheet(lambda x, y: V(c1[int(y * 34)]).lerp(a.lerp(V((s * .46, .40, 1.40)), y), x) + V((0, .08 * math.sin(math.pi * x), 0)), 12, 18, .010, skin(gain=.45), 'wing' + n, .012, 20, (.7, 1.0))
    # Talons hung under it, and a tail of chain with a dead lamp on the end.
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; a, b, c = V((s * .20, .10, .98)), V((s * .34, -.20, .62)), V((s * .32, -.02, .26)); P.joint('leg1' + n, 'body', a); limb(a, b, .07, .13, 'leg1' + n, bone(), edge=steel(gain=.5), holes=0); limb(b, c, .06, .10, 'leg1' + n, bone(), edge=steel(gain=.5), holes=0); hub(a, (1, 0, 0), .08, .14, 'leg1' + n); hub(b, (1, 0, 0), .065, .13, 'leg1' + n); hub(c, (1, 0, 0), .055, .12, 'leg1' + n)
        for k in (-.5, 0, .5):
            talon([c, c + V((k * .16, -.16, -.02)), c + V((k * .30, -.26, -.16)), c + V((k * .24, -.20, -.30))], .034, 'leg1' + n)
        talon([c, c + V((0, .14, -.02)), c + V((0, .17, -.18))], .030, 'leg1' + n)
    P.joint('tail', 'body', (0, .16, .74)); chain([(0, .14, .76), (0, .40, .48), (0, .74, .40), (0, 1.05, .60)], .10, dark(), 'tail'); scan('Lantern_01', 'tail', (0, 1.08, .42), (20, 0, 0), 1.0, 4500, only='Lantern_01', gain=.4)
    P.mark('weak1', 'body', (0, -.10, 1.45), .32); P.mark('weak2', 'head', at + ax * .15, .22); P.mark('muzzle', 'head', at + ax * .30); P.mark('fire1', 'body', (0, 0, 1.50), .2)
