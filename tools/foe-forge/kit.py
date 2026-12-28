"""The forge's kit: photographed scans, photographed tiles, and the few shapes a machine is made of (Blender 5, Z up, the body faces -Y)."""
import bpy, bmesh, math, os, random
import numpy as np
from mathutils import Vector, Matrix, noise

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.environ.get('WORK') or os.path.join(HERE, '.work')
PH = os.path.join(WORK, 'ph')
RNG = random.Random(7)
_scan, _mat, _img = {}, {}, {}
V = Vector


def reset(seed):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _scan.clear(); _mat.clear(); _img.clear(); RNG.seed(seed)


# ------------------------------------------------------------------ materials

def image(path, data=False):
    if path not in _img:
        im = bpy.data.images.load(path, check_existing=False)
        if data:
            im.colorspace_settings.name = 'Non-Color'
        _img[path] = im
    return _img[path]


class N:
    """A thin hand on a node tree: `n.math('ADD', a, b)` takes sockets or numbers and gives a socket."""
    def __init__(self, mat):
        self.t = mat.node_tree; self.nodes = self.t.nodes

    def new(self, kind, **props):
        x = self.nodes.new(kind)
        for k, v in props.items():
            setattr(x, k, v)
        return x

    def put(self, socket, value):
        if isinstance(value, bpy.types.NodeSocket):
            self.t.links.new(value, socket)
        elif value is not None:
            if hasattr(socket.default_value, '__len__') and not hasattr(value, '__len__'):
                value = [value] * len(socket.default_value)
            socket.default_value = value

    def math(self, op, a, b=None, c=None, clamp=False):
        x = self.new('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)):
            if v is not None:
                self.put(x.inputs[i], v)
        return x.outputs[0]

    def step(self, x, lo, hi):
        m = self.new('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
        for i, v in enumerate((x, lo, hi, 0.0, 1.0)):
            self.put(m.inputs[i], v)
        return m.outputs[0]

    def mix(self, k, a, b, mode='MIX'):
        m = self.new('ShaderNodeMix', data_type='RGBA', blend_type=mode)
        self.put(m.inputs[0], k)
        for s, v in ((m.inputs[6], a), (m.inputs[7], b)):
            self.put(s, (*v, 1) if isinstance(v, tuple) and len(v) == 3 else v)
        return m.outputs[2]

    def blend(self, k, a, b):
        return self.math('ADD', self.math('MULTIPLY', a, self.math('SUBTRACT', 1.0, k)), self.math('MULTIPLY', b, k))

    def noise(self, vec, scale, detail=6, rough=0.55):
        x = self.new('ShaderNodeTexNoise'); self.put(x.inputs['Vector'], vec)
        x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = detail; x.inputs['Roughness'].default_value = rough
        return x.outputs[0]


# What the bog does to everything that stands in it. A body sets these before it builds; a piece may override any of them.
WEATHER = dict(tar=0.0, drip=0.0, moss=0.0, dirt=0.7, wear=0.5, damp=0.8, soot=0.0, tone=(1, 1, 1), sat=1.0, gain=1.0)


def weather(n, color, rough, metal, normal, w, metalwork):
    """Lay dirt in the corners, wear on the edges, moss on top, tar below and running down; give the four sockets back."""
    geo = n.new('ShaderNodeNewGeometry'); pos = geo.outputs['Position']; sep = n.new('ShaderNodeSeparateXYZ'); n.put(sep.inputs[0], pos)
    up = n.new('ShaderNodeSeparateXYZ'); n.put(up.inputs[0], geo.outputs['Normal'])
    hsv = n.new('ShaderNodeHueSaturation'); hsv.inputs['Saturation'].default_value = w['sat']; hsv.inputs['Value'].default_value = w['gain']; n.put(hsv.inputs['Color'], color)
    c = n.mix(1.0, hsv.outputs[0], tuple(w['tone']), 'MULTIPLY')
    big = n.noise(pos, 3.1); fine = n.noise(pos, 23.0)
    if w['soot']:
        k = n.math('MULTIPLY', n.step(big, 0.36, 0.62), w['soot']); c = n.mix(k, c, (0.012, 0.011, 0.011)); rough = n.blend(k, rough, 0.82)
    if metalwork and w['wear']:
        bev = n.new('ShaderNodeBevel', samples=4); bev.inputs['Radius'].default_value = 0.012
        dot = n.new('ShaderNodeVectorMath', operation='DOT_PRODUCT'); n.put(dot.inputs[0], bev.outputs[0]); n.put(dot.inputs[1], geo.outputs['Normal'])
        edge = n.math('MULTIPLY', n.step(n.math('SUBTRACT', 1.0, dot.outputs['Value']), 0.004, 0.09), n.step(fine, 0.35, 0.62)); edge = n.math('MULTIPLY', edge, w['wear'])
        c = n.mix(edge, c, (0.34, 0.31, 0.28)); rough = n.blend(edge, rough, 0.36); metal = n.blend(edge, metal, 1.0)
    if w['dirt']:
        ao = n.new('ShaderNodeAmbientOcclusion', samples=6); ao.inputs['Distance'].default_value = 0.09
        k = n.math('MULTIPLY', n.math('SUBTRACT', 1.0, n.step(n.math('ADD', ao.outputs['AO'], n.math('MULTIPLY', n.math('SUBTRACT', fine, 0.5), 0.5)), 0.25, 0.92)), w['dirt'])
        c = n.mix(k, c, (0.028, 0.021, 0.015)); rough = n.blend(k, rough, 0.88); metal = n.blend(k, metal, 0.0)
    rough = n.math('MULTIPLY', rough, w['damp'], clamp=True)
    if w['moss']:
        k = n.math('MULTIPLY', n.step(n.math('ADD', up.outputs[2], n.math('MULTIPLY', n.math('SUBTRACT', big, 0.5), 1.8)), 0.25, 0.75), n.step(fine, 0.30, 0.55)); k = n.math('MULTIPLY', k, w['moss'], clamp=True)
        green = n.mix(n.noise(pos, 61.0, 3), (0.022, 0.034, 0.007), (0.115, 0.135, 0.030)); c = n.mix(k, c, green); rough = n.blend(k, rough, 0.95); metal = n.blend(k, metal, 0.0)
        b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 0.9; b.inputs['Distance'].default_value = 0.012; n.put(b.inputs['Height'], n.math('MULTIPLY', n.noise(pos, 95.0, 4), k)); n.put(b.inputs['Normal'], normal); normal = b.outputs[0]
    if w['tar'] or w['drip']:
        low = n.math('SUBTRACT', 1.0, n.step(n.math('ADD', sep.outputs[2], n.math('MULTIPLY', n.math('SUBTRACT', big, 0.5), 0.9)), w['tar'] - 0.12, w['tar'] + 0.02)) if w['tar'] else 0.0
        if w['drip']:
            flat = n.new('ShaderNodeVectorMath', operation='MULTIPLY'); n.put(flat.inputs[0], pos); flat.inputs[1].default_value = (1, 1, 0.09)
            run = n.step(n.noise(flat.outputs[0], 11.0, 4), 0.66 - 0.2 * w['drip'], 0.70 - 0.2 * w['drip']); low = n.math('MAXIMUM', low, run)
        c = n.mix(low, c, (0.0085, 0.0070, 0.0060)); rough = n.blend(low, rough, n.math('ADD', 0.10, n.math('MULTIPLY', fine, 0.16))); metal = n.blend(low, metal, 0.0)
        b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 0.6; b.inputs['Distance'].default_value = 0.02; n.put(b.inputs['Height'], n.math('ADD', low, n.math('MULTIPLY', big, low))); n.put(b.inputs['Normal'], normal); normal = b.outputs[0]
    return c, rough, metal, normal


def _principled(mat):
    return next(x for x in mat.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')


def _finish(mat, color, rough, metal, normal, w, metalwork):
    n = N(mat); p = _principled(mat)
    c, r, m, no = weather(n, color, rough, metal, normal, w, metalwork)
    for name, v in (('Base Color', c), ('Roughness', r), ('Metallic', m), ('Normal', no)):
        n.put(p.inputs[name], v)
    p.inputs['Specular IOR Level'].default_value = 0.5


def tile(id, size=1.0, bump=0.006, metal=None, round=0.006, turn=False, **over):
    """A photographed tile `size` metres across, laid along the piece's own uv (metres)."""
    w = {**WEATHER, **over}; key = ('tile', id, size, bump, metal, round, turn, tuple(sorted((k, str(v)) for k, v in w.items())))
    if key in _mat:
        return _mat[key]
    mat = bpy.data.materials.new(id); mat.use_nodes = True; n = N(mat)
    tc = n.new('ShaderNodeUVMap', uv_map='UVMap'); mp = n.new('ShaderNodeMapping'); n.put(mp.inputs[0], tc.outputs[0]); mp.inputs['Scale'].default_value = [1 / size] * 3
    if turn:
        mp.inputs['Rotation'].default_value = (0, 0, math.pi / 2)
    def tex(name, data=True):
        path = os.path.join(PH, id, name + '.jpg')
        if not os.path.exists(path):
            return None
        x = n.new('ShaderNodeTexImage', image=image(path, data)); n.put(x.inputs[0], mp.outputs[0]); return x.outputs[0]
    m = tex('metal') if metal is None else metal; m = 0.0 if m is None else m
    normal = None
    if round:
        bev = n.new('ShaderNodeBevel', samples=6); bev.inputs['Radius'].default_value = round; normal = bev.outputs[0]
    b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 1.0; b.inputs['Distance'].default_value = bump; n.put(b.inputs['Height'], tex('height')); n.put(b.inputs['Normal'], normal)
    _finish(mat, tex('color', False), tex('rough'), m, b.outputs[0], w, metal is None and m != 0.0 or bool(metal))
    _mat[key] = mat; return mat


def plain(color, rough=0.5, metal=0.0, grain=0.002, **over):
    """Paint, rubber, rope, glass: a flat colour that still takes the weather."""
    w = {**WEATHER, **over}; key = ('plain', color, rough, metal, grain, tuple(sorted((k, str(v)) for k, v in w.items())))
    if key in _mat:
        return _mat[key]
    mat = bpy.data.materials.new('plain'); mat.use_nodes = True; n = N(mat); g = n.noise(n.new('ShaderNodeNewGeometry').outputs['Position'], 60.0)
    b = n.new('ShaderNodeBump'); b.inputs['Distance'].default_value = grain; n.put(b.inputs['Height'], g)
    c = n.mix(g, tuple(x * 0.7 for x in color), tuple(min(1, x * 1.3) for x in color))
    _finish(mat, c, n.math('ADD', rough - 0.08, n.math('MULTIPLY', g, 0.16)), metal, b.outputs[0], w, metal > 0.5)
    _mat[key] = mat; return mat


def glow(color=(1.0, 0.52, 0.16), power=40.0):
    """What burns in a lamp. It lights the body in the lamp's own bake (`forge.py`) and is dark in the other."""
    key = ('glow', color, power)
    if key not in _mat:
        mat = bpy.data.materials.new('glow'); mat.use_nodes = True; p = _principled(mat); p.inputs['Base Color'].default_value = (*(c * 0.5 for c in color), 1); p.inputs['Roughness'].default_value = 0.25
        p.inputs['Emission Color'].default_value = (*color, 1); p.inputs['Emission Strength'].default_value = power; mat['glow'] = power; _mat[key] = mat
    return _mat[key]


# ------------------------------------------------------------------ pieces

def _object(mesh, part, mats=None, smooth=True):
    ob = bpy.data.objects.new(part, mesh); bpy.context.scene.collection.objects.link(ob); ob['part'] = part
    if mats:
        mesh.materials.clear(); mesh.materials.append(mats)
    if smooth:
        mesh.shade_smooth()
    if not mesh.uv_layers:
        _box_uv(mesh)
    return ob


def _box_uv(me):
    """Lay the tile straight on from whichever side each face looks to, in metres."""
    lay = me.uv_layers.new(name='UVMap'); s = RNG.random() * 5
    for f in me.polygons:
        n = [abs(x) for x in f.normal]; ax = n.index(max(n)); a, b = ((1, 2), (0, 2), (0, 1))[ax]
        for l in f.loop_indices:
            p = me.vertices[me.loops[l].vertex_index].co; lay.data[l].uv = (p[a] + s, p[b] + s * 0.7)


def mesh(verts, faces, mat, part='body', uv=None, smooth=True, sharp=None, shut=True):
    me = bpy.data.meshes.new(part); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    if shut and _inside_out(np.array([tuple(v) for v in verts], dtype=float), faces):
        me.flip_normals()
    if uv is not None:
        lay = me.uv_layers.new(name='UVMap'); idx = np.empty(len(me.loops), dtype=np.int32); me.loops.foreach_get('vertex_index', idx)
        lay.data.foreach_set('uv', np.asarray(uv, dtype=np.float32)[idx].ravel())
    ob = _object(me, part, mat, smooth)
    if sharp:
        me.set_sharp_from_angle(angle=math.radians(sharp))
    return ob


def _inside_out(P, faces):
    """Whether a closed shape's faces look inward: the volume they enclose comes out negative."""
    c = P.mean(0); total = 0.0
    for f in faces:
        a = P[f[0]] - c
        for i in range(1, len(f) - 1):
            total += float(np.dot(a, np.cross(P[f[i]] - c, P[f[i + 1]] - c)))
    return total < 0


def place(ob, at=(0, 0, 0), turn=(0, 0, 0), size=1.0):
    """Stand a piece: size, then turn (degrees, XYZ), then move. The transform is baked into the mesh."""
    s = (size,) * 3 if not hasattr(size, '__len__') else size
    m = Matrix.Translation(V(at)) @ _euler(turn) @ Matrix.Diagonal((*s, 1))
    ob.matrix_world = m @ ob.matrix_world; return ob


def _euler(turn):
    from mathutils import Euler
    return Euler([math.radians(a) for a in turn], 'XYZ').to_matrix().to_4x4()


def scan(id, part='body', at=(0, 0, 0), turn=(0, 0, 0), size=1.0, tris=6000, only=None, along=None, girth=1.0, keep=None, **over):
    """A photographed scan, its middle at the origin before it is placed. `along` bends its long side down a curve (points, first to last);
    `only` keeps the pieces whose names hold that text; `keep(p)` keeps the faces whose middle (metres, before placing) it says yes to."""
    key = (id, only)
    if key not in _scan:
        before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(PH, id, 'model.gltf')); new = [o for o in bpy.data.objects if o not in before]
        named = [o for o in new if o.type == 'MESH']; obs = [o for o in named if o.name == only] or [o for o in named if not only or only in o.name]
        assert obs, (id, only, [o.name for o in new])
        for o in obs:
            o.data = o.data.copy(); o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix()
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]
        if len(obs) > 1:
            bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active; o.data.uv_layers[0].name = 'UVMap'; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
        co = np.empty(len(o.data.vertices) * 3, dtype=np.float32); o.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); mid = (co.min(0) + co.max(0)) / 2; o.data.transform(Matrix.Translation(V(-mid)))
        me = o.data; me.use_fake_user = True
        for x in new:
            try:
                bpy.data.objects.remove(x)
            except ReferenceError:
                pass
        _scan[key] = me
    src = _scan[key]; me = src.copy(); ob = _object(me, part, smooth=False)
    if keep:
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep(f.calc_center_median())], context='FACES'); bm.to_mesh(me); bm.free()
    if len(me.polygons) > tris * 1.1:
        bpy.context.view_layer.objects.active = ob; mod = ob.modifiers.new('d', 'DECIMATE'); mod.ratio = tris / len(me.polygons); mod.use_collapse_triangulate = True
        dg = bpy.context.evaluated_depsgraph_get(); fresh = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); ob.data = fresh; me = fresh
    w = {**WEATHER, **over}
    for i, m in enumerate(list(me.materials)):
        me.materials[i] = _scan_mat(id, m, w)
    if along:
        _bend(me, along, girth)
        return ob
    return place(ob, at, turn, size)


