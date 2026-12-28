"""Erebus, the Charge Gardens: twenty shield towers go dark, and somebody leaves a mark."""
from props import *

DARK = dict(night=True, horizon='#5b4436', zenith='#131722', clouds=0.5, cloud_color='#3a3230', sun=(118, 9), sun_power=0.7, sun_color='#c9b6a4', sun_size=2)
LOOK = dict(dirt=0.6, dust='#8a6844', dust_amt=0.8, gain=1.15)


def base(K, ev=0.9):
    k = K('erebus', LOOK); k.sky(**DARK); k.exposure(ev)
    stone = k.mat('sandstone', '#8a6246', 0.92, pack='lodestone/face', tile=5.0, look=dict(dirt=0.4, dust='#a27a52', dust_amt=0.5), tint='#c89a72')
    for o in k.world_objs:
        if o.type != 'MESH': continue
        if any(n in o.name for n in ('butte', 'hoodoos', 'arch-', 'spire', 'outcrop', 'boulders', 'erebus-vista')):
            for i in range(len(o.data.materials)): o.data.materials[i] = stone
        else:
            # The power path is cut: nothing the world draws as lit is lit.
            for m in o.data.materials:
                b = m and k._bsdf(m)
                if b:
                    for l in list(b.inputs['Emission Strength'].links) + list(b.inputs['Emission Color'].links): m.node_tree.links.remove(l)
                    b.inputs['Emission Strength'].default_value = 0
    k.fog(0.0028, '#b08a68', (0, 2, 0), (420, 40, 420), aniso=0.55, patchy=0.5)
    return k


def towers(k, power=1500):
    """The ring's emitters: a glowing head and a pool of light on every tower. Returns one set(amount) per tower."""
    out = []
    for i in range(20):
        a = 0.16 + i * math.pi / 10; x, z = 44 * math.sin(a), 44 * math.cos(a)
        m = k.mat(f'emitter{i}', '#171310', 0.4, emit='#f4f0ff', power=26); y = k.ground_at(x, z, 30)
        k.lathe((x, y + 0.2, z), [(0, 0), (0.30, 0.06), (0.36, 0.3), (0.30, 0.55), (0, 0.62)], m, seg=24)
        L = k.lamp((x, y + 1.2, z), power, '#ffeeda', 0.4); em = m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
        def set_(q, em=em, L=L): em.default_value = 26 * q; L.data.energy = power * q
        set_.pos = (x, y, z); out.append(set_)
    return out


def dark_ring(K, dur):
    """Twenty lights round the crater, and the dark walking round the ring from one to the next."""
    k = base(K, 1.9); T = towers(k, 1700)
    k.falling('dust', 900, ((-20, 6, 48), (44, 26, 84)), (3.0, 0.6), 1.0, 0.014, '#caa27c')
    def update(t):
        for i, s in enumerate(T):
            u = t - (0.7 + 0.19 * ((i + 9) % 20)); s(1.0 if u < 0 else (0.5 if 0.05 < u < 0.09 or 0.16 < u < 0.2 else 0.0))
        k.exposure(lerp(1.9, 2.8, ease(t, 2.4, 4.6)))    # the eye getting used to the dark, so the ring can still be made out
        k.shoot([14 - 0.4 * t, 25 + 0.1 * t, 84 - 0.8 * t], [0, 2, 2], 26, hand=0.08, t=t)
    return k, update


