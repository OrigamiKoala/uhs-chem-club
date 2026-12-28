"""The Compressor: Bellows' reciprocating compressor stood up on four rams. A gauge for a face, a flywheel on its back, two cylinder blocks that punch."""
from limbs import *

NAME = 'The Compressor'; WORLD = True; PARTS = Rig(); SHED = []


def build():
    WEATHER.update(dirt=.95, wear=1.0, damp=.8, drip=.12); P = PARTS; P.clear(); P.joint('body', None); coat = lambda **k: greenp(**{'gain': .75, 'sat': .8, **k})
    # Receiver drum across the hips, crankcase standing on it.
    tank((-.78, .10, 1.28), (.78, .10, 1.28), .46, coat(), 'body', 4); slab([(-.46, -.30), (.46, -.30), (.52, .10), (.34, .48), (-.34, .48), (-.52, .10)], .74, dark(gain=.5), 'body', (0, .06, 1.98), bevel=.03, rivet=.018)
    for i in range(6):   # cooling fins of the head
        slab([(-.44, -.36), (.44, -.36), (.44, .36), (-.44, .36)], .018, steel(gain=.7), 'body', (0, .06, 2.46 + i * .045), (1, 0, 0), (0, 1, 0), .004)
    slab([(-.36, -.30), (.36, -.30), (.36, .30), (-.36, .30)], .07, rusty(), 'body', (0, .06, 2.75), (1, 0, 0), (0, 1, 0), .012, rivet=.02); scan('old_military_compressor', 'body', (0, .72, 1.95), (0, 0, 90), .62, 14000, gain=.7, dirt=.9)
    for s in (-1, 1):
        pipe([(s * .22, -.14, 2.72), (s * .24, -.20, 2.98), (s * .44, -.10, 3.04), (s * .60, .12, 2.80), (s * .60, .22, 2.2), (s * .52, .16, 1.72)], .062, 'body', copper(), (1, 1), (.35, .7)); lathe([(0, 0), (.10, 0), (.13, .05), (.13, .20), (.10, .25), (.05, .27), (.05, .36), (0, .36)], rusty(), 'body', (s * .24, .22, 2.78), sides=28)
        for i in range(4):
            slab([(-.03, -.17), (.03, -.17), (.03, .17), (-.03, .17)], .025, dark(), 'body', (s * (.30 + .09 * i) - s * .12, -.375, 1.29), rivet=None)
    # Flywheel behind, turning.
    P.joint('wheel', 'body', (0, .62, 2.12)); w = 'wheel'; lathe([(.60, -.07), (.74, -.07), (.76, -.05), (.76, .05), (.74, .07), (.60, .07), (.60, -.07)], rusty(), w, (0, .62, 2.12), (90, 0, 0), 64); hub((0, .62, 2.12), (0, 1, 0), .14, .22, w)
    for i in range(6):
        a = i * math.pi / 3; e = V((math.cos(a), 0, math.sin(a))); beam(V((0, .62, 2.12)) + e * .10, V((0, .62, 2.12)) + e * .64, .09, .05, rusty(gain=.6), w, warp=0)
    # The face: a pressure gauge under a brow, relief valves for horns, a grille for a mouth.
    P.joint('head', 'body', (0, -.24, 2.02)); h = 'head'; tube([(0, -.24, 2.02), (0, -.42, 2.02)], .24, rubber(), h, 28, 8); lathe([(0, -.10), (.36, -.10), (.41, -.05), (.41, .06), (.36, .11), (0, .11)], coat(gain=.5), h, (0, -.50, 2.02), (90, 0, 0), 48); gauge((0, -.62, 2.04), (0, -1, 0), .31, h, .86); ring_of((0, -.61, 2.02), (0, -1, 0), .375, 14, .018, h)
    sheet(lambda u, v: (.44 * math.cos(math.pi * (.06 + .88 * u)), -.52 - .30 * v, 2.03 + .43 * math.sin(math.pi * (.06 + .88 * u)) - .04 * v), 22, 5, .035, rusty(), h, .008, 4, (1.1, .4))
    for s in (-1, 1):
        lamp_eye((s * .27, -.64, 1.66), (s * .15, -1, -.05), .070, h, 30, bars=3); tube([(s * .30, -.44, 2.34), (s * .42, -.46, 2.52), (s * .60, -.40, 2.62), (s * .72, -.44, 2.84)], [.045, .042, .036, .020], brass(), h, 14, 24); hose([(s * .30, -.46, 1.74), (s * .50, -.62, 1.62), (s * .48, -.44, 1.40), (s * .36, -.30, 1.34)], .038, h)
    slab([(-.25, -.10), (.25, -.10), (.30, .08), (-.30, .08)], .14, dark(), h, (0, -.52, 1.62), bevel=.012, rivet=.012)
    for i in range(7):
        beam((-.21 + i * .07, -.62, 1.53), (-.21 + i * .07, -.62, 1.70), .022, .03, steel(), h, warp=0)
    # Punching arms: yoke, cylinder block with fins, bright rod, a ram head for a fist.
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; a, b, c = V((s * .70, -.02, 2.14)), V((s * 1.22, .02, 1.78)), V((s * 1.24, -.78, 1.52)); P.joint('arm' + n, 'body', a); P.joint('fore' + n, 'arm' + n, b); P.joint('fist' + n, 'fore' + n, c); hub(a, (0, 1, 0), .21, .42, 'arm' + n); limb(a, b, .22, .30, 'arm' + n, coat(), holes=2); hub(b, (1, 0, 0), .19, .38, 'fore' + n); d = (c - b).normalized(); t = turnto(d)
        lathe([(0, -.28), (.20, -.28), (.22, -.24), (.22, .46), (.24, .47), (.24, .54), (.12, .56), (0, .56)], coat(gain=.6), 'fore' + n, b + d * .16, t, 40)
        for i in range(8):
            hoop(b + d * (.04 + i * .062), d, .218, steel(gain=.6), 'fore' + n, .016, .055, 40)
        ring_of(b + d * .71, d, .20, 10, .02, 'fore' + n); lathe([(.085, -.30), (.085, .24)], chrome(), 'fist' + n, c, t, 28); f = c + d * .30
        lathe([(0, -.12), (.17, -.12), (.23, -.04), (.25, .02), (.25, .14), (.21, .20), (0, .20)], rusty(gain=.7), 'fist' + n, f, t, 36); ring_of(f + d * .20, d, .17, 6, .032, 'fist' + n, steel()); lathe([(0, 0), (.09, 0), (.07, .09), (0, .12)], steel(), 'fist' + n, f + d * .20, t, 20)
        hose([a + V((0, .16, .1)), a.lerp(b, .6) + V((0, .26, .16)), b + V((s * .1, .30, .02)), b + d * .1 + V((s * .22, .02, .05))], .042, 'arm' + n); jack(b + V((s * .24, .05, -.10)), b + d * .62 + V((s * .20, 0, -.16)), .040, 'fore' + n); gauge(b + d * .30 + V((s * .16, 0, .18)), (s * .5, -.6, 1), .075, 'fore' + n, .5)
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; leg(P, 'leg1' + n, (s * .60, -.26, 1.12), (s * 1.04, -.62, 1.06), (s * 1.00, -.70, .24), .15, .22, coat(gain=.6), size=1.05, yaw=s * 14, toes=2); leg(P, 'leg2' + n, (s * .60, .42, 1.12), (s * 1.06, .86, 1.16), (s * 1.04, .96, .24), .15, .22, coat(gain=.6), size=1.05, yaw=s * 24, toes=2)
    P.mark('weak1', 'head', (0, -.66, 2.04), .30); P.mark('weak2', 'body', (0, -.36, 1.28), .26); P.mark('muzzle', 'head', (0, -.75, 1.62))