def _scan_mat(id, src, w):
    key = ('scan', id, src.name, tuple(sorted((k, str(v)) for k, v in w.items())))
    if key in _mat:
        return _mat[key]
    mat = src.copy(); n = N(mat); p = _principled(mat); got = []; lay = n.new('ShaderNodeUVMap', uv_map='UVMap')
    for x in list(n.nodes):
        if x.type == 'TEX_IMAGE' and not x.inputs[0].links:
            n.put(x.inputs[0], lay.outputs[0])
        if x.type == 'NORMAL_MAP':
            x.uv_map = 'UVMap'
    for name in ('Base Color', 'Roughness', 'Metallic', 'Normal'):
        s = p.inputs[name]; got.append(s.links[0].from_socket if s.links else (tuple(s.default_value)[:3] if name == 'Base Color' else (s.default_value if name != 'Normal' else None)))
    for name in ('Alpha', 'Transmission Weight'):
        for l in list(p.inputs[name].links):
            mat.node_tree.links.remove(l)
    p.inputs['Alpha'].default_value = 1.0; p.inputs['Transmission Weight'].default_value = 0.0
    if isinstance(got[0], tuple):
        c = n.new('ShaderNodeRGB'); c.outputs[0].default_value = (*got[0], 1); got[0] = c.outputs[0]
    _finish(mat, *got, w, bool(p.inputs['Metallic'].links) or (not isinstance(got[2], bpy.types.NodeSocket) and got[2] > 0.5))
    mat.surface_render_method = 'DITHERED'; _mat[key] = mat; return mat