def caught(K, dur):
    """The lander's searchlight sweeps the sand and finds a hooded figure walking away from a dead tower."""
    k = base(K, 1.5); L = k.craft('LANDER'); burn = jets(k, L)
    f = k.person('hand-m110', cloak=True)
    S = k.spot((0, 14, 0), (0, 0, 0), 26000, 17, '#fff1d6', 0.15); B = beam(k, 34, 0.25, 4.2, '#fff0d0', 1.1)
    _, am = k.plume((2, 0, 12), 5, 4, 0.12, '#b08a68', rise=1.2, spread=2.4)
    k.falling('dust', 1400, ((6, 0, 30), (34, 9, 58)), (3.4, 0.3), 1.0, 0.012, '#caa27c')
    P0, yaw = (20.5, 41.0), 98
    def update(t):
        X, Y, Z = 10.5 - 0.4 * t, 11.6 + 0.2 * wob(t, 1), 22.5
        k.place(L, (X, Y, Z), 40, 4 + wob(t, 2), 2 * wob(t, 3)); burn(0.7, t); am(0.8)
        go = 1.15 * min(t, 2.5); a = math.radians(yaw); x, z = P0[0] + go * math.sin(a), P0[1] + go * math.cos(a); y = k.ground_at(x, z, 30, 'ground')
        turn = ease(t, 2.5, 3.0) * (1 - 0)
        f.pose((x, y, z), yaw + 118 * turn, 'walk' if t < 2.5 else 'idle', t)
        s = 1 - ease(t, 0.6, 2.3); aim = (x - 7.5 * s, y + 0.6, z - 4.5 * s)
        src = (X + 0.8, Y - 0.2, Z + 1.8); k.aim(S, src, aim)
        d = np.array(aim) - np.array(src); n = float(np.linalg.norm(d)); B.location = G(src); B.rotation_mode = 'QUATERNION'; B.rotation_quaternion = Vector(G(d)).to_track_quat('-Y', 'Z'); B.scale = (1, n / 34, 1)
        cy = k_cy
        k.shoot([28.6 - 0.15 * t, cy + 1.35, 47.2 - 0.1 * t], [18.2, cy + 3.0, 34], 27, focus=(22.5, 1, 41), fstop=3.5, hand=0.025, t=t)
    k_cy = k.ground_at(28.6, 47.2, 30, 'ground')
    return k, update


