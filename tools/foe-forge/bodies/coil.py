"""The Coil: Lodestone's great horseshoe electromagnet stood on tracks, its limbs wound in copper, two lifting magnets on jibs."""
from limbs import *
from bodies.clamp import track, insulator

NAME = 'The Coil'; WORLD = True; PARTS = Rig(); SHED = []


def winding(a, b, r, part, wire=.022, layers=1):
    """Copper laid turn on turn between two fibre cheeks."""
    a, b = V(a), V(b); d, u, w = frame(b - a); L = (b - a).length; n = int(L / (wire * 2.02)); pts = [np.array(a + d * (L * i / (n * 20)) + (u * math.cos(2 * math.pi * i / 20) + w * math.sin(2 * math.pi * i / 20)) * r) for i in range(n * 20 + 1)]
    _strand(pts, wire, copper(), part, 6)
    for p in (a, b):
        lathe([(r * .8, -.025), (r * 1.28, -.025), (r * 1.30, 0), (r * 1.28, .025), (r * .8, .025)], plain((.055, .030, .018), .45, 0, .001, dirt=.7), part, p, turnto(d), 48); ring_of(p + d * (.025 if p is a else -.03), d if p is b else -d, r * 1.16, 10, .016, part)


from kit import _strand  # noqa: E402


