"""props.py: things more than one film puts on set, and skies more than one film stands under."""
from kit import *

NIGHT = dict(night=True, horizon='#2a2f3a', zenith='#0a0d14', clouds=0.55, cloud_color='#2b2f38', sun=(215, 32), sun_power=0.25, sun_color='#a9bfe6', sun_size=1.5)
DUSK = dict(night=True, horizon='#8a7a70', zenith='#1c2430', clouds=0.5, cloud_color='#4a4a52', sun=(250, 7), sun_power=1.0, sun_color='#ffb27a', sun_size=1.0)
OVERCAST = dict(night=True, horizon='#b9bfc6', zenith='#6f7780', clouds=0.95, cloud_color='#7d848c', sun=(200, 40), sun_power=0.7, sun_color='#eef2f6', sun_size=12)

HOLD = {'R UpperArm': (-28, 0, -6), 'L UpperArm': (-28, 0, 6), 'R Forearm': (-78, 8, 0), 'L Forearm': (-78, -8, 0)}
REACH = {'R UpperArm': (-62, 0, 0), 'L UpperArm': (-58, 0, 0), 'R Forearm': (-72, 6, 0), 'L Forearm': (-68, -6, 0), 'Spine': (12, 0, 0)}


def empty(k, p=(0, 0, 0), yaw=0):
    e = bpy.data.objects.new('set', None)
    k.s.collection.objects.link(e)
    return k.place(e, p, yaw)


def kneel(u=1.0, reach=0.0, low=0.0):
    """Down on the right knee. Returns (bend, drop) for Person.pose; reach 0..1 puts the right hand out to the ground."""
    b = {'L Thigh': (-88 * u, 0, 0), 'L Calf': (88 * u, 0, 0), 'R Thigh': (-4 * u, 0, 0), 'R Calf': (84 * u, 0, 0), 'L Foot': (0, 0, 0), 'R Foot': (50 * u, 0, 0),
         'Spine': ((14 + 22 * reach) * u, 0, 0), 'Neck': (12 * u, 0, 0),
         'R UpperArm': ((-20 - 42 * reach) * u, 0, 0), 'R Forearm': ((-40 - 22 * reach) * u, 0, 0), 'L UpperArm': (-34 * u, 0, 6 * u), 'L Forearm': (-62 * u, 0, 0)}
    return b, (0.43 + low) * u


def lantern(k, p, power=110, color='#ffd0a0'):
    """A storm lantern standing at p. Returns its light."""
    x, y, z = p
    brass = k.mat('lantern', '#3a3026', 0.5, 0.8); wick = k.mat('wick', '#000000', 1, emit='#ffb45e', power=45)
    k.cyl((x, y, z), 0.085, 0.04, brass); k.cyl((x, y + 0.2, z), 0.075, 0.05, brass); k.cyl((x, y + 0.04, z), 0.022, 0.13, wick)
    for i in range(4): k.cyl((x + 0.066 * math.cos(i * 1.571), y + 0.02, z + 0.066 * math.sin(i * 1.571)), 0.005, 0.2, brass, seg=8)
    k.tube([(x - 0.07, y + 0.24, z), (x - 0.06, y + 0.34, z), (x + 0.06, y + 0.34, z), (x + 0.07, y + 0.24, z)], 0.006, brass)
    return k.lamp((x, y + 0.11, z), power, color, 0.05)


def crate(k, p, yaw, w=1.5, h=0.85, d=0.95, wood=None):
    e = empty(k, p, yaw)
    wood = wood or k.mat('crate', '#6a5238', 0.85, pack='lanternfall/timber', tile=1.1, look=dict(dirt=0.8, wet=0.3))
    for y in np.arange(0.09, h, 0.175):
        for s in (-1, 1):
            k.box((0, y, s * d / 2), (w, 0.155, 0.028), wood, bevel=0.004, parent=e)
            k.box((s * w / 2, y, 0), (0.028, 0.155, d), wood, bevel=0.004, parent=e)
    for sx in (-1, 1):
        for sz in (-1, 1): k.box((sx * (w / 2 - 0.05), h / 2, sz * (d / 2 + 0.02)), (0.09, h, 0.03), wood, bevel=0.004, parent=e)
    k.box((0, 0.05, 0), (w, 0.04, d), wood, parent=e)
    return e