def curve(points, count=48):
    """A smooth line through the points (Catmull-Rom), evenly stepped: positions, tangents, and a frame that does not spin."""
    P = [V(p) for p in points]; P = [P[0] * 2 - P[1], *P, P[-1] * 2 - P[-2]]; out = []
    for i in range(1, len(P) - 2):
        for k in range(24):
            t = k / 24; a, b, c, d = P[i - 1], P[i], P[i + 1], P[i + 2]
            out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    out.append(P[-2]); L = [0.0]
    for a, b in zip(out, out[1:]):
        L.append(L[-1] + (b - a).length)
    want = np.linspace(0, L[-1], count); arr = np.array(out); pos = np.stack([np.interp(want, L, arr[:, d]) for d in range(3)], 1)
    tan = np.gradient(pos, axis=0); tan /= np.linalg.norm(tan, axis=1, keepdims=True); up = V((0, 0, 1)) if abs(tan[0][2]) < 0.9 else V((0, -1, 0)); side = V(tan[0]).cross(up).normalized(); S = []
    for t in tan:
        side = (side - V(t) * side.dot(V(t))).normalized(); S.append(np.array(side))
    S = np.array(S); return pos, tan, S, np.cross(S, tan), L[-1]


def _bend(me, points, girth):
    co = np.empty(len(me.vertices) * 3, dtype=np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); ext = co.max(0) - co.min(0); ax = int(np.argmax(ext)); o = [d for d in range(3) if d != ax]
    pos, tan, S, U, L = curve(points, 160); t = (co[:, ax] - co[:, ax].min()) / ext[ax]; k = L / ext[ax]
    # The scan is seldom straight: take its own spine out first.
    bins = np.clip((t * 24).astype(int), 0, 23); spine = np.array([[co[bins == b][:, d].mean() if (bins == b).any() else 0 for d in o] for b in range(24)]); c = (np.arange(24) + 0.5) / 24
    g = np.interp(t, np.linspace(0, 1, len(girth)), girth) if hasattr(girth, '__len__') else np.full(len(t), girth)
    x = (co[:, o[0]] - np.interp(t, c, spine[:, 0])) * g; y = (co[:, o[1]] - np.interp(t, c, spine[:, 1])) * g; s = np.linspace(0, 1, 160)
    at = lambda A: np.stack([np.interp(t, s, A[:, d]) for d in range(3)], 1)
    new = at(pos) + at(S) * x[:, None] + at(U) * y[:, None]; hand = -1 if ax == 1 else 1
    if hand < 0:
        new = at(pos) + at(S) * x[:, None] - at(U) * y[:, None]
    me.vertices.foreach_set('co', new.astype(np.float32).ravel()); me.update()
    tri = np.empty(len(me.loops), dtype=np.int32); me.loops.foreach_get('vertex_index', tri); tri = tri.reshape(-1, 3); q = new - new.mean(0); flipped = float(np.einsum('ij,ij->', q[tri[:, 0]], np.cross(q[tri[:, 1]], q[tri[:, 2]]))) < 0; was = float(np.einsum('ij,ij->', co[tri[:, 0]], np.cross(co[tri[:, 1]], co[tri[:, 2]]))) < 0
    if flipped and not was:
        me.flip_normals()


