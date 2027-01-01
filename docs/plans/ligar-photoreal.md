# Ligar, photoreal

Asked for 2026-12-26: upgrade the existing structures, build many new detailed ones, make the world photorealistic, optimise at the end, do not refilm.

## The place

A columnar-basalt quarry in a gorge, an hour after rain. Black columns with silver-grey faces stand in cliffs on every side, green moss on their tops and
ledges, black gravel and standing water underfoot, mist in the low ground, and a pearl sun under broken cloud. The quarry works round the columns: a face
sawn into blocks, a plant that crushes what is left, a mine in each hill. What no other world has: rock that grew in columns, seen at every size from a
paving stone to an arch you walk under.

Held as they were: the walk, the nine benches (five more came later, in the assay level under hill C: `ligar/lab-rooms.js`), the three arches' places, the two hills, the pit, the deck, the arena, the landing pad.

## Progress

- [x] Stone, ground, growth and sky packed from CC0 scans (`tools/scans/prep_ligar_real.py`, `prep_ligar_props.mjs`)
- [x] Old version archived (`/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-26/ligar-procedural/`; its last stations in `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-27/ligar-stations/`)
- [x] A. Sky, air, light, ground, materials
- [x] B. Existing structures built again
- [x] C. New structures
- [x] D. Stills looked at, defects fixed
- [x] E. Rendering cost brought down
- [x] F. Light and maps re-baked, checks run, docs updated

## Files

| Part | Where |
|---|---|
| Pictures, skins, materials, joined coats | `ligar/pictures.js`, `skin.js`, `wardrobe.js`; sources in `public/textures/ligar/LICENSE.md` |
| Ground | `ligar/terrain.js` |
| Photographed sky, air, light | `ligar/atmosphere.js` |
| Columns, arches, outcrops, cliffs, the waterfall | `ligar/basalt.js`, `cliffs.js` |
| The nine bench stations, the instrument cases | `ligar/hosts.js` |
| Tunnels, chambers, portals | `ligar/mine.js` |
| Conveyors, sheds, tower, stacks, masts, skips, pad | `ligar/plant.js` |
| Gantry crane, headframe, ropeway, railyard, camp, stockpiles, floodlight masts | `ligar/works.js` |
| Haul truck, excavator, crawler drill, loader, shunter and wagons, bucket-wheel excavator | `ligar/machines.js` |
| Causeways, boulders, left gear, the pump line, grass | `ligar/dressing.js` |
| Far country | `ligar/vista.js`, `industry.js` |
| How it is drawn cheaply | `ligar/economy.js` |

## What was built

**Upgraded:** the three arches and every colonnade (real columns, jointed and broken), the pit and its walls, both hills, the mine (steel sets, lagging, mesh, bolts, duct), all
nine bench stations and the cases on their benches, the haul truck, and new coats on the conveyors, sheds, guard hut, water tower, stacks, masts, skips and pad.

**New:** a gantry crane with a travelling crab and a cut block on its hook, a headframe with its winding house and turning sheaves, an aerial ropeway with moving buckets, a
railyard with a shunter and hopper wagons, a camp, stockpiles with a stacker, floodlight masts, an excavator, a crawler drill, a wheel loader, a bucket-wheel excavator at work on
the plain, seven basalt causeways, a gorge cliff with a waterfall, scanned boulders and gear left where it was used, a pump line, and wet grass.

## The optimizing, done last (`economy.js`)

Draw calls / thousand triangles in one frame, the sun's shadow included, on desktop WebGPU:

| View | Old world | New, before this step | New |
|---|---|---|---|
| `spawn` | 306 / 683 | 810 / 2347 | 264 / 712 |
| `yard` | 525 / 897 | not taken | 400 / 665 |
| `side1` | 433 / 720 | 958 / 2573 | 403 / 787 |
| `pit` | 141 / 568 | not taken | 231 / 569 |
| `side3` | 174 / 539 | not taken | 344 / 676 |
| `in8` | 87 / 425 | not taken | 122 / 422 |
| `over` (from the air) | 600 / 853 | 1023 / 2364 | 418 / 927 |

Frame time was level with the old world as far as the owner's Mac can tell: 14 to 25 ms a view for both, and one view measured 13.7 to 20.4 ms with nothing changed.

- **Joined coats.** Paints that share one photograph are one material, the tint in the vertices. Past the near squares all of them are one.
- **Near and plain squares.** 32 m squares: as built within 27 m, a plain copy past it. Rails and flanges come in at 24 m, bolts at 16 m. Columns lose their joints and
  round edges past 22 m; `RockBuilder.plain()` lays them again from what they were made with.
- **Sight.** From outside, a working is drawn only from where its portal can be looked into; from inside, the quarry is drawn only where a straight line reaches it.
- **Shadows.** Nothing that stands still casts live any more: the columns used to be drawn into the sun's map again and again. In a working the sun's map is not drawn.
- **Down a portal** from across the quarry a working is drawn as its rock and a plain copy; its bench comes in at 42 m.
- **Benches, name plates, lamp housings** are not drawn from across the quarry; the ground, the grass and the far country are cut up so what is behind the eye is not drawn.

`verify:ligar` builds the world as it is drawn, holds the dearest view on the walk to `VIEW_BUDGET`, and checks that the walk still meets the same solids.

## Traps

- The columns were painted darker at the foot from before there was baked light. With the probes and the contact shade on top, the pit's shaded walls went black. The paint
  now takes off 10 to 14%, and the outdoor columns give back what they throw on each other (`lg-column-shade`).
- The 3D Off map takes the ground's colour from `LigarWorld.mapGround`; without it the ground was a flat brown.
- `rockMesh` was `noMerge`, which the light bake reads as "it moves": every column cast live. `userData.baked` says it stands still.
- `instanceColumns` writes on the geometry, so two instanced meshes may not share one: the GPU rejects the frame.
- The ground's tiles are children of `terrainMesh` marked `terrainTile`, or the walk would read them as walls.
- The ground's shader is at the limit of 16 pictures. `verify:shaders` counts them.
- The checks build the world as it is laid out; `new LigarWorld(null, { drawn: true })` is the world as it is drawn.

## Checked

`verify:ligar`, `shaders`, `walk`, `solids`, `npc`, `intros`, `leads`, `guide`, `bench`, `run`, `voyage`, `bake`, `daylight`, `normals`, `pixel`, `split`, `films`, `layout` and
`docs` pass, and so does the build. `verify:films` warns that Ligar has changed since it was filmed: the owner asked for no new film. Looked at in headless stills on WebGPU and
at phone size; nobody has walked it in a browser yet.

`verify:ligar` also checks that nothing hangs over a slope: the heaps, the tank's bund, the generator, the silos, the pad, the deck and some boulders did, on their low sides.

## Tools

`python3 -I tools/scans/prep_ligar_real.py <downloads> public/textures/ligar/real [part...]` remakes the pictures. `node tools/photo-stills.mjs <outdir> <views> --world=ligar`
takes stills.
