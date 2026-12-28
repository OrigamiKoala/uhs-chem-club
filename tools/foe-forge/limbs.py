"""The anatomy the world bosses share: joints, girder limbs, hydraulics, hoses, talons, tanks, gauges and lamps, built from `kit.py`.

A world body stands on the ground facing -Y, about 3 m tall in its own metres (the arena scales it up), and names its joints as it is
built: `joint(name, parent, pivot)` fills the body's PARTS, so a part and the place it turns about are written once.
"""
from kit import *

R = math.radians


class Rig(dict):
    """PARTS, filled while the body is built."""
    def joint(self, name, parent='body', pivot=(0, 0, 0)):
        self[name] = (parent, tuple(float(x) for x in pivot)) if parent else None
        return name

    def mark(self, name, part, at, r=0.1):
        """A place the game needs to know: `weak*` (where a shot hurts), `muzzle*` (where a shot leaves), `fire*` (what burns)."""
        self.marks[name] = (part, tuple(float(x) for x in at), r)

    def clear(self):
        super().clear(); self.marks = {}


# ------------------------------------------------------------------ stock

steel = lambda **k: tile('metal_plate_02', 0.7, 0.002, metal=0.95, **{'gain': 1.25, 'wear': 1.0, 'dirt': 0.55, 'damp': 0.7, 'tone': (0.80, 0.80, 0.82), **k})
dark = lambda **k: tile('metal_plate_02', 0.8, 0.003, metal=0.8, **{'gain': 0.42, 'wear': 1.0, 'dirt': 0.8, **k})
rusty = lambda **k: tile('rusty_metal_02', 0.9, 0.004, metal=0.35, **{'gain': 0.8, 'sat': 0.85, 'wear': 0.7, **k})
scale_ = lambda **k: tile('rust_coarse_01', 0.8, 0.005, metal=0.15, **{'gain': 0.75, 'sat': 0.8, 'wear': 0.5, **k})
paint = lambda **k: tile('rusty_painted_metal', 1.0, 0.003, metal=0.2, **{'wear': 1.0, 'dirt': 0.85, **k})
greenp = lambda **k: tile('green_metal_rust', 1.0, 0.003, metal=0.2, **{'wear': 0.9, 'dirt': 0.85, **k})
bluep = lambda **k: tile('blue_metal_plate', 1.0, 0.003, metal=0.2, **{'wear': 1.0, 'dirt': 0.9, **k})
chrome = lambda **k: plain((0.62, 0.61, 0.59), 0.14, 1.0, 0.0002, **{'dirt': 0.35, 'wear': 0, **k})
rubber = lambda **k: plain((0.022, 0.021, 0.020), 0.72, 0.0, 0.001, **{'dirt': 0.5, **k})
brass = lambda **k: plain((0.50, 0.33, 0.12), 0.32, 1.0, 0.0008, **{'dirt': 0.9, 'wear': 0.4, **k})
copper = lambda **k: plain((0.62, 0.27, 0.13), 0.30, 1.0, 0.0006, **{'dirt': 0.85, 'wear': 0.3, **k})
salt = lambda **k: tile('rock_08', 0.5, 0.012, metal=0.0, round=0, **{'sat': 0.12, 'gain': 2.6, 'tone': (1.0, 0.97, 0.92), 'dirt': 0.45, **k})
EMBER = (1.0, 0.42, 0.10)


yellow = lambda **k: tile('rusty_metal_03', 1.0, 0.003, metal=0.25, **{'wear': .9, 'dirt': .85, 'gain': .75, 'sat': .8, **k})
scab = lambda **k: tile('rusty_metal_04', 1.0, 0.004, metal=0.4, **{'wear': .8, 'dirt': .8, 'gain': .8, 'sat': .75, **k})
grey = lambda **k: tile('rusty_metal_sheet', 1.0, 0.003, metal=0.3, **{'wear': .9, 'dirt': .85, 'gain': .7, 'sat': .7, **k})
corr = lambda **k: tile('worn_corrugated_iron', .8, 0.014, metal=0.5, **{'wear': .6, 'dirt': .85, 'gain': .6, 'sat': .8, **k})
deck = lambda **k: tile('metal_plate', .6, 0.006, metal=0.6, **{'wear': 1.0, 'dirt': .8, 'gain': .9, 'sat': .4, **k})


