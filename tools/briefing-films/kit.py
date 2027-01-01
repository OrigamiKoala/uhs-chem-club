"""kit.py: what every briefing film is made with. Runs inside Blender (see README.md).

Positions are the GAME's own: metres, [x, y, z] with y up, the same numbers as src/three/world-data/<world>.json, so a spot
read off a world file can be typed straight into a shot. `G()` turns one into Blender's z-up axes; everything here calls it
for you. Headings are the game's too: 0 looks along +z, 90 along +x.

A shot is a function `shot(k)` that dresses the set and returns `update(t)`, called for every frame with seconds from the
shot's start. A frame depends on t alone, so any frame can be rendered by itself and a stopped render can be resumed.
"""
import bpy, json, math, os, struct
import numpy as np
from mathutils import Vector, Matrix, Quaternion

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
TEX = os.path.join(ROOT, 'public', 'textures')
OWN = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pictures')    # what the films' props wear and the worlds no longer do
NPC = os.path.join(ROOT, 'public', 'models', 'npc')


def G(p): return Vector((p[0], -p[2], p[1]))
def lerp(a, b, u): return a + (b - a) * u
def clamp(u, a=0.0, b=1.0): return max(a, min(b, u))
def win(t, a, b): return clamp((t - a) / (b - a))
def ease(t, a, b): u = win(t, a, b); return u * u * (3 - 2 * u)
def mix3(a, b, u): return [lerp(x, y, u) for x, y in zip(a, b)]


def wob(t, seed=0):
    """Smooth wander in -1..1."""
    return (math.sin(t * 1.13 + seed * 12.9) + 0.6 * math.sin(t * 2.37 + seed * 78.2) + 0.35 * math.sin(t * 4.9 + seed * 37.7)) / 1.95


