"""Cinder Halo, the old reactor: running hot, with nothing going in."""
from props import *

DARK = dict(night=True, horizon='#6c6470', zenith='#1c2130', clouds=0.55, cloud_color='#2c2b33', sun=(300, 26), sun_power=1.5, sun_color='#b4c4e6', sun_size=2)
LOOK = dict(dirt=0.5, gain=1.35)


def base(K, ev=1.7, haze=0.0034):
    k = K('cinderhalo', LOOK); k.sky(**DARK); k.exposure(ev)
    if haze: k.fog(haze, '#a39ba0', (0, -6, 0), (420, 44, 420), patchy=0.6)
    return k


def old_reactor(K, dur):
    """The old station in its crater, steam standing off the core house and a light on inside that should not be."""
    k = base(K, 1.9); Y = -16.0; k.world_lamps(420, '#ffc27c', near=(0, 0, 0), reach=95, limit=9)
    for p, r, h in (((-3, 0, -28), 2.4, 40), ((5, -2, -22), 1.5, 30), ((-9, -6, -20), 1.1, 22)): k.plume(p, r, h, 0.32, '#ded8dc', rise=2.6, spread=2.6, lean=(9, 3), amb=0.10)
    k.spot((22, 6, 6), (0, -6, -26), 26000, 34, '#ffd9a4', 1.0); k.spot((-26, 4, -6), (-2, -4, -26), 16000, 34, '#ffd9a4', 1.0); k.lamp((-2, -9, -12), 3800, '#7fb4ff', 1.0); k.lamp((9, -10, -16), 1500, '#7fb4ff', 1.0)
    a, b = k.person('crew-m107'), k.person('crew-f101'); g = k.ground_at(3.2, 27, 20, 'ground'); g2 = k.ground_at(4.6, 27.6, 20, 'ground'); c = k.ground_at(0, 44, 20, 'ground')
    def update(t):
        a.pose((3.2, g, 27), 184, 'look', t); b.pose((4.6, g2, 27.6), 192, 'look', t + 1)
        k.shoot([-0.6 + 0.12 * t, max(c, g) + 3.4 + 0.05 * t, 43 - 0.35 * t], [0, -5.5, -26], 30, focus=30, fstop=5.6, hand=0.03, t=t)
    return k, update


def glide(K, dur):
    """The lander comes in low with its lights out, engines barely lit, a black shape over the crater rim."""
    k = base(K, 1.9); k.cut(9.5, 89.8, 1.8, 0.4); L = k.craft('LANDER'); burn = jets(k, L); a = k.person('crew-m103'); g = k.ground_at(9.6, 71, 20, 'ground'); k.world_lamps(200, '#ffc27c', near=(0, 0, 80), reach=70, limit=5)
    _, am = k.plume((0, 0.1, 80), 3.4, 2.4, 0.10, '#a59a9a', rise=0.3, spread=2.2, amb=0.06); under = k.lamp((0, 5, 80), 0, '#ffb884', 0.5)
    def update(t):
        u = ease(t, -1.0, 5.6); p = (lerp(34, 1.5, u), lerp(11.5, 2.9, u), lerp(28, 79, u)); k.place(L, p, lerp(-36, -14, u), -3 + 2 * u, lerp(-7, 0, u)); burn(0.30 + 0.08 * wob(t * 6), t); am(ease(t, 2.4, 4.6)); under.location = G((p[0], p[1] + 0.4, p[2])); under.data.energy = 420
        a.pose((9.6, g, 71), 20 - 50 * ease(t, 0.5, 5), 'look', t)
        k.shoot([7.6 - 0.10 * t, g + 1.5, 92.5 - 0.1 * t], [lerp(16, 3, u), lerp(6.6, 3.0, u), lerp(56, 78, u)], 27, focus=lerp(40, 14, u), fstop=4, hand=0.02, t=t)
    return k, update


