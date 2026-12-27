# Tallow, built up (2026-12-27)

The owner's order: the world does not impress as 3D. Upgrade the structures that stand there and build many new detailed ones, big and small, all
photorealistic. The films are not to be refilmed. Surfaces are the scans of `tallow-photoreal.md`; this pass is about shape.

## What each new thing is for

One salt works, read from the ground: brine is raised from the ponds by wind pumps, boiled in the evaporators and the crystalliser house, dried in the
rotary dryer, lifted by the bucket elevator, and stored under the salt dome or in the open ridge the stacker lays; it leaves by road over the scale
and by rail from the loading bin. The harvester cuts the salt the sun makes on the pan. No other world has a salt dome, a travelling stacker, a pan
harvester, a rotary dryer or wind pumps (checked against every world's builders; Teeter owns thorn works, Ligar and Lodestone own headframes).

| Structure | Where (x, z) | State |
|---|---|---|
| Salt dome and its belt gallery | -84, 33 | built |
| Stacker, its rails and the salt ridge | -78, -46 | built |
| Crystalliser house (five open floors) | 4, -90 | built |
| Brine tanks, pressure sphere | 36..82, -90 | built |
| Salt train, loading bin, railway | 84, -56..horizon | built |
| Pan harvester and its windrows | -78, -8 | built |
| Rotary dryer, burner, cyclones | -16, -15 | built |
| Bucket elevator and dust house | -9, -1 | built |
| Main pipe rack, links, fan coolers, pumps | -45..23, -7 | built |
| Exchangers, filter press, dosing tanks | mid yard | built |
| Substation, pole lines | 64, -20 | built |
| Wind pumps (5) | by the ponds | built |
| Scaffold on the west evaporator | -40, -36 | built |
| Wheel loader, trailer of sacks | 35, 15; -33, 14 | built |
| Roof and wall gear on the halls | all round | built |
| Yard: drums, reels, pallets, bottles, spools, skips | all round | built |

## Rules it is built to

- `works-plan.js` says where each stands; `verify:tallow` measures the built world (no two things share space, 2.4 m under anything walked under).
- What stands in the way is read off the parts themselves (`works/kit.js` `solidsOf`), so a collider cannot drift from its shape.
- Bolts, rungs' ends and other parts under 0.23 m are drawn from within 46 m, thin rods and rails from within 88 m; neighbours share meshes (`settle`, `poolTiers`).
- No two faces share a plane (`tools/lib/coplanar.mjs`, held by `verify:tallow`): the halls' own door frames and corners did, and were put right in this pass.
- A phone, or a browser without WebGPU, gets the light version (`lib/lite.js`): the same places and obstacles, fewer sides, no bolts. `verify:lite` holds it.
- Looked at with `node tools/blender-stills.mjs`, which needs no browser.

## Record

Finished 2026-12-27. Not opened in the game: looked at in Blender stills only, so the live light, the frame rate and the walk are the owner's to judge.
Cost, whole world, before to after: 358 to about 1010 meshes, 825k to about 1910k triangles (Ligar has 1237 and 1818k, Quicklight 1548 and 3744k). In view from the
landing pad: 312 to 620 draws. The ground light and the pixel map were baked again. The films were left as they are, by order; `verify:films` warns of it.
