"""Quicklight, the fuel towers: a reaction running ten times too fast, and grey dust in the vents."""
from props import *

HOT = dict(night=True, horizon='#c98d5e', zenith='#46485a', clouds=0.6, cloud_color='#6a5f60', sun=(250, 7), sun_power=1.6, sun_color='#ffc08a', sun_size=2.5)
LOOK = dict(dirt=0.75, gain=1.2)


def base(K, ev=0.55, haze=True):
    k = K('quicklight', LOOK); k.sky(**HOT); k.exposure(ev)
    if haze: k.fog(0.0030, '#b8a594', (0, 0, 0), (460, 60, 460), patchy=0.5)
    return k


def tower(k, p, h=17.0, r=1.15, seed=0):
    """A fuel tower running hot: steel shell in courses, platforms, a feed line, and a band of shell gone cherry red. Returns set(heat)."""
    m = k.mat(f'hotshell{seed}', '#87837a', 0.5, 0.7, pack='quicklight/steel', tile=1.6, look=dict(dirt=0.8), tint='#c4beb0'); b = k._bsdf(m); N, L = m.node_tree.nodes, m.node_tree.links
    geo = N.new('ShaderNodeNewGeometry'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sp.inputs[0]); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.8; nz.inputs['Detail'].default_value = 7; L.new(geo.outputs['Position'], nz.inputs['Vector'])
    def M(op, a, c):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, x in enumerate((a, c)):
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: L.new(x, n.inputs[i])
        return n.outputs[0]
    y = M('ADD', M('SUBTRACT', sp.outputs[2], p[1] + h * 0.42), M('MULTIPLY', M('SUBTRACT', nz.outputs[0], 0.5), 5.0)); band = M('SUBTRACT', 1.0, M('DIVIDE', M('ABSOLUTE', y, 0), h * 0.26)); band = M('MAXIMUM', band, 0.0); heat = N.new('ShaderNodeValue'); q = M('MULTIPLY', M('POWER', band, 1.5), heat.outputs[0])
    rp = N.new('ShaderNodeValToRGB'); e = rp.color_ramp.elements; e[0].color = (0, 0, 0, 1); e[1].position = 1; e[1].color = (1.0, 0.34, 0.07, 1); [setattr(rp.color_ramp.elements.new(a), 'color', c) for a, c in ((0.35, (0.16, 0.008, 0.001, 1)), (0.7, (0.75, 0.08, 0.008, 1)))]; L.new(q, rp.inputs[0]); L.new(rp.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.15
    st = k.mat('towersteel', '#5d584f', 0.6, 0.7, pack='quicklight/paint', tile=1.2, look=dict(dirt=0.9), tint='#a59c8c')
    k.lathe(p, [(0, 0), (r * 1.25, 0), (r * 1.25, 0.6), (r, 0.9), (r, h - r * 0.7), (r * 0.72, h - r * 0.2), (0, h)], m, seg=64)
    for i in range(1, 7): k.lathe((p[0], p[1] + h * i / 7, p[2]), [(r - 0.01, -0.07), (r + 0.06, -0.07), (r + 0.06, 0.07), (r - 0.01, 0.07)], st, seg=64)
    for i, u in enumerate((0.30, 0.62, 0.90)):
        Y = p[1] + h * u; k.lathe((p[0], Y, p[2]), [(r + 0.02, 0), (r + 1.0, 0), (r + 1.0, 0.07), (r + 0.02, 0.07)], st, seg=36); [k.lathe((p[0], Y + a, p[2]), [(r + 0.94, -0.02), (r + 0.98, -0.02), (r + 0.98, 0.02), (r + 0.94, 0.02)], st, seg=36) for a in (0.55, 1.05)]
        for j in range(14): a = j * math.pi / 7; k.cyl((p[0] + (r + 0.96) * math.cos(a), Y, p[2] + (r + 0.96) * math.sin(a)), 0.022, 1.05, st, seg=6)
    k.tube([(p[0] - r - 0.35, p[1] + 0.2, p[2] + 0.5), (p[0] - r - 0.35, p[1] + h - 0.4, p[2] + 0.5), (p[0] - r + 0.2, p[1] + h + 0.5, p[2] + 0.3), (p[0], p[1] + h + 0.1, p[2])], 0.17, st, seg=16)
    lp = [k.lamp((p[0] + math.cos(a) * (r + 1.6), p[1] + h * 0.42, p[2] + math.sin(a) * (r + 1.6)), 0, '#ff6a2a', 0.8) for a in (0.6, 2.4)]
    def set_(v): heat.outputs[0].default_value = v; [setattr(l.data, 'energy', 420 * v * v) for l in lp]
    return set_


def overheating(K, dur):
    """Fuel towers glowing red through their own steel while the relief stacks roar."""
    k = base(K, 0.7); T = [tower(k, (x, k.ground_at(x, z, 60, 'yard'), z), h, r, i) for i, (x, z, h, r) in enumerate(((-86, -88, 19, 1.3), (-79, -93, 22, 1.5), (-71.5, -89.5, 17, 1.2)))]
    k.plume((-79, 22.5, -93), 1.0, 16, 0.5, '#d9c9b8', rise=5, spread=2.4, lean=(9, 2), amb=0.10); k.plume((-86, 19.4, -88), 0.8, 13, 0.5, '#d9c9b8', rise=5, spread=2.4, lean=(8, 2), amb=0.10)
    k.sparks((-79, 22.6, -93), 120, (1.4, 5, 0), 1.6, 2.2, '#ff9a4a', 40, 0.035, 0, 99)
    a, b = k.person('crew-m108'), k.person('fire-m134'); g = k.ground_at(-79, -73, 30)
    def update(t):
        for i, s in enumerate(T): s(0.66 + 0.26 * ease(t, 0, 4.5) + 0.05 * math.sin(t * 5 + i * 2))
        a.pose((-81.6, g, -75.5), 176, 'look', t); b.pose((-80.0, g, -75.0), 190, 'talk', t)
        k.shoot([-75.2 - 0.2 * t, g + 1.5, -66.0 - 0.25 * t], [-79.2, 9.8, -90], 24, focus=10, fstop=5, hand=0.02, t=t)
    return k, update


def evacuate(K, dur):
    """Everyone is running the other way: past the landed ship, under turning red beacons."""
    k = base(K, 0.55); k.hide('lamp-post'); k.clear(-70, -63, 9); under = {}; g = k.ground_at(-70, -66, 30)
    st = k.mat('mast', '#4d4a44', 0.5, 0.7); B = []
    for i, (x, z) in enumerate(((-77.8, -62.5), (-62.8, -71.0), (-68.4, -83.5))):
        k.cyl((x, g, z), 0.06, 3.1, st); m = k.mat(f'beacon{i}', '#4a0805', 0.2, emit='#ff2a14', power=8); k.lathe((x, g + 3.1, z), [(0, 0), (0.12, 0), (0.13, 0.18), (0.08, 0.27), (0, 0.29)], m, seg=24)
        sp = k.spot((x, g + 3.25, z), (x + 1, g + 2.6, z), 26000, 60, '#ff2a14', 0.08, 0.6); B.append((sp, (x, g + 3.25, z), i))
    who = [k.person(n) for n in ('crew-m102', 'crew-f101', 'crew-m111', 'town-m009', 'crew-m107')]; at = [(-74.0, -73.0, 0.0), (-72.4, -76.0, 0.4), (-70.6, -72.0, 0.2), (-73.6, -79.0, 0.7), (-69.6, -77.6, 0.5)]
    # The height of what each of them runs over: the pad, its edge, then the paving. Read before the ship stands there.
    for i, (x, z, d) in enumerate(at):
        q = math.radians(18 - 5 * i); h = [k.ground_at(x + s * math.sin(q), z + s * math.cos(q), 2) for s in np.arange(0, 20, 0.2)]; under[i] = np.convolve(np.pad(h, 2, 'edge'), np.ones(5) / 5, 'valid')
    L = k.craft('LANDER'); k.place(L, (-79, 0.12, -74.5), 250)
    k.spot((-60, 12, -58), (-72, 1, -68), 5200, 44, '#ffd9b0', 0.5)
    def update(t):
        for sp, p, i in B: a = t * 5.2 + i * 2; k.aim(sp, p, (p[0] + 4 * math.sin(a), p[1] - 1.1, p[2] + 4 * math.cos(a)))
        for i, (w, (x, z, d)) in enumerate(zip(who, at)):
            v = 3.1; q = math.radians(18 - 5 * i); X, Z = x + v * t * math.sin(q), z + v * t * math.cos(q); c = 6.9 * t + i * 1.9; s = math.sin(c); u = math.cos(c)
            # Running: longer stride and lifted heels over the walk clip's body.
            w.pose((X, float(np.interp(v * t, np.arange(0, 20, 0.2), under[i])) + 0.05 * abs(u), Z), 18 - 5 * i, 'idle', t, bend={'Spine': (13, 7 * s, 0), 'L Thigh': (-22 - 40 * s, 0, 0), 'R Thigh': (-22 + 40 * s, 0, 0), 'L Calf': (42 + 44 * max(0, -u) , 0, 0), 'R Calf': (42 + 44 * max(0, u), 0, 0), 'L UpperArm': (-4 + 38 * s, 0, 5), 'R UpperArm': (-4 - 38 * s, 0, -5), 'L Forearm': (-78, 0, 0), 'R Forearm': (-78, 0, 0), 'Neck': (-8, 0, 0)}, drop=0.07)
        k.shoot([-69.4 - 0.1 * t, g + 1.25, -58.6], [-73.0, g + 1.75, -74], 27, focus=lerp(15, 7, ease(t, 0, 3.4)), fstop=3.2, hand=0.045, t=t * 1.6)
    return k, update


def flash(K, dur):
    """A vent lets go: a jet of flame across the yard, and the survey hand goes down behind the barrier."""
    k = base(K, 0.45, haze=False); k.fine(26, '8'); X, Z = -79.0, -74.5; g = k.ground_at(X, Z, 30)
    con = k.mat('barrier', '#98938a', 0.9, pack='quicklight/slab', tile=1.4, look=dict(dirt=0.8), tint='#d0cabe'); st = k.mat('ventsteel', '#6a655c', 0.5, 0.8, pack='quicklight/steel', tile=0.9, look=dict(dirt=0.9), tint='#a8a090')
    for i in range(3): e = empty(k, (X - 2.1 + 2.15 * i, g, Z + 0.6), 0); k.mesh('jersey', [(sx * 1.03, y, sz * w) for sx in (-1, 1) for y, w in ((0, 0.32), (0.12, 0.32), (0.36, 0.17), (1.02, 0.11)) for sz in (-1, 1)], [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6), (8, 10, 11, 9), (10, 12, 13, 11), (12, 14, 15, 13), (0, 2, 10, 8), (2, 4, 12, 10), (4, 6, 14, 12), (1, 9, 11, 3), (3, 11, 13, 5), (5, 13, 15, 7), (6, 7, 15, 14)], con, parent=e, bevel=0.012)
    V = (X - 6.4, g + 1.9, Z - 5.2); k.box((V[0] - 1.2, g + 1.9, V[2]), (1.8, 3.8, 3.0), st, bevel=0.03); k.lathe((V[0] - 0.35, V[1], V[2]), [(0.52, 0), (0.52, 0.42), (0.62, 0.42), (0.62, 0.30), (0.56, 0.30), (0.56, 0)], st, seg=48, roll=90)
    fl, am = k.plume((0, 0, 0), 0.9, 10.5, 1.3, '#201008', rise=13, spread=2.0, churn=1.25, soft=0.10, emit='#ff6a18', power=5); fl.rotation_mode = 'XYZ'; fl.location = G(V); fl.rotation_euler = (0, math.radians(84), 0)
    co, ac = k.plume((0, 0, 0), 0.5, 5.6, 1.5, '#201008', rise=15, spread=1.6, churn=1.2, soft=0.05, emit='#ffb850', power=9); co.rotation_mode = 'XYZ'; co.location = G(V); co.rotation_euler = (0, math.radians(84), 0)
    F = [k.lamp((V[0] + 1.6 + 2.4 * i, V[1] + 0.5, V[2] + 0.6), 0, '#ff9440', 0.7) for i in range(3)]; k.sparks(V, 220, (11, 1.6, 0.8), 2.4, 1.3, '#ffb05a', 60, 0.02, 1.0, 99, floor=g)
    a = k.person('town-m007'); T0 = 1.0
    def update(t):
        u = t - T0; on = ease(u, 0, 0.12) * (1 - 0.35 * ease(u, 2.4, 4.0)); f = 0.85 + 0.15 * wob(t * 14, 2); am(on); ac(on); fl.scale = co.scale = (1, 1, max(0.05, ease(u, -0.02, 0.35)))
        for i, l in enumerate(F): l.data.energy = 3000 * on * f * ease(u, 0.05 * i, 0.05 * i + 0.15)
        run = min(max(t, 0), 1.25); z = Z - 1.55 + 0.0 * t; d = ease(u, 0.12, 0.62); hop = ease(u, 0.10, 0.45); s = math.sin(t * 6.9); w = 1 - hop
        bd, dr = kneel(d, 0); bd['Spine'] = (46 * d + 8 * w, 0, 0); bd['Neck'] = (24 * d, 0, 0)
        for q in 'LR': bd[f'{q} UpperArm'] = (-126 * d, 0, 0); bd[f'{q} Forearm'] = (-92 * d - 40 * w, 0, 0)
        a.pose((X - 0.1 + 0.5 * hop, g + 0.75 * math.sin(math.pi * hop) * (0 < hop < 1), lerp(Z - 2.6 + 0.9 * run, Z + 1.35, hop)), 24 * w + 150 * d, 'walk' if t < 1.1 else 'idle', t * 1.5, bend=bd, drop=dr)
        k.shoot([X + 3.1 - 0.08 * t, g + 0.95, Z + 5.4], [X - 1.4, g + 1.15, Z - 0.8], 26, focus=(X, g + 0.8, Z + 1.2), fstop=3.0, hand=0.015 + 0.05 * on * math.exp(-max(0, u)), t=t * (1 + 2 * on))
    return k, update


