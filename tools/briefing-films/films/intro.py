"""The opening film: the Avalon, the voice at its window, three clues, a guardian, and the way ahead."""
from props import *


def space(k, seed=1, density=0.6):
    """Black sky with real stars: few bright, many faint, a dusty band across it."""
    W = bpy.data.worlds.new('space'); k.s.world = W; W.use_nodes = True; N, L = W.node_tree.nodes, W.node_tree.links; bg = N['Background']; tc = N.new('ShaderNodeTexCoord')
    def noise(s, d=6, r=0.6, src=None): n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = s; n.inputs['Detail'].default_value = d; n.inputs['Roughness'].default_value = r; L.new(src or tc.outputs['Generated'], n.inputs['Vector']); return n.outputs[0]
    def M(op, a, b):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, x in enumerate((a, b)):
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: L.new(x, n.inputs[i])
        return n.outputs[0]
    tot = None
    for s, w, p, ex in ((90, 0.055, 9, 14), (210, 0.10, 1.6, 7), (420, 0.17, 0.35, 5)):
        v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = s; L.new(tc.outputs['Generated'], v.inputs['Vector']); q = N.new('ShaderNodeMapRange')
        for a, b in zip(('From Min', 'From Max', 'To Min', 'To Max'), (0, w, 1, 0)): q.inputs[a].default_value = b
        L.new(v.outputs['Distance'], q.inputs[0]); sp = N.new('ShaderNodeSeparateColor'); L.new(v.outputs['Color'], sp.inputs[0]); c = M('MULTIPLY', M('POWER', q.outputs[0], 2.0), M('MULTIPLY', M('POWER', sp.outputs[0], ex), p)); tot = c if tot is None else M('ADD', tot, c)
    sx = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sx.inputs[0]); d = M('ADD', M('MULTIPLY', sx.outputs[0], 0.45), sx.outputs[2]); band = M('POWER', 2.718, M('MULTIPLY', M('MULTIPLY', d, d), -14.0)); dust = M('MULTIPLY', band, M('POWER', noise(3.2, 12, 0.66), 3.0)); tot = M('ADD', tot, M('MULTIPLY', dust, 0.16))
    cr = N.new('ShaderNodeCombineColor'); L.new(M('MULTIPLY', tot, 0.96), cr.inputs[0]); L.new(M('MULTIPLY', tot, 0.95), cr.inputs[1]); L.new(tot, cr.inputs[2]); L.new(cr.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = density


def sun(k, frm, ship, worlds, power=4.0, color='#fff3e2'):
    """One sun, as two lamps: a ship a few metres off must not throw its shadow on a world thousands of kilometres away, nor one world on another."""
    for objs in [ship] + [[w] for w in worlds]:
        l = bpy.data.lights.new('sun', 'SUN'); l.energy = power; l.color = rgb(color); l.angle = 0.01; o = bpy.data.objects.new('sun', l); k.s.collection.objects.link(o); k.aim(o, frm, (0, 0, 0))
        c = bpy.data.collections.new('lit'); [c.objects.link(x) for x in objs]; o.light_linking.receiver_collection = c; o.light_linking.blocker_collection = c


def avalon(k):
    """The freighter in flight: legs up, ladder in. Returns (it, its length, its middle in game axes)."""
    A = k.craft('AVALON')
    for o in list(A.children):
        if o.name.startswith(('AVALON#31', 'AVALON#32')): bpy.data.objects.remove(o)
    bpy.context.view_layer.update(); C = [o.matrix_world @ Vector(c) for o in A.children if o.type == 'MESH' for c in o.bound_box]; lo, hi = [[f(c[i] for c in C) for i in range(3)] for f in (min, max)]; m = [(a + b) / 2 for a, b in zip(lo, hi)]
    return A, max(b - a for a, b in zip(lo, hi)), (m[0], m[2], -m[1])


def planet(k, p, r, kind, seed=1, air='#8fb4e0', air_power=0.8):
    """A world from orbit: ground by noise at every scale, cloud over it, and a thin rim of air. kind: (low, mid, high, cloud cover, roughness of low ground)."""
    lo, mid, hi, cover, wet = kind; m = bpy.data.materials.new('planet'); m.use_nodes = True; b = k._bsdf(m); N, L = m.node_tree.nodes, m.node_tree.links; tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (seed * 3.1, seed * 1.7, seed * 5.3); L.new(tc.outputs['Object'], mp.inputs[0])
    def noise(s, d=12, rough=0.62, warp=0.0, src=None):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = s; n.inputs['Detail'].default_value = d; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = warp; L.new(src or mp.outputs[0], n.inputs['Vector']); return n.outputs[0]
    h = noise(1.7, 15, 0.64, 0.5); cr = N.new('ShaderNodeValToRGB'); e = cr.color_ramp.elements; e[0].position = 0.40; e[0].color = (*rgb(lo), 1); e[1].position = 0.70; e[1].color = (*rgb(hi), 1); x = cr.color_ramp.elements.new(0.50); x.color = (*rgb(mid), 1); L.new(h, cr.inputs[0])
    cl = N.new('ShaderNodeMapRange'); cl.interpolation_type = 'SMOOTHSTEP'; sq = N.new('ShaderNodeMapping'); sq.inputs['Scale'].default_value = (1, 1, 2.4); L.new(mp.outputs[0], sq.inputs[0])
    for a, v in zip(('From Min', 'From Max', 'To Min', 'To Max'), (0.72 - 0.34 * cover, 0.92 - 0.30 * cover, 0, 0.92)): cl.inputs[a].default_value = v
    L.new(noise(2.6, 15, 0.68, 0.7, sq.outputs[0]), cl.inputs[0]); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(cl.outputs[0], mx.inputs['Factor']); L.new(cr.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (0.82, 0.83, 0.85, 1); L.new(mx.outputs[2], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.85; b.inputs['Specular IOR Level'].default_value = 0.2
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.35; bp.inputs['Distance'].default_value = r * 0.02; L.new(h, bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    bpy.ops.mesh.primitive_uv_sphere_add(segments=160, ring_count=80, radius=r, location=G(p)); o = bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(m); tc.object = None; mp.inputs['Scale'].default_value = (1 / r,) * 3
    # Air: seen only at grazing angles, and only where the sun reaches.
    a = bpy.data.materials.new('air'); a.use_nodes = True; a.surface_render_method = 'BLENDED'; a.use_backface_culling = True; N, L = a.node_tree.nodes, a.node_tree.links; N.remove(k._bsdf(a)); lw = N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = 0.5
    r1 = N.new('ShaderNodeValToRGB'); q = r1.color_ramp.elements; q[0].position = 0.45; q[0].color = (0, 0, 0, 1); q[1].position = 1.0; q[1].color = (0, 0, 0, 1); z = r1.color_ramp.elements.new(0.84); z.color = (0.55 * air_power,) * 3 + (1,); L.new(lw.outputs['Facing'], r1.inputs[0]); df = N.new('ShaderNodeBsdfDiffuse'); df.inputs[0].default_value = (*rgb(air), 1); tr = N.new('ShaderNodeBsdfTransparent'); ms = N.new('ShaderNodeMixShader'); L.new(r1.outputs[0], ms.inputs[0]); L.new(tr.outputs[0], ms.inputs[1]); L.new(df.outputs[0], ms.inputs[2]); L.new(ms.outputs[0], N['Material Output'].inputs[0])
    bpy.ops.mesh.primitive_uv_sphere_add(segments=160, ring_count=80, radius=r * 1.022, location=G(p)); s = bpy.context.object; bpy.ops.object.shade_smooth(); s.data.materials.append(a); s.visible_shadow = False; s.parent = o; s.location = (0, 0, 0)
    return o


SALT = ('#6b6058', '#a3978a', '#d6d0c6', 0.30, 0.8); ICE = ('#5b7383', '#9db0bb', '#e6eaec', 0.40, 0.4); RUST = ('#33211b', '#6d4c3c', '#a58470', 0.12, 0.9); SWAMP = ('#1f2824', '#434a3a', '#77755c', 0.40, 0.3); ASH = ('#1c1a1b', '#3b3534', '#6e625c', 0.20, 0.9); SEA = ('#0e2230', '#2b4650', '#8d8a72', 0.62, 0.2)


def crossing(K, dur):
    """The freighter Avalon under way, a world turning below it."""
    k = K(); space(k, 1); k.exposure(0.1); A, s, mid = avalon(k); P = planet(k, (-120, -560, -420), 520, SEA, 2); sun(k, (60, 34, 14), A.children, [P], power=4.6)
    k.area((-s, 0.2 * s, s * 0.6), (0, 0, 0), 40 * s, (s, s), '#7f9cc4')
    def update(t):
        k.place(A, (-mid[0] - 0.12 * s + 0.035 * s * t, -mid[1], -mid[2]), 0, 0.6 * math.sin(t * 0.5), 1.2 * math.sin(t * 0.4)); P.rotation_euler = (0.2, 0.1, 0.012 * t)
        k.shoot([0.72 * s - 0.02 * s * t, 0.24 * s, 0.98 * s], [0.02 * s, -0.02 * s, 0], 30, hand=0.001 * s, t=t)
    return k, update


def vess(K, dur):
    """The comms bay window from inside. Whoever stands at it is only a shape against the stars."""
    k = K(); space(k, 3); k.exposure(1.1); P = planet(k, (62, -58, -260), 105, ICE, 4); st = k.mat('hullrib', '#33312e', 0.5, 0.6, pack='kettle/metal', tile=1.2, look=dict(dirt=0.6), tint='#7a746a'); fl = k.mat('deck', '#24221f', 0.35, 0.6, pack='kettle/metal', tile=1.0, look=dict(dirt=0.6), tint='#5e5950'); w, h, y0 = 4.4, 2.1, 0.75
    for x, y, a, b in ((-w / 2 - 1.6, 1.7, 3.2, 3.6), (w / 2 + 1.6, 1.7, 3.2, 3.6), (0, y0 / 2, w, y0), (0, y0 + h + 0.4, w, 0.8)): k.box((x, y, -0.15), (a, b, 0.3), st, bevel=0.02)
    for x in (-w / 2, -w / 6, w / 6, w / 2): k.box((x, y0 + h / 2, 0.03), (0.09, h, 0.16), st, bevel=0.012); [k.lathe((x, y0 + 0.15 + 0.36 * i, 0.115), [(0, 0.012), (0.012, 0.01), (0.016, 0)], st, seg=12, pitch=90) for i in range(6)]
    k.box((0, -0.05, 2), (12, 0.1, 5), fl); k.box((0, 3.3, 2), (12, 0.2, 5), st); k.box((0, y0 - 0.02, 0.28), (w + 0.3, 0.09, 0.42), st, bevel=0.015); am = k.mat('lampamber', '#1a0d04', 0.4, emit='#ffa648', power=10)
    k.box((-2.65, 1.0, 0.55), (0.8, 1.05, 0.6), st, bevel=0.02); [k.box((-2.9 + 0.12 * i, 1.30 - 0.13 * j, 0.855), (0.03, 0.018, 0.01), am if (i * 7 + j * 3) % 4 == 0 else st, bevel=0.002) for i in range(5) for j in range(4)]; k.lamp((-2.6, 1.7, 1.1), 3, '#ffa648', 0.1)
    a = k.person('town-m009'); sun(k, (-40, 26, -60), [o for o in k.s.collection.objects if o.type == 'MESH' and o is not P and o.parent is not P], [P], power=3.4)
    def update(t):
        a.pose((0.42, 0, 0.72), 176 - 10 * ease(t, 0.4, 2.6), 'idle', t, bend={'R UpperArm': (16, 0, 0), 'L UpperArm': (16, 0, 0), 'R Forearm': (-24, 30, 0), 'L Forearm': (-24, -30, 0)}); P.rotation_euler = (0.1, 0.3, 0.02 * t)
        k.shoot([-0.55 + 0.05 * t, 1.50, 4.3 - 0.16 * t], [0.12, 1.62, 0], 30, focus=3.4, fstop=3.2, hand=0.008, t=t)
    return k, update


DAY = dict(sun=(215, 30), strength=0.11, sun_power=3.6, sun_color='#fff0d8', clouds=0.4, haze=1.4)


def clue_salt(K, dur):
    """A hand breaks a lump of white salt, and there is a grey metal bead inside."""
    k = K('tallow', dict(dirt=0.4)); k.sky(**DAY); k.exposure(0.0); sp = k.data['spawn']['pos']; X, Z = sp[0] + 3, sp[2] - 3; g = k.ground_at(X, Z, sp[1] + 6); y = g + 0.78; wd = k.mat('table', '#7d6247', 0.7, pack='kettle/wood', tile=0.8, look=dict(dirt=0.7), tint='#c0a184'); sl = k.mat('saltlump', '#f4f2ec', 0.55, look=dict(dirt=0.03)); b = k._bsdf(sl); b.inputs['Subsurface Weight'].default_value = 0.35; b.inputs['Subsurface Radius'].default_value = (0.02, 0.018, 0.015); mt = k.mat('bead', '#a9acb0', 0.16, 1.0); from mathutils import noise
    [k.box((X, y - 0.02, Z - 0.5 + 0.2 * i), (1.6, 0.04, 0.195), wd, bevel=0.004) for i in range(6)]
    # One lump cut into two halves: the outside is weathered, the broken faces are crystal steps.
    H = []
    for s in (-1, 1):
        n, m = 48, 64; v, f = [], []
        for i in range(n + 1):
            th = i / n * math.pi / 2
            for j in range(m): ph = j / m * 6.2832; d = Vector((math.cos(th), math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph))); r = 0.062 * (1 + 0.22 * noise.noise(d * 1.9 * 1 + Vector((s * 0, 3, 1))) + 0.05 * noise.noise(d * 9)); v.append((s * d.x * r, d.y * r * 0.85, d.z * r))
        base_ = len(v) - m; K_ = 20
        for q in range(1, K_ + 1):
            for j in range(m): x, yy, z = v[base_ + j]; u = 1 - q / K_; st_ = round(7 * noise.noise(Vector((yy * u * 45, z * u * 45, 5)))) / 7; v.append((s * -0.0 + 0.006 * st_ * (u < 0.97) - s * 0.014 * max(0, 1 - (u * 0.055 / 0.019) ** 2) ** 0.5 * -1, yy * u, z * u))
        T_ = n + K_
        for i in range(T_):
            for j in range(m): a, c = i * m + j, i * m + (j + 1) % m; f.append((a, c, c + m, a + m) if s > 0 else (a, a + m, c + m, c))
        H.append(k.mesh('half', v, f, sl, smooth=True)); H[-1].data.set_sharp_from_angle(angle=0.5)
    bead = k.lathe((0, 0, 0), [(0, -0.0165)] + [(0.0165 * math.cos(a), 0.0165 * math.sin(a)) for a in np.linspace(-1.45, 1.45, 24)] + [(0, 0.0165)], mt, seg=40); cr = k.scatter((X, y, Z), 0.24, 260, sl, (0.0006, 0.006), 4, top=y + 0.3); k.area((X - 0.7, y + 0.8, Z - 0.2), (X, y, Z), 5, (0.4, 0.4), '#fff2df')
    def update(t):
        u = ease(t, 0.35, 1.2)
        for h_, s in zip(H, (-1, 1)): k.place(h_, (X + s * 0.066 * u, y + 0.050 - 0.004 * u, Z - 0.01 * u), s * 52 * u, 0, s * -6 * u)
        k.place(bead, (X - 0.066 * u + 0.004 * u, y + 0.050 - 0.003 * u, Z - 0.004 * u), 0)
        k.shoot([X + 0.10 - 0.01 * t, y + 0.17, Z + 0.34 - 0.012 * t], [X - 0.012, y + 0.043, Z], 44, focus=(X - 0.03, y + 0.05, Z + 0.02), fstop=6, hand=0.002, t=t)
    return k, update


def clue_tank(K, dur):
    """In air cold enough to furr everything white, one sealed tank stands bare and steaming."""
    import importlib; k, up = importlib.import_module('films.unit04').SHOTS[3](K, 4.8); return k, lambda t: up(t + 1.2)


def clue_iron(K, dur):
    """The foundry ladle tips, and iron goes on pouring."""
    import importlib; k, up = importlib.import_module('films.unit07').SHOTS[2](K, 5.6); return k, lambda t: up(t + 2.0)


def guardian(K, dur):
    """Night in a yard: a welder on a ladder closes the last seam on a thing three storeys high, built out of the works itself."""
    k = K('kettle', dict(dirt=0.7, wet=0.4)); k.sky(**dict(NIGHT, horizon='#3b3f4b', sun_power=0.6)); k.exposure(1.75); sp = k.data['spawn']['pos']; lk = k.data['spawn']['lookAt']; d = np.array((lk[0] - sp[0], lk[2] - sp[2]), float); d /= np.linalg.norm(d); X, Z = sp[0] + d[0] * 7, sp[2] + d[1] * 7; g = k.ground_at(X, Z, sp[1] + 6); k.fog(0.012, '#9aa2ae', (X, g + 8, Z), (120, 26, 120), patchy=0.5)
    yaw = math.degrees(math.atan2(-d[0], -d[1])); R = empty(k, (X, g, Z), yaw); ir = k.mat('hide', '#4a4743', 0.5, 0.75, pack='kettle/metal', tile=1.3, look=dict(dirt=0.8, wet=0.3), tint='#a49c90'); ru = k.mat('hiderust', '#6b4630', 0.75, 0.4, pack='mirrowen/rust', tile=1.1, look=dict(dirt=0.7), tint='#b08a6a'); cy = k.mat('ram', '#a9a8a3', 0.22, 1.0); hose = k.mat('hose', '#161514', 0.55); eye = k.mat('eye', '#120400', 0.3, emit='#ff9a3c', power=0)
    B_ = lambda p, s, m=ir, **q: k.box(p, s, m, parent=R, bevel=0.03, **q); T_ = lambda p, pr, m=ir, **q: k.lathe(p, pr, m, parent=R, **q)
    shell = lambda r, h: [(0, 0), (r * 0.8, 0), (r, r * 0.18), (r, h - r * 0.18), (r * 0.8, h), (0, h)]
    T_((0, 3.5, 0), shell(1.35, 2.9), ir, seg=48); [T_((0, 3.5 + q, 0), [(1.34, -0.07), (1.43, -0.07), (1.43, 0.07), (1.34, 0.07)], ru, seg=48) for q in (0.5, 1.45, 2.4)]; B_((0, 3.25, 0), (2.0, 0.7, 1.4), ru); B_((0, 6.55, 0.1), (3.5, 0.55, 1.3), ir); T_((0, 5.95, 1.15), shell(0.46, 0.85), ru, seg=32); B_((0, 6.72, 1.35), (1.25, 0.16, 0.95), ir, pitch=10); B_((0, 6.02, 1.50), (0.62, 0.20, 0.34), ir); [k.cyl((x, 6.8, -0.75), 0.13, 1.5 + 0.35 * i, ru, parent=R) for i, x in enumerate((-0.55, 0.45))]
    for s in (-1, 1):
        B_((s * 0.8, 2.35, 0), (0.62, 1.7, 0.75), ir); T_((s * 0.8, 1.5, -0.45), [(0, 0), (0.38, 0), (0.38, 0.9), (0, 0.9)], ru, seg=32, pitch=90); B_((s * 0.85, 0.85, 0.1), (0.7, 1.3, 0.9), ru); B_((s * 0.9, 0.16, 0.3), (1.0, 0.32, 1.8), ir); k.cyl((s * 1.22, 1.0, -0.42), 0.09, 1.7, cy, parent=R)
        T_((s * 1.95, 6.0, -0.5), [(0, 0), (0.62, 0), (0.62, 1.05), (0, 1.05)], ru, seg=36, pitch=90); B_((s * 2.15, 5.0, 0.1), (0.62, 1.8, 0.7), ir); T_((s * 2.15, 3.85, -0.35), [(0, 0), (0.40, 0), (0.40, 0.85), (0, 0.85)], ru, seg=32, pitch=90); B_((s * 2.2, 3.0, 0.45), (0.75, 1.7, 0.8), ru, pitch=-14); [B_((s * 2.2 + 0.24 * j, 1.95, 0.80), (0.16, 0.75, 0.22), ir, pitch=12) for j in (-1, 0, 1)]
        k.tube([(s * 0.7, 6.2, -1.2), (s * 1.5, 6.9, -1.3), (s * 2.5, 6.0, -0.9), (s * 2.55, 4.4, -0.5), (s * 2.4, 3.2, 0)], 0.07, hose).parent = R; k.lathe((s * 0.17, 6.42, 1.585), [(0, 0.03), (0.05, 0.02), (0.065, 0)], eye, parent=R, seg=20, pitch=90)
    for i in range(12): a = i * math.pi / 6; k.lathe((1.36 * math.sin(a), 6.15, 1.36 * math.cos(a)), [(0, 0.05), (0.04, 0.05), (0.05, 0)], cy, parent=R, seg=6, smooth=False)
    a = math.radians(yaw); to = lambda x, y, z: (X + x * math.cos(a) + z * math.sin(a), g + y, Z - x * math.sin(a) + z * math.cos(a)); st = k.mat('scaff', '#8d8a80', 0.4, 0.8); dk = k.mat('scaffdeck', '#6a5238', 0.85, pack='kettle/wood', tile=1.0, look=dict(dirt=0.8), tint='#ab8d6c')
    for x in (0.9, 3.1):
        for z in (1.75, 2.85): k.cyl((x, 0, z), 0.03, 5.1, st, parent=R, seg=10)
    [k.box((2.0, y, 2.3), (2.4, 0.05, 1.15), dk, parent=R, bevel=0.004) for y in (2.0, 3.55)]; [k.box((2.0, y, z), (2.3, 0.045, 0.045), st, parent=R, bevel=0.003) for y in (0.4, 4.55, 5.05) for z in (2.85,)]
    P = to(0.95, 4.95, 1.42); ar = k.lamp(P, 0, '#cfe2ff', 0.03); k.sparks(P, 300, (0.4 * math.sin(a), 0.8, 0.4 * math.cos(a)), 1.6, 1.1, '#ffd09a', 70, 0.010, floor=g); tipm = k.mat('arctip', '#000000', 1, emit='#e4efff', power=160); dot = k.lathe((0, 0, 0), [(0, -0.02), (0.02, 0), (0, 0.02)], tipm, seg=12); w = k.person('fire-m134'); wt = k.person('crew-m108'); f1 = to(1.25, 3.58, 2.12); f2 = to(-2.4, 0, 6.6); g2 = k.ground_at(f2[0], f2[2], g + 3)
    _, sm = k.plume(P, 0.10, 2.6, 0.9, '#cfd6e0', rise=0.9, spread=3, amb=0.15); k.spot(to(-7, 5.5, 9.5), to(0, 4.6, 0), 2400, 40, '#ffdcb0', 1.2); k.spot(to(-9, 12, -9), to(0, 5, 0), 3000, 42, '#ffcf9a', 0.6); k.spot(to(8, 7, -6), to(0, 5, 0), 2600, 42, '#9fb6dc', 0.6); se = k._bsdf(eye).inputs['Emission Strength']
    rod = k.cyl((0, 0, 0), 0.008, 0.3, cy, seg=8)
    dot.visible_shadow = rod.visible_shadow = False   # the arc's light sits inside its own tip: with a shadow the tip blocks it, as speckle on the barrel and whole dark frames
    def update(t):
        on = 0 if (t % 2.9) > 2.45 else 0.55 + 0.45 * abs(wob(t * 26, 3)); ar.data.energy = 750 * on; dot.location = G(P); dot.hide_render = not on; sm(0.5 + 0.5 * on)
        w.pose(f1, yaw + 196, 'idle', t, bend={'R UpperArm': (-80, 0, 0), 'R Forearm': (-22, 0, 0), 'L UpperArm': (-62, 0, 0), 'L Forearm': (-46, 0, 0), 'Neck': (6, 0, 0)}); h = w.at('R Hand'); v = np.array(P) - np.array(h); rod.location = G(h); rod.rotation_mode = 'QUATERNION'; rod.rotation_quaternion = Vector(G(v)).to_track_quat('Z', 'Y'); rod.scale = (1, 1, np.linalg.norm(v) / 0.3)
        wt.pose((f2[0], g2, f2[2]), yaw + 176, 'look', t); e = ease(t, 5.2, 5.6) * (0.4 if (int(t * 22) % 3 == 0 and t < 5.9) else 1); se.default_value = 26 * e
        c = to(-3.7 + 0.22 * t, 1.35 + 0.10 * t, 10.2 - 0.18 * t); k.shoot(c, to(0.35, 4.15 + 0.12 * t, 0), 27, focus=9.5, fstop=4, hand=0.02, t=t)
    return k, update


def route(K, dur):
    """The Avalon goes on down the rim, toward one world after another."""
    k = K(); space(k, 5); k.exposure(0.25); W = [planet(k, p, r, kd, 3 + 2 * i, air) for i, (p, r, kd, air) in enumerate([((-150, -196, -330), 190, SALT, '#cfc4b0'), ((330, 60, -900), 88, RUST, '#c89a80'), ((40, 128, -1500), 60, ICE, '#9cc0e0'), ((-420, 170, -1700), 44, SWAMP, '#a8b8a0'), ((620, 250, -2100), 52, ASH, '#a8a4a4')])]; A, size, mid = avalon(k); sun(k, (-70, 26, 6), A.children, W, power=4.6); burn = [k.lamp((0, 0, 0), 900, '#ffb877', 0.5) for _ in range(2)]
    def update(t):
        z = 6 - 3.0 * t - 0.9 * t * t; x = -4 + 1.1 * t + 0.16 * t * t; y = 0.6 + 0.35 * t; k.place(A, (x, y, z), 180 - 6 - 1.2 * t, 1.0 + 0.6 * t, -5 + 0.8 * t)
        for i, l in enumerate(burn): l.location = G((x + (4.5 if i else -4.5), y + 2, z + 19))
        for i, o in enumerate(W): o.rotation_euler = (0.15 * i, 0.2, (0.006 if i == 0 else 0.012) * t + i)
        k.shoot([-13 + 0.5 * t, 11.5 - 0.2 * t, 48 - 0.6 * t], [6 + 1.2 * t, 5 + 1.6 * t, -40], 30, hand=0.05, t=t)
    return k, update


SHOTS = [[(crossing, 3.3), (vess, 3.1)], [(clue_salt, 2.6), (clue_tank, 2.5), (clue_iron, 2.5)], guardian, route]
