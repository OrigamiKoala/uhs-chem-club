"""Lanternfall, the glacier lighthouses: every tower goes black, put out by light nobody can see."""
from props import *

POLAR = dict(night=True, horizon='#3f5566', zenith='#121a28', clouds=0.15, cloud_color='#2a3642', sun=(158, 40), sun_power=1.7, sun_color='#c2d2ee', sun_size=1.0)
LOOK = dict(dirt=0.35, snow=0.35, gain=1.1)


def tower(k, p, h=15.0, lamp=9000, yaw=0):
    """A stone lighthouse with an iron gallery and a glazed lamp room. Returns set(amount): 0 dark, 1 lit."""
    e = empty(k, p, yaw)
    st = k.mat('towerstone', '#8b8a86', 0.85, pack='lanternfall/rock', tile=2.4, look=dict(dirt=0.7, snow=0.35), tint='#c9c8c4')
    ir = k.mat('towiron', '#2b2f33', 0.5, 0.8, pack='lanternfall/plate', tile=1.0, look=dict(dirt=0.6, snow=0.5), tint='#6c7276'); gl = k.mat('lampglass', '#cfe0e6', 0.05, trans=0.92)
    k.lathe((0, 0, 0), [(3.0, -3), (3.0, 0.4), (2.7, 0.7), (1.95, h * 0.55), (1.65, h - 1.0), (2.0, h - 0.6), (2.35, h - 0.35), (2.35, h - 0.1), (0, h - 0.1)], st, seg=56, parent=e)
    k.lathe((0, h - 0.1, 0), [(0, 0), (2.5, 0), (2.5, 0.12), (0, 0.12)], ir, seg=56, parent=e)
    for i in range(20): a = i * math.pi / 10; k.cyl((2.4 * math.cos(a), h, 2.4 * math.sin(a)), 0.022, 1.05, ir, parent=e, seg=6)
    for y in (0.55, 1.05): k.lathe((0, h + y, 0), [(2.38, -0.02), (2.42, -0.02), (2.42, 0.02), (2.38, 0.02)], ir, seg=56, parent=e)
    k.lathe((0, h, 0), [(1.45, 0), (1.5, 0), (1.5, 0.7), (1.45, 0.7)], ir, seg=12, parent=e); k.lathe((0, h + 0.7, 0), [(1.46, 0), (1.46, 1.7)], gl, seg=12, parent=e, smooth=False)
    for i in range(12): a = i * math.pi / 6; k.cyl((1.48 * math.cos(a), h + 0.7, 1.48 * math.sin(a)), 0.03, 1.7, ir, parent=e, seg=6)
    k.lathe((0, h + 2.4, 0), [(1.75, 0), (1.72, 0.12), (1.2, 0.62), (0.4, 1.0), (0.18, 1.15), (0.18, 1.5), (0, 1.5)], ir, seg=40, parent=e)
    wick = k.mat(f'towerlamp{p[0]:.0f}', '#151310', 0.3, emit='#ffd592', power=30); k.lathe((0, h + 0.95, 0), [(0, 0), (0.36, 0.08), (0.46, 0.6), (0.36, 1.12), (0, 1.2)], wick, seg=30, parent=e)
    for i, y in enumerate((h * 0.25, h * 0.5)): k.box((0, y, 2.45 - 0.5 * i), (0.5, 0.95, 0.5), ir, parent=e)
    L = k.lamp((p[0], p[1] + h + 1.5, p[2]), lamp, '#ffcf8c', 0.4)
    em = wick.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
    def set_(a): em.default_value = 30 * a; L.data.energy = lamp * a
    set_.top = (p[0], p[1] + h + 1.55, p[2])
    return set_


def ring(k, spots, h=14, lamp=9000): return [tower(k, (x, k.ground_at(x, z, 45), z), h, lamp) for x, z in spots]


def base(K):
    k = K('lanternfall', LOOK); k.sky(**POLAR); k.exposure(1.7)
    k.fog(0.0016, '#9fb4c8', (0, 0, 0), (500, 90, 500), aniso=0.5, patchy=0.4)
    k.hide('aurora')
    return k


