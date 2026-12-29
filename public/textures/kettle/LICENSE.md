# Kettle textures and models: sources and licence

Every file here is derived from a Poly Haven asset. Poly Haven publishes all of its assets under **CC0 1.0 Universal** (public domain dedication;
https://polyhaven.com/license). No attribution is required; the authors are listed anyway. Each asset's page is `https://polyhaven.com/a/<asset>`.

## `real/`: what Kettle is built in (downloaded 2026-12-23)

`<skin>_c` is colour with the shade of its own cavities in it; `<skin>_n` holds the normal in R and G (OpenGL) and the roughness in B (`crust_n`,
`cinder_n`: the height in B).

| Files | Assets | Author(s) | One tile |
|---|---|---|---|
| `sky` | table_mountain_1_puresky | Greg Zaal, Jarod Guest | the upper half |
| `crust` | dry_ground_01, coral_mud_01 | Rob Tuytel | 4 m |
| `cinder` | brown_mud_rocks_01 (Rob Tuytel); gravel_stones | Amal Kumar | 2.6 m |
| `brick` | brick_wall_001 | Rob Tuytel, Dimitrios Savva | 3.36 m |
| `firebrick` | factory_brick | Rob Tuytel | 3.2 m |
| `sheet` | rusty_metal_04, rusty_metal_05 (Amal Kumar); rust_coarse_01 (Dimitrios Savva, Rico Cilliers); worn_corrugated_iron | Jenelle van Heerden, Dimitrios Savva | 6.08 m |
| `shell` | metal_plate_02 (Rob Tuytel); rusty_metal_04, rusty_metal_05 (Amal Kumar); rust_coarse_01 | Dimitrios Savva, Rico Cilliers | 4.8 m |
| `steel`, `rust` | rusty_painted_metal, rusty_metal_04 (Amal Kumar); rust_coarse_01 | Dimitrios Savva, Rico Cilliers | 2.2 m |
| `iron` | metal_plate_02 (Rob Tuytel); gravel_stones (Amal Kumar); rust_coarse_01 | Dimitrios Savva, Rico Cilliers | 2 m |
| `plate` | blue_metal_plate (Rob Tuytel); rusty_metal_sheet | Amal Kumar | 2.5 m |
| `tread` | metal_grate_rusty | Rob Tuytel, Dimitrios Savva | 0.5 m |
| `floor` | concrete_floor_damaged_01, damaged_concrete_floor | Rob Tuytel | 5 m |
| `paver` | worn_brick_floor | Amal Kumar | 2 m |
| `concrete` | concrete_wall_008 (Dario Barresi, Charlotte Baglioni); dirty_concrete (Rob Tuytel); concrete_layers | Amal Kumar | 2.71 m |
| `rock` | cliff_side (James Ray Cock, Jenelle van Heerden, Dario Barresi); rock_face_03 | Dario Barresi, Rico Cilliers | 2.7 m |
| `clinker` | gravel_stones (Amal Kumar); burned_ground_01 (Rob Tuytel); rocky_gravel | Dario Barresi, Dimitrios Savva | 2 m |
| `ore` | red_laterite_soil_stones (Amal Kumar); rocky_gravel | Dario Barresi, Dimitrios Savva | 2 m |
| `timber` | weathered_brown_planks | Dimitrios Savva, Rico Cilliers | 1.8 m |

Models (`props.bin`, and their pictures in `props_c`, `props_n`): barrel_stove (MP), bench_vice_01 (Yann Kervran, Antanas Kep), industrial_storage_cart
(Jule Bielitz), industrial_wall_lamp (Kuutti Siitonen), metal_jug (Anzor Lezhava), metal_office_desk, metal_stool_02 (Ulan Cabanilla), metal_stool_03
(Flo Tasser), metal_toolbox (Mateusz Sadek), old_drill_press (Harsh Vardhan Singh), overhead_crane (Timothy3D), portable_welding_cart (Georgii
Gorbunov), wooden_ladder (Miroslav Turura), small_oil_can_01 (Raven van de Werken), wooden_crate_01, wine_barrel_01, wooden_bucket_02,
utility_box_01 (James Ray Cock), wooden_military_crate (Prabhjinder Singh), propane_tank (Slinc), Barrel_01 (Jorge Camacho), sledgehammer_01 (Dylan
Guzman), pipe_wrench (Will Evarts), old_military_crate (Jack Mavar). Shape only: namaqualand_boulder_02 (Greg Zaal, Rico Cilliers).

`tools/scans/prep_kettle_real.py` (pictures) and `tools/scans/prep_tallow_props.mjs` with `prep_kettle_props.txt` (models) make every file from the
downloads. The pictures were graded to Kettle's colours and kept at 2048, 1536 or 1024 (`small/`: half that, for phones); the corrugated sheet, the
riveted shell, the crust and the cinder are composed from several scans; the brick is laid again course by course so its tile has no seam. The models
were cut to between 560 and 9,000 triangles and faded.

## `concrete_*`: worn by Thornmere

concrete_floor_worn_001 (Dimitrios Savva, Rico Cilliers), one tile 3.0 m, downloaded 2026-11-27 at 1K; saturation x 0.4, warmed slightly, value clamped to
0.04 to 0.9 by `tools/textures/prep_kettle.py`. `_nor` is the OpenGL normal; `_arm` is occlusion, roughness, metalness (zeroed). The other five packs
of that pass are in `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-23/kettle-procedural/textures/`, with this file as it was.
