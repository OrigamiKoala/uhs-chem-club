# Lanternfall: the grand works (2026-12-27)

Owner's ask: Lanternfall does not look or feel impressive as 3D structure; upgrade what stands there and build many new detailed structures, big
and small, all photorealistic. The briefing films are not to be refilmed (`verify:films` therefore warns that the world is newer than its film).
Art only: the walk, the rooms, the benches, the boss's ground, the crew's posts and the ship's berth stay where they are.

## What the before shots showed

An ice cliff and a lake with nothing on them; masts and a sled the only things taller than a lamp post; the observatory a bare dome; the
drilling crawler a box with four posts through its roof; an empty plain south of the yard; rooms that differed in their walls and in little else.

## What it becomes

| Structure | File (`src/three/lanternfall/works/`) | Where |
|---|---|---|
| Crib lighthouse: log crib, keeper's house, eight-legged tower, Fresnel lens that turns; its beams come on when `q2-photon` is done; lattice footbridge | `lighthouse.js` | the lake, (-3, 3) |
| Ropeway: two timber stations, two towers, eight cars that travel | `ropeway.js` | (58, 45) over the lake to (1.8, -50) |
| Five wind towers (turn), pole line | `power.js` | the ridges; round the south |
| Rigid airship, broken in two on the snow, control car, engine car, cargo | `wreck.js` | z 95 to 125 |
| 21 m dish and three small ones | `dish.js` | (-42, 106) |
| Winter camp: two arch huts, log mess house, fuel park, weather station, two snow tractors, sledges, duckboards | `camp.js` | z 74 to 92 |
| Ice harvest (sawn channel, sheer-legs, incline), iceboat, ice arch, stranded berg, frozen fall | `lake.js` | the lake |
| Summit station: stair up the crag, hut on a stage, the tower's new iron; rope bridge over the crevasse ramp; a hood over each cave's door; flags, windsock | `summit.js` | the nunatak; the glacier; six doors |
| Upgraded: the observatory (slit, parted shutters, platform, ladder, vents, 5 m refractor), the crawler (derrick with its crown block, engine house, crane, tanks, draw-works) | `fittings.js` | rooms 10 and 4 |
| A piece of its own in each other room: wave machine, crated Fresnel lens, frozen cascade, bunks, card index, electron analyser, assay furnace and chain hoist, diving bell and helmet | `fittings.js` `FIT` | rooms 1 to 9 |

## How it is made

- `works/kit.js` `Works` extends Teeter's `Assembly`: parts merged by material and map square, every solid part's box kept for the overlap check,
  parts wholly under the snow left out. It adds frames (`within`), lattice girders, stairs, rails, windows, cables, icicles, snow that lies on
  things, and `solid(min, max, cell, field)`: surface nets over a field, for shapes no lathe or sheet can make (the arch, the berg, the falls).
- `works/index.js` lists the builders and the materials. A work's material is a scan with a tint: `look` is the colour it should average to
  (`tintTo` divides by the scan's mean). What moves wears `MOVING_MATERIALS`, laid by its own uv, or its surface would swim.
- A builder returns `{ groups, update?(t, dt, eye), light?(on) }`. Everything built is dormant to the player: none of it has a collider
  except what stands in a room (`h.colliders`).
- Room fittings go into the host's shell buckets, so `lookIn` hides them with their room. The dome keeps its inside drawn (`finish(…, seen)`):
  it shows through the slit. `cutPanel` and `cutStrut` cut the slit exactly through the geodesic panels.
- The door hoods find the headwall's real face by a ray, because the rock and ice over a door lean out by different amounts.

## Held by

`verify:lanternfall`: no overlaps, nothing buried, and two new checks: every part of the works is held up from the ground by a chain of touching
parts, and nothing of the works stands in the parked ship.

## After

| | Before | After |
|---|---|---|
| Whole world, unmerged (`perf-worlds`) | 347 draws, 945k triangles, 76 materials | 658 draws, 1,705k triangles, 105 materials |
| Drawn from the spawn, merged, shadows included (`photo-stills`, WebGL 2) | 328 draws, 1.49M triangles | 576 draws, 2.43M triangles |
| The crevasse ramp looking south (the heaviest view found) | not measured | 843 draws, 4.09M triangles |

Kept down by: map squares of 72 m when merging, no shadow from ropes, icicles, lamps and other thin parts, a lake mirror that leaves out room
interiors and anything too small to be seen in it, and no mirror at all behind the glacier. Not measured: frame time on a real graphics card (the
stills were drawn in software).