def blackout(K, dur):
    """Night over the glacier. One after another, five lighthouses go out, until only the aurora lights the ice."""
    k = base(K); aurora(k, z=-640, y=190, h=420, wide=1900, power=1.6)
    T = ring(k, ((-30, 34), (38, 26), (-50, -8), (44, -22), (4, -46)), 14, 14000)
    sh = [beam(k, 90, 0.5, 6, '#ffe2b0', 1.4) for _ in T]
    a = k.person('yard-m106', lamp=40)
    gy = k.ground_at(8.5, 66, 20)
    def update(t):
        for i, (s, b) in enumerate(zip(T, sh)):
            off = 1.1 + 0.62 * i; u = t - off
            on = 1.0 if u < 0 else (0.45 if 0.06 < u < 0.12 or 0.2 < u < 0.25 else 0.0)
            s(on); b.hide_render = on < 0.9
            k.place(b, s.top, 40 + i * 70 + t * 26, 3)
        a.pose((8.5, gy, 66), 184, 'look', t)
        k.shoot([12.6 - 0.12 * t, gy + 2.3, 76.5 - 0.35 * t], [2, 19.5, 0], 22, focus=30, fstop=5.6, hand=0.02, t=t)
    return k, update


def airship(k):
    """A rigid airship with every lamp out, built like the mail ship wrecked on the south plain (src/three/lanternfall/works/wreck.js): never the Avalon, which is the only ship of its kind."""
    e = empty(k); m = k.mat('unlit', '#0b0d10', 0.6, 0.3); R = 8.4; L = 84
    hull = lambda t: R * (max(0, 1 - ((0.3 - t) / 0.3) ** 2) ** 0.55 if t < 0.3 else max(0, 1 - ((t - 0.3) / 0.72) ** 2.1) ** 0.95)
    k.lathe((0, 0, 0), [(hull(i / 40), L * (0.5 - i / 40)) for i in range(41)], m, seg=16, pitch=90, parent=e, smooth=False)
    for s in (-1, 1):
        k.box((s * 6.4, 0, -32), (9, 0.5, 11), m, parent=e); k.box((0, s * 6.4, -32), (0.5, 9, 11), m, parent=e)
        for z in (-14, 8): k.box((s * 9.6, -4.6, z), (1.6, 1.8, 4.6), m, parent=e); k.box((s * 8.2, -3.4, z), (3, 0.25, 0.5), m, roll=s * 35, parent=e)
    k.box((0, -9.2, 20), (2.6, 2.6, 9), m, parent=e); k.box((0, -7.9, 0), (1.2, 1.4, 44), m, parent=e)
    return e


def dark_ship(K, dur):
    """Something with no lights on crosses the aurora above the dead towers."""
    k = base(K); aurora(k, z=-640, y=170, h=460, wide=1900, power=2.0, colors=('#58d08e', '#6bc8a4', '#7a78c8'))
    T = ring(k, ((-20, 36),), 15); T[0](0)
    S = airship(k)
    a = k.person('crew-m103'); gy = k.ground_at(-7, 58, 14)
    def update(t):
        k.place(S, (120 - 34 * t, 205 + 1.5 * t, -260), 270, 0, -4)
        a.pose((-7, gy, 58), 176, 'idle', t, bend={'Neck': (-24, 0, 0), 'Head': (-10, 0, 0)})
        k.shoot([-3.6, gy + 1.25, 64.4 - 0.1 * t], [-5.4 + 0.2 * t, gy + 17.0, 30], 22, focus=(-7, gy + 1.6, 58), fstop=5.6, hand=0.012, t=t)
    return k, update


