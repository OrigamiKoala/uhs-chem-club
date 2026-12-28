"""Vess at the comms station of the Avalon, as the camera over the console sees them: speaking, and listening.

Both run on sines whose periods divide the loop's length, so the last frame meets the first. The two share a set, a lens and a
pose at rest, so the player can fade from one to the other.
"""
from props import *
from films.intro import space, planet, ICE

FACE = 1.63   # height of the eyes


def headset(k):
    """A comms headset, built round the head bone: (0, 0, 0) is the bone, x to Vess's left, y up, z ahead."""
    e = empty(k); bk = k.mat('headset', '#1b1b1d', 0.42, look=dict(dirt=0.25)); pad = k.mat('earpad', '#0d0d0e', 0.8); mt = k.mat('setmetal', '#8d8f94', 0.3, 1.0)
    band = [(0.092 * math.cos(a), 0.095 + 0.125 * math.sin(a), 0.004) for a in np.linspace(0.0, math.pi, 15)]
    k.tube(band, 0.0065, bk, seg=16).parent = e; k.tube([(x * 1.03, y + 0.004, z) for x, y, z in band[3:-3]], 0.0045, mt, seg=12).parent = e
    for s in (-1, 1):
        k.lathe((s * 0.080, 0.088, 0.012), [(0, 0), (0.030, 0), (0.034, 0.006), (0.032, 0.012), (0, 0.012)], pad, seg=36, roll=s * 90, parent=e)
        k.lathe((s * 0.091, 0.088, 0.012), [(0, 0), (0.031, 0), (0.032, 0.010), (0.026, 0.018), (0, 0.020)], bk, seg=36, roll=s * 90, parent=e)
    # The boom comes round the cheek and stops a finger's breadth from the corner of the mouth.
    boom = [(-0.100, 0.082, 0.018), (-0.099, 0.060, 0.050), (-0.086, 0.036, 0.092), (-0.058, 0.022, 0.122)]
    k.tube(boom, 0.0024, mt, seg=10).parent = e
    k.lathe(boom[-1], [(0, -0.009), (0.006, -0.007), (0.0075, 0), (0.006, 0.007), (0, 0.009)], pad, seg=18, roll=70, parent=e)
    return e


def station(K):
    k = K(); space(k, 3, 0.9); k.exposure(0.55)
    P = planet(k, (-74, 20, -250), 74, ICE, 4)
    st = k.mat('hullrib', '#4a4844', 0.5, 0.6, pack='kettle/metal', tile=1.2, look=dict(dirt=0.45), tint='#a09a90')
    dk = k.mat('rack', '#2a2a2c', 0.45, 0.5, look=dict(dirt=0.4)); am = k.mat('lampamber', '#1a0d04', 0.4, emit='#ffa648', power=9); wh = k.mat('lampwhite', '#111111', 0.4, emit='#ffe9cc', power=6)
    # The bulkhead behind: a window on the left, a rack of instruments on the right.
    z = -1.7
    for x, y, a, b in ((0.95, 1.6, 1.9, 3.2), (-2.55, 1.6, 1.3, 3.2), (-0.95, 0.55, 2.0, 1.1), (-0.95, 2.72, 2.0, 0.9)): k.box((x, y, z), (a, b, 0.2), st, bevel=0.02)
    k.box((-0.06, 1.65, z + 0.12), (0.10, 2.3, 0.16), st, bevel=0.015); k.box((-0.95, 1.70, z + 0.05), (0.05, 1.3, 0.10), st, bevel=0.01)
    r = np.random.default_rng(4); lamps = []
    for j in range(6):
        y = 1.02 + 0.22 * j; k.box((0.82, y, z + 0.18), (1.25, 0.20, 0.20), dk, bevel=0.012)
        for i in range(9):
            if r.random() < 0.55: lamps.append((k.box((0.30 + 0.125 * i, y + 0.03 * (r.random() - 0.5), z + 0.285), (0.035, 0.016, 0.01), am if r.random() < 0.75 else wh, bevel=0.002), r.integers(1, 5), r.random()))
    [k.tube([(1.5, 2.9, z + 0.3), (1.42 + 0.06 * i, 2.2, z + 0.34), (1.46, 1.5, z + 0.32), (1.5, 0.8, z + 0.3)], 0.014, k.mat('hose', '#161514', 0.55)) for i in range(3)]
    # Key from the console screen, below and to the lens's right; a cold edge from the window; a little of the room.
    k.area((0.75, 1.72, 1.15), (0, FACE, 0), 17, (0.55, 0.45), '#ffd7a6'); k.area((-0.95, 1.95, -0.75), (0, FACE, 0), 26, (0.5, 0.9), '#a9c6ee'); k.area((-1.1, 1.75, 1.3), (0, FACE - 0.05, 0), 5.5, (0.9, 0.9), '#c8d2e2'); k.lamp((0.7, 2.25, -1.0), 16, '#ffb877', 0.12)
    s = k.area((-30, 40, 60), (-96, 26, -250), 0, (1, 1)); sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.2; o = bpy.data.objects.new('sun', sun); k.s.collection.objects.link(o); k.aim(o, (-60, 40, 60), (0, 0, -40))
    c = bpy.data.collections.new('lit'); c.objects.link(P); o.light_linking.receiver_collection = c
    return k, k.person('town-m009'), headset(k), P, lamps


