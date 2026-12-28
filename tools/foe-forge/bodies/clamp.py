"""The Clamp: Brinewire's drain clamp on tracks. A lattice mast hung with glazed insulators, five cells round its back, two copper jaws on spring arms."""
from limbs import *

NAME = 'The Clamp'; WORLD = True; PARTS = Rig(); SHED = []
ARC = (0.86, 0.90, 1.0)
glaze = lambda **k: plain((0.22, 0.075, 0.035), .12, 0, .0003, **{'dirt': .7, 'wear': 0, **k})


def insulator(a, axis, n, r, part):
    """A string of glazed sheds."""
    prof = [(0, 0), (.32 * r, 0)]
    for i in range(n):
        z = r * (.25 + i * .62); prof += [(.34 * r, z), (r, z + r * .02), (r * 1.02, z + r * .08), (.42 * r, z + r * .30), (.34 * r, z + r * .36)]
    prof += [(.34 * r, r * (.4 + n * .62)), (0, r * (.4 + n * .62))]; lathe(prof, glaze(), part, a, turnto(axis), 32); d = V(axis).normalized(); lathe([(0, 0), (.36 * r, 0), (.36 * r, r * .3), (0, r * .34)], steel(), part, V(a) + d * r * (.4 + n * .62), turnto(axis), 20)


def track(x, part, mat):
    """A crawler track: shoes round two sprockets, rollers and a side frame."""
    R0, Y = .30, .62; loop = [V((x, Y * k, .06)) for k in np.linspace(-1, 1, 9)] + [V((x, Y + R0 * math.sin(a), .36 - R0 * math.cos(a))) for a in np.linspace(.3, math.pi - .3, 8)] + [V((x, Y * k, .66)) for k in np.linspace(1, -1, 9)] + [V((x, -Y - R0 * math.sin(a), .36 + R0 * math.cos(a))) for a in np.linspace(.3, math.pi - .3, 8)]
    loop.append(loop[0]); L = _length(loop); acc = [0]
    for p, q in zip(loop, loop[1:]):
        acc.append(acc[-1] + (q - p).length)
    n = 44
    for i in range(n):
        s = L * i / n; k = max(j for j in range(len(acc)) if acc[j] <= s + 1e-6); k = min(k, len(loop) - 2); p = loop[k].lerp(loop[k + 1], (s - acc[k]) / max(1e-6, acc[k + 1] - acc[k])); d = (loop[k + 1] - loop[k]).normalized(); out = (p - V((x, max(-Y, min(Y, p.y)), .36))).normalized(); slab([(-.21, -.042), (.21, -.042), (.21, .042), (-.21, .042)], .035, mat, part, p, (1, 0, 0), d, .006); beam(p + out * .03 - V((.19, 0, 0)), p + out * .03 + V((.19, 0, 0)), .022, .05, mat, part, warp=0)
    for y, r in ((-Y, .25), (Y, .25), (-.31, .15), (0, .15), (.31, .15)):
        hub((x, y, .36 if r > .2 else .24), (1, 0, 0), r, .36, part)
    slab([(-.60, -.10), (.60, -.10), (.50, .12), (-.50, .12)], .30, yellow(gain=.6), part, (x, 0, .40), (0, 1, 0), (0, 0, 1), .02, rivet=.016)


from limbs import _length  # noqa: E402


