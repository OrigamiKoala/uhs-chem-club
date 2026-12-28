"""Thornmere, the swamp outpost: everything sealed in plastic plate, and metal underneath it."""
from props import *

MIST = dict(night=True, horizon='#c3c8bd', zenith='#77827f', clouds=0.9, cloud_color='#8b948f', sun=(228, 26), sun_power=1.3, sun_color='#fff0d2', sun_size=9)
EVE = dict(night=True, horizon='#7f8a88', zenith='#2f3a40', clouds=0.8, cloud_color='#47514f', sun=(228, 20), sun_power=0.6, sun_color='#d5dfe0', sun_size=8)
LOOK = dict(dirt=0.45, wet=0.35, gain=1.0)


REAL = os.path.join(ROOT, 'public/textures/thornmere/real')


class Maths:
    """Shader sums written as Python: m.add(a, b), m.smooth(lo, hi, x), m.mix(a, b, k)."""
    def __init__(self, tree): self.N, self.L = tree.nodes, tree.links
    def put(self, sock, v):
        if hasattr(v, 'links'): self.L.new(v, sock)
        else: sock.default_value = v
    def op(self, o, *a):
        n = self.N.new('ShaderNodeMath'); n.operation = o; [self.put(n.inputs[i], v) for i, v in enumerate(a)]; return n.outputs[0]
    def add(self, a, *b):
        for q in b: a = self.op('ADD', a, q)
        return a
    def mul(self, a, *b):
        for q in b: a = self.op('MULTIPLY', a, q)
        return a
    def sub(self, a, b): return self.op('SUBTRACT', a, b)
    def top(self, a, b): return self.op('MAXIMUM', a, b)
    def smooth(self, lo, hi, x):
        n = self.N.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'
        for k, v in (('Value', x), ('From Min', lo), ('From Max', hi)): self.put(n.inputs[k], v)
        return n.outputs[0]
    def mix(self, a, b, k, kind='FLOAT', how='MIX'):
        n = self.N.new('ShaderNodeMix'); n.data_type = kind; i, j = (6, 7) if kind == 'RGBA' else (2, 3)
        if kind == 'RGBA': n.blend_type = how
        self.put(n.inputs[0], k); self.put(n.inputs[i], a); self.put(n.inputs[j], b); return n.outputs[2 if kind == 'RGBA' else 0]
    def xyz(self, x, y, z=0.0):
        n = self.N.new('ShaderNodeCombineXYZ'); [self.put(n.inputs[i], v) for i, v in enumerate((x, y, z))]; return n.outputs[0]
    def split(self, v): n = self.N.new('ShaderNodeSeparateXYZ'); self.L.new(v, n.inputs[0]); return n.outputs
    def noise(self, at, scale, shift=0.0):
        n = self.N.new('ShaderNodeTexNoise'); n.noise_dimensions = '4D'; n.inputs['W'].default_value = shift; n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 2; self.L.new(at, n.inputs['Vector']); return n.outputs[0]
    def photo(self, file, at, data=False):
        n = self.N.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(os.path.join(REAL, file), check_existing=True); n.image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; self.L.new(at, n.inputs[0]); return n.outputs[0]


