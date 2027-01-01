# Lodestone, photographed

Started 2026-12-26. The order: "the 3D world of Lodestone does not look or feel very impressive. Upgrade existing structures and build lots of new
detailed 3D structures. Make the world completely photorealistic. Optimize the rendering at the very end. Don't refilm the videos."

## The place

A gorge cut down through banded iron, as at Karijini: rust-red shale and blue-grey iron in level beds, broken along square joints into ledges and
overhangs, dust lying on every shelf, black varnish run down from the rim. It is late afternoon; the sun comes over the west wall and lights the top of
the east one, and the gorge is lit by what comes back off it. The Fifth sorted magnetic ore here, so the gorge is strung with their works: an ore railway
crosses it on steel, a headframe turns over it, a mill steps down the tableland beside it, a ropeway carries buckets over the hollow, and in the pothole at
its foot a ring crane hangs its lifting magnet over the Coil.

What no other world has: rock on both sides and iron overhead.

## What was wrong

Square trenches with stripes painted on, one flat colour turned up too far, a brown procedural sky, too dark to read, flat ceilings, an empty hollow and
an empty pothole.

## What does not change

The walk (`canyon-plan.js`): its floor, its alcoves, its edge, the benches' places, the crew's posts, the guide's way. `verify:lodestone` holds them.

## How it is made

| Part | Where | What |
| --- | --- | --- |
| Rock | `tools/scans/gen_lodestone_rock.py` -> `real/rock.bin`; `lodestone/rock-mesh.js` | The canyon carved out of a 3D field (beds, joints, bulges, overhangs, alcoves), decimated in Blender, with its own shade in every vertex |
| Surfaces | `tools/scans/prep_lodestone_real.py`; `pictures.js`, `skin.js`, `wardrobe.js` | CC0 photographs by true size; the beds, the varnish and the dust laid over them by where they are in the world |
| Sky, sun, air | `atmosphere.js` | One photographed sky lights everything; dust haze |
| Kit | `build.js` | The harbour's forge (`mirrowen/forge.js`) without its snow, with riveted girders, trusses, conveyors, stairs, track |
| Hosts | `stations.js` | The seven alcoves' machinery; the last, the lamp room of `q9-bands`, is furnished by `lamp-room.js` |
| Works | `plant.js`, `works.js`, `pothole.js`, `camp.js`, `far.js`, `growth.js` | The new structures |

## Structures

Upgraded: the pad, the lamp posts, the canyon lamps and their conduit, the Coil's cable, the rockfall, the pothole's yard, the ropeway, the butte, the
conveyor, all six hosts.

New: the ore railway over the canyon with its train, the headframe with turning sheaves and its winding house, the mill with its chimneys, tanks and
thickeners, the working ropeway over the hollow, footbridges, pipe bridges and a rope bridge, pipes and cable down the walls, a winch house on the cliff, the
ring crane with its magnet, the pothole's galleries, control cabin, separators, transformers and chute, the site camp in the hollow (ore truck, crawler crane,
office, fuel point, stores), a bucket-wheel digger, stockpiles with a stacker, a water tower, pylons, a radio mast, old workings, quiver trees, grass, dead wood.

## Progress

- [x] Study, assets chosen and fetched
- [x] Rock, sky, light, materials
- [x] Existing structures rebuilt
- [x] New structures
- [x] Renders inspected, defects fixed
- [x] Optimized
- [x] Re-baked, checked, built

## What it costs

Draw calls and thousands of triangles for a whole frame, all passes, from `tools/photo-stills.mjs`.

| View | Before the rebuild | As built | Optimized |
| --- | --- | --- | --- |
| Spawn, desktop | 160 / 626 | 744 / 5885 | 217 / 1318 |
| Spawn, phone | not measured | 170 / 3079 | 173 / 624 |

What did it: scanned trees and loose stones thinned by size (2.5 million triangles), the ground drawn finely only near the walk, one mesh per material a square,
alcoves and the pothole put away behind rock, a light version for phones and WebGL.
