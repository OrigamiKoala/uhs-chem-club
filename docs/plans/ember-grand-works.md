# Ember Reach: the grand works (2026-12-27)

Owner's ask: Ember Reach does not look or feel impressive as 3D structure; upgrade what stands there and build many new detailed structures, big
and small, all photorealistic. The briefing film is not to be refilmed (`verify:films` therefore warns that the world is newer than its film).
Art only: the walk, the rooms, the benches, the Crucible's ground, the crew's posts and the ship's berth stay where they are.

## What the before shots showed

Good ground and rock, and very little on them. The plant was a few plain cylinders; the terraces between the roads were empty; the galleries were
holes in the rock; the lake had nothing in it or over it; nothing on the skyline said that this is a power station inside a volcano.

## What it becomes

One plant, laid out the way the steam goes through it.

| Structure | File (`src/three/ember/works/`) | Where |
|---|---|---|
| Drilling rig: 49 m derrick, mast, travelling block (moves), blow-out preventer, mud tanks, pumps, cabins | `rig.js` | the rim, west (-84, 92) |
| Three wells, and three lines down the terraces with loops, anchors and stairs | `gather.js` | x -104 to -88 |
| Three cyclone separators, feed header, two silencers, steam main, truss bridge over the last turn and into the hall | `separators.js` | (81..122, -18) |
| Air-cooled condenser with eight fans (turn), condensing turbine house | `condenser.js` | (-118, -15), (-91, -15) |
| Two 58 m cooling towers on raking columns, brick pump house, mains | `towers.js` | (-128, -49), (-176, -52) |
| Switchyard: portals, busbars, breakers, relay house | `yards.js` | round the transformer |
| Station over the lava lake: cable-stayed boom, 47 m mast, eight-sided laboratory, a probe that dips | `station.js` | (64, -66) out to (26, -132) |
| Ropeway: two stations, four towers, sixteen buckets that travel | `ropeway.js` | z 22, x 104 to -62 |
| Sulphur works: clay condensing pipes, pans, hood and chimneys, stacker, the block, skips | `sulphur.js` | the third terrace, east |
| Heat exchangers, a 44 m pipe rack, two glasshouses of cucumber vines (photographed leaves), core and pipe yard with a travelling gantry crane, brick steam domes, gas and weather station | `yards.js` | the terraces between the roads |
| Lava river and its levees, a basalt plug in the lake, a colonnade, an arch, spatter chimneys; three far well pads, the old timber derrick, the relay mast | `stone.js`, `lava.js` | the lake, the cone, the far floor and the south rim |
| Gallery fronts (canopies, bolts, copper cowl, brick chimney, fume fan, manifold, roof silencers), the hall's gables and ridge vent, pipes along the walls, the overlook's two stages, floodlight masts, floor plate and rails, a truck, a container workshop | `outfit.js` | along the walk |
| One large machine a room: cut-away exchanger, copper cylinders, boiler front, fume main, manifold, compressor, turbine rotor under a travelling crane | `rooms.js` | rooms 1 to 7 |
| Upgraded: wellhead, cooling cells, transformer, pylons, radio mast, shelters, every lamp post, the caldera main | `landmarks.js` | where they stood |

## How it is made

- `works/kit.js` `EmberWorks` extends Lanternfall's `Works` (itself Teeter's `Assembly`): parts merged by material and map square, every solid
  part's box kept for the overlap check. It adds what a plant is made of: `pipe` (true bends, lagging bands), `valve`, `flange`, `gauge`, `vessel`,
  `drum`, `exchanger`, `pump`, `column`, `deck`, `stairTower`, porcelain `sheds`, six-sided basalt `columns`, `sign`. `fine(fn)` is left out on phones.
- `works/index.js` lists the builders and the materials. `look` is the colour a surface should average to; the tint is worked out from the scan's mean.
- `works/signs.js` paints every plate and number on one picture, so all of them are one material.
- The works lie on the ground as it is drawn (`land-grid.js` `farHeight`), not only as it is planned.
- `FOOTPRINTS` in `works/index.js` keeps the scattered boulders (`scarps.js`) off the works. A new work needs a rectangle there.
- `EmberWorks.vine` grows a plant from `vine_c.webp`, a strip cut from Verdigris's leaves by `tools/scans/prep_ember_vine.py`; both faces of a leaf are lit by one normal.
- `lava.js` is the lake's crust carried down a channel: `uv` in metres, `color` red across and green down.
- What moves (fans, the gantry crane, buckets, the travelling block, the probe, wind cups) casts no shadow and is never merged.
- `propCoats()` in `ember.js` gives the story's loose props the world's own materials.
- The plant these replaced is in `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-27/ember-plant/`.

## Held by

`verify:ember`: no overlaps, nothing buried, nothing low over the walk, and two new checks: every solid part of the works is held up from the ground by
a chain of touching parts, and nothing of the works stands in the parked ship.

## After

| | Before | After |
|---|---|---|
| Whole world, unmerged (`perf-worlds`) | 427 draws, 631k triangles, 81 materials | 921 draws, 1,765k triangles, 109 materials |
| Second road (`road2`), the heaviest view measured | 549 draws, 1.78M triangles | 694 draws, 3.42M triangles |
| First ramp (`ramp1`) | 305 draws, 1.41M | 482 draws, 2.92M |
| Turbine hall (`in7`) | 428 draws, 1.54M | 581 draws, 3.12M |
| Wellhead gallery (`in1`) | 232 draws, 1.25M | 172 draws, 1.65M |
| Landing pad (`pad`) | 198 draws, 1.03M | 127 draws, 1.24M |

The views are `photo-stills` on WebGL 2 at full detail, merged, with whatever shadows were redrawn in that frame. Kept down by map squares of 110 m
when merging (200 m on phones), by casting still shadows once from the lightmap bake, and by leaving `fine` parts out on phones.

## Not checked

Frame time on a real graphics card, and the desktop WebGPU picture (every lamp lit, TRAA, occlusion). The stills are the software WebGL 2 build.

Stills: `node tools/photo-stills.mjs <outdir> <views> --world=ember`; the works' own views are the last block of `EMBER` in that file.
