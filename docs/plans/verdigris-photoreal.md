# Verdigris, photographed (2026-12-24)

The owner's order: make Verdigris completely photorealistic; build without minding the rendering limits, then optimize at the very end; leave the videos as
they were filmed. The walk, the doors, the benches, the story animations and intros, and the 3D Off game's rules are unchanged. Sources and authors:
`public/textures/verdigris/LICENSE.md`.

## What was built

| Part | How | Where |
|---|---|---|
| Sky | A photographed evening sky (4096 x 1024, stored as the root of its light), its sun turned to the world's; the mist takes its colour from the same picture | `verdigris/atmosphere.js` |
| Water | A mirror of the world with ripples, weed and depth in it, and duckweed on it | `verdigris/water.js`, `gpu/mirror.js` |
| Masonry | Rubble courses, dressed quoins and copings, brick vaults, worn flags; a ray walks into the joints near the eye; algae, damp, moss, salt and leaks follow the water line and the weather side | `verdigris/skin.js`, `terrain.js` |
| Timber, metal, cloth | Scanned boards, oak, bark, green copper, chipped paint, iron, rust and sacking, each at its true size | `verdigris.js` `initMaterials` |
| Growth | Reeds (straps near, cards far), ivy, grass, sedge, dead leaves, and trees drawn from scanned ones | `verdigris/growth.js` |
| Props | Eighteen scanned objects on one sheet (barrels, crates, lanterns, stumps, rocks), with colliders where one can be walked into | `props.js`, `plant.js`, `world-data/verdigris-props.json` |
| Rooms | Turned glassware, coopered vats, riveted tanks, a detailed cased instrument, an open rafter roof in the keep; the eye opens indoors | `stations.js`, `verdigris.js` `adaptEye` |
| Far country | A tower, a domed chapel, trestles and a broken aqueduct, in the mist | `plant.js` `buildFarCountry` |

The pictures are ready before the world is shown (`prepare()`, called from `stage.js`). With no pictures (Node checks) every skin falls back to the mean colour
of its scan (`userData.skinMean`), which the light bake and the pixel map read. A floor buried under the keep's hall by the old solid wall courses was fixed on
the way: the courses are rings now (`terrain.js` `band`).

## The optimizing, done last

- **Memory.** 956 MB of pictures on the GPU came down to 358 MB: 2048 only for the walls, the boards, the props' sheet, the plants and the trees, 1024 for the
  rest. A phone takes `real/small/`, a quarter of that. On disk the folder went from 67 MB to 24 MB.
- **Drawing.** 555 draws and 888k triangles for the whole world, inside the old limits of 566 and 900k: props merged over 60 m squares, the drift and the
  far country merged, a coarser bed under the water. A room's things are drawn only when they can be seen; grass and leaves only as far as they can be made out.
- **Mirror.** Half size, every other frame, without the bed, the boards, the rooms or anything small; not drawn from a room or a stair.
- **Shading.** The ray into the joints takes 10 steps and ends at 11 m; no relief in the mirror; anisotropy 4, not 8.

At the landing stage a frame now takes about 435 draws and 1.6 million triangles with its shadow and mirror, against about 350 and 0.54 million before this
work. **No frame time has been measured on a real GPU**; that is worth doing on the slowest desktop the game supports.

## Checked

Stills were looked at in the WebGL 2 build only (desktop and phone sizes), where only the three nearest lamps are lit. The desktop WebGPU picture (every lamp
lit, TRAA, occlusion) **has not been seen**. If the rooms look too bright there, `adaptEye` in `verdigris.js` is the one number to turn.

## Tools

`python3 -I tools/scans/prep_verdigris.py <downloads> public/textures/verdigris/real [part…]`, `node tools/scans/prep_verdigris_props.mjs <downloads>
public/textures/verdigris/real src/three/world-data/verdigris-props.json` and `node tools/scans/render_trees.mjs <downloads> <out>` remake the files.
`node tools/photo-stills.mjs <outdir> <views> --world=verdigris` takes stills.
