# Tallow's pictures and models: sources and licence

Everything in `real/` is derived from Poly Haven assets. Poly Haven publishes all of its assets under **CC0 1.0 Universal** (public domain
dedication; https://polyhaven.com/license). No attribution is required; the authors are listed anyway. Each asset's page is
`https://polyhaven.com/a/<asset>`. Downloaded 2026-12-23.

## Surfaces

`<skin>_c` is colour with the shade of its own cavities in it; `<skin>_n` holds the normal in R and G (OpenGL) and the roughness in B
(`crust_n`: the height in B).

| Files | Assets | Author(s) | One tile |
|---|---|---|---|
| `sky` | kloofendal_38d_partly_cloudy_puresky | Greg Zaal | the upper half |
| `crust_c`, `crust_n` | coral_mud_01, snow_03 (Rob Tuytel); rock_boulder_dry | Dimitrios Savva, Rico Cilliers | 9 m |
| `grain_n` | coral_mud_01 (Rob Tuytel); rock_boulder_dry | Dimitrios Savva, Rico Cilliers | 1.6 m |
| `wall` | rusty_metal_02 (Rob Tuytel); rusty_metal_04 (Amal Kumar); rust_coarse_01 | Dimitrios Savva, Rico Cilliers | 6 m |
| `steel` | green_metal_rust (Rob Tuytel); rusty_metal_05 (Amal Kumar); rust_coarse_01 | Dimitrios Savva, Rico Cilliers | 2.2 m |
| `drum` | rusty_metal_04 | Amal Kumar | 2 m |
| `plate` | blue_metal_plate, rusty_metal_02 | Rob Tuytel | 2.5 m |
| `pipe` | rusty_metal_02 | Rob Tuytel | 1 m |
| `tread` | metal_plate | Rob Tuytel | 0.5 m |
| `concrete` | concrete_wall_008 | Charlotte Baglioni, Dario Barresi | 2.71 m |
| `floor` | damaged_concrete_floor | Rob Tuytel | 4.5 m |
| `block` | concrete_block_wall | Charlotte Baglioni | 2 m |
| `cliff` | cliff_side | James Ray Cock, Jenelle van Heerden, Dario Barresi | 1.83 m |
| `rock` | rock_face_03 | Dario Barresi, Rico Cilliers | 2.7 m |
| `timber` | weathered_brown_planks | Dimitrios Savva, Rico Cilliers | 1.8 m |
| `sacking` | hessian_230 | colormass, Rico Cilliers | 0.3 m |
| `rubber` | rubberized_track | Charlotte Baglioni | 0.9 m |
| `salt` | snow_03, coral_mud_01 | Rob Tuytel | 2 m |

## Models (`props.bin`, and their pictures in `props_c`, `props_n`)

barrel_03 (Serhii Khromov), wooden_crate_02 (James Ray Cock, Jurita Burger), old_tyre (MP), rusted_wheel_rim_01 (John Hutcheson), hand_truck
(Mutanzom3D), hanging_industrial_lamp (Kuutti Siitonen), metal_jerrycan (Sean Buckley), metal_stool_01 (Ulan Cabanilla), metal_tool_chest (John
Hutcheson, Yann Kervran), metal_trash_can (GurJas Studios), old_military_compressor (Brian Speight), rusted_spade_01 (Blemonade), utility_box_02
(James Ray Cock), tool_cart (Savva Zakharov), worn_metal_rack (Luca B), concrete_road_barrier (Amal Kumar). Shape only: cement_bag (PierreB3D),
namaqualand_boulder_02 (Greg Zaal, Rico Cilliers), namaqualand_boulder_04 (Jenelle van Heerden), namaqualand_boulder_05 (Jenelle van Heerden, Dario
Barresi).

## What was changed

`tools/scans/prep_tallow.py` (pictures) and `tools/scans/prep_tallow_props.mjs` (models) make every file from the downloads. The pictures were graded
to Tallow's colours and kept at 2048 or 1024 (`small/`: half that, for phones); the pan, the cladding and the harvested salt are composed from several
scans; the sun's disc was taken out of the sky. The models were cut to between 850 and 6,000 triangles and faded.