def build():
    WEATHER.update(dirt=.9, wear=.95, damp=.85, drip=.06); P = PARTS; P.clear(); P.joint('body', None); coat = lambda **k: paint(**{'gain': .85, 'tone': (.95, .75, .65), **k})
    for s in (-1, 1):
        track(s * .80, 'body', dark(gain=.6))
    slab([(-.70, -.66), (.70, -.66), (.76, 0), (.66, .70), (-.66, .70), (-.76, 0)], .22, coat(), 'body', (0, 0, .82), (1, 0, 0), (0, 1, 0), .025, rivet=.024); lathe([(0, 0), (.54, 0), (.58, .05), (.58, .17), (.50, .22), (0, .22)], dark(), 'body', (0, 0, .92), sides=48); ring_of((0, 0, 1.13), (0, 0, 1), .52, 20, .024, 'body')
    slab([(-.50, -.24), (.50, -.24), (.40, .24), (-.40, .24)], .70, coat(gain=.65), 'body', (0, .16, 1.32), bevel=.03, rivet=.022); scan('utility_box_01', 'body', (0, .66, 1.55), (0, 0, 180), .95, 5000, gain=.5, sat=.5)
    # The horseshoe: a stack of iron laminations, legs forward and down like a jaw.
    P.joint('head', 'body', (0, .06, 1.92)); h = 'head'; arch = [(-.62, -.30, 1.50), (-.70, -.16, 1.96), (-.60, .02, 2.50), (-.26, .12, 2.82), (.26, .12, 2.82), (.60, .02, 2.50), (.70, -.16, 1.96), (.62, -.30, 1.50)]; pos, tan, S, U, L = curve(arch, 90)
    # Its cross-section is a square, in thin plates.
    for k in range(9):
        off = (k - 4) * .040; r = .155 if k % 2 else .170; m = steel(gain=.42) if k % 2 else rusty(gain=.42); verts, uv, faces = [], [], []
        for i in range(90):
            t = V(tan[i]); y = V((0, 1, .30)); y = (y - t * t.dot(y)).normalized(); x = t.cross(y)
            for (a, b_) in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1)):
                verts.append(V(pos[i]) + x * a * r + y * (off + b_ * .0185)); uv.append((i / 89 * L, (a + 1) * r + (b_ + 1) * .02 + k * .3))
        for i in range(89):
            for j in range(4):
                q = i * 5 + j; faces.append((q, q + 1, q + 6, q + 5))
        faces += [(3, 2, 1, 0), (89 * 5, 89 * 5 + 1, 89 * 5 + 2, 89 * 5 + 3)]; mesh(verts, faces, m, h, uv, sharp=30)
    for s in (-1, 1):
        a, b = V((s * .690, -.19, 1.86)), V((s * .640, -.04, 2.38)); winding(a, b, .285, h, .024); tip = V((s * .615, -.32, 1.44)); slab([(-.24, -.10), (.24, -.10), (.21, .11), (-.21, .11)], .44, steel(gain=.7), h, tip + V((0, -.02, -.04)), (1, 0, 0), (0, -.25, 1), .022, rivet=None)
        for k in (-.14, .0, .14):
            lathe([(.05, 0), (.045, -.07), (0, -.17)], steel(), h, tip + V((k, -.10, -.13)), sides=12)
        pipe([b + V((s * .26, .08, .02)), V((s * .98, .18, 2.62)), V((s * .74, .40, 2.90)), V((s * .30, .42, 2.80))], .035, h, copper(), (0, 0)); insulator((s * .30, .20, 2.94), (s * .35, .1, 1), 4, .13, h); insulator((s * .62, .14, 2.72), (s * .8, .1, .8), 3, .11, h)
    # The face in the bend: a slab with a great lamp, dials, and a keeper bar for a mouth.
    slab([(-.36, -.30), (.36, -.30), (.42, .08), (.28, .34), (-.28, .34), (-.42, .08)], .20, dark(gain=.55), h, (0, -.14, 2.18), bevel=.03, rivet=.020); lamp_eye((0, -.28, 2.27), (0, -1, 0), .150, h, 32, EMBER, 4)
    for s in (-1, 1):
        gauge((s * .27, -.26, 2.06), (s * .15, -1, 0), .085, h, .5 + .35 * s); beam((s * .10, -.30, 2.52), (s * .36, -.34, 2.38), .08, .14, coat(), h, warp=0); hose([(s * .30, -.20, 1.92), (s * .44, -.34, 1.66), (s * .36, -.24, 1.40)], .040, h)
    P.joint('jaw', 'head', (0, -.20, 1.88)); slab([(-.34, -.08), (.34, -.08), (.38, .06), (-.38, .06)], .20, steel(gain=.6), 'jaw', (0, -.32, 1.78), bevel=.018, rivet=.016); [lathe([(.034, 0), (.028, .06), (0, .12)], steel(), 'jaw', (x, -.38, 1.83), sides=8) for x in np.linspace(-.28, .28, 7)]
    # Jibs with lifting magnets.
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; a, b, c = V((s * .56, .24, 1.56)), V((s * 1.44, .04, 2.06)), V((s * 1.50, -.72, 1.86)); P.joint('arm' + n, 'body', a); P.joint('fore' + n, 'arm' + n, b); P.joint('fist' + n, 'fore' + n, c); hub(a, (0, 1, 0), .21, .40, 'arm' + n); limb(a, b, .17, .28, 'arm' + n, coat(), edge=dark(), holes=4); hub(b, (1, 0, .1), .16, .34, 'fore' + n); limb(b, c, .15, .22, 'fore' + n, coat(), edge=dark()); jack(a + V((0, -.12, -.20)), a.lerp(b, .8) + V((0, -.12, -.18)), .052, 'arm' + n); hose([a + V((0, .12, .16)), a.lerp(b, .5) + V((0, .14, .22)), b + V((0, .1, .2)), b.lerp(c, .6) + V((0, 0, .18)), c + V((0, 0, .10))], .036, 'arm' + n)
        hub(c, (1, 0, 0), .11, .26, 'fist' + n); f = c + V((0, -.08, -.30)); ax = V((0, -.45, -1)).normalized(); beam(c, f, .10, .10, dark(), 'fist' + n, warp=0); lathe([(0, -.10), (.18, -.10), (.36, -.02), (.40, .05), (.40, .20), (.34, .22), (.33, .17), (.12, .16), (.12, .22), (0, .22)], coat(gain=.6), 'fist' + n, f, turnto(ax), 48); lathe([(.325, 0), (.125, 0)], copper(), 'fist' + n, f + ax * .19, turnto(ax), 48); ring_of(f + ax * .21, ax, .37, 14, .018, 'fist' + n)
        for i in range(6):
            k = i * math.pi / 3; _, u, w = frame(ax); e = u * math.cos(k) + w * math.sin(k); beam(f - ax * .06 + e * .14, f + ax * .04 + e * .37, .05, .06, dark(), 'fist' + n, warp=0); lathe([(.05, 0), (.04, .07), (0, .17)], steel(gain=.7), 'fist' + n, f + ax * .10 + e * .39, turnto(e + ax * .5), 10)
    P.mark('weak1', 'head', (0, -.36, 2.27), .22); P.mark('weak2', 'head', (.67, -.40, 2.10), .26); P.mark('muzzle', 'head', (0, -.60, 1.95)); P.mark('spark1', 'head', (-.40, .24, 3.42), .1); P.mark('spark2', 'head', (.40, .24, 3.42), .1)
