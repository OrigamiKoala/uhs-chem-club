"""Build one boss body, look at it, or bake it for the game.

    python forge.py look <id> [--view front|side|close] [--spp 24] [--size 960x720] [--out file.png]
    python forge.py sky
    python forge.py bake <id> [--res 2048] [--spp 14]

`python` needs the bpy module (Blender 5), numpy, pillow and xatlas. WORK holds the scans (fetch.py) and the work files.
The two lights here and the constants in src/learn/chamber/foe-look.js are the same lights: change both or neither.
"""
import sys, os, json, math, argparse, importlib, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree
import kit

OUT = os.path.realpath(os.environ.get('OUT') or os.path.join(kit.HERE, '../../public/foes'))
EYE, LOOK, FOV = V((0, -8.6, 1.05)), V((0, 0, 1.32)), 30
KEY = dict(at=(-3.4, 1.2, 5.6), aim=(0, 0, 1.0), size=2.6, power=620, color=(0.80, 0.90, 1.0))
RIM = dict(at=(4.4, 2.8, 2.6), aim=(0, 0, 1.2), size=1.6, power=380, color=(1.0, 0.72, 0.46))
FILL = dict(at=(2.5, -6.5, 2.6), aim=(0, 0, 1.0), size=4.0, power=70, color=(0.86, 0.92, 1.0))


def lamp(d, name):
    L = bpy.data.lights.new(name, 'AREA'); L.energy = d['power']; L.size = d['size']; L.color = d['color']; o = bpy.data.objects.new(name, L); bpy.context.scene.collection.objects.link(o)
    o.location = d['at']; o.rotation_euler = (V(d['aim']) - V(d['at'])).to_track_quat('-Z', 'Y').to_euler(); return o


def world(strength=0.10):
    w = bpy.data.worlds.new('sky'); bpy.context.scene.world = w; t = w.node_tree; e = t.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(os.path.join(kit.PH, 'misty_pines', 'sky.hdr'))
    h = t.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = 0.35; t.links.new(e.outputs[0], h.inputs['Color']); t.links.new(h.outputs[0], t.nodes['Background'].inputs[0]); t.nodes['Background'].inputs[1].default_value = strength; return w


def ground():
    """A round of the bog under the body: mud with standing tar."""
    n = 72; verts, faces, uv = [], [], []; from mathutils import noise
    for i in range(n + 1):
        r = 3.4 * (i / n) ** 0.8
        for j in range(97):
            a = 2 * math.pi * (j % 96) / 96; x, y = r * math.cos(a), r * math.sin(a); h = 0.09 * noise.noise(V((x * 0.9, y * 0.9, 3))) + 0.05 * noise.noise(V((x * 3.1, y * 3.1, 8))) - 0.02; verts.append((x, y, max(h, -0.015 + 0.002 * noise.noise(V((x * 6, y * 6, 1)))))); uv.append((x, y))
    for i in range(n):
        for j in range(96):
            a = i * 97 + j; faces.append((a, a + 97, a + 98, a + 1))
    mat = kit.tile('brown_mud_02', 2.0, 0.03, metal=0.0, round=0, tar=0.03, drip=0, moss=0.0, dirt=0.3, gain=0.55, sat=0.8, damp=0.6); return kit.mesh(verts, faces, mat, 'ground', uv, shut=False)


def day():
    """How a body that stands in a world is looked at: a low sun, an open sky, plain ground. The world lights it in the game, so nothing here is baked."""
    L = bpy.data.lights.new('sun', 'SUN'); L.energy = 3.4; L.angle = 0.02; L.color = (1.0, 0.93, 0.82); o = bpy.data.objects.new('sun', L); bpy.context.scene.collection.objects.link(o); o.rotation_euler = (math.radians(48), 0, math.radians(-38))
    w = world(1.1); return w


def build(id):
    mod = importlib.import_module('bodies.' + id); kit.WEATHER.update(tar=0.0, drip=0.0, moss=0.0, dirt=0.7, wear=0.5, damp=0.8, soot=0.0, tone=(1, 1, 1), sat=1.0, gain=1.0)
    kit.reset(sum(map(ord, id))); mod.build(); world_body = getattr(mod, 'WORLD', False); world_body or ground(); bpy.context.view_layer.update(); return mod


