"""Lodestone, the iron canyon: a magnet the size of a room, sorting drums and sending them away."""
from props import *

DAY = dict(sun=(138, 48), strength=0.11, sun_power=3.6, sun_color='#fff0dc', clouds=0.35, cloud_color='#d8d6d2', haze=1.8)
LOOK = dict(dirt=0.5, gain=1.15)


def base(K, ev=0.0, haze=True):
    k = K('lodestone', LOOK); k.sky(**DAY); k.exposure(ev)
    if haze: k.fog(0.0016, '#d8c8ba', (0, 0, 0), (420, 60, 420))
    return k


def magnet(k, r=1.5):
    """A lifting electromagnet: an iron pot with the coil's face on its underside, three chains and a fat cable. Its empty hangs from the hook."""
    e = empty(k); ir = k.mat('magiron', '#54524e', 0.5, 0.7, pack='lodestone/rust', tile=1.2, look=dict(dirt=0.6), tint='#a8a29a'); st = k.mat('magsteel', '#8d8a84', 0.35, 0.9); cu = k.mat('magcoil', '#7a4526', 0.45, 0.6); ye = k.mat('magpaint', '#b98a22', 0.55, look=dict(dirt=0.7))
    k.lathe((0, 0, 0), [(0, 0.02), (r * 0.42, 0.02), (r * 0.42, 0.06), (r * 0.88, 0.06), (r * 0.88, 0.0), (r, 0.0), (r, 0.42), (r * 0.9, 0.55), (r * 0.35, 0.62), (0.2, 0.80), (0, 0.80)], ir, seg=64, parent=e)
    k.lathe((0, 0.045, 0), [(r * 0.43, 0), (r * 0.87, 0)], cu, seg=64, parent=e); k.lathe((0, 0.18, 0), [(r + 0.004, 0), (r + 0.02, 0), (r + 0.02, 0.14), (r + 0.004, 0.14)], ye, seg=64, parent=e)
    for i in range(3): a = i * 2.094; k.tube([(r * 0.72 * math.cos(a), 0.55, r * 0.72 * math.sin(a)), (0, 2.6, 0)], 0.035, st, seg=8).parent = e
    k.tube([(0, 2.55, 0), (0, 16, 0)], 0.045, st, seg=8).parent = e; k.tube([(0.2, 0.75, 0), (0.6, 1.2, 0.1), (0.35, 2.6, 0.1), (0.25, 16, 0.05)], 0.05, k.mat('magcable', '#141312', 0.6), seg=8).parent = e
    return e


def gantry(k, x, z, y, span=15, h=9.5, yaw=0):
    """The travelling crane it hangs from."""
    ye = k.mat('gantry', '#a57c25', 0.55, 0.2, look=dict(dirt=0.8)); e = empty(k, (x, y, z), yaw)
    for sx in (-1, 1):
        for sz in (-1, 1): k.box((sx * span / 2, h / 2, sz * 1.5), (0.32, h, 0.32), ye, bevel=0.01, parent=e, pitch=0)
        k.box((sx * span / 2, h * 0.5, 0), (0.2, 0.2, 3.0), ye, bevel=0.01, parent=e); k.box((sx * span / 2, 0.25, 0), (0.6, 0.5, 4.2), ye, bevel=0.02, parent=e)
    for sz in (-0.9, 0.9): k.box((0, h, sz), (span + 1.2, 0.75, 0.3), ye, bevel=0.01, parent=e); [k.box((-span / 2 + i * span / 12, h, sz * 1.18), (0.08, 0.7, 0.06), ye, bevel=0, parent=e) for i in range(13)]
    k.box((0, h + 0.55, 0), (2.0, 0.5, 2.3), k.mat('trolley', '#4d4b46', 0.5, 0.7), bevel=0.02, parent=e)
    return e


PX, PZ = 66.0, 74.0
COL = ('#8b3a22', '#38566a', '#6d6a62', '#8a7430')