def triangle(k, p, yaw=0, s=0.055, m=None):
    """The Fifth Guild's stamp: a heavy steel die with a triangle inside a triangle cut in its face."""
    m = m or k.mat('stamp', '#6f6b64', 0.32, 0.95, pack='kettle/metal', tile=0.09, look=dict(dirt=0.45)); d = k.mat('stampcut', '#1b1714', 0.8, 0.4); e = empty(k, p, yaw)
    k.lathe((0, 0, 0), [(0, 0), (s * 1.25, 0), (s * 1.3, 0.004), (s * 1.3, 0.020), (s * 1.24, 0.025), (0, 0.025)], m, seg=60, parent=e)
    for r, y in ((s * 1.02, 0.0262), (s * 0.60, 0.0264)):
        q = [(r * math.sin(i * 2.0944), r * math.cos(i * 2.0944)) for i in range(3)]
        for i in range(3):
            a, b = q[i], q[(i + 1) % 3]; n = math.dist(a, b); k.box(((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2), (0.0052, 0.0022, n + 0.004), d, yaw=math.degrees(math.atan2(b[0] - a[0], b[1] - a[1])), bevel=0.0004, parent=e)
    return e


def stamp(K, dur):
    """In the sand by the tower: a steel stamp with a triangle on it. A survey hand kneels and lifts it."""
    k = base(K, 2.1); X, Z = 9.5, 40.0; y = max(k.ground_at(X + a, Z + b, 30, 'ground') for a in (-.8, 0, .8) for b in (-.8, 0, .8, 1.2)) + 0.02
    sand = k.mat('sand', '#8a6844', 0.95, pack='tallow/grain', tile=0.35, tint='#b58a60', look=dict(dirt=0.1))
    k.mesh('patch', *ripple(2.4, 130), sand, smooth=True).location = G((X, y + 0.015, Z)); k.scatter((X, y, Z), 1.6, 520, sand, (0.002, 0.012), 3, top=y + 1, hole=0.08)
    e = triangle(k, (X, y + 0.014, Z), 24); a = k.person('town-m007'); lantern(k, (X - 0.55, y + 0.03, Z - 0.40), 9, '#ffd2a0')
    k.spot((X + 1.4, y + 2.6, Z + 1.0), (X, y, Z), 70, 40, '#dfe8fa', 0.12); k.area((X + 1.5, y + 1.7, Z + 1.7), (X, y + 1.0, Z - 0.8), 16, (0.9, 0.9), '#ffe2c0')
    k.falling('dust', 380, ((X - 1.2, y, Z - 1), (X + 1.2, y + 1.2, Z + 1.2)), (0.7, 0.08), 0.6, 0.0022, '#e0c09c')
    disc = (X, y + 0.014, Z); P0 = [X + 0.02, y + 0.02, Z - 0.80]; T0 = 2.2
    def body(t, arm, p):
        u = ease(t, 0.3, 1.9); up = ease(t, T0 + 0.3, 4.0); go = ease(t, 0.9, T0) * (1 - ease(t, T0 + 0.1, 3.8)); bd, dr = kneel(1, 0.25); bd = {q: tuple(c * (0.25 + 0.75 * u) for c in v) for q, v in bd.items()}; dr *= 0.25 + 0.75 * u; hold = up
        bd['Spine'] = (lerp(18, arm[0], go), 0, 0); bd['R UpperArm'] = (lerp(lerp(-20, -42, hold), arm[1], go), 0, arm[2] * go); bd['R Forearm'] = (lerp(lerp(-40, -78, hold), arm[3], go), 0, 0); bd['Neck'] = (lerp(14, -18, go), 0, 0); tip = arm[4] * go; bd['Pelvis'] = (tip, 0, 0); bd['L Thigh'] = (bd['L Thigh'][0] - tip, 0, 0); bd['R Thigh'] = (bd['R Thigh'][0] - tip, 0, 0)
        a.pose(p, 4, 'idle', t, bend=bd, drop=dr); return (np.array(a.at('R Finger1')) + np.array(a.at('R Finger3')) + np.array(a.at('R Finger0'))) / 3
    # The arm that puts the hand on the stamp at T0, found by trying angles and keeping what brings it nearer.
    want = np.array(disc) + (0, 0.03, 0); arm = [40.0, -62.0, 0.0, -20.0, 10.0]; best = np.linalg.norm(body(T0, arm, P0) - want)
    for step in (16, 8, 4, 2, 1):
        for _ in range(8):
            was = best
            for q in range(5):
                for d in (-step, step):
                    c = list(arm); c[q] += d
                    if not (20 <= c[0] <= 62 and 0 <= c[4] <= 58 and -130 <= c[1] <= -10 and -25 <= c[2] <= 25 and -80 <= c[3] <= 0): continue
                    e_ = np.linalg.norm(body(T0, c, P0) - want)
                    if e_ < best: best, arm = e_, c
            if best == was: break
    off = want - body(T0, arm, P0); P0 = [P0[0] + float(off[0]), P0[1], P0[2] + float(off[2])]; grip = np.array(disc) - body(T0, arm, P0)
    def update(t):
        h = body(t, arm, P0); up = ease(t, T0, 3.8); k.place(e, disc if t < T0 else [float(c) for c in h + grip * (1 - up) + np.array((0.0, 0.035, 0.045)) * up], 24 + 30 * up, 58 * up, 4)
        k.shoot([X + 0.62 - 0.03 * t, y + 0.46 + 0.02 * t, Z + 1.30], [X - 0.02, y + 0.62 + 0.06 * up, Z - 0.35], 21, focus=lerp(1.55, 1.42, up), fstop=2.6, hand=0.004, t=t)
    return k, update


def ripple(r, n=90):
    from mathutils import noise
    v, f = [], []
    for i in range(n + 1):
        for j in range(n + 1):
            x, z = (i / n * 2 - 1) * r, (j / n * 2 - 1) * r; d = math.hypot(x, z) / r
            h = 0.010 * math.sin(x * 34 + 2.4 * noise.noise(Vector((x * 2, z * 2, 0))) + z * 9) + 0.012 * noise.noise(Vector((x * 5, z * 5, 3)))
            v.append((x, h * clamp(1.4 - d) - 0.05 * max(0, d - 0.7), z))
    for i in range(n):
        for j in range(n): a = i * (n + 1) + j; f.append((a, a + 1, a + n + 2, a + n + 1))
    return v, f


def jumper(K, dur):
    """A jumper lead across the cut: sparks, the tower's emitter swells with light, and dies again."""
    k = base(K, 2.0); T = towers(k, 1300); [s(0) for s in T]
    s0 = T[0]; X, y0, Z = s0.pos; g = 1.35
    ux, uz = X / 44, Z / 44; px, pz = X + 1.9 * uz * 0 + 1.25 * ux, Z + 1.25 * uz; gy = k.ground_at(px + 0.9 * ux, pz + 0.9 * uz, 30, 'ground')
    box = k.mat('jbox', '#5d5648', 0.6, 0.6, pack='kettle/metal', tile=0.6, look=dict(dirt=0.8, dust='#8a6844', dust_amt=0.6)); cu = k.mat('copper', '#b8683a', 0.3, 1.0); rub = k.mat('rubber', '#161412', 0.6)
    yaw = math.degrees(math.atan2(ux, uz)); e = empty(k, (px, gy, pz), yaw)
    k.box((0, 0.62, 0), (0.62, 1.24, 0.30), box, parent=e); k.box((0, 0.84, 0.152), (0.48, 0.56, 0.01), rub, parent=e)
    for i in (-1, 1): k.cyl((i * 0.12, 0.84, 0.155), 0.028, 0.07, cu, parent=e, pitch=90)
    k.box((-0.46, 0.84, 0.30), (0.012, 0.58, 0.50), box, parent=e)
    def W(x, y, z): a = math.radians(yaw); return (px + x * math.cos(a) + z * math.sin(a), gy + y, pz - x * math.sin(a) + z * math.cos(a))
    k.tube([W(-0.12, 0.84, 0.20), W(-0.12, 0.74, 0.28), W(-0.05, 0.62, 0.32), W(0.03, 0.66, 0.31), W(0.09, 0.80, 0.27)], 0.013, k.mat('lead', '#8f2a1e', 0.5))
    a = k.person('crew-m103'); arc = bolt(k, W(0.09, 0.80, 0.26), W(0.12, 0.84, 0.21), 4, 0.003, 0.2, forks=1, power=300)
    fl = k.lamp(W(0.12, 0.84, 0.32), 0, '#cfe0ff', 0.03); k.sparks(W(0.12, 0.84, 0.26), 170, (0, 1.4, 0), 2.0, 0.8, '#ffc070', 80, 0.006, 0.9, 1.7, floor=gy)
    k.spot(W(2.6, 3.2, 2.6), W(0, 1.0, 0), 420, 36, '#c8d6f0', 0.4); lantern(k, W(0.62, 0.0, 0.42), 30)
    def update(t):
        on = 0.9 < t < 1.7; f = 0.5 + 0.5 * math.sin(t * 140); fl.data.energy = 130 * on * (0.4 + f); show(arc, on and f > 0.35)
        s0(ease(t, 1.1, 2.3) * (1 - ease(t, 2.7, 3.7)) * (1 + 0.12 * math.sin(t * 40) * (t > 2.3)))
        c = W(0.40, 0, 1.0); a.pose((c[0], gy, c[2]), yaw + 196, 'idle', t, bend={'Spine': (16, 0, 0), 'R UpperArm': (-48, 0, 8), 'R Forearm': (-34, 0, 0), 'L UpperArm': (-24, 0, 0), 'L Forearm': (-60, 0, 0), 'Neck': (8 - 34 * ease(t, 1.9, 2.6), 0, 0)})
        cam, to = W(-1.75 + 0.06 * t, 1.25, 2.35), W(0.12, 1.05 + 0.75 * ease(t, 1.5, 2.6), 0)
        k.shoot(cam, to, 26, focus=lerp(2.8, 3.4, ease(t, 1.5, 2.6)), fstop=2.8, hand=0.012, t=t)
    return k, update


SHOTS = [dark_ring, caught, stamp, jumper]