def rgb(h, k=1.0):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [k * (v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c]


CAMERAS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cameras.json')


def note_cameras(id, n, eyes):
    """Keep where a shot's camera stood, a couple of metres apart: the next export paints the world finest there (looks.js)."""
    every = json.load(open(CAMERAS)) if os.path.exists(CAMERAS) else {}
    kept = []
    for e in eyes:
        if not any(q[0] == e[0] and sum((a - b) ** 2 for a, b in zip(q[1:], e[1:])) < 4 for q in kept): kept.append(e)
    every.setdefault(id, {})[str(n)] = kept
    order = list(json.load(open(os.path.join(ROOT, 'src/ui/cutscene/films.json')))['films'])
    every = {i: dict(sorted(every[i].items())) for i in sorted(every, key=order.index)}
    with open(CAMERAS, 'w') as f: f.write('{\n' + ',\n'.join(f' {json.dumps(i)}: {json.dumps(v)}' for i, v in every.items()) + '\n}\n')


class Kit:
    def __init__(self, glb_dir, world=None, look=None):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.glb = glb_dir
        self.s = bpy.context.scene
        self.t_nodes = []       # (socket, speed): shader time, set every frame
        self.updates = []
        self.mats = {}
        self.key = world
        self.eye = None         # where the camera stands, in the game's metres
        self.data = {}
        self._engine()
        if world:
            self.data = json.load(open(os.path.join(ROOT, 'src/three/world-data', world + '.json')))
            self.meta = json.load(open(os.path.join(glb_dir, world + '.json')))
            self.world_objs = self.load(world)
            self._paint()
            self._dress(look or {})

    # ---------------------------------------------------------------- render settings
    def _engine(self):
        s = self.s
        s.render.engine = 'BLENDER_EEVEE'
        e = s.eevee
        e.taa_render_samples = 16
        e.use_raytracing = True
        e.ray_tracing_options.resolution_scale = '1'
        e.use_shadows = True
        # Grain on lit ground is the soft shadow of a big lamp, sampled too thinly. Four rays a sample clear it for a fraction of
        # what more samples cost, and the coarser shadow map pays for them.
        e.shadow_ray_count = 4
        e.shadow_resolution_scale = 0.5
        # With the usual 6 steps, light slips through thin walls and lands as speckle on the floor behind them. 16 stop it for 5% more time.
        e.shadow_step_count = 16
        e.volumetric_tile_size = '16'
        e.volumetric_samples = 48
        e.volumetric_start = 0.3
        e.volumetric_end = 160
        e.use_volumetric_shadows = True
        s.render.resolution_x, s.render.resolution_y = 1280, 720
        s.render.image_settings.file_format = 'JPEG'
        s.render.image_settings.quality = 94
        s.view_settings.view_transform = 'AgX'
        s.view_settings.look = 'AgX - Medium High Contrast'
        c = bpy.data.cameras.new('cam')
        c.clip_start, c.clip_end = 0.05, 4000
        c.sensor_width = 36
        self.cam = bpy.data.objects.new('cam', c)
        s.collection.objects.link(self.cam)
        s.camera = self.cam

    def exposure(self, ev): self.s.view_settings.exposure = ev

    def fine(self, end=30, tile='8', samples=96):
        """Sample haze finely out to `end` metres: a thin jet or a breath is missed otherwise. Haze stops at `end`, so keep it for close shots."""
        e = self.s.eevee; e.volumetric_tile_size = tile; e.volumetric_samples = samples; e.volumetric_end = end

    # ---------------------------------------------------------------- the set
    def load(self, name):
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(self.glb, name + '.glb'))
        return [o for o in bpy.data.objects if o not in before]

    def craft(self, which='LANDER'):
        """The game's own lander ('LANDER') or freighter ('AVALON') on one empty. Move it with `place`."""
        e = bpy.data.objects.new(which, None)
        self.s.collection.objects.link(e)
        for o in self.load('craft'):
            if o.name.startswith(which):
                o.parent = e
                if o.type == 'MESH':
                    for m in o.data.materials: self._weather(m, {'dirt': 0.6, 'own': True})
            else:
                bpy.data.objects.remove(o)
        return e

    def place(self, o, p, yaw=0, pitch=0, roll=0, scale=None):
        o.location = G(p)
        o.rotation_mode = 'XYZ'
        o.rotation_euler = (math.radians(pitch), math.radians(roll), math.radians(yaw))
        if scale is not None: o.scale = (scale,) * 3 if not hasattr(scale, '__len__') else (scale[0], scale[2], scale[1])
        return o

    def hide(self, *names):
        for o in self.world_objs:
            if any(n in o.name for n in names): o.hide_render = o.hide_viewport = True

    def calm(self, *names, rough=0.6, relief=0.0):
        """Take the glitter off a surface in this shot: no shinier than `rough`, and only `relief` of its bumps. For wet gravel,
        thin sunlit rails and the like, whose glints are smaller than a pixel and twinkle as grain."""
        hit = [m for m in bpy.data.materials if m.node_tree and any(m.name == n or m.name.startswith(n + '~') for n in names)]
        if not hit: raise KeyError(f'calm: no material called {names}')
        for m in hit:
            N, L, b = m.node_tree.nodes, m.node_tree.links, self._bsdf(m)
            r = b.inputs['Roughness']
            if r.is_linked:
                n = N.new('ShaderNodeMath'); n.operation = 'MAXIMUM'; n.inputs[1].default_value = rough
                L.new(r.links[0].from_socket, n.inputs[0]); L.new(n.outputs[0], r)
            else: r.default_value = max(r.default_value, rough)
            if not relief:
                for l in list(b.inputs['Normal'].links): L.remove(l)
                continue
            for q in [q for q in N if q.type in ('BUMP', 'NORMAL_MAP')]:
                i = q.inputs['Strength']
                if i.is_linked:
                    n = N.new('ShaderNodeMath'); n.operation = 'MULTIPLY'; n.inputs[1].default_value = relief
                    L.new(i.links[0].from_socket, n.inputs[0]); L.new(n.outputs[0], i)
                else: i.default_value *= relief

    def solid(self, *names, reach=24):
        """Make a see-through painted surface (looks.js) opaque in this shot. Blender draws see-through as random dots, which on a wide pond seen
        from above is grain. The black between the pieces of its colour picture is filled from beside it too: a hair-thin triangle caught it as a scratch."""
        hit = [m for m in bpy.data.materials if m.node_tree and any(m.name == n or m.name.startswith(n + '~') for n in names)]
        if not hit: raise KeyError(f'solid: no material called {names}')
        for m in hit:
            a = self._bsdf(m).inputs['Alpha']
            for l in list(a.links): m.node_tree.links.remove(l)
            a.default_value = 1
            for i in [n.image for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and '_col' in n.image.name]:
                w, h = i.size; px = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(px); px = px.reshape(h, w, 4); todo = px[..., :3].max(axis=2) < 0.12
                for q in range(reach):
                    if not todo.any(): break
                    for ax, d in ((0, 1), (1, 1), (0, -1), (1, -1)):
                        take = todo & ~np.roll(todo, d, ax); px[take] = np.roll(px, d, ax)[take]; todo &= ~take
                i.pixels.foreach_set(px.ravel()); i.update()

    def wear(self, name, picture, tone=1.0, glow=0.0, cut=0.4):
        """Give a cut-out plant back the photograph the game has already let go of. `picture` is a path under public/. Returns the material."""
        hit = [m for o in self.world_objs if o.type == 'MESH' and name in o.name for m in o.data.materials if m]
        if not hit: raise KeyError(f'wear: nothing called {name}')
        m = self._leaf(name, picture, tone, glow, cut, flip=True)      # (a .glb counts its pictures from the top)
        for o in self.world_objs:
            if o.type == 'MESH' and name in o.name: o.data.materials[0] = m
        return m

    def _leaf(self, name, picture, tone=1.0, glow=0.0, cut=0.4, shade=None, flip=False):
        """A leaf cut out of its photograph: no gloss, and the sun comes some way through it (`glow`, 0..1)."""
        m = bpy.data.materials.new('leaf:' + name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.remove(self._bsdf(m))
        t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(ROOT, 'public', picture), check_existing=True); uv = N.new('ShaderNodeUVMap').outputs[0]
        if flip: q = N.new('ShaderNodeVectorMath'); q.operation = 'MULTIPLY_ADD'; L.new(uv, q.inputs[0]); q.inputs[1].default_value = (1, -1, 1); q.inputs[2].default_value = (0, 1, 0); uv = q.outputs[0]
        L.new(uv, t.inputs[0])
        g = N.new('ShaderNodeVectorMath'); g.operation = 'MULTIPLY'; L.new(t.outputs[0], g.inputs[0]); g.inputs[1].default_value = tone if hasattr(tone, '__len__') else (tone,) * 3; col = g.outputs[0]
        if shade:
            a = N.new('ShaderNodeVertexColor'); a.layer_name = shade; q = N.new('ShaderNodeVectorMath'); q.operation = 'MULTIPLY'; L.new(col, q.inputs[0]); L.new(a.outputs[0], q.inputs[1]); col = q.outputs[0]
        d = N.new('ShaderNodeBsdfDiffuse'); tl = N.new('ShaderNodeBsdfTranslucent'); mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = glow; L.new(d.outputs[0], mx.inputs[1]); L.new(tl.outputs[0], mx.inputs[2])
        for n in (d, tl): L.new(col, n.inputs['Color'])
        c = N.new('ShaderNodeMath'); c.operation = 'GREATER_THAN'; c.inputs[1].default_value = cut; L.new(t.outputs[1], c.inputs[0])
        tr = N.new('ShaderNodeBsdfTransparent'); o = N.new('ShaderNodeMixShader'); L.new(c.outputs[0], o.inputs[0]); L.new(tr.outputs[0], o.inputs[1]); L.new(mx.outputs[0], o.inputs[2]); L.new(o.outputs[0], N['Material Output'].inputs[0])
        return m

    def cards(self, eye, sun, picture, tone=1.0, glow=0.45, clear=0.0, skip=None):
        """The world's trees that are pictures turned to the eye (`cards` in its .json), turned to this shot's camera at `eye`. Each has a second sheet square
        to the sun (`sun`: its compass heading), which only the light sees: the shadow. `clear`: none nearer the camera than this. `skip(x, z)`: leave it out."""
        a = math.radians(sun); T = [c for c in self.meta['cards']['list'] if math.hypot(c[0] - eye[0], c[2] - eye[2]) > clear and not (skip and skip(c[0], c[2]))]
        for kind in ('tree-seen', 'tree-shade'):
            V, UV, NR, K = [], [], [], []
            for x, y, z, w, h, u0, v0, u1, v1, k in T:
                ox, oz = (eye[0] - x, eye[2] - z) if kind == 'tree-seen' else (math.sin(a), math.cos(a)); d = math.hypot(ox, oz) or 1; ox /= d; oz /= d; rx, rz = oz, -ox
                for cx, cy, u, v in ((-1, 0, u0, v0), (1, 0, u1, v0), (1, 1, u1, v1), (-1, 1, u0, v1)):
                    V.append((x + rx * w * cx, y + h * cy, z + rz * w * cx)); UV.append((u, v)); K.append((k, k * .98, k * .86, 1)); n = np.array((rx * cx * .8 + ox * .6, .5 + .7 * cy, rz * cx * .8 + oz * .6)); NR.append(n / np.linalg.norm(n))
            o = self.mesh(kind, V, [(i, i + 1, i + 2, i + 3) for i in range(0, len(V), 4)], tile_uv=False); me = o.data
            me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.array(UV, np.float32).ravel()); me.color_attributes.new('tone', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.array(K, np.float32).ravel())
            me.normals_split_custom_set_from_vertices([(n[0], -n[2], n[1]) for n in NR]); me.materials.append(self._leaf(kind, picture, tone, glow, 0.35, 'tone'))
            if kind == 'tree-seen': o.visible_shadow = False
            else: o.visible_camera = o.visible_glossy = o.visible_diffuse = o.visible_transmission = False

    def even_haze(self, amount=0.6):
        """Light the haze by a second sun that casts no shadow. In a wide fog the sun's own shadow can come and go from
        frame to frame, and the whole sky jumps in brightness with it."""
        for o in [o for o in self.s.collection.all_objects if o.type == 'LIGHT' and o.data.type == 'SUN']:
            h = o.copy(); h.data = o.data.copy(); self.s.collection.objects.link(h); o.data.volume_factor = 0
            h.data.volume_factor = amount; h.data.diffuse_factor = h.data.specular_factor = h.data.transmission_factor = 0; h.data.use_shadow = False

    def cut(self, x, z, r, y):
        """Remove whatever of the world stands above height y within r metres of (x, z), even part of a larger merged mesh."""
        self._carve(lambda w: (np.hypot(w[:, 0] - x, -w[:, 1] - z) < r) & (w[:, 2] > y))

    def cut_box(self, a, b):
        """The same inside the box between two corners [x, y, z]."""
        lo, hi = np.minimum(a, b), np.maximum(a, b)
        self._carve(lambda w: (w[:, 0] > lo[0]) & (w[:, 0] < hi[0]) & (w[:, 2] > lo[1]) & (w[:, 2] < hi[1]) & (-w[:, 1] > lo[2]) & (-w[:, 1] < hi[2]))

    def _carve(self, inside):
        import bmesh
        bpy.context.view_layer.update()
        for o in self.world_objs:
            if o.type != 'MESH' or 'ground' in o.name: continue
            n = len(o.data.vertices); v = np.empty(n * 3); o.data.vertices.foreach_get('co', v); M = np.array(o.matrix_world); hit = inside(v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3])
            if not hit.any(): continue
            if o.data.users > 1: o.data = o.data.copy()
            b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.verts[i] for i in np.nonzero(hit)[0]], context='VERTS'); b.to_mesh(o.data); b.free()

    def _paint(self):
        """Put the world's own paint on (what looks.js wrote beside the .glb): the two photographs of each skin at their size, and the surfaces the game's shaders painted."""
        looks = json.load(open(os.path.join(self.glb, self.key + '.looks.json')))
        ROOTP = os.path.join(ROOT, 'public')
        def image(path, data):
            i = bpy.data.images.load(path, check_existing=True); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return i
        for m in bpy.data.materials:
            k = looks.get(m.name)
            b = k and self._bsdf(m)
            if not b: continue
            N, L = m.node_tree.nodes, m.node_tree.links
            def new(t, **kw):
                n = N.new(t); [setattr(n, a, v) for a, v in kw.items()]; return n
            def put(sock, v):
                if isinstance(v, (int, float)): sock.default_value = v
                elif isinstance(v, (tuple, list)): sock.default_value = tuple(v) + (1,) * (len(sock.default_value) - len(v))
                else: L.new(v, sock)
            def M(op, *v):
                n = new('ShaderNodeMath', operation=op); [put(n.inputs[i], x) for i, x in enumerate(v)]; return n.outputs[0]
            def V(op, *v):
                n = new('ShaderNodeVectorMath', operation=op); [put(n.inputs[i], x) for i, x in enumerate(v)]; return n.outputs[0]
            def xyz(x=0.0, y=0.0, z=0.0):
                n = new('ShaderNodeCombineXYZ'); [put(n.inputs[i], v) for i, v in enumerate((x, y, z))]; return n.outputs[0]
            def split(v): n = new('ShaderNodeSeparateXYZ'); L.new(v, n.inputs[0]); return n.outputs
            def pick(f, a, c):
                n = new('ShaderNodeMix', data_type='VECTOR'); put(n.inputs[0], f); put(n.inputs[4], a); put(n.inputs[5], c); return n.outputs[1]
            def tex(path, at, data=False):
                n = new('ShaderNodeTexImage'); n.image = image(path, data); L.new(at, n.inputs[0]); return n.outputs[0]
            def noise(x, y, k):
                n = new('ShaderNodeTexNoise'); n.inputs['Detail'].default_value = 0; n.inputs['Scale'].default_value = k; L.new(xyz(x, y), n.inputs['Vector']); return n.outputs[0]
            def ramp(v, lo, hi, a=0.0, c=1.0):
                n = new('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); [put(n.inputs[i], x) for i, x in enumerate((v, lo, hi, a, c))]; return n.outputs[0]
            uv = new('ShaderNodeUVMap').outputs[0]
            if 'painted' in k:
                f = os.path.join(self.glb, k['painted'])
                put(b.inputs['Base Color'], tex(f + '_col.jpg', uv))
                o = split(tex(f + '_orm.jpg', uv, True)); put(b.inputs['Roughness'], o[1]); put(b.inputs['Metallic'], o[2])
                if k.get('clear'): put(b.inputs['Alpha'], o[0])
                n = new('ShaderNodeVectorMath', operation='MULTIPLY_ADD'); L.new(tex(f + '_nor.jpg', uv, True), n.inputs[0]); n.inputs[1].default_value = (2, 2, 2); n.inputs[2].default_value = (-1, -1, -1)
                put(b.inputs['Normal'], V('NORMALIZE', n.outputs[0]))
                continue
            tint = b.inputs['Base Color']; tint = tint.links[0].from_socket if tint.is_linked else list(tint.default_value)
            carried = k.get('carried') or k.get('skin', {}).get('carried')
            if k.get('tinted'):
                c = new('ShaderNodeVertexColor').outputs[0]
                if isinstance(tint, list): tint = V('MULTIPLY', c, tint[:3])
            if carried:
                r = new('ShaderNodeAttribute', attribute_name='_rm'); r = split(r.outputs['Vector'])
                if 'skin' not in k: put(b.inputs['Roughness'], r[0])
                put(b.inputs['Metallic'], r[1])
            if 'skin' not in k: put(b.inputs['Base Color'], tint); continue
            s = k['skin']; geo = new('ShaderNodeNewGeometry'); P = split(geo.outputs['Position']); X, Y, Z = P[0], P[2], M('MULTIPLY', P[1], -1.0)
            broad = noise(M('ADD', X, M('MULTIPLY', Y, 0.7)), M('SUBTRACT', Z, M('MULTIPLY', Y, 0.6)), 0.29)
            wide = noise(M('ADD', X, Y), M('SUBTRACT', Z, M('MULTIPLY', Y, 0.8)), 0.13)
            if s['box']:
                g = split(V('ABSOLUTE', geo.outputs['True Normal'])); up = M('GREATER_THAN', g[2], 0.7); side = M('MULTIPLY', M('GREATER_THAN', g[0], g[1]), M('SUBTRACT', 1.0, up))
                at = V('SCALE', pick(up, pick(side, xyz(X, Y), xyz(Z, Y)), xyz(X, Z))); at.node.inputs[3].default_value = 1 / s['metres']
            else:
                at = V('SCALE', uv); at.node.inputs[3].default_value = s['uvMetres'] / s['metres']
            def both(at_, c=s['c'], n=s['n']): return tex(ROOTP + c, at_), tex(ROOTP + n, at_, True) if n else None
            col, nor = both(at)
            if s['mixing'] > 0 or s.get('mend'):
                if s.get('mend'):
                    w = ramp(broad, 0.5, 0.58); at2 = at; col2, nor2 = both(at, s['mend']['c'], s['mend']['n'])
                else:
                    w = M('MULTIPLY', ramp(broad, 0.42, 0.62), s['mixing'])
                    # Courses (brick, boards) are read again a step along, not turned: they must stay level.
                    if s['box'] and not s.get('shift'):
                        q = split(at); at2 = xyz(M('ADD', M('MULTIPLY', M('ADD', M('MULTIPLY', q[0], 0.8), M('MULTIPLY', q[1], 0.6)), 0.47), 0.37), M('ADD', M('MULTIPLY', M('SUBTRACT', M('MULTIPLY', q[1], 0.8), M('MULTIPLY', q[0], 0.6)), 0.47), 0.11))
                    else: at2 = V('ADD', at, tuple(s.get('shift') or (0.5, 0.31)) + (0,))
                    col2, nor2 = both(at2)
                col = pick(w, col, col2); nor = nor and pick(w, nor, nor2)
            if s.get('soft') and s.get('mean') is not None: col = pick(s['soft'], col, rgb(s['mean'])[:3] if isinstance(s['mean'], str) else self._hex(s['mean']) if isinstance(s['mean'], (int, float)) else s['mean'])
            shade = M('ADD', 1.0, M('MULTIPLY', M('SUBTRACT', wide, 0.5), 1.7 * s['drift']))
            if s['streaks'] > 0:
                st = noise(M('MULTIPLY', M('ADD', X, Z), 2.3), M('ADD', M('MULTIPLY', Y, 0.13), M('MULTIPLY', M('SUBTRACT', X, Z), 0.9)), 1.0)
                shade = M('MULTIPLY', shade, M('SUBTRACT', 1.0, M('MULTIPLY', ramp(st, 0.5, 0.95), s['streaks'])))
            col = V('SCALE', col); put(col.node.inputs[3], shade)
            put(b.inputs['Base Color'], V('MULTIPLY', col, tint if not isinstance(tint, list) else tint[:3]))
            if s.get('glow'): e = b.inputs['Emission Color']; put(e, V('MULTIPLY', col, list(e.default_value)[:3]))
            if not nor: continue
            t = split(nor); n = M('MULTIPLY', M('ADD', M('MULTIPLY', t[2], s['rk']), s['rp']), b.inputs['Roughness'].default_value if not carried else r[0]); put(b.inputs['Roughness'], M('MINIMUM', M('MAXIMUM', n, 0.08), 1.0))
            tx, ty = (M('MULTIPLY', M('SUBTRACT', M('MULTIPLY', t[i], 2.0), 1.0), s['bump']) for i in (0, 1))
            if s['box']:
                # The slope runs along the picture's own two axes, as they lie in the world (Blender's y is the game's -z).
                lie = pick(up, pick(side, xyz(tx, 0.0, ty), xyz(0.0, M('MULTIPLY', tx, -1.0), ty)), xyz(tx, M('MULTIPLY', ty, -1.0), 0.0))
                put(b.inputs['Normal'], V('NORMALIZE', V('ADD', geo.outputs['Normal'], lie)))
            else:
                nm = new('ShaderNodeNormalMap'); L.new(xyz(t[0], t[1], 1.0), nm.inputs['Color']); nm.inputs['Strength'].default_value = min(2.0, s['bump']); put(b.inputs['Normal'], nm.outputs[0])

    @staticmethod
    def _hex(h):
        """A colour the game wrote as a number, in linear light."""
        return [(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in (((int(h) >> q) & 255) / 255 for q in (16, 8, 0))]

    def _dress(self, look):
        """The exported world, made ready to film: light-shaft and smoke cards go, every surface weathers."""
        for o in list(self.world_objs):
            if o.type != 'MESH': continue
            ms = [m for m in o.data.materials if m]
            if ms and all(self._is_card(m) for m in ms) and not look.get('keep_cards'):
                self.world_objs.remove(o)
                bpy.data.objects.remove(o)
                continue
            for m in ms: self._weather(m, look)

    @staticmethod
    def _bsdf(m):
        return next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m.node_tree else None

    def _is_card(self, m):
        b = self._bsdf(m)
        if not b: return False
        a = b.inputs['Alpha']
        return not a.is_linked and a.default_value < 0.75 and b.inputs['Metallic'].default_value < 0.2 and b.inputs['Roughness'].default_value > 0.3

    def _weather(self, m, look):
        """Break the clean surface: stains, uneven sheen, fine relief, and what lies on it (water, snow, dust).

        look: dirt 0..1, wet 0..1 (puddles and sheen on level faces), snow 0..1, dust (hex) + dust_amt, gain (albedo),
        own (the wear rides on the thing itself: for whatever moves, or the stains slide over it as it goes)."""
        if not m or m.get('wx') or not m.node_tree: return
        m['wx'] = 1
        b = self._bsdf(m)
        if not b: return
        N, L = m.node_tree.nodes, m.node_tree.links
        def new(t, **kw):
            n = N.new(t)
            for k, v in kw.items(): setattr(n, k, v)
            return n
        geo = new('ShaderNodeNewGeometry')
        where = new('ShaderNodeTexCoord').outputs['Object'] if look.get('own') else geo.outputs['Position']
        def noise(scale, detail=6, rough=0.6, stretch=None):
            mp = new('ShaderNodeMapping')
            mp.inputs['Scale'].default_value = stretch or (1, 1, 1)
            L.new(where, mp.inputs[0])
            n = new('ShaderNodeTexNoise')
            n.inputs['Scale'].default_value = scale
            n.inputs['Detail'].default_value = detail
            n.inputs['Roughness'].default_value = rough
            L.new(mp.outputs[0], n.inputs['Vector'])
            return n.outputs[0]
        def ramp(src, a, b2, lo=0.0, hi=1.0):
            r = new('ShaderNodeMapRange')
            r.interpolation_type = 'SMOOTHSTEP'
            for k, v in zip(('From Min', 'From Max', 'To Min', 'To Max'), (a, b2, lo, hi)): r.inputs[k].default_value = v
            L.new(src, r.inputs[0])
            return r.outputs[0]
        def math_(op, x, y):
            n = new('ShaderNodeMath', operation=op)
            for i, v in enumerate((x, y)):
                if isinstance(v, (int, float)): n.inputs[i].default_value = v
                else: L.new(v, n.inputs[i])
            return n.outputs[0]
        def mixc(f, a, c, blend='MIX'):
            n = new('ShaderNodeMix', data_type='RGBA', blend_type=blend)
            for sock, v in ((n.inputs[0], f), (n.inputs[6], a), (n.inputs[7], c)):
                if isinstance(v, (int, float)): sock.default_value = v
                elif isinstance(v, (list, tuple)): sock.default_value = (*v[:3], 1)
                else: L.new(v, sock)
            return n.outputs[2]
        def src(name):
            i = b.inputs[name]
            return i.links[0].from_socket if i.is_linked else i.default_value
        def put(name, v):
            i = b.inputs[name]
            for l in list(i.links): L.remove(l)
            if isinstance(v, (int, float)): i.default_value = v
            else: L.new(v, i)
        col = src('Base Color')
        if not hasattr(col, 'node'): col = list(col)[:3]
        rough = src('Roughness')
        polished = isinstance(rough, float) and rough < 0.15 and not b.inputs['Normal'].is_linked
        dirt = look.get('dirt', 0.7)
        # Anything finer than a pixel is drawn as grain that boils from frame to frame. `fit` says how much of it still shows at this
        # distance and slant (1 at about ten metres, square on); each halving takes away one step of detail, then the layer itself.
        slant = new('ShaderNodeVectorMath', operation='DOT_PRODUCT'); L.new(geo.outputs['Incoming'], slant.inputs[0]); L.new(geo.outputs['True Normal'], slant.inputs[1])
        fit = math_('DIVIDE', math_('MULTIPLY', math_('ABSOLUTE', slant.outputs['Value'], 0), 10.0), math_('MAXIMUM', new('ShaderNodeCameraData').outputs['View Distance'], 0.1))
        def fitted(scale, detail, rough, stretch=None):
            n, f = noise(scale, detail, rough, stretch), math_('MULTIPLY', fit, 38 / scale)
            L.new(math_('MINIMUM', math_('MAXIMUM', math_('LOGARITHM', f, 2.0), 0.0), float(detail)), n.node.inputs['Detail'])
            return n, math_('MINIMUM', f, 1.0)
        # Broad patches, then streaks run down the walls, then fine speckle.
        col = mixc(1.0, col, mixc(ramp(fitted(0.23, 8, 0.65)[0], 0.3, 0.7), [1 - 0.55 * dirt] * 3, [1.08] * 3), 'MULTIPLY')
        col = mixc(ramp(fitted(2.2, 5, 0.6, (1, 1, 0.07))[0], 0.5, 0.78, 0, 0.55 * dirt), col, [0.035, 0.026, 0.02])
        speck, shown = fitted(9.0, 4, 0.7)
        col = mixc(math_('MULTIPLY', ramp(speck, 0.56, 0.8, 0, 0.35 * dirt), shown), col, [0.05, 0.043, 0.036])
        if look.get('gain'): col = mixc(1.0, col, [look['gain']] * 3, 'MULTIPLY')
        rough = math_('MULTIPLY', rough, ramp(noise(1.7, 6, 0.7), 0.25, 0.75, 0.72, 1.12))
        sep = new('ShaderNodeSeparateXYZ')
        L.new(geo.outputs['Normal'], sep.inputs[0])
        up = sep.outputs[2]
        if look.get('dust'):
            f = math_('MULTIPLY', ramp(up, 0.35, 0.95), ramp(noise(0.8, 8, 0.7), 0.3, 0.62, 0, look.get('dust_amt', 0.6)))
            col = mixc(f, col, rgb(look['dust']))
            rough = math_('MAXIMUM', rough, math_('MULTIPLY', f, 0.95))
        relief, bare = 0.006, None
        if look.get('snow'):
            f = ramp(math_('ADD', math_('MULTIPLY', up, 1.0), math_('MULTIPLY', noise(1.1, 8, 0.65), 0.5)), 1.32 - 0.5 * look['snow'], 1.42 - 0.5 * look['snow'])
            col = mixc(f, col, [0.78, 0.82, 0.88])
            rough = mixv = math_('ADD', math_('MULTIPLY', rough, math_('SUBTRACT', 1.0, f)), math_('MULTIPLY', f, 0.62))
            # Lying snow buries what is under it: a deck's tread pattern showed through it as a weave.
            bare = math_('SUBTRACT', 1.0, f)
            if not b.inputs['Metallic'].is_linked and b.inputs['Metallic'].default_value > 0:
                put('Metallic', math_('MULTIPLY', b.inputs['Metallic'].default_value, math_('SUBTRACT', 1.0, f)))
        if look.get('wet'):
            w = look['wet']
            level = ramp(up, 0.86, 0.98)
            pud = math_('MULTIPLY', level, ramp(noise(0.33, 5, 0.55), 0.60 - 0.18 * w, 0.68 - 0.18 * w))
            damp = math_('MAXIMUM', pud, 0.55 * w)
            col = mixc(damp, col, mixc(1.0, col, [0.42, 0.42, 0.45], 'MULTIPLY'))
            rough = math_('MULTIPLY', rough, math_('SUBTRACT', 1.0, math_('MULTIPLY', damp, 0.45)))
            rough = math_('ADD', math_('MULTIPLY', rough, math_('SUBTRACT', 1.0, pud)), math_('MULTIPLY', pud, 0.03))
            # Standing water is flat: the relief under it goes.
            flat = math_('SUBTRACT', 1.0, pud)
        else: flat = None
        put('Base Color', col if not isinstance(col, list) else mixc(0.0, col, col))
        put('Roughness', rough)
        # Glass and polish stay flat: relief on them breaks one clean reflection into glitter.
        if polished: return
        bump = new('ShaderNodeBump')
        bump.inputs['Distance'].default_value = relief
        grain, shown = fitted(38, 6, 0.72)
        L.new(grain, bump.inputs['Height'])
        strong = math_('MULTIPLY', shown, 0.7)
        L.new(strong if flat is None else math_('MULTIPLY', flat, strong), bump.inputs['Strength'])
        n0 = b.inputs['Normal']
        if n0.is_linked:
            from_ = n0.links[0].from_socket
            if flat is not None and from_.node.type == 'NORMAL_MAP': L.new(flat, from_.node.inputs['Strength'])
            if bare is not None:
                # Under snow the ground's own bumps go, however many pictures they are mixed from: only the bare normal is left.
                n = new('ShaderNodeMix', data_type='VECTOR'); L.new(bare, n.inputs[0]); L.new(geo.outputs['Normal'], n.inputs[4]); L.new(from_, n.inputs[5]); from_ = n.outputs[1]
            L.new(from_, bump.inputs['Normal'])
        put('Normal', bump.outputs[0])

    # ---------------------------------------------------------------- materials for what a film adds
    def mat(self, name, color='#808080', rough=0.7, metal=0.0, pack=None, tile=2.0, emit=None, power=0.0, look=None, trans=0.0, tint=None):
        """A surface. `pack` is a photographed set, e.g. 'kettle/brick' (public/textures), laid at `tile` metres."""
        if name in self.mats: return self.mats[name]
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        N, L = m.node_tree.nodes, m.node_tree.links
        b = self._bsdf(m)
        b.inputs['Base Color'].default_value = (*rgb(color), 1)
        b.inputs['Roughness'].default_value = rough
        b.inputs['Metallic'].default_value = metal
        if trans:
            b.inputs['Transmission Weight'].default_value = trans
            m.use_raytrace_refraction = True
        if emit:
            b.inputs['Emission Color'].default_value = (*rgb(emit), 1)
            b.inputs['Emission Strength'].default_value = power
        if pack:
            uv = N.new('ShaderNodeUVMap')
            mp = N.new('ShaderNodeMapping')
            mp.inputs['Scale'].default_value = (1 / tile,) * 3
            L.new(uv.outputs[0], mp.inputs[0])
            def img(kind, data):
                f = next((q for q in (os.path.join(d, f'{pack}_{kind}.jpg') for d in (OWN, TEX)) if os.path.exists(q)), None)
                if not f:
                    # A surface without its picture is plain colour, and nobody is told: so say it, and stop.
                    if kind == 'diff': raise FileNotFoundError(f'no photograph {pack}_diff.jpg for the material "{name}"')
                    return None
                n = N.new('ShaderNodeTexImage')
                n.image = bpy.data.images.load(f, check_existing=True)
                if data: n.image.colorspace_settings.name = 'Non-Color'
                L.new(mp.outputs[0], n.inputs[0])
                return n
            d = img('diff', False)
            if d:
                if tint:
                    x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1
                    x.inputs[7].default_value = (*rgb(tint), 1); L.new(d.outputs[0], x.inputs[6]); L.new(x.outputs[2], b.inputs['Base Color'])
                else: L.new(d.outputs[0], b.inputs['Base Color'])
            a = img('arm', True)
            if a:
                sp = N.new('ShaderNodeSeparateColor')
                L.new(a.outputs[0], sp.inputs[0])
                L.new(sp.outputs[1], b.inputs['Roughness'])
            n = img('nor', True)
            if n:
                nm = N.new('ShaderNodeNormalMap')
                L.new(n.outputs[0], nm.inputs['Color'])
                L.new(nm.outputs[0], b.inputs['Normal'])
        if look is not None: self._weather(m, look)
        self.mats[name] = m
        return m

    # ---------------------------------------------------------------- shapes
    def mesh(self, name, verts, faces, mat=None, smooth=False, parent=None, tile_uv=True, bevel=0):
        """verts in game axes."""
        me = bpy.data.meshes.new(name)
        v = np.asarray(verts, dtype=float).reshape(-1, 3)
        me.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).tolist(), [], [list(f) for f in faces])
        o = bpy.data.objects.new(name, me)
        self.s.collection.objects.link(o)
        if bevel:
            import bmesh
            bm = bmesh.new(); bm.from_mesh(me)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES')
            bm.to_mesh(me); bm.free()
        if tile_uv: self.box_uv(me)
        if mat: me.materials.append(mat)
        if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        if parent: o.parent = parent
        return o

    @staticmethod
    def box_uv(me):
        """UVs in metres, each face from the side it looks out of."""
        n = len(me.loops)
        if not n: return
        uv = me.uv_layers.new(name='UVMap')
        co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        vi = np.empty(n, dtype=int); me.loops.foreach_get('vertex_index', vi)
        nr = np.empty(len(me.polygons) * 3); me.polygons.foreach_get('normal', nr); nr = np.abs(nr.reshape(-1, 3))
        tot = np.empty(len(me.polygons), dtype=int); me.polygons.foreach_get('loop_total', tot)
        ax = np.repeat(np.argmax(nr, 1), tot)
        p = co[vi]
        out = np.where((ax == 0)[:, None], p[:, [1, 2]], np.where((ax == 1)[:, None], p[:, [0, 2]], p[:, [0, 1]]))
        uv.data.foreach_set('uv', out.ravel())

    def box(self, p, size, mat, yaw=0, bevel=0.012, parent=None, pitch=0, roll=0):
        x, y, z = (v / 2 for v in size)
        v = [(sx * x, sy * y, sz * z) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
        f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        o = self.mesh('box', v, f, mat, bevel=min(bevel, min(size) * 0.3), parent=parent)
        return self.place(o, p, yaw, pitch, roll)

    def lathe(self, p, prof, mat, seg=40, yaw=0, pitch=0, roll=0, parent=None, smooth=True):
        """`prof`: [(radius, height), ...] turned about the upright axis."""
        v, f = [], []
        for r, y in prof:
            for i in range(seg):
                a = 2 * math.pi * i / seg
                v.append((max(r, 1e-4) * math.cos(a), y, max(r, 1e-4) * math.sin(a)))
        for j in range(len(prof) - 1):
            for i in range(seg):
                a, b = j * seg + i, j * seg + (i + 1) % seg
                f.append((a, a + seg, b + seg, b))
        o = self.mesh('lathe', v, f, mat, parent=parent)
        if smooth:
            o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
            o.data.set_sharp_from_angle(angle=math.radians(32))
        return self.place(o, p, yaw, pitch, roll)

    def cyl(self, p, r, h, mat, **kw): return self.lathe(p, [(0, 0), (r * 0.97, 0), (r, h * 0.01), (r, h * 0.99), (r * 0.97, h), (0, h)], mat, **kw)

    def drum(self, p, mat, r=0.29, h=0.88, **kw):
        pr = [(0, 0.02), (r * 0.94, 0.02), (r, 0), (r * 1.02, 0.02), (r, 0.05)]
        for y in (0.33, 0.62): pr += [(r, h * y - 0.03), (r * 1.045, h * y), (r, h * y + 0.03)]
        pr += [(r, h - 0.05), (r * 1.02, h - 0.02), (r, h), (r * 0.94, h - 0.02), (0, h - 0.02)]
        return self.lathe(p, pr, mat, **kw)

    def tube(self, pts, r, mat, seg=10, name='tube'):
        """A pipe or cable along points (game axes)."""
        cu = bpy.data.curves.new(name, 'CURVE')
        cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = max(1, seg // 4); cu.resolution_u = 6
        sp = cu.splines.new('NURBS' if len(pts) > 2 else 'POLY')
        sp.points.add(len(pts) - 1)
        for q, p in zip(sp.points, pts): q.co = (*G(p), 1)
        sp.use_endpoint_u = True; sp.order_u = min(4, len(pts))
        cu.materials.append(mat)
        o = bpy.data.objects.new(name, cu)
        self.s.collection.objects.link(o)
        return o

    def rock_mesh(self, seed=0, rough=0.35, sub=3, flat=0.75):
        import bmesh
        from mathutils import noise
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
        o = Vector((seed * 7.3, seed * 3.1, seed * 5.7))
        for v in bm.verts:
            d = v.co.normalized()
            h = noise.noise(d * 0.9 + o) * 0.9 + noise.noise(d * 2.3 + o) * 0.45 + abs(noise.noise(d * 5 + o)) * 0.2
            v.co = d * (1 + h * rough * 1.6)
            v.co.z *= flat
        me = bpy.data.meshes.new('rock'); bm.to_mesh(me); bm.free()
        self.box_uv(me)
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        me.set_sharp_from_angle(angle=math.radians(38))
        return me

    def _down(self, dg, x, z, top, only=None):
        """First solid thing below (x, top, z): haze boxes and flying specks are looked through."""
        o = Vector((x, -z, top))
        for _ in range(30):
            hit, loc, n, f, ob, m = self.s.ray_cast(dg, o, Vector((0, 0, -1)))
            if not hit: return None
            if not ob.hide_render and ob.visible_shadow and not ob.name.startswith('plume') and (only is None or only in ob.name): return loc.z
            o = loc - Vector((0, 0, 0.002))
        return None

    def ground_at(self, x, z, top=400, only=None):
        """Height of whatever stands at (x, z), looking down from `top`; only='ground' looks through all but objects so named."""
        dg = bpy.context.evaluated_depsgraph_get()
        y = self._down(dg, x, z, top, only)
        return 0.0 if y is None else y

    def scatter(self, center, radius, n, mat, size=(0.03, 0.16), seed=1, top=None, hole=0.0, rough=0.35, flat=0.75):
        """Stones, clods, salt lumps or scrap lying about: detail at the scale of a boot."""
        r = np.random.default_rng(seed)
        kinds = [self.rock_mesh(seed * 10 + i, rough, 2, flat) for i in range(5)]
        for me in kinds: me.materials.append(mat)
        bpy.context.view_layer.update()
        # Every height first, then the stones: a stone added between two casts would make Blender rebuild the scene each time.
        dg = bpy.context.evaluated_depsgraph_get(); up = center[1] + 3 if top is None else top; spots = []
        for i in range(n):
            a = r.random() * 6.283
            d = hole + (radius - hole) * math.sqrt(r.random())
            x, z = center[0] + d * math.cos(a), center[2] + d * math.sin(a)
            y = self._down(dg, x, z, up)
            if y is not None and abs(y - center[1]) < 3: spots.append((x, z, y))
        for i, (x, z, y) in enumerate(spots):
            k = size[0] + (size[1] - size[0]) * r.random() ** 3
            o = bpy.data.objects.new('stone', kinds[i % 5])
            o.location = (x, -z, y + k * 0.15)
            o.scale = (k, k * (0.7 + 0.5 * r.random()), k * (0.6 + 0.5 * r.random()))
            o.rotation_euler = (r.random() * 0.5, r.random() * 0.5, r.random() * 6.28)
            self.s.collection.objects.link(o)

    def water(self, p, size, color='#0b1412', rough=0.04, ripple=0.25, scale=1.6, speed=0.25, name='water'):
        """A sheet of still or stirred water at height p[1]."""
        x, z = size[0] / 2, size[1] / 2
        m = bpy.data.materials.new(name); m.use_nodes = True
        b = self._bsdf(m); N, L = m.node_tree.nodes, m.node_tree.links
        b.inputs['Base Color'].default_value = (*rgb(color), 1)
        b.inputs['Roughness'].default_value = rough
        b.inputs['Specular IOR Level'].default_value = 0.6
        geo = N.new('ShaderNodeNewGeometry')
        n = N.new('ShaderNodeTexNoise'); n.noise_dimensions = '4D'
        n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 5
        L.new(geo.outputs['Position'], n.inputs['Vector'])
        self.t_nodes.append((n.inputs['W'], speed))
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = ripple; bp.inputs['Distance'].default_value = 0.08
        L.new(n.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
        o = self.mesh(name, [(-x, 0, -z), (-x, 0, z), (x, 0, z), (x, 0, -z)], [(0, 1, 2, 3)], m)
        self.place(o, p)
        return o, m

    # ---------------------------------------------------------------- sky, sun and air
    def sky(self, sun=(120, 8), strength=0.12, sun_power=3.0, sun_color='#ffd9ad', clouds=0.5, cloud_color='#8d929b', night=False,
            horizon=None, zenith=None, stars=0.0, haze=1.0, sun_size=0.6, seed=0.0, cloud_scale=1.0):
        """sun = (compass heading in degrees, height in degrees). night: a painted gradient from `horizon` to `zenith`."""
        W = bpy.data.worlds.new('sky'); self.s.world = W; W.use_nodes = True
        N, L = W.node_tree.nodes, W.node_tree.links
        bg = N['Background']
        az, el = math.radians(sun[0]), math.radians(sun[1])
        d = G((math.sin(az) * math.cos(el), math.sin(el), math.cos(az) * math.cos(el)))
        tc = N.new('ShaderNodeTexCoord')
        sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sp.inputs[0])
        if night or horizon:
            r = N.new('ShaderNodeValToRGB')
            r.color_ramp.elements[0].color = (*rgb(horizon or '#1c2026'), 1)
            r.color_ramp.elements[1].color = (*rgb(zenith or '#07090d'), 1)
            r.color_ramp.elements[1].position = 0.45
            L.new(sp.outputs[2], r.inputs[0])
            col = r.outputs[0]
        else:
            sk = N.new('ShaderNodeTexSky')
            sk.sun_disc = False
            sk.sun_elevation = el
            sk.sun_rotation = math.atan2(d.x, d.y)
            for k, v in (('air_density', 1.0), ('dust_density', haze * 2), ('aerosol_density', haze * 2)):
                if hasattr(sk, k): setattr(sk, k, v)
            col = sk.outputs[0]
            m = N.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = 'MULTIPLY'; m.inputs[0].default_value = 1
            m.inputs[7].default_value = (strength,) * 3 + (1,)
            L.new(col, m.inputs[6]); col = m.outputs[2]
        if clouds:
            # A cloud deck: the view ray met with a flat ceiling, so the clouds shrink toward the horizon as real ones do.
            z = N.new('ShaderNodeMath'); z.operation = 'MAXIMUM'; z.inputs[1].default_value = 0.035; L.new(sp.outputs[2], z.inputs[0])
            dv = N.new('ShaderNodeVectorMath'); dv.operation = 'DIVIDE'
            cz = N.new('ShaderNodeCombineXYZ')
            for i in range(3): L.new(z.outputs[0], cz.inputs[i])
            L.new(tc.outputs['Generated'], dv.inputs[0]); L.new(cz.outputs[0], dv.inputs[1])
            n = N.new('ShaderNodeTexNoise'); n.noise_dimensions = '4D'
            n.inputs['Scale'].default_value = 0.55 * cloud_scale; n.inputs['Detail'].default_value = 12; n.inputs['Roughness'].default_value = 0.58
            n.inputs['Distortion'].default_value = 0.25; n.inputs['W'].default_value = seed
            L.new(dv.outputs[0], n.inputs['Vector']); self.t_nodes.append((n.inputs['W'], 0.006))
            r = N.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'
            r.inputs['From Min'].default_value = 0.62 - 0.35 * clouds; r.inputs['From Max'].default_value = 0.80 - 0.25 * clouds
            r.inputs['To Max'].default_value = 0.94
            L.new(n.outputs[0], r.inputs[0])
            # Thick cloud is darker underneath than its edges.
            c = N.new('ShaderNodeValToRGB')
            base = rgb(cloud_color)
            c.color_ramp.elements[0].color = (*[v * 1.25 for v in base], 1); c.color_ramp.elements[1].color = (*[v * 0.45 for v in base], 1)
            c.color_ramp.elements[0].position = 0.45; c.color_ramp.elements[1].position = 0.72
            L.new(n.outputs[0], c.inputs[0])
            m = N.new('ShaderNodeMix'); m.data_type = 'RGBA'
            L.new(r.outputs[0], m.inputs[0]); L.new(col, m.inputs[6]); L.new(c.outputs[0], m.inputs[7])
            col = m.outputs[2]
        if stars:
            v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 170; L.new(tc.outputs['Generated'], v.inputs['Vector'])
            r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = 0.06; r.inputs['From Max'].default_value = 0.0; r.inputs['To Max'].default_value = stars
            L.new(v.outputs['Distance'], r.inputs[0])
            m2 = N.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'
            pw = N.new('ShaderNodeSeparateColor'); L.new(v.outputs['Color'], pw.inputs[0])
            p3 = N.new('ShaderNodeMath'); p3.operation = 'POWER'; p3.inputs[1].default_value = 5; L.new(pw.outputs[0], p3.inputs[0])
            L.new(r.outputs[0], m2.inputs[0]); L.new(p3.outputs[0], m2.inputs[1])
            a = N.new('ShaderNodeMix'); a.data_type = 'RGBA'; a.blend_type = 'ADD'; a.inputs[0].default_value = 1
            cc = N.new('ShaderNodeCombineColor')
            for i in range(3): L.new(m2.outputs[0], cc.inputs[i])
            L.new(col, a.inputs[6]); L.new(cc.outputs[0], a.inputs[7]); col = a.outputs[2]
        L.new(col, bg.inputs[0])
        bg.inputs[1].default_value = 1.0
        if sun_power:
            l = bpy.data.lights.new('sun', 'SUN'); l.energy = sun_power; l.color = rgb(sun_color); l.angle = math.radians(sun_size)
            o = bpy.data.objects.new('sun', l); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); self.s.collection.objects.link(o)
            self.sun = o
        return W

    def photo_sky(self, picture, sun_u, bearing, strength=1.0, low=None):
        """The world's own sky, a photograph under public/ that holds the square root of a sixth of its light, turned so that its sun (at `sun_u` of the
        way round the picture) lies at compass heading `bearing`. Call it after `sky`, which sets the sun lamp. `low`: a colour under the horizon."""
        T = self.s.world.node_tree; N, L = T.nodes, T.links; bg = N['Background']
        def M(op, *v):
            n = N.new('ShaderNodeMath'); n.operation = op
            for i, x in enumerate(v):
                if isinstance(x, (int, float)): n.inputs[i].default_value = x
                else: L.new(x, n.inputs[i])
            return n.outputs[0]
        s = N.new('ShaderNodeSeparateXYZ'); L.new(N.new('ShaderNodeTexCoord').outputs['Generated'], s.inputs[0]); x, y, z = s.outputs; a = math.radians(bearing)
        u = M('ADD', M('DIVIDE', M('ARCTAN2', M('MULTIPLY', y, -1.0), x), 2 * math.pi), sun_u - math.atan2(math.cos(a), math.sin(a)) / (2 * math.pi) + 1)
        v = M('ADD', M('MULTIPLY', M('DIVIDE', M('ARCSINE', M('MINIMUM', M('MAXIMUM', z, 0.0), 1.0)), math.pi / 2), 0.996), 0.002)
        c = N.new('ShaderNodeCombineXYZ'); L.new(u, c.inputs[0]); L.new(v, c.inputs[1]); t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(ROOT, 'public', picture), check_existing=True); L.new(c.outputs[0], t.inputs[0])
        t.image.colorspace_settings.name = 'Non-Color'; q = N.new('ShaderNodeVectorMath'); q.operation = 'MULTIPLY'; L.new(t.outputs[0], q.inputs[0]); L.new(t.outputs[0], q.inputs[1]); col = q.outputs[0]
        if low:
            m = N.new('ShaderNodeMix'); m.data_type = 'RGBA'; L.new(M('GREATER_THAN', z, -0.002), m.inputs[0]); m.inputs[6].default_value = (*[v / 6 for v in rgb(low)], 1); L.new(col, m.inputs[7]); col = m.outputs[2]
        L.new(col, bg.inputs['Color']); bg.inputs['Strength'].default_value = 6 * strength

    def fog(self, density=0.006, color='#c8ccd2', center=(0, 0, 0), size=(400, 40, 400), aniso=0.35, patchy=0.0, fall=0.0, drift=0.15, emit=0.0):
        """Air you can see: haze, mist lying low (`fall`: metres over which it thins upward), drifting patches."""
        m = bpy.data.materials.new('fog'); m.use_nodes = True
        N, L = m.node_tree.nodes, m.node_tree.links
        N.remove(self._bsdf(m))
        v = N.new('ShaderNodeVolumePrincipled')
        v.inputs['Color'].default_value = (*rgb(color), 1); v.inputs['Anisotropy'].default_value = aniso
        v.inputs['Density'].default_value = density
        if emit: v.inputs['Emission Strength'].default_value = emit; v.inputs['Emission Color'].default_value = (*rgb(color), 1)
        L.new(v.outputs[0], N['Material Output'].inputs['Volume'])
        geo = N.new('ShaderNodeNewGeometry')
        cur = None
        if patchy:
            n = N.new('ShaderNodeTexNoise'); n.noise_dimensions = '4D'; n.inputs['Scale'].default_value = 0.07; n.inputs['Detail'].default_value = 3
            L.new(geo.outputs['Position'], n.inputs['Vector']); self.t_nodes.append((n.inputs['W'], drift))
            r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = 0.35; r.inputs['From Max'].default_value = 0.7
            r.inputs['To Min'].default_value = density * (1 - patchy); r.inputs['To Max'].default_value = density * (1 + patchy)
            L.new(n.outputs[0], r.inputs[0]); cur = r.outputs[0]
        if fall:
            sp = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sp.inputs[0])
            e = N.new('ShaderNodeMapRange'); e.interpolation_type = 'SMOOTHSTEP'
            e.inputs['From Min'].default_value = center[1] + fall; e.inputs['From Max'].default_value = center[1]
            L.new(sp.outputs[2], e.inputs[0])
            q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; L.new(e.outputs[0], q.inputs[0])
            if cur: L.new(cur, q.inputs[1])
            else: q.inputs[1].default_value = density
            cur = q.outputs[0]
        if cur: L.new(cur, v.inputs['Density'])
        o = self.box((center[0], center[1] + size[1] / 2 - 2, center[2]), size, m, bevel=0)
        o.visible_shadow = False
        return o

    def plume(self, p, r=0.8, h=6, density=0.8, color='#d8d8d8', rise=1.2, spread=1.8, lean=(0, 0), emit=None, power=0, churn=1.4, soft=0.45, amb=0.0):
        """Steam, smoke or flame rising from p: a column of churning vapour. Returns (object, set(amount)).

        amb: how bright the vapour is in its own shade (dense white steam scatters daylight all through itself, which this
        renderer doesn't work out; about 1 in full sun, 0.1 to 0.3 at night by a lamp, 0 for dark smoke)."""
        m = bpy.data.materials.new('plume'); m.use_nodes = True
        N, L = m.node_tree.nodes, m.node_tree.links
        N.remove(self._bsdf(m))
        v = N.new('ShaderNodeVolumePrincipled'); v.inputs['Color'].default_value = (*rgb(color), 1); v.inputs['Anisotropy'].default_value = 0.2
        L.new(v.outputs[0], N['Material Output'].inputs['Volume'])
        tc = N.new('ShaderNodeTexCoord')
        sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sp.inputs[0])
        def M(op, a, b=None):
            n = N.new('ShaderNodeMath'); n.operation = op
            for i, x in enumerate((a, b)):
                if x is None: continue
                if isinstance(x, (int, float)): n.inputs[i].default_value = x
                else: L.new(x, n.inputs[i])
            return n.outputs[0]
        u = M('DIVIDE', sp.outputs[2], h)
        time_ = N.new('ShaderNodeValue'); self.t_nodes.append((time_.outputs[0], 1.0))
        up = N.new('ShaderNodeCombineXYZ')
        L.new(M('SUBTRACT', sp.outputs[0], M('MULTIPLY', M('MULTIPLY', u, u), lean[0])), up.inputs[0])
        L.new(M('ADD', sp.outputs[1], M('MULTIPLY', M('MULTIPLY', u, u), lean[1])), up.inputs[1])
        L.new(M('SUBTRACT', sp.outputs[2], M('MULTIPLY', time_.outputs[0], rise)), up.inputs[2])
        n = N.new('ShaderNodeTexNoise'); n.noise_dimensions = '4D'; n.inputs['Scale'].default_value = churn / r; n.inputs['Detail'].default_value = 5
        n.inputs['Distortion'].default_value = 0.6
        L.new(up.outputs[0], n.inputs['Vector']); L.new(M('MULTIPLY', time_.outputs[0], 0.35), n.inputs['W'])
        flat = N.new('ShaderNodeCombineXYZ'); L.new(up.outputs[0].node.inputs[0].links[0].from_socket, flat.inputs[0]); L.new(up.outputs[0].node.inputs[1].links[0].from_socket, flat.inputs[1])
        ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L.new(flat.outputs[0], ln.inputs[0])
        wide = M('MULTIPLY', r, M('ADD', 0.45, M('MULTIPLY', u, spread)))
        edge = M('SUBTRACT', 1.0, M('DIVIDE', ln.outputs['Value'], wide))
        body = M('SUBTRACT', M('ADD', M('MULTIPLY', edge, 0.9), n.outputs[0]), 0.5 + soft * 0.5)
        fade = M('MULTIPLY', M('MINIMUM', M('MULTIPLY', u, 14.0), 1.0), M('MAXIMUM', M('SUBTRACT', 1.0, u), 0.0))
        amt = N.new('ShaderNodeValue'); amt.outputs[0].default_value = 1.0
        dens = M('MULTIPLY', M('MULTIPLY', M('MAXIMUM', body, 0.0), fade), M('MULTIPLY', amt.outputs[0], density * 4))
        L.new(dens, v.inputs['Density'])
        if emit:
            v.inputs['Emission Color'].default_value = (*rgb(emit), 1)
            L.new(M('MULTIPLY', dens, power), v.inputs['Emission Strength'])
        elif amb:
            v.inputs['Emission Color'].default_value = (*rgb(color), 1)
            L.new(M('MULTIPLY', dens, amb), v.inputs['Emission Strength'])
        big = r * (0.6 + spread) * 2
        x, z = big / 2 + abs(lean[0]), big / 2 + abs(lean[1])
        vs = [(sx * x, y, sz * z) for sx in (-1, 1) for y in (0, h) for sz in (-1, 1)]
        o = self.mesh('plume', vs, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, tile_uv=False)
        o.location = G(p)
        def set_(a): amt.outputs[0].default_value = a
        return o, set_

    # ---------------------------------------------------------------- lamps
    def clear(self, x, z, r):
        """Take away the loose props (a parked vehicle, crates) that stand wholly within r metres of (x, z)."""
        bpy.context.view_layer.update()
        for o in self.world_objs:
            if o.type != 'MESH': continue
            c = [o.matrix_world @ Vector(b) for b in o.bound_box]
            if all(math.hypot(b.x - x, -b.y - z) < r for b in c): o.hide_render = o.hide_viewport = True

    def lamp(self, p, power=200, color='#ffb46b', size=0.08, parent=None):
        l = bpy.data.lights.new('lamp', 'POINT'); l.energy = power; l.color = rgb(color); l.shadow_soft_size = size
        o = bpy.data.objects.new('lamp', l); o.location = G(p); self.s.collection.objects.link(o)
        if parent: o.parent = parent
        return o

    def spot(self, p, to, power=2000, angle=30, color='#fff0d8', size=0.1, blend=0.35, parent=None):
        l = bpy.data.lights.new('spot', 'SPOT'); l.energy = power; l.color = rgb(color); l.spot_size = math.radians(angle); l.spot_blend = blend; l.shadow_soft_size = size
        o = bpy.data.objects.new('spot', l); self.s.collection.objects.link(o)
        self.aim(o, p, to)
        if parent: o.parent = parent
        return o

    def area(self, p, to, power=200, size=(1, 1), color='#ffffff'):
        l = bpy.data.lights.new('area', 'AREA'); l.energy = power; l.color = rgb(color); l.shape = 'RECTANGLE'; l.size, l.size_y = size
        o = bpy.data.objects.new('area', l); self.s.collection.objects.link(o); self.aim(o, p, to)
        return o

    def aim(self, o, p, to):
        a, b = G(p), G(to)
        o.location = a; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (b - a).to_track_quat('-Z', 'Y')

    def world_lamps(self, power=120, color='#ffb46b', near=None, reach=60, y=None, limit=10):
        """Light the world's own lamp posts (those near the shot; a lamp costs time)."""
        L = [m for m in self.data.get('landmarks', []) if m['asset'] in ('lamp-post', 'lantern-post')]
        if near: L = sorted((m for m in L if math.dist((m['pos'][0], m['pos'][2]), (near[0], near[2])) < reach), key=lambda m: math.dist((m['pos'][0], m['pos'][2]), (near[0], near[2])))
        return [self.lamp((m['pos'][0], m['pos'][1] + (y or 4.1), m['pos'][2]), power, color) for m in L[:limit]]

    # ---------------------------------------------------------------- the lens
    def shoot(self, p, to, lens=35, focus=None, fstop=2.8, hand=0.0, t=0.0, roll=0.0):
        """Put the camera at p looking at `to`. focus: metres, or a point. hand: how much the operator sways (metres)."""
        c = self.cam.data
        p = [p[0] + hand * wob(t, 1), p[1] + hand * 0.8 * wob(t * 1.1, 2), p[2] + hand * wob(t * 0.9, 3)]
        to = [to[0] + hand * 0.9 * wob(t * 0.8, 4), to[1] + hand * 0.8 * wob(t, 5), to[2] + hand * 0.9 * wob(t * 0.9, 6)]
        self.eye = p
        self.aim(self.cam, p, to)
        if roll: self.cam.rotation_quaternion = self.cam.rotation_quaternion @ Quaternion((0, 0, 1), math.radians(roll))
        c.lens = lens
        c.dof.use_dof = focus is not None
        if focus is not None:
            c.dof.focus_distance = focus if isinstance(focus, (int, float)) else math.dist(p, focus)
            c.dof.aperture_fstop = fstop

    # ---------------------------------------------------------------- things that fly
    def bits(self, n, fn, mat, name='bits'):
        """Specks redrawn every frame: `fn(t) -> (points Nx3, streaks Nx3, widths N)` in game axes. Sparks, snow, ash, rain."""
        me = bpy.data.meshes.new(name)
        me.vertices.add(n * 4); me.loops.add(n * 4); me.polygons.add(n)
        me.loops.foreach_set('vertex_index', np.arange(n * 4))
        me.polygons.foreach_set('loop_start', np.arange(0, n * 4, 4))
        me.update(calc_edges=True)
        me.materials.append(mat)
        o = bpy.data.objects.new(name, me); o.visible_shadow = False
        self.s.collection.objects.link(o)
        def up(t):
            p, d, w = fn(t)
            ax = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1)
            p, d = ax(np.asarray(p, float)), ax(np.asarray(d, float))
            view = p - np.array(self.cam.location)
            side = np.cross(d, view); side /= np.maximum(1e-9, np.linalg.norm(side, axis=1))[:, None]
            s = side * np.asarray(w)[:, None] / 2
            v = np.stack([p - s, p + s, p + d + s, p + d - s], 1).reshape(-1, 3)
            me.vertices.foreach_set('co', v.ravel()); me.update()
        self.updates.append(up)
        return o

    def falling(self, kind='snow', n=3000, box=((-15, 0, -15), (15, 10, 15)), wind=(0.6, 0.2), speed=1.0, size=0.012, color='#eef2f6', seed=5, glow=0.0):
        """Snow, ash, dust or rain through a box that wraps, so it never runs out."""
        r = np.random.default_rng(seed)
        lo, hi = np.array(box[0], float), np.array(box[1], float)
        p0 = r.random((n, 3)); ph = r.random((n, 2)) * 6.28; sp = 0.7 + 0.6 * r.random(n); wd = size * (0.5 + r.random(n))
        m = self.mat('bits_' + kind + str(seed), color, 0.9, emit=color if glow else None, power=glow)
        fall = {'snow': 1.1, 'ash': 0.5, 'rain': 9.0, 'dust': 0.05, 'ember': -0.9}[kind] * speed
        def fn(t):
            v = np.stack([np.full(n, wind[0]), -fall * sp, np.full(n, wind[1])], 1)
            p = lo + np.mod(p0 * (hi - lo) + v * t, hi - lo)
            if kind != 'rain':
                p[:, 0] += 0.25 * np.sin(t * 0.9 * sp + ph[:, 0]); p[:, 2] += 0.25 * np.cos(t * 0.7 * sp + ph[:, 1])
            # Nothing right against the glass, where a flake would be a smear across the picture.
            c = self.cam.location
            near = np.linalg.norm(p - np.array([c.x, c.z, -c.y]), axis=1) < (3.0 if kind == 'rain' else 0.9)
            d = v * (0.035 if kind == 'rain' else 0.0) + (0 if kind == 'rain' else np.stack([wd, wd * 0.3, wd * 0], 1))
            return p, d, np.where(near, 0, wd * (0.25 if kind == 'rain' else 1))
        return self.bits(n, fn, m, kind)

    def sparks(self, src, n=200, vel=(0, 3, 0), spread=2.0, life=0.9, color='#ffb050', power=60, size=0.012, start=-10, stop=1e9, seed=3, floor=None, g=9.8):
        """A shower of sparks from src (a point, or a function of the time each spark leaves)."""
        r = np.random.default_rng(seed)
        off = r.random(n) * life; dv = r.normal(size=(n, 3)) * spread; lf = life * (0.5 + 0.5 * r.random(n))
        m = self.mat(f'spark{seed}{color}', '#000000', 1, emit=color, power=power)
        def fn(t):
            k = np.floor((t - off) / life); born = off + k * life; age = t - born
            v = np.array(vel, float) + dv * (0.75 + 0.25 * np.sin(k * 7.7 + off * 50))[:, None]
            if callable(src): p = np.array([src(b) for b in born], float)
            else: p = np.tile(np.array(src, float), (n, 1))
            pos = p + v * age[:, None]; pos[:, 1] -= 0.5 * g * age ** 2
            now = v.copy(); now[:, 1] -= g * age
            on = (born >= start) & (born <= stop) & (age < lf) & (age >= 0)
            if floor is not None: on &= pos[:, 1] > floor
            return pos, now * 0.022, np.where(on, size * (1 - age / life * 0.7), 0)
        return self.bits(n, fn, m, 'sparks')

    # ---------------------------------------------------------------- people
    def person(self, model, cloak=False, lamp=None, tint=None): return Person(self, model, cloak, lamp, tint)

    def frame(self, t, fn):
        for sock, sp in self.t_nodes: sock.default_value = 20 + t * sp
        fn(t)
        for u in self.updates: u(t)