def render(path, size, spp, view):
    sc = bpy.context.scene; cam = bpy.data.objects.new('eye', bpy.data.cameras.new('eye')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.angle = math.radians(FOV * size[0] / size[1] if size[0] < size[1] else 2 * math.degrees(math.atan(math.tan(math.radians(FOV / 2)) * size[0] / size[1])))
    at = {'front': EYE, 'side': V((5.6, -5.2, 1.9)), 'close': V((-0.6, -4.2, 1.5)), 'left': V((-5.6, -5.2, 1.4)), 'back': V((3.5, 7.8, 2.4)), 'low': V((-1.2, -5.2, 0.5)), 'fight': V((0.9, -4.5, 0.72)), 'fightl': V((-2.6, -4.0, 0.72)), 'behind': V((-2.4, 4.6, 2.6))}[view]; cam.location = at
    if view.startswith('fight'):
        cam.data.angle = math.radians(74)
    cam.location = at; cam.rotation_euler = (LOOK - at).to_track_quat('-Z', 'Y').to_euler()
    sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.render.resolution_x, sc.render.resolution_y = size; sc.render.filepath = path; sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = 0.0; bpy.ops.render.render(write_still=True)


def sky():
    """The two pictures every body shares: the sky its shine is taken from (all round, square-rooted), and the bog far behind it, out of focus."""
    from PIL import Image, ImageFilter
    kit.reset(1); world(); sc = bpy.context.scene; cam = bpy.data.objects.new('eye', bpy.data.cameras.new('eye')); sc.collection.objects.link(cam); sc.camera = cam; cam.rotation_euler = (math.pi / 2, 0, 0); sc.render.engine = 'CYCLES'; sc.cycles.samples = 4; sc.render.image_settings.file_format = 'OPEN_EXR'; tmp = os.path.join(kit.WORK, 'sky.exr'); sc.render.filepath = tmp
    def shot(w, h):
        sc.render.resolution_x, sc.render.resolution_y = w, h; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(tmp); im.colorspace_settings.name = 'Non-Color'; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)[::-1, :, :3]
    cam.data.type = 'PANO'; cam.data.panorama_type = 'EQUIRECTANGULAR'; px = shot(512, 256); os.makedirs(OUT, exist_ok=True); Image.fromarray((np.sqrt(np.clip(px, 0, 1)) * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, 'sky.webp'), quality=88, method=6)
    cam.data.type = 'PERSP'; cam.data.angle = math.radians(74); cam.rotation_euler = (math.radians(94), 0, math.radians(-14)); px = shot(1280, 800); px = np.clip(px * 0.62, 0, 1); px = np.where(px <= 0.0031308, px * 12.92, 1.055 * px ** (1 / 2.4) - 0.055); im = Image.fromarray((px * 255 + 0.5).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5)); im.save(os.path.join(OUT, 'bog.webp'), quality=90, method=6); os.remove(tmp)


def main():
    if sys.argv[1:2] == ['sky']:
        return sky()
    ap = argparse.ArgumentParser(); ap.add_argument('do', choices=['look', 'bake', 'still']); ap.add_argument('id'); ap.add_argument('--view', default='front'); ap.add_argument('--spp', type=int, default=0); ap.add_argument('--size', default='960x720'); ap.add_argument('--out'); ap.add_argument('--res', type=int, default=2048); ap.add_argument('--bare', action='store_true', help='look at it with everything it sheds gone')
    a = ap.parse_args(); t = time.time(); mod = build(a.id); obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    print('BUILT', a.id, len(obs), 'pieces', sum(len(o.data.polygons) for o in obs), 'faces', f'{time.time() - t:.0f}s', flush=True)
    if getattr(mod, 'WORLD', False):
        if a.do == 'look':
            day(); kit.box((14, 14, .1), kit.tile('brown_mud_02', 2.0, 0.02, metal=0.0, round=0, gain=.9, sat=.4), 'ground', (0, 0, -.05))
        else:
            import bake; bake.world(a.id, mod, a.res); return print('DONE', f'{time.time() - t:.0f}s', flush=True)
    else:
        for d, n in ((KEY, 'key'), (RIM, 'rim'), (FILL, 'fill')):
            lamp(d, n)
        world()
    if a.bare:
        up = {n: (s[0] if isinstance(s, tuple) else s) for n, s in mod.PARTS.items()}
        for o in obs:
            n = o['part']
            while n:
                if n in mod.SHED:
                    o.hide_render = True
                n = up.get(n)
    if a.do == 'look':
        render(os.path.abspath(a.out or os.path.join(kit.WORK, 'look', f'{a.id}-{a.view}.png')), tuple(map(int, a.size.split('x'))), a.spp or 24, a.view)
    else:
        import bake; bake.run(a.id, mod, a.res, a.spp or 14)
    print('DONE', f'{time.time() - t:.0f}s', flush=True)


if __name__ == '__main__':
    main()
