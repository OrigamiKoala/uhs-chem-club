"""The Crucible: Ember Reach's pouring pot, slung on trunnions in a walking gantry, a furnace door for a face and two crane hooks for hands."""
from limbs import *

NAME = 'The Crucible'; WORLD = True; PARTS = Rig(); SHED = []
MELT = (1.0, 0.36, 0.07)
brick = lambda **k: tile('rock_boulder_cracked', .5, .014, metal=0, round=.01, **{'sat': .5, 'gain': .30, 'soot': .7, 'dirt': .9, **k})


def hook(at, part, s=1.0):
    """A forged crane hook on a swivel block, mouth toward the player."""
    at = V(at); slab([(-.13, -.20), (.13, -.20), (.16, .05), (.09, .20), (-.09, .20), (-.16, .05)], .13, yellow(gain=.6), part, at, (0, 1, 0), (0, 0, 1), .02, rivet=.014); hub(at + V((0, 0, .02)), (1, 0, 0), .11, .26, part); tube([at - V((0, 0, .18)), at - V((0, 0, .34))], .05, steel(), part, 18, 6)
    p = [at + V((0, y, z)) * 1.0 for y, z in ((0, -.30), (.03, -.42), (.17, -.56), (.15, -.76), (-.03, -.86), (-.22, -.78), (-.30, -.60), (-.27, -.46))]; tube(p, [.055, .075, .105, .115, .110, .085, .055, .018], steel(gain=.75), part, 18, 44)


