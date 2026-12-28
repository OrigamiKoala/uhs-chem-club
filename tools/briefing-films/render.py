"""render.py: runs inside Blender and writes a film's frames. Called by make.mjs; see README.md.

  blender -b --factory-startup -P render.py -- --id unit07 --glb <dir> --out <dir> [--shots 1,3] [--stills 0.5,2] [--scale 0.5]

A frame already on disk is skipped, so a stopped render picks up where it was. --stills renders only those times.
"""
import bpy, sys, os, json, time, importlib

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import kit

a = sys.argv[sys.argv.index('--') + 1:]
opt = {a[i][2:]: a[i + 1] for i in range(0, len(a), 2)}
spec = json.load(open(os.path.join(kit.ROOT, 'src/ui/cutscene/films.json')))
FPS = spec['fps']
film = spec['films'][opt['id']]
mod = importlib.import_module('films.' + opt['id'])
shots = [int(s) for s in opt['shots'].split(',')] if opt.get('shots') else range(1, len(film['shots']) + 1)
os.makedirs(opt['out'], exist_ok=True)


for n in shots:
    dur = film['shots'][n - 1]['dur']
    if opt.get('stills'): times = [(f's{n}_t{x}', float(x)) for x in opt['stills'].split(',')]
    else: times = [(f's{n}_{i:04d}', i / FPS) for i in range(round(dur * FPS))]
    path = lambda name: os.path.join(opt['out'], name + '.jpg')
    todo = [(nm, t) for nm, t in times if opt.get('stills') or not os.path.exists(path(nm))]
    if not todo: continue
    # One shot can be a run of short scenes under one line: a list of (scene, seconds), each with its own set and its own clock.
    parts = mod.SHOTS[n - 1]
    if callable(parts): parts = [(parts, dur)]
    starts = [sum(s for _, s in parts[:i]) for i in range(len(parts))]
    built, eyes = None, []
    for nm, at in todo:
        t1 = time.time()
        i = max(j for j, s in enumerate(starts) if at >= s - 1e-6)
        if i != built:
            k, update = parts[i][0](lambda *w, **kw: kit.Kit(opt['glb'], *w, **kw), parts[i][1])
            k.s.render.resolution_percentage = int(100 * float(opt.get('scale', 1)))
            if opt.get('samples'): k.s.eevee.taa_render_samples = int(opt['samples'])
            built = i
            print(f'SHOT {n} set in {time.time() - t1:.1f}s', flush=True)
        t = at - starts[i]
        k.frame(t, update)
        if k.key and k.eye: eyes.append([k.key, *(round(v, 2) for v in k.eye)])
        # Written under another name first: a render stopped half way never leaves a broken frame behind.
        k.s.render.filepath = path('tmp')
        bpy.ops.render.render(write_still=True)
        os.replace(path('tmp'), path(nm))
        print(f'FRAME {nm} {time.time() - t1:.2f}s', flush=True)
    # A look at one or two moments does not say where the whole shot goes.
    if len(eyes) > 2: kit.note_cameras(opt['id'], n, eyes)