def jets(k, L):
    """The lander's burners. Returns set(amount 0..1, t)."""
    # A flame is brightest at the nozzle and thins to nothing along its length and at its edges.
    m = bpy.data.materials.new('jet'); m.use_nodes = True; m.surface_render_method = 'BLENDED'
    N, Lk = m.node_tree.nodes, m.node_tree.links; N.remove(k._bsdf(m))
    em = N.new('ShaderNodeEmission'); em.inputs[0].default_value = (*rgb('#ffc890'), 1); em.inputs[1].default_value = 6
    tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader')
    tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); Lk.new(tc.outputs['Object'], sp.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHERSTEP'
    for q, v in zip(('From Min', 'From Max', 'To Min', 'To Max'), (-1.9, 0.15, 0, 0.75)): mr.inputs[q].default_value = v
    Lk.new(sp.outputs[2], mr.inputs[0])
    lw = N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = 0.35
    inv = N.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; Lk.new(lw.outputs['Facing'], inv.inputs[1])
    ml = N.new('ShaderNodeMath'); ml.operation = 'MULTIPLY'; Lk.new(mr.outputs[0], ml.inputs[0]); Lk.new(inv.outputs[0], ml.inputs[1])
    Lk.new(ml.outputs[0], mx.inputs[0]); Lk.new(tr.outputs[0], mx.inputs[1]); Lk.new(em.outputs[0], mx.inputs[2]); Lk.new(mx.outputs[0], N['Material Output'].inputs[0])
    js = [k.lathe((s * 1.9, 1.2, -2.6), [(0.11, 0), (0.13, -0.3), (0.115, -0.8), (0.07, -1.5), (0, -2.1)], m, parent=L) for s in (-1, 1)]
    def set_(a, t):
        for j in js:
            j.scale = (1, 1, max(0.01, a * (0.85 + 0.15 * math.sin(t * 60)))); j.hide_render = a < 0.03
    return set_


def touchdown(k, p, yaw, dust=('#cfd4da', 0.18), power=6500, rest=900, height=11, end=3.7, start=-1.2, wash=5.5):
    """The lander setting down at p. Returns fly(t) -> height above the ground."""
    L = k.craft('LANDER'); burn = jets(k, L)
    under = k.lamp((p[0], p[1] + 2, p[2]), power, '#ffd2a4', 0.5)
    _, amt = k.plume((p[0], p[1] + 0.05, p[2]), wash, wash * 0.9, dust[1], dust[0], rise=1.4, spread=2.6, churn=1.2)
    def fly(t):
        y = height * (1 - ease(t, start, end)) ** 1.35
        on = 1 - ease(t, end - 0.1, end + 0.6)
        k.place(L, (p[0], p[1] + y, p[2]), yaw=yaw + 6 * (1 - win(t, 0, end)), pitch=1.2 * wob(t, 3) * min(1, y), roll=1.6 * wob(t, 4) * min(1, y))
        burn(on, t)
        under.location = G((p[0], p[1] + y + 0.9, p[2])); under.data.energy = power * on + rest
        amt(clamp(1.6 - y / 6) * (1 - 0.8 * ease(t, end - 0.3, end + 1.4)))
        return y
    fly.lander = L
    return fly


def bismuth(k, p, size=0.05, seed=1):
    """A lump of bismuth: stepped, hollow-faced crystals grown into each other, their oxide skin in thin-film colours."""
    m = bpy.data.materials.new('bismuth'); m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links; b = k._bsdf(m)
    b.inputs['Metallic'].default_value = 1; b.inputs['Roughness'].default_value = 0.34
    geo = N.new('ShaderNodeNewGeometry'); lw = N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = 0.45
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 0.8 / size; n.inputs['Detail'].default_value = 3; L.new(geo.outputs['Position'], n.inputs['Vector'])
    a = N.new('ShaderNodeMath'); a.operation = 'ADD'; L.new(n.outputs[0], a.inputs[0])
    q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; q.inputs[1].default_value = 0.35; L.new(lw.outputs['Facing'], q.inputs[0]); L.new(q.outputs[0], a.inputs[1])
    r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = 0.36; r.color_ramp.elements[1].position = 0.86
    r.color_ramp.elements[0].color = (*rgb('#d8c8a4'), 1); r.color_ramp.elements[1].color = (*rgb('#dccbb4'), 1)
    for pos, c in ((0.46, '#d8b468'), (0.54, '#c07f92'), (0.62, '#7f93cc'), (0.70, '#78bab2'), (0.78, '#c8c488')):
        e = r.color_ramp.elements.new(pos); e.color = (*rgb(c), 1)
    L.new(a.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color'])
    root = empty(k, p); rg = np.random.default_rng(seed)
    # One crystal, unit size: each face a staircase of square frames going in, as the edges outgrow the middle.
    V, F, steps = [], [], 6
    for ax in range(3):
        o = [q2 for q2 in range(3) if q2 != ax]
        for sg in (-1, 1):
            for i in range(steps):
                h = 1 - i / steps * 0.86; w = 0.86 / steps; dep = sg * (0.5 - 0.04 * i)
                for u, v, lu, lv in ((0, h / 2 - w / 4, h, w / 2), (0, -h / 2 + w / 4, h, w / 2), (h / 2 - w / 4, 0, w / 2, h - w), (-h / 2 + w / 4, 0, w / 2, h - w)):
                    P = np.zeros(3); S = np.zeros(3); P[ax] = dep; P[o[0]] = u; P[o[1]] = v; S[ax] = 0.08; S[o[0]] = lu; S[o[1]] = lv
                    n0 = len(V)
                    V += [P + S / 2 * np.array((x, y, z)) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
                    F += [[n0 + q2 for q2 in f] for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))]
    one = k.mesh('crystal', V, F, m)
    for c in range(34):
        q3 = size * (1.0 if c == 0 else 0.16 + 0.62 * rg.random() ** 2.6)
        e = one if c == 0 else one.copy()
        if c: k.s.collection.objects.link(e)
        e.parent = root
        k.place(e, (0, 0.2 * q3, 0) if c == 0 else [float(v) for v in rg.normal(size=3) * size * (0.52, 0.20, 0.52)], float(rg.integers(4) * 90 + rg.normal() * 9), float(rg.normal() * 11), float(rg.normal() * 11), scale=q3)
    return root


def shader(name, blend='BLENDED'):
    """An empty material: returns (material, nodes, links, noise(scale, detail, stretch) -> node, maths(op, a, b) -> socket, smoothstep(src, a, b, lo, hi) -> socket)."""
    m = bpy.data.materials.new(name); m.use_nodes = True; m.surface_render_method = blend
    N, L = m.node_tree.nodes, m.node_tree.links
    for n in list(N):
        if n.type == 'BSDF_PRINCIPLED': N.remove(n)
    def maths(op, a, b=None):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, x in enumerate((a, b)):
            if x is None: continue
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: L.new(x, n.inputs[i])
        return n.outputs[0]
    def smooth(src, a, b, lo=0.0, hi=1.0):
        r = N.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'
        for q, v in zip(('From Min', 'From Max', 'To Min', 'To Max'), (a, b, lo, hi)): r.inputs[q].default_value = v
        L.new(src, r.inputs[0]); return r.outputs[0]
    def noise(vec, scale=1.0, detail=4, stretch=None, w=None):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
        if stretch:
            mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; L.new(vec, mp.inputs[0]); vec = mp.outputs[0]
        L.new(vec, n.inputs['Vector'])
        if w is not None: n.noise_dimensions = '4D'; L.new(w, n.inputs['W'])
        return n.outputs[0]
    return m, N, L, noise, maths, smooth


def glow(k, name, color, power, alpha):
    """A see-through light: alpha(N, L, noise, maths, smooth) gives the socket for how solid it is."""
    m, N, L, noise, maths, smooth = shader(name)
    em = N.new('ShaderNodeEmission'); em.inputs[0].default_value = (*rgb(color), 1); em.inputs[1].default_value = power
    tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader')
    L.new(alpha(N, L, noise, maths, smooth), mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(em.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N['Material Output'].inputs[0])
    return m, em


def aurora(k, z=-520, y=90, h=210, wide=1300, folds=3, power=1.0, colors=('#4fd08a', '#58c9a0', '#8a6fd0')):
    """Curtains of aurora across the sky in front of the camera's -z, rippling slowly."""
    objs = []
    for c in range(folds):
        v, f, uv = [], [], []; n = 160
        for i in range(n + 1):
            u = i / n; x = (u - 0.5) * wide
            zz = z - c * 60 + 46 * math.sin(u * 9 + c * 2) + 24 * math.sin(u * 23 + c)
            for q in (0, 1): v.append((x, y + c * 26 + 26 * math.sin(u * 5 + c * 1.7) + q * h, zz)); uv.append((u, q))
        for i in range(n): f.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
        def alpha(N, L, noise, maths, smooth, c=c):
            tc = N.new('ShaderNodeUVMap'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs[0], sp.inputs[0])
            tm = N.new('ShaderNodeValue'); k.t_nodes.append((tm.outputs[0], 0.10))
            rays = smooth(noise(tc.outputs[0], 1, 4, (120, 0.6, 1), tm.outputs[0]), 0.34, 0.74, 0.18, 1)
            band = smooth(noise(tc.outputs[0], 1, 2, (6, 0.0, 1), tm.outputs[0]), 0.36, 0.62)
            foot = smooth(sp.outputs[1], 0.0, 0.10); top = smooth(sp.outputs[1], 0.12, 1.0, 1, 0); ends = maths('MULTIPLY', smooth(sp.outputs[0], 0, 0.2), smooth(sp.outputs[0], 0.8, 1, 1, 0))
            return maths('MULTIPLY', maths('MULTIPLY', maths('MULTIPLY', rays, band), maths('MULTIPLY', foot, top)), maths('MULTIPLY', ends, 0.62))
        m, _ = glow(k, f'aurora{c}', colors[c % len(colors)], 0.55 * power, alpha)
        o = k.mesh(f'aurora{c}', v, f, m, smooth=True, tile_uv=False)
        lay = o.data.uv_layers.new(name='UVMap') if not o.data.uv_layers else o.data.uv_layers[0]
        for l in o.data.loops: lay.data[l.index].uv = uv[l.vertex_index]
        o.visible_shadow = False; objs.append(o)
    return objs


def bolt(k, a, b, seed=1, r=0.05, jag=0.08, color='#cfe0ff', power=120, forks=3):
    """One stroke of lightning or an electric arc from a to b, with side forks. Returns its objects."""
    rg = np.random.default_rng(seed); a, b = np.array(a, float), np.array(b, float); m = k.mat(f'bolt{color}{power}', '#000000', 1, emit=color, power=power); out = []
    def path(p, q, lv):
        pts = [p, q]; amp = np.linalg.norm(q - p) * jag
        for _ in range(lv):
            nx = [pts[0]]
            for i in range(len(pts) - 1): nx += [(pts[i] + pts[i + 1]) / 2 + rg.normal(size=3) * amp, pts[i + 1]]
            pts = nx; amp *= 0.52
        return pts
    main = path(a, b, 6); out.append(k.tube([tuple(p) for p in main], r, m, seg=5))
    for _ in range(forks):
        i = int(rg.integers(8, len(main) - 12)); d = (b - a) * (0.12 + 0.2 * rg.random()) + rg.normal(size=3) * np.linalg.norm(b - a) * 0.12
        out.append(k.tube([tuple(p) for p in path(main[i], main[i] + d, 4)], r * 0.45, m, seg=4))
    for o in out: o.visible_shadow = False
    return out


def show(objs, on):
    for o in objs: o.hide_render = not on


def beam(k, length=60, r0=0.5, r1=7, color='#ffe9c4', power=1.2):
    """A searchlight's visible shaft, pointing along local +z from the origin; brightest near the lamp."""
    def alpha(N, L, noise, maths, smooth):
        tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sp.inputs[0])
        lw = N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = 0.5
        edge = maths('POWER', maths('SUBTRACT', 1.0, lw.outputs['Facing']), 2.2)
        far = smooth(maths('ABSOLUTE', sp.outputs[1]), 0, length, 1, 0)
        # The shaft thins to nothing near the lens. Otherwise the picture turns milky in one frame as its edge sweeps past the camera.
        near = smooth(N.new('ShaderNodeCameraData').outputs['View Distance'], 3, 22, 0, 1)
        return maths('MULTIPLY', maths('MULTIPLY', maths('MULTIPLY', edge, maths('POWER', far, 1.6)), 0.34), near)
    m, em = glow(k, 'shaft', color, power, alpha)
    n = 40; v, f = [], []
    for i in range(n):
        a = i / n * 2 * math.pi
        v += [(r0 * math.cos(a), r0 * math.sin(a), 0), (r1 * math.cos(a), r1 * math.sin(a), length)]
    for i in range(n): q = (i + 1) % n; f.append((2 * i, 2 * q, 2 * q + 1, 2 * i + 1))
    o = k.mesh('shaft', v, f, m, smooth=True, tile_uv=False); o.visible_shadow = False
    return o


def pylon(k, p, yaw=0, h=22.0, mat=None, arms=3):
    """A lattice power pylon as one mesh. Returns the six places its cables hang (game axes)."""
    m = mat or k.mat('lattice', '#5c5850', 0.6, 0.5, look=dict(dirt=0.9))   # plain steel: the brinewire/steel picture is corrugated sheet, and striped every beam
    V, F = [], []
    def bar(a, b, w=0.09):
        a, b = np.array(a, float), np.array(b, float); d = b - a; d /= np.linalg.norm(d); u = np.cross(d, (0, 1, 0) if abs(d[1]) < 0.9 else (1, 0, 0)); u /= np.linalg.norm(u); v = np.cross(d, u); n = len(V)
        for e in (a, b): V.extend([tuple(e + w / 2 * (s * u + q * v)) for s, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        F.extend([(n + i, n + (i + 1) % 4, n + 4 + (i + 1) % 4, n + 4 + i) for i in range(4)])
    def half(y): u = y / h; return 1.9 * (1 - u) ** 1.5 + 0.42
    ys = [0]
    while ys[-1] < h: ys.append(min(h, ys[-1] + max(1.1, 2.1 * half(ys[-1]) * 0.85)))
    C = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for y0, y1 in zip(ys, ys[1:]):
        a, b = half(y0), half(y1)
        for i in range(4):
            c, e = C[i], C[(i + 1) % 4]
            bar((c[0] * a, y0, c[1] * a), (c[0] * b, y1, c[1] * b), 0.14)
            bar((c[0] * a, y0, c[1] * a), (e[0] * b, y1, e[1] * b), 0.07); bar((e[0] * a, y0, e[1] * a), (c[0] * b, y1, c[1] * b), 0.07); bar((c[0] * b, y1, c[1] * b), (e[0] * b, y1, e[1] * b), 0.07)
    tips = []
    for j in range(arms):
        y = h * (0.66 + 0.15 * j); L = 3.6 - 0.5 * j; w = half(y)
        for s in (-1, 1):
            for z in (-w, w): bar((s * w, y, z), (s * L, y + 0.12, 0), 0.09); bar((s * w, y + 1.1, z), (s * L, y + 0.12, 0), 0.07)
            tips.append((s * L, y - 1.05, 0))
    e = empty(k, p, yaw); o = k.mesh('pylon', V, F, m, parent=e)
    ins = k.mat('insulator', '#5a2f22', 0.18)
    for x, y, z in tips: k.lathe((x, y, 0), [(0.02, 0)] + [q for i in range(8) for q in ((0.035, 0.05 + i * 0.13), (0.13, 0.07 + i * 0.13), (0.035, 0.11 + i * 0.13))] + [(0.02, 1.1)], ins, seg=14, parent=e)
    a = math.radians(yaw)
    return [(p[0] + x * math.cos(a), p[1] + y, p[2] - x * math.sin(a)) for x, y, z in tips]


def cable(k, a, b, sag=1.2, r=0.022, mat=None, n=14):
    m = mat or k.mat('cablealu', '#4a4a4a', 0.5, 0.8)
    return k.tube([(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n) - sag * 4 * (i / n) * (1 - i / n), lerp(a[2], b[2], i / n)) for i in range(n + 1)], r, m, seg=8)


def pool(k, center, size, fn, color='#0c1614', rough=0.04, n=150, tint=None):
    """Water whose surface follows fn(X, Z, t) -> heights (numpy). Returns the object; it redraws itself every frame."""
    xs = np.linspace(-size[0] / 2, size[0] / 2, n); zs = np.linspace(-size[1] / 2, size[1] / 2, n); X, Z = np.meshgrid(xs, zs, indexing='ij'); X, Z = X.ravel(), Z.ravel()
    m = k.mat('poolwater', color, rough); m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.6
    f = [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(n - 1) for j in range(n - 1)]
    o = k.mesh('pool', [(float(x), 0.0, float(z)) for x, z in zip(X, Z)], f, m, smooth=True, tile_uv=False); o.location = G(center)
    def up(t):
        y = fn(X, Z, t); o.data.vertices.foreach_set('co', np.stack([X, -Z, y], 1).ravel()); o.data.update()
    k.updates.append(up)
    return o