def turnto(axis):
    return [math.degrees(a) for a in V(axis).normalized().to_track_quat('Z', 'Y').to_euler()]


def frame(d, up=(0, 0, 1)):
    d = V(d).normalized(); up = V(up); s = d.cross(up)
    if s.length < 0.05:
        s = d.cross(V((0, -1, 0)))
    s.normalize(); return d, s, s.cross(d).normalized()


# ------------------------------------------------------------------ joints and hydraulics

def ring_of(at, axis, r, n, size=0.018, part='body', mat=None):
    """Bolt heads round a flange."""
    d, s, u = frame(axis); mat = mat or dark(); out = []
    for i in range(n):
        a = 2 * math.pi * i / n; out.append(lathe([(size, 0), (size, size * 0.8), (size * 0.84, size), (0, size)], mat, part, V(at) + (s * math.cos(a) + u * math.sin(a)) * r, turnto(axis), 6))
    return out


def hub(at, axis, r, w, part='body', mat=None, cap=None):
    """A pinned joint: a drum with a shoulder, a cap and a ring of bolts on each face."""
    at = V(at); d = V(axis).normalized(); h = w / 2; mat = mat or dark()
    lathe([(0, -h), (r * .55, -h), (r * .6, -h * .86), (r * .88, -h * .82), (r, -h * .7), (r, -h * .28), (r * .93, -h * .22), (r * .93, h * .22), (r, h * .28), (r, h * .7), (r * .88, h * .82), (r * .6, h * .86), (r * .55, h), (0, h)], mat, part, at, turnto(d), 36)
    for s in (1, -1):
        o = at + d * h * s; bolt(o - d * s * 0.004, d * s, cap or steel(), part, r * 0.24); ring_of(at + d * s * h * 0.83, d * s, r * 0.74, 9, r * 0.075, part)


def flange(at, axis, r, part='body', mat=None, thick=0.035, n=10):
    at = V(at); d = V(axis).normalized(); t = thick / 2; mat = mat or dark()
    for k in (-1, 1):
        lathe([(0, -t * .8), (r * .97, -t * .8), (r, -t * .6), (r, t * .6), (r * .97, t * .8), (0, t * .8)], mat, part, at + d * k * t * 1.05, turnto(d), 32)
        ring_of(at + d * k * t * 1.8, d * k, r * 0.83, n, r * 0.075, part)


def jack(a, b, r=0.05, part='body', far=None, mat=None, rod=0.5):
    """A hydraulic ram from a to b: barrel, gland, bright rod, an eye at each end and its feed pipe."""
    a, b = V(a), V(b); d = (b - a).normalized(); L = (b - a).length; m = a + d * L * rod; mat = mat or dark(); far = far or part; t = turnto(d)
    lathe([(0, 0), (r * .8, 0), (r, r * .3), (r, L * rod - r * .5), (r * 1.18, L * rod - r * .45), (r * 1.18, L * rod), (r * .7, L * rod + r * .1), (0, L * rod + r * .1)], mat, part, a, t, 24)
    lathe([(r * .56, 0), (r * .56, L * (1 - rod))], chrome(), far, m, t, 20)
    for o, p in ((a, part), (b, far)):
        _, s, u = frame(d); hub(o, s, r * 1.0, r * 2.6, p, mat)
    _, s, u = frame(d); q = a + u * r * 1.25
    tube([a + d * r * 1.2 + u * r * .9, q + d * r * 1.6 + u * r * .2, q + d * L * rod * .7 + u * r * .2, a + d * L * rod * .85 + u * r * .95], r * .17, steel(), part, 8, 16)