def build():
    WEATHER.update(dirt=.9, wear=.95, damp=.8, drip=.12); P = PARTS; P.clear(); P.joint('body', None); coat = lambda **k: grey(**{'gain': .75, **k})
    for s in (-1, 1):
        track(s * .74, 'body', dark(gain=.6))
    slab([(-.66, -.62), (.66, -.62), (.72, 0), (.66, .66), (-.66, .66), (-.72, 0)], .20, coat(), 'body', (0, 0, .80), (1, 0, 0), (0, 1, 0), .025, rivet=.022); lathe([(0, 0), (.48, 0), (.52, .05), (.52, .16), (.44, .20), (0, .20)], dark(), 'body', (0, 0, .90), sides=48); ring_of((0, 0, 1.09), (0, 0, 1), .47, 20, .022, 'body')
    slab([(-.56, -.12), (.56, -.12), (.62, .06), (.40, .14), (-.40, .14), (-.62, .06)], .10, yellow(), 'body', (0, -.66, .84), rivet=.02)
    # Mast, cross-arm, insulators and bus bars.
    girder((0, .04, 1.08), (0, .04, 2.86), .46, .46, 'body', coat(), 6, .038); girder((-.98, .04, 2.50), (.98, .04, 2.50), .22, .20, 'body', coat(), 8, .028)
    for s in (-1, 1):
        insulator((s * .84, .04, 2.60), (0, 0, 1), 4, .16, 'body'); insulator((s * .50, .04, 2.60), (0, 0, 1), 3, .13, 'body'); tube([(s * .84, .04, 3.06), (s * .70, -.04, 3.18), (s * .50, .04, 2.96), (s * .24, .10, 3.0), (0, .04, 2.92)], .026, copper(), 'body', 12, 34); hose([(s * .94, 0, 2.44), (s * .98, .02, 2.0), (s * .74, .18, 1.6), (s * .42, .30, 1.3)], .045, 'body')
    # Five cells round the back.
    for i in range(5):
        a = math.radians(-8 + 49 * i); p = V((.80 * math.cos(a), .10 + .72 * math.sin(a), 1.02)); lathe([(0, 0), (.22, 0), (.24, .03), (.24, .60), (.22, .64), (.10, .66), (0, .66)], plain((.045, .05, .048), .25, 0, .001, dirt=.7), 'body', p, sides=30); hoop(p + V((0, 0, .14)), (0, 0, 1), .24, dark(), 'body', .05, .018, 30); hoop(p + V((0, 0, .50)), (0, 0, 1), .24, dark(), 'body', .05, .018, 30)
        for k, m in ((-.08, copper()), (.08, steel())):
            tube([p + V((k, 0, .62)), p + V((k, 0, .84))], .036, m, 'body', 14, 6); bolt(p + V((k, 0, .84)), (0, 0, 1), None, 'body', .030)
        lumps([(p + V((-.08, 0, .68)), .05), (p + V((-.03, .05, .66)), .035)], plain((.10, .42, .34), .9, 0, .004, dirt=.3), 'body', i); q = V((.80 * math.cos(a + math.radians(49)), .10 + .72 * math.sin(a + math.radians(49)), 1.84))
        if i < 4:
            tube([p + V((.08, 0, .84)), (p + q) / 2 + V((0, 0, .50)), V((q.x - .08, q.y, 1.86))], .026, copper(), 'body', 10, 18)
    # Head: a housing slung in the mast, one great lamp behind a mesh, contact teeth under it.
    P.joint('head', 'body', (0, -.10, 2.06)); h = 'head'; slab([(-.36, -.30), (.36, -.30), (.44, .02), (.30, .32), (-.30, .32), (-.44, .02)], .46, coat(gain=.6), h, (0, -.34, 2.06), bevel=.03, rivet=.022); lamp_eye((0, -.60, 2.14), (0, -1, 0), .19, h, 30, ARC, 5)
    for s in (-1, 1):
        lamp_eye((s * .33, -.58, 1.98), (s * .3, -1, 0), .058, h, 26, ARC, 2); insulator((s * .40, -.30, 2.22), (s * .8, -.1, .7), 3, .095, h); jack((s * .30, -.16, 1.72), (s * .30, -.34, 1.84), .035, h)
    P.joint('jaw', 'head', (0, -.40, 1.76)); slab([(-.32, -.06), (.32, -.06), (.36, .06), (-.36, .06)], .24, copper(), 'jaw', (0, -.52, 1.68), bevel=.015); [lathe([(.036, 0), (.030, .07), (0, .13)], copper(), 'jaw', (x, -.60, 1.73), sides=8) for x in np.linspace(-.28, .28, 8)]; [lathe([(.036, 0), (.030, .06), (0, .11)], steel(), h, (x, -.59, 1.80), (180, 0, 0), 8) for x in np.linspace(-.24, .24, 7)]
    # Arms with sprung copper jaws.
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; a, b, c = V((s * .62, -.02, 2.36)), V((s * 1.34, -.24, 2.12)), V((s * 1.30, -.92, 1.66)); P.joint('arm' + n, 'body', a); P.joint('fore' + n, 'arm' + n, b); P.joint('claw' + n, 'fore' + n, c); hub(a, (0, 1, 0), .19, .38, 'arm' + n); limb(a, b, .16, .27, 'arm' + n, yellow(), edge=dark()); hub(b, (.3, 0, 1), .16, .32, 'fore' + n); limb(b, c, .14, .23, 'fore' + n, yellow(), edge=dark()); jack(a + V((0, -.12, -.22)), a.lerp(b, .85) + V((0, -.12, -.15)), .05, 'arm' + n); hose([a + V((0, .1, .14)), a.lerp(b, .5) + V((0, .12, .20)), b + V((s * .16, 0, .1)), b.lerp(c, .6) + V((s * .14, 0, 0)), c + V((s * .10, 0, .02))], .040, 'arm' + n)
        d = (c - b).normalized(); _, u, w = frame(d); hub(c, w, .15, .30, 'claw' + n)
        for k, part in ((1, 'claw' + n), (-1, 'nip' + n)):
            if k < 0:
                P.joint(part, 'claw' + n, c)
            pts = [c + d * y + u * x * k for y, x in ((0, .03), (.16, .24), (.42, .34), (.68, .26), (.84, .07))]; pos, tan, S, U, L = curve(pts, 26)
            for q in (-.06, .06):
                top = [(pos[i] - np.array(u) * k * .0) for i in range(26)]; sheet(lambda e, v, q=q: V(pos[int(round(v * 25))]) + u * k * (.10 - .16 * e) * (1.15 - .7 * v) + w * q, 4, 25, .045, copper(), part, .003, 3, (.2, .8))
            for i in range(4, 25, 3):
                p = V(pos[i]) - u * k * .05 * (1.15 - .7 * i / 25); lathe([(.042, 0), (.034, .05), (0, .12)], steel(), part, p, turnto(-u * k + d * .1), 4)
            bolt(V(pos[8]) + w * .085, w, None, part, .04)
        _strand([np.array(c + d * .26 + u * (x * .23) + (w * math.cos(x * 34) + d * math.sin(x * 34)) * .07) for x in np.linspace(-1, 1, 150)], .014, steel(), 'claw' + n, 6)
    P.mark('weak1', 'head', (0, -.70, 2.14), .24); P.mark('weak2', 'body', (0, .04, 2.92), .24); P.mark('muzzle', 'head', (0, -.85, 1.78)); P.mark('spark1', 'body', (-.84, .04, 3.10), .1); P.mark('spark2', 'body', (.84, .04, 3.10), .1)


from kit import _strand  # noqa: E402