# -------------------------------------------------------------------- glTF by hand, for people
class Glb:
    TYPES = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
    KIND = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
    cache = {}

    def __init__(self, path):
        b = open(path, 'rb').read()
        n = struct.unpack('<I', b[12:16])[0]
        self.j = json.loads(b[20:20 + n]); self.bin = b[28 + n:]

    @classmethod
    def get(cls, path):
        if path not in cls.cache: cls.cache[path] = cls(path)
        return cls.cache[path]

    def acc(self, i):
        a = self.j['accessors'][i]; v = self.j['bufferViews'][a['bufferView']]
        k, c = self.KIND[a['componentType']], self.TYPES[a['type']]
        off = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride')
        size = np.dtype(k).itemsize * c
        if st and st != size:
            raw = np.frombuffer(self.bin, np.uint8, st * (a['count'] - 1) + size, off)
            out = np.stack([np.frombuffer(raw[q * st:q * st + size].tobytes(), k) for q in range(a['count'])])
        else: out = np.frombuffer(self.bin, k, a['count'] * c, off).reshape(a['count'], c)
        if a.get('normalized'): out = out.astype(np.float32) / np.iinfo(k).max
        return out


def quat_mul(a, b):
    ax, ay, az, aw = a; bx, by, bz, bw = b
    return np.array([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz])


