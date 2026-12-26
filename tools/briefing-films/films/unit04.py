"""Bellows, the gas works above the clouds: jammed tanks, and one sealed cylinder that will not go cold."""
from props import *

HIGH = dict(sun=(236, 13), strength=0.085, sun_power=4.0, sun_color='#ffdcb4', clouds=0.32, cloud_color='#c4c8d0', haze=0.6)
LOOK = dict(dirt=0.75, snow=0.55, gain=1.25)


def cloud_sea(k, y=-26, haze=True):
    """A sea of cloud tops under the decks, out to the horizon."""
    from mathutils import noise
    n, R = 330, 1500
    v, f = [], []
    for i in range(n + 1):
        for j in range(n + 1):
            u, w = i / n * 2 - 1, j / n * 2 - 1
            x, z = math.copysign(abs(u) ** 2.2, u) * R, math.copysign(abs(w) ** 2.2, w) * R
            q = Vector((x * 0.012, z * 0.012, 3))
            # Heaps: each octave is a bed of domes, small ones riding on big ones.
            h = 0
            for f1, amp in ((1, 11), (2.3, 6), (5.1, 3), (11, 1.5), (23, 0.7)):
                d = noise.voronoi(q * f1, distance_metric='DISTANCE')[0][0]; h += amp * math.sqrt(max(0, 1 - d * d * 1.3))
            v.append((x, h, z))
    for i in range(n):
        for j in range(n): a = i * (n + 1) + j; f.append((a, a + 1, a + n + 2, a + n + 1))
    m = bpy.data.materials.new('cloudsea'); m.use_nodes = True
    b = k._bsdf(m); b.inputs['Base Color'].default_value = (0.86, 0.88, 0.92, 1); b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0
    b.inputs['Subsurface Weight'].default_value = 1; b.inputs['Subsurface Radius'].default_value = (9, 9, 10); b.inputs['Subsurface Scale'].default_value = 1
    o = k.mesh('cloudsea', v, f, m, smooth=True, tile_uv=False); k.place(o, (0, y - 14, 0))
    if not haze: return o    # a close shot of thin vapour: a haze box over it would drown it
    k.fog(0.05, '#eef1f6', (0, y - 3, 0), (900, 26, 900), aniso=0.5, patchy=0.9, fall=9)
    k.fog(0.0011, '#cfd8e6', (0, y, 0), (900, 90, 900), aniso=0.5)
    return o


def clouds_only(k):
    """The world's own cloud heads are stand-ins; the sea replaces them."""
    k.hide('cumul', 'cloud')
    for o in list(k.world_objs):
        if o.type == 'MESH' and max(o.dimensions) > 60 and not any(m and any(n.type == 'TEX_IMAGE' for n in m.node_tree.nodes) for m in o.data.materials): o.hide_render = True


def frosted(k): return k.mat('frosted', '#d8dee6', 0.62, 0.0, pack='bellows/paint', tile=1.6, look=dict(dirt=0.35, snow=0.5), tint='#e6edf4')


def bottle(k, p, mat, r=0.23, h=1.45):
    """An upright gas cylinder with its valve and collar."""
    steel = k.mat('valve', '#8c8880', 0.3, 0.95)
    k.lathe(p, [(0, 0), (r * 0.9, 0), (r, 0.03), (r, h - 0.26), (r * 0.93, h - 0.16), (r * 0.72, h - 0.07), (r * 0.36, h), (0, h)], mat, seg=48)
    k.cyl((p[0], p[1] + h - 0.01, p[2]), 0.042, 0.13, steel); k.cyl((p[0], p[1] + h + 0.11, p[2]), 0.075, 0.028, steel)
    k.tube([(p[0], p[1] + h + 0.06, p[2]), (p[0] + 0.1, p[1] + h + 0.06, p[2])], 0.018, steel)


