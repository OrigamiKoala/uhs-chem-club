"""Brinewire, the salt marsh grid: stolen current, and a town going dark."""
from props import *

EVE = dict(night=True, horizon='#c08a68', zenith='#2f3b52', clouds=0.5, cloud_color='#5a5358', sun=(262, 4), sun_power=1.0, sun_color='#ffb684', sun_size=2)
BLUE = dict(night=True, horizon='#5d6a7e', zenith='#1a2234', clouds=0.45, cloud_color='#39414e', sun=(120, 24), sun_power=0.7, sun_color='#b9cbea', sun_size=2)
LOOK = dict(dirt=0.7, wet=0.45, gain=1.15)


def base(K, sky=EVE, ev=0.7, haze=True):
    k = K('brinewire', LOOK); k.sky(**sky); k.exposure(ev)
    if haze: k.fog(0.0026, '#a9a6a8', (0, 0, 0), (460, 50, 460), patchy=0.5)
    return k


def clamp_on(k, p, yaw=0):
    """A stolen-power clamp bolted over a line at p, its own black cable dropping away."""
    bz = k.mat('clampbrass', '#6e6247', 0.55, 0.35, look=dict(dirt=0.3)); st = k.mat('clampbolt', '#5e5b55', 0.45, 0.9); rb = k.mat('tapcable', '#121110', 0.55); e = empty(k, p, yaw)
    for s in (-1, 1): k.box((0, s * 0.055, 0), (0.24, 0.07, 0.10), bz, bevel=0.008, parent=e)
    for x in (-0.075, 0.075): k.lathe((x, 0.08, 0), [(0, 0), (0.022, 0), (0.022, 0.03), (0.010, 0.032), (0.010, 0.06), (0, 0.06)], st, seg=6, parent=e, smooth=False); k.cyl((x, -0.13, 0), 0.010, 0.26, st, parent=e, seg=10)
    k.box((0, -0.12, 0), (0.09, 0.09, 0.07), bz, bevel=0.006, parent=e)
    x, y, z = p; k.tube([(x, y - 0.14, z), (x + 0.02, y - 0.4, z + 0.03), (x - 0.18, y - 1.6, z + 0.2), (x - 0.25, y - 6, z + 0.5), (x - 0.1, y - 12, z + 0.2)], 0.028, rb)
    return e


def flicker(t, seed=0, rate=17):
    """0 or 1, in uneven bursts: how an arc strikes and drops out."""
    a = math.sin(math.floor(t * rate) * 78.233 + seed * 12.9898) * 43758.5453; return (a - math.floor(a)) > 0.42


def clamps(K, dur):
    """High on the line over the marsh: black cables clamped where no cable should be, spitting arcs."""
    k = base(K, EVE, 0.75, haze=False); Y = 24.0; X, Z = -18.0, 62.0
    al = k.mat('line', '#8a8880', 0.45, 0.9); Ln = [cable(k, (X - 60, Y + 3.2 + 0.7 * i, Z - 24 - 0.5 * i), (X + 40, Y + 2.0 + 0.7 * i, Z + 12 - 0.5 * i), 3.0, 0.021, al, 40) for i in range(3)]
    def on(i, u): return (lerp(X - 60, X + 40, u), Y + 0.7 * i + lerp(3.2, 2.0, u) - 12.0 * u * (1 - u), lerp(Z - 24, Z + 12, u) - 0.5 * i)
    yaw = math.degrees(math.atan2(-36, 100)) + 180; A = []
    for i, u in ((0, 0.60), (1, 0.575), (2, 0.545), (0, 0.50)):
        p = on(i, u); clamp_on(k, p, yaw); A.append(p)
    B = [[bolt(k, (p[0] + 0.13, p[1] - 0.02, p[2] + 0.02), (p[0] + 0.05 + 0.10 * math.cos(q), p[1] - 0.20 - 0.03 * q, p[2] + 0.06), 10 * i + q, 0.0035, 0.22, forks=1, power=220) for q in range(3)] for i, p in enumerate(A[:3])]
    lamps = [k.lamp((p[0] + 0.1, p[1] - 0.1, p[2] + 0.25), 0, '#cfe0ff', 0.03) for p in A[:3]]
    for i, p in enumerate(A[:3]): k.sparks((p[0] + 0.1, p[1] - 0.08, p[2] + 0.05), 90, (0, 0.6, 0.2), 0.9, 0.8, '#ffc98a', 60, 0.0045, 0.2 + i * 0.4, 9, seed=3 + i)
    def update(t):
        for i in range(3):
            on_ = flicker(t, i, 15) and math.sin(t * 2.3 + i * 2) > -0.5; w = int(t * 24) % 3
            for q in range(3): show(B[i][q], on_ and q == w)
            lamps[i].data.energy = 55 * on_
        p = A[0]; k.shoot([p[0] + 0.5 - 0.06 * t, p[1] + 0.16 + 0.03 * t, p[2] + 2.2 - 0.05 * t], [p[0] - 0.75, p[1] + 0.12, p[2] - 0.6], 38, focus=lerp(2.25, 2.5, ease(t, 2, 4)), fstop=4.0, hand=0.012, t=t)
    return k, update


