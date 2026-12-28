"""Ligar, the basalt quarry: a blast, trapped miners, and a rock face cut as smooth as glass."""
from props import *

DAY = dict(sun=(236, 34), strength=0.12, sun_power=3.6, sun_color='#fff1dc', clouds=0.5, cloud_color='#cdd0d4', haze=2.0)
LOOK = dict(dirt=0.6, dust='#8d8478', dust_amt=0.45, gain=1.25)


def basalt(k): return k.mat('basalt', '#4a4844', 0.85, pack='ember/basalt', tile=1.3, look=dict(dirt=0.5, dust='#8d8478', dust_amt=0.5), tint='#a8a49e')


def base(K, look=None, haze=True):
    k = K('ligar', look or LOOK); k.sky(**DAY); k.exposure(0.25)
    if haze: k.fog(0.0026, '#d6cfc4', (0, 0, 0), (420, 40, 420))
    return k


def blast(K, dur):
    """The adit mouth blows out: a flash deep inside, then rock and a wall of dust."""
    k = base(K); rk = basalt(k)
    M = (56.5, 0.82, 0)
    fl = k.lamp((60, 2.6, 0), 0, '#ffc27a', 0.6)
    j, amt = k.plume((0, 0, 0), 2.6, 26, 0.34, '#e2d6c2', rise=11, spread=2.8, churn=1.6, soft=0.22, amb=0.34); j.rotation_mode = 'XYZ'; j.location = G((M[0] + 1, 2.6, 0)); j.rotation_euler = (0, math.radians(-82), 0)
    puff, am2 = k.plume((50, 0.5, 0), 6.5, 13, 0.20, '#e2d6c2', rise=2.6, spread=2.0, churn=1.2, soft=0.2, amb=0.30)
    r = np.random.default_rng(6); R = []
    for i in range(130):
        o = bpy.data.objects.new('chunk', k.rock_mesh(i % 7, 0.3, 2, 0.8)); o.data.materials.append(rk) if not o.data.materials else None; k.s.collection.objects.link(o)
        s = 0.05 + 0.32 * r.random() ** 3; R.append((o, s, -(6 + 17 * r.random()), 1.5 + 9 * r.random(), (r.random() - 0.5) * 9, 1.2 + r.random() * 2.4, (r.random() - 0.5) * 2.4, 700 * (r.random() - 0.5)))
    a, b = k.person('crew-m108'), k.person('crew-m103')
    T0 = 1.0
    def update(t):
        u = t - T0; on = max(0, u)
        fl.data.energy = 90000 * math.exp(-on * 7) if u >= 0 else 0
        amt(0 if u < 0 else ease(u, 0, 0.25) * (1.25 - 0.8 * ease(u, 1.2, 4))); am2(0 if u < 0.25 else ease(u, 0.25, 1.8))
        j.scale = (1, 1, max(0.05, 1 - math.exp(-on * 2.6)))
        for o, s, vx, vy, vz, y0, z0, sp in R:
            o.hide_render = u < 0.02
            gy = 0.75; y = y0 + vy * on - 4.9 * on * on; tt = on
            if y < gy: tt = (vy + math.sqrt(max(0, vy * vy + 19.6 * (y0 - gy)))) / 9.8; y = gy
            k.place(o, (M[0] + vx * tt, y, z0 + vz * tt), sp * tt, sp * tt * 0.7, 0, scale=s)
        g = ease(u, 0.08, 0.45); duck = {'Spine': (44 * g, 0, 0), 'Neck': (18 * g, 0, 0), 'R UpperArm': (-128 * g, 0, 0), 'L UpperArm': (-128 * g, 0, 0), 'R Forearm': (-88 * g, 0, 0), 'L Forearm': (-88 * g, 0, 0), 'L Thigh': (-42 * g, 0, 0), 'R Thigh': (-42 * g, 0, 0), 'L Calf': (72 * g, 0, 0), 'R Calf': (72 * g, 0, 0)}
        ga, gb = k_ga, k_gb
        a.pose((41.2, ga, 5.9), 112 + 120 * g, 'idle', t, bend=duck, drop=0.16 * g); b.pose((40.85, gb, 4.2), 96 + 150 * ease(u, 0.12, 0.6), 'idle', t + 2, bend=duck, drop=0.16 * g)
        k.shoot([36.2 + 0.05 * t, k_ga + 1.7, 9.0], [53.5, 3.0, -0.6], 30, focus=lerp(16, 7, ease(u, 0.5, 1.4)), fstop=4.0, hand=0.02 + 0.22 * math.exp(-on * 2.0) * (u > 0), t=t * (1 + 3 * (u > 0) * math.exp(-on)))
    k_ga, k_gb = k.ground_at(41.2, 5.9, 12), k.ground_at(40.85, 4.2, 12)
    return k, update