def tube(points, r, mat, part='body', sides=12, count=48, caps=True, wobble=0.0, ridge=0.0, seed=0):
    """A round bar down a curve; `r` a number or a list from first to last. `wobble` and `ridge` make it a root."""
    pos, tan, S, U, L = curve(points, count); R = np.interp(np.linspace(0, 1, count), np.linspace(0, 1, len(r)), r) if hasattr(r, '__len__') else np.full(count, r)
    verts, uv, faces = [], [], []
    for i in range(count):
        for j in range(sides + 1):
            a = 2 * math.pi * (j % sides) / sides; d = S[i] * math.cos(a) + U[i] * math.sin(a); k = R[i]
            if wobble or ridge:
                q = V((math.cos(a) * 1.3 + seed * 7.1, math.sin(a) * 1.3, i / count * L * 3)); k *= 1 + wobble * noise.noise(q) * 1.6 + ridge * (abs(noise.noise(V((math.cos(a) * 3.1 + seed, math.sin(a) * 3.1, i / count * L * 1.1)))) * 2 - 0.6)
            verts.append(pos[i] + d * k); uv.append((j / sides * 2 * math.pi * float(np.mean(R)) + seed * 0.37, i / (count - 1) * L + seed * 0.61))
    w = sides + 1
    for i in range(count - 1):
        for j in range(sides):
            a = i * w + j; faces.append((a, a + 1, a + w + 1, a + w))
    if caps:
        for i, back in ((0, True), (count - 1, False)):
            c = len(verts); verts.append(pos[i]); uv.append((0, 0)); ring = [i * w + j for j in range(sides + 1)]
            for j in range(sides):
                faces.append((c, ring[j + 1], ring[j]) if back else (c, ring[j], ring[j + 1]))
    return mesh(verts, faces, mat, part, uv, sharp=50)


