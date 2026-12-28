"""What the player's blasts leave from: a glowing sphere wound in copper, turning in three brass rings on a stand. Nothing about it may look like a gun."""
from limbs import *

NAME = 'Orb'; WORLD = True; PARTS = Rig(); SHED = []; TRIS = 26000
FIL = (1.0, 0.62, 0.24)


def band(r, wide, thick, axis, part, mat):
    """A ring with square shoulders and a raised lip each side."""
    a, b, w, l = r - thick / 2, r + thick / 2, wide / 2, thick * .35
    lathe([(a, -w), (b + l, -w), (b + l, -w * .62), (b, -w * .50), (b, w * .50), (b + l, w * .62), (b + l, w), (a, w), (a, -w)], mat, part, (0, 0, 0), turnto(axis), 72)


def pins(axis, r0, r1, part):
    """The two bearings a ring turns on."""
    for s in (-1, 1):
        d = V(axis) * s; tube([tuple(d * r0), tuple(d * r1)], .030, steel(gain=.8), part, 14, 4); lathe([(0, 0), (.085, 0), (.085, .04), (.055, .07), (0, .07)], brass(), part, tuple(d * (r1 - .02)), turnto(d), 24)


def build():
    WEATHER.update(dirt=.45, wear=.95, damp=.15); P = PARTS; P.clear(); P.joint('body', None); P.joint('gyre1', 'body', (0, 0, 0)); P.joint('gyre2', 'gyre1', (0, 0, 0)); P.joint('gyre3', 'gyre2', (0, 0, 0)); b = 'body'
    # The fixed ring, graduated round its face, in a yoke on a turned stem.
    band(1.0, .13, .055, (0, 1, 0), b, brass(gain=.8)); ring_of((0, -.066, 0), (0, -1, 0), 1.0, 24, .016, b); ring_of((0, .066, 0), (0, 1, 0), 1.0, 24, .016, b)
    arc = [(1.13 * math.cos(t), 0, 1.13 * math.sin(t)) for t in [math.pi + i * math.pi / 14 for i in range(15)]]; tube(arc, .052, dark(), b, 14, 60)
    for s in (-1, 1):
        lathe([(0, 0), (.10, 0), (.115, .03), (.115, .12), (.08, .16), (0, .16)], copper(), b, (s * 1.02, 0, 0), turnto((s, 0, 0)), 28); bolt((s * 1.18, 0, 0), (s, 0, 0), None, b, .035)
    lathe([(0, 0), (.20, 0), (.22, .05), (.15, .12), (.085, .20), (.075, .55), (.12, .62), (.12, .70), (.08, .78), (.075, 1.5), (.0, 1.5)], brass(gain=.7), b, (0, 0, -1.08), turnto((0, 0, -1)), 40)
    # Three rings, each on its own bearings, square to one another; the innermost carries the sphere.
    band(.83, .10, .045, (0, 0, 1), 'gyre1', steel(gain=.9)); pins((1, 0, 0), .84, .98, 'gyre1'); ring_of((0, 0, .051), (0, 0, 1), .83, 12, .014, 'gyre1'); ring_of((0, 0, -.051), (0, 0, -1), .83, 12, .014, 'gyre1')
    band(.67, .09, .042, (1, 0, 0), 'gyre2', copper()); pins((0, 1, 0), .68, .81, 'gyre2'); ring_of((.046, 0, 0), (1, 0, 0), .67, 12, .012, 'gyre2'); ring_of((-.046, 0, 0), (-1, 0, 0), .67, 12, .012, 'gyre2')
    g = 'gyre3'; pins((0, 0, 1), .42, .65, g); n = 18; ball = [(.375 * math.sin(i * math.pi / n), -.375 * math.cos(i * math.pi / n)) for i in range(n + 1)]; ball[0] = (0, -.375); ball[-1] = (0, .375); lathe(ball, glow(FIL, 11), g, sides=48)
    for k in range(9):
        a = k * 2 * math.pi / 9; tube([(.415 * math.sin(t) * math.cos(a), .415 * math.sin(t) * math.sin(a), .415 * math.cos(t)) for t in [.22 + i * (math.pi - .44) / 16 for i in range(17)]], .021, copper() if k % 3 else dark(), g, 8, 28)
    for s in (-1, 1):
        lathe([(0, 0), (.15, -.045), (.16, -.02), (.12, .05), (0, .06)], brass(), g, (0, 0, s * .40), turnto((0, 0, s)), 32)
    band(.425, .06, .03, (0, 0, 1), g, dark())
    P.mark('muzzle', b, (0, 0, 0), .38); P.mark('weak1', b, (0, 0, 0), .38)