def lights_out(K, dur):
    """The lander settles on the barrage, and lamp by lamp the whole length of it goes black."""
    k = base(K, BLUE, 1.15); k.cut(-38, -82, 9.8, 12.35); fly = touchdown(k, (-38, 12.12, -82), 28, dust=('#c0c6cc', 0.14), power=4200, rest=700, height=9)
    P = sorted([m['pos'] for m in k.data['landmarks'] if 'post' in m['asset']], key=lambda q: -q[2]); L = [k.lamp((x, y + 4.1, z), 900, '#ffc27c', 0.15) for x, y, z in P]
    wm = []
    for m in bpy.data.materials:
        b = m.use_nodes and k._bsdf(m)
        if b and b.inputs['Emission Strength'].default_value > 0 and not b.inputs['Emission Strength'].links and m.name not in ('jet',): wm.append((b.inputs['Emission Strength'], b.inputs['Emission Strength'].default_value))
    a = k.person('crew-m103'); g = 12.0
    def update(t):
        y = fly(t)
        for i, l in enumerate(L):
            u = t - (1.3 + 2.1 * i / len(L)); l.data.energy = 900 * (1 if u < 0 else (0.5 if 0.05 < u < 0.1 else 0))
        q = 1 - ease(t, 1.4, 3.2); [s.__setattr__('default_value', v * q) for s, v in wm]
        a.pose((-47.6, g, -87.4), 24, 'look', t)
        k.shoot([-50.0 + 0.1 * t, g + 1.7, -93.0 + 0.1 * t], [-35.5, 14.3 + 0.30 * y, -66], 24, focus=(-39, 14, -82), fstop=4.0, hand=0.02, t=t)
    return k, update