def quat_mat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def axis_q(axis, deg):
    a = math.radians(deg) / 2; s = math.sin(a)
    return np.array([axis[0] * s, axis[1] * s, axis[2] * s, math.cos(a)])


class Person:
    """One of the game's crew (public/models/npc), skinned here every frame from its motion-capture clips.

    pose(p, yaw, clip, t, bend={bone: (x, y, z) degrees in the BODY's axes: x to its left, y up, z ahead}, drop=metres lowered)
    A bend is given in the body's axes, so (90, 0, 0) on 'L Thigh' always swings the leg back, (-90, 0, 0) lifts it forward.
    """
    def __init__(self, k, model, cloak=False, lamp=None, tint=None):
        self.k = k; self.mirror = None    # set to a z to stand on the far side of a mirror at that z
        g = self.g = Glb.get(os.path.join(NPC, model + '.glb'))
        self.sex = 'f' if '-f' in model else 'm'
        self.clips = Glb.get(os.path.join(NPC, f'clips-{self.sex}.glb'))
        j = g.j
        self.nodes = j['nodes']
        self.parent = {c: i for i, n in enumerate(self.nodes) for c in n.get('children', [])}
        self.idx = {n.get('name'): i for i, n in enumerate(self.nodes)}
        self.order = []
        def walk(i): self.order.append(i); [walk(c) for c in self.nodes[i].get('children', [])]
        for r in j['scenes'][j.get('scene', 0)]['nodes']: walk(r)
        self.obj = bpy.data.objects.new(model, None); k.s.collection.objects.link(self.obj)
        before = set(bpy.data.materials)
        tmp = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(NPC, model + '.glb'))
        new = [o for o in bpy.data.objects if o not in tmp]
        self.mats = {m.name.split('.')[0]: m for m in bpy.data.materials if m not in before}
        for o in new: bpy.data.objects.remove(o)
        for m in self.mats.values():
            # Some models tint by a vertex colour, which these rebuilt meshes don't carry: without it the cloth would be black.
            for n in [n for n in m.node_tree.nodes if n.type in ('VERTEX_COLOR', 'ATTRIBUTE')]:
                for l in list(n.outputs[0].links):
                    s_ = l.to_socket; m.node_tree.links.remove(l); s_.default_value = (1, 1, 1, 1)
            b = k._bsdf(m)
            if b:
                head = 'head' in m.name
                b.inputs['Subsurface Weight'].default_value = 0.12 if head else 0
                b.inputs['Subsurface Radius'].default_value = (0.012, 0.004, 0.002)
                if not head: k._weather(m, {'dirt': 0.45, 'gain': tint or 1.0})
        self.parts = []
        sk = j['skins'][0]
        self.joints = sk['joints']; self.ibm = g.acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float)
        for ni, n in enumerate(self.nodes):
            if 'mesh' not in n: continue
            for pr in j['meshes'][n['mesh']]['primitives']:
                a = pr['attributes']
                pos = g.acc(a['POSITION']).astype(float); idx = g.acc(pr['indices']).reshape(-1, 3).astype(int); uv = g.acc(a['TEXCOORD_0']).astype(float)
                nor = g.acc(a['NORMAL']).astype(float)
                me = bpy.data.meshes.new(model)
                me.from_pydata(np.zeros((len(pos), 3)).tolist(), [], idx.tolist())
                l = me.uv_layers.new(name='UVMap'); q = uv[idx.ravel()]; l.data.foreach_set('uv', np.stack([q[:, 0], 1 - q[:, 1]], 1).ravel())
                me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
                name = j['materials'][pr['material']]['name'].split('.')[0]
                m = next((v for kk, v in self.mats.items() if kk == name), None)
                if cloak and 'head' in name: m = k.mat('shadowface', '#050505', 1)
                elif cloak: m = k.mat('darkcloth', '#14130f', 0.95)
                if m: me.materials.append(m)
                o = bpy.data.objects.new(model, me); o.parent = self.obj; k.s.collection.objects.link(o)
                self.parts.append((me, pos, nor, g.acc(a['JOINTS_0']).astype(int), g.acc(a['WEIGHTS_0']).astype(float)))
        self.lamp = None
        if lamp:
            self.lamp = k.spot((0, 0, 0), (0, 0, 1), lamp, 46, '#fff1da', 0.03, 0.5)
            self.bulb = k.lathe((0, 0, 0), [(0, 0), (0.022, 0), (0.024, 0.012), (0, 0.014)], k.mat('headlamp', '#ffffff', 0.4, emit='#fff1da', power=60), seg=14)
        self.cloak = Cloak(self) if cloak else None

    def _clip(self, name, t):
        c = self.clips; a = next(x for x in c.j['animations'] if x['name'] == name)
        rot, tr = {}, {}
        for ch in a['channels']:
            s = a['samplers'][ch['sampler']]; T = c.acc(s['input'])[:, 0]; V = c.acc(s['output']).astype(float)
            u = t % T[-1]; i = int(np.clip(np.searchsorted(T, u) - 1, 0, len(T) - 2)); f = np.clip((u - T[i]) / max(1e-6, T[i + 1] - T[i]), 0, 1)
            p, q = V[i], V[i + 1]
            path = ch['target']['path']
            if path == 'rotation' and np.dot(p, q) < 0: q = -q
            v = p + (q - p) * f
            nm = c.j['nodes'][ch['target']['node']].get('name')
            if path == 'rotation': rot[nm] = v / np.linalg.norm(v)
            elif path == 'translation': tr[nm] = v
        return rot, tr

    def pose(self, p, yaw=0, clip='idle', t=0.0, bend=None, drop=0.0, blend=None, scale=1.0, look=None, move=None):
        """blend: (clip, t, amount) mixed over the first. look: a point to aim the head lamp at.
        move: {bone: (x, y, z) metres in the body's axes}: the face is worked this way (jaw, lips, eyelids)."""
        rot, tr = self._clip(clip, t)
        if blend and blend[2] > 0:
            r2, t2 = self._clip(blend[0], blend[1])
            for n in rot:
                q = r2.get(n, rot[n]); q = -q if np.dot(q, rot[n]) < 0 else q
                v = rot[n] + (q - rot[n]) * blend[2]; rot[n] = v / np.linalg.norm(v)
            for n in tr: tr[n] = tr[n] + (t2.get(n, tr[n]) - tr[n]) * blend[2]
        W = {}
        # In this rig the thighs hang from the lowest spine bone, so a bend of the back starts one bone up.
        bend = {('Spine1' if n == 'Spine' else n): v for n, v in (bend or {}).items()}
        for i in self.order:
            n = self.nodes[i]; nm = n.get('name')
            R = np.eye(4)
            if 'matrix' in n: R = np.array(n['matrix']).reshape(4, 4).T
            else:
                q = rot.get(nm, np.array(n.get('rotation', [0, 0, 0, 1]), float)); T = tr.get(nm, np.array(n.get('translation', [0, 0, 0]), float)); S = np.array(n.get('scale', [1, 1, 1]), float)
                R[:3, :3] = quat_mat(q) * S; R[:3, 3] = T
            w = W[self.parent[i]] @ R if i in self.parent else R
            b = bend.get((nm or '').replace('Bip01 ', ''))
            if b:
                q = quat_mul(axis_q((0, 1, 0), b[1]), quat_mul(axis_q((1, 0, 0), b[0]), axis_q((0, 0, 1), b[2])))
                w = w.copy(); w[:3, :3] = quat_mat(q) @ w[:3, :3]
            d = (move or {}).get((nm or '').replace('Bip01 ', ''))
            if d: w = w.copy(); w[:3, 3] += d
            W[i] = w
        self.W = W
        M = np.stack([W[jn] for jn in self.joints]) @ self.ibm
        hips = W[self.idx['Bip01 Pelvis']][:3, 3]
        a = math.radians(yaw); c, s = math.cos(a), math.sin(a)
        Y = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]) * scale
        off = np.array([p[0], p[1] - drop, p[2]], float) - Y @ np.array([hips[0], 0, hips[2]])
        self.Y, self.off = Y, off
        for me, pos, nor, J, Wt in self.parts:
            B = np.einsum('vk,vkij->vij', Wt, M[J])
            v = np.einsum('vij,vj->vi', B[:, :3, :3], pos) + B[:, :3, 3]
            v = v @ Y.T + off
            if self.mirror is not None: v[:, 2] = 2 * self.mirror - v[:, 2]
            me.vertices.foreach_set('co', np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).ravel()); me.update()
        if self.cloak: self.cloak.drape(t)
        if self.lamp:
            h = self.at('Head', (0, 0.17, 0.12)); f = self.ahead(yaw)
            to = look or (h[0] + f[0] * 6, h[1] - 1.6, h[2] + f[2] * 6)
            self.k.aim(self.lamp, (h[0] + f[0] * .06, h[1], h[2] + f[2] * .06), to); self.k.aim(self.bulb, h, to)
        return self

    def reach(self, bone, target, p, yaw=0, clip='idle', t=0.0, **kw):
        """Pose, then step the whole body over so that `bone` ends up exactly at target: a hand that must touch what it is working on."""
        self.pose(p, yaw, clip, t, **kw); d = np.array(target, float) - np.array(self.at(bone))
        drop = kw.pop('drop', 0.0)
        return self.pose((p[0] + d[0], p[1], p[2] + d[2]), yaw, clip, t, drop=drop - float(d[1]), **kw)

    @staticmethod
    def ahead(yaw): a = math.radians(yaw); return (math.sin(a), 0, math.cos(a))

    def at(self, bone, off=(0, 0, 0)):
        """Where a bone is in the world (game axes), plus an offset in the body's axes."""
        v = self.Y @ (self.W[self.idx['Bip01 ' + bone]][:3, 3] + np.array(off, float)) + self.off
        return [float(x) for x in v]


