"""The worlds of the Learn page, hanging in one sky, with the Avalon crossing between them.

The camera swings out and back once a loop and the ship comes and goes out of frame, so only the worlds' slow turning is left to
join, and the encoder fades the end over the start (`join` in loops.json).
"""
from props import *
from films.intro import space, avalon, sun


class Nodes:
    """Short names for wiring a material."""
    def __init__(self, m): m.use_nodes = True; self.t = m.node_tree; self.N, self.L = self.t.nodes, self.t.links
    def put(self, sock, v):
        if hasattr(v, 'node'): self.L.new(v, sock)
        elif isinstance(v, (list, tuple)): sock.default_value = (*v[:3], 1) if len(sock.default_value) == 4 else v
        else: sock.default_value = v
    def m(self, op, a, b=0.0, c=None):
        n = self.N.new('ShaderNodeMath'); n.operation = op; self.put(n.inputs[0], a); self.put(n.inputs[1], b)
        if c is not None: self.put(n.inputs[2], c)
        return n.outputs[0]
    def step(self, v, a, b, lo=0.0, hi=1.0):
        n = self.N.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'
        for s, x in zip(('From Min', 'From Max', 'To Min', 'To Max'), (a, b, lo, hi)): n.inputs[s].default_value = x
        self.L.new(v, n.inputs[0]); return n.outputs[0]
    def noise(self, v, scale, detail=14, rough=0.58, warp=0.0):
        n = self.N.new('ShaderNodeTexNoise'); self.L.new(v, n.inputs['Vector']); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = warp; return n.outputs[0]
    def mix(self, f, a, b, blend='MIX'):
        n = self.N.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = blend; self.put(n.inputs[0], f); self.put(n.inputs[6], a); self.put(n.inputs[7], b); return n.outputs[2]
    def ramp(self, v, stops):
        n = self.N.new('ShaderNodeValToRGB'); e = n.color_ramp.elements; self.L.new(v, n.inputs[0])
        for i, (p, c) in enumerate(stops):
            x = e[i] if i < 2 and len(e) > i else e.new(p); x.position = p; x.color = (*rgb(c), 1)
        return n.outputs[0]


def ball(k, r, mat, name): bpy.ops.mesh.primitive_uv_sphere_add(segments=192, ring_count=96, radius=r); o = bpy.context.object; o.name = name; bpy.ops.object.shade_smooth(); o.data.materials.append(mat); return o