def swamp_ground(k):
    """The game's own ground (src/three/thornmere/ground-look.js), which it mixes in a shader and so cannot export: wet mud, fallen leaves and
    moss from three photographs, laid by the wear map that comes with the world, meeting by height, with rain standing in the hollows."""
    m = bpy.data.materials.new('swamp-ground'); m.use_nodes = True; q = Maths(m.node_tree); N, L = q.N, q.L; b = k._bsdf(m)
    geo = N.new('ShaderNodeNewGeometry'); at = geo.outputs['Position']; x, y, z = q.split(at); up = q.split(geo.outputs['Normal'])[2]; flat = q.xyz(x, y)
    w = N.new('ShaderNodeAttribute'); w.attribute_name = '_WEAR'; wear, roof, moss = q.split(w.outputs['Vector']); litter = w.outputs['Alpha']
    n0, n1, n2, n3 = (q.noise(flat, f, i * 7.0) for i, f in enumerate((0.045, 0.19, 0.83, 3.1)))
    turn = q.smooth(0.42, 0.58, q.add(q.mul(n1, 0.6), q.mul(n2, 0.4))); ca, sa = math.cos(0.9), math.sin(0.9)
    def layer(name, tile):
        s = 1 / tile; one = q.xyz(q.mul(x, s), q.mul(y, s)); two = q.xyz(q.add(q.mul(x, ca * s * 0.71), q.mul(y, -sa * s * 0.71), 0.37), q.add(q.mul(x, sa * s * 0.71), q.mul(y, ca * s * 0.71)))
        c = q.mix(q.photo(f'{name}_c.jpg', one), q.photo(f'{name}_c.jpg', two), turn, 'RGBA')
        r1, r2 = q.split(q.photo(f'{name}_n.jpg', one, True)), q.split(q.photo(f'{name}_n.jpg', two, True)); f = lambda v: q.sub(q.mul(v, 2.0), 1.0); gx, gy = f(r2[0]), f(r2[1])
        return c, q.mix(r1[2], r2[2], turn), q.mix(f(r1[0]), q.add(q.mul(gx, ca), q.mul(gy, sa)), turn), q.mix(f(r1[1]), q.add(q.mul(gx, -sa), q.mul(gy, ca)), turn)
    M, F, G_ = layer('mud', 1.9), layer('litter', 2.35), layer('moss', 1.7); ragged = q.add(q.mul(q.sub(n2, 0.5), 0.5), q.mul(q.sub(n3, 0.5), 0.35))
    wantF = q.smooth(0.2, 0.75, q.add(litter, ragged)); wantG = q.mul(q.smooth(0.25, 0.75, q.add(moss, ragged)), q.smooth(0.02, 0.12, moss), q.smooth(0.5, 0.75, up))
    wM = q.add(q.mul(M[1], 0.55), 0.35); wF = q.add(q.mul(F[1], 0.35), q.mul(wantF, 1.25), -0.12); wG = q.add(q.mul(G_[1], 0.45), q.mul(wantG, 1.45), -0.12)
    lid = q.sub(q.top(wM, q.top(wF, wG)), 0.22); bM, bF, bG = (q.top(q.sub(v, lid), 0.0) for v in (wM, wF, wG)); total = q.add(bM, bF, bG); kF, kG = q.op('DIVIDE', bF, total), q.op('DIVIDE', bG, total)
    # Two mixes in a row give the three shares: moss over (leaves over mud).
    rest = q.op('DIVIDE', bF, q.top(q.add(bM, bF), 0.001)); tri = lambda i, kind='FLOAT': q.mix(q.mix(M[i], F[i], rest, kind), G_[i], kG, kind)
    tone = q.add(q.mul(n0, 0.3), q.mul(n1, 0.24), q.mul(n2, 0.16), 0.65); h = q.add(tri(1), q.mul(kG, 0.25)); above = q.add(z, TAR)
    low = q.sub(1.0, q.smooth(0.2, 1.5, above)); damp = q.op('MINIMUM', q.top(q.add(0.62, q.mul(low, 0.4), q.mul(q.sub(0.5, h), 0.5), q.mul(kG, -0.35)), 0.0), 1.0)
    basin = q.add(q.mul(q.noise(flat, 0.31, 91.0), 0.62), q.mul(q.noise(flat, 1.1, 33.0), 0.38)); level = q.smooth(0.50, 0.68, q.add(basin, q.mul(wear, 0.05), q.mul(kG, -0.3)))
    pool = q.mul(q.smooth(0.0, 0.13, q.add(q.mul(level, 1.25), q.mul(h, -0.55), -0.16)), q.smooth(0.978, 0.996, up), q.sub(1.0, roof))
    dark = q.mul(tone, q.mix(1.0, 0.46, damp)); lit = q.mix(tri(0, 'RGBA'), q.xyz(dark, dark, dark), 1.0, 'RGBA', 'MULTIPLY'); L.new(q.mix(lit, q.mix(lit, (0.52, 0.47, 0.4, 1), 1.0, 'RGBA', 'MULTIPLY'), pool, 'RGBA'), b.inputs['Base Color'])
    L.new(q.mix(q.add(q.mix(0.95, 0.6, q.mul(damp, damp)), q.mul(kG, 0.16), q.mul(h, 0.1)), 0.035, pool), b.inputs['Roughness'])
    lean = q.mul(q.sub(1.0, pool), 0.7); tilt = q.xyz(q.mul(tri(2), lean), q.mul(tri(3), lean)); vm = N.new('ShaderNodeVectorMath'); vm.operation = 'ADD'; L.new(geo.outputs['Normal'], vm.inputs[0]); L.new(tilt, vm.inputs[1])
    nn = N.new('ShaderNodeVectorMath'); nn.operation = 'NORMALIZE'; L.new(vm.outputs[0], nn.inputs[0]); L.new(nn.outputs[0], b.inputs['Normal'])
    for o in k.world_objs:
        if o.type == 'MESH' and '_WEAR' in o.data.attributes: o.data.materials.clear(); o.data.materials.append(m)
    # The tar is a black mirror with slow folds in its skin.
    tar = k.mat('swamp-tar', '#0b0a09', 0.07); q = Maths(tar.node_tree); g = q.N.new('ShaderNodeNewGeometry'); bump = q.N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.06; q.L.new(q.noise(g.outputs['Position'], 0.35), bump.inputs['Height']); q.L.new(bump.outputs[0], k._bsdf(tar).inputs['Normal'])
    for o in k.world_objs:
        if o.name.startswith('tar#'): o.data.materials.clear(); o.data.materials.append(tar)


