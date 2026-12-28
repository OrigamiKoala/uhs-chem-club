"""Kettle, the ironworks: more iron leaves than its ore can make."""
from kit import *

NIGHT = dict(night=True, horizon='#2a2f3a', zenith='#0a0d14', clouds=0.55, cloud_color='#2b2f38', sun=(215, 32), sun_power=0.25, sun_color='#a9bfe6', sun_size=1.5)
LOOK = dict(wet=0.85, dirt=0.9, gain=0.75)


def stacks(k, n=1.0):
    for x, z, h in ((-7, -76, 26), (7, -76, 26), (18, -78, 34)):
        k.plume((x, h, z), 2.2, 34, 0.10 * n, '#6d625a', rise=3.0, spread=2.4, lean=(16, 6), churn=1.1)


def yard(K, dur):
    """The works at night in the rain, lit from inside; two hands cross the yard toward the charge door."""
    k = K('kettle', LOOK)
    k.sky(**NIGHT); k.exposure(1.25)
    k.area((40, 26, 100), (0, 4, 50), 9000, (14, 10), '#a9bfe0')
    k.fog(0.0045, '#aab4c4', (0, 0, 30), (260, 46, 260), aniso=0.5)
    k.world_lamps(260, near=(0, 0, 66), reach=40, limit=5)
    k.area((0, 6, 44), (0, 0, 76), 2600, (9, 7), '#ff9a4a')
    for z in (20, -10, -40): k.lamp((0, 9, z), 1400, '#ff8c3c', 0.4)
    stacks(k)
    k.falling('rain', 2600, ((-14, 0, 62), (16, 11, 92)), (0.8, 0.3), size=0.010, color='#aeb8c6')
    a, b = k.person('crew-m101'), k.person('crew-m104', lamp=160)
    k.scatter((1, 0, 84), 9, 170, k.mat('slag', '#2a2725', 0.8, pack='kettle/slag', tile=0.7, look=LOOK), (0.02, 0.11), 4)
    def update(t):
        k.shoot([3.4 - 0.10 * t, 1.05 + 0.02 * t, 89 - 0.45 * t], [0.4, 4.6, 46], 30, focus=18, fstop=2.0, hand=0.012, t=t)
        a.pose((1.5, 0, 80 - 1.0 * t), 180, 'walk', t)
        b.pose((2.5, 0, 81.2 - 0.98 * t), 182, 'walk', t + 0.5)
    return k, update


def landing(K, dur):
    """The lander settles onto the pad, its burners throwing light and spray over the wet yard."""
    k = K('kettle', LOOK)
    k.sky(**NIGHT); k.exposure(1.1)
    k.area((30, 16, 104), (54, 2, 80), 4200, (10, 8), '#a9bfe0')
    k.fog(0.006, '#aab4c4', (50, 0, 78), (260, 46, 260), aniso=0.5)
    k.world_lamps(220, near=(38, 0, 80), reach=30, limit=4)
    stacks(k)
    L = k.craft('LANDER')
    jets, lights = [], []
    for sx in (-1, 1):
        o = k.lathe((sx * 1.9, 1.2, -2.6), [(0.2, 0), (0.17, -0.3), (0.08, -0.8), (0, -1.3)], k.mat('jet', '#000000', 1, emit='#ffcf9a', power=14), parent=L)
        jets.append(o)
    under = k.lamp((56, 3, 78), 9000, '#ffcf9a', 0.5)
    beam = k.spot((56, 8, 80), (50, 0, 88), 16000, 34, '#eaf0ff', 0.1)
    spray, amt = k.plume((56, 0.1, 78), 5.5, 5, 0.18, '#cfd4da', rise=1.4, spread=2.6, churn=1.2)
    k.falling('rain', 2600, ((40, 0, 78), (66, 12, 102)), (0.8, 0.3), size=0.010, color='#aeb8c6')
    a = k.person('crew-m108', lamp=120)
    k.scatter((49, 0, 95), 8, 200, k.mat('slag', '#2a2725', 0.8, pack='kettle/slag', tile=0.7, look=LOOK), (0.02, 0.1), 6)
    def update(t):
        y = 11 * (1 - ease(t, -1.2, 3.7)) ** 1.35
        on = 1 - ease(t, 3.6, 4.3)
        k.place(L, (56, y, 78), yaw=-38 + 5 * (1 - win(t, 0, 3.6)), pitch=1.2 * wob(t, 3) * min(1, y), roll=1.6 * wob(t, 4) * min(1, y))
        for j in jets: j.scale = (1, 1, max(0.01, on * (0.85 + 0.15 * math.sin(t * 60))))
        under.location = G((56, y + 0.9, 78)); under.data.energy = 6500 * on + 900
        k.aim(beam, (53.6, y + 2.6, 80.6), (49, 0, 90))
        amt(clamp(1.6 - y / 6) * (1 - 0.75 * ease(t, 3.4, 5)))
        k.shoot([46.4 + 0.1 * t, 1.5, 101 - 0.15 * t], [55, 2.2 + 0.42 * y, 78], 32, focus=(55, 2, 80), fstop=2.2, hand=0.03 * (1 + 2 * clamp(1 - y / 8) * on), t=t)
        a.pose((48.2, 0, 92.5), 146, 'idle', t, bend={'R UpperArm': (-70, 0, -28), 'R Forearm': (-95, 20, 0)} if t < 3.4 else None)
    return k, update