def works(K, dur):
    """The works over its sea of cloud at sundown, plumes standing off the jammed tanks."""
    k = K('bellows', LOOK); clouds_only(k); cloud_sea(k)
    k.sky(**HIGH); k.exposure(-0.1)
    for p, r in (((-50, 18, -48), 1.6), ((0, 34, 4), 1.4), ((60, 44, -64), 1.2)): k.plume(p, r, 26, 0.16, '#eef0f4', rise=4.0, spread=2.6, lean=(18, 3), churn=1.2)
    def update(t): k.shoot([70 - 1.3 * t, 24 + 0.15 * t, 112 - 1.6 * t], [-2, 5, 4], 34, hand=0.05, t=t)
    return k, update


def docking(K, dur):
    """The lander lifts out of the cloud and slides in over the landing stage."""
    k = K('bellows', LOOK); clouds_only(k); cloud_sea(k)
    k.sky(**HIGH); k.exposure(-0.1)
    fly = touchdown(k, (6, 0.12, 76), 160, dust=('#eef1f6', 0.10), height=9, end=4.3, power=2600, rest=200, wash=4)
    a = k.person('crew-m104')
    k.falling('snow', 1400, ((-10, 0, 68), (16, 10, 98)), (2.4, 0.4), size=0.010)
    def update(t):
        y = fly(t)
        a.pose((-1.6, 0.05, 84.5), 138, 'idle', t, bend={'R UpperArm': (-150, 0, -10), 'L UpperArm': (-150, 0, 10)} if t < 3.7 else None)
        k.shoot([-5.5 + 0.12 * t, 1.55, 92.6 - 0.1 * t], [4.2, 2.0 + 0.45 * y, 76], 28, focus=(4, 2, 78), fstop=3.5, hand=0.02, t=t)
    return k, update


def relief(K, dur):
    """A jammed tank lifts its relief valve: a roar of white vapour, and the crew shield their faces."""
    k = K('bellows', LOOK); clouds_only(k); cloud_sea(k, haze=False)
    k.sky(**HIGH); k.exposure(-0.05)
    k.fine(26); fr = frosted(k); steel = k.mat('pipe', '#77746e', 0.4, 0.9, pack='bellows/plate', tile=0.8, look=dict(dirt=0.7, snow=0.3))
    red = k.mat('needle', '#a02a1c', 0.5)
    T = (6.0, 0, 41.5)
    k.lathe(T, [(0, 0.5), (0.8, 0.55), (1.35, 0.85), (1.5, 1.3), (1.5, 4.0), (1.35, 4.45), (0.8, 4.75), (0, 4.8)], fr, seg=64)
    for y in (1.3, 2.65, 4.0): k.lathe((T[0], y, T[2]), [(1.5, -0.05), (1.56, -0.05), (1.56, 0.05), (1.5, 0.05)], steel, seg=64)
    for a in range(4): k.box((T[0] + 1.1 * math.cos(a * 1.571 + .785), 0.45, T[2] + 1.1 * math.sin(a * 1.571 + .785)), (0.16, 0.95, 0.16), steel)
    V = (T[0] - 1.5, 2.9, T[2] + 0.35)
    k.tube([(T[0] - 1.35, 2.9, V[2]), (V[0] - 0.42, 2.9, V[2])], 0.085, steel); k.cyl((V[0] - 0.36, 2.78, V[2]), 0.13, 0.42, steel)
    k.cyl((T[0] - 0.62, 2.1, T[2] + 1.44), 0.20, 0.07, steel, pitch=90); k.cyl((T[0] - 0.62, 2.1, T[2] + 1.516), 0.175, 0.004, k.mat('dialface', '#e8e4da', 0.4), pitch=90)
    nd = k.box((T[0] - 0.62, 2.1, T[2] + 1.525), (0.012, 0.28, 0.004), red, bevel=0.001)
    j, amt = k.plume((0, 0, 0), 0.62, 8.5, 2.2, '#ffffff', rise=9, spread=2.4, churn=1.3, soft=0.12, amb=0.9)
    j.rotation_mode = 'XYZ'; j.location = G((V[0] - 0.42, 2.95, V[2])); j.rotation_euler = (0, math.radians(-62), 0)
    a, b = k.person('crew-f101'), k.person('crew-m107')
    k.falling('snow', 2200, ((-8, 0, 36), (12, 8, 54)), (-1.6, 0.6), size=0.012)
    def update(t):
        go = ease(t, 0.9, 1.15); shake = 0.02 * go * (1 - 0.6 * win(t, 1.6, 5))
        amt(go * (1 + 0.15 * wob(t * 9, 2))); nd.rotation_euler = (0, math.radians(-70 + 150 * ease(t, -0.8, 1.0) - 30 * ease(t, 1.4, 5) + 3 * wob(t * 20, 1)), 0)
        g = ease(t, 1.0, 1.4)
        guard = {'R UpperArm': (-95 * g, 0, 0), 'R Forearm': (-60 * g, 30 * g, 0), 'L UpperArm': (-85 * g, 0, 0), 'L Forearm': (-70 * g, -30 * g, 0), 'Spine': (-10 * g, 0, 0), 'Neck': (20 * g, 0, 0)}
        a.pose((2.7 - 0.35 * g, 0, 43.9 + 0.35 * g), 110 + 14 * g, 'look', t + 1, bend=guard)
        b.pose((1.3, 0, 42.2 - 0.3 * g), 82, 'idle', t + 2, bend=guard)
        k.shoot([-1.6 + 0.05 * t, 1.62, 47.6], [4.2, 2.35, 42.0], 27, focus=(4, 2, 43), fstop=3.0, hand=0.012 + shake, t=t * (1 + 2 * go))
    return k, update


