"""Mirrowen, the harbour: canals frozen solid by something poured into them."""
from props import *

DAWN = dict(night=True, horizon='#c9a58e', zenith='#55657c', clouds=0.62, cloud_color='#7f858f', sun=(118, 6), sun_power=2.4, sun_color='#ffc794', sun_size=2.0)
LOOK = dict(dirt=0.7, snow=0.5, wet=0.2, gain=1.1)


def ice(k, name='seaice', milky=0.35, crack=1.0, scale=1.0):
    """Thick harbour ice: glassy where swept, white with trapped air and snow, cut by pressure cracks."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = k._bsdf(m); N, L = m.node_tree.nodes, m.node_tree.links
    geo = N.new('ShaderNodeNewGeometry')
    def noise(s, d=8, r=0.6):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = s * scale; n.inputs['Detail'].default_value = d; n.inputs['Roughness'].default_value = r
        L.new(geo.outputs['Position'], n.inputs['Vector']); return n
    def rng(src, a, b2, lo, hi):
        r = N.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'
        for q, v in zip(('From Min', 'From Max', 'To Min', 'To Max'), (a, b2, lo, hi)): r.inputs[q].default_value = v
        L.new(src, r.inputs[0]); return r.outputs[0]
    def mix(f, a, c):
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; L.new(f, x.inputs[0])
        for i, v in ((6, a), (7, c)):
            if isinstance(v, tuple): x.inputs[i].default_value = (*v, 1)
            else: L.new(v, x.inputs[i])
        return x.outputs[2]
    warp = noise(0.35, 4)
    add = N.new('ShaderNodeVectorMath'); add.operation = 'ADD'; L.new(geo.outputs['Position'], add.inputs[0])
    sc = N.new('ShaderNodeVectorMath'); sc.operation = 'SCALE'; sc.inputs['Scale'].default_value = 1.6 / scale; L.new(warp.outputs['Color'], sc.inputs[0]); L.new(sc.outputs[0], add.inputs[1])
    f = []
    for s, w in ((0.30, 0.018), (0.9, 0.022)):
        v = N.new('ShaderNodeTexVoronoi'); v.feature = 'DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value = s * scale; L.new(add.outputs[0], v.inputs['Vector'])
        f.append(rng(v.outputs['Distance'], 0.0, w, crack, 0.0))
    cr = N.new('ShaderNodeMath'); cr.operation = 'MAXIMUM'; L.new(f[0], cr.inputs[0]); L.new(f[1], cr.inputs[1])
    frost = rng(noise(0.55, 10, 0.68).outputs[0], 0.62 - milky * 0.4, 0.78 - milky * 0.4, 0, 1)
    col = mix(frost, (0.055, 0.115, 0.135), (0.62, 0.70, 0.75))
    col = mix(cr.outputs[0], col, (0.80, 0.86, 0.90))
    L.new(col, b.inputs['Base Color']); L.new(rng(frost, 0, 1, 0.07, 0.6), b.inputs['Roughness'])
    b.inputs['Subsurface Weight'].default_value = 0.25; b.inputs['Subsurface Radius'].default_value = (0.05, 0.12, 0.15)
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.35; bp.inputs['Distance'].default_value = 0.03; L.new(noise(3.5, 8).outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m


def frozen(k, y=-2.35):
    m = ice(k)
    n, R = 60, 260
    o = k.mesh('ice', [(-R, 0, -R), (-R, 0, R), (R, 0, R), (R, 0, -R)], [(0, 1, 2, 3)], m, tile_uv=False)
    return k.place(o, (0, y, 0))


def block_ice(k, p, r, seed, m, flat=0.6, yaw=0):
    o = bpy.data.objects.new('floe', k.rock_mesh(seed, 0.28, 3, flat)); o.data.materials.append(m); k.s.collection.objects.link(o)
    return k.place(o, p, yaw, scale=r)


def set_(K, look=None):
    k = K('mirrowen', look or LOOK); k.sky(**DAWN); k.exposure(0.45)
    k.fog(0.0035, '#d5cdc8', (0, -4, 0), (420, 30, 420), aniso=0.5, patchy=0.6)
    return k


def locked(K, dur):
    """First light over a harbour gone solid: every hull held fast, cracks running between them."""
    k = set_(K); frozen(k)
    k.world_lamps(260, near=(4, 0, -20), reach=70, limit=8)
    k.plume((27, 11.4, 7), 1.0, 16, 0.14, '#e6e4e2', rise=1.4, spread=2.4, lean=(9, 3))
    a = k.person('hand-m112'); b = k.person('town-f017')
    drift = k.mat('drift', '#eef2f6', 0.7, pack='lanternfall/snow', tile=1.2)
    r = np.random.default_rng(4)
    for i in range(26):
        x, z = -6 + 30 * r.random(), -58 + 44 * r.random(); block_ice(k, (x, -2.42, z), 0.3 + 1.1 * r.random() ** 2, i, drift, 0.28, 360 * r.random())
    k.falling('snow', 1300, ((0, -2, -62), (28, 9, -36)), (0.7, 0.2), size=0.011)
    def update(t):
        a.pose((10.4, -2.35, -47.0), 344, 'look', t); b.pose((11.9, -2.35, -46.4), 330, 'idle', t + 3)
        k.shoot([19 - 0.5 * t, 0.9 + 0.12 * t, -59 + 0.35 * t], [3, 1.2, -8], 30, focus=15, fstop=4.0, hand=0.03, t=t)
    return k, update


def quay(K, dur):
    """The lander sets down on the quay beside the trapped supply boats."""
    k = set_(K); frozen(k)
    fly = touchdown(k, (66, 5.16, 76), 205, dust=('#f0f2f5', 0.20), power=4200, rest=500, height=9)
    k.world_lamps(200, near=(50, 0, 60), reach=40, limit=4)
    a = k.person('crew-m104', lamp=60)
    gy = k.ground_at(57.5, 67.5, 40); cy = 5.05
    k.falling('snow', 2000, ((46, 5, 58), (76, 15, 84)), (0.7, 0.2), size=0.011)
    def update(t):
        y = fly(t)
        a.pose((57.5, gy, 67.5), 46, 'idle', t, bend={'R UpperArm': (-100, 0, -20), 'R Forearm': (-40, 30, 0)} if t < 3.4 else None)
        k.shoot([52.5 + 0.1 * t, cy + 1.5, 61.5 + 0.12 * t], [64.6, 6.6 + 0.45 * y, 76], 30, focus=(63, 7, 74), fstop=3.0, hand=0.02, t=t)
    return k, update


def ram(K, dur):
    """The icebreaker drives at the ice, rides up onto it, and slides to a stop. Not a crack."""
    k = set_(K, dict(LOOK, snow=0.3)); W = -2.35
    frozen(k)
    hull = k.mat('hull', '#7c2a1e', 0.5, 0.4, pack='mirrowen/plate', tile=2.2, look=dict(dirt=0.9), tint='#a8483a')
    dark = k.mat('hulldark', '#22262a', 0.6, 0.4, pack='mirrowen/rust', tile=1.8, look=dict(dirt=0.9), tint='#5a5654')
    white = k.mat('house', '#d6d2c8', 0.55, 0.1, pack='mirrowen/plate', tile=1.6, look=dict(dirt=0.8), tint='#f0ece2')
    glass = k.mat('wheelglass', '#0c1114', 0.05, 0.4); steel = k.mat('rail', '#c2beb4', 0.45, 0.8)
    T = empty(k)
    # The hull, frame by frame from stern to stem: flared above the water, cut back at the bow to ride up on ice.
    secs = []
    for i in range(25):
        u = i / 24; z = -8 + 17.5 * u
        w = 3.0 * (1 - max(0, (u - 0.62) / 0.38) ** 2.1) * (0.86 + 0.14 * min(1, u * 5)); keel = -1.9 + 3.6 * max(0, (u - 0.66) / 0.34) ** 1.5; deck = 1.75 + 1.5 * max(0, (u - 0.45) / 0.55) ** 1.6
        w = max(w, 0.05)
        secs.append([(0, keel), (w * 0.55, keel + 0.12), (w * 0.86, keel + (deck - keel) * 0.38), (w * 0.97, keel + (deck - keel) * 0.66), (w * 1.02, deck), (w * 0.98, deck + 0.02), (w * 0.9, deck - 0.12), (0, deck - 0.12)] + [(z,)])
    v, f, n = [], [], 16
    for s in secs:
        z = s[-1][0]; h = s[:-1]
        v += [(x, y, z) for x, y in h] + [(-x, y, z) for x, y in reversed(h)]
    for i in range(24):
        for j in range(n): a, b = i * n + j, i * n + (j + 1) % n; f.append((a, b, b + n, a + n))
    f.append(tuple(range(n)))
    h = k.mesh('tug', v, f, hull, parent=T, smooth=True); h.data.set_sharp_from_angle(angle=math.radians(35))
    for y, r in ((1.35, 0.09), (0.55, 0.07)):
        for sg in (-1, 1):
            c = k.tube([(sg * 2.98 * (1 - max(0, (u - 0.62) / 0.38) ** 2.1), y + 1.4 * max(0, (u - .45) / .55) ** 1.6, -8 + 17.5 * u) for u in np.linspace(0.03, 0.97, 16)], r, dark); c.parent = T
    k.box((0, 2.9, -2.4), (3.8, 2.4, 5.4), white, parent=T, bevel=0.08); k.box((0, 5.1, -1.6), (3.0, 2.0, 3.0), white, parent=T, bevel=0.08); k.box((0, 6.18, -1.6), (3.5, 0.12, 3.5), dark, parent=T)
    k.box((0, 5.4, -0.09), (2.7, 0.8, 0.03), glass, parent=T); [k.box((s * 1.505, 5.4, -1.5), (0.03, 0.8, 2.3), glass, parent=T) for s in (-1, 1)]
    for x in (-0.9, 0, 0.9): k.box((x, 5.4, -0.07), (0.07, 0.86, 0.04), white, parent=T)
    k.cyl((0, 4.0, -4.6), 0.62, 2.9, dark, parent=T); k.cyl((0, 6.2, -4.6), 0.635, 0.4, hull, parent=T); k.cyl((0, 6.2, -1.6), 0.05, 3.2, steel, parent=T, seg=10)
    for u in np.linspace(0.5, 0.93, 8):
        for sg in (-1, 1):
            x = sg * 2.75 * (1 - max(0, (u - 0.62) / 0.38) ** 2.1); y = 1.7 + 1.5 * max(0, (u - .45) / .55) ** 1.6; k.cyl((x, y, -8 + 17.5 * u), 0.022, 0.95, steel, parent=T, seg=8)
    L1 = k.spot((0, 7, 0), (0, 0, 10), 3600, 40, '#fff1d8', 0.1); cab = k.lamp((0, 5.4, -1.6), 90, '#ffd9a0', 0.2)
    smoke, amt = k.plume((0, 7, 0), 0.7, 9, 0.7, '#3b3835', rise=2.6, spread=2.2, lean=(2, -4))
    white2 = k.mat('floe', '#c9d6dc', 0.35, look=dict(dirt=0.05))
    for i, (x, z, r) in enumerate(((3.6, -5, .5), (-3.8, -7, .7), (4.4, -9, .6), (-4.6, -3.5, .45), (3.9, -12, .8))): block_ice(k, (x + 4, W + 0.1, z - 28), r, i, white2, 0.45)
    X, Z = 4, -30
    k.water((X, W + 0.02, Z - 14.5), (8.4, 24), '#0a1214', ripple=0.5, scale=1.2, speed=0.6)
    spray, sp = k.plume((X, W, Z + 6), 2.2, 2.6, 0.35, '#eef2f5', rise=1.8, spread=2.0)
    a = k.person('crew-m101'); b = k.person('hand-m110')
    def update(t):
        z = -5.5 + 7.0 * (1 - (1 - win(t, 0, 3.4)) ** 2.4); up = ease(t, 0.9, 3.0)
        rock = 0.5 * math.exp(-max(0, t - 3.0) * 1.3) * math.sin((t - 3.0) * 4) * (t > 3.0)
        k.place(T, (X, W + 0.35 + 0.95 * up + 0.05 * wob(t, 1), Z + z), 0, -8.5 * up + rock, 1.2 * wob(t * 0.9, 2) * (0.4 + up))
        bow = (X, W + 7.4 + up, Z + z - 0.2); k.aim(L1, bow, (X, W, Z + z + 24)); cab.location = G((X, W + 6.6, Z + z - 1.6))
        smoke.location = G((X, W + 8.0 + 0.4 * up, Z + z - 4.7)); amt(1.2 - 0.5 * ease(t, 3.2, 5)); sp(0.9 * math.exp(-((t - 1.8) / 1.1) ** 2))
        a.pose((X - 0.55, W + 5.0 + 1.9 * up, Z + z + 6.0), 0, 'look', t, bend={'Spine': (18, 0, 0)}) if False else None
        b.pose((X + 7.6, W + 0.02, Z + 15.4), 208, 'look', t); a.pose((X + 8.8, W + 0.02, Z + 16.4), 214, 'idle', t)
        k.shoot([X + 10.2 - 0.12 * t, W + 1.55, Z + 20.6 - 0.12 * t], [X + 1.0, W + 2.9, Z + 3.5], 30, focus=(X + 1, 1, Z + 6), fstop=4.0, hand=0.02 + 0.03 * math.exp(-((t - 1.9) / 0.7) ** 2), t=t)
    for q in list(k.world_objs):
        # The two boathouses stand where the tug runs.
        if q.type == 'MESH' and any(n in q.name for n in ('thaw-shed', 'salt-store')): q.hide_render = True
    return k, update


def chip(K, dur):
    """A chip of the canal ice on a warm iron lid: snowflakes landing round it melt to beads; the chip does not."""
    k = set_(K)
    P = (8, 0.9, 28)
    lid = k.mat('lid', '#2c2a28', 0.45, 0.8, pack='mirrowen/rust', tile=0.35, look=dict(dirt=0.6, wet=0.5), tint='#6d625a')
    k.lathe(P, [(0, -0.05), (0.30, -0.05), (0.31, -0.03), (0.31, 0.0), (0.29, 0.012), (0.26, 0.0), (0, 0.0)], lid, seg=72)
    k.lathe((P[0], P[1] - 0.95, P[2]), [(0.26, 0), (0.29, 0.1), (0.29, 0.9)], lid, seg=60)
    clear = k.mat('chipice', '#d9ecef', 0.16, trans=0.8); clear.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.31
    core = k.mat('chipcore', '#dcebf0', 0.35, look=dict(dirt=0.0))
    c = block_ice(k, (P[0], P[1] + 0.02, P[2]), 0.036, 3, clear, 0.66, 20)
    N, L = clear.node_tree.nodes, clear.node_tree.links
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 55; nz.inputs['Detail'].default_value = 5; bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.5; bp.inputs['Distance'].default_value = 0.004
    L.new(N.new('ShaderNodeNewGeometry').outputs['Position'], nz.inputs['Vector']); L.new(nz.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], N['Principled BSDF'].inputs['Normal'])
    c2 = block_ice(k, (P[0] + 0.004, P[1] + 0.018, P[2]), 0.02, 8, core, 0.6, 50)
    drop = k.mat('drop', '#e8f2f5', 0.02, trans=1.0); drop.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.33
    flake = k.mat('flake', '#f4f8fb', 0.6, emit='#dfe9f2', power=0.12)
    r = np.random.default_rng(12); D = []
    arms = []
    # A six-armed flake with side branches, flat as a real one.
    for i in range(6):
        a = i * math.pi / 3; u = np.array((math.cos(a), math.sin(a)))
        for (s, e, th) in [(0, 1, 0.07)] + [(q, q, 0.05) for q in (0.35, 0.55, 0.75)]:
            if s == e:
                for sg in (-1, 1):
                    d = np.array((math.cos(a + sg * math.pi / 3), math.sin(a + sg * math.pi / 3))); arms.append((u * s, u * s + d * (0.42 * (1.1 - s)), th))
            else: arms.append((u * 0, u * e, th))
    v, f = [], []
    for p0, p1, th in arms:
        d = (p1 - p0) / np.linalg.norm(p1 - p0); nn = np.array((-d[1], d[0])) * th / 2; q = len(v)
        for y in (0, 0.04): v += [(*(p0 - nn), y), (*(p0 + nn), y), (*(p1 + nn * 0.4), y), (*(p1 - nn * 0.4), y)]
        f += [(q, q + 1, q + 2, q + 3), (q + 7, q + 6, q + 5, q + 4)] + [(q + i, q + (i + 1) % 4, q + 4 + (i + 1) % 4, q + 4 + i) for i in range(4)]
    v = [(x, y, z) for x, z, y in v]
    base = k.mesh('flake', v, f, flake); bead = k.lathe((0, 0, 0), [(0, 0), (1.0, 0.0), (1.08, 0.16), (0.95, 0.38), (0.6, 0.55), (0, 0.62)], drop, seg=28)
    for i in range(70):
        a = r.random() * 6.28; d = 0.045 + 0.13 * math.sqrt(r.random())
        fl, be = (base, bead) if i == 0 else (base.copy(), bead.copy())
        if i: k.s.collection.objects.link(fl); k.s.collection.objects.link(be)
        D.append((fl, be, P[0] + d * math.cos(a), P[2] + d * math.sin(a), r.random() * 6.4 - 2.6, 0.0046 + 0.004 * r.random(), r.random() * 60))
    k.area((P[0] - 0.7, P[1] + 0.7, P[2] - 0.6), P, 7, (0.6, 0.6), '#ffd9b4'); k.area((P[0] + 0.8, P[1] + 0.9, P[2] + 0.4), P, 5, (0.8, 0.8), '#cfdcf0')
    def update(t):
        for fl, be, x, z, t0, s, y in D:
            a = t - t0; fall = clamp(1 - a / 0.8); m = ease(a, 1.0, 1.9)
            fl.hide_render = a < 0 or m > 0.97; be.hide_render = m < 0.05
            k.place(fl, (x + 0.05 * fall, P[1] + 0.001 + 0.42 * fall, z + 0.03 * fall), y + 80 * fall, 30 * fall, 20 * fall, max(0.001, s * (1 - 0.75 * m)))
            k.place(be, (x, P[1] + 0.0004, z), 0, scale=max(0.0005, s * 0.62 * m))
        k.shoot([P[0] + 0.16 + 0.006 * t, P[1] + 0.135 - 0.003 * t, P[2] + 0.30], [P[0] + 0.004, P[1] + 0.012, P[2]], 52, focus=(P[0], P[1] + 0.03, P[2] + 0.03), fstop=5.6, hand=0.0006, t=t)
    return k, update


SHOTS = [locked, quay, ram, chip]