def hose(points, r=0.03, part='body', mat=None, ribs=True):
    """A corrugated hose with a crimped collar at each end."""
    L = _length(points); n = max(16, int(L / (r * 0.42))) if ribs else 32; n = min(n, 150); rr = [r * (1 + (0.13 if i % 2 else -0.05)) for i in range(n)] if ribs else r
    tube(points, rr, mat or rubber(), part, 12, n)
    for t in (0.0, 1.0):
        p, d = on(points, t); lathe([(r * 1.0, -r * 1.5), (r * 1.32, -r * 1.4), (r * 1.32, r * .4), (r * 1.5, r * .5), (r * 1.5, r * 1.3), (r * 1.0, r * 1.4)], steel(), part, p, turnto(d if t == 0 else -d), 12)


from kit import _length  # noqa: E402  (the kit keeps it to itself)


def pipe(points, r=0.06, part='body', mat=None, ends=(1, 1), welds=()):
    """A steel pipe with a bolted flange at each end that has one, and weld beads where it was joined."""
    tube(points, r, mat or rusty(), part, 20, max(12, int(_length(points) * 22)))
    for t, e in zip((0.0, 1.0), ends):
        if e:
            p, d = on(points, t); flange(p, d, r * 1.6, part, None, r * 0.55, 8)
    for t in welds:
        p, d = on(points, t); lathe([(r * .98, -.012), (r * 1.09, -.004), (r * 1.09, .004), (r * .98, .012)], dark(gain=0.7), part, p, turnto(d), 28, wob=0.02)


# ------------------------------------------------------------------ limbs and plate

def slab(pts, thick, mat, part='body', at=(0, 0, 0), x=(1, 0, 0), y=(0, 0, 1), bevel=0.010, holes=(), rivet=None):
    """A flat plate cut to an outline (metres in the x/y directions given), its edge eased, `holes` cut through it, rivets set in from the edge."""
    x, y = V(x).normalized(), V(y).normalized(); n = x.cross(y).normalized(); y = n.cross(x); bm = bmesh.new(); vs = [bm.verts.new((p[0], p[1], 0)) for p in pts]; f = bm.faces.new(vs)
    ex = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, thick), verts=[v for v in ex['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel:
        bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > 0.6], offset=min(bevel, thick * .45), segments=2, affect='EDGES', profile=0.6)
    me = bpy.data.meshes.new(part); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(part, me); bpy.context.scene.collection.objects.link(ob)
    if holes:
        cut = []
        for (hx, hy, hr) in holes:
            bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=hr, depth=thick * 6, location=(hx, hy, thick / 2)); cut.append(bpy.context.view_layer.objects.active)
        for c in cut:
            m = ob.modifiers.new('h', 'BOOLEAN'); m.object = c; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'
        fresh = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); ob.modifiers.clear(); ob.data = fresh
        for c in cut:
            bpy.data.objects.remove(c)
    ob['part'] = part; me = ob.data; me.materials.clear(); me.materials.append(mat); me.shade_smooth(); me.set_sharp_from_angle(angle=R(32))
    while me.uv_layers:
        me.uv_layers.remove(me.uv_layers[0])
    _box_uv(me); at = V(at) - n * thick / 2; M = Matrix(((x.x, y.x, n.x, at.x), (x.y, y.y, n.y, at.y), (x.z, y.z, n.z, at.z), (0, 0, 0, 1))); ob.matrix_world = M
    if rivet:
        c = sum((V((p[0], p[1])) for p in pts), V((0, 0))) / len(pts); spots = []; P = [V((p[0], p[1])) for p in pts]; P = [p + (c - p).normalized() * rivet * 2.4 for p in P]
        for a, b in zip(P, P[1:] + P[:1]):
            k = max(1, int((b - a).length / (rivet * 9)))
            for i in range(k):
                q = a.lerp(b, i / k); w = M @ V((q.x, q.y, 0)); spots += [(w + n * thick, n), (w, -n)]
        rivets(spots, dark(gain=0.7), part, rivet)
    return ob


from kit import _box_uv  # noqa: E402


