"""Ember Reach, the volcano heat pipes: the heat is being led straight down into the ground."""
from props import *

ASH = dict(night=True, horizon='#8a7468', zenith='#3a3d45', clouds=0.85, cloud_color='#4a4340', sun=(236, 14), sun_power=1.6, sun_color='#ffcfa8', sun_size=3)
LOOK = dict(dirt=0.8, dust='#5d5650', dust_amt=0.7, gain=1.35)


def lava(k, name='lava', scale=0.05, power=2.6, speed=0.02):
    """Lava with a cooling skin: dark plates, white-hot cracks between them, sliding slowly."""
    m, N, L, noise, maths, smooth = shader(name, 'DITHERED')
    b = N.new('ShaderNodeBsdfPrincipled'); L.new(b.outputs[0], N['Material Output'].inputs[0])
    geo = N.new('ShaderNodeNewGeometry'); tm = N.new('ShaderNodeValue'); k.t_nodes.append((tm.outputs[0], speed))
    w = N.new('ShaderNodeTexNoise'); w.noise_dimensions = '4D'; w.inputs['Scale'].default_value = scale * 1.4; w.inputs['Detail'].default_value = 6; L.new(geo.outputs['Position'], w.inputs['Vector']); L.new(tm.outputs[0], w.inputs['W'])
    sc = N.new('ShaderNodeVectorMath'); sc.operation = 'SCALE'; sc.inputs['Scale'].default_value = 1.1 / scale; L.new(w.outputs['Color'], sc.inputs[0])
    ad = N.new('ShaderNodeVectorMath'); ad.operation = 'ADD'; L.new(geo.outputs['Position'], ad.inputs[0]); L.new(sc.outputs[0], ad.inputs[1])
    ds = []
    for s, wd in ((1.0, 0.030), (2.7, 0.022)):
        v = N.new('ShaderNodeTexVoronoi'); v.feature = 'DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value = scale * s; L.new(ad.outputs[0], v.inputs['Vector']); ds.append(smooth(v.outputs['Distance'], 0.0, wd * (1.6 if s == 1 else 1), 1, 0))
    heat = maths('MAXIMUM', ds[0], maths('MULTIPLY', ds[1], 0.55)); heat = maths('MAXIMUM', heat, smooth(noise(ad.outputs[0], scale * 0.6, 8), 0.66, 0.80))
    rp = N.new('ShaderNodeValToRGB'); L.new(heat, rp.inputs[0]); e = rp.color_ramp.elements
    e[0].position = 0.0; e[0].color = (0.002, 0.0006, 0.0003, 1); e[1].position = 1.0; e[1].color = (1.0, 0.42, 0.10, 1)
    for q, c in ((0.25, (0.10, 0.008, 0.001, 1)), (0.6, (0.85, 0.10, 0.012, 1))): x = rp.color_ramp.elements.new(q); x.color = c
    L.new(rp.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = power; b.inputs['Base Color'].default_value = (0.012, 0.011, 0.011, 1); b.inputs['Roughness'].default_value = 0.75
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.8; bp.inputs['Distance'].default_value = 0.4; L.new(noise(ad.outputs[0], scale * 14, 9), bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m


def base(K, ev=0.7):
    k = K('ember', LOOK); k.sky(**ASH); k.exposure(ev)
    m = lava(k)
    for o in k.world_objs:
        if 'lava' in o.name and o.type == 'MESH':
            o.data.materials.clear(); o.data.materials.append(m)
    k.fog(0.0022, '#a08a7c', (0, 10, 0), (460, 70, 460), aniso=0.6, patchy=0.4)
    for x in (-60, -10, 40): k.area((x, -18, -145), (x, 40, -120), 11000, (46, 46), '#ff8a4c')
    return k


def lake(K, dur):
    """The lava lake breathing below the heat pipes at dusk."""
    k = base(K, 2.0)
    k.falling('ember', 240, ((-24, -14, -112), (30, 20, -52)), (0.6, 0.3), 0.6, 0.05, '#ff8a3c', glow=22)
    for p in ((-34, -19, -140), (18, -19, -165)): k.plume(p, 7, 46, 0.05, '#8d7468', rise=3, spread=1.6, lean=(14, 0))
    a = k.person('crew-m102'); zs = [-50 - 0.5 * i for i in range(120)]; hs = [k.ground_at(3.0, z, 60, 'ground') for z in zs]; top = hs[0]
    ez = next((z for z, h in zip(zs, hs) if h < top - 1.5), -78) + 3.7; gy = k.ground_at(3.0, ez, 60, 'ground')
    def update(t):
        a.pose((3.0, gy, ez), 184, 'look', t)
        k.shoot([6.4 - 0.15 * t, gy + 4.6 + 0.22 * t, ez + 9.5 - 0.2 * t], [-4, gy - 6.5, ez - 32], 26, focus=10, fstop=8, hand=0.03, t=t)
    return k, update


def ashfall(K, dur):
    """The lander comes down through falling ash onto a colony with its lights out."""
    k = base(K, 0.95)
    fly = touchdown(k, (66, 24.12, 76), 214, dust=('#6d625a', 0.24), power=6500, rest=900, height=12)
    a = k.person('crew-m107', lamp=50); gy = k.ground_at(58.5, 86.5, 60, 'ground'); cy = k.ground_at(54.5, 91.0, 60, 'ground')
    k.falling('ash', 2600, ((48, 23, 74), (78, 36, 96)), (0.7, -0.3), 0.7, 0.016)
    def update(t):
        y = fly(t)
        a.pose((58.5, gy, 86.5), 138, 'idle', t, bend={'R UpperArm': (-105, 0, -16), 'R Forearm': (-55, 30, 0)} if t < 3.6 else None)
        k.shoot([54.5 + 0.12 * t, cy + 1.45, 91.3 - 0.1 * t], [64.8, 26.0 + 0.45 * y, 76], 26, focus=(63, 26, 78), fstop=3.2, hand=0.02, t=t)
    return k, update


def stove(k, p):
    ir = k.mat('stoveiron', '#26241f', 0.6, 0.8, pack='ember/sheet', tile=0.6, look=dict(dirt=0.8), tint='#5b544c'); hot = k.mat('coals', '#1a0a04', 0.9, emit='#ff6a1e', power=9)
    k.lathe(p, [(0, 0.14), (0.24, 0.14), (0.27, 0.2), (0.27, 0.72), (0.22, 0.8), (0, 0.8)], ir, seg=40); k.cyl((p[0], p[1] + 0.8, p[2]), 0.06, 2.3, ir)
    for i in range(3): a = i * 2.094; k.cyl((p[0] + 0.2 * math.cos(a), p[1], p[2] + 0.2 * math.sin(a)), 0.02, 0.18, ir, seg=8)
    k.box((p[0], p[1] + 0.42, p[2] + 0.262), (0.24, 0.20, 0.03), hot, bevel=0.002)
    for i in range(5): k.box((p[0] - 0.10 + 0.05 * i, p[1] + 0.42, p[2] + 0.282), (0.012, 0.22, 0.012), ir, bevel=0.002)
    k.lamp((p[0], p[1] + 0.40, p[2] + 0.42), 12, '#ff8a3e', 0.08)
    return k.lamp((p[0] + 0.25, p[1] + 1.02, p[2] + 0.35), 60, '#ff9a54', 0.14)


def huddle(K, dur):
    """Cold colony: crew shoulder to shoulder round one small stove, breath showing."""
    k = base(K, 0.9); k.fine(18); P0 = (-33.5, 0, 79.5); gy = k.ground_at(P0[0], P0[2], 60, 'ground'); P = (P0[0], gy, P0[2]); k.cut(P0[0] + 0.6, P0[2] + 1.6, 2.6, gy + 0.03)
    L = stove(k, P)
    who = [(k.person(n), a, r) for n, a, r in (('crew-m108', 108, 0.96), ('town-f018', 160, 1.02), ('crew-m103', 204, 0.98), ('town-m009', 250, 1.02), ('crew-f101', 300, 0.98))]
    k.falling('ash', 1400, ((P[0] - 6, gy, P[2] - 5), (P[0] + 6, gy + 6, P[2] + 6)), (0.4, 0.1), 0.6, 0.010)
    smoke, _ = k.plume((P[0], gy + 3.1, P[2]), 0.16, 3.4, 0.5, '#4c4642', rise=1.0, spread=1.8, lean=(1.0, 0))
    br = [k.plume((0, 0, 0), 0.06, 0.5, 2.0, '#ffffff', rise=0.25, spread=2.4, amb=0.22) for _ in range(3)]
    k.spot((P[0] + 5, gy + 4.5, P[2] + 5.5), P, 260, 40, '#8fa3c0', 0.8)
    def update(t):
        f = 1 + 0.14 * wob(t * 6, 1); L.data.energy = 105 * f
        for i, (p, a, r) in enumerate(who):
            q = math.radians(a); x, z = P[0] + r * math.sin(q), P[2] + r * math.cos(q)
            rub = 3 * math.sin(t * 5 + i * 2)
            b = {'Spine': (14, 0, 0), 'Neck': (12, 0, 0), 'R UpperArm': (-46 + rub, 0, 6), 'L UpperArm': (-46 - rub, 0, -6), 'R Forearm': (-46, 0, 0), 'L Forearm': (-46, 0, 0)} if i != 3 else {'R UpperArm': (-30, 30, 0), 'L UpperArm': (-30, -30, 0), 'R Forearm': (-95, 40, 0), 'L Forearm': (-95, -40, 0), 'Spine': (10, 0, 0)}
            p.pose((x, gy, z), a + 180, 'idle', t + i * 1.7, bend=b)
            if i < 3: o, am = br[i]; o.location = G(p.at('Head', (0, 0.05, 0.14))); am(max(0, math.sin(t * 1.7 + i * 2)) ** 2 * 0.6)
        k.shoot([P[0] + 1.75 - 0.1 * t, gy + 1.3, P[2] + 3.6 - 0.06 * t], [P[0] - 0.05, gy + 0.98, P[2]], 34, focus=(P[0], gy + 1, P[2] + 0.1), fstop=2.4, hand=0.01, t=t)
    return k, update


def dive(K, dur):
    """The great heat pipe turns down and goes straight into the ground, its joints glowing where the heat pours through."""
    k = base(K, 0.75); k.even_haze(); X, Z = -12.0, 82.0; gy = k.ground_at(X, Z, 60, 'ground')
    jac = k.mat('jacket', '#8f8a80', 0.45, 0.85, pack='ember/sheet', tile=1.1, look=dict(dirt=0.9), tint='#c9c2b6'); con = k.mat('collar', '#77736c', 0.9, pack='ember/concrete', tile=1.6, look=dict(dirt=0.8), tint='#b5afa6')
    fl = k.mat('flange', '#3a2a22', 0.55, 0.8, pack='ember/sheet', tile=0.5, look=dict(dirt=0.7), tint='#6b584c')
    hot = k.mat('hotband', '#2a0c04', 0.7, emit='#ff5a18', power=5.0); em = hot.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
    R, H = 0.62, 2.3
    bend = [(X - 1.5 + 1.5 * math.sin(a), gy + H - 1.5 + 1.5 * math.cos(a), Z) for a in np.linspace(0, math.pi / 2, 14)]
    k.tube([(X - 46, gy + H, Z), (X - 20, gy + H, Z)] + bend + [(X, gy - 1.2, Z)], R, jac, seg=48)
    for x in (-22, -17.5, -13, -8.5, -4.2, -1.75): k.lathe((X + x, gy + H, Z), [(R - 0.02, -0.10), (R + 0.17, -0.10), (R + 0.17, -0.025), (R + 0.02, -0.025), (R + 0.02, 0.025), (R + 0.17, 0.025), (R + 0.17, 0.10), (R - 0.02, 0.10)], fl, seg=56, roll=90); k.lathe((X + x, gy + H, Z), [(R + 0.05, -0.024), (R + 0.05, 0.024)], hot, seg=56, roll=90)
    k.lathe((X, gy + 0.62, Z), [(R - 0.02, -0.10), (R + 0.17, -0.10), (R + 0.17, -0.025), (R + 0.02, -0.025), (R + 0.02, 0.025), (R + 0.17, 0.025), (R + 0.17, 0.10), (R - 0.02, 0.10)], fl, seg=56); k.lathe((X, gy + 0.62, Z), [(R + 0.05, -0.024), (R + 0.05, 0.024)], hot, seg=56)
    k.lathe((X, gy, Z), [(0.70, 0.0), (0.74, 0.34), (1.3, 0.34), (1.42, 0.24), (1.46, -0.3)], con, seg=64); k.lathe((X, gy + 0.05, Z), [(0.60, 0), (0.73, 0)], hot, seg=56)
    for x in (-20, -11, -3.4):
        for s in (-1, 1): k.box((X + x, gy + H / 2 - 0.35, Z + s * 0.42), (0.16, H - 0.75, 0.10), fl)
        k.box((X + x, gy + H - R - 0.10, Z), (0.34, 0.16, 1.2), fl)
    # The ground round the collar has cracked and shows heat from below.
    gm = lava(k, 'cracks', 0.9, 2.2, 0.03); top = max(k.ground_at(X + q * math.cos(a), Z + q * math.sin(a), 60, 'ground') for q in (1.5, 2.2) for a in np.linspace(0, 6.28, 16)); g = k.lathe((X, top + 0.012, Z), [(1.4, 0.0), (2.9, -0.004)], gm, seg=64)
    N, L = gm.node_tree.nodes, gm.node_tree.links; b = k._bsdf(gm); tc = N.new('ShaderNodeTexCoord'); ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L.new(tc.outputs['Object'], ln.inputs[0])
    mr = N.new('ShaderNodeMapRange'); [setattr(mr.inputs[q], 'default_value', v) for q, v in zip(('From Min', 'From Max', 'To Min', 'To Max'), (1.4, 2.8, 1, 0))]; L.new(ln.outputs['Value'], mr.inputs[0]); L.new(mr.outputs[0], b.inputs['Alpha']); gm.surface_render_method = 'BLENDED'
    up = k.lamp((X + 1.0, gy + 0.5, Z + 1.4), 60, '#ff6a24', 0.5); pl = k.lamp((X - 4.2, gy + H + 0.2, Z + 1.0), 26, '#ff6a24', 0.2)
    k.plume((X, gy + 0.35, Z), 1.2, 4.4, 0.10, '#b7a598', rise=1.1, spread=1.0, lean=(1.4, 0))
    a = k.person('town-m007'); k.spot((X + 7, gy + 5, Z + 7), (X - 1, gy + 1, Z), 900, 38, '#c8d2e2', 0.8)
    k.falling('ash', 1300, ((X - 6, gy, Z - 2), (X + 6, gy + 7, Z + 8)), (0.6, 0.1), 0.6, 0.010)
    def update(t):
        p = 0.5 + 0.5 * math.sin(t * 2.4); em.default_value = 4 + 4.5 * p; up.data.energy = 60 + 60 * p; pl.data.energy = 24 + 26 * p
        g_ = ease(t, 0.6, 1.8)
        a.pose((X + 2.35, gy, Z + 0.75), 250, 'idle', t, bend={'R UpperArm': (-62 * g_, 0, 0), 'R Forearm': (-30 * g_, 0, 0), 'L UpperArm': (-90 * g_, 0, 0), 'L Forearm': (-95 * g_, -20, 0), 'Spine': (-4 * g_, 0, 0)})
        k.shoot([X + 3.9 - 0.18 * t, gy + 1.15 + 0.03 * t, Z + 5.0 - 0.14 * t], [X - 0.75, gy + 1.22 - 0.06 * t, Z], 28, focus=(X, gy + 1, Z + .6), fstop=3.0, hand=0.012, t=t)
    return k, update


SHOTS = [lake, ashfall, huddle, dive]
