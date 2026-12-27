# Bellows, photographed (2026-12-23)

The owner's order: make Bellows completely photorealistic; build without minding the cost, then optimize at the end; leave the story animations and
intros as they were filmed. The walk, the doors, the benches, their pictures and the 3D Off game's behaviour are unchanged. The same method as Tallow
(`tallow-photoreal.md`), whose skin, picture and prop code is now shared (`src/three/materials/scan-*.js`, `src/three/lib/shafts.js`). Sources and
authors: `public/textures/bellows/LICENSE.md`.

## What was built

| Part | How | Where |
|---|---|---|
| Cloud sea | Rendered, not painted: `clouds.cpp` follows light through a volume of cloud under the photographed sky. A panorama with its distances for the far country, a relief 0.9 km across for what lies under the decks, and cards for the great heads. Near gives way to far between 330 and 455 m | `tools/scans/clouds/`, `bellows/atmosphere.js` `createCloudSea`, `world-data/bellows-sky.json` |
| Sky and light | A photographed sky, its sun turned to the world's; the air's colour is the same picture, blurred; light also comes up off the cloud | `atmosphere.js`, `bellows.js` |
| Skins | One picture pair a material, laid by world metres, two readings mixed so no tile repeats. Plates, rivets, laps and gores are drawn to size; their wear and rust are scans | `bellows/skin.js`, `pictures.js` |
| Deck | A dirt, wear and line map of the whole works, drawn from its plan | `works-plan.js` `DECK_MAP`, `tools/scans/bellows_deck_plan.mjs` |
| Steelwork | Rolled sections, bolted flanges, elbows, dished heads, handrail, ladders, all from one set of parts | `bellows/parts.js` |
| Compressor | Bolted castings, four cylinders with valve chests, delivery and suction rings, a spoked flywheel. The boss's own model is not touched | `plant.js` |
| Rooms | The benches' machinery from the same parts, enamel pendants, sun through the doors, an eye that opens indoors | `stations.js`, `bellows.js` `adaptEye` |
| Props | Twenty-four scanned objects on one sheet, with colliders | `bellows/props.js`, `world-data/bellows-props.json` |

The pictures are ready before the world is shown (`prepare()`, called from `stage.js`). With no pictures (Node checks) a skin is the mean colour of its
scan, in `userData.skinMean`; the light bake and the pixel map read it.

## The optimization pass, done last

- **Memory.** About 560 MB of pictures on the GPU came down to about 420 MB: the props' sheet, the deck map, the heads and the bags are a size smaller. A
  phone takes `real/small/`, half of each side, a quarter of that. The download is 15 MB, Tallow's is the same.
- **Triangles.** 1,614,000 to 953,000 in the world, and those that cast a shadow 1,165,000 to 464,000: the lattice legs in the cloud are three-sided bars and
  cast none, nor do bolts, glass and bulbs; the lamps' bulbs are one mesh; the near relief and the bags are coarser.
- **What cannot be seen.** A room's machinery is drawn within 55 m of its bench and a 24 m cell of clutter within 60 m (`cullFar`). A phone has no bolts.

Counts for the frame at each spot, sun shadow, ship and crew included (WebGL 2; they move with the crew and the shadow's pace, so two runs are given
where they differ):

| View | Before this work | Now |
|---|---|---|
| landing stage | 415 draws, 955 k triangles | 398 to 436 draws, 2,643 to 2,819 k |
| main deck | 434, 992 k | 405 to 409, 2,169 to 2,846 k |
| west catwalk | 203, 868 k | 280, 1,595 k |
| over the works | 590, 965 k | 465, 1,979 k |

So the draws are about what they were and the triangles about two to three times as many. **No frame time has been measured on a real GPU**; that is worth
doing on the slowest desktop the game supports. `node tools/bellows-cost.mjs` lists what the triangles go on.

## The yards (2026-12-27)

The owner's order: upgrade the structures and build many new detailed ones, large and small, all photorealistic; do not refilm the videos. The walk's
floors, doors, benches and the crew's rounds are unchanged; every new thing stands off the decks or along their rails.

| Part | What | Where |
|---|---|---|
| The lungs | Two leather bellows ten metres across, worked by one rocking beam and two rams. The lids hang from rods of fixed length, so the beam, rods, lids and cloth agree at every moment | `bellows/lungs.js` |
| West yard | A guide-framed gasholder whose bell rises and falls, three bullet tanks, three spheres, pipe bridges | `yard-west.js` |
| East yard | Four fractionating columns with their rack, three cooling cells with turning fans, the control tower, the hammerhead crane slewing with a load, the moored freight ship, the vent derrick | `yard-east.js` |
| Air lines | Five wind engines; a ropeway with fourteen tubs going round | `air-lines.js` |
| Outfit | Thirty-six pieces of deck gear in thirteen kinds, eight light masts, intercoolers on the plinth, drench rings on the sphere, winding stairs on the holder, a stair tower and lines on the cold box, receivers slung under the stage, ducts and boards in the rooms | `outfit.js` |
| Far country | A pipeline on a suspension bridge between the two northern works, three cooling towers, a third works to the south | `vista.js` |

`frames.js` holds what they are framed in (lattice, trusses, platforms, stairs, columns, pumps, valves). `stand` finishes a yard: one mesh a material, its
small parts in a child drawn only from near by. `moving` makes a part that `bellows.js` runs each frame from the clock alone.

Cost: the world went from 1,190,000 to about 2,000,000 triangles. In the game's own frame (WebGL 2, sun shadow, ship and crew in it) twelve views come to 300 to
660 draws and 1.1 to 2.0 million triangles in the light version; sixteen views before were 160 to 330 draws and 0.9 to 1.6 million in the full one. No frame
time has been measured on a real GPU.
Phones and browsers without WebGPU build the light version (`lib/lite.js`): 1,340,000 triangles, the same floors, colliders and lamps (`verify:lite`).

Traps met: a skin laid from the world slides over a thing that moves, so `moving` gives it a twin laid on its own uvs; a cell of any finite size splits a thing
built about the origin into four meshes, so pass `cell: Infinity`; the far cloud has troughs 20 m under `SEA`, so what stands out there goes down past them; Brinewire builds with `bellows/parts.js` too, so a change there needs its map re-baked as well.

## Checked

Stills were looked at in the WebGL 2 build only. Headless Chromium's software WebGPU loses its device while drawing the ship, so the desktop WebGPU picture
(every lamp lit, TRAA, occlusion) **has not been seen**. If the rooms look too bright there, `ROOM_EYE` in `bellows.js` is the one number to turn.

Trap met: a mesh merged from many pieces has one box round all of them, and an overlap check then sees a solid block. `flush` in `parts.js` records each
piece's box in `userData.partBoxes` (a bent pipe leg by leg); pass `phys: null`, not `undefined`, or the group is taken for ground and not checked at all.

## Tools

`python3 -I tools/scans/prep_bellows.py <downloads> public/textures/bellows/real [part…]` (surfaces), `prep_bellows_sky.py` (sky and cloud; the panorama
takes 7 minutes) and `node tools/scans/prep_bellows_props.mjs` remake the files; each header has the options. `node tools/bellows-stills.mjs <outdir>
<views>` takes stills.