def warm(K, dur):
    """The frozen deck: every bottle white with frost but one, bare and wet, and a rigger warming bare hands at it."""
    k = K('bellows', dict(LOOK, snow=0.9)); clouds_only(k); cloud_sea(k, haze=False)
    k.sky(**dict(HIGH, sun=(250, 9))); k.exposure(0.1)
    k.fine(16); ice = k.mat('bottlefrost', '#cdd6df', 0.75, pack='lanternfall/snow', tile=0.5, look=dict(dirt=0.1))
    bare = k.mat('bottlebare', '#5d3a2a', 0.28, 0.35, pack='bellows/paint', tile=0.9, look=dict(dirt=0.5, wet=0.9), tint='#9a5a44')
    B = (-6.0, 0.02, 34.0)
    for i, (x, z) in enumerate(((-7.05, 33.6), (-6.55, 33.15), (-5.45, 33.3), (-4.9, 33.75), (-7.6, 34.2), (-4.35, 34.1))): bottle(k, (x, 0.02, z), ice)
    bottle(k, B, bare)
    k.lathe((B[0], 0.035, B[2]), [(0.1, 0.0), (0.46, 0.0)], k.mat('melt', '#0c0f12', 0.03), seg=40)
    k.plume((B[0], 0.9, B[2]), 0.32, 2.4, 0.5, '#f4f6f9', rise=0.5, spread=1.2, churn=1.6, amb=0.6)
    a = k.person('crew-m108'); b = k.person('hand-m112')
    k.falling('snow', 1500, ((-13, 0, 29), (0, 6, 41)), (0.9, 0.3), size=0.009)
    breath, puff = k.plume((0, 0, 0), 0.07, 0.55, 2.0, '#ffffff', rise=0.25, spread=2.4, amb=0.7)
    def update(t):
        a.pose((-6.72, 0.02, 34.30), 112, 'idle', t, bend={'Spine': (16, 0, 0), 'Neck': (10, 0, 0), 'R UpperArm': (-52 + 2 * wob(t * 2, 1), 0, 0), 'L UpperArm': (-52 + 2 * wob(t * 2, 2), 0, 0), 'R Forearm': (-40, 0, 0), 'L Forearm': (-40, 0, 0)})
        b.pose((-4.6, 0.02, 35.4), 232, 'look', t + 1.5)
        h = a.at('Head', (0, 0.05, 0.14)); breath.location = G(h); puff(max(0, math.sin(t * 1.9)) ** 2 * 0.7)
        k.shoot([-4.9 + 0.09 * t, 1.42, 37.7 - 0.12 * t], [-6.15, 1.06, 34.1], 40, focus=(B[0], 1.0, B[2] + .2), fstop=2.0, hand=0.007, t=t)
    return k, update


SHOTS = [works, docking, relief, warm]
