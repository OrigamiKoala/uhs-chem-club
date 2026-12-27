# Teeter, photographed (2026-12-27)

The owner's order: make Teeter completely photorealistic; do not worry about rendering limits while building; optimise at the very end; do not refilm the
videos. The walk, the levels, the rooms, the doors, the benches, the crew, the story and the 3D Off game's rules stay as they are.

## The place

A working salt garden on a dry Andean hillside, after the one at Maras in Peru: a warm salt spring comes out of the hill, and its brine is let down through
hundreds of small pans, terrace under terrace, until the sun has taken the water. Late afternoon, a near-white sun low in the west-south-west, a bank of gold
cloud round it. The terrace walls are rough limestone, caked white where brine weeps through them; every pan has a thick, lumpy, salt-crusted bank and its own
colour of brine, from grey-green to ochre and rose; behind them a hill of cream and rose marl cut by gullies, and far off the real mountains of the Urubamba.

What no other world has: standing water in steps, each step a mirror, and salt growing on everything it touches.

## Parts

| Part | Where | Done |
|---|---|---|
| Photographs, sky | `tools/scans/prep_teeter_real.py` → `public/textures/teeter/real/`, `small/` | yes |
| Real mountains (public elevation survey) | `tools/scans/prep_teeter_far.py` | yes |
| The hill weathered by water | `tools/scans/teeter-land-grid.mjs`, `prep_teeter_land.py` | yes |
| Scanned props | `tools/scans/prep_teeter_props.{txt,mjs}` | yes |
| Pictures, skins, materials | `teeter/pictures.js`, `skin.js`, `wardrobe.js` | yes |
| Sky, light, air | `teeter/atmosphere.js` | yes |
| Ground, banks, hill | `teeter/ground.js`, `terrain.js` | yes |
| Brine | `teeter/water.js` | yes |
| Salt | `teeter/salt.js` | yes |
| Structures, rooms, props | the builders | yes |
| Drawing it cheaply (last) | `teeter/economy.js` | yes |

## Drawing it cheaply

A view on the walk, colour pass, frustum culled (every eighth metre of the walk, eight ways round):

| | Built, not optimised | Now, typical | Now, dearest |
|---|---|---|---|
| Draws | up to 900 with its shadow and mirror passes | 161 | 414 |
| Triangles | up to 3.7 million with those passes | 0.47 million | 1.0 million |

- **Loose parts.** With `w.loose` an `Assembly` hands over its parts unmerged, each with a `plain` way of making itself; `economy.js` sorts them.
- **Near and far.** Forty-metre squares, as built within 30 m, plain past it. Squares nobody can come near have the plain copy only, four to a mesh.
- **Joined coats.** `wardrobe.js` `makeCoats`: tints of one photograph are one material, the tint and the shine in the vertices. Past 30 m all wood, metal, paint and
  cloth is one more.
- **Doors.** In a room only what lies in the wedge its door opens is drawn; a room's fittings only for an eye with a line in through the door.
- **The hill** drops the grid lines the works need and it does not (`landLines`).
- **The pans' picture** is drawn from the plain copies, half size, every other frame.
- **A light version** (`lib/lite.js`) for phones and browsers without WebGPU: square-edged stones, plain pans, thinner scans, no mirror.

`verify:teeter` holds the dearest view to `VIEW_BUDGET` and looks out of every door; `verify:lite` holds the light version to the full one's walls and floors.

## Traps

- `mergeStatic` and `consolidateStatic` drop vertex colours unless asked (`keep: ['color']`): brine in jars came out white.
- An open-bottomed heap is a dark box to the light bake: its probes blackened the wall behind. Heaps of a metre and more have an underside.
- The tint goes on under the wear (`tt-coat` patch between `wearSkin` and `applyWear`), or salt dust takes the colour of the timber it lies on.
- A pond on falling ground needs its own level bank (`p.skirt`).

The films are out of date on purpose.
