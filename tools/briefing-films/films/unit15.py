"""Touchstone, the old laboratory on the moor: a fine morning, a long hall full of light, and a bench left free."""
from props import *
from loops.practice import vessel, liquid

# The game's own sun: east-south-east, thirty-six degrees up. It comes in at the east windows and through the hall's glass roof.
HEAD = 70
SUN = dict(sun=(HEAD, 36), strength=0.1, sun_power=5.0, sun_color='#fff4e4', clouds=0)
LOOK = dict(dirt=0.3, gain=1.0)
TREES, TUFTS, SKY = 'textures/verdigris/real/trees.webp', 'textures/verdigris/real/plants.webp', 'textures/brinewire/real/sky.jpg'


def base(K, ev=0.0, eye=None, sky=1.0, warm=6500, skip=None):
    k = K('touchstone', LOOK); k.sky(**SUN); k.photo_sky(SKY, 0.595, HEAD, sky, '#8a8f78'); k.exposure(ev)
    v = k.s.view_settings; v.use_white_balance = True; v.white_balance_temperature = warm
    if eye: k.cards(eye, HEAD, TREES, (1.25, 1.25, 1.1), skip=skip); k.wear('tufts', TUFTS, (1.5, 1.6, 0.8), 0.5)
    else: k.hide('tufts')
    for o in k.world_objs:
        if any(n in o.name for n in (':pane', 'roofGlass')): o.visible_shadow = False      # thin glass: the sun goes through it
    return k


def inside(K, ev, see, warm=7400, sun=6.5):
    """Indoors: the sun through the glass, and `fill` for what comes back off the walls. see: [x0, x1, z0, z1]; what stands wholly outside it is taken away."""
    k = base(K, ev, sky=0.8, warm=warm); k.calm('benchTop', rough=0.42, relief=0.2); k.calm('floor', rough=0.28, relief=0.3); k.calm('oakDark', 'oak', rough=0.5, relief=0.3); k.sun.data.energy = sun
    bpy.context.view_layer.update()
    for o in list(k.world_objs):
        if o.type != 'MESH' or 'ground' in o.name: continue
        c = [o.matrix_world @ Vector(q) for q in o.bound_box]; x = [q.x for q in c]; z = [-q.y for q in c]
        if max(x) < see[0] or min(x) > see[1] or max(z) < see[2] or min(z) > see[3]: k.world_objs.remove(o); bpy.data.objects.remove(o)
    return k


def fill(k, p, to, power, size=(3.0, 2.0), color='#f4f1ea'):
    """Light back off the white tiles behind the camera, which a few bounces do not bring."""
    l = k.area(p, to, power, size, color)
    for o in k.s.collection.objects:
        if o.type == 'LIGHT' and o.data.type == 'AREA': o.visible_camera = o.visible_glossy = o.visible_transmission = False
    return l


def green(k):
    """The lawn as the game colours it, which the two photographs alone do not."""
    for m in bpy.data.materials:
        if not m.name.startswith('turf~'): continue
        N, L, b = m.node_tree.nodes, m.node_tree.links, k._bsdf(m); c = b.inputs['Base Color']; q = N.new('ShaderNodeVectorMath'); q.operation = 'MULTIPLY'; q.inputs[1].default_value = (0.80, 1.02, 0.55); L.new(c.links[0].from_socket, q.inputs[0]); L.new(q.outputs[0], c)


def landing(K, dur):
    """The lander comes down on its stone circle, in front of a long stone house under the moor."""
    eye = (17.5, 3.2, 59.0); k = base(K, 0.0, eye, skip=lambda x, z: math.hypot(x, z) > 210); k.fog(0.0007, '#e3e9ee', (0, 0, 0), (700, 60, 700)); k.even_haze(0.3); g = k.ground_at(0, 46, 20); green(k); k.calm('turf', rough=0.8, relief=0.35)
    fly = touchdown(k, (-1, g, 46), 205, dust=('#dcdcd2', 0.05), power=700, rest=0, height=13)
    a = k.person('pilot-f168'); ga = k.ground_at(1.2, 20, 20)
    def update(t):
        fly(t); a.pose((-0.6, ga, 20), 10, 'look', t)
        k.shoot([eye[0] - 0.45 * t, eye[1] + 0.10 * t, eye[2] - 0.20 * t], [-4.0, 5.4, 18], 27, hand=0.04, t=t)
    return k, update


def hall(K, dur):
    """In at the front door: a long hall under a glass roof, laboratories open on both sides, people at work."""
    k = inside(K, 0.9, (-5, 5, -66, 3))
    a = k.person('lab-m154'); b = k.person('lab-f152'); c = k.person('town-f009')
    def update(t):
        a.pose((0.95, 0, -25 + 1.25 * t), 4, 'walk', t); b.pose((-1.75, 0, -14.6), 70, 'talk', t); c.pose((-0.75, 0, -14.1), 250, 'idle', t + 1)
        k.shoot([0.45, 1.72, -3.0 - 0.75 * t], [-0.15, 2.1, -22], 26, hand=0.02, t=t)
    return k, update


