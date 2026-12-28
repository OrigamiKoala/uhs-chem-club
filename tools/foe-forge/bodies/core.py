"""The Transmutation Core: Cinder Halo's reactor vessel on four braced legs, a crown of control-rod drives, its head cracked open, grapples of bent rod."""
from limbs import *

NAME = 'The Transmutation Core'; WORLD = True; PARTS = Rig(); SHED = []
HEAT = (1.0, 0.50, 0.16)


def build():
    WEATHER.update(dirt=.95, wear=.85, damp=.9, soot=.30); P = PARTS; P.clear(); P.joint('body', None); coat = lambda **k: grey(**{'gain': .62, 'sat': .5, **k}); lead = lambda **k: tile('metal_plate_02', 1.4, .005, metal=.5, **{'tone': (.62, .66, .72), 'sat': .2, 'gain': .85, 'wear': .4, **k})
    # Vessel: hemispherical bottom, belt, a studded closure flange.
    lathe([(0, .66), (.30, .70), (.56, .84), (.72, 1.04), (.78, 1.28), (.78, 1.84), (.92, 1.86), (.94, 1.90), (.94, 2.02), (.90, 2.05), (0, 2.05)], coat(), 'body', sides=64, wob=.006); lathe([(0, .34), (.20, .33), (.44, .25), (.62, .11), (.70, .02), (.90, 0), (.94, .03), (.94, .14), (.90, .17), (.72, .17)][::-1], lead(gain=.7), 'body', (0, 0, 2.05), sides=64)
    for i in range(26):
        a = 2 * math.pi * i / 26; p = V((math.cos(a) * .85, math.sin(a) * .85, 2.20)); lathe([(.034, 0), (.034, .17), (.026, .19), (0, .19)], steel(), 'body', p, sides=12); lathe([(.056, 0), (.056, .055), (0, .055)], dark(), 'body', p + V((0, 0, .02)), sides=6)
    for z in (1.18, 1.50, 1.78):
        hoop((0, 0, z), (0, 0, 1), .775 if z > 1.2 else .755, dark(), 'body', .06, .03, 64)
    # Lead shields bolted round it, one torn away in front over the cracked port.
    for i in range(7):
        a = math.radians(-90 + 51.4 * i); w = .40
        if i == 0:
            continue
        ob, G, no = sheet(lambda u, v: ((.86 + .03 * math.sin(v * math.pi)) * math.cos(a + (u - .5) * .80), (.86 + .03 * math.sin(v * math.pi)) * math.sin(a + (u - .5) * .80), 1.02 + .74 * v), 12, 10, .055, lead(), 'body', .014, i, (.7, .75)); rivets([(V(G[j, k]) * 1.0 + V((math.cos(a), math.sin(a), 0)) * .03, (math.cos(a), math.sin(a), 0)) for j in (1, 5, 9) for k in (1, 11)], None, 'body', .024)
    P.joint('head', 'body', (0, -.60, 1.46)); h = 'head'; lathe([(.30, -.12), (.42, -.10), (.46, -.02), (.46, .08), (.40, .14), (.32, .13), (.27, .02), (.27, -.12)], dark(gain=.6), h, (0, -.80, 1.46), (90, 0, 0), 52); ring_of((0, -.93, 1.46), (0, -1, 0), .385, 14, .026, h); lathe([(.28, 0), (.15, .05), (0, .07)], glow(HEAT, 34), h, (0, -.78, 1.46), (90, 0, 0), 36)
    for i in range(7):   # broken shield blades across the port
        a = math.radians(20 + 47 * i); e = V((math.cos(a), 0, math.sin(a))); f = V((-math.sin(a), 0, math.cos(a))); slab([(-.06, -.09), (.15, -.05), (.20, .01), (.12, .05), (-.06, .08)], .03, lead(gain=.6), h, V((0, -.90 - .012 * (i % 2), 1.46)) + e * .24, -e, f, .006)
    for s in (-1, 1):
        lamp_eye((s * .52, -.72, 1.74), (s * .5, -1, .1), .085, 'body', 36, HEAT, 3); slab([(-.15, -.04), (.15, -.04), (.17, .04), (-.13, .06)], .18, lead(gain=.6), 'body', (s * .50, -.78, 1.87), (1, s * .4, s * .30), (0, 0, 1), .010); pipe([(s * .30, -.70, 1.04), (s * .52, -.86, .98), (s * .80, -.62, 1.10), (s * .92, -.20, 1.42)], .070, 'body', scab(gain=.6), (1, 1), (.5,)); pipe([(s * .72, .30, 1.40), (s * 1.02, .44, 1.50), (s * 1.06, .46, 2.10), (s * .70, .40, 2.44)], .085, 'body', scab(gain=.55), (1, 1), (.4, .7))
    P.joint('jaw', 'head', (0, -.80, 1.08)); slab([(-.32, -.08), (.32, -.08), (.38, .07), (-.38, .07)], .20, lead(gain=.6), 'jaw', (0, -.92, .98), bevel=.02, rivet=.020); [talon([(x, -.98, 1.02), (x, -1.06, 1.10), (x * .95, -1.02, 1.24)], .036, 'jaw') for x in np.linspace(-.28, .28, 6)]
    # Crown of rod drives: a ring of tall housings, the middle ones drawn up and hot.
    P.joint('crown', 'body', (0, 0, 2.36)); k = 'crown'
    for i, (r, n, H, rr) in enumerate(((0, 1, .74, .070), (.24, 6, .62, .056), (.48, 11, .40, .050))):
        for j in range(n):
            a = 2 * math.pi * j / n + i * .3; p = V((math.cos(a) * r, math.sin(a) * r, 2.40 - .30 * r * r * 1.6)); lean = V((math.cos(a), math.sin(a), 0)) * r * .42 + V((0, 0, 1)); t = turnto(lean); hh = H * (1 + .22 * math.sin(j * 2.4)); lathe([(rr * 1.5, -.05), (rr * 1.5, .05), (rr, .07), (rr, hh * .7), (rr * 1.25, hh * .71), (rr * 1.25, hh * .80), (rr * .8, hh * .82), (0, hh * .82)], coat(gain=.8) if j % 3 else yellow(gain=.6), k, p, t, 20); q = p + lean.normalized() * hh * .82; lathe([(rr * .38, 0), (rr * .38, .20), (0, .22)], glow(HEAT, 10) if (i + j) % 3 == 0 else steel(), k, q, t, 12); ring_of(p + lean.normalized() * .05, lean, rr * 1.3, 6, .010, k)
    lathe([(.60, 0), (.64, .02), (.64, .06), (.60, .08), (.56, .06), (.56, .02), (.60, 0)], dark(), k, (0, 0, 2.52), sides=56)
    for i in range(6):
        a = i * math.pi / 3 + .2; hose([(math.cos(a) * .48, math.sin(a) * .48, 2.72), (math.cos(a) * .78, math.sin(a) * .78, 2.76), (math.cos(a) * .90, math.sin(a) * .90, 2.46), (math.cos(a) * .82, math.sin(a) * .82, 2.22)], .030, k)
    # Grapples: bent fuel rods round a hub.
    for s in (-1, 1):
        n = 'L' if s < 0 else 'R'; a, b, c = V((s * .90, -.10, 1.96)), V((s * 1.62, -.24, 2.16)), V((s * 1.56, -.92, 1.80)); P.joint('arm' + n, 'body', a); P.joint('fore' + n, 'arm' + n, b); P.joint('claw' + n, 'fore' + n, c); hub(a, (0, 1, 0), .21, .42, 'arm' + n); limb(a, b, .19, .30, 'arm' + n, coat(), edge=dark()); hub(b, (.2, 0, 1), .18, .36, 'fore' + n); limb(b, c, .17, .25, 'fore' + n, coat(), edge=dark()); jack(a + V((0, -.12, -.24)), a.lerp(b, .85) + V((0, -.12, -.17)), .055, 'arm' + n); hose([a + V((0, .14, .16)), a.lerp(b, .5) + V((0, .16, .24)), b + V((s * .12, .1, .22)), b.lerp(c, .7) + V((s * .14, 0, .14))], .042, 'arm' + n)
        d = (c - b).normalized(); _, u, w = frame(d); lathe([(0, -.10), (.17, -.10), (.21, -.02), (.21, .12), (.14, .18), (0, .18)], dark(), 'claw' + n, c + d * .06, turnto(d), 32); ring_of(c + d * .20, d, .15, 8, .02, 'claw' + n); lathe([(.11, 0), (0, .05)], glow(HEAT, 20), 'claw' + n, c + d * .245, turnto(d), 20)
        for i in range(5):
            g = 2 * math.pi * i / 5 + .3; e = u * math.cos(g) + w * math.sin(g); f = u * -math.sin(g) + w * math.cos(g)
            for q in (-.032, .032):
                talon([c + d * .14 + e * .15 + f * q, c + d * .30 + e * .34 + f * q, c + d * .56 + e * .36 + f * q, c + d * .80 + e * .16 + f * q * .4], .032, 'claw' + n, scab(gain=.8) if q > 0 else steel(gain=.6))
            hoop(c + d * .32 + e * .345, d, .066, dark(), 'claw' + n, .03, .014, 14)
        leg(P, 'leg1' + n, (s * .54, -.38, 1.02), (s * 1.12, -.80, 1.10), (s * 1.20, -.92, .24), .19, .28, coat(gain=.8), size=1.25, yaw=s * 16); leg(P, 'leg2' + n, (s * .54, .42, 1.02), (s * 1.12, .86, 1.12), (s * 1.20, .98, .24), .19, .28, coat(gain=.8), size=1.25, yaw=s * 26)
    P.mark('weak1', 'head', (0, -.95, 1.46), .30); P.mark('weak2', 'crown', (0, 0, 3.02), .30); P.mark('muzzle', 'head', (0, -1.15, 1.46)); P.mark('fire1', 'head', (0, -.86, 1.46), .2)
