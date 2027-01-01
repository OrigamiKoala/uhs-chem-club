# Touchstone, the old laboratory (2027-01-01)

Phase 7 of `usnco-coverage-and-quest-plan.md`: a world of laboratories, last on the road (`unit15`) and open from the start. The owner's orders: everything in 3D
photorealistic, a walkable world, and **no boss**.

## The place

A long stone house on a moor at mid-morning, in a walled yard: an old laboratory that belongs to no guild, where every world sends what it wants tested. One
hall runs north from the porch under a glass roof, tiled to the shoulder and paved in slate and marble. Four laboratories open off each side: Solutions,
Titration, Weighing, Separation, Redox, Iodine, Unknowns, and an open bench. Each has tall windows, a fume hood between them, cupboards, shelves of
glass, and two benches, one a lab. Behind the house stand the boilers and the stores. Five staff walk their rounds. It stands outside the acts of the story, so it
can be visited before or after any of them without giving anything away.

## Parts

| Part | Where |
|---|---|
| Plan: rooms, benches, yard, heights (pure data) | `src/three/touchstone/site-plan.js`; `node tools/gen-touchstone-layout.mjs` writes `world-data/touchstone.json` |
| House, laboratories, grounds | `touchstone/house.js`, `rooms.js`, `yard.js`, built with `build.js` |
| Surfaces: photographs only | `wardrobe.js`, `pictures.js`. New: gravel and plaster (`public/textures/touchstone/`, CC0). The rest are other worlds' files, read where they lie |
| Glass, balances, hoods, tile | `src/three/labware.js` |
| Sky, sun, air | `atmosphere.js`: one photographed sky lights everything |
| Baked ground light | `node tools/bake-lightmaps.mjs touchstone` (about 70 s) |
| 3D Off map | `node tools/gen-pixel-maps.mjs touchstone` |
| People, letters, tasks | `src/npc/crews/touchstone.js`, `messages/touchstone.js` |

## What was looked at, and what was not

- Stills of the yard, the hall and every laboratory at the 3D tier through a software WebGL 2 renderer. The crew's rounds, the walk, the benches and the
  overlaps are held by the checks.
- **Not seen on a real graphics card,** so its frame rate there, and how it looks under WebGPU with TRAA and GTAO, are unmeasured.
- The briefing film was made on 2027-01-01 (`tools/briefing-films/films/unit15.py`), and the world is in the README's reel.
- No lab was played through by a person.

## After the owner's first visit (2027-01-01)

- **Light.** Trees had no shadows, leaves let no light through, and turf, gravel and hills shone like plastic toward the sun. Now each tree throws its own outline
  (`world-data/tree-shade.json`, traced by `tools/scans/trace_trees.py`, drawn on sheets only the sun sees), the sun comes through leaves and grass, and the
  ground has almost no gloss. Sun to sky is 2.7 (`daylight.js`).
- **Rooms appearing.** They were switched by distance. Now `touchstone/sight.js` works out which rooms can be seen through the doors and windows, and
  `verify:appear` tests it with straight lines. `node tools/walk-in.mjs unit15` walks a world in real time and lists everything that appears late.
- **Words.** "Assay house" is "laboratory" everywhere a student reads it; `verify:story` holds it.