def limb(a, b, w, h, part, mat=None, w2=None, h2=None, edge=None, holes=3, over=0.0):
    """A box limb from joint a to joint b: two side plates with lightening holes, a deep web, flanges along the edges. `h` is its depth at a."""
    a, b = V(a), V(b); L = (b - a).length; w2 = w2 or w * .8; h2 = h2 or h * .62; d, s, u = frame(b - a, (0, -1, 0.02)); mat = mat or paint(); m = (h + h2) / 2 * .56
    pts = [(-over, -h * .30), (L * .16, -h * .5), (L * .72, -h2 * .55), (L + over, -h2 * .42), (L + over, h2 * .42), (L * .72, h2 * .5), (L * .22, h * .5), (-over, h * .30)]
    hole = [(L * (.2 + .6 * (i + .5) / holes), 0, m * .30 * (1 - .22 * i / max(1, holes))) for i in range(holes)] if holes else ()
    for k in (-1, 1):
        slab(pts, w * .13, mat, part, a + s * k * w * .5, d, u, 0.008, hole, 0.010)
    slab([(L * .05, -h * .30), (L * .95, -h2 * .30), (L * .95, h2 * .30), (L * .05, h * .30)], w * .5, dark(), part, a, d, u, 0.01)
    e = edge or rusty()
    for y0, y1, y2 in ((-.5, -.5, -.55), (.5, .5, .5)):
        q = [a + d * L * .16 + u * h * y0, a + d * L * .72 + u * h2 * y2, a + d * L * .97 + u * h2 * y2 * .82]
        beam(q[0], q[1], w * 1.12, .022, e, part, warp=0); beam(q[1], q[2], w * 1.10, .022, e, part, warp=0)


def talon(points, r, part, mat=None, flat=0.55):
    """A forged claw: a tapering bar, deeper than it is wide, ground bright along the inside."""
    n = 26; tube(points, [r * (1 - (i / (n - 1)) ** 1.7 * .93) for i in range(n)], mat or steel(gain=.8), part, 14, n)
    p, d = on(points, 0.0); lathe([(r * 1.0, -r * .5), (r * 1.22, -r * .4), (r * 1.22, r * .5), (r * 1.0, r * .6)], dark(), part, p, turnto(d), 18)


def foot(at, part, size=1.0, toes=3, mat=None, yaw=0.0):
    """A cast foot on a ball joint, its toes splayed and dug in."""
    at = V(at); s = size; mat = mat or dark()
    lathe([(0, 0), (.17 * s, 0), (.19 * s, .03 * s), (.17 * s, .08 * s), (.10 * s, .13 * s), (.08 * s, .20 * s), (0, .20 * s)], mat, part, at, (0, 0, 0), 28); ring_of(at + V((0, 0, .07 * s)), (0, 0, 1), .14 * s, 8, .014 * s, part)
    for i in range(toes + 1):
        a = R(yaw) - math.pi / 2 + (i - (toes - 1) / 2) * .62 if i < toes else R(yaw) + math.pi / 2; d = V((math.cos(a), math.sin(a), 0)); k = 1.0 if i < toes else .7
        talon([at + d * .11 * s + V((0, 0, .08 * s)), at + d * .24 * s * k + V((0, 0, .15 * s)), at + d * .36 * s * k + V((0, 0, .08 * s)), at + d * .43 * s * k + V((0, 0, -.02))], .058 * s, part, steel(gain=.7))


def leg(rig, name, hip, knee, ankle, w=.16, h=.24, mat=None, parent='body', size=1.0, yaw=0.0, toes=3, edge=None, ram=True):
    """A two-bone leg: `<name>` from the hip, `<name>b` from the knee, with a ram behind and a foot."""
    hip, knee, ankle = V(hip), V(knee), V(ankle); rig.joint(name, parent, hip); rig.joint(name + 'b', name, knee); d, s, u = frame(knee - hip, (0, -1, .02))
    limb(hip, knee, w, h, name, mat, edge=edge); limb(knee, ankle, w * .86, h * .86, name + 'b', mat, edge=edge)
    hub(hip, s, h * .52, w * 1.7, name); hub(knee, s, h * .46, w * 1.55, name + 'b'); d2, s2, u2 = frame(ankle - knee, (0, -1, .02)); hub(ankle, s2, h * .30, w * 1.3, name + 'b')
    if ram:
        jack(hip.lerp(knee, .22) - u * h * .62, hip.lerp(knee, .93) - u * h * .55, h * .16, name); jack(knee.lerp(ankle, .16) + u2 * h * .55, knee.lerp(ankle, .82) + u2 * h * .40, h * .13, name + 'b')
        hose([hip - u * h * .3 + s * w * .7, hip.lerp(knee, .4) + s * w * .95, hip.lerp(knee, .8) + s * w * .9, knee + s * w * .85 + u * .02, knee.lerp(ankle, .3) + s2 * w * .7], w * .10, name)
    foot(V((ankle.x, ankle.y, 0.0)), name + 'b', size, toes, None, yaw)
    tube([ankle, V((ankle.x, ankle.y, .15 * size))], .06 * size, chrome(), name + 'b', 16, 6)


