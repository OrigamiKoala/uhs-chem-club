"""The bench of the Practice page: a titration. Base drips from a burette into stirred acid with phenolphthalein in it; round each
drop the liquid turns pink, and the pink is drawn into a spiral and fades as the base is used up, because acid is still left over.

Path traced (Cycles), since the picture is all glass. Everything repeats once a drop, and the camera swings once a loop.
"""
from props import *
from loops.learn import Nodes

DROPS = 2       # in one loop
SPIN = 1.6      # turns of the stirring bar a second


def cycles(k, samples=28):
    s = k.s; s.render.engine = 'CYCLES'; c = s.cycles; c.samples = samples; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 12; c.transmission_bounces = 12; c.transparent_max_bounces = 12; c.volume_bounces = 0; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.adaptive_threshold = 0.03
    p = bpy.context.preferences.addons['cycles'].preferences
    if os.environ.get('CPU'): c.device = 'CPU'; return    # for a quick still while the graphics card is busy or its shaders are not built
    try: p.compute_device_type = 'METAL'; p.get_devices(); [setattr(d, 'use', d.type == 'METAL') for d in p.devices]; c.device = 'GPU'
    except TypeError: pass
    s.render.use_persistent_data = True


def vessel(k, p, out, wall, glass):
    """A glass vessel from its outer profile [(r, h)...], base first: the inside is the same line drawn in by the wall."""
    inner = [(max(0, r - wall), max(h, out[0][1] + wall * 1.6)) for r, h in out if r > wall * 1.2]
    lip = [(out[-1][0] - wall * 0.5, out[-1][1] + wall * 0.45)]; return k.lathe(p, out + lip + inner[::-1] + [(0, out[0][1] + wall * 1.6)], glass, seg=96)


def liquid(k, p, prof, mat): return k.lathe(p, [(0, prof[0][1])] + prof + [(0, prof[-1][1])], mat, seg=96)


def tinted(k, name, color, density):
    """Clear liquid that takes light out as light goes through it, so deep is darker than shallow."""
    m = k.mat(name, '#ffffff', 0.0, trans=1.0); b = k._bsdf(m); b.inputs['IOR'].default_value = 1.33; n = Nodes(m); a = n.N.new('ShaderNodeVolumeAbsorption'); a.inputs[0].default_value = (*rgb(color), 1); a.inputs[1].default_value = density; n.L.new(a.outputs[0], n.N['Material Output'].inputs['Volume']); return m


def erl(r, h, neck, wall=0.0016): return [(0, 0), (r * 0.90, 0), (r * 0.985, 0.003), (r, 0.009), (r * 0.985, 0.016), (neck * 1.12, h * 0.70), (neck, h * 0.76), (neck, h * 0.965), (neck * 1.16, h)]
def beak(r, h): return [(0, 0), (r * 0.93, 0), (r * 0.99, 0.003), (r, 0.009), (r, h * 0.97), (r * 1.05, h)]


