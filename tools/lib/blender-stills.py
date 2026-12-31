"""blender-stills.py - the Blender half of tools/blender-stills.mjs: load the world's triangles, dress them in the game's scans, light them, render."""
import json, math, os, sys, time
T0 = __import__('time').time()
import bpy, numpy as np
from mathutils import Vector

work = sys.argv[-1]
job = json.load(open(os.path.join(work, 'job.json')))
raw = np.memmap(os.path.join(work, 'geo.bin'), dtype=np.float32, mode='r')
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
images = {}


def image(name, colour):
    if name not in images:
        im = bpy.data.images.load(job['pictures'][name])
        im.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'
        images[name] = im
    return images[name]


def material(i, m):
    mat = bpy.data.materials.new(f'm{i}')
    mat.use_nodes = True
    nt = mat.node_tree
    N, L = nt.nodes, nt.links
    bs = N['Principled BSDF']
    if m['glow']:
        bs.inputs['Emission Color'].default_value = (*m['glow'], 1)
        bs.inputs['Emission Strength'].default_value = 1.0
    bs.inputs['Metallic'].default_value = m['metal'] * 0.6
    bs.inputs['Roughness'].default_value = m['rough']
    if m['opacity'] < 1:
        bs.inputs['Alpha'].default_value = m['opacity']
        if m.get('edges'):
            # As `glassEdges` draws it: clear head on, bright where the eye runs along the wall.
            lw = N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.5
            pw = N.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 2.6; L.new(lw.outputs['Facing'], pw.inputs[0])
            ma = N.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = m['edges'][1] - m['edges'][0]; ma.inputs[2].default_value = m['edges'][0]
            L.new(pw.outputs[0], ma.inputs[0]); L.new(ma.outputs[0], bs.inputs['Alpha'])
    bs.inputs['Base Color'].default_value = (*m['color'], 1)
    if job['clay']:
        bs.inputs['Base Color'].default_value = (0.55, 0.53, 0.5, 1)
        return mat
    skin = job['ground'] if m['ground'] else m['skin']
    col = None
    if skin:
        per = 1 / 9 if m['ground'] else m['per']
        if m['laid']:
            src = N.new('ShaderNodeUVMap').outputs[0]
        else:
            src = N.new('ShaderNodeNewGeometry').outputs['Position']
        mp = N.new('ShaderNodeVectorMath'); mp.operation = 'SCALE'; mp.inputs['Scale'].default_value = per
        L.new(src, mp.inputs[0])

        def tex(name, colour):
            t = N.new('ShaderNodeTexImage'); t.image = image(name, colour)
            if not m['laid']:
                t.projection = 'BOX'; t.projection_blend = 0.05
            L.new(mp.outputs[0], t.inputs[0])
            return t
        tc, tn = tex(skin + '_c', True), tex(skin + '_n', False)
        mul = N.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = 1
        L.new(tc.outputs[0], mul.inputs[6]); mul.inputs[7].default_value = (1, 1, 1, 1) if m['ground'] else (*m['color'], 1)
        col = mul.outputs[2]
        sep = N.new('ShaderNodeSeparateColor'); L.new(tn.outputs[0], sep.inputs[0])
        rg = N.new('ShaderNodeMath'); rg.operation = 'MULTIPLY'; rg.inputs[1].default_value = m['rough'] if not m['ground'] else 1.0
        L.new(sep.outputs['Blue'], rg.inputs[0])
        if not m['ground']:
            L.new(rg.outputs[0], bs.inputs['Roughness'])
        bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.35; bump.inputs['Distance'].default_value = 0.02
        L.new(tc.outputs[0], bump.inputs['Height']); L.new(bump.outputs[0], bs.inputs['Normal'])
    if m['col'] >= 0:
        vc = N.new('ShaderNodeVertexColor'); vc.layer_name = 'col'
        if col:
            mv = N.new('ShaderNodeMix'); mv.data_type = 'RGBA'; mv.blend_type = 'MULTIPLY'; mv.inputs[0].default_value = 1
            L.new(col, mv.inputs[6]); L.new(vc.outputs[0], mv.inputs[7]); col = mv.outputs[2]
        else:
            col = vc.outputs[0]
    if m['salt'] and skin:
        geo = N.new('ShaderNodeNewGeometry')
        sp = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sp.inputs[0])
        sn = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], sn.inputs[0])
        noise = N.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 1.6; noise.inputs['Detail'].default_value = 7
        L.new(geo.outputs['Position'], noise.inputs['Vector'])
        e = N.new('ShaderNodeMath'); e.operation = 'MULTIPLY_ADD'; e.inputs[1].default_value = -1.1; e.inputs[2].default_value = 0.75
        L.new(sp.outputs[2], e.inputs[0])
        t = N.new('ShaderNodeMath'); t.operation = 'MULTIPLY_ADD'; t.inputs[1].default_value = 0.35; L.new(sn.outputs[2], t.inputs[0]); L.new(e.outputs[0], t.inputs[2])
        c0 = N.new('ShaderNodeClamp'); L.new(t.outputs[0], c0.inputs[0])
        k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; L.new(c0.outputs[0], k.inputs[0])
        r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = 0.42; r.inputs[2].default_value = 0.6; L.new(noise.outputs[0], r.inputs[0]); L.new(r.outputs[0], k.inputs[1])
        ms = N.new('ShaderNodeMix'); ms.data_type = 'RGBA'; L.new(k.outputs[0], ms.inputs[0])
        if col: L.new(col, ms.inputs[6])
        ms.inputs[7].default_value = (0.68, 0.65, 0.6, 1)
        col = ms.outputs[2]
    if col:
        L.new(col, bs.inputs['Base Color'])
    return mat


