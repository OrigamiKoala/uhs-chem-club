"""pixel-vess.py: draws Vess's pixel portrait (`src/pixel/vess-portrait.js`) from the figure the videos show, so 3D On and Off have one Vess.

Two steps, both run by `python3 tools/briefing-films/pixel-vess.py` (needs Pillow; Blender as for make.mjs):
  1. inside Blender it films the head and shoulders alone on plain green, evenly lit: mouth shut, half open, open, and eyes closed;
  2. each picture is brought down to 64 x 48, every pixel put to the nearest of a few chosen colours, and outlined.
The background, the lamps and the timing are painted by the scene, not baked here.
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); WORK = os.path.join(os.environ.get('WORK', os.path.join(HERE, '.work')), 'pixel-vess')
POSES = {'rest': (0, 0, 0), 'half': (0.55, 0.2, 0), 'open': (1.15, 0.1, 0), 'shut': (0, 0, 1)}   # jaw, how round the lips are, eyelids


def film():
    sys.path.insert(0, HERE)
    import bpy, kit
    from loops import vess
    k, update = vess.talk(lambda *w, **q: kit.Kit(WORK, *w, **q), 8); update(0)
    s = k.s; s.render.resolution_x, s.render.resolution_y = 1024, 768; s.render.image_settings.file_format = 'PNG'; s.eevee.taa_render_samples = 24
    for o in s.collection.objects:
        if o.type in ('MESH', 'CURVE') and o.parent not in k.cast: o.hide_render = True
    # Plain green behind, seen by the lens only, so none of it falls on the figure.
    W = bpy.data.worlds.new('green'); s.world = W; W.use_nodes = True; bg = W.node_tree.nodes['Background']; bg.inputs[0].default_value = (0, 1, 0, 1); lp = W.node_tree.nodes.new('ShaderNodeLightPath'); W.node_tree.links.new(lp.outputs['Is Camera Ray'], bg.inputs[1])
    s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.view_settings.exposure = 0.2; k.cam.data.dof.use_dof = False; k.area((0.1, 1.9, 1.8), (0, 1.6, 0), 9, (1.4, 1.0), '#fff0dc')
    for name, pose in POSES.items(): k.face(*pose); s.render.filepath = os.path.join(WORK, name + '.png'); bpy.ops.render.render(write_still=True)


if '--film' in sys.argv: film()
else:
    import subprocess
    from PIL import Image, ImageFilter
    os.makedirs(WORK, exist_ok=True)
    if '--keep' not in sys.argv: subprocess.run([os.environ.get('BLENDER', '/Applications/Blender.app/Contents/MacOS/Blender'), '-b', '--factory-startup', '-P', os.path.abspath(__file__), '--', '--film'], check=True, stdout=subprocess.DEVNULL)
    W, H = 64, 48; BOX = (118, 62, 966, 698)
    INK = dict(k='#17110f', h='#2c1f19', i='#4b372a', j='#6d533f', a='#55301f', b='#83492f', c='#ad6c46', d='#cf9063', e='#eab98a', f='#8b7a68', g='#b7a893', m='#ddd2bd', t='#5f4a2c', u='#927345', v='#c3a066', n='#1d2023', o='#33383a', p='#6f757c', q='#aab0b4', w='#f2eee2', r='#4f7a68', x='#3d1512')
    RGB = {c: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for c, h in INK.items()}
    def inks(x, y):
        """Which colours may stand where, so the shade of a cheek is never put down as cloth or steel."""
        if y >= 38 and (x < 23 or x > 41 or y > 43 + abs(x - 32) * -0.0 and not 24 <= x <= 40): return 'notuv'
        if y < 12 or (y < 20 and x < 23) or (y < 17 and x > 41): return 'hij'
        if x < 21 or x > 43: return 'nop'
        if y > 42: return 'abc'
        if 33 <= y <= 42 and ((x - 33) / 10) ** 2 + ((y - 37) / 6.2) ** 2 < 1: return 'jfgmxk' if y in (35, 36, 37) and 28 <= x <= 38 else 'jfgm'
        return 'abcde'
    # Drawn by hand on top: what is too small to survive being brought down. (x, y, letters), '.' leaves the pixel alone.
    CUPS = [(15, 18, '.kkkk.'), (14, 19, 'kpqpok'), (14, 20, 'kqponk'), (14, 21, 'kponnk'), (14, 22, 'kponnk'), (14, 23, 'kponnk'), (14, 24, 'kponnk'), (14, 25, 'kopnnk'), (15, 26, 'kkkkk'), (44, 18, 'kkkk'), (43, 19, 'kpqok'), (43, 20, 'kponk'), (43, 21, 'kponk'), (43, 22, 'konnk'), (43, 23, 'konnk'), (43, 24, 'konnk'), (43, 25, 'konnk'), (44, 26, 'kkkk'),
            (18, 27, 'qk'), (18, 28, 'qk'), (19, 29, 'qk'), (20, 30, 'qk'), (21, 31, 'qk'), (22, 32, 'qqk'), (24, 33, 'kkk'), (24, 34, 'kpok'), (24, 35, 'kook'), (25, 36, 'kk')]
    BROW = [(25, 21, 'iiiii'), (24, 22, 'i....i'), (37, 21, 'iiiii'), (36, 22, 'i....')]
    OPEN = BROW + [(25, 23, 'aaaaa'), (25, 24, 'wrkw'), (37, 23, 'aaaaa'), (37, 24, 'wrkw'), (26, 25, 'bbb'), (38, 25, 'bbb')]
    SHUT = BROW + [(25, 23, 'ccccc'), (25, 24, 'aaaaa'), (37, 23, 'ccccc'), (37, 24, 'aaaaa'), (26, 25, 'ccc'), (38, 25, 'ccc')]
    MOUTH = dict(rest=[(30, 36, 'aaaaaaaa')], shut=[(30, 36, 'aaaaaaaa')], half=[(30, 35, '.aaaaaa.'), (30, 36, 'axxxxxxa'), (31, 37, 'bbbbbb')], open=[(30, 34, '.aaaaaa.'), (29, 35, 'axwwwwwxa'), (29, 36, 'axxxxxxxa'), (30, 37, 'axbbbxa'), (31, 38, 'bbbbb')])
    def near(p, allow): return min(allow, key=lambda c: 0.30 * (p[0] - RGB[c][0]) ** 2 + 0.59 * (p[1] - RGB[c][1]) ** 2 + 0.11 * (p[2] - RGB[c][2]) ** 2)
    grids = {}
    for name in POSES:
        im = Image.open(os.path.join(WORK, name + '.png')).convert('RGB').crop(BOX).filter(ImageFilter.MedianFilter(9)); px = im.load(); w, h = im.size
        key = Image.new('L', im.size); key.putdata([0 if g > 1.35 * max(r, b) and g > 90 else 255 for r, g, b in im.getdata()]); mask = key.resize((W, H), Image.BOX)
        flat = Image.composite(im, Image.new('RGB', im.size, (40, 30, 26)), key).resize((W, H), Image.BOX).filter(ImageFilter.UnsharpMask(1.2, 90, 0)); q = flat.load(); m = mask.load()
        G = [['.' if m[x, y] < 110 else near(q[x, y], inks(x, y)) for x in range(W)] for y in range(H)]
        E = [[G[y][x] if G[y][x] != '.' or not any(0 <= x + a < W and 0 <= y + b < H and G[y + b][x + a] != '.' for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))) else 'k' for x in range(W)] for y in range(H)]
        # A lone pixel among others that agree is noise.
        F = [r[:] for r in E]
        for y in range(1, H - 1):
            for x in range(1, W - 1):
                n = [E[y][x - 1], E[y][x + 1], E[y - 1][x], E[y + 1][x]]; top = max(set(n), key=n.count)
                if E[y][x] not in n and n.count(top) >= 3 and top not in '.k': F[y][x] = top
        for x0, y0, row in CUPS + (SHUT if name == 'shut' else OPEN) + MOUTH[name]:
            for i, c in enumerate(row):
                if c != '.': F[y0][x0 + i] = c
        grids[name] = [''.join(r) for r in F]
    if '--png' in sys.argv:
        big = Image.new('RGB', (W * 4, H), (70, 66, 60))
        for i, g in enumerate(grids.values()):
            for y, row in enumerate(g):
                for x, c in enumerate(row):
                    if c != '.': big.putpixel((i * W + x, y), RGB[c])
        big = big.crop((0, 0, W * int(os.environ.get('N', 4)), H)); z = 1440 // big.width; big.resize((big.width * z, H * z), Image.NEAREST).save(os.path.join(WORK, 'sheet.png'))
    def patch(g):
        """Only what differs from the face at rest: [x, y, letters]."""
        out = []
        for y in range(H):
            d = [x for x in range(W) if g[y][x] != grids['rest'][y][x]]
            if d: out.append(f"[{d[0]}, {y}, '{g[y][d[0]:d[-1] + 1]}']")
        return '[' + ', '.join(out) + ']'
    js = os.path.join(ROOT, 'src/pixel/vess-portrait.js'); src = open(js).read(); a, b = '/* made by pixel-vess.py: begin */', '/* end */'
    q = "'"; body = '\n'.join([a, 'const INK = { ' + ', '.join(f"{c}: '{h}'" for c, h in INK.items()) + ' };', 'const REST = [', ',\n'.join('  ' + q + r + q for r in grids['rest']), '];'] + [f'const {n.upper()} = {patch(grids[n])};' for n in ('half', 'open', 'shut')] + [b])
    open(js, 'w').write(src[:src.index(a)] + body + src[src.index(b) + len(b):]); print('wrote', os.path.relpath(js, ROOT))
