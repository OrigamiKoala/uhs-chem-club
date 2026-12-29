# Ember Reach's pictures and models: sources and licence

Everything in `real/` is derived from Poly Haven and ambientCG assets. Both publish all of their assets under **CC0 1.0 Universal** (public domain
dedication; https://polyhaven.com/license, https://ambientcg.com). No attribution is required; the authors are listed anyway. A Poly Haven asset's page
is `https://polyhaven.com/a/<asset>`. Downloaded 2026-12-23.

`<name>_c` is colour with the shade of its own cavities in it. `<name>_n` holds the normal in R and G (OpenGL) and, in B, the height for a ground layer
(`cinder`, `talus`, `rock`, `crust`), the heat for `lava`, and the roughness for the rest. `small/` is the same at half of each side, for a phone.

## Surfaces

| Files | Assets | Author(s) | One tile |
|---|---|---|---|
| `sky` | scythian_tombs_puresky | Jarod Guest, Sergej Majboroda | the upper half |
| `cinder` | gravel_stones (Amal Kumar), terrain_red_01, rocks_ground_09 | Rob Tuytel | 4 m |
| `talus` | gray_rocks (Dimitrios Savva), gravel_stones | Amal Kumar | 4 m |
| `rock` | dark_rock, dark_rock_02 (Amal Kumar), lichen_rock | Rico Cilliers | 4 m |
| `crust` | rock_boulder_dry (Dimitrios Savva, Rico Cilliers), rock_3 | Rob Tuytel | 3 m |
| `lava` | Lava001 (ambientCG), seaside_rock (Dimitrios Savva); the plates and cracks are computed | Lennart Demes, and see left | 26 m |
| `brick` | factory_brick | Rob Tuytel | 1.5 m |
| `poured` | concrete_wall_006 | Dario Barresi, Charlotte Baglioni | 2 m |
| `slab` | hangar_concrete_floor (Dimitrios Savva), rock_ground | Rob Tuytel | 2 m |
| `sheet` | worn_corrugated_iron (Jenelle van Heerden, Dimitrios Savva), rusty_corrugated_iron | Charlotte Baglioni | 1.8 m |
| `clad` | metal_plate_02 | Rob Tuytel | 2 m |
| `paint`, `panel` | green_metal_rust, blue_metal_plate | Rob Tuytel | 1 m, 2.5 m |
| `grate` | metal_grate_rusty | Rob Tuytel, Dimitrios Savva | 0.5 m |
| `mud` | rock_boulder_cracked | Dario Barresi, Dimitrios Savva | 1.39 m |
| `vine_c.webp` | LeafSet017, LeafSet029 (ambientCG), by way of Verdigris's `plants` | Lennart Demes | eight leaves |
| `land.jpg`, `land.bin` | none: worked out from the world's own height function | | 1200 m |

`rubber`, `sacking`, `steel`, `drum`, `plate`, `tread` and `timber` are read from Tallow's folder (`../tallow/LICENSE.md`).

## Models

`rocks.bin`: namaqualand_cliff_02 and mountainside (Dario Barresi, Rico Cilliers), with their pictures in `cliffa` and `cliffb`; boulder_01 (Rico
Cilliers), pictures in `boulder`; moon_rock_01, moon_rock_03, moon_rock_05 (Greg Zaal, Rico Cilliers, Jenelle van Heerden, Dario Barresi), rock_07 and
rock_09 (Jenelle van Heerden), which wear `rock`.

`props.bin`, pictures in `props`: Barrel_01, Barrel_02, modular_industrial_pipes_01 (Jorge Camacho); small_lpg_tank, metal_office_desk (Ulan Cabanilla);
portable_welding_cart (Georgii Gorbunov); power_box_01 (Rico Cilliers, Yann Kervran); utility_box_01, portable_generator, steel_frame_shelves_01 (James
Ray Cock); bench_vice_01 (Yann Kervran, Antanas Kep); metal_toolbox (Mateusz Sadek); pipe_wrench (Will Evarts); ladder_sectioned_01 (MP);
exterior_aircon_unit (Monsta3D); concrete_road_barrier_02 (Amal Kumar).

## Remaking them

`tools/scans/prep_ember.py` (surfaces), `prep_ember_land.py` (the land) and `prep_ember_props.mjs` (models); the steps are in
`docs/plans/ember-photoreal.md`. The five 1K packs that stood here before are in `/Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-23/ember-procedural/textures/`.