def pour(K, dur):
    """The cast house: a ladle tips and white-hot iron runs into the moulds, over a floor already stacked with ingots."""
    k = K('kettle', dict(LOOK, wet=0.25))
    k.sky(**NIGHT); k.exposure(0.0)
    k.area((11, 12, -40), (-1, 1, -52), 2600, (5, 5), '#b9cdee')
    k.fog(0.007, '#c8bdb2', (0, 0, -50), (24, 15, 28), aniso=0.4)
    iron = k.mat('iron', '#ffffff', 1, emit='#ff8a30', power=9)
    white = k.mat('ironhot', '#ffffff', 1, emit='#ffc46a', power=70)
    steel = k.mat('ladle', '#3a3430', 0.7, 0.6, pack='kettle/crust', tile=1.4, look=dict(dirt=1.0), tint='#6b5a50')
    cast = k.mat('castiron', '#4a4644', 0.55, 0.85, pack='kettle/metal', tile=0.8, look=dict(dirt=0.7))
    P = (0.3, 4.3, -52)
    bucket = k.lathe(P, [(0, -1.5), (0.95, -1.5), (1.05, -1.4), (1.28, 0.55), (1.36, 0.6), (1.36, 0.72), (1.2, 0.72), (1.16, 0.55), (1.13, 0.3), (0, 0.3)], steel)
    top = k.lathe((0, 0.32, 0), [(0, 0), (1.12, 0)], iron, parent=bucket)
    for s in (-1, 1):
        k.box((P[0], P[1] + 2.0, P[2] + s * 1.5), (0.16, 4.4, 0.22), steel)
    k.box((P[0], P[1] + 4.2, P[2]), (0.4, 0.5, 3.6), steel)
    k.tube([(P[0], P[1] + 4.4, P[2]), (P[0], 14, P[2])], 0.05, steel)
    lip = (P[0] - 1.55, P[1] - 0.05, P[2]); foot = (-2.1, 0.75, -52)
    trough = [k.box((-2.1, 0.35, -52 + i * 1.5), (1.5, 0.55, 1.2), cast, bevel=0.05) for i in (-2, -1, 0, 1, 2)]
    pools = [k.box((-2.1, 0.66, -52 + i * 1.5), (1.2, 0.08, 0.9), iron, bevel=0.01) for i in (-2, -1, 0)]
    n = 9
    stream = k.tube([[lerp(lip[0], foot[0], (i / (n - 1)) ** 0.55), lerp(lip[1], foot[1], (i / (n - 1)) ** 1.5), lip[2]] for i in range(n)], 0.075, white)
    glow = k.lamp((lip[0] - 0.4, 2.6, -51.2), 4200, '#ffa260', 0.6)
    pool = k.lamp((-2.6, 1.3, -52), 1300, '#ff9450', 0.5)
    k.sparks(foot, 420, (0, 3.6, 0), 1.7, 1.1, '#ffb45a', 60, 0.014, seed=7, floor=0.02)
    k.plume((-2.1, 0.8, -52), 0.9, 8, 0.12, '#b08a70', rise=1.8, spread=1.6)
    r = np.random.default_rng(2)
    for row in range(7):
        for c in range(6):
            for lay in range(5 if row < 5 else 3):
                k.box((3.2 + c * 0.62, 0.11 + lay * 0.2, -47.2 + row * 0.27), (0.56, 0.17, 0.2), cast, yaw=float(r.normal() * 2), bevel=0.03)
    # The game's shader makes the metal in the furnace mouth glow; the export only knows it is lit, so give it the colour.
    for m in {m for o in k.world_objs if o.name.startswith('sight:cast') and o.type == 'MESH' for m in o.data.materials if m}:
        e = m.node_tree.nodes.get('Principled BSDF')
        if e and not e.inputs['Emission Color'].is_linked and min(e.inputs['Emission Color'].default_value[:3]) > 0.99 and e.inputs['Emission Strength'].default_value > 0: e.inputs['Emission Color'].default_value = (1, 0.24, 0.035, 1); e.inputs['Emission Strength'].default_value = 7
    a, b = k.person('fire-m134'), k.person('fire-m138')
    def update(t):
        tip = 38 + 5 * ease(t, 0, 3)
        k.place(bucket, P, 0, 0, -tip)
        f = 1 + 0.13 * wob(t * 7, 2)
        glow.data.energy = 4200 * f; pool.data.energy = 1300 * (2 - f)
        k.shoot([5.6 - 0.28 * t, 1.55 + 0.03 * t, -40.4 - 0.1 * t], [-0.9, 2.75, -52], 30, focus=(-2, 2, -52), fstop=1.8, hand=0.012, t=t)
        a.pose((-4.9, 0, -49.2), 128, 'idle', t + 3, bend={'R UpperArm': (-48, 0, -10), 'L UpperArm': (-42, 0, 10), 'R Forearm': (-55, 0, 0), 'L Forearm': (-55, 0, 0)})
        b.pose((1.7, 0, -48.0), 205, 'look', t + 1)
    return k, update


