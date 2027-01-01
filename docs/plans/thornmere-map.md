# Thornmere's larger map and the ATV: progress

Brief: `docs/prompts/thornmere-map-atv.md`. Regions and stages: `docs/plans/thornmere-mega-world.md` sections 2 and 4.
This file is the working record of phase 1. A session that is cut off resumes from here.

**Parts**

| Part | What | State |
| --- | --- | --- |
| `core` | Larger ground, tracks, gates, ATV, building regions as the player nears them, pixel map, and the Channels finished | Built 2026-12-22. The owner drives it before the next region starts |
| `s3-groups` | The Tapped Grove | Built 2026-12-22 with site 3 |
| `s4-stereo` | The Still Pools | Built 2026-12-23. The owner has not driven it. Seen in stills on WebGL 2 only: the tar's reflections on a desktop WebGPU machine have not been looked at |
| `s5-rings` | The Root Rings | Built 2026-12-23. The owner has not driven it. Seen in stills on WebGL 2 only |
| `s6-spectra` | The High Snags | Built 2026-12-23. The owner has not driven it. Seen in stills on WebGL 2 only (software drawing, no TRAA, no undergrowth, no mirror in the tar) |
| `s7-biochem` | The Green Mire | Built 2026-12-23. The owner has not driven it. Seen in stills on WebGL 2, and in part on software WebGPU (undergrowth, mirror in the tar) |

## How `core` is built

- **One plan.** `src/three/thornmere/site-plan.js` is still the swamp. `src/three/thornmere/map-plan.js` is everything round it: bounds,
  regions, tracks, gates, the blended ground (`groundHeight`, `landHeight`), what blocks a body (`offGround`), and the ways the guide
  follows. A finished region has its own plan file (`regions/channels-plan.js`) that `map-plan.js` reads. The world, the walk, the ATV, the
  pixel map and the checks all read these.
- **Regions** are 190 m from the middle, 62 m in radius: south-west, west, north-west, north, north-east, east.
- **Tracks** leave the pad's mound west and east, keep to causeways of their own in the tar, and never cross a mound or a ridge.
- **Off the ground.** The swamp keeps its chain of shore discs, opened only where a track leaves the pad's mound. Everywhere else the plan
  itself says where a body may stand, so thousands of discs are not needed.
- **Coming and going.** A region is built in steps of a few milliseconds when the player nears it, and freed when they are far. Until then a
  cheap outline of the same ground stands in the haze. The swamp's rooms are swapped for outlines from inside a region.

## Steps

- [x] Plan layer: bounds, regions, tracks, gates, ground, ways
- [x] World, stage and walk: bounds, off-ground test, track ground and furniture, gates
- [x] Region streaming, outlines, far country moved out of the way
- [x] The Channels
- [x] The ATV
- [x] Baked light for the region
- [x] Pixel map: larger place, gates, ATV
- [x] Checks, bakes, measurements, docs

## Measured (2026-12-22)

| What | Before | Now | Limit |
| --- | --- | --- | --- |
| Drawn in the swamp, from the pad | 186 draws, 267k triangles | 171, 249k | 213, 307k |
| Drawn in the Channels, the most of 20 places along its tracks | - | 211, 307k | 213, 307k |
| Drawn in the Channels with the works of site 2 (wheel, flume, settling house, gate yard, drying racks, booms), after the photoreal forest | - | 193, 507k | 213, 530k |
| Drawn in the Tapped Grove, the most of 28 places along its tracks | - | 189, 526k | 213, 530k |
| In the swamp, the most from the spawn, every mound and every yard, with the tar works of site 1 (the owner raised this limit for the middle only) | - | 260, 589k | 260, 600k |
| On the track between the two (30 to 60 m before the gate), everything in the scene | - | 209, 390k | (none set) |
| The same, only what faces the camera, worst direction | - | about 95, 271k | (none set) |
| Longest step while a region is built | - | 3.5 ms | 8 ms |
| First script, minified and compressed, the changed files | - | +0.7 KB | should not grow |

On the way in, the swamp's near rooms and the whole region are both close enough to be drawn in full. The camera never faces both.

### The Still Pools (2026-12-23)

| What | Now | Limit |
| --- | --- | --- |
| Drawn in it, the most of 23 places along its tracks | 213, 529k | 213, 530k |
| Longest step while it is built | 7.0 ms | 8 ms |