X, Y, Z = 9.72, 1.0, -4.3        # a spot on the first bench, in the sun of its window


def blue(k, i):
    """One copper solution at six strengths, pale to dark."""
    c = ('#bfe3f2', '#86cbea', '#4cabdf', '#1f86cc', '#0f5fab', '#083c80')[i]; m = k.mat(f'copper{i}', c, 0.06, emit=c, power=0.24); k._bsdf(m).inputs['Alpha'].default_value = 0.45 + 0.09 * i; m.surface_render_method = 'BLENDED'; m.use_backface_culling = True; return m


def colours(K, dur):
    """Six flasks of one blue, pale to dark, in the sun of a window; a chemist bends down to compare them."""
    k = inside(K, 0.45, (3, 60, -16, 0)); k.cut_box((9.2, 0.97, -6.6), (10.8, 1.9, -1.9)); y = k.ground_at(X, Z, 1.6)
    gl = k.mat('flask', '#dfe8ea', 0.03); k._bsdf(gl).inputs['Alpha'].default_value = 0.05; gl.surface_render_method = 'BLENDED'; ck = k.mat('stopper', '#8a6a48', 0.8)
    for i in range(6):
        q = (X + 0.05 * (i % 2), y, Z + 0.50 - 0.20 * i); R, N_ = 0.050, 0.0085
        # A pear on a small flat foot, run out into a long neck.
        curve = lambda d: [(float(max(N_, R * math.sin(min(u, math.pi * 0.985)) ** 0.78 * (1 if u < 1.57 else 1 - 0.30 * ((u - 1.57) / 1.57) ** 1.3)) - d), float(0.052 - 0.052 * math.cos(u) + 0.022 * max(0, u - 1.57) / 1.57)) for u in np.linspace(0.62, math.pi * 0.985, 26)]
        out = curve(0); lo = out[0][1]; out = [(r_, h - lo) for r_, h in out]; top = out[-1][1]
        vessel(k, q, [(0, 0), (out[0][0] * 0.94, 0)] + out[1:] + [(N_, top + 0.012), (N_, 0.235), (N_ * 1.25, 0.238)], 0.0014, gl)
        fl = [(r_ - 0.0015, max(h, 0.0026)) for r_, h in out]; liquid(k, q, fl + [(N_ - 0.0015, top + 0.012), (N_ - 0.0015, 0.180)], blue(k, i))
        sh = k.lathe(q, [(0, 0.001)] + [(r_ * 0.9, h + 0.001) for r_, h in out] + [(0, top)], ck, seg=40); sh.visible_camera = sh.visible_glossy = False      # see-through things cast no shadow here
        k.cyl((q[0], y + 0.229, q[2]), N_ * 0.86, 0.022, ck, seg=24)
    fill(k, (X - 2.6, 2.6, Z + 1.0), (X + 0.6, 1.3, Z), 60); a = k.person('lab-f152')
    def update(t):
        s = ease(t, 0.3, 2.2); a.pose((11.05, 0, Z - 0.25 - 0.10 * s), 278, 'idle', t, bend={'Spine': (12 + 12 * s, 0, 0), 'Neck': (6 + 8 * s, 6 - 14 * ease(t, 2.4, 4.4), 0), 'R UpperArm': (-16 * s, 0, 0), 'L UpperArm': (-16 * s, 0, 0)})
        k.shoot([X - 1.02, y + 0.20, Z + 0.62 - 0.17 * t], [X + 0.3, y + 0.175, Z + 0.20 - 0.15 * t], 38, focus=1.15, fstop=4, hand=0.004, t=t)
    return k, update


def place(K, dur):
    """A bench with nobody at it, its glass set out and its notebook open; the chemist at the next one looks round."""
    k = inside(K, 0.75, (3, 60, -47, -31)); fill(k, (5.0, 4.0, -37.5), (11.0, 1.0, -37.5), 200, (5.0, 2.0))
    a = k.person('town-f009')
    def update(t):
        u = ease(t, 1.4, 2.6); a.pose((11.0, 0, -39.1), lerp(85, -40, u), 'idle', t, bend={'Spine': (10 * (1 - u), 0, 0), 'Neck': (12 * (1 - u), 0, 0)})
        k.shoot([5.9 + 0.42 * t, 1.68, -33.4 - 0.10 * t], [10.1, 1.16, -35.9], 30, hand=0.012, t=t)
    return k, update


SHOTS = [landing, hall, colours, place]