def syllables(dur, seed=7):
    """When the mouth opens, how far, and how round: phrases of three to six syllables with a breath between, clear of both ends."""
    r = np.random.default_rng(seed); t = 0.35; out = []
    while t < dur - 0.9:
        for _ in range(r.integers(3, 7)):
            if t > dur - 0.55: break
            out.append((t, 0.45 + 0.55 * r.random(), r.random(), 0.055 + 0.03 * r.random())); t += 0.15 + 0.11 * r.random()
        t += 0.30 + 0.25 * r.random()
    return out


def show_vess(K, dur, talking):
    k, a, hs, P, lamps = station(K); S = syllables(dur) if talking else []; w = 2 * math.pi / dur
    blinks = (1.1, 3.9, 6.6) if talking else (2.2, 5.7); base = {}
    def face(op, rd, bl, brow=0.0, nod=0.0, turn=0.0, tilt=0.0, sway=0.0, breath=0.0):
        """The whole figure for one moment. op: jaw 0..1; rd: how far the lips are rounded; bl: eyelids, 1 is shut."""
        lid = 0.0105 * bl
        mv = {'MJaw': (0, -0.0035 * op, -0.001 * op), 'MBottomLip': (0, -0.0040 * op, 0.0030 * rd), 'MUpperLip': (0, 0.0012 * op, 0.0025 * rd), 'LUpperlip': (0, 0.0010 * op, 0.0020 * rd), 'RUpperlip': (0, 0.0010 * op, 0.0020 * rd),
              'LMouthBottom': (0, -0.0030 * op, 0.0025 * rd), 'RMouthBottom': (0, -0.0030 * op, 0.0025 * rd), 'LMouthCorner': (0.0020 * (op - 2.2 * rd), 0, 0.001 * rd), 'RMouthCorner': (-0.0020 * (op - 2.2 * rd), 0, 0.001 * rd),
              'LEyeBlinkTop': (0, -lid, 0), 'REyeBlinkTop': (0, -lid, 0), 'LEyeBlinkBottom': (0, 0.002 * bl, 0), 'REyeBlinkBottom': (0, 0.002 * bl, 0), **{n: (0, brow, 0) for n in ('LInnerEyebrow', 'RInnerEyebrow', 'MMiddleEyebrow', 'LOuterEyebrow', 'ROuterEyebrow')}}
        a.pose((0, 0, 0), 14, 'idle', 3 + sway, bend={'Head': (nod, turn - 6, tilt), 'Neck': (nod * 0.3, turn * 0.4, 0), 'MJaw': (7.0 * op, 0, 0), 'Spine2': (breath, 0, 0)}, move=mv); base.setdefault('eye', a.at('Head', (0, 0.115, 0.07)))
        # The headset turns with the head: the bends above, on top of the way Vess faces.
        M = a.Y @ quat_mat_deg(nod * 1.3, turn * 1.4 - 6, tilt); o = a.at('Head'); hs.matrix_world = Matrix([[M[0][0], -M[0][2], M[0][1], o[0]], [-M[2][0], M[2][2], -M[2][1], -o[2]], [M[1][0], -M[1][2], M[1][1], o[1]], [0, 0, 0, 1]])
    k.face, k.cast = face, [a.obj, hs]    # for pixel-vess.py
    def update(t):
        op = sum(g * math.exp(-((t - c) / d) ** 2) for c, g, _, d in S); rd = sum(g * q * math.exp(-((t - c) / (d * 1.2)) ** 2) for c, g, q, d in S); op = min(op, 1.1); rd = min(rd, 1); say = 1.0 if talking else 0.35
        nod = say * (1.5 * math.sin(3 * w * t) + 1.0 * math.sin(5 * w * t + 1.0) - 1.0 * math.sin(1.0)) + 1.6 * op * say; turn = say * (2.4 * math.sin(w * t) + 1.4 * math.sin(2 * w * t)); tilt = say * 1.6 * math.sin(2 * w * t)
        face(op, rd, max(math.exp(-((t - b) / 0.055) ** 2) for b in blinks), 0.0022 * say * max(0, math.sin(2 * w * t)), nod, turn, tilt, 0.5 * math.sin(w * t), 0.5 * math.sin(2 * w * t))
        for ob, n, ph in lamps: ob.hide_render = math.sin(n * w * t + ph * 6.28) < -0.55
        P.rotation_euler = (0.1, 0.3, 0.004 * math.sin(w * t)); e = base['eye']
        k.shoot([e[0] - 0.035 + 0.006 * math.sin(w * t), e[1] + 0.02, e[2] + 1.18], [e[0] - 0.030, e[1] - 0.030, e[2]], 84, focus=1.10, fstop=2.0)
    return k, update


def quat_mat_deg(x, y, z):
    from kit import quat_mat, quat_mul, axis_q
    return quat_mat(quat_mul(axis_q((0, 1, 0), y), quat_mul(axis_q((1, 0, 0), x), axis_q((0, 0, 1), z))))


def talk(K, dur): return show_vess(K, dur, True)
def idle(K, dur): return show_vess(K, dur, False)