for i, m in enumerate(job['mats']):
    n = m['count']
    if not n or m['opacity'] == 0:
        continue
    get = lambda at, k: np.array(raw[at // 4: at // 4 + n * k])
    me = bpy.data.meshes.new(f'o{i}')
    me.vertices.add(n); me.vertices.foreach_set('co', get(m['pos'], 3))
    me.loops.add(n); me.loops.foreach_set('vertex_index', np.arange(n, dtype=np.int32))
    f = n // 3
    me.polygons.add(f); me.polygons.foreach_set('loop_start', np.arange(0, n, 3, dtype=np.int32))
    uv = me.uv_layers.new(name='uv'); uv.data.foreach_set('uv', get(m['uv'], 2))
    if m['col'] >= 0:
        ca = me.color_attributes.new('col', 'FLOAT_COLOR', 'CORNER')
        c4 = np.ones((n, 4), np.float32); c4[:, :3] = get(m['col'], 3).reshape(-1, 3); ca.data.foreach_set('color', c4.ravel())
    me.update()
    me.polygons.foreach_set('use_smooth', np.ones(f, bool))
    nn = get(m['nor'], 3).reshape(-1, 3)
    at = me.attributes.new('custom_normal', 'FLOAT_VECTOR', 'CORNER')     # free normals: no list of tuples, so a million corners load in a blink
    at.data.foreach_set('vector', nn.ravel())
    ob = bpy.data.objects.new(f'o{i}', me)
    me.materials.append(material(i, m))
    scene.collection.objects.link(ob)

# The game's photographed sky, held as the root of its light, its sun turned to the world's.
w = bpy.data.worlds.new('w'); scene.world = w; w.use_nodes = True
N, L = w.node_tree.nodes, w.node_tree.links
tc = N.new('ShaderNodeTexCoord'); s = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], s.inputs[0])


def math_(op, a, b=None, c=None):
    n = N.new('ShaderNodeMath'); n.operation = op
    for k, x in enumerate((a, b, c)):
        if x is None: continue
        if isinstance(x, (int, float)): n.inputs[k].default_value = x
        else: L.new(x, n.inputs[k])
    return n.outputs[0]


sx, sy, sz = job['sun']
turn = 0.5994 - (math.atan2(-sy, sx) / (2 * math.pi) + 0.5)
u = math_('ADD', math_('DIVIDE', math_('ARCTAN2', math_('MULTIPLY', s.outputs[1], -1), s.outputs[0]), 2 * math.pi), 0.5 + turn)
el = math_('DIVIDE', math_('ARCSINE', math_('MINIMUM', math_('MAXIMUM', s.outputs[2], 0.0), 1.0)), math.pi / 2)
cx = N.new('ShaderNodeCombineXYZ'); L.new(u, cx.inputs[0]); L.new(math_('MULTIPLY_ADD', el, 0.99, 0.004), cx.inputs[1])
t = N.new('ShaderNodeTexImage'); t.image = image('sky', False); t.extension = 'REPEAT'; L.new(cx.outputs[0], t.inputs[0])
g = N.new('ShaderNodeVectorMath'); g.operation = 'MULTIPLY'; L.new(t.outputs[0], g.inputs[0]); L.new(t.outputs[0], g.inputs[1])
L.new(g.outputs[0], N['Background'].inputs[0]); N['Background'].inputs[1].default_value = 1.9

sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 5.2; sun.angle = 0.02; sun.color = (1, 0.93, 0.84)
so = bpy.data.objects.new('sun', sun); so.rotation_euler = Vector(job['sun']).to_track_quat('Z', 'Y').to_euler(); scene.collection.objects.link(so)
for p in job['lamps']:
    d = bpy.data.lights.new('lamp', 'POINT'); d.energy = p[3]; d.color = p[4:7]; d.shadow_soft_size = 0.2
    o = bpy.data.objects.new('lamp', d); o.location = (p[0], p[1], p[2] - 0.35); scene.collection.objects.link(o)

scene.render.engine = 'CYCLES'
cy = scene.cycles
try:
    pr = bpy.context.preferences.addons['cycles'].preferences
    pr.compute_device_type = 'METAL'; pr.get_devices()
    for d in pr.devices: d.use = True
    cy.device = 'GPU'
except Exception as e:
    print('Error: no Metal', e)
cy.samples = job['samples']; cy.use_denoising = True; cy.max_bounces = 4; cy.transparent_max_bounces = 16
scene.render.use_persistent_data = True
scene.render.resolution_x, scene.render.resolution_y = job['size']
scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Medium High Contrast'; scene.view_settings.exposure = job['exposure']
scene.render.image_settings.file_format = 'JPEG'; scene.render.image_settings.quality = 90
cam = bpy.data.cameras.new('c'); cam.angle_y = math.radians(60); cam.sensor_fit = 'VERTICAL'; cam.clip_end = 3000; cam.clip_start = 0.05
co = bpy.data.objects.new('c', cam); scene.collection.objects.link(co); scene.camera = co
print(f'STILL loaded {time.time() - T0:.1f}s', flush=True)
for v in job['views']:
    t0 = time.time()
    co.location = v['eye']
    co.rotation_euler = (Vector(v['at']) - Vector(v['eye'])).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = os.path.join(job['out'], v['name'] + '.jpg')
    bpy.ops.render.render(write_still=True)
    print(f"STILL {v['name']} {time.time() - t0:.1f}s", flush=True)
