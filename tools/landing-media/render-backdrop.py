"""render-backdrop.py — Renders the cinematic landing page backdrop photo (public/art/landing-bg.jpg) in Blender.

100% procedural code: deep starfield with a faint dust band, a sweeping planetary horizon
with multi-scale terrain, drifting cloud layers, a grazing atmospheric limb glow, and a
distant crescent moon. Composed with calm negative space in the center so the landing card
reads effortlessly without clutter, while framing the viewport in warm cinematic light.

Run:
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P tools/landing-media/render-backdrop.py
"""
import bpy
import math
import os
import sys
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT_PATH = os.path.join(ROOT, 'public', 'art', 'landing-bg.jpg')


def rgb(hex_str):
    h = hex_str.lstrip('#')
    vals = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    # sRGB to linear
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in vals)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def build_space_world(scene):
    """Deep obsidian space with realistic multi-scale stars and a subtle dusty Milky Way band."""
    W = bpy.data.worlds.new('AvalonSpace')
    scene.world = W
    W.use_nodes = True
    N, L = W.node_tree.nodes, W.node_tree.links
    N.clear()

    out = N.new('ShaderNodeOutputWorld')
    bg = N.new('ShaderNodeBackground')
    L.new(bg.outputs['Background'], out.inputs['Surface'])

    tc = N.new('ShaderNodeTexCoord')

    def M(op, a, b):
        n = N.new('ShaderNodeMath')
        n.operation = op
        for i, x in enumerate((a, b)):
            if isinstance(x, (int, float)):
                n.inputs[i].default_value = x
            else:
                L.new(x, n.inputs[i])
        return n.outputs[0]

    def noise(scale, detail=8, rough=0.62, src=None):
        n = N.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = detail
        n.inputs['Roughness'].default_value = rough
        L.new(src or tc.outputs['Generated'], n.inputs['Vector'])
        return n.outputs['Fac']

    # Three layers of pinpoint stars: rare bright, medium, faint dust
    tot = None
    for scale, width, power, exp in (
        (85.0, 0.048, 7.0, 16.0),
        (195.0, 0.085, 1.35, 8.0),
        (420.0, 0.145, 0.28, 5.5),
    ):
        v = N.new('ShaderNodeTexVoronoi')
        v.inputs['Scale'].default_value = scale
        L.new(tc.outputs['Generated'], v.inputs['Vector'])

        q = N.new('ShaderNodeMapRange')
        q.inputs['From Min'].default_value = 0.0
        q.inputs['From Max'].default_value = width
        q.inputs['To Min'].default_value = 1.0
        q.inputs['To Max'].default_value = 0.0
        L.new(v.outputs['Distance'], q.inputs['Value'])

        sp = N.new('ShaderNodeSeparateColor')
        L.new(v.outputs['Color'], sp.inputs['Color'])

        star = M('MULTIPLY', M('POWER', q.outputs[0], 2.2), M('MULTIPLY', M('POWER', sp.outputs[0], exp), power))
        tot = star if tot is None else M('ADD', tot, star)

    # Subtle diagonal dust band across the upper sky
    sxyz = N.new('ShaderNodeSeparateXYZ')
    L.new(tc.outputs['Generated'], sxyz.inputs['Vector'])
    diag = M('ADD', M('MULTIPLY', sxyz.outputs['X'], 0.42), M('ADD', sxyz.outputs['Z'], -0.08))
    band = M('POWER', 2.71828, M('MULTIPLY', M('MULTIPLY', diag, diag), -16.0))
    dust = M('MULTIPLY', band, M('POWER', noise(3.4, 12, 0.65), 3.2))

    # Very faint deep-space warmth in the dust band
    r_ch = M('ADD', M('MULTIPLY', tot, 0.98), M('MULTIPLY', dust, 0.22))
    g_ch = M('ADD', M('MULTIPLY', tot, 0.96), M('MULTIPLY', dust, 0.19))
    b_ch = M('ADD', M('MULTIPLY', tot, 0.94), M('MULTIPLY', dust, 0.18))

    cr = N.new('ShaderNodeCombineColor')
    L.new(r_ch, cr.inputs['Red'])
    L.new(g_ch, cr.inputs['Green'])
    L.new(b_ch, cr.inputs['Blue'])

    L.new(cr.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 0.72


def make_planet(name, loc, radius, colors, cloud_cover=0.52, seed=2.0,
                air_color='#9ab8d4', air_warm='#e8b57c', air_power=1.15):
    """High-detail procedural planet with surface relief, layered clouds, and two-tone atmospheric limb."""
    lo, mid, hi = colors

    # 1. Surface + cloud material
    m = bpy.data.materials.new(f'{name}_surf')
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    bsdf = next(n for n in N if n.type == 'BSDF_PRINCIPLED')

    tc = N.new('ShaderNodeTexCoord')
    mp = N.new('ShaderNodeMapping')
    mp.inputs['Location'].default_value = (seed * 3.1, seed * 1.7, seed * 5.3)
    mp.inputs['Scale'].default_value = (1.0 / radius, 1.0 / radius, 1.0 / radius)
    L.new(tc.outputs['Object'], mp.inputs['Vector'])

    def noise(scale, detail=14, rough=0.62, warp=0.0, src=None):
        n = N.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = detail
        n.inputs['Roughness'].default_value = rough
        n.inputs['Distortion'].default_value = warp
        L.new(src or mp.outputs['Vector'], n.inputs['Vector'])
        return n.outputs['Fac']

    h = noise(1.85, 15, 0.64, 0.55)
    cr = N.new('ShaderNodeValToRGB')
    e = cr.color_ramp.elements
    e[0].position = 0.38
    e[0].color = (*rgb(lo), 1.0)
    e[1].position = 0.72
    e[1].color = (*rgb(hi), 1.0)
    mid_e = cr.color_ramp.elements.new(0.53)
    mid_e.color = (*rgb(mid), 1.0)
    L.new(h, cr.inputs['Fac'])

    # Swirling atmospheric cloud bands
    sq = N.new('ShaderNodeMapping')
    sq.inputs['Scale'].default_value = (1.0, 1.0, 2.6)
    L.new(mp.outputs['Vector'], sq.inputs['Vector'])
    cl_noise = noise(2.8, 15, 0.68, 0.85, sq.outputs['Vector'])

    cl = N.new('ShaderNodeMapRange')
    cl.interpolation_type = 'SMOOTHSTEP'
    cl.inputs['From Min'].default_value = 0.72 - 0.34 * cloud_cover
    cl.inputs['From Max'].default_value = 0.92 - 0.28 * cloud_cover
    cl.inputs['To Min'].default_value = 0.0
    cl.inputs['To Max'].default_value = 0.88
    L.new(cl_noise, cl.inputs['Value'])

    mx = N.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    L.new(cl.outputs['Result'], mx.inputs['Factor'])
    L.new(cr.outputs['Color'], mx.inputs[6])
    mx.inputs[7].default_value = (*rgb('#e5e0d8'), 1.0)
    L.new(mx.outputs[2], bsdf.inputs['Base Color'])

    # Smooth ocean specular, matte land/clouds
    rough_map = N.new('ShaderNodeMapRange')
    rough_map.inputs['From Min'].default_value = 0.36
    rough_map.inputs['From Max'].default_value = 0.52
    rough_map.inputs['To Min'].default_value = 0.28
    rough_map.inputs['To Max'].default_value = 0.88
    L.new(h, rough_map.inputs['Value'])
    L.new(rough_map.outputs['Result'], bsdf.inputs['Roughness'])
    bsdf.inputs['Specular IOR Level'].default_value = 0.26

    bp = N.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.28
    bp.inputs['Distance'].default_value = radius * 0.015
    L.new(h, bp.inputs['Height'])
    L.new(bp.outputs['Normal'], bsdf.inputs['Normal'])

    bpy.ops.mesh.primitive_uv_sphere_add(segments=192, ring_count=96, radius=radius, location=loc)
    obj = bpy.context.object
    obj.name = name
    bpy.ops.object.shade_smooth()
    obj.data.materials.append(m)

    # 2. Single seamless atmospheric shell (smooth Fresnel limb scattering, zero banding)
    if air_power > 0:
        a = bpy.data.materials.new(f'{name}_air')
        a.use_nodes = True
        a.surface_render_method = 'BLENDED'
        a.use_backface_culling = True
        N2, L2 = a.node_tree.nodes, a.node_tree.links
        N2.clear()

        out2 = N2.new('ShaderNodeOutputMaterial')
        lw = N2.new('ShaderNodeLayerWeight')
        lw.inputs['Blend'].default_value = 0.45

        ramp = N2.new('ShaderNodeValToRGB')
        ramp.color_ramp.interpolation = 'B_SPLINE'
        el = ramp.color_ramp.elements
        el[0].position = 0.36
        el[0].color = (0.0, 0.0, 0.0, 1.0)
        el[1].position = 1.0
        el[1].color = (0.0, 0.0, 0.0, 1.0)
        pk = ramp.color_ramp.elements.new(0.78)
        pk.color = (min(1.0, 0.68 * air_power),) * 3 + (1.0,)
        tail = ramp.color_ramp.elements.new(0.92)
        tail.color = (min(1.0, 0.16 * air_power),) * 3 + (1.0,)
        L2.new(lw.outputs['Facing'], ramp.inputs['Fac'])

        # Cool sky-blue upper atmosphere blending gently into warm sunlight near the surface
        col_ramp = N2.new('ShaderNodeValToRGB')
        col_ramp.color_ramp.interpolation = 'B_SPLINE'
        ce = col_ramp.color_ramp.elements
        ce[0].position = 0.42
        ce[0].color = (*rgb(air_warm), 1.0)
        ce[1].position = 0.86
        ce[1].color = (*rgb(air_color), 1.0)
        L2.new(lw.outputs['Facing'], col_ramp.inputs['Fac'])

        df = N2.new('ShaderNodeBsdfDiffuse')
        L2.new(col_ramp.outputs['Color'], df.inputs['Color'])
        tr = N2.new('ShaderNodeBsdfTransparent')
        ms = N2.new('ShaderNodeMixShader')
        L2.new(ramp.outputs['Color'], ms.inputs['Fac'])
        L2.new(tr.outputs['BSDF'], ms.inputs[1])
        L2.new(df.outputs['BSDF'], ms.inputs[2])
        L2.new(ms.outputs['Shader'], out2.inputs['Surface'])

        bpy.ops.mesh.primitive_uv_sphere_add(segments=220, ring_count=110, radius=radius * 1.028, location=loc)
        atmo = bpy.context.object
        atmo.name = f'{name}_atmo'
        bpy.ops.object.shade_smooth()
        atmo.data.materials.append(a)
        atmo.visible_shadow = False
        atmo.parent = obj
        atmo.location = (0, 0, 0)

    return obj


def aim(obj, frm, to):
    obj.location = Vector(frm)
    direction = Vector(to) - Vector(frm)
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def main():
    clear_scene()
    scene = bpy.context.scene

    # Engine: EEVEE (fast, crisp, filmic — same engine used for Avalon briefing films)
    scene.render.engine = 'BLENDER_EEVEE'
    scene.eevee.taa_render_samples = 64
    scene.eevee.use_raytracing = True

    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 92

    # AgX filmic color management
    scene.view_settings.view_transform = 'AgX'
    try:
        scene.view_settings.look = 'AgX - Medium High Contrast'
    except Exception:
        pass
    scene.view_settings.exposure = 0.22

    build_space_world(scene)

    # Primary world: sweeping luminous horizon curving gracefully across the lower frame,
    # keeping the upper-center calm and dark behind the landing card.
    # Blender coordinates: X right, Y forward (into screen), Z up.
    main_planet = make_planet(
        'AvalonHorizon',
        loc=(135.0, 800.0, -545.0),
        radius=580.0,
        colors=('#0d2433', '#2d535e', '#b59f80'),
        cloud_cover=0.58,
        seed=2.4,
        air_color='#82b4dc',
        air_warm='#e8b87d',
        air_power=1.25,
    )
    main_planet.rotation_euler = (0.32, -0.16, 0.72)

    # Distant quiet crescent moon tucked softly into the upper-left third
    moon = make_planet(
        'DistantMoon',
        loc=(-380.0, 1020.0, 195.0),
        radius=40.0,
        colors=('#2a2623', '#5c534a', '#a89c8c'),
        cloud_cover=0.0,
        seed=7.1,
        air_color='#8f9aa6',
        air_warm='#c9a984',
        air_power=0.14,
    )
    moon.rotation_euler = (0.2, 0.5, 1.1)

    # Grazing warm sun from the right so the planetary limb and swirling clouds gleam cleanly
    sun_data = bpy.data.lights.new('OrbitalSun', 'SUN')
    sun_data.energy = 6.2
    sun_data.color = rgb('#fff0da')
    sun_data.angle = math.radians(1.0)
    sun_obj = bpy.data.objects.new('OrbitalSun', sun_data)
    scene.collection.objects.link(sun_obj)
    aim(sun_obj, (150.0, 35.0, 56.0), (0.0, 0.0, 0.0))

    # Very soft cool bounce light so the dark side isn't crushed pure black
    fill_data = bpy.data.lights.new('StarBounce', 'SUN')
    fill_data.energy = 0.08
    fill_data.color = rgb('#6c86a8')
    fill_obj = bpy.data.objects.new('StarBounce', fill_data)
    scene.collection.objects.link(fill_obj)
    aim(fill_obj, (-90.0, -60.0, 30.0), (0.0, 0.0, 0.0))

    # Camera: wide cinematic 32mm lens looking gently across the orbital horizon
    cam_data = bpy.data.cameras.new('LandingCam')
    cam_data.lens = 32.0
    cam_data.clip_start = 1.0
    cam_data.clip_end = 5000.0
    cam_obj = bpy.data.objects.new('LandingCam', cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj
    aim(cam_obj, (0.0, 0.0, 0.0), (0.0, 100.0, 4.0))

    # Subtle compositor glare (gentle atmospheric bloom on the sunlit limb, no neon)
    scene.use_nodes = True
    try:
        tree = scene.node_tree
        if tree:
            N, L = tree.nodes, tree.links
            rl = next((n for n in N if n.type == 'R_LAYERS'), None)
            comp = next((n for n in N if n.type == 'COMPOSITE'), None)
            if rl and comp:
                glare = N.new('CompositorNodeGlare')
                glare.glare_type = 'FOG_GLOW'
                glare.quality = 'HIGH'
                glare.mix = -0.35
                glare.threshold = 0.85
                glare.size = 7
                L.new(rl.outputs['Image'], glare.inputs['Image'])
                L.new(glare.outputs['Image'], comp.inputs['Image'])
    except Exception:
        pass

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    scene.render.filepath = OUT_PATH
    bpy.ops.render.render(write_still=True)
    print(f'Rendered {OUT_PATH}')


if __name__ == '__main__':
    main()