def drums(k, spots, seed=2):
    r = np.random.default_rng(seed); M = [k.mat(f'drum{i}', c, 0.5, 0.35, look=dict(dirt=0.7)) for i, c in enumerate(COL)]
    return [k.drum(p, M[int(r.integers(4))]) for p in spots]


def sorting(K, dur):
    """In the canyon a travelling crane swings its magnet across a yard of drums; the iron ones jump up to it, the rest stay down."""
    k = base(K); k.hide('roof'); X, Z = 60.0, 88.0; g = k.ground_at(X, Z, 9); k.cut_box((50, -1, 93), (64, 3.4, 97)); gantry(k, X + 2, Z, g, 15, 9.5); mg = magnet(k); r = np.random.default_rng(6)
    S_ = [(X - 3.4 + 0.72 * i + 0.10 * r.normal(), g, Z - 2.2 + 0.74 * j + 0.10 * r.normal()) for i in range(12) for j in range(7) if r.random() > 0.16]; D = drums(k, S_)
    cx, cz = X + 0.2, Z - 0.2; up_ = sorted([i for i, p in enumerate(S_) if math.hypot(p[0] - cx, p[2] - cz) < 1.25], key=lambda i: math.hypot(S_[i][0] - cx, S_[i][2] - cz)); go = [i for n, i in enumerate(up_) if n % 4 != 3]
    a, b = k.person('crew-m108'), k.person('hand-m110'); k.scatter((X, g, Z + 5), 7, 220, k.mat('grit', '#7b5a48', 0.95), (0.01, 0.07), 4, top=g + 2)
    T = 1.5
    def update(t):
        lift = 2.6 * ease(t, 2.4, 5.0); my = g + lerp(3.0, 1.62, ease(t, 0, 1.3)) + lift; sw = 0.05 * math.sin(t * 1.7); mx = cx + sw + 1.6 * ease(t, 3.4, 5.6); k.place(mg, (mx, my, cz), 0, 0, -1.2 * math.sin(t * 1.7))
        for n, i in enumerate(go):
            p = S_[i]; u = clamp((t - T - 0.06 * n) / 0.30); u = u * u; top = my - 0.90
            k.place(D[i], (p[0] + (mx - cx) * u, lerp(g, top, u) if u else g, p[2]), 40 * n, 5 * math.sin(n) * u, 5 * math.cos(n * 2) * u)
        a.pose((X - 5.0, g, Z + 3.2), 118, 'look', t); b.pose((X - 4.2, g, Z + 4.0), 140, 'talk', t)
        k.shoot([X - 6.8 + 0.18 * t, g + 1.55, Z + 8.4 - 0.10 * t], [X + 0.9, g + 2.75, Z - 0.6], 26, focus=(X, g + 1.5, Z), fstop=4.5, hand=0.02, t=t)
    return k, update


def descend(K, dur):
    """The lander lets itself down between rock walls barely wider than it is."""
    k = base(K, 0.05); k.hide('fuel-point'); fly = touchdown(k, (PX, 0.12, PZ), 200, dust=('#a8988c', 0.26), power=2600, rest=300, height=15, end=4.6, wash=6.5); a = k.person('crew-m107'); g = k.ground_at(73.5, 86.5, 9)
    def update(t):
        y = fly(t); a.pose((73.5, g, 86.5), 214, 'idle', t, bend={'R UpperArm': (-98, 0, 0), 'R Forearm': (-80, 40, 0)})
        k.shoot([76.5 - 0.1 * t, g + 1.35, 92.5 - 0.1 * t], [66.5, 3.4 + 0.42 * y, 74], 24, focus=(68, 3, 77), fstop=4.0, hand=0.025, t=t)
    return k, update