- To hold the budget, the swamp turns into its outline at 122 m from its middle instead of 140 m, for every region.
- The ATV check's driver now brakes for bends (it took a 123 degree corner flat out and swung onto the bank). Its limits are unchanged.
- Every gate has a disc behind each post, under the pole's bracket and barrel. The swamp's fallen trunk has one more each side of its torn end.

### The Root Rings (2026-12-23)

| What | Now | Limit |
| --- | --- | --- |
| Drawn in it, the most of 32 places along its tracks | 207, 530k | 213, 530k |
| Longest step while it is built | 4.5 ms | 8 ms |

- Its west gate is 110 m from the swamp's middle, nearer than any other gate, so `country.js` counts a metre north of the swamp's middle as 1.09: the swamp turns into its outline as the west gate is passed.
- A built region's far shape is now left out past `FAR_HAZE`, as an unbuilt one's outline already was.
- The Still Pools and the Root Rings are 145 m apart, so standing in the middle of one can lay both. The cost check takes the neighbour down before it counts what
  is left behind, and the headroom check leaves out a region's far shape once the region is laid. No limit was changed.
- The sunken trunks beside the west track moved from 290 to 266 m along it, clear of the outer wall.

### The High Snags (2026-12-23)

| What | Now | Limit |
| --- | --- | --- |
| Drawn in it, the most of 42 places along its tracks | 199, 528k | 213, 530k |
| Longest step while it is built | 4.5 ms | 8 ms |
| Steepest track | 0.19 | 0.3 |

- **The ground** is a skin stretched between what has a height of its own (room floors, tracks, shore, knolls), worked out once on a 2 m grid
  (about 50 ms, when the world loads), then broken into the steps of old flows where nobody drives. The top is at 11 m.
- **A fourth track**, `snags-crown`, runs round the summit past stations 3, 4 and 5. It starts and ends on other tracks.
- **A climb.** A track point with a fourth number, `1`, lets the height run on through it. Other tracks keep their level steps.
- **Too steep to climb.** A plan may export `TOO_STEEP`: `offGround` stops a body at a face steeper than that. `greenAt(y)` says how much moss and grass is left at a height.
- **Burned trunks** (`burnt.js`): two kinds in the forest, with their own wood. Thirteen stand always, so the place is known from the swamp.
- **To hold the draws and triangles everywhere**, two bare kinds of tree borrow another's far shape (`FAR_AS` in `trees.js`), and three far doorways are drawn with
  their trunk. The `snags` sight on the east track moved from 252 m to 196 m, since 252 m now lies in this region.
