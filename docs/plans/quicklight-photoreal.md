# Quicklight, photographed and rebuilt (2026-12-26)

The owner's order: Quicklight does not look or feel impressive, so upgrade what stands there and build many new detailed structures; make it photoreal; build
without minding the rendering limits, then optimise at the very end; do not refilm the videos. The walk, the levels, the rooms, the doors, the benches, the story
and the 3D Off game's rules stay as they are.

## The place

A refinery on two flows of young black basalt, under a storm that never leaves. It works by catalysis, so its heart is the cracking reactor: a steel vessel
twenty metres tall on a concrete skirt, tied by a fat riser to a regenerator. The evening sun comes in under the cloud from the west and lights wet steel, rain
pools on the hardstanding, and steam lifts off warm lines. Lightning goes to the rod pylons.

What no other world has: a dense process plant one walks through at grade, under pipe racks, with columns, exchangers and stairs on both sides; ropy lava coming
right up to the fence; and a skyline of stacks, cooling towers and storage spheres.

## Files

| Part | Where |
|---|---|
| Scans packed for the game | `tools/scans/prep_quicklight_real.py`, `prep_quicklight_props.txt` → `public/textures/quicklight/real/`, `small/`; sources in its `LICENSE.md` |
| Pictures, skins, materials | `quicklight/pictures.js`, `skin.js`, `wardrobe.js` |
| Lava, yard, wet paving | `quicklight/ground.js` |
| Photographed sky, haze, light, lightning | `quicklight/atmosphere.js` |
| What a refinery is made of (vessels, pipes, flanges, valves, ladders, stairs, pumps) | `quicklight/parts.js` |
| The nine kinds of process unit | `quicklight/units.js` |
| The named structures | `quicklight/works.js` |
| Racks, lamps, pylons, flare, far country | `quicklight/plant.js` |
| The six rooms | `quicklight/stations.js` |
| Scanned props, pad, yard lamps, room fittings | `quicklight/props.js` |
| Steam, smoke, drizzle, flames | `quicklight/effects.js` |
| Drawing it cheaply | `quicklight/economy.js` |

Before this it was `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-26/quicklight-procedural/`.

## What was built

**Upgraded:** the cracking reactor (skirt, galleries, riser, cyclones, vapour line), the reactor train on its table, the pipe racks (jackets, flanges, trays, blind ends),
the bund's tanks, the fired heater and its stack, the flare, the rod pylons, the landing pad, the yard lamps, every packed unit, and all six rooms.

**New:** loading gantry with road tankers, cooling tower, brick power house, rail siding with its wagons, two gas spheres, compressor house, floating-roof tank, switchyard,
water tower, crude tower, main fractionator, stair tower, crawler crane, three product tanks, the plant on the control block's roof; the tank farm, spheres, flare and power line
in the far country; about sixty scanned things standing in the alleys' plots and the yard; the rooms' painted walls, conduit, switchgear, hoses and shelves; steam at the
lava's front, drizzle, and flames on both flares.

## The optimizing, done last (`economy.js`)

| A view on the walk, colour pass | Before this work | Built, not optimised | Now |
|---|---|---|---|
| Draws | 72 to 314 | 570 to 900 | 78 to 317 |
| Triangles | 0.71 to 0.85 million | 2.3 to 3.4 million | 0.5 to 1.7 million |

With its shadow and mirror passes a frame takes 110 to 440 draws and 0.8 to 2.8 million triangles. **Frame time** on desktop WebGPU at 1600x900: 16.7 ms, median and
nine in ten, at all seven stops measured (the display's own limit). A phone-sized WebGL 2 browser: 93 to 258 draws, 0.6 to 1.2 million.

- **Joined coats.** Paints that share one photograph are one material, the tint in the vertices.
- **Near and far.** Forty-metre squares: as built within 40 m, a plain copy past it. Flanges and rails come in at 31 m, bolts and rungs at 21 m.
- **Shadows.** The squares are in the baked sun map, so the live shadow draws only what moves.
- **Puddles.** Their picture is drawn from the plain copies, half size, every other frame.
- **A light version** (`lib/lite.js`) for phones and browsers without WebGPU: fewer faces, plain copies from 14 m, no mirror; a puddle there shows a dark skyline instead.
- **Rooms.** Fittings are drawn only where they can be seen from (`showRooms`).

`verify:quicklight` stands at every eighth metre of the walk, looks eight ways, and holds the dearest view to `VIEW_BUDGET`.

## Traps

- A square is `noMerge` and hidden by distance, which the light bake took for a moving thing: the plant cast no baked shadow. `userData.baked` says it stands still.
- The baked sun map draws only what is visible; `bake/runtime.js` wakes the squares that are put away while it is drawn.
- A sheet laid in strips needs its uv carried on from strip to strip, or its rust comes out scalloped.
- The terrain's normals point up on a bank. `ground.js` `facing` takes the face's own, or puddles hang on walls.
- A lamp in a shade lights no ceiling. `skin.js` `roomShade` darkens a room over the shades and into its corners.
- The laydown yard is where the ship stands: a barrier in its footprint sent it to land outside the fence.
- The game reads its collision map once, from where the player comes in, and it left out whatever was put away by distance: 467 of Quicklight's 636 solid bodies, and about
  200 each in Mirrowen, Verdigris and Brinewire. `markStanding` (`walk-grid.js`, called by `stage.warmWorld`) records what stands in a world as it is built, and
  `verify:walk` holds every world to it.

## Checked

Headless stills of every view on desktop WebGPU and of ten at phone size were looked at. Not tested: no bench was opened, the walk was not played, and no real phone was used.
The films are out of date on purpose.

## Tools

`python3 -I tools/scans/prep_quicklight_real.py <downloads> public/textures/quicklight/real [part...]` remakes the pictures. `node tools/photo-stills.mjs <outdir> <views>
--world=quicklight` takes stills.