def crawl(K, dur):
    """Two of the crew on their bellies along the rim while a searchlight walks over the ash behind them."""
    k = base(K, 2.1, haze=0.010); X, Z = -14.0, 52.0; src = (X + 30, 14, Z - 52); B = beam(k, 90, 0.35, 5.0, '#eef2ff', 1.3); sp = k.spot(src, (X, 0, Z), 90000, 8, '#eef2ff', 0.25, 0.3); who = [k.person('crew-m107'), k.person('crew-f101')]
    xs = [X - 3 + 0.25 * q for q in range(37)]; hs = [[max(k.ground_at(x, Z - 0.35 + 0.35 * i + e, 20, 'ground') for e in (-0.15, 0.15)) for x in xs] for i in range(2)]; g = k.ground_at(X, Z + 0.4, 20, 'ground'); k.clear(X, Z, 9); k.scatter((X, g, Z), 6, 260, k.mat('ash_rock', '#4b423e', 0.95, pack='cinderhalo/cinder', tile=0.5, tint='#a89a92'), (0.02, 0.12), 6, top=g + 3, hole=0.0)
    con = k.mat('barrier', '#77736c', 0.9, pack='cinderhalo/concrete', tile=1.5, look=dict(dirt=0.8), tint='#c9c2b6')
    for i in range(4): k.box((X + 2.4 + 2.3 * i - 4.6, g + 0.34, Z - 2.7 - 0.10 * (i % 2)), (2.2, 0.72, 0.36), con, yaw=3 * (-1) ** i, bevel=0.03)
    k.lamp((X - 3.4, g + 2.6, Z + 3.4), 90, '#a9bde0', 0.9)
    def update(t):
        s = lerp(-9, 9, ease(t, 0.2, 5.4)); to = (X + s, g + 1.25, Z - 0.8); k.aim(sp, src, to); a, b = G(src), G(to); B.location = a; B.rotation_mode = 'QUATERNION'; B.rotation_quaternion = (b - a).to_track_quat('-Y', 'Z'); fr = 1 - 0.9 * ease(t, 1.7, 2.1) * (1 - ease(t, 3.7, 4.1)); w_ = 0
        go = t if t < 1.9 else (1.9 + 0.2 * (t - 1.9) if t < 3.9 else 2.3 + (t - 3.9))
        for i, w in enumerate(who):
            c = math.sin(go * 3.4 + i * 2); d = math.cos(go * 3.4 + i * 2)
            # Hands and knees, chest low: thighs under the hips, shins along the ground, arms reaching in turn.
            bd = {'Pelvis': (74, 0, 0), 'Spine': (0, 6 * c, 0), 'Neck': (-52, 0, 0), 'L Thigh': (-78 + 17 * c, 0, 5), 'R Thigh': (-78 - 17 * c, 0, -5), 'L Calf': (86 - 10 * c, 0, 0), 'R Calf': (86 + 10 * c, 0, 0), 'L Foot': (44, 0, 0), 'R Foot': (44, 0, 0), 'L UpperArm': (-40 - 20 * c, 0, 7), 'R UpperArm': (-40 + 20 * c, 0, -7), 'L Forearm': (-8, 0, 0), 'R Forearm': (-8, 0, 0)}
            px, pz = X - 1.5 + 0.42 * go + 1.75 * i, Z - 0.35 + 0.35 * i; w.pose((px, float(np.interp(px, xs, hs[i])), pz), 92, 'idle', t + i, bend=bd, drop=0.45)
        k.shoot([X + 0.3 + 0.10 * t, g + 0.62, Z + 3.0], [X + 0.1 + 0.08 * t, g + 0.68, Z - 1.6], 27, focus=(X, g + 0.4, Z - 0.7), fstop=3.2, hand=0.012, t=t)
    return k, update