def photo_sky(k, bearing, strength=1.0):
    """The sky the game shows over Thornmere, a photograph, turned so that its sun lies at `bearing`. Haze lies along the horizon."""
    T = bpy.context.scene.world.node_tree; q = Maths(T); bg = T.nodes['Background']; tc = T.nodes.new('ShaderNodeTexCoord'); x, y, z = q.split(tc.outputs['Generated'])
    # The photograph's sun is at 0.582 of the way round; its light is stored as the square root of a sixth.
    a = math.radians(bearing); turn = 0.582 - math.atan2(math.cos(a), math.sin(a)) / (2 * math.pi)
    def at(height): return q.photo('sky.jpg', q.xyz(q.add(q.op('DIVIDE', q.op('ARCTAN2', q.mul(y, -1.0), x), 2 * math.pi), turn), height), True)
    v = q.add(q.mul(q.op('DIVIDE', q.op('ARCSINE', q.op('MINIMUM', q.top(z, 0.0), 1.0)), math.pi / 2), 0.996), 0.002); c = at(v); sq = q.mix(c, c, 1.0, 'RGBA', 'MULTIPLY')
    lit = q.mix((0.115, 0.122, 0.128, 1), sq, q.smooth(0.0, 0.16, z), 'RGBA'); T.links.new(lit, bg.inputs['Color']); bg.inputs['Strength'].default_value = 6 * strength


