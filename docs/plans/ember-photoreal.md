# Ember Reach, photographed (2026-12-23)

The owner's order: make Ember Reach completely photorealistic; build without minding rendering limits, then optimize at the very end; leave the filmed
videos alone. The walk, the doors, the rooms, the benches and their pictures, the crew, the story scenes and the intros are unchanged. Sources and
authors: `public/textures/ember/LICENSE.md`. It follows `tallow-photoreal.md`, and the two worlds now share one library, `src/three/scan/`.

## What was built

| Part | How | Where |
|---|---|---|
| Shared library | Picture store (upload order, phone sizes), skins laid by world metres, packed models. Tallow and Ember are both thin users | `scan/store.js`, `skin.js`, `pieces.js` |
| Land | The plan's height outside the walk is now talus, cliffs and a cone at the angle of repose; that grid is then weathered offline (streams cut in, slopes slid to repose, beds of hard and soft flow) and read back as a height file, a normal map and a map of talus and sun | `caldera-plan.js`, `land.js`, `land-grid.js`, `tools/scans/prep_ember_land.py` |
| Ground | Scoria, talus and jointed basalt laid into one another by height, with roads, wheel ruts, oxidised patches, salts and sulphur by the vents. The sun's shadow past the shadow map is baked | `ground-real.js` |
| Rock faces | Two scanned cliffs stand along every road cut, scanned blocks and boulders lie where they would fall, and two weathered stacks stand on the far floor | `scarps.js`, `rock-real.js` |
| Sky and air | A photographed sky, its sun turned to the world's; the haze is the same picture, blurred, so the far wall fades into what is behind it | `air.js` |
| Lake | Cooled plates torn open along bright cracks, drifting; its light falls on the ground and rock near it | `lake.js` |
| Skins | One picture pair a material family, two readings mixed so that no tile repeats, sheets jointed as sheets, ash on whatever faces up | `skin.js` |
| Rooms | Light from the sky through the nearest door, warmer lamps, an eye that opens indoors | `door-light.js`, `ember.js` `adaptEye` |
| Things | Sixteen scanned objects on one sheet, with colliders | `clutter.js`, `world-data/ember-props.json` |

The pictures are ready before the world is shown (`prepare()` in `pictures.js`, called from `stage.js`). With no pictures (Node checks) every skin falls
back to the mean colour of its scan.

## The optimization pass, done last

- **Shapes.** The world's own triangles came down from 2.17 million to 1.32 million: the cliff scans were cut to 11,000 and 8,000 triangles and the
  blocks to 220 to 340, the far stacks got their own 2,600-triangle cut, fewer small stones are dropped, and the ground's grid is 1.6 m near and 8 m far.
- **Draws.** Rock faces are merged by scan and by stretch of road, and blocks by 70 m cell, so what is behind the player is not drawn.
- **Memory.** The pictures came down from about 479 MB to 373 MB on the GPU and from 31 MB to 20 MB to download. 2048 is kept for the two ground layers
  underfoot, the cliffs' colour and the props' colour. A phone takes `real/small/`, half of each side.
- **Shading.** The rock's twelve reads are taken only where rock shows, a skin's second reading only where it is mixed in, and the far ground's shadow is
  one baked read. The ground had 18 pictures bound where WebGPU allows 16 (`verify:shaders` caught it; WebGL 2 stills did not), so the land's two maps
  became one sheet and the salts take their grain from the talus.

**No frame time has been measured on a real GPU.** This was built in a container without one; it is worth doing on the slowest desktop the game supports.

## Checked

Stills were looked at in the software WebGL 2 build only. The desktop WebGPU picture (every lamp lit, TRAA, occlusion) **has not been seen**;
headless Chromium's software WebGPU loses its device while drawing the ship. All 105 of Ember's WGSL modules were compiled by Chromium; the only
error is one that untouched worlds show too, from the flat stand-in `verify:shaders` uses for the environment map. If the rooms look too bright there, `adaptEye` in `ember.js` is the number to turn.

The plain pipe and valve by the first road (`three/mystery/`) was dressed on 2026-12-27 with the great works (`ember-grand-works.md`).

## Remaking the files

After a change to the land in `caldera-plan.js`:

1. `node tools/gen-ember-layout.mjs`
2. `node tools/scans/ember-land-grid.mjs <scratch>/land.f32`, then
   `python3 -I tools/scans/prep_ember_land.py <scratch>/land.f32 public/textures/ember/real`
3. `node tools/bake-lightmaps.mjs ember` and `node tools/gen-pixel-maps.mjs ember`

Surfaces: `python3 -I tools/scans/prep_ember.py <downloads> public/textures/ember/real [part…]`. Models: `node tools/scans/prep_ember_props.mjs
<downloads> public/textures/ember/real src/three/world-data/ember-props.json`. Stills: `node tools/tallow-stills.mjs <outdir> <views> --world=ember`.