def core(K, dur):
    """Through a thick yellowed window: the core under water, blue light round it, and the control rods standing drawn right out."""
    k = K(); k.sky(**dict(DARK, sun_power=0.0)); k.exposure(0.55); k.fine(16)
    con = k.mat('cellwall', '#6f6a60', 0.9, pack='cinderhalo/concrete', tile=1.7, look=dict(dirt=0.9), tint='#b9b2a4'); st = k.mat('coresteel', '#7d8286', 0.35, 0.85, look=dict(dirt=0.4)); fr = k.mat('winframe', '#4c4a44', 0.5, 0.7, look=dict(dirt=0.8)); w, h, y0 = 2.2, 1.3, 0.95
    for x, y, a, b in ((-w / 2 - 1.5, 1.9, 3, 3.8), (w / 2 + 1.5, 1.9, 3, 3.8), (0, y0 / 2, w, y0), (0, y0 + h + 0.8, w, 1.6)): k.box((x, y, -0.35), (a, b, 0.7), con, bevel=0.015)
    for x in (-w / 2, w / 2): k.box((x, y0 + h / 2, 0.03), (0.12, h + 0.2, 0.08), fr, bevel=0.01)
    for y in (y0, y0 + h): k.box((0, y, 0.03), (w + 0.2, 0.12, 0.08), fr, bevel=0.01)
    [k.lathe((sx * w / 2, y0 + h * q, 0.07), [(0, 0.02), (0.022, 0.02), (0.022, 0)], st, seg=6, pitch=90, smooth=False) for sx in (-1, 1) for q in (0, 0.25, 0.5, 0.75, 1)]
    m, N, L, noise, maths, smooth = shader('leadglass'); geo = N.new('ShaderNodeNewGeometry'); tr = N.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (0.90, 0.86, 0.62, 1); gl = N.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = 0.03; mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = 0.05; L.new(tr.outputs[0], mx.inputs[1]); L.new(gl.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N['Material Output'].inputs[0]); k.mesh('pane', [(-w / 2, y0, -0.02), (w / 2, y0, -0.02), (w / 2, y0 + h, -0.02), (-w / 2, y0 + h, -0.02)], [(0, 1, 2, 3)], m, tile_uv=False).visible_shadow = False
    # The pool behind: a steel-lined shaft, a lattice of fuel, rods hanging above it on their drives.
    C = (0.0, 0.0, -4.6); k.box((0, 1.5, -8.2), (9, 9, 0.3), st, bevel=0); [k.box((s * 4.2, 1.5, -4.5), (0.3, 9, 7.6), st, bevel=0) for s in (-1, 1)]; k.box((0, -1.6, -4.5), (9, 0.3, 7.6), st, bevel=0)
    fu = k.mat('fuel', '#55585c', 0.4, 0.8); hot = k.mat('cherenkov', '#02060c', 1, emit='#2f7dff', power=1.5); gr = k.mat('grid', '#8c9196', 0.35, 0.9); rodm = k.mat('controlrod', '#8f8b82', 0.3, 0.9); n = 9
    for y in (-1.0, 0.02, 1.02): k.lathe((C[0], y, C[2]), [(0.05, 0), (1.32, 0), (1.32, 0.05), (0.05, 0.05)], gr, seg=48)
    RD = []
    for i in range(n):
        for j in range(n):
            x, z = (i - (n - 1) / 2) * 0.27, (j - (n - 1) / 2) * 0.27
            if math.hypot(x, z) > 1.26: continue
            if i % 4 == 2 and j % 4 == 2 or (i, j) == (4, 4): RD.append((k.cyl((C[0] + x, 1.42, C[2] + z), 0.052, 2.6, rodm, seg=16), x, z)); continue
            k.cyl((C[0] + x, -0.98, C[2] + z), 0.075, 1.98, fu, seg=14); k.cyl((C[0] + x + 0.0, -0.95, C[2] + z), 0.0775, 1.86, hot, seg=14)
    k.box((0, 3.1, C[2]), (3.4, 0.24, 3.0), st, bevel=0.01); [k.cyl((C[0] + x, 3.1, C[2] + z), 0.10, 0.9, st, seg=20) for _, x, z in RD]
    # Water light: blue haze thickest round the fuel.
    k.fog(0.085, '#3f7ec8', (0, 0.4, -4.5), (8.2, 6.6, 7.0), aniso=0.2, patchy=0.4); core_ = [k.lamp((C[0] + a, y, C[2] + 1.55), 210, '#4f9bff', 0.6) for a in (-0.8, 0.8) for y in (-0.5, 0.7)] + [k.lamp((0, 1.5, C[2]), 260, '#4f9bff', 0.5)]
    r = np.random.default_rng(3); q = r.random((260, 5)); bub = k.mat('bubble', '#cfe4ff', 0.05, emit='#7fb8ff', power=0.3)
    def bubbles(t): u = (q[:, 0] + t * (0.10 + 0.10 * q[:, 1])) % 1; a = q[:, 2] * 6.283; R = 1.3 * np.sqrt(q[:, 3]); p = np.stack([C[0] + R * np.cos(a) + 0.03 * np.sin(t * 5 + a * 9), -1.0 + 4.0 * u, C[2] + R * np.sin(a)], 1); s = 0.004 + 0.007 * q[:, 4]; return p, np.stack([s * 0, s, s * 0], 1), s
    k.bits(260, bubbles, bub); fig = k.person('crew-m107'); mate = k.person('crew-f101'); k.area((-2.4, 3.2, 3.4), (0, 1.2, 0), 20, (1, 1), '#ffd2a0'); red = k.lamp((1.75, 2.75, 0.35), 0, '#ff3020', 0.05); lm = k.mat('alarm', '#300402', 0.3, emit='#ff3018', power=0); k.lathe((1.75, 2.62, 0.06), [(0, 0.10), (0.05, 0.08), (0.07, 0)], lm, seg=24, pitch=90); sk = k._bsdf(lm).inputs['Emission Strength']
    def update(t):
        f = 0.92 + 0.08 * wob(t * 3, 4)
        for l in core_: l.data.energy = 230 * f
        on = (t % 1.1) < 0.5; sk.default_value = 12 * on; red.data.energy = 9 * on
        fig.pose((-0.95, 0, 0.98), 172, 'look', t, bend={'R UpperArm': (-70 * ease(t, 1.0, 1.9), 0, 0), 'R Forearm': (-40 * ease(t, 1.0, 1.9), 0, 0)}); mate.pose((1.05, 0, 1.25), 200, 'idle', t)
        k.shoot([0.35 - 0.05 * t, 1.68, 3.7 - 0.22 * t], [0.05, 1.50, -3], 30, focus=lerp(3.0, 7.2, ease(t, 0.8, 2.0)), fstop=2.6, hand=0.010, t=t)
    return k, update


SHOTS = [old_reactor, glide, crawl, core]