- Long steps in the Still Pools (the pile house's walls, 10 ms) and the Channels (three rooms, up to 8 ms) are now split. What they build is unchanged.

### The Green Mire (2026-12-23)

| What | Now | Limit |
| --- | --- | --- |
| Drawn in it, the most of 28 places along its tracks | 212, 528k | 213, 530k |
| Longest step while it is built | 6.2 ms | 8 ms |

- **The place.** Nine great trunks came down across one another, and moss, ferns, fungus and young trees grow on them. The track from the swamp goes under the greatest, whose roots still hold one end nine
  metres up. Six rooms, each built another way: a dome of turf, a lean-to on a tree's roots, a round house roofed by one shelf of fungus, a hall between two trunks, a glasshouse and a weaver's lodge.
- **One declaration.** `GIANTS` in `regions/mire-plan.js` is read by the ground, the builder, the outline, the plants on the trunks' backs (`perchedIn`) and the clearance of what stands in the yards.
- **Small things by zone.** A group with `userData.detail = { zone, within }` is merged with the others of its zone and drawn only from close by (`country.js` `gather`, `thin`). Without this the
  region was 260k triangles over the limit.
- **Leaning trunks touch what they lie on.** `userData.joins` names that one trunk; every other pair must stay apart.
- **The overlap check of a region now measures slanted parts by their own turned boxes**, as the swamp's does. An upright box round a trunk that lies across the axes is mostly air.
- **Roofs that come down low** (`ROOF_SKIN`, `skin` in `cover.js`): the mask that keeps the sun out of a round room left a black patch on the outside of its roof. Above that height a face that looks outward is in the day.
- **Looks** (`growth-look.js`): deep moss from the ground's own photograph, so it runs on from the ground up a wall, and the zones, streaks and pores of bracket fungus. No picture was downloaded.

## Seven more rooms (2027-01-01)

Sites 3 to 7 gained seven sections, and each section has its own station. `regions/later-rooms.js` builds all seven; each region's builder asks it for the rooms it does not have itself.

| Station | Room | Region | How it is built |
| --- | --- | --- | --- |
| THM-43, From a Name to a Structure | Tally house | Tapped Grove | A square hipped roof on sixteen posts, boarded to the waist; a cord of wooden tags for every tree |
| THM-44, More From the Next Carbon | Leaning roof | Tapped Grove | Ten logs in a ring, each lying on the next, with nothing under their middle; walls of firewood laid in clay |
| THM-45, One Electron at a Time | Pane house | Still Pools | One slope of roof over a front wall of resin panes |
| THM-46, Alkynes and Cutting Double Bonds | Saw shed | Still Pools | Ribbed iron on king-post trusses over a great log sawn through |
| THM-47, Nitrogen Bases and Extraction | Settling tower | Root Rings | A staved tank on twelve legs; the room is under it, and two pipes draw off its two layers |
| THM-48, Chemical Tests | Iron vault | High Snags | Half a cylinder of ribbed iron on charred logs, with benches of glass from the shared labware |
| THM-49, Polymers | Pleated house | Green Mire | Fourteen equal folds of board, moss in the valleys, chains hung from fold to fold |

- **Materials.** Everything wears the photographed skins already in the swamp. No picture was added.
- **Trees.** The stand of the Tapped Grove was not grown again: the trees in the way of the two rooms were taken out and the rest stand where they did. Two leaning pairs in the Still Pools, one tree in the Root Rings, one snag and one fallen log in the High Snags, and one tree and one pool in the Green Mire were moved or taken out.
- **Station numbers.** A new station stands between two old ones, so the later ones in its region moved up: the wire loft is now `s6-7`, for example. Builders find a room by its `structure`, never by its number.
- **Cost.** The limits did not change. To stay under them, the fortress's gate has a plain copy for when it is more than 85 m away (28k triangles had been drawn for it from the far side of the map), and a bench's small lamp and plate are drawn from 38 m, not 50.
- The cover mask holds 16 boxes, not 14, and the pool keeps 34 lamps ready for a region, not 30. Ground is worked out five rows a step, not six.
- **Floors.** A square room's corners reach further than a round room's floor did: the shore of the Tapped Grove and the west pool of the Still Pools stand back from them, and no rain lies under their roofs (`CORNERED` in `terrain.js`).

## The ATV, second pass (2026-12-27)

The owner drove it: slow to answer, hard to steer, hardly faster than running, and parked out of sight.
- **Steering.** The bars set a rate of turn that barely falls with speed (it had fallen to 37 degrees a second at full speed, now 89), go over in
  an eighth of a second, ease the speed in a held turn, and with them let go the nose settles along the track. The camera follows twice as fast.
- **Speed.** 24 m/s on a track (was 17), 15 off it (was 9, slower than a sprint on foot), 16 within a second. The whole crown counts as track.
- **Place.** 6.6 m straight ahead of the ship's ramp, put back there each time the player walks down (`goHome`).
- **Walking** is three quarters of what it was, in every world, aboard, and at 3D Off.
- `verify:thornmere tracks` and `verify:pixel` hold all of it.

## What a new region needs

1. Its plan: `src/three/thornmere/regions/<key>-plan.js` (ground, stations, walks, bridges), named in `REGIONS` in `map-plan.js`. Setting `plan`
   makes it `built`: its gate can open and every check below holds it.
2. Its builder: `regions/<key>.js`, a generator that yields between small pieces of work, using `region-kit.js`.
3. Its page of baked light: a line in `BAKE_WORLDS` (`tools/lib/bake-scene.mjs`) and in `PROBE_WORLDS` (`src/three/bake/probes.js`).
4. Then: `node tools/gen-thornmere-layout.mjs`, `node tools/bake-lightmaps.mjs thornmere thornmere-<key>`,
   `node tools/gen-pixel-maps.mjs thornmere`, `npm run verify`.

`verify:thornmere` section 6, `verify:pixel`, `verify:walk`, `verify:shaders` (lamps) and `verify:bake` cover it without changes.

## Trying it before the sites open

Every site is still a draft, so every gate is shut. On the dev server, `http://localhost:3000/?gates=open#/learn/unit13` opens the gates of
finished regions (3D and 3D Off). A production build ignores it.