def rope(points, r=0.012, part='body', mat=None, turns=None):
    """Three strands laid round one another."""
    pos, tan, S, U, L = curve(points, max(20, int(38 * _length(points)))); mat = mat or plain((0.20, 0.145, 0.085), 0.9, grain=0.004); out = []; turns = turns or L / (r * 9); n = len(pos)
    for s in range(3):
        pts = [pos[i] + (S[i] * math.cos(a) + U[i] * math.sin(a)) * r * 0.55 for i in range(n) for a in [2 * math.pi * (turns * i / (n - 1) + s / 3)]]
        out.append(_strand(pts, r * 0.62, mat, part))
    return out


def _length(points):
    return sum((V(a) - V(b)).length for a, b in zip(points, points[1:]))


def _strand(pts, r, mat, part, sides=5):
    P = np.array(pts); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); up = np.array([0.0, 0.0, 1.0]) if abs(T[0][2]) < 0.9 else np.array([0.0, 1.0, 0.0]); s = np.cross(T[0], up); verts, faces = [], []
    for p, t in zip(P, T):
        s = s - t * np.dot(s, t); s /= np.linalg.norm(s); u = np.cross(s, t)
        verts += [p + (s * math.cos(2 * math.pi * j / sides) + u * math.sin(2 * math.pi * j / sides)) * r for j in range(sides)]
    for i in range(len(P) - 1):
        for j in range(sides):
            a, b = i * sides + j, i * sides + (j + 1) % sides; faces.append((a, b, b + sides, a + sides))
    return mesh(verts, faces, mat, part)


