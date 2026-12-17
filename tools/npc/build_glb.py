"""
build_glb.py - Blender side of the crew model build. Run by build-models.mjs, never by hand:

  Blender -b --factory-startup --python tools/npc/build_glb.py -- avatar <fbx> <prepdir> <prefix> <out.glb> <out.lite.glb>
  Blender -b --factory-startup --python tools/npc/build_glb.py -- clips <out.glb> <body.fbx> <name>=<fbx> [<name>=<fbx> ...]

AVATAR: imports the Rocketbox FBX, drops the Biped footstep helper, rebuilds every material as a plain
glTF PBR material from the prepared textures (colour, normal, metal/rough; alpha where the colour has it)
and exports the mesh and its skeleton with no animation. The lite file is the same body with the mesh
decimated to half and the handset textures.

CLIPS: imports a body's FBX for its skeleton, then each clip's FBX; the body's skeleton is made to follow
the clip's bone by bone in world space and that is baked as one NLA track named for the clip (each clip
file has its own rest pose, so its raw numbers cannot be moved across). It exports the skeleton with one glTF animation per track. A clip captured moving
(`walk*`) has its travel taken off the root (the armature object's horizontal location) so it plays in
place; how far it travelled per second is printed as `SPEED <name> <m/s> <seconds>` for the manifest.
Every clip prints `CLIP <name> <seconds>`.
"""
import bpy
import os
import sys

argv = sys.argv[sys.argv.index('--') + 1:]
mode = argv[0]


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def import_fbx(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=path)
    return [o for o in bpy.data.objects if o not in before]


def drop_helpers(objs):
    for o in list(objs):
        if o.type == 'EMPTY':
            bpy.data.objects.remove(o, do_unlink=True)


def fcurves_of(action):
    """Every F-curve of an action, layered (Blender 4.4+) or flat."""
    out = []
    layers = getattr(action, 'layers', None)
    if layers:
        for layer in layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    out.extend(bag.fcurves)
    if not out and hasattr(action, 'fcurves'):
        out.extend(action.fcurves)
    return out


def remove_fcurve(action, fc):
    layers = getattr(action, 'layers', None)
    if layers:
        for layer in layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    if fc in list(bag.fcurves):
                        bag.fcurves.remove(fc)
                        return
    action.fcurves.remove(fc)


def image(path, non_color=False):
    img = bpy.data.images.load(path)
    if non_color:
        img.colorspace_settings.name = 'Non-Color'
    return img


def make_material(name, prep, part, lite):
    tag = '.lite' if lite else ''
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    outp = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs['BSDF'], outp.inputs['Surface'])

    col = nt.nodes.new('ShaderNodeTexImage')
    col.image = image(os.path.join(prep, f'{part}_color{tag}.png'))
    nt.links.new(col.outputs['Color'], bsdf.inputs['Base Color'])
    if col.image.channels == 4 and col.image.depth >= 32:
        nt.links.new(col.outputs['Alpha'], bsdf.inputs['Alpha'])

    nrm = nt.nodes.new('ShaderNodeTexImage')
    nrm.image = image(os.path.join(prep, f'{part}_normal{tag}.png'), non_color=True)
    nmap = nt.nodes.new('ShaderNodeNormalMap')
    nt.links.new(nrm.outputs['Color'], nmap.inputs['Color'])
    nt.links.new(nmap.outputs['Normal'], bsdf.inputs['Normal'])

    orm = nt.nodes.new('ShaderNodeTexImage')
    orm.image = image(os.path.join(prep, f'{part}_orm{tag}.png'), non_color=True)
    sep = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(orm.outputs['Color'], sep.inputs['Color'])
    nt.links.new(sep.outputs['Green'], bsdf.inputs['Roughness'])
    nt.links.new(sep.outputs['Blue'], bsdf.inputs['Metallic'])
    return mat


def export(path, objs, animations):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    kw = dict(
        filepath=path, export_format='GLB', use_selection=True,
        export_yup=True, export_apply=False, export_skins=True,
        export_image_format='WEBP', export_image_quality=85,
        export_materials='EXPORT', export_extras=False,
        export_animations=animations,
    )
    if animations:
        kw.update(
            export_animation_mode='NLA_TRACKS', export_force_sampling=True,
            export_optimize_animation_size=False, export_reset_pose_bones=True,
            export_frame_step=1,
        )
    bpy.ops.export_scene.gltf(**kw)