def tank(a, b, r, mat, part='body', bands=2, dish=.32, sides=48, seams=1, riv=True):
    """A pressure vessel with dished ends, weld seams and riveted straps."""
    a, b = V(a), V(b); d = b - a; L = d.length; t = turnto(d); prof = [(0, -r * dish)] + [(r * math.sin(k), -r * dish * math.cos(k)) for k in np.linspace(.18, math.pi / 2, 9)] + [(r, L * f) for f in (.25, .5, .75)] + [(r * math.cos(k), L + r * dish * math.sin(k)) for k in np.linspace(0, math.pi / 2 - .18, 9)] + [(0, L + r * dish)]
    lathe(prof, mat, part, a, t, sides); u = d.normalized(); _, s, q = frame(u)
    for i in range(bands):
        c = a + d * ((i + .5) / bands * .86 + .07); hoop(c, u, r, dark(), part, .055, .016, sides)
        if riv:
            rivets([(c + (s * math.cos(k) + q * math.sin(k)) * (r + .016), s * math.cos(k) + q * math.sin(k)) for k in np.linspace(0, 2 * math.pi, 26, endpoint=False)], None, part, .013)
    for e in (a, b):
        lathe([(r * .99, -.014), (r * 1.018, -.004), (r * 1.018, .004), (r * .99, .014)], dark(gain=.8), part, e, t, sides, wob=.008)


def girder(a, b, w, h, part='body', mat=None, n=None, bar=.028):
    """A riveted lattice: four angle chords and crossed braces."""
    a, b = V(a), V(b); L = (b - a).length; d, s, u = frame(b - a); n = n or max(3, int(L / (h * 1.1))); mat = mat or paint()
    c = lambda t, i, j: a + d * L * t + s * w / 2 * i + u * h / 2 * j
    for i in (-1, 1):
        for j in (-1, 1):
            beam(c(0, i, j), c(1, i, j), bar * 1.7, bar * 1.7, mat, part, warp=0)
    for k in range(n):
        t0, t1 = k / n, (k + 1) / n; o = 1 if k % 2 else -1
        for i in (-1, 1):
            beam(c(t0, i, -o), c(t1, i, o), bar, bar * .55, mat, part, warp=0); beam(c(t0, i * 1.0, -1), c(t0, i, 1), bar, bar * .55, mat, part, warp=0)
        for j in (-1, 1):
            beam(c(t0, -o, j), c(t1, o, j), bar, bar * .55, mat, part, warp=0)
        rivets([(c(t0, i * (1 + bar * .9 / w * 2), j), s * i) for i in (-1, 1) for j in (-1, 1)], None, part, .012)


# ------------------------------------------------------------------ faces

def lamp_eye(at, out, r, part, power=30.0, color=EMBER, bars=4, hood=True, mat=None):
    """A caged lamp: a turned housing, a lens that burns, guard bars, and a brow over it."""
    at = V(at); d, s, u = frame(out); mat = mat or dark(); t = turnto(d)
    lathe([(0, -r * .9), (r * .9, -r * .9), (r * 1.16, -r * .5), (r * 1.16, r * .22), (r * 1.26, r * .26), (r * 1.26, r * .44), (r * 1.02, r * .48), (r * .98, r * .1), (0, r * .02)], mat, part, at, t, 32); ring_of(at + d * r * .44, d, r * 1.13, 8, r * .07, part)
    lathe([(r * .95, 0), (r * .8, r * .20), (r * .45, r * .33), (0, r * .37)], glow(color, power), part, at + d * r * .05, t, 24)
    for i in range(bars):
        k = (i + .5) / bars * 2 - 1; y = math.sqrt(max(0, 1 - k * k)) * r; q = at + s * k * r; tube([q - u * y + d * r * .42, q - u * y * .5 + d * r * .62, q + u * y * .5 + d * r * .62, q + u * y + d * r * .42], r * .055, dark(), part, 8, 12)
    if hood:
        sheet(lambda a, b: at + (s * math.cos(math.pi * (.08 + .84 * a)) + u * math.sin(math.pi * (.08 + .84 * a))) * r * (1.30 + .05 * b) + d * r * (.1 + 1.0 * b * math.sin(math.pi * (.08 + .84 * a))), 16, 4, r * .08, mat, part, 0, 2, (.4, .2))


