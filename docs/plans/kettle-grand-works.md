# Kettle: the grand works (started 2026-12-27)

Owner's ask: Kettle's 3D world does not look or feel impressive; upgrade the structures that are there, build many new detailed ones, big and
small, all photorealistic. **The briefing films are not to be refilmed for this** (`verify:films` warns that Kettle has changed since its film).
Art only: the walk, the rooms, the benches, the boss's ground, the crew's posts and the ship's berth stay where they are.

## What the before shots showed

A long brick shed on an empty flat. The front was a sheet-iron gable with a hole in it; the furnace was a bare cylinder; the yard held two heaps, a
track and a few drums; the walls were blank brick for thirty metres at a time; the horizon was grey blocks; most rooms had a bench and nothing that
said what the room was for.

## What it becomes

One ironworks that can be followed by eye: ore and coke in from the east, blast from the west, iron and slag out, gas taken back to the boilers.

| Structure | File (`src/three/kettle/grand/`) | Where |
|---|---|---|
| Blowing-engine house, its beam engine (turns), boilers, great chimney, cold-blast main | `power.js` | west of the front |
| Brick front with clock tower and bell, gate, gatehouse, forge and steam hammer (moves), water tower | `front.js` | the entrance |
| Works line: turntable, tank engine, hoppers, slag pots, signal | `railway.js` | across the front, z 52 |
| Furnace top gear, downcomer, dust catcher, gas washer, third stove and its bridges, lift (moves), skip bridge and skips (move), stockhouse | `furnace.js` | north end |
| Ore bridge and grab (moves), receiving hopper, two covered conveyors, lime kilns | `ore.js` | east |
| Slag trestle and pots, gasholder (its bell rises), thickener (its rakes turn), pig machine (its moulds run) | `yards.js` | west |
| A piece of machinery in every room: line shaft, lathe and drill, clay gun, hopper scale, model of the works, three-throw pump, crusher, pickling bar, ladle, motor-generator | `interior.js` | indoors |
| Steam crane (slews) and scrap yard, traction engine and dray, castings yard (ship's screw, bell, anchor, spur wheel), old boiler, tub train, two timber cooling towers, stacks | `yard.js` | open ground |
| Fans and ducts, cyclones, transformers, lead flues, outside stair, rising mains, hose reels, ladders, lamps | `walls.js` | the building's outer walls |
| Cold works, fifteen-arch viaduct, big gasholder, power line, pit head, coke ovens | `far.js` | the horizon, 130 to 300 m |

What they are made of (rolled sections, lattice girders, riveted plate, pipe with flanges and valves, real brick arches, corrugated sheet, gears,
chain) is `kit.js`: `Rig`, on Teeter's `Assembly`. Colliders are read off each work's own triangles (`solidsOf`), so what blocks is what is drawn.

Retired to `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-27/kettle/`: the first slag trestle and ore bridge (`heap-plant.js`), the block horizon (`far-country.js`).

## What keeps it affordable

- **Tiers.** Every part files itself by its size: bold (always drawn), thin (rails, lacing: within 70 m), fine (rivets, bolts, chain: within 26 m).
- **`kettle/sight.js`.** The fixed scenery is baked room by room, and only the rooms that can be seen through the doorways from where the player
  stands are drawn. Shadows are not touched: fixed scenery casts from a map drawn once.
- **Machines** out of sight stand still and are not drawn.
- A phone builds the same works with fewer facets and no rivets (`lib/lite.js`).

Budget, held by `verify:kettle` on the dearest of about 2,200 views: 480 draws, 1.3M triangles (colour pass, full quality).

## Checks added to `verify:kettle`

Nothing of the works hangs in the air (each part is traced through its neighbours to the ground, a wall or a roof); nothing stands in the parked
ship; every machine moves; the dearest view's cost; no room is put away while a clear line reaches it.

## Progress

- [x] structures, big and small; horizon; walls
- [x] looked at in stills from the walk, inside and out (software WebGL)
- [x] light and pixel map re-baked
- [x] engine doc, checks
- [ ] frame time on a real graphics card: not measured (no GPU where this was built)