def leaves(k, tone=0.5):
    """Leaves, grass and hanging moss: darker, as under a grey sky, and let a little light through."""
    done = set()
    for o in k.world_objs:
        if o.type != 'MESH' or not any(n in o.name for n in ('-leaf', '-beard', '-limbs', 'grass', 'reeds', 'tufts', 'ferns')): continue
        for m in o.data.materials:
            if not m or m.name in done: continue
            done.add(m.name); q = Maths(m.node_tree); b = k._bsdf(m); c = b.inputs['Base Color']
            if c.is_linked: q.L.new(q.mix(c.links[0].from_socket, (tone, tone, tone * 0.9, 1), 1.0, 'RGBA', 'MULTIPLY'), c)
            for w in ('Roughness', 'Normal'):
                for l in list(b.inputs[w].links): q.L.remove(l)
            b.inputs['Roughness'].default_value = 0.85; b.inputs['Specular IOR Level'].default_value = 0.15
            if c.is_linked: q.L.new(c.links[0].from_socket, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 0.35


TAR = 0.35      # the tar lies this far below the game's zero


def base(K, sky=MIST, ev=0.7, fog=0.016, center=(0, 0, 0), light=0.42):
    k = K('thornmere', LOOK); k.sky(**{**sky, 'clouds': 0}); photo_sky(k, sky['sun'][0], light); swamp_ground(k); leaves(k); k.exposure(ev)
    if fog: k.fog(fog, '#c6cdc2', center, (420, 26, 420), patchy=0.6, fall=11)
    return k


def plated(k, c=(-38.5, 29.5), R=14.5, y0=0.9, rows=3, n=26, seed=4):
    """The armour: thick green plastic plates bolted edge to edge right round the stump house, doors and all."""
    r = np.random.default_rng(seed); M = [k.mat(f'armour{i}', q, 0.32, look=dict(dirt=0.55, wet=0.2)) for i, q in enumerate(('#2f4a3c', '#29433a', '#365244'))]; st = k.mat('platebolt', '#8a867c', 0.4, 0.9); w = 2 * math.pi * R / n - 0.05
    for j in range(rows):
        for i in range(n):
            a = (i + 0.5 * (j % 2)) / n * 2 * math.pi; q = R - 0.10 * j; e = empty(k, (c[0] + q * math.sin(a), y0 + 3.0 * j, c[1] + q * math.cos(a)), math.degrees(a)); k.box((0, 1.47, 0), (w, 2.94, 0.13), M[int(r.integers(3))], bevel=0.035, parent=e, pitch=-1.2 + 0.8 * r.normal())
            for sx in (-1, 1):
                for sy in (0.25, 1.47, 2.69): k.lathe((sx * (w / 2 - 0.22), sy, 0.07), [(0, 0.05), (0.05, 0.045), (0.07, 0)], st, seg=10, pitch=90, parent=e)


def outpost(K, dur):
    """First light on the swamp outpost: mist on the tar, and every wall behind it plated shut."""
    k = base(K, ev=1.05); plated(k); k.clear(1.5, 61.5, 5.5); a, b = k.person('crew-m107'), k.person('crew-f101'); xa, za = 2.6, 63.0; ga, gb = k.ground_at(xa, za, 9), k.ground_at(4.2, 64.2, 9)
    k.world_lamps(260, '#ffc98a', near=(0, 0, 40), reach=80, limit=6)
    def update(t):
        a.pose((xa - 0.1 * t, ga, za - 0.75 * t), 186, 'walk', t); b.pose((4.0 - 0.1 * t, gb, 64.6 - 0.75 * t), 186, 'walk', t + 0.5)
        k.shoot([7.5 - 0.2 * t, 5.4 + 0.08 * t, 77 - 0.5 * t], [-13, 4.0, 14], 26, focus=22, fstop=5.6, hand=0.03, t=t)
    return k, update


def skiff(K, dur):
    """A flat skiff slides out of the mist, one of the crew poling, one sitting low with a lamp."""
    k = base(K, ev=1.2, fog=0.040); k.fine(160, '8', 128); plated(k); wd = k.mat('skiffwood', '#5c4d3a', 0.75, pack='thornmere/planks', tile=1.2, look=dict(dirt=0.7, wet=0.5), tint='#a8957a'); X, Z, W = -34.0, 58.0, -0.35
    # The hull: a punt, flat bottomed, both ends raked up.
    L_ = 2.7; st = [(-1.0, 0.34, 0.42), (-0.72, 0.03, 0.55), (0.72, 0.03, 0.55), (1.0, 0.34, 0.42)]; v, f = [], []
    for s, y, w in st: v += [(w, y, s * L_), (w + 0.10, 0.44, s * (L_ + 0.10)), (-w, y, s * L_), (-w - 0.10, 0.44, s * (L_ + 0.10)), (w + 0.05, 0.44, s * (L_ + 0.05)), (w - 0.05, y + 0.04, s * (L_ - 0.05)), (-w - 0.05, 0.44, s * (L_ + 0.05)), (-w + 0.05, y + 0.04, s * (L_ - 0.05))]
    for i in range(3): a, b = i * 8, i * 8 + 8; f += [(a, a + 1, b + 1, b), (a + 2, b + 2, b + 3, a + 3), (a, b, b + 2, a + 2), (a + 4, a + 5, b + 5, b + 4), (a + 6, b + 6, b + 7, a + 7), (a + 5, a + 7, b + 7, b + 5), (a + 1, a + 4, b + 4, b + 1), (a + 3, b + 3, b + 6, a + 6)]
    f += [(0, 2, 3, 1), (24, 25, 27, 26), (4, 6, 7, 5), (28, 29, 31, 30), (1, 3, 6, 4), (25, 28, 30, 27)]
    e = empty(k); k.mesh('hull', v, f, wd, parent=e); [k.box((0, 0.36, z), (1.12, 0.04, 0.24), wd, parent=e, bevel=0.004) for z in (-0.9, 0.95)]
    crate(k, (0, 0, 0), 0, 0.7, 0.36, 0.5, wd).parent = e; bpy.context.view_layer.update(); a, b = k.person('crew-m103'), k.person('crew-m108', lamp=14); pole = k.cyl((0, 0, 0), 0.022, 1.0, wd, seg=10); lp = lantern(k, (0, 0.38, 1.45), 130); parts = [o for o in k.s.collection.objects if o.name.split('.')[0] in ('lathe', 'tube') and o.parent is None and abs(o.location.x) < 0.2 and o is not pole]
    for o in parts + [lp]: o.parent = e
    def bow(x, z, t):
        cz = Z - 9 + 1.35 * t; u = z + 0 - (cz + 2.4 - Z); s = np.abs(x) ; r = np.where(u < 0, np.exp(-((s + 0.55 * u - 0.25) / 0.30) ** 2) * np.exp(u * 0.16), 0); return 0.035 * r * np.cos((s + 0.55 * u) * 9) + 0.004 * np.sin(x * 3 + t) * np.sin(z * 2.3 - t)
    pool(k, (X, W + 0.02, Z), (17, 24), bow, '#0b0f0d', 0.06, 170)
    def update(t):
        z = Z - 9 + 1.35 * t; c = (t % 2.6) / 2.6; push = math.sin(c * 2 * math.pi); k.place(e, (X, W + 0.015 * math.sin(t * 1.9), z), 0, 0.8 * math.sin(t * 1.4), 1.6 * math.sin(t * 1.9)); d = W + 0.09
        a.pose((X, d, z - 1.95), 0, 'idle', t, bend={'Spine': (14 + 9 * push, 0, 0), 'R UpperArm': (-74 - 14 * push, 0, 0), 'L UpperArm': (-52 - 14 * push, 0, 0), 'R Forearm': (-26, 0, 0), 'L Forearm': (-34, 0, 0), 'L Thigh': (-10, 0, 5), 'R Thigh': (10, 0, -5)})
        r, l = np.array(a.at('R Hand')), np.array(a.at('L Hand')); u = r - l; u = u / np.linalg.norm(u); u = np.array((0.10, 0.93, 0.25 + 0.10 * push)); u /= np.linalg.norm(u); m = (r + l) / 2; pole.location = G(m - u * 2.0); pole.rotation_mode = 'QUATERNION'; pole.rotation_quaternion = Vector(G(u)).to_track_quat('Z', 'Y'); pole.scale = (1, 1, 3.5)
        sit = {'L Thigh': (-84, 0, 6), 'R Thigh': (-84, 0, -6), 'L Calf': (62, 0, 0), 'R Calf': (62, 0, 0), 'Spine': (12, 0, 0), 'R UpperArm': (-30, 0, 0), 'L UpperArm': (-30, 0, 0), 'R Forearm': (-50, 0, 0), 'L Forearm': (-50, 0, 0)}; b.pose((X, d, z + 0.90), 8 * math.sin(t * 0.8), 'idle', t, bend=sit, drop=0.52, look=(X + 3 * math.sin(t * 0.8), W, z + 9))
        k.shoot([X + 3.0 - 0.10 * t, W + 1.15, Z + 5.2], [X - 0.1, W + 1.25, z + 0.2], 36, focus=(X, W + 1, z + 0.4), fstop=3.2, hand=0.02, t=t)
    return k, update


def searchlight(K, dur):
    """A searchlight comes round. Two of the crew drop flat behind a fallen trunk, and it goes over their heads."""
    k = base(K, EVE, 1.5, fog=0.022, light=0.11); k.clear(1.5, 61.5, 5.5); X, Z = 2.0, 60.0; g = k.ground_at(X, Z, 9); k.cut_box((-2.4, g + 0.1, 58.2), (6.4, g + 3, 62.6)); bk = k.mat('logbark', '#4d4238', 0.95, pack='thornmere/bark', tile=0.9, look=dict(dirt=0.6, wet=0.3), tint='#a39482')
    from mathutils import noise
    n, m = 60, 26; v, f = [], []
    for i in range(n + 1):
        for j in range(m): a = j / m * 6.2832; q = 0.42 * (1 - 0.18 * i / n) * (1 + 0.16 * noise.noise(Vector((i * 0.09, math.cos(a) * 1.3, math.sin(a) * 1.3))) + 0.05 * noise.noise(Vector((i * 0.4, math.cos(a) * 6, math.sin(a) * 6)))); v.append((-3.6 + 7.2 * i / n, 0.36 + q * math.sin(a), q * math.cos(a)))
    f = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n) for j in range(m)] + [tuple(range(m)), tuple(range(n * m, n * m + m))]
    k.mesh('log', v, f, bk, smooth=True).location = G((X, g, Z - 0.75)); src = (X - 16, 11.5, Z - 44); B = beam(k, 80, 0.35, 5.5, '#f0f2e4', 1.5); sp = k.spot(src, (X, g, Z), 60000, 9, '#f2f3e6', 0.25, 0.3); who = [k.person('crew-m107'), k.person('crew-f101')]
    st = k.mat('mast', '#56534c', 0.6, 0.6); k.cyl((src[0], 0, src[2] - 0.7), 0.16, 11.2, st); k.lathe(src, [(0, -0.3), (0.4, -0.3), (0.5, 0.3), (0.42, 0.32), (0, 0.32)], k.mat('floodglass', '#000000', 1, emit='#f6f4e2', power=30), seg=32).visible_shadow = False
    k.lamp((X + 2.6, g + 2.6, Z + 3.6), 60, '#b8c8d0', 0.8)
    def update(t):
        sw = lerp(-15, 13, ease(t, 0.3, 5.3)); to = (X + sw, g + 1.45, Z + 1.0); k.aim(sp, src, to); a, b = G(src), G(to); B.location = a; B.rotation_mode = 'QUATERNION'; B.rotation_quaternion = (b - a).to_track_quat('-Y', 'Z')
        for i, w in enumerate(who):
            dn = ease(t, 0.75 + 0.18 * i, 1.55 + 0.18 * i); bd, dr = kneel(dn, 0); bd['Spine'] = (52 * dn, 0, 0); bd['Neck'] = (10 * dn, 0, 0)
            for q in 'LR': bd[f'{q} UpperArm'] = (-70 * dn, 0, 0); bd[f'{q} Forearm'] = (-76 * dn, 0, 0)
            run = min(t, 0.9); w.pose((X - 0.55 + 1.25 * i, g, Z + 1.75 - 1.15 * run), 184 - 8 * i, 'walk' if t < 0.9 else 'idle', t * 1.5 if t < 0.9 else t, bend=bd, drop=dr)
        k.shoot([X + 3.5 - 0.06 * t, g + 1.05, Z + 3.7], [X - 1.7, g + 1.15, Z - 2.5], 26, focus=(X, g + 0.7, Z + 0.6), fstop=3.2, hand=0.02, t=t)
    return k, update


