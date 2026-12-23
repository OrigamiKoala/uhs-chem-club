# Lanternfall's pictures and models: sources and licence

Poly Haven and ambientCG publish all of their assets under **CC0 1.0 Universal** (public domain dedication; https://polyhaven.com/license,
https://ambientcg.com/license). No attribution is required; the authors are listed anyway. A Poly Haven asset's page is `https://polyhaven.com/a/<asset>`, an
ambientCG asset's `https://ambientcg.com/a/<asset>`. Everything in `real/` was downloaded 2026-12-23.

## Surfaces (`real/`)

`<skin>_c` is colour with the shade of its own cavities in it; `<skin>_n` holds the normal in R and G (OpenGL) and the roughness in B (`snow_n`, `trod_n`: the
height in B; `grain_n`: the crystals that glint).

| Files | Assets | Author(s) |
|---|---|---|
| `snow_n` | ambientCG Snow010A, Snow006, over computed wind relief | ambientCG (Lennart Demes) |
| `grain_n` | snow_floor; ambientCG Snow010A | eye-candy.xyz; ambientCG |
| `trod_n` | snow_01 | Rob Tuytel |
| `lake_c`, `lake_n` | ambientCG Ice003, Ice004 | ambientCG |
| `crack` | none (computed) | |
| `ice_m`, `ice_n` | marble_cliff_01, marble_cliff_05; ambientCG Ice004 | Amal Kumar; ambientCG |
| `bedrock` | rock_face_04 | Dimitrios Savva |
| `boulder` | rock_face_03 | Dario Barresi, Rico Cilliers |
| `till` | gray_rocks; rocks_ground_02 | Dimitrios Savva; Rob Tuytel |
| `stack` | rock_wall_10 | Amal Kumar |
| `milky`, `stars.bin` | rogland_clear_night | Greg Zaal |

Steel, sheet, timber, canvas and rubber are read from `public/textures/tallow/real/` (see its LICENSE.md).

## The far country (`far.bin`, `far_c`, `far_n`)

Heights from the public Terrain Tiles on AWS (https://registry.opendata.aws/terrain-tiles/), round the end of the Mendenhall Glacier, Alaska. In the United States these
are the U.S. Geological Survey's 3DEP elevation data, which is in the public domain; the USGS asks to be credited: *3DEP data courtesy of the U.S. Geological Survey.* The
colours are computed from the heights.

## Models (`props.bin`, and their pictures in `props_c`, `props_n`)

barrel_03 (Serhii Khromov), Barrel_02 (Jorge Camacho), wooden_crate_01 (James Ray Cock), wooden_military_crate (Prabhjinder Singh), old_military_crate (Jack Mavar),
metal_toolbox (Mateusz Sadek), portable_generator (James Ray Cock), vintage_radio_transceiver (Mateusz Sadek), steel_frame_shelves_02 (James Ray Cock),
worn_metal_rack (Luca B), drawer_cabinet (Ulan Cabanilla), metal_office_desk (Ulan Cabanilla), vintage_microscope (Luis José Fernández Rodríguez),
vintage_spacecraft_instrument (Michał Wiśniewski), retro_multimeter (elli moeller), binder_notebook (DaDrood), book_encyclopedia_set_01 (John Malcolm), propane_tank
(Slinc), barrel_stove (MP), vintage_oil_lamp (Monsta3D), Lantern_01 (Rajil Jose Macatangay), industrial_wall_lamp (Kuutti Siitonen), hanging_industrial_lamp (Kuutti
Siitonen), rusted_spade_01 (Blemonade), picke_dirty_01 (Dennis Halbeck), folding_wooden_stool (Ulan Cabanilla), utility_box_02 (James Ray Cock), power_box_01 (Rico
Cilliers, Yann Kervran), metal_jerrycan_green (Ulan Cabanilla), modified_thermos (Alex Weber), wooden_table_02 (Serhii Khromov), clipboard (ProgrammerOnCoffee).
Shape only: namaqualand_boulder_04 (Jenelle van Heerden), boulder_01 (Rico Cilliers), namaqualand_boulder_05 and _03 (Jenelle van Heerden, Dario Barresi), rock_07 and
rock_09 (Jenelle van Heerden), stone_01 (Dario Barresi, Rico Cilliers).

## The older pack

`plate_diff`, `plate_nor`, `plate_arm` (used by Thornmere): Poly Haven rusty_metal_02, Rob Tuytel, 1.0 m a tile, graded by `tools/textures/prep_lanternfall.py`.

## What was changed

`tools/scans/prep_lanternfall.py` (pictures), `prep_lanternfall_far.py` (far country and stars) and `prep_tallow_props.mjs` (models, listed in
`prep_lanternfall_props.txt`) make every file from the downloads. The pictures were graded to Lanternfall's colours and resized (`small/`: half that, for phones); the
snow, the lake and the glacier ice are composed from several scans. The models were cut to between 196 and 9,000 triangles.
