# Teeter: the grand works (started 2026-12-21)

Owner's ask: Teeter's 3D world does not look or feel impressive; upgrade what is there and build many new detailed structures.
Art only: the walk, the rooms, the benches, the boss's ground and the crew's posts stay where they are.

## What the before shots showed

Nothing taller than a lamp post near the walk; the graduation tower drawn floating in the sky; weir-house roofs black
(the cover mask reached through them); the spring house's roof pitched inside out; slits of sky at the back corners of rooms;
salt heaps like igloos; every pan the same noisy green; far hills with stretched texture.

## What it becomes

One salt works, brine going down and salt coming up, all day, both ways.

| Structure | File | Where |
|---|---|---|
| Brine aqueduct, two tiers of arches, head tower | `teeter/aqueduct.js` | z -50, from the hill to the drying floor |
| Thorn works (graduation tower) and its overshot wheel (turns) | `teeter/thornworks.js` | north of the drying floor, behind the Tipper |
| Water-balance incline: viaduct, winding house, two cars that pass (move) | `teeter/incline.js` | z 52, shelf to floor |
| Salt barn and its mountain of salt | `teeter/incline.js` | foot of the incline |
| Six sail mills (turn) | `teeter/mills.js` | in the pans |
| Flowstone cascade of pools | `teeter/cascade.js` | the gully above the shelf |
| Door portals, buttresses, sluices, salt drapes, flumes, stores | `teeter/dressing.js` | the walls and dikes |
| Valley ponds, salt stacks, ridge mills | `teeter/valley.js` | the horizon |
| A piece of its own in each room (balance, gauge board, clock and stove, flywheel, tally wall, model of the hill, grated culverts, jars and salt) | `teeter/fittings.js` | the eight rooms |
| Upgraded: pans by ripeness, crust and salt cones, tiled roofs, beam engines, spring house, far rock, rooms | `terrain.js`, `plant.js`, `stations.js` | |

`teeter/assembly.js` is the builder they share (parts merged by material and 40 m square; part boxes kept for the overlap check).

Budget (held by `verify:teeter`): 566 draws, 900k triangles. Before: 422 and 472k.

## Progress

- [x] structures (nine new files)
- [x] upgrades (pans, salt, roofs, pumps, spring house, hills, rooms' light)
- [x] looked at in the browser, desktop and phone size
- [x] light and pixel map re-baked (the pixel map draws the coloured pans too)
- [x] verify and build (three checks fail on work outside Teeter: boss models in `verify:bench`, recorder strips in `verify:table`, tour text in `verify:teaching`)
- [x] engine doc; three new checks in `verify:teeter` (nothing floats, the ship's berth, roofs in daylight)

After: 460 draws, 897k triangles for the whole world, 60 fps in seven views.
