"""render-loop.py: runs inside Blender and writes a page loop's frames. Called by make-loops.mjs; see README.md, "Page loops".

  blender -b --factory-startup -P render-loop.py -- --id learn --glb <dir> --out <dir> [--stills 0.5,2] [--scale 0.5]

A shot is `shot(K, dur)` in loops/<file>.py, and returns (k, update) as a film's does. A frame already on disk is skipped.
"""
import bpy, sys, os, json, time, importlib

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import kit

a = sys.argv[sys.argv.index('--') + 1:]
opt = {a[i][2:]: a[i + 1] for i in range(0, len(a), 2)}
spec = json.load(open(os.path.join(kit.ROOT, 'src/ui/loops.json')))
FPS, loop = spec['fps'], spec['loops'][opt['id']]
file, fn = loop['shot'].split(':')
k, update = getattr(importlib.import_module('loops.' + file), fn)(lambda *w, **kw: kit.Kit(opt['glb'], *w, **kw), loop['dur'])
r = k.s.render
r.resolution_x, r.resolution_y = loop['size']
r.resolution_percentage = int(100 * float(opt.get('scale', 1)))
if opt.get('samples'): k.s.eevee.taa_render_samples = k.s.cycles.samples = int(opt['samples'])
os.makedirs(opt['out'], exist_ok=True)
path = lambda name: os.path.join(opt['out'], name + '.jpg')
if opt.get('stills'): todo = [(f't{x}', float(x)) for x in opt['stills'].split(',')]
else: todo = [(n, t) for n, t in ((f'{i:04d}', i / FPS) for i in range(round((loop['dur'] + loop['join']) * FPS))) if not os.path.exists(path(n))]
for nm, t in todo:
    t1 = time.time()
    k.frame(t, update)
    r.filepath = path('tmp')
    bpy.ops.render.render(write_still=True)
    os.replace(path('tmp'), path(nm))
    print(f'FRAME {nm} {time.time() - t1:.2f}s', flush=True)