def lens(k, p, r=0.62):
    """A Fresnel lens standing at p: a bull's eye ringed by stepped glass prisms, in a brass frame. Faces +z."""
    e = empty(k, p)
    gl = k.mat('fresnel', '#e6f3ee', 0.02, trans=1.0); gl.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.5
    br = k.mat('brass', '#7d6338', 0.42, 0.9)
    for s in (1,):
        k.lathe((0, 0, 0), [(0, 0.10), (0.09, 0.094), (0.17, 0.07), (0.20, 0.045), (0.20, 0), (0, 0)], gl, seg=72, pitch=90 * s, parent=e).location = G((0, 0, s * 0.42))
        for i in range(7):
            a = 0.215 + i * 0.056
            k.lathe((0, 0, 0), [(a, 0), (a, 0.03), (a + 0.012, 0.075 - 0.004 * i), (a + 0.047, 0.018), (a + 0.047, 0), (a, 0)], gl, seg=84, pitch=90 * s, parent=e).location = G((0, 0, s * (0.42 - 0.006 * i * i * 0.4)))
        k.lathe((0, 0, 0), [(0.61, -0.03), (0.66, -0.03), (0.66, 0.06), (0.61, 0.06), (0.61, -0.03)], br, seg=84, pitch=90 * s, parent=e).location = G((0, 0, s * 0.38))
    for x in (-0.62, 0.62): k.box((x, -0.46, 0.40), (0.035, 0.94, 0.07), br, parent=e)
    k.cyl((0, -0.98, 0), 0.10, 0.36, br, parent=e); k.lathe((0, -1.02, 0), [(0, 0), (0.5, 0), (0.5, 0.06), (0.14, 0.12), (0, 0.12)], br, seg=48, parent=e)
    return e


def room(k, p, leave_out=None):
    """The lamp room at the top of a tower: iron floor, twelve glazing bars (`leave_out` drops one the camera would swing through, or one behind the lens that breaks the filament's reflection into sparks), a ring of windows on the night."""
    ir = k.mat('roomiron', '#33383b', 0.5, 0.8, pack='lanternfall/plate', tile=0.9, look=dict(dirt=0.7), tint='#848c90'); gl = k.mat('pane', '#bcd0d8', 0.04, trans=0.96)
    k.lathe(p, [(0, -0.06), (2.4, -0.06), (2.4, 0), (0, 0)], ir, seg=48); k.lathe(p, [(2.1, 0), (2.1, 0.8), (2.18, 0.8), (2.18, 0)], ir, seg=12, smooth=False)
    k.lathe(p, [(2.3, 3.0), (1.7, 3.35), (0.3, 3.8), (0, 3.8)], ir, seg=36)
    for i in range(12):
        if i == leave_out: continue
        a = i * math.pi / 6; k.cyl((p[0] + 2.13 * math.cos(a), p[1] + 0.8, p[2] + 2.13 * math.sin(a)), 0.03, 2.25, ir, seg=8)
    k.lathe((p[0], p[1] + 1.9, p[2]), [(2.1, -0.02), (2.16, -0.02), (2.16, 0.02), (2.1, 0.02)], ir, seg=12, smooth=False)