def hot_stick(K, dur):
    """A lineworker on the pylon's stage reaches out with a long insulated pole and hooks a stolen tap off the line."""
    k = base(K, BLUE, 1.25, haze=False); k.fine(40); X, Y, Z = -8.0, 26.0, 60.0
    st = k.mat('stage', '#7b756b', 0.6, 0.6, pack='brinewire/steel', tile=1.0, look=dict(dirt=0.8), tint='#a8a092'); T = pylon(k, (X - 1.6, Y - 17.5, Z - 0.6), 0, 24.0)
    k.box((X - 0.9, Y - 0.04, Z), (2.6, 0.06, 1.7), st, bevel=0.004)
    for x in (-2.15, -0.9, 0.35): k.cyl((X + x, Y, Z + 0.82), 0.02, 1.05, st, seg=8); k.cyl((X + x, Y, Z - 0.82), 0.02, 1.05, st, seg=8)
    for s in (-0.82, 0.82):
        for y in (0.55, 1.05): k.box((X - 0.9, Y + y, Z + s), (2.6, 0.035, 0.035), st, bevel=0.004)
    lp = (X + 2.35, Y + 2.05, Z + 0.1); al = k.mat('line', '#8a8880', 0.45, 0.9); cable(k, (lp[0] + 0.2, lp[1] + 1.4, lp[2] - 46), (lp[0] - 0.2, lp[1] + 1.4, lp[2] + 46), 1.4, 0.021, al, 40)
    c = clamp_on(k, lp, 90); [bpy.data.objects.remove(o) for o in [o for o in k.s.collection.objects if o.name.startswith('tube') and o.data.materials and o.data.materials[0].name.startswith('tapcable')]]
    rb = k.mat('tapcable2', '#121110', 0.55); cu = bpy.data.curves.new('tap', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.028; sp = cu.splines.new('NURBS'); sp.points.add(4); sp.use_endpoint_u = True; sp.order_u = 4; cu.materials.append(rb); k.s.collection.objects.link(bpy.data.objects.new('tap', cu))
    fg = k.mat('stick', '#c8842a', 0.35); pole = k.cyl((0, 0, 0), 0.018, 1.0, fg, seg=12); hk = k.cyl((0, 0, 0), 0.012, 0.2, al, seg=8)
    a = k.person('crew-m107'); B = [bolt(k, (0, 0, 0), (0.0, 0.55, 0.05), 20 + q, 0.006, 0.20, forks=2, power=260) for q in range(4)]
    F = k.lamp(lp, 0, '#c9dbff', 0.05); k.sparks(lp, 260, (0, 1.0, 0), 1.7, 1.0, '#ffd09a', 80, 0.006, 1.7, 2.9)
    k.spot((X - 3, Y + 5, Z + 6), (X, Y + 1, Z), 700, 36, '#c4d2ea', 0.5); Tn = 1.7
    def update(t):
        go = max(0, t - Tn); reach = ease(t, 0.1, 1.2); off = min(1.0, go * 1.3); drop = 4.9 * max(0, go - 0.75) ** 2
        cp = (lp[0] - 0.22 * off, lp[1] - 0.62 * off - drop, lp[2] + 0.05 * off); k.place(c, cp, 90, 0, -50 * min(1, go * 0.9))
        for q, d in zip(sp.points, ((0, -0.14, 0), (0.05, -0.6, 0.02), (0.3, -2.2, 0.1), (0.5, -6, 0.3), (0.4, -14, 0.2))): q.co = (*G([u + v for u, v in zip(cp, d)]), 1)
        a.pose((X - 0.15, Y, Z + 0.05), 90, 'idle', t, bend={'Spine': (6 * reach, 0, 0), 'R UpperArm': (-100 * reach, 0, 0), 'L UpperArm': (-74 * reach, 0, 0), 'R Forearm': (-22, 0, 0), 'L Forearm': (-58, 0, 0), 'Neck': (-14, 0, 0)})
        r, l = np.array(a.at('R Hand')), np.array(a.at('L Hand')); tip = np.array(cp if go < 0.75 else (lp[0] - 0.3, lp[1] - 0.75, lp[2])) + np.array((0, -0.2, 0)); tip = tip * reach + (1 - reach) * np.array((X + 1.4, Y + 2.2, Z)); d = tip - r; n = np.linalg.norm(d); u = d / n
        b = r - u * 0.75; pole.location = G(b); pole.rotation_mode = 'QUATERNION'; pole.rotation_quaternion = Vector(G(u)).to_track_quat('Z', 'Y'); pole.scale = (1, 1, n + 0.72); hk.location = G(tip - u * 0.05); hk.rotation_mode = 'QUATERNION'; hk.rotation_quaternion = pole.rotation_quaternion
        arc = 0 < go < 0.8 and flicker(t, 5, 22); w = int(t * 24) % 4
        for q in range(4):
            show(B[q], arc and q == w)
            for o in B[q]: o.location = G((lp[0] - 0.2 * off, lp[1] - 0.52 * off, lp[2])); o.scale = (1, 1, max(0.15, off * 0.95))
        F.data.energy = 900 * arc; F.location = G((lp[0] - 0.1, lp[1] - 0.3, lp[2] + 0.2))
        k.shoot([X + 1.2 + 0.05 * t, Y + 0.75, Z + 4.7 - 0.08 * t], [X + 0.72, Y + 1.62, Z], 27, focus=4.6, fstop=3.5, hand=0.02 + 0.03 * arc, t=t)
    return k, update


def horizon(K, dur):
    """Pylon after pylon out across the marsh, a hard blue spark on every one, as far as anybody can see."""
    k = base(K, dict(BLUE, horizon='#8a7470'), 1.15); X, Z = 46.0, -58.0; prev = None; AR = []; al = k.mat('line', '#6a6862', 0.5, 0.9)
    for i in range(9):
        p = (X + 42 * i, -1.7, Z - 3 * i); T = pylon(k, p, 6, 25)
        if prev:
            for a, b in zip(prev, T): cable(k, a, b, 2.2, 0.03 + 0.004 * i, al, 12)
        for j in (0, 3, 4) if i < 4 else (1, 4):
            q = T[j]; s = 1 + 0.16 * i
            AR.append((bolt(k, q, (q[0] + 0.1, q[1] - 1.1 * s, q[2] + 0.2), 40 + 7 * i + j, 0.026 * s, 0.22, forks=2, power=260), k.lamp((q[0], q[1] - 0.5, q[2] + 0.4), 0, '#c9dbff', 0.2), i * 3 + j, i))
        prev = T
    k.sparks(lambda b: (X, 14.6, Z), 160, (0, 0.5, 0.2), 1.3, 1.5, '#ffd09a', 60, 0.016, 0, 99, seed=9)
    y0 = k.ground_at(14.5, -41.5, 12)
    def update(t):
        for b, l, s, i in AR: on = flicker(t, s, 13) and math.sin(t * 1.9 + s) > -0.35; show(b, on); l.data.energy = (6000 + 2500 * i) * on
        k.shoot([11.0 + 0.12 * t, y0 + 3.4 + 0.12 * t, -39.2], [70, 13.5, -58.5], 27, focus=30, fstop=5.6, hand=0.02, t=t)
    return k, update


SHOTS = [clamps, lights_out, hot_stick, horizon]
