# Lanternfall, photographed (2026-12-23)

The owner's order: make Lanternfall completely photorealistic; build without minding the cost, then optimize at the end; leave the story animations and intros as
they were filmed. During the work they added that the outside shapes looked weird, so the land, the banks and the fronts of the rooms were reshaped too. The
walk, the doors, the benches, their pictures and the 3D Off game are unchanged. Sources and authors: `public/textures/lanternfall/LICENSE.md`.

## What was built

| Part | How | Where |
|---|---|---|
| Far country | The measured valley of the Mendenhall Glacier, Alaska, as a polar map seen from the lake: each summit stands at its true angle, though the world ends 850 m out | `lanternfall/vista.js`, `real/far.bin`, `far_c`, `far_n` |
| Sky | Real stars and Milky Way from a night photograph; an aurora of folded curtains whose light also falls on the snow and in the lake | `lanternfall/atmosphere.js` |
| Snow | Wind-cut relief 8 m a tile, scanned grain and glints, trodden snow on the walk, spindrift running over it | `lanternfall/surfaces.js` `groundLook` |
| Lake | Clear ice with fractures, white planes and bubbles at their own depths, and a real mirror of the shore | `surfaces.js` `lakeLook`, `gpu/mirror.js` |
| Glacier | Ice in section: bands, crackle and shells, the light going blue with depth | `surfaces.js` `iceLook` |
| Land | Slopes that blend into each other, no kerb beside the walk, uneven brows over buried rooms, blown banks and boulders at their doors, broken slabs on the lake ridges | `glacier-plan.js`, `ground.js` |
| Rooms | Rough ice and rock cut by hand, log walls, sheet and canvas in the scans; the dome is a weathered skin on battens; an eye that opens indoors | `stations.js`, `lanternfall.js` |
| Props | Thirty-two scanned objects on one sheet and seven scanned stones; masts, tents, sled and posts built to real patterns | `props.js`, `world-data/lanternfall-props.json`, `real/props.bin` |

What Tallow had for this is now shared: `src/three/materials/pictures.js` (one texture object a picture, filled before the world is shown), `skin.js` (scans laid by
world metres) and `pieces.js` (scanned objects). Tallow's own `pictures.js`, `skin.js` and `props.js` only name their files. Lanternfall borrows Tallow's steel, sheet,
timber and canvas, so those are fetched once for both worlds.

## The optimization pass, done last

- **Triangles.** At the landing spot 6.37 million fell to between 1.5 and 1.8 million (0.95 million in the old world); at the lake 1.73 million (1.06 million before). Stones get
  coarser by distance, the far country is eight pieces, and banks, stones and ridges are cut into 48 to 60 m squares so the ones behind you are not drawn.
- **Draws.** Between 292 and 399 at the landing spot (417 in the old world), 381 at the lake (392), 450 on the glacier (552).
- **Rooms.** A room is drawn only from inside it or from in front of its door, and past 45 m only its walls (`lookIn`). Nothing inside a room casts a key-light shadow.
- **Pictures.** 2048 only for snow and glacier ice; the props' sheet 3072, the far country 6144 x 768, the rest 1536 or less. A phone takes `real/small/`, half of each
  side. The trodden snow's shade is read from its height, which also keeps the ground at WebGPU's limit of 16 pictures.

Counts are from the desktop picture in a software renderer (WebGL 2). **No frame time has been measured on a real GPU.**

## Checked

Stills were looked at in the WebGL 2 build only (desktop and phone sizes). The desktop WebGPU picture (every lamp lit, TRAA, occlusion) **has not been seen**; all 141
of Lanternfall's distinct WGSL modules were compiled by Chromium without an error, after correcting one call that the headless check writes with a cube direction (it does
so for every world, in the reading of its stand-in environment). If rooms look too bright there, `adaptEye` in `lanternfall.js` is the one number to turn.

Left as they were: the black capsule, signal balls and blue lecterns outdoors. They belong to the story (`src/three/mystery/props.js`, `src/three/npc/lead-props.js`) and
are shared with the other worlds and the filmed scenes.

## Tools

`python3 -I tools/scans/prep_lanternfall.py <downloads> public/textures/lanternfall/real [part ...]`, `prep_lanternfall_far.py` and `prep_tallow_props.mjs` remake the
files (each says how at its top). `node tools/tallow-stills.mjs <outdir> <views> --world=lanternfall` takes stills.