def leap(K, dur):
    """The switch goes over. Nails, nuts and filings lying round a copper coil jump to its iron core and hang there."""
    k = base(K, 0.35, haze=False); k.hide('lamp-post'); X, Z = 58.0, 84.0; g = k.ground_at(X, Z, 9); y = g + 0.80
    wd = k.mat('benchtop', '#7d6247', 0.7, pack='kettle/wood', tile=0.9, look=dict(dirt=0.8), tint='#c0a184'); cu = k.mat('winding', '#b5623a', 0.25, 0.95); fe = k.mat('core', '#77746e', 0.38, 0.9); bl = k.mat('bakelite', '#1a1513', 0.35); nl = k.mat('nail', '#8d8a86', 0.33, 0.95)
    for i in range(5): k.box((X, y - 0.02, Z - 0.36 + 0.18 * i), (1.7, 0.04, 0.175), wd, bevel=0.004)
    [k.box((X + sx * 0.75, g + 0.39, Z + sz * 0.33), (0.08, 0.78, 0.08), wd) for sx in (-1, 1) for sz in (-1, 1)]
    C = (X - 0.28, y + 0.105, Z - 0.02); L_ = 0.20
    k.lathe((C[0] - L_, C[1], C[2]), [(0, -0.05), (0.028, -0.05), (0.030, -0.04), (0.030, 2 * L_ + 0.055), (0.027, 2 * L_ + 0.065), (0, 2 * L_ + 0.065)], fe, seg=40, roll=90)
    for s in (-1, 1): k.lathe((C[0] + s * L_, C[1], C[2]), [(0.031, -0.006), (0.092, -0.006), (0.092, 0.006), (0.031, 0.006)], bl, seg=48, roll=90); k.box((C[0] + s * L_, y + 0.012, C[2]), (0.02, 0.024, 0.20), bl, bevel=0.003)
    for lay, R in enumerate((0.066, 0.074)): n = 46; k.tube([(C[0] - L_ + 0.012 + (2 * L_ - 0.024) * i / (n * 20), C[1] + R * math.cos(i * math.pi / 10), C[2] + R * math.sin(i * math.pi / 10)) for i in range(n * 20)], 0.0042, cu, seg=6)
    k.tube([(C[0] - L_ + 0.02, C[1] - 0.07, C[2] + 0.02), (C[0] - L_ - 0.02, y + 0.006, C[2] + 0.10), (X - 0.72, y + 0.006, Z + 0.18), (X - 0.9, y - 0.2, Z + 0.2)], 0.005, k.mat('lead', '#7a1c14', 0.5)); k.tube([(C[0] + L_ - 0.02, C[1] - 0.07, C[2] - 0.02), (C[0] + 0.1, y + 0.006, C[2] - 0.16), (X - 0.7, y + 0.006, Z - 0.22), (X - 0.9, y - 0.2, Z - 0.2)], 0.005, k.mat('lead2', '#1b1a19', 0.5))
    tip = np.array((C[0] + L_ + 0.062, C[1], C[2])); r = np.random.default_rng(8); nail = k.lathe((0, 0, 0), [(0, 0), (0.0009, 0.004), (0.0019, 0.008), (0.0019, 0.064), (0.0046, 0.065), (0.0046, 0.067), (0, 0.067)], nl, seg=10); nut = k.lathe((0, 0, 0), [(0.0052, 0), (0.0105, 0), (0.0105, 0.008), (0.0052, 0.008), (0.0052, 0)], nl, seg=6, smooth=False); N_ = []
    for i in range(74):
        s = nail if i % 5 else nut; o = s.copy(); k.s.collection.objects.link(o); d = 0.05 + 0.40 * r.random() ** 0.8; a = r.uniform(-1.25, 1.25); p0 = np.array((tip[0] + 0.02 + d * math.cos(a), y + 0.0048, tip[2] + 0.62 * d * math.sin(a)))
        # Where it ends up: heads on the core's face, points fanned out like bristles.
        u, v = r.random() * 6.283, 0.026 * math.sqrt(r.random()); foot = tip + np.array((0.002 + 0.028 * (i > 34) * r.random(), v * math.cos(u), v * math.sin(u))); dr = np.array((1.0, 1.1 * v / 0.026 * math.cos(u) + 0.12 * r.normal() - 0.10, 1.1 * v / 0.026 * math.sin(u) + 0.12 * r.normal())); dr /= np.linalg.norm(dr)
        N_.append((o, p0, r.random() * 6.283, foot + dr * (0.067 if i % 5 else 0.008), -dr, d, i % 5 == 0, r.random()))
    nail.hide_render = nut.hide_render = True
    n = 1500; q = r.random((n, 5)); da = 0.03 + 0.26 * q[:, 0] ** 0.7; an = (q[:, 1] - 0.5) * 2.7; F0 = np.stack([tip[0] + 0.02 + da * np.cos(an), np.full(n, y + 0.0015), tip[2] + 0.6 * da * np.sin(an)], 1)
    ph, th = q[:, 2] * 6.283, np.arccos(1 - 1.25 * q[:, 3]); dirn = np.stack([np.cos(th), np.sin(th) * np.cos(ph), np.sin(th) * np.sin(ph)], 1); F1 = tip + np.stack([np.zeros(n), 0.029 * np.cos(ph), 0.029 * np.sin(ph)], 1) * np.minimum(1, th / 1.2)[:, None] + dirn * (0.002 + 0.022 * q[:, 4:5]); T = 1.75
    def filings(t):
        u = np.clip((t - T - da * 0.9) / (0.12 + da * 0.5), 0, 1)[:, None] ** 2; p = F0 + (F1 - F0) * u; p[:, 1] += 0.03 * np.sin(np.pi * u[:, 0]); fl = np.stack([np.cos(ph), np.zeros(n), np.sin(ph)], 1); return p, (fl * (1 - u) + dirn * u) * 0.0055, np.full(n, 0.0013)
    k.bits(n, filings, k.mat('filings', '#3b3937', 0.45, 0.8), 'bits')
    k.area((X - 0.5, y + 1.3, Z + 1.1), (X, y, Z), 13, (0.7, 0.7), '#ffe8cc')
    def update(t):
        for o, p0, a, p1, dr, d, isnut, q_ in N_:
            u = clamp((t - T - 0.05 - 0.75 * d) / (0.10 + 0.42 * d)); u = u * u; hop = 0.05 * math.sin(math.pi * u); j = 0.0006 * math.sin(t * 160 + a) * (T < t < T + 0.9); lie = np.array((math.cos(a), 0, math.sin(a)))
            p = p0 + (p1 - p0) * u + np.array((0, hop + j, 0)); w = lie * (1 - u) + dr * u; o.location = G(p); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector(G((0, 1, 0) if isnut and u < 0.5 else w)).to_track_quat('Z', 'Y')
        k.shoot([X + 0.14 + 0.012 * t, y + 0.25 - 0.012 * t, Z + 0.60 - 0.02 * t], [X + 0.02, y + 0.075, Z - 0.03], 40, focus=tuple(tip + np.array((0.01, 0, 0.02))), fstop=5.6, hand=0.003 + 0.004 * (T < t < T + 0.25), t=t)
    return k, update


