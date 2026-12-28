"""Turn a built body into what the game loads: one mesh in rigid parts, one atlas, and the light path-traced onto it."""
import bpy, bmesh, json, math, os, time
import numpy as np
import xatlas
from PIL import Image
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
import forge, kit

Q = 8192.0           # positions are kept in 1/8192 m
GROUND_SHRINK = 0.36  # the ground lies almost edge on, so it gets less of the atlas


def say(*a):
    print(*a, flush=True)


def join(names):
    obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']; cam = [o for o in bpy.context.scene.objects if o.type != 'MESH']
    for o in obs:
        if o['part'] not in names:
            raise SystemExit(f"a piece belongs to a part nobody declared: {o['part']}")
        if o.data.users > 1:
            o.data = o.data.copy()
        for lay in list(o.data.uv_layers):
            if lay.name != 'UVMap':
                o.data.uv_layers.remove(lay)
        for c in list(o.data.color_attributes):
            o.data.color_attributes.remove(c)
        a = o.data.attributes.new('part', 'INT', 'FACE'); a.data.foreach_set('value', np.full(len(o.data.polygons), names.index(o['part']), dtype=np.int32))
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); ob = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    ob.modifiers.new('t', 'TRIANGULATE').keep_custom_normals = True; bpy.ops.object.modifier_apply(modifier='t'); return ob


def arrays(me):
    n = len(me.polygons); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); tri = np.empty(n * 3, np.int32); me.loops.foreach_get('vertex_index', tri)
    part = np.empty(n, np.int32); me.attributes['part'].data.foreach_get('value', part); no = np.empty(n * 9, np.float32); me.corner_normals.foreach_get('vector', no); return co.reshape(-1, 3), tri.reshape(-1, 3), part, no.reshape(-1, 3, 3)


def seen(co, tri, part, names, mod):
    """When each face first shows: 0 on the whole body, k once k parts have been shed, -1 never."""
    up = {n: (s[0] if isinstance(s, tuple) else s) for n, s in mod.PARTS.items()}; ground = names.index('ground'); when = np.full(len(tri), -1)
    def off(n, gone):
        while n:
            if n in gone:
                return True
            n = up.get(n)
        return False
    gone = {}
    for k in range(len(mod.SHED) + 1):
        gone[k] = [i for i, n in enumerate(names) if off(n, mod.SHED[:k])]; here = np.where(~np.isin(part, gone[k]))[0]; new = here[visible(co, tri[here], part[here], ground)]; when[new[when[new] < 0]] = k
    # Beside what is uncovered lies a strip that sat in the shade of the lost part, so it is lit with it (`fade` takes it on from there).
    for k in range(1, len(mod.SHED) + 1):
        for _ in range(2):
            v = np.zeros(len(co), bool); v[tri[when == k].ravel()] = True; when[v[tri].any(1) & (when == 0) & (part != ground) & ~np.isin(part, gone[k])] = k
    return when, gone


def visible(co, tri, part, ground):
    """The faces some place the player can look from can see, with two rings of slack for a body that moves."""
    tree = BVHTree.FromPolygons(co.tolist(), tri.tolist()); mid = co[tri].mean(1); fn = np.cross(co[tri[:, 1]] - co[tri[:, 0]], co[tri[:, 2]] - co[tri[:, 0]]); ln = np.linalg.norm(fn, axis=1, keepdims=True); fn = fn / np.maximum(ln, 1e-12); ok = np.zeros(len(tri), bool)
    R = (forge.EYE - forge.LOOK).length
    for yaw, pitch in ((0, 0), (-32, 4), (32, 4), (0, 22), (-16, -6), (16, -6), (-24, 28), (24, 28), (0, -9)):
        y, p = math.radians(yaw), math.radians(pitch); eye = np.array([R * math.sin(y) * math.cos(p), -R * math.cos(y) * math.cos(p), forge.EYE[2] + R * math.sin(p)]); d = eye - mid; L = np.linalg.norm(d, axis=1); d /= L[:, None]; todo = np.where(~ok & ((d * fn).sum(1) > 0.0))[0]
        for f in todo:
            hit = tree.ray_cast(V(mid[f] + fn[f] * 0.002), V(d[f]), 20.0)
            if hit[0] is None:
                ok[f] = True
    for _ in range(2):
        v = np.zeros(len(co), bool); v[tri[ok].ravel()] = True; ok |= v[tri].any(1) & (part != ground)
    return ok & (ln[:, 0] > 1e-10)