def backlot(K, dur):
    """Behind the works, no lamps but one: hooded figures unload finished ingots from unmarked crates."""
    k = K('kettle', dict(LOOK, wet=0.95)); k.cut(37, 50, 7, 0.12)    # a slag wagon stands on the spot
    k.calm('clinker', rough=0.7, relief=0.35)
    k.sky(**NIGHT); k.exposure(1.7)
    k.fog(0.011, '#9fabbd', (30, 0, 50), (120, 24, 120), aniso=0.55)
    cast = k.mat('ingot', '#8d8a86', 0.34, 0.95, pack='kettle/metal', tile=0.6, look=dict(dirt=0.45))
    wood = k.mat('crate', '#6a5238', 0.85, pack='lanternfall/timber', tile=1.1, look=dict(dirt=0.8, wet=0.4))
    C = (34, 0, 52)
    def crate(x, z, yaw, w=1.5, h=0.85, d=0.95):
        e = bpy.data.objects.new('crate', None); k.s.collection.objects.link(e); k.place(e, (x, 0, z), yaw)
        for y in np.arange(0.09, h, 0.175):
            for s in (-1, 1):
                k.box((0, y, s * d / 2), (w, 0.155, 0.028), wood, bevel=0.004, parent=e)
                k.box((s * w / 2, y, 0), (0.028, 0.155, d), wood, bevel=0.004, parent=e)
        for sx in (-1, 1):
            for sz in (-1, 1): k.box((sx * (w / 2 - 0.05), h / 2, sz * (d / 2 + 0.02)), (0.09, h, 0.03), wood, bevel=0.004, parent=e)
        k.box((0, 0.05, 0), (w, 0.04, d), wood, parent=e)
        for l in range(3):
            for i in range(3):
                for q in range(2): k.box((-0.46 + i * 0.46, 0.56 + l * 0.15, -0.2 + q * 0.4), (0.42, 0.13, 0.3), cast, bevel=0.022, parent=e, yaw=(i * 7 + l * 5) % 5 - 2)
        return e
    crate(33.0, 53.4, 14); crate(35.4, 51.0, -20); crate(36.6, 53.2, 40)
    for l in range(6):
        for i in range(5 - (l > 3)):
            k.box((31.2 + i * 0.47, 0.08 + l * 0.15, 51.7), (0.43, 0.13, 0.32), cast, bevel=0.022, yaw=(i * 3 + l * 7) % 5 - 2)
    lant = k.lamp((34.2, 1.12, 52.2), 130, '#ffd0a0', 0.05)
    brass = k.mat('lantern', '#3a3026', 0.5, 0.8); glass = k.mat('flame', '#000000', 1, emit='#ffb45e', power=45)
    k.cyl((34.2, 0.86, 52.2), 0.085, 0.04, brass); k.cyl((34.2, 1.06, 52.2), 0.075, 0.05, brass); k.cyl((34.2, 0.90, 52.2), 0.022, 0.13, glass)
    for i in range(4): k.cyl((34.2 + 0.066 * math.cos(i * 1.571), 0.88, 52.2 + 0.066 * math.sin(i * 1.571)), 0.005, 0.2, brass, seg=8)
    k.tube([(34.13, 1.1, 52.2), (34.14, 1.2, 52.2), (34.26, 1.2, 52.2), (34.27, 1.1, 52.2)], 0.006, brass)
    k.box((34.2, 0.43, 52.2), (0.5, 0.86, 0.5), wood)
    back = k.area((44, 7, 40), (34, 1, 52), 500, (4, 3), '#a9bfe0')
    a, b, c = (k.person('yard-m106', cloak=True) for _ in range(3))
    held = k.box((0, 0, 0), (0.43, 0.13, 0.3), cast, bevel=0.022)
    k.scatter((33, 0, 55), 6, 240, k.mat('slag', '#2a2725', 0.8, pack='kettle/slag', tile=0.7, look=LOOK), (0.015, 0.07), 9)
    k.falling('rain', 1500, ((27, 0, 47), (41, 7, 60)), (0.5, 0.2), size=0.008, color='#aeb8c6')
    carry = {'R UpperArm': (-28, 0, -6), 'L UpperArm': (-28, 0, 6), 'R Forearm': (-78, 8, 0), 'L Forearm': (-78, -8, 0)}
    def update(t):
        lant.data.energy = 130 * (1 + 0.08 * wob(t * 6, 1))
        x = 36.4 - 0.62 * min(t, 4.3)
        a.pose((x, 0, 50.6), -88 + 40 * ease(t, 4.0, 4.8), 'walkSlow' if t < 4.3 else 'idle', t, bend=carry)
        L, R = a.at('L Hand'), a.at('R Hand')
        k.place(held, [(L[i] + R[i]) / 2 + (0, 0.03, 0)[i] for i in range(3)], 0)
        b.pose((32.0, 0, 50.7), 20, 'idle', t + 2, bend={'Spine': (24, 0, 0), 'R UpperArm': (-40, 0, 0), 'L UpperArm': (-36, 0, 0)})
        c.pose((37.4, 0, 51.4), -70, 'look', t)
        k.shoot([31.5 + 0.12 * t, 1.62, 57.0 - 0.10 * t], [33.9, 0.92, 51.6], 38, focus=lerp(3.8, 5.6, ease(t, 1.0, 2.8)), fstop=1.6, hand=0.008, t=t)
    return k, update


SHOTS = [yard, landing, pour, backlot]