def winch(K, dur):
    """The lander hangs over the pit and lowers a survey hand on a cable toward the dust below."""
    k = base(K); L = k.craft('LANDER'); burn = jets(k, L)
    st = k.mat('cable', '#6a6862', 0.4, 0.9); red = k.mat('harness', '#b5521c', 0.7)
    a = k.person('town-m007'); c = k.cyl((0, 0, 0), 0.02, 1, st, seg=8); h = k.box((0, 0, 0), (0.12, 0.2, 0.10), red)
    k.plume((2, -4.9, -15), 5.0, 9, 0.35, '#b3a692', rise=1.4, spread=1.6, churn=1.1)
    w = k.person('crew-m107')
    gy = k.ground_at(4.5, -39.5, 30, 'ground'); k_w = k.ground_at(3.4, -36.2, 30)
    def update(t):
        X, Y, Z = 2.0 + 0.1 * wob(t * 0.5, 1), 15.5 + 0.15 * wob(t * 0.8, 2), -15.0
        k.place(L, (X, Y, Z), 118, 1.0 * wob(t, 3), 1.4 * wob(t, 4)); burn(0.9, t)
        y = 10.2 - 1.5 * t; sw = 0.22 * math.sin(t * 1.1)
        a.pose((X + sw, y - 0.95, Z + 0.1 * math.sin(t * 0.8)), 60 + 26 * math.sin(t * 0.5), 'idle', t, bend={'R UpperArm': (-160, 0, -10), 'L UpperArm': (-150, 0, 14), 'R Forearm': (-22, 0, 0), 'L Forearm': (-34, 0, 0), 'L Thigh': (-34, 0, 0), 'L Calf': (46, 0, 0), 'R Thigh': (-10, 0, 0), 'R Calf': (22, 0, 0), 'Neck': (18, 0, 0)})
        top, bot = (X, Y + 0.8, Z), a.at('Spine2', (0, 0.42, 0)); d = np.array(top) - np.array(bot); n = float(np.linalg.norm(d))
        c.location = G(bot); c.rotation_mode = 'QUATERNION'; c.rotation_quaternion = Vector(G(d)).to_track_quat('Z', 'Y'); c.scale = (1, 1, n); k.place(h, a.at('Spine2', (0, 0.1, 0.1)), 60)
        w.pose((3.4, k_w, -36.2), 322, 'look', t)
        k.shoot([6.6, gy + 2.2 + 0.06 * t, -43.2], [-6.4, 9.6 - 0.35 * t, -22], 23, focus=(-8, 5, -20), fstop=5.0, hand=0.03, t=t)
    return k, update


F0 = 0.82