def unwrap(co, tri, part, ground, res):
    atlas = xatlas.Atlas(); ids = sorted(set(part)); where = []
    for p in ids:
        f = np.where(part == p)[0]; used, idx = np.unique(tri[f], return_inverse=True); pos = co[used] * (GROUND_SHRINK if p == ground else 1.0); atlas.add_mesh(pos.astype(np.float32), idx.reshape(-1, 3).astype(np.uint32)); where.append(f)
    co_ = xatlas.ChartOptions(); co_.max_iterations = 1; co_.normal_deviation_weight = 1.2; co_.max_cost = 3.5
    po = xatlas.PackOptions(); po.resolution = res; po.padding = 5; po.bilinear = True; po.create_image = False; po.bruteForce = False
    atlas.generate(co_, po); uv = np.zeros((len(tri), 3, 2), np.float32)
    for i, f in enumerate(where):
        _, idx, u = atlas[i]; uv[f] = u[idx]
    say('atlas', atlas.width, atlas.height, 'pages', atlas.atlas_count, 'used', round(float(atlas.utilization), 3))
    if atlas.atlas_count > 1:   # it asked for more than one page: shrink everything until it fits
        raise RuntimeError('pages')
    big = max(atlas.width, atlas.height); return uv * np.array([atlas.width / big, atlas.height / big], np.float32)


def only(ob, keep):
    """A copy of a mesh with just these faces."""
    o = ob.copy(); o.data = ob.data.copy(); bpy.context.scene.collection.objects.link(o); bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in np.where(~keep)[0]], context='FACES'); bm.to_mesh(o.data); bm.free(); return o


def fade(ob, co, tri, when, k, may, rings=5):
    """How much of the light of phase k each corner takes: all of it on what is uncovered, less with each ring of faces beyond, so no edge shows between the two lights."""
    w = np.zeros(len(co), np.float32); w[tri[when == k].ravel()] = 1
    for i in range(1, rings):
        v = tri[(w[tri] > 0).any(1) & may].ravel(); v = v[w[v] == 0]; w[v] = 1 - i / rings
    a = ob.data.attributes.get('fade') or ob.data.attributes.new('fade', 'FLOAT', 'POINT'); a.data.foreach_set('value', w); return (when == k) | (may & (w[tri] > 0).any(1))


def faded(t, s):
    n = t.nodes.new('ShaderNodeAttribute'); n.attribute_name = 'fade'; return n.outputs['Fac']


def split(ob, ok):
    """The faces nobody sees still throw shadow and turn light back, so they stay in the room while the rest is baked."""
    rest = ob.copy(); rest.data = ob.data.copy(); bpy.context.scene.collection.objects.link(rest)
    for o, drop in ((ob, ~ok), (rest, ok)):
        bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in np.where(drop)[0]], context='FACES'); bm.to_mesh(o.data); bm.free()
    return rest