def chain(points, link=0.05, mat=None, part='body'):
    pos, tan, S, U, L = curve(points, max(2, int(_length(points) / (link * 0.72)))); mat = mat or iron(); out = []
    for i in range(len(pos)):
        t, s, u = V(tan[i]), V(S[i]), V(U[i]); flat = s if i % 2 else u; ring = [pos[i] + np.array(t) * link * 0.5 * math.cos(a) + np.array(flat) * link * 0.3 * math.sin(a) for a in np.linspace(0, 2 * math.pi, 10)]
        out.append(_strand(ring, link * 0.11, mat, part, 5))
    return out


def lathe(profile, mat, part='body', at=(0, 0, 0), turn=(0, 0, 0), sides=32, size=1.0, wob=0.0):
    """A turned shape: (radius, height) pairs from the bottom up, about Z."""
    verts, faces, uv = [], [], []; n = len(profile)
    for i, (r, z) in enumerate(profile):
        for j in range(sides + 1):
            a = 2 * math.pi * (j % sides) / sides; k = 1 + wob * noise.noise(V((math.cos(a), math.sin(a), z * 2))); verts.append((r * k * math.cos(a), r * k * math.sin(a), z)); uv.append((j / sides * 2 * math.pi * max(p[0] for p in profile), i / n))
    w = sides + 1
    for i in range(n - 1):
        for j in range(sides):
            a = i * w + j; faces.append((a, a + 1, a + w + 1, a + w))
    return place(mesh(verts, faces, mat, part, uv, sharp=35), at, turn, size)