def world(k, p, r, seed, land, sea=None, cover=0.0, craters=0.0, caps=0.0, bands=0.0, air=None, air_power=0.7, relief=0.5):
    """A world from orbit. land: colours low to high. sea: its level in the same noise, with its colour. craters, caps (polar ice) and
    bands (wind-drawn stripes) run 0..1. Cloud is a shell of its own, so it throws its shadow on the ground."""
    m = bpy.data.materials.new('world'); n = Nodes(m); b = k._bsdf(m); tc = n.N.new('ShaderNodeTexCoord'); mp = n.N.new('ShaderNodeMapping'); n.L.new(tc.outputs['Object'], mp.inputs[0]); mp.inputs['Scale'].default_value = (1 / r,) * 3; mp.inputs['Location'].default_value = (seed * 3.1, seed * 1.7, seed * 5.3); v = mp.outputs[0]
    raw = n.N.new('ShaderNodeMapping'); n.L.new(tc.outputs['Object'], raw.inputs[0]); raw.inputs['Scale'].default_value = (1 / r,) * 3; sep = n.N.new('ShaderNodeSeparateXYZ'); n.L.new(raw.outputs[0], sep.inputs[0]); lat = sep.outputs[2]
    h = n.noise(v, 1.35, 15, 0.60, 0.15); fine = n.noise(v, 9, 12, 0.66); ht = n.m('ADD', n.m('MULTIPLY', h, 0.82), n.m('MULTIPLY', fine, 0.18))
    if bands: st = n.N.new('ShaderNodeMapping'); st.inputs['Scale'].default_value = (0.55, 0.55, 5.0); n.L.new(v, st.inputs[0]); ht = n.m('ADD', n.m('MULTIPLY', ht, 1 - bands), n.m('MULTIPLY', n.noise(st.outputs[0], 1.6, 12, 0.62, 0.25), bands))
    col = n.ramp(ht, [(0.36 + 0.28 * i / (len(land) - 1), c) for i, c in enumerate(land)]); col = n.mix(0.55, col, n.ramp(n.noise(v, 26, 8, 0.7), [(0.30, '#6a6a6a'), (0.70, '#ffffff')]), 'MULTIPLY'); bump = ht; rough = 0.9
    if craters:
        for sc, w in ((3.2, 1.0), (7.5, 0.6), (17, 0.35)):
            vo = n.N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = sc; vo.inputs['Randomness'].default_value = 1; n.L.new(v, vo.inputs['Vector']); d = vo.outputs['Distance']
            bowl = n.m('SUBTRACT', n.m('MULTIPLY', n.step(d, 0.24, 0.32), n.m('SUBTRACT', 1.0, n.step(d, 0.32, 0.50))), n.m('MULTIPLY', n.m('SUBTRACT', 1.0, n.step(d, 0.10, 0.26)), 0.8)); bump = n.m('ADD', bump, n.m('MULTIPLY', bowl, 0.16 * w * craters))
            col = n.mix(n.m('MULTIPLY', n.m('SUBTRACT', 1.0, n.step(d, 0.16, 0.30)), 0.32 * w * craters), col, rgb(land[0]))
    if sea:
        dry = n.step(ht, sea[0] - 0.006, sea[0] + 0.006); shelf = n.step(ht, sea[0] - 0.09, sea[0]); col = n.mix(dry, n.mix(shelf, rgb(sea[1], 0.55), rgb(sea[1], 1.7)), col); rough = n.m('ADD', 0.44, n.m('MULTIPLY', dry, 0.45)); bump = n.m('MAXIMUM', bump, sea[0])
    if caps: ice = n.step(n.m('ADD', n.m('ABSOLUTE', lat), n.m('MULTIPLY', n.m('SUBTRACT', fine, 0.5), 0.5)), 0.98 - 0.45 * caps, 1.04 - 0.45 * caps); col = n.mix(ice, col, (0.86, 0.89, 0.93))
    n.put(b.inputs['Base Color'], col); n.put(b.inputs['Roughness'], rough); b.inputs['Specular IOR Level'].default_value = 0.22 if sea else 0.12
    bp = n.N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = relief; bp.inputs['Distance'].default_value = r * 0.10; n.L.new(bump, bp.inputs['Height']); n.L.new(bp.outputs[0], b.inputs['Normal'])
    o = ball(k, r, m, 'world'); o.location = G(p); kids = []
    if cover:
        c = bpy.data.materials.new('cloud'); n = Nodes(c); c.surface_render_method = 'BLENDED'; c.use_backface_culling = True; b = k._bsdf(c); tc = n.N.new('ShaderNodeTexCoord'); mp = n.N.new('ShaderNodeMapping'); n.L.new(tc.outputs['Object'], mp.inputs[0]); mp.inputs['Scale'].default_value = (1 / r, 1 / r, 1.9 / r); mp.inputs['Location'].default_value = (seed * 7.7, seed * 2.9, seed)
        big = n.noise(mp.outputs[0], 1.9, 15, 0.62, 0.55); wisp = n.noise(mp.outputs[0], 7.5, 13, 0.70, 0.3); q = n.m('ADD', n.m('MULTIPLY', big, 0.72), n.m('MULTIPLY', wisp, 0.28)); n.put(b.inputs['Alpha'], n.step(q, 0.60 - 0.26 * cover, 0.86 - 0.22 * cover, 0, 0.97)); b.inputs['Base Color'].default_value = (0.84, 0.85, 0.87, 1); b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0
        bp = n.N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.35; bp.inputs['Distance'].default_value = r * 0.04; n.L.new(q, bp.inputs['Height']); n.L.new(bp.outputs[0], b.inputs['Normal']); s = ball(k, r * 1.008, c, 'cloud'); s.parent = o; kids.append(s)
    if air:
        a = bpy.data.materials.new('air'); n = Nodes(a); a.surface_render_method = 'BLENDED'; a.use_backface_culling = True; n.N.remove(k._bsdf(a)); lw = n.N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = 0.5; f = lw.outputs['Facing']; rim = n.m('MULTIPLY', n.step(f, 0.40, 0.86), n.m('SUBTRACT', 1.0, n.step(f, 0.88, 1.0))); df = n.N.new('ShaderNodeBsdfDiffuse'); df.inputs[0].default_value = (*rgb(air), 1); tr = n.N.new('ShaderNodeBsdfTransparent'); ms = n.N.new('ShaderNodeMixShader')
        n.L.new(n.m('MULTIPLY', rim, air_power), ms.inputs[0]); n.L.new(tr.outputs[0], ms.inputs[1]); n.L.new(df.outputs[0], ms.inputs[2]); n.L.new(ms.outputs[0], n.N['Material Output'].inputs[0]); s = ball(k, r * 1.03, a, 'air'); s.visible_shadow = False; s.parent = o; kids.append(s)
    return o, kids


