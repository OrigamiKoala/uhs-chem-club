"""Teeter, the salt terraces: ponds that look dead still, and the pumps working underneath them."""
from props import *

SUN = dict(sun=(232, 32), strength=0.115, sun_power=3.8, sun_color='#fff0d8', clouds=0.42, cloud_color='#d6d8da', haze=1.6)
LOOK = dict(dirt=0.55, gain=1.05)


def base(K, ev=-0.1, haze=True):
    k = K('teeter', LOOK); k.sky(**SUN); k.exposure(ev)
    if haze: k.fog(0.0015, '#dfe2e2', (0, 0, 0), (460, 60, 460))
    return k


def brine(k): k.solid('tt:panWater'); k.calm('tt:panWater', rough=0.16)


def terraces(K, dur):
    """Morning over the salt terraces. Every pond is a mirror; nothing moves but the mills and one raker."""
    k = base(K); brine(k); k.calm('tt:coat-worn', 'tt:coat-plain', rough=0.75, relief=0.3)    # thin rails in full sun, a hundred metres off
    a = k.person('yard-m106'); b = k.person('town-f004'); ga = k.ground_at(57.0, 6, 26); gb = k.ground_at(57.5, 12, 26)
    rk = k.mat('rake', '#7a6448', 0.7, pack='teeter/timber', tile=0.5); pole = k.cyl((0, 0, 0), 0.016, 1.9, rk, seg=8)
    def update(t):
        s = math.sin(t * 1.7); a.pose((57.0, ga, 6), 262, 'idle', t, bend={'Spine': (18 + 5 * s, 0, 0), 'R UpperArm': (-52 - 14 * s, 0, 0), 'L UpperArm': (-38 - 14 * s, 0, 0), 'R Forearm': (-34, 0, 0), 'L Forearm': (-46, 0, 0)})
        h = a.at('R Hand'); f = (h[0] - 1.25 - 0.2 * s, ga + 0.02, h[2]); d = np.array(h) + (np.array(h) - f) * 0.25 - f
        pole.location = G(f); pole.rotation_mode = 'QUATERNION'; pole.rotation_quaternion = Vector(G(d)).to_track_quat('Z', 'Y')
        b.pose((57.5, gb, 12), 262, 'look', t)
        k.shoot([72 - 0.8 * t, 31.5 - 0.15 * t, -8 + 0.1 * t], [8, 9.5, 31], 28, hand=0.05, t=t)
    return k, update


def above(K, dur):
    """Straight down from the lander: grids of still water, and the lander's shadow sliding across them."""
    k = base(K, -0.15); brine(k); L = k.craft('LANDER'); burn = jets(k, L)
    a = k.person('town-m009'); xs = np.arange(-1, 9, 0.25); hs = np.convolve(np.pad([max(k.ground_at(x + e, 9, 11.6) for e in (-0.3, 0, 0.3)) for x in xs], 1, 'edge'), np.ones(3) / 3, 'valid'); g = k.ground_at(8, 9, 14)
    def update(t):
        x, z = 6 - 1.6 * t, 4 - 0.4 * t
        k.place(L, (x + 19 - 1.2 * t, 46, z + 23 - 0.7 * t), 250, 0, 2 * wob(t, 1)); burn(0.4, t)
        a.pose((8 - 1.1 * t, float(np.interp(8 - 1.1 * t, xs, hs)), 9), 270, 'walk', t)
        k.shoot([x + 1.4, 58 - 1.6 * t, z + 2.2], [x, 6, z], 32, hand=0.05, t=t, roll=8 + 1.2 * t)
    return k, update