class Baker:
    def __init__(self, ob, res):
        self.ob = ob; self.res = res; sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 4; sc.cycles.sample_clamp_indirect = 3.0; sc.render.bake.margin = 6; sc.render.bake.margin_type = 'EXTEND'; sc.render.bake.use_clear = True
        self.sock = {}
        for m in {s.material for s in ob.material_slots}:
            t = m.node_tree; p = kit._principled(m); g = lambda n: p.inputs[n].links[0].from_socket if p.inputs[n].links else None; out = next(x for x in t.nodes if x.type == 'OUTPUT_MATERIAL' and x.is_active_output); im = t.nodes.new('ShaderNodeTexImage')
            self.sock[m] = dict(tree=t, out=out, im=im, p=p, color=g('Base Color') or tuple(p.inputs['Base Color'].default_value), rough=g('Roughness') or p.inputs['Roughness'].default_value, metal=g('Metallic') or p.inputs['Metallic'].default_value, normal=g('Normal'), glow=m.get('glow', 0))

    def _shade(self, make):
        for m, s in self.sock.items():
            t = s['tree']; n = make(t, s); [t.links.remove(l) for l in list(s['out'].inputs['Surface'].links)]; t.links.new(n, s['out'].inputs['Surface']); t.nodes.active = s['im']

    def _emit(self, value):
        def make(t, s):
            e = t.nodes.new('ShaderNodeEmission'); v = value(t, s)
            if isinstance(v, bpy.types.NodeSocket):
                t.links.new(v, e.inputs[0])
            else:
                e.inputs[0].default_value = tuple(v) if hasattr(v, '__len__') else (v, v, v, 1)
            return e.outputs[0]
        self._shade(make)

    def run(self, kind, spp, flt=None):
        im = bpy.data.images.new('b', self.res, self.res, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
        for s in self.sock.values():
            s['im'].image = im; s['tree'].nodes.active = s['im']
        sc = bpy.context.scene; sc.cycles.samples = spp; bpy.ops.object.select_all(action='DESELECT'); self.ob.select_set(True); bpy.context.view_layer.objects.active = self.ob; t0 = time.time()
        bpy.ops.object.bake(type=kind, **(dict(pass_filter=flt) if flt else {})); px = np.empty(self.res * self.res * 4, np.float32); im.pixels.foreach_get(px); bpy.data.images.remove(im); say('  baked', kind, spp, f'{time.time() - t0:.0f}s'); return px.reshape(self.res, self.res, 4)[::-1, :, :3]

    def data(self, value, spp=3):
        self._emit(value if callable(value) else lambda t, s: value); return self.run('EMIT', spp)

    def light(self, spp, lamp):
        """What falls on each point (a white body, so the colour can be laid on later): the two lights and the sky, or what burns aboard."""
        def make(t, s):
            if s['glow']:
                e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = s['p'].inputs['Emission Color'].default_value; e.inputs[1].default_value = s['glow'] if lamp else 0.0; return e.outputs[0]
            d = t.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (0.42, 0.40, 0.38, 1)
            if s['normal']:
                t.links.new(s['normal'], d.inputs['Normal'])
            return d.outputs[0]
        self._shade(make); sc = bpy.context.scene
        for o in sc.objects:
            if o.type == 'LIGHT':
                o.hide_render = lamp
        bg = sc.world.node_tree.nodes['Background'].inputs[1]; was = bg.default_value; bg.default_value = 0.0 if lamp else was; px = self.run('DIFFUSE', spp, {'DIRECT', 'INDIRECT'}); bg.default_value = was; return px


def quiet(px, normal, mask):
    """Take the grain out of a light bake (Open Image Denoise, through the compositor), the baked normals telling it what is detail."""
    h, w, _ = px.shape; sc = bpy.data.scenes.new('quiet'); g = bpy.data.node_groups.new('quiet', 'CompositorNodeTree'); sc.compositing_node_group = g; g.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); ims = []
    def give(a):
        im = bpy.data.images.new('q', w, h, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; full = np.ones((h, w, 4), np.float32); full[..., :3] = a[::-1]; im.pixels.foreach_set(full.ravel()); im.update(); ims.append(im); n = g.nodes.new('CompositorNodeImage'); n.image = im; return n.outputs[0]
    d = g.nodes.new('CompositorNodeDenoise'); o = g.nodes.new('NodeGroupOutput'); g.links.new(give(px), d.inputs['Image']); g.links.new(give(normal * 2 - 1), d.inputs['Normal']); g.links.new(give(np.repeat(mask[..., None], 3, 2) * 0.4), d.inputs['Albedo']); g.links.new(d.outputs[0], o.inputs[0])
    r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = 1; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100; r.use_compositing = True; r.compositor_device = 'CPU'; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; r.filepath = os.path.join(kit.WORK, f'quiet-{os.getpid()}.exr')
    cam = bpy.data.objects.new('q', bpy.data.cameras.new('q')); sc.collection.objects.link(cam); sc.camera = cam; bpy.ops.render.render(write_still=True, scene=sc.name); im = bpy.data.images.load(r.filepath); im.colorspace_settings.name = 'Non-Color'; out = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(out); os.remove(r.filepath); bpy.data.scenes.remove(sc)
    for i in [*ims, im]:
        bpy.data.images.remove(i)
    return np.where(mask[..., None] > 0, np.maximum(out.reshape(h, w, 4)[::-1, :, :3], 0), px)


srgb = lambda x: np.where(x <= 0.0031308, x * 12.92, 1.055 * np.clip(x, 0, 1) ** (1 / 2.4) - 0.055)


def tint(ob):
    """The colour of what burns aboard, scaled so the weights `run` greys the lamp's bake with give 1."""
    c = next((kit._principled(s.material).inputs['Emission Color'].default_value for s in ob.material_slots if s.material.get('glow')), (1, 0.52, 0.16)); k = c[0] * 0.5 + c[1] * 0.4 + c[2] * 0.1; return [round(c[i] / k, 4) for i in range(3)]


def save(px, dir, name, q, small):
    im = Image.fromarray((np.clip(px, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB'); im.save(f'{dir}/{name}.webp', quality=q, method=6, exact=True); im.resize((small, small), Image.LANCZOS).save(f'{dir}/{name}.s.webp', quality=q, method=6)


def run(id, mod, res, spp):
    names = [*mod.PARTS, 'ground']; ground = len(names) - 1; t0 = time.time(); ob = join(names); co, tri, part, _ = arrays(ob.data); say('joined', len(tri), 'tris'); when, gone = seen(co, tri, part, names, mod); ok = when >= 0; hid = part[~ok]; when = when[ok]; say('seen', int(ok.sum()), 'by phase', np.bincount(when).tolist(), f'{time.time() - t0:.0f}s')
    rest = split(ob, ok); co, tri, part, no = arrays(ob.data); uv = unwrap(co, tri, part, ground, res); say('unwrapped', f'{time.time() - t0:.0f}s')
    lay = ob.data.uv_layers.new(name='atlas'); lay.data.foreach_set('uv', uv.reshape(-1, 2).ravel()); ob.data.uv_layers.active = lay; lay.active_render = True
    glow = np.array([1 if s.material.get('glow') else 0 for s in ob.material_slots]); mi = np.empty(len(tri), np.int32); ob.data.polygons.foreach_get('material_index', mi); glow = glow[mi]
    b = Baker(ob, res); mask = (b.data(lambda t, s: 1.0, 1)[..., 0] > 0.5).astype(np.float32)
    color = b.data(lambda t, s: s['color']); rm = np.stack([b.data(lambda t, s, k=k: s[k])[..., 0] for k in ('rough', 'metal')], 2)
    b._shade(lambda t, s: (lambda d: (s['normal'] and t.links.new(s['normal'], d.inputs['Normal']), d.outputs[0])[1])(t.nodes.new('ShaderNodeBsdfDiffuse'))); normal = b.run('NORMAL', 8)
    key, lamp = b.light(spp, False), b.light(spp, True); bk = bpy.context.scene.render.bake; bk.margin = 0; cover = b.data(1.0, 1)[..., 0] > 0.5
    for k in range(1, len(mod.SHED) + 1):   # what a lost part uncovers is lit with that part gone
        if not (when == k).any():
            continue
        stay = ~np.isin(part, gone[k]); near = fade(ob, co, tri, when, k, stay & (when == 0) & (part != ground)); mine = only(ob, near); others = [only(ob, stay & ~near), only(rest, ~np.isin(hid, gone[k]))]; ob.hide_render = rest.hide_render = True; b.ob = mine
        bk.margin = 0; m0 = b.data(1.0, 1)[..., 0] > 0.5; bk.margin = 3; use = (b.data(1.0, 1)[..., 0] > 0.5) & (m0 | ~cover); w = b.data(faded, 1)[use][:, :1]
        for a, on in ((key, False), (lamp, True)):
            a[use] = a[use] * (1 - w) + b.light(spp, on)[use] * w
        ob.hide_render = rest.hide_render = False; b.ob = ob
        for o in (mine, *others):
            bpy.data.objects.remove(o)
    key, lamp = quiet(key, normal, mask), quiet(lamp, normal, mask)
    d = os.path.join(forge.OUT, id); os.makedirs(d, exist_ok=True); S = res // 2
    kmax = float(np.percentile(key[mask > 0], 99.7)); lamp_ = lamp @ np.array([0.5, 0.4, 0.1], np.float32); lmax = float(np.percentile(lamp_[mask > 0], 99.5)) or 1.0
    save(srgb(color), d, 'color', 86, S); save(normal, d, 'normal', 88, S); save(np.sqrt(np.clip(key / kmax, 0, 1)), d, 'light', 88, S); save(np.stack([np.sqrt(np.clip(lamp_ / lmax, 0, 1)), rm[..., 0], rm[..., 1]], 2), d, 'mask', 90, S)
    # Blender's (x, y, z up) is the game's (x, z, -y).
    flip = lambda a: np.stack([a[..., 0], a[..., 2], -a[..., 1]], -1); order = np.argsort(part, kind='stable'); P = np.round(flip(co[tri[order]]) * Q).astype(np.int16).reshape(-1, 3); nn = np.round(flip(no[order]) * 127).astype(np.int8).reshape(-1, 3); T = uv[order].reshape(-1, 2); T = np.round(np.clip(T, 0, 1) * 65535).astype(np.uint16); g = np.repeat(glow[order], 3).astype(np.int16)
    rec = np.zeros(len(P), dtype=[('p', '<i2', 4), ('n', 'i1', 4), ('t', '<u2', 2)]); rec['p'][:, :3] = P; rec['p'][:, 3] = g; rec['n'][:, :3] = nn; rec['t'] = T; pp = np.repeat(part[order], 3); keyed = np.zeros(len(P), dtype=[('r', rec.dtype), ('k', '<i4')]); keyed['r'] = rec; keyed['k'] = pp
    _, first, inv = np.unique(keyed.view(f'V{keyed.dtype.itemsize}'), return_index=True, return_inverse=True); inv = inv.ravel(); rank = np.argsort(np.argsort(first)); idx = rank[inv].astype(np.uint32); verts = rec[np.sort(first)]
    with open(f'{d}/body.bin', 'wb') as f:
        f.write(verts.tobytes()); f.write(idx.tobytes())
    parts = []; count = np.bincount(part, minlength=len(names)); at = 0
    for i, n in enumerate(names):
        spec = mod.PARTS.get(n); parent, pivot = (spec if isinstance(spec, tuple) else (spec, (0, 0, 0))) if n != 'ground' else (None, (0, 0, 0)); parts.append(dict(name=n, parent=parent, pivot=[round(float(pivot[0]), 4), round(float(pivot[2]), 4), round(float(-pivot[1]), 4)], start=int(at * 3), count=int(count[i] * 3))); at += count[i]
    body = co[tri[part != ground]].reshape(-1, 3); lo, hi = flip(body).min(0), flip(body).max(0)
    json.dump(dict(id=id, name=mod.NAME, verts=len(verts), tris=len(tri), scale=1 / Q, key=round(kmax, 4), lamp=round(lmax, 4), lampColor=tint(ob), box=[[round(float(x), 3) for x in lo], [round(float(x), 3) for x in hi]], parts=parts), open(f'{d}/body.json', 'w'), indent=1)
    say('WROTE', d, {f: os.path.getsize(f'{d}/{f}') // 1024 for f in sorted(os.listdir(d))}, 'KB', f'{time.time() - t0:.0f}s')


# ------------------------------------------------------------------ a body that stands in a world

def looked_at(co, tri, part, turn=0):
    """What can be seen of a body the player walks round: 2 from where the fight is fought, 1 only from the side or behind, 0 never."""
    tree = BVHTree.FromPolygons(co.tolist(), tri.tolist()); mid = co[tri].mean(1); fn = np.cross(co[tri[:, 1]] - co[tri[:, 0]], co[tri[:, 2]] - co[tri[:, 0]]); ln = np.linalg.norm(fn, axis=1, keepdims=True); fn = fn / np.maximum(ln, 1e-12); got = np.zeros(len(tri), int)
    for lvl, eyes in ((2, ((0, 8), (-35, 3), (35, 3), (0, -9), (-70, 14), (70, 14), (0, 40), (-30, 34), (30, 34), (-14, 0), (14, 0))), (1, ((110, 6), (180, 5), (250, 6), (145, 30), (215, 30)))):
        for yaw, pitch in eyes:
            y, p = math.radians(yaw + turn), math.radians(pitch); eye = np.array([8 * math.sin(y) * math.cos(p), -8 * math.cos(y) * math.cos(p), 1.5 + 8 * math.sin(p)]); d = eye - mid; L = np.linalg.norm(d, axis=1); d /= L[:, None]
            for f in np.where((got == 0) & ((d * fn).sum(1) > 0.0))[0]:
                if tree.ray_cast(V(mid[f] + fn[f] * 0.002), V(d[f]), 20.0)[0] is None:
                    got[f] = lvl
        for _ in range(2):
            v = np.zeros(len(co), bool); v[tri[got == lvl].ravel()] = True; got[v[tri].any(1) & (got == 0)] = lvl
    got[ln[:, 0] <= 1e-10] = 0; return got


def world(id, mod, res):
    """Color, normal, what blocks the sky (with roughness and metal), and the light of its own lamps. The world's lights do the rest."""
    names = list(mod.PARTS); t0 = time.time(); ob = join([*names, 'ground']); co, tri, part, _ = arrays(ob.data); say('joined', len(tri), 'tris'); got = looked_at(co, tri, part, getattr(mod, 'TURN', 0)); ok = got > 0; far = got[ok] == 1; ob.data.attributes.new('far', 'INT', 'FACE').data.foreach_set('value', (got == 1).astype(np.int32)); say('seen', int(ok.sum()), 'from behind only', int(far.sum()), f'{time.time() - t0:.0f}s')
    rest = split(ob, ok); thin(ob, getattr(mod, 'TRIS', 72000)); co, tri, part, no = arrays(ob.data); far = np.empty(len(tri), np.int32); ob.data.attributes['far'].data.foreach_get('value', far); far = far > 0; say('thinned', len(tri)); uv = unwrap_two(co, tri, part, far, res); say('unwrapped', f'{time.time() - t0:.0f}s')
    lay = ob.data.uv_layers.new(name='atlas'); lay.data.foreach_set('uv', uv.reshape(-1, 2).ravel()); ob.data.uv_layers.active = lay; lay.active_render = True
    glow = np.array([1 if s.material.get('glow') else 0 for s in ob.material_slots]); mi = np.empty(len(tri), np.int32); ob.data.polygons.foreach_get('material_index', mi); glow = glow[mi]; b = Baker(ob, res); b.data(1.0, 1); mask = (b.data(lambda t, s: 1.0, 1)[..., 0] > 0.5).astype(np.float32)
    def burn(t, s):   # what burns is not one flat colour: hotter and cooler patches, as in coals or a flame behind glass
        if not s['glow']:
            return s['color']
        n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 13; n.inputs['Detail'].default_value = 6; g = t.nodes.new('ShaderNodeNewGeometry'); t.links.new(g.outputs['Position'], n.inputs['Vector']); r = t.nodes.new('ShaderNodeValToRGB'); c = s['p'].inputs['Emission Color'].default_value
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.34, 0.68; r.color_ramp.elements[0].color = (c[0] * .42, c[1] * .22, c[2] * .14, 1); r.color_ramp.elements[1].color = tuple(min(1, x * .9 + .10) for x in c[:3]) + (1,); t.links.new(n.outputs[0], r.inputs[0]); return r.outputs[0]
    color = b.data(burn, 4); rm = np.stack([b.data(lambda t, s, k=k: s[k], 2)[..., 0] for k in ('rough', 'metal')], 2)
    b._shade(lambda t, s: (lambda d: (s['normal'] and t.links.new(s['normal'], d.inputs['Normal']), d.outputs[0])[1])(t.nodes.new('ShaderNodeBsdfDiffuse'))); normal = b.run('NORMAL', 6)
    def sky(t, s):
        a = t.nodes.new('ShaderNodeAmbientOcclusion'); a.samples = 12; a.inputs['Distance'].default_value = 0.7; return a.outputs['AO']
    ao = b.data(sky, 4); w = bpy.data.worlds.new('none') if not bpy.context.scene.world else bpy.context.scene.world; bpy.context.scene.world = w; w.use_nodes = True; b.res = res // 2; lamp = b.light(14, True); half = mask[::2, ::2]; lamp, ao = quiet(lamp, normal[::2, ::2], half), quiet(ao, normal, mask)[..., 0]
    d = os.path.join(forge.OUT, id); os.makedirs(d, exist_ok=True); S = res // 2; lum = lamp @ np.array([0.5, 0.4, 0.1], np.float32); lmax = max(float(np.percentile(lum[half > 0], 99.5)), 1e-3)
    save(srgb(color), d, 'color', 86, S); save(normal, d, 'normal', 82, S); Image.fromarray((np.clip(np.stack([ao, rm[..., 0], rm[..., 1]], 2), 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB').resize((S, S), Image.LANCZOS).save(f'{d}/orm.webp', quality=86, method=6); im = np.repeat(np.sqrt(np.clip(lum / lmax, 0, 1))[..., None], 3, 2); Image.fromarray((im * 255 + .5).astype(np.uint8), 'RGB').resize((S, S), Image.LANCZOS).save(f'{d}/lamp.webp', quality=84, method=6)
    flip = lambda a: np.stack([a[..., 0], a[..., 2], -a[..., 1]], -1); order = np.argsort(part, kind='stable'); P = np.round(flip(co[tri[order]]) * Q); assert np.abs(P).max() < 32767, 'too big'; P = P.astype(np.int16).reshape(-1, 3); nn = np.round(flip(no[order]) * 127).astype(np.int8).reshape(-1, 3); T = np.round(np.clip(uv[order].reshape(-1, 2), 0, 1) * 65535).astype(np.uint16); g = np.repeat(glow[order], 3).astype(np.int16)
    rec = np.zeros(len(P), dtype=[('p', '<i2', 4), ('n', 'i1', 4), ('t', '<u2', 2)]); rec['p'][:, :3] = P; rec['p'][:, 3] = g; rec['n'][:, :3] = nn; rec['t'] = T; keyed = np.zeros(len(P), dtype=[('r', rec.dtype), ('k', '<i4')]); keyed['r'] = rec; keyed['k'] = np.repeat(part[order], 3)
    _, first, inv = np.unique(keyed.view(f'V{keyed.dtype.itemsize}'), return_index=True, return_inverse=True); inv = inv.ravel(); idx = np.argsort(np.argsort(first))[inv].astype(np.uint32); verts = rec[np.sort(first)]
    with open(f'{d}/body.bin', 'wb') as f:
        f.write(verts.tobytes()); f.write(idx.tobytes())
    three = lambda p: [round(float(p[0]), 4), round(float(p[2]), 4), round(float(-p[1]), 4)]; parts = []; count = np.bincount(part, minlength=len(names)); at = 0
    for i, n in enumerate(names):
        parent, pivot = mod.PARTS[n] or (None, (0, 0, 0)); parts.append(dict(name=n, parent=parent, pivot=three(pivot), start=int(at * 3), count=int(count[i] * 3))); at += count[i]
    P3 = flip(co); json.dump(dict(id=id, name=mod.NAME, kind='world', verts=len(verts), tris=len(tri), scale=1 / Q, lamp=round(lmax, 4), lampColor=tint(ob), box=[[round(float(x), 3) for x in P3.min(0)], [round(float(x), 3) for x in P3.max(0)]], marks={k: dict(part=p, at=three(q), r=round(float(r), 3)) for k, (p, q, r) in mod.PARTS.marks.items()}, parts=parts), open(f'{d}/body.json', 'w'), indent=1)
    say('WROTE', id, len(verts), 'verts', {f: os.path.getsize(f'{d}/{f}') // 1024 for f in sorted(os.listdir(d))}, 'KB', f'{time.time() - t0:.0f}s')


def thin(ob, most):
    """Fold away the triangles that change the shape least; round things lose sides nobody counts, silhouettes stay."""
    n = len(ob.data.polygons)
    if n > most:
        m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = most / n; m.use_collapse_triangulate = True; bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(42))


def unwrap_two(co, tri, part, far, res):
    """As `unwrap`, but what is only seen from behind gets half the detail."""
    atlas = xatlas.Atlas(); where = []
    for p in sorted(set(part)):
        for back in (False, True):
            f = np.where((part == p) & (far == back))[0]
            if len(f):
                used, idx = np.unique(tri[f], return_inverse=True); atlas.add_mesh((co[used] * (0.5 if back else 1.0)).astype(np.float32), idx.reshape(-1, 3).astype(np.uint32)); where.append(f)
    c = xatlas.ChartOptions(); c.max_iterations = 1; c.normal_deviation_weight = 1.2; c.max_cost = 3.5; po = xatlas.PackOptions(); po.resolution = res; po.padding = 3; po.bilinear = True; po.create_image = False; po.bruteForce = False; atlas.generate(c, po); uv = np.zeros((len(tri), 3, 2), np.float32)
    for i, f in enumerate(where):
        _, idx, u = atlas[i]; uv[f] = u[idx]
    say('atlas', atlas.width, atlas.height, 'pages', atlas.atlas_count, 'used', round(float(atlas.utilization), 3)); assert atlas.atlas_count == 1, 'pages'; big = max(atlas.width, atlas.height); return uv * np.array([atlas.width / big, atlas.height / big], np.float32)