class Cloak:
    """A hooded cloak hung on the shoulders: rings of cloth from the hood to the shins, folded, swinging behind a walk."""
    SEG = 56

    def __init__(self, person):
        self.p = person
        k = person.k
        self.rows = 30
        f = []
        for j in range(self.rows - 1):
            for i in range(self.SEG):
                a, b = j * self.SEG + i, j * self.SEG + (i + 1) % self.SEG
                f.append((a, b, b + self.SEG, a + self.SEG))
        me = bpy.data.meshes.new('cloak'); me.from_pydata([(0, 0, 0)] * (self.rows * self.SEG), [], f)
        k.box_uv(me); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        m = k.mat('cloak', '#0f1012', 0.98, look={'dirt': 0.6})
        me.materials.append(m)
        self.me = me
        o = bpy.data.objects.new('cloak', me); k.s.collection.objects.link(o)
        s = o.modifiers.new('thick', 'SOLIDIFY'); s.thickness = 0.012

    def drape(self, t):
        p = self.p; S = self.SEG
        head = np.array(p.W[p.idx['Bip01 Head']][:3, 3]); neck = np.array(p.W[p.idx['Bip01 Neck']][:3, 3]); hip = np.array(p.W[p.idx['Bip01 Pelvis']][:3, 3])
        lk, rk = (np.array(p.W[p.idx[f'Bip01 {s} Calf']][:3, 3]) for s in 'LR')
        lh, rh = (np.array(p.W[p.idx[f'Bip01 {s} Forearm']][:3, 3]) for s in 'LR')
        a = np.arange(S) / S * 2 * np.pi          # 0 is straight ahead
        ahead, side = np.cos(a), np.sin(a)
        V = []
        for j in range(self.rows):
            if j < 9:
                # The hood: a shell over the head, open in front.
                u = j / 8; phi = 0.12 + u * 2.05
                r = 0.138 * math.sin(phi) + 0.008; y = head[1] + 0.10 + 0.178 * math.cos(phi)
                # It peaks toward the back and sags into the neck.
                cx, cz = head[0], head[2] + 0.02 - 0.045 * (1 - win(u, 0, 0.5))
                open_ = np.where(ahead > 0.45, (ahead - 0.45) / 0.55, 0) * win(u, 0.18, 0.4)
                x = cx + side * r * (1 + 0.05 * open_); z = cz + ahead * r * 1.2 * (1 - open_ * 0.95) + open_ * 0.03
                y = y + open_ * 0.015
            else:
                u = (j - 9) / (self.rows - 10)
                sh = ease(u, 0, 0.13)
                top = neck + np.array([0, 0.03, 0.0]); low = np.array([hip[0] * 0.6 + (lk[0] + rk[0]) * 0.2, 0.22, hip[2] * 0.6 + (lk[2] + rk[2]) * 0.2])
                c = top + (low - top) * u; c[1] = top[1] + (low[1] - top[1]) * (u ** 1.05)
                rx = lerp(0.10, 0.245, sh) + 0.10 * u; rz = lerp(0.105, 0.15, sh) + 0.15 * u
                fold = (0.012 + 0.045 * u) * (np.sin(a * 9 + 1.3 + 0.7 * math.sin(u * 3)) + 0.5 * np.sin(a * 17 + u * 2.0))
                swing = 0.05 * u * u * math.sin(t * 4.6)
                x = c[0] + side * (rx + fold); z = c[2] + ahead * (rz + fold) - 0.05 * u * u + swing * (ahead < 0)
                y = np.full(S, c[1]) + 0.012 * np.sin(a * 9) * u
                # The elbows and knees push the cloth out.
                for b, rad in ((lh, 0.10), (rh, 0.10), (lk, 0.13), (rk, 0.13)):
                    d = abs(y - b[1]); w = np.clip(1 - d / 0.42, 0, 1)
                    dx, dz = b[0] - c[0], b[2] - c[2]; far = math.hypot(dx, dz) + rad
                    al = np.clip((ahead * dz + side * dx) / max(1e-4, math.hypot(dx, dz)), 0, 1) ** 3
                    r0 = np.hypot(x - c[0], z - c[2]); need = np.maximum(0, far - r0) * w * al
                    x = x + side * need; z = z + ahead * need
            V.append(np.stack([x, np.broadcast_to(y, S), z], 1))
        v = np.concatenate(V) @ p.Y.T + p.off
        self.me.vertices.foreach_set('co', np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).ravel()); self.me.update()