def pried(K, dur):
    """A pry bar goes in under the edge of the armour. The plastic bends, whitens and lifts, and the wall behind it is dull grey metal."""
    k = base(K, ev=0.75, fog=0); k.fine(12); X, Z = 2.0, 62.0; g = k.ground_at(X, Z, 9); W, H, y0 = 1.5, 1.15, 0.95
    ld = k.mat('leadplate', '#6d7278', 0.42, 0.75, look=dict(dirt=0.25)); b_ = k._bsdf(ld); N, L = ld.node_tree.nodes, ld.node_tree.links; nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 9; nz.inputs['Detail'].default_value = 8; tc = N.new('ShaderNodeTexCoord'); L.new(tc.outputs['Object'], nz.inputs['Vector']); bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.5; bp.inputs['Distance'].default_value = 0.02; L.new(nz.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b_.inputs['Normal'])
    pl = k.mat('armour', '#2f4138', 0.34, look=dict(dirt=0.45)); st = k.mat('rivet', '#7e7a72', 0.4, 0.9); bar = k.mat('prybar', '#37322d', 0.4, 0.9)
    k.box((X, g + 1.5, Z - 0.03), (6, 3.0, 0.06), ld, bevel=0); [k.box((X + x, g + 1.5, Z + 0.004), (0.012, 3.0, 0.006), k.mat('seam', '#3b3e42', 0.6, 0.6), bevel=0) for x in (-0.62, 0.62)]
    others = [(-W - 0.02, 0), (0, H + 0.02), (0, -H - 0.02), (-W - 0.02, H + 0.02), (-W - 0.02, -H - 0.02), (W + 0.02, H + 0.02), (W + 0.02, -H - 0.02), (W + 0.02, 0)]
    for x, y in others: k.box((X + x, g + y0 + H / 2 + y, Z + 0.030), (W, H, 0.034), pl, bevel=0.012); [k.lathe((X + x + sx * (W / 2 - 0.07), g + y0 + H / 2 + y + sy * (H / 2 - 0.07), Z + 0.046), [(0, 0.010), (0.012, 0.008), (0.017, 0)], st, seg=16, pitch=90) for sx in (-1, 1) for sy in (-1, 1)]
    # The plate that gives: a thick sheet, bent about its far edge, its surface crazed white where it strains.
    n, mm = 48, 16; me_v = [(i / n * W, (j / mm - 0.5) * H, s * 0.017) for s in (1, -1) for i in range(n + 1) for j in range(mm + 1)]; q = (n + 1) * (mm + 1); ix = lambda i, j: i * (mm + 1) + j; F = [(ix(i, j), ix(i + 1, j), ix(i + 1, j + 1), ix(i, j + 1)) for i in range(n) for j in range(mm)]; F += [tuple(q + c for c in reversed(w)) for w in F]; F += [(ix(i, 0), q + ix(i, 0), q + ix(i + 1, 0), ix(i + 1, 0)) for i in range(n)] + [(ix(i, mm), ix(i + 1, mm), q + ix(i + 1, mm), q + ix(i, mm)) for i in range(n)] + [(ix(n, j), q + ix(n, j), q + ix(n, j + 1), ix(n, j + 1)) for j in range(mm)] + [(ix(0, j), ix(0, j + 1), q + ix(0, j + 1), q + ix(0, j)) for j in range(mm)]
    P = k.mesh('plate', me_v, F, pl, smooth=True); P.location = G((X - W / 2, g + y0 + H / 2, Z + 0.030)); P.data.set_sharp_from_angle(angle=0.7); V0 = np.array(me_v)
    rv = [k.lathe((0, 0, 0), [(0, 0.010), (0.012, 0.008), (0.017, 0)], st, seg=16) for _ in range(2)]; [k.lathe((X - W / 2 + 0.07, g + y0 + H / 2 + s * (H / 2 - 0.07), Z + 0.046), [(0, 0.010), (0.012, 0.008), (0.017, 0)], st, seg=16, pitch=90) for s in (-1, 1)]
    a = k.person('crew-m108'); e = empty(k); k.tube([(0, 0, 0), (0.0, 0.0, 0.05), (0.015, 0.0, 0.10), (0.06, 0.0, 0.16), (0.16, 0, 0.30), (0.42, 0, 0.62)], 0.0125, bar, seg=12).parent = e
    k.area((X + 1.8, g + 2.7, Z + 1.9), (X + 0.3, g + 1.5, Z), 55, (0.8, 0.8), '#fff0da'); k.area((X + 0.9, g + 2.5, Z + 1.5), (X + 0.5, g + 1.5, Z), 14, (0.4, 0.4), '#fff4e4'); k.area((X - 2.2, g + 2.0, Z + 2.0), (X, g + 1.5, Z), 16, (1.2, 1.2), '#c9d8d8')
    r = np.random.default_rng(2); CH = [(k.box((0, 0, 0), (0.012 + 0.02 * r.random(), 0.006, 0.008 + 0.012 * r.random()), pl, bevel=0.001), r.normal(size=3), r.random(3)) for _ in range(16)]
    def update(t):
        op = 0.10 * ease(t, 0.7, 1.3) + 0.24 * ease(t, 1.6, 2.1) + 0.72 * ease(t, 2.55, 3.5) + 0.01 * math.sin(t * 21) * (0.7 < t < 2.5); s = V0[:, 0]; th = 1.05 * op * np.clip((s - 0.10) / 0.5, 0, 1); xs = np.linspace(0, W, 200); tt = 1.05 * op * np.clip((xs - 0.10) / 0.5, 0, 1); cx = np.concatenate([[0], np.cumsum(np.cos(tt[:-1]) * np.diff(xs))]); cz = np.concatenate([[0], np.cumsum(np.sin(tt[:-1]) * np.diff(xs))])
        x = np.interp(s, xs, cx) - V0[:, 2] * np.sin(th); z = np.interp(s, xs, cz) + V0[:, 2] * np.cos(th); P.data.vertices.foreach_set('co', np.stack([x, -z, V0[:, 1]], 1).ravel()); P.data.update(); tip = (X - W / 2 + cx[-1], g + y0 + H / 2, Z + 0.03 + cz[-1])
        for o, sy in zip(rv, (-1, 1)): o.location = G((X - W / 2 + np.interp(W - 0.07, xs, cx) - 0.017 * math.sin(tt[-1]), tip[1] + sy * (H / 2 - 0.07), Z + 0.03 + np.interp(W - 0.07, xs, cz) + 0.017 * math.cos(tt[-1]))); o.rotation_euler = (math.pi / 2, 0, tt[-1] * -1)
        lev = 16 * math.sin(min(1, op * 2.2) * math.pi / 2) * (1 if t < 3.0 else 1 - 0.4 * ease(t, 3.0, 3.6)); k.place(e, (tip[0] + 0.004, tip[1] - 0.05, tip[2] - 0.012), 28 + lev * 1.6)
        for o, v, u in CH: q = t - 2.6 - 0.1 * u[0]; c = np.array(tip) + np.array((v[0] * 0.3 + 0.35, v[1] * 0.35 + 0.5, abs(v[2]) * 0.5 + 0.35)) * max(q, 0) - np.array((0, 4.9 * max(q, 0) ** 2, 0)); k.place(o, (c[0], max(c[1], g + 0.004) + (u[1] - 0.5) * 0.0, c[2]), q * 400 * v[0], q * 500 * v[1]); o.hide_render = q < 0
        a.pose((X + 1.42 + 0.06 * op - 0.38 * op * op, g, Z + 0.86 + 0.06 * op), 232 - 10 * op, 'idle', t, bend={'Spine': (16 + 5 * math.sin(op * 3), 0, 0), 'R UpperArm': (-66, 0, 10), 'L UpperArm': (-74, 0, -10), 'R Forearm': (-34, 0, 0), 'L Forearm': (-24, 0, 0), 'Neck': (8, 0, 0)}); hd = (np.array(a.at('R Hand')) + np.array(a.at('L Hand'))) / 2; e.location = G((tip[0] + 0.004, tip[1] - 0.05, tip[2] - 0.012)); e.rotation_mode = 'QUATERNION'; e.rotation_quaternion = Vector(G((0.36, 0, 0.55))).rotation_difference(Vector(G(hd - np.array((tip[0], tip[1] - 0.05, tip[2])))))
        k.shoot([X + 0.62 + 0.02 * t, g + 1.74, Z + 2.45 - 0.08 * t], [X + 0.50, g + 1.46, Z + 0.05], 31, focus=lerp(2.2, 2.05, ease(t, 2.4, 3.6)), fstop=3.6, hand=0.006 + 0.012 * (2.55 < t < 2.9), t=t)
    return k, update


SHOTS = [outpost, skiff, searchlight, pried]