def relight(K, dur):
    """The keeper throws the switch. The filament burns bright inside the lens, and still no beam leaves the tower."""
    k = base(K); aurora(k, z=-640, y=150, h=420, wide=1900, power=1.2); k.exposure(1.0)
    P = (0, 24.0, 40); room(k, P, leave_out=9); C = (P[0] - 0.55, P[1] + 1.55, P[2] - 0.35); e = lens(k, C)
    k.place(e, C, 150)
    fil = k.mat('filament', '#000000', 1, emit='#ffb765', power=0); k.tube([(C[0] - 0.05, C[1] - 0.09, C[2]), (C[0] - 0.03, C[1] + 0.07, C[2]), (C[0], C[1] - 0.05, C[2]), (C[0] + 0.03, C[1] + 0.07, C[2]), (C[0] + 0.05, C[1] - 0.09, C[2])], 0.006, fil)
    k.lathe(C, [(0.05, -0.16), (0.10, -0.1), (0.13, 0.02), (0.09, 0.14), (0, 0.18)], k.mat('bulb', '#ffffff', 0.02, trans=1.0), seg=36)
    # A bulb is a thin shell of glass, not a solid ball: what is inside it is seen straight. Clear glass casts no shadow here: it would land as grain.
    k._bsdf(k.mats['bulb']).inputs['IOR'].default_value = 1.0
    for o in bpy.data.objects:
        if hasattr(o.data, 'materials') and any(m and m.name in ('bulb', 'filament', 'fresnel') for m in o.data.materials): o.visible_shadow = False
    L = k.lamp(C, 0, '#ffbe78', 0.06); L.data.specular_factor = L.data.transmission_factor = 0; em = fil.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
    box = k.mat('switchbox', '#3b4a44', 0.5, 0.3, pack='lanternfall/plate', tile=0.6, look=dict(dirt=0.6)); lever = k.mat('lever', '#8c2f22', 0.4)
    k.box((1.42, P[1] + 1.15, P[2] - 0.95), (0.30, 0.42, 0.18), box); k.cyl((1.42, P[1] + 0.0, P[2] - 0.95), 0.03, 0.95, box)
    lv = k.box((1.42, P[1] + 1.28, P[2] - 0.82), (0.03, 0.20, 0.03), lever)
    a = k.person('yard-m106'); k.area((-0.6, P[1] + 2.7, P[2] + 1.8), (0.9, P[1] + 1.4, P[2] - 0.4), 40, (0.8, 0.8), '#b8cbe6')
    def update(t):
        on = ease(t, 1.15, 1.5) * (1 - 0.5 * (1.62 < t < 1.68)); em.default_value = 7 * on; L.data.energy = 46 * on
        th = ease(t, 0.8, 1.15); lv.rotation_euler = (math.radians(-35 + 70 * th), 0, 0)
        out = ease(t, 0.0, 0.6) * (1 - ease(t, 1.7, 2.4))
        a.pose((1.12, P[1], P[2] - 0.34), 172 + 96 * ease(t, 1.9, 2.9), 'idle', t, bend={'L UpperArm': (-52 * out, 0, -10), 'L Forearm': (-40 * out, 0, 0), 'Neck': (6, 0, 0)}, look=None)
        k.shoot([-1.35 + 0.05 * t, P[1] + 1.78, P[2] + 1.45 - 0.03 * t], [0.42, P[1] + 1.40, P[2] - 0.75], 24, focus=lerp(2.9, 2.0, ease(t, 1.5, 2.4)), fstop=2.4, hand=0.008, t=t)
    return k, update


def violet(K, dur):
    """Close on the lens. A dim violet edge crawls through the glass: something is shining on it from outside, almost past what an eye can see."""
    k = base(K); aurora(k, z=-640, y=150, h=420, wide=1900, power=1.0); k.exposure(0.9)
    P = (0, 24.0, 40); room(k, P, leave_out=3); C = (P[0], P[1] + 1.55, P[2]); e = lens(k, C); k.place(e, C, 0)
    v = k.spot((-3.4, P[1] + 2.4, P[2] + 3.4), C, 0, 26, '#5a2cff', 0.04); w = k.spot((1.2, P[1] + 1.2, P[2] - 1.9), C, 0, 22, '#7a3cff', 0.04)
    k.area((1.3, P[1] + 2.8, P[2] + 1.5), C, 22, (0.8, 0.5), '#ffe0b8'); k.area((-1.6, P[1] + 1.0, P[2] + 0.9), C, 16, (0.4, 1.2), '#c6d6ea')
    dust = k.falling('dust', 260, ((-0.9, P[1] + 0.9, P[2] + 0.3), (0.9, P[1] + 2.2, P[2] + 1.2)), (0.02, 0.01), 0.15, 0.0016)
    def update(t):
        a = ease(t, 0.6, 2.2); f = 0.9 + 0.1 * wob(t * 5, 4)
        v.data.energy = 2600 * a * f; w.data.energy = 2200 * a * f; k.aim(v, (-3.4 + 1.1 * t, P[1] + 2.4, P[2] + 3.4), C)
        g = math.radians(-24 + 7 * t)
        k.shoot([2.0 * math.sin(g), C[1] + 0.26, C[2] + 0.2 + 2.0 * math.cos(g)], [0.02, C[1] - 0.02, C[2] + 0.4], 42, focus=1.65, fstop=2.8, hand=0.003, t=t)
    return k, update


SHOTS = [blackout, dark_ship, relight, violet]