def pulse(K, dur):
    """A palm flat on the pond wall. The water shivers in rings, again and again, to one slow beat from below."""
    k = base(K, -0.05); X, Z = 74.0, 27.0; gy = k.ground_at(X, Z, 32)
    st = k.mat('pondwall', '#a59c8c', 0.85, pack='teeter/wall', tile=1.3, look=dict(dirt=0.6), tint='#ded4c2'); cap = k.mat('pondcap', '#b4ab9a', 0.8, pack='teeter/flags', tile=0.9, look=dict(dirt=0.5), tint='#e2d9c8'); cr = k.mat('crust', '#f0ede6', 0.6, look=dict(dirt=0.05))
    W, D, H = 5.2, 4.0, 0.62
    for x, z, w, d in ((0, D / 2, W + 0.8, 0.4), (0, -D / 2, W + 0.8, 0.4), (W / 2 + 0.2, 0, 0.4, D - 0.4), (-W / 2 - 0.2, 0, 0.4, D - 0.4)): k.box((X + x, gy + H / 2, Z + z), (w, H, d), st, bevel=0.02); k.box((X + x, gy + H + 0.04, Z + z), (w + 0.06, 0.08, d + 0.06), cap, bevel=0.015)
    for z, s in ((D / 2 - 0.2, -1), (-D / 2 + 0.2, 1)): k.mesh('crust', *shelf(W, 0.16, 5 + s), cr, smooth=True).location = G((X, gy + H - 0.14, Z + z + s * 0.02))
    def rings(x, z, t):
        r = np.hypot(x - 0.4, z + 0.3); y = np.zeros_like(x)
        for i in range(-2, 8):
            u = t - 0.35 - i * 0.92; w = 1.45 * u
            if u > 0: y += 0.0105 * math.exp(-u * 0.75) * np.sin((r - w) * 21) * np.exp(-((r - w) / 0.24) ** 2)
        return y + 0.0007 * np.sin(x * 9 + t) * np.sin(z * 11 - t * 1.3)
    pool(k, (X, gy + H - 0.13, Z), (W, D - 0.36), rings, '#1c2b2a', 0.03, 190)
    a = k.person('town-m007')
    k.scatter((X, gy, Z - 3.2), 2.0, 160, cr, (0.004, 0.025), 5, top=gy + 1)
    def update(t):
        bd, dr = kneel(1, 0.0); bd['R UpperArm'] = (-46, 0, 8); bd['R Forearm'] = (-24, 0, 0); bd['L UpperArm'] = (-22, 0, 6); bd['L Forearm'] = (-52, 0, 0); bd['Neck'] = (20, 0, 0)
        a.pose((X + 0.35, gy, Z - D / 2 - 0.80), 8, 'idle', t, bend=bd, drop=dr)
        k.shoot([X - 0.85 + 0.06 * t, gy + 1.10 - 0.02 * t, Z + 2.25 - 0.06 * t], [X + 0.12, gy + 0.80, Z - 1.6], 31, focus=lerp(4.35, 3.6, ease(t, 2.6, 3.8)), fstop=2.8, hand=0.006, t=t)
    return k, update


def shelf(w, d, seed, n=90, m=8):
    """The rim of salt a pond grows along its wall."""
    from mathutils import noise
    v, f = [], []
    for i in range(n + 1):
        for j in range(m + 1):
            x, z = (i / n - 0.5) * w, (j / m - 0.5) * 2 * d
            q = 0.5 + noise.noise(Vector((x * 3, z * 3, seed))) + 0.4 * noise.noise(Vector((x * 11, z * 11, seed)))
            v.append((x, 0.035 * q * (1 - (abs(z) / d) ** 2) - 0.012, z))
    for i in range(n):
        for j in range(m): a = i * (m + 1) + j; f.append((a, a + 1, a + m + 2, a + m + 1))
    return v, f


