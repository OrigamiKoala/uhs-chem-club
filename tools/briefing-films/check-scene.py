"""check-scene.py: stands in every shot without filming it, and lists what a changed world has broken. Runs inside Blender; see README.md.

  blender -b --factory-startup -P tools/briefing-films/check-scene.py -- unit07 [unit08 ...]

It says when a person's lowest point is off the ground under them (floating or sunk), when the camera is inside or right up against something, and when
something stands between the camera and the people. It also writes down where each camera stood (cameras.json), so run it after moving a shot and before the world is exported again: the export paints finest
there. It cannot tell a kneeling, climbing or lying pose from a mistake, or a wall that is meant to frame a
shot: read each line, look at a still, and then decide.
"""
import bpy, sys, os, json, importlib
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import kit

OFF, NEAR = 0.07, 0.35    # metres
GLB = os.path.join(HERE, '.work', 'glb')
people = []
_init = kit.Person.__init__


def init(self, *a, **kw): _init(self, *a, **kw); people.append(self)


kit.Person.__init__ = init
spec = json.load(open(os.path.join(kit.ROOT, 'src/ui/cutscene/films.json')))
for id in sys.argv[sys.argv.index('--') + 1:]:
    mod = importlib.import_module('films.' + id)
    for n, shot in enumerate(spec['films'][id]['shots'], 1):
        parts, eyes = mod.SHOTS[n - 1], []
        for scene, dur in ([(parts, shot['dur'])] if callable(parts) else parts):
            people.clear()
            k, update = scene(lambda *w, **kw: kit.Kit(GLB, *w, **kw), dur)
            said = set()
            for t in (0.0, dur * 0.35, dur * 0.7, dur - 0.05):
                k.frame(t, update); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
                if k.key and k.eye: eyes.append([k.key, *(round(float(v), 2) for v in k.eye)])
                body = {p.data.name for q in people for p in q.obj.children if p.type == 'MESH'}
                skin = lambda o: o.type == 'MESH' and o.data.name in body

                def ray(o, to, far=None):
                    """First solid thing on the way that is not a person."""
                    d = to - o; left = far or d.length; d.normalize()
                    for _ in range(400):
                        hit, loc, nn, f, ob, m = k.s.ray_cast(dg, o, d, distance=left)
                        if not hit: return None
                        if not (skin(ob) or ob.hide_render or not ob.visible_shadow or ob.name.startswith(('plume', 'bits', 'cloak', 'fog', 'lens'))): return loc, ob
                        left -= (loc - o).length + 0.0002; o = loc + d * 0.0002
                        if left <= 0: return None

                def tell(what, line):
                    if what not in said: said.add(what); print(f'CHECK {id} shot {n} {scene.__name__} at {t:.1f} s: {line}', flush=True)
                eye = k.s.camera.matrix_world.translation.copy(); q = k.s.camera.matrix_world.to_quaternion()
                for name, d in (('ahead', (0, 0, -1)), ('left', (-0.5, 0, -1)), ('right', (0.5, 0, -1)), ('below', (0, -0.3, -1)), ('above', (0, 0.3, -1))):
                    h = ray(eye, eye + q @ Vector(d), NEAR)
                    if h: tell('near' + name, f'{h[1].name} is {(h[0] - eye).length:.2f} m from the camera, {name}')
                for i, p in enumerate(people):
                    v = np.concatenate([np.array([w.co for w in o.data.vertices]) for o in p.obj.children if o.type == 'MESH']); low = v[v[:, 2].argmin()]
                    head = Vector(v[v[:, 2].argmax()].tolist()); foot = Vector(low.tolist())
                    h = ray(foot + Vector((0, 0, 0.9)), foot - Vector((0, 0, 3)))
                    gap = foot.z - h[0].z if h else 9
                    who = f'person {i + 1} ({p.obj.name})'
                    if abs(gap) > OFF: tell(f'foot{i}', f'{who} is {abs(gap):.2f} m {"above" if gap > 0 else "below"} {h[1].name if h else "anything within 3 m"}, at {foot.x:.1f}, {foot.z:.2f}, {-foot.y:.1f}')
                    from bpy_extras.object_utils import world_to_camera_view as view
                    c = view(k.s, k.s.camera, head)
                    if 0 < c.x < 1 and 0 < c.y < 1 and c.z > 0:
                        b = ray(eye, head)
                        if b: tell(f'hid{i}', f'{b[1].name} hides the head of {who}, {(b[0] - eye).length:.1f} m from the camera')
        kit.note_cameras(id, n, eyes)
print('CHECK done', flush=True)
