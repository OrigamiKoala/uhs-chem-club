"""Verdigris, the marsh radio fort: green acid runoff, a storm, and metal being eaten away."""
from props import *

STORM = dict(night=True, horizon='#7d877f', zenith='#3b444a', clouds=0.95, cloud_color='#4c555a', sun=(214, 30), sun_power=0.6, sun_color='#dfe8e0', sun_size=14)
LOOK = dict(dirt=0.7, wet=0.5, gain=1.3)


def base(K, ev=0.75, haze=True):
    k = K('verdigris', LOOK); k.sky(**STORM); k.exposure(ev)
    if haze: k.fog(0.0042, '#a9b4ab', (0, 0, 0), (420, 40, 420), patchy=0.6)
    return k


def acid(k, name='acid', glowing=0.0):
    m = k.mat(name, '#3f7a1e', 0.08, trans=0.35); b = k._bsdf(m); b.inputs['Subsurface Weight'].default_value = 0.4; b.inputs['Subsurface Radius'].default_value = (0.05, 0.2, 0.03)
    return m


def runoff(K, dur):
    """A concrete outfall pours green liquor into the marsh under the fort's walls; the reeds round it are dead."""
    k = base(K, 1.45); X, Z, W = 58.0, 14.0, -0.55
    con = k.mat('headwall', '#7e7c74', 0.9, pack='kettle/concrete', tile=1.8, look=dict(dirt=0.6, wet=0.15, gain=1.5), tint='#d8d4c6'); ir = k.mat('outpipe', '#4b3c30', 0.7, 0.6, pack='mirrowen/rust', tile=0.8, look=dict(dirt=0.8, wet=0.5), tint='#9a7c62')
    k.box((X - 0.6, W + 0.9, Z), (0.7, 3.6, 5.0), con, bevel=0.03); [k.box((X + 0.5, W + 0.35, Z + s * 2.3), (2.2, 2.2, 0.4), con, bevel=0.03) for s in (-1, 1)]
    k.lathe((X - 0.4, W + 1.65, Z), [(0.46, -1), (0.46, 1.1), (0.54, 1.1), (0.54, 0.98), (0.50, 0.98), (0.50, -1)], ir, seg=48, roll=90)
    # The fall: a sheet of liquor bending over the lip, thinning as it drops, carrying ropes of brightness down with it.
    n, mm = 40, 18; v, f = [], []
    for i in range(n + 1):
        u = i / n; tt = u * 0.60
        for j in range(mm + 1):
            q = (j / mm - 0.5) * 2; w = 0.36 * (1 - 0.35 * u); v.append((0.62 + 2.1 * tt - 0.05 * q * q, 1.36 - 4.9 * tt * tt * 1.12 - 0.12 * (1 - q * q) * (1 - u), q * w))
    for i in range(n):
        for j in range(mm): a = i * (mm + 1) + j; f.append((a, a + 1, a + mm + 2, a + mm + 1))
    m = acid(k); N, L = m.node_tree.nodes, m.node_tree.links; b = k._bsdf(m); tc = N.new('ShaderNodeTexCoord'); tm = N.new('ShaderNodeValue'); k.t_nodes.append((tm.outputs[0], 3.4)); cx = N.new('ShaderNodeCombineXYZ'); L.new(tm.outputs[0], cx.inputs[2]); ad = N.new('ShaderNodeVectorMath'); ad.operation = 'ADD'; L.new(tc.outputs['Object'], ad.inputs[0]); L.new(cx.outputs[0], ad.inputs[1])
    mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 9, 1.4); L.new(ad.outputs[0], mp.inputs[0]); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.2; nz.inputs['Detail'].default_value = 3; L.new(mp.outputs[0], nz.inputs['Vector']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.5; b.inputs['Roughness'].default_value = 0.32; b.inputs['Transmission Weight'].default_value = 0; bp.inputs['Distance'].default_value = 0.09; L.new(nz.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = 0.42; cr.color_ramp.elements[0].color = (*rgb('#5c9a2a'), 1); cr.color_ramp.elements[1].position = 0.68; cr.color_ramp.elements[1].color = (*rgb('#dcebaa'), 1); L.new(nz.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], b.inputs['Base Color'])
    k.mesh('fall', v, f, m, smooth=True, tile_uv=False).location = G((X, W, Z))
    # The stain spreads on the marsh water, bright at the fall and thinning to brown.
    s, N, L, noise, maths, smooth = shader('stain'); geo = N.new('ShaderNodeNewGeometry'); d = N.new('ShaderNodeVectorMath'); d.operation = 'DISTANCE'; L.new(geo.outputs['Position'], d.inputs[0]); d.inputs[1].default_value = G((X + 1.8, W, Z)); tm = N.new('ShaderNodeValue'); k.t_nodes.append((tm.outputs[0], 0.12))
    a_ = smooth(maths('ADD', maths('MULTIPLY', d.outputs['Value'], 0.085), maths('MULTIPLY', noise(geo.outputs['Position'], 0.55, 8, None, tm.outputs[0]), 0.9)), 0.50, 1.05, 0.93, 0)
    pb = N.new('ShaderNodeBsdfPrincipled'); pb.inputs['Base Color'].default_value = (*rgb('#6fa32c'), 1); pb.inputs['Roughness'].default_value = 0.10; tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader'); L.new(a_, mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(pb.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N['Material Output'].inputs[0])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.35; bp.inputs['Distance'].default_value = 0.05; L.new(noise(geo.outputs['Position'], 3.4, 5, None, tm.outputs[0]), bp.inputs['Height']); L.new(bp.outputs[0], pb.inputs['Normal'])
    k.mesh('stain', [(X - 6, W + 0.03, Z - 16), (X + 20, W + 0.03, Z - 16), (X + 20, W + 0.03, Z + 16), (X - 6, W + 0.03, Z + 16)], [(0, 3, 2, 1)], s, tile_uv=False)
    foam = k.mat('foam', '#dfe6c4', 0.7, look=dict(dirt=0.1)); r = np.random.default_rng(3); FB = [(X + 1.9 + 0.5 * r.normal(), Z + 0.5 * r.normal(), 0.03 + 0.07 * r.random() ** 2, r.random() * 9, r.random()) for _ in range(150)]; ob = []
    ball = k.lathe((0, 0, 0), [(0, -0.4), (0.7, -0.3), (1, 0.1), (0.7, 0.6), (0, 0.8)], foam, seg=12)
    for i in range(len(FB)): o = ball if i == 0 else ball.copy(); ob.append(o); i and k.s.collection.objects.link(o)
    k.fine(48, '8', 128); _, am = k.plume((X + 1.9, W + 0.05, Z), 1.5, 3.4, 0.12, '#dde6cc', rise=0.8, spread=1.5, lean=(0.5, 0.2), churn=1.1, soft=0.25, amb=0.22)
    k.falling('rain', 1300, ((X, -1, Z - 9), (X + 13, 8, Z + 9)), (0.8, 0.4))
    def update(t):
        for o, (x, z, s, p, q) in zip(ob, FB):
            u = (t * 0.42 + p) % 1; a = math.atan2(z - Z, x - X - 1.9); k.place(o, (x + u * 1.7 * math.cos(a), W + 0.03, z + u * 1.7 * math.sin(a)), 0, scale=s * (0.3 + math.sin(math.pi * u)) * 0.9)
        k.shoot([X + 8.6 - 0.18 * t, W + 1.7 + 0.03 * t, Z + 5.4 - 0.12 * t], [X + 0.1, W + 2.15, Z - 0.7], 28, focus=(X + 1.4, 0, Z), fstop=4.5, hand=0.015, t=t)
    return k, update


def storm(K, dur):
    """The lander comes down on the marsh stage in the rain; lightning stands behind the fort."""
    k = base(K, 0.8); k.fine(160, '8', 128); fly = touchdown(k, (77, 0.12, 55), 118, dust=('#c9d2cc', 0.22), power=6000, rest=900, height=11)
    B = [bolt(k, (-120, 170, -260), (-70, 4, -250), 3, 0.7, 0.10, forks=5, power=60), bolt(k, (40, 190, -300), (84, 4, -290), 8, 0.7, 0.10, forks=5, power=60)]
    F = k.spot((-60, 160, -200), (60, 0, 40), 0, 80, '#cfdcff', 6); a = k.person('crew-m107', lamp=50); g = k.ground_at(85.5, 62.0, 4)
    k.falling('rain', 4200, ((66, 0, 46), (94, 14, 76)), (1.8, 0.8))
    def update(t):
        y = fly(t); on = [any(u < t < u + 0.07 for u in q) for q in ((1.12, 1.24), (3.05, 3.2, 3.34))]
        for b, o in zip(B, on): show(b, o)
        dec = max([math.exp(-(t - u) * 9) for u in (1.12, 1.24, 3.05, 3.2, 3.34) if t >= u] or [0]); F.data.energy = 5e6 * dec
        a.pose((85.5, g, 62.0), 232, 'idle', t, bend={'R UpperArm': (-92, 0, 0), 'R Forearm': (-88, 40, 0), 'Spine': (10, 0, 0)})
        k.shoot([88.6 - 0.1 * t, g + 1.5, 67.6 - 0.1 * t], [76.0, 2.9 + 0.42 * y, 52], 26, focus=(80, 2, 57), fstop=3.5, hand=0.03, t=t)
    return k, update


def bagmesh(k):
    from mathutils import noise
    m = k.mat('sack', '#8b7a58', 0.95, pack='kettle/concrete', tile=0.28, look=dict(dirt=0.4, gain=1.4), tint='#dcc89c'); n, r = 22, 14; v, f = [], []
    for i in range(n + 1):
        u = i / n * 2 - 1; w = (1 - abs(u) ** 5) ** 0.5
        for j in range(r):
            a = j / r * 2 * math.pi; q = 1 + 0.10 * noise.noise(Vector((u * 3, math.cos(a) * 2, math.sin(a) * 2)))
            v.append((u * 0.31, math.sin(a) * 0.085 * w * q, math.cos(a) * 0.19 * (0.35 + 0.65 * w) * q))
    for i in range(n):
        for j in range(r): a, b = i * r + j, i * r + (j + 1) % r; f.append((a, b, b + r, a + r))
    return k.mesh('sack', v, f, m, smooth=True)


def sandbags(K, dur):
    """A line of crew swing sandbags hand to hand along the stage and up onto the wall they are building."""
    k = base(K, 0.85); g = k.ground_at(70, 47.5, 4); X, Z = 68.0, 47.0; bag = bagmesh(k); r = np.random.default_rng(1); first = True
    for row in range(5):
        for i in range(9 - row):
            o = bag.copy(); k.s.collection.objects.link(o); k.place(o, (X - 1.0 - 0.02 * row + 0.03 * r.normal(), g + 0.08 + 0.145 * row, Z - 2.6 + (i + 0.5 * (row % 2) + row * 0.3) * 0.60), 90 + 6 * r.normal(), 2 * r.normal(), 3 * r.normal())
    who = [k.person(n) for n in ('crew-m108', 'yard-m106', 'crew-m103', 'crew-f101')]; at = [(X + 0.1, Z - 0.2), (X + 1.55, Z + 0.1), (X + 3.0, Z - 0.1), (X + 4.45, Z + 0.15)]; on = [max(k.ground_at(x + e, z, 3) for e in (-0.2, 0, 0.2)) for x, z in at]
    fly_ = [bag, bag.copy(), bag.copy(), bag.copy()]; [k.s.collection.objects.link(o) for o in fly_[1:]]
    k.falling('rain', 2600, ((X - 2, g, Z - 4), (X + 8, g + 7, Z + 8)), (1.8, 0.6))
    k.spot((X + 6, g + 6, Z + 7), (X + 1, g + 0.8, Z), 1500, 44, '#e9f0f2', 0.5); lantern(k, (X - 1.0, g + 0.81, Z - 1.4), 70)
    T = 1.45
    def update(t):
        ph = (t % T) / T; s = math.cos(ph * 2 * math.pi)
        for i, (p, (x, z)) in enumerate(zip(who, at)):
            sg = s if i % 2 == 0 else -s; lean = 34 * sg
            p.pose((x, on[i], z), 0, 'idle', t + i, bend={'Spine': (16, lean, 0), 'R UpperArm': (-40, 0, 0), 'L UpperArm': (-40, 0, 0), 'R Forearm': (-46, 0, 0), 'L Forearm': (-46, 0, 0), 'L Thigh': (0, 0, 7), 'R Thigh': (0, 0, -7)})
        for i, o in enumerate(fly_):
            u = (t / T + i) % 4; j = int(u); q = u - j
            if j >= 3:
                a = who[0]; h = [(m + n) / 2 for m, n in zip(a.at('R Hand'), a.at('L Hand'))]; c = [lerp(h[0], X - 1.0, ease(q, 0, .5)), lerp(h[1], g + 0.80, ease(q, 0.1, .5)), lerp(h[2], Z - 0.4, ease(q, 0, .5))]; o.hide_render = q > 0.96
            else:
                a, b = who[3 - j], who[2 - j]; ha, hb = [[(m + n) / 2 for m, n in zip(w.at('R Hand'), w.at('L Hand'))] for w in (a, b)]; c = mix3(ha, hb, ease(q, 0.25, 0.75)); o.hide_render = False
            k.place(o, (c[0], c[1] + 0.02, c[2]), 0, 4 * math.sin(t * 7 + i), 6 * math.cos(t * 5 + i))
        k.shoot([X - 1.9 + 0.06 * t, g + 1.35, Z + 4.4 - 0.05 * t], [X + 1.5, g + 0.98, Z], 27, focus=(X + 0.6, g + 1, Z), fstop=3.2, hand=0.02, t=t)
    return k, update


def snap(K, dur):
    """At the foot of the radio mast the acid has reached the bolts. They fizz, the last strands part, and the guy wire goes."""
    k = base(K, 0.7, haze=False); k.fine(9); X, Z = 72.0, 47.5; g = k.ground_at(X, Z, 4)
    con = k.mat('plinth', '#7e7c74', 0.9, pack='kettle/concrete', tile=0.8, look=dict(dirt=0.7, wet=0.0), tint='#b5b1a4'); st = k.mat('eaten', '#6d5a46', 0.75, 0.5, pack='mirrowen/rust', tile=0.35, look=dict(dirt=0.7, wet=0.5), tint='#b89a78'); wire = k.mat('wirerope', '#77736a', 0.45, 0.85)
    k.box((X, g + 0.12, Z), (0.9, 0.24, 0.7), con, bevel=0.02); k.box((X, g + 0.255, Z), (0.46, 0.03, 0.34), st, bevel=0.004)
    BL = [(X + a, Z + b) for a in (-0.17, 0.17) for b in (-0.11, 0.11)]
    for x, z in BL: k.lathe((x, g + 0.27, z), [(0, 0), (0.030, 0), (0.030, 0.022), (0.016, 0.024), (0.013, 0.055), (0, 0.058)], st, seg=6, smooth=False)
    [k.box((X + s * 0.032, g + 0.34, Z), (0.016, 0.16, 0.12), st, bevel=0.004) for s in (-1, 1)]; k.cyl((X - 0.06, g + 0.37, Z), 0.013, 0.12, st, roll=90)
    # The spill: a ragged film of liquor on the plate and the concrete.
    pud, N, L, noise, maths, smooth = shader('puddle'); geo = N.new('ShaderNodeNewGeometry'); d = N.new('ShaderNodeVectorMath'); d.operation = 'DISTANCE'; L.new(geo.outputs['Position'], d.inputs[0]); d.inputs[1].default_value = G((X + 0.05, g + 0.26, Z + 0.04))
    al = smooth(maths('ADD', d.outputs['Value'], maths('MULTIPLY', noise(geo.outputs['Position'], 7, 5), 0.42)), 0.40, 0.43, 0.62, 0)
    pb = N.new('ShaderNodeBsdfPrincipled'); pb.inputs['Base Color'].default_value = (*rgb('#6d8f2e'), 1); pb.inputs['Roughness'].default_value = 0.04; tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader'); L.new(al, mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(pb.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N['Material Output'].inputs[0])
    for w, dd, y in ((0.46, 0.34, 0.2715), (0.89, 0.69, 0.2415)): k.mesh('spill', [(X - w / 2, g + y, Z - dd / 2), (X - w / 2, g + y, Z + dd / 2), (X + w / 2, g + y, Z + dd / 2), (X + w / 2, g + y, Z - dd / 2)], [(0, 1, 2, 3)], pud, tile_uv=False)
    # Turnbuckle and rope: strand by strand until it lets go.
    D = np.array((-0.62, 0.78, 0.05)); D /= np.linalg.norm(D); O = np.array((X, g + 0.385, Z))
    k.cyl(tuple(O), 0.018, 0.16, wire).rotation_euler = (0, math.atan2(D[0], D[1]), 0); [k.cyl(tuple(O + D * q), 0.012, 0.30, wire).__setattr__('rotation_euler', (0, math.atan2(D[0], D[1]), 0)) for q in (0.12,)]
    Tn = 2.55; cut = 0.52
    lo = k.tube([tuple(O + D * q) for q in (0.38, 0.45, cut)], 0.012, wire)
    N_ = 26; hi = bpy.data.curves.new('whip', 'CURVE'); hi.dimensions = '3D'; hi.bevel_depth = 0.012; hi.bevel_resolution = 2; sp = hi.splines.new('POLY'); sp.points.add(N_ - 1); hi.materials.append(wire); ho = bpy.data.objects.new('whip', hi); k.s.collection.objects.link(ho)
    r = np.random.default_rng(5); ST = []
    for i in range(16):
        a = i / 16 * 6.283; c = np.array((math.cos(a) * 0.010, 0, math.sin(a) * 0.010)); o = k.tube([tuple(O + D * (cut - 0.02) + c * 0.6), tuple(O + D * (cut + 0.03) + c * (2.4 + 2 * r.random())), tuple(O + D * (cut + 0.05 + 0.03 * r.random()) + c * (4 + 5 * r.random()))], 0.0018, wire, seg=5); ST.append((o, 0.5 + 2.0 * i / 16))
    foam = k.mat('fizz', '#e3ead0', 0.25); ball = k.lathe((0, 0, 0), [(0, -0.6), (0.8, -0.4), (1, 0), (0.7, 0.6), (0, 0.9)], foam, seg=10); FZ = []
    for i in range(170):
        x, z = BL[i % 4]; a = r.random() * 6.283; d = 0.028 + 0.030 * r.random(); o = ball if i == 0 else ball.copy(); i and k.s.collection.objects.link(o); FZ.append((o, x + d * math.cos(a), z + d * math.sin(a), 0.002 + 0.006 * r.random() ** 2, r.random() * 9, 1.2 + 2 * r.random()))
    pl = [k.plume((x, g + 0.28, z), 0.035, 0.40, 5.0, '#e6eedb', rise=0.25, spread=2.6, churn=1.8, soft=0.42, amb=0.30)[1] for x, z in BL[1:4]]
    k.sparks(tuple(O + D * cut), 60, (0.2, 1.2, 0.3), 1.3, 0.5, '#ffd9a0', 40, 0.0022, Tn, Tn + 0.05, floor=g)
    k.spot((X + 1.6, g + 2.2, Z + 1.4), (X, g + 0.3, Z), 150, 30, '#eaf2f0', 0.15); k.area((X - 1.2, g + 1.0, Z - 0.7), (X, g + 0.3, Z), 14, (0.6, 0.6), '#c4d8d4')
    k.falling('rain', 700, ((X - 1.5, g, Z - 1.5), (X + 1.5, g + 3, Z + 1.2)), (0.5, 0.2))
    def update(t):
        for o, x, z, s, p, q in FZ: u = (t * q + p) % 1; k.place(o, (x, g + 0.274 + s * u, z), 0, scale=s * (u ** 0.5 if u < 0.92 else 0))
        [f(0.8 + 0.3 * wob(t * 2, i)) for i, f in enumerate(pl)]
        go = max(0, t - Tn); tremble = 0.0016 * math.sin(t * 95) * (t < Tn) * ease(t, 1.2, Tn)
        for i in range(N_):
            q = i / (N_ - 1); s = cut + q * 3.6
            c = O + D * (s + (go * 9.0) * (go > 0)) + np.array((0, 0, 1.0)) * tremble * (1 - q)
            if go > 0: w = 0.55 * math.exp(-q * 1.6) * min(1, go * 9); c = c + np.array((0.8, 0.3, 0.5)) * w * math.sin(q * 11 - go * 30)
            sp.points[i].co = (*G(c), 1)
        ho.hide_render = go > 0.7
        for o, t0 in ST: o.hide_render = t < t0
        j = 0.03 * math.exp(-go * 7) * (go > 0)
        k.shoot([X + 0.72 - 0.04 * t, g + 0.72, Z + 0.98 - 0.03 * t], [X - 0.03, g + 0.42 + 0.06 * ease(t, 2.5, 2.8), Z], 42, focus=lerp(1.12, 1.24, ease(t, 1.2, 2.0)), fstop=4.0, hand=0.003 + j, t=t * (1 + 3 * (go > 0)))
    return k, update


SHOTS = [runoff, storm, sandbags, snap]