def box(size, mat, part='body', at=(0, 0, 0), turn=(0, 0, 0), cut=1, warp=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if cut > 1:
        bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=cut, use_grid_fill=True)
        for v in bm.verts:
            v.co += noise.noise_vector(v.co * 3 + V((at[0], at[1], at[2]))) * warp
    me = bpy.data.meshes.new(part); bm.to_mesh(me); bm.free(); ob = _object(me, part, mat); me.set_sharp_from_angle(angle=math.radians(40)); return place(ob, at, turn)


def beam(a, b, w, h, mat=None, part='body', roll=0.0, warp=0.012):
    """A sawn timber from a to b, grain along it, checked and warped as old timber is."""
    a, b = V(a), V(b); d = b - a; L = d.length; n = max(4, int(L / 0.12)); mat = mat or timber(); verts, faces, uv = [], [], []; s = RNG.random() * 9
    c = 0.12 * min(w, h); sec = [(-w / 2 + c, -h / 2), (w / 2 - c, -h / 2), (w / 2, -h / 2 + c), (w / 2, h / 2 - c), (w / 2 - c, h / 2), (-w / 2 + c, h / 2), (-w / 2, h / 2 - c), (-w / 2, -h / 2 + c)]; per = [0]
    for p, q in zip(sec, sec[1:] + sec[:1]):
        per.append(per[-1] + math.dist(p, q))
    for i in range(n + 1):
        z = L * i / n
        for j in range(9):
            x, y = sec[j % 8]; q = noise.noise_vector(V((x * 4 + s, y * 4, z * 1.7))) * warp; verts.append((x + q.x, y + q.y, z + (q.z if i in (0, n) else 0))); uv.append((z + s, per[j] + s * 1.7))
    for i in range(n):
        for j in range(8):
            k = i * 9 + j; faces.append((k, k + 1, k + 10, k + 9))
    faces.append(tuple(range(7, -1, -1))); faces.append(tuple(n * 9 + j for j in range(8)))
    ob = mesh(verts, faces, mat, part, uv, sharp=35); q = d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); ob.matrix_world = Matrix.Translation(a) @ q @ Matrix.Rotation(math.radians(roll), 4, 'Z'); return ob


def sheet(f, nu, nv, thick, mat, part='body', dent=0.0, seed=0, uvm=(1, 1)):
    """A plate: `f(u, v)` gives its middle surface for u, v in 0..1; it is given thickness and beaten a little."""
    P = np.array([[f(i / nu, j / nv) for i in range(nu + 1)] for j in range(nv + 1)], dtype=float); du = np.gradient(P, axis=1); dv = np.gradient(P, axis=0); no = np.cross(du, dv); no /= np.linalg.norm(no, axis=2, keepdims=True) + 1e-9
    if dent:
        for j in range(nv + 1):
            for i in range(nu + 1):
                q = V(P[j, i]) * 5 + V((seed * 3.7, 0, 0)); P[j, i] += no[j, i] * dent * (noise.noise(q) + 0.5 * noise.noise(q * 2.7))
    verts, uv, faces = [], [], []; w = nu + 1; Q = w * (nv + 1)
    for side in (0.5, -0.5):
        for j in range(nv + 1):
            for i in range(w):
                verts.append(P[j, i] + no[j, i] * thick * side); uv.append((i / nu * uvm[0] + seed * 0.31, j / nv * uvm[1] + seed * 0.17))
    for j in range(nv):
        for i in range(nu):
            a = j * w + i; faces += [(a, a + 1, a + w + 1, a + w), (Q + a, Q + a + w, Q + a + w + 1, Q + a + 1)]
    rim = [i for i in range(w)] + [j * w + nu for j in range(1, nv + 1)] + [nv * w + i for i in range(nu - 1, -1, -1)] + [j * w for j in range(nv - 1, 0, -1)]
    for a, b in zip(rim, rim[1:] + rim[:1]):
        faces.append((b, a, Q + a, Q + b))
    ob = mesh(verts, faces, mat, part, uv, sharp=40); ob['frame'] = 1; return ob, P, no


