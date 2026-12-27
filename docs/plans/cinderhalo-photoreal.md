# Cinder Halo, photographed

Started 2026-12-26. The order: "the 3D world of Cinder Halo does not look or feel very impressive. Please upgrade existing structures and build lots of new
detailed 3D structures. Make the world completely photorealistic as well. At the very end, optimize the rendering. Don't refilm the videos."

## The place

A plain of black cinder and silver ash, struck by so many impacts that there is hardly a level acre on it: craters inside craters to the horizon, as on the
Moon, under a bright hazy sky with the planet's ring standing across it. The Fifth sank their nuclear works in the craters, because a crater's wall is a
shield. The walk goes down from one to the next, and at the bottom of the greatest stands the reactor, split open on a floor its own heat turned to glass,
under the half-built steel arch that was meant to seal it.

What no other world has: a wrecked reactor under a giant arch, on glass.

## What was wrong

Muddy near-black ground, flat concrete boxes, bare rooms, a plain with nothing on it, craters as smooth as bowls, a grey sky.

## What does not change

The walk (`site-plan.js`): floors, cuttings, cells' rooms and doors, the pad, the arena, the benches, the crew's posts, the guide's way.
`verify:cinderhalo` holds them. The briefing film is not refilmed, by order; `verify:films` will warn that the world has changed since.

## How it is made

| Part | Where | What |
| --- | --- | --- |
| Photographs | `tools/scans/prep_cinderhalo_real.py`; `cinderhalo/pictures.js` | CC0 sky, ground, concrete, paint, rust, sheet by true size |
| Surfaces | `cinderhalo/skin.js`, `wardrobe.js` | Each material's skin, colour, and the ash and rust on it |
| Ground | `cinderhalo/terrain.js`, `site-plan.js` `height` | One height field: strata, ledges, talus, craters to the horizon; fine near the walk, coarse far off |
| Sky, sun, air | `cinderhalo/atmosphere.js` | One photographed sky with the ring over it lights everything |
| Kit | `cinderhalo/build.js` | Lodestone's works and Quicklight's plant parts, and this world's concrete |
| Cells | `cinderhalo/stations.js` | The six shielded cells, outside and in |
| Works | `core.js`, `arch.js`, `yards.js`, `crossings.js`, `field.js`, `far.js` | Everything else that stands |

## Structures

Upgraded: the Transmutation Core, the six cells, the lamp posts, the landing pad, the cooling tower, the pylons, the stack, the grounded hull, the craters.

New: the arch with its cladding and hanging bridge crane, a tower crane, a stair tower and gantries down the great crater, steam generators, pumps and
coolant legs, shoring, floodlight masts, pipe and foot bridges over the cuttings, a yard outside every cell (drums and containers; shield blocks and a jib
crane; an accelerator column and beamline; gas cylinders and cold traps; storage casks under a gantry crane; heat exchangers and a water tower), the landing
field (laboratory cabins, decontamination tent, checkpoint, aerial mast, heavy transporter with a cask), a perimeter fence, a turbine hall, a switchyard, a
second cooling tower.

## Progress

- [x] Study, assets chosen and fetched
- [x] Ground, sky, light, materials
- [x] Existing structures rebuilt
- [x] New structures
- [x] Renders inspected, defects fixed
- [x] Optimized
- [x] Re-baked, checked, built

## What it costs

Draw calls and thousands of triangles for a whole frame, all passes, from `tools/photo-stills.mjs`.

| View | Before the rebuild | As built | Optimized | Optimized, phone |
| --- | --- | --- | --- | --- |
| spawn | 83 / 233 | 293 / 1104 | 153 / 609 | 191 / 303 |
| look | 99 / 187 | 878 / 2930 | 311 / 1426 | 266 / 354 |
| c1 | 46 / 196 | 246 / 720 | 130 / 500 | not read |
| arena | 78 / 179 | 703 / 2381 | 263 / 1237 | 202 / 292 |
| core | 86 / 175 | 707 / 1959 | 234 / 1109 | 184 / 254 |
| in1 | 62 / 212 | 244 / 805 | 173 / 610 | 90 / 225 |
| in6 | 72 / 180 | 337 / 951 | 214 / 483 | 131 / 184 |
| over (nobody stands there) | 238 / 289 | not read | 326 / 1230 | not read |

What did it (`src/three/cinderhalo/economy.js`): one mesh per coat in squares of 40 m, each with a near and a far copy; small things drawn only from close by;
squares behind a crater rim put away by line of sight; everything out of doors put away at a bench; far structures built plainly; tie holes, insulators and bolts
thinned; a light version for phones and WebGL.