def chip(K, dur):
    """A crate goes up on the magnet, and something small falls out from under it and lies blinking in the dust."""
    k = base(K, 0.1, haze=False); k.hide('roof'); X, Z = 60.0, 88.0; g = k.ground_at(X, Z, 9)
    # The grit goes down before the crate does, or it would lie on the lid and hang in the air when the crate goes up.
    k.scatter((X, g, Z + 0.8), 2.4, 420, k.mat('grit', '#8a6552', 0.95), (0.003, 0.03), 4, top=g + 2)
    mg = magnet(k, 0.95); wood = k.mat('cratewood', '#80684a', 0.85, pack='kettle/wood', tile=1.0, look=dict(dirt=0.7), tint='#c6aa86'); st = k.mat('strap', '#5f5c57', 0.4, 0.85); cr = crate(k, (X, g, Z), 12, 1.5, 0.95, 1.05, wood)
    for sx in (-0.5, 0.5): k.box((sx, 0.48, 0), (0.07, 1.0, 1.13), st, bevel=0.003, parent=cr)
    k.box((0, 0.98, 0), (1.1, 0.03, 0.9), st, parent=cr)
    drums(k, [(X - 3.2 + 0.7 * i, g, Z - 3.4 - 0.72 * (i % 3)) for i in range(9)], 5)
    pc = k.mat('board', '#1f4a33', 0.4); ic = k.mat('ic', '#131314', 0.35); au = k.mat('pads', '#c9a24a', 0.3, 0.95); ld = k.mat('led', '#3a0603', 0.2, emit='#ff3018', power=0); e = empty(k)
    k.box((0, 0, 0), (0.078, 0.0035, 0.050), pc, bevel=0.001, parent=e); k.box((-0.008, 0.004, 0.002), (0.024, 0.005, 0.024), ic, bevel=0.0008, parent=e); k.box((0.021, 0.0035, -0.010), (0.011, 0.004, 0.007), ic, bevel=0.0006, parent=e)
    for i in range(9): k.box((-0.032 + 0.008 * i, 0.0021, 0.0215), (0.0045, 0.0006, 0.006), au, bevel=0, parent=e); 
    for i in range(6): k.box((-0.0175 + 0.0038 * i, 0.0026, 0.0165), (0.0016, 0.0012, 0.005), au, bevel=0, parent=e); k.box((-0.0175 + 0.0038 * i, 0.0026, -0.0125), (0.0016, 0.0012, 0.005), au, bevel=0, parent=e)
    k.lathe((0.027, 0.002, 0.009), [(0, 0), (0.0032, 0), (0.0032, 0.004), (0.0022, 0.0062), (0, 0.007)], ld, seg=20, parent=e); k.tube([(-0.034, 0.002, -0.02), (-0.05, 0.004, -0.024), (-0.075, 0.001, -0.012), (-0.10, 0.0005, -0.018)], 0.0011, k.mat('antenna', '#1a1a1a', 0.5), seg=6).parent = e
    glo = k.lamp((X, g, Z), 0, '#ff3a20', 0.004); sock = k._bsdf(ld).inputs['Emission Strength']; land = (X + 0.10, g + 0.012, Z + 1.05); _, am = k.plume((land[0], g, land[2] - 0.2), 0.7, 0.6, 0.30, '#c0a08c', rise=0.2, spread=2, amb=0.1); T = 1.7
    def update(t):
        h = 3.2 * ease(t, 0.7, 4.6) ** 1.3; q = 1.4 * math.sin(t * 2.2) * ease(t, 0.7, 1.4); k.place(cr, (X + 0.02 * q, g + h, Z), 12 + 5 * ease(t, 0.8, 4), q, q * 0.6); k.place(mg, (X + 0.02 * q, g + h + 0.985, Z)); am(0.8 * ease(t, 0.7, 1.1) * (1 - ease(t, 1.6, 3.4)))
        y0 = 0.55; f = max(0, t - T); fall = y0 - 4.9 * f * f; tb = math.sqrt(y0 / 4.9); u = f - tb; b = 0.0
        if u > 0: b = max(0, 0.75 * u - 4.9 * u * u) if u < 0.153 else 0; fall = b
        s = min(1, f / (tb + 0.153)); k.place(e, (lerp(X + 0.05, land[0], s), land[1] + fall, lerp(Z + 0.50, land[2], s)), 200 * s - 168, 330 * s + 34 - 4, 200 * (1 - s) + 3); e.hide_render = t < T
        for o in e.children: o.hide_render = t < T
        on = t > T + 0.7 and ((t - T - 0.7) % 0.62) < 0.26; sock.default_value = 60 if on else 0; glo.location = G((land[0] + 0.02, land[1] + 0.03, land[2] + 0.02)); glo.data.energy = 0.25 * on
        z = ease(t, 2.2, 4.4); k.shoot(mix3([X + 0.72, g + 0.62, Z + 2.55], [X + 0.27, g + 0.20, Z + 1.42], z), mix3([X + 0.02, g + 0.62, Z], [land[0], g + 0.02, land[2] - 0.02], ease(t, 1.7, 3.6)), lerp(32, 48, z), focus=lerp(2.1, math.dist((X + 0.27, g + 0.20, Z + 1.42), land), z), fstop=lerp(3.5, 7, z), hand=0.008 * (1 - 0.7 * z), t=t)
    return k, update


SHOTS = [sorting, descend, leap, chip]