def rivets(spots, mat=None, part='body', r=0.016):
    """Dome heads at (place, out) pairs."""
    mat = mat or iron(); verts, faces = [], []
    for p, o in spots:
        o = V(o).normalized(); s = o.orthogonal().normalized(); t = o.cross(s); b = len(verts)
        for k, (q, h) in enumerate(((1.0, 0.0), (0.92, 0.35), (0.6, 0.62))):
            verts += [V(p) + (s * math.cos(a) + t * math.sin(a)) * r * q + o * r * h for a in [2 * math.pi * j / 8 for j in range(8)]]
        verts.append(V(p) + o * r * 0.72)
        for k in range(2):
            faces += [(b + k * 8 + j, b + k * 8 + (j + 1) % 8, b + k * 8 + 8 + (j + 1) % 8, b + k * 8 + 8 + j) for j in range(8)]
        faces += [(b + 16 + j, b + 16 + (j + 1) % 8, b + 24) for j in range(8)]
    return mesh(verts, faces, mat, part)


def bolt(at, out, mat=None, part='body', r=0.028):
    mat = mat or iron(); o = V(out).normalized(); q = o.to_track_quat('Z', 'Y').to_euler(); t = [math.degrees(a) for a in q]
    return [lathe([(0, 0), (r * 1.5, 0), (r * 1.5, r * 0.3), (r, r * 0.3)], mat, part, at, t, 20), lathe([(r, r * 0.3), (r, r * 1.05), (r * 0.86, r * 1.2), (0, r * 1.2)], mat, part, at, t, 6)]


def hoop(at, axis, r, mat=None, part='body', wide=0.05, thick=0.012, sides=36, oval=1.0):
    """An iron band round something."""
    mat = mat or iron(); t = [math.degrees(a) for a in V(axis).to_track_quat('Z', 'Y').to_euler()]; h = wide / 2
    return lathe([(r, -h), (r + thick, -h), (r + thick, h), (r, h), (r, -h)], mat, part, at, t, sides, (1, oval, 1))


def lantern(at, size=1.0, part='body', turn=(0, 0, 0), power=40.0):
    """The storm lantern scan with something burning in it."""
    scan('Lantern_01', part, at, turn, size, 4500, only='Lantern_01', keep=None, tar=0, drip=0)
    ob = lathe([(0, -0.035), (0.013, -0.026), (0.02, 0.0), (0.012, 0.028), (0, 0.05)], glow(power=power), part, (0, 0, 0), sides=16); place(ob, (0, 0, -0.035)); return place(ob, at, turn, size)


# ------------------------------------------------------------------ stock

iron = lambda **k: tile('metal_plate_02', 0.9, 0.003, metal=0.85, **{'tone': (0.62, 0.58, 0.55), **k})
rust = lambda **k: tile('rusty_metal_05', 1.1, 0.004, metal=0.35, **{'sat': 0.72, 'gain': 0.62, **k})
plateiron = lambda **k: tile('rusty_metal_04', 1.4, 0.004, metal=0.55, **{'sat': 0.7, 'gain': 0.62, **k})
timber = lambda **k: tile('brown_planks_09', 1.0, 0.010, metal=0.0, **{'gain': 0.42, 'sat': 0.8, **k})
bark = lambda **k: tile('bark_willow', 0.8, 0.022, metal=0.0, round=0, **{'gain': 0.8, **k})


def on(points, t):
    """Where a curve is, and which way it runs, `t` of the way along."""
    pos, tan, S, U, L = curve(points, 101); i = int(round(t * 100)); return V(pos[i]), V(tan[i])


def strings(spots, mat=None, part='body', r=0.012):
    """Tar running off an edge: a thread from each (place, length), fat at the drop."""
    mat = mat or plain((0.009, 0.0075, 0.0065), 0.16, dirt=0, grain=0.0)
    for p, L in spots:
        p = V(p); tube([p + V((0, 0, 0.03)), p - V((0, 0, L * 0.4)), p - V((0.004, 0, L * 0.85)), p - V((0.004, 0, L))], (r * 1.9, r * 0.8, r * 0.42, r * 0.35, r * 0.5, r * 1.15, r * 0.2), mat, part, 6, 14)