def build():
    WEATHER.update(dirt=.9, wear=.9, damp=.95, soot=.25); P = PARTS; P.clear(); P.joint('body', None); coat = lambda **k: yellow(**k)
    # Gantry: two A-frames joined by a lattice bridge, walking on four legs.
    for s in (-1, 1):
        girder((s * 1.02, -.12, 1.08), (s * .92, 0, 2.72), .20, .30, 'body', coat(), 5, .032); slab([(-.30, -.26), (.30, -.26), (.34, .08), (.16, .30), (-.16, .30), (-.34, .08)], .12, dark(), 'body', (s * 1.04, 0, 1.78), (0, 1, 0), (0, 0, 1), .02, rivet=.018); hub((s * 1.02, 0, 1.80), (1, 0, 0), .20, .34, 'body'); beam((s * 1.02, -.62, 1.10), (s * 1.02, .62, 1.10), .20, .22, coat(gain=.6), 'body', warp=.004)
        jack((s * 1.10, .42, 1.22), (s * .98, .16, 2.38), .055, 'body'); scan('hanging_industrial_lamp', 'body', (s * .62, -.22, 2.36), (0, 0, 0), .42, 4000, gain=.7)
    girder((-1.02, 0, 2.78), (1.02, 0, 2.78), .34, .26, 'body', coat(), 7, .034); beam((-1.02, .62, 1.06), (1.02, .62, 1.06), .16, .18, dark(), 'body', warp=0); hub((0, 0, 2.98), (1, 0, 0), .15, .46, 'body'); lathe([(.13, -.2), (.13, .2)], steel(gain=.6), 'body', (0, 0, 2.98), (0, 90, 0), 24); jack((-.80, 0, 2.96), (-.20, 0, 3.0), .05, 'body'); jack((.80, 0, 2.96), (.20, 0, 3.0), .05, 'body')
    slab([(-.36, -.2), (.36, -.2), (.42, .06), (.2, .2), (-.2, .2), (-.42, .06)], .10, coat(gain=.6), 'body', (0, -.24, 2.80), rivet=.018)
    for s in (-1, 1):
        chain([(s * .30, 0, 2.62), (s * .36, -.10, 2.38), (s * .52, -.20, 2.20)], .085, dark(), 'body')
    # The pot: banded shell, brick lining, melt to the lip, a poured lip in front.
    P.joint('pot', 'body', (0, 0, 1.80)); k = 'pot'; prof = [(0, .84), (.34, .84), (.50, .92), (.60, 1.08), (.70, 1.52), (.76, 1.98), (.80, 2.06), (.80, 2.14), (.70, 2.14), (.66, 1.95), (0, 1.95)]
    lathe(prof[:8], scab(gain=.55), k, sides=56, wob=.012); lathe(prof[7:10], brick(), k, sides=56, wob=.03); lathe([(.665, 2.02), (.3, 2.03), (0, 2.03)], glow(MELT, 14), k, sides=48, wob=.02)
    for z, r in ((1.16, .635), (1.48, .705), (1.90, .765)):
        hoop((0, 0, z), (0, 0, 1), r, dark(gain=.6), k, .10, .035, 56); rivets([((math.cos(a) * (r + .035), math.sin(a) * (r + .035), z), (math.cos(a), math.sin(a), 0)) for a in np.linspace(0, 2 * math.pi, 34, endpoint=False)], None, k, .020)
    for s in (-1, 1):
        hub((s * .84, 0, 1.80), (1, 0, 0), .16, .20, k); lumps([((s * RNG.uniform(.3, .75), -RNG.uniform(.2, .6), 2.13), RNG.uniform(.05, .11)) for _ in range(6)], brick(gain=.2), k)
    sheet(lambda u, v: ((u - .5) * (.50 - .16 * v), -.70 - .30 * v, 2.14 - .02 * v + .14 * (2 * u - 1) ** 2), 14, 8, .06, scab(gain=.5), k, .006, 5, (.5, .3)); sheet(lambda u, v: ((u - .5) * (.30 - .06 * v), -.55 - .46 * v, 2.125 - .03 * v - .10 * max(0, v - .8)), 8, 10, .03, glow(MELT, 12), k)
    # Its face: a furnace door in the shell. Two peepholes, and a grate for a mouth.
    slab([(-.40, -.34), (.40, -.34), (.46, .0), (.38, .34), (.14, .42), (-.14, .42), (-.38, .34), (-.46, .0)], .10, dark(gain=.6), k, (0, -.70, 1.46), (1, 0, 0), (0, -.16, 1), .02, rivet=.020)
    for s in (-1, 1):
        lamp_eye((s * .20, -.80, 1.62), (s * .12, -1, .05), .085, k, 34, MELT, 3); slab([(-.17, -.03), (.15, -.06), (.17, .02), (-.17, .05)], .16, scab(gain=.5), k, (s * .21, -.84, 1.745), (1, 0, s * .30), (0, 0, 1), .012)
    slab([(-.30, -.12), (.30, -.12), (.24, .12), (-.24, .12)], .03, glow(MELT, 22), k, (0, -.755, 1.30))
    for i in range(8):
        beam((-.28 + i * .08, -.80, 1.15), (-.25 + i * .0715, -.80, 1.45), .030, .05, dark(gain=.8), k, warp=0)
    P.joint('jaw', 'pot', (0, -.62, 1.20)); slab([(-.38, -.10), (.38, -.10), (.42, .08), (-.42, .08)], .14, scab(gain=.6), 'jaw', (0, -.82, 1.10), bevel=.02, rivet=.018); [talon([(x, -.90, 1.12), (x, -1.00, 1.18), (x, -.98, 1.34)], .042, 'jaw') for x in (-.30, -.15, 0, .15, .30)]
    # Slag run down the shell.
    for x, z, L in ((-.52, 2.02, .7), (.48, 2.05, .9), (.62, 1.9, .5), (-.66, 1.9, .55)):
        y = -math.sqrt(max(.02, .80 ** 2 - x * x)); tube([(x, y, z), (x * .98, y + .02, z - L * .5), (x * .95, y + .10, z - L)], [.05, .035, .012], brick(gain=.14), k, 10, 18, wobble=.4)
    # Arms: jibs with hooks.
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; a, b, c = V((s * 1.16, -.05, 2.56)), V((s * 1.72, -.36, 2.40)), V((s * 1.62, -.98, 2.02)); P.joint('arm' + n, 'body', a); P.joint('fore' + n, 'arm' + n, b); P.joint('fist' + n, 'fore' + n, c); hub(a, (0, 1, 0), .18, .40, 'arm' + n); limb(a, b, .17, .28, 'arm' + n, coat(), edge=dark()); hub(b, (.2, 0, 1), .16, .32, 'fore' + n); limb(b, c, .15, .24, 'fore' + n, coat(), edge=dark()); hub(c, (1, 0, 0), .10, .24, 'fore' + n)
        jack(a + V((0, -.10, -.24)), a.lerp(b, .85) + V((0, -.12, -.16)), .05, 'arm' + n); hose([a + V((0, .15, .12)), a.lerp(b, .5) + V((0, .16, .18)), b + V((s * .1, .1, .16)), b.lerp(c, .6) + V((s * .14, 0, .1))], .032, 'arm' + n); hook(c + V((0, -.02, -.22)), 'fist' + n)
        for m, h, kn, an in (('leg1', (s * 1.02, -.52, 1.10), (s * 1.30, -.86, .82), (s * 1.24, -.84, .24)), ('leg2', (s * 1.02, .54, 1.10), (s * 1.34, .92, .86), (s * 1.28, .92, .24))):
            leg(P, m + n, h, kn, an, .18, .26, coat(gain=.6), size=1.15, yaw=s * 10, toes=3, edge=dark())
    P.mark('weak1', 'pot', (0, -.85, 1.32), .26); P.mark('weak2', 'pot', (0, -.80, 2.12), .25); P.mark('muzzle', 'pot', (0, -1.05, 2.10)); P.mark('fire1', 'pot', (0, 0, 2.10), .6)