def rubble(K, dur):
    """Inside the adit: crew work at the fall by lamplight while gas hisses out between the stones."""
    k = base(K, dict(LOOK, wet=0.35), haze=False); k.sky(**dict(DAY, strength=0.02, sun_power=0.3)); k.exposure(1.7); k.fine(14); k.spot((62.6, F0 + 3.6, 1.6), (68.4, F0 + 1.6, 0), 900, 44, '#ffe3c0', 0.5); rk = basalt(k)
    r = np.random.default_rng(9); F = 0.82
    for i in range(150):
        o = bpy.data.objects.new('fall', k.rock_mesh(i % 9, 0.26, 3, 0.8)); k.s.collection.objects.link(o)
        if not o.data.materials: o.data.materials.append(rk)
        d = r.random(); s = 0.16 + 0.42 * r.random() ** 1.6; hmax = 0.2 + 3.6 * d
        k.place(o, (68.0 + 2.6 * d + 0.3 * r.normal(), F + hmax * r.random() ** 0.5 * 0.95, (r.random() - 0.5) * 4.2), 360 * r.random(), 40 * r.random(), 40 * r.random(), scale=s)
    k.scatter((66.4, F, 0), 2.4, 160, rk, (0.02, 0.10), 5, top=F + 2.5)
    lantern(k, (66.9, F, 1.25), 260, '#ffc88c'); lantern(k, (65.0, F, -1.7), 150, '#ffc88c')
    G_ = []
    for i, (p, ang) in enumerate((((68.2, F + 1.05, -0.55), 74), ((68.35, F + 0.55, 0.75), 66))):
        j, am = k.plume((0, 0, 0), 0.13, 2.1, 1.1, '#e8eedf', rise=5, spread=2.6, churn=1.7, soft=0.30, amb=0.10); j.rotation_mode = 'XYZ'; j.location = G(p); j.rotation_euler = (math.radians(8 - 16 * i), math.radians(-ang), 0); G_.append(am)
    a, b, c = k.person('crew-m102', lamp=90), k.person('crew-f101', lamp=90), k.person('crew-m111')
    stone = bpy.data.objects.new('held', k.rock_mesh(3, 0.26, 3, 0.8)); k.s.collection.objects.link(stone); stone.data.materials.append(rk) if not stone.data.materials else None
    def update(t):
        for i, am in enumerate(G_): am(0.75 + 0.35 * wob(t * 3, i))
        bd, dr = kneel(1, 0.75 + 0.12 * math.sin(t * 2.2)); a.pose((67.1, F, 0.35), 84, 'idle', t, bend=bd, drop=dr)
        lift = ease(t, 0.4, 1.6); back = ease(t, 2.2, 3.6)
        b.pose((67.2 - 0.5 * back, F, -1.05), 84 - 70 * back, 'idle', t, bend={'Spine': (34 - 22 * lift, 0, 0), 'R UpperArm': (-40, 0, -4), 'L UpperArm': (-40, 0, 4), 'R Forearm': (-54, 0, 0), 'L Forearm': (-54, 0, 0)})
        h1, h2 = b.at('R Hand'), b.at('L Hand'); k.place(stone, [(x + y) / 2 for x, y in zip(h1, h2)], 20, scale=0.15)
        c.pose((64.9, F, 1.25), 102, 'look', t)
        k.shoot([63.1 + 0.07 * t, F + 1.34, 0.35], [68.2, F + 1.05, -0.1], 26, focus=(67.2, F + 1, 0), fstop=2.4, hand=0.012, t=t)
    return k, update


