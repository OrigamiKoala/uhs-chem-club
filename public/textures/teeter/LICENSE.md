# Teeter's pictures, models and elevations: sources and licence

Everything here but the elevations is from Poly Haven under **CC0 1.0 Universal** (public domain dedication; https://polyhaven.com/license), each asset's page
being `https://polyhaven.com/a/<asset>`. No attribution is required; the authors are listed anyway. `real/` was downloaded 2026-12-27 and is made by
`tools/scans/prep_teeter_{real,far,land,props}`; `real/small/` holds the same pictures at half the side, for phones. The metals and paints Teeter also wears are
Cinder Halo's (`../cinderhalo/LICENSE.md`).

## Surfaces (`real/`)

`<skin>_c` is colour with the shade of its own cavities in it, brought to Teeter's mean; `<skin>_n` holds the normal in R and G (OpenGL) and the roughness or, for
the ground's layers, the height in B; `wall_h` is the wall's height.

| Files | One tile | Asset | Author(s) |
|---|---|---|---|
| `sky` | | wasteland_clouds_puresky | Jarod Guest, Sergej Majboroda |
| `clay` | | dry_ground_rocks | Rob Tuytel |
| `crust` | | mud_cracked_dry_03 | Dario Barresi, Dimitrios Savva |
| `salt` | 1.6 m | sandstone_cracks | Rob Tuytel |
| `marl` | 3.4 m | coral_mud_01 | Rob Tuytel |
| `rock` | 5 m | marble_cliff_02 | Amal Kumar |
| `wall` | 2.4 m | yellow_stone_wall | Sơn Nguyễn |
| `dressed` | 2 m | sandstone_cracks | Rob Tuytel |
| `flags` | 3 m | slate_floor_02 | Dimitrios Savva |
| `setts` | 2 m | cobblestone_floor_08 | Rob Tuytel |
| `brick` | 2 m | medieval_red_brick | Rob Tuytel |
| `lime` | 2.6 m | rough_plaster_broken | Rob Tuytel |
| `tile` | 3.6 m | clay_roof_tiles_02 | Amal Kumar |
| `boards` | 2 m | weathered_planks | Dario Barresi, Dimitrios Savva |
| `oak` | 1.4 m | rough_wood | Rob Tuytel |
| `twigs` | 2.2 m | reed_roof_03 | Rob Tuytel |
| `linen` | 0.6 m | rough_linen | colormass, Rico Cilliers |

## Models (`props.bin`, and their pictures in `props_c`, `props_n`)

barrel_stove (MP); cement_bag (PierreB3D); dry_branches_medium_01 (Rico Cilliers); hand_truck (Mutanzom3D); hatchet (James Ray Cock, Ulan Cabanilla); jug_01
(Kuutti Siitonen); Lantern_01 (Rajil Jose Macatangay); mantel_clock_01 (Yann Kervran, Rico Cilliers); metal_jug (Anzor Lezhava); namaqualand_boulder_02 (Greg
Zaal, Rico Cilliers); namaqualand_boulder_04 (Jenelle van Heerden); namaqualand_boulder_05 (Jenelle van Heerden, Dario Barresi); namaqualand_rocks_01 (Greg Zaal,
Jenelle van Heerden); painted_wooden_bench (Kirill Sannikov); rock_07 (Jenelle van Heerden); rusted_spade_01 (Blemonade); sledgehammer_01 (Dylan Guzman);
standing_chalkboard_01 (ParzivalCG); vintage_grandfather_clock_01 (Yann Kervran, James Ray Cock); vintage_oil_lamp (Monsta3D); watering_can_metal_01 (Charles
Nderitu); wicker_basket_01, wicker_basket_02 (Kuutti Siitonen); wine_barrel_01, wooden_barrels_01, wooden_bucket_01, wooden_bucket_02, wooden_crate_01,
wooden_lantern_01 (James Ray Cock); wooden_broom (Balen); wooden_crate_02 (James Ray Cock, Jurita Burger); wooden_ladder (Miroslav Turura); wooden_stool_01
(Kuutti Siitonen); wooden_table_02 (Serhii Khromov).

## The far country (`far.bin`, `far_c`, `far_n`)

Heights from the public Terrain Tiles on AWS (https://registry.opendata.aws/terrain-tiles/), round the salt terraces of Maras, Peru. Outside the United States
these are mostly NASA's Shuttle Radar Topography Mission (SRTM), which is in the public domain; the tiles' makers ask for the credit *SRTM courtesy of the U.S.
Geological Survey*. The colours are computed from the heights; no satellite picture is used.

## The hill (`land.bin`, `land`)

Computed here (`tools/scans/teeter-land-grid.mjs`: the plan's own hill, weathered by simulated water). No outside source.