def ring(k, o, r0, r1, seed, color):
    """A ring of ice and dust round a world: a flat sheet, its thickness told only by how much light comes through each band."""
    seg = 256; vs = [(rr * math.cos(a), 0, rr * math.sin(a)) for rr in (r0, r1) for a in np.linspace(0, 2 * math.pi, seg, endpoint=False)]; m = bpy.data.materials.new('ring'); n = Nodes(m); m.surface_render_method = 'BLENDED'; b = k._bsdf(m); tc = n.N.new('ShaderNodeTexCoord'); ln = n.N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; n.L.new(tc.outputs['Object'], ln.inputs[0]); u = n.m('DIVIDE', n.m('SUBTRACT', ln.outputs['Value'], r0), r1 - r0)
    cx = n.N.new('ShaderNodeCombineXYZ'); n.L.new(u, cx.inputs[0]); cx.inputs[1].default_value = seed; band = n.noise(cx.outputs[0], 9, 10, 0.75); edge = n.m('MULTIPLY', n.step(u, 0.0, 0.05), n.m('SUBTRACT', 1.0, n.step(u, 0.95, 1.0))); gap = n.m('SUBTRACT', 1.0, n.m('MULTIPLY', n.step(u, 0.60, 0.62), n.m('SUBTRACT', 1.0, n.step(u, 0.67, 0.69))))
    n.put(b.inputs['Alpha'], n.m('MULTIPLY', n.m('MULTIPLY', n.step(band, 0.30, 0.66, 0.06, 0.95), edge), gap)); b.inputs['Base Color'].default_value = (*rgb(color), 1); b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0; b.inputs['Emission Color'].default_value = (*rgb(color), 1); b.inputs['Emission Strength'].default_value = 0.05
    x = k.mesh('ring', vs, [(i, (i + 1) % seg, seg + (i + 1) % seg, seg + i) for i in range(seg)], m); x.location = o.location; x.rotation_euler = (math.radians(17), math.radians(-13), 0); return x


def system(K, dur):
    k = K(); space(k, 5, 0.75); k.exposure(0.4)
    # Spread across a wide, shallow picture, everything that matters in its middle band.
    spec = [
        dict(p=(-206, -4, -600), r=41, seed=6, land=('#3a1d12', '#7a3f26', '#a9633d', '#d3a27a'), craters=0.5, caps=0.35, bands=0.25, air='#d69a72', air_power=0.45),
        dict(p=(-36, 40, -980), r=22, seed=9, land=('#2a2728', '#5b5552', '#8f8780'), craters=1.0, relief=0.8),
        dict(p=(56, -2, -560), r=43, seed=2, land=('#33452c', '#6c6f42', '#a08a5c', '#cfc3a4'), sea=(0.535, '#0c3350'), cover=0.62, caps=0.40, air='#7fb2f0', air_power=0.95),
        dict(p=(-205, 58, -1150), r=27, seed=8, land=('#4d6f86', '#8fb0c2', '#d8e6ec'), craters=0.35, caps=0.6, air='#a8cdee', air_power=0.5),
        dict(p=(262, 4, -780), r=50, seed=3, land=('#80664a', '#b2946c', '#d9c39c', '#efe4cb'), bands=0.82, relief=0.12, air='#e0cda8', air_power=0.45)]
    made = [world(k, **s) for s in spec]; W = [o for o, _ in made]; R = ring(k, W[4], 66, 112, 2.2, '#cdbb9d'); A, size, mid = avalon(k); sun(k, (-80, 34, 34), A.children, [], power=7.5); w = 2 * math.pi / dur
    # One light for each world and what goes with it, so none stands in another's shadow.
    for (o, kids), extra in zip(made, ([], [], [], [], [R])):
        l = bpy.data.lights.new('sun', 'SUN'); l.energy = 5.2; l.color = rgb('#fff3e2'); l.angle = 0.01; q = bpy.data.objects.new('sun', l); k.s.collection.objects.link(q); k.aim(q, (-80, 34, 34), (0, 0, 0)); c = bpy.data.collections.new('lit'); [c.objects.link(x) for x in [o, *kids, *extra]]; q.light_linking.receiver_collection = c; q.light_linking.blocker_collection = c
    fill = k.area((0, 0, 0), (0, 0, -1), 0, (60, 60), '#9fb6dc'); fc = bpy.data.collections.new('ship'); [fc.objects.link(x) for x in A.children]; fill.light_linking.receiver_collection = fc; fill.data.energy = 60000
    burn = [k.lamp((0, 0, 0), 700, '#ffb877', 0.4) for _ in range(2)]
    def update(t):
        # The crossing takes most of the loop; the ship is out of the picture at both ends of it.
        u = clamp((t - 0.3) / (dur * 0.86)); x = lerp(-165, 165, u); y = 7 + 4 * math.sin(u * 3); z = -215 - 26 * math.sin(u * math.pi); k.place(A, (x, y, z), 90 - 6 * math.cos(u * math.pi), 0, 6 * math.sin(u * math.pi * 2)); vis = 0 < u < 1; k.aim(fill, (x + 20, y - 15, z + 110), (x, y, z))
        for o in A.children: o.hide_render = not vis
        for i, l in enumerate(burn): l.location = G((x - size * 0.52, y + 2, z + (3 if i else -3))); l.data.energy = 700 * vis
        for i, (o, kids) in enumerate(made):
            o.rotation_euler = (0.15 * (i - 2), 0.25, (0.014 + 0.004 * (i % 3)) * t + i)
            if kids and kids[0].name.startswith('cloud'): kids[0].rotation_euler = (0, 0, 0.006 * t)
        s = math.sin(w * t); k.shoot([14 * s, 3 + 2 * math.cos(w * t), 0], [5 * s, 2, -600], 42, t=t)
    return k, update