def grate(K, dur):
    """The vent grate, drifted with grey dust. A gloved hand wipes it clear, and under the dust somebody has scratched a triangle in the steel."""
    k = base(K, 0.7, haze=False); X, Z = -79.0, -74.5; g = k.ground_at(X, Z, 30); y = g + 0.78
    st = k.mat('grate', '#74706a', 0.42, 0.85, pack='quicklight/steel', tile=0.7, look=dict(dirt=0.55), tint='#b4aea2'); bright = k.mat('scratch', '#e4e0d8', 0.22, 1.0); hot = k.mat('ventglow', '#1a0602', 1, emit='#ff3c0a', power=0.22)
    k.box((X, y - 0.06, Z), (1.5, 0.12, 1.05), st, bevel=0.012); k.box((X, y - 0.45, Z), (1.36, 0.7, 0.92), st, bevel=0.01); k.box((X, y + 0.003, Z - 0.20), (1.12, 0.006, 0.50), k.mat('hole', '#050403', 1)); k.box((X, y + 0.0065, Z - 0.20), (1.08, 0.002, 0.46), hot)
    for i in range(9): k.box((X, y + 0.020, Z - 0.42 + 0.055 * i), (1.12, 0.008, 0.045), st, pitch=32, bevel=0.002)
    for sx in (-1, 1):
        for sz in (-1, 1): k.lathe((X + sx * 0.68, y, Z + sz * 0.46), [(0, 0), (0.026, 0), (0.026, 0.016), (0.018, 0.020), (0, 0.020)], st, seg=6, smooth=False)
    # The mark: a triangle inside a triangle, cut by hand, each stroke gone over twice.
    r_ = np.random.default_rng(4); c = (X + 0.02, Z + 0.27)
    for s in (0.125, 0.066):
        q = [(c[0] + s * math.sin(i * 2.0944), c[1] + s * math.cos(i * 2.0944) - s * 0.2) for i in range(3)]
        for i in range(3):
            for w in range(2): a, b = [np.array(v) + r_.normal(size=2) * 0.0022 for v in (q[i], q[(i + 1) % 3])]; k.tube([(a[0], y + 0.0004, a[1]), tuple(np.insert((a + b) / 2 + r_.normal(size=2) * 0.0012, 1, y + 0.0004)), (b[0], y + 0.0004, b[1])], 0.0013, bright, seg=4)
    # Dust as a skin of real thickness that thins to nothing where the hand has passed.
    n = 230; xs = np.linspace(-0.72, 0.72, n); zs = np.linspace(-0.02, 0.50, 90); XX, ZZ = np.meshgrid(xs, zs, indexing='ij'); XX, ZZ = XX.ravel(), ZZ.ravel()
    from mathutils import noise
    base_h = np.array([0.0075 + 0.007 * noise.noise(Vector((a * 7, b * 7, 1))) + 0.0025 * noise.noise(Vector((a * 40, b * 40, 2))) + 0.0012 * noise.noise(Vector((a * 120, b * 120, 3))) for a, b in zip(XX, ZZ)]) * np.clip((0.72 - np.abs(XX)) * 9, 0, 1) * np.clip((0.50 - ZZ) * 14, 0, 1) * np.clip((ZZ + 0.02) * 14, 0, 1)
    edge = np.array([0.018 * noise.noise(Vector((a * 14, b * 14, 7))) + 0.007 * noise.noise(Vector((a * 60, b * 60, 8))) for a, b in zip(XX, ZZ)])
    du = k.mat('greydust', '#8f8d8a', 0.98, look=dict(dirt=0.0)); f = [(i * 90 + j, i * 90 + j + 1, (i + 1) * 90 + j + 1, (i + 1) * 90 + j) for i in range(n - 1) for j in range(89)]
    D = k.mesh('dust', [(float(a), 0, float(b)) for a, b in zip(XX, ZZ)], f, du, smooth=True, tile_uv=False); D.location = G((X, y, Z))
    a = k.person('crew-m108'); k.area((X - 1.3, y + 1.1, Z - 0.4), (X, y, Z + 0.2), 26, (0.7, 0.5), '#ffd2a6'); k.area((X + 1.2, y + 1.4, Z + 1.1), (X, y, Z + 0.2), 12, (0.9, 0.9), '#bccbe0')
    def update(t):
        u = ease(t, 0.7, 2.7); hx = lerp(0.62, -0.50, u); w = 0.135
        cut = np.minimum(np.where(XX > hx, np.abs(ZZ - 0.27 - 0.02 * np.sin(XX * 7)) - w, np.hypot(XX - hx, ZZ - 0.27) - w), 9.0) + edge
        ridge = np.exp(-((cut - 0.016) / 0.016) ** 2) * 0.010 * (XX > hx - 0.2) * (0.5 + 8 * np.abs(edge) / 0.07 * 0.3); h = base_h * np.clip(cut / 0.018, 0, 1) + ridge * (cut > 0) - 0.0012 * (cut <= 0.0015) - 0.0004
        D.data.vertices.foreach_set('co', np.stack([XX, -ZZ, h], 1).ravel()); D.data.update()
        out = ease(t, 0.1, 0.7) * (1 - ease(t, 2.9, 3.7))
        # The shoulder travels so that the glove stays on the stroke.
        a.reach('R Hand', (X + hx + 0.02, y + 0.055 + 0.16 * (1 - out), Z + 0.31 + 0.22 * (1 - out)), (X, g, Z + 0.8), 186, 'idle', t, bend={'Spine': (40, 0, 0), 'R UpperArm': (-62, 0, 0), 'R Forearm': (-20, 0, 0), 'Neck': (12, 0, 0), 'L UpperArm': (-6, 0, 8)})
        k.shoot([X - 0.30 + 0.03 * t, y + 0.62 - 0.02 * t, Z - 0.52 + 0.02 * t], [X + 0.0, y + 0.02, Z + 0.24], 30, focus=(X + 0.02, y, Z + 0.27), fstop=4.5, hand=0.004, t=t)
    return k, update


SHOTS = [overheating, evacuate, flash, grate]