def gauge(at, out, r, part, turn=.8, mat=None):
    """A dial: turned brass bezel, pale enamel face with raised ticks, and a needle `turn` of the way round."""
    at = V(at); d, s, u = frame(out); t = turnto(d); face = plain((0.62, 0.59, 0.50), .35, 0, .0005, dirt=.6, wear=0)
    lathe([(0, -r * .35), (r * 1.02, -r * .35), (r * 1.12, -r * .1), (r * 1.12, r * .12), (r * 1.02, r * .2), (r * .94, r * .14), (r * .94, r * .02)], mat or brass(), part, at, t, 48); ring_of(at + d * r * .16, d, r * 1.03, 8, r * .045, part)
    lathe([(r * .95, 0), (0, 0)], face, part, at + d * r * .015, t, 40); ink = plain((.02, .02, .02), .5, dirt=0); red = plain((.38, .03, .02), .5, dirt=.2)
    ang = lambda k: math.pi * (1.25 - 1.5 * k)
    for i in range(31):
        k = i / 30; a = ang(k); e = s * -math.cos(a) * -1 + u * math.sin(a); big = i % 5 == 0; beam(at + e * r * (.70 if big else .77) + d * r * .03, at + e * r * .87 + d * r * .03, r * (.035 if big else .018), r * .02, red if k > .78 else ink, part, warp=0)
    a = ang(turn); e = s * math.cos(a) + u * math.sin(a); beam(at - e * r * .2 + d * r * .07, at + e * r * .74 + d * r * .07, r * .05, r * .02, ink, part, warp=0); lathe([(r * .1, 0), (r * .1, r * .09), (0, r * .11)], brass(), part, at + d * r * .02, t, 16)


def valve(at, out, r, part, mat=None, spokes=5):
    """A hand wheel."""
    at = V(at); d, s, u = frame(out); mat = mat or paint(tone=(1.2, .35, .25)); e = lambda a: s * math.cos(a) + u * math.sin(a)
    tube([at + e(a) * r for a in np.linspace(0, 2 * math.pi, 25)], r * .10, mat, part, 12, 60, caps=False); lathe([(0, -r * .16), (r * .2, -r * .16), (r * .2, r * .16), (0, r * .16)], mat, part, at, turnto(d), 20); bolt(at + d * r * .16, d, None, part, r * .1)
    for i in range(spokes):
        a = 2 * math.pi * i / spokes; beam(at + e(a) * r * .15, at + e(a) * r * .96, r * .13, r * .07, mat, part, warp=0)


def lumps(spots, mat, part='body', seed=3):
    """Crusted mineral: beaten round lumps at (place, size) pairs, sunk into what they sit on."""
    for i, (p, r) in enumerate(spots):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
        for v in bm.verts:
            q = v.co * 1.4 + V((seed * 3.1 + i * 1.7, i * .9, 0)); v.co *= 1 + .34 * noise.noise(q) + .20 * (noise.cell(q * 2.3) - .5) + .10 * noise.noise(q * 5)
        me = bpy.data.meshes.new(part); bm.to_mesh(me); bm.free(); ob = _object(me, part, mat); me.set_sharp_from_angle(angle=R(24)); k = r if hasattr(r, '__len__') else (r, r * .9, r * .68); place(ob, p, (i * 47 % 40 - 20, i * 31 % 30 - 15, i * 83 % 360), k)


from kit import _object  # noqa: E402
