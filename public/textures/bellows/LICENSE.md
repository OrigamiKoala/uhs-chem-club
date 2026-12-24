# Bellows' pictures and models: sources and licence

Everything in `real/` is derived from Poly Haven and ambientCG assets, or rendered by this repository's own program. Both sites publish all of
their assets under **CC0 1.0 Universal** (public domain dedication; https://polyhaven.com/license, https://docs.ambientcg.com/license). No
attribution is required; the sources are listed anyway. A Poly Haven asset's page is `https://polyhaven.com/a/<asset>`, an ambientCG one's
`https://ambientcg.com/view?id=<asset>`. Downloaded 2026-12-23.

## Sky and cloud

| Files | Made from |
|---|---|
| `sky` | Poly Haven autumn_field_puresky (Jarod Guest, Sergej Majboroda): the upper half, its sun taken out |
| `far`, `near`, `seah`, `heads`, `sea.bin` | rendered by `tools/scans/clouds/clouds.cpp` (light followed through a volume of cloud), under that sky |

## Surfaces

`<skin>_c` is colour with the shade of its own cavities in it; `<skin>_n` holds the normal in R and G (OpenGL) and the roughness in B. Plates,
seams, rivets, laps and folds are drawn to the works' own sizes; the wear, rust, grain and relief on them come from the scans. The rust on
everything painted is Poly Haven's rusty_metal_02 (Rob Tuytel), rusty_metal_04 (Amal Kumar) and rust_coarse_01 (Dimitrios Savva, Rico Cilliers).

| Files | Assets | Author(s) | One tile |
|---|---|---|---|
| `tread` | DiamondPlate001 | ambientCG | 0.6 m |
| `floor` | metal_plate | Rob Tuytel | 0.75 m |
| `paint` | PaintedMetal004 (ambientCG); green_metal_rust, blue_metal_plate | Rob Tuytel | 2.4 m |
| `dark` | blue_metal_plate, green_metal_rust (Rob Tuytel); rusty_metal_05 | Amal Kumar | 2 m |
| `clad` | green_metal_rust | Rob Tuytel | 5 m |
| `rivet` | green_metal_rust | Rob Tuytel | 4 m |
| `casing` | Metal032 | ambientCG | 6 m |
| `concrete` | concrete_wall_008, concrete_wall_006 | Dario Barresi, Charlotte Baglioni | 2.7 m |
| `bag`, `canvas` | Fabric030 (ambientCG); rusty_metal_02 | Rob Tuytel | 4 m, 0.6 m |
| `rubber` | rubberized_track | Charlotte Baglioni | 0.9 m |
| `bare`, `lag` | Metal032, PaintedMetal004 | ambientCG | 0.8 m, 2 m |
| `frost` | snow_02 | Rob Tuytel | 0.8 m |
| `deck` | drawn from `works-plan.js`: dirt, white lines, wear | this repository | 176 m, the whole works |

## Models (`props.bin`, and their pictures in `props_c`, `props_n`)

All Poly Haven: barrel_03 (Serhii Khromov), Barrel_02 (Jorge Camacho), wooden_crate_02 (James Ray Cock, Jurita Burger), hand_truck (Mutanzom3D),
hanging_industrial_lamp and industrial_wall_lamp (Kuutti Siitonen), korean_fire_extinguisher_01 (UM JOORIN), lifebuoy (Hank Kaamura), metal_toolbox
(Mateusz Sadek), metal_tool_chest (Yann Kervran, John Hutcheson), tool_cart (Savva Zakharov), industrial_storage_cart (Jule Bielitz),
portable_welding_cart (Georgii Gorbunov), propane_tank (Slinc), small_lpg_tank and metal_stool_01 (Ulan Cabanilla), old_military_compressor (Brian
Speight), metal_jerrycan (Sean Buckley), worn_metal_rack (Luca B), bench_vice_01 (Yann Kervran, Antanas Kep), drill_press_01 (Viktor),
utility_box_01 and utility_box_02 (James Ray Cock), power_box_01 (Rico Cilliers, Yann Kervran), security_light (Maximilian Schuster).

## What was changed

`tools/scans/prep_bellows.py` (surfaces), `tools/scans/prep_bellows_sky.py` with `clouds/clouds.cpp` (sky and cloud) and
`tools/scans/prep_bellows_props.mjs` (models) make every file from the downloads. Graded to the works' colours; kept at 1024 to 6144 (`small/`: half
that, for phones). The models were cut to between 1,500 and 6,000 triangles.
