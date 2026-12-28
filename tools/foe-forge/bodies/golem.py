"""The Recipe Golem: Kettle's furnace got up and walking. A stove for a belly, a charging hopper for a head, limbs of flanged pipe, hand wheels on its fists."""
from limbs import *

NAME = 'The Recipe Golem'; WORLD = True; PARTS = Rig(); SHED = []
FIRE = (1.0, 0.45, 0.12)


def build():
    WEATHER.update(dirt=.95, wear=.8, damp=.9, soot=.18); P = PARTS; P.clear(); P.joint('body', None); coat = lambda **k: scale_(**k)
    # Belly: a banded boiler on end with a fire door.
    lathe([(0, .92), (.42, .92), (.62, 1.02), (.70, 1.18), (.74, 1.50), (.72, 1.86), (.62, 2.08), (.40, 2.20), (0, 2.24)], coat(), 'body', sides=60, wob=.012)
    for z, r in ((1.14, .70), (1.50, .745), (1.88, .722)):
        hoop((0, 0, z), (0, 0, 1), r, dark(), 'body', .08, .028, 60); rivets([((math.cos(a) * (r + .028), math.sin(a) * (r + .028), z), (math.cos(a), math.sin(a), 0)) for a in np.linspace(0, 2 * math.pi, 40, endpoint=False)], None, 'body', .018)
    slab([(-.34, -.26), (.34, -.26), (.38, .0), (.30, .24), (0, .32), (-.30, .24), (-.38, .0)], .14, dark(gain=.55), 'body', (0, -.72, 1.42), bevel=.02, rivet=.020); slab([(-.24, -.17), (.24, -.17), (.27, .02), (.20, .16), (0, .22), (-.20, .16), (-.27, .02)], .03, glow(FIRE, 24), 'body', (0, -.795, 1.42))
    for i in range(7):
        x = -.21 + i * .07; beam((x, -.83, 1.24), (x, -.83, 1.60 - abs(x) * .3), .024, .045, dark(gain=.9), 'body', warp=0)
    for s in (-1, 1):
        hub((s * .40, -.70, 1.42 + .14 * s), (0, 0, 1), .045, .16, 'body'); gauge((s * .36, -.66, 1.92), (s * .5, -1, .15), .115, 'body', .62 + .2 * s); pipe([(s * .30, -.52, 2.10), (s * .52, -.62, 2.20), (s * .74, -.42, 2.06), (s * .80, -.20, 1.62), (s * .66, -.12, 1.20)], .055, 'body', copper(), (1, 1), (.5,)); valve((s * .80, -.36, 1.60), (s * .6, -1, 0), .11, 'body')
    scan('barrel_stove', 'body', (0, .72, 1.75), (0, 0, 0), 1.0, 7000, gain=.7); pipe([(0, .60, 2.20), (0, .72, 2.60), (.10, .74, 3.10)], .12, 'body', scale_(gain=.6), (1, 1), (.4,)); lathe([(.12, 0), (.20, .05), (.20, .08), (0, .18)], rusty(), 'body', (.11, .74, 3.16), sides=28)
    # Shoulders: a header pipe with flanges.
    pipe([(-.98, .02, 2.16), (0, .04, 2.22), (.98, .02, 2.16)], .15, 'body', scab(gain=.6), (1, 1), (.25, .5, .75))
    # Head: a charging hopper upside down for a helm, a slot of fire, a jaw of grate bars.
    P.joint('head', 'body', (0, -.08, 2.26)); h = 'head'; tube([(0, -.06, 2.18), (0, -.10, 2.40)], .22, rubber(), h, 26, 14); pt = lambda k, u, z: Matrix.Rotation(k * math.pi / 2, 3, 'Z') @ V(((u * 2 - 1) * (.34 - .14 * z), -(.36 - .16 * z), .52 * z))
    for k in range(4):
        ob, G, no = sheet(lambda u, v: V((0, -.14, 2.60)) + pt(k, u, v), 8, 8, .04, scab(gain=.6), h, .012, k + 3, (.6, .5)); beam(V((0, -.14, 2.60)) + pt(k, 0, 0), V((0, -.14, 2.60)) + pt(k, 1, 0), .08, .09, dark(), h, warp=0); beam(V((0, -.14, 2.60)) + pt(k, 0, 0), V((0, -.14, 2.60)) + pt(k, 0, 1), .05, .05, dark(), h, warp=0)
    lathe([(0, 0), (.22, 0), (.24, .04), (.22, .08), (.10, .10), (.10, .18), (0, .18)], dark(), h, (0, -.14, 3.11), sides=32); slab([(-.27, -.13), (.27, -.13), (.30, .10), (-.30, .10)], .32, dark(gain=.5), h, (0, -.26, 2.50), bevel=.025, rivet=.016)
    for s in (-1, 1):
        lamp_eye((s * .13, -.44, 2.52), (s * .1, -1, 0), .072, h, 36, FIRE, 2); beam((s * .31, -.20, 2.44), (s * .46, -.10, 2.92), .06, .08, rusty(), h, warp=0); hose([(s * .26, -.30, 2.40), (s * .42, -.42, 2.26), (s * .36, -.44, 2.06)], .036, h)
    P.joint('jaw', 'head', (0, -.16, 2.36)); slab([(-.25, -.07), (.25, -.07), (.29, .05), (-.29, .05)], .26, rusty(gain=.6), 'jaw', (0, -.32, 2.27), bevel=.02, rivet=.014); [talon([(x, -.45, 2.30), (x, -.49, 2.36), (x, -.47, 2.42)], .026, 'jaw') for x in (-.21, -.105, 0, .105, .21)]
    # Pipe arms: elbows, unions, and a wheel of iron on each fist.
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; a, b, c = V((s * 1.04, .02, 2.16)), V((s * 1.40, -.08, 1.56)), V((s * 1.34, -.74, 1.18)); P.joint('arm' + n, 'body', a); P.joint('fore' + n, 'arm' + n, b); P.joint('fist' + n, 'fore' + n, c); hub(a, (0, 1, 0), .24, .46, 'arm' + n); pipe([a, a.lerp(b, .5) + V((s * .04, 0, 0)), b], .15, 'arm' + n, coat(), (0, 0), (.4, .7)); flange(a.lerp(b, .55), b - a, .22, 'arm' + n); hub(b, (1, 0, 0), .20, .42, 'fore' + n)
        d = (c - b).normalized(); pipe([b, b.lerp(c, .5), c], .165, 'fore' + n, scab(gain=.6), (0, 1), (.4,)); flange(b.lerp(c, .42), d, .25, 'fore' + n); pipe([b + V((s * .16, .02, .12)), b.lerp(c, .3) + V((s * .26, 0, .16)), b.lerp(c, .8) + V((s * .22, 0, .12)), c + V((s * .10, 0, .05))], .045, 'fore' + n, copper(), (1, 0)); jack(a + V((-s * .02, -.22, -.12)), b + V((0, -.18, .16)), .05, 'arm' + n); f = c + d * .26
        lathe([(0, -.26), (.20, -.26), (.30, -.16), (.32, 0), (.30, .16), (.20, .22), (0, .22)], dark(gain=.55), 'fist' + n, f, turnto(d), 36); valve(f + d * .27, d, .36, 'fist' + n, paint(gain=.75), 6)
        for i in range(8):
            k = i * math.pi / 4; _, u, w = frame(d); e = u * math.cos(k) + w * math.sin(k); lathe([(.05, 0), (.045, .05), (0, .12)], steel(), 'fist' + n, f + d * .27 + e * .385, turnto(e), 10)
    # Legs: two trunks of pipe on cast boots.
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; a, b, c = V((s * .36, .02, 1.04)), V((s * .52, -.18, .64)), V((s * .56, .02, .20)); P.joint('leg1' + n, 'body', a); P.joint('leg1' + n + 'b', 'leg1' + n, b); hub(a, (1, 0, 0), .22, .34, 'leg1' + n); pipe([a, b], .17, 'leg1' + n, coat(gain=.6), (0, 0)); hub(b, (1, 0, 0), .20, .42, 'leg1' + n + 'b'); pipe([b, c], .18, 'leg1' + n + 'b', scab(gain=.6), (0, 1)); jack(a + V((s * .24, .1, -.05)), b + V((s * .22, .12, 0)), .04, 'leg1' + n)
        box((.44, .72, .16), dark(gain=.55), 'leg1' + n + 'b', (s * .57, -.08, .09), cut=3, warp=.01); slab([(-.20, -.10), (.20, -.10), (.15, .10), (-.15, .10)], .10, rusty(), 'leg1' + n + 'b', (s * .57, -.44, .12), bevel=.02, rivet=.015); ring_of((s * .57, -.08, .17), (0, 0, 1), .20, 8, .022, 'leg1' + n + 'b')
    P.mark('weak1', 'body', (0, -.82, 1.42), .26); P.mark('weak2', 'head', (0, -.48, 2.52), .18); P.mark('muzzle', 'body', (0, -1.0, 1.42)); P.mark('fire1', 'body', (0, -.7, 1.42), .2); P.mark('fire2', 'body', (.11, .74, 3.3), .15)
