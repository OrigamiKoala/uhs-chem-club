# Mirrowen, photographed and rebuilt (2026-12-26)

The owner's order: Mirrowen did not look or feel impressive, so upgrade what stands there and build many new detailed structures; make it photoreal; build without
minding the rendering limits, then optimize at the very end; leave the videos as they were filmed. The walk, the levels, the rooms, the doors, the benches, the
story and the 3D Off game's rules are unchanged. Sources and authors: `public/textures/mirrowen/LICENSE.md`. What stood here before: `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-26/mirrowen-procedural/`.

## What was built

| Part | How | Where |
|---|---|---|
| Sky and air | A photographed winter sky, its sun turned to the world's; the haze takes its colour from the same picture | `mirrowen/atmosphere.js` |
| Water and ice | A mirror of the harbour, skim ice, rafts of pancake floes with raised rims; pack ice, bergs and pressure ridges out at sea | `mirrowen/water.js`, `terrain.js` `buildFloes`, `works.js` |
| Ground | Trodden snow over cobbles, a worn dock floor, snowy mountains with bare rock where they are steep | `water.js`, `harbour-plan.js` `landHeight` |
| Ships | A red icebreaker, a tanker and a rusted freighter, each a lofted hull with bulwarks, strakes, anchors, bridge, funnel, masts, boats and mooring lines; a three-masted sailing ship; a tug on blocks in the dry dock; ships held in the far ice | `mirrowen/ships.js` |
| Quays | Dressed stone with ladders, rings, fenders and icicles; a travelling crane, two portal cranes on rails, a transit shed, a goods train, an altar-stepped dry dock, a pump house | `terrain.js`, `plant.js`, `works.js` |
| Town | Eleven brick warehouses, a clock tower, a church, 112 houses up the hill, a square with a frozen fountain, benches and bare trees, a lighthouse and a breakwater | `mirrowen/town.js`, `works.js` |
| Rooms | Pipes, cable trays, lockers, shelves, tools and lamps on the walls of all seven; the eye opens indoors | `mirrowen/props.js`, `mirrowen.js` `adaptEye` |
| Props | 36 scanned objects on one sheet, with colliders where one can be walked into | `props.js`, `world-data/mirrowen-props.json` |
| Surfaces | 21 scanned skins at their true size; rust, runs, rime and snow follow the shape, and no snow falls under a roof | `mirrowen/skin.js`, `wardrobe.js` |

`mirrowen/forge.js` is the kit everything is made with: bevelled boxes, lathes, lofts that turn their own faces outward, windows, roofs, snow that sits on edges.
The pictures are ready before the world is shown (`prepare()`, called from `stage.js`). With no pictures (Node checks) a skin falls back to the mean colour of its
scan, which the light bake and the pixel map read.

## The optimizing, done last

- **Shape.** 2.10 million triangles came down to 1.38 million: distant houses have flat windows and plain snow (`structure(..., { far: true })`), the ground's
  grid is coarser away from the walk, floes and quay stones have fewer faces.
- **Drawing.** 954 meshes came down to 794 before merging; when the game runs, those of one material within 40 m are drawn as one (`consolidateStatic`).
- **Shadows.** 913k triangles cast them before, 652k now: glass, bars, thin snow, icicles and brass do not cast.
- **Rooms.** A room's machinery and fittings are drawn only where they can be seen from (`showRooms`): within 60 m of a deck room, 21 m of a sunken one.
- **Mirror.** Half size, every other frame, without the bed, the floes, the rooms, or the far town.
- **Memory.** 369 MB of pictures on the GPU at full size; a phone takes `real/small/`, 92 MB.

With its shadow and mirror passes a view now takes about 55 to 590 draws and 0.55 to 1.9 million triangles, and up to 950 draws and 2.6 million on a frame that
redraws every pass; before this work it was 36 to 329 draws and 0.4 to 0.5 million.

**Frame time** on desktop WebGPU at 1600x900 (median, drawing and waiting for the GPU): 17 to 24 ms at walking height, 31 from the air, with two other sessions working the Mac;
Verdigris measured 21 to 23 beside it.

**A light version** (`lib/lite.js`) for phones and for any browser without WebGPU: fewer faces, larger merges, no mirror. The worst view fell from 951 draws and 2.64M triangles to about
390 and 1.0M; the arrival view from 663 and 2.18M to 282 and 0.85M. `verify:lite` holds its walls, floors, lamps and drawn ground to the full version.

## Traps

- **A ship is ground to the walk and a building to the light.** A mesh marked `phys: 'ground'` reads the baked map of the ground beneath it, and so does everything
  else in its material: ice crystals went black where the ground under them saw no sky. `userData.probed` (set by `Forge.finish`) says it reads the probes instead.
- A noise read at `P.xz + P.y` leans across a wall. `skin.js` `across` reads it along the wall and up it.
- A point that no face with any area meets has no normal, and the shader draws a black speck there. `Forge.add` gives it one.

## Finished in the second session

- Each room has a lamp over its door half (`props.js` `doorLamp`): the way out was a black ceiling over a cold floor. The light was baked again after it.
- Phones light four lamps here. The pooled lights no longer fade each other out (`lamp-pool.js`, for every world).
- No town house is white: on the snow a white wall left its windows and chimneys hanging in the air.
- The 3D Off map shows the ships, the water, the sea ice and the land in their own colours (`mapGround` in `harbour-plan.js`).

## Checked

Headless stills of all 27 views on desktop WebGPU, and of 12 views at phone size, were looked at. Not tested: no bench was opened, the walk was not played, and no real phone was used
(phone figures are from a phone-sized, WebGL 2 browser on the Mac). The films are out of date on purpose.

## Tools

`python3 -I tools/scans/prep_mirrowen_real.py <downloads> public/textures/mirrowen/real [part…]` remakes the pictures (props in the order of
`prep_mirrowen_props.txt`). `node tools/photo-stills.mjs <outdir> <views> --world=mirrowen` takes stills.

## Last checks (2026-12-26)

`npm run build` passes. Of the 69 `npm run verify` checks, every failure left names only Lodestone or Quicklight, which two other sessions were rebuilding at the time.