def mirror(K, dur):
    """The cut itself: metres of basalt sliced so flat that the survey hand sees their own face in it."""
    k = base(K, dict(LOOK, wet=0.1), haze=False); k.exposure(0.95); k.hide('barrel', 'drum'); rk = basalt(k)
    Y = -5.0; W = (-9.0, Y, -31.6)
    # A renderer that only reflects what is on screen cannot show a face looking away from us. So the polished stone is dark
    # glass, and behind it stand the same person, reversed, and a dim copy of the pit and sky.
    Z0 = W[2] + 0.4
    m, N, L, noise, maths, smooth = shader('polished'); geo = N.new('ShaderNodeNewGeometry')
    tr = N.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (0.50, 0.52, 0.55, 1); st = N.new('ShaderNodeBsdfPrincipled'); st.inputs['Base Color'].default_value = (0.012, 0.013, 0.015, 1); st.inputs['Roughness'].default_value = 0.35
    mx = N.new('ShaderNodeMixShader'); L.new(smooth(noise(geo.outputs['Position'], 7, 12), 0.40, 0.72, 0.26, 0.72), mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(st.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N['Material Output'].inputs[0])
    pane = k.mesh('pane', [(W[0] - 4.5, Y, Z0), (W[0] + 4.5, Y, Z0), (W[0] + 4.5, Y + 3.8, Z0), (W[0] - 4.5, Y + 3.8, Z0)], [(0, 1, 2, 3)], m, tile_uv=False); pane.visible_shadow = False
    back, N, L, noise, maths, smooth = shader('reflected', 'DITHERED'); em = N.new('ShaderNodeEmission'); em.inputs[1].default_value = 0.75; geo = N.new('ShaderNodeNewGeometry'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sp.inputs[0])
    edge = maths('ADD', sp.outputs[2], maths('MULTIPLY', noise(geo.outputs['Position'], 0.9, 8), 1.6)); mc = N.new('ShaderNodeMix'); mc.data_type = 'RGBA'; mc.inputs[6].default_value = (0.030, 0.028, 0.026, 1); mc.inputs[7].default_value = (0.42, 0.47, 0.54, 1); L.new(smooth(edge, Y + 4.6, Y + 5.6), mc.inputs[0]); L.new(mc.outputs[2], em.inputs[0]); L.new(em.outputs[0], N['Material Output'].inputs[0])
    k.mesh('reflected', [(W[0] - 12, Y - 0.5, Z0 - 7), (W[0] + 12, Y - 0.5, Z0 - 7), (W[0] + 12, Y + 9, Z0 - 7), (W[0] - 12, Y + 9, Z0 - 7)], [(0, 1, 2, 3)], back, tile_uv=False)
    k.mesh('floor2', [(W[0] - 12, Y + 0.01, Z0 - 7), (W[0] + 12, Y + 0.01, Z0 - 7), (W[0] + 12, Y + 0.01, Z0), (W[0] - 12, Y + 0.01, Z0)], [(0, 1, 2, 3)], rk)
    # The quarry's own rock and pipes stand where the reflection has to be.
    k.cut_box((W[0] - 4.4, Y - 1, Z0 - 7.2), (W[0] + 4.4, Y + 3.7, Z0 + 0.6))
    r = np.random.default_rng(2)
    for i in range(70):
        o = bpy.data.objects.new('rough', k.rock_mesh(i % 9, 0.22, 3, 0.9)); k.s.collection.objects.link(o); o.data.materials.append(rk) if not o.data.materials else None
        side = i % 3; x = W[0] + (r.random() - 0.5) * 10.5 if side == 0 else W[0] + (5.0 + r.random()) * (1 if side == 1 else -1); y = Y + 3.95 + 0.3 * r.random() if side == 0 else Y + 4.2 * r.random()
        k.place(o, (x, y, W[2] + 0.1 - 0.5 * r.random()), 360 * r.random(), 0, 0, scale=0.35 + 0.45 * r.random())
    k.scatter((W[0], Y, W[2] + 2.2), 4.0, 240, rk, (0.01, 0.09), 4, top=Y + 3)
    a = k.person('town-m007'); c = k.person('town-m007'); c.mirror = Z0
    k.area((W[0] + 0.4, Y + 3.3, Z0 - 2.6), (W[0] + 0.5, Y + 1.5, Z0 - 0.6), 70, (1.6, 1.2), '#f3ede2')
    k.area((W[0] + 1.6, Y + 3.6, W[2] + 4.6), (W[0], Y + 1.4, W[2] + 1.0), 130, (1.6, 1.2), '#f3ede2')
    def update(t):
        u = ease(t, 0.3, 1.8)
        for p in (a, c): p.pose((W[0] + 0.35, Y, Z0 + 0.62), 186, 'idle', t, bend={'R UpperArm': (-74 * u, 0, 6 * u), 'R Forearm': (-10 * u, 0, 0)})
        k.shoot([W[0] + 1.75 - 0.08 * t, Y + 1.66, W[2] + 2.75], [W[0] - 0.15, Y + 1.46, W[2] + 0.35], 34, focus=lerp(2.2, 3.3, ease(t, 1.8, 3.0)), fstop=2.5, hand=0.008, t=t)
    return k, update


SHOTS = [blast, winch, rubble, mirror]
