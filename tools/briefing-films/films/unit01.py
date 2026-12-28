"""Tallow, the salt refinery: a lump of heavy metal in pure salt."""
from props import *

DAY = dict(sun=(212, 24), strength=0.10, sun_power=4.2, sun_color='#ffe9cf', clouds=0.38, cloud_color='#c9ccd0', haze=1.5)
LOOK = dict(dirt=0.7, dust='#d9d2c6', dust_amt=0.75)


def salt(k): return k.mat('salt', '#f1eee8', 0.42, look=dict(dirt=0.04))


def spade(k):
    e = empty(k); st = k.mat('spade', '#6d6a66', 0.35, 0.9, pack='kettle/metal', tile=0.5, look=dict(dirt=0.5)); wd = k.mat('haft', '#6a5238', 0.7, pack='lanternfall/timber', tile=0.6)
    k.cyl((0, 0.25, 0), 0.017, 1.0, wd, parent=e); k.cyl((-0.06, 1.24, 0), 0.015, 0.12, wd, roll=0, parent=e, pitch=0)
    k.box((0, 0.10, 0.02), (0.24, 0.34, 0.008), st, parent=e, pitch=-8)
    return e


def digging(K, dur):
    """Two hands at the salt heap; one stops, and a dark lump that should not be there lies in the white."""
    k = K('tallow', LOOK)
    k.sky(**dict(DAY, sun=(62, 27))); k.exposure(-0.35)
    k.fog(0.0022, '#e6e2da', (0, 0, 0), (300, 30, 300))
    s = salt(k)
    H = k.mesh('heap', *heap_mesh(2.6, 1.15, 4), s, smooth=True); g = k.ground_at(6, 34, 5, 'ground'); k.place(H, (7, g, 30.6))
    k.scatter((6.2, g, 33.4), 3.2, 420, s, (0.008, 0.06), 3, rough=0.25)
    bismuth(k, (5.95, g + 0.07, 33.7), 0.055, 2)
    a, b = k.person('yard-m106'), k.person('crew-m103')
    sp = spade(k)
    def update(t):
        u = ease(t, 0.2, 1.4) - ease(t, 1.5, 2.2)
        a.pose((4.55, g, 31.2), 80, 'idle', t, bend={'Spine': (22 + 16 * u, 0, 0), 'R UpperArm': (-46 + 12 * u, 0, -8), 'L UpperArm': (-34 + 10 * u, 0, 10), 'R Forearm': (-52, 0, 0), 'L Forearm': (-40, 0, 0)})
        h = a.at('R Hand')
        k.place(sp, (h[0] - 0.33, h[1] - 0.86, h[2] + 0.02), 90, 22 + 8 * u, 0)
        dn = ease(t, 0.3, 1.6); bend, drop = kneel(dn, 0.9 * ease(t, 1.2, 2.4))
        b.pose((6.75, g, 33.4), 318, 'idle', t, bend=bend, drop=drop)
        k.shoot([5.15 - 0.03 * t, g + 0.36 + 0.01 * t, 35.75 - 0.05 * t], [6.05, g + 0.62, 32.6], 30, focus=lerp(3.4, 2.15, ease(t, 2.0, 3.0)), fstop=2.0, hand=0.006, t=t)
    return k, update


def heap_mesh(r, h, seed, n=70):
    """A heap at its angle of rest, slumped and pocked."""
    from mathutils import noise
    v, f = [], []
    for i in range(n + 1):
        for j in range(n + 1):
            x, z = (i / n * 2 - 1) * r * 1.25, (j / n * 2 - 1) * r * 1.25
            d = math.hypot(x, z) / r
            q = noise.noise(Vector((x * 0.9 + seed, z * 0.9, 0))) * 0.3 + noise.noise(Vector((x * 3 + seed, z * 3, 5))) * 0.08 + noise.noise(Vector((x * 11, z * 11, seed))) * 0.03
            v.append((x, max(-0.04, h * (1 - d) + q * h * (1 if d < 1.05 else 0) * min(1, 2 - d)) if d < 1.25 else -0.04, z))
    for i in range(n):
        for j in range(n):
            a = i * (n + 1) + j
            f.append((a, a + 1, a + n + 2, a + n + 1))
    return v, f