def titration(K, dur):
    k = K(); cycles(k); k.exposure(1.0); W = bpy.data.worlds.new('room'); k.s.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (0.010, 0.012, 0.016, 1)
    gl = k.mat('glass', '#ffffff', 0.0, trans=1.0); k._bsdf(gl).inputs['IOR'].default_value = 1.47; top = k.mat('top', '#2c2b2a', 0.32, pack='kettle/metal', tile=0.9, look=dict(dirt=0.35), tint='#8b8781'); wd = k.mat('shelf', '#5d4630', 0.6, pack='kettle/wood', tile=0.9, look=dict(dirt=0.4), tint='#9a7b5c'); bk = k.mat('black', '#161617', 0.45); wh = k.mat('ceramic', '#e8e6e0', 0.18); st = k.mat('steel', '#b9bbbe', 0.22, 1.0); ptfe = k.mat('ptfe', '#f4f4f2', 0.35)
    k.box((0, -0.02, 0.05), (4, 0.04, 1.3), top, bevel=0.004)
    # Behind, out of focus: a tiled wall, two shelves of stock bottles, a warm lamp at either end.
    k.box((0, 0.6, -0.95), (5, 1.5, 0.05), k.mat('wall', '#a9b5b6', 0.5, look=dict(dirt=0.25))); r = np.random.default_rng(11)
    for y in (0.055, 0.30): k.box((0, y, -0.76), (4.2, 0.02, 0.24), wd, bevel=0.003)
    inks = [('cu', '#1a6ae6', 24), ('ni', '#2fa565', 26), ('cr', '#f0c419', 26), ('mn', '#7a1f9c', 60), ('co', '#d8345a', 26), ('fe', '#c8742a', 24), ('w', '#dfeaf2', 4)]; L = {n: tinted(k, n, c, d) for n, c, d in inks}; amber = k.mat('amberglass', '#7a3c10', 0.02, trans=1.0); names = [n for n, _, _ in inks]
    for y in (0.065, 0.31):
        x = -1.35
        while x < 1.35:
            rr = 0.026 + 0.018 * r.random(); h = 0.10 + 0.06 * r.random(); q = (x + rr, y, -0.74 + 0.04 * r.random()); body = [(0, 0), (rr, 0), (rr, h * 0.72), (rr * 0.42, h * 0.86), (rr * 0.42, h)]
            if r.random() < 0.35: k.lathe(q, body, amber, seg=40)
            else: k.lathe(q, body, gl, seg=40); k.lathe(q, [(0, 0.003), (rr * 0.93, 0.003), (rr * 0.93, h * (0.30 + 0.38 * r.random())), (0, h * 0.5)], L[names[r.integers(0, 7)]], seg=40)
            k.cyl((q[0], y + h, q[2]), rr * 0.5, 0.022, bk, seg=24); x += rr * 2 + 0.018 + 0.05 * r.random()
    # The stirrer, and the flask on it.
    k.box((0, 0.020, 0), (0.150, 0.040, 0.150), bk, bevel=0.007); k.cyl((0, 0.040, 0), 0.066, 0.004, wh, seg=80); k.lathe((-0.036, 0.018, 0.075), [(0, 0), (0.013, 0), (0.012, 0.012), (0, 0.013)], st, seg=36, pitch=90); on = k.lathe((0.044, 0.018, 0.0745), [(0, 0), (0.003, 0), (0.002, 0.002), (0, 0.0025)], k.mat('on', '#220000', 0.3, emit='#ffa648', power=14), seg=16, pitch=90)
    F = (0, 0.0445, 0); vessel(k, F, erl(0.044, 0.128, 0.0175), 0.0015, gl); surf = 0.040; rin = 0.0424
    # The acid: its walls follow the flask, and its top is a fine sheet that is moved every frame.
    seg, rows = 96, 44; wallp = [(0.0395, 0.0025), (0.0425, 0.0050), (0.0432, 0.0090), (0.0428, 0.0150)]; rs = 0.0428 - (surf - 0.0150) / (0.128 * 0.70 - 0.0150) * (0.0428 - 0.0185); prof = [(1e-5, 0.0025), (0.02, 0.0025)] + wallp + [(lerp(0.0428, rs, i / 6), lerp(0.0150, surf, i / 6)) for i in range(1, 7)]; nb = len(prof); V = [(a * math.cos(q), y, a * math.sin(q)) for a, y in prof for q in np.linspace(0, 2 * math.pi, seg, endpoint=False)]; rad = [rs * (1 - j / rows) + 1e-5 for j in range(1, rows + 1)]; V += [(a * math.cos(q), surf, a * math.sin(q)) for a in rad for q in np.linspace(0, 2 * math.pi, seg, endpoint=False)]; Fc = [(j * seg + i, (j + 1) * seg + i, (j + 1) * seg + (i + 1) % seg, j * seg + (i + 1) % seg) for j in range(nb + rows - 1) for i in range(seg)]
    m = k.mat('acid', '#ffffff', 0.0, trans=1.0); b = k._bsdf(m); b.inputs['IOR'].default_value = 1.33; acid = k.mesh('acid', V, Fc, m, smooth=True); acid.location = G(F); co = np.empty(len(V) * 3); acid.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); topi = np.arange(nb * seg, len(V)); rr = np.hypot(co[topi, 0], co[topi, 1])
    # The pink: a cloud of colour that starts where the drop goes in, sinks, and is wound up by the stirring, faster nearer the middle.
    n = Nodes(m); tc = n.N.new('ShaderNodeTexCoord'); sp = n.N.new('ShaderNodeSeparateXYZ'); n.L.new(tc.outputs['Object'], sp.inputs[0]); val = {}
    def V_(name): v = n.N.new('ShaderNodeValue'); val[name] = v.outputs[0]; return v.outputs[0]
    X, Y, Z = sp.outputs; rho = n.m('SQRT', n.m('ADD', n.m('MULTIPLY', X, X), n.m('MULTIPLY', Y, Y))); ang = n.m('SUBTRACT', n.m('ARCTAN2', Y, X), n.m('MULTIPLY', V_('wind'), n.m('DIVIDE', 0.016, n.m('ADD', rho, 0.006)))); x2, y2 = n.m('MULTIPLY', rho, n.m('COSINE', ang)), n.m('MULTIPLY', rho, n.m('SINE', ang)); cb = n.N.new('ShaderNodeCombineXYZ'); [n.L.new(v, cb.inputs[i]) for i, v in enumerate((x2, y2, Z))]
    ns = n.noise(cb.outputs[0], 95, 5, 0.6, 0.6); dx, dy, dz = n.m('SUBTRACT', x2, 0.0), n.m('SUBTRACT', y2, -0.012), n.m('SUBTRACT', Z, V_('deep')); d2 = n.m('ADD', n.m('ADD', n.m('MULTIPLY', dx, dx), n.m('MULTIPLY', dy, dy)), n.m('MULTIPLY', n.m('MULTIPLY', dz, dz), 1.5)); blob = n.m('POWER', 2.718, n.m('MULTIPLY', n.m('DIVIDE', d2, V_('wide')), -1.0)); dens = n.m('MULTIPLY', n.m('MULTIPLY', blob, n.step(ns, 0.34, 0.62, 0.05, 1.0)), V_('much')); ab = n.N.new('ShaderNodeVolumeAbsorption'); ab.inputs[0].default_value = (*rgb('#ff4fc0'), 1); n.L.new(dens, ab.inputs[1]); n.L.new(ab.outputs[0], n.N['Material Output'].inputs['Volume']); m.cycles.volume_sampling = 'DISTANCE'
    bar = k.lathe((0, 0, 0), [(0, -0.0125), (0.0025, -0.012), (0.0033, -0.010), (0.0033, -0.001), (0.0040, 0), (0.0033, 0.001), (0.0033, 0.010), (0.0025, 0.012), (0, 0.0125)], ptfe, seg=28)
    # The burette's tip and its tap, on a stand. The jet stands inside the neck of the flask, as it should.
    tip = 0.150; q0 = (0, 0, 0.012); k.lathe((q0[0], tip, q0[2]), [(0.0010, 0), (0.0020, 0), (0.0042, 0.040), (0.0048, 0.050), (0.0048, 0.075), (0.0032, 0.075), (0.0032, 0.050), (0.0010, 0.004), (0.0010, 0)], gl, seg=40); k.lathe((q0[0], tip + 0.012, q0[2]), [(0, 0), (0.0012, 0), (0.0030, 0.036), (0, 0.062)], L['w'], seg=24); k.cyl((q0[0] - 0.02, tip + 0.083, q0[2]), 0.0065, 0.040, ptfe, roll=90); vessel(k, (q0[0], tip + 0.090, q0[2]), [(0, 0), (0.0062, 0), (0.0070, 0.004), (0.0070, 0.30)], 0.001, gl)
    k.cyl((0.155, 0, -0.09), 0.006, 0.7, st, seg=28); k.box((0.155, 0.006, -0.05), (0.13, 0.012, 0.20), bk, bevel=0.004); drop = k.lathe((0, 0, 0), [(0.0021 * math.sin(a), 0.0021 * -math.cos(a) * (1.0 if a < 1.57 else 1.25)) for a in np.linspace(0, math.pi, 22)], L['w'], seg=28)
    # What stands round it, near and sharp or far and soft.
    vessel(k, (-0.235, 0, -0.045), beak(0.043, 0.112), 0.0016, gl); liquid(k, (-0.235, 0, -0.045), [(0.0385, 0.0028), (0.0412, 0.009), (0.0412, 0.066)], L['cu'])
    vessel(k, (-0.37, 0, 0.045), erl(0.036, 0.108, 0.015), 0.0014, gl); liquid(k, (-0.37, 0, 0.045), [(0.031, 0.0026), (0.0343, 0.009), (0.0338, 0.016), (0.0275, 0.036)], L['ni'])
    vessel(k, (-0.505, 0, -0.10), beak(0.052, 0.135), 0.0017, gl); liquid(k, (-0.505, 0, -0.10), [(0.047, 0.003), (0.050, 0.010), (0.050, 0.058)], L['fe'])
    X0 = 0.32; [k.box((X0, y, -0.02), (0.235, 0.008, 0.042), wd, bevel=0.002) for y in (0.012, 0.074)]; [k.box((X0 + s * 0.115, 0.043, -0.02), (0.010, 0.086, 0.046), wd, bevel=0.002) for s in (-1, 1)]
    tubes = {n: tinted(k, 'tube' + n, c, d * 7) for n, c, d in inks}    # the same colours, seen through a sixth of the depth
    for i, ink in enumerate(('mn', 'co', 'fe', 'cr', 'ni', 'cu')):
        q = (X0 - 0.088 + 0.0352 * i, 0.016, -0.02); vessel(k, q, [(0, 0), (0.0040, 0.0008), (0.0068, 0.0035), (0.0080, 0.008), (0.0080, 0.112), (0.0092, 0.114)], 0.0010, gl); fill = 0.040 + 0.020 * ((i * 7) % 5) / 4; liquid(k, q, [(0.0030, 0.0020), (0.0058, 0.0040), (0.0072, 0.0085), (0.0072, fill)], tubes[ink])
    dish = [(0, 0), (0.036, 0), (0.040, 0.004), (0.041, 0.014)]; vessel(k, (0.52, 0, 0.03), dish, 0.0014, gl); cr = tinted(k, 'bluestone', '#1b62d8', 170); k._bsdf(cr).inputs['Roughness'].default_value = 0.08; k._bsdf(cr).inputs['IOR'].default_value = 1.52
    for i in range(46):
        a, d, sz = r.random() * 6.28, 0.030 * math.sqrt(r.random()), 0.0035 + 0.006 * r.random(); o = k.box((0.52 + d * math.cos(a), 0.0045 + sz * 0.6 + 0.008 * r.random() * (1 - d / 0.03), 0.03 + d * math.sin(a)), (sz * 1.5, sz * 0.8, sz), cr, yaw=r.random() * 360, pitch=r.random() * 50, roll=r.random() * 50, bevel=0.0002)
    k.area((-0.55, 0.62, -0.42), (0, 0.06, 0), 13, (0.7, 0.35), '#ffe2ba'); k.area((0.75, 0.55, -0.40), (0.1, 0.05, 0), 9, (0.5, 0.5), '#ffd09a'); k.area((0.05, 0.75, 0.75), (0, 0.05, 0), 6.5, (1.1, 0.5), '#dfe9f6'); k.area((0, 0.16, -0.55), (0, 0.10, 0.4), 1.2, (1.8, 0.12), '#cfe0f4'); k.area((0, 0.80, -0.50), (0, 0.10, -0.93), 9, (2.6, 0.2), '#e6eef2'); k.area((0, 0.02, -0.55), (0, 0.22, -0.93), 3, (2.6, 0.05), '#ffe6c4'); [k.lamp((x, 0.52, -0.62), 5, '#ffb46b', 0.05) for x in (-1.0, 1.0)]
    # Glass is lit by what stands behind it: the lamps themselves are not seen in it, only the wall they light and a thin shine on its face.
    for o in k.s.collection.objects:
        if o.type == 'LIGHT': o.visible_camera = o.visible_transmission = False
    T = dur / DROPS; fall0 = 0.62 * T; hgt = tip - (F[1] + surf); tf = math.sqrt(2 * hgt / 9.81); w = 2 * math.pi / dur
    def update(t):
        c = t % T; hit = fall0 + tf; age = (c - hit) % T
        # A drop swells at the tip, lets go, and falls.
        g = ease(c, 0.05, fall0); size = max(0.05, g ** 0.4)
        if c < fall0: k.place(drop, (q0[0], tip - 0.0015 * size, q0[2]), scale=size)
        elif c < hit: k.place(drop, (q0[0], tip - 0.0015 - 4.905 * (c - fall0) ** 2, q0[2]), scale=1)
        drop.hide_render = c >= hit or c < 0.05
        # The surface: drawn down in the middle by the stirring, and ringed where the drop went in.
        z = 0.0045 * ((rr / rs) ** 2 - 0.5) - 0.0020 * np.exp(-(rr / 0.007) ** 2); dd = np.hypot(co[topi, 0] - q0[0], co[topi, 1] + q0[2]); z += 0.0011 * math.exp(-age / 0.16) * np.cos(dd * 900 - age * 95) * np.exp(-((dd - 0.13 * age) / 0.010) ** 2) * (dd < rs * 1.4); cc = co.copy(); cc[topi, 2] = surf + z * np.clip((rs - rr) / 0.002 + 0.0, 0, 1) + 0.0022 * (1 - np.clip((rs - rr) / 0.002, 0, 1)); acid.data.vertices.foreach_set('co', cc.ravel()); acid.data.update()
        fade = ease(age, 0, 0.10) * (1 - ease(age, 0.45 * T, 0.97 * T)); val['much'].default_value = 150 * fade; val['wide'].default_value = (0.0055 + 0.0125 * (1 - math.exp(-age / 0.7))) ** 2; val['deep'].default_value = surf - 0.003 - 0.018 * (1 - math.exp(-age / 0.45)); val['wind'].default_value = -5.5 * age
        k.place(bar, (0, F[1] + 0.0075, 0), 360 * SPIN * t); bar.rotation_mode = 'XYZ'; bar.rotation_euler = (math.radians(90), 0, math.radians(360 * SPIN * t))
        s = math.sin(w * t); k.shoot([0.020 * s, 0.135, 0.98], [0.007 * s, 0.077, 0], 42, focus=0.985, fstop=4.0)
    return k, update