def window(K, dur):
    """Behind a grimy window in the terrace wall, the pumps are running."""
    k = base(K, 0.0, haze=False); k.sky(**dict(SUN, strength=0.09, sun_power=1.6)); k.exposure(0.3); k.fine(14); X, Z = 74.0, 27.0; gy = k.ground_at(X, Z, 32)
    st = k.mat('roomwall', '#8d8474', 0.85, pack='teeter/wall', tile=1.3, look=dict(dirt=0.8), tint='#cbbfa9'); fr = k.mat('sash', '#3d3a30', 0.6, pack='teeter/timber', tile=0.5, look=dict(dirt=0.8), tint='#77705e')
    w, h, y0 = 1.7, 1.15, 1.0
    for x, y, a, b in ((-w / 2 - 1.5, 1.75, 3.0, 3.5), (w / 2 + 1.5, 1.75, 3.0, 3.5), (0, y0 / 2, w, y0), (0, y0 + h + 0.68, w, 1.36)): k.box((X + x, gy + y, Z), (a, b, 0.42), st, bevel=0.01)
    k.box((X, gy + y0 - 0.03, Z + 0.26), (w + 0.24, 0.07, 0.2), st)
    for x in (-w / 2, -w / 6, w / 6, w / 2): k.box((X + x, gy + y0 + h / 2, Z + 0.12), (0.05, h, 0.05), fr, bevel=0.004)
    for y in (0, h / 2, h): k.box((X, gy + y0 + y, Z + 0.12), (w, 0.05, 0.05), fr, bevel=0.004)
    # The pane: soot and salt, thickest in the corners, with one patch rubbed clear by the hand.
    m, N, L, noise, maths, smooth = shader('grime'); geo = N.new('ShaderNodeNewGeometry'); tr = N.new('ShaderNodeBsdfTransparent'); d = N.new('ShaderNodeBsdfPrincipled'); d.inputs['Base Color'].default_value = (0.16, 0.14, 0.11, 1); d.inputs['Roughness'].default_value = 0.6
    df = N.new('ShaderNodeVectorMath'); df.operation = 'DISTANCE'; L.new(geo.outputs['Position'], df.inputs[0]); wipe = (X + 0.12, gy + y0 + 0.62, Z + 0.12); df.inputs[1].default_value = G(wipe)
    dirt = smooth(noise(geo.outputs['Position'], 5, 10), 0.30, 0.72, 0.30, 0.92); rub = maths('ADD', df.outputs['Value'], maths('MULTIPLY', noise(geo.outputs['Position'], 14, 5), 0.10))
    rad = N.new('ShaderNodeValue'); gate = N.new('ShaderNodeMath'); gate.operation = 'SUBTRACT'; L.new(rub, gate.inputs[0]); L.new(rad.outputs[0], gate.inputs[1]); a_ = maths('MULTIPLY', dirt, smooth(gate.outputs[0], -0.03, 0.05, 0.10, 1))
    mx = N.new('ShaderNodeMixShader'); L.new(a_, mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(d.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N['Material Output'].inputs[0])
    gl = k.mesh('pane', [(X - w / 2, gy + y0, Z + 0.12), (X + w / 2, gy + y0, Z + 0.12), (X + w / 2, gy + y0 + h, Z + 0.12), (X - w / 2, gy + y0 + h, Z + 0.12)], [(0, 1, 2, 3)], m, tile_uv=False); gl.visible_shadow = False
    # Inside: a dark room, lamps, two flywheels and their pump rods.
    dk = k.mat('inwall', '#4a443a', 0.9, pack='teeter/brick', tile=1.2, look=dict(dirt=0.9), tint='#8a7f70'); k.box((X, gy + 1.7, Z - 4.4), (7.5, 3.6, 0.3), dk); k.box((X, gy + 3.5, Z - 2.3), (7.5, 0.2, 4.6), dk); k.box((X, gy + 0.02, Z - 2.3), (7.5, 0.06, 4.4), dk); [k.box((X + s * 3.7, gy + 1.7, Z - 2.3), (0.3, 3.6, 4.4), dk) for s in (-1, 1)]
    ir = k.mat('pumpiron', '#2f3b38', 0.42, 0.6, pack='kettle/metal', tile=0.8, look=dict(dirt=0.5, wet=0.4), tint='#6f8a84'); br = k.mat('rodsteel', '#b7b2a6', 0.22, 1.0)
    P = []
    for i, (x, z, r) in enumerate(((-0.75, -2.1, 0.78), (1.05, -2.9, 0.78))):
        e = empty(k); k.lathe((0, 0, 0), [(r - 0.10, -0.07), (r, -0.07), (r, 0.07), (r - 0.10, 0.07), (r - 0.10, -0.07)], ir, seg=64, pitch=90, parent=e); k.lathe((0, 0, 0), [(0, -0.12), (0.13, -0.12), (0.13, 0.12), (0, 0.12)], ir, seg=24, pitch=90, parent=e)
        for j in range(6): q = j * math.pi / 3; k.box((math.sin(q) * r / 2, math.cos(q) * r / 2, 0), (0.06, r - 0.1, 0.05), ir, roll=0, parent=e).rotation_euler = (0, q, 0)
        k.cyl((0.0, 0.42, 0.10), 0.05, 0.16, br, pitch=90, parent=e)
        rod = k.box((0, 0, 0), (0.07, 1.0, 0.04), br); pist = k.cyl((0, 0, 0), 0.055, 0.9, br); k.cyl((X + x, gy + 0.05, Z + z + 0.18), 0.20, 0.52, ir); k.box((X + x, gy + 0.65, Z + z - 0.25), (0.22, 1.25, 0.2), ir)
        P.append((e, rod, pist, x, z, i * 2.4))
    k.lamp((X - 0.1, gy + 2.7, Z - 1.6), 150, '#ffc98a', 0.10); k.lamp((X + 1.8, gy + 2.5, Z - 3.4), 90, '#ffc98a', 0.10)
    j, am = k.plume((X + 0.3, gy + 0.3, Z - 3.2), 0.6, 2.6, 0.5, '#e8dccb', rise=0.9, spread=1.4, amb=0.12)
    a = k.person('town-m007')
    def update(t):
        for e, rod, pist, x, z, ph in P:
            q = t * 3.6 + ph; k.place(e, (X + x, gy + 1.28, Z + z)); e.rotation_euler = (0, q, 0)
            c = (X + x + 0.42 * math.sin(q), gy + 1.28 + 0.42 * math.cos(q), Z + z + 0.18); py = c[1] - math.sqrt(max(0.01, 0.62 ** 2 - (0.42 * math.sin(q)) ** 2)); b = (X + x, py, Z + z + 0.18)
            rod.location = G([(u + v) / 2 for u, v in zip(c, b)]); rod.scale = (1, 1, 0.62); rod.rotation_euler = (0, math.atan2(c[0] - b[0], c[1] - b[1]), 0); k.place(pist, (b[0], py - 0.9, b[2]))
        rad.outputs[0].default_value = 0.02 + 0.34 * ease(t, 0.5, 2.1); s = ease(t, 0.2, 0.6) * (1 - ease(t, 2.2, 3.0)); r = 0.12 * s
        a.pose((X - 0.62, gy, Z + 0.84), 158, 'idle', t, bend={'L UpperArm': (-84 * s, 0, 6 + 9 * math.sin(t * 5) * s), 'L Forearm': (-18 * s, 0, 0), 'Neck': (6, 0, 0)})
        k.shoot([X + 0.95 - 0.07 * t, gy + 1.66, Z + 2.35 - 0.16 * t], [X - 0.10, gy + 1.56, Z - 0.4], 28, focus=lerp(2.2, 3.7, ease(t, 1.8, 2.8)), fstop=2.6, hand=0.007, t=t)
    return k, update


SHOTS = [terraces, above, pulse, window]