def glide(K, dur):
    """Low over the salt flat toward the refinery, the lander's own shadow running ahead."""
    k = K('tallow', LOOK)
    k.sky(**dict(DAY, sun=(200, 19))); k.exposure(-0.3)
    k.fog(0.0026, '#e6e2da', (0, 0, 0), (420, 36, 420))
    L = k.craft('LANDER'); burn = jets(k, L)
    k.plume((-28, 24, -66), 1.6, 26, 0.09, '#d8d4cc', rise=2.6, spread=2.2, lean=(14, 4))
    k.plume((31, 16, -60), 1.3, 20, 0.09, '#d8d4cc', rise=2.6, spread=2.2, lean=(12, 4))
    _, amt = k.plume((0, 0.1, 40), 4.5, 3.4, 0.10, '#e6e0d4', rise=0.8, spread=2.2, churn=1.0)
    d = _
    def update(t):
        z = 104 - 8.2 * t; x = 16 - 1.5 * t; y = 9.5 - 0.75 * t
        k.place(L, (x, y, z), 184, 5 + wob(t, 2), 3 * wob(t * 0.7, 3)); burn(0.5, t)
        d.location = G((x, 0.1, z + 4)); amt(0.6)
        k.shoot([x - 6.5, y + 1.0, z + 17.5], [x - 1.5, y - 1.1, z - 12], 30, hand=0.06, t=t)
    return k, update


def rush(K, dur):
    """Word is out: hands come running across the yard to a man holding the lump up to the light."""
    k = K('tallow', LOOK)
    k.sky(**dict(DAY, sun=(58, 30))); k.exposure(-0.3)
    k.fog(0.0024, '#e6e2da', (0, 0, 0), (300, 30, 300))
    m = k.person('town-m007')
    who = [k.person(n) for n in ('crew-m102', 'crew-f101', 'crew-m107', 'yard-m106', 'crew-m111')]
    lump = bismuth(k, (0, 0, 0), 0.05, 4)
    g = k.ground_at(3, 28.6, 5, 'ground'); k.scatter((3, g, 29), 6, 260, salt(k), (0.01, 0.07), 8, rough=0.25)
    at = [(5.6, 24.4, 14), (1.2, 22.2, 24), (3.1, 20.4, 2), (-1.6, 24.0, 52), (8.2, 23.0, -4)]
    def update(t):
        up = ease(t, 0.1, 0.9)
        m.pose((3.0, g, 28.6), 28, 'idle', t, bend={'R UpperArm': (-118 * up, 0, -14), 'R Forearm': (-26 * up, 0, 0), 'Neck': (-16 * up, 0, 0)})
        h = m.at('R Finger2'); k.place(lump, (h[0], h[1] + 0.03, h[2]), 40 * t, 12)
        for i, (p, (x, z, y)) in enumerate(zip(who, at)):
            go = min(t, 2.6 + 0.25 * i) * 1.25; a = math.radians(y)
            X, Z = x + math.sin(a) * go, z + math.cos(a) * go
            p.pose((X, g, Z), y, 'walk' if t < 2.6 + 0.25 * i else 'talk', t * 1.3 + i)
        k.shoot([4.9 - 0.12 * t, g + 1.42, 32.5 - 0.12 * t], [3.0, g + 1.66, 28.4], 38, focus=lerp(4.3, 3.7, ease(t, 0, 3)), fstop=2.2, hand=0.012, t=t)
    return k, update


def crystal(K, dur):
    """The lump on the salt, close: stepped metal crystals under an oxide skin."""
    k = K('tallow', LOOK)
    k.sky(**dict(DAY, sun=(70, 26))); k.exposure(-0.35)
    s = salt(k)
    bed = k.mesh('bed', *heap_mesh(1.1, 0.10, 9, 110), s, smooth=True); k.place(bed, (12, 0.03, 40))
    k.scatter((12, 0.1, 40), 0.5, 1500, s, (0.0016, 0.010), 11, top=2, rough=0.2, flat=0.9)
    y = k.ground_at(12, 40, 2)
    b = bismuth(k, (12, y + 0.014, 40), 0.034, 6)
    k.area((12.6, y + 0.9, 39.4), (12, y, 40), 5, (0.5, 0.5), '#dfe8f4')
    def update(t):
        a = math.radians(28 + 5.5 * t)
        k.shoot([12 + 0.36 * math.sin(a), y + 0.15 - 0.004 * t, 40 + 0.36 * math.cos(a)], [12, y + 0.026, 40], 62, focus=(12 + 0.02 * math.sin(a), y + 0.04, 40 + 0.02 * math.cos(a)), fstop=5.0, hand=0.0007, t=t)
    return k, update


SHOTS = [digging, glide, rush, crystal]