if mode == 'avatar':
    fbx, prep, prefix, out_full, out_lite = argv[1:6]
    for lite, out in ((False, out_full), (True, out_lite)):
        reset()
        objs = import_fbx(fbx)
        drop_helpers(objs)
        arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
        meshes = [o for o in bpy.data.objects if o.type == 'MESH']
        if arm.animation_data:
            arm.animation_data_clear()
        for a in list(bpy.data.actions):
            bpy.data.actions.remove(a)
        for me_obj in meshes:
            if me_obj.animation_data:
                me_obj.animation_data_clear()
            for slot in me_obj.material_slots:
                old = slot.material
                part = old.name[len(prefix) + 1:] if old and old.name.startswith(prefix + '_') else None
                if part is None:
                    raise SystemExit(f'unexpected material {old.name if old else None}')
                slot.material = make_material(f'{prefix}_{part}', prep, part, lite)
            if lite:
                bpy.context.view_layer.objects.active = me_obj
                dec = me_obj.modifiers.new('decimate', 'DECIMATE')
                dec.ratio = 0.5
                dec.use_collapse_triangulate = True
                while me_obj.modifiers.find('decimate') > 0:
                    bpy.ops.object.modifier_move_up(modifier='decimate')
                bpy.ops.object.modifier_apply(modifier='decimate')
            tris = sum(len(p.vertices) - 2 for p in me_obj.data.polygons)
            print(f'MESH {me_obj.name} tris={tris} lite={lite}')
        export(out, [arm, *meshes], animations=False)
        print(f'WROTE {out} {os.path.getsize(out)}')

elif mode == 'clips':
    out = argv[1]
    rest_fbx = argv[2]
    pairs = [a.split('=', 1) for a in argv[3:]]
    reset()
    # The skeleton the clips are baked onto is a body's own (its FBX), so what is exported matches the bodies.
    objs = import_fbx(rest_fbx)
    base = next(o for o in objs if o.type == 'ARMATURE')
    for o in objs:
        if o is not base:
            bpy.data.objects.remove(o, do_unlink=True)
    if base.animation_data:
        base.animation_data_clear()
    for a in list(bpy.data.actions):
        bpy.data.actions.remove(a)
    base.animation_data_create()
    rest_matrix = base.matrix_world.copy()
    scene = bpy.context.scene
    for name, fbx in pairs:
        objs = import_fbx(fbx)
        # The importer sets the scene's rate from the file (Rocketbox: 30 fps); read it after.
        fps = scene.render.fps / scene.render.fps_base
        arm = next(o for o in objs if o.type == 'ARMATURE')
        act = arm.animation_data.action if arm.animation_data else None
        if act is None:
            raise SystemExit(f'{fbx}: no action on the armature')
        f0, f1 = act.frame_range
        seconds = (f1 - f0) / fps
        # Take the travel off the root: the armature object's location in Blender's ground plane (x, y).
        for fc in list(fcurves_of(act)):
            if fc.data_path == 'location' and fc.array_index in (0, 1):
                ks = [k.co[1] for k in fc.keyframe_points]
                travel = ks[-1] - ks[0]
                if name.startswith('walk') and fc.array_index == 1:
                    print(f'SPEED {name} {abs(travel) / seconds:.4f} {seconds:.4f}')
                remove_fcurve(act, fc)
        print(f'CLIP {name} {seconds:.4f}')
        # Each clip file has its own rest skeleton (a different bind pose), and a bone's pose rotation is
        # stored relative to that rest. Moving the action's numbers onto another skeleton bent the standing
        # clips' legs and pitched the body forward. Instead the body's skeleton follows the clip's skeleton
        # bone by bone in world space, and that is baked: the same pose, in the body's own rest.
        oc = base.constraints.new('COPY_TRANSFORMS')
        oc.target = arm
        for pb in base.pose.bones:
            if pb.name not in arm.pose.bones:
                continue
            c = pb.constraints.new('COPY_ROTATION')
            c.target = arm
            c.subtarget = pb.name
            if pb.parent is None:
                c = pb.constraints.new('COPY_LOCATION')
                c.target = arm
                c.subtarget = pb.name
        scene.frame_start, scene.frame_end = int(f0), int(f1)
        bpy.ops.object.select_all(action='DESELECT')
        base.select_set(True)
        bpy.context.view_layer.objects.active = base
        bpy.ops.object.mode_set(mode='POSE')
        bpy.ops.nla.bake(frame_start=int(f0), frame_end=int(f1), only_selected=False, visual_keying=True,
                         clear_constraints=True, use_current_action=False, bake_types={'POSE', 'OBJECT'})
        bpy.ops.object.mode_set(mode='OBJECT')
        baked = base.animation_data.action
        base.animation_data.action = None
        for o in objs:
            if o.animation_data:
                o.animation_data_clear()
            bpy.data.objects.remove(o, do_unlink=True)
        for a in list(bpy.data.actions):
            if a is not baked and not a.use_fake_user:
                bpy.data.actions.remove(a)
        baked.name = name
        baked.use_fake_user = True
        track = base.animation_data.nla_tracks.new()
        track.name = name
        strip = track.strips.new(name, int(baked.frame_range[0]), baked)
        if hasattr(strip, 'action_slot') and getattr(baked, 'slots', None):
            strip.action_slot = baked.slots[0]
        track.mute = False
    # The body's pose at rest, not the last clip's last frame.
    for pb in base.pose.bones:
        pb.matrix_basis.identity()
    base.matrix_world = rest_matrix
    export(out, [base], animations=True)
    print(f'WROTE {out} {os.path.getsize(out)}')
